import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  FileText,
  FileUp,
  FolderPlus,
  HardDrive,
  Layers,
  Loader2,
  Mic,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import {
  canStudentAccessClassroom,
  normalizeClassLabelForUi,
  resolveItemClassroomId,
} from '../lib/classroomLogic';
import { dbPut } from '../lib/localDb';
import {
  MAX_PDF_BYTES,
  processAndIndexBookOffline,
  type PdfProcessProgress,
} from '../lib/pdfProcessor';
import {
  getLocalPdfUploadConfig,
  listCachedPdfIds,
  ResumableUploadError,
  type LocalPdfUploadConfig,
} from '../lib/offlineStorage';
import { createDigitalTextBookOffline } from '../lib/starterCurriculum';
import { APP_IMAGES, formatBytes, getSubjectIcon, getSubjectStyle } from '../lib/subjectIcons';
import { useListFocusRestore } from '../hooks/useListFocusRestore';
import { useUnsavedCancelGuard } from '../hooks/useUnsavedCancelGuard';
import { CancelConfirmDialog } from './CancelConfirmDialog';
import { NepalCdcAutoDownloader } from './NepalCdcAutoDownloader';
import type { UrduQaidaTab } from './UrduQaidaView';
import type { Book, Chapter, Subject } from '../types';

