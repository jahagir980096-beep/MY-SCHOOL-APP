import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Highlighter,
  Languages,
  Loader2,
  Maximize2,
  MessageSquareText,
  Minimize2,
  MoveHorizontal,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Pencil,
  Play,
  Printer,
  RotateCw,
  Scan,
  Search,
  Square,
  Trash2,
  Type as TypeIcon,
  Volume2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import type { PDFDocumentProxy } from 'pdfjs-dist/legacy/build/pdf.mjs';
import pdfWorkerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import { useSchool } from '../context/SchoolContext';
import { toNepaliClassLabel } from '../lib/classroomLogic';
import { dbPut } from '../lib/localDb';
import { fetchOfficialCdcBookPdf } from '../lib/cdcBookFetcher';
import {
  getPdfLocally,
  getPdfStreamUrlIfAvailable,
  matchCatalogBook,
  savePdfLocally,
} from '../lib/offlineStorage';
import { lookupWordOffline } from '../lib/offlineEngine';
import {
  extractOrderedTextFromPdfPage,
  getPdfJsDocumentParams,
  renderPdfPageToCanvas,
  runOfflineTesseractOcr,
  saveManualPageTextOffline,
  searchPdfPages,
  type PdfSearchMatch,
} from '../lib/pdfProcessor';
import { normalizeNepaliPdfText } from '../lib/preetiToUnicode';
import {
  getVoiceSettings,
  pauseOrResumeSpeaking,
  speakTextHybrid,
  stopSpeaking,
  subscribeVoiceSettings,
  subscribeVoiceState,
  updateVoiceSettings,
} from '../lib/voiceAndAi';
import { toNepaliDigits } from '../lib/nepalDateUtils';
import {
  buildAndSavePageStudyCompanion,
  buildBookParts,
  getCachedPageCompanion,
  type PageStudyCompanionData,
} from '../lib/pageStudyCompanion';
import { useUnsavedCancelGuard } from '../hooks/useUnsavedCancelGuard';
import { BookStudyCompanionPanel } from './BookStudyCompanionPanel';
import { CancelConfirmDialog } from './CancelConfirmDialog';
import { CdcIllustratedBookView } from './CdcIllustratedBookView';
import { getBundledCdcTextbook } from '../lib/cdcBundledTextbooks';
import { speakAssistantFast, subscribeVoiceAction } from '../lib/voiceAssistantEngine';
import { resolveApiUrl } from '../lib/apiBase';
import type { HighlightItem, StudyLanguage, TextChunk } from '../types';

if (typeof window !== 'undefined' && typeof pdfWorkerUrl === 'string' && pdfWorkerUrl.length > 0) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
}

// Fast in-memory LRU caches so reopening books & flipping pages is instant (0ms repeat parse)
const MAX_CACHED_PDF_DOCS = 3;
const pdfDocCache = new Map<string, PDFDocumentProxy>();
const pageTextCache = new Map<string, string>();

function rememberPdfDoc(bookId: string, doc: PDFDocumentProxy) {
  if (pdfDocCache.has(bookId)) {
    pdfDocCache.delete(bookId);
  }
  pdfDocCache.set(bookId, doc);
  while (pdfDocCache.size > MAX_CACHED_PDF_DOCS) {
    const oldestKey = pdfDocCache.keys().next().value;
    if (!oldestKey) break;
    const evicted = pdfDocCache.get(oldestKey);
    pdfDocCache.delete(oldestKey);
    void evicted?.cleanup().catch(() => {});
  }
}

function rememberPageText(key: string, text: string) {
  if (pageTextCache.has(key)) pageTextCache.delete(key);
  pageTextCache.set(key, text);
  if (pageTextCache.size > 120) {
    const oldest = pageTextCache.keys().next().value;
    if (oldest) pageTextCache.delete(oldest);
  }
}

/**
 * Safely detects classic browser Tesseract.js Devanagari OCR glitches
 * (e.g., decorative icons turned into "@", broken ASCII pairs like "IY" next to Nepali,
 * or stray closing quotes attached to a lone Devanagari consonant like "र”")
 * so users get a 1-tap hint to rescan cleanly with Gemini Vision without deleting data.
 */
