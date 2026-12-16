import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileQuestion,
  FileText,
  FileUp,
  Languages,
  Layers,
  List,
  Loader2,
  Pencil,
  Save,
  Search,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import {
  detectPrintedPageNumber,
  extractPageHeading,
  inspectPdfPagesOffline,
  LARGE_PDF_STREAM_THRESHOLD_BYTES,
  MAX_PDF_BYTES,
  processAndIndexBookOffline,
  saveManualPageTextOffline,
  validatePdfFile,
  type PdfProcessProgress,
} from '../lib/pdfProcessor';
import {
  getLocalPdfUploadConfig,
  ResumableUploadError,
  type LocalPdfUploadConfig,
} from '../lib/offlineStorage';
import { formatBytes } from '../lib/subjectIcons';
import { normalizeNepaliPdfText } from '../lib/preetiToUnicode';
import {
  getVoiceState,
  speakTextHybrid,
  stopSpeaking,
  subscribeVoiceState,
  type VoicePlaybackState,
} from '../lib/voiceAndAi';
import { VoiceControlBar } from './VoiceControlBar';
import type { DetectedPageText } from '../types';

export const PdfLoaderView: React.FC = () => {
  const {
    user,
    activeClassroom,
    subjects,
    books,
    chaptersByBook,
    activeStudent,
    loadChunksForBooks,
    openBookReader,
    openQaHubForBook,
    refreshAllData,
    showToast,
  } = useSchool();

  const [mode, setMode] = useState<'upload' | 'saved'>('upload');

  // Upload & Auto-Detect state (Single + Multiple PDF batch support)
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [batchQueue, setBatchQueue] = useState<
    Array<{
      file: File;
      status: 'valid' | 'invalid' | 'saving' | 'saved' | 'error';
      message: string;
      pdfVersion?: string;
    }>
  >([]);
  const [savingBatch, setSavingBatch] = useState(false);
  const [bookTitle, setBookTitle] = useState('');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || '');
  const [classLevel, setClassLevel] = useState(
    activeClassroom?.name || activeStudent?.classLevel || 'कक्षा १'
  );
  const [academicYear, setAcademicYear] = useState(activeStudent?.academicYear || '2083 BS (2026-2027)');
  const [enableLocalOcr, setEnableLocalOcr] = useState(false);

  const [detecting, setDetecting] = useState(false);
  const [savingBook, setSavingBook] = useState(false);
  const [progress, setProgress] = useState<PdfProcessProgress | null>(null);
  const [detectedPages, setDetectedPages] = useState<DetectedPageText[]>([]);
  const [savedBookId, setSavedBookId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploadConfig, setUploadConfig] = useState<LocalPdfUploadConfig | null>(null);
  const [resumeSession, setResumeSession] = useState<{ uploadId: string; bookId: string } | null>(
    null
  );

  useEffect(() => {
    void getLocalPdfUploadConfig().then(setUploadConfig);
  }, []);

  const maxAllowedMb = uploadConfig?.maxPdfMb || Math.round(MAX_PDF_BYTES / (1024 * 1024));

  // Instant 1-by-1 Page View (default!) + optional All Pages search mode
  const [viewLayout, setViewLayout] = useState<'single' | 'all'>('single');
  const [currentPageNum, setCurrentPageNum] = useState<number>(1);
  const [searchQuery, setSearchQuery] = useState('');

  // Saved Book Page Inspector state
  const [inspectBookId, setInspectBookId] = useState<string>(books[0]?.id || '');
  const [savedPages, setSavedPages] = useState<DetectedPageText[]>([]);
  const [loadingSavedPages, setLoadingSavedPages] = useState(false);
  const [editingPageNum, setEditingPageNum] = useState<number | null>(null);
  const [editPageDraft, setEditPageDraft] = useState('');
  const [savingPageEdit, setSavingPageEdit] = useState(false);

  // Voice playback state for Listen buttons
  const [voiceState, setVoiceState] = useState<VoicePlaybackState>(() => getVoiceState());

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return subscribeVoiceState(setVoiceState);
  }, []);

  useEffect(() => {
    if (!subjectId && subjects[0]) {
      setSubjectId(subjects[0].id);
    }
  }, [subjects, subjectId]);

  useEffect(() => {
    if (!inspectBookId && books[0]) {
      setInspectBookId(books[0].id);
    }
  }, [books, inspectBookId]);

  const activePages = mode === 'upload' ? detectedPages : savedPages;
  const activeBookIdForActions = mode === 'upload' ? savedBookId : inspectBookId;

  // Keep currentPageNum clamped to valid range whenever pages change
  useEffect(() => {
    if (activePages.length > 0 && (currentPageNum < 1 || currentPageNum > activePages.length)) {
      setCurrentPageNum(1);
    }
  }, [activePages.length, currentPageNum]);

  // Left/Right keyboard arrows for 1-by-1 page flipping
  useEffect(() => {
    if (viewLayout !== 'single' || activePages.length <= 1 || editingPageNum !== null) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowRight') {
        setCurrentPageNum((p) => Math.min(activePages.length, p + 1));
      } else if (e.key === 'ArrowLeft') {
        setCurrentPageNum((p) => Math.max(1, p - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [viewLayout, activePages.length, editingPageNum]);

  // Load page-by-page extracted text for an already saved book
  const loadSavedBookPages = async (bookId: string) => {
    const bk = books.find((b) => b.id === bookId);
    if (!bk) {
      setSavedPages([]);
      return;
    }
    setLoadingSavedPages(true);
    try {
      const chunks = await loadChunksForBooks([bk.id]);
      const byPage = new Map<
        number,
        { text: string; printed: number | null; sourceType: DetectedPageText['sourceType'] }
      >();
      for (const ch of chunks) {
        const prev = byPage.get(ch.pageNumber);
        if (!prev) {
          byPage.set(ch.pageNumber, {
            text: ch.text,
            printed: ch.printedPageNumber ?? detectPrintedPageNumber(ch.text),
            sourceType: ch.sourceType,
          });
        } else {
          prev.text = `${prev.text}\n\n${ch.text}`;
        }
      }

      const total = Math.max(bk.totalPages || 1, ...Array.from(byPage.keys(), (k) => k));
      const pages: DetectedPageText[] = [];
      for (let p = 1; p <= total; p++) {
        const entry = byPage.get(p);
        const text = normalizeNepaliPdfText(entry?.text.trim() || '');
        pages.push({
          pageNumber: p,
          printedPageNumber: entry?.printed ?? null,
          heading: extractPageHeading(text, p),
          text,
          wordCount: text ? text.split(/\s+/).filter(Boolean).length : 0,
          sourceType: text ? entry?.sourceType || 'pdf_text' : 'empty',
        });
      }
      setSavedPages(pages);
      setCurrentPageNum(1);
    } finally {
      setLoadingSavedPages(false);
    }
  };

  useEffect(() => {
    if (mode === 'saved' && inspectBookId) {
      void loadSavedBookPages(inspectBookId);
    }
  }, [mode, inspectBookId, books.length]);

  const runDetectionForFile = async (file: File, useOcr: boolean) => {
    setError(null);
    setSavedBookId(null);
    setViewLayout('single');
    setCurrentPageNum(1);
    setSearchQuery('');
    setDetecting(true);
    setDetectedPages([]);
    stopSpeaking();
    try {
      const res = await inspectPdfPagesOffline({
        file,
        enableLocalOcr: useOcr,
        onProgress: (p) => setProgress(p),
      });
      setDetectedPages(res.pages);
      setCurrentPageNum(1);
      setViewLayout('single');
      showToast(`Detected ${res.totalPages} pages — showing 1-by-1 starting at Page 1!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read this PDF file.');
    } finally {
      setDetecting(false);
    }
  };

  const handleFilesPicked = async (fileList: FileList | File[] | null | undefined) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    setError(null);

    if (files.length === 1) {
      const file = files[0];
      setBatchQueue([]);
      setResumeSession(null);
      const check = await validatePdfFile(file, uploadConfig?.maxPdfBytes);
      if (!check.valid) {
        setSelectedFile(null);
        setDetectedPages([]);
        setError(check.error || 'Corrupted or invalid PDF file.');
        return;
      }
      setSelectedFile(file);
      setBookTitle(file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').slice(0, 150));
      if (file.size >= LARGE_PDF_STREAM_THRESHOLD_BYTES) {
        setDetectedPages([]);
        showToast(
          `Large PDF (${formatBytes(file.size)}) validated! Click Save to stream via 4 MB chunks without memory lag.`
        );
      } else {
        void runDetectionForFile(file, enableLocalOcr);
      }
      return;
    }

    // Multiple PDF batch validation & queue
    const validatedQueue: Array<{
      file: File;
      status: 'valid' | 'invalid' | 'saving' | 'saved' | 'error';
      message: string;
      pdfVersion?: string;
    }> = [];
    for (const f of files) {
      const check = await validatePdfFile(f);
      validatedQueue.push({
        file: f,
        status: check.valid ? 'valid' : 'invalid',
        message: check.valid
          ? `Valid PDF ${check.pdfVersion || '1.4'} · ${formatBytes(check.sizeBytes)}`
          : check.error || 'Invalid or corrupted PDF',
        pdfVersion: check.pdfVersion,
      });
    }
    setBatchQueue(validatedQueue);

    const firstValid = validatedQueue.find((q) => q.status === 'valid');
    if (firstValid) {
      setSelectedFile(firstValid.file);
      setBookTitle(
        firstValid.file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').slice(0, 150)
      );
      void runDetectionForFile(firstValid.file, enableLocalOcr);
    } else {
      setError('None of the selected files are valid PDF documents (कुनै पनि मान्य PDF फाइल भेटिएन)।');
    }
  };

  const handleSaveBatchQueue = async () => {
    if (!user || batchQueue.length === 0) return;
    const chosenSub = subjects.find((s) => s.id === subjectId) || subjects[0];
    if (!chosenSub) {
      setError('No subject available. Please add a subject first.');
      return;
    }
    setSavingBatch(true);
    let savedCount = 0;
    try {
      for (let i = 0; i < batchQueue.length; i++) {
        const entry = batchQueue[i];
        if (entry.status !== 'valid') continue;
        setBatchQueue((prev) =>
          prev.map((q, idx) =>
            idx === i ? { ...q, status: 'saving', message: 'Indexing pages offline...' } : q
          )
        );
        try {
          const res = await processAndIndexBookOffline({
            file: entry.file,
            title: entry.file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').slice(0, 150),
            subjectId: chosenSub.id,
            subjectName: chosenSub.name,
            classLevel: classLevel.trim() || activeClassroom?.name || 'कक्षा १',
            academicYear: academicYear.trim() || '2083 BS (2026-2027)',
            classroomId: activeClassroom?.id,
            coverColor: chosenSub.colorKey,
            ownerId: user.uid,
            enableLocalOcr,
            onProgress: (p) => setProgress(p),
          });
          savedCount++;
          setBatchQueue((prev) =>
            prev.map((q, idx) =>
              idx === i
                ? { ...q, status: 'saved', message: `Saved offline (${res.book.totalPages} pages)` }
                : q
            )
          );
        } catch (err) {
          setBatchQueue((prev) =>
            prev.map((q, idx) =>
              idx === i
                ? {
                    ...q,
                    status: 'error',
                    message: err instanceof Error ? err.message : 'Failed to import PDF',
                  }
                : q
            )
          );
        }
      }
      await refreshAllData();
      if (savedCount > 0) {
        showToast(`Saved ${savedCount} PDF textbooks offline to Library!`);
      }
    } finally {
      setSavingBatch(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    void handleFilesPicked(e.dataTransfer.files);
  };

  const handleSavePdfToLibrary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile || !user) return;
    const chosenSub = subjects.find((s) => s.id === subjectId) || subjects[0];
    if (!chosenSub) {
      setError('No subject available. Please add a subject first.');
      return;
    }
    setSavingBook(true);
    setError(null);
    try {
      const res = await processAndIndexBookOffline({
        file: selectedFile,
        title: bookTitle.trim() || selectedFile.name.replace(/\.pdf$/i, ''),
        subjectId: chosenSub.id,
        subjectName: chosenSub.name,
        classLevel: classLevel.trim() || activeClassroom?.name || 'कक्षा १',
        academicYear: academicYear.trim() || '2083 BS (2026-2027)',
        classroomId: activeClassroom?.id,
        coverColor: chosenSub.colorKey,
        ownerId: user.uid,
        enableLocalOcr,
        resumeUploadId: resumeSession?.uploadId,
        existingBookId: resumeSession?.bookId,
        onUploadSession: (sess) => setResumeSession(sess),
        onProgress: (p) => setProgress(p),
      });
      setResumeSession(null);
      setDetectedPages(res.pages);
      setSavedBookId(res.book.id);
      setInspectBookId(res.book.id);
      await refreshAllData();
      showToast(
        `"${res.book.title}" saved offline (${res.book.totalPages} pages ready 1-by-1 & for Q&A)!`
      );
    } catch (err) {
      if (err instanceof ResumableUploadError) {
        setResumeSession((prev) => ({
          uploadId: err.uploadId,
          bookId: prev?.bookId || '',
        }));
      }
      setError(err instanceof Error ? err.message : 'Failed to save PDF book.');
    } finally {
      setSavingBook(false);
    }
  };

  const handleSaveManualEdit = async (pageNumber: number) => {
    const targetBookId = mode === 'saved' ? inspectBookId : savedBookId;
    const targetBook = books.find((b) => b.id === targetBookId);
    if (!targetBook || !user) return;
    setSavingPageEdit(true);
    try {
      await saveManualPageTextOffline({
        book: targetBook,
        pageNumber,
        text: editPageDraft,
        chapters: chaptersByBook[targetBook.id] || [],
        ownerId: user.uid,
      });
      await refreshAllData();
      if (mode === 'saved') {
        await loadSavedBookPages(targetBook.id);
      } else {
        setDetectedPages((prev) =>
          prev.map((pg) =>
            pg.pageNumber === pageNumber
              ? {
                  ...pg,
                  text: editPageDraft,
                  wordCount: editPageDraft.trim() ? editPageDraft.trim().split(/\s+/).length : 0,
                  heading: extractPageHeading(editPageDraft, pageNumber),
                  sourceType: 'manual_text',
                }
              : pg
          )
        );
      }
      setEditingPageNum(null);
      showToast(`Page ${pageNumber} text updated & indexed for Q&A!`);
    } finally {
      setSavingPageEdit(false);
    }
  };

  const filteredPages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return activePages;
    return activePages.filter(
      (pg) =>
        pg.text.toLowerCase().includes(q) ||
        pg.heading.toLowerCase().includes(q) ||
        `page ${pg.pageNumber}`.includes(q) ||
        `पृष्ठ ${pg.pageNumber}`.includes(q)
    );
  }, [activePages, searchQuery]);

  const totalDetectedWords = useMemo(
    () => activePages.reduce((sum, p) => sum + p.wordCount, 0),
    [activePages]
  );

  const handleTranslatePage = (pg: DetectedPageText) => {
    if (!pg.text.trim()) return;
    openQaHubForBook({
      bookId: activeBookIdForActions || books[0]?.id || '',
      pageNumber: pg.pageNumber,
      tab: 'translate',
      translateText: pg.text.slice(0, 1200),
    });
  };

  return (
    <div className="space-y-6">
      {/* Header + Segmented Mode Control */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            PDF File Loader &amp; 1-by-1 Page Reader
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Upload any PDF — automatically detects and opens Page 1, Page 2, Page 3... one by one (एक-एक पृष्ठ) with offline voice &amp; Q&amp;A.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 self-start dark:bg-slate-800">
          <button
            type="button"
            onClick={() => {
              setMode('upload');
              setViewLayout('single');
              setCurrentPageNum(1);
              setEditingPageNum(null);
            }}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              mode === 'upload'
                ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-900 dark:text-blue-400'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
            }`}
          >
            Load New PDF File
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('saved');
              setViewLayout('single');
              setCurrentPageNum(1);
              setEditingPageNum(null);
            }}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              mode === 'saved'
                ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-900 dark:text-blue-400'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
            }`}
          >
            Saved Books 1-by-1 ({books.length})
          </button>
        </div>
      </div>

      {mode === 'upload' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Dropzone & Save Book Controls */}
          <div className="lg:col-span-5 space-y-4">
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              className="rounded-2xl border-2 border-dashed border-slate-300 bg-white p-6 text-center transition-colors hover:border-blue-500 dark:border-slate-700 dark:bg-slate-900"
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="application/pdf,.pdf"
                onChange={(e) => void handleFilesPicked(e.target.files)}
                className="hidden"
              />
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400">
                <FileUp className="h-6 w-6" />
              </div>
              <h2 className="mt-3 font-display text-base font-bold text-slate-900 dark:text-white">
                {batchQueue.length > 1
                  ? `${batchQueue.length} PDF Files Selected`
                  : selectedFile
                    ? selectedFile.name
                    : 'Choose or Drop One or Multiple PDF Files'}
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {selectedFile
                  ? `${formatBytes(selectedFile.size)} · ${
                      detectedPages.length > 0
                        ? `${detectedPages.length} pages ready 1-by-1 offline`
                        : selectedFile.size >= LARGE_PDF_STREAM_THRESHOLD_BYTES
                          ? 'Large PDF ready for 4 MB chunked streaming upload'
                          : 'Validated PDF ready to save offline'
                    }`
                  : `Supports large PDFs up to ${maxAllowedMb} MB via 4 MB chunked streaming (zero compression)${
                      uploadConfig?.freeDiskBytes
                        ? ` · Free Disk: ${formatBytes(uploadConfig.freeDiskBytes)}`
                        : ''
                    }`}
              </p>
              {resumeSession?.uploadId && !savingBook && (
                <p className="mt-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-1.5 text-xs font-semibold text-amber-800">
                  Upload paused safely — click Save to Library to Resume from the last uploaded chunk.
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  disabled={detecting || savingBook || savingBatch}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                >
                  <FileUp className="h-4 w-4" />
                  {selectedFile ? 'Select Single / Multiple PDFs' : 'Select PDF File(s)'}
                </button>
              </div>

              {batchQueue.length > 1 && (
                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-left space-y-2 dark:border-slate-700 dark:bg-slate-800/60">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      Batch PDF Queue ({batchQueue.filter((q) => q.status === 'valid' || q.status === 'saved').length}/{batchQueue.length} Valid)
                    </span>
                    <button
                      type="button"
                      disabled={savingBatch || !batchQueue.some((q) => q.status === 'valid')}
                      onClick={() => void handleSaveBatchQueue()}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-40"
                    >
                      {savingBatch ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
                      <span>Save All Valid PDFs</span>
                    </button>
                  </div>
                  <div className="max-h-36 space-y-1.5 overflow-y-auto">
                    {batchQueue.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 text-[11px] dark:bg-slate-900"
                      >
                        <span className="truncate font-semibold text-slate-800 dark:text-slate-200">
                          {item.file.name}
                        </span>
                        <span
                          className={`shrink-0 font-semibold ${
                            item.status === 'saved'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : item.status === 'valid'
                                ? 'text-blue-700 dark:text-blue-400'
                                : item.status === 'saving'
                                  ? 'text-amber-600'
                                  : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {item.message}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <label className="mt-4 inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                <input
                  type="checkbox"
                  checked={enableLocalOcr}
                  disabled={detecting || savingBook}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setEnableLocalOcr(checked);
                    if (selectedFile) {
                      void runDetectionForFile(selectedFile, checked);
                    }
                  }}
                />
                Enable offline OCR for scanned image PDFs
              </label>
            </div>

            {progress && (detecting || savingBook) && (
              <div className="rounded-xl border border-blue-200 bg-blue-50/80 p-4 dark:border-blue-800 dark:bg-blue-950/40">
                <div className="flex items-center justify-between text-xs font-semibold text-blue-900 dark:text-blue-200">
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {progress.message}
                  </span>
                  <span className="font-mono-num">{progress.percent}%</span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-blue-200 dark:bg-blue-900">
                  <div
                    className="h-full bg-blue-700 transition-all dark:bg-blue-400"
                    style={{ width: `${progress.percent}%` }}
                  />
                </div>
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Save Detected PDF to Library Form */}
            {selectedFile && detectedPages.length > 0 && (
              <form
                onSubmit={(e) => void handleSavePdfToLibrary(e)}
                className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3.5 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    Save PDF to Library &amp; Q&amp;A Hub
                  </h3>
                  {savedBookId && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Saved Offline
                    </span>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Book Title
                  </label>
                  <input
                    type="text"
                    required
                    value={bookTitle}
                    onChange={(e) => setBookTitle(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Subject
                    </label>
                    <select
                      value={subjectId}
                      onChange={(e) => setSubjectId(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    >
                      {subjects.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Class / Grade
                    </label>
                    <input
                      type="text"
                      value={classLevel}
                      onChange={(e) => setClassLevel(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                </div>

                {!savedBookId ? (
                  <button
                    type="submit"
                    disabled={savingBook}
                    className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {savingBook ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Saving &amp; Indexing All Pages...
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4" />
                        Save to Library &amp; Enable Q&amp;A ({detectedPages.length} Pages)
                      </>
                    )}
                  </button>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => openQaHubForBook({ bookId: savedBookId, tab: 'bank' })}
                      className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                    >
                      <FileQuestion className="h-4 w-4" />
                      Open All Q&amp;A
                    </button>
                    <button
                      type="button"
                      onClick={() => openBookReader(savedBookId, currentPageNum)}
                      className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <BookOpen className="h-4 w-4" />
                      Open PDF Reader
                    </button>
                  </div>
                )}
              </form>
            )}
          </div>

          {/* Right Live 1-by-1 Detected Pages Column */}
          <div className="lg:col-span-7">
            <DetectedPagesPanel
              pages={activePages}
              filteredPages={filteredPages}
              loading={detecting}
              totalWords={totalDetectedWords}
              viewLayout={viewLayout}
              setViewLayout={setViewLayout}
              currentPageNum={currentPageNum}
              setCurrentPageNum={setCurrentPageNum}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              activeBookId={activeBookIdForActions}
              editingPageNum={editingPageNum}
              setEditingPageNum={setEditingPageNum}
              editPageDraft={editPageDraft}
              setEditPageDraft={setEditPageDraft}
              savingPageEdit={savingPageEdit}
              voiceState={voiceState}
              onSavePageEdit={handleSaveManualEdit}
              onTranslatePage={handleTranslatePage}
              onOpenPageInReader={(pg) => {
                if (activeBookIdForActions) openBookReader(activeBookIdForActions, pg);
              }}
              onOpenPageQa={(pg) => {
                if (activeBookIdForActions)
                  openQaHubForBook({ bookId: activeBookIdForActions, pageNumber: pg, tab: 'bank' });
              }}
            />
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900">
            <div className="flex-1 max-w-md">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                Select Saved Textbook to View 1-by-1 (Page 1 → Page 2 → Page 3...)
              </label>
              <select
                value={inspectBookId}
                onChange={(e) => {
                  setInspectBookId(e.target.value);
                  setCurrentPageNum(1);
                  setViewLayout('single');
                  setEditingPageNum(null);
                }}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {books.length === 0 && <option value="">No books saved yet</option>}
                {books.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title} ({b.subjectName} · {b.totalPages} pages)
                  </option>
                ))}
              </select>
            </div>

            {inspectBookId && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openQaHubForBook({ bookId: inspectBookId, tab: 'bank' })}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
                >
                  <FileQuestion className="h-4 w-4" />
                  Open All Q&amp;A for Book
                </button>
                <button
                  type="button"
                  onClick={() => openBookReader(inspectBookId, currentPageNum)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 whitespace-nowrap"
                >
                  <BookOpen className="h-4 w-4" />
                  Open PDF Reader
                </button>
              </div>
            )}
          </div>

          <DetectedPagesPanel
            pages={activePages}
            filteredPages={filteredPages}
            loading={loadingSavedPages}
            totalWords={totalDetectedWords}
            viewLayout={viewLayout}
            setViewLayout={setViewLayout}
            currentPageNum={currentPageNum}
            setCurrentPageNum={setCurrentPageNum}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            activeBookId={activeBookIdForActions}
            editingPageNum={editingPageNum}
            setEditingPageNum={setEditingPageNum}
            editPageDraft={editPageDraft}
            setEditPageDraft={setEditPageDraft}
            savingPageEdit={savingPageEdit}
            voiceState={voiceState}
            onSavePageEdit={handleSaveManualEdit}
            onTranslatePage={handleTranslatePage}
            onOpenPageInReader={(pg) => {
              if (activeBookIdForActions) openBookReader(activeBookIdForActions, pg);
            }}
            onOpenPageQa={(pg) => {
              if (activeBookIdForActions)
                openQaHubForBook({ bookId: activeBookIdForActions, pageNumber: pg, tab: 'bank' });
            }}
          />
        </div>
      )}
    </div>
  );
};

