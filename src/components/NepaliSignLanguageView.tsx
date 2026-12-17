import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Apple,
  ArrowLeft,
  ArrowRight,
  Award,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Compass,
  ExternalLink,
  Flame,
  Hand,
  HardDriveDownload,
  Hash,
  Heart,
  Languages,
  MessageCircle,
  Palette,
  Search,
  ShieldCheck,
  Smile,
  Sparkles,
  Star,
  Trophy,
  Type,
  XCircle,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import type {
  NslLevel,
  NslLocale,
  NslProgressState,
  NslQuizQuestion,
  NslSectionId,
  NslSignItem,
} from '../types/nepaliSignLanguage';
import {
  buildNslQuizQuestions,
  getSignsForSection,
  NSL_ALL_SIGNS,
  NSL_BADGES,
  NSL_OFFICIAL_RESOURCES,
  NSL_SECTIONS,
  pickLocalized,
} from '../data/nepaliSignLanguageData';
import {
  DEFAULT_NSL_PROGRESS,
  listCachedVideoSignIds,
  loadNslProgress,
  loadOfflineSectionPacks,
  saveNslProgress,
  saveOfflineSectionPack,
  updateDailyStreak,
} from '../lib/nslOfflineStore';
import { NslVideoPlayer } from './NslVideoPlayer';

type WorkspaceMode = 'learn' | 'quiz' | 'rewards';

const SECTION_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Languages,
  Type,
  BookOpen,
  Hash,
  Apple,
  Palette,
  MessageCircle,
  Smile,
  Sparkles,
};

const BADGE_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Hand,
  Sparkles,
  Compass,
  Star,
  Trophy,
  HardDriveDownload,
  Award,
};

const UI_COPY: Record<
  NslLocale,
  {
    headerTitle: string;
    headerSub: string;
    stars: string;
    completed: string;
    streak: string;
    sectionsHeading: string;
    learnTab: string;
    quizTab: string;
    rewardsTab: string;
    allLevels: string;
    beginner: string;
    intermediate: string;
    advanced: string;
    searchPlaceholder: string;
    allGroups: string;
    prevSign: string;
    nextSign: string;
    markLearned: string;
    learnedDone: string;
    saveFavorite: string;
    favorited: string;
    downloadOffline: string;
    downloadedOffline: string;
    practiceTipLabel: string;
    lessonsInSection: string;
    quizHeading: string;
    quizStart: string;
    quizNext: string;
    quizFinish: string;
    quizCorrect: string;
    quizWrong: string;
    quizScoreTitle: string;
    quizRetry: string;
    badgesTitle: string;
    officialSourcesTitle: string;
    officialSourcesSub: string;
    offlinePacksTitle: string;
    noMatches: string;
    favoritesOnly: string;
  }