function looksLikeCorruptedOcrText(text: string): boolean {
  if (!text || text.length < 18) return false;
  const devMatches = text.match(/[\u0900-\u097F]/g);
  if (!devMatches || devMatches.length < 12) return false;
  let score = 0;
  if (/(?:^|\n)\s*[@#%&*~$^|]+\s*[\u0900-\u097F\u0966-\u096F\d]/.test(text)) score += 2;
  if (/(?:^|[\s\n])[A-Z]{2,3}\s+[\u0900-\u097F]{2,}/.test(text) && !/\b(?:CDC|PDF|ISBN|URL|WWW|SMS|ATM|PIN|OK|TV|FM|AM|PM|ID|NO)\b/.test(text)) {
    score += 2;
  }
  if (/[\u0905-\u0939][”"»]\s+[\u0900-\u097F]/.test(text)) score += 2;
  if (/[\u0900-\u097F][|\\{}<>~`^][\u0900-\u097F]/.test(text)) score += 1;
  return score >= 2;
}

interface OfflineLookupResult {
  term: string;
  pronunciation: string;
  simpleMeaning: string;
  example: string;
  matchedPages: Array<{ bookTitle: string; pageNumber: number; snippet: string }>;
}

export const PdfReaderView: React.FC = () => {
  const {
    user,
    effectiveRole,
    books,
    chaptersByBook,
    chapterAssets,
    chapterStudyPacks,
    readingProgress,
    activeBookId,
    activeBookPage,
    setActiveView,
    goBack,
    openAiTeacherWithContext,
    openQaHubForBook,
    onlineAiStatus,
    loadChaptersForBook,
    loadChunksForBooks,
    saveReadingProgress,
    logStudySession,
    refreshAllData,
    preferredLanguage,
    showToast,
  } = useSchool();

  const isNe = preferredLanguage === 'ne';
  const book = useMemo(() => books.find((b) => b.id === activeBookId) ?? null, [books, activeBookId]);
  const bundledCdcBook = useMemo(
    () =>
      book
        ? getBundledCdcTextbook(book.id, { fileName: book.fileName, title: book.title })
        : null,
    [book?.id, book?.fileName, book?.title]
  );
  const [showSummaryMode, setShowSummaryMode] = useState(false);
  const chapters = book ? chaptersByBook[book.id] || [] : [];
  const progress = book ? readingProgress.find((p) => p.bookId === book.id) : undefined;

  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [loadingPdf, setLoadingPdf] = useState(true);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [pageRenderError, setPageRenderError] = useState<string | null>(null);
  const [renderRetryCount, setRenderRetryCount] = useState(0);
  const [pageNum, setPageNum] = useState<number>(activeBookPage || progress?.lastPage || 1);
  const [pageInput, setPageInput] = useState<string>(String(activeBookPage || progress?.lastPage || 1));
  const [zoom, setZoom] = useState<number>(1);
  const [displayedZoomPct, setDisplayedZoomPct] = useState<number>(100);
  const [rotation, setRotation] = useState<number>(0);
  const [fitMode, setFitMode] = useState<'custom' | 'width' | 'page'>('page');
  const [showToolsPanel, setShowToolsPanel] = useState(false);
  const [stageSize, setStageSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [pdfSearchOpen, setPdfSearchOpen] = useState(false);
  const [pdfSearchQuery, setPdfSearchQuery] = useState('');
  const [pdfSearchMatches, setPdfSearchMatches] = useState<PdfSearchMatch[]>([]);
  const [pdfSearchIndex, setPdfSearchIndex] = useState(0);
  const [searchingPdf, setSearchingPdf] = useState(false);
  const [printingPdf, setPrintingPdf] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [viewMode, setViewMode] = useState<'pdf' | 'split' | 'reflow'>('pdf');
  const [renderingCanvas, setRenderingCanvas] = useState(false);
  const [livePagePhotoUrl, setLivePagePhotoUrl] = useState<string | null>(null);
  const [renderingPagePhoto, setRenderingPagePhoto] = useState(false);
  const [showReflowPhoto, setShowReflowPhoto] = useState(false);
  const [zoomedPhoto, setZoomedPhoto] = useState<{ src: string; caption: string } | null>(null);
  const [fontSize, setFontSize] = useState<number>(17);
  const [sidebarTab, setSidebarTab] = useState<'chapters' | 'study' | 'assistant' | 'notes'>('chapters');
  const [quizSelections, setQuizSelections] = useState<Record<string, string>>({});
  const [revealedAnswers, setRevealedAnswers] = useState<Record<string, boolean>>({});

  const [bookChunks, setBookChunks] = useState<TextChunk[]>([]);
  const [pageExtractedText, setPageExtractedText] = useState<string>('');
  const [pageCompanion, setPageCompanion] = useState<PageStudyCompanionData | null>(null);
  const [loadingCompanionText, setLoadingCompanionText] = useState(false);
  const [editingPageText, setEditingPageText] = useState(false);
  const [manualTextDraft, setManualTextDraft] = useState('');
  const [savingManualText, setSavingManualText] = useState(false);
  const [extractingPageOcr, setExtractingPageOcr] = useState(false);
  const [pageOcrError, setPageOcrError] = useState<string | null>(null);

  const [highlightDraft, setHighlightDraft] = useState('');
  const [highlightNote, setHighlightNote] = useState('');
  const [highlightColor, setHighlightColor] = useState<HighlightItem['color']>('yellow');

  const [ttsLang, setTtsLang] = useState<StudyLanguage>('en');
  const [ttsRate, setTtsRate] = useState<number>(() => getVoiceSettings().rate);
  const [ttsState, setTtsState] = useState<'idle' | 'speaking' | 'paused'>('idle');
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);

  const [lookupInput, setLookupInput] = useState('');
  const [lookupResult, setLookupResult] = useState<OfflineLookupResult | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeCanvasRenderRef = useRef<{ cancel: () => void; promise: Promise<void> } | null>(null);
  const actualRenderedScaleRef = useRef<number>(1);
  const pdfContainerRef = useRef<HTMLDivElement | null>(null);
  const readerRootRef = useRef<HTMLDivElement | null>(null);
  const usingNativeFullscreenRef = useRef(false);
  const pagePhotoCacheRef = useRef<Map<string, string>>(new Map());
  const autoOcrAttemptedRef = useRef<Set<string>>(new Set());

  const isNoteDirty = Boolean(highlightDraft.trim() || highlightNote.trim() || editingPageText);
  const { confirmOpen, requestCancel, confirmYes, cancelNo } = useUnsavedCancelGuard({
    isDirty: isNoteDirty,
    onDiscard: () => {
      setHighlightDraft('');
      setHighlightNote('');
      setEditingPageText(false);
      stopSpeaking();
      goBack();
    },
  });

  useEffect(() => {
    const handleFullscreenChange = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      const nativeActive = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
      if (usingNativeFullscreenRef.current && !nativeActive) {
        usingNativeFullscreenRef.current = false;
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
    };
  }, []);

  useEffect(() => {
    if (!zoomedPhoto && (!isFullscreen || usingNativeFullscreenRef.current)) return;
    const onEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !confirmOpen) {
        e.preventDefault();
        if (zoomedPhoto) {
          setZoomedPhoto(null);
        } else {
          setIsFullscreen(false);
        }
      }
    };
    window.addEventListener('keydown', onEscape);
    return () => window.removeEventListener('keydown', onEscape);
  }, [isFullscreen, confirmOpen, zoomedPhoto]);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const syncVoices = () => {
      try {
        setAvailableVoices(window.speechSynthesis.getVoices());
      } catch {
        // Ignore browser voice access errors
      }
    };
    syncVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', syncVoices);
    const unsubSettings = subscribeVoiceSettings((s) => setTtsRate(s.rate));
    const unsubVoice = subscribeVoiceState((st) => {
      if (!st.isSpeaking && !st.isLoadingAudio) {
        setTtsState('idle');
      }
    });
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', syncVoices);
      unsubSettings();
      unsubVoice();
      stopSpeaking();
    };
  }, []);

  const totalPagesCount = pdfDoc?.numPages || book?.totalPages || 1;
  const bookParts = useMemo(
    () => (book ? buildBookParts(book, chapters, totalPagesCount) : []),
    [book, chapters, totalPagesCount]
  );
  const activePart = useMemo(
    () => bookParts.find((p) => pageNum >= p.startPage && pageNum <= p.endPage) || bookParts[0] || null,
    [bookParts, pageNum]
  );
  const currentApprovedPack = useMemo(() => {
    if (!book) return undefined;
    const ch = chapters.find((c) => pageNum >= c.startPage && pageNum <= c.endPage);
    return ch
      ? chapterStudyPacks.find((p) => p.bookId === book.id && p.chapterId === ch.id)
      : undefined;
  }, [book, chapters, chapterStudyPacks, pageNum]);

  useEffect(() => {
    if (!book || !user) return;
    let cancelled = false;
    setShowSummaryMode(false);
    setPdfError(null);
    setLivePagePhotoUrl(null);
    pagePhotoCacheRef.current.clear();

    const startPage = activeBookPage || progress?.lastPage || 1;
    setPageNum(startPage);
    setPageInput(String(startPage));
    setViewMode('pdf');

    // Immediately show any cached offline study companion for this page while PDF opens
    setPageCompanion(getCachedPageCompanion(book.id, startPage));

    void loadChaptersForBook(book.id);
    void loadChunksForBooks([book.id]).then((chunks) => {
      if (!cancelled) {
        setBookChunks(chunks);
      }
    });

    const syncRealPdfMetadata = async (numPages: number, byteLen?: number) => {
      if (numPages <= 0) return;
      const needsUpdate =
        book.totalPages !== numPages ||
        book.preferredReadingMode === 'digital_text' ||
        (byteLen && byteLen > 1024 && (book.fileSizeBytes || 0) < byteLen);
      if (!needsUpdate) return;
      try {
        await dbPut('books', {
          ...book,
          totalPages: numPages,
          preferredReadingMode: 'original_pdf',
          fileSizeBytes: byteLen && byteLen > 1024 ? Math.max(book.fileSizeBytes || 0, byteLen) : book.fileSizeBytes,
          updatedAt: Date.now(),
        });
        if (!cancelled) {
          void refreshAllData();
        }
      } catch {
        // Non-fatal metadata sync failure
      }
    };

    // Fast path: reuse already-parsed PDFDocumentProxy from LRU cache (0ms reopen!)
    const cachedDoc = pdfDocCache.get(book.id);
    if (cachedDoc) {
      setPdfDoc(cachedDoc);
      setLoadingPdf(false);
      void syncRealPdfMetadata(cachedDoc.numPages);
      return () => {
        cancelled = true;
      };
    }

    setLoadingPdf(true);
    setPdfDoc(null);

    void (async () => {
      try {
        const isVeryLarge = (book.fileSizeBytes || 0) >= 48 * 1024 * 1024;
        if (isVeryLarge) {
          const streamInfo = await getPdfStreamUrlIfAvailable(book.id);
          if (cancelled) return;
          if (streamInfo && streamInfo.supportsRange) {
            const docProxy = await pdfjsLib.getDocument(
              getPdfJsDocumentParams({ url: streamInfo.streamUrl, rangeChunkSize: 1024 * 1024 })
            ).promise;
            if (cancelled) {
              void docProxy.cleanup().catch(() => {});
              return;
            }
            rememberPdfDoc(book.id, docProxy);
            setPdfDoc(docProxy);
            setLoadingPdf(false);
            void syncRealPdfMetadata(docProxy.numPages, streamInfo.sizeBytes);
            return;
          }
        }

        let bytes = await getPdfLocally(book.id, {
          fileName: book.fileName,
          title: book.title,
        });
        if (cancelled) return;

        // If not in local storage yet and book matches an official Nepal CDC PDF, fetch full multi-page PDF when online
        if (!bytes && (typeof navigator === 'undefined' || navigator.onLine)) {
          const matchedCdc = matchCatalogBook(book.id, {
            fileName: book.fileName,
            title: book.title,
          });
          if (matchedCdc) {
            try {
              const fetched = await fetchOfficialCdcBookPdf({
                bookId: matchedCdc.id,
                pdfUrl: matchedCdc.pdfUrl,
                fileName: matchedCdc.fileName,
              });
              if (cancelled) return;
              bytes = fetched.buffer;
              void savePdfLocally(book.id, bytes.slice(0), {
                fileName: matchedCdc.fileName,
                title: matchedCdc.titleNe,
              }).catch(() => {});
            } catch {
              // Fall back cleanly below if offline / static host
            }
          }
        }

        if (!bytes) {
          const streamFallback = await getPdfStreamUrlIfAvailable(book.id);
          if (streamFallback) {
            const docProxy = await pdfjsLib.getDocument(
              getPdfJsDocumentParams({ url: streamFallback.streamUrl, rangeChunkSize: 1024 * 1024 })
            ).promise;
            if (cancelled) {
              void docProxy.cleanup().catch(() => {});
              return;
            }
            rememberPdfDoc(book.id, docProxy);
            setPdfDoc(docProxy);
            setLoadingPdf(false);
            void syncRealPdfMetadata(docProxy.numPages, streamFallback.sizeBytes);
            return;
          }
          if (bundledCdcBook) {
            setPdfError(null);
            setLoadingPdf(false);
            return;
          }
          setPdfError(
            'Could not find the PDF file in local storage. Please re-add this textbook PDF from your computer.'
          );
          setLoadingPdf(false);
          return;
        }
        const docProxy = await pdfjsLib.getDocument(
          getPdfJsDocumentParams(new Uint8Array(bytes.slice(0)))
        ).promise;
        if (cancelled) {
          void docProxy.cleanup().catch(() => {});
          return;
        }
        rememberPdfDoc(book.id, docProxy);
        setPdfDoc(docProxy);
        setLoadingPdf(false);
        void syncRealPdfMetadata(docProxy.numPages, bytes.byteLength);
      } catch (err) {
        if (!cancelled) {
          setPdfError(err instanceof Error ? err.message : 'Unable to open PDF.');
          setLoadingPdf(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [book?.id, user?.uid]);

  // Keyboard arrow navigation for turning pages quickly
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.key === 'ArrowRight') {
        setPageNum((p) => Math.min(pdfDoc?.numPages || book?.totalPages || 1, p + 1));
      } else if (e.key === 'ArrowLeft') {
        setPageNum((p) => Math.max(1, p - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pdfDoc?.numPages, book?.totalPages]);

  const voiceReaderRef = useRef({
    totalPages: 1,
    pageExtractedText: '',
    companionSummary: '',
    bookTitle: '',
    pageNum: 1,
  });
  voiceReaderRef.current = {
    totalPages: pdfDoc?.numPages || book?.totalPages || 1,
    pageExtractedText,
    companionSummary: pageCompanion?.summaryText || '',
    bookTitle: book?.title || '',
    pageNum,
  };

  useEffect(() => {
    return subscribeVoiceAction(({ command, detectedLang }) => {
      const ctx = voiceReaderRef.current;
      if (command === 'next_question') {
        if (ctx.pageNum < ctx.totalPages) {
          setPageNum((p) => Math.min(ctx.totalPages, p + 1));
          return true;
        }
        return false;
      }
      if (command === 'prev_question') {
        if (ctx.pageNum > 1) {
          setPageNum((p) => Math.max(1, p - 1));
          return true;
        }
        return false;
      }
      if (command === 'read_lesson') {
        const textToRead = (ctx.pageExtractedText || ctx.companionSummary || '').trim();
        if (!textToRead) {
          const emptyMsg =
            detectedLang === 'hi'
              ? `पृष्ठ ${ctx.pageNum} पर पढ़ने के लिए टेक्स्ट नहीं है। कृपया फोटो से टेक्स्ट निकालें।`
              : detectedLang === 'en'
                ? `Page ${ctx.pageNum} has no extracted text yet.`
                : `पृष्ठ ${ctx.pageNum} मा पढ्ने टेक्स्ट भेटिएन। कृपया फोटोबाट टेक्स्ट निकाल्नुहोस्।`;
          return speakAssistantFast(emptyMsg, detectedLang);
        }
        return speakAssistantFast(textToRead, detectedLang);
      }
      return false;
    });
  }, []);

  // Auto-observe book container size so the open book ALWAYS auto-fits display cleanly on resize/fullscreen/calculator toggle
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
  }, [viewMode, showToolsPanel, isFullscreen, loadingPdf]);

  // 1. FAST CANVAS / PAGE RENDER EFFECT (never waits on text extraction or bookChunks!)
  useEffect(() => {
    if (!pdfDoc || !book || loadingPdf || pdfError) return;
    let cancelled = false;
    let localRenderTask: { cancel: () => void; promise: Promise<void> } | null = null;

    const safePage = Math.max(1, Math.min(pdfDoc.numPages, pageNum));
    if (safePage !== pageNum) {
      setPageNum(safePage);
      return;
    }
    setPageInput(String(safePage));
    setEditingPageText(false);
    setPageRenderError(null);

    const needsPhotoRender =
      viewMode === 'split' || (viewMode === 'reflow' && showReflowPhoto);

    void (async () => {
      try {
        // Cancel and await any previous render task on the same canvas to prevent blank-canvas race errors
        if (viewMode === 'pdf' && activeCanvasRenderRef.current) {
          const prevTask = activeCanvasRenderRef.current;
          activeCanvasRenderRef.current = null;
          try {
            prevTask.cancel();
            await prevTask.promise;
          } catch {
            // Expected RenderingCancelledException
          }
          if (cancelled) return;
        }

        const page = await pdfDoc.getPage(safePage);
        if (cancelled) return;

        if (viewMode === 'pdf' && canvasRef.current) {
          setRenderingCanvas(true);
          const baseViewport = page.getViewport({ scale: 1, rotation });
          let effectiveScale = zoom;

          if (fitMode !== 'custom' && pdfContainerRef.current) {
            const isNarrowScreen = pdfContainerRef.current.clientWidth < 640;
            const padX = isNarrowScreen ? 12 : 28;
            const padY = isNarrowScreen ? 12 : 24;
            const availW = Math.max(260, pdfContainerRef.current.clientWidth - padX);
            const availH = Math.max(300, pdfContainerRef.current.clientHeight - padY);
            if (fitMode === 'width') {
              const targetW = isNarrowScreen ? availW : Math.min(availW, 920);
              effectiveScale = Math.max(0.45, Math.min(2.2, targetW / baseViewport.width));
            } else if (fitMode === 'page') {
              effectiveScale = Math.max(
                0.35,
                Math.min(2.2, Math.min(availW / baseViewport.width, availH / baseViewport.height))
              );
            }
          }

          actualRenderedScaleRef.current = effectiveScale;
          setDisplayedZoomPct(Math.round(effectiveScale * 100));

          const viewport = page.getViewport({ scale: effectiveScale, rotation });
          const canvas = canvasRef.current;
          if (!canvas || cancelled) return;

          localRenderTask = renderPdfPageToCanvas({
            page,
            canvas,
            viewport,
            setCssSize: true,
          });
          activeCanvasRenderRef.current = localRenderTask;
          await localRenderTask.promise;
          if (activeCanvasRenderRef.current === localRenderTask) {
            activeCanvasRenderRef.current = null;
          }

          if (!cancelled) {
            setRenderingCanvas(false);
            // Silently warm up next page in pdf.js so flipping forward is instant
            if (safePage < pdfDoc.numPages) {
              void pdfDoc.getPage(safePage + 1).catch(() => {});
            }
          }
        } else if (needsPhotoRender) {
          const photoCacheKey = `${book.id}_${safePage}_${rotation}_hq`;
          const renderPhotoForCache = async (targetPage: number): Promise<string | null> => {
            const pKey = `${book.id}_${targetPage}_${rotation}_hq`;
            const hit = pagePhotoCacheRef.current.get(pKey);
            if (hit) return hit;
            const pg = targetPage === safePage ? page : await pdfDoc.getPage(targetPage);
            if (cancelled) return null;
            const baseVp = pg.getViewport({ scale: 1, rotation });
            const targetW = 1080;
            const snapScale = Math.max(0.95, Math.min(2.0, targetW / Math.max(1, baseVp.width)));
            const snapVp = pg.getViewport({ scale: snapScale, rotation });
            const offCanvas = document.createElement('canvas');
            const task = renderPdfPageToCanvas({
              page: pg,
              canvas: offCanvas,
              viewport: snapVp,
              requestedDpr: 1,
              setCssSize: false,
            });
            if (targetPage === safePage) {
              localRenderTask = task;
            }
            await task.promise;
            if (cancelled) return null;
            const url = offCanvas.toDataURL('image/jpeg', 0.82);
            if (pagePhotoCacheRef.current.size >= 24) {
              const oldestPhotoKey = pagePhotoCacheRef.current.keys().next().value;
              if (oldestPhotoKey) pagePhotoCacheRef.current.delete(oldestPhotoKey);
            }
            pagePhotoCacheRef.current.set(pKey, url);
            return url;
          };

          const cached = pagePhotoCacheRef.current.get(photoCacheKey);
          if (cached) {
            if (!cancelled) {
              setLivePagePhotoUrl(cached);
              setRenderingPagePhoto(false);
            }
          } else {
            if (!cancelled) {
              // Clear previous page's photo immediately so Photo and Text are ALWAYS synced to the exact same page
              setLivePagePhotoUrl(null);
              setRenderingPagePhoto(true);
            }
            const url = await renderPhotoForCache(safePage);
            if (!cancelled && url) {
              setLivePagePhotoUrl(url);
              setRenderingPagePhoto(false);
            }
          }

          // Silently pre-render next page photo so flipping forward in Photo + Text mode is instant
          if (!cancelled && safePage < pdfDoc.numPages) {
            const nextKey = `${book.id}_${safePage + 1}_${rotation}_hq`;
            if (!pagePhotoCacheRef.current.has(nextKey)) {
              window.setTimeout(() => {
                if (!cancelled) {
                  void renderPhotoForCache(safePage + 1).catch(() => {});
                }
              }, 160);
            }
          }
        }
      } catch (err) {
        if (!cancelled && !(err instanceof Error && err.name === 'RenderingCancelledException')) {
          console.error('Page render error:', err);
          setRenderingCanvas(false);
          setRenderingPagePhoto(false);
          setPageRenderError(
            err instanceof Error
              ? `पृष्ठ ${safePage} देखाउन समस्या आयो (${err.message})।`
              : `पृष्ठ ${safePage} देखाउन समस्या आयो।`
          );
        }
      }
    })();

    const saveTimer = window.setTimeout(() => {
      void saveReadingProgress(book, { lastPage: safePage });
    }, 800);

    return () => {
      cancelled = true;
      window.clearTimeout(saveTimer);
      localRenderTask?.cancel();
    };
  }, [
    pdfDoc,
    loadingPdf,
    pdfError,
    renderRetryCount,
    pageNum,
    zoom,
    rotation,
    fitMode,
    viewMode,
    showReflowPhoto,
    book?.id,
    stageSize.w,
    stageSize.h,
  ]);

  // 2. NON-BLOCKING PAGE-SYNCED ORDERED TEXT EXTRACTION + AUTO-OFFLINE STUDY COMPANION
  useEffect(() => {
    if (!book) return;
    let cancelled = false;
    setPageOcrError(null);
    const safePage = Math.max(1, Math.min(totalPagesCount, pageNum));
    const cacheKey = `${book.id}_${safePage}_${rotation}_ordered_v2`;

    // Instant 0ms offline cache hit while text refreshes in background
    const offlineCached = getCachedPageCompanion(book.id, safePage);
    if (offlineCached) {
      setPageCompanion(offlineCached);
    }

    const pageChunksForCurrent = bookChunks
      .filter((c) => c.pageNumber === safePage)
      .sort((a, b) => a.chunkIndex - b.chunkIndex);

    const hasManualOrOcrChunk = pageChunksForCurrent.some(
      (c) => c.sourceType === 'manual_text' || c.sourceType === 'ocr_tesseract'
    );

    const indexedPageText = normalizeNepaliPdfText(
      pageChunksForCurrent.map((c) => c.text).join('\n\n')
    );

    const buildFromText = (finalText: string) => {
      if (cancelled) return;
      setPageExtractedText(finalText);
      const nextCompanion = buildAndSavePageStudyCompanion({
        book,
        pageNumber: safePage,
        pageText: finalText,
        activePart,
        approvedPack: currentApprovedPack,
      });
      setPageCompanion(nextCompanion);
      setLoadingCompanionText(false);
    };

    // If a parent manually edited or OCR'd this exact page, honor that override immediately
    if (hasManualOrOcrChunk && indexedPageText.trim().length > 0) {
      buildFromText(indexedPageText);
      return;
    }

    const cachedRaw = pageTextCache.get(cacheKey);
    if (cachedRaw !== undefined) {
      buildFromText(cachedRaw.trim().length > 0 ? cachedRaw : indexedPageText);
      return;
    }

    if (!pdfDoc) {
      if (indexedPageText) {
        buildFromText(indexedPageText);
      } else if (!offlineCached) {
        buildFromText('');
      }
      return;
    }

    setPageExtractedText('');
    setLoadingCompanionText(true);
    void (async () => {
      try {
        const page = await pdfDoc.getPage(safePage);
        if (cancelled) return;
        const orderedText = await extractOrderedTextFromPdfPage(page, rotation);
        if (cancelled) return;
        rememberPageText(cacheKey, orderedText);
        // Prefer strictly top-to-bottom visually ordered live text over older unsorted chunks
        buildFromText(orderedText.trim().length > 0 ? orderedText : indexedPageText);
      } catch {
        if (!cancelled) {
          buildFromText(indexedPageText);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [book?.id, pdfDoc, pageNum, rotation, totalPagesCount, bookChunks, activePart?.id, currentApprovedPack?.id]);

  useEffect(() => {
    if (!book) return;
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void saveReadingProgress(book, { addMinutes: 1 });
        void logStudySession({
          subjectId: book.subjectId,
          subjectName: book.subjectName,
          bookId: book.id,
          activityType: 'reading',
          durationMinutes: 1,
          summary: `Read ${book.title} (Page ${pageNum})`,
        });
      }
    }, 60_000);
    return () => window.clearInterval(interval);
  }, [book?.id, pageNum, saveReadingProgress, logStudySession]);

  if (!book) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
        <BookOpen className="mx-auto h-10 w-10 text-slate-400" />
        <h2 className="mt-3 font-display text-lg font-semibold text-slate-900 dark:text-white">
          No textbook selected
        </h2>
        <button
          type="button"
          onClick={() => setActiveView('library')}
          className="mt-4 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
        >
          Go to Digital Library
        </button>
      </div>
    );
  }

  const shouldRenderIllustratedText =
    Boolean(bundledCdcBook) && (showSummaryMode || (!loadingPdf && !pdfDoc));

  if (shouldRenderIllustratedText && bundledCdcBook) {
    return (
      <>
        <CdcIllustratedBookView
          bookId={book.id}
          textbook={bundledCdcBook}
          activeBook={book}
          initialPage={pageNum}
          hasLocalPdf={Boolean(pdfDoc)}
          onSwitchToPdf={
            pdfDoc
              ? () => {
                  setShowSummaryMode(false);
                  setViewMode('pdf');
                }
              : undefined
          }
          onBack={requestCancel}
          onPageChange={(nextPage) => {
            setPageNum(nextPage);
            setPageInput(String(nextPage));
            void saveReadingProgress(book, { lastPage: nextPage });
          }}
          onAskTeacher={(chapterTitle, prompt) =>
            openAiTeacherWithContext({
              bookId: book.id,
              chapterTitle,
              initialQuestion: prompt,
            })
          }
        />
        <CancelConfirmDialog open={confirmOpen} onConfirmYes={confirmYes} onCancelNo={cancelNo} />
      </>
    );
  }

  const totalPages = pdfDoc?.numPages || book.totalPages || 1;
  const currentChapter = chapters.find((ch) => pageNum >= ch.startPage && pageNum <= ch.endPage);
  const bookmarks = progress?.bookmarks || [];
  const highlights = progress?.highlights || [];
  const isCurrentPageBookmarked = bookmarks.some((b) => b.page === pageNum);

  const toggleFullscreen = async () => {
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    const nativeEl = doc.fullscreenElement || doc.webkitFullscreenElement;

    if (!isFullscreen && !nativeEl) {
      const el = readerRootRef.current as
        | (HTMLDivElement & { webkitRequestFullscreen?: () => Promise<void> | void })
        | null;
      const requestFn =
        (typeof el?.requestFullscreen === 'function' && el.requestFullscreen.bind(el)) ||
        (typeof el?.webkitRequestFullscreen === 'function' && el.webkitRequestFullscreen.bind(el)) ||
        null;

      if (el && requestFn && document.fullscreenEnabled !== false) {
        try {
          const maybePromise = requestFn();
          if (maybePromise && typeof (maybePromise as Promise<void>).then === 'function') {
            await maybePromise;
          }
          usingNativeFullscreenRef.current = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
        } catch {
          usingNativeFullscreenRef.current = false;
        }
      } else {
        usingNativeFullscreenRef.current = false;
      }
      setIsFullscreen(true);
      return;
    }

    if (nativeEl) {
      const exitFn =
        (typeof doc.exitFullscreen === 'function' && doc.exitFullscreen.bind(doc)) ||
        (typeof doc.webkitExitFullscreen === 'function' && doc.webkitExitFullscreen.bind(doc)) ||
        null;
      if (exitFn) {
        try {
          const maybePromise = exitFn();
          if (maybePromise && typeof (maybePromise as Promise<void>).then === 'function') {
            await maybePromise;
          }
        } catch {
          // Ignore browser fullscreen exit errors
        }
      }
    }
    usingNativeFullscreenRef.current = false;
    setIsFullscreen(false);
  };

  const handleDownloadLocalPdf = async () => {
    try {
      const bytes = await getPdfLocally(book.id, {
        fileName: book.fileName,
        title: book.title,
      });
      if (!bytes) {
        showToast('PDF file not found in local storage.');
        return;
      }
      const blob = new Blob([bytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = book.fileName || `${book.title.replace(/[^a-z0-9]+/gi, '_')}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(`Exported "${book.title}" PDF to your computer.`);
    } catch {
      showToast('Could not export PDF file on this device.');
    }
  };

  const handleRunPdfSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const q = pdfSearchQuery.trim();
    if (!q) {
      setPdfSearchMatches([]);
      setPdfSearchIndex(0);
      return;
    }
    setSearchingPdf(true);
    try {
      // Combine indexed chunks + direct PDF.js text layer for 100% search coverage
      const pageTextMap = new Map<number, string>();
      for (const ch of bookChunks) {
        const prev = pageTextMap.get(ch.pageNumber) || '';
        const normalizedChunk = normalizeNepaliPdfText(ch.text);
        pageTextMap.set(ch.pageNumber, prev ? `${prev}\n${normalizedChunk}` : normalizedChunk);
      }
      if (pdfDoc) {
        for (let p = 1; p <= pdfDoc.numPages; p++) {
          if (!pageTextMap.has(p) || (pageTextMap.get(p) || '').length < 10) {
            try {
              const pg = await pdfDoc.getPage(p);
              const tc = await pg.getTextContent();
              const str = normalizeNepaliPdfText(
                tc.items.map((it) => ('str' in it ? it.str : '')).join(' ').trim()
              );
              if (str) pageTextMap.set(p, str);
            } catch {
              // skip unreadable page
            }
          }
        }
      }
      const pagesArr = Array.from(pageTextMap.entries())
        .sort((a, b) => a[0] - b[0])
        .map(([pageNumber, text]) => ({ pageNumber, text }));

      const matches = searchPdfPages(pagesArr, q);
      setPdfSearchMatches(matches);
      setPdfSearchIndex(0);
      if (matches.length > 0) {
        setPageNum(matches[0].pageNumber);
      } else {
        showToast(`"${q}" not found in this PDF.`);
      }
    } finally {
      setSearchingPdf(false);
    }
  };

  const handleJumpSearchMatch = (delta: number) => {
    if (pdfSearchMatches.length === 0) return;
    const nextIdx = (pdfSearchIndex + delta + pdfSearchMatches.length) % pdfSearchMatches.length;
    setPdfSearchIndex(nextIdx);
    setPageNum(pdfSearchMatches[nextIdx].pageNumber);
  };

  const handlePrintPdfDocument = async () => {
    setPrintingPdf(true);
    try {
      const styleId = 'mss-dynamic-print-orientation';
      let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
      if (!styleEl) {
        styleEl = document.createElement('style');
        styleEl.id = styleId;
        document.head.appendChild(styleEl);
      }
      const isRotatedLandscape = rotation === 90 || rotation === 270;
      styleEl.textContent = `@media print { @page { size: A4 ${isRotatedLandscape ? 'landscape' : 'portrait'}; margin: 10mm; } }`;
      window.print();
    } finally {
      setPrintingPdf(false);
    }
  };

  const handleToggleBookmark = async () => {
    const next = isCurrentPageBookmarked
      ? bookmarks.filter((b) => b.page !== pageNum)
      : [
          ...bookmarks,
          {
            page: pageNum,
            label: currentChapter ? `${currentChapter.title} (P.${pageNum})` : `Page ${pageNum}`,
            createdAt: new Date().toISOString(),
          },
        ];
    await saveReadingProgress(book, { bookmarks: next });
    showToast(isCurrentPageBookmarked ? 'Bookmark removed.' : `Bookmarked Page ${pageNum}.`);
  };

  const handleAddHighlight = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!highlightDraft.trim()) return;
    const newItem: HighlightItem = {
      id: `hl_${Date.now()}`,
      page: pageNum,
      text: highlightDraft.trim().slice(0, 500),
      color: highlightColor,
      note: highlightNote.trim().slice(0, 300),
      createdAt: new Date().toISOString(),
    };
    await saveReadingProgress(book, { highlights: [newItem, ...highlights] });
    setHighlightDraft('');
    setHighlightNote('');
    showToast('Highlight saved locally.');
  };

  const handleRemoveHighlight = async (id: string) => {
    await saveReadingProgress(book, {
      highlights: highlights.filter((h) => h.id !== id),
    });
  };

  const handleSaveManualPageText = async () => {
    if (!user) return;
    setSavingManualText(true);
    try {
      await saveManualPageTextOffline({
        book,
        pageNumber: pageNum,
        text: manualTextDraft,
        chapters,
        ownerId: user.uid,
      });
      const updated = await loadChunksForBooks([book.id]);
      pageTextCache.delete(`${book.id}_${pageNum}_${rotation}_ordered_v2`);
      setBookChunks(updated);
      setPageExtractedText(manualTextDraft);
      setPageCompanion(
        buildAndSavePageStudyCompanion({
          book,
          pageNumber: pageNum,
          pageText: manualTextDraft,
          activePart,
          approvedPack: currentApprovedPack,
        })
      );
      setEditingPageText(false);
      await refreshAllData();
      showToast(`Page ${pageNum} text saved & indexed for Offline Digital Teacher!`);
    } finally {
      setSavingManualText(false);
    }
  };

  const handleExtractPageTextFromPhoto = async () => {
    if (!book || extractingPageOcr) return;

    setExtractingPageOcr(true);
    setPageOcrError(null);
    const safePage = Math.max(1, Math.min(totalPagesCount, pageNum));

    try {
      let dataUrl = livePagePhotoUrl || '';
      if (!dataUrl && pdfDoc) {
        const page = await pdfDoc.getPage(safePage);
        const baseVp = page.getViewport({ scale: 1, rotation });
        const snapScale = Math.max(0.95, Math.min(2.0, 1080 / Math.max(1, baseVp.width)));
        const snapVp = page.getViewport({ scale: snapScale, rotation });
        const offCanvas = document.createElement('canvas');
        const task = renderPdfPageToCanvas({
          page,
          canvas: offCanvas,
          viewport: snapVp,
          requestedDpr: 1,
          setCssSize: false,
        });
        await task.promise;
        dataUrl = offCanvas.toDataURL('image/jpeg', 0.8);
      }

      if (!dataUrl || !dataUrl.includes(',')) {
        throw new Error(
          isNe
            ? 'पृष्ठको फोटो तयार गर्न सकिएन। पहिले मूल PDF खोल्नुहोस्।'
            : 'Unable to capture this page image.'
        );
      }

      let cleanText = '';
      let usedOnlineGemini = false;
      let onlineErrorMessage = '';
      const isOnline = typeof navigator === 'undefined' || navigator.onLine !== false;

      // 1. Server-side Gemini Vision OCR when online (accurate for Nepali Devanagari conjuncts & matras)
      if (isOnline) {
        const [meta, imageBase64] = dataUrl.split(',', 2);
        const mimeType = meta.includes('image/png') ? 'image/png' : 'image/jpeg';
        const controller = new AbortController();
        // Allow enough time for mobile upload + Gemini Vision (server finishes within ~21s max)
        const timer = window.setTimeout(() => controller.abort(), 22_000);
        try {
          const resp = await fetch(resolveApiUrl('/api/ai/extract-page-text'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              imageBase64,
              mimeType,
              pageNumber: safePage,
              language: isNe ? 'ne' : 'both',
            }),
            signal: controller.signal,
          });
          const data = (await resp.json().catch(() => ({}))) as { text?: string; error?: string };
          if (resp.ok && data.text?.trim()) {
            cleanText = data.text.trim();
            usedOnlineGemini = true;
          } else {
            onlineErrorMessage =
              data.error ||
              (isNe
                ? 'अनलाइन टेक्स्ट रिडर अहिले व्यस्त छ। कृपया केही बेरमा फेरि प्रयास गर्नुहोस् वा मूल फोटोबाट पढ्नुहोस्।'
                : 'Online text reader is temporarily unavailable. Please retry shortly or read directly from the book photo.');
          }
        } catch (err) {
          onlineErrorMessage =
            err instanceof Error && err.name === 'AbortError'
              ? isNe
                ? 'इन्टरनेट ढिलो भएकोले समय सकियो। कृपया फेरि "फोटोबाट टेक्स्ट" थिच्नुहोस्।'
                : 'Request timed out on slow internet. Please try again.'
              : isNe
                ? 'अनलाइन टेक्स्ट रिडरसँग जडान हुन सकेन। कृपया मूल फोटो वा Full PDF हेर्नुहोस्।'
                : 'Could not reach the online text reader. Please read directly from the page photo.';
        } finally {
          window.clearTimeout(timer);
        }
      }

      // 2. Offline-only Tesseract fallback (never run while online so it never freezes mobile or saves garbled Nepali!)
      if (!cleanText && !isOnline) {
        cleanText = await runOfflineTesseractOcr(dataUrl, isNe ? 'nep+eng' : 'eng+nep');
      }

      if (!cleanText) {
        throw new Error(
          onlineErrorMessage ||
            (isNe
              ? 'यस पृष्ठको फोटोबाट टेक्स्ट पढ्न सकिएन।'
              : 'Could not extract text from this page photo.')
        );
      }

      // Persist only verified online Gemini text so rough offline OCR never locks out clean text permanently
      if (user && usedOnlineGemini) {
        await saveManualPageTextOffline({
          book,
          pageNumber: safePage,
          text: cleanText,
          chapters,
          ownerId: user.uid,
        });
        const updated = await loadChunksForBooks([book.id]);
        setBookChunks(updated);
      }

      pageTextCache.delete(`${book.id}_${safePage}_${rotation}_ordered_v2`);
      setPageExtractedText(cleanText);
      setPageCompanion(
        buildAndSavePageStudyCompanion({
          book,
          pageNumber: safePage,
          pageText: cleanText,
          activePart,
          approvedPack: currentApprovedPack,
        })
      );
      if (user && usedOnlineGemini) {
        await refreshAllData();
      }
      showToast(
        usedOnlineGemini
          ? isNe
            ? `पृष्ठ ${safePage} को सफा टेक्स्ट निकालियो र सेभ गरियो।`
            : `Page ${safePage} clean text extracted and saved.`
          : isNe
            ? `अफलाइन मोड: अस्थायी टेक्स्ट देखाइयो। अनलाइन भएपछि फेरि सफा गर्नुहोस्।`
            : 'Offline preview only. Re-scan when online for accurate Nepali text.'
      );
    } catch (err) {
      const msg =
        err instanceof Error && err.name === 'AbortError'
          ? isNe
            ? 'समय सकियो। कृपया पुनः प्रयास गर्नुहोस्।'
            : 'Request timed out. Please try again.'
          : err instanceof Error
            ? err.message
            : isNe
              ? 'फोटोबाट टेक्स्ट निकाल्न सकिएन।'
              : 'Failed to read text from page photo.';
      setPageOcrError(msg);
      showToast(msg);
    } finally {
      setExtractingPageOcr(false);
    }
  };

  // Keep PDF Text / Photo+Text mode instant on open: do not auto-run heavy OCR/network extraction on page flip.
  // Users can still run OCR on demand using the Extract Text button for scanned image pages.

  const matchingVoice = useMemo(() => {
    const prefix = ttsLang === 'ne' ? 'ne' : 'en';
    return availableVoices.find((v) => v.lang.toLowerCase().startsWith(prefix)) || null;
  }, [availableVoices, ttsLang]);

  const speakText = (textToSpeak: string, langOverride?: StudyLanguage) => {
    const clean = textToSpeak.trim();
    if (!clean) {
      showToast('No readable text found on this page yet.');
      return;
    }
    const targetLang = langOverride || ttsLang;
    setTtsState('speaking');
    void speakTextHybrid({
      text: clean,
      language: targetLang,
      rate: ttsRate,
      activeId: `reader_p${pageNum}`,
    }).finally(() => {
      // Final idle reset handled via Stop or completion
    });
  };

  const togglePauseSpeech = () => {
    if (ttsState === 'speaking') {
      pauseOrResumeSpeaking(true);
      setTtsState('paused');
    } else if (ttsState === 'paused') {
      pauseOrResumeSpeaking(false);
      setTtsState('speaking');
    }
  };

  const stopSpeech = () => {
    stopSpeaking();
    setTtsState('idle');
  };

  const handleWordLookup = (e?: React.FormEvent, directSelection?: string) => {
    e?.preventDefault();
    const term = (directSelection ?? lookupInput).trim();
    if (!term) return;
    setLookupInput(term);
    const res = lookupWordOffline({
      selection: term,
      context: pageExtractedText,
      allChunks: bookChunks,
      language: ttsLang,
    });
    setLookupResult(res);
  };

  const handleTextSelectionInReflow = () => {
    const sel = window.getSelection()?.toString().trim();
    if (sel && sel.length >= 2 && sel.length <= 350) {
      setLookupInput(sel);
      setHighlightDraft(sel);
    }
  };

  return (
    <div
      ref={readerRootRef}
      className={`flex min-w-0 w-full max-w-full flex-col gap-3 sm:gap-4 bg-slate-50 dark:bg-slate-950 ${
        isFullscreen ? 'fixed inset-0 z-50 overflow-y-auto p-3 sm:p-6' : ''
      }`}
    >
      {/* Compact Single-Row Top Reader Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-2 sm:px-3.5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={requestCancel}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-sm font-bold text-slate-900 dark:text-white truncate sm:text-base leading-tight">
              {book.title}
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {book.subjectName} · {currentChapter ? currentChapter.title : `${isNe ? 'पृष्ठ' : 'Page'} ${pageNum}/${totalPages}`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex items-center rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setViewMode('pdf')}
              className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                viewMode === 'pdf'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
              title="किताबको मूल पृष्ठ र सबै फोटो/डिजाइन पूरा डिस्प्लेमा हेर्नुहोस्"
            >
              PDF Book
            </button>
            <button
              type="button"
              onClick={() => setViewMode('split')}
              className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                viewMode === 'split'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
              title="किताबको फोटो र टेक्स्ट सँगै हेर्नुहोस्"
            >
              Photo + Text
            </button>
            <button
              type="button"
              onClick={() => setViewMode('reflow')}
              className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                viewMode === 'reflow'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
              title="सफा टेक्स्ट र पृष्ठको चित्र हेर्नुहोस्"
            >
              Text
            </button>
            {bundledCdcBook && (
              <button
                type="button"
                onClick={() => setShowSummaryMode(true)}
                className="rounded-md px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-950/60 whitespace-nowrap"
                title="पाठ सारांश र स्टीकर हेर्नुहोस्"
              >
                {isNe ? 'सारांश + स्टीकर' : 'Summary'}
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setPdfSearchOpen((v) => !v)}
            className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
              pdfSearchOpen
                ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
            title="Search text inside PDF"
            aria-label="Search text inside PDF"
          >
            <Search className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => void handleToggleBookmark()}
            className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
              isCurrentPageBookmarked
                ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
            title={isCurrentPageBookmarked ? 'Remove Bookmark' : 'Bookmark Page'}
            aria-label="Bookmark page"
          >
            <Bookmark className="h-4 w-4" fill={isCurrentPageBookmarked ? 'currentColor' : 'none'} />
          </button>

          <button
            type="button"
            disabled={printingPdf}
            onClick={() => void handlePrintPdfDocument()}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            title="Print PDF (A4)"
            aria-label="Print PDF"
          >
            <Printer className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => void handleDownloadLocalPdf()}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            title="Download / Save PDF copy"
            aria-label="Download PDF"
          >
            <Download className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            title="Toggle full-screen reading"
            aria-label="Toggle full screen"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setShowToolsPanel((v) => !v)}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              showToolsPanel
                ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800'
            }`}
            title="अध्याय, सुन्नुहोस् र नोट्स साइड प्यानल खोल्नुहोस्/बन्द गर्नुहोस्"
          >
            {showToolsPanel ? <PanelRightClose className="h-4 w-4" /> : <PanelRightOpen className="h-4 w-4" />}
            <span className="hidden md:inline">{isNe ? 'अध्याय / नोट्स' : 'Chapters & Notes'}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              openAiTeacherWithContext({
                bookId: book.id,
                chapterTitle: currentChapter?.title,
                initialQuestion: `Explain page ${pageNum} of ${book.title} in simple language.`,
              })
            }
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-700 px-3 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
          >
            <MessageSquareText className="h-3.5 w-3.5" />
            <span>Ask Teacher</span>
          </button>
        </div>
      </div>

      {/* In-PDF Full-Document Text Search Bar */}
      {pdfSearchOpen && (
        <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-2.5 dark:border-blue-900/60 dark:bg-blue-950/40">
          <form onSubmit={(e) => void handleRunPdfSearch(e)} className="flex min-w-0 w-full sm:w-auto sm:min-w-[220px] flex-1 items-center gap-2">
            <Search className="h-4 w-4 text-blue-700 dark:text-blue-400 shrink-0" />
            <input
              type="text"
              autoFocus
              value={pdfSearchQuery}
              onChange={(e) => setPdfSearchQuery(e.target.value)}
              placeholder="Search inside all PDF pages (नेपाली / English)..."
              className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <button
              type="submit"
              disabled={searchingPdf || !pdfSearchQuery.trim()}
              className="rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
            >
              {searchingPdf ? 'Searching...' : 'Find'}
            </button>
          </form>

          <div className="flex items-center gap-2 text-xs">
            {pdfSearchMatches.length > 0 && (
              <>
                <span className="font-mono-num font-semibold text-blue-900 dark:text-blue-200">
                  Page {pdfSearchMatches[pdfSearchIndex]?.pageNumber} ({pdfSearchIndex + 1}/{pdfSearchMatches.length} pages)
                </span>
                <button
                  type="button"
                  onClick={() => handleJumpSearchMatch(-1)}
                  className="rounded border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  Prev
                </button>
                <button
                  type="button"
                  onClick={() => handleJumpSearchMatch(1)}
                  className="rounded border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  Next
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => {
                setPdfSearchOpen(false);
                setPdfSearchQuery('');
                setPdfSearchMatches([]);
              }}
              className="rounded p-1 text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800"
              aria-label="Close search"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Auto-Fit Full-Display Book Stage + Optional Collapsible Side Panel */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-start">
        <div
          className={`${
            showToolsPanel ? 'lg:col-span-8' : 'lg:col-span-12'
          } flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-100/80 shadow-xs dark:border-slate-800 dark:bg-slate-900/70`}
        >
          {loadingPdf ? (
            <div className="flex h-[calc(100vh-205px)] min-h-[460px] flex-col items-center justify-center p-8 text-center">
              <Loader2 className="h-8 w-8 animate-spin text-blue-700 dark:text-blue-400" />
              <p className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-300">
                Opening textbook from local storage...
              </p>
            </div>
          ) : pdfError && viewMode === 'pdf' ? (
            <div className="flex min-h-[420px] flex-col items-center justify-center gap-3 p-8 text-center">
              <p className="max-w-md text-sm text-rose-600 dark:text-rose-400">{pdfError}</p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPdfError(null);
                    setRenderRetryCount((c) => c + 1);
                  }}
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  {isNe ? 'फेरि प्रयास गर्नुहोस्' : 'Retry PDF'}
                </button>
                {bookChunks.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setViewMode('reflow')}
                    className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                  >
                    {isNe ? 'सेभ भएको टेक्स्ट खोल्नुहोस्' : 'Open Saved Text'}
                  </button>
                )}
              </div>
            </div>
          ) : viewMode === 'pdf' ? (
            <div className="relative flex flex-col">
              {/* Auto-Fit Full Display Canvas Viewport (ZERO nested scrollbar in Auto-Fit Page mode!) */}
              <div
                ref={pdfContainerRef}
                className={`print-only-sheet relative flex w-full ${
                  isFullscreen ? 'h-[calc(100vh-140px)]' : 'h-[calc(100vh-205px)]'
                } min-h-[420px] ${
                  fitMode === 'page'
                    ? 'items-center justify-center overflow-hidden p-1.5 sm:p-3'
                    : 'items-start justify-center overflow-auto p-1.5 sm:p-4'
                }`}
              >
                <canvas
                  ref={canvasRef}
                  className="block rounded-lg bg-white shadow-lg ring-1 ring-slate-900/5"
                />

                {renderingCanvas && !pageRenderError && (
                  <div className="pointer-events-none absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-sm dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-200">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
                    <span>{isNe ? `पृष्ठ ${pageNum} लोड हुँदैछ...` : `Loading Page ${pageNum}...`}</span>
                  </div>
                )}

                {pageRenderError && (
                  <div className="absolute inset-4 flex flex-col items-center justify-center gap-3 rounded-xl border border-rose-200 bg-white/95 p-6 text-center shadow-md">
                    <p className="max-w-md text-sm font-semibold text-rose-700">{pageRenderError}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setPageRenderError(null);
                        setRenderRetryCount((c) => c + 1);
                      }}
                      className="rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800"
                    >
                      पुनः प्रयास गर्नुहोस् (Retry Page)
                    </button>
                  </div>
                )}

                {/* Subtle Side Page-Turn Buttons directly on the Book Stage */}
                <button
                  type="button"
                  disabled={pageNum <= 1}
                  onClick={() => setPageNum((p) => Math.max(1, p - 1))}
                  className="no-print absolute left-2 top-1/2 -translate-y-1/2 hidden sm:flex h-11 w-11 items-center justify-center rounded-full border border-slate-200/90 bg-white/90 text-slate-700 shadow-md backdrop-blur-xs transition hover:bg-blue-700 hover:text-white disabled:opacity-20 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-200"
                  title="अघिल्लो पृष्ठ (Previous Page)"
                  aria-label="Previous page"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  disabled={pageNum >= totalPages}
                  onClick={() => setPageNum((p) => Math.min(totalPages, p + 1))}
                  className="no-print absolute right-2 top-1/2 -translate-y-1/2 hidden sm:flex h-11 w-11 items-center justify-center rounded-full border border-slate-200/90 bg-white/90 text-slate-700 shadow-md backdrop-blur-xs transition hover:bg-blue-700 hover:text-white disabled:opacity-20 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-200"
                  title="अर्को पृष्ठ (Next Page)"
                  aria-label="Next page"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col bg-slate-50/70 p-3 sm:p-4 dark:bg-slate-950/60">
              {/* Balanced Top Action Strip */}
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="inline-flex shrink-0 items-center rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-700 dark:bg-blue-950/70 dark:text-blue-300">
                    {isNe ? `पृष्ठ ${pageNum} / ${totalPages}` : `Page ${pageNum} / ${totalPages}`}
                  </span>
                  <span className="truncate text-xs font-medium text-slate-600 dark:text-slate-300">
                    {viewMode === 'split'
                      ? isNe
                        ? 'किताबको मूल फोटो र पृष्ठ अनुसार बराबर टेक्स्ट'
                        : 'Equal-Size Book Page Photo & Page-Synced Text'
                      : isNe
                        ? 'पृष्ठ अनुसार सफा र क्रमबद्ध टेक्स्ट'
                        : 'Page-Synced Clean Ordered Text'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {viewMode === 'reflow' && (
                    <button
                      type="button"
                      onClick={() => setShowReflowPhoto((v) => !v)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                        showReflowPhoto
                          ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                      }`}
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>
                        {showReflowPhoto
                          ? isNe
                            ? 'फोटो लुकाउनुहोस्'
                            : 'Hide Photo'
                          : isNe
                            ? 'पृष्ठ फोटो हेर्नुहोस्'
                            : 'Show Page Photo'}
                      </span>
                    </button>
                  )}
                  {effectiveRole === 'parent' && !editingPageText && (
                    <button
                      type="button"
                      onClick={() => {
                        setManualTextDraft(pageExtractedText);
                        setEditingPageText(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                    >
                      <Pencil className="h-3 w-3" />
                      Edit Page Text
                    </button>
                  )}
                  <div className="flex items-center gap-2">
                    <TypeIcon className="h-4 w-4 text-slate-400" />
                    <input
                      type="range"
                      min={14}
                      max={26}
                      value={fontSize}
                      onChange={(e) => setFontSize(Number(e.target.value))}
                      className="w-20 sm:w-24 accent-blue-700"
                      aria-label="Adjust reading text size"
                    />
                    <span className="font-mono-num text-xs text-slate-500">{fontSize}px</span>
                  </div>
                </div>
              </div>

              {editingPageText ? (
                <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-xs text-slate-500">
                    Paste or type text for Page {pageNum} (useful for scanned PDFs). It will be indexed immediately for Offline Digital Teacher &amp; Practice Exams.
                  </p>
                  <textarea
                    rows={12}
                    value={manualTextDraft}
                    onChange={(e) => setManualTextDraft(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white p-3.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingPageText(false)}
                      className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={savingManualText}
                      onClick={() => void handleSaveManualPageText()}
                      className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                    >
                      {savingManualText ? 'Saving...' : 'Save & Index Page Text'}
                    </button>
                  </div>
                </div>
              ) : (() => {
                const showPhotoPane = viewMode === 'split' || showReflowPhoto;
                const equalPaneHeightClass =
                  'h-[460px] sm:h-[540px] md:h-[calc(100vh-265px)] md:min-h-[520px] md:max-h-[820px]';
                const cleanParagraphs = pageExtractedText
                  ? pageExtractedText
                      .split(/\n{2,}/)
                      .map((block) => block.trim())
                      .filter(Boolean)
                  : [];
                const pageSpecificAssets = chapterAssets.filter(
                  (a) => a.bookId === book.id && a.pageNumber === pageNum
                );

                return (
                  <div
                    className={
                      showPhotoPane
                        ? 'grid grid-cols-1 gap-4 md:grid-cols-2 items-stretch'
                        : 'mx-auto w-full max-w-4xl'
                    }
                  >
                    {/* LEFT PANEL: Crisp Original Book Page Photo (exact equal height & aligned with Text) */}
                    {showPhotoPane && (
                      <section
                        className={`${equalPaneHeightClass} flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900`}
                      >
                        <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/90 px-3.5 dark:border-slate-800 dark:bg-slate-900/90">
                          <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                            {isNe ? `मूल किताबको फोटो · पृष्ठ ${pageNum}` : `Book Page Photo · Page ${pageNum}`}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {livePagePhotoUrl && (
                              <button
                                type="button"
                                onClick={() =>
                                  setZoomedPhoto({
                                    src: livePagePhotoUrl,
                                    caption: `${book.title} — पृष्ठ ${pageNum} (मूल किताबको फोटो र डिजाइन)`,
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                              >
                                <ZoomIn className="h-3 w-3" />
                                <span className="hidden sm:inline">{isNe ? 'बढाएर हेर्नुहोस्' : 'Zoom'}</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setViewMode('pdf')}
                              className="rounded-md bg-blue-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-blue-800"
                            >
                              Full PDF
                            </button>
                          </div>
                        </div>

                        <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-slate-100/75 p-2.5 sm:p-3 dark:bg-slate-950/60">
                          {renderingPagePhoto && !livePagePhotoUrl ? (
                            <div className="flex h-full w-full flex-col items-center justify-center gap-2 rounded-xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900">
                              <Loader2 className="h-6 w-6 animate-spin text-blue-700" />
                              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                {isNe ? `पृष्ठ ${pageNum} को सफा फोटो तयार हुँदैछ...` : `Rendering Page ${pageNum}...`}
                              </span>
                            </div>
                          ) : livePagePhotoUrl ? (
                            <button
                              type="button"
                              onClick={() =>
                                setZoomedPhoto({
                                  src: livePagePhotoUrl,
                                  caption: `${book.title} — पृष्ठ ${pageNum} (मूल किताबको फोटो र डिजाइन)`,
                                })
                              }
                              className="flex h-full w-full items-center justify-center rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                              title="फोटो ठूलो बनाएर हेर्न क्लिक गर्नुहोस्"
                            >
                              <img
                                src={livePagePhotoUrl}
                                alt={`${book.title} Page ${pageNum} Original Book Page`}
                                className="max-h-full max-w-full w-auto h-auto rounded-lg bg-white object-contain shadow-sm ring-1 ring-slate-900/10"
                              />
                            </button>
                          ) : (
                            <div className="flex h-full w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white p-4 text-center dark:border-slate-700 dark:bg-slate-900">
                              <p className="text-xs font-medium text-slate-500">
                                {isNe ? 'पृष्ठको फोटो उपलब्ध छैन।' : 'Page image unavailable.'}
                              </p>
                              <button
                                type="button"
                                onClick={() => setRenderRetryCount((c) => c + 1)}
                                className="rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
                              >
                                {isNe ? 'पुनः लोड गर्नुहोस्' : 'Reload Photo'}
                              </button>
                            </div>
                          )}
                        </div>

                        <div className="flex h-9 shrink-0 items-center justify-between border-t border-slate-100 bg-slate-50/70 px-3.5 text-[11px] font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-400">
                          <span>
                            {isNe ? `पृष्ठ ${pageNum} / ${totalPages}` : `Page ${pageNum} of ${totalPages}`}
                          </span>
                          <span>{isNe ? 'ठूलो हेर्न फोटोमा क्लिक गर्नुहोस्' : 'Tap photo to zoom'}</span>
                        </div>
                      </section>
                    )}

                    {/* RIGHT PANEL: Page-Synced Top-to-Bottom Ordered Text (exact equal height with Photo) */}
                    <section
                      className={`${
                        showPhotoPane ? equalPaneHeightClass : 'min-h-[520px]'
                      } flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900`}
                    >
                      <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/90 px-3.5 dark:border-slate-800 dark:bg-slate-900/90">
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-blue-100 px-2 py-0.5 text-[11px] font-bold text-blue-800 dark:bg-blue-950/70 dark:text-blue-300">
                          {isNe ? `पृष्ठको सफा टेक्स्ट · पृष्ठ ${pageNum}` : `Synced Page Text · Page ${pageNum}`}
                        </span>
                        <div className="flex items-center gap-2">
                          {(pdfDoc || livePagePhotoUrl) && (
                            <button
                              type="button"
                              disabled={extractingPageOcr}
                              onClick={() => void handleExtractPageTextFromPhoto()}
                              className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-1 text-[11px] font-semibold text-blue-800 hover:bg-blue-100 disabled:opacity-60 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-200"
                              title={
                                isNe
                                  ? 'फोटो वा डायग्रामबाट सफा टेक्स्ट निकाल्नुहोस्'
                                  : 'Read text from page photo & diagram'
                              }
                            >
                              {extractingPageOcr ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Scan className="h-3 w-3" />
                              )}
                              <span>
                                {extractingPageOcr
                                  ? isNe
                                    ? 'पढ्दै...'
                                    : 'Reading...'
                                  : isNe
                                    ? 'फोटोबाट टेक्स्ट'
                                    : 'Scan Text'}
                              </span>
                            </button>
                          )}
                          <span className="hidden sm:inline text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            {loadingCompanionText
                              ? isNe
                                ? 'पृष्ठ पढ्दै...'
                                : 'Extracting...'
                              : cleanParagraphs.length > 0
                                ? isNe
                                  ? 'माथिदेखि तल क्रमबद्ध'
                                  : 'Top-to-Bottom Ordered'
                                : isNe
                                  ? 'चित्र मुख्य पृष्ठ'
                                  : 'Visual / Diagram Page'}
                          </span>
                        </div>
                      </div>

                      <div
                        onMouseUp={handleTextSelectionInReflow}
                        className="min-h-0 flex-1 overflow-y-auto bg-white px-5 py-4 sm:px-6 sm:py-5 dark:bg-slate-900"
                      >
                        {book.conversionStatus === 'ocr_needed' && !pageExtractedText && (
                          <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                            <p className="font-bold">
                              यस पृष्ठको टेक्स्ट सफासँग निकाल्न सकिएन (Scanned PDF Page)
                            </p>
                            <p className="mt-1">
                              बायाँको मूल किताबको फोटो वा Full PDF बाट सफासँग पढ्न सक्नुहुन्छ।
                            </p>
                          </div>
                        )}

                        {pageOcrError && cleanParagraphs.length > 0 && (
                          <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-200">
                            {pageOcrError}
                          </div>
                        )}

                        {cleanParagraphs.length > 0 &&
                          !extractingPageOcr &&
                          looksLikeCorruptedOcrText(pageExtractedText) && (
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
                              <span className="font-medium">
                                {isNe
                                  ? 'पुरानो स्क्यान टेक्स्टमा अक्षर बिग्रिएको देखिन्छ।'
                                  : 'Saved scan text looks garbled.'}
                              </span>
                              <button
                                type="button"
                                onClick={() => void handleExtractPageTextFromPhoto()}
                                className="rounded-md bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-700"
                              >
                                {isNe ? 'फेरि सफा गर्नुहोस्' : 'Re-scan Cleanly'}
                              </button>
                            </div>
                          )}

                        {loadingCompanionText && cleanParagraphs.length === 0 ? (
                          <div className="flex h-48 flex-col items-center justify-center gap-2 text-slate-400">
                            <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
                            <span className="text-xs font-medium">
                              {isNe ? `पृष्ठ ${pageNum} को टेक्स्ट मिलाउँदै...` : `Aligning Page ${pageNum} text...`}
                            </span>
                          </div>
                        ) : cleanParagraphs.length > 0 ? (
                          <div
                            style={{ fontSize: `${fontSize}px`, lineHeight: 1.8 }}
                            className="space-y-3.5 font-normal text-slate-800 tabular-nums dark:text-slate-100"
                          >
                            {cleanParagraphs.map((paragraph, pIdx) => {
                              const paraLines = paragraph
                                .split('\n')
                                .map((l) => l.trim())
                                .filter(Boolean);
                              const isHeadingLine =
                                paraLines.length === 1 &&
                                paraLines[0].length <= 68 &&
                                (pIdx === 0 ||
                                  /^(?:पाठ|एकाइ|अभ्यास|उदाहरण|Unit|Lesson|Exercise|Chapter|Example|\d+\.)/i.test(
                                    paraLines[0]
                                  ));
                              return (
                                <div
                                  key={`${pageNum}_p_${pIdx}`}
                                  className={
                                    isHeadingLine
                                      ? 'border-b border-slate-100 pb-1.5 font-bold text-slate-900 dark:border-slate-800 dark:text-white'
                                      : 'whitespace-pre-wrap break-words'
                                  }
                                >
                                  {paraLines.join('\n')}
                                </div>
                              );
                            })}
                          </div>
                        ) : extractingPageOcr && cleanParagraphs.length === 0 ? (
                          <div className="flex h-48 flex-col items-center justify-center gap-2.5 text-emerald-700 dark:text-emerald-300">
                            <Loader2 className="h-6 w-6 animate-spin" />
                            <span className="text-xs font-semibold">
                              {isNe
                                ? `पृष्ठ ${pageNum} को फोटोबाट टेक्स्ट पढ्दैछ...`
                                : `Reading text from Page ${pageNum} photo...`}
                            </span>
                          </div>
                        ) : (
                          <div className="flex h-full min-h-[240px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center dark:border-slate-800 dark:bg-slate-950/40">
                            <BookOpen className="h-7 w-7 text-slate-400" />
                            <p className="mt-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
                              {isNe
                                ? `पृष्ठ ${pageNum} मा मुख्य रूपमा चित्र / गणितको डायग्राम छ।`
                                : `Page ${pageNum} mainly contains illustrations or math diagrams.`}
                            </p>
                            <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
                              {isNe
                                ? 'तलको बटन थिचेर फोटोबाट टेक्स्ट र डायग्राम विवरण निकाल्नुहोस्, वा "Full PDF" मा पूरा पृष्ठ हेर्नुहोस्।'
                                : 'Extract text and diagram notes from this page photo below, or switch to "Full PDF" for full clarity.'}
                            </p>
                            {pageOcrError && (
                              <p className="mt-2.5 max-w-sm rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-200">
                                {pageOcrError}
                              </p>
                            )}
                            <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
                              {(pdfDoc || livePagePhotoUrl) && (
                                <button
                                  type="button"
                                  disabled={extractingPageOcr}
                                  onClick={() => void handleExtractPageTextFromPhoto()}
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                                >
                                  {extractingPageOcr ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <Scan className="h-3.5 w-3.5" />
                                  )}
                                  <span>
                                    {extractingPageOcr
                                      ? isNe
                                        ? `पृष्ठ ${pageNum} को फोटो पढ्दै...`
                                        : `Reading Page ${pageNum}...`
                                      : isNe
                                        ? 'फोटोबाट टेक्स्ट निकाल्नुहोस्'
                                        : 'Read Text from Photo'}
                                  </span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setViewMode('pdf')}
                                className="rounded-lg bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
                              >
                                Full PDF
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Page-Specific Textbook Figures ONLY (strictly matched to current pageNum!) */}
                        {pageSpecificAssets.length > 0 && (
                          <div className="mt-5 border-t border-slate-100 pt-4 space-y-3 dark:border-slate-800">
                            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                              {isNe
                                ? `पृष्ठ ${pageNum} का चित्र र डायग्राम`
                                : `Page ${pageNum} Figures & Diagrams`}
                            </p>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                              {pageSpecificAssets.map((asset) => {
                                const isGenerated = asset.sourceType === 'generated_illustration';
                                const imgSrc = asset.enhancedDataUrl || asset.dataUrl;
                                return (
                                  <figure
                                    key={asset.id}
                                    className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-950/60"
                                  >
                                    <button
                                      type="button"
                                      onClick={() => setZoomedPhoto({ src: imgSrc, caption: asset.caption })}
                                      className="block w-full"
                                    >
                                      <img
                                        src={imgSrc}
                                        alt={asset.caption}
                                        className="h-40 w-full rounded-lg bg-white object-contain"
                                      />
                                    </button>
                                    <figcaption className="mt-2 space-y-1">
                                      <span
                                        className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-bold ${
                                          isGenerated
                                            ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300'
                                            : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                                        }`}
                                      >
                                        {isGenerated
                                          ? `Illustration · Page ${asset.pageNumber}`
                                          : `Original Figure · Page ${asset.pageNumber}`}
                                      </span>
                                      <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                                        {asset.caption}
                                      </p>
                                    </figcaption>
                                  </figure>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex h-9 shrink-0 items-center justify-between border-t border-slate-100 bg-slate-50/70 px-3.5 text-[11px] font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-400">
                        <span>
                          {isNe ? `पृष्ठ ${pageNum} / ${totalPages}` : `Page ${pageNum} of ${totalPages}`}
                        </span>
                        <span>{isNe ? 'शब्द छान्दा अर्थ देखिन्छ' : 'Select text to look up or highlight'}</span>
                      </div>
                    </section>
                  </div>
                );
              })()}
            </div>
          )}

          {/* Unified Book Page Control Bar directly attached at the bottom of the open Book */}
          <div className="no-print flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-3 py-2.5 sm:px-4 dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              disabled={pageNum <= 1}
              onClick={() => setPageNum((p) => Math.max(1, p - 1))}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-800 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-35 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>{isNe ? 'अघिल्लो पेज' : 'Prev Page'}</span>
            </button>

            <div className="flex flex-wrap items-center justify-center gap-2">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const parsed = Number(pageInput);
                  if (!Number.isNaN(parsed)) {
                    setPageNum(Math.max(1, Math.min(totalPages, Math.floor(parsed))));
                  }
                }}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                <span className="font-semibold text-slate-500 dark:text-slate-400">
                  {isNe ? 'पृष्ठ' : 'Page'}
                </span>
                <input
                  type="text"
                  value={pageInput}
                  onChange={(e) => setPageInput(e.target.value)}
                  className="w-12 rounded border border-slate-300 bg-white py-0.5 text-center font-mono-num text-xs font-bold text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                  aria-label="Current page number"
                />
                <span className="font-mono-num font-semibold text-slate-500 dark:text-slate-400">
                  / {totalPages}
                </span>
              </form>

              {viewMode === 'pdf' && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setFitMode('page')}
                    className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold transition-colors ${
                      fitMode === 'page'
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                    }`}
                    title="Auto-Fit Whole Page to Display"
                  >
                    <Scan className="h-3.5 w-3.5" />
                    <span>Auto Fit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFitMode('width')}
                    className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold transition-colors ${
                      fitMode === 'width'
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                    }`}
                    title="Fit Width"
                  >
                    <MoveHorizontal className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Width</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const base = fitMode === 'custom' ? zoom : actualRenderedScaleRef.current;
                      setFitMode('custom');
                      setZoom(Math.max(0.4, Math.round((base - 0.15) * 100) / 100));
                    }}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                    title="Zoom Out"
                    aria-label="Zoom out"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-[44px] text-center font-mono-num text-[11px] font-bold text-slate-700 dark:text-slate-200">
                    {displayedZoomPct}%
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const base = fitMode === 'custom' ? zoom : actualRenderedScaleRef.current;
                      setFitMode('custom');
                      setZoom(Math.min(2.5, Math.round((base + 0.15) * 100) / 100));
                    }}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                    title="Zoom In"
                    aria-label="Zoom in"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setRotation((r) => (r + 90) % 360)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                    title={`Rotate (${rotation}°)`}
                    aria-label="Rotate page"
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={pageNum >= totalPages}
              onClick={() => setPageNum((p) => Math.min(totalPages, p + 1))}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-700 px-3 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-35"
            >
              <span>{isNe ? 'अर्को पेज' : 'Next Page'}</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Optional Collapsible Right Companion Deck (Hidden by default so the book fills 100% display!) */}
        {showToolsPanel && (
        <div className="lg:col-span-4 flex flex-col rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="grid grid-cols-4 gap-0.5 border-b border-slate-200 p-1.5 dark:border-slate-800">
            {[
              { id: 'chapters', label: 'Chapters' },
              { id: 'study', label: 'Study Q&A' },
              { id: 'assistant', label: 'Listen' },
              { id: 'notes', label: 'Notes' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSidebarTab(tab.id as typeof sidebarTab)}
                className={`rounded-lg py-2 text-[11px] font-semibold transition-colors ${
                  sidebarTab === tab.id
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-4 max-h-[calc(100vh-220px)]">
            {sidebarTab === 'study' && (() => {
              // STRICT GUARD: Only Parent-Approved study packs are visible to the Child
              const approvedPacks = chapterStudyPacks.filter(
                (p) => p.bookId === book.id && p.approvalStatus === 'approved'
              );
              const activePack =
                (currentChapter &&
                  approvedPacks.find((p) => p.chapterId === currentChapter.id)) ||
                approvedPacks[0];

              if (!activePack) {
                return (
                  <div className="rounded-xl border border-dashed border-slate-200 p-5 text-center space-y-2 dark:border-slate-800">
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      अहिलेसम्म कुनै Parent-Approved Study Pack छैन (No Approved Study Pack Yet)
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {effectiveRole === 'parent'
                        ? 'Parent Control Center → Questions & Answers बाट यस पाठका Q&A, Revision र Quiz तयार गरी Approve गर्नुहोस्।'
                        : 'अभिभावकले प्रश्न-उत्तर (Q&A) र अभ्यास स्वीकृत (Approve) गरेपछि यहाँ देखिनेछन्।'}
                    </p>
                  </div>
                );
              }

              const mcqs = [...activePack.mcqs, ...activePack.trueFalse];
              const writtenQas = [
                ...activePack.fillBlanks,
                ...activePack.shortQuestions,
                ...activePack.longQuestions,
              ];

              return (
                <div className="space-y-4 text-xs">
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/30">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-emerald-800 dark:text-emerald-300">
                        ✓ Parent Approved · {toNepaliClassLabel(activePack.gradeNumber)}
                      </span>
                      {currentChapter && (
                        <button
                          type="button"
                          onClick={() =>
                            void saveReadingProgress(book, { toggleChapterId: currentChapter.id })
                          }
                          className="rounded-md bg-white px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200 dark:bg-slate-900 dark:text-emerald-300"
                        >
                          {progress?.completedChapterIds?.includes(currentChapter.id)
                            ? 'Completed ✓'
                            : 'Mark Done'}
                        </button>
                      )}
                    </div>
                    <p className="mt-1 font-bold text-slate-900 dark:text-white">
                      {activePack.chapterTitle}
                    </p>
                    {activePack.revisionSummary && (
                      <p className="mt-1.5 leading-relaxed text-slate-700 dark:text-slate-300">
                        {activePack.revisionSummary}
                      </p>
                    )}
                  </div>

                  {activePack.importantWords.length > 0 && (
                    <div>
                      <p className="font-bold text-slate-800 dark:text-slate-200 mb-1.5">
                        महत्वपूर्ण शब्द (Important Words)
                      </p>
                      <div className="space-y-1.5">
                        {activePack.importantWords.map((w, idx) => (
                          <div
                            key={idx}
                            className="rounded-lg border border-sky-200 bg-sky-50/80 px-2.5 py-1.5 text-[11px] dark:border-slate-700 dark:bg-slate-800"
                          >
                            <span className="font-bold text-blue-800 dark:text-blue-300">
                              {w.word}
                            </span>
                            {w.meaning && (
                              <span className="text-slate-700 dark:text-slate-300">
                                {' '}
                                — {w.meaning}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {mcqs.length > 0 && (
                    <div className="space-y-2.5">
                      <p className="font-bold text-slate-800 dark:text-slate-200">
                        अभ्यास क्विज़ (Quick Quiz)
                      </p>
                      {mcqs.map((q) => {
                        const chosen = quizSelections[q.id];
                        const isRight =
                          chosen &&
                          chosen.trim().toLowerCase() === q.answer.trim().toLowerCase();
                        return (
                          <div
                            key={q.id}
                            className="rounded-xl border border-slate-200 p-3 space-y-2 dark:border-slate-800"
                          >
                            <p className="font-semibold text-slate-900 dark:text-white">
                              {q.question}
                            </p>
                            <div className="grid grid-cols-1 gap-1.5">
                              {(q.options && q.options.length > 0
                                ? q.options
                                : ['True', 'False']
                              ).map((opt) => (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() =>
                                    setQuizSelections((prev) => ({ ...prev, [q.id]: opt }))
                                  }
                                  className={`rounded-lg border px-2.5 py-1.5 text-left text-[11px] font-medium transition ${
                                    chosen === opt
                                      ? isRight
                                        ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                                        : 'border-rose-400 bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300'
                                      : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'
                                  }`}
                                >
                                  {opt}
                                </button>
                              ))}
                            </div>
                            {chosen && (
                              <p
                                className={`text-[11px] font-semibold ${
                                  isRight ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-300'
                                }`}
                              >
                                {isRight ? 'शाबाश! सही उत्तर 🎉' : `सही उत्तर: ${q.answer}`}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {writtenQas.length > 0 && (
                    <div className="space-y-2">
                      <p className="font-bold text-slate-800 dark:text-slate-200">
                        प्रश्न और उत्तर (Approved Q&amp;A)
                      </p>
                      {writtenQas.map((q) => {
                        const shown = Boolean(revealedAnswers[q.id]);
                        return (
                          <div
                            key={q.id}
                            className="rounded-xl border border-slate-200 p-3 space-y-1.5 dark:border-slate-800"
                          >
                            <p className="font-semibold text-slate-900 dark:text-white">
                              Q: {q.question}
                            </p>
                            <button
                              type="button"
                              onClick={() =>
                                setRevealedAnswers((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                              }
                              className="text-[11px] font-bold text-blue-700 hover:underline dark:text-blue-400"
                            >
                              {shown ? 'उत्तर छुपाएं' : 'उत्तर देखें (Show Answer)'}
                            </button>
                            {shown && (
                              <p className="rounded-lg bg-slate-50 p-2 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                                {q.answer}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {activePack.homeworkQuestions.length > 0 && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 space-y-1 dark:border-amber-900/50 dark:bg-amber-950/30">
                      <p className="font-bold text-amber-900 dark:text-amber-300">
                        गृहकार्य (Homework)
                      </p>
                      <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-slate-300">
                        {activePack.homeworkQuestions.map((hw) => (
                          <li key={hw.id}>{hw.question}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })()}

            {sidebarTab === 'chapters' && (
              <div className="space-y-2">
                {chapters.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500">
                    No chapters listed yet. Navigate using the page controls above.
                  </p>
                ) : (
                  chapters.map((ch) => {
                    const isCompleted = progress?.completedChapterIds?.includes(ch.id);
                    const isActive = currentChapter?.id === ch.id;
                    return (
                      <div
                        key={ch.id}
                        className={`flex items-start justify-between gap-2 rounded-lg border p-3 transition-colors ${
                          isActive
                            ? 'border-blue-600 bg-blue-50/60 dark:border-blue-500 dark:bg-blue-950/40'
                            : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setPageNum(ch.startPage)}
                          className="flex-1 text-left"
                        >
                          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {ch.chapterNumber}. {ch.title}
                          </p>
                          <p className="mt-0.5 font-mono-num text-xs text-slate-500 dark:text-slate-400">
                            Pages {ch.startPage}–{ch.endPage}
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => void saveReadingProgress(book, { toggleChapterId: ch.id })}
                          title={isCompleted ? 'Mark chapter incomplete' : 'Mark chapter complete'}
                          className={`rounded-lg p-1.5 transition-colors ${
                            isCompleted
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-slate-300 hover:text-slate-500 dark:text-slate-600'
                          }`}
                        >
                          <CheckCircle2 className="h-5 w-5" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {sidebarTab === 'assistant' && (
              <div className="space-y-5">
                <div>
                  <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                    <Volume2 className="h-4 w-4 text-blue-700 dark:text-blue-400" />
                    Read Page Aloud (English &amp; नेपाली Voice)
                  </h3>
                  <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'en', label: 'English' },
                        { id: 'ne', label: 'नेपाली' },
                      ] as const
                    ).map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => setTtsLang(l.id)}
                        className={`rounded-lg border py-1.5 text-xs font-medium ${
                          ttsLang === l.id
                            ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                            : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {l.label}
                      </button>
                    ))}
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {matchingVoice
                      ? `Online Studio Voice (HD): ${ttsLang === 'ne' ? 'नेपाली (ne-NP)' : 'English (en-US)'}`
                      : `Online Studio Voice active for ${ttsLang === 'ne' ? 'नेपाली (Clear Engine)' : 'English'}.`}
                  </p>

                  <div className="mt-3 space-y-2">
                    <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
                      <span>Reading Speed (बिस्तारै / छिटो)</span>
                      <span className="font-mono-num font-bold text-blue-700 dark:text-blue-400">
                        {ttsRate.toFixed(2)}x
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1">
                      {[
                        { label: 'Slow', val: 0.75 },
                        { label: 'Normal', val: 1.0 },
                        { label: 'Fast', val: 1.25 },
                        { label: '1.5x', val: 1.5 },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => updateVoiceSettings({ rate: preset.val })}
                          className={`rounded-lg py-1 text-[11px] font-semibold transition-colors ${
                            Math.abs(ttsRate - preset.val) < 0.03
                              ? 'bg-blue-700 text-white'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                    <input
                      type="range"
                      min={0.6}
                      max={2.0}
                      step={0.05}
                      value={ttsRate}
                      onChange={(e) => updateVoiceSettings({ rate: Number(e.target.value) })}
                      className="w-full accent-blue-700"
                    />
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => speakText(pageExtractedText)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-700 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Read Page {pageNum}
                    </button>
                    {ttsState !== 'idle' && (
                      <>
                        <button
                          type="button"
                          onClick={togglePauseSpeech}
                          className="rounded-lg border border-slate-200 p-2 text-slate-700 dark:border-slate-700 dark:text-slate-200"
                          aria-label="Pause or resume speech"
                        >
                          {ttsState === 'speaking' ? (
                            <Pause className="h-4 w-4" />
                          ) : (
                            <Play className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={stopSpeech}
                          className="rounded-lg border border-slate-200 p-2 text-rose-600 dark:border-slate-700 dark:text-rose-400"
                          aria-label="Stop reading"
                        >
                          <Square className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={!pageExtractedText.trim()}
                    onClick={() =>
                      book &&
                      openQaHubForBook({
                        bookId: book.id,
                        pageNumber: pageNum,
                        tab: 'translate',
                        translateText: pageExtractedText.slice(0, 1200),
                      })
                    }
                    className="mt-2.5 w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-40 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300"
                  >
                    <Languages className="h-3.5 w-3.5" />
                    Translate Page {pageNum} (English ↔ नेपाली)
                  </button>
                </div>

                <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
                  <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                    Offline Word &amp; Context Lookup
                  </h3>
                  <form onSubmit={(e) => handleWordLookup(e)} className="mt-2 flex gap-2">
                    <input
                      type="text"
                      value={lookupInput}
                      onChange={(e) => setLookupInput(e.target.value)}
                      placeholder="Type a word or phrase..."
                      className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                    <button
                      type="submit"
                      disabled={!lookupInput.trim()}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-500"
                    >
                      <Search className="h-3.5 w-3.5" />
                      Lookup
                    </button>
                  </form>

                  {lookupResult && (
                    <div className="mt-3 space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-slate-700 dark:bg-slate-800/70">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <span className="font-display text-sm font-bold text-slate-900 dark:text-white">
                            {lookupResult.term}
                          </span>
                          <span className="ml-2 font-mono text-slate-500 dark:text-slate-400">
                            /{lookupResult.pronunciation}/
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => speakText(lookupResult.term, 'en')}
                          className="rounded-md border border-slate-200 bg-white p-1.5 text-blue-700 hover:bg-blue-50 dark:border-slate-600 dark:bg-slate-900 dark:text-blue-400"
                          title="Hear pronunciation"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <p className="text-slate-700 dark:text-slate-200">{lookupResult.simpleMeaning}</p>
                      <p className="italic text-slate-600 dark:text-slate-400">{lookupResult.example}</p>
                      {lookupResult.matchedPages.length > 0 && (
                        <div className="pt-1.5 border-t border-slate-200 dark:border-slate-700 space-y-1">
                          <p className="font-semibold text-slate-600 dark:text-slate-300">
                            Also mentioned on:
                          </p>
                          {lookupResult.matchedPages.map((mp, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setPageNum(mp.pageNumber)}
                              className="block text-left text-blue-700 hover:underline dark:text-blue-400"
                            >
                              Page {mp.pageNumber} — {mp.snippet.slice(0, 75)}...
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {sidebarTab === 'notes' && (
              <div className="space-y-5">
                <form onSubmit={(e) => void handleAddHighlight(e)} className="space-y-2.5">
                  <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Highlighter className="h-4 w-4 text-amber-500" />
                    Highlight Important Text (Page {pageNum})
                  </h3>
                  <textarea
                    rows={2}
                    value={highlightDraft}
                    onChange={(e) => setHighlightDraft(e.target.value)}
                    placeholder="Paste or select an important line from this page..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <input
                    type="text"
                    value={highlightNote}
                    onChange={(e) => setHighlightNote(e.target.value)}
                    placeholder="Optional study note..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <div className="flex items-center justify-between">
                    <div className="flex gap-1.5">
                      {(['yellow', 'blue', 'green', 'rose'] as const).map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setHighlightColor(c)}
                          className={`h-6 w-6 rounded-full border-2 ${
                            c === 'yellow'
                              ? 'bg-amber-200'
                              : c === 'blue'
                              ? 'bg-sky-200'
                              : c === 'green'
                              ? 'bg-emerald-200'
                              : 'bg-rose-200'
                          } ${highlightColor === c ? 'border-slate-900 dark:border-white' : 'border-transparent'}`}
                          aria-label={`Highlight color ${c}`}
                        />
                      ))}
                    </div>
                    <button
                      type="submit"
                      disabled={!highlightDraft.trim()}
                      className="rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-40"
                    >
                      Save Highlight
                    </button>
                  </div>
                </form>

                <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
                  <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Bookmarks ({bookmarks.length})
                  </h4>
                  <div className="mt-2 space-y-1.5">
                    {bookmarks.length === 0 ? (
                      <p className="text-xs text-slate-400">No bookmarks yet.</p>
                    ) : (
                      bookmarks.map((bm) => (
                        <button
                          key={bm.page}
                          type="button"
                          onClick={() => setPageNum(bm.page)}
                          className="flex w-full items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-left text-xs hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800"
                        >
                          <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                            {bm.label}
                          </span>
                          <span className="font-mono-num text-blue-700 dark:text-blue-400">
                            P.{bm.page}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
                  <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Highlights ({highlights.length})
                  </h4>
                  <div className="mt-2 space-y-2">
                    {highlights.length === 0 ? (
                      <p className="text-xs text-slate-400">No highlights saved yet.</p>
                    ) : (
                      highlights.map((hl) => (
                        <div
                          key={hl.id}
                          className="rounded-lg border border-slate-200 p-3 text-xs dark:border-slate-800"
                        >
                          <div className="flex items-center justify-between">
                            <button
                              type="button"
                              onClick={() => setPageNum(hl.page)}
                              className="font-mono-num font-semibold text-blue-700 hover:underline dark:text-blue-400"
                            >
                              Page {hl.page}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleRemoveHighlight(hl.id)}
                              className="text-slate-400 hover:text-rose-600"
                              aria-label="Remove highlight"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <p className="mt-1.5 rounded bg-amber-50/90 p-2 text-slate-800 dark:bg-amber-950/40 dark:text-amber-100">
                            &ldquo;{hl.text}&rdquo;
                          </p>
                          {hl.note && (
                            <p className="mt-1 text-slate-600 dark:text-slate-400">{hl.note}</p>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
        )}
      </div>

      {/* Scroll Down Below the Book: Horizontal Side-Scrollable Parts/Lessons Strip + Study Companion */}
      {bookParts.length > 0 && (
        <div className="no-print flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <span className="shrink-0 text-xs font-bold text-slate-600 dark:text-slate-300">
            {isNe ? 'पाठहरू (दायाँ–बायाँ स्क्रोल):' : 'Lessons (Scroll Sideways):'}
          </span>
          <div className="flex flex-1 items-center gap-2 overflow-x-auto pb-1">
            {bookParts.map((part) => {
              const isCurrent = activePart?.id === part.id;
              return (
                <button
                  key={part.id}
                  type="button"
                  onClick={() => setPageNum(part.startPage)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    isCurrent
                      ? 'border-indigo-600 bg-indigo-700 text-white shadow-xs'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                  }`}
                  title={`${part.title} (P.${part.startPage}–${part.endPage})`}
                >
                  <span>{isNe ? part.labelNe : part.labelEn}</span>
                  <span
                    className={`max-w-[160px] truncate text-[11px] font-normal ${
                      isCurrent ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {part.title.startsWith('पृष्ठ ')
                      ? isNe
                        ? `पृ. ${toNepaliDigits(part.startPage)}–${toNepaliDigits(part.endPage)}`
                        : `P.${part.startPage}–${part.endPage}`
                      : part.title}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Directly BELOW the Open PDF Book: Written Q&A, Word Meanings, Lesson Grammar & Part Navigation */}
      <BookStudyCompanionPanel
        book={book}
        pageNum={pageNum}
        totalPages={totalPages}
        parts={bookParts}
        activePart={activePart}
        companion={pageCompanion}
        isLoadingText={loadingCompanionText}
        preferredLanguage={preferredLanguage}
        onJumpToPage={(targetPage) => setPageNum(targetPage)}
        onOpenGrammarStudio={() => setActiveView('grammar')}
        onAskTeacher={(question) =>
          openAiTeacherWithContext({
            bookId: book.id,
            chapterTitle: activePart?.title || currentChapter?.title,
            initialQuestion:
              question || `Explain page ${pageNum} of ${book.title} in simple language.`,
          })
        }
      />

      {zoomedPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
          onClick={() => setZoomedPhoto(null)}
          role="dialog"
          aria-modal="true"
          aria-label={zoomedPhoto.caption}
        >
          <div
            className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                {zoomedPhoto.caption}
              </p>
              <button
                type="button"
                onClick={() => setZoomedPhoto(null)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
                <span>बन्द गर्नुहोस् (Close)</span>
              </button>
            </div>
            <div className="flex-1 overflow-auto bg-slate-100 p-4 text-center dark:bg-slate-950">
              <img
                src={zoomedPhoto.src}
                alt={zoomedPhoto.caption}
                className="mx-auto max-h-[80vh] w-auto rounded-lg bg-white object-contain shadow-lg"
              />
            </div>
          </div>
        </div>
      )}

      <CancelConfirmDialog open={confirmOpen} onConfirmYes={confirmYes} onCancelNo={cancelNo} />
    </div>
  );
};
