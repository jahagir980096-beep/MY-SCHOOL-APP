import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Square,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  ARABIC_COUNTING_1_TO_1000,
  ARABIC_COUNTING_LESSONS,
  getArabicCountingRange,
  type ArabicCountingEntry,
} from '../lib/arabicCountingData';
import {
  ONLINE_VOICE_OPTIONS,
  getVoiceState,
  prefetchTtsAudio,
  speakTextHybrid,
  stopSpeaking,
  type OnlineVoiceName,
} from '../lib/voiceAndAi';
import { useSchool } from '../context/SchoolContext';

interface ArabicCounting1000ViewProps {
  onBack: () => void;
}

type ViewMode = 'lessons' | 'focus' | 'quiz';
type QuizType = 'ar-to-meaning' | 'num-to-ar' | 'audio-to-num';

interface QuizQuestion {
  target: ArabicCountingEntry;
  options: ArabicCountingEntry[];
}

const QUIZ_BEST_KEY = 'mss_arabic_counting_1000_best_v1';

function normalizeSearchDigits(raw: string): string {
  return raw
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[०-९]/g, (d) => String('०१२३४५६७८९'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
}

function generateQuizQuestion(pool: ArabicCountingEntry[]): QuizQuestion {
  const target = pool[Math.floor(Math.random() * pool.length)];
  const opts: ArabicCountingEntry[] = [target];
  let guard = 0;
  while (opts.length < 4 && guard < 100) {
    guard++;
    const cand = pool[Math.floor(Math.random() * pool.length)];
    if (!opts.some((o) => o.value === cand.value)) {
      opts.push(cand);
    }
  }
  for (let i = opts.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [opts[i], opts[j]] = [opts[j], opts[i]];
  }
  return { target, options: opts };
}

export const ArabicCounting1000View: React.FC<ArabicCounting1000ViewProps> = ({ onBack }) => {
  const { preferredLanguage } = useSchool();
  const isNe = preferredLanguage === 'ne';
  const isUr = preferredLanguage === 'ur';
  const tr = (ne: string, en: string, ur: string) => (isUr ? ur : isNe ? ne : en);

  const [mode, setMode] = useState<ViewMode>('lessons');
  const [selectedLessonIdx, setSelectedLessonIdx] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [focusNumber, setFocusNumber] = useState<number>(1);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [showGrammarNotes, setShowGrammarNotes] = useState<boolean>(true);
  const [arabicStyle, setArabicStyle] = useState<'spoken' | 'msa'>('spoken');
  const [arabicVoice, setArabicVoice] = useState<OnlineVoiceName>('Charon');
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(false);
  const [autoPlayCurrentVal, setAutoPlayCurrentVal] = useState<number | null>(null);
  const autoPlaySeqRef = useRef<number>(0);
  const cardRefs = useRef<Map<number, HTMLDivElement>>(new Map());

  // Quiz state
  const [quizScope, setQuizScope] = useState<'lesson' | 'all'>('lesson');
  const [quizType, setQuizType] = useState<QuizType>('ar-to-meaning');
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

  const activeLesson = ARABIC_COUNTING_LESSONS[selectedLessonIdx];

  const quizPool = useMemo(() => {
    if (quizScope === 'all') return [...ARABIC_COUNTING_1_TO_1000];
    return getArabicCountingRange(activeLesson.start, activeLesson.end);
  }, [quizScope, activeLesson]);

  const [question, setQuestion] = useState<QuizQuestion>(() =>
    generateQuizQuestion(getArabicCountingRange(1, 100))
  );

  useEffect(() => {
    setQuestion(generateQuizQuestion(quizPool));
    setQuizPicked(null);
  }, [quizPool, quizType]);

  const stopAllPlayback = useCallback(() => {
    autoPlaySeqRef.current += 1;
    setIsAutoPlaying(false);
    setAutoPlayCurrentVal(null);
    setSpeakingId(null);
    stopSpeaking();
  }, []);

  useEffect(() => {
    return () => {
      autoPlaySeqRef.current += 1;
      stopSpeaking();
    };
  }, []);

  const getDisplayWord = useCallback(
    (entry: ArabicCountingEntry) =>
      arabicStyle === 'spoken' ? entry.spokenArabicWord : entry.arabicWord,
    [arabicStyle]
  );
  const getDisplayPron = useCallback(
    (entry: ArabicCountingEntry) =>
      arabicStyle === 'spoken' ? entry.spokenPronunciation : entry.nepaliPronunciation,
    [arabicStyle]
  );

  // Single-item play (used by Quiz mode so Quiz waits for user answer)
  const speakArabic = useCallback(
    (entry: ArabicCountingEntry, tag = 'row') => {
      const id = `${tag}_${entry.value}`;
      autoPlaySeqRef.current += 1;
      setIsAutoPlaying(false);
      setAutoPlayCurrentVal(null);
      if (speakingId !== id) {
        stopSpeaking();
      }
      setSpeakingId(id);
      const isSpoken = arabicStyle === 'spoken';
      void speakTextHybrid({
        text: isSpoken ? entry.spokenArabicWord : entry.arabicWord,
        language: 'ar',
        rate: 1.0,
        activeId: id,
        romanFallback: isSpoken ? entry.spokenRoman : undefined,
        speechStyle: isSpoken ? 'spoken_arabic_local' : 'default',
        voiceName: arabicVoice,
      }).finally(() => {
        setSpeakingId((cur) => (cur === id ? null : cur));
      });
    },
    [arabicStyle, arabicVoice, speakingId]
  );

  // Continuous sequential playback (1 -> 2 -> 3 -> 4 -> ...) until user taps Stop
  const startSequentialArabicPlay = useCallback(
    async (
      queue: readonly ArabicCountingEntry[],
      startIndex: number,
      options?: { syncFocusCard?: boolean; tag?: 'row' | 'focus' }
    ) => {
      if (queue.length === 0) return;
      const safeStart = Math.max(0, Math.min(queue.length - 1, startIndex));
      const seqId = autoPlaySeqRef.current + 1;
      autoPlaySeqRef.current = seqId;

      stopSpeaking();
      setIsAutoPlaying(true);

      const isSpoken = arabicStyle === 'spoken';
      const speechStyle = isSpoken ? 'spoken_arabic_local' : 'default';
      const tag = options?.tag ?? 'row';

      for (let i = safeStart; i < queue.length; i++) {
        if (autoPlaySeqRef.current !== seqId) break;
        const entry = queue[i];
        const id = `${tag}_${entry.value}`;

        setAutoPlayCurrentVal(entry.value);
        setSpeakingId(id);

        if (options?.syncFocusCard) {
          setFocusNumber(entry.value);
        }
        const lessonIdx = Math.floor((entry.value - 1) / 100);
        if (!searchQuery.trim()) {
          setSelectedLessonIdx(lessonIdx);
        }

        // Smoothly scroll active card into view in list mode
        if (!options?.syncFocusCard) {
          window.requestAnimationFrame(() => {
            cardRefs.current.get(entry.value)?.scrollIntoView({
              behavior: 'smooth',
              block: 'nearest',
            });
          });
        }

        // Prefetch the very next number in the background for seamless 1 -> 2 -> 3 flow
        const nextEntry = queue[i + 1];
        if (nextEntry) {
          prefetchTtsAudio({
            text: isSpoken ? nextEntry.spokenArabicWord : nextEntry.arabicWord,
            language: 'ar',
            speechStyle,
            voiceName: arabicVoice,
          });
        }

        await speakTextHybrid({
          text: isSpoken ? entry.spokenArabicWord : entry.arabicWord,
          language: 'ar',
          rate: 1.0,
          activeId: id,
          romanFallback: isSpoken ? entry.spokenRoman : undefined,
          speechStyle,
          voiceName: arabicVoice,
        });

        if (autoPlaySeqRef.current !== seqId) break;

        // If playback failed (e.g. offline or quota hit), stop cleanly instead of silently racing
        if (getVoiceState().lastError) {
          break;
        }

        // Natural brief pause between spoken numbers
        if (i < queue.length - 1) {
          await new Promise<void>((resolve) => {
            window.setTimeout(resolve, 350);
          });
        }
      }

      if (autoPlaySeqRef.current === seqId) {
        setIsAutoPlaying(false);
        setAutoPlayCurrentVal(null);
        setSpeakingId(null);
      }
    },
    [arabicStyle, arabicVoice, searchQuery]
  );

  const speakTranslation = useCallback((text: string, language: 'ne' | 'en' | 'ur', id: string) => {
    autoPlaySeqRef.current += 1;
    setIsAutoPlaying(false);
    setAutoPlayCurrentVal(null);
    setSpeakingId(id);
    void speakTextHybrid({
      text,
      language,
      rate: 0.92,
      activeId: id,
    }).finally(() => {
      setSpeakingId((cur) => (cur === id ? null : cur));
    });
  }, []);

  const visibleEntries = useMemo(() => {
    const qRaw = searchQuery.trim();
    if (!qRaw) {
      return getArabicCountingRange(activeLesson.start, activeLesson.end);
    }
    const qNorm = normalizeSearchDigits(qRaw).toLowerCase();
    const numMatch = /^\d+$/.test(qNorm) ? Number(qNorm) : null;
    if (numMatch && numMatch >= 1 && numMatch <= 1000) {
      const exact = ARABIC_COUNTING_1_TO_1000[numMatch - 1];
      const prefixMatches = ARABIC_COUNTING_1_TO_1000.filter(
        (e) => e.value !== numMatch && String(e.value).startsWith(qNorm)
      ).slice(0, 49);
      return [exact, ...prefixMatches];
    }
    return ARABIC_COUNTING_1_TO_1000.filter(
      (e) =>
        String(e.value).includes(qNorm) ||
        e.arabicNumeral.includes(qRaw) ||
        e.arabicWord.includes(qRaw) ||
        e.spokenArabicWord.includes(qRaw) ||
        e.nepaliPronunciation.toLowerCase().includes(qNorm) ||
        e.spokenPronunciation.toLowerCase().includes(qNorm) ||
        e.spokenRoman.toLowerCase().includes(qNorm) ||
        e.nepali.includes(qRaw) ||
        e.english.toLowerCase().includes(qNorm) ||
        e.urdu.includes(qRaw)
    ).slice(0, 100);
  }, [searchQuery, activeLesson]);

  const focusEntry = ARABIC_COUNTING_1_TO_1000[Math.max(0, Math.min(999, focusNumber - 1))];

  const handleOpenFocus = (num: number) => {
    setFocusNumber(Math.max(1, Math.min(1000, num)));
    setMode('focus');
  };

  const handleStepFocus = (delta: number) => {
    const next = Math.max(1, Math.min(1000, focusNumber + delta));
    setFocusNumber(next);
    const lessonIdx = Math.floor((next - 1) / 100);
    setSelectedLessonIdx(lessonIdx);
  };

  const handleAnswerQuiz = (pickedValue: number) => {
    if (quizPicked !== null) return;
    setQuizPicked(pickedValue);
    setQuizTotal((t) => t + 1);
    if (pickedValue === question.target.value) {
      const nextScore = quizScore + 10;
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
    const nextQ = generateQuizQuestion(quizPool);
    setQuestion(nextQ);
    setQuizPicked(null);
    if (quizType === 'audio-to-num') {
      speakArabic(nextQ.target, 'quiz');
    }
  };

  return (
    <div className="space-y-4 pb-8">
      {/* Top Header */}
      <div className="mss-glass-card rounded-3xl p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                stopAllPlayback();
                onBack();
              }}
              className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#BDC9C6] bg-white text-[#181C1B] hover:bg-[#EBEFED] dark:border-[#3E4947] dark:bg-[#1C201F] dark:text-white"
              aria-label="Back"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-lg sm:text-2xl font-extrabold text-[#181C1B] dark:text-white">
                  {tr(
                    'अरबी गन्ती सिकाइ (१–१०००)',
                    'Arabic Counting System (1–1000)',
                    'عربی گنتی سیکھیں (۱–۱۰۰۰)'
                  )}
                </h1>
                <span className="rounded-lg bg-[#005F56] px-2 py-0.5 text-[10px] font-bold text-white dark:bg-[#7DD6C9] dark:text-[#003732]">
                  {tr('१००० सङ्ख्या · AR · NE · EN · UR', '1000 Numbers · AR · NE · EN · UR', '۱۰۰۰ اعداد · AR · NE · EN · UR')}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[#3E4947] dark:text-[#BDC9C6]" dir="ltr">
                {tr(
                  'प्रत्येक सङ्ख्यामा अरबी शब्द (RTL), नेपाली उच्चारण कोष्ठकमा, नेपाली अर्थ, अङ्ग्रेजी र उर्दू अनुवाद तथा आवाज सहित।',
                  'Every number 1–1000 with Arabic word (RTL), Nepali pronunciation, Nepali, English & Urdu meanings, audio, search & quiz.',
                  'ہر عدد ۱ تا ۱۰۰۰ کے لیے عربی الفاظ، نیپالی تلفظ، نیپالی، انگلش اور اردو ترجمہ مع آواز اور کوئز۔'
                )}
              </p>
            </div>
          </div>

          {/* Mode Tabs */}
          <div className="inline-flex shrink-0 rounded-xl bg-[#EBEFED] p-1 dark:bg-[#1C201F]">
            {[
              { id: 'lessons' as const, label: tr('पाठहरू (१–१०००)', 'Lessons', 'اسباق'), icon: BookOpen },
              { id: 'focus' as const, label: tr('फोकस कार्ड', 'Card', 'کارڈ'), icon: Sparkles },
              { id: 'quiz' as const, label: tr('अभ्यास क्विज', 'Quiz', 'کوئز'), icon: HelpCircle },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  stopAllPlayback();
                  setMode(t.id);
                  if (t.id === 'quiz' && quizType === 'audio-to-num') {
                    speakArabic(question.target, 'quiz');
                  }
                }}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition whitespace-nowrap ${
                  mode === t.id
                    ? 'bg-[#005F56] text-white shadow-xs dark:bg-[#7DD6C9] dark:text-[#003732]'
                    : 'text-[#3E4947] hover:text-[#181C1B] dark:text-[#BDC9C6]'
                }`}
              >
                <t.icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Exact Teaching Format Sample + Spoken/MSA & Voice Controls */}
        <div
          className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#005F56]/20 bg-[#005F56]/5 px-3 py-2 text-xs text-[#181C1B] dark:border-[#7DD6C9]/20 dark:bg-[#005F56]/15 dark:text-[#DFE3E1]"
          dir="ltr"
        >
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-bold text-[#005F56] dark:text-[#7DD6C9]">
              {tr('ढाँचा:', 'Format:', 'انداز:')}
            </span>
            <span dir="rtl" className="font-bold text-sm">
              {arabicStyle === 'spoken' ? 'واحَد' : 'واحد'}
            </span>
            <span>
              ({arabicStyle === 'spoken' ? 'वाहद · इत्नेन · तलाता' : 'वाहिद · इस्नान · सलासा'}) | एक | One |
            </span>
            <span dir="rtl" className="font-semibold">ایک</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg bg-white p-0.5 border border-[#BDC9C6]/80 dark:bg-[#1C201F] dark:border-[#3E4947]">
              <button
                type="button"
                onClick={() => {
                  stopAllPlayback();
                  setArabicStyle('spoken');
                }}
                className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
                  arabicStyle === 'spoken'
                    ? 'bg-[#005F56] text-white dark:bg-[#7DD6C9] dark:text-[#003732]'
                    : 'text-[#3E4947] dark:text-[#BDC9C6]'
                }`}
              >
                {tr('बोलचाल (लोकल)', 'Spoken (Local)', 'بول چال')}
              </button>
              <button
                type="button"
                onClick={() => {
                  stopAllPlayback();
                  setArabicStyle('msa');
                }}
                className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
                  arabicStyle === 'msa'
                    ? 'bg-[#005F56] text-white dark:bg-[#7DD6C9] dark:text-[#003732]'
                    : 'text-[#3E4947] dark:text-[#BDC9C6]'
                }`}
              >
                {tr('मानक (किताबी)', 'Standard (MSA)', 'معیاری')}
              </button>
            </div>
            <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#005F56] dark:text-[#7DD6C9]">
              <span>{tr('आवाज:', 'Voice:', 'آواز:')}</span>
              <select
                value={arabicVoice}
                onChange={(e) => {
                  stopAllPlayback();
                  setArabicVoice(e.target.value as OnlineVoiceName);
                }}
                className="rounded-lg border border-[#BDC9C6] bg-white px-2 py-1 text-[11px] font-semibold text-[#181C1B] outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C201F] dark:text-white"
                aria-label="Arabic counting voice"
              >
                {ONLINE_VOICE_OPTIONS.map((v) => (
                  <option key={v.name} value={v.name}>
                    {isNe ? v.labelNe : v.labelEn}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </div>

      {/* Lesson Range Selector (1–100, 101–200, ..., 901–1000) */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {ARABIC_COUNTING_LESSONS.map((lesson, idx) => {
          const active = selectedLessonIdx === idx && !searchQuery.trim();
          return (
            <button
              key={lesson.id}
              type="button"
              onClick={() => {
                setSelectedLessonIdx(idx);
                setSearchQuery('');
                if (mode === 'focus') {
                  setFocusNumber(lesson.start);
                }
              }}
              className={`shrink-0 rounded-xl border px-3 py-2 text-xs font-bold transition whitespace-nowrap ${
                active
                  ? 'border-[#005F56] bg-[#005F56] text-white dark:border-[#7DD6C9] dark:bg-[#7DD6C9] dark:text-[#003732]'
                  : 'border-[#BDC9C6]/80 bg-white text-[#3E4947] hover:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C201F] dark:text-[#BDC9C6]'
              }`}
            >
              {tr(lesson.labelNe, lesson.labelEn, lesson.labelUr)}
            </button>
          );
        })}
      </div>

      {/* ================================================================= */}
      {/* MODE 1: LESSONS LIST (ALL 1–1000 IN 100-NUMBER BLOCKS + SEARCH)   */}
      {/* ================================================================= */}
      {mode === 'lessons' && (
        <div className="space-y-3">
          {/* Search & Prev/Next Lesson Controls */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E7977]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={tr(
                  'सङ्ख्या (१–१०००) वा शब्द खोज्नुहोस् (उदा. 25, ٢٥, २५, एक)...',
                  'Search number (1–1000), Arabic, Nepali, English or Urdu...',
                  'نمبر (۱–۱۰۰۰) یا لفظ تلاش کریں...'
                )}
                className="min-h-[42px] w-full rounded-xl border border-[#BDC9C6] bg-white py-2 pl-9 pr-3 text-xs sm:text-sm outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C201F] dark:text-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isAutoPlaying ? (
                <button
                  type="button"
                  onClick={stopAllPlayback}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-rose-700"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                  <span>
                    {tr(
                      `रोक्नुहोस् (${autoPlayCurrentVal ?? ''})`,
                      `Stop (${autoPlayCurrentVal ?? ''})`,
                      `روکیں (${autoPlayCurrentVal ?? ''})`
                    )}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={visibleEntries.length === 0}
                  onClick={() => {
                    if (searchQuery.trim()) {
                      void startSequentialArabicPlay(visibleEntries, 0, { tag: 'row' });
                    } else {
                      const startVal = visibleEntries[0]?.value ?? activeLesson.start;
                      void startSequentialArabicPlay(ARABIC_COUNTING_1_TO_1000, startVal - 1, {
                        tag: 'row',
                      });
                    }
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#005F56] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-[#004A43] disabled:opacity-40 dark:bg-[#7DD6C9] dark:text-[#003732]"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>{tr('सबै लगातार बजाउनुहोस्', 'Play All in Sequence', 'سب ترتیب سے سنیں')}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowGrammarNotes((v) => !v)}
                className="min-h-[38px] rounded-xl border border-[#BDC9C6] bg-white px-3 py-1.5 text-xs font-semibold text-[#3E4947] hover:bg-[#EBEFED] dark:border-[#3E4947] dark:bg-[#1C201F] dark:text-[#BDC9C6]"
              >
                {showGrammarNotes
                  ? tr('लिंग/व्याकरण लुकाउनुहोस्', 'Hide Gender Forms', 'مذکر/مونث چھپائیں')
                  : tr('लिंग/व्याकरण देखाउनुहोस्', 'Show Gender Forms', 'مذکر/مونث دکھائیں')}
              </button>

              {!searchQuery.trim() && (
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    disabled={selectedLessonIdx === 0}
                    onClick={() => setSelectedLessonIdx((i) => Math.max(0, i - 1))}
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#BDC9C6] bg-white px-3 text-xs font-bold text-[#181C1B] disabled:opacity-40 dark:border-[#3E4947] dark:bg-[#1C201F] dark:text-white"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span className="hidden sm:inline">{tr('अघिल्लो', 'Prev', 'پچھلا')}</span>
                  </button>
                  <button
                    type="button"
                    disabled={selectedLessonIdx === ARABIC_COUNTING_LESSONS.length - 1}
                    onClick={() =>
                      setSelectedLessonIdx((i) =>
                        Math.min(ARABIC_COUNTING_LESSONS.length - 1, i + 1)
                      )
                    }
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#BDC9C6] bg-white px-3 text-xs font-bold text-[#181C1B] disabled:opacity-40 dark:border-[#3E4947] dark:bg-[#1C201F] dark:text-white"
                  >
                    <span className="hidden sm:inline">{tr('अर्को', 'Next', 'اگلا')}</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {isAutoPlaying && autoPlayCurrentVal !== null && (() => {
            const cur = ARABIC_COUNTING_1_TO_1000[autoPlayCurrentVal - 1];
            return (
              <div className="sticky top-2 z-20 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#005F56] bg-[#005F56] px-4 py-2.5 text-white shadow-md dark:border-[#7DD6C9] dark:bg-[#003732]">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-bold" dir="ltr">
                  <Volume2 className="h-4 w-4 animate-pulse shrink-0" />
                  <span>
                    {tr('लगातार बज्दैछ:', 'Playing in sequence:', 'ترتیب سے چل رہا ہے:')} {cur.value} —
                  </span>
                  <span dir="rtl" className="text-base">{getDisplayWord(cur)}</span>
                  <span className="opacity-90">({getDisplayPron(cur)})</span>
                </div>
                <button
                  type="button"
                  onClick={stopAllPlayback}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl bg-rose-500 px-3.5 text-xs font-bold text-white hover:bg-rose-600"
                >
                  <Square className="h-3 w-3 fill-current" />
                  <span>{tr('रोक्नुहोस्', 'Stop', 'روکیں')}</span>
                </button>
              </div>
            );
          })()}

          <p className="text-xs font-medium text-[#45645F] dark:text-[#889390]">
            {searchQuery.trim()
              ? tr(
                  `खोज नतिजा: ${visibleEntries.length} सङ्ख्या भेटियो`,
                  `Search results: ${visibleEntries.length} match${visibleEntries.length === 1 ? '' : 'es'}`,
                  `تلاش کے نتائج: ${visibleEntries.length} اعداد ملے`
                )
              : tr(
                  `पाठ ${activeLesson.labelNe} (${visibleEntries.length} सङ्ख्याहरू — कुनै पनि माइक बटन थिच्दा लगातार १, २, ३... बज्छ, रोक्न "रोक्नुहोस्" थिच्नुहोस्)`,
                  `Lesson ${activeLesson.labelEn} (${visibleEntries.length} numbers — tap Play on any row to continue 1, 2, 3... until Stop)`,
                  `سبق ${activeLesson.labelUr} (${visibleEntries.length} اعداد)`
                )}
          </p>

          {visibleEntries.length === 0 ? (
            <div className="rounded-2xl border border-[#BDC9C6] bg-white p-8 text-center text-sm text-[#45645F] dark:border-[#3E4947] dark:bg-[#1C201F] dark:text-[#BDC9C6]">
              {tr('कुनै नतिजा भेटिएन। कृपया १ देखि १००० बीचको सङ्ख्या खोज्नुहोस्।', 'No matching number found. Try searching 1–1000.', 'کوئی نتیجہ نہیں ملا۔ ۱ تا ۱۰۰۰ میں سے تلاش کریں۔')}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {visibleEntries.map((entry, idx) => {
                const isSpeaking = speakingId === `row_${entry.value}`;
                const isActiveAuto = isAutoPlaying && autoPlayCurrentVal === entry.value;
                return (
                  <div
                    key={entry.value}
                    ref={(el) => {
                      if (el) cardRefs.current.set(entry.value, el);
                      else cardRefs.current.delete(entry.value);
                    }}
                    className={`group rounded-2xl border p-3.5 transition ${
                      isActiveAuto
                        ? 'border-[#005F56] bg-[#005F56]/10 ring-2 ring-[#005F56]/40 dark:border-[#7DD6C9] dark:bg-[#005F56]/25 dark:ring-[#7DD6C9]/40'
                        : 'border-[#BDC9C6]/75 bg-white hover:border-[#005F56] dark:border-[#3E4947] dark:bg-[#181C1B] dark:hover:border-[#7DD6C9]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      {/* Left: Number Badges (LTR + Arabic Numeral RTL) */}
                      <button
                        type="button"
                        onClick={() => handleOpenFocus(entry.value)}
                        className="flex min-w-0 flex-1 flex-col text-left"
                      >
                        <div className="flex flex-wrap items-center gap-2" dir="ltr">
                          <span className="inline-flex h-7 min-w-[38px] items-center justify-center rounded-lg bg-[#005F56]/10 px-2 font-mono-num text-xs font-extrabold text-[#005F56] dark:bg-[#7DD6C9]/15 dark:text-[#7DD6C9]">
                            {entry.value}
                          </span>
                          <span
                            dir="rtl"
                            className="inline-flex h-7 items-center rounded-lg bg-amber-50 px-2 text-sm font-bold text-amber-800 dark:bg-amber-950/50 dark:text-amber-200"
                          >
                            {entry.arabicNumeral}
                          </span>
                          <span
                            dir="rtl"
                            className="text-lg sm:text-xl font-bold text-[#181C1B] dark:text-white leading-tight"
                          >
                            {getDisplayWord(entry)}
                          </span>
                          <span dir="ltr" className="text-xs sm:text-sm font-semibold text-[#005F56] dark:text-[#7DD6C9]">
                            ({getDisplayPron(entry)})
                          </span>
                        </div>

                        {/* Exact 5-element summary line: AR (NE pron) | NE | EN | UR */}
                        <div
                          className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-[#EBEFED] pt-2 text-xs sm:text-sm dark:border-[#262B2A]"
                          dir="ltr"
                        >
                          <span className="font-semibold text-[#181C1B] dark:text-[#DFE3E1]">
                            {entry.nepali}
                          </span>
                          <span className="text-[#BDC9C6]">|</span>
                          <span className="text-[#3E4947] dark:text-[#BDC9C6]">
                            {entry.english}
                          </span>
                          <span className="text-[#BDC9C6]">|</span>
                          <span dir="rtl" className="font-semibold text-[#844229] dark:text-[#FFB59C]">
                            {entry.urdu}
                          </span>
                        </div>

                        {showGrammarNotes && entry.masculineForm && entry.feminineForm && (
                          <div
                            className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[#6E7977] dark:text-[#889390]"
                            dir="ltr"
                          >
                            <span>
                              ♂ <span dir="rtl" className="font-semibold text-[#3E4947] dark:text-[#BDC9C6]">{entry.masculineForm}</span>
                            </span>
                            <span>
                              ♀ <span dir="rtl" className="font-semibold text-[#3E4947] dark:text-[#BDC9C6]">{entry.feminineForm}</span>
                            </span>
                          </div>
                        )}
                      </button>

                      {/* Audio Pronunciation Button (Starts continuous sequence from this number, or Stops if already playing) */}
                      <button
                        type="button"
                        onClick={() => {
                          if (isSpeaking || isActiveAuto) {
                            stopAllPlayback();
                          } else if (searchQuery.trim()) {
                            void startSequentialArabicPlay(visibleEntries, idx, { tag: 'row' });
                          } else {
                            void startSequentialArabicPlay(
                              ARABIC_COUNTING_1_TO_1000,
                              entry.value - 1,
                              { tag: 'row' }
                            );
                          }
                        }}
                        aria-label={
                          isSpeaking || isActiveAuto
                            ? `Stop Arabic counting at ${entry.value}`
                            : `Play Arabic counting from ${entry.value}`
                        }
                        title={
                          isSpeaking || isActiveAuto
                            ? tr('रोक्नुहोस्', 'Stop', 'روکیں')
                            : tr('यहाँबाट लगातार बजाउनुहोस्', 'Play continuously from here', 'یہاں سے ترتیب سے سنیں')
                        }
                        className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition ${
                          isSpeaking || isActiveAuto
                            ? 'border-rose-600 bg-rose-600 text-white hover:bg-rose-700'
                            : 'border-[#BDC9C6] bg-[#F6FAF8] text-[#005F56] hover:bg-[#005F56]/10 dark:border-[#3E4947] dark:bg-[#1C201F] dark:text-[#7DD6C9]'
                        }`}
                      >
                        {isSpeaking || isActiveAuto ? (
                          <Square className="h-3.5 w-3.5 fill-current" />
                        ) : (
                          <Volume2 className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Bottom Prev / Next Lesson Navigation */}
          {!searchQuery.trim() && (
            <div className="flex items-center justify-between gap-2 pt-2">
              <button
                type="button"
                disabled={selectedLessonIdx === 0}
                onClick={() => {
                  setSelectedLessonIdx((i) => Math.max(0, i - 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#BDC9C6] bg-white px-4 text-xs sm:text-sm font-bold text-[#181C1B] disabled:opacity-40 dark:border-[#3E4947] dark:bg-[#1C201F] dark:text-white"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>{tr('अघिल्लो १०० सङ्ख्या', 'Previous 100', 'پچھلے ۱۰۰')}</span>
              </button>
              <span className="font-mono-num text-xs font-bold text-[#45645F] dark:text-[#889390]">
                {selectedLessonIdx + 1} / {ARABIC_COUNTING_LESSONS.length}
              </span>
              <button
                type="button"
                disabled={selectedLessonIdx === ARABIC_COUNTING_LESSONS.length - 1}
                onClick={() => {
                  setSelectedLessonIdx((i) =>
                    Math.min(ARABIC_COUNTING_LESSONS.length - 1, i + 1)
                  );
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#005F56] px-4 text-xs sm:text-sm font-bold text-white disabled:opacity-40 dark:bg-[#7DD6C9] dark:text-[#003732]"
              >
                <span>{tr('अर्को १०० सङ्ख्या', 'Next 100', 'اگلے ۱۰۰')}</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* MODE 2: FOCUS STUDY CARD (1 BY 1 WITH AUDIO & GRAMMAR NOTES)      */}
      {/* ================================================================= */}
      {mode === 'focus' && (
        <div className="mss-glass-card mx-auto max-w-2xl rounded-3xl p-5 sm:p-8 text-center space-y-5">
          <div className="flex items-center justify-between gap-2" dir="ltr">
            <span className="rounded-lg bg-[#005F56]/10 px-3 py-1 font-mono-num text-xs font-bold text-[#005F56] dark:bg-[#7DD6C9]/15 dark:text-[#7DD6C9]">
              {focusEntry.value} / 1000
            </span>
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-amber-50 px-2.5 py-1 text-sm font-bold text-amber-800 dark:bg-amber-950/50 dark:text-amber-200" dir="rtl">
                {focusEntry.arabicNumeral}
              </span>
              <span className="rounded-lg bg-[#EBEFED] px-2.5 py-1 text-xs font-bold text-[#3E4947] dark:bg-[#262B2A] dark:text-[#BDC9C6]">
                {focusEntry.nepaliNumeral} · {focusEntry.urduNumeral}
              </span>
            </div>
          </div>

          <div className="py-2 space-y-2">
            <p dir="rtl" className="text-4xl sm:text-6xl font-extrabold text-[#181C1B] dark:text-white leading-snug">
              {getDisplayWord(focusEntry)}
            </p>
            <p dir="ltr" className="text-lg sm:text-xl font-bold text-[#005F56] dark:text-[#7DD6C9]">
              ({getDisplayPron(focusEntry)})
            </p>
          </div>

          {/* Exact Format Line */}
          <div
            dir="ltr"
            className="rounded-2xl border border-[#005F56]/20 bg-[#F6FAF8] px-4 py-3 text-sm sm:text-base font-semibold text-[#181C1B] dark:border-[#7DD6C9]/20 dark:bg-[#101413] dark:text-[#DFE3E1]"
          >
            <span dir="rtl">{getDisplayWord(focusEntry)}</span> ({getDisplayPron(focusEntry)}) | {focusEntry.nepali} | {focusEntry.english} | <span dir="rtl">{focusEntry.urdu}</span>
          </div>

          {/* Continuous Auto-Play / Stop Bar in Focus Card */}
          <div className="flex justify-center" dir="ltr">
            {isAutoPlaying ? (
              <button
                type="button"
                onClick={stopAllPlayback}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-2xl bg-rose-600 px-5 text-xs sm:text-sm font-bold text-white hover:bg-rose-700"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                <span>{tr('लगातार बजाउन रोक्नुहोस्', 'Stop Auto Counting', 'ترتیب سے روکیں')}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  void startSequentialArabicPlay(ARABIC_COUNTING_1_TO_1000, focusNumber - 1, {
                    syncFocusCard: true,
                    tag: 'focus',
                  })
                }
                className="inline-flex min-h-[42px] items-center gap-2 rounded-2xl border border-[#005F56] bg-[#005F56]/10 px-5 text-xs sm:text-sm font-bold text-[#005F56] hover:bg-[#005F56]/20 dark:border-[#7DD6C9] dark:bg-[#7DD6C9]/15 dark:text-[#7DD6C9]"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>
                  {tr(
                    `यहाँबाट लगातार बजाउनुहोस् (${focusNumber} → १०००)`,
                    `Play Continuously (${focusNumber} → 1000)`,
                    `یہاں سے مسلسل چلائیں (${focusNumber} → ۱۰۰۰)`
                  )}
                </span>
              </button>
            )}
          </div>

          {/* Language Listen Buttons */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" dir="ltr">
            <button
              type="button"
              onClick={() => {
                if (isAutoPlaying) {
                  stopAllPlayback();
                } else {
                  void startSequentialArabicPlay(ARABIC_COUNTING_1_TO_1000, focusNumber - 1, {
                    syncFocusCard: true,
                    tag: 'focus',
                  });
                }
              }}
              className={`flex flex-col items-center gap-1 rounded-2xl p-3 text-white ${
                isAutoPlaying
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-[#005F56] hover:bg-[#004A43] dark:bg-[#7DD6C9] dark:text-[#003732]'
              }`}
            >
              {isAutoPlaying ? <Square className="h-4 w-4 fill-current" /> : <Volume2 className="h-4 w-4" />}
              <span className="text-[11px] font-bold">
                {isAutoPlaying ? tr('रोक्नुहोस्', 'Stop', 'روکیں') : 'العربية (AR)'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => speakTranslation(focusEntry.nepali, 'ne', `ne_${focusEntry.value}`)}
              className="flex flex-col items-center gap-1 rounded-2xl border border-[#BDC9C6] bg-white p-3 text-[#181C1B] hover:bg-[#EBEFED] dark:border-[#3E4947] dark:bg-[#1C201F] dark:text-white"
            >
              <Volume2 className="h-4 w-4 text-[#005F56] dark:text-[#7DD6C9]" />
              <span className="text-[11px] font-bold">{focusEntry.nepali}</span>
            </button>
            <button
              type="button"
              onClick={() => speakTranslation(focusEntry.english, 'en', `en_${focusEntry.value}`)}
              className="flex flex-col items-center gap-1 rounded-2xl border border-[#BDC9C6] bg-white p-3 text-[#181C1B] hover:bg-[#EBEFED] dark:border-[#3E4947] dark:bg-[#1C201F] dark:text-white"
            >
              <Volume2 className="h-4 w-4 text-[#005F56] dark:text-[#7DD6C9]" />
              <span className="text-[11px] font-bold">{focusEntry.english}</span>
            </button>
            <button
              type="button"
              onClick={() => speakTranslation(focusEntry.urdu, 'ur', `ur_${focusEntry.value}`)}
              className="flex flex-col items-center gap-1 rounded-2xl border border-[#BDC9C6] bg-white p-3 text-[#181C1B] hover:bg-[#EBEFED] dark:border-[#3E4947] dark:bg-[#1C201F] dark:text-white"
            >
              <Volume2 className="h-4 w-4 text-[#844229] dark:text-[#FFB59C]" />
              <span dir="rtl" className="text-[11px] font-bold">{focusEntry.urdu}</span>
            </button>
          </div>

          {/* Gender Forms & Grammar Note */}
          {(focusEntry.masculineForm || focusEntry.grammarNote) && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5 text-left text-xs space-y-1.5 dark:border-amber-900/50 dark:bg-amber-950/30" dir="ltr">
              {focusEntry.masculineForm && focusEntry.feminineForm && (
                <div className="flex flex-wrap gap-4 font-semibold text-amber-900 dark:text-amber-200">
                  <span>
                    Masculine (♂): <strong dir="rtl" className="text-sm">{focusEntry.masculineForm}</strong>
                  </span>
                  <span>
                    Feminine (♀): <strong dir="rtl" className="text-sm">{focusEntry.feminineForm}</strong>
                  </span>
                </div>
              )}
              {focusEntry.grammarNote && (
                <p className="text-amber-800/90 dark:text-amber-200/90">{focusEntry.grammarNote}</p>
              )}
            </div>
          )}

          {/* Previous / Next Navigation */}
          <div className="flex items-center justify-between gap-2 pt-2" dir="ltr">
            <button
              type="button"
              disabled={focusNumber <= 1}
              onClick={() => handleStepFocus(-1)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#BDC9C6] bg-white px-4 text-sm font-bold text-[#181C1B] disabled:opacity-40 dark:border-[#3E4947] dark:bg-[#1C201F] dark:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>{tr('अघिल्लो', 'Previous', 'پچھلا')}</span>
            </button>

            <input
              type="number"
              min={1}
              max={1000}
              value={focusNumber}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (Number.isInteger(n) && n >= 1 && n <= 1000) setFocusNumber(n);
              }}
              aria-label="Jump to number"
              className="h-11 w-20 rounded-xl border border-[#BDC9C6] bg-white text-center font-mono-num text-sm font-bold outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C201F] dark:text-white"
            />

            <button
              type="button"
              disabled={focusNumber >= 1000}
              onClick={() => handleStepFocus(1)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#005F56] px-4 text-sm font-bold text-white disabled:opacity-40 dark:bg-[#7DD6C9] dark:text-[#003732]"
            >
              <span>{tr('अर्को', 'Next', 'اگلا')}</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODE 3: INTERACTIVE PRACTICE QUIZ (RANGE OR ALL 1–1000)           */}
      {/* ================================================================= */}
      {mode === 'quiz' && (
        <div className="mss-glass-card mx-auto max-w-2xl rounded-3xl p-5 sm:p-7 space-y-5">
          {/* Quiz Stats & Scope */}
          <div className="flex flex-wrap items-center justify-between gap-2" dir="ltr">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
              <span className="inline-flex items-center gap-1 rounded-lg bg-[#005F56]/10 px-2.5 py-1 text-[#005F56] dark:bg-[#7DD6C9]/15 dark:text-[#7DD6C9]">
                <Trophy className="h-3.5 w-3.5" />
                {quizScore} / Best: {bestScore}
              </span>
              <span className="rounded-lg bg-amber-50 px-2.5 py-1 text-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
                Streak: {quizStreak} · {quizTotal} Qs
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setQuizScope('lesson')}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                  quizScope === 'lesson'
                    ? 'bg-[#005F56] text-white dark:bg-[#7DD6C9] dark:text-[#003732]'
                    : 'bg-[#EBEFED] text-[#3E4947] dark:bg-[#262B2A] dark:text-[#BDC9C6]'
                }`}
              >
                {activeLesson.labelEn}
              </button>
              <button
                type="button"
                onClick={() => setQuizScope('all')}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                  quizScope === 'all'
                    ? 'bg-[#005F56] text-white dark:bg-[#7DD6C9] dark:text-[#003732]'
                    : 'bg-[#EBEFED] text-[#3E4947] dark:bg-[#262B2A] dark:text-[#BDC9C6]'
                }`}
              >
                1–1000
              </button>
              <button
                type="button"
                onClick={() => {
                  setQuizScore(0);
                  setQuizTotal(0);
                  setQuizStreak(0);
                  handleNextQuestion();
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-[#BDC9C6] px-2.5 py-1 text-[11px] font-bold text-[#3E4947] dark:border-[#3E4947] dark:text-[#BDC9C6]"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            </div>
          </div>

          {/* Quiz Type Switcher */}
          <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#EBEFED] p-1 dark:bg-[#1C201F]" dir="ltr">
            {[
              { id: 'ar-to-meaning' as const, label: tr('अरबी → अर्थ', 'Arabic → Meaning', 'عربی → معنی') },
              { id: 'num-to-ar' as const, label: tr('सङ्ख्या → अरबी', 'Number → Arabic', 'نمبر → عربی') },
              { id: 'audio-to-num' as const, label: tr('आवाज → सङ्ख्या', 'Audio → Number', 'آواز → نمبر') },
            ].map((qt) => (
              <button
                key={qt.id}
                type="button"
                onClick={() => setQuizType(qt.id)}
                className={`min-h-[36px] rounded-lg px-2 text-[11px] sm:text-xs font-bold transition ${
                  quizType === qt.id
                    ? 'bg-white text-[#005F56] shadow-xs dark:bg-[#2F4F4A] dark:text-[#ACFFF2]'
                    : 'text-[#3E4947] dark:text-[#BDC9C6]'
                }`}
              >
                {qt.label}
              </button>
            ))}
          </div>

          {/* Question Prompt */}
          <div className="rounded-2xl border border-[#BDC9C6]/70 bg-white p-6 text-center space-y-3 dark:border-[#3E4947] dark:bg-[#181C1B]">
            {quizType === 'ar-to-meaning' && (
              <>
                <p className="text-xs font-semibold text-[#45645F] dark:text-[#889390]">
                  {tr('यो अरबी सङ्ख्याको सही मान छान्नुहोस्:', 'Which number matches this Arabic word?', 'اس عربی عدد کا درست معنی منتخب کریں:')}
                </p>
                <p dir="rtl" className="text-3xl sm:text-5xl font-extrabold text-[#181C1B] dark:text-white">
                  {getDisplayWord(question.target)}
                </p>
                <button
                  type="button"
                  onClick={() => speakArabic(question.target, 'quiz')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#005F56]/10 px-3.5 py-1.5 text-xs font-bold text-[#005F56] dark:bg-[#7DD6C9]/15 dark:text-[#7DD6C9]"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>{tr('उच्चारण सुन्नुहोस्', 'Listen', 'سنیں')}</span>
                </button>
              </>
            )}

            {quizType === 'num-to-ar' && (
              <>
                <p className="text-xs font-semibold text-[#45645F] dark:text-[#889390]">
                  {tr('सही अरबी शब्द छान्नुहोस्:', 'Select the correct Arabic word for:', 'درست عربی لفظ منتخب کریں:')}
                </p>
                <p className="font-mono-num text-4xl sm:text-5xl font-extrabold text-[#005F56] dark:text-[#7DD6C9]" dir="ltr">
                  {question.target.value}
                </p>
                <p className="text-sm font-semibold text-[#3E4947] dark:text-[#BDC9C6]" dir="ltr">
                  {question.target.nepali} | {question.target.english} | <span dir="rtl">{question.target.urdu}</span>
                </p>
              </>
            )}

            {quizType === 'audio-to-num' && (
              <>
                <p className="text-xs font-semibold text-[#45645F] dark:text-[#889390]">
                  {tr('आवाज सुनेर सही सङ्ख्या छान्नुहोस्:', 'Listen and choose the correct number:', 'آواز سن کر درست نمبر چنیں:')}
                </p>
                <button
                  type="button"
                  onClick={() => speakArabic(question.target, 'quiz')}
                  className="mx-auto inline-flex min-h-[52px] items-center gap-2 rounded-2xl bg-[#005F56] px-6 py-3 text-sm font-bold text-white hover:bg-[#004A43] dark:bg-[#7DD6C9] dark:text-[#003732]"
                >
                  <Volume2 className="h-5 w-5" />
                  <span>{tr('आवाज फेरि सुन्नुहोस्', 'Play Arabic Audio', 'آواز دوبارہ سنیں')}</span>
                </button>
              </>
            )}
          </div>

          {/* 4 Options */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2" dir="ltr">
            {question.options.map((opt) => {
              const isSelected = quizPicked === opt.value;
              const isCorrect = opt.value === question.target.value;
              const showState = quizPicked !== null;

              let cls =
                'border-[#BDC9C6] bg-white hover:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C201F]';
              if (showState && isCorrect) {
                cls = 'border-emerald-600 bg-emerald-50 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-200';
              } else if (showState && isSelected && !isCorrect) {
                cls = 'border-rose-500 bg-rose-50 text-rose-900 dark:border-rose-500 dark:bg-rose-950/60 dark:text-rose-200';
              }

              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={showState}
                  onClick={() => handleAnswerQuiz(opt.value)}
                  className={`flex min-h-[58px] items-center justify-between gap-2 rounded-2xl border p-3.5 text-left transition ${cls}`}
                >
                  {quizType === 'num-to-ar' ? (
                    <div className="min-w-0 flex-1 text-right" dir="rtl">
                      <p className="text-lg font-bold text-[#181C1B] dark:text-white">{getDisplayWord(opt)}</p>
                      <p className="text-[11px] font-medium text-[#005F56] dark:text-[#7DD6C9]" dir="ltr">
                        ({getDisplayPron(opt)})
                      </p>
                    </div>
                  ) : (
                    <div className="min-w-0 flex-1">
                      <p className="font-mono-num text-base font-extrabold text-[#181C1B] dark:text-white">
                        {opt.value} <span dir="rtl" className="text-sm text-amber-700 dark:text-amber-300">({opt.arabicNumeral})</span>
                      </p>
                      <p className="truncate text-xs text-[#3E4947] dark:text-[#BDC9C6]">
                        {opt.nepali} | {opt.english} | <span dir="rtl">{opt.urdu}</span>
                      </p>
                    </div>
                  )}
                  {showState && isCorrect && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />}
                  {showState && isSelected && !isCorrect && <XCircle className="h-5 w-5 shrink-0 text-rose-600" />}
                </button>
              );
            })}
          </div>

          {quizPicked !== null && (
            <div className="flex flex-col gap-3 rounded-2xl border border-[#005F56]/25 bg-[#F6FAF8] p-4 sm:flex-row sm:items-center sm:justify-between dark:border-[#7DD6C9]/25 dark:bg-[#101413]">
              <div className="text-xs sm:text-sm" dir="ltr">
                <span className="font-bold text-[#005F56] dark:text-[#7DD6C9]">{question.target.value}: </span>
                <span dir="rtl" className="font-bold">{getDisplayWord(question.target)}</span> ({getDisplayPron(question.target)}) | {question.target.nepali} | {question.target.english} | <span dir="rtl">{question.target.urdu}</span>
              </div>
              <button
                type="button"
                onClick={handleNextQuestion}
                className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#005F56] px-5 text-xs sm:text-sm font-bold text-white dark:bg-[#7DD6C9] dark:text-[#003732]"
              >
                <span>{tr('अर्को प्रश्न', 'Next Question', 'اگلا سوال')}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
