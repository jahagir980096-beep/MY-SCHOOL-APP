import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  BookPlus,
  CheckCircle2,
  Edit3,
  FileUp,
  FolderOpen,
  GraduationCap,
  Image as ImageIcon,
  Lock,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import {
  BOOK_LANGUAGE_OPTIONS,
  ISLAMIC_CLASS_NUMBERS,
  ISLAMIC_EDUCATION_CATEGORIES,
  VERIFICATION_LABELS,
  formatBytesReadable,
} from '../lib/islamicEducationCatalog';
import {
  getEducationDownloadSnapshot,
  refreshUnifiedCatalog,
  subscribeEducationDownloadHub,
  type EducationDownloadHubSnapshot,
} from '../lib/educationDownloadManager';
import type {
  BookLanguageCode,
  BookVerificationLabel,
  EducationBookChapter,
  EducationCatalogBook,
  EducationModuleId,
} from '../types/islamicEducation';
import { safeParseJsonResponse } from '../lib/builtInEducationCatalog';

const SCHOOL_SUBJECT_PRESETS = [
  { id: 'nepali', name: 'Nepali' },
  { id: 'english', name: 'English' },
  { id: 'mathematics', name: 'Mathematics' },
  { id: 'science', name: 'Science & Technology' },
  { id: 'social-studies', name: 'Social Studies' },
  { id: 'computer', name: 'Computer' },
  { id: 'serofero', name: 'Hamro Serofero' },
  { id: 'health-physical', name: 'Health & Physical' },
];

interface ParentBookManagerViewProps {
  onNavigateParentSection?: (section: 'classrooms' | 'subjects') => void;
}

