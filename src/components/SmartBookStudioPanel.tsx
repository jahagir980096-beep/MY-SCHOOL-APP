import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  FileQuestion,
  FileUp,
  Image as ImageIcon,
  Layers,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  Trophy,
  Wand2,
  WifiOff,
  XCircle,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import { isDuplicateBookCandidate, resolveItemClassroomId, toNepaliClassLabel } from '../lib/classroomLogic';
import { generateId } from '../lib/localDb';
import type { PdfProcessProgress } from '../lib/pdfProcessor';
import {
  convertPdfToSmartBookPreview,
  saveApprovedSmartBookToLibrary,
  type SmartBookPreviewResult,
} from '../lib/smartBookEngine';
import type {
  Assignment,
  ChapterStudyPack,
  ContentLanguage,
  StudyLanguage,
} from '../types';

export type SmartStudioSection =
  | 'pdf-conversion'
  | 'chapters'
  | 'qa-approval'
  | 'homework-control'
  | 'quiz-control';

interface SmartBookStudioPanelProps {
  section: SmartStudioSection;
  presetClassroomId?: string;
  presetSubjectId?: string;
  presetReplaceBookId?: string;
  presetBookId?: string;
}

export const SmartBookStudioPanel: React.FC<SmartBookStudioPanelProps> = ({
  section,
  presetClassroomId,
  presetSubjectId,
  presetReplaceBookId,
  presetBookId,
}) => {
  const {
    classrooms,
    activeClassroom,
    subjects,
    books,
    chaptersByBook,
    chapterAssets,
    chapterStudyPacks,
    processingQueue,
    assignments,
    examAttempts,
    parentAuthToken,
    refreshAllData,
    addManualChapter,
    updateChapter,
    deleteChapter,
    enhanceChapterAsset,
    generateEducationalIllustration,
    deleteChapterAsset,
    generateChapterStudyPack,
    updateChapterStudyPack,
    approveChapterStudyPack,
    rejectChapterStudyPack,
    saveAssignment,
    deleteAssignment,
    enqueueOfflineProcessingJob,
    resumePendingProcessingJobs,
    openBookReader,
    showToast,
  } = useSchool();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const multiInputRef = useRef<HTMLInputElement | null>(null);

  // ---- PDF Upload & Smart Book Conversion State ----
  const [targetClassId, setTargetClassId] = useState<string>(
    presetClassroomId || activeClassroom?.id || classrooms[0]?.id || ''
  );
  const [targetSubjectId, setTargetSubjectId] = useState<string>(presetSubjectId || subjects[0]?.id || '');
  const [replaceBookId, setReplaceBookId] = useState<string>(presetReplaceBookId || '');
  const [bookTitle, setBookTitle] = useState('');
  const [bookAuthor, setBookAuthor] = useState('');
  const [bookPublisher, setBookPublisher] = useState('');
  const [bookLang, setBookLang] = useState<ContentLanguage>('bilingual');
  const [bookVersion, setBookVersion] = useState('1.0');
  const [bookDesc, setBookDesc] = useState('');
  const [enableOcr, setEnableOcr] = useState(true);
  const [extractImgs, setExtractImgs] = useState(true);

  const [converting, setConverting] = useState(false);
  const [progress, setProgress] = useState<PdfProcessProgress | null>(null);
  const [preview, setPreview] = useState<SmartBookPreviewResult | null>(null);
  const [convertError, setConvertError] = useState<string | null>(null);
  const [savingApproved, setSavingApproved] = useState(false);
  const [batchResults, setBatchResults] = useState<Array<{ name: string; status: string; ok: boolean }>>([]);
  const [batchRunning, setBatchRunning] = useState(false);

  // ---- Chapters, Illustrations & Q&A Approval State ----
  const activeBooks = useMemo(() => books.filter((b) => b.status !== 'archived'), [books]);
  const [selectedBookId, setSelectedBookId] = useState<string>(presetBookId || activeBooks[0]?.id || '');
  const [selectedChapterId, setSelectedChapterId] = useState<string>('');
  const [newChTitle, setNewChTitle] = useState('');
  const [newChStart, setNewChStart] = useState(1);
  const [newChEnd, setNewChEnd] = useState(5);
  const [newChText, setNewChText] = useState('');
  const [illusPrompt, setIllusPrompt] = useState('');
  const [illusBusy, setIllusBusy] = useState(false);
  const [illusError, setIllusError] = useState<string | null>(null);

  // ---- Q&A Pack Generation & Editing ----
  const [qaLang, setQaLang] = useState<StudyLanguage>('ne');
  const [qaBusy, setQaBusy] = useState(false);
  const [qaNotice, setQaNotice] = useState<string | null>(null);
  const [editingPack, setEditingPack] = useState<ChapterStudyPack | null>(null);

  // ---- Homework Creation ----
  const [hwTitle, setHwTitle] = useState('');
  const [hwDesc, setHwDesc] = useState('');
  const [hwDueDate, setHwDueDate] = useState(() => {
    const dt = new Date(Date.now() + 2 * 86400_000);
    return dt.toISOString().slice(0, 10);
  });

  useEffect(() => {
    if (presetClassroomId) setTargetClassId(presetClassroomId);
  }, [presetClassroomId]);
  useEffect(() => {
    if (presetSubjectId) setTargetSubjectId(presetSubjectId);
  }, [presetSubjectId]);
  useEffect(() => {
    if (presetReplaceBookId) {
      setReplaceBookId(presetReplaceBookId);
      const bk = books.find((b) => b.id === presetReplaceBookId);
      if (bk) {
        setBookTitle(bk.title);
        setBookAuthor(bk.author || '');
        setBookPublisher(bk.publisher || '');
        setBookLang(bk.language || 'bilingual');
        setBookVersion(bk.version ? `${parseFloat(bk.version) + 0.1}`.slice(0, 4) : '1.1');
      }
    }
  }, [presetReplaceBookId, books]);
  useEffect(() => {
    if (presetBookId) setSelectedBookId(presetBookId);
  }, [presetBookId]);

  const classSubjects = useMemo(
    () =>
      subjects.filter(
        (s) =>
          s.status !== 'archived' &&
          (!targetClassId || resolveItemClassroomId(s.classroomId) === targetClassId)
      ),
    [subjects, targetClassId]
  );

  useEffect(() => {
    if (classSubjects.length > 0 && !classSubjects.some((s) => s.id === targetSubjectId)) {
      setTargetSubjectId(classSubjects[0].id);
    }
  }, [classSubjects, targetSubjectId]);

  const selectedBook = useMemo(
    () => activeBooks.find((b) => b.id === selectedBookId) || activeBooks[0] || null,
    [activeBooks, selectedBookId]
  );
  const selectedBookChapters = useMemo(
    () => (selectedBook ? chaptersByBook[selectedBook.id] || [] : []),
    [selectedBook, chaptersByBook]
  );

  useEffect(() => {
    if (selectedBookChapters.length > 0 && !selectedBookChapters.some((c) => c.id === selectedChapterId)) {
      setSelectedChapterId(selectedBookChapters[0].id);
    }
  }, [selectedBookChapters, selectedChapterId]);

  const selectedChapter = useMemo(
    () => selectedBookChapters.find((c) => c.id === selectedChapterId) || selectedBookChapters[0] || null,
    [selectedBookChapters, selectedChapterId]
  );

  const selectedBookAssets = useMemo(
    () =>
      selectedBook
        ? chapterAssets.filter(
            (a) =>
              a.bookId === selectedBook.id &&
              (!selectedChapter || !a.chapterId || a.chapterId === selectedChapter.id)
          )
        : [],
    [chapterAssets, selectedBook, selectedChapter]
  );

  const handleSinglePdfSelected = async (file: File) => {
    setConvertError(null);
    setPreview(null);
    setConverting(true);
    if (!bookTitle.trim()) {
      setBookTitle(file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' '));
    }
    try {
      const result = await convertPdfToSmartBookPreview({
        file,
        language: bookLang,
        enableOnlineOcr: enableOcr,
        extractImages: extractImgs,
        parentAuthToken,
        onProgress: setProgress,
      });
      setPreview(result);
    } catch (err) {
      setConvertError(err instanceof Error ? err.message : 'PDF Conversion असफल भयो।');
    } finally {
      setConverting(false);
    }
  };

  const handleApproveAndSavePreview = async () => {
    if (!preview) return;
    const cls = classrooms.find((c) => c.id === targetClassId) || activeClassroom;
    const sub = subjects.find((s) => s.id === targetSubjectId) || subjects[0];
    if (!cls || !sub) {
      setConvertError('कृपया पहिले Class र Subject छान्नुहोस्।');
      return;
    }

    const finalTitle = bookTitle.trim() || preview.fileName.replace(/\.pdf$/i, '');
    if (!replaceBookId) {
      const dup = isDuplicateBookCandidate(books, {
        classroomId: cls.id,
        subjectId: sub.id,
        title: finalTitle,
        duplicateHash: preview.duplicateHash,
      });
      if (dup) {
        setConvertError(
          `Duplicate PDF / Book detected: "${dup.title}" पहिले नै यही Class मा छ। यदि Replace गर्न चाहनुहुन्छ भने Books Library बाट "Replace PDF" रोज्नुहोस्।`
        );
        return;
      }
    }

    setSavingApproved(true);
    setConvertError(null);
    try {
      const saved = await saveApprovedSmartBookToLibrary({
        preview,
        ownerId: 'local_parent_admin',
        classroomId: cls.id,
        subjectId: sub.id,
        subjectName: sub.name,
        classLevel: cls.name,
        academicYear: cls.academicYear,
        title: finalTitle,
        author: bookAuthor,
        publisher: bookPublisher,
        language: bookLang,
        description: bookDesc,
        version: bookVersion,
        existingBookIdToReplace: replaceBookId || undefined,
      });

      if (preview.ocrPendingOffline) {
        await enqueueOfflineProcessingJob({
          jobType: 'ocr_book',
          bookId: saved.book.id,
          bookTitle: saved.book.title,
          classroomId: cls.id,
          gradeNumber: cls.gradeNumber,
          language: bookLang === 'en' ? 'en' : 'ne',
        });
      }

      await refreshAllData();
      setPreview(null);
      setReplaceBookId('');
      setBookTitle('');
      setSelectedBookId(saved.book.id);
      showToast(
        `Smart Book "${saved.book.title}" Approved र Library मा सेभ भयो (${saved.chapters.length} Chapters, ${saved.assetsCount} Images)!`
      );
    } catch (err) {
      setConvertError(err instanceof Error ? err.message : 'किताब सेभ गर्न सकिएन।');
    } finally {
      setSavingApproved(false);
    }
  };

  const handleBatchPdfUpload = async (files: FileList) => {
    const cls = classrooms.find((c) => c.id === targetClassId) || activeClassroom;
    const sub = subjects.find((s) => s.id === targetSubjectId) || subjects[0];
    if (!cls || !sub) {
      setConvertError('Multiple PDF Upload को लागि Class र Subject छान्नुहोस्।');
      return;
    }
    setBatchRunning(true);
    const out: Array<{ name: string; status: string; ok: boolean }> = [];
    for (const file of Array.from(files)) {
      try {
        const prev = await convertPdfToSmartBookPreview({
          file,
          language: bookLang,
          enableOnlineOcr: enableOcr,
          extractImages: extractImgs,
          parentAuthToken,
        });
        const cleanTitle = file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ');
        const dup = isDuplicateBookCandidate(books, {
          classroomId: cls.id,
          subjectId: sub.id,
          title: cleanTitle,
          duplicateHash: prev.duplicateHash,
        });
        if (dup) {
          out.push({ name: file.name, status: `Skipped duplicate of "${dup.title}"`, ok: false });
          continue;
        }
        const saved = await saveApprovedSmartBookToLibrary({
          preview: prev,
          ownerId: 'local_parent_admin',
          classroomId: cls.id,
          subjectId: sub.id,
          subjectName: sub.name,
          classLevel: cls.name,
          academicYear: cls.academicYear,
          title: cleanTitle,
          language: bookLang,
        });
        out.push({
          name: file.name,
          status: `Saved (${saved.book.totalPages}p, ${saved.chapters.length} chapters)`,
          ok: true,
        });
      } catch (err) {
        out.push({
          name: file.name,
          status: err instanceof Error ? err.message : 'Failed',
          ok: false,
        });
      }
      setBatchResults([...out]);
    }
    await refreshAllData();
    setBatchRunning(false);
    showToast(`Multiple PDF Upload पूरा भयो (${out.filter((x) => x.ok).length}/${out.length} सेभ)।`);
  };

  const handleGenerateChapterQa = async () => {
    if (!selectedBook || !selectedChapter) return;
    setQaBusy(true);
    setQaNotice(null);
    try {
      const cls = classrooms.find((c) => c.id === resolveItemClassroomId(selectedBook.classroomId));
      const res = await generateChapterStudyPack({
        book: selectedBook,
        chapter: selectedChapter,
        language: qaLang,
        gradeNumber: cls?.gradeNumber || 1,
      });
      if (!res.ok) {
        setQaNotice(res.error || 'प्रश्न-उत्तर तयार हुन सकेन।');
      } else if (res.notice) {
        setQaNotice(res.notice);
      }
    } finally {
      setQaBusy(false);
    }
  };

  const handlePublishHomeworkFromPack = async (pack: ChapterStudyPack) => {
    const qText = pack.homeworkQuestions
      .map((q, i) => `${i + 1}. ${q.question} (Page ${q.pageReference})`)
      .join('\n');
    const sub = subjects.find((s) => s.id === pack.subjectId);
    const hw: Assignment = {
      id: generateId('hw'),
      ownerId: 'local_parent_admin',
      classroomId: pack.classroomId || activeClassroom?.id,
      title: `${pack.chapterTitle} — Homework`,
      description: qText || pack.revisionSummary,
      subjectId: pack.subjectId,
      subjectName: sub?.name || pack.bookTitle,
      bookId: pack.bookId,
      bookTitle: pack.bookTitle,
      chapterId: pack.chapterId,
      chapterTitle: pack.chapterTitle,
      dueDate: hwDueDate,
      status: 'assigned',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    await saveAssignment(hw);
    showToast(`"${hw.title}" Child Homework मा प्रकाशित गरियो!`);
  };

  const pendingJobs = useMemo(
    () => processingQueue.filter((j) => j.status === 'pending_offline' || j.status === 'failed'),
    [processingQueue]
  );

  return (
    <div className="space-y-6">
      {/* ==================== 1. PDF UPLOAD & SMART BOOK CONVERSION ==================== */}
      {section === 'pdf-conversion' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FileUp className="h-5 w-5 text-blue-700 dark:text-blue-400" />
                PDF Upload &amp; Smart Book Conversion Studio
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                PDF अपलोड गर्नुहोस् → Text Extraction र नेपाली Preeti-to-Unicode / OCR (नेपाली + English) → मूल चित्र पहिचान → Preview जाँच → Parent Approval पछि Library मा सेभ गर्नुहोस्।
              </p>
            </div>
            {replaceBookId && (
              <span className="rounded-lg bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                Replacing Existing Book PDF
              </span>
            )}
          </div>

          {/* Pending Offline Queue Banner */}
          {pendingJobs.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
              <div className="flex items-center gap-2">
                <WifiOff className="h-4 w-4 shrink-0" />
                <span>
                  <strong>{pendingJobs.length}</strong> Offline Pending कार्य सुरक्षित छन् — इन्टरनेट उपलब्ध भएपछि Resume गर्नुहोस्।
                </span>
              </div>
              <button
                type="button"
                onClick={() => void resumePendingProcessingJobs()}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Resume Pending Queue
              </button>
            </div>
          )}

          {/* Book Metadata Form */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">कक्षा (Class) *</label>
              <select
                value={targetClassId}
                onChange={(e) => setTargetClassId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                {classrooms.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Subject *</label>
              <select
                value={targetSubjectId}
                onChange={(e) => setTargetSubjectId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                {classSubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Book Language</label>
              <select
                value={bookLang}
                onChange={(e) => setBookLang(e.target.value as ContentLanguage)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="bilingual">नेपाली + English</option>
                <option value="ne">नेपाली (Nepali Unicode)</option>
                <option value="en">English</option>
                <option value="ur">اردو</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Book Title</label>
              <input
                type="text"
                value={bookTitle}
                onChange={(e) => setBookTitle(e.target.value)}
                placeholder="उदाहरण: मेरो नेपाली कक्षा २"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Author / Publisher</label>
              <input
                type="text"
                value={bookAuthor}
                onChange={(e) => setBookAuthor(e.target.value)}
                placeholder="CDC Nepal / Publisher"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Book Version</label>
              <input
                type="text"
                value={bookVersion}
                onChange={(e) => setBookVersion(e.target.value)}
                placeholder="1.0"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <label className="inline-flex items-center gap-2 font-medium text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={enableOcr}
                onChange={(e) => setEnableOcr(e.target.checked)}
                className="rounded border-slate-300"
              />
              Scanned PDF का लागि नेपाली Unicode / English OCR सक्षम गर्नुहोस्
            </label>
            <label className="inline-flex items-center gap-2 font-medium text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={extractImgs}
                onChange={(e) => setExtractImgs(e.target.checked)}
                className="rounded border-slate-300"
              />
              मूल PDF का चित्र र Diagrams अलग पहिचान गर्नुहोस्
            </label>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
              किताबको विवरण (Book Description — Optional)
            </label>
            <input
              type="text"
              value={bookDesc}
              onChange={(e) => setBookDesc(e.target.value)}
              placeholder="उदा: नेपाल CDC कक्षा २ अनिवार्य नेपाली पाठ्यपुस्तक"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          {/* Single & Multiple PDF Upload Buttons */}
          <div className="flex flex-wrap gap-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleSinglePdfSelected(f);
                e.target.value = '';
              }}
            />
            <input
              ref={multiInputRef}
              type="file"
              accept="application/pdf,.pdf"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  void handleBatchPdfUpload(e.target.files);
                }
                e.target.value = '';
              }}
            />
            <button
              type="button"
              disabled={converting || batchRunning}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {converting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileUp className="h-4 w-4" />}
              Upload PDF &amp; Convert to Smart Book (Preview)
            </button>
            <button
              type="button"
              disabled={converting || batchRunning}
              onClick={() => multiInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-semibold text-blue-800 hover:bg-blue-100 disabled:opacity-60 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300"
            >
              {batchRunning ? <Loader2 className="h-4 w-4 animate-spin" /> : <Layers className="h-4 w-4" />}
              Multiple PDF Upload
            </button>
          </div>

          {progress && converting && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 space-y-2 dark:border-blue-900/50 dark:bg-blue-950/30">
              <div className="flex items-center justify-between text-xs font-semibold text-blue-900 dark:text-blue-200">
                <span>{progress.message}</span>
                <span className="font-mono-num">{progress.percent}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-blue-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-blue-700 transition-all"
                  style={{ width: `${progress.percent}%` }}
                />
              </div>
            </div>
          )}

          {convertError && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-semibold text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-200">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{convertError}</span>
            </div>
          )}

          {batchResults.length > 0 && (
            <div className="rounded-xl border border-slate-200 p-4 space-y-1.5 text-xs dark:border-slate-800">
              <p className="font-bold">Multiple PDF Upload Summary:</p>
              {batchResults.map((r, i) => (
                <p key={i} className={r.ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700'}>
                  • {r.name}: {r.status}
                </p>
              ))}
            </div>
          )}

          {/* PARENT PREVIEW & APPROVAL PANEL */}
          {preview && (
            <div className="rounded-2xl border-2 border-blue-300 bg-blue-50/30 p-5 space-y-4 dark:border-blue-800 dark:bg-blue-950/20">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    Parent Preview — Converted Smart Book
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {preview.fileName} · {preview.totalPages} Pages · {preview.extractedTextPages} Text Pages ·{' '}
                    {preview.ocrPages} OCR Pages · {preview.chapters.length} Chapters ·{' '}
                    {preview.extractedAssets.length} Original Figures
                  </p>
                </div>
                <button
                  type="button"
                  disabled={savingApproved}
                  onClick={() => void handleApproveAndSavePreview()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                >
                  {savingApproved ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  Approve &amp; Save Smart Book to Library
                </button>
              </div>

              {preview.warningMessage && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                  {preview.warningMessage}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {preview.chapters.slice(0, 6).map((ch) => (
                  <div
                    key={ch.id}
                    className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900"
                  >
                    <p className="font-bold text-slate-900 dark:text-white">
                      {ch.chapterNumber}. {ch.title} (Pages {ch.startPage}–{ch.endPage})
                    </p>
                    <p className="mt-1.5 line-clamp-4 whitespace-pre-wrap text-slate-600 dark:text-slate-300">
                      {ch.digitalText || 'No extracted text on these pages — Original PDF preserved.'}
                    </p>
                  </div>
                ))}
              </div>

              {preview.extractedAssets.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Identified Original Textbook Figures ({preview.extractedAssets.length}):
                  </p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {preview.extractedAssets.slice(0, 4).map((asset) => (
                      <div
                        key={asset.id}
                        className="rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-800 dark:bg-slate-900"
                      >
                        <img
                          src={asset.dataUrl}
                          alt={asset.label}
                          className="h-24 w-full rounded-lg object-contain bg-slate-50"
                        />
                        <p className="mt-1 text-[10px] font-semibold text-slate-600 truncate">
                          Original PDF · Page {asset.pageNumber}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* ==================== 2. CHAPTERS & ILLUSTRATIONS MANAGEMENT ==================== */}
      {section === 'chapters' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-blue-700 dark:text-blue-400" />
                Chapters, Digital Text &amp; Illustrations Management
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                किताबका Chapters थप्नुहोस्/सम्पादन गर्नुहोस्, मूल PDF चित्रको गुणस्तर सुधार्नुहोस् वा पाठका लागि नयाँ Educational Illustration बनाउनुहोस्।
              </p>
            </div>
            <select
              value={selectedBook?.id || ''}
              onChange={(e) => setSelectedBookId(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
            >
              {activeBooks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title} ({b.classLevel})
                </option>
              ))}
            </select>
          </div>

          {selectedBook && (
            <>
              {/* Add Manual Chapter */}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!newChTitle.trim()) return;
                  await addManualChapter({
                    bookId: selectedBook.id,
                    title: newChTitle.trim(),
                    startPage: Math.max(1, newChStart),
                    endPage: Math.max(newChStart, newChEnd),
                    digitalText: newChText.trim() || undefined,
                  });
                  setNewChTitle('');
                  setNewChText('');
                  showToast('नयाँ अध्याय थपियो!');
                }}
                className="grid grid-cols-1 gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-4 dark:border-slate-800 dark:bg-slate-950/40"
              >
                <input
                  type="text"
                  required
                  value={newChTitle}
                  onChange={(e) => setNewChTitle(e.target.value)}
                  placeholder="पाठको नाम (Chapter Title)"
                  className="sm:col-span-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                />
                <input
                  type="number"
                  min={1}
                  value={newChStart}
                  onChange={(e) => setNewChStart(Number(e.target.value))}
                  placeholder="Start Page"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                />
                <input
                  type="number"
                  min={1}
                  value={newChEnd}
                  onChange={(e) => setNewChEnd(Number(e.target.value))}
                  placeholder="End Page"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                />
                <textarea
                  rows={2}
                  value={newChText}
                  onChange={(e) => setNewChText(e.target.value)}
                  placeholder="पाठको सफा Digital Text (वैकल्पिक — नेपाली Unicode वा English)"
                  className="sm:col-span-3 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1 rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Chapter
                </button>
              </form>

              {/* Chapters List */}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {selectedBookChapters.map((ch) => (
                  <div
                    key={ch.id}
                    onClick={() => setSelectedChapterId(ch.id)}
                    className={`cursor-pointer rounded-xl border p-3.5 transition ${
                      selectedChapter?.id === ch.id
                        ? 'border-blue-500 bg-blue-50/40 dark:border-blue-600 dark:bg-blue-950/20'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                          {ch.chapterNumber}. {ch.title}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Pages {ch.startPage}–{ch.endPage}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={async (e) => {
                            e.stopPropagation();
                            await updateChapter(ch.id, {
                              summary: ch.summary || `Pages ${ch.startPage}–${ch.endPage}`,
                            });
                            showToast(`"${ch.title}" verified & synced.`);
                          }}
                          className="rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300"
                        >
                          Verify
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openBookReader(selectedBook.id, ch.startPage);
                          }}
                          className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold"
                        >
                          Read
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void deleteChapter(ch.id, selectedBook.id);
                          }}
                          className="rounded-lg border border-rose-200 p-1 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Images & Educational Illustrations Manager for Selected Chapter */}
              {selectedChapter && (
                <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-4 dark:border-slate-800 dark:bg-slate-950/40">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <ImageIcon className="h-4 w-4 text-blue-700" />
                      Images &amp; Educational Illustrations — {selectedChapter.title}
                    </h3>
                    <span className="text-[11px] text-slate-500">
                      Original PDF Images र Generated Illustrations अलग-अलग चिन्हित छन्
                    </span>
                  </div>

                  {/* Generate New Educational Illustration */}
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={illusPrompt}
                      onChange={(e) => setIllusPrompt(e.target.value)}
                      placeholder="नयाँ Educational Diagram विषय लेख्नुहोस् (जस्तै: Parts of a Plant / Water Cycle / Solar System)"
                      className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                    />
                    <button
                      type="button"
                      disabled={illusBusy}
                      onClick={async () => {
                        setIllusBusy(true);
                        setIllusError(null);
                        try {
                          const cls = classrooms.find(
                            (c) => c.id === resolveItemClassroomId(selectedBook.classroomId)
                          );
                          const res = await generateEducationalIllustration({
                            bookId: selectedBook.id,
                            chapterId: selectedChapter.id,
                            chapterTitle: selectedChapter.title,
                            bookTitle: selectedBook.title,
                            pageNumber: selectedChapter.startPage,
                            topicPrompt: illusPrompt.trim() || selectedChapter.title,
                            gradeNumber: cls?.gradeNumber || 1,
                            language: qaLang,
                          });
                          if (!res.ok) {
                            setIllusError(res.error || 'Illustration उपलब्ध छैन।');
                          } else {
                            setIllusPrompt('');
                          }
                        } finally {
                          setIllusBusy(false);
                        }
                      }}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
                    >
                      {illusBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                      Generate Illustration
                    </button>
                  </div>
                  {illusError && <p className="text-xs font-medium text-amber-700">{illusError}</p>}

                  {/* Assets Grid */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {selectedBookAssets.map((asset) => (
                      <div
                        key={asset.id}
                        className="rounded-xl border border-slate-200 bg-white p-3 space-y-2 dark:border-slate-800 dark:bg-slate-900"
                      >
                        <img
                          src={asset.isEnhanced && asset.enhancedDataUrl ? asset.enhancedDataUrl : asset.dataUrl}
                          alt={asset.caption}
                          className="h-36 w-full rounded-lg object-contain bg-slate-50"
                        />
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                              asset.sourceType === 'original_pdf_image'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-blue-100 text-blue-800'
                            }`}
                          >
                            {asset.sourceType === 'original_pdf_image'
                              ? `ORIGINAL PDF · Page ${asset.pageNumber}`
                              : `GENERATED ILLUSTRATION · Ref Page ${asset.pageNumber}`}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{asset.caption}</p>
                        <div className="flex items-center gap-1.5">
                          {asset.sourceType === 'original_pdf_image' && (
                            <button
                              type="button"
                              onClick={() => void enhanceChapterAsset(asset.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-blue-200 px-2 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-50"
                            >
                              <Wand2 className="h-3 w-3" />
                              {asset.isEnhanced ? 'Re-Enhance' : 'Enhance Quality'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void deleteChapterAsset(asset.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3 w-3" />
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      )}

      {/* ==================== 3. QUESTIONS & ANSWERS GENERATION + PARENT APPROVAL ==================== */}
      {section === 'qa-approval' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FileQuestion className="h-5 w-5 text-blue-700 dark:text-blue-400" />
              Chapter-wise Q&amp;A Generation &amp; Parent Approval Workflow
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              अपलोड गरिएको किताबको वास्तविक टेक्स्टका आधारमा MCQ, True/False, Fill Blanks, Short, Long, Homework र Revision तयार गर्नुहोस्। केवल <strong>Parent Approved</strong> प्रश्नहरू मात्र विद्यार्थीलाई देखिनेछन्।
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-4 dark:border-slate-800 dark:bg-slate-950/40">
            <select
              value={selectedBook?.id || ''}
              onChange={(e) => setSelectedBookId(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
            >
              {activeBooks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title}
                </option>
              ))}
            </select>
            <select
              value={selectedChapter?.id || ''}
              onChange={(e) => setSelectedChapterId(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
            >
              {selectedBookChapters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.chapterNumber}. {c.title}
                </option>
              ))}
            </select>
            <select
              value={qaLang}
              onChange={(e) => setQaLang(e.target.value as StudyLanguage)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="ne">नेपाली (Nepali Unicode)</option>
              <option value="en">English</option>
            </select>
            <button
              type="button"
              disabled={qaBusy || !selectedBook || !selectedChapter}
              onClick={() => void handleGenerateChapterQa()}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {qaBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              Generate Chapter Q&amp;A
            </button>
          </div>

          {qaNotice && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-900">
              {qaNotice}
            </p>
          )}

          {/* Review, Edit, Approve & Reject List */}
          <div className="space-y-4">
            {chapterStudyPacks.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                अझै कुनै Chapter Study Pack तयार भएको छैन। माथि Book र Chapter छानेर &quot;Generate Chapter Q&amp;A&quot; मा क्लिक गर्नुहोस्।
              </p>
            ) : (
              chapterStudyPacks.map((pack) => (
                <div
                  key={pack.id}
                  className="rounded-2xl border border-slate-200 p-4 space-y-3 dark:border-slate-800"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                          {pack.bookTitle} — {pack.chapterTitle}
                        </h3>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                            pack.approvalStatus === 'approved'
                              ? 'bg-emerald-100 text-emerald-800'
                              : pack.approvalStatus === 'rejected'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {pack.approvalStatus === 'approved'
                            ? 'PARENT APPROVED (VISIBLE TO CHILD)'
                            : pack.approvalStatus === 'rejected'
                              ? 'REJECTED (HIDDEN)'
                              : 'PENDING PARENT APPROVAL'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {toNepaliClassLabel(pack.gradeNumber)} · {pack.mcqs.length} MCQ · {pack.trueFalse.length} T/F ·{' '}
                        {pack.fillBlanks.length} Fill Blanks · {pack.shortQuestions.length} Short ·{' '}
                        {pack.longQuestions.length} Long · {pack.homeworkQuestions.length} Homework
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => void approveChapterStudyPack(pack.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingPack(pack)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void rejectChapterStudyPack(pack.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Reject
                      </button>
                      {pack.approvalStatus === 'approved' && (
                        <button
                          type="button"
                          onClick={() => void handlePublishHomeworkFromPack(pack)}
                          className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-100"
                        >
                          <ClipboardCheck className="h-3.5 w-3.5" />
                          Send to Homework
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700 dark:bg-slate-950/50 dark:text-slate-300">
                    <strong>Revision Summary:</strong> {pack.revisionSummary}
                  </p>

                  {pack.shortQuestions.length > 0 && (
                    <div className="space-y-1.5 text-xs">
                      <p className="font-bold text-slate-700 dark:text-slate-300">Sample Grounded Q&amp;A:</p>
                      {pack.shortQuestions.slice(0, 2).map((q) => (
                        <div key={q.id} className="rounded-lg border border-slate-100 p-2.5 dark:border-slate-800">
                          <p className="font-semibold">
                            Q: {q.question}{' '}
                            <span className="text-[10px] text-blue-600">(Page {q.pageReference})</span>
                          </p>
                          <p className="mt-0.5 text-slate-600 dark:text-slate-400">A: {q.answer}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {/* ==================== 4. HOMEWORK MANAGEMENT ==================== */}
      {section === 'homework-control' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ClipboardCheck className="h-5 w-5 text-blue-700 dark:text-blue-400" />
            Homework Management (Class &amp; Chapter Scoped)
          </h2>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!hwTitle.trim()) return;
              const sub = subjects.find((s) => s.id === targetSubjectId) || subjects[0];
              await saveAssignment({
                id: generateId('hw'),
                ownerId: 'local_parent_admin',
                classroomId: activeClassroom?.id,
                title: hwTitle.trim(),
                description: hwDesc.trim() || 'Complete carefully in notebook.',
                subjectId: sub?.id || 'general',
                subjectName: sub?.name || 'General',
                dueDate: hwDueDate,
                status: 'assigned',
                createdAt: Date.now(),
                updatedAt: Date.now(),
              });
              setHwTitle('');
              setHwDesc('');
              showToast('नयाँ Homework जोडियो!');
            }}
            className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-950/40"
          >
            <input
              type="text"
              required
              value={hwTitle}
              onChange={(e) => setHwTitle(e.target.value)}
              placeholder="Homework Title"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
            <select
              value={targetSubjectId}
              onChange={(e) => setTargetSubjectId(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            >
              {subjects.filter((s) => s.status !== 'archived').map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={hwDueDate}
              onChange={(e) => setHwDueDate(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
            <textarea
              rows={2}
              value={hwDesc}
              onChange={(e) => setHwDesc(e.target.value)}
              placeholder="Homework Instructions / Questions"
              className="sm:col-span-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
            <button
              type="submit"
              className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
            >
              Assign Homework
            </button>
          </form>

          <div className="space-y-2.5">
            {assignments.map((hw) => (
              <div
                key={hw.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3.5 text-xs dark:border-slate-800"
              >
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">{hw.title}</p>
                  <p className="text-slate-500">
                    {hw.subjectName} · Due: {hw.dueDate} · Status: <strong>{hw.status}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void deleteAssignment(hw.id)}
                  className="rounded-lg border border-rose-200 px-2.5 py-1 text-rose-700 hover:bg-rose-50"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ==================== 5. QUIZ & TESTS OVERVIEW ==================== */}
      {section === 'quiz-control' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Trophy className="h-5 w-5 text-amber-600" />
            Quiz &amp; Tests Results (Class-wise)
          </h2>
          <p className="text-xs text-slate-500">
            Approved Chapter Study Packs बाट विद्यार्थीहरूले तुरुन्त Practice Quiz दिन सक्छन्। तल सबै Completed Tests को नतिजा देखिन्छ।
          </p>
          {examAttempts.filter((e) => e.status === 'submitted').length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
              अहिलेसम्म कुनै Test बुझाइएको छैन।
            </p>
          ) : (
            <div className="space-y-2.5">
              {examAttempts
                .filter((e) => e.status === 'submitted')
                .map((ex) => (
                  <div
                    key={ex.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 text-xs dark:border-slate-800"
                  >
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">
                        {ex.subjectName} {ex.bookTitle ? `· ${ex.bookTitle}` : ''}
                      </p>
                      <p className="text-slate-500">
                        {ex.correctCount}/{ex.questionCount} Correct · {new Date(ex.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <span className="rounded-lg bg-emerald-100 px-2.5 py-1 font-mono-num font-bold text-emerald-800">
                      {ex.percentage}%
                    </span>
                  </div>
                ))}
            </div>
          )}
        </section>
      )}

      {/* ==================== INLINE EDIT CHAPTER STUDY PACK MODAL ==================== */}
      {editingPack && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900 space-y-4">
            <h3 className="font-display text-base font-bold">
              Edit Chapter Q&amp;A Pack — {editingPack.chapterTitle}
            </h3>
            <div>
              <label className="mb-1 block text-xs font-semibold">Revision Summary</label>
              <textarea
                rows={3}
                value={editingPack.revisionSummary}
                onChange={(e) => setEditingPack({ ...editingPack, revisionSummary: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div className="space-y-2.5">
              <p className="text-xs font-bold">Short Questions &amp; Answers:</p>
              {editingPack.shortQuestions.map((sq, idx) => (
                <div key={sq.id} className="space-y-1.5 rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                  <input
                    type="text"
                    value={sq.question}
                    onChange={(e) => {
                      const next = [...editingPack.shortQuestions];
                      next[idx] = { ...sq, question: e.target.value };
                      setEditingPack({ ...editingPack, shortQuestions: next });
                    }}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                  />
                  <textarea
                    rows={2}
                    value={sq.answer}
                    onChange={(e) => {
                      const next = [...editingPack.shortQuestions];
                      next[idx] = { ...sq, answer: e.target.value };
                      setEditingPack({ ...editingPack, shortQuestions: next });
                    }}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingPack(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await updateChapterStudyPack(editingPack);
                  setEditingPack(null);
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white"
              >
                <Save className="h-3.5 w-3.5" />
                Save Edits
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
