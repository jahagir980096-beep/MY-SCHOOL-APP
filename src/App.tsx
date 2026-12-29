import React, { Suspense, useEffect, useMemo, useState } from 'react';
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
  Eye,
  EyeOff,
  FileUp,
  FlaskConical,
  Gamepad2,
  GitBranch,
  Globe,
  Hand,
  HardDrive,
  Home,
  Info,
  Languages,
  Lock,
  LogOut,
  Maximize2,
  Menu,
  MessageSquareText,
  Mic,
  Minimize2,
  Monitor,
  Moon,
  NotebookPen,
  Scale,
  Search,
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
import { SuperAdminLoginPortal } from './components/SuperAdminLoginPortal';
import { BrandLogo } from './components/BrandLogo';
import { ParentAuthLockModal } from './components/ParentAuthLockModal';
import { SmartCalculatorPanel, type CalculatorMode } from './components/SmartCalculatorPanel';
import { VoiceControlBar } from './components/VoiceControlBar';
import { GlobalQuranHeaderPlayer } from './components/GlobalQuranHeaderPlayer';
import { FastVoiceAssistant } from './components/FastVoiceAssistant';
import type { DetectedLang, VoiceCommandId } from './lib/voiceAssistantEngine';
import type { ComputerWorkspaceTab } from './components/ComputerSubjectView';
import type { UrduQaidaTab } from './components/UrduQaidaView';
import { APP_INFO } from './lib/appInfo';
import { normalizeClassLabelForUi, resolveItemClassroomId } from './lib/classroomLogic';
import { getCdcSubjectMeta } from './lib/nepalCdcGrade1Data';
import { getNepalDateSnapshot } from './lib/nepalDateUtils';
import type { HamroPatroCalendarPayload } from './lib/hamroPatroParser';
import {
  getCachedCalendarPayload,
  getTodayHolidayHeadline,
  loadCalendarSyncSettings,
  syncNepaliCalendarFromHamroPatro,
} from './lib/nepaliCalendarSync';
import { PARENT_LOCK_MESSAGE_NE } from './lib/securityEngine';
import type { ActiveView, Book } from './types';

import { StudentDashboard } from './components/StudentDashboard';
import { CdcSubjectWorkspace } from './components/CdcSubjectWorkspace';
import { ScienceKnowledgeView } from './components/ScienceKnowledgeView';
import { ComputerSubjectView } from './components/ComputerSubjectView';
import { GitGithubCodingLab } from './components/computer/GitGithubCodingLab';
import { GamesArcadeView } from './components/GamesArcadeView';
import { HelloEnglishView } from './components/HelloEnglishView';
import { AllInOneBookView } from './components/AllInOneBookView';
import { DictionaryView } from './components/DictionaryView';
import { UrduQaidaView } from './components/UrduQaidaView';
import { AmmaParaView } from './components/AmmaParaView';
import { QuranNepaliBookView } from './components/QuranNepaliBookView';
import { IslamicEducationView } from './components/IslamicEducationView';
import { NamazGuideView } from './components/NamazGuideView';
import { ArabiHindiKoshView } from './components/ArabiHindiKoshView';
import { ArabicCounting1000View } from './components/ArabicCounting1000View';
import { EducationDownloadCenterView } from './components/EducationDownloadCenterView';
import { GrammarStudioView } from './components/GrammarStudioView';
import { NepaliSignLanguageView } from './components/NepaliSignLanguageView';
import { NepaliCalendarView } from './components/NepaliCalendarView';
import { NepalSambidhanView } from './components/NepalSambidhanView';
import { ParentDashboard } from './components/ParentDashboard';
import { BookLibrary } from './components/BookLibrary';
import { PdfLoaderView } from './components/PdfLoaderView';
import { PdfReaderView } from './components/PdfReaderView';
import { AiTeacherView } from './components/AiTeacherView';
import { StudyNotebookView } from './components/StudyNotebookView';
import { QuestionAnswerView } from './components/QuestionAnswerView';
import { PracticeExamView } from './components/PracticeExamView';
import { HomeworkView } from './components/HomeworkView';
import { UpdateCenterView } from './components/UpdateCenterView';
import { SetupGuideView } from './components/SetupGuideView';
import { AboutAppView } from './components/AboutAppView';
import { SuperAdminDashboard } from './components/SuperAdminDashboard';

