import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  HelpCircle,
  Loader2,
  MoveHorizontal,
  Plus,
  Scan,
  StickyNote,
  Trash2,
  WifiOff,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import type { PDFDocumentProxy } from 'pdfjs-dist/legacy/build/pdf.mjs';
import pdfWorkerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import { getPdfJsDocumentParams, renderPdfPageToCanvas } from '../lib/pdfProcessor';
import {
  addIslamicNote,
  deleteIslamicNote,
  getOfflineBookFile,
  loadIslamicLearningState,
  recordIslamicBookProgress,
  recordIslamicQuizResult,
  toggleIslamicBookmark,
} from '../lib/educationOfflineStore';
import {
  enqueueBooksForDownload,
  setActiveReadingBookId,
} from '../lib/educationDownloadManager';
import { formatBytesReadable, isRtlLanguage } from '../lib/islamicEducationCatalog';
import type {
  EducationBookChapter,
  EducationCatalogBook,
  IslamicLearningState,
} from '../types/islamicEducation';
import {
  getCdcFallbackInfoForBookId,
  isBundledIslamicBookId,
  isHtmlContentType,
  isValidPdfBytes,
  loadBundledIslamicBookBytes,
  looksLikeHtmlBytes,
} from '../lib/builtInEducationCatalog';
import { getPdfLocally, savePdfLocally } from '../lib/offlineStorage';
import { fetchOfficialCdcBookPdf } from '../lib/cdcBookFetcher';
import {
  getBundledCdcTextbook,
  getBundledCdcTextbookJsonBytes,
  type SerializedCdcEducationChapter,
} from '../lib/cdcBundledTextbooks';
import { CdcStickerBadge, type CdcStickerId } from './CdcStickerSvg';
import { useSchool } from '../context/SchoolContext';

if (typeof window !== 'undefined' && typeof pdfWorkerUrl === 'string' && pdfWorkerUrl.length > 0) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
}

const eduPdfDocCache = new Map<string, pdfjsLib.PDFDocumentProxy>();
const EDU_PDF_CACHE_MAX = 3;

function cacheEduPdfDoc(bookId: string, doc: pdfjsLib.PDFDocumentProxy): void {
  eduPdfDocCache.delete(bookId);
  eduPdfDocCache.set(bookId, doc);
  while (eduPdfDocCache.size > EDU_PDF_CACHE_MAX) {
    const oldestKey = eduPdfDocCache.keys().next().value;
    if (!oldestKey) break;
    const oldestDoc = eduPdfDocCache.get(oldestKey);
    eduPdfDocCache.delete(oldestKey);
    void oldestDoc?.cleanup().catch(() => {});
  }
}

interface EducationOfflineReaderProps {
  book: EducationCatalogBook;
  initialChapterId?: string;
  initialPage?: number;
  isOfflineAvailable: boolean;
  onClose: () => void;
  onOpenBuiltInView?: (view: 'quran-nepali' | 'amma-para' | 'urdu-qaida' | 'arabi-hindi-kosh') => void;
}

interface ParsedChapterJsonBook {
  title?: string;
  titleRtl?: string;
  chapters?: SerializedCdcEducationChapter[];
}

function isJsonBufferBytes(bytes: ArrayBuffer | Uint8Array | null | undefined): boolean {
  if (!bytes || bytes.byteLength < 2) return false;
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const head = new TextDecoder('utf-8', { fatal: false })
    .decode(view.subarray(0, Math.min(view.byteLength, 32)))
    .trimStart();
  return head.startsWith('{') || head.startsWith('[');
}

type RtlBookBlock =
  | { kind: 'tiles'; items: string[] }
  | { kind: 'qa'; pairs: Array<{ label: string; text: string; isQuestion: boolean }> }
  | { kind: 'numbered'; heading?: string; items: string[] }
  | { kind: 'paragraph'; heading?: string; text: string };

/**
 * Formats raw Urdu / Arabic chapter text into real printed book-page blocks
 * instead of dumping single newline-separated lines vertically one-by-one.
 */
function parseRtlBookBlocks(rawText: string): RtlBookBlock[] {
  const sections = rawText
    .replace(/\r\n/g, '\n')
    .split(/\n\s*\n/)
    .map((s) => s.trim())
    .filter(Boolean);

  const blocks: RtlBookBlock[] = [];

  for (const section of sections) {
    const lines = section
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) continue;

    // 1. Q&A format (سوال: ... / جواب: ...)
    const qaLines = lines.filter((l) => /^(سوال|جواب)\s*[:：]/.test(l));
    if (qaLines.length >= 2 || (lines.length >= 2 && /^(سوال)\s*[:：]/.test(lines[0]))) {
      const pairs = lines.map((l) => {
        const m = l.match(/^(سوال|جواب)\s*[:：]\s*(.*)$/);
        if (m) {
          return { label: m[1], text: m[2].trim(), isQuestion: m[1] === 'سوال' };
        }
        return { label: '', text: l, isQuestion: false };
      });
      blocks.push({ kind: 'qa', pairs });
      continue;
    }

    // 2. Alphabet rows or dot-separated word tiles (e.g. "ا  ب  پ  ت" or "اَب · رَب · سَب")
    const hasDotSeparated = lines.some((l) => /\s*·\s*/.test(l));
    const looksLikeSpacedLetters = lines.every(
      (l) => !/[۔؟]/.test(l) && /\s{2,}/.test(l) && l.split(/\s{2,}/).length >= 3
    );
    if (hasDotSeparated || looksLikeSpacedLetters) {
      const items: string[] = [];
      for (const l of lines) {
        const parts = hasDotSeparated
          ? l.split(/\s*·\s*/).map((p) => p.trim()).filter(Boolean)
          : l.split(/\s{2,}/).map((p) => p.trim()).filter(Boolean);
        items.push(...parts);
      }
      if (items.length > 0) {
        blocks.push({ kind: 'tiles', items });
        continue;
      }
    }

    // 3. Numbered list (optional heading line ending with ":" + ١. ٢. ٣. or 1. 2. 3.)
    let heading: string | undefined;
    let bodyLines = lines;
    if (lines.length >= 2 && /[:：]\s*$/.test(lines[0])) {
      heading = lines[0];
      bodyLines = lines.slice(1);
    }
    const numberedCount = bodyLines.filter((l) => /^([٠-٩0-9]+|[۰-۹]+)\s*[.۔)）]\s*/.test(l)).length;
    if (numberedCount >= 2 && numberedCount >= Math.ceil(bodyLines.length * 0.6)) {
      blocks.push({ kind: 'numbered', heading, items: bodyLines });
      continue;
    }

    // 4. Short dash-pair glossary lines (e.g. "هٰذَا كِتَابٌ — یہ ایک کتاب ہے۔")
    const dashPairCount = bodyLines.filter((l) => l.includes(' — ') && l.length <= 75).length;
    if (bodyLines.length >= 3 && dashPairCount >= Math.ceil(bodyLines.length * 0.7)) {
      blocks.push({ kind: 'numbered', heading, items: bodyLines });
      continue;
    }

    // 5. Flowing printed book prose paragraph (join single newlines cleanly so text flows across the full book line!)
    blocks.push({
      kind: 'paragraph',
      heading,
      text: bodyLines.join(' '),
    });
  }

  return blocks;
}