export const ParentBookManagerView: React.FC<ParentBookManagerViewProps> = ({
  onNavigateParentSection,
}) => {
  const { parentAuthToken, effectiveRole } = useSchool();
  const isParentUnlocked = effectiveRole === 'parent';
  const [hub, setHub] = useState<EducationDownloadHubSnapshot>(() => getEducationDownloadSnapshot());
  const [saving, setSaving] = useState(false);
  const [uploadingFileId, setUploadingFileId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [editingBookId, setEditingBookId] = useState<string | null>(null);
  const [filterModule, setFilterModule] = useState<'all' | EducationModuleId>('all');

  // Form fields
  const [module, setModule] = useState<EducationModuleId>('islamic');
  const [classNumber, setClassNumber] = useState<number>(1);
  const [subjectId, setSubjectId] = useState<string>('taleem-ul-islam');
  const [subjectName, setSubjectName] = useState<string>('Taleem-ul-Islam');
  const [bookOrder, setBookOrder] = useState<number>(1);
  const [title, setTitle] = useState('');
  const [titleSecondary, setTitleSecondary] = useState('');
  const [author, setAuthor] = useState('');
  const [publisher, setPublisher] = useState('');
  const [edition, setEdition] = useState('1st Verified Edition');
  const [language, setLanguage] = useState<BookLanguageCode>('ur');
  const [version, setVersion] = useState('1.0.0');
  const [verificationStatus, setVerificationStatus] =
    useState<BookVerificationLabel>('Parent Approved');
  const [religiousReviewApproved, setReligiousReviewApproved] = useState(false);
  const [religiousReviewNote, setReligiousReviewNote] = useState('');
  const [published, setPublished] = useState(false);
  const [chapters, setChapters] = useState<EducationBookChapter[]>([]);
  const [newChTitle, setNewChTitle] = useState('');
  const [newChTitleRtl, setNewChTitleRtl] = useState('');
  const [newChContent, setNewChContent] = useState('');
  const [newChTranslationNe, setNewChTranslationNe] = useState('');

  useEffect(() => {
    return subscribeEducationDownloadHub(() => {
      setHub(getEducationDownloadSnapshot());
    });
  }, []);

  const authHeaders = useMemo((): Record<string, string> => {
    const h: Record<string, string> = {};
    if (parentAuthToken) {
      h.Authorization = `Bearer ${parentAuthToken}`;
    }
    return h;
  }, [parentAuthToken]);

  const resetForm = () => {
    setEditingBookId(null);
    setModule('islamic');
    setClassNumber(1);
    setSubjectId('taleem-ul-islam');
    setSubjectName('Taleem-ul-Islam');
    setBookOrder(1);
    setTitle('');
    setTitleSecondary('');
    setAuthor('');
    setPublisher('');
    setEdition('1st Verified Edition');
    setLanguage('ur');
    setVersion('1.0.0');
    setVerificationStatus('Parent Approved');
    setReligiousReviewApproved(false);
    setReligiousReviewNote('');
    setPublished(false);
    setChapters([]);
  };

  const loadBookIntoForm = (book: EducationCatalogBook) => {
    setEditingBookId(book.id);
    setModule(book.module);
    setClassNumber(book.classNumber);
    setSubjectId(book.subjectId);
    setSubjectName(book.subjectName);
    setBookOrder(book.bookOrder);
    setTitle(book.title);
    setTitleSecondary(book.titleSecondary || '');
    setAuthor(book.author);
    setPublisher(book.publisher);
    setEdition(book.edition);
    setLanguage(book.language);
    setVersion(book.version);
    setVerificationStatus(book.verificationStatus);
    setReligiousReviewApproved(book.religiousReviewApproved);
    setReligiousReviewNote(book.religiousReviewNote || '');
    setPublished(book.published);
    setChapters(book.chapters || []);
    setFeedback(null);
  };

  const handleSaveMetadata = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!parentAuthToken) {
      setFeedback({ type: 'err', text: 'Parent authentication required. Please unlock Parent Dashboard first.' });
      return;
    }
    if (!title.trim()) {
      setFeedback({ type: 'err', text: 'Book Title is required.' });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const resp = await fetch('/api/education-hub/parent/books', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
        body: JSON.stringify({
          id: editingBookId || undefined,
          module,
          classNumber,
          subjectId,
          subjectName,
          bookOrder,
          title: title.trim(),
          titleSecondary: titleSecondary.trim() || undefined,
          author: author.trim() || 'Authorized Publisher',
          publisher: publisher.trim() || 'Authorized Publisher',
          edition: edition.trim() || 'Standard Edition',
          language,
          languages: [language],
          version: version.trim() || '1.0.0',
          verificationStatus,
          religiousReviewApproved,
          religiousReviewNote: religiousReviewNote.trim() || undefined,
          published,
          chapters,
        }),
      });
      const parsed = await safeParseJsonResponse<{
        ok?: boolean;
        book?: EducationCatalogBook;
        reviewWarning?: string | null;
        error?: string;
      }>(resp);
      const data = parsed.data || {};
      if (parsed.isHtmlFallback) {
        setFeedback({
          type: 'err',
          text: 'This desktop build does not include the Parent Book Studio backend route yet. Built-in School & Islamic books remain 100% available offline; install the full desktop EXE installer to enable custom server-side book uploads.',
        });
      } else if (!resp.ok || !data.ok || !data.book) {
        setFeedback({ type: 'err', text: data.error || parsed.errorMessage || `Save failed (HTTP ${resp.status}).` });
      } else {
        setEditingBookId(data.book.id);
        const warningSuffix = data.reviewWarning ? ` Note: ${data.reviewWarning}` : '';
        setFeedback({
          type: 'ok',
          text: `Saved "${data.book.title}" (ID: ${data.book.id}).${warningSuffix} Upload or replace its PDF/Chapter-JSON file below.`,
        });
        await refreshUnifiedCatalog();
      }
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Network error saving book metadata.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleUploadBookFile = async (bookId: string, file: File) => {
    if (!parentAuthToken) {
      setFeedback({ type: 'err', text: 'Parent authentication required.' });
      return;
    }
    setUploadingFileId(bookId);
    setFeedback(null);
    try {
      const isJson = file.name.toLowerCase().endsWith('.json') || file.type === 'application/json';
      const contentType = isJson ? 'application/json' : 'application/pdf';
      const bytes = await file.arrayBuffer();
      const resp = await fetch(`/api/education-hub/parent/books/${encodeURIComponent(bookId)}/file`, {
        method: 'PUT',
        headers: {
          'Content-Type': contentType,
          'X-File-Name': file.name,
          ...authHeaders,
        },
        body: bytes,
      });
      const parsed = await safeParseJsonResponse<{
        ok?: boolean;
        book?: EducationCatalogBook;
        error?: string;
      }>(resp);
      const data = parsed.data || {};
      if (parsed.isHtmlFallback) {
        setFeedback({
          type: 'err',
          text: 'Custom book file upload requires the full desktop EXE server update.',
        });
      } else if (!resp.ok || !data.ok || !data.book) {
        setFeedback({ type: 'err', text: data.error || parsed.errorMessage || `File upload failed (HTTP ${resp.status}).` });
      } else {
        setFeedback({
          type: 'ok',
          text: `Uploaded "${file.name}" (${formatBytesReadable(data.book.fileSizeBytes)}, v${data.book.version}, SHA-256: ${data.book.sha256.slice(0, 12)}...).`,
        });
        await refreshUnifiedCatalog();
      }
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'File upload failed.',
      });
    } finally {
      setUploadingFileId(null);
    }
  };

  const handleUploadCover = async (bookId: string, file: File) => {
    if (!parentAuthToken) return;
    setUploadingFileId(bookId);
    try {
      const bytes = await file.arrayBuffer();
      const resp = await fetch(`/api/education-hub/parent/books/${encodeURIComponent(bookId)}/cover`, {
        method: 'PUT',
        headers: {
          'Content-Type': file.type || 'image/png',
          ...authHeaders,
        },
        body: bytes,
      });
      const parsed = await safeParseJsonResponse<{ ok?: boolean; error?: string }>(resp);
      const data = parsed.data || {};
      if (!resp.ok || !data.ok) {
        setFeedback({ type: 'err', text: data.error || parsed.errorMessage || 'Cover upload failed.' });
      } else {
        setFeedback({ type: 'ok', text: 'Cover image uploaded successfully.' });
        await refreshUnifiedCatalog();
      }
    } finally {
      setUploadingFileId(null);
    }
  };

  const handleDeleteBook = async (book: EducationCatalogBook) => {
    if (!parentAuthToken) return;
    const resp = await fetch(`/api/education-hub/parent/books/${encodeURIComponent(book.id)}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    const parsed = await safeParseJsonResponse<{ ok?: boolean; error?: string }>(resp);
    const data = parsed.data || {};
    if (!resp.ok || !data.ok) {
      setFeedback({ type: 'err', text: data.error || parsed.errorMessage || 'Unable to delete book.' });
    } else {
      if (editingBookId === book.id) resetForm();
      setFeedback({ type: 'ok', text: `Deleted custom book "${book.title}".` });
      await refreshUnifiedCatalog();
    }
  };

  const handleAddChapter = () => {
    if (!newChTitle.trim()) return;
    const nextNum = chapters.length + 1;
    setChapters((prev) => [
      ...prev,
      {
        id: `ch_${Date.now()}_${nextNum}`,
        number: nextNum,
        title: newChTitle.trim(),
        titleRtl: newChTitleRtl.trim() || undefined,
        content: newChContent.trim() || undefined,
        translationNe: newChTranslationNe.trim() || undefined,
      },
    ]);
    setNewChTitle('');
    setNewChTitleRtl('');
    setNewChContent('');
    setNewChTranslationNe('');
  };

  const filteredBooks = useMemo(
    () =>
      hub.catalog.filter((b) => (filterModule === 'all' ? true : b.module === filterModule)),
    [hub.catalog, filterModule]
  );

  const totalDownloadsCount = useMemo(
    () => hub.catalog.reduce((s, b) => s + (b.downloadCount || 0), 0),
    [hub.catalog]
  );

  if (!isParentUnlocked || !parentAuthToken) {
    return (
      <div className="p-6 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-center space-y-2">
        <Lock className="w-8 h-8 text-amber-600 mx-auto" />
        <h3 className="text-sm font-extrabold text-amber-950 dark:text-amber-200">
          Parent Authentication Required
        </h3>
        <p className="text-xs text-amber-800 dark:text-amber-300">
          Please unlock the Parent Dashboard using your Parent Password to manage School &amp; Islamic Education books.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header & Stats */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-emerald-950 to-sky-950 text-white p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-300">
            <ShieldCheck className="w-3.5 h-3.5" /> Parent Book Management · Protected by Parent Authentication
          </span>
          <h2 className="text-xl font-extrabold">
            Parent Book Studio (School &amp; Islamic Education)
          </h2>
          <p className="text-xs text-slate-300">
            Upload authorized PDFs or structured Chapter-JSON books, manage versions, approve Islamic Religious Content Review, publish/unpublish books, and monitor download statistics.
          </p>
          {onNavigateParentSection && (
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => onNavigateParentSection('classrooms')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-bold transition"
              >
                <GraduationCap className="w-3.5 h-3.5" />
                Curriculum &amp; Class Management
              </button>
              <button
                type="button"
                onClick={() => onNavigateParentSection('subjects')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-bold transition"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                Subjects Management
              </button>
            </div>
          )}
        </div>
        <div className="flex items-center gap-3">
          <div className="px-3.5 py-2 rounded-xl bg-white/10 text-center">
            <p className="text-[10px] text-slate-300 uppercase">Total Books</p>
            <p className="text-base font-extrabold">{hub.catalog.length}</p>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-white/10 text-center">
            <p className="text-[10px] text-slate-300 uppercase">Total Downloads</p>
            <p className="text-base font-extrabold">{totalDownloadsCount}</p>
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`px-4 py-3 rounded-xl text-xs font-bold flex items-center gap-2 border ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : 'bg-rose-50 border-rose-300 text-rose-900'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Add / Edit Book Metadata Form */}
      <form
        onSubmit={(e) => void handleSaveMetadata(e)}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <BookPlus className="w-4 h-4 text-emerald-600" />
            {editingBookId ? `Edit Book (${editingBookId})` : 'Add New Authorized Book'}
          </h3>
          {editingBookId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-bold text-slate-500 hover:text-slate-900"
            >
              + Create New Instead
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <label className="space-y-1">
            <span className="font-bold text-slate-700 dark:text-slate-300">Education Module</span>
            <select
              value={module}
              onChange={(e) => {
                const next = e.target.value as EducationModuleId;
                setModule(next);
                if (next === 'islamic') {
                  setSubjectId(ISLAMIC_EDUCATION_CATEGORIES[0].id);
                  setSubjectName(ISLAMIC_EDUCATION_CATEGORIES[0].nameEn);
                } else {
                  setSubjectId(SCHOOL_SUBJECT_PRESETS[0].id);
                  setSubjectName(SCHOOL_SUBJECT_PRESETS[0].name);
                }
              }}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 font-semibold"
            >
              <option value="islamic">ISLAMIC EDUCATION</option>
              <option value="school">SCHOOL EDUCATION</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="font-bold text-slate-700 dark:text-slate-300">Class (1–10)</span>
            <select
              value={classNumber}
              onChange={(e) => setClassNumber(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 font-semibold"
            >
              {ISLAMIC_CLASS_NUMBERS.map((n) => (
                <option key={n} value={n}>
                  {module === 'islamic' ? `Islamic Class ${n}` : `School Class ${n}`}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="font-bold text-slate-700 dark:text-slate-300">Subject / Category</span>
            <select
              value={subjectId}
              onChange={(e) => {
                const id = e.target.value;
                setSubjectId(id);
                if (module === 'islamic') {
                  const found = ISLAMIC_EDUCATION_CATEGORIES.find((c) => c.id === id);
                  if (found) setSubjectName(found.nameEn);
                } else {
                  const found = SCHOOL_SUBJECT_PRESETS.find((s) => s.id === id);
                  if (found) setSubjectName(found.name);
                }
              }}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 font-semibold"
            >
              {module === 'islamic'
                ? ISLAMIC_EDUCATION_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.order}. {c.nameEn}
                    </option>
                  ))
                : SCHOOL_SUBJECT_PRESETS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="font-bold text-slate-700 dark:text-slate-300">Book Language</span>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as BookLanguageCode)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 font-semibold"
            >
              {BOOK_LANGUAGE_OPTIONS.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label} ({l.nativeLabel})
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 sm:col-span-2">
            <span className="font-bold text-slate-700 dark:text-slate-300">Book Title *</span>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Taleem-ul-Islam Part 1 (Authorized Edition)"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2"
            />
          </label>

          <label className="space-y-1 sm:col-span-2">
            <span className="font-bold text-slate-700 dark:text-slate-300">
              Secondary Title (Arabic / Urdu / Nepali)
            </span>
            <input
              type="text"
              value={titleSecondary}
              onChange={(e) => setTitleSecondary(e.target.value)}
              placeholder="e.g., تعلیم الاسلام حصہ اول"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2"
            />
          </label>

          <label className="space-y-1">
            <span className="font-bold text-slate-700 dark:text-slate-300">Author</span>
            <input
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="Author name"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2"
            />
          </label>

          <label className="space-y-1">
            <span className="font-bold text-slate-700 dark:text-slate-300">Publisher</span>
            <input
              type="text"
              value={publisher}
              onChange={(e) => setPublisher(e.target.value)}
              placeholder="Publisher name"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2"
            />
          </label>

          <label className="space-y-1">
            <span className="font-bold text-slate-700 dark:text-slate-300">Edition</span>
            <input
              type="text"
              value={edition}
              onChange={(e) => setEdition(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2"
            />
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="font-bold text-slate-700 dark:text-slate-300">Version</span>
              <input
                type="text"
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-700 dark:text-slate-300">Order</span>
              <input
                type="number"
                min={1}
                value={bookOrder}
                onChange={(e) => setBookOrder(Number(e.target.value) || 1)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2"
              />
            </label>
          </div>

          <label className="space-y-1 sm:col-span-2">
            <span className="font-bold text-slate-700 dark:text-slate-300">Verification Status Label</span>
            <select
              value={verificationStatus}
              onChange={(e) => setVerificationStatus(e.target.value as BookVerificationLabel)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 font-semibold"
            >
              {VERIFICATION_LABELS.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 sm:col-span-2">
            <span className="font-bold text-slate-700 dark:text-slate-300">
              Islamic Religious Content Review / Verification Note
            </span>
            <input
              type="text"
              value={religiousReviewNote}
              onChange={(e) => setReligiousReviewNote(e.target.value)}
              placeholder="Reviewer name / authorized publisher source note"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2"
            />
          </label>
        </div>

        {/* Religious Review & Publishing Gates */}
        <div className="flex flex-wrap items-center gap-5 pt-2">
          <label className="inline-flex items-center gap-2 text-xs font-bold text-emerald-800 dark:text-emerald-300 cursor-pointer">
            <input
              type="checkbox"
              checked={religiousReviewApproved}
              onChange={(e) => setReligiousReviewApproved(e.target.checked)}
              className="rounded border-emerald-400"
            />
            Religious Content Review Approved (Required before publishing Islamic books)
          </label>

          <label className="inline-flex items-center gap-2 text-xs font-bold text-sky-800 dark:text-sky-300 cursor-pointer">
            <input
              type="checkbox"
              checked={published}
              onChange={(e) => setPublished(e.target.checked)}
              className="rounded border-sky-400"
            />
            Publish to Student Library
          </label>
        </div>

        {/* Chapter Structure Builder */}
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2.5">
          <p className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
            Book Chapters ({chapters.length})
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <input
              type="text"
              value={newChTitle}
              onChange={(e) => setNewChTitle(e.target.value)}
              placeholder="Chapter title (English/Nepali)"
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5"
            />
            <input
              type="text"
              dir="rtl"
              value={newChTitleRtl}
              onChange={(e) => setNewChTitleRtl(e.target.value)}
              placeholder="عنوان سبق (Arabic / Urdu optional)"
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5"
            />
            <textarea
              rows={2}
              value={newChContent}
              onChange={(e) => setNewChContent(e.target.value)}
              placeholder="Chapter text (optional if uploading PDF)"
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5"
            />
            <textarea
              rows={2}
              value={newChTranslationNe}
              onChange={(e) => setNewChTranslationNe(e.target.value)}
              placeholder="Nepali explanation / translation (optional)"
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5"
            />
          </div>
          <button
            type="button"
            onClick={handleAddChapter}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-xs font-bold"
          >
            <Plus className="w-3.5 h-3.5" /> Add Chapter
          </button>

          {chapters.length > 0 && (
            <div className="space-y-1 max-h-36 overflow-y-auto">
              {chapters.map((ch, idx) => (
                <div
                  key={ch.id}
                  className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                >
                  <span className="font-semibold truncate">
                    {idx + 1}. {ch.title} {ch.titleRtl ? `(${ch.titleRtl})` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => setChapters((prev) => prev.filter((c) => c.id !== ch.id))}
                    className="text-rose-500 hover:text-rose-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={resetForm}
            className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold"
          >
            Reset
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-extrabold"
          >
            {saving ? 'Saving...' : editingBookId ? 'Update Book Metadata' : 'Save Book Record'}
          </button>
        </div>
      </form>

      {/* Managed Book Catalog + File Upload + Download Stats Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-sky-600" />
            All Managed Books &amp; Download Statistics ({filteredBooks.length})
          </h3>
          <div className="flex items-center gap-2">
            <select
              value={filterModule}
              onChange={(e) => setFilterModule(e.target.value as 'all' | EducationModuleId)}
              className="text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5"
            >
              <option value="all">All Modules</option>
              <option value="islamic">Islamic Education</option>
              <option value="school">School Education</option>
            </select>
            <button
              type="button"
              onClick={() => void refreshUnifiedCatalog()}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700 text-[10px] uppercase text-slate-500">
                <th className="py-2 pr-2">Book &amp; Verification</th>
                <th className="py-2 px-2">Module / Class / Subject</th>
                <th className="py-2 px-2">File &amp; Version</th>
                <th className="py-2 px-2">Downloads</th>
                <th className="py-2 pl-2 text-right">Parent Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredBooks.map((book) => {
                const isCustom = book.sourceOrigin === 'parent-uploaded';
                return (
                  <tr key={book.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 pr-2">
                      <p className="font-bold text-slate-900 dark:text-white">{book.title}</p>
                      <p className="text-[10px] text-slate-500">
                        {book.verificationStatus} · {book.published ? 'Published' : 'Draft'} · {book.sourceOrigin}
                      </p>
                    </td>
                    <td className="py-2.5 px-2">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold mr-1 ${
                          book.module === 'islamic'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-sky-100 text-sky-800'
                        }`}
                      >
                        {book.module.toUpperCase()}
                      </span>
                      Class {book.classNumber} · {book.subjectName}
                    </td>
                    <td className="py-2.5 px-2 font-mono text-[11px]">
                      {book.hasDownloadableFile
                        ? `${formatBytesReadable(book.fileSizeBytes)} · v${book.version}`
                        : 'No file yet'}
                    </td>
                    <td className="py-2.5 px-2 font-bold">{book.downloadCount || 0}</td>
                    <td className="py-2.5 pl-2 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {isCustom ? (
                          <>
                            <button
                              type="button"
                              onClick={() => loadBookIntoForm(book)}
                              className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200"
                              title="Edit metadata"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <label
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[10px] font-bold cursor-pointer"
                              title="Upload or Replace PDF / Chapter-JSON"
                            >
                              <FileUp className="w-3 h-3" />
                              {uploadingFileId === book.id ? 'Uploading...' : 'PDF/JSON'}
                              <input
                                type="file"
                                accept="application/pdf,.pdf,application/json,.json"
                                className="hidden"
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) void handleUploadBookFile(book.id, f);
                                  e.target.value = '';
                                }}
                              />
                            </label>
                            <label
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold cursor-pointer"
                              title="Upload cover image"
                            >
                              <ImageIcon className="w-3 h-3" />
                              Cover
                              <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                className="hidden"
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) void handleUploadCover(book.id, f);
                                  e.target.value = '';
                                }}
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => void handleDeleteBook(book)}
                              className="p-1.5 rounded-lg bg-rose-100 text-rose-700 hover:bg-rose-200"
                              title="Delete custom book"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <span className="text-[10px] text-slate-400 font-semibold">
                            Protected System Book
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
