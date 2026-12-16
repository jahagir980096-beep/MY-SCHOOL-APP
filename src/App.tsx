import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookMarked,
  BookOpen,
  BookText,
  Calculator,
  Calendar,
  Check,
  ChevronUp,
  ClipboardCheck,
  Download,
  Eye,
  EyeOff,
  FileQuestion,
  FileUp,
  Globe,
  GraduationCap,
  HardDrive,
  HelpCircle,
  Home,
  Info,
  Languages,
  Lock,
  LogOut,
  Maximize2,
  Menu,
  MessageSquareText,
  Minimize2,
  Monitor,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Sun,
  Trophy,
  UserCheck,
  X,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SchoolProvider, useSchool } from './context/SchoolContext';
import { AuthScreen } from './components/AuthScreen';
import { BrandLogo } from './components/BrandLogo';
import { ParentAuthLockModal } from './components/ParentAuthLockModal';
import { SmartCalculatorPanel, type CalculatorMode } from './components/SmartCalculatorPanel';
import { VoiceControlBar } from './components/VoiceControlBar';
import type { UrduQaidaTab } from './components/UrduQaidaView';
import { APP_INFO } from './lib/appInfo';
import { normalizeClassLabelForUi, resolveItemClassroomId } from './lib/classroomLogic';
import { getCdcSubjectMeta } from './lib/nepalCdcGrade1Data';
import { getNepalDateSnapshot } from './lib/nepalDateUtils';
import { PARENT_LOCK_MESSAGE_NE } from './lib/securityEngine';
import type { ActiveView, Book } from './types';

const StudentDashboard = lazy(() =>
  import('./components/StudentDashboard').then((m) => ({ default: m.StudentDashboard }))
);
const CdcSubjectWorkspace = lazy(() =>
  import('./components/CdcSubjectWorkspace').then((m) => ({ default: m.CdcSubjectWorkspace }))
);
const ComputerSubjectView = lazy(() =>
  import('./components/ComputerSubjectView').then((m) => ({ default: m.ComputerSubjectView }))
);
const DictionaryView = lazy(() =>
  import('./components/DictionaryView').then((m) => ({ default: m.DictionaryView }))
);
const UrduQaidaView = lazy(() =>
  import('./components/UrduQaidaView').then((m) => ({ default: m.UrduQaidaView }))
);
const AmmaParaView = lazy(() =>
  import('./components/AmmaParaView').then((m) => ({ default: m.AmmaParaView }))
);
const QuranNepaliBookView = lazy(() =>
  import('./components/QuranNepaliBookView').then((m) => ({ default: m.QuranNepaliBookView }))
);
const IslamicEducationView = lazy(() =>
  import('./components/IslamicEducationView').then((m) => ({ default: m.IslamicEducationView }))
);
const EducationDownloadCenterView = lazy(() =>
  import('./components/EducationDownloadCenterView').then((m) => ({
    default: m.EducationDownloadCenterView,
  }))
);
const GrammarStudioView = lazy(() =>
  import('./components/GrammarStudioView').then((m) => ({ default: m.GrammarStudioView }))
);
const ParentDashboard = lazy(() =>
  import('./components/ParentDashboard').then((m) => ({ default: m.ParentDashboard }))
);
const BookLibrary = lazy(() =>
  import('./components/BookLibrary').then((m) => ({ default: m.BookLibrary }))
);
const PdfLoaderView = lazy(() =>
  import('./components/PdfLoaderView').then((m) => ({ default: m.PdfLoaderView }))
);
const PdfReaderView = lazy(() =>
  import('./components/PdfReaderView').then((m) => ({ default: m.PdfReaderView }))
);
const AiTeacherView = lazy(() =>
  import('./components/AiTeacherView').then((m) => ({ default: m.AiTeacherView }))
);
const QuestionAnswerView = lazy(() =>
  import('./components/QuestionAnswerView').then((m) => ({ default: m.QuestionAnswerView }))
);
const PracticeExamView = lazy(() =>
  import('./components/PracticeExamView').then((m) => ({ default: m.PracticeExamView }))
);
const HomeworkView = lazy(() =>
  import('./components/HomeworkView').then((m) => ({ default: m.HomeworkView }))
);
const UpdateCenterView = lazy(() =>
  import('./components/UpdateCenterView').then((m) => ({ default: m.UpdateCenterView }))
);
const SetupGuideView = lazy(() =>
  import('./components/SetupGuideView').then((m) => ({ default: m.SetupGuideView }))
);
const AboutAppView = lazy(() =>
  import('./components/AboutAppView').then((m) => ({ default: m.AboutAppView }))
);