export const EducationOfflineReader: React.FC<EducationOfflineReaderProps> = ({
  book,
  initialChapterId,
  initialPage,
  isOfflineAvailable,
  onClose,
  onOpenBuiltInView,
}) => {
  const { preferredLanguage } = useSchool();
  const isNe = preferredLanguage === 'ne';
  const isUr = preferredLanguage === 'ur';
  const tr = (ne: string, en: string, ur: string) => (isUr ? ur : isNe ? ne : en);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sourceMode, setSourceMode] = useState<'offline' | 'online-stream'>('offline');

  // PDF reader state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pdfContainerRef = useRef<HTMLDivElement | null>(null);
  const activeRenderTaskRef = useRef<{ cancel: () => void; promise: Promise<void> } | null>(null);
  const actualRenderedScaleRef = useRef<number>(1);
  const pdfDocRef = useRef<PDFDocumentProxy | null>(null);
  const [resolvedFormat, setResolvedFormat] = useState<EducationCatalogBook['format']>(book.format);
  const [totalPages, setTotalPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(initialPage && initialPage > 0 ? initialPage : 1);
  const [pageJumpInput, setPageJumpInput] = useState<string>(String(initialPage && initialPage > 0 ? initialPage : 1));
  const [fitMode, setFitMode] = useState<'page' | 'width' | 'custom'>('page');
  const [zoom, setZoom] = useState(1);
  const [displayedZoomPct, setDisplayedZoomPct] = useState(100);
  const [stageSize, setStageSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [renderingPage, setRenderingPage] = useState(false);

  useEffect(() => {
    setPageJumpInput(String(currentPage));
  }, [currentPage]);

  // Chapter-JSON reader state
  const [chapters, setChapters] = useState<SerializedCdcEducationChapter[]>(book.chapters || []);
  const [activeChapterId, setActiveChapterId] = useState<string>(
    initialChapterId || book.chapters?.[0]?.id || ''
  );
  const [bookFontPx, setBookFontPx] = useState<number>(20);
  const [bookViewMode, setBookViewMode] = useState<'bilingual' | 'book-only'>('bilingual');

  // Quiz state for chapter-JSON books
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  // Independent Islamic learning state (bookmarks, notes, progress)
  const [learningState, setLearningState] = useState<IslamicLearningState | null>(null);
  const [noteInput, setNoteInput] = useState('');
  const [sideTab, setSideTab] = useState<'chapters' | 'bookmarks' | 'notes'>('chapters');

  const isIslamic = book.module === 'islamic';
  const isRtl = book.rtl || isRtlLanguage(book.language);
  const isUrduBook = book.language === 'ur' || (isRtl && (book.languages || []).includes('ur'));

  // Protect active reading from mid-read update replacement
  useEffect(() => {
    setActiveReadingBookId(book.id);
    return () => {
      setActiveReadingBookId(null);
    };
  }, [book.id]);

  // Load independent Islamic bookmarks/notes/progress
  useEffect(() => {
    if (!isIslamic) return;
    let alive = true;
    void loadIslamicLearningState().then((st) => {
      if (!alive) return;
      setLearningState(st);
      const prog = st.progressByBook[book.id];
      if (!initialPage && prog?.lastPage && prog.lastPage > 1) {
        setCurrentPage(prog.lastPage);
      }
      if (!initialChapterId && prog?.lastChapterId) {
        setActiveChapterId(prog.lastChapterId);
      }
    });
    return () => {
      alive = false;
    };
  }, [book.id, initialChapterId, initialPage, isIslamic]);

  // Load book bytes strictly from IndexedDB first (100% offline), fallback to direct server stream if online
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    const loadBook = async () => {
      try {
        let bytes = await getOfflineBookFile(book.id);
        let usedMode: 'offline' | 'online-stream' = 'offline';
        let fallbackJsonBytes: ArrayBuffer | null = null;

        // Guard against HTML blobs; allow both %PDF and bundled CDC chapter-JSON
        if (bytes && looksLikeHtmlBytes(bytes)) {
          bytes = null;
        }
        if (bytes && book.format === 'pdf' && !isValidPdfBytes(bytes)) {
          if (isJsonBufferBytes(bytes)) {
            fallbackJsonBytes = bytes;
          }
          bytes = null;
        }

        // Fast local fallback for School CDC textbooks (check real local PDF first!)
        const cdcItem = getCdcFallbackInfoForBookId(book.id);
        const hasBundledCdc = Boolean(cdcItem || getBundledCdcTextbook(book.id, { fileName: book.fileName, title: book.title }));

        if (!bytes && cdcItem) {
          const localCdc = await getPdfLocally(cdcItem.id, {
            fileName: cdcItem.fileName,
            title: cdcItem.titleNe,
          });
          if (localCdc && isValidPdfBytes(localCdc)) {
            bytes = localCdc;
            usedMode = 'offline';
          }
        }

        // Fast local bundle for built-in Islamic books (100% offline, zero server dependency)
        if (!bytes && isBundledIslamicBookId(book.id)) {
          const localBundle = await loadBundledIslamicBookBytes(book.id);
          if (localBundle) {
            bytes = localBundle;
            usedMode = 'offline';
          }
        }

        // Try downloading/streaming the FULL 200-300 page PDF when online before falling back to short JSON summary
        if (!bytes && (typeof navigator === 'undefined' || navigator.onLine)) {
          try {
            const resp = await fetch(`/api/education-hub/books/${encodeURIComponent(book.id)}/file`, {
              cache: 'no-store',
            });
            if (resp.ok && !isHtmlContentType(resp.headers.get('content-type'))) {
              const candidate = await resp.arrayBuffer();
              if (
                !looksLikeHtmlBytes(candidate) &&
                (book.format !== 'pdf' || isValidPdfBytes(candidate) || isJsonBufferBytes(candidate))
              ) {
                bytes = candidate;
                usedMode = 'online-stream';
              }
            }
          } catch {
            // Handled below
          }

          // Fallback for School CDC PDFs via resilient CDC fetcher
          if (!bytes && book.format === 'pdf' && cdcItem) {
            try {
              const fetched = await fetchOfficialCdcBookPdf({
                bookId: cdcItem.id,
                pdfUrl: cdcItem.pdfUrl,
                fileName: cdcItem.fileName,
              });
              bytes = fetched.buffer;
              usedMode = 'online-stream';
            } catch {
              // Handled cleanly by offline bundled summary fallback below
            }
          }

          if (bytes && book.format === 'pdf' && isValidPdfBytes(bytes)) {
            void savePdfLocally(book.id, bytes.slice(0), {
              fileName: book.fileName,
              title: book.titleSecondary || book.title,
            }).catch(() => {});
          }
        }

        // Offline / network-unavailable fallback: use stored summary JSON or bundled Text + Stickers
        if (!bytes && fallbackJsonBytes) {
          bytes = fallbackJsonBytes;
          usedMode = 'offline';
        }
        if (!bytes && hasBundledCdc) {
          const bundledJson = getBundledCdcTextbookJsonBytes(cdcItem?.id || book.id);
          if (bundledJson) {
            bytes = bundledJson;
            usedMode = 'offline';
          }
        }

        if (!bytes) {
          if (typeof navigator !== 'undefined' && !navigator.onLine) {
            throw new Error(
              'This book is not downloaded on this device yet. Connect to the internet and download it for 100% offline reading.'
            );
          }
          throw new Error(
            book.format === 'pdf'
              ? 'Could not load this textbook right now. Please open it from Digital Book Library.'
              : 'Book file is currently unavailable. Please open the built-in reader or download the book offline.'
          );
        }

        if (cancelled) return;
        setSourceMode(usedMode);

        const isPdfPayload = book.format === 'pdf' && isValidPdfBytes(bytes);
        setResolvedFormat(isPdfPayload ? 'pdf' : 'chapter-json');

        if (isPdfPayload) {
          let doc = eduPdfDocCache.get(book.id);
          if (doc) {
            cacheEduPdfDoc(book.id, doc);
          } else {
            const params = getPdfJsDocumentParams(new Uint8Array(bytes));
            const loadingTask = pdfjsLib.getDocument(params);
            doc = await loadingTask.promise;
            cacheEduPdfDoc(book.id, doc);
          }
          if (cancelled) return;
          pdfDocRef.current = doc;
          setTotalPages(doc.numPages);
          setCurrentPage((prev) => Math.min(Math.max(1, prev), doc.numPages));
        } else {
          // JSON-based book (chapter-json, CDC bundled text+stickers, quran-json, amma-para-json, qaida-json)
          if (looksLikeHtmlBytes(bytes)) {
            throw new Error('This book could not be read from the server. Please use the offline built-in reader.');
          }
          const text = new TextDecoder('utf-8').decode(bytes);
          let parsed: ParsedChapterJsonBook = {};
          try {
            parsed = JSON.parse(text) as ParsedChapterJsonBook;
          } catch {
            parsed = {};
          }
          const loadedChapters =
            Array.isArray(parsed.chapters) && parsed.chapters.length > 0
              ? parsed.chapters
              : book.chapters || [];
          setChapters(loadedChapters);
          if (loadedChapters.length > 0) {
            setActiveChapterId((prev) =>
              loadedChapters.some((c) => c.id === prev) ? prev : loadedChapters[0].id
            );
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to open this book.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadBook();

    return () => {
      cancelled = true;
      pdfDocRef.current = null;
    };
  }, [book.id, book.format]);

  // Observe PDF container dimensions so books auto-fit cleanly on phone, tablet, and desktop resize
  useEffect(() => {
    const el = pdfContainerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    let timer: number | null = null;
    const measure = () => {
      const nextW = Math.round(el.clientWidth);
      const nextH = Math.round(el.clientHeight);
      setStageSize((prev) =>
        Math.abs(prev.w - nextW) > 6 || Math.abs(prev.h - nextH) > 6
          ? { w: nextW, h: nextH }
          : prev
      );
    };
    measure();
    const ro = new ResizeObserver(() => {
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(measure, 60);
    });
    ro.observe(el);
    return () => {
      if (timer) window.clearTimeout(timer);
      ro.disconnect();
    };
  }, [resolvedFormat, loading]);

  // Render active PDF page onto canvas safely with auto-fit sizing & PDF.js v6 high-DPI white background
  useEffect(() => {
    if (resolvedFormat !== 'pdf' || loading || !pdfDocRef.current || !canvasRef.current) return;
    let cancelled = false;
    let localRenderTask: { cancel: () => void; promise: Promise<void> } | null = null;
    setRenderingPage(true);

    const render = async () => {
      try {
        if (activeRenderTaskRef.current) {
          const prevTask = activeRenderTaskRef.current;
          activeRenderTaskRef.current = null;
          try {
            prevTask.cancel();
            await prevTask.promise;
          } catch {
            // Expected cancellation during rapid page turn
          }
          if (cancelled) return;
        }

        const doc = pdfDocRef.current;
        if (!doc) return;
        const page = await doc.getPage(currentPage);
        if (cancelled) return;

        const baseViewport = page.getViewport({ scale: 1 });
        let effectiveScale = zoom;
        if (fitMode !== 'custom' && pdfContainerRef.current) {
          const isNarrow = pdfContainerRef.current.clientWidth < 640;
          const padX = isNarrow ? 12 : 24;
          const padY = isNarrow ? 12 : 20;
          const availW = Math.max(240, pdfContainerRef.current.clientWidth - padX);
          const availH = Math.max(280, pdfContainerRef.current.clientHeight - padY);
          if (fitMode === 'width') {
            const targetW = isNarrow ? availW : Math.min(availW, 920);
            effectiveScale = Math.max(0.4, Math.min(2.2, targetW / baseViewport.width));
          } else {
            effectiveScale = Math.max(
              0.35,
              Math.min(2.2, Math.min(availW / baseViewport.width, availH / baseViewport.height))
            );
          }
        }

        actualRenderedScaleRef.current = effectiveScale;
        setDisplayedZoomPct(Math.round(effectiveScale * 100));

        const viewport = page.getViewport({ scale: effectiveScale });
        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;

        localRenderTask = renderPdfPageToCanvas({
          page,
          canvas,
          viewport,
          setCssSize: true,
        });
        activeRenderTaskRef.current = localRenderTask;
        await localRenderTask.promise;
        if (activeRenderTaskRef.current === localRenderTask) {
          activeRenderTaskRef.current = null;
        }
      } catch {
        // non-fatal render abort during rapid page turn
      } finally {
        if (!cancelled) setRenderingPage(false);
      }
    };

    void render();
    return () => {
      cancelled = true;
      localRenderTask?.cancel();
    };
  }, [resolvedFormat, currentPage, zoom, fitMode, stageSize.w, stageSize.h, loading]);

  // Persist last page / chapter progress for Islamic books
  useEffect(() => {
    if (!isIslamic || loading) return;
    void recordIslamicBookProgress(book, {
      lastPage: currentPage,
      lastChapterId: activeChapterId || undefined,
    }).then(setLearningState);
  }, [isIslamic, loading, book, currentPage, activeChapterId]);

  const activeChapter = useMemo(
    () => chapters.find((c) => c.id === activeChapterId) || chapters[0] || null,
    [chapters, activeChapterId]
  );

  const bookBookmarks = useMemo(
    () => (learningState?.bookmarks || []).filter((b) => b.bookId === book.id),
    [learningState, book.id]
  );

  const bookNotes = useMemo(
    () => (learningState?.notes || []).filter((n) => n.bookId === book.id),
    [learningState, book.id]
  );

  const isCurrentBookmarked = useMemo(
    () =>
      bookBookmarks.some(
        (b) =>
          b.pageNumber === currentPage && (b.chapterId || '') === (activeChapter?.id || '')
      ),
    [bookBookmarks, currentPage, activeChapter]
  );

  const handleToggleBookmark = async () => {
    if (!isIslamic) return;
    const label =
      book.format === 'pdf'
        ? `Page ${currentPage}`
        : activeChapter
          ? `Ch ${activeChapter.number}: ${activeChapter.title}`
          : `Page ${currentPage}`;
    const updated = await toggleIslamicBookmark({
      bookId: book.id,
      chapterId: activeChapter?.id,
      pageNumber: currentPage,
      label,
    });
    setLearningState(updated);
  };

  const handleAddNote = async () => {
    if (!isIslamic || !noteInput.trim()) return;
    const updated = await addIslamicNote({
      bookId: book.id,
      chapterId: activeChapter?.id,
      pageNumber: currentPage,
      text: noteInput.trim(),
    });
    setLearningState(updated);
    setNoteInput('');
  };

  const handleMarkChapterComplete = async () => {
    if (!isIslamic || !activeChapter) return;
    const updated = await recordIslamicBookProgress(book, {
      lastChapterId: activeChapter.id,
      completedChapterIds: [activeChapter.id],
    });
    setLearningState(updated);
  };

  const handleSubmitChapterQuiz = async () => {
    if (!activeChapter?.quiz?.length) return;
    let score = 0;
    activeChapter.quiz.forEach((q) => {
      if (quizAnswers[q.id] === q.correctIndex) score += 1;
    });
    setQuizSubmitted(true);
    if (isIslamic) {
      const updated = await recordIslamicQuizResult({
        bookId: book.id,
        chapterId: activeChapter.id,
        score,
        total: activeChapter.quiz.length,
      });
      setLearningState(updated);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-lg overflow-hidden">
      {/* Top Reader Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold transition"
          >
            <ArrowLeft className="w-4 h-4" />
            {isNe ? 'पछाडि' : 'Back'}
          </button>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold truncate">{book.title}</h2>
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-emerald-100/90">
              <span>
                {book.module === 'islamic'
                  ? isNe ? 'इस्लामिक शिक्षा' : 'ISLAMIC EDUCATION'
                  : isNe ? 'विद्यालय शिक्षा' : 'SCHOOL EDUCATION'}
              </span>
              <span>•</span>
              <span>{book.classLabel}</span>
              <span>•</span>
              <span>{book.subjectName}</span>
              <span>•</span>
              <span>v{book.version}</span>
              <span>•</span>
              <span className="inline-flex items-center gap-1 font-semibold">
                {sourceMode === 'offline' ? (
                  <>
                    <WifiOff className="w-3 h-3 text-emerald-300" />
                    {isNe ? '१००% अफलाइन पढाइ' : 'Reading 100% Offline'}
                  </>
                ) : (
                  isNe ? 'अनलाइन स्ट्रिम' : 'Online Stream'
                )}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {book.builtInView && onOpenBuiltInView && (
            <button
              type="button"
              onClick={() => onOpenBuiltInView(book.builtInView!)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold transition"
            >
              <BookOpen className="w-3.5 h-3.5" />
              {isNe ? 'पूर्ण इन्टरएक्टिभ किताब खोल्नुहोस्' : 'Open Full Interactive Book'}
            </button>
          )}
          {!isOfflineAvailable && (
            <button
              type="button"
              onClick={() => enqueueBooksForDownload([book])}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-bold transition"
            >
              <Download className="w-3.5 h-3.5" />
              {isNe ? 'अफलाइन सेभ गर्नुहोस्' : 'Save Offline'} ({formatBytesReadable(book.fileSizeBytes)})
            </button>
          )}
          {isIslamic && (
            <button
              type="button"
              onClick={() => void handleToggleBookmark()}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                isCurrentBookmarked
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-white/15 hover:bg-white/25 text-white'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              {isCurrentBookmarked
                ? isNe ? 'बुकमार्क छ' : 'Bookmarked'
                : isNe ? 'बुकमार्क' : 'Bookmark'}
            </button>
          )}
        </div>
      </div>

      {/* Main Reader Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[540px]">
        {/* Left Content Pane */}
        <div className="lg:col-span-8 xl:col-span-9 p-4 bg-slate-50 dark:bg-slate-950 flex flex-col">
          {loading ? (
            <div className="flex-1 flex flex-col items-center justify-center py-20 gap-3 text-slate-500">
              <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
              <p className="text-sm font-semibold">
                {isNe
                  ? 'MY SMART SCHOOL भित्र किताब लोड हुँदैछ...'
                  : 'Loading book directly inside MY SMART SCHOOL...'}
              </p>
            </div>
          ) : error ? (
            <div className="flex-1 flex flex-col items-center justify-center py-16 px-4 text-center gap-3">
              <FileText className="w-10 h-10 text-rose-500" />
              <p className="text-sm font-bold text-rose-700 dark:text-rose-300 max-w-md">{error}</p>
              <button
                type="button"
                onClick={() => enqueueBooksForDownload([book])}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                <Download className="w-4 h-4" />
                {isNe ? 'अफलाइनको लागि डाउनलोड गर्नुहोस्' : 'Download Now for Offline Use'}
              </button>
            </div>
          ) : resolvedFormat === 'pdf' ? (
            <div className="flex flex-col gap-3 flex-1">
              {/* PDF Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 disabled:opacity-40"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const parsed = Number(pageJumpInput);
                      if (!Number.isNaN(parsed) && totalPages > 0) {
                        setCurrentPage(Math.max(1, Math.min(totalPages, Math.floor(parsed))));
                      }
                    }}
                    className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200"
                  >
                    <span>{isNe ? 'पाना' : 'Page'}</span>
                    <input
                      type="text"
                      value={pageJumpInput}
                      onChange={(e) => setPageJumpInput(e.target.value)}
                      className="w-12 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 py-0.5 text-center font-mono text-xs font-bold"
                      aria-label="Jump to page number"
                    />
                    <span>/ {totalPages}</span>
                  </form>
                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 disabled:opacity-40"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setFitMode('page')}
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-bold transition ${
                      fitMode === 'page'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                    title="Auto Fit Whole Page"
                  >
                    <Scan className="w-3.5 h-3.5" />
                    <span>Auto Fit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFitMode('width')}
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-bold transition ${
                      fitMode === 'width'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                    title="Fit Width"
                  >
                    <MoveHorizontal className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Width</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const base = fitMode === 'custom' ? zoom : actualRenderedScaleRef.current;
                      setFitMode('custom');
                      setZoom(Math.max(0.4, Number((base - 0.15).toFixed(2))));
                    }}
                    className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800"
                    title="Zoom Out"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>
                  <span className="text-xs font-mono font-bold w-11 text-center">
                    {displayedZoomPct}%
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const base = fitMode === 'custom' ? zoom : actualRenderedScaleRef.current;
                      setFitMode('custom');
                      setZoom(Math.min(2.4, Number((base + 0.15).toFixed(2))));
                    }}
                    className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800"
                    title="Zoom In"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* PDF Canvas */}
              <div
                ref={pdfContainerRef}
                className={`relative flex-1 flex justify-center bg-slate-200/70 dark:bg-slate-900 rounded-xl p-1.5 sm:p-3 h-[calc(100vh-210px)] min-h-[420px] ${
                  fitMode === 'page' ? 'items-center overflow-hidden' : 'items-start overflow-auto'
                }`}
              >
                {renderingPage && (
                  <div className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-slate-900/80 text-white text-[11px] font-semibold flex items-center gap-1.5">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    Rendering...
                  </div>
                )}
                <canvas ref={canvasRef} className="block shadow-md bg-white rounded-lg ring-1 ring-slate-900/5" />
              </div>
            </div>
          ) : (
            /* Chapter-JSON & Structured Islamic Book Offline Reader */
            <div className="flex flex-col gap-4 flex-1">
              {book.builtInView && onOpenBuiltInView && (
                <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                      Dedicated Interactive Offline Mushaf / Qaida Reader Ready
                    </p>
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-300 mt-0.5">
                      Open the complete full-page Arabic RTL + Nepali translation viewer directly offline.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenBuiltInView(book.builtInView!)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm"
                  >
                    <BookOpen className="w-4 h-4" />
                    Launch Full Interactive Reader
                  </button>
                </div>
              )}

              {activeChapter ? (() => {
                const activeChIdx = Math.max(0, chapters.findIndex((c) => c.id === activeChapter.id));
                const prevCh = activeChIdx > 0 ? chapters[activeChIdx - 1] : null;
                const nextCh = activeChIdx < chapters.length - 1 ? chapters[activeChIdx + 1] : null;
                const rtlBlocks = activeChapter.contentRtl
                  ? parseRtlBookBlocks(activeChapter.contentRtl)
                  : [];
                const rtlFontFamily = isUrduBook
                  ? "'Noto Nastaliq Urdu', 'Noto Naskh Arabic', serif"
                  : "'Amiri', 'Noto Naskh Arabic', serif";

                return (
                  <div className="flex flex-col gap-3">
                    {/* Book-Page Reading Controls Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200/80 bg-white px-3 py-2 shadow-2xs dark:border-slate-700 dark:bg-slate-900">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded-lg bg-emerald-100 px-2.5 py-1 text-[11px] font-extrabold text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
                          {tr(
                            `अध्याय ${activeChIdx + 1} / ${Math.max(1, chapters.length)}`,
                            `Lesson ${activeChIdx + 1} / ${Math.max(1, chapters.length)}`,
                            `سبق ${activeChIdx + 1} / ${Math.max(1, chapters.length)}`
                          )}
                        </span>
                        <div className="inline-flex items-center rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
                          <button
                            type="button"
                            onClick={() => setBookViewMode('bilingual')}
                            className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
                              bookViewMode === 'bilingual'
                                ? 'bg-white text-emerald-800 shadow-2xs dark:bg-slate-700 dark:text-emerald-200'
                                : 'text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {tr('किताब + अनुवाद', 'Book + Meaning', 'کتاب + ترجمہ')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setBookViewMode('book-only')}
                            className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
                              bookViewMode === 'book-only'
                                ? 'bg-white text-emerald-800 shadow-2xs dark:bg-slate-700 dark:text-emerald-200'
                                : 'text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {tr('किताब मात्र', 'Book Page Only', 'صرف کتاب')}
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setBookFontPx((p) => Math.max(15, p - 2))}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          title="Smaller Text"
                        >
                          A-
                        </button>
                        <span className="text-[11px] font-mono font-bold text-slate-500 w-9 text-center">
                          {bookFontPx}px
                        </span>
                        <button
                          type="button"
                          onClick={() => setBookFontPx((p) => Math.min(28, p + 2))}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          title="Larger Text"
                        >
                          A+
                        </button>
                        {isIslamic && (
                          <button
                            type="button"
                            onClick={() => void handleMarkChapterComplete()}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-200 dark:bg-emerald-900/50 dark:text-emerald-200 transition"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {learningState?.progressByBook[book.id]?.completedChapterIds?.includes(activeChapter.id)
                              ? tr('सकियो', 'Done', 'مکمل')
                              : tr('पढिसकेँ', 'Complete', 'مکمل کریں')}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* REAL PRINTED BOOK PAGE FRAME */}
                    <article className="rounded-2xl border-2 border-emerald-800/35 bg-[#FFFDF5] p-1.5 shadow-md dark:border-emerald-800/70 dark:bg-slate-900">
                      <div className="rounded-xl border border-amber-400/60 bg-[#FFFDF8] px-4 py-4 sm:px-7 sm:py-6 space-y-5 dark:border-emerald-900/60 dark:bg-slate-950/70">
                        {/* Printed Book Running Header */}
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-emerald-800/20 pb-3 dark:border-emerald-800/50">
                          <div className="min-w-0">
                            <span className="inline-block rounded-md bg-emerald-800 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-200">
                              {tr(
                                `अध्याय ${activeChapter.number}`,
                                `Chapter ${activeChapter.number}`,
                                `سبق نمبر ${activeChapter.number}`
                              )}
                            </span>
                            <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white mt-1 leading-snug">
                              {activeChapter.title}
                            </h3>
                          </div>
                          {activeChapter.titleRtl && (
                            <p
                              dir="rtl"
                              lang={isUrduBook ? 'ur' : 'ar'}
                              className="text-xl sm:text-2xl font-bold text-emerald-900 dark:text-emerald-300 text-right leading-relaxed"
                              style={{ fontFamily: rtlFontFamily }}
                            >
                              {activeChapter.titleRtl}
                            </p>
                          )}
                        </div>

                        {/* Authentic RTL Printed Book Content (Flowing Paragraphs, 2-Column Grids, Q&A Cards, Qaida Tiles) */}
                        {rtlBlocks.length > 0 && (
                          <div
                            dir="rtl"
                            lang={isUrduBook ? 'ur' : 'ar'}
                            className="space-y-4 text-right text-slate-900 dark:text-amber-50"
                            style={{
                              fontFamily: rtlFontFamily,
                              fontSize: `${bookFontPx}px`,
                              lineHeight: isUrduBook ? 2.25 : 2.0,
                            }}
                          >
                            {rtlBlocks.map((block, bIdx) => {
                              if (block.kind === 'tiles') {
                                return (
                                  <div
                                    key={bIdx}
                                    className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 py-1"
                                  >
                                    {block.items.map((item, iIdx) => (
                                      <div
                                        key={iIdx}
                                        className="flex items-center justify-center rounded-xl border border-amber-300/70 bg-amber-50/70 px-2.5 py-2 text-center font-bold text-slate-900 shadow-2xs dark:border-slate-700 dark:bg-slate-900 dark:text-amber-100"
                                        style={{ lineHeight: isUrduBook ? 1.9 : 1.65 }}
                                      >
                                        {item}
                                      </div>
                                    ))}
                                  </div>
                                );
                              }

                              if (block.kind === 'qa') {
                                return (
                                  <div
                                    key={bIdx}
                                    className="rounded-xl border border-emerald-200/80 bg-emerald-50/35 px-4 py-3 space-y-2 dark:border-emerald-900/50 dark:bg-slate-900/80"
                                  >
                                    {block.pairs.map((pair, pIdx) => (
                                      <p key={pIdx} className="leading-[2.15]">
                                        {pair.label && (
                                          <span
                                            className={`ml-2 inline-block rounded-md px-2 py-0 text-[0.78em] font-bold ${
                                              pair.isQuestion
                                                ? 'bg-emerald-800 text-amber-100'
                                                : 'bg-amber-200/80 text-emerald-950 dark:bg-amber-900/60 dark:text-amber-100'
                                            }`}
                                          >
                                            {pair.label}:
                                          </span>
                                        )}
                                        <span className={pair.isQuestion ? 'font-bold text-emerald-950 dark:text-emerald-200' : ''}>
                                          {pair.text}
                                        </span>
                                      </p>
                                    ))}
                                  </div>
                                );
                              }

                              if (block.kind === 'numbered') {
                                return (
                                  <div key={bIdx} className="space-y-2">
                                    {block.heading && (
                                      <p className="font-bold text-emerald-900 dark:text-emerald-300 border-b border-amber-200/70 pb-1 dark:border-slate-800">
                                        {block.heading}
                                      </p>
                                    )}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2">
                                      {block.items.map((item, iIdx) => (
                                        <div
                                          key={iIdx}
                                          className="rounded-lg border border-amber-200/60 bg-amber-50/40 px-3 py-1.5 dark:border-slate-800 dark:bg-slate-900/70"
                                        >
                                          {item}
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                );
                              }

                              return (
                                <div key={bIdx} className="space-y-1">
                                  {block.heading && (
                                    <p className="font-bold text-emerald-900 dark:text-emerald-300">
                                      {block.heading}
                                    </p>
                                  )}
                                  <p className="text-justify leading-[2.25]">{block.text}</p>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Illustrated CDC Stickers & Picture Strip (when bundled) */}
                        {((activeChapter.stickers && activeChapter.stickers.length > 0) || activeChapter.imageUrl) && (
                          <div className="flex flex-wrap items-center gap-3">
                            {(activeChapter.stickers || []).map((stk, sIdx) => (
                              <CdcStickerBadge
                                key={`${stk.stickerId}_${sIdx}`}
                                stickerId={stk.stickerId as CdcStickerId}
                                label={stk.label}
                                sublabel={stk.sublabel}
                                size="sm"
                              />
                            ))}
                            {activeChapter.imageUrl && (
                              <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xs dark:border-slate-700 dark:bg-slate-800">
                                <img
                                  src={activeChapter.imageUrl}
                                  alt={activeChapter.imageCaption || activeChapter.title}
                                  className="h-16 w-20 rounded-lg object-cover"
                                />
                                {activeChapter.imageCaption && (
                                  <span className="max-w-[140px] pr-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                                    {activeChapter.imageCaption}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Main LTR Printed Lesson Text (for Nepali / English / School Textbooks) */}
                        {rtlBlocks.length === 0 && activeChapter.content && (
                          <div className="space-y-4">
                            <div
                              className="whitespace-pre-line font-medium text-slate-800 dark:text-slate-100 leading-relaxed"
                              style={{ fontSize: `${Math.max(15, bookFontPx - 2)}px`, lineHeight: 1.8 }}
                            >
                              {activeChapter.content}
                            </div>
                            {activeChapter.exampleBox && (
                              <div className="rounded-xl border border-amber-300/80 bg-amber-50/75 px-4 py-3 dark:border-amber-800/60 dark:bg-amber-950/30">
                                <p className="text-xs font-extrabold text-amber-900 dark:text-amber-300">
                                  {activeChapter.exampleBox.title}
                                </p>
                                <pre className="mt-1 whitespace-pre-wrap font-mono text-xs text-slate-800 dark:text-amber-100">
                                  {activeChapter.exampleBox.content}
                                </pre>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Optional Bilingual Explanations (Hidden in Pure Book Page Mode) */}
                        {rtlBlocks.length > 0 && bookViewMode === 'bilingual' && (
                          <div className="space-y-3 pt-3 border-t border-amber-200/80 dark:border-slate-800">
                            {activeChapter.translationNe && (
                              <div className="rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200/70 dark:border-sky-800 px-4 py-3">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-sky-800 dark:text-sky-300 mb-1">
                                  {tr('नेपाली अनुवाद / व्याख्या', 'Nepali Translation', 'نیپالی ترجمہ')}
                                </p>
                                <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                                  {activeChapter.translationNe}
                                </p>
                              </div>
                            )}

                            {activeChapter.content && (
                              <div
                                dir={isRtl && !activeChapter.contentRtl ? 'rtl' : 'ltr'}
                                className={`rounded-xl bg-slate-50/90 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 px-4 py-3 text-sm leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-line ${
                                  isRtl && !activeChapter.contentRtl ? 'text-right text-lg leading-[2.1]' : ''
                                }`}
                              >
                                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                                  {tr('अङ्ग्रेजी सारांश', 'English Explanation', 'انگریزی وضاحت')}
                                </p>
                                {activeChapter.content}
                              </div>
                            )}
                          </div>
                        )}

                        {activeChapter.summary && !activeChapter.content && !activeChapter.contentRtl && (
                          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                            {activeChapter.summary}
                          </p>
                        )}

                        {/* Printed Book Page Footer & Prev/Next Chapter Turn */}
                        <div className="flex items-center justify-between gap-2 border-t border-amber-300/60 pt-3 dark:border-slate-800">
                          <button
                            type="button"
                            disabled={!prevCh}
                            onClick={() => {
                              if (!prevCh) return;
                              setActiveChapterId(prevCh.id);
                              setQuizAnswers({});
                              setQuizSubmitted(false);
                            }}
                            className="inline-flex items-center gap-1 rounded-xl border border-emerald-700/30 bg-white px-3 py-1.5 text-xs font-bold text-emerald-900 hover:bg-emerald-50 disabled:opacity-35 dark:border-slate-700 dark:bg-slate-800 dark:text-emerald-200"
                          >
                            <ChevronLeft className="w-4 h-4" />
                            <span>{tr('अघिल्लो अध्याय', 'Previous', 'پچھلا سبق')}</span>
                          </button>

                          <span className="text-xs font-bold text-amber-900/80 dark:text-amber-300">
                            — {activeChIdx + 1} / {Math.max(1, chapters.length)} —
                          </span>

                          <button
                            type="button"
                            disabled={!nextCh}
                            onClick={() => {
                              if (!nextCh) return;
                              setActiveChapterId(nextCh.id);
                              setQuizAnswers({});
                              setQuizSubmitted(false);
                            }}
                            className="inline-flex items-center gap-1 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-35"
                          >
                            <span>{tr('अर्को अध्याय', 'Next', 'اگلا سبق')}</span>
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </article>

                    {/* Offline Chapter Quiz (if included in verified chapter-JSON) */}
                    {activeChapter.quiz && activeChapter.quiz.length > 0 && (
                      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-4 space-y-3">
                        <h4 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                          <HelpCircle className="w-4 h-4 text-emerald-600" />
                          {tr(
                            `अफलाइन अभ्यास क्विज (${activeChapter.quiz.length} प्रश्न)`,
                            `Offline Chapter Practice Quiz (${activeChapter.quiz.length} Questions)`,
                            `آف لائن مشقی کوئز (${activeChapter.quiz.length} سوالات)`
                          )}
                        </h4>
                        {activeChapter.quiz.map((q, qi) => (
                          <div
                            key={q.id}
                            className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2"
                          >
                            <p className="text-xs font-bold text-slate-900 dark:text-white">
                              {qi + 1}. {q.question}
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                              {q.options.map((opt, oi) => {
                                const selected = quizAnswers[q.id] === oi;
                                const isCorrect = quizSubmitted && oi === q.correctIndex;
                                const isWrongSelected = quizSubmitted && selected && oi !== q.correctIndex;
                                return (
                                  <button
                                    key={oi}
                                    type="button"
                                    onClick={() => {
                                      if (quizSubmitted) return;
                                      setQuizAnswers((prev) => ({ ...prev, [q.id]: oi }));
                                    }}
                                    className={`text-left px-3 py-2 rounded-lg text-xs font-semibold border transition ${
                                      isCorrect
                                        ? 'bg-emerald-100 border-emerald-500 text-emerald-900'
                                        : isWrongSelected
                                          ? 'bg-rose-100 border-rose-500 text-rose-900'
                                          : selected
                                            ? 'bg-sky-100 border-sky-500 text-sky-900'
                                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                                    }`}
                                  >
                                    {opt}
                                  </button>
                                );
                              })}
                            </div>
                            {quizSubmitted && q.explanation && (
                              <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                                {q.explanation}
                              </p>
                            )}
                          </div>
                        ))}
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleSubmitChapterQuiz()}
                            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                          >
                            {tr('उत्तर जाँच्नुहोस्', 'Check Answers Offline', 'جواب چیک کریں')}
                          </button>
                          {quizSubmitted && (
                            <button
                              type="button"
                              onClick={() => {
                                setQuizAnswers({});
                                setQuizSubmitted(false);
                              }}
                              className="px-3 py-2 rounded-xl bg-slate-200 dark:bg-slate-700 text-xs font-bold"
                            >
                              {tr('फेरि प्रयास', 'Retry Quiz', 'دوبارہ کوشش کریں')}
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })() : (
                <div className="p-6 text-center text-sm text-slate-500">
                  No chapters listed yet in this book metadata.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Side Study Panel (Chapters, Bookmarks, Personal Notes) */}
        <div className="lg:col-span-4 xl:col-span-3 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex flex-col">
          <div className="grid grid-cols-3 border-b border-slate-200 dark:border-slate-700 text-xs font-bold">
            <button
              type="button"
              onClick={() => setSideTab('chapters')}
              className={`py-2.5 text-center border-b-2 transition ${
                sideTab === 'chapters'
                  ? 'border-emerald-600 text-emerald-700 dark:text-emerald-400'
                  : 'border-transparent text-slate-500'
              }`}
            >
              Chapters ({chapters.length})
            </button>
            <button
              type="button"
              onClick={() => setSideTab('bookmarks')}
              className={`py-2.5 text-center border-b-2 transition ${
                sideTab === 'bookmarks'
                  ? 'border-emerald-600 text-emerald-700 dark:text-emerald-400'
                  : 'border-transparent text-slate-500'
              }`}
            >
              Bookmarks ({bookBookmarks.length})
            </button>
            <button
              type="button"
              onClick={() => setSideTab('notes')}
              className={`py-2.5 text-center border-b-2 transition ${
                sideTab === 'notes'
                  ? 'border-emerald-600 text-emerald-700 dark:text-emerald-400'
                  : 'border-transparent text-slate-500'
              }`}
            >
              Notes ({bookNotes.length})
            </button>
          </div>

          <div className="p-3 overflow-y-auto max-h-[540px] space-y-2 flex-1">
            {sideTab === 'chapters' && (
              <>
                {chapters.length === 0 ? (
                  <p className="text-xs text-slate-500 p-2">
                    Browse pages directly using the controls on the left.
                  </p>
                ) : (
                  chapters.map((ch) => {
                    const isDone =
                      learningState?.progressByBook[book.id]?.completedChapterIds?.includes(ch.id);
                    const isActive = activeChapter?.id === ch.id;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => {
                          setActiveChapterId(ch.id);
                          setQuizAnswers({});
                          setQuizSubmitted(false);
                          if (book.format === 'pdf' && ch.pageStart && ch.pageStart <= totalPages) {
                            setCurrentPage(ch.pageStart);
                          }
                        }}
                        className={`w-full text-left p-2.5 rounded-xl border transition ${
                          isActive
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-400 text-emerald-950 dark:text-emerald-100'
                            : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-emerald-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                            Ch {ch.number}
                            {ch.pageStart ? ` · p.${ch.pageStart}` : ''}
                          </span>
                          {isDone && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                        </div>
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-100 mt-0.5">
                          {ch.title}
                        </p>
                        {ch.titleRtl && (
                          <p
                            dir="rtl"
                            className="text-sm text-slate-600 dark:text-slate-300 mt-0.5"
                            style={{ fontFamily: "'Amiri', 'Noto Naskh Arabic', serif" }}
                          >
                            {ch.titleRtl}
                          </p>
                        )}
                      </button>
                    );
                  })
                )}
              </>
            )}

            {sideTab === 'bookmarks' && (
              <>
                {!isIslamic ? (
                  <p className="text-xs text-slate-500 p-2">
                    School Education books preserve their dedicated School PDF bookmarks inside the School Textbook Reader.
                  </p>
                ) : bookBookmarks.length === 0 ? (
                  <p className="text-xs text-slate-500 p-2">
                    No bookmarks yet. Click the Bookmark button above to save your reading spot offline.
                  </p>
                ) : (
                  bookBookmarks.map((bm) => (
                    <button
                      key={bm.id}
                      type="button"
                      onClick={() => {
                        if (bm.chapterId) setActiveChapterId(bm.chapterId);
                        if (bm.pageNumber) setCurrentPage(bm.pageNumber);
                      }}
                      className="w-full text-left p-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs font-semibold text-amber-950 dark:text-amber-200 flex items-center justify-between gap-2"
                    >
                      <span className="truncate">{bm.label}</span>
                      <Bookmark className="w-3.5 h-3.5 shrink-0 text-amber-600" />
                    </button>
                  ))
                )}
              </>
            )}

            {sideTab === 'notes' && (
              <div className="space-y-3">
                {!isIslamic ? (
                  <p className="text-xs text-slate-500 p-2">
                    School Education notes remain inside your existing School Study Companion.
                  </p>
                ) : (
                  <>
                    <div className="space-y-1.5">
                      <textarea
                        rows={3}
                        value={noteInput}
                        onChange={(e) => setNoteInput(e.target.value)}
                        placeholder="Write a study note for this chapter/page (saved offline)..."
                        className="w-full text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => void handleAddNote()}
                        disabled={!noteInput.trim()}
                        className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-bold"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Save Note Offline
                      </button>
                    </div>

                    {bookNotes.map((note) => (
                      <div
                        key={note.id}
                        className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-1"
                      >
                        <div className="flex items-center justify-between text-[10px] text-slate-500">
                          <span className="inline-flex items-center gap-1 font-bold">
                            <StickyNote className="w-3 h-3 text-emerald-600" />
                            Page {note.pageNumber || 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => void deleteIslamicNote(note.id).then(setLearningState)}
                            className="text-rose-500 hover:text-rose-700"
                            title="Delete note"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap">
                          {note.text}
                        </p>
                      </div>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
