import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookMarked,
  BookOpen,
  BookText,
  Calculator,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  Download,
  FileUp,
  Flame,
  FlaskConical,
  Gamepad2,
  GitBranch,
  Hand,
  HardDrive,
  Info,
  Keyboard,
  Languages,
  MessageSquareText,
  Mic,
  Monitor,
  NotebookPen,
  Play,
  Scale,
  Search,
  ShieldCheck,
  Sparkles,
  Square,
  Trophy,
  Volume2,
  X,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import {
  normalizeClassLabelForUi,
  resolveItemClassroomId,
} from '../lib/classroomLogic';
import { getNepalDateSnapshot, toNepaliDigits } from '../lib/nepalDateUtils';
import { MATH_TABLES_2_TO_20 } from '../lib/mathTablesData';
import { APP_IMAGES } from '../lib/subjectIcons';
import {
  getVoiceState,
  speakSequenceHybrid,
  stopSpeaking,
  subscribeVoiceState,
  type VoicePlaybackState,
} from '../lib/voiceAndAi';
import { BrandLogo } from './BrandLogo';
import {
  computeComputerSummary,
  loadComputerProgress,
  subscribeComputerProgress,
  type ComputerProgressState,
} from '../lib/computerProgressStore';
import type { ComputerWorkspaceTab } from './ComputerSubjectView';
import type { UrduQaidaTab } from './UrduQaidaView';
import type { Book, StudyLanguage } from '../types';