> = {
  ne: {
    headerTitle: 'विशेष शिक्षा — नेपाली सांकेतिक भाषा',
    headerSub:
      'सुन्‍न र बोल्‍न नसक्‍ने बालबालिकाका लागि सजिलो, रंगीन र वास्तविक भिडियोमा आधारित सिकाइ केन्द्र',
    stars: 'तारा (Stars)',
    completed: 'सिकेका पाठ',
    streak: 'दैनिक अभ्यास',
    sectionsHeading: '९ सिकाइ खण्डहरू (Learning Sections)',
    learnTab: 'भिडियो हेर्नुहोस् र सिक्नुहोस्',
    quizTab: 'अभ्यास र क्विज (Quiz)',
    rewardsTab: 'पुरस्कार, अफलाइन र स्रोत',
    allLevels: 'सबै तह',
    beginner: 'सुरुवाती (Beginner)',
    intermediate: 'मध्यम (Intermediate)',
    advanced: 'उन्नत (Advanced)',
    searchPlaceholder: 'अक्षर, अंक वा शब्द खोज्नुहोस्...',
    allGroups: 'सबै उप-समूह',
    prevSign: 'अघिल्लो',
    nextSign: 'अर्को',
    markLearned: 'पाठ पूरा भयो (+२ ★)',
    learnedDone: 'सिकियो ✓',
    saveFavorite: 'मनपर्नेमा राख्‍नुहोस्',
    favorited: 'मनपर्नेमा छ',
    downloadOffline: 'यो खण्ड अफलाइन सेभ गर्नुहोस्',
    downloadedOffline: 'अफलाइन सेभ छ',
    practiceTipLabel: 'अभ्यास सुझाव',
    lessonsInSection: 'यस खण्डका पाठहरू',
    quizHeading: 'संकेत पहिचान क्विज',
    quizStart: 'नयाँ क्विज सुरु गर्नुहोस्',
    quizNext: 'अर्को प्रश्न',
    quizFinish: 'नतिजा हेर्नुहोस्',
    quizCorrect: 'स्याबास! सही उत्तर (+३ ★)',
    quizWrong: 'ध्यान दिनुहोस् — सही उत्तर हरियो रङमा छ।',
    quizScoreTitle: 'क्विज सम्पन्न भयो!',
    quizRetry: 'फेरि खेल्नुहोस्',
    badgesTitle: 'तपाईँका पुरस्कार र ब्याचहरू',
    officialSourcesTitle: 'आधिकारिक स्रोत र प्रतिलिपि अधिकार सम्मान',
    officialSourcesSub:
      'सबै सामग्री खुला शैक्षिक तथा आधिकारिक साझेदार स्रोतहरूको सम्मान र लिंकसहित प्रस्तुत गरिएको छ:',
    offlinePacksTitle: 'अफलाइन सेभ गरिएका खण्डहरू',
    noMatches: 'यो छनोटमा पाठ भेटिएन — फिल्टर वा खोज शब्द परिवर्तन गर्नुहोस्।',
    favoritesOnly: 'मनपर्ने मात्र',
  },
  hi: {
    headerTitle: 'विशेष शिक्षा — नेपाली सांकेतिक भाषा',
    headerSub:
      'सुनने और बोलने में असमर्थ बच्चों के लिए सरल, रंगीन और वास्तविक वीडियो आधारित सीखने का केंद्र',
    stars: 'सितारे (Stars)',
    completed: 'सीखे गए पाठ',
    streak: 'नियमित दिन',
    sectionsHeading: '9 मुख्य सीखने के भाग (Learning Sections)',
    learnTab: 'वीडियो देखें और सीखें',
    quizTab: 'अभ्यास व क्विज़ (Quiz)',
    rewardsTab: 'इनाम, ऑफलाइन व स्रोत',
    allLevels: 'सभी स्तर',
    beginner: 'शुरुआती (Beginner)',
    intermediate: 'मध्यम (Intermediate)',
    advanced: 'उन्नत (Advanced)',
    searchPlaceholder: 'अक्षर, गिनती या शब्द खोजें...',
    allGroups: 'सभी समूह',
    prevSign: 'पिछला',
    nextSign: 'अगला',
    markLearned: 'पाठ पूरा हुआ (+2 ★)',
    learnedDone: 'सीख लिया ✓',
    saveFavorite: 'पसंदीदा में जोड़ें',
    favorited: 'पसंदीदा',
    downloadOffline: 'इस भाग को ऑफलाइन सेव करें',
    downloadedOffline: 'ऑफलाइन सेव है',
    practiceTipLabel: 'अभ्यास सुझाव',
    lessonsInSection: 'इस भाग के पाठ',
    quizHeading: 'संकेत पहचान क्विज़',
    quizStart: 'नई क्विज़ शुरू करें',
    quizNext: 'अगला प्रश्न',
    quizFinish: 'परिणाम देखें',
    quizCorrect: 'शाबाश! बिल्कुल सही उत्तर (+3 ★)',
    quizWrong: 'ध्यान दें — सही उत्तर हरे रंग में दिखाया गया है।',
    quizScoreTitle: 'क्विज़ पूरी हुई!',
    quizRetry: 'फिर से खेलें',
    badgesTitle: 'आपके इनाम और बैज (Badges)',
    officialSourcesTitle: 'आधिकारिक स्रोत व कॉपीराइट सम्मान',
    officialSourcesSub:
      'सभी वीडियो और पाठ आधिकारिक व खुले शैक्षिक स्रोतों के लिंक और श्रेय के साथ दिखाए गए हैं:',
    offlinePacksTitle: 'ऑफलाइन सेव किए गए पाठ',
    noMatches: 'इस फ़िल्टर में कोई पाठ नहीं मिला — कृपया दूसरा स्तर या शब्द चुनें।',
    favoritesOnly: 'सिर्फ पसंदीदा',
  },
  en: {
    headerTitle: 'SPECIAL EDUCATION — NEPALI SIGN LANGUAGE',
    headerSub:
      'Child-friendly, accessible visual & real-video learning studio for deaf and hard-of-hearing students',
    stars: 'Stars',
    completed: 'Completed',
    streak: 'Day Streak',
    sectionsHeading: '9 Learning Sections',
    learnTab: 'Watch & Learn',
    quizTab: 'Practice & Quiz',
    rewardsTab: 'Rewards, Offline & Sources',
    allLevels: 'All Levels',
    beginner: 'Beginner',
    intermediate: 'Intermediate',
    advanced: 'Advanced',
    searchPlaceholder: 'Search letters, numbers, words...',
    allGroups: 'All Topics',
    prevSign: 'Previous',
    nextSign: 'Next',
    markLearned: 'Complete Lesson (+2 ★)',
    learnedDone: 'Completed ✓',
    saveFavorite: 'Save Favorite',
    favorited: 'Favorited',
    downloadOffline: 'Save Section Offline',
    downloadedOffline: 'Saved Offline',
    practiceTipLabel: 'Practice Tip',
    lessonsInSection: 'Lessons in this Section',
    quizHeading: 'Sign Recognition Quiz',
    quizStart: 'Start New Quiz',
    quizNext: 'Next Question',
    quizFinish: 'Finish Quiz',
    quizCorrect: 'Great job! Correct answer (+3 ★)',
    quizWrong: 'Look closely — the correct sign answer is highlighted in green.',
    quizScoreTitle: 'Quiz Complete!',
    quizRetry: 'Play Again',
    badgesTitle: 'Your Stars & Badges',
    officialSourcesTitle: 'Official Sources & Copyright Respect',
    officialSourcesSub:
      'All sign language lessons stream from or attribute verified official open-education partners:',
    offlinePacksTitle: 'Saved Offline Section Packs',
    noMatches: 'No signs matched your search — try clearing the filter.',
    favoritesOnly: 'Favorites Only',
  },
};