interface DetectedPagesPanelProps {
  pages: DetectedPageText[];
  filteredPages: DetectedPageText[];
  loading: boolean;
  totalWords: number;
  viewLayout: 'single' | 'all';
  setViewLayout: (v: 'single' | 'all') => void;
  currentPageNum: number;
  setCurrentPageNum: (v: number) => void;
  searchQuery: string;
  setSearchQuery: (v: string) => void;
  activeBookId: string | null;
  editingPageNum: number | null;
  setEditingPageNum: (v: number | null) => void;
  editPageDraft: string;
  setEditPageDraft: (v: string) => void;
  savingPageEdit: boolean;
  voiceState: VoicePlaybackState;
  onSavePageEdit: (pageNumber: number) => Promise<void>;
  onTranslatePage: (pg: DetectedPageText) => void;
  onOpenPageInReader: (pageNumber: number) => void;
  onOpenPageQa: (pageNumber: number) => void;
}

const DetectedPagesPanel: React.FC<DetectedPagesPanelProps> = ({
  pages,
  filteredPages,
  loading,
  totalWords,
  viewLayout,
  setViewLayout,
  currentPageNum,
  setCurrentPageNum,
  searchQuery,
  setSearchQuery,
  activeBookId,
  editingPageNum,
  setEditingPageNum,
  editPageDraft,
  setEditPageDraft,
  savingPageEdit,
  voiceState,
  onSavePageEdit,
  onTranslatePage,
  onOpenPageInReader,
  onOpenPageQa,
}) => {
  if (loading) {
    return (
      <div className="flex min-h-[340px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <Loader2 className="h-8 w-8 animate-spin text-blue-700 dark:text-blue-400" />
        <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
          Detecting Page 1, Page 2, Page 3... and preparing 1-by-1 text view...
        </p>
      </div>
    );
  }

  if (pages.length === 0) {
    return (
      <div className="flex min-h-[340px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <FileText className="h-10 w-10 text-slate-400" />
        <h3 className="mt-3 font-display text-base font-bold text-slate-900 dark:text-white">
          PDF Pages Will Open 1-by-1 Here
        </h3>
        <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
          Select any PDF file on the left. Page 1 will open immediately, and you can step through Page 2, Page 3... one by one with offline voice reading.
        </p>
      </div>
    );
  }

  const activeSinglePage =
    pages.find((p) => p.pageNumber === currentPageNum) || pages[0];
  const pagesToRender =
    viewLayout === 'single' && !searchQuery.trim()
      ? [activeSinglePage]
      : filteredPages;

  return (
    <div className="space-y-4">
      {/* Top 1-by-1 Control Bar + Page Stepper */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              {viewLayout === 'single' && !searchQuery.trim()
                ? `Showing Page ${activeSinglePage.pageNumber} of ${pages.length} (पृष्ठ ${activeSinglePage.pageNumber} / ${pages.length})`
                : `All Pages (${pages.length} Pages · ${totalWords.toLocaleString()} Words)`}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Use Previous / Next (or ← → arrow keys) to read page by page (एक-एक पृष्ठ)।
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => {
                  setViewLayout('single');
                  setSearchQuery('');
                }}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  viewLayout === 'single' && !searchQuery.trim()
                    ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-900 dark:text-blue-400'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                1-by-1 View
              </button>
              <button
                type="button"
                onClick={() => setViewLayout('all')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  viewLayout === 'all' || Boolean(searchQuery.trim())
                    ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-900 dark:text-blue-400'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                All ({pages.length})
              </button>
            </div>
          </div>
        </div>

        {/* Big Previous / Next 1-by-1 Navigation Bar */}
        {viewLayout === 'single' && !searchQuery.trim() && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50/70 p-2.5 dark:border-blue-900/60 dark:bg-blue-950/30">
            <button
              type="button"
              disabled={activeSinglePage.pageNumber <= 1}
              onClick={() => {
                stopSpeaking();
                setCurrentPageNum(Math.max(1, activeSinglePage.pageNumber - 1));
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Previous Page</span>
            </button>

            <div className="text-center">
              <p className="font-mono-num text-sm font-bold text-blue-800 dark:text-blue-300">
                Page {activeSinglePage.pageNumber} / {pages.length}
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                पृष्ठ {activeSinglePage.pageNumber} · {activeSinglePage.wordCount} words
              </p>
            </div>

            <button
              type="button"
              disabled={activeSinglePage.pageNumber >= pages.length}
              onClick={() => {
                stopSpeaking();
                setCurrentPageNum(Math.min(pages.length, activeSinglePage.pageNumber + 1));
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-40"
            >
              <span>Next Page</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Clickable Page 1, Page 2, Page 3... Stepper + Search */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {pages.map((pg) => {
              const isSelected =
                viewLayout === 'single' && !searchQuery.trim() && pg.pageNumber === activeSinglePage.pageNumber;
              return (
                <button
                  key={pg.pageNumber}
                  type="button"
                  onClick={() => {
                    stopSpeaking();
                    setSearchQuery('');
                    setViewLayout('single');
                    setCurrentPageNum(pg.pageNumber);
                  }}
                  className={`rounded-lg px-3 py-1.5 font-mono-num text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    isSelected
                      ? 'bg-blue-700 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  Page {pg.pageNumber}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-52 shrink-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search inside PDF..."
              className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        </div>

        {/* Inline Offline Voice Speed Control */}
        <VoiceControlBar variant="inline" />
      </div>

      {/* Rendered Page Card(s) */}
      <div className="space-y-3">
        {pagesToRender.map((pg) => {
          const speakId = `pdf_page_${pg.pageNumber}`;
          const isSpeakingThis = voiceState.activeId === speakId && voiceState.isSpeaking;
          const hasDevanagari = /[\u0900-\u097F]/.test(pg.text);

          return (
            <article
              key={pg.pageNumber}
              className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono-num font-bold text-blue-700 dark:text-blue-400">
                      Page {pg.pageNumber} (पृष्ठ {pg.pageNumber})
                    </span>
                    {pg.printedPageNumber !== null && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">
                          Printed Page No: {pg.printedPageNumber}
                        </span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{pg.wordCount} words</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {pg.sourceType === 'pdf_text'
                        ? 'Auto Text Detected'
                        : pg.sourceType === 'ocr_tesseract'
                          ? 'OCR Detected'
                          : pg.sourceType === 'manual_text'
                            ? 'Edited Text'
                            : 'Scanned Image Page'}
                    </span>
                  </div>
                  <h3 className="mt-1 font-display text-base font-bold text-slate-900 dark:text-white">
                    {pg.heading}
                  </h3>
                </div>

                {/* Page Action Buttons: Instant Offline Listen, Translate EN↔NE, Q&A, Open, Edit */}
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={!pg.text.trim()}
                    onClick={() =>
                      void speakTextHybrid({
                        text: pg.text,
                        language: hasDevanagari ? 'ne' : 'en',
                        activeId: speakId,
                      })
                    }
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold disabled:opacity-40 transition-colors ${
                      isSpeakingThis
                        ? 'bg-rose-600 text-white hover:bg-rose-700'
                        : 'bg-emerald-600 text-white hover:bg-emerald-700'
                    }`}
                  >
                    {isSpeakingThis ? <Square className="h-3 w-3" /> : <Volume2 className="h-3.5 w-3.5" />}
                    <span>{isSpeakingThis ? 'Stop Voice' : 'Listen Offline'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={!pg.text.trim()}
                    onClick={() => onTranslatePage(pg)}
                    className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-40 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                  >
                    <Languages className="h-3.5 w-3.5" />
                    EN ↔ नेपाली
                  </button>

                  {activeBookId && (
                    <>
                      <button
                        type="button"
                        onClick={() => onOpenPageQa(pg.pageNumber)}
                        className="inline-flex items-center gap-1 rounded-lg bg-blue-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        Q&amp;A
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenPageInReader(pg.pageNumber)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        Reader
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPageNum(pg.pageNumber);
                          setEditPageDraft(pg.text);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        title="Edit extracted text"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {editingPageNum === pg.pageNumber ? (
                <div className="mt-3 space-y-2.5">
                  <textarea
                    rows={10}
                    value={editPageDraft}
                    onChange={(e) => setEditPageDraft(e.target.value)}
                    placeholder={`Type or paste text for Page ${pg.pageNumber}...`}
                    className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingPageNum(null)}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={savingPageEdit}
                      onClick={() => void onSavePageEdit(pg.pageNumber)}
                      className="rounded-lg bg-blue-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                    >
                      {savingPageEdit ? 'Saving...' : `Save Page ${pg.pageNumber} Text`}
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  className={`mt-4 whitespace-pre-wrap text-sm leading-relaxed text-slate-800 dark:text-slate-200 pr-1 ${
                    viewLayout === 'single' && !searchQuery.trim()
                      ? 'min-h-[260px] max-h-[520px] overflow-y-auto'
                      : 'max-h-72 overflow-y-auto'
                  }`}
                >
                  {pg.text ||
                    'No selectable text was embedded on this scanned page. Enable "Offline OCR" on the left or click Edit after saving to enter text for this page.'}
                </div>
              )}

              {/* Bottom 1-by-1 Next/Prev Bar inside the page card for effortless reading */}
              {viewLayout === 'single' && !searchQuery.trim() && pages.length > 1 && (
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                  <button
                    type="button"
                    disabled={pg.pageNumber <= 1}
                    onClick={() => {
                      stopSpeaking();
                      setCurrentPageNum(Math.max(1, pg.pageNumber - 1));
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Page {Math.max(1, pg.pageNumber - 1)}
                  </button>
                  <span className="font-mono-num text-xs font-semibold text-slate-500">
                    {pg.pageNumber} / {pages.length}
                  </span>
                  <button
                    type="button"
                    disabled={pg.pageNumber >= pages.length}
                    onClick={() => {
                      stopSpeaking();
                      setCurrentPageNum(Math.min(pages.length, pg.pageNumber + 1));
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-40"
                  >
                    Page {Math.min(pages.length, pg.pageNumber + 1)}
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </article>
          );
        })}

        {pagesToRender.length === 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900">
            No detected pages matched your search filter.
          </div>
        )}
      </div>
    </div>
  );
};