interface StudentDashboardProps {
  onSelectSubject?: (subjectId: string) => void;
  onOpenUrduSection?: (tab: UrduQaidaTab) => void;
  onOpenComputerTab?: (tab: ComputerWorkspaceTab) => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  onOpenUrduSection,
  onOpenComputerTab,
}) => {
  const {
    user,
    firebaseUser,
    cloudProfile,
    profile,
    effectiveRole,
    classrooms,
    activeClassroom,
    setActiveClassroom,
    activeStudent,
    books,
    readingProgress,
    assignments,
    examAttempts,
    cdcState,
    openBookReader,
    setActiveView,
    preferredLanguage,
  } = useSchool();

  const isNe = preferredLanguage === 'ne';
  const isUr = preferredLanguage === 'ur';
  const tr = (ne: string, en: string, ur: string) => (isUr ? ur : isNe ? ne : en);
  const isParentView = effectiveRole === 'parent';

  const [computerProgress, setComputerProgress] = useState<ComputerProgressState>(() =>
    loadComputerProgress()
  );
  useEffect(() => subscribeComputerProgress(setComputerProgress), []);
  const computerSummary = useMemo(
    () => computeComputerSummary(computerProgress),
    [computerProgress]
  );
  const activeGradeComputer = useMemo(() => {
    const g = activeClassroom?.gradeNumber || 1;
    return computerSummary.byGrade.find((item) => item.grade === g) || computerSummary.byGrade[0];
  }, [computerSummary, activeClassroom?.gradeNumber]);

  const [voiceState, setVoiceState] = useState<VoicePlaybackState>(() => getVoiceState());
  useEffect(() => subscribeVoiceState(setVoiceState), []);

  const [mathTableOpen, setMathTableOpen] = useState(false);
  const [selectedTableBase, setSelectedTableBase] = useState<number>(2);
  const [tableLang, setTableLang] = useState<StudyLanguage>(preferredLanguage);
  const [dashboardQuery, setDashboardQuery] = useState('');
  const [showAllShelfBooks, setShowAllShelfBooks] = useState(true);

  useEffect(() => {
    setTableLang(preferredLanguage);
  }, [preferredLanguage]);

  const nepalDate = useMemo(() => getNepalDateSnapshot(), []);
  const displayName = isParentView
    ? firebaseUser?.displayName || user?.displayName || profile?.displayName || (isNe ? 'अभिभावक' : 'Parent')
    : activeStudent?.name ||
      user?.displayName ||
      profile?.displayName ||
      (isNe ? 'अभिभावक' : 'Parent');
  const effectiveGrade = activeClassroom?.gradeNumber || cdcState.nepalSettings.gradeLevel || 1;
  const gradeLabel = normalizeClassLabelForUi(activeClassroom?.name, effectiveGrade);

  const visibleClassrooms = useMemo(() => {
    if (!isParentView) return [];
    return [...classrooms].sort((a, b) => a.gradeNumber - b.gradeNumber);
  }, [classrooms, isParentView]);

  const activeClassBooks = useMemo(() => {
    const realBooks = books.filter(
      (b) => b.status !== 'archived' && !b.id.startsWith('book_starter_')
    );
    const scoped =
      !showAllShelfBooks && activeClassroom
        ? realBooks.filter((b) => resolveItemClassroomId(b.classroomId) === activeClassroom.id)
        : realBooks;
    const q = dashboardQuery.trim().toLowerCase();
    const filtered = q
      ? scoped.filter((b) => `${b.subjectName} ${b.title}`.toLowerCase().includes(q))
      : scoped;

    const priorityScore = (b: Book): number => {
      const s = `${b.subjectName} ${b.title}`.toLowerCase();
      if (/nepali|नेपाली/.test(s)) return 1;
      if (/islamic|quran|amma|urdu|qaida|इस्लामिक|कुरआन/.test(s)) return 2;
      if (/english|अङ्ग्रेजी/.test(s)) return 3;
      if (/math|गणित/.test(s)) return 4;
      if (/serofero|सेरोफेरो|science|विज्ञान/.test(s)) return 5;
      if (/social|सामाजिक/.test(s)) return 6;
      return 10;
    };

    return [...filtered].sort((a, b) => priorityScore(a) - priorityScore(b));
  }, [books, activeClassroom, showAllShelfBooks, dashboardQuery]);

  const primaryBook = useMemo(() => {
    if (activeClassBooks.length === 0) return null;
    const withProgress = activeClassBooks
      .map((b) => ({
        book: b,
        prog: readingProgress.find((p) => p.bookId === b.id),
      }))
      .sort((a, b) => (b.prog?.updatedAt || 0) - (a.prog?.updatedAt || 0));
    return withProgress[0];
  }, [activeClassBooks, readingProgress]);

  const primaryPct = useMemo(() => {
    if (!primaryBook || primaryBook.book.totalPages <= 0) return 0;
    const last = primaryBook.prog?.lastPage || 1;
    return Math.min(100, Math.round((last / primaryBook.book.totalPages) * 100));
  }, [primaryBook]);

  const pendingHomeworkCount = useMemo(
    () => assignments.filter((a) => a.status === 'assigned').length,
    [assignments]
  );

  const avgQuizScore = useMemo(() => {
    if (examAttempts.length === 0) return 0;
    const sum = examAttempts.reduce((acc, a) => acc + (a.percentage || 0), 0);
    return Math.round(sum / examAttempts.length);
  }, [examAttempts]);

  const activeTable = useMemo(
    () => MATH_TABLES_2_TO_20.find((t) => t.base === selectedTableBase) || MATH_TABLES_2_TO_20[0],
    [selectedTableBase]
  );

  const getBookCoverImage = (book: Book) => {
    const combined = `${book.subjectName} ${book.title}`.toLowerCase();
    if (/urdu|اردو|qaida|quran|amma/.test(combined)) return APP_IMAGES.urduQuranCover;
    if (/math|गणित|algebra|geometry/.test(combined)) return APP_IMAGES.mathTablesCover;
    if (/science|विज्ञान|serofero|सेरोफेरो|physics|biology/.test(combined)) {
      return APP_IMAGES.scienceBookCover;
    }
    if (/nepali|नेपाली/.test(combined) || /[\u0900-\u097F]/.test(book.title)) {
      return APP_IMAGES.nepaliBookCover;
    }
    return APP_IMAGES.englishBookCover;
  };

  const handleOpenBook = (book: Book) => {
    const prog = readingProgress.find((p) => p.bookId === book.id);
    openBookReader(book.id, prog?.lastPage || 1);
  };

  const handleOpenUrduCard = (tab: UrduQaidaTab) => {
    stopSpeaking();
    if (onOpenUrduSection) {
      onOpenUrduSection(tab);
    } else {
      setActiveView('urdu-qaida');
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6 w-full min-w-0 animate-fade-slide">
      {/* ===================================================================== */}
      {/* 1. STITCH LIQUID GLASS GREETING + HERO RESUME SPLIT                   */}
      {/* ===================================================================== */}
      <section className="grid gap-3 sm:gap-4 lg:grid-cols-12 items-stretch">
        {/* Left Greeting + Date + Streak + Class Selector */}
        <div className="mss-glass-card flex flex-col justify-between rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 lg:col-span-7">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {isParentView && firebaseUser?.photoURL ? (
                <img
                  src={firebaseUser.photoURL}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  className="h-11 w-11 sm:h-14 sm:w-14 shrink-0 rounded-xl sm:rounded-2xl object-cover ring-2 ring-[#005F56]/25 dark:ring-[#7DD6C9]/30"
                />
              ) : (
                <div className="flex h-11 w-11 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl bg-[#005F56] font-display text-xl sm:text-2xl font-bold text-white shadow-xs dark:bg-[#7DD6C9] dark:text-[#003732]">
                  {displayName.trim().charAt(0).toUpperCase() || <BrandLogo size="md" />}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-[11px] sm:text-xs font-semibold text-[#005F56] dark:text-[#7DD6C9] truncate">
                  {tr('माई स्मार्ट स्कुल नेपाल', 'My Smart School Nepal', 'مائی سمارٹ اسکول نیپال')} · {gradeLabel}
                </p>
                <h1 className="font-display text-xl sm:text-3xl font-bold tracking-tight text-[#181C1B] dark:text-white truncate">
                  {tr(`नमस्ते, ${displayName}`, `Namaste, ${displayName}`, `السلام علیکم، ${displayName}`)}
                </h1>
                <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#3E4947] dark:text-[#BDC9C6]">
                  <span className="inline-flex items-center gap-1 font-mono-num">
                    <Calendar className="h-3.5 w-3.5 text-[#005F56] dark:text-[#7DD6C9]" />
                    {nepalDate.bsFormattedNe}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num">{nepalDate.adFormatted}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#844229] dark:text-[#FFB59C]">
                    <Flame className="h-3.5 w-3.5" />
                    <span className="font-mono-num">{cloudProfile?.streakDays || 1}</span>{' '}
                    {tr('दिन स्ट्रिक', 'day streak', 'دن تسلسل')}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 3 Clean Numeric Metrics (Tabular Nums) */}
          <div className="mt-3.5 grid grid-cols-3 gap-2 border-t border-[#BDC9C6]/50 pt-3 sm:mt-5 sm:gap-3 sm:pt-4 dark:border-[#3E4947]">
            <div>
              <p className="text-[11px] font-medium text-[#3E4947] dark:text-[#BDC9C6]">
                {tr('लोड किताबहरू', 'Loaded Books', 'کتابیں')}
              </p>
              <p className="font-mono-num text-xl sm:text-2xl font-bold text-[#181C1B] dark:text-white">
                {activeClassBooks.length}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-[#3E4947] dark:text-[#BDC9C6]">
                {tr('क्विज औसत', 'Quiz Avg', 'کوئز اوسط')}
              </p>
              <p className="font-mono-num text-xl sm:text-2xl font-bold text-[#005F56] dark:text-[#7DD6C9]">
                {avgQuizScore > 0 ? `${avgQuizScore}%` : '—'}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-[#3E4947] dark:text-[#BDC9C6]">
                {tr('अर्जित तारा', 'Stars', 'ستارے')}
              </p>
              <p className="font-mono-num text-xl sm:text-2xl font-bold text-[#844229] dark:text-[#FFB59C]">
                {cdcState.stars || 0}
              </p>
            </div>
          </div>

          {/* 1-Tap Class Switcher */}
          {visibleClassrooms.length > 1 && (
            <div className="mt-4 flex items-center gap-1.5 overflow-x-auto border-t border-[#BDC9C6]/50 pt-3 dark:border-[#3E4947]">
              <span className="text-[11px] font-semibold text-[#3E4947] shrink-0 mr-1 dark:text-[#BDC9C6]">
                {tr('कक्षा:', 'Class:', 'کلاس:')}
              </span>
              {visibleClassrooms.map((cls) => {
                const active = activeClassroom?.id === cls.id;
                return (
                  <button
                    key={cls.id}
                    type="button"
                    onClick={() => setActiveClassroom(cls.id)}
                    className={`min-h-[34px] rounded-xl px-3 py-1 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#005F56] text-white dark:bg-[#7DD6C9] dark:text-[#003732]'
                        : 'bg-[#EBEFED] text-[#3E4947] hover:bg-[#DFE3E1] dark:bg-[#262B2A] dark:text-[#BDC9C6]'
                    }`}
                  >
                    {normalizeClassLabelForUi(cls.name, cls.gradeNumber)}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Primary Continue Studying Emerald Hero Card */}
        <div className="mss-emerald-hero flex flex-col justify-between rounded-2xl sm:rounded-3xl p-4 sm:p-6 text-white shadow-sm lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#ACFFF2]">
              <span>{tr('पढाइ जारी राख्नुहोस्', 'Continue Studying', 'مطالعہ جاری رکھیں')}</span>
              {primaryBook && <span className="font-mono-num font-bold">{primaryPct}%</span>}
            </div>

            {primaryBook ? (
              <>
                <h2 className="mt-2 font-display text-2xl font-bold leading-snug text-white line-clamp-2">
                  {primaryBook.book.title}
                </h2>
                <p className="mt-1 text-xs text-[#C7EAE3]">
                  {primaryBook.book.subjectName} · {gradeLabel} ·{' '}
                  {isNe
                    ? `पेज ${toNepaliDigits(primaryBook.prog?.lastPage || 1)} / ${toNepaliDigits(primaryBook.book.totalPages)}`
                    : `Page ${primaryBook.prog?.lastPage || 1} / ${primaryBook.book.totalPages}`}
                </p>

                <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-white/20">
                  <div
                    className="h-full rounded-full bg-[#ACFFF2] transition-all"
                    style={{ width: `${Math.max(primaryPct, 8)}%` }}
                  />
                </div>
              </>
            ) : (
              <>
                <h2 className="mt-2 font-display text-2xl font-bold text-white">
                  {tr('कक्षा १–१० पाठ्यपुस्तक खोल्नुहोस्', 'Explore Grades 1–10 Textbooks', 'کلاس ۱ تا ۱۰ کتابیں کھولیں')}
                </h2>
                <p className="mt-1 text-xs text-[#C7EAE3]">
                  {tr(
                    'नेपाल CDC किताब, कुरआन शरीफ, विज्ञान ल्याब र कम्प्युटर एकेडेमी सबै एकै ठाउँमा।',
                    'Access Nepal CDC PDFs, Holy Quran, Science Lab, and Computer Academy in one workspace.',
                    'نیپال سی ڈی سی کتابیں، قرآن، سائنس لیب اور کمپیوٹر اکیڈمی۔'
                  )}
                </p>
              </>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            {primaryBook ? (
              <button
                type="button"
                onClick={() =>
                  openBookReader(primaryBook.book.id, primaryBook.prog?.lastPage || 1)
                }
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-sm font-bold text-[#005F56] shadow-xs transition hover:bg-[#F1F4F2]"
              >
                <Play className="h-4 w-4 fill-current shrink-0" />
                <span>{tr('पाठ खोल्नुहोस्', 'Resume Lesson', 'سبق کھولیں')}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveView('library')}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-sm font-bold text-[#005F56] shadow-xs transition hover:bg-[#F1F4F2]"
              >
                <BookOpen className="h-4 w-4 shrink-0" />
                <span>{tr('किताब पुस्तकालय खोल्नुहोस्', 'Open Library', 'کتب خانہ کھولیں')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveView('ai-teacher')}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white transition hover:bg-white/20 whitespace-nowrap"
            >
              <MessageSquareText className="h-4 w-4 shrink-0" />
              <span>{tr('डिजिटल शिक्षक', 'Digital Teacher', 'ڈیجیٹل استاد')}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('study-notebook')}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-amber-200/40 bg-amber-400/20 px-4 py-2.5 text-xs sm:text-sm font-bold text-white transition hover:bg-amber-400/30 whitespace-nowrap"
            >
              <NotebookPen className="h-4 w-4 shrink-0" />
              <span>{tr('स्मार्ट नोटबुक', 'Smart Notebook', 'اسمارٹ نوٹ بک')}</span>
            </button>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 1.5 QUICK SEARCH + UNIFIED QURAN & ALL TOOLS HUB (NOTHING HIDDEN)     */}
      {/* ===================================================================== */}
      <section className="mss-glass-card rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 space-y-3 sm:space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#181C1B] dark:text-white">
              {tr('सबै सामग्री एउटै ठाउँमा (छिटो खोज्नुहोस्)', 'Quick Finder — Everything on Dashboard', 'تمام مواد ایک جگہ')}
            </h2>
            <p className="text-xs text-[#3E4947] dark:text-[#BDC9C6]">
              {tr('कुनै पनि किताब, कुरआन, इस्लामिक, पात्रो, खेल वा सेटिङ एक क्लिकमा खोल्नुहोस्', 'Open any book, Quran, Islamic, calendar, game, or setting in 1 tap', 'کوئی بھی کتاب یا ٹول ایک کلک میں کھولیں')}
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6F7977]" />
            <input
              type="text"
              value={dashboardQuery}
              onChange={(e) => setDashboardQuery(e.target.value)}
              placeholder={tr('खोज्नुहोस्: कुरआन, नेपाली, पात्रो...', 'Search: Quran, Nepali, PDF...', 'تلاش کریں: قرآن، کتاب، کیلنڈر...')}
              className="w-full rounded-xl border border-[#BDC9C6] bg-white py-2 pl-9 pr-8 text-xs sm:text-sm text-[#181C1B] placeholder:text-[#6F7977] focus:border-[#005F56] focus:outline-none dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-white"
            />
            {dashboardQuery && (
              <button
                type="button"
                onClick={() => setDashboardQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6F7977] hover:text-[#181C1B] dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {(() => {
          const q = dashboardQuery.trim().toLowerCase();
          const match = (label: string, kw: string) =>
            !q || label.toLowerCase().includes(q) || kw.toLowerCase().includes(q);

          const quranItems = [
            { id: 'quran-nepali', label: tr('पवित्र कुरआन (नेपाली उच्चारण)', 'Holy Quran (Nepali Pron.)', 'قرآن مجید'), kw: 'quran surah para nepali pronunciation कुरआन सुरा उच्चारण', icon: BookOpen, onClick: () => setActiveView('quran-nepali') },
            { id: 'amma-para', label: tr('अम्मा पारा (३०औँ)', 'Amma Para (Juz 30)', 'عمّ پارہ'), kw: 'amma para juz 30 अम्मा पारा', icon: BookMarked, onClick: () => setActiveView('amma-para') },
            { id: 'namaz-guide', label: tr('नमाज तरिका र खुतबा', 'Namaz & Khutbah', 'نماز اور خطبہ'), kw: 'namaz sajda witr janaza taraweeh jummah khutbah नमाज खुतबा', icon: BookOpen, onClick: () => setActiveView('namaz-guide') },
            { id: 'islamic-education', label: tr('इस्लामिक शिक्षा (१–१०)', 'Islamic Education', 'اسلامی تعلیم'), kw: 'islamic deen namaz dua इस्लामिक', icon: Sparkles, onClick: () => setActiveView('islamic-education') },
            { id: 'urdu-qaida', label: tr('उर्दू · अलिफ बा कायदा', 'Urdu & Qaida', 'اردو قاعدہ'), kw: 'urdu qaida alif ba उर्दू कायदा', icon: BookOpen, onClick: () => handleOpenUrduCard('alif-ba') },
            { id: 'arabi-hindi-kosh', label: tr('अरबी-नेपाली-उर्दू कोश', 'Arabi-Nepali-Urdu Kosh', 'عربی لغت'), kw: 'arabic kosh dictionary अरबी कोश', icon: Languages, onClick: () => setActiveView('arabi-hindi-kosh') },
            { id: 'arabic-counting', label: tr('अरबी गन्ती १–१००० (आवाज)', 'Arabic Counting 1–1000', 'عربی گنتی ۱–۱۰۰۰'), kw: 'arabic counting ginti ganti number wahad itnen talata गन्ती गिनती گنتی वाहद इत्नेन', icon: Volume2, onClick: () => setActiveView('arabic-counting') },
          ].filter((i) => match(i.label, i.kw));

          const openGkOrTextGames = (mode: 'gk' | 'text-games' | 'gk-facts') => {
            try {
              sessionStorage.setItem('mss_games_launch_mode', mode);
            } catch {
              // ignore storage errors
            }
            setActiveView('games');
          };

          const quickTools = [
            { id: 'unlimited-gk', label: tr('अनलिमिटेड सामान्य ज्ञान (GK)', 'Unlimited GK Quiz', 'عمومی علم'), kw: 'gk general knowledge quiz unlimited सामान्य ज्ञान', icon: Sparkles, onClick: () => openGkOrTextGames('gk') },
            { id: 'text-games-420', label: tr('४२०+ टेक्स्ट गेमहरू', '420+ Text Games', '۴۲۰+ ٹیکسٹ گیمز'), kw: 'text games riddle unscramble quiz ४२० गेम पहेली', icon: Gamepad2, onClick: () => openGkOrTextGames('text-games') },
            { id: 'gk-facts', label: tr('सामान्य ज्ञान नोट्स (टेक्स्ट)', 'GK Text Notes', 'معلومات'), kw: 'gk facts notes सामान्य ज्ञान नोट्स', icon: BookText, onClick: () => openGkOrTextGames('gk-facts') },
            { id: 'library', label: tr('PDF पुस्तकालय', 'Book Library', 'کتب خانہ'), kw: 'library pdf book किताब पुस्तकालय', icon: BookOpen, onClick: () => setActiveView('library') },
            { id: 'all-in-one-book', label: tr('अल इन वन बुक', 'All in One Book', 'آل ان ون'), kw: 'all in one book offline', icon: BookText, onClick: () => setActiveView('all-in-one-book') },
            { id: 'download-center', label: tr('डाउनलोड केन्द्र', 'Download Hub', 'ڈاؤن لوڈ'), kw: 'download offline hub डाउनलोड', icon: HardDrive, onClick: () => setActiveView('download-center') },
            { id: 'hello-english', label: tr('Hello English', 'Hello English', 'ہیلو انگلش'), kw: 'english speaking hello', icon: Mic, onClick: () => setActiveView('hello-english') },
            { id: 'grammar', label: tr('ग्रामर (ने·EN)', 'Grammar', 'گرامر'), kw: 'grammar vyakaran tense', icon: BookText, onClick: () => setActiveView('grammar') },
            { id: 'dictionary', label: tr('शब्दकोश', 'Dictionary', 'لغت'), kw: 'dictionary shabdkosh word', icon: BookMarked, onClick: () => setActiveView('dictionary') },
            { id: 'computer', label: tr('कम्प्युटर / टाइपिङ', 'Computer & Typing', 'کمپیوٹر'), kw: 'computer coding typing', icon: Monitor, onClick: () => setActiveView('computer') },
            { id: 'git-github', label: tr('Git, GitHub र कोडिङ (EN·ने)', 'Git, GitHub & Coding (EN·ने)', 'Git، GitHub اور کوڈنگ'), kw: 'git github coding programming commit push pull branch merge rebase terminal interview गिट गिटहब कोडिङ', icon: GitBranch, onClick: () => setActiveView('git-github') },
            { id: 'science-knowledge', label: tr('विज्ञान केन्द्र', 'Science Hub', 'سائنس'), kw: 'science vigyan', icon: FlaskConical, onClick: () => setActiveView('science-knowledge') },
            { id: 'games', label: tr('खेल र गणित (१,२००+)', 'Games Arena', 'گیمز'), kw: 'games math fun sports खेल', icon: Gamepad2, onClick: () => setActiveView('games') },
            { id: 'nepali-calendar', label: tr('नेपाली पात्रो र बिदा', 'Nepali Calendar', 'کیلنڈر'), kw: 'calendar patro holiday पात्रो बिदा', icon: Calendar, onClick: () => setActiveView('nepali-calendar') },
            { id: 'nepali-sign-language', label: tr('सांकेतिक भाषा (NSL)', 'Sign Language', 'اشاراتی زبان'), kw: 'sign language nsl सांकेतिक', icon: Hand, onClick: () => setActiveView('nepali-sign-language') },
            { id: 'nepal-sambidhan', label: tr('नेपाल संविधान २०७२', 'Constitution 2072', 'آئین نیپال'), kw: 'sambidhan constitution law', icon: Scale, onClick: () => setActiveView('nepal-sambidhan') },
            { id: 'homework', label: tr('गृहकार्य', 'Homework', 'ہوم ورک'), kw: 'homework task गृहकार्य', icon: ClipboardCheck, onClick: () => setActiveView('homework') },
            { id: 'exams', label: tr('क्विज र अभ्यास', 'Practice & Quiz', 'کوئز'), kw: 'exam quiz test practice', icon: Trophy, onClick: () => setActiveView('exams') },
            { id: 'pdf-loader', label: tr('PDF अपलोड', 'Upload PDF', 'پی ڈی ایف اپ لوڈ'), kw: 'upload pdf load book', icon: FileUp, onClick: () => setActiveView('pdf-loader') },
            { id: 'parent', label: tr('अभिभावक / सेटिङ', 'Parent & Settings', 'ترتیبات'), kw: 'parent settings admin backup pin सेटिङ', icon: ShieldCheck, onClick: () => setActiveView('parent') },
            { id: 'about', label: tr('एप बारे', 'About App', 'ایپ کے بارے میں'), kw: 'about info version developer', icon: Info, onClick: () => setActiveView('about') },
          ].filter((i) => match(i.label, i.kw));

          return (
            <div className="space-y-3">
              {quranItems.length > 0 && (
                <div className="space-y-2 rounded-2xl border border-[#005F56]/25 bg-[#005F56]/5 p-3 dark:border-[#7DD6C9]/25 dark:bg-[#005F56]/15">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#005F56] dark:text-[#7DD6C9]">
                    {tr('कुरआन र इस्लामिक केन्द्र (सबै एउटै ठाउँमा)', 'Quran & Islamic Hub (All Together)', 'قرآن اور اسلامی مرکز')}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {quranItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={item.onClick}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-[#005F56] shadow-xs ring-1 ring-[#005F56]/20 transition hover:bg-[#005F56] hover:text-white dark:bg-[#1C2120] dark:text-[#7DD6C9] dark:ring-[#7DD6C9]/30 dark:hover:bg-[#7DD6C9] dark:hover:text-[#003732]"
                      >
                        <item.icon className="h-3.5 w-3.5 shrink-0" />
                        <span>{item.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {quickTools.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#6F7977] dark:text-[#899390]">
                    {tr('सबै किताब, विषय र सेटिङहरू', 'All Books, Subjects & Settings', 'تمام کتابیں، مضامین اور ترتیبات')}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {quickTools.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={item.onClick}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#BDC9C6]/80 bg-white px-3 py-1.5 text-xs font-semibold text-[#181C1B] transition hover:border-[#005F56] hover:text-[#005F56] dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-[#DFE3E1] dark:hover:border-[#7DD6C9] dark:hover:text-[#7DD6C9]"
                      >
                        <item.icon className="h-3.5 w-3.5 shrink-0 text-[#005F56] dark:text-[#7DD6C9]" />
                        <span>{item.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {quranItems.length === 0 && quickTools.length === 0 && (
                <p className="text-xs text-[#6F7977]">
                  {tr('खोजिएको सामग्री भेटिएन।', 'No matching tool found.', 'کچھ نہیں ملا۔')}
                </p>
              )}
            </div>
          );
        })()}
      </section>

      {/* ===================================================================== */}
      {/* 2. SIX CORE LEARNING ACADEMIES (TEXTBOOKS, 30-PARA QURAN, GAMES, CODING, SCIENCE, ISLAMIC) */}
      {/* ===================================================================== */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-[#181C1B] dark:text-white">
            {tr('सिकाइ र खेलकूदका मुख्य केन्द्रहरू', 'Core Learning & Games Academies', 'تعلیم اور کھیل کے بنیادی شعبے')}
          </h2>
          <span className="text-xs font-medium text-[#3E4947] dark:text-[#BDC9C6]">
            {tr('कक्षा १–१० · १००% अफलाइन तैयार', 'Grades 1–10 · Offline Ready', 'کلاس ۱–۱۰ · آف لائن تیار')}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {/* Pillar 1: School Textbooks */}
          <button
            type="button"
            onClick={() => setActiveView('library')}
            className="mss-glass-card group flex flex-col justify-between rounded-2xl p-5 text-left transition hover:-translate-y-0.5 hover:border-[#005F56] dark:hover:border-[#7DD6C9]"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#C7EAE3] text-[#005F56] dark:bg-[#2F4F4A] dark:text-[#7DD6C9]">
                <BookOpen className="h-5 w-5" />
              </div>
              <ArrowRight className="h-4 w-4 text-[#6E7977] transition group-hover:translate-x-0.5 group-hover:text-[#005F56] dark:group-hover:text-[#7DD6C9]" />
            </div>
            <div className="mt-4">
              <h3 className="font-display text-lg font-bold text-[#181C1B] dark:text-white">
                {tr('स्कुल किताब', 'School Textbooks', 'اسکول کتابیں')}
              </h3>
              <p className="mt-0.5 text-xs text-[#3E4947] dark:text-[#BDC9C6]">
                {tr('कक्षा १–१० नेपाल CDC PDF रिडर', 'Nepal CDC Grades 1–10 PDF Reader', 'نیپال سی ڈی سی کلاس ۱–۱۰')}
              </p>
            </div>
          </button>

          {/* Pillar 2: 30-Para Holy Quran Mushaf */}
          <button
            type="button"
            onClick={() => setActiveView('quran-nepali')}
            className="mss-glass-card group flex flex-col justify-between rounded-2xl border-emerald-500/35 p-5 text-left transition hover:-translate-y-0.5 hover:border-emerald-600 dark:border-emerald-700/50 dark:hover:border-emerald-400"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#064E3B] to-[#047857] text-[#FDE68A] font-bold text-sm shadow-xs">
                قرآن
              </div>
              <span
                dir="rtl"
                className="text-sm font-bold text-[#005F56] dark:text-[#7DD6C9]"
                style={{ fontFamily: "'Amiri', 'Noto Naskh Arabic', serif" }}
              >
                ۳۰ پارے · ۱۱۴ سورتیں
              </span>
            </div>
            <div className="mt-4">
              <h3 className="font-display text-lg font-bold text-[#181C1B] dark:text-white">
                {tr('पवित्र कुरआन (३० पारा)', 'Holy Quran (30 Paras)', 'قرآن مجید (۳۰ پارے)')}
              </h3>
              <p className="mt-0.5 text-xs text-[#3E4947] dark:text-[#BDC9C6]">
                {tr('पारा अनुसार सजावट · नेपाली र उर्दू अनुवाद', 'Para-by-Para Mushaf · Nepali & Urdu', 'پارہ وار قرآن · نیپالی اور اردو ترجمہ')}
              </p>
            </div>
          </button>

          {/* Pillar 3: Kids Games & 1,200+ Math Arena */}
          <button
            type="button"
            onClick={() => setActiveView('games')}
            className="mss-glass-card group flex flex-col justify-between rounded-2xl border-amber-500/35 p-5 text-left transition hover:-translate-y-0.5 hover:border-amber-600 dark:border-amber-700/50 dark:hover:border-amber-400"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                <Gamepad2 className="h-5 w-5" />
              </div>
              <span className="font-mono-num text-xs font-bold text-amber-700 dark:text-amber-300">
                {tr('१,२००+ प्रश्न', '1,200+ Math & Games', '۱,۲۰۰+ ریاضی اور گیمز')}
              </span>
            </div>
            <div className="mt-4">
              <h3 className="font-display text-lg font-bold text-[#181C1B] dark:text-white">
                {tr('गणित र खेलकूद एरिना', '1,200+ Math & Sports Games', 'ریاضی اور کھیل کود ایرینا')}
              </h3>
              <p className="mt-0.5 text-xs text-[#3E4947] dark:text-[#BDC9C6]">
                {tr('१,२००+ गणित र शब्द समस्या (नेपाली आवाज), १५० लेभल र खेलकूद', '1,200+ Random Math & Word Problems (Nepali Audio), 150 Levels & Sports', '۱,۲۰۰+ ریاضی اور کہانی کے سوالات، ۱۵۰ لیولز اور گیمز')}
              </p>
            </div>
          </button>

          {/* Pillar 4: Computer Coding & Typing Studio */}
          <button
            type="button"
            onClick={() => {
              if (onOpenComputerTab) {
                onOpenComputerTab('coding');
              } else {
                setActiveView('computer');
              }
            }}
            className="mss-glass-card group flex flex-col justify-between rounded-2xl border-indigo-500/30 p-5 text-left transition hover:-translate-y-0.5 hover:border-indigo-600 dark:border-indigo-700/50 dark:hover:border-indigo-400"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
                <Code2 className="h-5 w-5" />
              </div>
              <span className="font-mono-num text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                {activeGradeComputer.completedLessons}/{activeGradeComputer.totalLessons}
              </span>
            </div>
            <div className="mt-4">
              <h3 className="font-display text-lg font-bold text-[#181C1B] dark:text-white">
                {tr('कोडिङ र कम्प्युटर स्टुडियो', 'Coding & Computer Studio', 'کوڈنگ اور کمپیوٹر اسٹوڈیو')}
              </h3>
              <p className="mt-0.5 text-xs text-[#3E4947] dark:text-[#BDC9C6]">
                {tr('Block Turtle, HTML/CSS, Python र Typing Master', 'Block Turtle, HTML/CSS, Python & Typing Master', 'بلاک کوڈنگ، ایچ ٹی ایم ایل، پائتھن اور ٹائپنگ')}
              </p>
            </div>
          </button>

          {/* Pillar 5: Science Knowledge */}
          <button
            type="button"
            onClick={() => setActiveView('science-knowledge')}
            className="mss-glass-card group flex flex-col justify-between rounded-2xl p-5 text-left transition hover:-translate-y-0.5 hover:border-[#844229] dark:hover:border-[#FFB59C]"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFECE6] text-[#844229] dark:bg-[#844229]/30 dark:text-[#FFB59C]">
                <FlaskConical className="h-5 w-5" />
              </div>
              <ArrowRight className="h-4 w-4 text-[#6E7977] transition group-hover:translate-x-0.5 group-hover:text-[#844229] dark:group-hover:text-[#FFB59C]" />
            </div>
            <div className="mt-4">
              <h3 className="font-display text-lg font-bold text-[#181C1B] dark:text-white">
                {tr('विज्ञान केन्द्र', 'Science Knowledge', 'سائنس مرکز')}
              </h3>
              <p className="mt-0.5 text-xs text-[#3E4947] dark:text-[#BDC9C6]">
                {tr('कक्षा १–१० · अवधारणा, प्रयोग र क्विज', 'Grades 1–10 · Concepts, Labs & Quiz', 'کلاس ۱–۱۰ · تجربات اور کوئز')}
              </p>
            </div>
          </button>

          {/* Pillar 6: Islamic Education */}
          <button
            type="button"
            onClick={() => setActiveView('islamic-education')}
            className="mss-glass-card group flex flex-col justify-between rounded-2xl p-5 text-left transition hover:-translate-y-0.5 hover:border-[#005F56] dark:hover:border-[#7DD6C9]"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EBEFED] text-[#005F56] dark:bg-[#262B2A] dark:text-[#7DD6C9]">
                <Sparkles className="h-5 w-5" />
              </div>
              <span
                dir="rtl"
                className="text-sm font-bold text-[#005F56] dark:text-[#7DD6C9]"
                style={{ fontFamily: "'Amiri', 'Noto Naskh Arabic', serif" }}
              >
                تعلیمِ اسلام
              </span>
            </div>
            <div className="mt-4">
              <h3 className="font-display text-lg font-bold text-[#181C1B] dark:text-white">
                {tr('इस्लामिक शिक्षा', 'Islamic Education', 'اسلامی تعلیم')}
              </h3>
              <p className="mt-0.5 text-xs text-[#3E4947] dark:text-[#BDC9C6]">
                {tr('कक्षा १–१० · २६ किताब, दुआ र सीरत', 'Grades 1–10 · 26 Books, Duas & Seerat', 'کلاس ۱–۱۰ · ۲۶ کتابیں اور دعائیں')}
              </p>
            </div>
          </button>
          {/* Pillar 7: Hello English Speaking & 1,140+ Games */}
          <button
            type="button"
            onClick={() => setActiveView('hello-english')}
            className="sm:col-span-2 lg:col-span-3 mss-glass-card group flex flex-wrap items-center justify-between gap-4 rounded-2xl border-[#005F56]/35 p-5 text-left transition hover:-translate-y-0.5 hover:border-[#005F56] dark:border-[#7DD6C9]/35 dark:hover:border-[#7DD6C9]"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#C7EAE3] text-[#005F56] dark:bg-[#2F4F4A] dark:text-[#ACFFF2]">
                <Mic className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-lg font-bold text-[#181C1B] dark:text-white">
                    {tr('Hello English · बोल्ने र सिक्ने अभ्यास', 'Hello English · Speaking & Practice Studio', 'ہیلو انگلش · بولنے اور مشق کا اسٹوڈیو')}
                  </h3>
                  <span className="font-mono-num text-xs font-extrabold text-[#005F56] dark:text-[#7DD6C9]">
                    1,140+ {tr('खेल र वाक्य', 'Challenges', 'مشقیں')}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[#3E4947] dark:text-[#BDC9C6]">
                  {tr(
                    'अङ्ग्रेजी सुन्नुहोस्, माइकमा बोलेर उच्चारण जाँच्नुहोस्, वाक्य जोड्ने खेल र १२ युनिट अभ्यास',
                    'Listen & speak into microphone with instant scoring, build sentences, and play 12 English units',
                    'انگلش سنیں، مائیک میں بول کر تلفظ چیک کریں، جملے بنائیں اور ۱۲ یونٹس مکمل کریں'
                  )}
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#005F56] dark:text-[#7DD6C9] shrink-0">
              <span>{tr('सुरु गर्नुहोस्', 'Start Speaking', 'شروع کریں')}</span>
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
            </span>
          </button>
          {/* Pillar 8: Nepal Constitution 2072 (Standalone Top-Level Module) */}
          <button
            type="button"
            onClick={() => setActiveView('nepal-sambidhan')}
            className="sm:col-span-2 lg:col-span-3 mss-glass-card group flex flex-wrap items-center justify-between gap-4 rounded-2xl border-teal-700/35 p-5 text-left transition hover:-translate-y-0.5 hover:border-[#005F56] dark:border-[#7DD6C9]/35 dark:hover:border-[#7DD6C9]"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#005F56] text-[#ACFFF2]">
                <Scale className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-lg font-bold text-[#181C1B] dark:text-white">
                    {tr('नेपालको संविधान २०७२ · पूर्ण टेक्स्ट र वकिल खोज', 'Constitution of Nepal 2072 · Full Text & Legal Finder', 'نیپال کا آئین २०७२ · مکمل متن اور قانونی رہنما')}
                  </h3>
                  <span className="font-mono-num text-xs font-extrabold text-[#005F56] dark:text-[#7DD6C9]">
                    35 {tr('भाग', 'Parts', 'حصے')} · 308 {tr('धारा', 'Articles', 'دفعات')} · 9 {tr('अनुसूची', 'Schedules', 'شیڈول')}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[#3E4947] dark:text-[#BDC9C6]">
                  {tr(
                    'कुनै धारा नम्बर वा "मलाई यो समस्या भयो" (प्रहरी, नागरिकता, तलब, जग्गा, हिंसा) लेखेर तुरुन्त वकिलले प्रयोग गर्ने उपाय र रिट खोज्नुहोस्',
                    'Search any Article or describe a real problem (arrest, citizenship, salary, land, violence) for lawyer-style remedies & steps',
                    'کوئی بھی دفعہ یا مسئلہ لکھ کر فوراً لاگو دفعات اور قانونی حل تلاش کریں'
                  )}
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#005F56] dark:text-[#7DD6C9] shrink-0">
              <span>{tr('खोल्नुहोस्', 'Open Constitution', 'کھولیں')}</span>
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
            </span>
          </button>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 3. REAL LOADED PDF TEXTBOOKS FOR THIS CLASS                           */}
      {/* ===================================================================== */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold text-[#181C1B] dark:text-white">
              {showAllShelfBooks
                ? tr('सबै किताबहरूको शेल्फ (नेपाली · इस्लामिक · सबै कक्षा)', 'All Books Shelf (Nepali, Islamic & All Classes)', 'تمام کتابوں کا شیلف')
                : tr(`${gradeLabel} का वास्तविक PDF किताबहरू`, `${gradeLabel} PDF Textbooks`, `${gradeLabel} کی کتابیں`)}
            </h2>
            <p className="text-xs text-[#3E4947] dark:text-[#BDC9C6]">
              {tr('तुरुन्तै पढ्न कुनै पनि किताबमा थिच्नुहोस्', 'Tap any textbook to open the offline PDF reader', 'پڑھنے کے لیے کتاب منتخب کریں')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-[#BDC9C6] bg-[#EBEFED] p-0.5 dark:border-[#3E4947] dark:bg-[#262B2A]">
              <button
                type="button"
                onClick={() => setShowAllShelfBooks(true)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  showAllShelfBooks
                    ? 'bg-[#005F56] text-white dark:bg-[#7DD6C9] dark:text-[#003732]'
                    : 'text-[#3E4947] dark:text-[#BDC9C6]'
                }`}
              >
                {tr('सबै किताबहरू', 'All Books', 'تمام کتابیں')}
              </button>
              <button
                type="button"
                onClick={() => setShowAllShelfBooks(false)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  !showAllShelfBooks
                    ? 'bg-[#005F56] text-white dark:bg-[#7DD6C9] dark:text-[#003732]'
                    : 'text-[#3E4947] dark:text-[#BDC9C6]'
                }`}
              >
                {gradeLabel}
              </button>
            </div>
            <button
              type="button"
              onClick={() => setActiveView('download-center')}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#BDC9C6] bg-white px-3.5 py-2 text-xs font-semibold text-[#181C1B] hover:bg-[#F1F4F2] dark:border-[#3E4947] dark:bg-[#1C201F] dark:text-[#DFE3E1]"
            >
              <Download className="h-3.5 w-3.5 text-[#005F56] dark:text-[#7DD6C9]" />
              <span>{tr('डाउनलोड केन्द्र', 'Download Hub', 'ڈاؤن لوڈ مرکز')}</span>
            </button>
          </div>
        </div>

        {activeClassBooks.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {activeClassBooks.map((book) => {
              const prog = readingProgress.find((p) => p.bookId === book.id);
              const lastPage = prog?.lastPage || 1;
              const pct =
                book.totalPages > 0 ? Math.min(100, Math.round((lastPage / book.totalPages) * 100)) : 0;

              return (
                <button
                  key={book.id}
                  type="button"
                  onClick={() => handleOpenBook(book)}
                  className="mss-glass-card group flex flex-col overflow-hidden rounded-2xl text-left transition hover:-translate-y-0.5 hover:border-[#005F56] dark:hover:border-[#7DD6C9]"
                >
                  <div className="relative h-36 w-full overflow-hidden bg-[#EBEFED] dark:bg-[#262B2A]">
                    <img
                      src={getBookCoverImage(book)}
                      alt={book.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent p-3">
                      <span className="text-xs font-semibold text-white">{book.subjectName}</span>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <h3 className="font-display text-base font-bold text-[#181C1B] dark:text-white line-clamp-2 leading-snug">
                        {book.title}
                      </h3>
                      <p className="mt-1 text-xs text-[#3E4947] dark:text-[#BDC9C6]">
                        {isNe
                          ? `${toNepaliDigits(book.totalPages)} पेज · अफलाइन PDF`
                          : `${book.totalPages} pages · Offline PDF`}
                      </p>
                    </div>

                    <div className="mt-4 space-y-2 border-t border-[#BDC9C6]/50 pt-3 dark:border-[#3E4947]">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-[#3E4947] dark:text-[#BDC9C6]">
                        <span>
                          {isNe
                            ? `पेज ${toNepaliDigits(lastPage)} / ${toNepaliDigits(book.totalPages)}`
                            : `Page ${lastPage} / ${book.totalPages}`}
                        </span>
                        <span className="font-mono-num">{pct}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EBEFED] dark:bg-[#262B2A]">
                        <div
                          className="h-full rounded-full bg-[#005F56] dark:bg-[#7DD6C9]"
                          style={{ width: `${Math.max(pct, 6)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="mss-glass-card rounded-3xl border-dashed p-7 text-center">
            <BookOpen className="mx-auto h-8 w-8 text-[#005F56] dark:text-[#7DD6C9]" />
            <h3 className="mt-3 font-display text-lg font-bold text-[#181C1B] dark:text-white">
              {tr(`${gradeLabel} मा PDF किताब लोड गर्नुहोस्`, `Load PDF Textbooks for ${gradeLabel}`, 'پی ڈی ایف کتابیں لوڈ کریں')}
            </h3>
            <p className="mx-auto mt-1 max-w-md text-xs text-[#3E4947] dark:text-[#BDC9C6]">
              {tr(
                'नेपाल सरकारको कक्षा १–१० आधिकारिक किताब पुस्तकालयबाट १ क्लिकमा लोड गर्नुहोस्।',
                'Open the library to download or access official Nepal CDC Grade 1–10 textbooks.',
                'کتب خانے سے کتابیں کھولیں۔'
              )}
            </p>
            <button
              type="button"
              onClick={() => setActiveView('library')}
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#005F56] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#004E47] dark:bg-[#7DD6C9] dark:text-[#003732]"
            >
              <Download className="h-4 w-4" />
              <span>{tr('किताब पुस्तकालय खोल्नुहोस्', 'Open Book Library', 'کتب خانہ کھولیں')}</span>
            </button>
          </div>
        )}
      </section>

      {/* ===================================================================== */}
      {/* 4. STUDY TOOLS & PRACTICE DECK (CLEAN GRID)                           */}
      {/* ===================================================================== */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold text-[#181C1B] dark:text-white">
          {tr('अध्ययन उपकरण र अभ्यास', 'Study Tools & Practice', 'مطالعہ کے اوزار')}
        </h2>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {[
            {
              title: tr('टाइपिङ मास्टर', 'Typing Master', 'ٹائپنگ ماسٹر'),
              sub: tr('WPM गति र किबोर्ड अभ्यास', 'Speed, Accuracy & Drills', 'اسپیڈ اور کی بورڈ مشق'),
              icon: Keyboard,
              action: () =>
                onOpenComputerTab ? onOpenComputerTab('typing') : setActiveView('computer'),
            },
            {
              title: tr('कम्प्युटर पाठ (कक्षा १–१०)', 'Computer Lessons (1–10)', 'کمپیوٹر اسباق (۱–۱۰)'),
              sub: `${activeGradeComputer.completedLessons}/${activeGradeComputer.totalLessons} ${tr('पाठ पूरा', 'completed', 'مکمل')}`,
              icon: Monitor,
              action: () =>
                onOpenComputerTab ? onOpenComputerTab('lessons') : setActiveView('computer'),
            },
            {
              title: tr('अम्मा पारा (३०औँ पारा)', 'Amma Para (Juz 30)', 'عمّ پارہ (پارہ ۳۰)'),
              sub: tr('३७ सूरह · अडियो र अर्थ', '37 Surahs · Offline', '۳۷ سورتیں · آف لائن'),
              icon: BookMarked,
              action: () => setActiveView('amma-para'),
            },
            {
              title: tr('अलिफ बा र कायदा', 'Alif Ba & Qaida', 'الف با اور نورانی قاعدہ'),
              sub: tr('नुरानी कायदा · दुआहरू', 'Noorani Qaida · Duas', 'نورانی قاعدہ اور دعائیں'),
              icon: BookOpen,
              action: () => handleOpenUrduCard('alif-ba'),
            },
            {
              title: tr('नेपाली र English ग्रामर', 'Nepali & English Grammar', 'نیپالی اور انگلش گرامر'),
              sub: tr('व्याकरण, Tense र अभ्यास', 'Grammar, Tenses & Quiz', 'گرامر اور مشق'),
              icon: BookText,
              action: () => setActiveView('grammar'),
            },
            {
              title: tr('क्विज र गृहकार्य', 'Practice Quiz & Homework', 'کوئز اور ہوم ورک'),
              sub:
                pendingHomeworkCount > 0
                  ? `${pendingHomeworkCount} ${tr('गृहकार्य बाँकी', 'homework pending', 'ہوم ورک باقی')}`
                  : tr('अध्याय अनुसार प्रश्नोत्तरी', 'Chapter-wise Practice', 'سبق وار کوئز'),
              icon: pendingHomeworkCount > 0 ? ClipboardCheck : Trophy,
              action: () => setActiveView(pendingHomeworkCount > 0 ? 'homework' : 'exams'),
            },
            {
              title: tr('शब्दकोश (Dictionary)', 'Offline Dictionary', 'آف لائن لغت'),
              sub: 'English · नेपाली · اردو',
              icon: BookMarked,
              action: () => setActiveView('dictionary'),
            },
            {
              title: tr('गुणा तालिका २–२०', 'Math Tables 2–20', 'پہاڑے ۲ تا ۲۰'),
              sub: tr('आवाजसहित पहाड़ा', 'Audio Multiplication Tables', 'آڈیو پہاڑے'),
              icon: Calculator,
              action: () => setMathTableOpen((v) => !v),
              active: mathTableOpen,
            },
          ].map((tool) => (
            <button
              key={tool.title}
              type="button"
              onClick={tool.action}
              className={`mss-glass-card flex flex-col justify-between rounded-2xl p-4 text-left transition hover:-translate-y-0.5 hover:border-[#005F56] dark:hover:border-[#7DD6C9] ${
                tool.active ? 'ring-2 ring-[#005F56] dark:ring-[#7DD6C9]' : ''
              }`}
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EBEFED] text-[#005F56] dark:bg-[#262B2A] dark:text-[#7DD6C9]">
                <tool.icon className="h-5 w-5" />
              </div>
              <div className="mt-3">
                <h3 className="font-display text-sm sm:text-base font-bold text-[#181C1B] dark:text-white">
                  {tool.title}
                </h3>
                <p className="mt-0.5 text-[11px] text-[#3E4947] dark:text-[#BDC9C6]">{tool.sub}</p>
              </div>
            </button>
          ))}
        </div>

        {/* Inline Math Tables 2 to 20 Drawer */}
        {mathTableOpen && (() => {
          const tableSeqId = `table_seq_${activeTable.base}_${tableLang}`;
          const isTablePlaying =
            (voiceState.isSpeaking || voiceState.isLoadingAudio) &&
            voiceState.sequenceId === tableSeqId;

          const startTableSequence = (startIdx: number) => {
            const items = activeTable.rows.map((r) => ({
              id: `table_row_${activeTable.base}_${r.multiplier}`,
              text: tableLang === 'ne' ? r.spokenNe : r.spokenEn,
              language: tableLang,
            }));
            void speakSequenceHybrid({
              items,
              startIndex: startIdx,
              sequenceId: tableSeqId,
              pauseBetweenMs: 260,
            });
          };

          return (
            <div className="mss-glass-card rounded-3xl p-4 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#181C1B] dark:text-white">
                    {tableLang === 'ne' ? activeTable.titleNe : activeTable.titleEn}
                  </h3>
                  <p className="text-xs text-[#3E4947] dark:text-[#BDC9C6]">
                    {isNe ? 'कुनै पनि लाइन थिच्दा लगातार पढेर सुनाउँछ' : 'Tap any row to listen aloud'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-xl bg-[#EBEFED] p-1 dark:bg-[#262B2A]">
                    <button
                      type="button"
                      onClick={() => {
                        stopSpeaking();
                        setTableLang('en');
                      }}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                        tableLang === 'en' ? 'bg-white text-[#005F56] shadow-xs dark:bg-[#181C1B] dark:text-[#7DD6C9]' : 'text-[#3E4947] dark:text-[#BDC9C6]'
                      }`}
                    >
                      English
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        stopSpeaking();
                        setTableLang('ne');
                      }}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                        tableLang === 'ne' ? 'bg-white text-[#005F56] shadow-xs dark:bg-[#181C1B] dark:text-[#7DD6C9]' : 'text-[#3E4947] dark:text-[#BDC9C6]'
                      }`}
                    >
                      नेपाली
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (isTablePlaying) stopSpeaking();
                      else startTableSequence(0);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold text-white transition ${
                      isTablePlaying ? 'bg-rose-600 hover:bg-rose-700' : 'bg-[#005F56] hover:bg-[#004E47]'
                    }`}
                  >
                    {isTablePlaying ? <Square className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                    <span>{isTablePlaying ? (isNe ? 'रोक्नुहोस्' : 'Stop') : (isNe ? 'पूरा सुन्नुहोस्' : 'Listen All')}</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {MATH_TABLES_2_TO_20.map((t) => (
                  <button
                    key={t.base}
                    type="button"
                    onClick={() => {
                      stopSpeaking();
                      setSelectedTableBase(t.base);
                    }}
                    className={`h-9 min-w-[38px] rounded-xl font-mono-num text-xs font-bold transition ${
                      selectedTableBase === t.base
                        ? 'bg-[#005F56] text-white dark:bg-[#7DD6C9] dark:text-[#003732]'
                        : 'border border-[#BDC9C6] bg-white text-[#181C1B] hover:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C201F] dark:text-[#DFE3E1]'
                    }`}
                  >
                    {t.base}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {activeTable.rows.map((row, rowIdx) => {
                  const rowId = `table_row_${activeTable.base}_${row.multiplier}`;
                  const isActiveRow =
                    (voiceState.isSpeaking || voiceState.isLoadingAudio) &&
                    voiceState.activeId === rowId;
                  return (
                    <button
                      key={row.multiplier}
                      type="button"
                      onClick={() => startTableSequence(rowIdx)}
                      className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition ${
                        isActiveRow
                          ? 'border-[#005F56] bg-[#005F56] text-white'
                          : 'border-[#BDC9C6]/60 bg-white hover:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C201F]'
                      }`}
                    >
                      <span className={`font-mono-num text-sm font-bold ${isActiveRow ? 'text-white' : 'text-[#181C1B] dark:text-white'}`}>
                        {tableLang === 'ne' ? row.eqNe : row.eqEn}
                      </span>
                      <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${isActiveRow ? 'text-[#ACFFF2]' : 'text-[#005F56] dark:text-[#7DD6C9]'}`}>
                        {isActiveRow && <Volume2 className="h-3.5 w-3.5" />}
                        {tableLang === 'ne' ? row.spokenNe : row.spokenEn}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })()}
      </section>

      {/* ===================================================================== */}
      {/* 5. TODAY'S STUDY PLAN (STITCH DAILY GOAL CHECKLIST)                   */}
      {/* ===================================================================== */}
      <section className="mss-glass-card rounded-2xl sm:rounded-3xl p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#BDC9C6]/50 dark:border-[#3E4947]">
          <div>
            <h2 className="font-display text-lg font-bold text-[#181C1B] dark:text-white">
              {tr('आजको अध्ययन योजना', "Today's Study Plan", 'آج کا مطالعہ منصوبہ')}
            </h2>
            <p className="text-xs text-[#3E4947] dark:text-[#BDC9C6]">
              {tr('दैनिक लक्ष्य पूरा गर्न तलका पाठ छान्नुहोस्', 'Pick a daily focus module to stay on track', 'روزانہ ہدف پورا کریں')}
            </p>
          </div>
          <span className="font-mono-num text-xs font-semibold text-[#005F56] dark:text-[#7DD6C9]">
            {activeStudent?.dailyGoalMinutes || 45} min/day
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => setActiveView('library')}
            className="flex items-start gap-3 rounded-2xl border border-[#BDC9C6]/60 bg-[#F1F4F2] p-4 text-left transition hover:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C201F]"
          >
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#005F56] dark:text-[#7DD6C9]" />
            <div>
              <p className="text-sm font-bold text-[#181C1B] dark:text-white">
                {tr('नेपाल CDC पाठ्यपुस्तक', 'Nepal CDC Textbook', 'سی ڈی سی نصابی کتاب')}
              </p>
              <p className="mt-0.5 text-xs text-[#3E4947] dark:text-[#BDC9C6]">
                {cdcState.dailyPlan.nepaliMinutes + cdcState.dailyPlan.englishMinutes} min · {gradeLabel}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('science-knowledge')}
            className="flex items-start gap-3 rounded-2xl border border-[#BDC9C6]/60 bg-[#F1F4F2] p-4 text-left transition hover:border-[#844229] dark:border-[#3E4947] dark:bg-[#1C201F]"
          >
            <FlaskConical className="mt-0.5 h-5 w-5 shrink-0 text-[#844229] dark:text-[#FFB59C]" />
            <div>
              <p className="text-sm font-bold text-[#181C1B] dark:text-white">
                {tr('विज्ञान प्रयोग र क्विज', 'Science Lab & Quiz', 'سائنس لیب اور کوئز')}
              </p>
              <p className="mt-0.5 text-xs text-[#3E4947] dark:text-[#BDC9C6]">
                {cdcState.dailyPlan.seroferoMinutes} min · {tr('जीव, भौतिक र रसायन', 'Bio, Physics & Chem', 'حیاتیات و طبیعیات')}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('quran-nepali')}
            className="flex items-start gap-3 rounded-2xl border border-[#BDC9C6]/60 bg-[#F1F4F2] p-4 text-left transition hover:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C201F]"
          >
            <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[#005F56] dark:text-[#7DD6C9]" />
            <div>
              <p className="text-sm font-bold text-[#181C1B] dark:text-white">
                {tr('पवित्र कुरआन र दुआ', 'Quran & Daily Duas', 'قرآن اور روزانہ دعائیں')}
              </p>
              <p className="mt-0.5 text-xs text-[#3E4947] dark:text-[#BDC9C6]">
                15 min · {tr('नेपाली र उर्दू अनुवाद', 'Nepali & Urdu Translation', 'نیپالی اور اردو ترجمہ')}
              </p>
            </div>
          </button>
        </div>
      </section>
    </div>
  );
};
