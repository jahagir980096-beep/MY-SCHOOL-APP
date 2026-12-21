import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Flame,
  Gamepad2,
  Headphones,
  HelpCircle,
  Keyboard,
  Layers,
  Mic,
  MicOff,
  RotateCcw,
  Search,
  Sparkles,
  Square,
  Star,
  Trophy,
  Turtle,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import {
  HELLO_ENGLISH_CHALLENGES,
  HELLO_ENGLISH_TOTAL_COUNT,
  HELLO_ENGLISH_UNITS,
  scoreSpokenEnglishMatch,
  type HelloEnglishChallenge,
  type HelloEnglishChallengeKind,
} from '../lib/helloEnglishData';
import {
  speakTextHybrid,
  startHybridVoiceListening,
  stopHybridVoiceListening,
  stopSpeaking,
  type VoiceMicSession,
} from '../lib/voiceAndAi';

type StudioTab = 'speak' | 'builder' | 'quiz' | 'levels';

interface HelloEnglishProgress {
  xp: number;
  stars: number;
  streak: number;
  completedIds: string[];
  spokenPassedIds: string[];
  lastIndex: number;
}

const DEFAULT_PROGRESS: HelloEnglishProgress = {
  xp: 0,
  stars: 0,
  streak: 0,
  completedIds: [],
  spokenPassedIds: [],
  lastIndex: 0,
};

function getProgressKey(studentId?: string | null): string {
  return `mss_hello_english_progress_v1_${studentId || 'guest'}`;
}

function loadProgress(studentId?: string | null): HelloEnglishProgress {
  try {
    const raw = localStorage.getItem(getProgressKey(studentId));
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<HelloEnglishProgress>;
    return {
      xp: Number(parsed.xp) || 0,
      stars: Number(parsed.stars) || 0,
      streak: Number(parsed.streak) || 0,
      completedIds: Array.isArray(parsed.completedIds) ? parsed.completedIds : [],
      spokenPassedIds: Array.isArray(parsed.spokenPassedIds) ? parsed.spokenPassedIds : [],
      lastIndex:
        typeof parsed.lastIndex === 'number' &&
        parsed.lastIndex >= 0 &&
        parsed.lastIndex < HELLO_ENGLISH_CHALLENGES.length
          ? parsed.lastIndex
          : 0,
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

function saveProgress(studentId: string | null | undefined, data: HelloEnglishProgress): void {
  try {
    localStorage.setItem(getProgressKey(studentId), JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}

// Lightweight Web Audio feedback chimes (offline)
function playUiTone(kind: 'ok' | 'bad' | 'pop', muted: boolean): void {
  if (muted || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    if (kind === 'pop') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(540, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.07);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.08);
    } else if (kind === 'ok') {
      [523.25, 659.25, 783.99].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.06);
        gain.gain.setValueAtTime(0.12, now + i * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.16);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now + i * 0.06);
        osc.stop(now + i * 0.06 + 0.17);
      });
    } else {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.linearRampToValueAtTime(145, now + 0.16);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.18);
    }
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 500);
  } catch {
    // ignore audio issues
  }
}

interface BuilderToken {
  id: number;
  label: string;
  used: boolean;
}

function tokenizeForBuilder(english: string): { isWordMode: boolean; expectedTokens: string[] } {
  const words = english.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return { isWordMode: true, expectedTokens: words };
  }
  const letters = english.replace(/\s+/g, '').split('').filter(Boolean);
  return { isWordMode: false, expectedTokens: letters };
}

function shuffleWithCheck(tokens: string[], seed: number): string[] {
  if (tokens.length <= 1) return [...tokens];
  const arr = [...tokens];
  // Deterministic-feeling shuffle rotated + Fisher-Yates so repeated renders don't collide
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(((Math.sin(seed * 97 + i * 31) + 1) / 2) * (i + 1)) % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  if (arr.join('|') === tokens.join('|')) {
    arr.reverse();
  }
  return arr;
}

export interface HelloEnglishViewProps {
  onBack?: () => void;
  onOpenGames?: () => void;
}

