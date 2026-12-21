import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  HelpCircle,
  Image as ImageIcon,
  MessageSquareText,
  RotateCcw,
  Search,
  Sparkles,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  DAILY_ENGLISH_CATEGORY_MAP,
  DAILY_ENGLISH_LESSON_PACKS,
  DAILY_ENGLISH_SENTENCES_1000,
  DAILY_ENGLISH_TOTAL_COUNT,
  DAILY_SENTENCE_CATEGORIES,
  formatDailySentenceLine,
  type DailySentenceCategoryId,
  type DailySentenceEntry,
} from '../lib/dailyEnglishData';
import { speakTextHybrid, stopSpeaking } from '../lib/voiceAndAi';
import { useSchool } from '../context/SchoolContext';

interface DailyEnglish1000ViewProps {
  onBack: () => void;
}

type ViewMode = 'list' | 'focus' | 'quiz' | 'chart';
type QuizType = 'ne-to-en' | 'en-to-ne' | 'audio-to-ne';

interface QuizQuestion {
  target: DailySentenceEntry;
  options: DailySentenceEntry[];
}

const BOOKMARKS_KEY = 'mss_daily_english_1000_bookmarks_v1';
const QUIZ_BEST_KEY = 'mss_daily_english_1000_best_v1';
const REFERENCE_CHART_SRC = '/assets/aistudio/IMG_2063_8fe705ba.jpeg';