function WorkspaceShell() {
  const {
    user,
    firebaseUser,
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
    openCdcSubject,
    openAiTeacherWithContext,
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
    adminPortalOpen,
    adminPortalRequestedTab,
    openAdminPortalLogin,
    adminRole,
    adminSessionVerified,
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
  const [computerTab, setComputerTab] = useState<ComputerWorkspaceTab | undefined>(undefined);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [calculatorOpen, setCalculatorOpen] = useState(false);
  const [calculatorMode, setCalculatorMode] = useState<CalculatorMode>('normal');
  const secretFooterTapRef = React.useRef<{ count: number; lastTapAt: number }>({
    count: 0,
    lastTapAt: 0,
  });
  const workspaceScrollRef = React.useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (workspaceScrollRef.current) {
      workspaceScrollRef.current.scrollTop = 0;
    }
  }, [activeView]);

  const handleSecretFooterTap = () => {
    const now = Date.now();
    if (now - secretFooterTapRef.current.lastTapAt > 2500) {
      secretFooterTapRef.current.count = 1;
    } else {
      secretFooterTapRef.current.count += 1;
    }
    secretFooterTapRef.current.lastTapAt = now;
    if (secretFooterTapRef.current.count >= 5) {
      secretFooterTapRef.current.count = 0;
      if (adminSessionVerified && (adminRole === 'super_admin' || adminRole === 'admin')) {
        setActiveView(adminRole === 'super_admin' ? 'super-admin' : 'admin-portal');
      } else {
        openAdminPortalLogin('super_admin');
      }
    }
  };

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

  const [navQuery, setNavQuery] = useState('');
  const nepalDate = useMemo(() => getNepalDateSnapshot(), []);
  const [hamroCalendar, setHamroCalendar] = useState<HamroPatroCalendarPayload | null>(() =>
    getCachedCalendarPayload()
  );

  useEffect(() => {
    let active = true;
    const runAutoSync = async (force = false) => {
      const settings = loadCalendarSyncSettings();
      if (!settings.autoSync && !force) return;
      const updated = await syncNepaliCalendarFromHamroPatro({ forceRefresh: force });
      if (active) setHamroCalendar(updated);
    };
    void runAutoSync(false);
    const onOnline = () => void runAutoSync(true);
    window.addEventListener('online', onOnline);
    const interval = window.setInterval(() => void runAutoSync(false), 6 * 60 * 60 * 1000);
    return () => {
      active = false;
      window.removeEventListener('online', onOnline);
      window.clearInterval(interval);
    };
  }, []);

  const holidayHeadline = useMemo(
    () => getTodayHolidayHeadline(hamroCalendar, preferredLanguage),
    [hamroCalendar, preferredLanguage]
  );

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
      <div className="flex h-dvh overflow-y-auto overscroll-y-contain items-center justify-center bg-[#F6FAF8] dark:bg-[#101413]">
        <div className="text-center">
          <div className="mx-auto flex justify-center">
            <BrandLogo size="xl" framed />
          </div>
          <p className="mt-3 font-display text-sm font-semibold text-[#005F56] dark:text-[#7DD6C9]">
            Loading My Smart School Nepal...
          </p>
        </div>
      </div>
    );
  }

  if (adminPortalOpen) {
    return <SuperAdminLoginPortal initialTab={adminPortalRequestedTab} />;
  }

  // Allow verified Super Admin / Normal Admin to access the Master Dashboard directly
  // without needing a local Student/Parent session first.
  if (
    !user &&
    adminSessionVerified &&
    (adminRole === 'super_admin' || adminRole === 'admin') &&
    (activeView === 'super-admin' || activeView === 'admin-portal')
  ) {
    return (
      <div className="h-dvh overflow-y-auto overscroll-y-contain bg-[#F6FAF8] p-4 sm:p-6 dark:bg-[#101413]">
        <Suspense
          fallback={
            <div className="flex min-h-[60vh] items-center justify-center text-sm font-semibold text-[#005F56] dark:text-[#7DD6C9]">
              Loading Administrative Dashboard...
            </div>
          }
        >
          <SuperAdminDashboard />
        </Suspense>
        {toastMessage && (
          <div className="fixed bottom-5 right-5 z-50 rounded-xl border border-slate-200 bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg dark:border-slate-700 dark:bg-white dark:text-slate-900">
            {toastMessage}
          </div>
        )}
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

  type NavGroupKey = 'quran' | 'study' | 'subjects' | 'games' | 'settings';
  const toolNavItems: Array<{
    id: ActiveView;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    group: NavGroupKey;
    keywords?: string;
    parentOnly?: boolean;
  }> = [
    // 1. Quran & Islamic Hub (ALL together in one place)
    {
      id: 'quran-nepali',
      label: tr('पवित्र कुरआन (३० पारा · ११४ सूरह)', 'Holy Quran (30 Paras · 114 Surahs)', 'قرآن مجید (۳۰ پارے · ۱۱۴ سورتیں)'),
      icon: BookOpen,
      group: 'quran',
      keywords: 'quran surah para audio tilawat कुरआन सुरा',
    },
    {
      id: 'amma-para',
      label: tr('अम्मा पारा (३०औँ पारा)', 'Amma Para (Juz 30)', 'عمّ پارہ (پارہ ۳۰)'),
      icon: BookMarked,
      group: 'quran',
      keywords: 'amma para juz 30 surah fatiha अम्मा पारा',
    },
    {
      id: 'islamic-education',
      label: tr('इस्लामिक शिक्षा (कक्षा १–१०)', 'ISLAMIC EDUCATION (Class 1–10)', 'اسلامی تعلیم (کلاس ۱–۱۰)'),
      icon: Sparkles,
      group: 'quran',
      keywords: 'islamic deeniyat namaz dua इस्लामिक',
    },
    {
      id: 'namaz-guide',
      label: tr('नमाज तरिका र खुतबा (नेपाली उच्चारण)', 'Namaz Guide & Jummah Khutbah', 'نماز کا طریقہ اور خطبہ جمعہ'),
      icon: BookOpen,
      group: 'quran',
      keywords: 'namaz sajda ruku witr janaza taraweeh jummah khutbah नमाज सजदा खुतबा',
    },
    {
      id: 'urdu-qaida',
      label: tr('उर्दू · अलिफ बा · कायदा', 'اردو · Alif Ba · Qaida', 'اردو · الف با · نورانی قاعدہ'),
      icon: BookOpen,
      group: 'quran',
      keywords: 'urdu qaida alif ba arabic उर्दू कायदा',
    },
    {
      id: 'arabi-hindi-kosh',
      label: tr('अरबी-नेपाली-उर्दू कोश (AR·NE·UR)', 'Arabi-Nepali-Urdu Kosh (3 Languages)', 'عربی-نیپالی-اردو لغت (۳ زبانیں)'),
      icon: Languages,
      group: 'quran',
      keywords: 'arabic arabi kosh dictionary उर्दू अरबी',
    },
    {
      id: 'arabic-counting',
      label: tr('अरबी गन्ती १–१००० (वाहद, इत्नेन...)', 'Arabic Counting 1–1000 (Wahad, Itnen...)', 'عربی گنتی ۱–۱۰۰۰'),
      icon: Languages,
      group: 'quran',
      keywords: 'arabic counting ginti ganti number wahad wahid itnen talata arabi गन्ती अरबी गिनती گنتی वाहद इत्नेन',
    },

    // 2. Core Study & Books
    {
      id: 'all-in-one-book',
      label: tr('अल इन वन बुक (अफलाइन)', 'All in One Book (Offline)', 'آل ان ون بک (آف لائن)'),
      icon: BookOpen,
      group: 'study',
      keywords: 'all in one book offline kitab किताब',
    },
    {
      id: 'library',
      label: tr('किताब पुस्तकालय / PDF लोड', 'Book Library & PDF Download', 'کتب خانہ / پی ڈی ایف کتابیں'),
      icon: BookOpen,
      group: 'study',
      keywords: 'library pdf book download textbook पुस्तकालय',
    },
    {
      id: 'download-center',
      label: tr('डाउनलोड र अफलाइन केन्द्र', 'Download Everything & Offline Hub', 'ڈاؤن لوڈ اور آف لائن مرکز'),
      icon: HardDrive,
      group: 'study',
      keywords: 'download offline hub डाउनलोड',
    },
    {
      id: 'ai-teacher',
      label: tr('डिजिटल शिक्षक', 'Digital Teacher', 'ڈیجیٹل استاد'),
      icon: MessageSquareText,
      group: 'study',
      keywords: 'teacher help study q&a शिक्षक',
    },
    {
      id: 'study-notebook',
      label: tr('स्मार्ट नोटबुक (NotebookLM)', 'Smart Notebook (NotebookLM)', 'اسمارٹ نوٹ بک (NotebookLM)'),
      icon: NotebookPen,
      group: 'study',
      keywords: 'notebook notebooklm study guide podcast audio overview flashcards quiz नोटबुक',
    },
    {
      id: 'homework',
      label: tr('गृहकार्य (Homework)', 'Homework', 'ہوم ورک'),
      icon: ClipboardCheck,
      group: 'study',
      keywords: 'homework task गृहकार्य',
    },
    {
      id: 'exams',
      label: tr('क्विज र अभ्यास', 'Practice & Quiz', 'کوئز اور مشق'),
      icon: Trophy,
      group: 'study',
      keywords: 'exam quiz test practice क्विज परीक्षा',
    },

    // 3. Subjects & Skills
    {
      id: 'hello-english',
      label: tr('Hello English · बोल्ने अभ्यास (1,140+)', 'Hello English · Speak (1,140+)', 'ہیلو انگلش · بولنے کی مشق'),
      icon: Mic,
      group: 'subjects',
      keywords: 'english speaking hello practice इंग्लिश',
    },
    {
      id: 'grammar',
      label: tr('नेपाली र English ग्रामर', 'Nepali & English Grammar', 'نیپالی اور انگلش گرامر'),
      icon: BookText,
      group: 'subjects',
      keywords: 'grammar tense vyakaran ग्रामर व्याकरण',
    },
    {
      id: 'dictionary',
      label: tr('शब्दकोश (EN·ने·اردو)', 'Dictionary (EN·ने·اردو)', 'لغت · ڈکشنری (اردو·ने·EN)'),
      icon: BookMarked,
      group: 'subjects',
      keywords: 'dictionary shabdkosh word meaning शब्दकोश',
    },
    {
      id: 'computer',
      label: tr('कम्प्युटर, कोडिङ र टाइपिङ (१–१०)', 'Computer, Coding & Typing (1–10)', 'کمپیوٹر، کوڈنگ اور ٹائپنگ'),
      icon: Monitor,
      group: 'subjects',
      keywords: 'computer coding typing git github कम्प्युटर कोडिङ',
    },
    {
      id: 'git-github',
      label: tr('Git, GitHub र कोडिङ (EN·ने)', 'Git, GitHub & Coding (EN·ने)', 'Git، GitHub اور کوڈنگ'),
      icon: GitBranch,
      group: 'subjects',
      keywords: 'git github coding programming commit push pull branch merge rebase terminal interview गिट गिटहब कोडिङ',
    },
    {
      id: 'science-knowledge',
      label: tr('विज्ञान केन्द्र (कक्षा १–१०)', 'Science Knowledge (1–10)', 'سائنس مرکز (کلاس ۱–۱۰)'),
      icon: FlaskConical,
      group: 'subjects',
      keywords: 'science vigyan विज्ञान',
    },
    {
      id: 'nepal-sambidhan',
      label: tr('नेपालको संविधान २०७२ (३०८ धारा)', 'Nepal Constitution 2072 (308 Art.)', 'نیپال کا آئین २०७२ (۳۰۸ دفعات)'),
      icon: Scale,
      group: 'subjects',
      keywords: 'sambidhan constitution law संविधान',
    },
    {
      id: 'nepali-sign-language',
      label: tr(
        'नेपाली सांकेतिक भाषा (Special Ed)',
        'Special Ed — Nepali Sign Language',
        'نیپالی اشاراتی زبان (خصوصی تعلیم)'
      ),
      icon: Hand,
      group: 'subjects',
      keywords: 'sign language nsl सांकेतिक भाषा',
    },
    {
      id: 'nepali-calendar',
      label: tr(
        'नेपाली पात्रो र बिदा (Hamro Patro)',
        'Nepali Calendar & Holidays',
        'نیپالی کیلنڈر اور تعطیلات'
      ),
      icon: Calendar,
      group: 'subjects',
      keywords: 'calendar patro holiday date पात्रो बिदा',
    },

    // 4. Games & Fun
    {
      id: 'games',
      label: tr('१,२००+ गणित र खेलकूद एरिना', '1,200+ Math & Sports Games', '۱,۲۰۰+ ریاضی اور اسپورٹس گیمز'),
      icon: Gamepad2,
      group: 'games',
      keywords: 'games math sports fun खेल गणित',
    },

    // 5. Manage & Settings
    {
      id: 'pdf-loader',
      label: tr('PDF किताब अपलोड', 'Upload PDF Book', 'پی ڈی ایف کتاب اپ لوڈ'),
      icon: FileUp,
      group: 'settings',
      keywords: 'upload pdf load book अपलोड',
      parentOnly: true,
    },
    {
      id: 'parent',
      label: tr('अभिभावक ड्यासबोर्ड / सेटिङ', 'Parent Dashboard & Settings', 'والدین ڈیش بورڈ'),
      icon: ShieldCheck,
      group: 'settings',
      keywords: 'parent settings admin backup pin सेटिङ',
      parentOnly: true,
    },
    {
      id: 'about',
      label: tr('MY SMART SCHOOL बारे', 'About MY SMART SCHOOL', 'MY SMART SCHOOL کے بارے میں'),
      icon: Info,
      group: 'settings',
      keywords: 'about info version developer बारे',
    },
  ];

  const navGroupDefs: Array<{ key: NavGroupKey; title: string }> = [
    { key: 'quran', title: tr('कुरआन र इस्लामिक (Quran & Islamic)', 'Quran & Islamic Hub', 'قرآن اور اسلامی مرکز') },
    { key: 'study', title: tr('किताब र अध्ययन (Books & Study)', 'Books & Study', 'کتابیں اور مطالعہ') },
    { key: 'subjects', title: tr('विषय र सीप (Subjects & Skills)', 'Subjects & Skills', 'مضامین اور مہارتیں') },
    { key: 'games', title: tr('खेल र अभ्यास (Games)', 'Games & Fun', 'کھیل اور مشق') },
    { key: 'settings', title: tr('सेटिङ र जानकारी (Settings)', 'Settings & Info', 'ترتیبات اور معلومات') },
  ];

  const normalizedNavQuery = navQuery.trim().toLowerCase();
  const filteredNavGroups = navGroupDefs
    .map((group) => ({
      ...group,
      items: toolNavItems.filter((item) => {
        if (item.group !== group.key) return false;
        if (!normalizedNavQuery) return true;
        return (
          item.label.toLowerCase().includes(normalizedNavQuery) ||
          item.id.toLowerCase().includes(normalizedNavQuery) ||
          (item.keywords || '').toLowerCase().includes(normalizedNavQuery)
        );
      }),
    }))
    .filter((g) => g.items.length > 0);

  const handleSelectNav = (id: ActiveView) => {
    const targetItem = toolNavItems.find((i) => i.id === id);
    if (targetItem?.parentOnly && effectiveRole !== 'parent') {
      setMobileMenuOpen(false);
      requestParentUnlock(PARENT_LOCK_MESSAGE_NE, () => setActiveView(id));
      return;
    }
    if (id === 'computer') {
      setComputerTab(undefined);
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

  const handleVoiceNavigateCommand = (command: VoiceCommandId, _lang: DetectedLang) => {
    setMobileMenuOpen(false);
    switch (command) {
      case 'open_home':
        setActiveView('dashboard');
        break;
      case 'open_math':
        openCdcSubject('math');
        break;
      case 'open_english':
        openCdcSubject('english');
        break;
      case 'open_nepali':
        openCdcSubject('nepali');
        break;
      case 'open_surroundings':
        openCdcSubject('serofero');
        break;
      case 'start_learning':
        setActiveView('library');
        break;
      case 'open_practice':
        setActiveView('exams');
        break;
      case 'open_parent':
        if (effectiveRole === 'parent') {
          setActiveView('parent');
        } else {
          requestParentUnlock(PARENT_LOCK_MESSAGE_NE, () => setActiveView('parent'));
        }
        break;
      default:
        break;
    }
  };

  const handleVoiceAskQuestion = (question: string) => {
    setMobileMenuOpen(false);
    openAiTeacherWithContext({ initialQuestion: question });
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
    'science-knowledge': tr(
      'विज्ञान केन्द्र (कक्षा १–१० · प्रयोग र क्विज)',
      'Science Knowledge Center (Grades 1–10)',
      'سائنس مرکز (کلاس ۱–۱۰)'
    ),
    computer: tr(
      'कम्प्युटर, कोडिङ र टाइपिङ स्टुडियो (कक्षा १–१०)',
      'Computer, Coding & Typing Studio (Class 1–10)',
      'کمپیوٹر، کوڈنگ اور ٹائپنگ اسٹوڈیو'
    ),
    'git-github': tr(
      'Git, GitHub र कोडिङ पूर्ण गाइड (नेपाली + English · १५ पाना)',
      'Git, GitHub & Coding Complete Guide (English + नेपाली · 15 Sheets)',
      'Git، GitHub اور کوڈنگ مکمل گائیڈ'
    ),
    games: tr(
      `१,२००+ गणित र खेलकूद एरिना — ${currentClassLabel}`,
      `1,200+ Math Challenges & Games Arena — ${currentClassLabel}`,
      `۱,۲۰۰+ ریاضی اور کھیل کود ایرینا — ${currentClassLabel}`
    ),
    'hello-english': tr(
      'Hello English · बोल्ने र सिक्ने स्टुडियो (१,१४०+ अभ्यास)',
      'Hello English · Speaking & Practice Studio (1,140+ Challenges)',
      'ہیلو انگلش · بولنے اور مشق کا اسٹوڈیو'
    ),
    'all-in-one-book': tr(
      '१. अल इन वन बुक — १४ पृष्ठ (अफलाइन · EN · NE · UR)',
      '1. All in One Book — 14 Pages (Offline · EN · NE · UR)',
      '1. آل ان ون بک — ۱۴ صفحات (آف لائن · EN · NE · UR)'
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
    'arabi-hindi-kosh': tr(
      'अरबी-नेपाली-उर्दू कोश — २७९ पृष्ठ (AR · NE · UR)',
      'Arabi-Nepali-Urdu Kosh — 279 Pages (Arabic · Nepali · Urdu)',
      'عربی-نیپالی-اردو لغت — ۲۷۹ صفحات (عربی · نیپالی · اردو)'
    ),
    'quran-nepali': tr(
      'पवित्र कुरआन — ३० पारा · ११४ सूरह (नेपाली र उर्दू)',
      'HOLY QURAN — 30 Paras · 114 Surahs (Nepali & Urdu)',
      'قرآن مجید — ۳۰ پارے · ۱۱۴ سورتیں'
    ),
    'islamic-education': tr(
      'इस्लामिक शिक्षा — कक्षा १–१० (स्वतन्त्र मोड्युल)',
      'ISLAMIC EDUCATION (Class 1–10 · Independent Module)',
      'اسلامی تعلیم — کلاس ۱ تا ۱۰ (مکمل آف لائن)'
    ),
    'namaz-guide': tr(
      'नमाज गाइड, दुआ, खुत्बा र सना (अफलाइन · अरबी/नेपाली/उर्दू)',
      'Namaz Guide, Duas, Khutbah & Sana (Offline)',
      'نماز گائیڈ، دعائیں، خطبہ اور ثناء (مکمل آف لائن)'
    ),
    'arabic-counting': tr(
      'अरबी गन्ती सिकाइ (१–१००० · बोलचाल र मानक आवाज)',
      'Arabic Counting 1–1000 (Spoken & Standard Audio)',
      'عربی گنتی ۱–۱۰۰۰ (آواز کے ساتھ)'
    ),
    'nepali-sign-language': tr(
      'विशेष शिक्षा — नेपाली सांकेतिक भाषा (NSL)',
      'SPECIAL EDUCATION — NEPALI SIGN LANGUAGE',
      'خصوصی تعلیم — نیپالی اشاراتی زبان'
    ),
    'nepali-calendar': tr(
      'नेपाली पात्रो र सार्वजनिक बिदा (Hamro Patro Auto-Sync)',
      'Nepali Calendar & Holidays (Hamro Patro)',
      'نیپالی کیلنڈر اور تعطیلات'
    ),
    'nepal-sambidhan': tr(
      'नेपालको संविधान २०७२ — ३५ भाग · ३०८ धारा · ९ अनुसूची (वकिल खोज)',
      'Constitution of Nepal 2072 — 35 Parts · 308 Articles · 9 Schedules',
      'نیپال کا آئین २०७२ — ۳۵ حصے · ۳۰۸ دفعات · ۹ شیڈول'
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
    'study-notebook': tr(
      'स्मार्ट नोटबुक स्टुडियो (NotebookLM)',
      'Smart Notebook Studio (NotebookLM)',
      'اسمارٹ نوٹ بک اسٹوڈیو (NotebookLM)'
    ),
    qa: tr('प्रश्न र उत्तर', 'Question & Answers', 'سوال اور جواب'),
    exams: tr('क्विज र अभ्यास परीक्षा', 'Practice & Quiz', 'کوئز اور مشقی امتحان'),
    homework: tr('गृहकार्य (Homework)', 'Homework', 'ہوم ورک'),
    parent: tr('अभिभावक ड्यासबोर्ड', 'Parent Dashboard', 'والدین ڈیش بورڈ'),
    'update-center': tr('अफलाइन अपडेट केन्द्र', 'Offline Update Center', 'آف لائن اپ ڈیٹ مرکز'),
    'setup-guide': tr('एप र अफलाइन डाउनलोड (.APK / .EXE / .ZIP)', 'App Downloads (.APK / .EXE / .ZIP)', 'ایپ ڈاؤن لوڈ (.APK / .EXE / .ZIP)'),
    about: tr('MY SMART SCHOOL बारे जानकारी', 'About MY SMART SCHOOL', 'MY SMART SCHOOL کے بارے میں'),
    'super-admin': tr('Super Admin Master Dashboard', 'Super Admin Master Dashboard', 'سپر ایڈمن ڈیش بورڈ'),
    'admin-portal': tr('Admin Portal', 'Authorized Admin Portal', 'ایڈمن پورٹل'),
  };

  const dateChipText =
    cdcState.nepalSettings.calendarMode === 'ad'
      ? nepalDate.adFormatted
      : cdcState.nepalSettings.calendarMode === 'bs'
        ? nepalDate.bsFormattedNe
        : `${nepalDate.bsFormattedNe} · ${nepalDate.adFormatted}`;

  return (
    <div className="h-dvh max-h-dvh overflow-hidden overscroll-none w-full max-w-full overflow-x-clip bg-[#F6FAF8] text-[#181C1B] dark:bg-[#101413] dark:text-[#DFE3E1]">
      <div className="flex h-full w-full max-w-full min-w-0">
        {/* Desktop Sidebar (Stitch Himalayan Emerald Liquid Glass) */}
        <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:h-full border-r border-[#BDC9C6]/65 bg-white/95 dark:border-[#3E4947]/70 dark:bg-[#181C1B]/95">
          <div className="flex h-16 items-center gap-2.5 border-b border-[#BDC9C6]/55 px-4 dark:border-[#3E4947]/70">
            <BrandLogo size="md" />
            <div className="min-w-0">
              <span className="block font-display text-sm font-bold tracking-tight text-[#005F56] dark:text-[#7DD6C9] truncate">
                My Smart School Nepal
              </span>
              <span className="flex items-center gap-1 text-[11px] font-medium text-[#45645F] dark:text-[#ABCDC7]">
                {onlineAiStatus.serverAiReady ? (
                  <>
                    <Globe className="h-3 w-3 shrink-0" />
                    <span className="truncate">नेपाल CDC · {currentClassLabel}</span>
                  </>
                ) : (
                  <>
                    <HardDrive className="h-3 w-3 shrink-0" />
                    <span className="truncate">Offline · {currentClassLabel}</span>
                  </>
                )}
              </span>
            </div>
          </div>

          <nav className="flex-1 space-y-4 overflow-y-auto px-3 py-4">
            {/* Home */}
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => handleSelectNav('dashboard')}
                className={`flex w-full min-h-[42px] items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                  activeView === 'dashboard'
                    ? 'bg-[#005F56] text-white shadow-xs dark:bg-[#7DD6C9] dark:text-[#003732]'
                    : 'text-[#3E4947] hover:bg-[#EBEFED] hover:text-[#005F56] dark:text-[#BDC9C6] dark:hover:bg-[#262B2A]'
                }`}
              >
                <Home className="h-4 w-4 shrink-0" />
                <span className="truncate">{tr('आजको पढाइ (गृहपृष्ठ)', "Today's Study (Home)", 'آج کا مطالعہ (ہوم)')}</span>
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
                            ? 'bg-[#005F56]/12 text-[#005F56] font-bold dark:bg-[#005F56]/30 dark:text-[#7DD6C9]'
                            : 'text-[#3E4947] hover:bg-[#EBEFED] hover:text-[#171D1C] dark:text-[#BDC9C6] dark:hover:bg-[#262B2A]'
                        }`}
                      >
                        <BookIcon className="h-4 w-4 shrink-0" />
                        <div className="min-w-0">
                          <span className="block truncate text-sm font-semibold leading-tight">
                            {book.subjectName}
                          </span>
                          <span className="block truncate text-[11px] text-[#45645F] dark:text-[#899390]">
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
                    className="flex w-full min-h-[42px] items-center gap-2.5 rounded-xl border border-dashed border-[#005F56]/40 bg-[#005F56]/8 px-3 py-2 text-left text-xs font-semibold text-[#005F56] hover:bg-[#005F56]/15 dark:border-[#7DD6C9]/40 dark:bg-[#005F56]/20 dark:text-[#7DD6C9]"
                  >
                    <FileUp className="h-4 w-4 shrink-0" />
                    <span className="truncate">
                      {isNe ? 'PDF किताब लोड गर्नुहोस्' : 'Load PDF Textbooks'}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* Quick Search + Grouped Tools */}
            <div className="space-y-3">
              <div className="relative px-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6F7977]" />
                <input
                  type="text"
                  value={navQuery}
                  onChange={(e) => setNavQuery(e.target.value)}
                  placeholder={tr('छिटो खोज्नुहोस् (कुरआन, किताब, सेटिङ...)', 'Quick search (Quran, books, settings...)', 'تلاش کریں (قرآن، کتاب، ترتیبات...)')}
                  className="w-full rounded-xl border border-[#BDC9C6]/80 bg-white/90 py-2 pl-8 pr-7 text-xs text-[#171D1C] placeholder:text-[#6F7977] focus:border-[#005F56] focus:outline-none dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-[#DFE3E1]"
                />
                {navQuery && (
                  <button
                    type="button"
                    onClick={() => setNavQuery('')}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6F7977] hover:text-[#171D1C] dark:hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {filteredNavGroups.length > 0 ? (
                filteredNavGroups.map((group) => (
                  <div key={group.key}>
                    <p
                      className={`px-3 pb-1 text-[11px] font-bold uppercase tracking-wider ${
                        group.key === 'quran'
                          ? 'text-[#005F56] dark:text-[#7DD6C9]'
                          : 'text-[#6F7977] dark:text-[#899390]'
                      }`}
                    >
                      {group.title}
                    </p>
                    <div className="space-y-0.5">
                      {group.items.map((item) => {
                        const active =
                          activeView === item.id || (item.id === 'library' && activeView === 'reader');
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleSelectNav(item.id)}
                            className={`flex w-full min-h-[38px] items-center gap-2.5 rounded-xl px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
                              active
                                ? 'bg-[#005F56]/12 text-[#005F56] font-semibold dark:bg-[#005F56]/30 dark:text-[#7DD6C9]'
                                : 'text-[#3E4947] hover:bg-[#EBEFED] hover:text-[#171D1C] dark:text-[#BDC9C6] dark:hover:bg-[#262B2A] dark:hover:text-[#F0F5F3]'
                            }`}
                          >
                            <item.icon className="h-4 w-4 shrink-0" />
                            <span className="truncate">{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              ) : (
                <p className="px-3 py-2 text-xs text-[#6F7977]">
                  {tr('केही भेटिएन।', 'No matching item found.', 'کچھ نہیں ملا۔')}
                </p>
              )}
            </div>
          </nav>

          {/* Sidebar Bottom Language Chooser (Upward Popup Menu: Nepali / English / Urdu) */}
          <div className="relative border-t border-[#BDC9C6]/55 px-3 pt-2.5 pb-1 dark:border-[#3E4947]/70">
            {sidebarLangMenuOpen && (
              <div className="absolute bottom-full inset-x-3 mb-1.5 z-50 rounded-xl border border-[#BDC9C6]/70 bg-white p-1.5 shadow-xl dark:border-[#3E4947] dark:bg-[#1C2120]">
                <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#6F7977] dark:text-[#899390]">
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
                          ? 'bg-[#005F56]/12 text-[#005F56] dark:bg-[#005F56]/35 dark:text-[#7DD6C9]'
                          : 'text-[#3E4947] hover:bg-[#EBEFED] dark:text-[#BDC9C6] dark:hover:bg-[#262B2A]'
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
                        <span className="text-[11px] font-normal text-[#6F7977] dark:text-[#899390]">
                          ({opt.subLabel})
                        </span>
                      </span>
                      {isActive && <Check className="h-3.5 w-3.5 text-[#005F56] dark:text-[#7DD6C9]" />}
                    </button>
                  );
                })}
              </div>
            )}
            <button
              type="button"
              onClick={() => setSidebarLangMenuOpen((open) => !open)}
              className="flex w-full items-center justify-between gap-2 rounded-xl border border-[#BDC9C6]/65 bg-[#F0F4F2] px-3 py-2 text-xs font-bold text-[#171D1C] hover:bg-[#E5EBE8] dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-[#F0F5F3] dark:hover:bg-[#262B2A]"
            >
              <span className="flex items-center gap-2 min-w-0">
                <Languages className="h-4 w-4 shrink-0 text-[#005F56] dark:text-[#7DD6C9]" />
                <span className="truncate">
                  {tr('भाषा:', 'Language:', 'زبان:')}{' '}
                  <span
                    dir={activeLangOption.isRtl ? 'rtl' : 'ltr'}
                    className="text-[#005F56] dark:text-[#7DD6C9]"
                  >
                    {activeLangOption.nativeLabel}
                  </span>
                </span>
              </span>
              <ChevronUp
                className={`h-4 w-4 shrink-0 text-[#45645F] transition-transform ${
                  sidebarLangMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>

          <div className="border-t border-[#BDC9C6]/55 p-3.5 dark:border-[#3E4947]/70">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                {effectiveRole === 'parent' && firebaseUser?.photoURL ? (
                  <img
                    src={firebaseUser.photoURL}
                    alt={firebaseUser.displayName}
                    referrerPolicy="no-referrer"
                    className="h-8 w-8 shrink-0 rounded-full object-cover ring-1 ring-[#005F56]/30"
                  />
                ) : (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#005F56] text-xs font-bold text-white dark:bg-[#7DD6C9] dark:text-[#003732]">
                    {(effectiveRole === 'student' && activeStudent
                      ? activeStudent.name
                      : profile?.displayName || user.displayName
                    )
                      .trim()
                      .charAt(0)
                      .toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#181C1B] dark:text-white truncate">
                    {effectiveRole === 'student' && activeStudent
                      ? activeStudent.name
                      : profile?.displayName || user.displayName}
                  </p>
                  <p className="text-[11px] text-[#45645F] dark:text-[#ABCDC7] truncate">
                    {effectiveRole === 'parent'
                      ? firebaseUser?.email || tr('अभिभावक मोड', 'Parent Mode', 'والدین موڈ')
                      : `${currentClassLabel}${activeStudent?.loginId ? ` · @${activeStudent.loginId}` : ''}`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void logout()}
                title={tr('लगआउट गर्नुहोस्', 'Sign out to Login Screen', 'لاگ آؤٹ کریں')}
                className="rounded-lg p-2 text-[#45645F] hover:bg-[#EBEFED] hover:text-rose-600 dark:text-[#ABCDC7] dark:hover:bg-[#262B2A]"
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
            <div className="fixed inset-y-0 left-0 flex w-[min(18rem,86vw)] flex-col bg-[#F6FAF8] dark:bg-[#161B1A] shadow-xl">
              <div className="flex h-14 items-center justify-between border-b border-[#BDC9C6]/65 px-4 dark:border-[#3E4947]">
                <div className="flex items-center gap-2 min-w-0">
                  <BrandLogo size="xs" />
                  <span className="font-display text-sm font-bold text-[#005F56] dark:text-[#7DD6C9] truncate">
                    MY SMART SCHOOL
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg p-1.5 text-[#45645F] dark:text-[#ABCDC7]"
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
                      ? 'bg-[#005F56] text-white dark:bg-[#7DD6C9] dark:text-[#003732]'
                      : 'text-[#3E4947] dark:text-[#BDC9C6]'
                  }`}
                >
                  <Home className="h-4 w-4 shrink-0" />
                  <span>{tr('आजको पढाइ (गृह)', "Today's Study (Home)", 'آج کا مطالعہ (ہوم)')}</span>
                </button>

                <div>
                  <p className="px-2 pb-1 text-[11px] font-bold uppercase text-[#6F7977]">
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
                                ? 'bg-[#005F56]/12 text-[#005F56] dark:bg-[#005F56]/30 dark:text-[#7DD6C9]'
                                : 'text-[#3E4947] dark:text-[#BDC9C6]'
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
                        className="flex w-full min-h-[42px] items-center gap-2.5 rounded-xl border border-dashed border-[#005F56]/40 bg-[#005F56]/8 px-3 py-2 text-xs font-semibold text-[#005F56] dark:border-[#7DD6C9]/40 dark:bg-[#005F56]/20 dark:text-[#7DD6C9]"
                      >
                        <FileUp className="h-4 w-4 shrink-0" />
                        <span>{tr('PDF किताब लोड गर्नुहोस्', 'Load PDF Textbooks', 'پی ڈی ایف کتابیں کھولیں')}</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="relative px-1">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6F7977]" />
                    <input
                      type="text"
                      value={navQuery}
                      onChange={(e) => setNavQuery(e.target.value)}
                      placeholder={tr('छिटो खोज्नुहोस् (कुरआन, किताब, सेटिङ...)', 'Quick search (Quran, books, settings...)', 'تلاش کریں (قرآن، کتاب، ترتیبات...)')}
                      className="w-full rounded-xl border border-[#BDC9C6]/80 bg-white/90 py-2 pl-8 pr-7 text-xs text-[#171D1C] placeholder:text-[#6F7977] focus:border-[#005F56] focus:outline-none dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-[#DFE3E1]"
                    />
                    {navQuery && (
                      <button
                        type="button"
                        onClick={() => setNavQuery('')}
                        aria-label="Clear search"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6F7977] hover:text-[#171D1C] dark:hover:text-white"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  {filteredNavGroups.length > 0 ? (
                    filteredNavGroups.map((group) => (
                      <div key={group.key}>
                        <p
                          className={`px-2 pb-1 text-[11px] font-bold uppercase tracking-wider ${
                            group.key === 'quran'
                              ? 'text-[#005F56] dark:text-[#7DD6C9]'
                              : 'text-[#6F7977]'
                          }`}
                        >
                          {group.title}
                        </p>
                        <div className="space-y-0.5">
                          {group.items.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => handleSelectNav(item.id)}
                              className={`flex w-full min-h-[40px] items-center gap-2.5 rounded-xl px-3 py-1.5 text-sm font-medium ${
                                activeView === item.id
                                  ? 'bg-[#005F56]/12 text-[#005F56] font-semibold dark:bg-[#005F56]/30 dark:text-[#7DD6C9]'
                                  : 'text-[#3E4947] dark:text-[#BDC9C6]'
                              }`}
                            >
                              <item.icon className="h-4 w-4 shrink-0" />
                              <span className="truncate">{item.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="px-2 py-2 text-xs text-[#6F7977]">
                      {tr('केही भेटिएन।', 'No matching item found.', 'کچھ نہیں ملا۔')}
                    </p>
                  )}
                </div>
              </nav>

              {/* Mobile Drawer Bottom Language Chooser (Upward Popup Menu) */}
              <div className="relative border-t border-[#BDC9C6]/65 px-3 pt-2.5 pb-1 dark:border-[#3E4947]">
                {mobileLangMenuOpen && (
                  <div className="absolute bottom-full inset-x-3 mb-1.5 z-50 rounded-xl border border-[#BDC9C6]/70 bg-white p-1.5 shadow-xl dark:border-[#3E4947] dark:bg-[#1C2120]">
                    <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#6F7977]">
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
                              ? 'bg-[#005F56]/12 text-[#005F56] dark:bg-[#005F56]/35 dark:text-[#7DD6C9]'
                              : 'text-[#3E4947] hover:bg-[#EBEFED] dark:text-[#BDC9C6] dark:hover:bg-[#262B2A]'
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
                            <span className="text-[11px] font-normal text-[#6F7977] dark:text-[#899390]">
                              ({opt.subLabel})
                            </span>
                          </span>
                          {isActive && <Check className="h-4 w-4 text-[#005F56] dark:text-[#7DD6C9]" />}
                        </button>
                      );
                    })}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setMobileLangMenuOpen((open) => !open)}
                  className="flex w-full items-center justify-between gap-2 rounded-xl border border-[#BDC9C6]/65 bg-[#F0F4F2] px-3 py-2.5 text-xs font-bold text-[#171D1C] dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-[#F0F5F3]"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Languages className="h-4 w-4 shrink-0 text-[#005F56] dark:text-[#7DD6C9]" />
                    <span className="truncate">
                      {tr('भाषा:', 'Language:', 'زبان:')}{' '}
                      <span className="text-[#005F56] dark:text-[#7DD6C9]">{activeLangOption.nativeLabel}</span>
                    </span>
                  </span>
                  <ChevronUp
                    className={`h-4 w-4 shrink-0 text-[#45645F] transition-transform ${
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

        {/* Main Content Area (Mobile & Desktop Full-Screen Shell: Pinned Header + Single Scrollable Workspace) */}
        <div className="flex min-w-0 w-full max-w-full flex-1 flex-col h-full overflow-hidden">
          {/* Top Header Bar (Pinned cleanly above scroll area — never shifts or lags on scroll) */}
          <header className="safe-top-bar mss-glass-bar relative z-30 shrink-0 w-full border-b border-[#BDC9C6]/65 dark:border-[#3E4947]/70">
            <div className="flex h-12 sm:h-14 items-center justify-between gap-2 px-2.5 sm:px-3.5 xl:px-4 min-w-0">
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
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[#3E4947] transition-colors hover:bg-white hover:text-[#005F56] disabled:opacity-35 disabled:hover:bg-transparent dark:text-[#BDC9C6] dark:hover:bg-[#262B2A] dark:hover:text-[#7DD6C9]"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={goForward}
                    disabled={!canGoForward}
                    title="अगाडि जानुहोस् (Forward · Alt+→)"
                    aria-label="Go forward"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[#3E4947] transition-colors hover:bg-white hover:text-[#005F56] disabled:opacity-35 disabled:hover:bg-transparent dark:text-[#BDC9C6] dark:hover:bg-[#262B2A] dark:hover:text-[#7DD6C9]"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handleSelectNav('dashboard')}
                  title="MY SMART SCHOOL"
                  className="flex shrink-0 items-center rounded-lg p-0.5 hover:bg-[#EBEFED] dark:hover:bg-[#262B2A]"
                >
                  <BrandLogo size="xs" />
                </button>

                <div className="min-w-0 flex-1">
                  <p className="font-display text-xs sm:text-sm font-bold text-[#171D1C] dark:text-[#F0F5F3] truncate">
                    {viewTitleMap[activeView]}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleSelectNav('nepali-calendar')}
                    title="नेपाली पात्रो र छुट्टी विवरण हेर्नुहोस् (Hamro Patro Sync)"
                    className="hidden md:inline-flex max-w-full items-center gap-1.5 rounded-lg px-1 py-0.5 text-[11px] font-medium text-[#45645F] transition-colors hover:bg-[#EBEFED] dark:text-[#ABCDC7] dark:hover:bg-[#262B2A]"
                  >
                    <Calendar className="h-3 w-3 shrink-0 text-[#005F56] dark:text-[#7DD6C9]" />
                    <span className="truncate">
                      {hamroCalendar ? holidayHeadline.label : dateChipText}
                    </span>
                    {holidayHeadline.isHoliday && (
                      <span className="shrink-0 rounded-md bg-rose-100 px-1.5 py-0.5 text-[10px] font-extrabold text-rose-700 dark:bg-rose-950/70 dark:text-rose-200">
                        {isNe ? 'बिदा' : 'Holiday'}
                      </span>
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                {/* Normal & Scientific Calculator Toggle (Auto-Adjusting Split Display) */}
                <button
                  type="button"
                  onClick={() => setCalculatorOpen((open) => !open)}
                  aria-pressed={calculatorOpen}
                  title={isNe ? 'क्याल्कुलेटर खोल्नुहोस् / बन्द गर्नुहोस् (Normal & Scientific)' : 'Toggle Normal & Scientific Calculator'}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold transition-colors whitespace-nowrap ${
                    calculatorOpen
                      ? 'border-[#005F56] bg-[#005F56] text-white shadow-xs dark:border-[#7DD6C9] dark:bg-[#7DD6C9] dark:text-[#003732]'
                      : 'border-[#BDC9C6]/80 bg-[#F0F4F2] text-[#005F56] hover:bg-[#E5EBE8] dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-[#7DD6C9] dark:hover:bg-[#262B2A]'
                  }`}
                >
                  <Calculator className="h-4 w-4 shrink-0" />
                  <span className="hidden 2xl:inline">{isNe ? 'क्याल्कुलेटर' : 'Calculator'}</span>
                </button>

                {/* Language Switcher (Desktop row: Nepali / English / Urdu) */}
                <div className="hidden md:flex items-center gap-0.5 rounded-xl bg-[#EBEFED] p-1 dark:bg-[#1C2120]">
                  <button
                    type="button"
                    onClick={() => setPreferredLanguage('ne')}
                    className={`h-8 rounded-lg px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      preferredLanguage === 'ne'
                        ? 'bg-white text-[#005F56] shadow-xs dark:bg-[#262B2A] dark:text-[#7DD6C9]'
                        : 'text-[#3E4947] hover:text-[#171D1C] dark:text-[#BDC9C6]'
                    }`}
                  >
                    नेपाली
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreferredLanguage('en')}
                    className={`h-8 rounded-lg px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      preferredLanguage === 'en'
                        ? 'bg-white text-[#005F56] shadow-xs dark:bg-[#262B2A] dark:text-[#7DD6C9]'
                        : 'text-[#3E4947] hover:text-[#171D1C] dark:text-[#BDC9C6]'
                    }`}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreferredLanguage('ur')}
                    className={`h-8 rounded-lg px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      preferredLanguage === 'ur'
                        ? 'bg-white text-[#005F56] shadow-xs dark:bg-[#262B2A] dark:text-[#7DD6C9]'
                        : 'text-[#3E4947] hover:text-[#171D1C] dark:text-[#BDC9C6]'
                    }`}
                  >
                    اردو
                  </button>
                </div>

                {/* Global Voice Speed & Mode Control */}
                <VoiceControlBar variant="compact" />

                {/* Desktop Mode Switcher: PARENT CONTROL MODE vs CHILD LEARNING MODE */}
                <div className="hidden md:flex items-center gap-1 rounded-xl bg-[#EBEFED] p-1 dark:bg-[#1C2120]">
                  <button
                    type="button"
                    onClick={handleTopParentClick}
                    title={effectiveRole === 'parent' ? 'Parent Control Mode Active' : 'Unlock Parent Control Mode'}
                    className={`inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      effectiveRole === 'parent'
                        ? 'bg-[#844229] text-white shadow-xs dark:bg-[#FFB59C] dark:text-[#4D1F0D]'
                        : 'text-[#3E4947] hover:text-[#171D1C] dark:text-[#BDC9C6] dark:hover:text-white'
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
                    className={`inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      effectiveRole === 'student'
                        ? 'bg-[#005F56] text-white shadow-xs dark:bg-[#7DD6C9] dark:text-[#003732]'
                        : 'text-[#3E4947] hover:text-[#171D1C] dark:text-[#BDC9C6] dark:hover:text-white'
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
                      : 'border-[#BDC9C6] text-[#3E4947] hover:bg-[#EBEFED] dark:border-[#3E4947] dark:text-[#BDC9C6] dark:hover:bg-[#262B2A]'
                  }`}
                >
                  {eyeProtection ? <Eye className="h-4 w-4 text-amber-600 dark:text-amber-300" /> : <EyeOff className="h-4 w-4" />}
                  <span className="hidden 2xl:inline">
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
                  className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border border-[#BDC9C6]/80 px-2.5 text-xs font-semibold text-[#171D1C] hover:bg-[#EBEFED] dark:border-[#3E4947] dark:text-[#F0F5F3] dark:hover:bg-[#262B2A]"
                >
                  {themeMode === 'system' ? (
                    <Monitor className="h-4 w-4 text-[#005F56] dark:text-[#7DD6C9]" />
                  ) : themeMode === 'dark' ? (
                    <Moon className="h-4 w-4 text-[#7DD6C9]" />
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
                  className="hidden lg:inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#BDC9C6]/80 text-[#3E4947] hover:bg-[#EBEFED] hover:text-[#005F56] dark:border-[#3E4947] dark:text-[#BDC9C6] dark:hover:bg-[#262B2A] dark:hover:text-[#7DD6C9]"
                >
                  {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Global Working Quran Audio Bar (Desktop/Tablet slim row — never covers Calendar) */}
            <GlobalQuranHeaderPlayer
              variant="header"
              isNe={isNe}
              onOpenQuran={() => handleSelectNav('quran-nepali')}
            />

            {/* Global Working Quran Audio Strip (Mobile < sm) */}
            <GlobalQuranHeaderPlayer
              variant="mobile-strip"
              isNe={isNe}
              onOpenQuran={() => handleSelectNav('quran-nepali')}
            />

            {/* Mobile Utility Row (< md): Language + Kids Eye Care + Parent/Child switcher aligned cleanly without overflow */}
            <div className="flex md:hidden items-center justify-between gap-1.5 border-t border-[#BDC9C6]/50 bg-[#F0F4F2] px-2.5 py-1 dark:border-[#3E4947]/70 dark:bg-[#161B1A]">
              <div className="flex items-center gap-1.5">
                <div className="flex items-center gap-0.5 rounded-lg bg-[#E5EBE8] p-0.5 dark:bg-[#1C2120]">
                  <button
                    type="button"
                    onClick={() => setPreferredLanguage('ne')}
                    className={`h-7 rounded-md px-2 text-[11px] font-semibold transition-colors ${
                      preferredLanguage === 'ne'
                        ? 'bg-white text-[#005F56] shadow-xs dark:bg-[#262B2A] dark:text-[#7DD6C9]'
                        : 'text-[#3E4947] dark:text-[#BDC9C6]'
                    }`}
                  >
                    नेपाली
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreferredLanguage('en')}
                    className={`h-7 rounded-md px-2 text-[11px] font-semibold transition-colors ${
                      preferredLanguage === 'en'
                        ? 'bg-white text-[#005F56] shadow-xs dark:bg-[#262B2A] dark:text-[#7DD6C9]'
                        : 'text-[#3E4947] dark:text-[#BDC9C6]'
                    }`}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreferredLanguage('ur')}
                    className={`h-7 rounded-md px-2 text-[11px] font-semibold transition-colors ${
                      preferredLanguage === 'ur'
                        ? 'bg-white text-[#005F56] shadow-xs dark:bg-[#262B2A] dark:text-[#7DD6C9]'
                        : 'text-[#3E4947] dark:text-[#BDC9C6]'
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
                      : 'border-[#BDC9C6] bg-white text-[#3E4947] dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-[#BDC9C6]'
                  }`}
                >
                  {eyeProtection ? <Eye className="h-3 w-3 text-amber-600 dark:text-amber-300" /> : <EyeOff className="h-3 w-3" />}
                  <span>{tr('आँखा', 'Eye', 'آنکھ')}</span>
                </button>
              </div>

              <div className="flex items-center gap-0.5 rounded-lg bg-[#E5EBE8] p-0.5 dark:bg-[#1C2120]">
                <button
                  type="button"
                  onClick={handleTopParentClick}
                  className={`inline-flex h-7 items-center gap-1 rounded-md px-2 text-[11px] font-semibold transition-colors ${
                    effectiveRole === 'parent'
                      ? 'bg-[#844229] text-white shadow-xs dark:bg-[#FFB59C] dark:text-[#4D1F0D]'
                      : 'text-[#3E4947] dark:text-[#BDC9C6]'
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
                      ? 'bg-[#005F56] text-white shadow-xs dark:bg-[#7DD6C9] dark:text-[#003732]'
                      : 'text-[#3E4947] dark:text-[#BDC9C6]'
                  }`}
                >
                  <UserCheck className="h-3 w-3" />
                  <span>{tr('विद्यार्थी', 'Child', 'طالب علم')}</span>
                </button>
              </div>
            </div>
          </header>

          {/* Responsive Auto-Adjusting Split Workspace: Dashboard shrinks smoothly when Calculator is ON and restores 100% Full Screen when OFF */}
          <div className="flex flex-1 min-h-0 min-w-0 flex-col lg:flex-row overflow-hidden">
          <div
            ref={workspaceScrollRef}
            className="mss-scroll-area flex flex-1 min-h-0 min-w-0 flex-col overflow-y-auto"
          >
          <main className="mx-auto w-full min-w-0 max-w-[1440px] flex-1 px-2.5 py-3 pb-4 sm:px-6 sm:py-5 lg:pb-6">
            <Suspense
              fallback={
                <div className="mss-glass-card flex min-h-[260px] flex-col items-center justify-center rounded-2xl p-8 text-center">
                  <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#005F56] border-t-transparent dark:border-[#7DD6C9]" />
                  <p className="mt-3 text-xs font-semibold text-[#45645F] dark:text-[#ABCDC7]">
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
                  onOpenComputerTab={(tab) => {
                    setComputerTab(tab);
                    setActiveView('computer');
                  }}
                />
              )}
              {activeView === 'cdc-subject' && <CdcSubjectWorkspace />}
              {activeView === 'science-knowledge' && <ScienceKnowledgeView />}
              {activeView === 'computer' && <ComputerSubjectView initialTab={computerTab} />}
              {activeView === 'git-github' && (
                <GitGithubCodingLab
                  initialLang={preferredLanguage === 'en' ? 'en' : 'ne'}
                  onOpenCodingPlayground={() => {
                    setComputerTab('coding');
                    setActiveView('computer');
                  }}
                />
              )}
              {activeView === 'games' && <GamesArcadeView />}
              {activeView === 'hello-english' && (
                <HelloEnglishView
                  onBack={() => setActiveView('dashboard')}
                  onOpenGames={() => setActiveView('games')}
                />
              )}
              {activeView === 'all-in-one-book' && (
                <AllInOneBookView
                  onBack={() => setActiveView('library')}
                  onOpenPdfUpload={
                    effectiveRole === 'parent' ? () => setActiveView('pdf-loader') : undefined
                  }
                />
              )}
              {activeView === 'grammar' && <GrammarStudioView />}
              {activeView === 'urdu-qaida' && <UrduQaidaView initialTab={urduTab} />}
              {activeView === 'amma-para' && <AmmaParaView />}
              {activeView === 'arabi-hindi-kosh' && (
                <ArabiHindiKoshView onBack={() => setActiveView('islamic-education')} />
              )}
              {activeView === 'arabic-counting' && (
                <ArabicCounting1000View onBack={() => setActiveView('dashboard')} />
              )}
              {activeView === 'quran-nepali' && (
                <QuranNepaliBookView onExitReader={() => setActiveView('dashboard')} />
              )}
              {activeView === 'islamic-education' && <IslamicEducationView />}
              {activeView === 'namaz-guide' && (
                <NamazGuideView onBack={() => setActiveView('dashboard')} />
              )}
              {activeView === 'nepali-sign-language' && <NepaliSignLanguageView />}
              {activeView === 'nepali-calendar' && (
                <NepaliCalendarView
                  initialPayload={hamroCalendar}
                  onCalendarUpdated={setHamroCalendar}
                />
              )}
              {activeView === 'nepal-sambidhan' && <NepalSambidhanView />}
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
              {activeView === 'study-notebook' && <StudyNotebookView />}
              {activeView === 'qa' && <QuestionAnswerView />}
              {activeView === 'exams' && <PracticeExamView />}
              {activeView === 'homework' && <HomeworkView />}
              {activeView === 'parent' && effectiveRole === 'parent' && <ParentDashboard />}
              {activeView === 'update-center' && effectiveRole === 'parent' && <UpdateCenterView />}
              {activeView === 'setup-guide' && <SetupGuideView />}
              {activeView === 'about' && <AboutAppView />}
              {(activeView === 'super-admin' || activeView === 'admin-portal') &&
                (adminSessionVerified && (adminRole === 'super_admin' || adminRole === 'admin') ? (
                  <SuperAdminDashboard />
                ) : (
                  <SuperAdminLoginPortal
                    initialTab={activeView === 'admin-portal' ? 'admin' : 'super_admin'}
                    onBack={() => setActiveView('dashboard')}
                  />
                ))}
            </Suspense>
          </main>

          {/* Permanent App Footer with Developer Credit (compact on mobile) */}
          <footer className="safe-mobile-footer-pb mt-auto border-t border-sky-200/70 bg-white/95 px-3 py-2 sm:px-6 sm:py-2.5 dark:border-slate-800 dark:bg-slate-900/95">
            <div className="mx-auto flex max-w-[1440px] flex-col gap-1 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
              <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-[10.5px] sm:text-xs leading-tight text-slate-600 sm:justify-start dark:text-slate-400">
                <span className="font-display font-bold text-slate-800 dark:text-slate-200">
                  {APP_INFO.appName}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  {APP_INFO.developerCredit}
                </span>
                <span aria-hidden="true" className="hidden sm:inline">·</span>
                <span>
                  <span className="hidden sm:inline">Developer Contact: </span>
                  <a
                    href={APP_INFO.developerPhoneHref}
                    className="font-mono-num font-semibold text-blue-700 hover:underline dark:text-blue-400"
                  >
                    {APP_INFO.developerContact}
                  </a>
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5 text-[10.5px] sm:text-xs sm:justify-end">
                <span
                  onClick={handleSecretFooterTap}
                  className="font-mono-num text-[11px] text-slate-500 select-none dark:text-slate-400"
                >
                  v{APP_INFO.version}
                  {APP_INFO.buildNumber
                    ? ` (${
                        APP_INFO.buildNumber.includes('-b')
                          ? `b${APP_INFO.buildNumber.split('-b').pop()}`
                          : APP_INFO.buildNumber
                      })`
                    : ''}
                </span>
                {adminSessionVerified && (adminRole === 'super_admin' || adminRole === 'admin') && (
                  <button
                    type="button"
                    onClick={() =>
                      setActiveView(adminRole === 'super_admin' ? 'super-admin' : 'admin-portal')
                    }
                    className="inline-flex items-center gap-1 font-semibold text-[#005F56] hover:underline dark:text-[#7DD6C9]"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>
                      {adminRole === 'super_admin' ? 'Super Admin Dashboard' : 'Admin Portal'}
                    </span>
                  </button>
                )}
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

          {/* Mobile Bottom Navigation (Pinned inside flex shell — zero bounce/overlap while scrolling) */}
          <nav className="safe-bottom-nav mss-glass-bar relative z-30 grid shrink-0 w-full grid-cols-5 border-t border-[#BDC9C6]/70 lg:hidden dark:border-[#3E4947]/70">
            <button
              type="button"
              onClick={() => setActiveView('dashboard')}
              className={`flex min-h-[54px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[10px] sm:text-[11px] font-semibold ${
                activeView === 'dashboard'
                  ? 'text-[#005F56] dark:text-[#7DD6C9]'
                  : 'text-[#45645F] dark:text-[#889390]'
              }`}
            >
              <Home className="h-4 w-4 shrink-0" />
              <span className="max-w-full truncate">{tr('गृहपृष्ठ', 'Home', 'ہوم')}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('library')}
              className={`flex min-h-[54px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[10px] sm:text-[11px] font-semibold ${
                activeView === 'library' ||
                activeView === 'reader' ||
                activeView === 'all-in-one-book'
                  ? 'text-[#005F56] dark:text-[#7DD6C9]'
                  : 'text-[#45645F] dark:text-[#889390]'
              }`}
            >
              <BookOpen className="h-4 w-4 shrink-0" />
              <span className="max-w-full truncate">{tr('किताब', 'Books', 'کتابیں')}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('quran-nepali')}
              className={`flex min-h-[54px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[10px] sm:text-[11px] font-semibold ${
                activeView === 'quran-nepali' ||
                activeView === 'islamic-education' ||
                activeView === 'namaz-guide' ||
                activeView === 'amma-para' ||
                activeView === 'urdu-qaida' ||
                activeView === 'arabi-hindi-kosh' ||
                activeView === 'arabic-counting'
                  ? 'text-[#005F56] dark:text-[#7DD6C9]'
                  : 'text-[#45645F] dark:text-[#889390]'
              }`}
            >
              <Sparkles className="h-4 w-4 shrink-0" />
              <span className="max-w-full truncate">{tr('कुरआन', 'Quran', 'قرآن')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setComputerTab(undefined);
                setActiveView('computer');
              }}
              className={`flex min-h-[54px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[10px] sm:text-[11px] font-semibold ${
                activeView === 'computer' ||
                activeView === 'git-github' ||
                activeView === 'science-knowledge'
                  ? 'text-[#005F56] dark:text-[#7DD6C9]'
                  : 'text-[#45645F] dark:text-[#889390]'
              }`}
            >
              <Monitor className="h-4 w-4 shrink-0" />
              <span className="max-w-full truncate">{tr('कोडिङ', 'Coding', 'کوڈنگ')}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('games')}
              className={`flex min-h-[54px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[10px] sm:text-[11px] font-semibold ${
                activeView === 'games' || activeView === 'hello-english'
                  ? 'text-[#005F56] dark:text-[#7DD6C9]'
                  : 'text-[#45645F] dark:text-[#889390]'
              }`}
            >
              <Gamepad2 className="h-4 w-4 shrink-0" />
              <span className="max-w-full truncate">{tr('खेलकूद', 'Games', 'کھیل')}</span>
            </button>
          </nav>
        </div>
      </div>

      {/* Kids Eye Protection Warm Anti-Blue-Light Overlay (Non-blocking, ON by default) */}
      {eyeProtection && <div className="eye-protection-overlay no-print" aria-hidden="true" />}

      {/* Global Parent Authentication Lock Modal */}
      <ParentAuthLockModal />

      {/* Ultra Fast Local Voice Assistant (Hindi · Nepali · English) */}
      <FastVoiceAssistant
        uiLanguage={preferredLanguage}
        onNavigateCommand={handleVoiceNavigateCommand}
        onAskQuestion={handleVoiceAskQuestion}
      />

      {toastMessage && (
        <div className="safe-toast-bottom fixed inset-x-3 sm:inset-x-auto sm:right-4 z-50 rounded-xl border border-slate-200 bg-slate-900 px-4 py-2.5 text-center sm:text-left text-xs font-medium text-white shadow-lg dark:border-slate-700 dark:bg-white dark:text-slate-900">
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