export const HelloEnglishView: React.FC<HelloEnglishViewProps> = ({ onBack, onOpenGames }) => {
  const { activeStudent, preferredLanguage, setActiveView } = useSchool();
  const isNe = preferredLanguage === 'ne';
  const isUr = preferredLanguage === 'ur';
  const tr = (ne: string, en: string, ur: string) => (isUr ? ur : isNe ? ne : en);

  const [progress, setProgress] = useState<HelloEnglishProgress>(() =>
    loadProgress(activeStudent?.id)
  );
  const [currentIdx, setCurrentIdx] = useState<number>(() =>
    loadProgress(activeStudent?.id).lastIndex
  );
  const [activeTab, setActiveTab] = useState<StudioTab>('speak');
  const [muted, setMuted] = useState(false);

  // Sync when student switches
  useEffect(() => {
    const loaded = loadProgress(activeStudent?.id);
    setProgress(loaded);
    setCurrentIdx(loaded.lastIndex);
  }, [activeStudent?.id]);

  // Persist current index cleanly
  const updateProgress = useCallback(
    (updater: (prev: HelloEnglishProgress) => HelloEnglishProgress) => {
      setProgress((prev) => {
        const next = updater(prev);
        saveProgress(activeStudent?.id, next);
        return next;
      });
    },
    [activeStudent?.id]
  );

  const challenge: HelloEnglishChallenge =
    HELLO_ENGLISH_CHALLENGES[currentIdx] || HELLO_ENGLISH_CHALLENGES[0];

  const currentUnit = useMemo(
    () =>
      HELLO_ENGLISH_UNITS.find((u) => u.id === challenge.unitId) || HELLO_ENGLISH_UNITS[0],
    [challenge.unitId]
  );

  const completedSet = useMemo(() => new Set(progress.completedIds), [progress.completedIds]);
  const spokenSet = useMemo(() => new Set(progress.spokenPassedIds), [progress.spokenPassedIds]);

  const markChallengeReward = useCallback(
    (id: string, xpGain: number, wasSpokenPass: boolean) => {
      updateProgress((prev) => {
        const alreadyDone = prev.completedIds.includes(id);
        const alreadySpoken = prev.spokenPassedIds.includes(id);
        const nextCompleted = alreadyDone ? prev.completedIds : [...prev.completedIds, id];
        const nextSpoken =
          wasSpokenPass && !alreadySpoken
            ? [...prev.spokenPassedIds, id]
            : prev.spokenPassedIds;
        const starBonus = !alreadyDone ? 1 : wasSpokenPass && !alreadySpoken ? 1 : 0;
        return {
          ...prev,
          xp: prev.xp + (alreadyDone && (!wasSpokenPass || alreadySpoken) ? Math.max(2, Math.floor(xpGain / 3)) : xpGain),
          stars: prev.stars + starBonus,
          streak: prev.streak + 1,
          completedIds: nextCompleted,
          spokenPassedIds: nextSpoken,
          lastIndex: currentIdx,
        };
      });
    },
    [currentIdx, updateProgress]
  );

  // ---------------- SPEAK & LISTEN PRACTICE STATE ----------------
  const [isListening, setIsListening] = useState(false);
  const [micStatus, setMicStatus] = useState<string>('');
  const [spokenInput, setSpokenInput] = useState<string>('');
  const [micError, setMicError] = useState<string>('');
  const [showManualType, setShowManualType] = useState(false);
  const [manualTyped, setManualTyped] = useState('');
  const [speechEval, setSpeechEval] = useState<{
    scorePct: number;
    passed: boolean;
    wordResults: Array<{ word: string; matched: boolean }>;
    transcript: string;
  } | null>(null);
  const micSessionRef = useRef<VoiceMicSession | null>(null);

  // ---------------- BUILDER GAME STATE ----------------
  const builderSpec = useMemo(
    () => tokenizeForBuilder(challenge.english),
    [challenge.english]
  );
  const [builderPool, setBuilderPool] = useState<BuilderToken[]>([]);
  const [builderChosen, setBuilderChosen] = useState<Array<{ id: number; label: string }>>([]);
  const [builderStatus, setBuilderStatus] = useState<'idle' | 'ok' | 'wrong'>('idle');
  const [builderHintShown, setBuilderHintShown] = useState(false);

  // ---------------- QUIZ STATE ----------------
  const [quizChoice, setQuizChoice] = useState<number | null>(null);

  // ---------------- ALL 1146 BROWSER STATE ----------------
  const [unitFilter, setUnitFilter] = useState<string>('all');
  const [kindFilter, setKindFilter] = useState<'all' | HelloEnglishChallengeKind>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [browserPage, setBrowserPage] = useState(1);
  const PAGE_SIZE = 36;

  // Reset per-challenge interaction states whenever currentIdx changes
  useEffect(() => {
    if (micSessionRef.current) {
      micSessionRef.current.stop();
      micSessionRef.current = null;
    }
    setIsListening(false);
    setMicStatus('');
    setSpokenInput('');
    setMicError('');
    setManualTyped('');
    setSpeechEval(null);
    setQuizChoice(null);

    const shuffled = shuffleWithCheck(builderSpec.expectedTokens, currentIdx + 17);
    setBuilderPool(shuffled.map((label, i) => ({ id: i, label, used: false })));
    setBuilderChosen([]);
    setBuilderStatus('idle');
    setBuilderHintShown(false);

    updateProgress((prev) =>
      prev.lastIndex === currentIdx ? prev : { ...prev, lastIndex: currentIdx }
    );
  }, [currentIdx, builderSpec, updateProgress]);

  useEffect(() => {
    return () => {
      stopSpeaking();
      if (micSessionRef.current) {
        micSessionRef.current.stop();
        micSessionRef.current = null;
      }
    };
  }, []);

  const goToIndex = (nextIdx: number) => {
    stopSpeaking();
    const clamped = Math.max(0, Math.min(HELLO_ENGLISH_CHALLENGES.length - 1, nextIdx));
    playUiTone('pop', muted);
    setCurrentIdx(clamped);
  };

  const jumpToNextUncompleted = () => {
    const after = HELLO_ENGLISH_CHALLENGES.findIndex(
      (c, i) => i > currentIdx && !completedSet.has(c.id)
    );
    if (after !== -1) {
      goToIndex(after);
      return;
    }
    const fromStart = HELLO_ENGLISH_CHALLENGES.findIndex((c) => !completedSet.has(c.id));
    goToIndex(fromStart !== -1 ? fromStart : (currentIdx + 1) % HELLO_ENGLISH_CHALLENGES.length);
  };

  // ---------------- LISTEN HANDLER ----------------
  const handleListen = async (rate = 1.0) => {
    try {
      await speakTextHybrid({
        text: challenge.english,
        language: 'en',
        rate,
        activeId: `hello_en_${challenge.id}_${rate}`,
      });
    } catch {
      // ignore speech errors
    }
  };

  // ---------------- EVALUATE SPOKEN OR TYPED TEXT ----------------
  const evaluateSpokenText = useCallback(
    (rawText: string) => {
      const cleaned = rawText.trim();
      if (!cleaned) return;
      const result = scoreSpokenEnglishMatch(challenge.english, cleaned);
      setSpeechEval({
        ...result,
        transcript: cleaned,
      });
      if (result.passed) {
        playUiTone('ok', muted);
        markChallengeReward(challenge.id, 15, true);
      } else {
        playUiTone('bad', muted);
      }
    },
    [challenge.english, challenge.id, markChallengeReward, muted]
  );

  // ---------------- MIC SPEAKING PRACTICE ----------------
  const toggleMicPractice = async () => {
    if (isListening) {
      if (micSessionRef.current) {
        micSessionRef.current.stop();
      } else {
        stopHybridVoiceListening();
      }
      micSessionRef.current = null;
      setIsListening(false);
      return;
    }

    stopSpeaking();
    setMicError('');
    setSpeechEval(null);
    setSpokenInput('');
    setMicStatus(
      tr(
        'माइक खुल्दैछ... अब अङ्ग्रेजीमा प्रष्ट बोल्नुहोस्',
        'Opening microphone... speak English clearly',
        'مائیک کھل رہا ہے... صاف انگلش بولیں'
      )
    );
    setIsListening(true);

    let gotError = false;
    try {
      const session = await startHybridVoiceListening({
        language: 'en',
        onInterim: (txt) => setSpokenInput(txt),
        onStatus: (st) => setMicStatus(st),
        onTranscript: (finalText) => {
          setSpokenInput(finalText);
          evaluateSpokenText(finalText);
        },
        onError: (msg) => {
          gotError = true;
          setMicError(msg);
          setIsListening(false);
          setShowManualType(true);
        },
        onEnd: () => {
          setIsListening(false);
          micSessionRef.current = null;
        },
      });
      if (!session) {
        setIsListening(false);
        setShowManualType(true);
        if (!gotError) {
          setMicError(
            tr(
              'माइक उपलब्ध भएन — तल टाइप गरेर अभ्यास गर्न सक्नुहुन्छ।',
              'Microphone unavailable on this device — use the Practice Typing box below.',
              'مائیک دستیاب نہیں — نیچے ٹائپ کر کے مشق کریں۔'
            )
          );
        }
      } else {
        micSessionRef.current = session;
      }
    } catch {
      setIsListening(false);
      setShowManualType(true);
      if (!gotError) {
        setMicError(
          tr(
            'माइक अनुमति अस्वीकृत भयो — तल टाइप गरेर अभ्यास गर्नुहोस्।',
            'Microphone permission declined — practice typing below instead.',
            'مائیک کی اجازت نہیں ملی — نیچے ٹائپ کر کے مشق کریں۔'
          )
        );
      }
    }
  };

  // ---------------- BUILDER HANDLERS ----------------
  const pickBuilderToken = (tokenId: number) => {
    if (builderStatus === 'ok') return;
    const item = builderPool.find((t) => t.id === tokenId);
    if (!item || item.used) return;
    playUiTone('pop', muted);

    const nextPool = builderPool.map((t) => (t.id === tokenId ? { ...t, used: true } : t));
    const nextChosen = [...builderChosen, { id: item.id, label: item.label }];
    setBuilderPool(nextPool);
    setBuilderChosen(nextChosen);

    if (nextChosen.length === builderSpec.expectedTokens.length) {
      const builtStr = builderSpec.isWordMode
        ? nextChosen.map((c) => c.label).join(' ')
        : nextChosen.map((c) => c.label).join('');
      const targetStr = builderSpec.isWordMode
        ? builderSpec.expectedTokens.join(' ')
        : builderSpec.expectedTokens.join('');

      if (builtStr.toLowerCase() === targetStr.toLowerCase()) {
        setBuilderStatus('ok');
        playUiTone('ok', muted);
        markChallengeReward(challenge.id, builderHintShown ? 8 : 12, false);
        void handleListen(1.0);
      } else {
        setBuilderStatus('wrong');
        playUiTone('bad', muted);
      }
    } else {
      setBuilderStatus('idle');
    }
  };

  const undoBuilderToken = () => {
    if (builderChosen.length === 0 || builderStatus === 'ok') return;
    const last = builderChosen[builderChosen.length - 1];
    setBuilderChosen((prev) => prev.slice(0, -1));
    setBuilderPool((prev) => prev.map((t) => (t.id === last.id ? { ...t, used: false } : t)));
    setBuilderStatus('idle');
  };

  const resetBuilder = () => {
    const shuffled = shuffleWithCheck(builderSpec.expectedTokens, currentIdx + Date.now() % 17);
    setBuilderPool(shuffled.map((label, i) => ({ id: i, label, used: false })));
    setBuilderChosen([]);
    setBuilderStatus('idle');
  };

  // ---------------- QUIZ HANDLER ----------------
  const pickQuizOption = (optIdx: number) => {
    if (quizChoice !== null) return;
    setQuizChoice(optIdx);
    if (optIdx === challenge.correctOptionIndex) {
      playUiTone('ok', muted);
      markChallengeReward(challenge.id, 10, false);
    } else {
      playUiTone('bad', muted);
      updateProgress((prev) => ({ ...prev, streak: 0 }));
    }
  };

  // ---------------- BROWSER FILTERING ----------------
  const filteredChallenges = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return HELLO_ENGLISH_CHALLENGES.filter((item) => {
      if (unitFilter !== 'all' && item.unitId !== unitFilter) return false;
      if (kindFilter !== 'all' && item.kind !== kindFilter) return false;
      if (!q) return true;
      return (
        item.english.toLowerCase().includes(q) ||
        item.hindi.toLowerCase().includes(q) ||
        item.nepali.toLowerCase().includes(q) ||
        item.urdu.toLowerCase().includes(q) ||
        item.pronunciationHint.toLowerCase().includes(q) ||
        String(item.index) === q
      );
    });
  }, [unitFilter, kindFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredChallenges.length / PAGE_SIZE));
  const safePage = Math.min(browserPage, totalPages);
  const pagedChallenges = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredChallenges.slice(start, start + PAGE_SIZE);
  }, [filteredChallenges, safePage]);

  useEffect(() => {
    setBrowserPage(1);
  }, [unitFilter, kindFilter, searchQuery]);

  const handleOpenGames = () => {
    if (onOpenGames) {
      onOpenGames();
    } else {
      setActiveView('games');
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl min-w-0 space-y-5 animate-fade-slide">
      {/* HERO HEADER */}
      <div className="mss-emerald-hero rounded-3xl p-4 sm:p-5 text-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-white/15 px-3 text-xs font-bold text-white hover:bg-white/25 transition whitespace-nowrap"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>{tr('फर्कनुहोस्', 'Back', 'واپس')}</span>
              </button>
            )}
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15">
              <Mic className="h-6 w-6 text-[#ACFFF2]" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight truncate">
                {tr(
                  'Hello English · बोल्ने र सिक्ने स्टुडियो',
                  'Hello English · Speaking & Game Studio',
                  'ہیلو انگلش · بولنے اور مشق کا اسٹوڈیو'
                )}
              </h1>
              <p className="text-xs text-[#C7EAE3] truncate font-mono-num">
                {HELLO_ENGLISH_TOTAL_COUNT.toLocaleString()}{' '}
                {tr('अभ्यास', 'Challenges', 'مشقیں')} · 12{' '}
                {tr('युनिट', 'Units', 'یونٹس')} · {tr('आवाज र खेल सहित', 'Voice Speak + Sentence Games', 'آواز اور گیمز')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex items-center gap-2.5 rounded-2xl bg-white/15 px-3.5 py-2 text-xs font-bold font-mono-num">
              <span className="inline-flex items-center gap-1 text-amber-300">
                <Star className="h-3.5 w-3.5 fill-current" />
                {progress.stars}
              </span>
              <span className="opacity-40">·</span>
              <span className="inline-flex items-center gap-1 text-[#ACFFF2]">
                <Trophy className="h-3.5 w-3.5" />
                {progress.xp} XP
              </span>
              <span className="opacity-40">·</span>
              <span className="inline-flex items-center gap-1 text-orange-200">
                <Flame className="h-3.5 w-3.5" />
                {progress.streak}x
              </span>
              <span className="opacity-40">·</span>
              <span>
                {completedSet.size}/{HELLO_ENGLISH_TOTAL_COUNT}
              </span>
            </div>

            <button
              type="button"
              onClick={handleOpenGames}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-white/15 px-3 text-xs font-bold text-white hover:bg-white/25 transition whitespace-nowrap shrink-0"
            >
              <Gamepad2 className="h-4 w-4 text-amber-300" />
              <span>{tr('Math & Games', '125+ Math Games', 'ریاضی گیمز')}</span>
            </button>

            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? 'Unmute UI sound' : 'Mute UI sound'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-white hover:bg-white/25 transition"
              title={muted ? 'Sound OFF' : 'Sound ON'}
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* MODE NAVIGATION BAR */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              {
                id: 'speak',
                label: tr('🎤 बोल्ने अभ्यास', '🎤 Speak & Check', '🎤 بول کر مشق کریں'),
                icon: Mic,
              },
              {
                id: 'builder',
                label: tr('🧩 वाक्य बनाउने खेल', '🧩 Sentence Builder', '🧩 جملہ بنائیں'),
                icon: Sparkles,
              },
              {
                id: 'quiz',
                label: tr('🎧 सुनेर क्विज', '🎧 Listen & Quiz', '🎧 سن کر کوئز'),
                icon: Headphones,
              },
              {
                id: 'levels',
                label: tr(
                  `📚 सबै ${HELLO_ENGLISH_TOTAL_COUNT}+ अभ्यास`,
                  `📚 All ${HELLO_ENGLISH_TOTAL_COUNT}+ Levels`,
                  `📚 تمام ${HELLO_ENGLISH_TOTAL_COUNT}+ مشقیں`
                ),
                icon: Layers,
              },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  playUiTone('pop', muted);
                  setActiveTab(tab.id);
                }}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-2xl border px-4 py-2 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition ${
                  active
                    ? 'border-[#005F56] bg-[#005F56] text-white dark:border-[#7DD6C9] dark:bg-[#7DD6C9] dark:text-[#003732]'
                    : 'border-[#BDC9C6] bg-white text-[#181C1B] hover:border-[#005F56] dark:border-[#3E4947] dark:bg-[#171D1C] dark:text-white'
                }`}
              >
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Challenge Counter & Prev / Next Controls */}
        {activeTab !== 'levels' && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={currentIdx <= 0}
              onClick={() => goToIndex(currentIdx - 1)}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[#BDC9C6] bg-white px-3 text-xs font-bold text-[#181C1B] disabled:opacity-40 dark:border-[#3E4947] dark:bg-[#171D1C] dark:text-white whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{tr('अघिल्लो', 'Prev', 'پچھلا')}</span>
            </button>
            <span className="font-mono-num text-xs font-extrabold text-[#005F56] dark:text-[#7DD6C9] px-1">
              #{challenge.index} / {HELLO_ENGLISH_TOTAL_COUNT}
            </span>
            <button
              type="button"
              disabled={currentIdx >= HELLO_ENGLISH_CHALLENGES.length - 1}
              onClick={() => goToIndex(currentIdx + 1)}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-[#005F56] px-3 text-xs font-bold text-white disabled:opacity-40 dark:bg-[#7DD6C9] dark:text-[#003732] whitespace-nowrap"
            >
              <span>{tr('अर्को', 'Next', 'اگلا')}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* TAB 1: SPEAK & CHECK (बोलने वाला अभ्यास + LISTENING)                  */}
      {/* ===================================================================== */}
      {activeTab === 'speak' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Main Practice Card */}
          <div className="lg:col-span-8 mss-glass-card rounded-3xl p-5 sm:p-6 space-y-5">
            {/* Clean Unboxed Metadata Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#BDC9C6]/50 pb-3 text-xs font-semibold text-[#45645F] dark:border-[#3E4947] dark:text-[#ABCDC7]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono-num font-bold text-[#005F56] dark:text-[#7DD6C9]">
                  Unit {currentUnit.unitNumber} · {isNe ? currentUnit.titleNe : isUr ? currentUnit.titleUr : currentUnit.titleEn}
                </span>
                <span aria-hidden="true">·</span>
                <span className="uppercase tracking-wider">{challenge.kind}</span>
                <span aria-hidden="true">·</span>
                <span>{currentUnit.levelLabel}</span>
              </div>
              <div className="flex items-center gap-2">
                {spokenSet.has(challenge.id) && (
                  <span className="inline-flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{tr('बोली पास', 'Spoken OK', 'بول چال مکمل')}</span>
                  </span>
                )}
              </div>
            </div>

            {/* Target English Sentence / Word */}
            <div className="rounded-2xl border border-[#BDC9C6]/60 bg-white p-5 sm:p-6 dark:border-[#3E4947] dark:bg-[#171D1C]">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#45645F] dark:text-[#ABCDC7]">
                {tr('अङ्ग्रेजीमा सुन्नुहोस् र बोल्नुहोस्', 'Listen & Speak This Out Loud', 'انگلش سنیں اور اونچی آواز میں بولیں')}
              </p>
              <h2 className="mt-2 font-display text-2xl sm:text-3xl font-extrabold leading-snug text-[#181C1B] dark:text-white">
                {challenge.english}
              </h2>
              <p className="mt-2 text-sm font-medium text-[#005F56] dark:text-[#7DD6C9]">
                {tr('उच्चारण (Pronunciation)', 'Pronunciation Guide', 'تلفظ')}: {challenge.pronunciationHint}
              </p>

              {/* Translations across Nepali / Urdu */}
              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 border-t border-[#BDC9C6]/40 pt-3 dark:border-[#3E4947]">
                <div className="text-xs sm:text-sm text-[#3E4947] dark:text-[#BDC9C6]">
                  <span className="font-bold text-[#181C1B] dark:text-white">नेपाली: </span>
                  <span>{challenge.nepali}</span>
                </div>
                <div dir="rtl" className="text-xs sm:text-sm text-[#3E4947] dark:text-[#BDC9C6] text-right">
                  <span className="font-bold text-[#181C1B] dark:text-white">اردو / Roman: </span>
                  <span>{challenge.urdu}</span>
                </div>
              </div>

              {/* Listen Controls */}
              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleListen(1.0)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#005F56] px-4 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-[#004A43] dark:bg-[#7DD6C9] dark:text-[#003732] whitespace-nowrap"
                >
                  <Volume2 className="h-4 w-4" />
                  <span>{tr('सुन्नुहोस् (Normal)', 'Listen (Normal)', 'سنیں (عام)')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleListen(0.72)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-[#BDC9C6] bg-[#F6FAF8] px-4 py-2.5 text-xs sm:text-sm font-bold text-[#181C1B] hover:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-white whitespace-nowrap"
                >
                  <Turtle className="h-4 w-4 text-[#844229] dark:text-[#FFB59C]" />
                  <span>{tr('बिस्तारै सुन्नुहोस् (Slow)', 'Slow (0.72x)', 'آہستہ سنیں')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => stopSpeaking()}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border border-[#BDC9C6] px-3 text-xs font-semibold text-[#45645F] hover:text-[#181C1B] dark:border-[#3E4947] dark:text-[#ABCDC7] whitespace-nowrap"
                >
                  <Square className="h-3.5 w-3.5" />
                  <span>{tr('रोक्नुहोस्', 'Stop Audio', 'آواز بند کریں')}</span>
                </button>
              </div>
            </div>

            {/* Speaking Mic Stage */}
            <div className="rounded-2xl border border-[#005F56]/30 bg-[#F6FAF8] p-5 dark:border-[#7DD6C9]/30 dark:bg-[#1C2120] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-bold text-[#181C1B] dark:text-white">
                    {tr(
                      'तपाईंको पालो: माइक थिचेर अङ्ग्रेजी बोल्नुहोस्',
                      'Your Turn: Tap Microphone & Speak English',
                      'آپ کی باری: مائیک دبائیں اور انگلش بولیں'
                    )}
                  </h3>
                  <p className="text-xs text-[#45645F] dark:text-[#ABCDC7]">
                    {tr(
                      'बोलेका हरेक शब्दको मिलान प्रतिशत र सही उच्चारण तुरुन्तै देखिनेछ।',
                      'Word-by-word pronunciation check works both online & offline.',
                      'ہر لفظ کا تلفظ اور اسکور فوری نظر آئے گا۔'
                    )}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void toggleMicPractice()}
                  className={`inline-flex min-h-[48px] items-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold shadow-sm transition whitespace-nowrap ${
                    isListening
                      ? 'bg-rose-600 text-white hover:bg-rose-700 animate-pulse'
                      : 'bg-[#844229] text-white hover:bg-[#6E3621] dark:bg-[#FFB59C] dark:text-[#4D1F0D]'
                  }`}
                >
                  {isListening ? (
                    <>
                      <MicOff className="h-4 w-4" />
                      <span>{tr('बोल्न रोक्नुहोस् (Stop)', 'Stop Mic', 'روکیں')}</span>
                    </>
                  ) : (
                    <>
                      <Mic className="h-4 w-4" />
                      <span>{tr('माइक थिचेर बोल्नुहोस्', 'Tap & Speak English', 'بول کر چیک کریں')}</span>
                    </>
                  )}
                </button>
              </div>

              {(micStatus || spokenInput) && (
                <div className="rounded-xl border border-[#BDC9C6] bg-white px-4 py-3 text-xs dark:border-[#3E4947] dark:bg-[#171D1C]">
                  {micStatus && (
                    <p className="font-semibold text-[#005F56] dark:text-[#7DD6C9]">{micStatus}</p>
                  )}
                  {spokenInput && (
                    <p className="mt-1 font-mono-num text-sm font-bold text-[#181C1B] dark:text-white">
                      {tr('तपाईंले भन्नुभएको:', 'Heard:', 'آپ نے کہا:')}{' '}
                      <span className="underline decoration-[#005F56]/40">{spokenInput}</span>
                    </p>
                  )}
                </div>
              )}

              {micError && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-400 bg-amber-50 p-3 text-xs font-medium text-amber-950 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{micError}</span>
                </div>
              )}

              {/* Pronunciation Result Breakdown */}
              {speechEval && (
                <div
                  className={`rounded-2xl border p-4 space-y-3 ${
                    speechEval.passed
                      ? 'border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/35'
                      : 'border-amber-500 bg-amber-50/80 dark:bg-amber-950/35'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-2 text-sm font-extrabold ${
                        speechEval.passed
                          ? 'text-emerald-800 dark:text-emerald-200'
                          : 'text-amber-900 dark:text-amber-200'
                      }`}
                    >
                      {speechEval.passed ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                      ) : (
                        <AlertCircle className="h-5 w-5 text-amber-600" />
                      )}
                      <span>
                        {speechEval.passed
                          ? tr('बधाई छ! उच्चारण मिल्यो', 'Great Speaking! Clear & Accurate', 'بہترین! تلفظ بالکل درست')
                          : tr('फेरि प्रयास गर्नुहोस् — अझ स्पष्ट बोल्नुहोस्', 'Keep Practicing — Try Speaking Slowly', 'دوبارہ کوشش کریں — آہستہ بولیں')}
                      </span>
                    </span>
                    <span className="font-mono-num text-base font-extrabold text-[#181C1B] dark:text-white">
                      {speechEval.scorePct}% Match
                    </span>
                  </div>

                  {/* Word-by-word evaluation with icon + text (never hue-only) */}
                  <div className="flex flex-wrap gap-2">
                    {speechEval.wordResults.map((wr, idx) => (
                      <span
                        key={`${wr.word}-${idx}`}
                        className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-bold ${
                          wr.matched
                            ? 'border-emerald-400 bg-white text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200'
                            : 'border-rose-300 bg-white text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200'
                        }`}
                      >
                        {wr.matched ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5 text-rose-600" />
                        )}
                        <span>{wr.word}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Accessible Type-to-Practice Fallback */}
              <div>
                <button
                  type="button"
                  onClick={() => setShowManualType((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#005F56] hover:underline dark:text-[#7DD6C9]"
                >
                  <Keyboard className="h-3.5 w-3.5" />
                  <span>
                    {showManualType
                      ? tr('टाइप बक्स लुकाउनुहोस्', 'Hide Typing Practice', 'ٹائپنگ باکس چھپائیں')
                      : tr('माइक बिना टाइप गरेर अभ्यास गर्नुहोस्', 'No Mic? Type Sentence to Practice', 'مائیک نہیں؟ ٹائپ کر کے مشق کریں')}
                  </span>
                </button>

                {showManualType && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      evaluateSpokenText(manualTyped);
                    }}
                    className="mt-2.5 flex flex-wrap items-center gap-2"
                  >
                    <input
                      type="text"
                      value={manualTyped}
                      onChange={(e) => setManualTyped(e.target.value)}
                      placeholder={tr(
                        `यहाँ "${challenge.english}" टाइप गर्नुहोस्...`,
                        `Type "${challenge.english}" here...`,
                        `یہاں "${challenge.english}" ٹائپ کریں...`
                      )}
                      className="min-h-[44px] flex-1 min-w-[200px] rounded-xl border border-[#BDC9C6] bg-white px-3.5 py-2 text-sm font-medium text-[#181C1B] outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#171D1C] dark:text-white"
                    />
                    <button
                      type="submit"
                      className="min-h-[44px] rounded-xl bg-[#005F56] px-4 text-xs font-bold text-white dark:bg-[#7DD6C9] dark:text-[#003732] whitespace-nowrap"
                    >
                      {tr('जाँच गर्नुहोस्', 'Check Match', 'چیک کریں')}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>

          {/* Side Guidance & Quick Challenge Controls */}
          <div className="lg:col-span-4 space-y-4">
            <div className="mss-glass-card rounded-3xl p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-[#005F56] dark:text-[#7DD6C9]">
                <BookOpen className="h-4 w-4" />
                <span>{tr('गुरु टिप र प्रयोग', 'Coach Tip & Usage', 'استعمال کا طریقہ')}</span>
              </div>
              <p className="text-sm leading-relaxed text-[#3E4947] dark:text-[#BDC9C6]">
                {challenge.tip}
              </p>
              <div className="border-t border-[#BDC9C6]/50 pt-3 dark:border-[#3E4947] space-y-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('builder')}
                  className="w-full min-h-[44px] rounded-xl border border-[#005F56]/40 bg-[#C7EAE3]/40 px-3 text-xs font-bold text-[#005F56] hover:bg-[#C7EAE3]/70 dark:border-[#7DD6C9]/40 dark:bg-[#2F4F4A] dark:text-[#ACFFF2]"
                >
                  {tr('यो वाक्य जोड्ने खेल खेल्नुहोस् →', 'Play Sentence Builder with This →', 'اس جملے کا پزل کھیلیں →')}
                </button>
                <button
                  type="button"
                  onClick={jumpToNextUncompleted}
                  className="w-full min-h-[44px] rounded-xl bg-[#005F56] px-3 text-xs font-bold text-white hover:bg-[#004A43] dark:bg-[#7DD6C9] dark:text-[#003732]"
                >
                  {tr('नयाँ अपूरो अभ्यासमा जानुहोस् →', 'Next Uncompleted Challenge →', 'اگلی نئی مشق →')}
                </button>
              </div>
            </div>

            {/* Progress Bar Summary */}
            <div className="mss-glass-card rounded-3xl p-5 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold text-[#181C1B] dark:text-white">
                <span>{tr('कुल प्रगति', 'Course Progress', 'مجموعی کارکردگی')}</span>
                <span className="font-mono-num text-[#005F56] dark:text-[#7DD6C9]">
                  {Math.round((completedSet.size / HELLO_ENGLISH_TOTAL_COUNT) * 100)}%
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EBEFED] dark:bg-[#262B2A]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#005F56] to-emerald-500 transition-all duration-300"
                  style={{
                    width: `${Math.max(2, Math.round((completedSet.size / HELLO_ENGLISH_TOTAL_COUNT) * 100))}%`,
                  }}
                />
              </div>
              <p className="text-xs text-[#45645F] dark:text-[#ABCDC7] font-mono-num">
                {spokenSet.size} {tr('बोली पास', 'Spoken Passed', 'بول کر پاس')} · {completedSet.size}{' '}
                {tr('जम्मा पूरा', 'Total Completed', 'مکمل')} / {HELLO_ENGLISH_TOTAL_COUNT}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: SENTENCE / WORD BUILDER GAME                                   */}
      {/* ===================================================================== */}
      {activeTab === 'builder' && (
        <div className="mss-glass-card rounded-3xl p-5 sm:p-6 space-y-5 max-w-3xl mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#181C1B] dark:text-white">
                {builderSpec.isWordMode
                  ? tr('शब्दहरू क्रममा मिलाएर वाक्य बनाउनुहोस्', 'Tap Words in Order to Build the Sentence', 'الفاظ جوڑ کر جملہ بنائیں')
                  : tr('अक्षरहरू मिलाएर सही शब्द बनाउनुहोस्', 'Tap Letters in Order to Spell the Word', 'حروف جوڑ کر لفظ بنائیں')}
              </h2>
              <p className="text-xs text-[#45645F] dark:text-[#ABCDC7]">
                {tr('अर्थ:', 'Meaning:', 'مطلب:')} <strong className="text-[#181C1B] dark:text-white">{challenge.hindi || challenge.nepali}</strong>
                {isUr && challenge.urdu ? ` · ${challenge.urdu}` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleListen(0.95)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#005F56] px-3.5 text-xs font-bold text-white dark:bg-[#7DD6C9] dark:text-[#003732] whitespace-nowrap"
            >
              <Volume2 className="h-4 w-4" />
              <span>{tr('सुन्नुहोस्', 'Hear Target', 'سنیں')}</span>
            </button>
          </div>

          {/* Target Slots */}
          <div
            className={`min-h-[76px] rounded-2xl border-2 p-4 flex flex-wrap items-center justify-center gap-2 transition ${
              builderStatus === 'ok'
                ? 'border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/35'
                : builderStatus === 'wrong'
                  ? 'border-rose-500 bg-rose-50/80 dark:bg-rose-950/35'
                  : 'border-dashed border-[#BDC9C6] bg-white dark:border-[#3E4947] dark:bg-[#171D1C]'
            }`}
          >
            {builderChosen.length === 0 ? (
              <span className="text-xs font-medium text-[#6E7977] dark:text-[#889390]">
                {tr('तलका टायलहरू क्रमशः थिच्नुहोस्...', 'Tap the tiles below in order...', 'نیچے دیے گئے کارڈز ترتیب سے دبائیں...')}
              </span>
            ) : (
              builderChosen.map((c, idx) => (
                <span
                  key={`${c.id}-${idx}`}
                  className="rounded-xl border border-[#005F56] bg-[#C7EAE3]/50 px-3 py-1.5 font-display text-sm sm:text-base font-bold text-[#005F56] dark:border-[#7DD6C9] dark:bg-[#2F4F4A] dark:text-[#ACFFF2]"
                >
                  {c.label}
                </span>
              ))
            )}
          </div>

          {/* Scrambled Tiles */}
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {builderPool.map((t) => (
              <button
                key={t.id}
                type="button"
                disabled={t.used || builderStatus === 'ok'}
                onClick={() => pickBuilderToken(t.id)}
                className={`min-h-[44px] min-w-[44px] rounded-xl border px-3.5 py-2 text-sm sm:text-base font-bold transition ${
                  t.used
                    ? 'border-transparent bg-slate-200/60 text-slate-400 opacity-35 dark:bg-slate-800'
                    : 'border-[#005F56]/40 bg-white text-[#181C1B] shadow-xs hover:bg-[#005F56] hover:text-white dark:border-[#7DD6C9]/40 dark:bg-[#262B2A] dark:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Status Feedback & Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#BDC9C6]/50 pt-4 dark:border-[#3E4947]">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={builderChosen.length === 0 || builderStatus === 'ok'}
                onClick={undoBuilderToken}
                className="min-h-[40px] rounded-xl border border-[#BDC9C6] px-3.5 text-xs font-bold text-[#3E4947] disabled:opacity-40 dark:border-[#3E4947] dark:text-[#BDC9C6]"
              >
                ← {tr('पछाडि', 'Undo', 'واپس')}
              </button>
              <button
                type="button"
                onClick={resetBuilder}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[#BDC9C6] px-3.5 text-xs font-bold text-[#3E4947] dark:border-[#3E4947] dark:text-[#BDC9C6]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{tr('फेरि मिलाउनुहोस्', 'Shuffle', 'ری سیٹ')}</span>
              </button>
              <button
                type="button"
                onClick={() => setBuilderHintShown(true)}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-amber-400 bg-amber-50 px-3 text-xs font-bold text-amber-900 dark:border-amber-700 dark:bg-amber-950/35 dark:text-amber-200"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                <span>
                  {builderHintShown
                    ? `${tr('सुरु:', 'Starts:', 'شروع:')} "${builderSpec.expectedTokens[0]}"`
                    : tr('सङ्केत', 'Hint', 'اشارہ')}
                </span>
              </button>
            </div>

            {builderStatus === 'ok' && (
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>+12 XP</span>
                </span>
                <button
                  type="button"
                  onClick={() => goToIndex(currentIdx + 1)}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#005F56] px-4 text-xs font-bold text-white dark:bg-[#7DD6C9] dark:text-[#003732]"
                >
                  <span>{tr('अर्को अभ्यास', 'Next Challenge', 'اگلی مشق')}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
            {builderStatus === 'wrong' && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-700 dark:text-rose-300">
                <XCircle className="h-4 w-4" />
                <span>{tr('क्रम मिलेन, रिसेट वा Undo थिच्नुहोस्', 'Order did not match — Undo or Shuffle', 'ترتیب غلط ہے — دوبارہ کوشش کریں')}</span>
              </span>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: LISTEN & QUIZ                                                  */}
      {/* ===================================================================== */}
      {activeTab === 'quiz' && (
        <div className="mss-glass-card rounded-3xl p-5 sm:p-6 space-y-5 max-w-2xl mx-auto">
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono-num text-xs font-bold text-[#005F56] dark:text-[#7DD6C9]">
              Quiz #{challenge.index} · {currentUnit.titleEn}
            </span>
            <button
              type="button"
              onClick={() => void handleListen(1.0)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#005F56] px-3.5 text-xs font-bold text-white dark:bg-[#7DD6C9] dark:text-[#003732]"
            >
              <Volume2 className="h-4 w-4" />
              <span>{tr('फेरि सुन्नुहोस्', 'Play Audio', 'آواز سنیں')}</span>
            </button>
          </div>

          <div className="rounded-2xl border border-[#BDC9C6]/60 bg-white p-5 dark:border-[#3E4947] dark:bg-[#171D1C]">
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#181C1B] dark:text-white">
              {challenge.blankPrompt}
            </h2>
            <p className="mt-1 text-xs text-[#45645F] dark:text-[#ABCDC7]">
              {challenge.kind === 'vocabulary'
                ? `${tr('उच्चारण', 'Pronunciation', 'تلفظ')}: ${challenge.pronunciationHint}`
                : `${tr('नेपाली', 'Meaning', 'مطلب')}: ${challenge.nepali}`}
            </p>

            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {challenge.options.map((opt, idx) => {
                const answered = quizChoice !== null;
                const isRight = idx === challenge.correctOptionIndex;
                const isPicked = idx === quizChoice;
                let cls =
                  'border-[#BDC9C6] bg-[#F6FAF8] text-[#181C1B] hover:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-white';
                if (answered) {
                  if (isRight) {
                    cls =
                      'border-emerald-500 bg-emerald-100 text-emerald-950 font-bold dark:bg-emerald-900/45 dark:text-emerald-100';
                  } else if (isPicked) {
                    cls =
                      'border-rose-500 bg-rose-100 text-rose-950 dark:bg-rose-900/45 dark:text-rose-200';
                  }
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={answered}
                    onClick={() => pickQuizOption(idx)}
                    className={`flex min-h-[48px] items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-left text-sm font-semibold transition ${cls}`}
                  >
                    <span>
                      {String.fromCharCode(65 + idx)}. {opt}
                    </span>
                    {answered && isRight && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />}
                    {answered && isPicked && !isRight && (
                      <XCircle className="h-4 w-4 shrink-0 text-rose-600" />
                    )}
                  </button>
                );
              })}
            </div>

            {quizChoice !== null && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#BDC9C6]/40 pt-3 dark:border-[#3E4947]">
                <span className="text-xs font-bold text-[#005F56] dark:text-[#7DD6C9]">
                  {quizChoice === challenge.correctOptionIndex
                    ? tr('सही उत्तर! +10 XP', 'Correct! +10 XP', 'درست جواب! +10 XP')
                    : `${tr('सही उत्तर:', 'Correct Answer:', 'صحیح جواب:')} ${challenge.options[challenge.correctOptionIndex]}`}
                </span>
                <button
                  type="button"
                  onClick={() => goToIndex(currentIdx + 1)}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#005F56] px-4 text-xs font-bold text-white dark:bg-[#7DD6C9] dark:text-[#003732]"
                >
                  <span>{tr('अर्को प्रश्न', 'Next Quiz', 'اگلا سوال')}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 4: ALL 1,146+ CHALLENGES & 12 UNITS BROWSER                       */}
      {/* ===================================================================== */}
      {activeTab === 'levels' && (
        <div className="mss-glass-card rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#181C1B] dark:text-white">
                {tr(
                  `सबै ${HELLO_ENGLISH_TOTAL_COUNT}+ Hello English अभ्यास`,
                  `All ${HELLO_ENGLISH_TOTAL_COUNT}+ English Challenges · 12 Units`,
                  `تمام ${HELLO_ENGLISH_TOTAL_COUNT}+ ہیلو انگلش مشقیں`
                )}
              </h2>
              <p className="text-xs text-[#45645F] dark:text-[#ABCDC7]">
                {tr(
                  'कुनै पनि युनिट वा वाक्यमा ट्याप गरी बोल्ने अभ्यास र खेल सुरु गर्नुहोस्।',
                  'Tap any unit or challenge card to practice speaking & games.',
                  'کسی بھی مشق پر کلک کر کے بولنا اور گیم شروع کریں۔'
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E7977]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={tr('वाक्य वा शब्द खोज्नुहोस्...', 'Search English / Nepali / Urdu...', 'الفاظ تلاش کریں...')}
                  className="min-h-[40px] w-56 sm:w-64 rounded-xl border border-[#BDC9C6] bg-white pl-9 pr-3 text-xs font-medium text-[#181C1B] outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#171D1C] dark:text-white"
                />
              </div>

              <select
                value={kindFilter}
                onChange={(e) =>
                  setKindFilter(e.target.value as 'all' | HelloEnglishChallengeKind)
                }
                aria-label="Filter challenge type"
                className="min-h-[40px] rounded-xl border border-[#BDC9C6] bg-white px-3 text-xs font-bold text-[#181C1B] dark:border-[#3E4947] dark:bg-[#171D1C] dark:text-white"
              >
                <option value="all">{tr('सबै प्रकार', 'All Types', 'تمام اقسام')}</option>
                <option value="dialogue">{tr('दैनिक संवाद', 'Spoken Dialogues', 'روزمرہ مکالمے')}</option>
                <option value="grammar">{tr('ग्रामर वाक्य', 'Spoken Grammar', 'گرامر')}</option>
                <option value="vocabulary">{tr('शब्द र अर्थ (1,100+)', 'A–Z Vocabulary (1,100+)', 'الفاظ و معنی (۱,۱۰۰+)')}</option>
              </select>
            </div>
          </div>

          {/* 12 Units Filter Strip */}
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setUnitFilter('all')}
              className={`min-h-[36px] rounded-xl border px-3 text-xs font-bold whitespace-nowrap ${
                unitFilter === 'all'
                  ? 'border-[#005F56] bg-[#005F56] text-white dark:border-[#7DD6C9] dark:bg-[#7DD6C9] dark:text-[#003732]'
                  : 'border-[#BDC9C6] bg-white text-[#3E4947] dark:border-[#3E4947] dark:bg-[#171D1C] dark:text-[#BDC9C6]'
              }`}
            >
              {tr('सबै १२ युनिट', 'All 12 Units', 'تمام ۱۲ یونٹس')} ({HELLO_ENGLISH_TOTAL_COUNT})
            </button>
            {HELLO_ENGLISH_UNITS.map((u) => {
              const active = unitFilter === u.id;
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => setUnitFilter(u.id)}
                  className={`min-h-[36px] rounded-xl border px-3 text-xs font-bold whitespace-nowrap ${
                    active
                      ? 'border-[#005F56] bg-[#005F56] text-white dark:border-[#7DD6C9] dark:bg-[#7DD6C9] dark:text-[#003732]'
                      : 'border-[#BDC9C6] bg-white text-[#3E4947] dark:border-[#3E4947] dark:bg-[#171D1C] dark:text-[#BDC9C6]'
                  }`}
                >
                  U{u.unitNumber}: {isNe ? u.titleNe : isUr ? u.titleUr : u.titleEn}
                </button>
              );
            })}
          </div>

          {/* Challenges Grid (Paginated for instant render) */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {pagedChallenges.map((item) => {
              const idxInFull = item.index - 1;
              const isCurrent = idxInFull === currentIdx;
              const isDone = completedSet.has(item.id);
              const isSpoken = spokenSet.has(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    goToIndex(idxInFull);
                    setActiveTab('speak');
                  }}
                  className={`rounded-2xl border p-3.5 text-left transition hover:border-[#005F56] dark:hover:border-[#7DD6C9] ${
                    isCurrent
                      ? 'border-[#005F56] bg-[#C7EAE3]/40 dark:border-[#7DD6C9] dark:bg-[#2F4F4A]'
                      : 'border-[#BDC9C6]/70 bg-white dark:border-[#3E4947] dark:bg-[#171D1C]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                    <span className="font-mono-num text-[#005F56] dark:text-[#7DD6C9]">
                      #{item.index} · {item.kind}
                    </span>
                    <span className="flex items-center gap-1">
                      {isSpoken && (
                        <Mic className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-300" />
                      )}
                      {isDone && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-300" />
                      )}
                    </span>
                  </div>
                  <p className="mt-1.5 font-display text-sm font-bold text-[#181C1B] dark:text-white line-clamp-2">
                    {item.english}
                  </p>
                  <p className="mt-0.5 text-xs text-[#45645F] dark:text-[#ABCDC7] line-clamp-1">
                    {item.hindi || item.nepali}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Pagination Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#BDC9C6]/50 pt-3 text-xs font-bold dark:border-[#3E4947]">
            <span className="font-mono-num text-[#45645F] dark:text-[#ABCDC7]">
              Showing {pagedChallenges.length} of {filteredChallenges.length} · Page {safePage}/{totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setBrowserPage((p) => Math.max(1, p - 1))}
                className="min-h-[38px] rounded-xl border border-[#BDC9C6] px-3 disabled:opacity-40 dark:border-[#3E4947]"
              >
                ← {tr('अघिल्लो पेज', 'Prev Page', 'پچھلا صفحہ')}
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setBrowserPage((p) => Math.min(totalPages, p + 1))}
                className="min-h-[38px] rounded-xl bg-[#005F56] px-3 text-white disabled:opacity-40 dark:bg-[#7DD6C9] dark:text-[#003732]"
              >
                {tr('अर्को पेज', 'Next Page', 'اگلا صفحہ')} →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