function normalizeDigits(raw: string): string {
  return raw
    .replace(/[०-९]/g, (d) => String('०१२३४५६७८९'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
}

function generateQuizQuestion(pool: DailySentenceEntry[]): QuizQuestion {
  const safePool = pool.length >= 4 ? pool : [...DAILY_ENGLISH_SENTENCES_1000];
  const target = safePool[Math.floor(Math.random() * safePool.length)];
  const opts: DailySentenceEntry[] = [target];
  let guard = 0;
  while (opts.length < 4 && guard < 120) {
    guard++;
    const cand = safePool[Math.floor(Math.random() * safePool.length)];
    if (!opts.some((o) => o.id === cand.id)) {
      opts.push(cand);
    }
  }
  for (let i = opts.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [opts[i], opts[j]] = [opts[j], opts[i]];
  }
  return { target, options: opts };
}

export const DailyEnglish1000View: React.FC<DailyEnglish1000ViewProps> = ({ onBack }) => {
  const { preferredLanguage } = useSchool();
  const isNe = preferredLanguage === 'ne';
  const isUr = preferredLanguage === 'ur';
  const tr = (ne: string, en: string, ur: string) => (isUr ? ur : isNe ? ne : en);

  const [mode, setMode] = useState<ViewMode>('list');
  const [selectedCategory, setSelectedCategory] = useState<DailySentenceCategoryId>('all');
  const [selectedPackIdx, setSelectedPackIdx] = useState<number>(0);
  const [usePackFilter, setUsePackFilter] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [focusId, setFocusId] = useState<number>(1);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const speakTimerRef = useRef<number | null>(null);

  const [bookmarks, setBookmarks] = useState<number[]>(() => {
    try {
      const raw = localStorage.getItem(BOOKMARKS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((n): n is number => typeof n === 'number') : [];
    } catch {
      return [];
    }
  });

  // Quiz state
  const [quizScope, setQuizScope] = useState<'filtered' | 'chart-29' | 'all'>('chart-29');
  const [quizType, setQuizType] = useState<QuizType>('ne-to-en');
  const [quizScore, setQuizScore] = useState<number>(0);
  const [quizTotal, setQuizTotal] = useState<number>(0);
  const [quizStreak, setQuizStreak] = useState<number>(0);
  const [quizPicked, setQuizPicked] = useState<number | null>(null);
  const [bestScore, setBestScore] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(QUIZ_BEST_KEY) || 0) || 0;
    } catch {
      return 0;
    }
  });

  const bookmarkSet = useMemo(() => new Set(bookmarks), [bookmarks]);
  const activePack = DAILY_ENGLISH_LESSON_PACKS[selectedPackIdx] || DAILY_ENGLISH_LESSON_PACKS[0];

  useEffect(() => {
    return () => {
      stopSpeaking();
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      if (speakTimerRef.current !== null) window.clearTimeout(speakTimerRef.current);
    };
  }, []);

  const toggleBookmark = useCallback((id: number) => {
    setBookmarks((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      return next;
    });
  }, []);

  const speakEnglish = useCallback((entry: DailySentenceEntry, tag = 'row') => {
    const key = `${tag}_${entry.id}`;
    setSpeakingId(key);
    if (speakTimerRef.current !== null) window.clearTimeout(speakTimerRef.current);
    const estMs = Math.max(1400, Math.min(4500, entry.english.length * 90));
    speakTimerRef.current = window.setTimeout(() => {
      setSpeakingId((cur) => (cur === key ? null : cur));
    }, estMs);
    void speakTextHybrid({
      text: entry.english,
      language: 'en',
      rate: 0.92,
      activeId: key,
    }).catch(() => {
      setSpeakingId((cur) => (cur === key ? null : cur));
    });
  }, []);

  const handleCopy = useCallback(async (entry: DailySentenceEntry) => {
    try {
      await navigator.clipboard.writeText(formatDailySentenceLine(entry));
      setCopiedId(entry.id);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore if clipboard blocked
    }
  }, []);

  const filteredSentences = useMemo(() => {
    const q = normalizeDigits(searchQuery.trim().toLowerCase());
    if (q) {
      return DAILY_ENGLISH_SENTENCES_1000.filter((item) => {
        if (String(item.id) === q) return true;
        return (
          item.nepali.toLowerCase().includes(q) ||
          item.english.toLowerCase().includes(q) ||
          item.pronunciationNe.toLowerCase().includes(q) ||
          item.urdu.toLowerCase().includes(q)
        );
      });
    }

    if (selectedCategory === 'chart-29') {
      return DAILY_ENGLISH_SENTENCES_1000.filter((item) => item.isFromChart29);
    }
    if (selectedCategory === 'saved') {
      return DAILY_ENGLISH_SENTENCES_1000.filter((item) => bookmarkSet.has(item.id));
    }
    if (selectedCategory !== 'all') {
      return DAILY_ENGLISH_SENTENCES_1000.filter((item) => item.category === selectedCategory);
    }
    if (usePackFilter) {
      return DAILY_ENGLISH_SENTENCES_1000.filter(
        (item) => item.id >= activePack.start && item.id <= activePack.end
      );
    }
    return [...DAILY_ENGLISH_SENTENCES_1000];
  }, [searchQuery, selectedCategory, bookmarkSet, usePackFilter, activePack]);

  const quizPool = useMemo(() => {
    if (quizScope === 'chart-29') {
      return DAILY_ENGLISH_SENTENCES_1000.filter((s) => s.isFromChart29);
    }
    if (quizScope === 'filtered' && filteredSentences.length >= 4) {
      return filteredSentences;
    }
    return [...DAILY_ENGLISH_SENTENCES_1000];
  }, [quizScope, filteredSentences]);

  const [question, setQuestion] = useState<QuizQuestion>(() =>
    generateQuizQuestion(DAILY_ENGLISH_SENTENCES_1000.filter((s) => s.isFromChart29))
  );

  useEffect(() => {
    setQuestion(generateQuizQuestion(quizPool));
    setQuizPicked(null);
  }, [quizPool, quizType]);

  const focusEntry = useMemo(
    () => DAILY_ENGLISH_SENTENCES_1000.find((s) => s.id === focusId) || DAILY_ENGLISH_SENTENCES_1000[0],
    [focusId]
  );

  const handleAnswer = (pickedId: number) => {
    if (quizPicked !== null) return;
    setQuizPicked(pickedId);
    setQuizTotal((t) => t + 1);
    if (pickedId === question.target.id) {
      const nextScore = quizScore + 1;
      setQuizScore(nextScore);
      setQuizStreak((s) => s + 1);
      if (nextScore > bestScore) {
        setBestScore(nextScore);
        try {
          localStorage.setItem(QUIZ_BEST_KEY, String(nextScore));
        } catch {
          // ignore
        }
      }
    } else {
      setQuizStreak(0);
    }
  };

  const handleNextQuestion = () => {
    stopSpeaking();
    setQuestion(generateQuizQuestion(quizPool));
    setQuizPicked(null);
  };

  const copyPackVisibleText = async () => {
    const sample = filteredSentences.slice(0, 100).map(formatDailySentenceLine).join('\n');
    try {
      await navigator.clipboard.writeText(sample);
      setCopiedId(-1);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="mss-emerald-hero rounded-3xl p-4 sm:p-6 text-white shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                onBack();
              }}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 hover:bg-white/25 transition"
              aria-label="Back to Games"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold">
                <MessageSquareText className="h-3.5 w-3.5" />
                <span>{DAILY_ENGLISH_TOTAL_COUNT}+ Daily Conversation Sentences · 100% Offline</span>
              </div>
              <h1 className="mt-1.5 font-display text-lg sm:text-2xl font-bold leading-tight">
                {tr(
                  'दैनिक प्रयोग हुने अंग्रेजी वाक्यहरू (१,२००+ टेक्स्ट + आवाज + क्विज)',
                  'Daily Use English Sentences (1,200+ Text, Audio & Quiz)',
                  'روزمرہ انگریزی جملے (۱,۲۰۰+ متن، آواز اور کوئز)'
                )}
              </h1>
              <p className="mt-0.5 text-xs sm:text-sm text-white/85">
                {tr(
                  'तपाईंले पठाउनुभएको २९ वाक्य सहित १,२४५ वास्तविक वाक्य: नेपाली — English — (नेपाली उच्चारण) र उर्दू अर्थ सहित!',
                  'Includes all 29 sentences from your chart plus 1,216 everyday phrases with Nepali, English, Devanagari pronunciation & Urdu.',
                  'آپ کے چارٹ کے تمام ۲۹ جملوں سمیت ۱,۲۴۵ حقیقی روزمرہ جملے نیپالی، انگریزی تلفظ اور اردو ترجمے کے ساتھ۔'
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="rounded-xl bg-white/15 px-3 py-1.5 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-white/80">
                {tr('जम्मा', 'Total', 'کل')}
              </p>
              <p className="font-mono-num text-sm font-bold">{DAILY_ENGLISH_TOTAL_COUNT}</p>
            </div>
            <div className="rounded-xl bg-white/15 px-3 py-1.5 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-white/80">
                {tr('सेभ', 'Saved', 'محفوظ')}
              </p>
              <p className="font-mono-num text-sm font-bold">{bookmarks.length}</p>
            </div>
            <div className="rounded-xl bg-white/15 px-3 py-1.5 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-white/80">
                {tr('बेस्ट', 'Best', 'بہترین')}
              </p>
              <p className="font-mono-num text-sm font-bold">{bestScore}</p>
            </div>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { id: 'list' as const, icon: BookOpen, label: tr('टेक्स्ट सूची', 'Text List', 'متن فہرست') },
            { id: 'focus' as const, icon: Sparkles, label: tr('फोकस कार्ड', 'Focus Card', 'فوکس کارڈ') },
            { id: 'quiz' as const, icon: HelpCircle, label: tr('क्विज परीक्षा', 'Quiz Game', 'کوئز گیم') },
            { id: 'chart' as const, icon: ImageIcon, label: tr('२९ वाक्य चार्ट', 'Reference Chart', 'اصل چارٹ') },
          ].map((tab) => {
            const TabIcon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  stopSpeaking();
                  setMode(tab.id);
                }}
                className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                  active
                    ? 'bg-white text-[#005F56] shadow-xs'
                    : 'bg-white/15 text-white hover:bg-white/25'
                }`}
              >
                <TabIcon className="h-4 w-4 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* MODE 1: SEARCHABLE COPYABLE TEXT LIST */}
      {mode === 'list' && (
        <div className="space-y-3">
          {/* Search + Copy visible */}
          <div className="mss-glass-card rounded-2xl p-3 sm:p-4 space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#45645F]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={tr(
                    'वाक्य, शब्द वा नम्बर खोज्नुहोस् (जस्तै: remember, भोक, 26)...',
                    'Search English, Nepali, pronunciation, Urdu, or # (e.g., 26)...',
                    'جملہ، لفظ یا نمبر تلاش کریں (مثلاً 26)...'
                  )}
                  className="w-full rounded-xl border border-[#BDC9C6] bg-white py-2.5 pl-9 pr-3 text-xs sm:text-sm text-[#181C1B] focus:border-[#005F56] focus:outline-none focus:ring-2 focus:ring-[#005F56]/20 dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-white"
                />
              </div>

              <button
                type="button"
                onClick={() => void copyPackVisibleText()}
                className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#005F56]/40 bg-[#C7EAE3]/50 px-3.5 py-2 text-xs font-bold text-[#005F56] hover:bg-[#C7EAE3] dark:border-[#7DD6C9]/40 dark:bg-[#2F4F4A] dark:text-[#7DD6C9]"
              >
                {copiedId === -1 ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>
                  {copiedId === -1
                    ? tr('कपी भयो!', 'Copied!', 'کاپی ہو گیا!')
                    : tr('सूची कपी गर्नुहोस्', 'Copy List Text', 'فہرست کاپی کریں')}
                </span>
              </button>
            </div>

            {/* Category filter chips */}
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('chart-29');
                }}
                className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                  selectedCategory === 'chart-29' && !searchQuery
                    ? 'bg-amber-600 text-white'
                    : 'bg-amber-100 text-amber-900 hover:bg-amber-200 dark:bg-amber-950/50 dark:text-amber-200'
                }`}
              >
                {tr('★ तपाईंको २९ वाक्य', '★ Chart 29 Sentences', '★ چارٹ ۲۹ جملے')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                  setUsePackFilter(true);
                }}
                className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                  selectedCategory === 'all' && usePackFilter && !searchQuery
                    ? 'bg-[#005F56] text-white dark:bg-[#7DD6C9] dark:text-[#003732]'
                    : 'bg-[#EBEFED] text-[#3E4947] hover:bg-[#DCE4E1] dark:bg-[#262B2A] dark:text-[#BDC9C6]'
                }`}
              >
                {tr('१००-१०० पाठ', '100-Packs', '۱۰۰ کے حصے')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('saved');
                }}
                className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                  selectedCategory === 'saved' && !searchQuery
                    ? 'bg-rose-600 text-white'
                    : 'bg-rose-100 text-rose-800 hover:bg-rose-200 dark:bg-rose-950/40 dark:text-rose-200'
                }`}
              >
                {tr(`सेभ गरिएका (${bookmarks.length})`, `Saved (${bookmarks.length})`, `محفوظ (${bookmarks.length})`)}
              </button>
              {DAILY_SENTENCE_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory(cat.id);
                  }}
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                    selectedCategory === cat.id && !searchQuery
                      ? 'bg-[#005F56] text-white dark:bg-[#7DD6C9] dark:text-[#003732]'
                      : 'bg-[#F1F4F2] text-[#3E4947] hover:bg-[#E1E7E4] dark:bg-[#1C2120] dark:text-[#BDC9C6]'
                  }`}
                >
                  {tr(cat.labelNe, cat.labelEn, cat.labelUr)}
                </button>
              ))}
            </div>

            {/* 100-sentence pack selector when viewing 'all' */}
            {!searchQuery && selectedCategory === 'all' && usePackFilter && (
              <div className="flex flex-wrap items-center gap-1.5 border-t border-[#BDC9C6]/50 pt-2.5 dark:border-[#3E4947]">
                {DAILY_ENGLISH_LESSON_PACKS.map((pack) => (
                  <button
                    key={pack.index}
                    type="button"
                    onClick={() => setSelectedPackIdx(pack.index)}
                    className={`rounded-lg px-2.5 py-1 font-mono-num text-[11px] font-bold transition ${
                      selectedPackIdx === pack.index
                        ? 'bg-[#844229] text-white dark:bg-[#FFB59C] dark:text-[#4D1F0D]'
                        : 'bg-white border border-[#BDC9C6]/70 text-[#3E4947] hover:bg-[#EBEFED] dark:border-[#3E4947] dark:bg-[#181C1B] dark:text-[#BDC9C6]'
                    }`}
                  >
                    {pack.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Count Summary */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs font-semibold text-[#45645F] dark:text-[#ABCDC7]">
            <span>
              {tr(
                `देखाइएका वाक्यहरू: ${filteredSentences.length}`,
                `Showing ${filteredSentences.length} sentences`,
                `دکھائے جا رہے جملے: ${filteredSentences.length}`
              )}
            </span>
            <span className="text-[11px]">
              {tr(
                'ढाँचा: नेपाली — English — (नेपाली उच्चारण) | اردو',
                'Format: Nepali — English — (Devanagari Pronunciation) | Urdu',
                'ترتیب: نیپالی — انگریزی — (تلفظ) | اردو'
              )}
            </span>
          </div>

          {/* Real Selectable Text Rows */}
          {filteredSentences.length === 0 ? (
            <div className="mss-glass-card rounded-2xl p-8 text-center text-sm text-[#45645F] dark:text-[#ABCDC7]">
              {selectedCategory === 'saved'
                ? tr(
                    'अहिलेसम्म कुनै वाक्य सेभ गरिएको छैन। तारा/बुकमार्क आइकन थिचेर सेभ गर्नुहोस्।',
                    'No saved sentences yet. Tap the bookmark icon on any sentence to save it.',
                    'ابھی تک کوئی جملہ محفوظ نہیں ہوا۔'
                  )
                : tr(
                    'खोजिएको शब्दसँग मिल्ने वाक्य भेटिएन।',
                    'No matching sentence found.',
                    'کوئی ملتا ہوا جملہ نہیں ملا۔'
                  )}
            </div>
          ) : (
            <div className="space-y-2">
              {filteredSentences.map((entry) => {
                const isBookmarked = bookmarkSet.has(entry.id);
                const isSpeaking = speakingId === `row_${entry.id}`;
                const catMeta = DAILY_ENGLISH_CATEGORY_MAP.get(entry.category);

                return (
                  <div
                    key={entry.id}
                    className={`rounded-2xl border p-3 sm:p-3.5 transition ${
                      entry.isFromChart29
                        ? 'border-amber-300/80 bg-amber-50/55 dark:border-amber-800/70 dark:bg-amber-950/20'
                        : 'border-[#BDC9C6]/70 bg-white dark:border-[#3E4947] dark:bg-[#181C1B]'
                    }`}
                  >
                    <div className="flex items-start gap-2.5 sm:gap-3">
                      <span
                        className={`flex h-7 min-w-[2.1rem] shrink-0 items-center justify-center rounded-lg px-1.5 font-mono-num text-[11px] font-extrabold ${
                          entry.isFromChart29
                            ? 'bg-amber-600 text-white'
                            : 'bg-[#005F56] text-white dark:bg-[#2F4F4A] dark:text-[#7DD6C9]'
                        }`}
                      >
                        {entry.id}
                      </span>

                      <div className="min-w-0 flex-1 select-text space-y-1">
                        {/* Exact chart line in crisp selectable text */}
                        <p className="text-sm sm:text-[15px] leading-snug text-[#181C1B] dark:text-[#F0F5F3]">
                          <span className="font-bold text-[#B91C1C] dark:text-[#FCA5A5]">
                            {entry.nepali}
                          </span>
                          <span className="mx-1.5 text-slate-400">—</span>
                          <span className="font-extrabold text-[#1E3A8A] dark:text-[#93C5FD]">
                            {entry.english}
                          </span>
                          <span className="mx-1.5 text-slate-400">—</span>
                          <span className="font-bold text-[#047857] dark:text-[#6EE7B7]">
                            ({entry.pronunciationNe})
                          </span>
                        </p>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            dir="rtl"
                            lang="ur"
                            className="font-medium text-xs sm:text-sm text-[#45645F] dark:text-[#ABCDC7]"
                          >
                            {entry.urdu}
                          </span>
                          {catMeta && (
                            <span className="rounded-md bg-[#F1F4F2] px-2 py-0.5 text-[10px] font-semibold text-[#45645F] dark:bg-[#262B2A] dark:text-[#ABCDC7]">
                              {tr(catMeta.labelNe, catMeta.labelEn, catMeta.labelUr)}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Row actions */}
                      <div className="flex shrink-0 flex-col sm:flex-row items-center gap-1">
                        <button
                          type="button"
                          onClick={() => speakEnglish(entry, 'row')}
                          title="Listen English pronunciation"
                          aria-label={`Listen: ${entry.english}`}
                          className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${
                            isSpeaking
                              ? 'border-[#005F56] bg-[#005F56] text-white'
                              : 'border-[#BDC9C6]/80 bg-[#F6FAF8] text-[#005F56] hover:bg-[#C7EAE3] dark:border-[#3E4947] dark:bg-[#262B2A] dark:text-[#7DD6C9]'
                          }`}
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleCopy(entry)}
                          title="Copy sentence text"
                          aria-label={`Copy sentence ${entry.id}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#BDC9C6]/80 bg-[#F6FAF8] text-[#3E4947] hover:bg-[#EBEFED] dark:border-[#3E4947] dark:bg-[#262B2A] dark:text-[#BDC9C6]"
                        >
                          {copiedId === entry.id ? (
                            <Check className="h-4 w-4 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleBookmark(entry.id)}
                          title={isBookmarked ? 'Remove bookmark' : 'Save sentence'}
                          aria-label={isBookmarked ? 'Remove bookmark' : 'Save sentence'}
                          className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${
                            isBookmarked
                              ? 'border-amber-400 bg-amber-100 text-amber-700 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                              : 'border-[#BDC9C6]/80 bg-[#F6FAF8] text-[#6F7977] hover:bg-[#EBEFED] dark:border-[#3E4947] dark:bg-[#262B2A]'
                          }`}
                        >
                          <Bookmark className={`h-3.5 w-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* MODE 2: FOCUS CARD (ONE BY ONE PRACTICE) */}
      {mode === 'focus' && focusEntry && (
        <div className="mss-glass-card rounded-3xl p-5 sm:p-8 space-y-6">
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-xl bg-[#005F56] px-3 py-1 font-mono-num text-xs font-bold text-white dark:bg-[#7DD6C9] dark:text-[#003732]">
              #{focusEntry.id} / {DAILY_ENGLISH_TOTAL_COUNT}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleBookmark(focusEntry.id)}
                className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                  bookmarkSet.has(focusEntry.id)
                    ? 'border-amber-400 bg-amber-100 text-amber-800'
                    : 'border-[#BDC9C6] text-[#3E4947] dark:border-[#3E4947] dark:text-[#BDC9C6]'
                }`}
              >
                <Bookmark className={`h-3.5 w-3.5 ${bookmarkSet.has(focusEntry.id) ? 'fill-current' : ''}`} />
                <span>{bookmarkSet.has(focusEntry.id) ? tr('सेभ छ', 'Saved', 'محفوظ') : tr('सेभ गर', 'Save', 'محفوظ کریں')}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleCopy(focusEntry)}
                className="inline-flex items-center gap-1 rounded-xl border border-[#BDC9C6] px-3 py-1.5 text-xs font-bold text-[#3E4947] dark:border-[#3E4947] dark:text-[#BDC9C6]"
              >
                {copiedId === focusEntry.id ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{tr('कपी', 'Copy', 'کاپی')}</span>
              </button>
            </div>
          </div>

          <div className="space-y-4 text-center select-text">
            <p className="font-display text-2xl sm:text-3xl font-bold text-[#B91C1C] dark:text-[#FCA5A5]">
              {focusEntry.nepali}
            </p>
            <p className="font-display text-2xl sm:text-4xl font-extrabold text-[#1E3A8A] dark:text-[#93C5FD]">
              {focusEntry.english}
            </p>
            <p className="inline-block rounded-2xl bg-emerald-100 px-4 py-2 text-lg sm:text-xl font-bold text-[#047857] dark:bg-emerald-950/60 dark:text-[#6EE7B7]">
              ({focusEntry.pronunciationNe})
            </p>
            <p dir="rtl" lang="ur" className="text-lg sm:text-2xl font-semibold text-[#45645F] dark:text-[#ABCDC7]">
              {focusEntry.urdu}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => speakEnglish(focusEntry, 'focus')}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl bg-[#005F56] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#004A43] dark:bg-[#7DD6C9] dark:text-[#003732]"
            >
              <Volume2 className="h-5 w-5" />
              <span>{tr('अङ्ग्रेजी उच्चारण सुन्नुहोस्', 'Listen Pronunciation', 'تلفظ سنیں')}</span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#BDC9C6]/50 dark:border-[#3E4947]">
            <button
              type="button"
              onClick={() => setFocusId((id) => (id > 1 ? id - 1 : DAILY_ENGLISH_TOTAL_COUNT))}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#BDC9C6] bg-white px-4 py-2 text-xs sm:text-sm font-bold text-[#181C1B] hover:bg-[#EBEFED] dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>{tr('अघिल्लो', 'Previous', 'پچھلا')}</span>
            </button>

            <input
              type="number"
              min={1}
              max={DAILY_ENGLISH_TOTAL_COUNT}
              value={focusId}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (Number.isFinite(n) && n >= 1 && n <= DAILY_ENGLISH_TOTAL_COUNT) {
                  setFocusId(Math.floor(n));
                }
              }}
              aria-label="Jump to sentence number"
              className="w-20 rounded-xl border border-[#BDC9C6] bg-white px-2 py-2 text-center font-mono-num text-sm font-bold dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-white"
            />

            <button
              type="button"
              onClick={() => setFocusId((id) => (id < DAILY_ENGLISH_TOTAL_COUNT ? id + 1 : 1))}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#005F56] px-4 py-2 text-xs sm:text-sm font-bold text-white hover:bg-[#004A43] dark:bg-[#7DD6C9] dark:text-[#003732]"
            >
              <span>{tr('अर्को', 'Next', 'اگلا')}</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* MODE 3: INTERACTIVE CONVERSATION QUIZ */}
      {mode === 'quiz' && (
        <div className="mss-glass-card rounded-3xl p-4 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'ne-to-en' as const, label: tr('नेपाली → English', 'Nepali → English', 'نیپالی → انگریزی') },
                { id: 'en-to-ne' as const, label: tr('English → नेपाली', 'English → Nepali', 'انگریزی → نیپالی') },
                { id: 'audio-to-ne' as const, label: tr('आवाज → नेपाली', 'Listen → Meaning', 'آواز → معنی') },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setQuizType(t.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold ${
                    quizType === t.id
                      ? 'bg-[#005F56] text-white dark:bg-[#7DD6C9] dark:text-[#003732]'
                      : 'bg-[#EBEFED] text-[#3E4947] dark:bg-[#262B2A] dark:text-[#BDC9C6]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'chart-29' as const, label: tr('२९ वाक्य', 'Chart 29', 'چارٹ ۲۹') },
                { id: 'filtered' as const, label: tr('चालू सूची', 'Current List', 'موجودہ فہرست') },
                { id: 'all' as const, label: tr(`सबै ${DAILY_ENGLISH_TOTAL_COUNT}`, `All ${DAILY_ENGLISH_TOTAL_COUNT}`, `تمام ${DAILY_ENGLISH_TOTAL_COUNT}`) },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setQuizScope(s.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold ${
                    quizScope === s.id
                      ? 'bg-[#844229] text-white dark:bg-[#FFB59C] dark:text-[#4D1F0D]'
                      : 'bg-[#F1F4F2] text-[#3E4947] dark:bg-[#1C2120] dark:text-[#BDC9C6]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Scoreboard */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-[#F1F4F2] p-2.5 dark:bg-[#1C2120]">
              <p className="text-[10px] font-bold text-[#45645F] dark:text-[#ABCDC7]">
                {tr('अङ्क', 'Score', 'اسکور')}
              </p>
              <p className="font-mono-num text-base font-bold text-[#005F56] dark:text-[#7DD6C9]">
                {quizScore}/{quizTotal}
              </p>
            </div>
            <div className="rounded-xl bg-[#F1F4F2] p-2.5 dark:bg-[#1C2120]">
              <p className="text-[10px] font-bold text-[#45645F] dark:text-[#ABCDC7]">
                {tr('लगातार सही', 'Streak', 'مسلسل صحیح')}
              </p>
              <p className="font-mono-num text-base font-bold text-[#844229] dark:text-[#FFB59C]">
                {quizStreak}
              </p>
            </div>
            <div className="rounded-xl bg-[#F1F4F2] p-2.5 dark:bg-[#1C2120]">
              <p className="text-[10px] font-bold text-[#45645F] dark:text-[#ABCDC7] inline-flex items-center gap-1">
                <Trophy className="h-3 w-3" />
                {tr('बेस्ट', 'Best', 'بہترین')}
              </p>
              <p className="font-mono-num text-base font-bold text-amber-600 dark:text-amber-300">
                {bestScore}
              </p>
            </div>
          </div>

          {/* Question Box */}
          <div className="rounded-2xl border border-[#BDC9C6]/80 bg-white p-5 text-center space-y-3 dark:border-[#3E4947] dark:bg-[#181C1B]">
            <p className="text-xs font-bold uppercase tracking-wide text-[#45645F] dark:text-[#ABCDC7]">
              {quizType === 'ne-to-en'
                ? tr('यसको सही अङ्ग्रेजी वाक्य छान्नुहोस्:', 'Choose the correct English sentence:', 'صحیح انگریزی جملہ منتخب کریں:')
                : quizType === 'en-to-ne'
                  ? tr('यसको सही नेपाली अर्थ छान्नुहोस्:', 'Choose the correct Nepali meaning:', 'صحیح نیپالی معنی منتخب کریں:')
                  : tr('आवाज सुनेर सही अर्थ छान्नुहोस्:', 'Listen and choose the correct meaning:', 'آواز سن کر صحیح معنی منتخب کریں:')}
            </p>

            {quizType === 'ne-to-en' && (
              <p className="font-display text-2xl sm:text-3xl font-bold text-[#B91C1C] dark:text-[#FCA5A5]">
                {question.target.nepali}
              </p>
            )}
            {quizType === 'en-to-ne' && (
              <div className="space-y-1">
                <p className="font-display text-2xl sm:text-3xl font-extrabold text-[#1E3A8A] dark:text-[#93C5FD]">
                  {question.target.english}
                </p>
                <p className="text-sm font-bold text-[#047857] dark:text-[#6EE7B7]">
                  ({question.target.pronunciationNe})
                </p>
              </div>
            )}
            {quizType === 'audio-to-ne' && (
              <button
                type="button"
                onClick={() => speakEnglish(question.target, 'quiz')}
                className="mx-auto inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-[#005F56] px-6 py-3 text-sm font-bold text-white hover:bg-[#004A43] dark:bg-[#7DD6C9] dark:text-[#003732]"
              >
                <Volume2 className="h-5 w-5" />
                <span>{tr('वाक्य सुन्नुहोस्', 'Play Sentence', 'جملہ سنیں')}</span>
              </button>
            )}
          </div>

          {/* 4 Options */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {question.options.map((opt) => {
              const isSelected = quizPicked === opt.id;
              const isCorrect = opt.id === question.target.id;
              let style =
                'border-[#BDC9C6] bg-white hover:border-[#005F56] text-[#181C1B] dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-white';
              if (quizPicked !== null) {
                if (isCorrect) {
                  style =
                    'border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-200';
                } else if (isSelected) {
                  style =
                    'border-red-500 bg-red-50 text-red-900 dark:border-red-500 dark:bg-red-950/60 dark:text-red-200';
                } else {
                  style = 'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-900/50';
                }
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={quizPicked !== null}
                  onClick={() => handleAnswer(opt.id)}
                  className={`flex min-h-[58px] items-center justify-between gap-2 rounded-2xl border-2 px-4 py-3 text-left transition ${style}`}
                >
                  <div className="min-w-0">
                    {quizType === 'ne-to-en' ? (
                      <>
                        <p className="text-sm sm:text-base font-bold">{opt.english}</p>
                        {quizPicked !== null && (
                          <p className="text-xs opacity-80">({opt.pronunciationNe})</p>
                        )}
                      </>
                    ) : (
                      <>
                        <p className="text-sm sm:text-base font-bold">{opt.nepali}</p>
                        <p className="text-xs opacity-80" dir="rtl" lang="ur">
                          {opt.urdu}
                        </p>
                      </>
                    )}
                  </div>
                  {quizPicked !== null && isCorrect && (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                  )}
                  {quizPicked !== null && isSelected && !isCorrect && (
                    <XCircle className="h-5 w-5 shrink-0 text-red-600" />
                  )}
                </button>
              );
            })}
          </div>

          {quizPicked !== null && (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl bg-[#F1F4F2] p-3.5 dark:bg-[#1C2120]">
              <div className="text-xs sm:text-sm space-y-0.5">
                <p className="font-bold text-[#181C1B] dark:text-white">
                  {question.target.nepali} — {question.target.english} ({question.target.pronunciationNe})
                </p>
                <p dir="rtl" lang="ur" className="text-xs text-[#45645F] dark:text-[#ABCDC7]">
                  {question.target.urdu}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => speakEnglish(question.target, 'ans')}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#005F56]/40 bg-white text-[#005F56] dark:bg-[#262B2A] dark:text-[#7DD6C9]"
                  aria-label="Hear answer"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNextQuestion}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#005F56] px-4 py-2 text-xs font-bold text-white hover:bg-[#004A43] dark:bg-[#7DD6C9] dark:text-[#003732]"
                >
                  <span>{tr('अर्को प्रश्न', 'Next Question', 'اگلا سوال')}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setQuizScore(0);
                setQuizTotal(0);
                setQuizStreak(0);
                handleNextQuestion();
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#45645F] hover:text-[#005F56] dark:text-[#ABCDC7]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{tr('अङ्क रिसेट गर्नुहोस्', 'Reset Score', 'اسکور ری سیٹ کریں')}</span>
            </button>
          </div>
        </div>
      )}

      {/* MODE 4: USER'S ATTACHED REFERENCE CHART IMAGE */}
      {mode === 'chart' && (
        <div className="mss-glass-card rounded-3xl p-4 sm:p-6 space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-[#181C1B] dark:text-white">
                {tr(
                  'मूल २९ दैनिक वाक्य चार्ट (अभ्यास उत्तर #२६ सहित टेक्स्टमा उपलब्ध)',
                  'Original 29-Sentence Chart (All 29 + #26 Filled in Text List)',
                  'اصل ۲۹ جملوں کا چارٹ (نمبر ۲۶ سمیت متن میں دستیاب)'
                )}
              </h2>
              <p className="text-xs text-[#45645F] dark:text-[#ABCDC7]">
                #26: <strong>त्यो तपाईंको हो। — That is yours. — (द्याट इज योर्स)</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('chart-29');
                setSearchQuery('');
                setMode('list');
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#005F56] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#004A43] dark:bg-[#7DD6C9] dark:text-[#003732] shrink-0"
            >
              <BookOpen className="h-4 w-4" />
              <span>{tr('टेक्स्ट रूपमा खोल्नुहोस्', 'Open as Selectable Text', 'متن کے طور پر کھولیں')}</span>
            </button>
          </div>

          <div className="mx-auto max-w-md overflow-hidden rounded-2xl border border-[#BDC9C6] bg-white shadow-xs dark:border-[#3E4947]">
            <img
              src={REFERENCE_CHART_SRC}
              alt="29 Daily Use English Sentences Reference Chart"
              loading="lazy"
              className="h-auto w-full object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
};