function WorkspaceShell() {
  const {
    user,
    profile,
    authLoading,
    effectiveRole,
    activeClassroom,
    activeView,
    setActiveView,
    canGoBack,
    canGoForward,
    goBack,
    goForward,
    activeCdcSubject,
    books,
    readingProgress,
    activeBookId,
    openBookReader,
    cdcState,
    theme,
    themeMode,
    toggleTheme,
    eyeProtection,
    toggleEyeProtection,
    exitParentMode,
    requestParentUnlock,
    activeStudent,
    logout,
    toastMessage,
    preferredLanguage,
    setPreferredLanguage,
    onlineAiStatus,
  } = useSchool();

  const isNe = preferredLanguage === 'ne';
  const isUr = preferredLanguage === 'ur';
  const tr = (ne: string, en: string, ur: string) => (isUr ? ur : isNe ? ne : en);

  const currentClassLabel = normalizeClassLabelForUi(
    activeClassroom?.name || activeStudent?.classLevel,
    activeClassroom?.gradeNumber || cdcState.nepalSettings.gradeLevel || 1
  );

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarLangMenuOpen, setSidebarLangMenuOpen] = useState(false);
  const [mobileLangMenuOpen, setMobileLangMenuOpen] = useState(false);
  const [librarySubjectFilter, setLibrarySubjectFilter] = useState<string | undefined>(undefined);
  const [urduTab, setUrduTab] = useState<UrduQaidaTab>('alif-ba');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [calculatorOpen, setCalculatorOpen] = useState(false);
  const [calculatorMode, setCalculatorMode] = useState<CalculatorMode>('normal');

  const languageOptions: Array<{
    code: 'ne' | 'en' | 'ur';
    nativeLabel: string;
    subLabel: string;
    shortLabel: string;
    isRtl?: boolean;
  }> = [
    { code: 'ne', nativeLabel: 'नेपाली', subLabel: 'Nepali', shortLabel: 'नेपाली' },
    { code: 'en', nativeLabel: 'English', subLabel: 'अङ्ग्रेजी', shortLabel: 'EN' },
    { code: 'ur', nativeLabel: 'اردو', subLabel: 'Urdu · उर्दू', shortLabel: 'اردو', isRtl: true },
  ];
  const activeLangOption =
    languageOptions.find((l) => l.code === preferredLanguage) || languageOptions[0];

  const nepalDate = useMemo(() => getNepalDateSnapshot(), []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // ignore if restricted by iframe sandbox
    }
  };

  // Only real loaded/downloaded PDF textbooks for the active class (zero dummy books!)
  const activeClassPdfBooks = useMemo(() => {
    const realBooks = books.filter(
      (b) => b.status !== 'archived' && !b.id.startsWith('book_starter_')
    );
    const scoped = activeClassroom
      ? realBooks.filter((b) => resolveItemClassroomId(b.classroomId) === activeClassroom.id)
      : realBooks;
    const priorityScore = (b: Book): number => {
      const s = `${b.subjectName} ${b.title}`.toLowerCase();
      if (/nepali|नेपाली/.test(s)) return 1;
      if (/english|अङ्ग्रेजी/.test(s)) return 2;
      if (/math|गणित/.test(s)) return 3;
      if (/serofero|सेरोफेरो|science|विज्ञान/.test(s)) return 4;
      if (/social|सामाजिक/.test(s)) return 5;
      return 10;
    };
    return [...scoped].sort((a, b) => priorityScore(a) - priorityScore(b));
  }, [books, activeClassroom]);

  useEffect(() => {
    const onKeyNav = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.key === 'ArrowLeft' && canGoBack) {
        e.preventDefault();
        goBack();
      } else if (e.key === 'ArrowRight' && canGoForward) {
        e.preventDefault();
        goForward();
      }
    };
    window.addEventListener('keydown', onKeyNav);
    return () => window.removeEventListener('keydown', onKeyNav);
  }, [canGoBack, canGoForward, goBack, goForward]);

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#EFF6FF] dark:bg-[#0B1120]">
        <div className="text-center">
          <div className="mx-auto flex justify-center">
            <BrandLogo size="xl" framed />
          </div>
          <p className="mt-3 font-display text-sm font-semibold text-slate-700 dark:text-slate-300">
            Loading MY SMART SCHOOL · Nepal CDC...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  const getBookNavIcon = (b: Book) => {
    const s = `${b.subjectName} ${b.title}`.toLowerCase();
    if (/nepali|नेपाली/.test(s)) return Languages;
    if (/math|गणित/.test(s)) return Calculator;
    if (/serofero|सेरोफेरो|science|विज्ञान/.test(s)) return Sparkles;
    return BookOpen;
  };

  const handleOpenClassPdfBook = (book: Book) => {
    const prog = readingProgress.find((p) => p.bookId === book.id);
    openBookReader(book.id, prog?.lastPage || 1);
    setMobileMenuOpen(false);
  };

  const toolNavItems: Array<{
    id: ActiveView;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    parentOnly?: boolean;
  }> = [
    {
      id: 'computer',
      label: tr('कम्प्युटर विषय (कक्षा १–१०)', 'Computer Subject (Class 1–10)', 'کمپیوٹر مضمون (کلاس ۱–۱۰)'),
      icon: Monitor,
    },
    {
      id: 'library',
      label: tr('किताब पुस्तकालय / PDF लोड', 'Book Library & PDF Download', 'کتب خانہ / پی ڈی ایف کتابیں'),
      icon: BookOpen,
    },
    {
      id: 'grammar',
      label: tr('नेपाली र English ग्रामर', 'Nepali & English Grammar', 'نیپالی اور انگلش گرامر'),
      icon: BookText,
    },
    {
      id: 'islamic-education',
      label: tr('इस्लामिक शिक्षा (कक्षा १–१०)', 'ISLAMIC EDUCATION (Class 1–10)', 'اسلامی تعلیم (کلاس ۱–۱۰)'),
      icon: Sparkles,
    },
    {
      id: 'download-center',
      label: tr('डाउनलोड र अफलाइन केन्द्र', 'Download Everything & Offline Hub', 'ڈاؤن لوڈ اور آف لائن مرکز'),
      icon: HardDrive,
    },
    {
      id: 'quran-nepali',
      label: tr('पवित्र कुरआन (नेपाली · اردو)', 'QURAN (Nepali & Urdu Translation)', 'قرآن مجید (نیپالی اور اردو ترجمہ)'),
      icon: BookOpen,
    },
    {
      id: 'amma-para',
      label: tr('अम्मा पारा (३०औँ पारा)', 'Amma Para (Juz 30)', 'عمّ پارہ (پارہ ۳۰)'),
      icon: BookMarked,
    },
    {
      id: 'ai-teacher',
      label: tr('डिजिटल शिक्षक', 'Digital Teacher', 'ڈیجیٹل استاد'),
      icon: MessageSquareText,
    },
    {
      id: 'homework',
      label: tr('गृहकार्य (Homework)', 'Homework', 'ہوم ورک'),
      icon: ClipboardCheck,
    },
    {
      id: 'exams',
      label: tr('क्विज र अभ्यास', 'Practice & Quiz', 'کوئز اور مشق'),
      icon: Trophy,
    },
    {
      id: 'dictionary',
      label: tr('शब्दकोश (EN·ने·اردو)', 'Dictionary (EN·ने·اردو)', 'لغت · ڈکشنری (اردو·ने·EN)'),
      icon: BookMarked,
    },
    {
      id: 'urdu-qaida',
      label: tr('उर्दू · अलिफ बा · कायदा', 'اردو · Alif Ba · Qaida', 'اردو · الف با · نورانی قاعدہ'),
      icon: BookOpen,
    },
    {
      id: 'pdf-loader',
      label: tr('PDF किताब अपलोड', 'Upload PDF Book', 'پی ڈی ایف کتاب اپ لوڈ'),
      icon: FileUp,
      parentOnly: true,
    },
    {
      id: 'parent',
      label: tr('अभिभावक ड्यासबोर्ड', 'Parent Dashboard', 'والدین ڈیش بورڈ'),
      icon: ShieldCheck,
      parentOnly: true,
    },
    {
      id: 'setup-guide',
      label: tr('Windows .EXE / .ZIP डाउनलोड', 'Download .EXE / .ZIP', 'ایپ / فائل ڈاؤن لوڈ'),
      icon: Download,
    },
    {
      id: 'about',
      label: tr('MY SMART SCHOOL बारे', 'About MY SMART SCHOOL', 'MY SMART SCHOOL کے بارے میں'),
      icon: Info,
    },
  ];

  const handleSelectNav = (id: ActiveView) => {
    const targetItem = toolNavItems.find((i) => i.id === id);
    if (targetItem?.parentOnly && effectiveRole !== 'parent') {
      setMobileMenuOpen(false);
      requestParentUnlock(PARENT_LOCK_MESSAGE_NE, () => setActiveView(id));
      return;
    }
    setActiveView(id);
    setMobileMenuOpen(false);
  };

  const handleTopParentClick = () => {
    if (effectiveRole === 'parent') {
      setActiveView('parent');
      return;
    }
    requestParentUnlock(PARENT_LOCK_MESSAGE_NE, () => setActiveView('parent'));
  };

  const handleTopStudentClick = () => {
    if (effectiveRole === 'parent') {
      void exitParentMode();
    } else {
      setActiveView('dashboard');
    }
  };

  const activeCdcMeta = getCdcSubjectMeta(activeCdcSubject);
  const activeReadingBook = activeBookId ? books.find((b) => b.id === activeBookId) : null;
  const viewTitleMap: Record<ActiveView, string> = {
    dashboard: tr(
      `आजको पढाइ · ${currentClassLabel}`,
      `Today's Study · ${currentClassLabel}`,
      `آج کا مطالعہ · ${currentClassLabel}`
    ),
    'cdc-subject': tr(
      `${activeCdcMeta.nameNe} — ${activeCdcMeta.officialTextbook}`,
      `${activeCdcMeta.nameEn} — ${activeCdcMeta.officialTextbook}`,
      `${activeCdcMeta.nameEn} — ${activeCdcMeta.officialTextbook}`
    ),
    computer: tr(
      'कम्प्युटर विषय (कक्षा १–१० · Offline)',
      'Computer Subject (Class 1–10 · Offline)',
      'کمپیوٹر مضمون (کلاس ۱–۱۰ · آف لائن)'
    ),
    grammar: tr(
      'नेपाली व्याकरण र English–नेपाली ग्रामर',
      'Nepali Grammar & English–Nepali Grammar',
      'نیپالی اور انگلش گرامر'
    ),
    'urdu-qaida': tr(
      'उर्दू · अलिफ बा · नूरानी कायदा',
      'اردو · Alif Ba · Noorani Qaida',
      'اردو · الف با · نورانی قاعدہ'
    ),
    'amma-para': tr(
      'अम्मा पारा (३०औँ पारा · नेपाली + اردو)',
      'Amma Para (Juz 30 · Nepali + Urdu)',
      'عمّ پارہ (پارہ ۳۰ · نیپالی اور اردو ترجمہ)'
    ),
    'quran-nepali': tr(
      'पवित्र कुरआन — नेपाली र उर्दू अनुवाद (११४ सूरह)',
      'HOLY QURAN — Nepali & Urdu Translation (114 Surahs)',
      'قرآن مجید — نیپالی اور اردو ترجمہ (۱۱۴ سورتیں)'
    ),
    'islamic-education': tr(
      'इस्लामिक शिक्षा — कक्षा १–१० (स्वतन्त्र मोड्युल)',
      'ISLAMIC EDUCATION (Class 1–10 · Independent Module)',
      'اسلامی تعلیم — کلاس ۱ تا ۱۰ (مکمل آف لائن)'
    ),
    'download-center': tr(
      'डाउनलोड र अफलाइन किताब केन्द्र (School + Islamic)',
      'Download Everything · Offline Library · Storage & Updates',
      'ڈاؤن لوڈ اور آف لائن کتب مرکز'
    ),
    dictionary: tr(
      'अफलाइन शब्दकोश (नेपाली · English · اردو)',
      'Offline Dictionary (English · नेपाली · اردو)',
      'آف لائن لغت / ڈکشنری (اردو · नेपाली · English)'
    ),
    'pdf-loader': tr('PDF किताब अपलोड गर्नुहोस्', 'Upload PDF Textbook', 'پی ڈی ایف کتاب اپ لوڈ کریں'),
    library: tr('डिजिटल किताब पुस्तकालय', 'Digital Book Library', 'ڈیجیٹل کتب خانہ'),
    reader: activeReadingBook
      ? `${activeReadingBook.subjectName} — ${activeReadingBook.title}`
      : tr('PDF किताब रिडर', 'PDF Textbook Reader', 'پی ڈی ایف کتاب ریڈر'),
    'ai-teacher': tr(
      `${currentClassLabel} डिजिटल शिक्षक`,
      `${currentClassLabel} Digital Teacher`,
      `${currentClassLabel} ڈیجیٹل استاد`
    ),
    qa: tr('प्रश्न र उत्तर', 'Question & Answers', 'سوال اور جواب'),
    exams: tr('क्विज र अभ्यास परीक्षा', 'Practice & Quiz', 'کوئز اور مشقی امتحان'),
    homework: tr('गृहकार्य (Homework)', 'Homework', 'ہوم ورک'),
    parent: tr('अभिभावक ड्यासबोर्ड', 'Parent Dashboard', 'والدین ڈیش بورڈ'),
    'update-center': tr('अफलाइन अपडेट केन्द्र', 'Offline Update Center', 'آف لائن اپ ڈیٹ مرکز'),
    'setup-guide': tr('Windows .EXE / .ZIP डाउनलोड', 'Windows .EXE / .ZIP Download', 'ایپ اور فائل ڈاؤن لوڈ'),
    about: tr('MY SMART SCHOOL बारे जानकारी', 'About MY SMART SCHOOL', 'MY SMART SCHOOL کے بارے میں'),
  };

  const dateChipText =
    cdcState.nepalSettings.calendarMode === 'ad'
      ? nepalDate.adFormatted
      : cdcState.nepalSettings.calendarMode === 'bs'
        ? nepalDate.bsFormattedNe
        : `${nepalDate.bsFormattedNe} · ${nepalDate.adFormatted}`;

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden w-full max-w-full overflow-x-clip bg-[#EFF6FF] text-slate-900 dark:bg-[#0B1120] dark:text-slate-100">
      <div className="flex min-h-screen lg:h-full w-full max-w-full">
        {/* Desktop Sidebar (260px pinned full-height — zero whole-page scroll clash) */}
        <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:h-full border-r border-sky-200/80 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex h-16 items-center gap-2.5 border-b border-sky-100 px-4 dark:border-slate-800">
            <BrandLogo size="md" />
            <div className="min-w-0">
              <span className="block font-display text-sm font-bold tracking-tight text-slate-900 dark:text-white truncate">
                MY SMART SCHOOL
              </span>
              <span className="flex items-center gap-1 text-[11px] font-medium">
                {onlineAiStatus.serverAiReady ? (
                  <>
                    <Globe className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-emerald-700 dark:text-emerald-400">
                      नेपाल पाठ्यक्रम · {currentClassLabel}
                    </span>
                  </>
                ) : (
                  <>
                    <HardDrive className="h-3 w-3 text-slate-500" />
                    <span className="text-slate-500 dark:text-slate-400">
                      Offline · {currentClassLabel}
                    </span>
                  </>
                )}
              </span>
            </div>
          </div>

          <nav className="flex-1 space-y-4 overflow-y-auto px-3 py-4">
            {/* Child Home */}
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => handleSelectNav('dashboard')}
                className={`flex w-full min-h-[42px] items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                  activeView === 'dashboard'
                    ? 'bg-blue-700 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-sky-50 hover:text-blue-800 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <Home className="h-4 w-4 shrink-0" />
                <span className="truncate">{tr('आजको पढाइ (गृह)', "Today's Study (Home)", 'آج کا مطالعہ (ہوم)')}</span>
              </button>
            </div>

            {/* Active Class Real Loaded PDF Textbooks */}
            <div>
              <p className="px-3 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {tr(`${currentClassLabel} का PDF किताबहरू`, `${currentClassLabel} PDF Books`, `${currentClassLabel} کی کتابیں`)}
              </p>
              <div className="space-y-1">
                {activeClassPdfBooks.length > 0 ? (
                  activeClassPdfBooks.map((book) => {
                    const active = activeView === 'reader' && activeBookId === book.id;
                    const BookIcon = getBookNavIcon(book);
                    return (
                      <button
                        key={book.id}
                        type="button"
                        onClick={() => handleOpenClassPdfBook(book)}
                        className={`flex w-full min-h-[44px] items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors ${
                          active
                            ? 'bg-sky-100 text-blue-800 font-bold dark:bg-blue-950/70 dark:text-blue-300'
                            : 'text-slate-700 hover:bg-sky-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                        }`}
                      >
                        <BookIcon className="h-4 w-4 shrink-0" />
                        <div className="min-w-0">
                          <span className="block truncate text-sm font-semibold leading-tight">
                            {book.subjectName}
                          </span>
                          <span className="block truncate text-[11px] text-slate-500 dark:text-slate-400">
                            {book.title}
                          </span>
                        </div>
                      </button>
                    );
                  })
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSelectNav('library')}
                    className="flex w-full min-h-[42px] items-center gap-2.5 rounded-xl border border-dashed border-sky-300 bg-sky-50/60 px-3 py-2 text-left text-xs font-semibold text-blue-700 hover:bg-sky-100 dark:border-slate-700 dark:bg-slate-800/60 dark:text-blue-300"
                  >
                    <FileUp className="h-4 w-4 shrink-0" />
                    <span className="truncate">
                      {isNe ? 'PDF किताब लोड गर्नुहोस्' : 'Load PDF Textbooks'}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* Learning Tools & Settings */}
            <div>
              <p className="px-3 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {tr('अध्ययन सामग्री र किताबहरू', 'Study Tools & Books', 'مطالعہ کے اوزار اور کتابیں')}
              </p>
              <div className="space-y-1">
                {toolNavItems.map((item) => {
                  const active =
                    activeView === item.id || (item.id === 'library' && activeView === 'reader');
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectNav(item.id)}
                      className={`flex w-full min-h-[40px] items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-blue-50 text-blue-800 font-semibold dark:bg-blue-950/60 dark:text-blue-300'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                      }`}
                    >
                      <item.icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </nav>

          {/* Sidebar Bottom Language Chooser (Upward Popup Menu: Nepali / English / Urdu) */}
          <div className="relative border-t border-sky-100 px-3 pt-2.5 pb-1 dark:border-slate-800">
            {sidebarLangMenuOpen && (
              <div className="absolute bottom-full inset-x-3 mb-1.5 z-50 rounded-xl border border-sky-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-800">
                <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-400">
                  {tr('भाषा छान्नुहोस्', 'Select Language', 'زبان منتخب کریں')}
                </p>
                {languageOptions.map((opt) => {
                  const isActive = preferredLanguage === opt.code;
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => {
                        setPreferredLanguage(opt.code);
                        setSidebarLangMenuOpen(false);
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition-colors ${
                        isActive
                          ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700/70'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span
                          dir={opt.isRtl ? 'rtl' : 'ltr'}
                          style={opt.isRtl ? { fontFamily: "'Noto Nastaliq Urdu', 'Noto Naskh Arabic', serif" } : undefined}
                          className={opt.isRtl ? 'text-sm font-bold leading-none' : 'font-bold'}
                        >
                          {opt.nativeLabel}
                        </span>
                        <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                          ({opt.subLabel})
                        </span>
                      </span>
                      {isActive && <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />}
                    </button>
                  );
                })}
              </div>
            )}
            <button
              type="button"
              onClick={() => setSidebarLangMenuOpen((open) => !open)}
              className="flex w-full items-center justify-between gap-2 rounded-xl border border-sky-200/80 bg-sky-50/70 px-3 py-2 text-xs font-bold text-slate-800 hover:bg-sky-100/80 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <span className="flex items-center gap-2 min-w-0">
                <Languages className="h-4 w-4 shrink-0 text-blue-700 dark:text-blue-400" />
                <span className="truncate">
                  {tr('भाषा:', 'Language:', 'زبان:')}{' '}
                  <span
                    dir={activeLangOption.isRtl ? 'rtl' : 'ltr'}
                    className="text-blue-700 dark:text-blue-300"
                  >
                    {activeLangOption.nativeLabel}
                  </span>
                </span>
              </span>
              <ChevronUp
                className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                  sidebarLangMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>

          <div className="border-t border-sky-100 p-3.5 dark:border-slate-800">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                  {effectiveRole === 'student' && activeStudent
                    ? activeStudent.name
                    : profile?.displayName || user.displayName}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {effectiveRole === 'parent'
                    ? tr('अभिभावक मोड', 'Parent Mode', 'والدین موڈ')
                    : tr(`${currentClassLabel} विद्यार्थी`, `${currentClassLabel} Student`, `${currentClassLabel} طالب علم`)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void logout()}
                title={tr('लगआउट गर्नुहोस्', 'Sign out to Login Screen', 'لاگ آؤٹ کریں')}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-slate-800"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              className="fixed inset-0 bg-slate-950/60"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="fixed inset-y-0 left-0 flex w-[min(18rem,86vw)] flex-col bg-white dark:bg-slate-900 shadow-xl">
              <div className="flex h-14 items-center justify-between border-b border-slate-200 px-4 dark:border-slate-800">
                <div className="flex items-center gap-2 min-w-0">
                  <BrandLogo size="xs" />
                  <span className="font-display text-sm font-bold text-blue-700 dark:text-blue-400 truncate">
                    MY SMART SCHOOL
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg p-1.5 text-slate-500"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="flex-1 space-y-3 p-3 overflow-y-auto">
                <button
                  type="button"
                  onClick={() => handleSelectNav('dashboard')}
                  className={`flex w-full min-h-[44px] items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold ${
                    activeView === 'dashboard'
                      ? 'bg-blue-700 text-white'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <Home className="h-4 w-4 shrink-0" />
                  <span>{tr('आजको पढाइ (गृह)', "Today's Study (Home)", 'آج کا مطالعہ (ہوم)')}</span>
                </button>

                <div>
                  <p className="px-2 pb-1 text-[11px] font-bold uppercase text-slate-400">
                    {tr(`${currentClassLabel} का PDF किताबहरू`, `${currentClassLabel} PDF Books`, `${currentClassLabel} کی کتابیں`)}
                  </p>
                  <div className="space-y-1">
                    {activeClassPdfBooks.length > 0 ? (
                      activeClassPdfBooks.map((book) => {
                        const BookIcon = getBookNavIcon(book);
                        return (
                          <button
                            key={book.id}
                            type="button"
                            onClick={() => handleOpenClassPdfBook(book)}
                            className={`flex w-full min-h-[44px] items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-semibold ${
                              activeView === 'reader' && activeBookId === book.id
                                ? 'bg-sky-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                                : 'text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            <BookIcon className="h-4 w-4 shrink-0" />
                            <span className="truncate">{book.subjectName} — {book.title}</span>
                          </button>
                        );
                      })
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSelectNav('library')}
                        className="flex w-full min-h-[42px] items-center gap-2.5 rounded-xl border border-dashed border-sky-300 bg-sky-50/70 px-3 py-2 text-xs font-semibold text-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-300"
                      >
                        <FileUp className="h-4 w-4 shrink-0" />
                        <span>{tr('PDF किताब लोड गर्नुहोस्', 'Load PDF Textbooks', 'پی ڈی ایف کتابیں کھولیں')}</span>
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <p className="px-2 pb-1 text-[11px] font-bold uppercase text-slate-400">
                    {tr('अध्ययन सामग्री र किताबहरू', 'Tools & Textbooks', 'مطالعہ کے اوزار اور کتابیں')}
                  </p>
                  <div className="space-y-1">
                    {toolNavItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectNav(item.id)}
                        className={`flex w-full min-h-[42px] items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium ${
                          activeView === item.id
                            ? 'bg-blue-50 text-blue-800 font-semibold dark:bg-blue-950/60 dark:text-blue-300'
                            : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <item.icon className="h-4 w-4 shrink-0" />
                        <span>{item.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </nav>

              {/* Mobile Drawer Bottom Language Chooser (Upward Popup Menu) */}
              <div className="relative border-t border-slate-200 px-3 pt-2.5 pb-1 dark:border-slate-800">
                {mobileLangMenuOpen && (
                  <div className="absolute bottom-full inset-x-3 mb-1.5 z-50 rounded-xl border border-sky-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-800">
                    <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {tr('भाषा छान्नुहोस्', 'Select Language', 'زبان منتخب کریں')}
                    </p>
                    {languageOptions.map((opt) => {
                      const isActive = preferredLanguage === opt.code;
                      return (
                        <button
                          key={opt.code}
                          type="button"
                          onClick={() => {
                            setPreferredLanguage(opt.code);
                            setMobileLangMenuOpen(false);
                          }}
                          className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2.5 text-left text-xs font-semibold transition-colors ${
                            isActive
                              ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700/70'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <span
                              dir={opt.isRtl ? 'rtl' : 'ltr'}
                              style={opt.isRtl ? { fontFamily: "'Noto Nastaliq Urdu', 'Noto Naskh Arabic', serif" } : undefined}
                              className={opt.isRtl ? 'text-sm font-bold leading-none' : 'font-bold'}
                            >
                              {opt.nativeLabel}
                            </span>
                            <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                              ({opt.subLabel})
                            </span>
                          </span>
                          {isActive && <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />}
                        </button>
                      );
                    })}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setMobileLangMenuOpen((open) => !open)}
                  className="flex w-full items-center justify-between gap-2 rounded-xl border border-sky-200/80 bg-sky-50/70 px-3 py-2.5 text-xs font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Languages className="h-4 w-4 shrink-0 text-blue-700 dark:text-blue-400" />
                    <span className="truncate">
                      {tr('भाषा:', 'Language:', 'زبان:')}{' '}
                      <span className="text-blue-700 dark:text-blue-300">{activeLangOption.nativeLabel}</span>
                    </span>
                  </span>
                  <ChevronUp
                    className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                      mobileLangMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              </div>

              <div className="border-t border-slate-200 p-3 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  {tr('लगइन स्क्रिनमा फर्कनुहोस्', 'Sign Out to Login Screen', 'لاگ ان اسکرین پر واپس جائیں')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Content Area (Desktop Full-Screen Shell: Pinned Header + Single Scrollable Workspace) */}
        <div className="flex min-w-0 w-full max-w-full flex-1 flex-col lg:h-full lg:overflow-hidden">
          {/* Top Header Bar (Responsive 2-row on Mobile, pinned 1-row on Desktop) */}
          <header className="sticky top-0 lg:static z-30 shrink-0 w-full border-b border-sky-200/70 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
            <div className="flex h-13 sm:h-14 items-center justify-between gap-2 px-2.5 sm:px-6">
              <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
                  aria-label="Open menu"
                >
                  <Menu className="h-5 w-5" />
                </button>

                {/* Universal Back & Forward Navigation Buttons */}
                <div
                  className="flex shrink-0 items-center gap-0.5 rounded-xl border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800/80"
                  role="group"
                  aria-label="Page navigation history"
                >
                  <button
                    type="button"
                    onClick={goBack}
                    disabled={!canGoBack}
                    title="पछाडि जानुहोस् (Back · Alt+←)"
                    aria-label="Go back"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 transition-colors hover:bg-white hover:text-blue-700 disabled:opacity-35 disabled:hover:bg-transparent dark:text-slate-200 dark:hover:bg-slate-700 dark:hover:text-blue-300"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={goForward}
                    disabled={!canGoForward}
                    title="अगाडि जानुहोस् (Forward · Alt+→)"
                    aria-label="Go forward"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 transition-colors hover:bg-white hover:text-blue-700 disabled:opacity-35 disabled:hover:bg-transparent dark:text-slate-200 dark:hover:bg-slate-700 dark:hover:text-blue-300"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handleSelectNav('dashboard')}
                  title="MY SMART SCHOOL"
                  className="flex shrink-0 items-center rounded-lg p-0.5 hover:bg-sky-50 dark:hover:bg-slate-800"
                >
                  <BrandLogo size="xs" />
                </button>

                <div className="min-w-0 flex-1">
                  <p className="font-display text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 truncate">
                    {viewTitleMap[activeView]}
                  </p>
                  <p className="hidden md:flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                    <Calendar className="h-3 w-3 shrink-0 text-blue-600 dark:text-blue-400" />
                    <span>{dateChipText}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                {/* Normal & Scientific Calculator Toggle (Auto-Adjusting Split Display) */}
                <button
                  type="button"
                  onClick={() => setCalculatorOpen((open) => !open)}
                  aria-pressed={calculatorOpen}
                  title={isNe ? 'क्याल्कुलेटर खोल्नुहोस् / बन्द गर्नुहोस् (Normal & Scientific)' : 'Toggle Normal & Scientific Calculator'}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold transition-colors whitespace-nowrap ${
                    calculatorOpen
                      ? 'border-blue-700 bg-blue-700 text-white shadow-xs'
                      : 'border-sky-200 bg-sky-50/90 text-blue-800 hover:bg-sky-100 dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300 dark:hover:bg-slate-700'
                  }`}
                >
                  <Calculator className="h-4 w-4 shrink-0" />
                  <span className="hidden sm:inline">{isNe ? 'क्याल्कुलेटर' : 'Calculator'}</span>
                </button>

                {/* Language Switcher (Desktop row: Nepali / English / Urdu) */}
                <div className="hidden md:flex items-center gap-0.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => setPreferredLanguage('ne')}
                    className={`h-8 rounded-lg px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      preferredLanguage === 'ne'
                        ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-700 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                    }`}
                  >
                    नेपाली
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreferredLanguage('en')}
                    className={`h-8 rounded-lg px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      preferredLanguage === 'en'
                        ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-700 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                    }`}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreferredLanguage('ur')}
                    className={`h-8 rounded-lg px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      preferredLanguage === 'ur'
                        ? 'bg-white text-emerald-700 shadow-xs dark:bg-slate-700 dark:text-emerald-300'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                    }`}
                  >
                    اردو
                  </button>
                </div>

                {/* Global Voice Speed & Mode Control */}
                <VoiceControlBar variant="compact" />

                {/* Desktop Mode Switcher: PARENT CONTROL MODE vs CHILD LEARNING MODE */}
                <div className="hidden md:flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={handleTopParentClick}
                    title={effectiveRole === 'parent' ? 'Parent Control Mode Active' : 'Unlock Parent Control Mode'}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      effectiveRole === 'parent'
                        ? 'bg-blue-700 text-white shadow-xs'
                        : 'text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    {effectiveRole === 'parent' ? (
                      <ShieldCheck className="h-3.5 w-3.5" />
                    ) : (
                      <Lock className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {effectiveRole === 'parent'
                        ? isNe
                          ? 'अभिभावक मोड'
                          : 'Parent Control'
                        : isNe
                          ? 'अभिभावक लक'
                          : 'Parent Lock'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={handleTopStudentClick}
                    title={
                      effectiveRole === 'parent'
                        ? isNe
                          ? 'विद्यार्थी मोडमा जानुहोस्'
                          : 'Exit Parent Mode → Child Learning Mode'
                        : isNe
                          ? 'विद्यार्थी पढाइ मोड सक्रिय'
                          : 'Child Learning Mode Active'
                    }
                    className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      effectiveRole === 'student'
                        ? 'bg-sky-600 text-white shadow-xs'
                        : 'text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    <UserCheck className="h-3.5 w-3.5" />
                    <span>
                      {effectiveRole === 'parent'
                        ? isNe
                          ? 'विद्यार्थी मोड'
                          : 'Exit → Child Mode'
                        : isNe
                          ? 'विद्यार्थी पढाइ'
                          : 'Child Learning'}
                    </span>
                  </button>
                </div>

                {/* Kids Eye Protection Toggle (ON by default) */}
                <button
                  type="button"
                  onClick={toggleEyeProtection}
                  title={
                    eyeProtection
                      ? isNe
                        ? 'बालबालिकाको आँखा सुरक्षा मोड चालु छ (बन्द गर्न थिच्नुहोस्)'
                        : 'Kids Eye Protection Mode ON (Click to turn off)'
                      : isNe
                        ? 'आँखा सुरक्षा मोड चालु गर्नुहोस्'
                        : 'Turn ON Kids Eye Protection Mode'
                  }
                  aria-label="Toggle Kids Eye Protection Mode"
                  className={`hidden sm:inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-bold transition-colors ${
                    eyeProtection
                      ? 'border-amber-400 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {eyeProtection ? <Eye className="h-4 w-4 text-amber-600 dark:text-amber-300" /> : <EyeOff className="h-4 w-4" />}
                  <span className="hidden xl:inline">
                    {isNe ? (eyeProtection ? 'आँखा सुरक्षा' : 'आँखा बन्द') : eyeProtection ? 'Eye Care' : 'Eye Off'}
                  </span>
                </button>

                {/* 3-Way System Auto / White / Dark Theme Toggle */}
                <button
                  type="button"
                  onClick={toggleTheme}
                  title={
                    themeMode === 'system'
                      ? isNe
                        ? `सिस्टम Auto मोड (${theme === 'dark' ? 'डार्क' : 'वाइट'}) — बदल्न थिच्नुहोस्`
                        : `System Auto Theme (${theme === 'dark' ? 'Dark' : 'White'}) — Click to switch`
                      : themeMode === 'light'
                        ? isNe
                          ? 'वाइट मोड (Light) — डार्क मोडका लागि थिच्नुहोस्'
                          : 'White / Light Mode — Click for Dark'
                        : isNe
                          ? 'डार्क मोड — सिस्टम Auto का लागि थिच्नुहोस्'
                          : 'Dark Mode — Click for System Auto'
                  }
                  aria-label="Switch theme mode: System Auto, Light, or Dark"
                  className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {themeMode === 'system' ? (
                    <Monitor className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  ) : themeMode === 'dark' ? (
                    <Moon className="h-4 w-4 text-indigo-400" />
                  ) : (
                    <Sun className="h-4 w-4 text-amber-500" />
                  )}
                  <span className="hidden sm:inline text-[11px]">
                    {themeMode === 'system'
                      ? isNe
                        ? 'Auto'
                        : 'Auto'
                      : themeMode === 'light'
                        ? isNe
                          ? 'वाइट'
                          : 'Light'
                        : isNe
                          ? 'डार्क'
                          : 'Dark'}
                  </span>
                </button>

                {/* Desktop Full-Screen Toggle Button (F11) */}
                <button
                  type="button"
                  onClick={() => void toggleFullscreen()}
                  title={isFullscreen ? 'Exit Full Screen (F11)' : 'Full Screen Mode (F11)'}
                  aria-label="Toggle Full Screen"
                  className="hidden lg:inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-blue-700 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Mobile Utility Row (< md): Language + Kids Eye Care + Parent/Child switcher aligned cleanly without overflow */}
            <div className="flex md:hidden items-center justify-between gap-1.5 border-t border-sky-100 bg-sky-50/50 px-2.5 py-1.5 dark:border-slate-800 dark:bg-slate-900/90">
              <div className="flex items-center gap-1.5">
                <div className="flex items-center gap-0.5 rounded-lg bg-slate-200/70 p-0.5 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => setPreferredLanguage('ne')}
                    className={`h-7 rounded-md px-2 text-[11px] font-semibold transition-colors ${
                      preferredLanguage === 'ne'
                        ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-700 dark:text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    नेपाली
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreferredLanguage('en')}
                    className={`h-7 rounded-md px-2 text-[11px] font-semibold transition-colors ${
                      preferredLanguage === 'en'
                        ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-700 dark:text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreferredLanguage('ur')}
                    className={`h-7 rounded-md px-2 text-[11px] font-semibold transition-colors ${
                      preferredLanguage === 'ur'
                        ? 'bg-white text-emerald-700 shadow-xs dark:bg-slate-700 dark:text-emerald-300'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    اردو
                  </button>
                </div>

                {/* Mobile 1-tap Kids Eye Protection Button */}
                <button
                  type="button"
                  onClick={toggleEyeProtection}
                  className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-[11px] font-bold transition-colors ${
                    eyeProtection
                      ? 'border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200'
                      : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {eyeProtection ? <Eye className="h-3 w-3 text-amber-600 dark:text-amber-300" /> : <EyeOff className="h-3 w-3" />}
                  <span>{tr('आँखा', 'Eye', 'آنکھ')}</span>
                </button>
              </div>

              <div className="flex items-center gap-0.5 rounded-lg bg-slate-200/70 p-0.5 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={handleTopParentClick}
                  className={`inline-flex h-7 items-center gap-1 rounded-md px-2 text-[11px] font-semibold transition-colors ${
                    effectiveRole === 'parent'
                      ? 'bg-blue-700 text-white shadow-xs'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {effectiveRole === 'parent' ? (
                    <ShieldCheck className="h-3 w-3" />
                  ) : (
                    <Lock className="h-3 w-3" />
                  )}
                  <span>{tr('अभिभावक', 'Parent', 'والدین')}</span>
                </button>
                <button
                  type="button"
                  onClick={handleTopStudentClick}
                  className={`inline-flex h-7 items-center gap-1 rounded-md px-2 text-[11px] font-semibold transition-colors ${
                    effectiveRole === 'student'
                      ? 'bg-sky-600 text-white shadow-xs'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <UserCheck className="h-3 w-3" />
                  <span>{tr('विद्यार्थी', 'Child', 'طالب علم')}</span>
                </button>
              </div>
            </div>
          </header>

          {/* Responsive Auto-Adjusting Split Workspace: Dashboard shrinks smoothly when Calculator is ON and restores 100% Full Screen when OFF */}
          <div className="flex flex-1 min-h-0 min-w-0 flex-col lg:flex-row lg:overflow-hidden">
          <div className="flex flex-1 min-h-0 min-w-0 flex-col lg:overflow-y-auto lg:overscroll-contain">
          <main className="mx-auto w-full min-w-0 max-w-[1440px] flex-1 px-3 py-4 pb-24 sm:px-6 sm:py-5 lg:pb-6">
            <Suspense
              fallback={
                <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-sky-200/70 bg-white/80 p-8 text-center dark:border-slate-800 dark:bg-slate-900/70">
                  <div className="h-8 w-8 animate-spin rounded-full border-3 border-blue-600 border-t-transparent" />
                  <p className="mt-3 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    लोड हुँदैछ... (Loading workspace...)
                  </p>
                </div>
              }
            >
              {activeView === 'dashboard' && (
                <StudentDashboard
                  onSelectSubject={(subId) => {
                    setLibrarySubjectFilter(subId);
                    setActiveView('library');
                  }}
                  onOpenUrduSection={(tab) => {
                    if (tab === 'amma-para') {
                      setActiveView('amma-para');
                      return;
                    }
                    setUrduTab(tab);
                    setActiveView('urdu-qaida');
                  }}
                />
              )}
              {activeView === 'cdc-subject' && <CdcSubjectWorkspace />}
              {activeView === 'computer' && <ComputerSubjectView />}
              {activeView === 'grammar' && <GrammarStudioView />}
              {activeView === 'urdu-qaida' && <UrduQaidaView initialTab={urduTab} />}
              {activeView === 'amma-para' && <AmmaParaView />}
              {activeView === 'quran-nepali' && (
                <QuranNepaliBookView onExitReader={() => setActiveView('dashboard')} />
              )}
              {activeView === 'islamic-education' && <IslamicEducationView />}
              {activeView === 'download-center' && <EducationDownloadCenterView />}
              {activeView === 'dictionary' && <DictionaryView />}
              {activeView === 'pdf-loader' && effectiveRole === 'parent' && <PdfLoaderView />}
              {activeView === 'library' && (
                <BookLibrary
                  initialSubjectId={librarySubjectFilter}
                  onOpenUrduSection={(tab) => {
                    if (tab === 'amma-para') {
                      setActiveView('amma-para');
                      return;
                    }
                    setUrduTab(tab);
                    setActiveView('urdu-qaida');
                  }}
                />
              )}
              {activeView === 'reader' && <PdfReaderView />}
              {activeView === 'ai-teacher' && <AiTeacherView />}
              {activeView === 'qa' && <QuestionAnswerView />}
              {activeView === 'exams' && <PracticeExamView />}
              {activeView === 'homework' && <HomeworkView />}
              {activeView === 'parent' && effectiveRole === 'parent' && <ParentDashboard />}
              {activeView === 'update-center' && effectiveRole === 'parent' && <UpdateCenterView />}
              {activeView === 'setup-guide' && <SetupGuideView />}
              {activeView === 'about' && <AboutAppView />}
            </Suspense>
          </main>

          {/* Permanent App Footer with Developer Credit */}
          <footer className="mt-auto border-t border-sky-200/70 bg-white/85 px-4 py-2.5 pb-18 sm:px-6 lg:pb-2.5 dark:border-slate-800 dark:bg-slate-900/85">
            <div className="mx-auto flex max-w-[1440px] flex-col gap-1.5 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
              <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs text-slate-600 sm:justify-start dark:text-slate-400">
                <span className="font-display font-bold text-slate-800 dark:text-slate-200">
                  {APP_INFO.appName}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  {APP_INFO.developerCredit}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Developer Contact:{' '}
                  <a
                    href={APP_INFO.developerPhoneHref}
                    className="font-mono-num font-semibold text-blue-700 hover:underline dark:text-blue-400"
                  >
                    {APP_INFO.developerContact}
                  </a>
                </span>
              </div>
              <div className="flex items-center justify-center gap-3 text-xs sm:justify-end">
                <span className="font-mono-num text-[11px] text-slate-500 dark:text-slate-400">
                  v{APP_INFO.version}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveView('about')}
                  className="font-semibold text-blue-700 hover:underline dark:text-blue-400"
                >
                  About MY SMART SCHOOL
                </button>
              </div>
            </div>
          </footer>
          </div>

          <SmartCalculatorPanel
            isOpen={calculatorOpen}
            mode={calculatorMode}
            onModeChange={setCalculatorMode}
            onClose={() => setCalculatorOpen(false)}
            isNe={isNe}
          />
          </div>

          {/* Mobile Bottom Navigation */}
          <nav className="safe-bottom-nav fixed bottom-0 inset-x-0 z-30 grid w-full grid-cols-5 border-t border-sky-200 bg-white/95 backdrop-blur lg:hidden dark:border-slate-800 dark:bg-slate-900/95">
            <button
              type="button"
              onClick={() => setActiveView('dashboard')}
              className={`flex min-h-[54px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[10px] sm:text-[11px] font-semibold ${
                activeView === 'dashboard'
                  ? 'text-blue-700 dark:text-blue-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Home className="h-4 w-4 shrink-0" />
              <span className="max-w-full truncate">{tr('गृह', 'Home', 'ہوم')}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('library')}
              className={`flex min-h-[54px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[10px] sm:text-[11px] font-semibold ${
                activeView === 'library' || activeView === 'reader'
                  ? 'text-blue-700 dark:text-blue-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <BookOpen className="h-4 w-4 shrink-0" />
              <span className="max-w-full truncate">{tr('किताब', 'Books', 'کتابیں')}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('grammar')}
              className={`flex min-h-[54px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[10px] sm:text-[11px] font-semibold ${
                activeView === 'grammar'
                  ? 'text-indigo-600 dark:text-indigo-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <BookText className="h-4 w-4 shrink-0" />
              <span className="max-w-full truncate">{tr('ग्रामर', 'Grammar', 'گرامر')}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('exams')}
              className={`flex min-h-[54px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[10px] sm:text-[11px] font-semibold ${
                activeView === 'exams'
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Trophy className="h-4 w-4 shrink-0" />
              <span className="max-w-full truncate">{tr('क्विज', 'Quiz', 'کوئز')}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('ai-teacher')}
              className={`flex min-h-[54px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[10px] sm:text-[11px] font-semibold ${
                activeView === 'ai-teacher'
                  ? 'text-blue-700 dark:text-blue-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <MessageSquareText className="h-4 w-4 shrink-0" />
              <span className="max-w-full truncate">{tr('शिक्षक', 'Teacher', 'استاد')}</span>
            </button>
          </nav>
        </div>
      </div>

      {/* Kids Eye Protection Warm Anti-Blue-Light Overlay (Non-blocking, ON by default) */}
      {eyeProtection && <div className="eye-protection-overlay no-print" aria-hidden="true" />}

      {/* Global Parent Authentication Lock Modal */}
      <ParentAuthLockModal />

      {toastMessage && (
        <div className="fixed bottom-16 inset-x-3 sm:inset-x-auto sm:right-4 z-50 rounded-xl border border-slate-200 bg-slate-900 px-4 py-2.5 text-center sm:text-left text-xs font-medium text-white shadow-lg lg:bottom-5 dark:border-slate-700 dark:bg-white dark:text-slate-900">
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SchoolProvider>
        <WorkspaceShell />
      </SchoolProvider>
    </ErrorBoundary>
  );
}