export const NepaliSignLanguageView: React.FC = () => {
  const { activeStudentId, account, firebaseUser, studyLanguage } = useSchool() as {
    activeStudentId?: string | null;
    account?: { id?: string } | null;
    firebaseUser?: { uid?: string } | null;
    studyLanguage?: string;
  };

  const profileKey = useMemo(() => {
    const uid = firebaseUser?.uid || account?.id || 'local';
    const child = activeStudentId || 'parent';
    return `${uid}_${child}`;
  }, [firebaseUser?.uid, account?.id, activeStudentId]);

  const [locale, setLocale] = useState<NslLocale>(() =>
    studyLanguage === 'english' ? 'en' : 'ne'
  );
  const t = UI_COPY[locale];

  const [mode, setMode] = useState<WorkspaceMode>('learn');
  const [selectedSectionId, setSelectedSectionId] =
    useState<NslSectionId>('nepali-alphabet');
  const [selectedLevel, setSelectedLevel] = useState<NslLevel | 'all'>('all');
  const [selectedSubGroup, setSelectedSubGroup] = useState<string>('all');
  const [favoritesOnly, setFavoritesOnly] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedSignId, setSelectedSignId] = useState<string>('np-vowel-1');

  const [progress, setProgress] = useState<NslProgressState>(DEFAULT_NSL_PROGRESS);
  const [cachedVideoSignIds, setCachedVideoSignIds] = useState<string[]>([]);
  const [offlinePackCounts, setOfflinePackCounts] = useState<Record<string, number>>({});
  const [offlineNotice, setOfflineNotice] = useState<string>('');

  // Quiz state
  const [quizQuestions, setQuizQuestions] = useState<NslQuizQuestion[]>([]);
  const [quizIdx, setQuizIdx] = useState<number>(0);
  const [selectedAnswerId, setSelectedAnswerId] = useState<string | null>(null);
  const [quizScore, setQuizScore] = useState<number>(0);
  const [quizFinished, setQuizFinished] = useState<boolean>(false);

  // Load isolated profile progress & offline cache status
  useEffect(() => {
    let active = true;
    (async () => {
      const [loaded, packs, cachedVids] = await Promise.all([
        loadNslProgress(profileKey),
        loadOfflineSectionPacks(),
        listCachedVideoSignIds(),
      ]);
      if (!active) return;
      const updated = updateDailyStreak(loaded);
      setProgress(updated);
      if (updated.lastActiveDate !== loaded.lastActiveDate) {
        void saveNslProgress(profileKey, updated);
      }
      const counts: Record<string, number> = {};
      packs.forEach((p) => {
        counts[p.sectionId] = p.itemCount;
      });
      setOfflinePackCounts(counts);
      setCachedVideoSignIds(cachedVids);
    })();
    return () => {
      active = false;
    };
  }, [profileKey]);

  const persistProgress = useCallback(
    (updater: (prev: NslProgressState) => NslProgressState) => {
      setProgress((prev) => {
        const next = updater(updateDailyStreak(prev));
        void saveNslProgress(profileKey, next);
        return next;
      });
    },
    [profileKey]
  );

  const sectionMeta = useMemo(
    () => NSL_SECTIONS.find((s) => s.id === selectedSectionId) || NSL_SECTIONS[0],
    [selectedSectionId]
  );

  const sectionSignsAll = useMemo(
    () => getSignsForSection(selectedSectionId, 'all'),
    [selectedSectionId]
  );

  const subGroups = useMemo(() => {
    const groups = new Set<string>();
    sectionSignsAll.forEach((s) => groups.add(s.subGroup));
    return Array.from(groups);
  }, [sectionSignsAll]);

  const filteredSigns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sectionSignsAll.filter((item) => {
      if (selectedLevel !== 'all' && item.level !== selectedLevel) return false;
      if (selectedSubGroup !== 'all' && item.subGroup !== selectedSubGroup) return false;
      if (favoritesOnly && !progress.favoriteSignIds.includes(item.id)) return false;
      if (!q) return true;
      return (
        item.glyph.toLowerCase().includes(q) ||
        item.title.ne.toLowerCase().includes(q) ||
        item.title.hi.toLowerCase().includes(q) ||
        item.title.en.toLowerCase().includes(q) ||
        item.meaning.en.toLowerCase().includes(q)
      );
    });
  }, [
    sectionSignsAll,
    selectedLevel,
    selectedSubGroup,
    favoritesOnly,
    progress.favoriteSignIds,
    searchQuery,
  ]);

  // Keep selectedSign synced cleanly when changing section or filter
  useEffect(() => {
    if (filteredSigns.length === 0) return;
    if (!filteredSigns.some((s) => s.id === selectedSignId)) {
      setSelectedSignId(filteredSigns[0].id);
    }
  }, [filteredSigns, selectedSignId]);

  const activeSign: NslSignItem = useMemo(() => {
    return (
      filteredSigns.find((s) => s.id === selectedSignId) ||
      filteredSigns[0] ||
      sectionSignsAll[0] ||
      NSL_ALL_SIGNS[0]
    );
  }, [filteredSigns, selectedSignId, sectionSignsAll]);

  const activeSignIndex = useMemo(
    () => filteredSigns.findIndex((s) => s.id === activeSign.id),
    [filteredSigns, activeSign.id]
  );

  const handleSelectSection = (id: NslSectionId) => {
    setSelectedSectionId(id);
    setSelectedSubGroup('all');
    setSearchQuery('');
    setFavoritesOnly(false);
    setOfflineNotice('');
    if (mode === 'quiz') {
      const qs = buildNslQuizQuestions(id, selectedLevel, 6);
      setQuizQuestions(qs);
      setQuizIdx(0);
      setSelectedAnswerId(null);
      setQuizScore(0);
      setQuizFinished(false);
    }
  };

  const handleMarkCompleted = (signId: string) => {
    persistProgress((prev) => {
      if (prev.completedSignIds.includes(signId)) return prev;
      return {
        ...prev,
        completedSignIds: [...prev.completedSignIds, signId],
        stars: prev.stars + 2,
      };
    });
  };

  const handleToggleFavorite = (signId: string) => {
    persistProgress((prev) => {
      const exists = prev.favoriteSignIds.includes(signId);
      return {
        ...prev,
        favoriteSignIds: exists
          ? prev.favoriteSignIds.filter((x) => x !== signId)
          : [...prev.favoriteSignIds, signId],
      };
    });
  };

  const handleSaveSectionOffline = async () => {
    const items = getSignsForSection(selectedSectionId, 'all');
    const pack = await saveOfflineSectionPack(selectedSectionId, items);
    setOfflinePackCounts((prev) => ({ ...prev, [selectedSectionId]: pack.itemCount }));
    persistProgress((prev) => ({
      ...prev,
      downloadedSectionIds: prev.downloadedSectionIds.includes(selectedSectionId)
        ? prev.downloadedSectionIds
        : [...prev.downloadedSectionIds, selectedSectionId],
    }));
    setOfflineNotice(
      locale === 'hi'
        ? `"${pickLocalized(sectionMeta.title, locale)}" (${pack.itemCount} पाठ) ऑफलाइन सेव हो गया है!`
        : locale === 'en'
          ? `Saved "${pickLocalized(sectionMeta.title, locale)}" (${pack.itemCount} lessons) offline!`
          : `"${pickLocalized(sectionMeta.title, locale)}" (${pack.itemCount} पाठ) अफलाइन सेभ भयो!`
    );
  };

  const startNewQuiz = useCallback(
    (secId = selectedSectionId, lvl = selectedLevel) => {
      const questions = buildNslQuizQuestions(secId, lvl, 6);
      setQuizQuestions(questions);
      setQuizIdx(0);
      setSelectedAnswerId(null);
      setQuizScore(0);
      setQuizFinished(false);
    },
    [selectedSectionId, selectedLevel]
  );

  useEffect(() => {
    if (mode === 'quiz' && quizQuestions.length === 0) {
      startNewQuiz();
    }
  }, [mode, quizQuestions.length, startNewQuiz]);

  const currentQuestion = quizQuestions[quizIdx];

  const handleQuizOptionClick = (optionId: string) => {
    if (!currentQuestion || selectedAnswerId) return;
    setSelectedAnswerId(optionId);
    const isRight = optionId === currentQuestion.correctOptionId;
    if (isRight) {
      setQuizScore((s) => s + 1);
      persistProgress((prev) => ({
        ...prev,
        stars: prev.stars + 3,
        completedSignIds: prev.completedSignIds.includes(currentQuestion.targetSign.id)
          ? prev.completedSignIds
          : [...prev.completedSignIds, currentQuestion.targetSign.id],
      }));
    }
  };

  const handleQuizAdvance = () => {
    if (quizIdx + 1 < quizQuestions.length) {
      setQuizIdx((i) => i + 1);
      setSelectedAnswerId(null);
      return;
    }
    setQuizFinished(true);
    persistProgress((prev) => ({
      ...prev,
      quizHistory: [
        {
          id: `attempt-${Date.now()}`,
          sectionId: selectedSectionId,
          level: selectedLevel === 'all' ? 'beginner' : selectedLevel,
          score: quizScore,
          total: quizQuestions.length,
          starsEarned: quizScore * 3,
          timestamp: Date.now(),
        },
        ...prev.quizHistory.slice(0, 29),
      ],
    }));
  };

  const handleCachedVideoChange = useCallback((signId: string, cached: boolean) => {
    setCachedVideoSignIds((prev) => {
      if (cached) return prev.includes(signId) ? prev : [...prev, signId];
      return prev.filter((id) => id !== signId);
    });
  }, []);

  const isCompleted = progress.completedSignIds.includes(activeSign.id);
  const isFavorited = progress.favoriteSignIds.includes(activeSign.id);

  return (
    <div className="mx-auto max-w-[1400px] space-y-5 pb-8">
      {/* Hero Header + Trilingual Switch + Kid-Friendly Stats */}
      <section className="rounded-3xl border border-sky-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-teal-600 text-white shadow-sm">
              <Hand className="h-7 w-7" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
                {t.headerTitle}
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {t.headerSub}
              </p>
            </div>
          </div>

          {/* Language Switcher: नेपाली / हिन्दी / English */}
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ['ne', 'नेपाली'],
                ['hi', 'हिन्दी'],
                ['en', 'English'],
              ] as Array<[NslLocale, string]>
            ).map(([loc, label]) => (
              <button
                key={loc}
                type="button"
                onClick={() => setLocale(loc)}
                className={`min-h-[44px] whitespace-nowrap rounded-xl px-4 py-2 text-sm font-bold transition ${
                  locale === loc
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Gamification Progress Summary Row */}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3 dark:border-amber-800/60 dark:bg-amber-950/35">
            <Star className="h-6 w-6 shrink-0 fill-amber-400 text-amber-500" />
            <div>
              <p className="text-xs font-semibold text-amber-900 dark:text-amber-200">{t.stars}</p>
              <p className="text-lg font-extrabold text-amber-950 dark:text-white">
                {progress.stars} ★
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/90 px-4 py-3 dark:border-emerald-800/60 dark:bg-emerald-950/35">
            <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <div>
              <p className="text-xs font-semibold text-emerald-900 dark:text-emerald-200">
                {t.completed}
              </p>
              <p className="text-lg font-extrabold text-emerald-950 dark:text-white">
                {progress.completedSignIds.length} / {NSL_ALL_SIGNS.length}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-orange-200 bg-orange-50/90 px-4 py-3 dark:border-orange-800/60 dark:bg-orange-950/35">
            <Flame className="h-6 w-6 shrink-0 text-orange-600 dark:text-orange-400" />
            <div>
              <p className="text-xs font-semibold text-orange-900 dark:text-orange-200">
                {t.streak}
              </p>
              <p className="text-lg font-extrabold text-orange-950 dark:text-white">
                {Math.max(1, progress.streakDays)} d
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/90 px-4 py-3 dark:border-indigo-800/60 dark:bg-indigo-950/35">
            <Award className="h-6 w-6 shrink-0 text-indigo-600 dark:text-indigo-400" />
            <div>
              <p className="text-xs font-semibold text-indigo-900 dark:text-indigo-200">Badges</p>
              <p className="text-lg font-extrabold text-indigo-950 dark:text-white">
                {progress.earnedBadgeIds.length} / {NSL_BADGES.length}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Primary Mode Tabs + Offline Save Action */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              ['learn', t.learnTab, BookOpen],
              ['quiz', t.quizTab, Trophy],
              ['rewards', t.rewardsTab, ShieldCheck],
            ] as Array<[WorkspaceMode, string, React.ComponentType<{ className?: string }>]>
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setMode(id);
                if (id === 'quiz') {
                  startNewQuiz(selectedSectionId, selectedLevel);
                }
              }}
              className={`inline-flex min-h-[46px] items-center gap-2 whitespace-nowrap rounded-2xl px-4 py-2.5 text-sm font-extrabold transition ${
                mode === id
                  ? 'bg-teal-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleSaveSectionOffline}
          className={`inline-flex min-h-[46px] items-center gap-2 whitespace-nowrap rounded-2xl px-4 py-2.5 text-sm font-bold transition ${
            offlinePackCounts[selectedSectionId]
              ? 'border border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-200'
              : 'border border-sky-300 bg-sky-50 text-sky-800 hover:bg-sky-100 dark:border-sky-700 dark:bg-sky-950/40 dark:text-sky-200'
          }`}
        >
          <HardDriveDownload className="h-4 w-4" />
          {offlinePackCounts[selectedSectionId] ? t.downloadedOffline : t.downloadOffline}
        </button>
      </div>

      {offlineNotice && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
          {offlineNotice}
        </div>
      )}

      {/* 9 Visual Tactile Category Sections */}
      <section className="space-y-2.5">
        <h3 className="font-display text-base font-extrabold text-slate-800 dark:text-slate-100">
          {t.sectionsHeading}
        </h3>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {NSL_SECTIONS.map((sec) => {
            const Icon = SECTION_ICON_MAP[sec.iconName] || Hand;
            const totalInSec = getSignsForSection(sec.id, 'all').length;
            const doneInSec = getSignsForSection(sec.id, 'all').filter((s) =>
              progress.completedSignIds.includes(s.id)
            ).length;
            const active = selectedSectionId === sec.id;
            const pct = totalInSec > 0 ? Math.round((doneInSec / totalInSec) * 100) : 0;

            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => handleSelectSection(sec.id)}
                className={`flex min-h-[78px] items-center gap-3 rounded-2xl border p-3.5 text-left transition ${
                  active
                    ? 'border-sky-500 bg-white ring-2 ring-sky-500/30 dark:border-sky-400 dark:bg-slate-900'
                    : `${sec.bgTintClass} hover:brightness-97`
                }`}
              >
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${sec.colorClass} text-white shadow-sm`}
                >
                  <Icon className="h-6 w-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                      {sec.order}. {pickLocalized(sec.title, locale)}
                    </p>
                    <span className="shrink-0 text-xs font-bold text-slate-600 dark:text-slate-300">
                      {doneInSec}/{totalInSec}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-slate-600 dark:text-slate-300">
                    {pickLocalized(sec.subtitle, locale)}
                  </p>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${sec.colorClass}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Level Filter + Search Bar */}
      {mode !== 'rewards' && (
        <section className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm md:flex-row md:items-center md:justify-between dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ['all', t.allLevels],
                ['beginner', t.beginner],
                ['intermediate', t.intermediate],
                ['advanced', t.advanced],
              ] as Array<[NslLevel | 'all', string]>
            ).map(([lvl, label]) => (
              <button
                key={lvl}
                type="button"
                onClick={() => {
                  setSelectedLevel(lvl);
                  if (mode === 'quiz') {
                    startNewQuiz(selectedSectionId, lvl);
                  }
                }}
                className={`min-h-[44px] whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                  selectedLevel === lvl
                    ? 'bg-slate-900 text-white dark:bg-sky-500 dark:text-slate-950'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}

            {mode === 'learn' && (
              <button
                type="button"
                onClick={() => setFavoritesOnly((prev) => !prev)}
                className={`inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                  favoritesOnly
                    ? 'bg-rose-600 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                <Heart className="h-3.5 w-3.5" />
                {t.favoritesOnly}
              </button>
            )}
          </div>

          {mode === 'learn' && (
            <div className="relative w-full md:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 pr-3 pl-9 text-sm font-medium text-slate-900 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          )}
        </section>
      )}

      {/* WORKSPACE MODE 1: WATCH & LEARN */}
      {mode === 'learn' && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Left / Main Stage (7 cols) */}
          <div className="space-y-4 xl:col-span-7">
            <NslVideoPlayer
              sign={activeSign}
              locale={locale}
              onVideoCachedChange={handleCachedVideoChange}
            />

            {/* Practice Tip + Stepper + Mark Completed */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-extrabold uppercase tracking-wide text-teal-700 dark:text-teal-300">
                    {t.practiceTipLabel} · {activeSign.subGroup}
                  </p>
                  <p className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                    {pickLocalized(activeSign.meaning, locale)}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {pickLocalized(activeSign.practiceTip, locale)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleFavorite(activeSign.id)}
                    className={`inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                      isFavorited
                        ? 'bg-rose-600 text-white'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <Bookmark className="h-4 w-4" />
                    {isFavorited ? t.favorited : t.saveFavorite}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleMarkCompleted(activeSign.id)}
                    className={`inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-sm font-extrabold transition ${
                      isCompleted
                        ? 'bg-emerald-600 text-white'
                        : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {isCompleted ? t.learnedDone : t.markLearned}
                  </button>
                </div>
              </div>

              {/* Previous / Next Navigation */}
              <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                <button
                  type="button"
                  disabled={activeSignIndex <= 0}
                  onClick={() =>
                    activeSignIndex > 0 &&
                    setSelectedSignId(filteredSigns[activeSignIndex - 1].id)
                  }
                  className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-bold text-slate-800 transition hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <ArrowLeft className="h-4 w-4" />
                  {t.prevSign}
                </button>

                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  {activeSignIndex >= 0 ? activeSignIndex + 1 : 1} /{' '}
                  {Math.max(1, filteredSigns.length)}
                </span>

                <button
                  type="button"
                  disabled={activeSignIndex < 0 || activeSignIndex >= filteredSigns.length - 1}
                  onClick={() =>
                    activeSignIndex >= 0 &&
                    activeSignIndex + 1 < filteredSigns.length &&
                    setSelectedSignId(filteredSigns[activeSignIndex + 1].id)
                  }
                  className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl bg-sky-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-sky-700 disabled:opacity-40"
                >
                  {t.nextSign}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Right Lesson Picker Grid (5 cols) */}
          <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm xl:col-span-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
                {t.lessonsInSection} ({filteredSigns.length})
              </h3>
              <a
                href={sectionMeta.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-bold text-sky-700 hover:underline dark:text-sky-300"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                OLE / NSL
              </a>
            </div>

            {subGroups.length > 1 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedSubGroup('all')}
                  className={`min-h-[38px] whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    selectedSubGroup === 'all'
                      ? 'bg-sky-600 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  {t.allGroups}
                </button>
                {subGroups.map((grp) => (
                  <button
                    key={grp}
                    type="button"
                    onClick={() => setSelectedSubGroup(grp)}
                    className={`min-h-[38px] whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                      selectedSubGroup === grp
                        ? 'bg-sky-600 text-white'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {grp}
                  </button>
                ))}
              </div>
            )}

            <div className="mt-3 grid max-h-[540px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
              {filteredSigns.length === 0 ? (
                <p className="col-span-full py-10 text-center text-sm font-medium text-slate-500 dark:text-slate-400">
                  {t.noMatches}
                </p>
              ) : (
                filteredSigns.map((item) => {
                  const selected = item.id === activeSign.id;
                  const done = progress.completedSignIds.includes(item.id);
                  const cached = cachedVideoSignIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedSignId(item.id)}
                      className={`relative flex min-h-[84px] flex-col items-center justify-center rounded-2xl border p-2.5 text-center transition ${
                        selected
                          ? 'border-sky-500 bg-sky-50 ring-2 ring-sky-500/35 dark:border-sky-400 dark:bg-sky-950/50'
                          : 'border-slate-200 bg-slate-50/80 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/70 dark:hover:bg-slate-800'
                      }`}
                    >
                      {done && (
                        <CheckCircle2 className="absolute top-1.5 right-1.5 h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      )}
                      {cached && (
                        <HardDriveDownload className="absolute top-1.5 left-1.5 h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                      )}
                      <span
                        className="text-2xl font-extrabold text-slate-900 dark:text-white"
                        style={item.accentHex ? { color: item.accentHex } : undefined}
                      >
                        {item.glyph}
                      </span>
                      <span className="mt-1 line-clamp-2 text-xs font-bold text-slate-700 dark:text-slate-200">
                        {pickLocalized(item.title, locale)}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* WORKSPACE MODE 2: INTERACTIVE PRACTICE QUIZ */}
      {mode === 'quiz' && (
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          {quizFinished ? (
            <div className="mx-auto max-w-lg py-6 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 dark:bg-amber-950/50 dark:text-amber-300">
                <Trophy className="h-9 w-9" />
              </div>
              <h3 className="mt-3 font-display text-2xl font-extrabold text-slate-900 dark:text-white">
                {t.quizScoreTitle}
              </h3>
              <p className="mt-2 text-lg font-bold text-emerald-700 dark:text-emerald-300">
                {quizScore} / {quizQuestions.length} · +{quizScore * 3} ★
              </p>
              <button
                type="button"
                onClick={() => startNewQuiz(selectedSectionId, selectedLevel)}
                className="mt-5 inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-sky-600 px-6 py-3 text-base font-extrabold text-white shadow-sm transition hover:bg-sky-700"
              >
                {t.quizRetry}
              </button>
            </div>
          ) : currentQuestion ? (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-sm font-extrabold text-sky-700 dark:text-sky-300">
                    {t.quizHeading} · {quizIdx + 1} / {quizQuestions.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => startNewQuiz(selectedSectionId, selectedLevel)}
                    className="min-h-[38px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    {t.quizStart}
                  </button>
                </div>
                <NslVideoPlayer sign={currentQuestion.targetSign} locale={locale} />
              </div>

              <div className="flex flex-col justify-between gap-4 lg:col-span-5">
                <div>
                  <p className="text-base font-extrabold text-slate-900 dark:text-white">
                    {pickLocalized(currentQuestion.prompt, locale)}
                  </p>
                  <div className="mt-4 grid grid-cols-1 gap-2.5">
                    {currentQuestion.options.map((opt) => {
                      const picked = selectedAnswerId === opt.id;
                      const isCorrect = opt.id === currentQuestion.correctOptionId;
                      let btnClass =
                        'border-slate-200 bg-slate-50 text-slate-900 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white';
                      if (selectedAnswerId) {
                        if (isCorrect) {
                          btnClass =
                            'border-emerald-500 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-500/35 dark:border-emerald-400 dark:bg-emerald-950/60 dark:text-emerald-100';
                        } else if (picked) {
                          btnClass =
                            'border-rose-500 bg-rose-50 text-rose-950 dark:border-rose-400 dark:bg-rose-950/60 dark:text-rose-100';
                        }
                      }

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={Boolean(selectedAnswerId)}
                          onClick={() => handleQuizOptionClick(opt.id)}
                          className={`flex min-h-[56px] items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition ${btnClass}`}
                        >
                          <div className="flex items-center gap-3">
                            <span className="inline-flex h-10 min-w-[40px] items-center justify-center rounded-xl bg-white px-2 text-lg font-extrabold text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white">
                              {opt.glyph}
                            </span>
                            <span className="text-sm font-extrabold">
                              {pickLocalized(opt.label, locale)}
                            </span>
                          </div>
                          {selectedAnswerId && isCorrect && (
                            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                          )}
                          {selectedAnswerId && picked && !isCorrect && (
                            <XCircle className="h-5 w-5 shrink-0 text-rose-600" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {selectedAnswerId && (
                  <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {selectedAnswerId === currentQuestion.correctOptionId
                        ? t.quizCorrect
                        : t.quizWrong}
                    </p>
                    <button
                      type="button"
                      onClick={handleQuizAdvance}
                      className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-extrabold text-white transition hover:bg-sky-700"
                    >
                      {quizIdx + 1 < quizQuestions.length ? t.quizNext : t.quizFinish}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </section>
      )}

      {/* WORKSPACE MODE 3: REWARDS, OFFLINE PACKS & OFFICIAL COPYRIGHT ATTRIBUTION */}
      {mode === 'rewards' && (
        <div className="space-y-5">
          {/* Earned Badges Grid */}
          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h3 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
              {t.badgesTitle}
            </h3>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {NSL_BADGES.map((b) => {
                const earned = progress.earnedBadgeIds.includes(b.id);
                const BIcon = BADGE_ICON_MAP[b.icon] || Award;
                return (
                  <div
                    key={b.id}
                    className={`rounded-2xl border p-4 transition ${
                      earned
                        ? 'border-amber-300 bg-amber-50/90 dark:border-amber-700 dark:bg-amber-950/35'
                        : 'border-slate-200 bg-slate-50 opacity-75 dark:border-slate-800 dark:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                          earned
                            ? 'bg-amber-500 text-white'
                            : 'bg-slate-200 text-slate-500 dark:bg-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <BIcon className="h-5 w-5" />
                      </div>
                      <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                        {pickLocalized(b.title, locale)}
                      </p>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {pickLocalized(b.desc, locale)}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Saved Offline Section Packs Summary */}
          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h3 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
              {t.offlinePacksTitle}
            </h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {NSL_SECTIONS.map((sec) => {
                const count = offlinePackCounts[sec.id];
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => {
                      handleSelectSection(sec.id);
                      setMode('learn');
                    }}
                    className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold ${
                      count
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-200'
                        : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    <HardDriveDownload className="h-3.5 w-3.5" />
                    {pickLocalized(sec.title, locale)} {count ? `(${count})` : ''}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Official Sources & Copyright Respect */}
          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h3 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
              {t.officialSourcesTitle}
            </h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              {t.officialSourcesSub}
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              {NSL_OFFICIAL_RESOURCES.map((res) => (
                <div
                  key={res.id}
                  className="flex flex-col justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/70"
                >
                  <div>
                    <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                      {res.name}
                    </p>
                    <p className="mt-0.5 text-xs font-semibold text-teal-700 dark:text-teal-300">
                      {res.license}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {pickLocalized(res.note, locale)}
                    </p>
                  </div>
                  <a
                    href={res.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-bold text-sky-700 hover:underline dark:text-sky-300"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    {res.url}
                  </a>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
