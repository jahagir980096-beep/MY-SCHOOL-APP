import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  Hand,
  Image as ImageIcon,
  Keyboard,
  RefreshCw,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import type { ComputerLang } from '../../lib/computerCurriculumTypes';
import {
  getTodayKeyLocal,
  loadComputerProgress,
  recordTypingSession,
  subscribeComputerProgress,
  type ComputerProgressState,
} from '../../lib/computerProgressStore';
import {
  EXTRA_NEPALI_KEYS,
  FINGER_GUIDES,
  KEYBOARD_ROWS,
  TYPING_EXERCISES,
  appendNepaliWithComposition,
  getKeyDefByCode,
  getNextKeyHint,
  resolveKeyOutput,
  type FingerId,
  type PhysicalKeyDef,
  type TypingPracticeMode,
} from '../../lib/typingKeyboardLayouts';

interface TypingMasterLabProps {
  lang: ComputerLang;
}

type TypingLanguage = 'en' | 'ne';

const SPEED_TEST_SECONDS = 60;

const LEFT_HAND_FINGERS: FingerId[] = ['left_pinky', 'left_ring', 'left_middle', 'left_index'];
const RIGHT_HAND_FINGERS: FingerId[] = [
  'right_thumb',
  'right_index',
  'right_middle',
  'right_ring',
  'right_pinky',
];

function mapModeToProgress(mode: TypingPracticeMode): 'alphabet' | 'words' | 'paragraph' {
  if (mode === 'home_row' || mode === 'alphabet') return 'alphabet';
  if (mode === 'words') return 'words';
  return 'paragraph';
}

