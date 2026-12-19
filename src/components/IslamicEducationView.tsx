import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Bookmark,
  CheckCircle2,
  Clock,
  Download,
  FolderDown,
  Globe,
  HardDrive,
  History,
  Layers,
  Pause,
  Play,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  StickyNote,
  WifiOff,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import {
  BOOK_LANGUAGE_OPTIONS,
  ISLAMIC_CLASS_NUMBERS,
  ISLAMIC_EDUCATION_CATEGORIES,
  formatBytesReadable,
} from '../lib/islamicEducationCatalog';
import {
  enqueueBooksForDownload,
  getBookOfflineStatus,
  getEducationDownloadSnapshot,
  pauseBookDownload,
  refreshUnifiedCatalog,
  resumeBookDownload,
  subscribeEducationDownloadHub,
  type EducationDownloadHubSnapshot,
} from '../lib/educationDownloadManager';
import {
  loadIslamicLearningState,
  saveIslamicLearningState,
  subscribeEducationOfflineStorage,
} from '../lib/educationOfflineStore';
import { EducationOfflineReader } from './EducationOfflineReader';
import type { EducationCatalogBook, IslamicLearningState } from '../types/islamicEducation';

export const IslamicEducationView: React.FC = () => {
  const { setActiveView, preferredLanguage } = useSchool();
  const isNe = preferredLanguage === 'ne';
  const isUr = preferredLanguage === 'ur';
  const tr = (ne: string, en: string, ur: string) => (isUr ? ur : isNe ? ne : en);
  const [hub, setHub] = useState<EducationDownloadHubSnapshot>(() => getEducationDownloadSnapshot());
  const [islamicState, setIslamicState] = useState<IslamicLearningState | null>(null);

  // Navigation Hierarchy: Class (1..10 or All) -> Subject (18 Categories) -> Book -> Chapter -> Reader
  const [selectedClass, setSelectedClass] = useState<number | 'all'>('all');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [languageFilter, setLanguageFilter] = useState<string>('all');
  const [offlineOnly, setOfflineOnly] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeReaderBook, setActiveReaderBook] = useState<EducationCatalogBook | null>(null);
  const [showStudyDrawer, setShowStudyDrawer] = useState<boolean>(false);

  useEffect(() => {
    const unsubHub = subscribeEducationDownloadHub(() => {
      setHub(getEducationDownloadSnapshot());
    });
    const unsubStore = subscribeEducationOfflineStorage(() => {
      void loadIslamicLearningState().then(setIslamicState);
    });
    void loadIslamicLearningState().then((st) => {
      setIslamicState(st);
    });
    return () => {
      unsubHub();
      unsubStore();
    };
  }, []);

  const islamicBooks = useMemo(
    () => hub.catalog.filter((b) => b.module === 'islamic' && b.published),
    [hub.catalog]
  );

  const downloadableIslamicBooks = useMemo(
    () =>
      islamicBooks.filter(
        (b) => b.hasDownloadableFile && (b.fileSizeBytes > 0 || b.sourceOrigin === 'verified-bundle')
      ),
    [islamicBooks]
  );

  const offlineIslamicBooks = useMemo(
    () => islamicBooks.filter((b) => Boolean(hub.downloadedById[b.id])),
    [islamicBooks, hub.downloadedById]
  );

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return islamicBooks.filter((book) => {
      if (selectedClass !== 'all' && book.classNumber !== selectedClass) return false;
      if (selectedCategoryId !== 'all' && book.subjectId !== selectedCategoryId) return false;
      if (
        languageFilter !== 'all' &&
        book.language !== languageFilter &&
        !(book.languages || []).includes(languageFilter as never)
      ) {
        return false;
      }
      if (offlineOnly && !hub.downloadedById[book.id]) return false;
      if (q) {
        const hay = `${book.title} ${book.titleSecondary || ''} ${book.subjectName} ${book.author} ${book.publisher}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [islamicBooks, selectedClass, selectedCategoryId, languageFilter, offlineOnly, searchQuery, hub.downloadedById]);

  const categoryBookCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const book of islamicBooks) {
      if (selectedClass !== 'all' && book.classNumber !== selectedClass) continue;
      counts[book.subjectId] = (counts[book.subjectId] || 0) + 1;
    }
    return counts;
  }, [islamicBooks, selectedClass]);

  const classBookCounts = useMemo(() => {
    const counts: Record<number, number> = {};
    for (const book of islamicBooks) {
      counts[book.classNumber] = (counts[book.classNumber] || 0) + 1;
    }
    return counts;
  }, [islamicBooks]);

  const handleSelectClass = (cls: number | 'all') => {
    setSelectedClass(cls);
    if (cls !== 'all' && islamicState) {
      void saveIslamicLearningState({ ...islamicState, selectedClass: cls });
    }
  };

  const handleOpenBuiltInView = (view: 'quran-nepali' | 'amma-para' | 'urdu-qaida' | 'arabi-hindi-kosh') => {
    setActiveReaderBook(null);
    setActiveView(view);
  };

  if (activeReaderBook) {
    return (
      <div className="space-y-4">
        <EducationOfflineReader
          book={activeReaderBook}
          isOfflineAvailable={Boolean(hub.downloadedById[activeReaderBook.id])}
          onClose={() => setActiveReaderBook(null)}
          onOpenBuiltInView={handleOpenBuiltInView}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Independent Module Hero Banner */}
      <div className="rounded-2xl bg-gradient-to-br from-emerald-900 via-teal-900 to-slate-900 text-white p-5 sm:p-6 shadow-md border border-emerald-700/40">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-emerald-200 bg-white/10 px-3 py-1 rounded-lg">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
              {tr(
                'स्वतन्त्र मोड्युल · विद्यालय शिक्षाबाट अलग',
                'Independent Module · Separate from School Education',
                'آزاد ماڈیول · اسکول کی تعلیم سے الگ'
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex flex-wrap items-baseline gap-3">
              <span>{tr('इस्लामिक शिक्षा', 'ISLAMIC EDUCATION', 'اسلامی تعلیم')}</span>
              <span
                dir="rtl"
                className="text-xl sm:text-2xl font-bold text-amber-300"
                style={{ fontFamily: "'Amiri', 'Noto Naskh Arabic', serif" }}
              >
                {tr('تعلیمِ اسلام', 'تعلیمِ اسلام · इस्लामिक शिक्षा', 'تعلیمِ اسلام · کلاس ۱ تا ۱۰')}
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100/90 max-w-2xl">
              {tr(
                'इस्लामिक कक्षा १ देखि १० सम्म सबै १८ विषयका प्रमाणित किताबहरू — अरबी, उर्दू (RTL), नेपाली र अंग्रेजी अनुवाद सहित १००% अफलाइन र अनलाइन अध्ययन।',
                'Islamic Class 1 to 10 structured library across all 18 Islamic categories with full Arabic & Urdu RTL support, Nepali/Hindi/English translations, independent progress, bookmarks, notes, and 100% direct offline downloads.',
                'اسلامی کلاس ۱ سے ۱۰ تک تمام ۱۸ مضامین کی مستند کتابیں — عربی، اردو (کتابی انداز میں)، نیپالی اور انگریزی ترجمہ کے ساتھ ۱۰۰٪ آف لائن مطالعہ۔'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => enqueueBooksForDownload(downloadableIslamicBooks)}
              disabled={downloadableIslamicBooks.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 text-xs font-extrabold shadow-sm transition"
            >
              <FolderDown className="w-4 h-4" />
              {tr(
                `सबै इस्लामिक किताब डाउनलोड (${downloadableIslamicBooks.length})`,
                `Download All Islamic Books (${downloadableIslamicBooks.length})`,
                `تمام اسلامی کتابیں ڈاؤن لوڈ کریں (${downloadableIslamicBooks.length})`
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveView('download-center')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition"
            >
              <HardDrive className="w-4 h-4" />
              {tr('डाउनलोड र स्टोरेज सेन्टर', 'Download & Storage Center', 'ڈاؤن لوڈ اور اسٹوریج مرکز')}
            </button>
            <button
              type="button"
              onClick={() => setShowStudyDrawer((s) => !s)}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-700/70 hover:bg-emerald-600 text-white text-xs font-bold transition"
            >
              <History className="w-4 h-4" />
              {tr('मेरो इस्लामिक प्रगति', 'My Islamic Progress', 'میری اسلامی پیش رفت')}
            </button>
          </div>
        </div>

        {/* Independent Islamic KPI Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-4 border-t border-white/15">
          <div className="bg-white/10 rounded-xl p-3">
            <p className="text-[11px] text-emerald-200 font-semibold">
              {tr('इस्लामिक कक्षा', 'Islamic Classes', 'اسلامی کلاسز')}
            </p>
            <p className="text-lg font-extrabold">{tr('कक्षा १ – १०', 'Class 1 – 10', 'کلاس ۱ – ۱۰')}</p>
          </div>
          <div className="bg-white/10 rounded-xl p-3">
            <p className="text-[11px] text-emerald-200 font-semibold">
              {tr('इस्लामिक विषयहरू', 'Islamic Categories', 'اسلامی مضامین')}
            </p>
            <p className="text-lg font-extrabold">
              {ISLAMIC_EDUCATION_CATEGORIES.length} {tr('विषय', 'Subjects', 'مضامین')}
            </p>
          </div>
          <div className="bg-white/10 rounded-xl p-3">
            <p className="text-[11px] text-emerald-200 font-semibold">
              {tr('उपलब्ध किताबहरू', 'Available Offline', 'آف لائن دستیاب')}
            </p>
            <p className="text-lg font-extrabold">
              {downloadableIslamicBooks.length} {tr('किताब तयार', 'Books Ready', 'کتابیں تیار')}
            </p>
          </div>
          <div className="bg-white/10 rounded-xl p-3">
            <p className="text-[11px] text-emerald-200 font-semibold">
              {tr('बुकमार्क र नोट', 'Bookmarks & Notes', 'بک مارکس اور نوٹس')}
            </p>
            <p className="text-lg font-extrabold">
              {islamicState?.bookmarks.length || 0} {tr('बुकमार्क', 'BM', 'بک مارک')} ·{' '}
              {islamicState?.notes.length || 0} {tr('नोट', 'Notes', 'نوٹس')}
            </p>
          </div>
        </div>
      </div>

      {/* Independent Islamic Study Progress & Bookmarks Panel */}
      {showStudyDrawer && islamicState && (
        <div className="bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              Recent Islamic Reading ({islamicState.recentHistory.length})
            </h3>
            {islamicState.recentHistory.length === 0 ? (
              <p className="text-xs text-slate-500">Open any Islamic book to start tracking your independent learning history.</p>
            ) : (
              islamicState.recentHistory.slice(0, 5).map((h) => (
                <div key={h.bookId} className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs flex items-center justify-between gap-2">
                  <span className="font-semibold truncate">{h.title}</span>
                  <span className="text-[10px] text-slate-500 shrink-0">Class {h.classNumber}</span>
                </div>
              ))
            )}
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
              <Bookmark className="w-3.5 h-3.5" />
              Saved Islamic Bookmarks ({islamicState.bookmarks.length})
            </h3>
            {islamicState.bookmarks.length === 0 ? (
              <p className="text-xs text-slate-500">No bookmarks yet. Bookmarks stay completely separate from School Education.</p>
            ) : (
              islamicState.bookmarks.slice(0, 5).map((bm) => (
                <div key={bm.id} className="p-2 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 text-xs font-semibold text-amber-900 dark:text-amber-200 truncate">
                  {bm.label}
                </div>
              ))
            )}
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-sky-700 dark:text-sky-400 flex items-center gap-1.5">
              <StickyNote className="w-3.5 h-3.5" />
              Notes &amp; Offline Quiz Results
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Notes saved: <strong>{islamicState.notes.length}</strong> · Quizzes completed:{' '}
              <strong>{islamicState.quizResults.length}</strong>
            </p>
            {islamicState.quizResults.slice(0, 3).map((q) => (
              <div key={q.id} className="p-2 rounded-xl bg-sky-50 dark:bg-sky-950/30 text-xs flex justify-between">
                <span className="truncate">{q.chapterId}</span>
                <span className="font-bold text-emerald-700 dark:text-emerald-300">
                  {q.score}/{q.total}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Launch Verified Core Islamic Books */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => setActiveView('quran-nepali')}
          className="text-left p-4 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/50 dark:to-teal-950/40 border border-emerald-200 dark:border-emerald-800 hover:shadow-md transition"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300">
              Officially Verified · 114 Surahs
            </span>
            <span dir="rtl" className="text-lg font-bold text-emerald-900 dark:text-emerald-200" style={{ fontFamily: "'Amiri', serif" }}>
              القرآن الكريم
            </span>
          </div>
          <p className="text-sm font-extrabold text-slate-900 dark:text-white mt-1">
            Holy Quran Sharif (Arabic + Nepali)
          </p>
          <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
            Complete 6,236 Ayahs with Uthmani Harakat &amp; Nepali translation offline
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('amma-para')}
          className="text-left p-4 rounded-2xl bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/40 dark:to-orange-950/30 border border-amber-200 dark:border-amber-800 hover:shadow-md transition"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold text-amber-700 dark:text-amber-300">
              Officially Verified · Juz 30
            </span>
            <span dir="rtl" className="text-lg font-bold text-amber-900 dark:text-amber-200" style={{ fontFamily: "'Amiri', serif" }}>
              عمّ پارہ
            </span>
          </div>
          <p className="text-sm font-extrabold text-slate-900 dark:text-white mt-1">
            Amma Para (37 Surahs · 564 Ayahs)
          </p>
          <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
            Surah An-Naba (78) to Surah An-Nas (114) ready for memorization &amp; reading
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('urdu-qaida')}
          className="text-left p-4 rounded-2xl bg-gradient-to-br from-sky-50 to-indigo-50 dark:from-sky-950/40 dark:to-indigo-950/30 border border-sky-200 dark:border-sky-800 hover:shadow-md transition"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold text-sky-700 dark:text-sky-300">
              Parent Approved · 38 Letters
            </span>
            <span dir="rtl" className="text-lg font-bold text-sky-900 dark:text-sky-200" style={{ fontFamily: "'Noto Naskh Arabic', serif" }}>
              نورانی قاعدہ
            </span>
          </div>
          <p className="text-sm font-extrabold text-slate-900 dark:text-white mt-1">
            Noorani Qaida &amp; Urdu Alif Ba
          </p>
          <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
            Arabic &amp; Urdu letters, Makhraj, Harakat, and interactive reading practice
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('arabi-hindi-kosh')}
          className="text-left p-4 rounded-2xl bg-gradient-to-br from-teal-50 to-emerald-100/70 dark:from-teal-950/50 dark:to-emerald-950/40 border border-teal-300 dark:border-teal-700 hover:shadow-md transition"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold text-teal-800 dark:text-teal-300">
              279 Pages · 4 Languages
            </span>
            <span dir="rtl" className="text-base font-bold text-teal-950 dark:text-teal-200" style={{ fontFamily: "'Amiri', serif" }}>
              القاموس العربي
            </span>
          </div>
          <p className="text-sm font-extrabold text-slate-900 dark:text-white mt-1">
            अरबी-हिंदी कोश (AR·HI·NE·UR)
          </p>
          <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
            dli.language.0095 — Original scan + 4-language text reader (starts at n19)
          </p>
        </button>
      </div>

      {/* Step 1: Select Islamic Class (Class 1 to Class 10) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-emerald-600" />
            {isNe
              ? 'चरण १: इस्लामिक कक्षा छान्नुहोस् (कक्षा १ – १०)'
              : 'Step 1: Select Islamic Class (Islamic Class 1 – 10)'}
          </h2>
          {selectedClass !== 'all' && (
            <button
              type="button"
              onClick={() =>
                enqueueBooksForDownload(
                  downloadableIslamicBooks.filter((b) => b.classNumber === selectedClass)
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
            >
              <Download className="w-3.5 h-3.5" />
              {isNe ? `कक्षा ${selectedClass} का किताब डाउनलोड` : `Download Class ${selectedClass} Books`}
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleSelectClass('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
              selectedClass === 'all'
                ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
            }`}
          >
            {isNe ? `सबै कक्षा (${islamicBooks.length})` : `All Classes (${islamicBooks.length})`}
          </button>
          {ISLAMIC_CLASS_NUMBERS.map((cls) => (
            <button
              key={cls}
              type="button"
              onClick={() => handleSelectClass(cls)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                selectedClass === cls
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
              }`}
            >
              {isNe ? `इस्लामिक कक्षा ${cls}` : `Islamic Class ${cls}`}
              {classBookCounts[cls] ? ` (${classBookCounts[cls]})` : ''}
            </button>
          ))}
        </div>
      </div>

      {/* Step 2: Select Islamic Subject / Category (All 18 Categories) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-600" />
            {isNe
              ? `चरण २: इस्लामिक विषय छान्नुहोस् (${ISLAMIC_EDUCATION_CATEGORIES.length} विषयहरू)`
              : `Step 2: Select Islamic Subject (${ISLAMIC_EDUCATION_CATEGORIES.length} Structured Categories)`}
          </h2>
          {selectedCategoryId !== 'all' && (
            <button
              type="button"
              onClick={() => setSelectedCategoryId('all')}
              className="text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline"
            >
              {isNe ? 'सबै १८ विषय देखाउनुहोस्' : 'Show All 18 Categories'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategoryId('all')}
            className={`text-left p-2.5 rounded-xl border transition ${
              selectedCategoryId === 'all'
                ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
            }`}
          >
            <p className="text-xs font-extrabold">{isNe ? 'सबै विषयहरू' : 'All Categories'}</p>
            <p className={`text-[10px] mt-0.5 ${selectedCategoryId === 'all' ? 'text-emerald-100' : 'text-slate-500'}`}>
              {islamicBooks.length} {isNe ? 'प्रमाणित किताब' : 'verified books'}
            </p>
          </button>

          {ISLAMIC_EDUCATION_CATEGORIES.map((cat) => {
            const count = categoryBookCounts[cat.id] || 0;
            const active = selectedCategoryId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategoryId(cat.id)}
                className={`text-left p-2.5 rounded-xl border transition ${
                  active
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`text-[10px] font-bold ${
                      active ? 'text-emerald-100' : count > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
                    }`}
                  >
                    #{cat.order} · {count} {isNe ? 'किताब' : count === 1 ? 'book' : 'books'}
                  </span>
                </div>
                <p className="text-xs font-extrabold truncate mt-0.5">
                  {isNe ? cat.nameNe : cat.nameEn}
                </p>
                <p
                  dir="rtl"
                  className={`text-xs truncate ${active ? 'text-amber-200' : 'text-slate-600 dark:text-slate-400'}`}
                  style={{ fontFamily: "'Amiri', 'Noto Naskh Arabic', serif" }}
                >
                  {cat.nameArUr}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 3: Filter & Browse Books */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isNe
                    ? 'इस्लामिक किताब, लेखक वा विषय खोज्नुहोस्...'
                    : 'Search Islamic books, author, subject...'
                }
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={languageFilter}
                onChange={(e) => setLanguageFilter(e.target.value)}
                className="text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2"
              >
                <option value="all">
                  {isNe ? 'सबै भाषा (AR/UR/NE/HI/EN)' : 'All Languages (AR/UR/NE/HI/EN)'}
                </option>
                {BOOK_LANGUAGE_OPTIONS.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.label} ({lang.nativeLabel})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setOfflineOnly((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition ${
                offlineOnly
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
              }`}
            >
              <WifiOff className="w-3.5 h-3.5" />
              {isNe
                ? `अफलाइन उपलब्ध मात्र (${offlineIslamicBooks.length})`
                : `Available Offline Only (${offlineIslamicBooks.length})`}
            </button>
            <button
              type="button"
              onClick={() => void refreshUnifiedCatalog()}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100"
              title={isNe ? 'किताब सूची ताजा गर्नुहोस्' : 'Refresh catalog'}
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Book Grid */}
        {filteredBooks.length === 0 ? (
          <div className="p-8 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-2">
            <BookOpen className="w-9 h-9 text-emerald-600 mx-auto" />
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              {isNe
                ? 'यस फिल्टरमा अहिले कुनै प्रमाणित इस्लामिक किताब भेटिएन'
                : 'No Verified Islamic Books Published in This Filter Yet'}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 max-w-lg mx-auto">
              {isNe ? (
                <>
                  MY SMART SCHOOL ले अप्रामाणिक धार्मिक किताब राख्दैन। अभिभावकले{' '}
                  <strong>अभिभावक ड्यासबोर्ड → किताब व्यवस्थापन</strong> बाट प्रमाणित PDF वा अध्याय किताब थप्न सक्नुहुन्छ।
                </>
              ) : (
                <>
                  MY SMART SCHOOL never inserts fabricated or unverified religious books. Parents can upload authentic, reviewed PDFs or chapter books for this Class &amp; Category in{' '}
                  <strong>Parent Dashboard → Parent Book Management</strong>, and they will appear here automatically for offline download.
                </>
              )}
            </p>
            <div className="pt-2 flex justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedClass('all');
                  setSelectedCategoryId('all');
                  setLanguageFilter('all');
                  setOfflineOnly(false);
                  setSearchQuery('');
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                {isNe ? 'सबै प्रमाणित इस्लामिक किताब देखाउनुहोस्' : 'Show All Verified Islamic Books'}
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredBooks.map((book) => {
              const status = getBookOfflineStatus(book);
              const task = status.queueTask;
              const isDownloading = status.state === 'Downloading';
              const isOffline = status.state === 'Available Offline' || status.state === 'Update Available';

              const localizedStatus =
                status.state === 'Available Offline'
                  ? isNe ? 'अफलाइन उपलब्ध' : 'Available Offline'
                  : status.state === 'Update Available'
                    ? isNe ? 'अपडेट उपलब्ध' : 'Update Available'
                    : status.state === 'Partially Downloaded'
                      ? isNe ? 'आंशिक डाउनलोड' : 'Partially Downloaded'
                      : status.state === 'Downloading'
                        ? isNe ? 'डाउनलोड हुँदैछ' : 'Downloading'
                        : isNe ? 'डाउनलोड छैन' : status.state;

              return (
                <div
                  key={book.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 p-4 flex flex-col justify-between gap-3 hover:border-emerald-400 transition"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200">
                          {book.classLabel}
                        </span>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                          {book.subjectName}
                        </span>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200">
                          {isNe ? 'प्रमाणित' : book.verificationStatus}
                        </span>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold shrink-0 ${
                          status.state === 'Available Offline'
                            ? 'bg-emerald-600 text-white'
                            : status.state === 'Update Available'
                              ? 'bg-violet-600 text-white'
                              : status.state === 'Partially Downloaded'
                                ? 'bg-amber-500 text-white'
                                : status.state === 'Downloading'
                                  ? 'bg-sky-600 text-white'
                                  : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {localizedStatus}
                      </span>
                    </div>

                    <div className="flex gap-3">
                      {book.coverImageUrl && (
                        <img
                          src={book.coverImageUrl}
                          alt={book.title}
                          className="w-14 h-20 object-cover rounded-lg border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <h3 className="text-sm font-extrabold text-slate-900 dark:text-white leading-snug">
                          {book.title}
                        </h3>
                        {book.titleSecondary && (
                          <p
                            dir={book.rtl ? 'rtl' : 'ltr'}
                            className="text-sm font-bold text-emerald-800 dark:text-emerald-300 mt-0.5"
                            style={
                              book.rtl
                                ? { fontFamily: "'Amiri', 'Noto Naskh Arabic', serif" }
                                : undefined
                            }
                          >
                            {book.titleSecondary}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="text-[11px] text-slate-600 dark:text-slate-400 space-y-0.5">
                      <p className="truncate">
                        <strong>{isNe ? 'लेखक:' : 'Author:'}</strong> {book.author}
                      </p>
                      <p className="truncate">
                        <strong>{isNe ? 'प्रकाशक:' : 'Publisher:'}</strong> {book.publisher} · v{book.version}
                      </p>
                      <p>
                        <strong>{isNe ? 'साइज:' : 'Size:'}</strong> {formatBytesReadable(book.fileSizeBytes)} ·{' '}
                        <strong>{isNe ? 'भाषा:' : 'Languages:'}</strong> {(book.languages || [book.language]).map((l) => l.toUpperCase()).join(', ')} ·{' '}
                        <strong>{isNe ? 'अध्याय:' : 'Chapters:'}</strong> {book.chapters.length}
                      </p>
                    </div>

                    {/* Live Progress Bar while downloading / paused */}
                    {task && (isDownloading || task.status === 'Paused' || task.status === 'Failed') && (
                      <div className="space-y-1 pt-1">
                        <div className="flex items-center justify-between text-[11px] font-bold">
                          <span className="text-sky-700 dark:text-sky-300">{task.status}</span>
                          <span>{task.progressPercent}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                          <div
                            className="h-full bg-emerald-500 transition-all"
                            style={{ width: `${task.progressPercent}%` }}
                          />
                        </div>
                        {task.errorMessage && (
                          <p className="text-[10px] text-rose-600 font-semibold">{task.errorMessage}</p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Book Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                    <button
                      type="button"
                      onClick={() => setActiveReaderBook(book)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      {isOffline
                        ? isNe ? 'अफलाइन पढ्नुहोस्' : 'Open Offline'
                        : isNe ? 'किताब पढ्नुहोस्' : 'Read Book'}
                    </button>

                    {book.builtInView && (
                      <button
                        type="button"
                        onClick={() => handleOpenBuiltInView(book.builtInView!)}
                        className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 text-xs font-bold transition"
                        title={
                          book.builtInView === 'arabi-hindi-kosh'
                            ? isNe
                              ? '४-भाषा (अरबी, हिन्दी, नेपाली, उर्दू) रिडर खोल्नुहोस्'
                              : 'Open 4-Language Reader (Arabic, Hindi, Nepali, Urdu)'
                            : isNe
                              ? 'पूर्ण मुसहफ / कायदा दृश्य खोल्नुहोस्'
                              : 'Open Dedicated Interactive Mushaf / Qaida View'
                        }
                      >
                        {book.builtInView === 'arabi-hindi-kosh'
                          ? isNe
                            ? '४-भाषा रिडर'
                            : '4-Lang Reader'
                          : isNe
                            ? 'मुसहफ दृश्य'
                            : 'Mushaf View'}
                      </button>
                    )}

                    {isDownloading ? (
                      <button
                        type="button"
                        onClick={() => pauseBookDownload(book.id)}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold"
                      >
                        <Pause className="w-3.5 h-3.5" />
                        {isNe ? 'रोक्नुहोस्' : 'Pause'}
                      </button>
                    ) : status.state === 'Partially Downloaded' || task?.status === 'Paused' ? (
                      <button
                        type="button"
                        onClick={() => resumeBookDownload(book.id)}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold"
                      >
                        <Play className="w-3.5 h-3.5" />
                        {isNe ? 'निरन्तर' : 'Resume'}
                      </button>
                    ) : status.state === 'Available Offline' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200 text-xs font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {isNe ? 'सेभ छ' : 'Saved'}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => enqueueBooksForDownload([book])}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white text-xs font-bold"
                      >
                        <Download className="w-3.5 h-3.5" />
                        {status.state === 'Update Available'
                          ? isNe ? 'अपडेट' : 'Update'
                          : isNe ? 'डाउनलोड' : 'Download'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