export const BookLibrary: React.FC<{
  initialSubjectId?: string;
  onOpenUrduSection?: (tab: UrduQaidaTab) => void;
}> = ({ initialSubjectId, onOpenUrduSection }) => {
  const {
    user,
    effectiveRole,
    classrooms,
    activeClassroom,
    subjects,
    books,
    chaptersByBook,
    readingProgress,
    activeStudent,
    setActiveView,
    openBookReader,
    refreshAllData,
    deleteBook,
    addSubject,
    addManualChapter,
    deleteChapter,
    requestParentUnlock,
    showToast,
    preferredLanguage,
  } = useSchool();

  const isParentView = effectiveRole === 'parent';
  const isNe = preferredLanguage === 'ne';

  const [selectedClassroomFilter, setSelectedClassroomFilter] = useState<string>('active');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(initialSubjectId || 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [cachedIds, setCachedIds] = useState<Set<string>>(new Set());

  const [uploadOpen, setUploadOpen] = useState(false);
  const [createTextOpen, setCreateTextOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [chapterModalBook, setChapterModalBook] = useState<Book | null>(null);
  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [pendingDeleteBook, setPendingDeleteBook] = useState<Book | null>(null);
  const [emptyImgFailed, setEmptyImgFailed] = useState(false);
  const isUr = preferredLanguage === 'ur';
  const tr = (ne: string, en: string, ur: string) => (isUr ? ur : isNe ? ne : en);

  useEffect(() => {
    if (initialSubjectId) setSelectedSubjectId(initialSubjectId);
  }, [initialSubjectId]);

  useEffect(() => {
    void listCachedPdfIds().then((ids) => setCachedIds(new Set(ids)));
  }, [books.length]);

  // Strict per-child isolation: Students ONLY ever see their assigned activeClassroom
  const accessibleClassrooms = useMemo(() => {
    if (isParentView) return classrooms;
    if (activeClassroom) return [activeClassroom];
    return classrooms.filter((c) => canStudentAccessClassroom(c)).slice(0, 1);
  }, [classrooms, isParentView, activeClassroom]);

  const accessibleClassroomIds = useMemo(
    () => new Set(accessibleClassrooms.map((c) => c.id)),
    [accessibleClassrooms]
  );

  // Reset filter safely if Student or classroom changed
  useEffect(() => {
    if (!isParentView) {
      if (selectedClassroomFilter !== 'active') setSelectedClassroomFilter('active');
      return;
    }
    if (
      selectedClassroomFilter !== 'active' &&
      selectedClassroomFilter !== 'all' &&
      !accessibleClassroomIds.has(selectedClassroomFilter)
    ) {
      setSelectedClassroomFilter('active');
    }
  }, [isParentView, selectedClassroomFilter, accessibleClassroomIds]);

  const resolvedTargetClassId = useMemo(() => {
    if (!isParentView) {
      return activeClassroom?.id || accessibleClassrooms[0]?.id || null;
    }
    if (selectedClassroomFilter === 'all') return null;
    if (selectedClassroomFilter === 'active') {
      return activeClassroom?.id || accessibleClassrooms[0]?.id || null;
    }
    return selectedClassroomFilter;
  }, [selectedClassroomFilter, activeClassroom, isParentView, accessibleClassrooms]);

  const visibleSubjects = useMemo(() => {
    const nonArchived = subjects.filter((s) => s.status !== 'archived');
    if (!resolvedTargetClassId) {
      return nonArchived.filter((s) => {
        const clsId = resolveItemClassroomId(s.classroomId);
        return isParentView || accessibleClassroomIds.has(clsId);
      });
    }
    // Strict per-class isolation: NEVER leak subjects from another class
    return nonArchived.filter((s) => resolveItemClassroomId(s.classroomId) === resolvedTargetClassId);
  }, [subjects, resolvedTargetClassId, isParentView, accessibleClassroomIds]);

  // Reset stale subject filter whenever user switches to another class (fixes blank Mathematics view on Class 2-10!)
  useEffect(() => {
    if (selectedSubjectId !== 'all' && !visibleSubjects.some((s) => s.id === selectedSubjectId)) {
      setSelectedSubjectId('all');
    }
  }, [resolvedTargetClassId, visibleSubjects, selectedSubjectId]);

  const activeNonArchivedBooks = useMemo(() => {
    return books.filter((b) => {
      if (b.status !== 'archived') {
        const clsId = resolveItemClassroomId(b.classroomId);
        return isParentView || accessibleClassroomIds.has(clsId);
      }
      return false;
    });
  }, [books, isParentView, accessibleClassroomIds]);

  const classScopedBooks = useMemo(() => {
    if (!resolvedTargetClassId) return activeNonArchivedBooks;
    // Strict per-class isolation: books of one class NEVER appear in another class
    return activeNonArchivedBooks.filter(
      (b) => resolveItemClassroomId(b.classroomId) === resolvedTargetClassId
    );
  }, [activeNonArchivedBooks, resolvedTargetClassId]);

  const isSameSubjectFamily = (subjectLabelA: string, subjectLabelB: string): boolean => {
    const a = subjectLabelA.trim().toLowerCase();
    const b = subjectLabelB.trim().toLowerCase();
    if (!a || !b) return false;
    if (a === b || a.includes(b) || b.includes(a)) return true;
    const families = [
      /(?:^|[^a-z])opt(?:ional)?\s*math|ऐच्छिक\s*गणित/,
      /\bmath(?:ematics)?\b|ganit|गणित/,
      /\bnepali\b|नेपाली/,
      /\benglish\b|अंग्रेजी/,
      /\bscience\b|विज्ञान/,
      /\bsocial\b|सामाजिक/,
      /serofero|सेरोफेरो/,
    ];
    for (const re of families) {
      if (re.test(a) && re.test(b)) return true;
    }
    return false;
  };

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const selectedSubjectObj =
      selectedSubjectId !== 'all'
        ? visibleSubjects.find((s) => s.id === selectedSubjectId)
        : undefined;
    const selectedSubjectName = selectedSubjectObj?.name || '';

    return classScopedBooks.filter((book) => {
      if (selectedSubjectId !== 'all') {
        const directMatch = book.subjectId === selectedSubjectId;
        const legacyNameMatch =
          Boolean(selectedSubjectName) &&
          isSameSubjectFamily(selectedSubjectName, book.subjectName);
        if (!directMatch && !legacyNameMatch) return false;
      }
      if (!q) return true;
      const inTitle =
        book.title.toLowerCase().includes(q) ||
        book.subjectName.toLowerCase().includes(q) ||
        (book.author || '').toLowerCase().includes(q) ||
        book.classLevel.toLowerCase().includes(q);
      if (inTitle) return true;
      const chapters = chaptersByBook[book.id] || [];
      return chapters.some((ch) => ch.title.toLowerCase().includes(q));
    });
  }, [classScopedBooks, selectedSubjectId, visibleSubjects, searchQuery, chaptersByBook]);

  const handleOpenBook = (book: Book) => {
    const progress = readingProgress.find((p) => p.bookId === book.id);
    openBookReader(book.id, progress?.lastPage || 1);
  };

  // Preserves scroll position and row focus when returning Back from PDF reader
  const { containerRef, focusedId, registerItemRef, savePosition, handleKeyDown } =
    useListFocusRestore<Book>('digital_book_library', filteredBooks, handleOpenBook);

  const handleDeleteBook = async (book: Book) => {
    if (!isParentView || deletingId) return;
    setDeletingId(book.id);
    try {
      await deleteBook(book.id);
      setPendingDeleteBook(null);
      showToast(`Removed "${book.title}" from local library.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete textbook.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div ref={containerRef} className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {isNe ? 'डिजिटल किताब पुस्तकालय' : 'Digital Book Library'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {isParentView
              ? isNe
                ? `${books.length} वटा पाठ्यपुस्तक · ${subjects.length} विषय · १००% अफलाइन सुरक्षित`
                : `${books.length} ${books.length === 1 ? 'textbook' : 'textbooks'} across ${subjects.length} subjects · Stored 100% locally`
              : isNe
                ? `${normalizeClassLabelForUi(activeClassroom?.name, activeClassroom?.gradeNumber || 1)} · ${classScopedBooks.length} वटा पाठ्यपुस्तक · १००% अफलाइन सुरक्षित`
                : `${normalizeClassLabelForUi(activeClassroom?.name, activeClassroom?.gradeNumber || 1)} · ${classScopedBooks.length} ${classScopedBooks.length === 1 ? 'textbook' : 'textbooks'} · Stored 100% locally`}
          </p>
        </div>

        {isParentView && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSubjectModalOpen(true)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <FolderPlus className="h-4 w-4" />
              <span>{isNe ? 'विषय थप्नुहोस्' : 'Add Subject'}</span>
            </button>
            <button
              type="button"
              onClick={() => setCreateTextOpen(true)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <FileText className="h-4 w-4" />
              <span>{isNe ? 'नयाँ टेक्स्ट किताब' : 'Create Text Book'}</span>
            </button>
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#005F56] px-4 py-2 text-sm font-semibold text-white hover:bg-[#004A43] dark:bg-[#7DD6C9] dark:text-[#003732] whitespace-nowrap"
            >
              <FileUp className="h-4 w-4" />
              <span>{isNe ? 'PDF किताब थप्नुहोस्' : 'Add PDF Textbook'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Dedicated Offline अम्मा पारा (३०औँ पारा / Juz Amma) Feature Card */}
      <div className="flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 via-teal-50/70 to-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-emerald-900/60 dark:from-emerald-950/40 dark:via-teal-950/30 dark:to-slate-900">
        <div className="flex items-start gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-lg font-bold text-white shadow-xs">
            عمّ
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                अम्मा पारा (३०औँ पारा / Juz Amma)
              </h2>
              <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                १००% Offline · ३७ सूरह · ५६४ आयत
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
              सूरह अन-नबा (७८) देखि सूरह अन-नास (११४) सम्म पूर्ण अरबी तश्कील (जबर, जेर, पेश) र प्रामाणिक नेपाली अनुवादसहित।
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setActiveView('amma-para')}
          className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 whitespace-nowrap"
        >
          <BookOpen className="h-4 w-4" />
          <span>अम्मा पारा खोल्नुहोस्</span>
        </button>
      </div>

      {/* Complete Digital Quran with Nepali Translation (114 Surahs · 6,236 Ayahs · Offline Text-Based) */}
      <div className="flex flex-col gap-3 rounded-2xl border border-teal-300 bg-gradient-to-r from-emerald-50 via-teal-50/80 to-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-emerald-800 dark:from-emerald-950/50 dark:via-slate-900 dark:to-slate-900">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white font-bold text-base shadow-xs">
            قرآن
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {isNe ? 'पवित्र कुरआन — नेपाली अनुवाद सहित' : 'QURAN WITH NEPALI TRANSLATION'}
              </h2>
              <span className="rounded-md bg-emerald-700 px-2 py-0.5 text-[10px] font-bold text-white">
                १००% Offline · ११४ सूरह · ६,२३६ आयत
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
              {isNe
                ? 'सूरह अल-फातिहा (१) देखि सूरह अन-नास (११४) सम्म पूर्ण अरबी हरकत र नेपाली अनुवाद सहित Full Screen Page-by-Page डिजिटल किताब।'
                : 'Complete 114 Surahs (6,236 Ayahs) with authentic Uthmani Arabic script and verified Nepali translation in Full Screen Page-by-Page book mode.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setActiveView('quran-nepali')}
          className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 whitespace-nowrap"
        >
          <BookOpen className="h-4 w-4" />
          <span>{isNe ? 'कुरआन किताब खोल्नुहोस्' : 'Open Digital Quran'}</span>
        </button>
      </div>

      {/* Arabi-Nepali-Urdu Kosh (dli.language.0095 · Arabic · Nepali · Urdu · 279 Pages) */}
      <div className="flex flex-col gap-3 rounded-2xl border border-amber-300 bg-gradient-to-r from-amber-50 via-orange-50/70 to-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-amber-800 dark:from-amber-950/40 dark:via-slate-900 dark:to-slate-900">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-600 text-white font-bold text-sm shadow-xs">
            عربي
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {isNe ? 'अरबी-नेपाली-उर्दू शब्दकोश' : 'Arabi-Nepali-Urdu Kosh (Arabic · Nepali · Urdu)'}
              </h2>
              <span className="rounded-md bg-amber-600 px-2 py-0.5 text-[10px] font-bold text-white">
                279 Pages · dli.language.0095
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
              {isNe
                ? 'القاموس العربي: पृष्ठ n19 बाट सुरु हुने मूल स्क्यान र तीनै भाषा (अरबी, नेपाली, उर्दू) को टेक्स्ट रिडर।'
                : 'القاموس العربي: Original scanned pages (starts at n19 / xix) with 3-language clean text reader (Arabic, Nepali, Urdu) & offline caching.'}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveView('arabi-hindi-kosh')}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 whitespace-nowrap"
          >
            <BookOpen className="h-4 w-4" />
            <span>{isNe ? 'अरबी शब्दकोश खोल्नुहोस्' : 'Open Arabi-Nepali-Urdu Kosh'}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveView('islamic-education')}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200 whitespace-nowrap"
          >
            <Sparkles className="h-4 w-4" />
            <span>{isNe ? 'सबै इस्लामिक किताब' : 'All Islamic Books'}</span>
          </button>
        </div>
      </div>

      {/* 1. All in One Book (Built-in 100% Offline Reader · EN · NE · UR) */}
      <div className="flex flex-col gap-3 rounded-2xl border border-sky-300 bg-gradient-to-r from-sky-50 via-indigo-50/60 to-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-sky-800 dark:from-sky-950/40 dark:via-slate-900 dark:to-slate-900">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-700 text-white font-bold text-xs shadow-xs">
            A–Z
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {tr(
                  '१. अल इन वन बुक (All in One Book)',
                  '1. All in One Book (Built-in Offline Book)',
                  '1. آل ان ون بک (مکمل آف لائن کتاب)'
                )}
              </h2>
              <span className="rounded-md bg-emerald-700 px-2 py-0.5 text-[10px] font-bold text-white">
                {tr('१४ पृष्ठ · अफलाइन · EN·NE·UR', '14 Pages · Offline · EN·NE·UR', '۱۴ صفحات · آف لائن · EN·NE·UR')}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
              {tr(
                'वर्णमाला (A–Z), स्वर-व्यञ्जन, गन्ती १–१००, दिन, महिना, रङ, शरीरका अङ्ग, परिवार, फलफूल, तरकारी, जनावर र दैनिक आदतहरू — इन्टर्नेट बिना सीधै एपभित्र पढ्नुहोस्, सुन्नुहोस् र PDF सेभ गर्नुहोस्।',
                'Alphabet (A–Z), Vowels & Consonants, Numbers 1–100, Days, Months, Colors, Body Parts, Family, Fruits, Vegetables, Animals & Good Habits — fixed permanently inside the app with audio, bookmarks, search & PDF print.',
                'حروفِ تہجی، گنتی ۱–۱۰۰، دن، مہینے، رنگ، جسمانی اعضا، خاندان، پھل، سبزیاں، جانور اور اچھی عادتیں — بغیر انٹرنیٹ ایپ کے اندر پڑھیں، سنیں اور PDF محفوظ کریں۔'
              )}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveView('all-in-one-book')}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 whitespace-nowrap"
          >
            <BookOpen className="h-4 w-4" />
            <span>{tr('किताब पढ्नुहोस् (अफलाइन)', 'Open Book (Offline)', 'کتاب کھولیں (آف لائن)')}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveView('hello-english')}
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200 whitespace-nowrap"
          >
            <Mic className="h-3.5 w-3.5" />
            <span>{tr('Hello English अभ्यास', 'Practice Hello English', 'انگلش مشق')}</span>
          </button>
        </div>
      </div>

      {/* Official Nepal Government CDC Class 1 - Class 10 Auto-Downloader */}
      <NepalCdcAutoDownloader
        onBooksInstalled={async () => {
          const ids = await listCachedPdfIds();
          setCachedIds(new Set(ids));
        }}
      />

      {/* Search + Subject Filter Bar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isNe ? 'किताब, विषय वा पाठ खोज्नुहोस्...' : 'Search book, subject, or chapter...'}
            className="w-full rounded-xl border border-[#BDC9C6]/80 bg-white py-2.5 pl-10 pr-4 text-sm text-[#171D1C] placeholder:text-[#6F7977] focus:border-[#005F56] focus:outline-none focus:ring-2 focus:ring-[#005F56]/20 dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-[#F0F5F3]"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedSubjectId('all')}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              selectedSubjectId === 'all'
                ? 'bg-[#005F56] text-white dark:bg-[#7DD6C9] dark:text-[#003732]'
                : 'bg-[#EBEFED] text-[#3E4947] hover:bg-[#E1E7E4] dark:bg-[#1C2120] dark:text-[#BDC9C6] dark:hover:bg-[#262B2A]'
            }`}
          >
            {isNe ? `सबै विषय (${classScopedBooks.length})` : `All Subjects (${classScopedBooks.length})`}
          </button>
          {accessibleClassrooms.length > 1 && (
            <select
              value={selectedClassroomFilter}
              onChange={(e) => {
                setSelectedClassroomFilter(e.target.value);
                setSelectedSubjectId('all');
              }}
              aria-label="कक्षा छान्नुहोस्"
              className="rounded-lg border border-[#005F56]/30 bg-[#005F56]/10 px-3 py-2 text-xs font-semibold text-[#005F56] dark:border-[#7DD6C9]/35 dark:bg-[#005F56]/25 dark:text-[#7DD6C9]"
            >
              <option value="active">
                चालू कक्षा: {normalizeClassLabelForUi(activeClassroom?.name, activeClassroom?.gradeNumber)}
              </option>
              {isParentView && <option value="all">सबै कक्षाहरू</option>}
              {accessibleClassrooms.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {normalizeClassLabelForUi(cls.name, cls.gradeNumber)} (
                  {cls.status === 'active' ? 'चालू कक्षा' : 'Archive'})
                </option>
              ))}
            </select>
          )}
          {visibleSubjects.map((sub) => {
            const count = classScopedBooks.filter(
              (b) => b.subjectId === sub.id || isSameSubjectFamily(sub.name, b.subjectName)
            ).length;
            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => setSelectedSubjectId(sub.id)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  selectedSubjectId === sub.id
                    ? 'bg-[#005F56] text-white dark:bg-[#7DD6C9] dark:text-[#003732]'
                    : 'bg-[#EBEFED] text-[#3E4947] hover:bg-[#E1E7E4] dark:bg-[#1C2120] dark:text-[#BDC9C6] dark:hover:bg-[#262B2A]'
                }`}
              >
                {sub.name} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Empty State */}
      {filteredBooks.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center dark:border-slate-800 dark:bg-slate-900">
          {!emptyImgFailed ? (
            <img
              src={APP_IMAGES.emptyLibrary}
              alt="Stack of school textbooks waiting to be added"
              onError={() => setEmptyImgFailed(true)}
              className="h-44 w-56 rounded-xl object-cover"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400">
              <BookOpen className="h-8 w-8" />
            </div>
          )}
          <h2 className="mt-5 font-display text-lg font-semibold text-slate-900 dark:text-white">
            {classScopedBooks.length === 0
              ? isNe
                ? 'यस कक्षामा अहिलेसम्म PDF किताब लोड गरिएको छैन'
                : 'No PDF textbooks loaded for this class yet'
              : isNe
                ? 'खोजिएको किताब भेटिएन'
                : 'No textbooks match your search'}
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-slate-600 dark:text-slate-400">
            {classScopedBooks.length === 0
              ? isParentView
                ? isNe
                  ? 'माथिको "नेपाल सरकार कक्षा १–१० किताब डाउनलोड" बाट सिधै आधिकारिक PDF किताब लोड गर्नुहोस् वा तलको बटनबाट आफ्नै PDF अपलोड गर्नुहोस्।'
                  : 'Download official Nepal Government Class 1–10 PDFs right above, or upload your own PDF textbook below.'
                : isNe
                  ? 'कृपया अभिभावक मोडबाट यस कक्षाका PDF किताबहरू थप्नुहोस्।'
                  : 'Ask your Parent to load PDF textbooks from Parent Mode.'
              : isNe
                ? 'खोज खाली गरेर वा सबै विषय छानेर हेर्नुहोस्।'
                : 'Try clearing your search or switching to All Subjects.'}
          </p>
          {isParentView && classScopedBooks.length === 0 && (
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setUploadOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
              >
                <FileUp className="h-4 w-4" />
                {isNe ? 'PDF किताब अपलोड गर्नुहोस्' : 'Add PDF Textbook'}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-nowrap gap-4 overflow-x-auto pb-3 snap-x snap-mandatory">
          {filteredBooks.map((book, bookIdx) => {
            const subj = subjects.find((s) => s.id === book.subjectId);
            const style = getSubjectStyle(book.coverColor || subj?.colorKey || 'blue');
            const progress = readingProgress.find((p) => p.bookId === book.id);
            const chapters = chaptersByBook[book.id] || [];
            const lastPage = progress?.lastPage || 1;
            const pct =
              book.totalPages > 0 ? Math.min(100, Math.round((lastPage / book.totalPages) * 100)) : 0;
            const isOfflineReady = cachedIds.has(book.id);
            const isFocused = focusedId === book.id;
            const combinedName = `${book.subjectName} ${book.title}`.toLowerCase();
            const cardCover = /urdu|اردو|qaida|quran|amma/.test(combinedName)
              ? APP_IMAGES.urduQuranCover
              : /math|गणित|algebra|geometry/.test(combinedName)
                ? APP_IMAGES.mathTablesCover
                : /science|विज्ञान|physics|biology/.test(combinedName)
                  ? APP_IMAGES.scienceBookCover
                  : /nepali|नेपाली/.test(combinedName) || /[\u0900-\u097F]/.test(book.title)
                    ? APP_IMAGES.nepaliBookCover
                    : APP_IMAGES.englishBookCover;

            return (
              <div
                key={book.id}
                ref={registerItemRef(book.id)}
                tabIndex={0}
                onKeyDown={(e) => handleKeyDown(e, book.id)}
                onClick={() => savePosition(book.id)}
                className={`group flex w-[min(310px,calc(100vw-2.25rem))] shrink-0 snap-start flex-col overflow-hidden rounded-xl border bg-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:bg-slate-900 ${
                  isFocused
                    ? 'border-blue-600 ring-2 ring-blue-600/25 dark:border-blue-500'
                    : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
                }`}
              >
                <div className="relative h-36 w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                  <img
                    src={book.coverImageDataUrl || cardCover}
                    alt={book.title}
                    className={`h-full w-full object-cover ${book.coverImageDataUrl ? 'object-top' : 'object-center'} transition-transform duration-300 group-hover:scale-105`}
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/40 to-transparent px-4 pb-3 pt-8 text-white">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-mono-num text-[11px] font-medium text-white/90 truncate">
                        Book {bookIdx + 1} · {book.subjectName} · {normalizeClassLabelForUi(book.classLevel)}
                      </p>
                      {book.hasExtractedText && (
                        <span className="shrink-0 rounded bg-emerald-500/90 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          Smart Book
                        </span>
                      )}
                    </div>
                    <h3 className="font-display text-base font-bold leading-snug truncate">
                      {book.title}
                    </h3>
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <span>AY {book.academicYear}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{book.totalPages} pages</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{chapters.length} chapters</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatBytes(book.fileSizeBytes)}</span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                    {book.indexStatus === 'indexed' && (
                      <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Indexed Offline ({book.chunkCount || 0} passages)
                      </span>
                    )}
                    {book.indexStatus === 'failed' && (
                      <span className="inline-flex items-center gap-1.5 font-medium text-rose-600 dark:text-rose-400">
                        <AlertCircle className="h-3.5 w-3.5" />
                        Needs re-index
                      </span>
                    )}
                    {isOfflineReady && (
                      <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                        <HardDrive className="h-3 w-3" />
                        Saved on PC
                      </span>
                    )}
                  </div>

                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                      <span>{progress ? `Last read: Page ${lastPage}` : 'Not started yet'}</span>
                      <span className="font-mono-num">{pct}%</span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full ${style.barColor} transition-all`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        savePosition(book.id);
                        handleOpenBook(book);
                      }}
                      className="flex-1 min-h-[40px] rounded-lg bg-blue-700 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-800 whitespace-nowrap"
                    >
                      {progress && lastPage > 1 ? `Continue (P.${lastPage})` : 'Open Textbook'}
                    </button>

                    {isParentView && (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setChapterModalBook(book);
                          }}
                          title="Manage Chapters"
                          className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          <Layers className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingBook(book);
                          }}
                          title="Edit Book Details"
                          className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === book.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            setPendingDeleteBook(book);
                          }}
                          title="Delete Book"
                          className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50 dark:border-slate-700 dark:text-rose-400 dark:hover:bg-rose-950/50"
                        >
                          {deletingId === book.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {/* Add Book Card right at the end of the horizontal shelf */}
          <button
            type="button"
            onClick={() =>
              isParentView
                ? setUploadOpen(true)
                : requestParentUnlock('Add PDF Textbook', () => setUploadOpen(true))
            }
            className="flex w-[260px] shrink-0 snap-start flex-col items-center justify-center rounded-xl border-2 border-dashed border-blue-400 bg-blue-50/50 p-6 text-center transition-colors hover:border-blue-700 hover:bg-blue-50 dark:border-blue-700 dark:bg-blue-950/30"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-700 text-white">
              <Plus className="h-6 w-6" />
            </div>
            <p className="mt-3 font-display text-base font-bold text-slate-900 dark:text-white">
              Add Book
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Upload Nepali, English, Math, Science, or Urdu PDF
            </p>
          </button>
        </div>
      )}

      {/* Horizontal Urdu & Quranic Books Row (Alif Ba, Noorani Qaida, Amma Para) */}
      {onOpenUrduSection && (
        <section className="space-y-3 border-t border-slate-200 pt-6 dark:border-slate-800">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              اردو · ألف با · نورانی قاعدہ · عمّ پارہ (100% Offline)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Built-in offline Urdu Alphabet, Noorani Qaida, and Amma Para Quranic Ayat with Offline Voice
            </p>
          </div>
          <div className="flex flex-nowrap gap-4 overflow-x-auto pb-2 snap-x">
            {(
              [
                {
                  tab: 'alif-ba' as const,
                  ur: 'ألف با (حروفِ تہجی)',
                  en: 'Alif Ba — 38 Letters',
                  desc: 'Urdu & Arabic Alphabet with Makhraj & Offline Voice',
                  img: APP_IMAGES.urduQaidaCover,
                },
                {
                  tab: 'noorani-qaida' as const,
                  ur: 'نورانی قاعدہ',
                  en: 'Noorani Qaida — 9 Lessons',
                  desc: 'Mufradat, Harakaat, Tanween, Tajweed & Daily Duas',
                  img: APP_IMAGES.urduQaidaCover,
                },
                {
                  tab: 'amma-para' as const,
                  ur: 'عمّ پارہ (پارہ ۳۰)',
                  en: 'अम्मा पारा (३०औँ पारा · ३७ सूरह)',
                  desc: 'सम्पूर्ण ३७ सूरह (७८–११४) · ५६४ आयत · प्रामाणिक अरबी र नेपाली अनुवाद (१००% Offline)',
                  img: APP_IMAGES.urduQuranCover,
                },
              ] as const
            ).map((card) => (
              <button
                key={card.tab}
                type="button"
                onClick={() => onOpenUrduSection(card.tab)}
                className="group w-[290px] shrink-0 snap-start overflow-hidden rounded-xl border border-emerald-200 bg-white text-left transition-colors hover:border-emerald-600 dark:border-emerald-900/60 dark:bg-slate-900"
              >
                <div className="h-32 w-full overflow-hidden bg-emerald-50 dark:bg-slate-800">
                  <img
                    src={card.img}
                    alt={card.en}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="p-4">
                  <p dir="rtl" className="font-display text-xl font-bold text-emerald-700 dark:text-emerald-400 text-right">
                    {card.ur}
                  </p>
                  <p className="mt-1 font-display text-sm font-bold text-slate-900 dark:text-white">
                    {card.en}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{card.desc}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {uploadOpen && user && (
        <UploadBookModal
          subjects={subjects}
          ownerId={user.uid}
          defaultClass={normalizeClassLabelForUi(activeClassroom?.name || activeStudent?.classLevel, 1)}
          defaultYear={activeClassroom?.academicYear || activeStudent?.academicYear || '2083 BS (2026-2027)'}
          onClose={() => setUploadOpen(false)}
          onDone={async () => {
            setUploadOpen(false);
            await refreshAllData();
            const ids = await listCachedPdfIds();
            setCachedIds(new Set(ids));
            showToast('PDF textbook saved locally and indexed for offline study!');
          }}
        />
      )}

      {editingBook && (
        <EditBookModal
          book={editingBook}
          subjects={subjects}
          onClose={() => setEditingBook(null)}
          onSaved={async () => {
            setEditingBook(null);
            await refreshAllData();
            showToast('Textbook details updated.');
          }}
        />
      )}

      {chapterModalBook && (
        <ManageChaptersModal
          book={chapterModalBook}
          chapters={chaptersByBook[chapterModalBook.id] || []}
          onAdd={addManualChapter}
          onDelete={deleteChapter}
          onClose={() => setChapterModalBook(null)}
        />
      )}

      {createTextOpen && user && (
        <CreateTextBookModal
          subjects={subjects}
          ownerId={user.uid}
          defaultClass={normalizeClassLabelForUi(activeClassroom?.name || activeStudent?.classLevel, 1)}
          defaultYear={activeClassroom?.academicYear || activeStudent?.academicYear || '2083 BS (2026-2027)'}
          onClose={() => setCreateTextOpen(false)}
          onDone={async () => {
            setCreateTextOpen(false);
            await refreshAllData();
            const ids = await listCachedPdfIds();
            setCachedIds(new Set(ids));
            showToast('Digital textbook created as a local PDF and indexed offline!');
          }}
        />
      )}

      {subjectModalOpen && (
        <AddSubjectModal
          onAdd={addSubject}
          onClose={() => setSubjectModalOpen(false)}
          onSaved={() => {
            setSubjectModalOpen(false);
            showToast('New subject added.');
          }}
        />
      )}

      {pendingDeleteBook && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm">
          <div className="animate-fade-slide w-full max-w-md rounded-2xl border border-rose-200 bg-white p-6 shadow-2xl dark:border-rose-900 dark:bg-slate-900">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                <Trash2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Confirm Textbook Removal
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  Are you sure you want to permanently remove{' '}
                  <span className="font-bold text-slate-900 dark:text-white">
                    “{pendingDeleteBook.title}”
                  </span>{' '}
                  and its local PDF copy from this device?
                </p>
              </div>
            </div>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={deletingId === pendingDeleteBook.id}
                onClick={() => setPendingDeleteBook(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingId === pendingDeleteBook.id}
                onClick={() => void handleDeleteBook(pendingDeleteBook)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {deletingId === pendingDeleteBook.id && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Yes, Remove Book
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ---------------- Upload PDF Book Modal ----------------

const UploadBookModal: React.FC<{
  subjects: Subject[];
  ownerId: string;
  defaultClass: string;
  defaultYear: string;
  onClose: () => void;
  onDone: () => Promise<void>;
}> = ({ subjects, ownerId, defaultClass, defaultYear, onClose, onDone }) => {
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || '');
  const [classLevel, setClassLevel] = useState(defaultClass);
  const [academicYear, setAcademicYear] = useState(defaultYear);
  const [author, setAuthor] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [enableLocalOcr, setEnableLocalOcr] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState<PdfProcessProgress | null>(null);
  const [uploadConfig, setUploadConfig] = useState<LocalPdfUploadConfig | null>(null);
  const [resumeSession, setResumeSession] = useState<{ uploadId: string; bookId: string } | null>(
    null
  );

  useEffect(() => {
    void getLocalPdfUploadConfig().then(setUploadConfig);
  }, []);

  const maxAllowedBytes = uploadConfig?.maxPdfBytes || MAX_PDF_BYTES;
  const maxAllowedMb = uploadConfig?.maxPdfMb || Math.round(MAX_PDF_BYTES / (1024 * 1024));

  const isDirty = Boolean(
    !processing &&
      (title.trim() || author.trim() || file || classLevel !== defaultClass || academicYear !== defaultYear)
  );

  const { confirmOpen, requestCancel, confirmYes, cancelNo } = useUnsavedCancelGuard({
    isDirty,
    onDiscard: onClose,
    active: !processing,
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    setError(null);
    setResumeSession(null);
    if (!f) {
      setFile(null);
      return;
    }
    if (f.type !== 'application/pdf' && !f.name.toLowerCase().endsWith('.pdf')) {
      setError('Only PDF textbook files (.pdf) are supported.');
      setFile(null);
      return;
    }
    if (f.size > maxAllowedBytes) {
      setError(
        `File size (${formatBytes(f.size)}) exceeds the configured ${maxAllowedMb} MB local server limit.`
      );
      setFile(null);
      return;
    }
    setFile(f);
    if (!title.trim()) {
      setTitle(f.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').slice(0, 150));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a PDF textbook file.');
      return;
    }
    const chosenSubject = subjects.find((s) => s.id === subjectId) || subjects[0];
    if (!chosenSubject) {
      setError('Please create a subject first.');
      return;
    }

    setProcessing(true);
    setError(null);

    try {
      await processAndIndexBookOffline({
        file,
        title: title.trim() || file.name,
        subjectId: chosenSubject.id,
        subjectName: chosenSubject.name,
        classLevel,
        academicYear,
        author,
        coverColor: chosenSubject.colorKey,
        ownerId,
        enableLocalOcr,
        resumeUploadId: resumeSession?.uploadId,
        existingBookId: resumeSession?.bookId,
        onUploadSession: (sess) => setResumeSession(sess),
        onProgress: (p) => setProgress(p),
      });
      setResumeSession(null);
      await onDone();
    } catch (err) {
      if (err instanceof ResumableUploadError) {
        setResumeSession((prev) => ({
          uploadId: err.uploadId,
          bookId: prev?.bookId || '',
        }));
      }
      setError(err instanceof Error ? err.message : 'Failed to process PDF textbook.');
      setProcessing(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]">
        <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Add School Textbook (PDF — Offline)
            </h2>
            <button
              type="button"
              disabled={processing}
              onClick={requestCancel}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-40 dark:hover:bg-slate-800"
              aria-label="Close modal"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Select PDF Textbook from Computer
              </label>
              <input
                type="file"
                accept="application/pdf,.pdf"
                disabled={processing}
                onChange={handleFileChange}
                className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 file:mr-3 file:rounded-md file:border-0 file:bg-blue-700 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-blue-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              />
              {file && (
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {file.name} · {formatBytes(file.size)}
                  {file.size >= 48 * 1024 * 1024 ? ' · 4 MB Chunked Stream Mode' : ''}
                </p>
              )}
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                Supports large PDFs up to <span className="font-semibold">{maxAllowedMb} MB</span> (chunked streaming, zero compression)
                {uploadConfig?.freeDiskBytes
                  ? ` · Free Disk: ${formatBytes(uploadConfig.freeDiskBytes)}`
                  : ''}
              </p>
              {resumeSession?.uploadId && !processing && (
                <p className="mt-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                  Previous upload paused safely — click Add Textbook again to Resume from the last uploaded chunk.
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Book Title
                </label>
                <input
                  type="text"
                  required
                  maxLength={155}
                  disabled={processing}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="जस्तै: विज्ञान तथा प्रविधि — कक्षा ६"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Subject
                </label>
                <select
                  value={subjectId}
                  disabled={processing}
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
                  required
                  maxLength={38}
                  disabled={processing}
                  value={classLevel}
                  onChange={(e) => setClassLevel(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Academic Year
                </label>
                <input
                  type="text"
                  required
                  maxLength={28}
                  disabled={processing}
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Publisher / Author (Optional)
                </label>
                <input
                  type="text"
                  maxLength={115}
                  disabled={processing}
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder="CDC Nepal / NCERT"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
              <input
                type="checkbox"
                checked={enableLocalOcr}
                disabled={processing}
                onChange={(e) => setEnableLocalOcr(e.target.checked)}
              />
              Attempt local OCR on scanned pages without text layer (slower)
            </label>

            {progress && (
              <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-3.5 dark:border-blue-800 dark:bg-blue-950/40">
                <div className="flex items-center justify-between text-xs font-medium text-blue-900 dark:text-blue-200">
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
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
              <p className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
                {error}
              </p>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={processing}
                onClick={requestCancel}
                className="min-h-[40px] rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={processing || !file}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
              >
                {processing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Indexing Offline...
                  </>
                ) : (
                  'Save & Index Offline'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

      <CancelConfirmDialog open={confirmOpen} onConfirmYes={confirmYes} onCancelNo={cancelNo} />
    </>
  );
};

// ---------------- Edit Book Modal ----------------

const EditBookModal: React.FC<{
  book: Book;
  subjects: Subject[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}> = ({ book, subjects, onClose, onSaved }) => {
  const [title, setTitle] = useState(book.title);
  const [subjectId, setSubjectId] = useState(book.subjectId);
  const [classLevel, setClassLevel] = useState(book.classLevel);
  const [academicYear, setAcademicYear] = useState(book.academicYear);
  const [author, setAuthor] = useState(book.author || '');
  const [saving, setSaving] = useState(false);

  const isDirty =
    title !== book.title ||
    subjectId !== book.subjectId ||
    classLevel !== book.classLevel ||
    academicYear !== book.academicYear ||
    author !== (book.author || '');

  const { confirmOpen, requestCancel, confirmYes, cancelNo } = useUnsavedCancelGuard({
    isDirty,
    onDiscard: onClose,
    active: !saving,
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const subj = subjects.find((s) => s.id === subjectId);
    setSaving(true);
    try {
      const updated: Book = {
        ...book,
        title: title.trim().slice(0, 155),
        subjectId,
        subjectName: (subj?.name || book.subjectName).slice(0, 75),
        coverColor: subj?.colorKey || book.coverColor || 'blue',
        classLevel: classLevel.trim().slice(0, 38),
        academicYear: academicYear.trim().slice(0, 28),
        author: author.trim().slice(0, 115),
        updatedAt: Date.now(),
      };
      await dbPut('books', updated);
      await onSaved();
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Edit Textbook Details
            </h2>
            <button
              type="button"
              onClick={requestCancel}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <form onSubmit={(e) => void handleSave(e)} className="mt-4 space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Subject
              </label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Class
                </label>
                <input
                  type="text"
                  required
                  value={classLevel}
                  onChange={(e) => setClassLevel(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Academic Year
                </label>
                <input
                  type="text"
                  required
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Publisher / Author
              </label>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={requestCancel}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      </div>
      <CancelConfirmDialog open={confirmOpen} onConfirmYes={confirmYes} onCancelNo={cancelNo} />
    </>
  );
};

// ---------------- Manage Chapters Modal ----------------

const ManageChaptersModal: React.FC<{
  book: Book;
  chapters: Chapter[];
  onAdd: (params: { bookId: string; title: string; startPage: number; endPage: number }) => Promise<Chapter>;
  onDelete: (chapterId: string, bookId: string) => Promise<void>;
  onClose: () => void;
}> = ({ book, chapters, onAdd, onDelete, onClose }) => {
  const [title, setTitle] = useState('');
  const [startPage, setStartPage] = useState(1);
  const [endPage, setEndPage] = useState(Math.max(1, book.totalPages));
  const [saving, setSaving] = useState(false);

  const isDirty = title.trim().length > 0;
  const { confirmOpen, requestCancel, confirmYes, cancelNo } = useUnsavedCancelGuard({
    isDirty,
    onDiscard: onClose,
  });

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      await onAdd({
        bookId: book.id,
        title: title.trim(),
        startPage: Math.max(1, Math.min(book.totalPages || 3000, startPage)),
        endPage: Math.max(startPage, Math.min(book.totalPages || 3000, endPage)),
      });
      setTitle('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]">
        <div className="flex max-h-[85vh] w-full max-w-xl flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Chapters — {book.title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Total pages: {book.totalPages}
              </p>
            </div>
            <button
              type="button"
              onClick={requestCancel}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={(e) => void handleAdd(e)} className="mt-4 grid grid-cols-12 gap-2.5">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="New chapter title..."
              className="col-span-6 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              type="number"
              min={1}
              max={Math.max(1, book.totalPages)}
              value={startPage}
              onChange={(e) => setStartPage(Number(e.target.value))}
              className="col-span-2 rounded-lg border border-slate-200 bg-white px-2 py-2 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              placeholder="Start"
              aria-label="Start page"
            />
            <input
              type="number"
              min={1}
              max={Math.max(1, book.totalPages)}
              value={endPage}
              onChange={(e) => setEndPage(Number(e.target.value))}
              className="col-span-2 rounded-lg border border-slate-200 bg-white px-2 py-2 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              placeholder="End"
              aria-label="End page"
            />
            <button
              type="submit"
              disabled={saving}
              className="col-span-2 inline-flex items-center justify-center rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800"
            >
              <Plus className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-4 flex-1 space-y-2 overflow-y-auto pr-1">
            {chapters.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">No chapters listed yet.</p>
            ) : (
              chapters.map((ch) => (
                <div
                  key={ch.id}
                  className="flex items-center justify-between rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm dark:border-slate-800"
                >
                  <div className="min-w-0 pr-3">
                    <p className="font-semibold text-slate-900 dark:text-white truncate">
                      {ch.chapterNumber}. {ch.title}
                    </p>
                    <p className="font-mono-num text-xs text-slate-500">
                      Pages {ch.startPage}–{ch.endPage}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onDelete(ch.id, book.id)}
                    className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                    aria-label="Delete chapter"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
      <CancelConfirmDialog open={confirmOpen} onConfirmYes={confirmYes} onCancelNo={cancelNo} />
    </>
  );
};

// ---------------- Add Subject Modal ----------------

const AddSubjectModal: React.FC<{
  onAdd: (params: { name: string; iconKey: string; colorKey: string; description?: string }) => Promise<Subject>;
  onClose: () => void;
  onSaved: () => void;
}> = ({ onAdd, onClose, onSaved }) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [colorKey, setColorKey] = useState('blue');
  const [iconKey, setIconKey] = useState('book-open');
  const [saving, setSaving] = useState(false);

  const isDirty = Boolean(name.trim() || description.trim());
  const { confirmOpen, requestCancel, confirmYes, cancelNo } = useUnsavedCancelGuard({
    isDirty,
    onDiscard: onClose,
    active: !saving,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await onAdd({ name, iconKey, colorKey, description });
      onSaved();
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Add School Subject
            </h2>
            <button
              type="button"
              onClick={requestCancel}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Subject Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Computer Science"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Short Description
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Topics covered in this subject..."
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Color Theme
                </label>
                <select
                  value={colorKey}
                  onChange={(e) => setColorKey(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="blue">Blue</option>
                  <option value="emerald">Emerald</option>
                  <option value="indigo">Indigo</option>
                  <option value="amber">Amber</option>
                  <option value="rose">Rose</option>
                  <option value="slate">Slate</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Icon
                </label>
                <select
                  value={iconKey}
                  onChange={(e) => setIconKey(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="book-open">Book</option>
                  <option value="languages">Languages</option>
                  <option value="calculator">Calculator</option>
                  <option value="globe">Globe</option>
                  <option value="flask">Science Flask</option>
                  <option value="folder-kanban">General</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={requestCancel}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800"
              >
                {saving ? 'Adding...' : 'Add Subject'}
              </button>
            </div>
          </form>
        </div>
      </div>
      <CancelConfirmDialog open={confirmOpen} onConfirmYes={confirmYes} onCancelNo={cancelNo} />
    </>
  );
};

// ---------------- Create Digital Text Book Modal (Auto-builds Local PDF) ----------------

const CreateTextBookModal: React.FC<{
  subjects: Subject[];
  ownerId: string;
  defaultClass: string;
  defaultYear: string;
  onClose: () => void;
  onDone: () => Promise<void>;
}> = ({ subjects, ownerId, defaultClass, defaultYear, onClose, onDone }) => {
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || '');
  const [classLevel, setClassLevel] = useState(defaultClass);
  const [academicYear, setAcademicYear] = useState(defaultYear);
  const [chapterTitle, setChapterTitle] = useState('Chapter 1: Introduction');
  const [chapterBody, setChapterBody] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isDirty = Boolean(title.trim() || chapterBody.trim());
  const { confirmOpen, requestCancel, confirmYes, cancelNo } = useUnsavedCancelGuard({
    isDirty,
    onDiscard: onClose,
    active: !saving,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !chapterBody.trim()) {
      setError('Please enter both a book title and chapter notes.');
      return;
    }
    const chosenSubject = subjects.find((s) => s.id === subjectId) || subjects[0];
    if (!chosenSubject) return;

    setSaving(true);
    setError(null);
    try {
      await createDigitalTextBookOffline({
        title: title.trim(),
        subjectId: chosenSubject.id,
        subjectName: chosenSubject.name,
        classLevel,
        academicYear,
        coverColor: chosenSubject.colorKey,
        ownerId,
        chaptersInput: [
          {
            title: chapterTitle.trim() || 'Chapter 1',
            content: chapterBody.trim(),
          },
        ],
      });
      await onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create digital textbook.');
      setSaving(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]">
        <div className="flex max-h-[90vh] w-full max-w-xl flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Create Digital Textbook (No PDF Needed)
            </h2>
            <button
              type="button"
              onClick={requestCancel}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Type or paste textbook notes below. It will automatically compile into a real local PDF and index for Class 1 Teacher, Q&amp;A, and Exams.
          </p>

          <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 flex-1 space-y-3.5 overflow-y-auto pr-1">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Textbook Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Computer Science Basics"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Subject
                </label>
                <select
                  value={subjectId}
                  onChange={(e) => setSubjectId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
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
                  Class
                </label>
                <input
                  type="text"
                  required
                  value={classLevel}
                  onChange={(e) => setClassLevel(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Academic Year
                </label>
                <input
                  type="text"
                  required
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                First Chapter Heading
              </label>
              <input
                type="text"
                required
                value={chapterTitle}
                onChange={(e) => setChapterTitle(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Chapter Content / Textbook Notes *
              </label>
              <textarea
                rows={7}
                required
                value={chapterBody}
                onChange={(e) => setChapterBody(e.target.value)}
                placeholder="Paste or type your textbook chapter content here (supports English and Nepali / नेपाली)..."
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            {error && (
              <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={requestCancel}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
              >
                {saving ? 'Building Local PDF...' : 'Create & Index Offline'}
              </button>
            </div>
          </form>
        </div>
      </div>
      <CancelConfirmDialog open={confirmOpen} onConfirmYes={confirmYes} onCancelNo={cancelNo} />
    </>
  );
};