export const TypingMasterLab: React.FC<TypingMasterLabProps> = ({ lang }) => {
  const [typingLang, setTypingLang] = useState<TypingLanguage>(lang === 'ne' ? 'ne' : 'en');
  const [mode, setMode] = useState<TypingPracticeMode>('home_row');
  const [promptIndex, setPromptIndex] = useState(0);
  const [typed, setTyped] = useState('');
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [completed, setCompleted] = useState(false);

  // Keyboard interactive states
  const [shiftActive, setShiftActive] = useState(false);
  const [physicalShiftDown, setPhysicalShiftDown] = useState(false);
  const [capsLockActive, setCapsLockActive] = useState(false);
  const [pressedCode, setPressedCode] = useState<string | null>(null);
  const [lastFeedback, setLastFeedback] = useState<{
    kind: 'ok' | 'error';
    typedChar: string;
    expectedChar: string;
    keyCode?: string;
  } | null>(null);
  const [showRefChart, setShowRefChart] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  const [progress, setProgress] = useState<ComputerProgressState>(() => loadComputerProgress());
  const inputRef = useRef<HTMLInputElement | null>(null);
  const targetBoxRef = useRef<HTMLDivElement | null>(null);
  const activeCharRef = useRef<HTMLSpanElement | null>(null);
  const flashTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return subscribeComputerProgress(setProgress);
  }, []);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    };
  }, []);

  // Keep the active character centered strictly INSIDE the fixed-height target text box
  // without EVER scrolling the outer window or shifting the keyboard!
  useEffect(() => {
    const box = targetBoxRef.current;
    const chEl = activeCharRef.current;
    if (!box || !chEl) return;
    const desiredTop = Math.max(0, chEl.offsetTop - Math.floor(box.clientHeight / 2) + 12);
    if (Math.abs(box.scrollTop - desiredTop) > 10) {
      box.scrollTop = desiredTop;
    }
  }, [typed.length, promptIndex, mode, typingLang]);

  const promptList = TYPING_EXERCISES[typingLang][mode];
  const targetText = promptList[promptIndex % promptList.length];
  const effectiveShift = shiftActive || physicalShiftDown;
  const isSpeedTest = mode === 'speed_test';

  // Compute live metrics
  const metrics = useMemo(() => {
    let correct = 0;
    let mistakes = 0;
    for (let i = 0; i < typed.length; i += 1) {
      if (typed[i] === targetText[i]) correct += 1;
      else mistakes += 1;
    }
    const accuracy = typed.length > 0 ? Math.round((correct / typed.length) * 100) : 100;
    const mins = Math.max(elapsedSec, 1) / 60;
    const wpm = typed.length > 0 ? Math.round(correct / 5 / mins) : 0;
    return { correct, mistakes, accuracy, wpm };
  }, [typed, targetText, elapsedSec]);

  const finishSession = (finalTyped: string, durationSec: number) => {
    setElapsedSec(durationSec);
    setCompleted(true);
    let correct = 0;
    let mistakes = 0;
    for (let i = 0; i < finalTyped.length; i += 1) {
      if (finalTyped[i] === targetText[i]) correct += 1;
      else mistakes += 1;
    }
    const accuracy = finalTyped.length > 0 ? Math.round((correct / finalTyped.length) * 100) : 100;
    const wpm = Math.max(1, Math.round(correct / 5 / (Math.max(durationSec, 1) / 60)));
    recordTypingSession({
      language: typingLang,
      mode: mapModeToProgress(mode),
      wpm,
      accuracy,
      charactersTyped: finalTyped.length,
      mistakes,
      durationSec: Math.max(1, durationSec),
    });
  };

  useEffect(() => {
    if (!startedAt || completed) return;
    const timer = window.setInterval(() => {
      const secs = Math.max(1, Math.floor((Date.now() - startedAt) / 1000));
      if (isSpeedTest && secs >= SPEED_TEST_SECONDS) {
        window.clearInterval(timer);
        finishSession(typed, SPEED_TEST_SECONDS);
      } else {
        setElapsedSec(secs);
      }
    }, 250);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startedAt, completed, isSpeedTest, typed]);

  const nextHint = useMemo(
    () => getNextKeyHint(targetText, typed.length, typingLang),
    [targetText, typed.length, typingLang]
  );

  const resetExercise = (nextIdx?: number) => {
    if (typeof nextIdx === 'number') setPromptIndex(nextIdx);
    setTyped('');
    setStartedAt(null);
    setElapsedSec(0);
    setCompleted(false);
    setLastFeedback(null);
    setShiftActive(false);
    if (targetBoxRef.current) targetBoxRef.current.scrollTop = 0;
    window.setTimeout(() => {
      inputRef.current?.focus({ preventScroll: true });
    }, 20);
  };

  const flashKeyState = (
    code: string | undefined,
    kind: 'ok' | 'error',
    typedChar: string,
    expectedChar: string
  ) => {
    if (code) setPressedCode(code);
    setLastFeedback({ kind, typedChar, expectedChar, keyCode: code });
    if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => {
      setPressedCode(null);
    }, 220);
  };

  const commitTypedText = (nextVal: string, keyCode?: string, addedChunk?: string) => {
    if (completed) return;
    let startTs = startedAt;
    if (!startTs && nextVal.length > 0) {
      startTs = Date.now();
      setStartedAt(startTs);
      setElapsedSec(1);
    }

    if (addedChunk && addedChunk.length > 0) {
      const checkStart = Math.max(0, nextVal.length - addedChunk.length);
      const expectedSlice = targetText.slice(checkStart, nextVal.length);
      const actualSlice = nextVal.slice(checkStart, nextVal.length);
      const isMatch = expectedSlice === actualSlice;
      flashKeyState(
        keyCode,
        isMatch ? 'ok' : 'error',
        actualSlice,
        expectedSlice || targetText[checkStart] || ''
      );
    } else if (nextVal.length < typed.length) {
      setLastFeedback(null);
    }

    setTyped(nextVal);

    if (nextVal.length >= targetText.length) {
      const duration = Math.max(1, Math.round((Date.now() - (startTs || Date.now())) / 1000));
      finishSession(nextVal, duration);
    }
  };

  const handlePhysicalKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Strictly prevent any key from scrolling the fixed viewport up/down
    if (
      e.key === 'ArrowUp' ||
      e.key === 'ArrowDown' ||
      e.key === 'PageUp' ||
      e.key === 'PageDown' ||
      e.key === 'Enter' ||
      e.key === 'Tab'
    ) {
      e.preventDefault();
      return;
    }

    if (completed) {
      if (e.key === ' ') e.preventDefault();
      return;
    }

    if (e.key === 'Shift') {
      setPhysicalShiftDown(true);
      return;
    }
    if (e.key === 'CapsLock') {
      setCapsLockActive(e.getModifierState('CapsLock'));
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) {
      return;
    }

    const keyDef = getKeyDefByCode(e.code);

    if (e.key === 'Backspace') {
      e.preventDefault();
      setPressedCode('Backspace');
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
      flashTimerRef.current = window.setTimeout(() => setPressedCode(null), 160);
      commitTypedText(typed.slice(0, -1), 'Backspace');
      return;
    }

    // If user's OS IME already produced a Nepali Unicode character directly, accept it cleanly
    if (typingLang === 'ne' && /^[\u0900-\u097F]$/.test(e.key)) {
      e.preventDefault();
      const nextVal = appendNepaliWithComposition(typed, e.key);
      commitTypedText(nextVal, e.code, e.key);
      return;
    }

    if (keyDef && (!keyDef.action || keyDef.action === 'space')) {
      const useShift = e.shiftKey || shiftActive;
      const useCaps = e.getModifierState ? e.getModifierState('CapsLock') : capsLockActive;
      if (typingLang === 'en') {
        setCapsLockActive(useCaps);
      }
      const produced = resolveKeyOutput(keyDef, typingLang, useShift, useCaps);
      if (produced) {
        e.preventDefault();
        const nextVal =
          typingLang === 'ne' ? appendNepaliWithComposition(typed, produced) : typed + produced;
        commitTypedText(nextVal, keyDef.code, produced);
        if (shiftActive) setShiftActive(false);
      }
    }
  };

  const handlePhysicalKeyUp = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Shift') {
      setPhysicalShiftDown(false);
    }
  };

  const handleOnScreenKeyPress = (keyDef: PhysicalKeyDef) => {
    if (completed) return;

    if (keyDef.action === 'shift_left' || keyDef.action === 'shift_right') {
      setShiftActive((prev) => !prev);
      return;
    }
    if (keyDef.action === 'caps') {
      setCapsLockActive((prev) => !prev);
      return;
    }
    if (keyDef.action === 'backspace') {
      setPressedCode('Backspace');
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
      flashTimerRef.current = window.setTimeout(() => setPressedCode(null), 160);
      commitTypedText(typed.slice(0, -1), 'Backspace');
      return;
    }
    if (keyDef.action === 'tab' || keyDef.action === 'enter') {
      return;
    }

    const produced = resolveKeyOutput(keyDef, typingLang, effectiveShift, capsLockActive);
    if (!produced) return;

    const nextVal =
      typingLang === 'ne' ? appendNepaliWithComposition(typed, produced) : typed + produced;
    commitTypedText(nextVal, keyDef.code, produced);
    if (shiftActive) setShiftActive(false);
    inputRef.current?.focus({ preventScroll: true });
  };

  const handleExtraNepaliTap = (ch: string) => {
    if (completed) return;
    const nextVal = appendNepaliWithComposition(typed, ch);
    commitTypedText(nextVal, `EXTRA_${ch}`, ch);
    inputRef.current?.focus({ preventScroll: true });
  };

  const todayKey = getTodayKeyLocal();
  const todaySessions = progress.typingHistory.filter((s) => s.dateKey === todayKey);
  const bestWpm =
    progress.typingHistory.length > 0
      ? Math.max(...progress.typingHistory.map((s) => s.wpm))
      : 0;
  const avgAccuracy =
    progress.typingHistory.length > 0
      ? Math.round(
          progress.typingHistory.reduce((acc, s) => acc + s.accuracy, 0) /
            progress.typingHistory.length
        )
      : 0;

  const isNe = lang === 'ne';
  const remainingSec = isSpeedTest ? Math.max(0, SPEED_TEST_SECONDS - elapsedSec) : elapsedSec;
  const activeFingerId: FingerId | null = nextHint?.finger.id || null;

  return (
    <div className="flex h-[calc(100vh-128px)] min-h-[520px] max-h-[calc(100vh-120px)] flex-col gap-2 overflow-hidden">
      {/* 1. COMPACT TOP BAR: Keyboard Switch + Practice Modes + Live Metrics + Quick Actions */}
      <div className="shrink-0 rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 via-white to-sky-50 px-3 py-2 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Title + Language Toggle */}
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
              <Keyboard className="h-4 w-4" />
            </div>
            <div className="inline-flex rounded-lg border border-indigo-200 bg-white p-0.5 shadow-xs">
              <button
                type="button"
                onClick={() => {
                  setTypingLang('en');
                  resetExercise(0);
                }}
                className={`rounded-md px-2.5 py-1 text-xs font-extrabold transition ${
                  typingLang === 'en'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                ABC English
              </button>
              <button
                type="button"
                onClick={() => {
                  setTypingLang('ne');
                  resetExercise(0);
                }}
                className={`rounded-md px-2.5 py-1 text-xs font-extrabold transition ${
                  typingLang === 'ne'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                नेपाली किबोर्ड
              </button>
            </div>
          </div>

          {/* Inline Live Metrics (Always Visible, Zero Extra Vertical Height) */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-white px-2.5 py-1 font-extrabold text-indigo-700">
              WPM: <span>{metrics.wpm}</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2.5 py-1 font-extrabold text-emerald-700">
              {isNe ? 'शुद्धता' : 'Acc'}: <span>{metrics.accuracy}%</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 font-extrabold text-rose-700">
              {isNe ? 'त्रुटि' : 'Err'}: <span>{metrics.mistakes}</span>
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-lg border bg-white px-2.5 py-1 font-extrabold ${
                isSpeedTest && remainingSec <= 10
                  ? 'border-rose-300 text-rose-600'
                  : 'border-slate-200 text-slate-800'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              {remainingSec}s
            </span>
          </div>

          {/* Right Quick Actions (Modals keep the main display 100% fixed!) */}
          <div className="flex items-center gap-1.5">
            {typingLang === 'ne' && (
              <button
                type="button"
                onClick={() => setShowRefChart(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-100"
              >
                <ImageIcon className="h-3.5 w-3.5" />
                {isNe ? 'चार्ट' : 'Chart'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowHistoryModal(true)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
            >
              <TrendingUp className="h-3.5 w-3.5 text-indigo-600" />
              {isNe ? `प्रगति (${bestWpm})` : `History (${bestWpm})`}
            </button>
            <button
              type="button"
              onClick={() => resetExercise()}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
            >
              <RefreshCw className="h-3 w-3" />
              {isNe ? 'रिसेट' : 'Reset'}
            </button>
            <button
              type="button"
              onClick={() => resetExercise((promptIndex + 1) % promptList.length)}
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-indigo-700"
            >
              <Sparkles className="h-3 w-3" />
              {isNe ? 'अर्को' : 'Next'}
            </button>
          </div>
        </div>

        {/* Mode Selector Pills */}
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5 border-t border-indigo-100 pt-1.5">
          <div className="flex flex-wrap gap-1">
            {(
              [
                { id: 'home_row', ne: '१. Home Row', en: '1. Home Row' },
                { id: 'alphabet', ne: '२. अक्षर र ०–९', en: '2. ABC & 0-9' },
                { id: 'words', ne: '३. शब्द/वाक्य', en: '3. Words' },
                { id: 'paragraph', ne: '४. अनुच्छेद', en: '4. Paragraphs' },
                { id: 'speed_test', ne: '५. १ मिनेट Test', en: '5. 1-Min Test' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setMode(m.id);
                  resetExercise(0);
                }}
                className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
                  mode === m.id
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {isNe ? m.ne : m.en}
              </button>
            ))}
          </div>

          <span className="text-[11px] font-bold text-slate-500">
            {isNe
              ? `अभ्यास ${(promptIndex % promptList.length) + 1}/${promptList.length} · ${typed.length}/${targetText.length}`
              : `Lesson ${(promptIndex % promptList.length) + 1}/${promptList.length} · ${typed.length}/${targetText.length}`}
          </span>
        </div>
      </div>

      {/* 2. FIXED SINGLE-DISPLAY TYPING STAGE (Text + Input + Full Keyboard together — ZERO vertical page jump!) */}
      <div className="flex flex-1 min-h-0 flex-col justify-between gap-2 rounded-2xl border-2 border-indigo-200 bg-white p-2.5 sm:p-3 shadow-sm overflow-hidden">
        {/* Top half: Fixed-height Target Text + Guidance + Single-line Input */}
        <div className="shrink-0 space-y-1.5">
          {/* Target Text Box — FIXED HEIGHT so keyboard NEVER moves up/down */}
          <div
            ref={targetBoxRef}
            onClick={() => inputRef.current?.focus({ preventScroll: true })}
            className="relative h-[68px] sm:h-[78px] overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-base sm:text-lg leading-relaxed tracking-wide select-none break-words cursor-text"
          >
            {targetText.split('').map((ch, idx) => {
              let cls = 'text-slate-400';
              if (idx < typed.length) {
                cls =
                  typed[idx] === ch
                    ? 'text-emerald-800 bg-emerald-100 rounded px-0.5'
                    : 'text-rose-800 bg-rose-200 rounded px-0.5 underline decoration-rose-600 font-bold';
              } else if (idx === typed.length) {
                cls = 'text-white bg-indigo-600 rounded px-1 py-0.5 font-extrabold shadow-xs';
              }
              return (
                <span
                  key={idx}
                  ref={idx === typed.length ? activeCharRef : undefined}
                  className={cls}
                >
                  {ch === ' ' && idx === typed.length ? '␣' : ch}
                </span>
              );
            })}
          </div>

          {/* Single-row Guidance + Feedback + Input */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-1.5 items-center">
            <div
              className={`md:col-span-5 flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 ${
                completed
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                  : nextHint
                    ? nextHint.finger.badgeClass
                    : 'bg-emerald-50 border-emerald-200 text-emerald-900'
              }`}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <Hand className="h-3.5 w-3.5 shrink-0" />
                <span className="text-[11px] sm:text-xs font-extrabold truncate">
                  {completed
                    ? isNe
                      ? `पूरा भयो! ${metrics.wpm} WPM · ${metrics.accuracy}%`
                      : `Done! ${metrics.wpm} WPM · ${metrics.accuracy}%`
                    : nextHint
                      ? isNe
                        ? nextHint.instructionNe
                        : nextHint.instructionEn
                      : ''}
                </span>
              </div>
              {!completed && nextHint && (
                <div className="flex items-center gap-1 shrink-0">
                  {nextHint.needsShift && (
                    <span className="rounded bg-indigo-700 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                      +Shift
                    </span>
                  )}
                  <span className="rounded bg-white/95 px-2 py-0.5 text-xs font-extrabold text-slate-900 border border-slate-300">
                    {nextHint.targetChar === ' ' ? 'Space' : nextHint.targetChar}
                  </span>
                </div>
              )}
              {completed && (
                <button
                  type="button"
                  onClick={() => resetExercise((promptIndex + 1) % promptList.length)}
                  className="shrink-0 rounded-md bg-emerald-600 px-2 py-0.5 text-[11px] font-extrabold text-white hover:bg-emerald-700"
                >
                  {isNe ? 'अर्को →' : 'Next →'}
                </button>
              )}
            </div>

            {/* Single-line Typing Input (Zero scroll jump) */}
            <div className="md:col-span-5">
              <input
                ref={inputRef}
                type="text"
                value={typed}
                onKeyDown={handlePhysicalKeyDown}
                onKeyUp={handlePhysicalKeyUp}
                onChange={(e) => {
                  commitTypedText(e.target.value);
                }}
                disabled={completed}
                spellCheck={false}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                placeholder={
                  typingLang === 'ne'
                    ? 'यहाँ क्लिक गरेर नेपाली टाइप गर्नुहोस् (s=क, d=म)...'
                    : 'Click here and type with keyboard or tap keys below...'
                }
                className={`w-full h-9 rounded-lg border-2 px-3 text-sm font-mono text-slate-900 focus:outline-none transition ${
                  lastFeedback?.kind === 'error'
                    ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500'
                    : 'border-slate-300 bg-white focus:border-indigo-500'
                } disabled:bg-emerald-50`}
              />
            </div>

            {/* Compact Instant Status Badge */}
            <div
              className={`md:col-span-2 flex h-9 items-center justify-center gap-1 rounded-lg border px-2 text-[11px] font-bold truncate ${
                lastFeedback?.kind === 'error'
                  ? 'border-rose-400 bg-rose-50 text-rose-800'
                  : lastFeedback?.kind === 'ok'
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 bg-slate-50 text-slate-600'
              }`}
            >
              {lastFeedback?.kind === 'error' ? (
                <>
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-600" />
                  <span className="truncate">
                    {lastFeedback.expectedChar === ' ' ? 'Space' : lastFeedback.expectedChar}
                  </span>
                </>
              ) : lastFeedback?.kind === 'ok' ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span className="truncate">{isNe ? 'सही!' : 'OK!'}</span>
                </>
              ) : (
                <span className="truncate">{isNe ? 'तयार' : 'Ready'}</span>
              )}
            </div>
          </div>
        </div>

        {/* Bottom half: FULL FIXED INTERACTIVE VISUAL KEYBOARD (Always pinned inside 1 screen) */}
        <div className="flex flex-1 min-h-0 flex-col justify-between rounded-xl border border-slate-200 bg-slate-100/90 px-2.5 py-2 overflow-hidden">
          {/* Compact Keyboard Header */}
          <div className="flex shrink-0 items-center justify-between gap-2 pb-1 border-b border-slate-200">
            <span className="text-[11px] font-extrabold text-slate-800 truncate">
              {typingLang === 'ne'
                ? isNe
                  ? 'नेपाली किबोर्ड (आधार + Shift + औँला रङ)'
                  : 'Nepali Traditional Keyboard (Base + Shift)'
                : isNe
                  ? 'अङ्ग्रेजी ABC QWERTY किबोर्ड'
                  : 'English ABC QWERTY Keyboard'}
            </span>
            <div className="flex shrink-0 items-center gap-1.5 text-[10px] font-bold">
              <span
                className={`rounded px-1.5 py-0.5 border ${
                  effectiveShift
                    ? 'bg-indigo-600 text-white border-indigo-700'
                    : 'bg-white text-slate-600 border-slate-300'
                }`}
              >
                Shift: {effectiveShift ? 'ON' : 'OFF'}
              </span>
              {typingLang === 'en' && (
                <span
                  className={`rounded px-1.5 py-0.5 border ${
                    capsLockActive
                      ? 'bg-amber-500 text-white border-amber-600'
                      : 'bg-white text-slate-600 border-slate-300'
                  }`}
                >
                  Caps: {capsLockActive ? 'ABC' : 'abc'}
                </span>
              )}
            </div>
          </div>

          {/* 5 Full Interactive Keyboard Rows — Fixed, Responsive, Zero Vertical Overflow */}
          <div className="flex-1 min-h-0 flex flex-col justify-center overflow-x-auto py-1">
            <div className="min-w-[620px] space-y-1">
              {KEYBOARD_ROWS.map((row, rIdx) => (
                <div key={rIdx} className="flex items-center justify-center gap-1">
                  {row.map((keyDef) => {
                    const fingerMeta = FINGER_GUIDES[keyDef.finger];
                    const isTargetKey = nextHint?.keyDef?.code === keyDef.code;
                    const isShiftHint =
                      Boolean(nextHint?.needsShift) &&
                      (keyDef.action === 'shift_left' || keyDef.action === 'shift_right');
                    const isPressed = pressedCode === keyDef.code;
                    const isWrongPressed = isPressed && lastFeedback?.kind === 'error';
                    const isShiftOn =
                      (keyDef.action === 'shift_left' || keyDef.action === 'shift_right') &&
                      effectiveShift;
                    const isCapsOn = keyDef.action === 'caps' && capsLockActive;

                    let primaryLabel = keyDef.enNormal;
                    let topLeftLabel = '';
                    let bottomRightLabel = '';

                    if (keyDef.action === 'space') {
                      primaryLabel =
                        typingLang === 'ne'
                          ? 'स्पेसबार (दायाँ बुढी औँला)'
                          : 'Spacebar (Right Thumb)';
                    } else if (keyDef.action) {
                      primaryLabel = keyDef.enNormal;
                    } else if (typingLang === 'ne') {
                      primaryLabel = effectiveShift ? keyDef.neShift : keyDef.neNormal;
                      topLeftLabel = effectiveShift ? keyDef.neNormal : keyDef.neShift;
                      bottomRightLabel = keyDef.physicalLabel;
                    } else {
                      const isLetter = /^[a-z]$/.test(keyDef.enNormal);
                      if (isLetter) {
                        const upper = effectiveShift !== capsLockActive;
                        primaryLabel = upper ? keyDef.enShift : keyDef.enNormal;
                        topLeftLabel = upper ? keyDef.enNormal : keyDef.enShift;
                      } else {
                        primaryLabel = effectiveShift ? keyDef.enShift : keyDef.enNormal;
                        topLeftLabel = effectiveShift ? keyDef.enNormal : keyDef.enShift;
                      }
                    }

                    let stateClass = `${fingerMeta.keyBgClass} ${fingerMeta.keyBorderClass} hover:brightness-95`;
                    if (isWrongPressed) {
                      stateClass =
                        'bg-rose-600 text-white border-rose-800 ring-2 ring-rose-300 scale-95';
                    } else if (isPressed) {
                      stateClass =
                        'bg-emerald-600 text-white border-emerald-800 ring-2 ring-emerald-300 scale-95';
                    } else if (isTargetKey) {
                      stateClass =
                        'bg-indigo-600 text-white border-indigo-800 ring-2 ring-indigo-300 shadow-sm';
                    } else if (isShiftHint || isShiftOn || isCapsOn) {
                      stateClass =
                        'bg-indigo-500 text-white border-indigo-700 ring-1 ring-indigo-200';
                    }

                    return (
                      <button
                        key={keyDef.code}
                        type="button"
                        onClick={() => handleOnScreenKeyPress(keyDef)}
                        title={`${fingerMeta.nameEn} (${fingerMeta.nameNe})`}
                        className={`relative flex flex-col items-center justify-center rounded-lg border-b-2 border px-1 transition select-none active:scale-95 ${
                          keyDef.action === 'space'
                            ? 'h-8 sm:h-9 text-[11px] font-extrabold'
                            : typingLang === 'ne'
                              ? 'h-8 sm:h-9 flex-1 min-w-[34px]'
                              : 'h-9 sm:h-10 flex-1 min-w-[34px]'
                        } ${keyDef.widthClass || ''} ${stateClass}`}
                      >
                        {topLeftLabel && !keyDef.action && (
                          <span
                            className={`absolute top-0.5 left-1 text-[8px] sm:text-[9px] leading-none font-bold ${
                              isTargetKey || isPressed ? 'text-indigo-100' : 'text-slate-600'
                            }`}
                          >
                            {topLeftLabel}
                          </span>
                        )}

                        <span
                          className={`font-extrabold leading-none ${
                            keyDef.action ? 'text-[10px] sm:text-[11px]' : 'text-xs sm:text-sm'
                          }`}
                        >
                          {primaryLabel}
                        </span>

                        {bottomRightLabel && typingLang === 'ne' && !keyDef.action && (
                          <span
                            className={`absolute bottom-0.5 right-1 text-[8px] leading-none font-mono font-bold ${
                              isTargetKey || isPressed ? 'text-amber-200' : 'text-slate-500'
                            }`}
                          >
                            {bottomRightLabel}
                          </span>
                        )}

                        {keyDef.isHomeBump && (
                          <span
                            className={`absolute bottom-0.5 h-0.5 w-3 rounded-full ${
                              isTargetKey || isPressed ? 'bg-white' : 'bg-slate-700'
                            }`}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          {/* Single-row Compact Extra Nepali Strip (only in Nepali mode, zero vertical sprawl) */}
          {typingLang === 'ne' && (
            <div className="shrink-0 flex items-center gap-1 overflow-x-auto rounded-lg border border-amber-200 bg-amber-50/90 px-2 py-1">
              <span className="shrink-0 text-[10px] font-extrabold text-amber-900 mr-1">
                {isNe ? 'स्वर/मात्रा:' : 'Extra:'}
              </span>
              {EXTRA_NEPALI_KEYS.map((item) => {
                const isTargetExtra = nextHint?.extraKey?.char === item.char;
                return (
                  <button
                    key={item.char}
                    type="button"
                    onClick={() => handleExtraNepaliTap(item.char)}
                    title={isNe ? item.hintNe : item.hintEn}
                    className={`shrink-0 rounded-md border px-2 py-0.5 text-xs font-extrabold transition active:scale-95 ${
                      isTargetExtra
                        ? 'bg-indigo-600 text-white border-indigo-800 ring-1 ring-indigo-300'
                        : 'bg-white text-slate-900 border-amber-300 hover:bg-amber-100'
                    }`}
                  >
                    {item.char}
                  </button>
                );
              })}
            </div>
          )}

          {/* Compact Single-Row Left/Right Hand Finger Bar */}
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-slate-200">
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[10px] font-extrabold text-slate-600 mr-0.5">
                ✋ {isNe ? 'बायाँ:' : 'Left:'}
              </span>
              {LEFT_HAND_FINGERS.map((fid) => {
                const meta = FINGER_GUIDES[fid];
                const active = activeFingerId === fid;
                return (
                  <span
                    key={fid}
                    className={`rounded border px-1.5 py-0.5 text-[10px] font-bold transition ${
                      active ? 'bg-indigo-600 text-white border-indigo-800' : meta.badgeClass
                    }`}
                  >
                    {isNe ? meta.shortNe : meta.shortEn}
                  </span>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[10px] font-extrabold text-slate-600 mr-0.5">
                🤚 {isNe ? 'दायाँ:' : 'Right:'}
              </span>
              {RIGHT_HAND_FINGERS.map((fid) => {
                const meta = FINGER_GUIDES[fid];
                const active = activeFingerId === fid;
                return (
                  <span
                    key={fid}
                    className={`rounded border px-1.5 py-0.5 text-[10px] font-bold transition ${
                      active ? 'bg-indigo-600 text-white border-indigo-800' : meta.badgeClass
                    }`}
                  >
                    {isNe ? meta.shortNe : meta.shortEn}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* OVERLAY MODAL: Nepali Keyboard Reference Chart (Never shifts the fixed keyboard!) */}
      {showRefChart && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setShowRefChart(false)}
        >
          <div
            className="w-full max-w-3xl rounded-2xl border border-amber-200 bg-white p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex items-center justify-between text-xs font-extrabold text-slate-800">
              <span>
                {isNe
                  ? 'नेपाली किबोर्ड औँला स्थान तथा Alt Code चार्ट'
                  : 'Nepali Traditional Keyboard Finger & Alt Code Chart'}
              </span>
              <button
                type="button"
                onClick={() => setShowRefChart(false)}
                className="rounded-lg bg-slate-100 p-1.5 text-slate-700 hover:bg-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <img
              src="./assets/aistudio/IMG_1898_1847039a.jpeg"
              alt="Nepali Traditional Keyboard Layout"
              className="mx-auto max-h-[72vh] w-auto rounded-xl border border-slate-200 object-contain"
            />
          </div>
        </div>
      )}

      {/* OVERLAY MODAL: Daily Typing Progress & History (Never adds scroll height below keyboard!) */}
      {showHistoryModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setShowHistoryModal(false)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 mb-3">
              <div className="flex items-center gap-2 font-extrabold text-slate-900 text-sm">
                <TrendingUp className="h-4 w-4 text-indigo-600" />
                {isNe ? 'दैनिक टाइपिङ प्रगति (Daily Saved Progress)' : 'Daily Typing Progress'}
              </div>
              <button
                type="button"
                onClick={() => setShowHistoryModal(false)}
                className="rounded-lg bg-slate-100 p-1.5 text-slate-700 hover:bg-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-600 mb-3">
              <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 text-indigo-700">
                <Award className="h-3.5 w-3.5" />
                {isNe ? `उत्कृष्ट WPM: ${bestWpm}` : `Best WPM: ${bestWpm}`}
              </span>
              <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-emerald-700">
                {isNe ? `औसत शुद्धता: ${avgAccuracy}%` : `Avg Accuracy: ${avgAccuracy}%`}
              </span>
              <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-700">
                {isNe
                  ? `आजको अभ्यास: ${todaySessions.length}`
                  : `Today's Sessions: ${todaySessions.length}`}
              </span>
            </div>

            {progress.typingHistory.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">
                {isNe
                  ? 'कुनै पनि अभ्यास पूरा गरेपछि तपाईंको WPM गति र शुद्धता यहाँ सुरक्षित हुनेछ।'
                  : 'Complete an exercise to record your WPM speed and accuracy history.'}
              </p>
            ) : (
              <div className="max-h-[50vh] overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-1.5 pr-3">{isNe ? 'मिति' : 'Date'}</th>
                      <th className="py-1.5 pr-3">{isNe ? 'भाषा' : 'Language'}</th>
                      <th className="py-1.5 pr-3">{isNe ? 'प्रकार' : 'Mode'}</th>
                      <th className="py-1.5 pr-3">WPM</th>
                      <th className="py-1.5 pr-3">{isNe ? 'शुद्धता' : 'Accuracy'}</th>
                      <th className="py-1.5">{isNe ? 'समय' : 'Time'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {progress.typingHistory.slice(0, 12).map((item) => (
                      <tr key={item.id} className="border-b border-slate-100 text-slate-700">
                        <td className="py-1.5 pr-3">{item.dateKey}</td>
                        <td className="py-1.5 pr-3 font-semibold">
                          {item.language === 'ne' ? 'नेपाली' : 'English'}
                        </td>
                        <td className="py-1.5 pr-3 capitalize">{item.mode}</td>
                        <td className="py-1.5 pr-3 font-bold text-indigo-700">{item.wpm}</td>
                        <td className="py-1.5 pr-3 font-bold text-emerald-700">{item.accuracy}%</td>
                        <td className="py-1.5">{item.durationSec}s</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
