import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Brain,
  CheckCircle2,
  Flame,
  Gamepad2,
  Infinity as InfinityIcon,
  Lightbulb,
  Search,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import {
  GK_CATEGORIES,
  GK_CORE_FACTS,
  TEXT_GAME_CATEGORIES,
  TOTAL_TEXT_GAMES,
  generateUnlimitedGkQuestion,
  getTextGameChallenge,
  type GkCategoryId,
  type TextGameType,
} from '../lib/unlimitedGkAndTextGames';

interface UnlimitedGkAndTextGamesViewProps {
  initialMode?: 'gk' | 'text-games' | 'gk-facts';
  onBack?: () => void;
}

export const UnlimitedGkAndTextGamesView: React.FC<UnlimitedGkAndTextGamesViewProps> = ({
  initialMode = 'gk',
  onBack,
}) => {
  const { preferredLanguage } = useSchool();
  const isNe = preferredLanguage === 'ne';

  const [mode, setMode] = useState<'gk' | 'text-games' | 'gk-facts'>(initialMode);

  // Unlimited GK Quiz State
  const [gkCategory, setGkCategory] = useState<GkCategoryId>('all');
  const [gkSeed, setGkSeed] = useState<number>(() => Math.floor(Date.now() % 100000));
  const [gkSelected, setGkSelected] = useState<number | null>(null);
  const [gkScore, setGkScore] = useState(0);
  const [gkStreak, setGkStreak] = useState(0);
  const [gkAnswered, setGkAnswered] = useState(0);

  // GK Facts Search
  const [factQuery, setFactQuery] = useState('');

  // 420+ Text Games State
  const [gameType, setGameType] = useState<TextGameType>('all');
  const [gameLevel, setGameLevel] = useState(1);
  const [gameSelected, setGameSelected] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [gameScore, setGameScore] = useState(0);
  const [gameStreak, setGameStreak] = useState(0);

  const gkQuestion = useMemo(
    () => generateUnlimitedGkQuestion(gkCategory, gkSeed),
    [gkCategory, gkSeed]
  );

  const textChallenge = useMemo(
    () => getTextGameChallenge(gameLevel, gameType),
    [gameLevel, gameType]
  );

  const filteredFacts = useMemo(() => {
    const q = factQuery.trim().toLowerCase();
    return GK_CORE_FACTS.filter((f) => {
      if (gkCategory !== 'all' && f.category !== gkCategory) return false;
      if (!q) return true;
      return `${f.qNe} ${f.qEn} ${f.answerNe} ${f.answerEn} ${f.factNe} ${f.factEn}`
        .toLowerCase()
        .includes(q);
    });
  }, [gkCategory, factQuery]);

  const handleGkOption = (idx: number) => {
    if (gkSelected !== null) return;
    setGkSelected(idx);
    setGkAnswered((n) => n + 1);
    if (idx === gkQuestion.correctIndex) {
      setGkScore((s) => s + 10);
      setGkStreak((st) => st + 1);
    } else {
      setGkStreak(0);
    }
  };

  const handleNextGk = () => {
    setGkSelected(null);
    setGkSeed((prev) => prev + 1 + Math.floor(Math.random() * 17));
  };

  const handleGameOption = (opt: string) => {
    if (gameSelected !== null) return;
    setGameSelected(opt);
    if (opt === textChallenge.answer) {
      setGameScore((s) => s + 10);
      setGameStreak((st) => st + 1);
    } else {
      setGameStreak(0);
    }
  };

  const handleNextGame = () => {
    setGameSelected(null);
    setShowHint(false);
    setGameLevel((lv) => (lv >= TOTAL_TEXT_GAMES ? 1 : lv + 1));
  };

  const handlePrevGame = () => {
    setGameSelected(null);
    setShowHint(false);
    setGameLevel((lv) => (lv <= 1 ? TOTAL_TEXT_GAMES : lv - 1));
  };

  return (
    <div className="w-full space-y-5 animate-fade-slide">
      {/* Header */}
      <div className="rounded-3xl bg-gradient-to-br from-[#005F56] via-[#0D7A6F] to-[#115E59] p-5 text-white shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-white hover:bg-white/25"
                aria-label="Back"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
            )}
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/25 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
                <InfinityIcon className="h-3.5 w-3.5" />
                <span>{isNe ? '४२०+ टेक्स्ट गेम · अनलिमिटेड सामान्य ज्ञान' : '420+ Text Games · Unlimited GK'}</span>
              </div>
              <h1 className="mt-1 font-display text-xl sm:text-2xl font-extrabold">
                {isNe ? 'टेक्स्ट गेम र अनलिमिटेड सामान्य ज्ञान' : 'Text Games & Unlimited General Knowledge'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-bold">
            <div className="flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-2">
              <Trophy className="h-4 w-4 text-amber-300" />
              <span>{mode === 'text-games' ? gameScore : gkScore} pts</span>
            </div>
            <div className="flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-2">
              <Flame className="h-4 w-4 text-orange-300" />
              <span>{mode === 'text-games' ? gameStreak : gkStreak}</span>
            </div>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setMode('gk')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition ${
              mode === 'gk'
                ? 'bg-white text-[#005F56]'
                : 'bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            <Brain className="h-4 w-4" />
            <span>{isNe ? 'अनलिमिटेड GK क्विज' : 'Unlimited GK Quiz'}</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('text-games')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition ${
              mode === 'text-games'
                ? 'bg-white text-[#005F56]'
                : 'bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            <Gamepad2 className="h-4 w-4" />
            <span>{isNe ? '४२०+ टेक्स्ट गेमहरू' : '420+ Text Games'}</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('gk-facts')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition ${
              mode === 'gk-facts'
                ? 'bg-white text-[#005F56]'
                : 'bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            <span>{isNe ? 'सामान्य ज्ञान नोट्स (टेक्स्ट)' : 'GK Text Facts'}</span>
          </button>
        </div>
      </div>

      {/* ================= MODE 1: UNLIMITED GK QUIZ ================= */}
      {mode === 'gk' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {GK_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setGkCategory(cat.id);
                  setGkSelected(null);
                  setGkSeed((s) => s + 1);
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  gkCategory === cat.id
                    ? 'bg-[#005F56] text-white dark:bg-[#7DD6C9] dark:text-[#003732]'
                    : 'border border-[#BDC9C6] bg-white text-[#3E4947] hover:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-[#DFE3E1]'
                }`}
              >
                {isNe ? cat.labelNe : cat.labelEn}
              </button>
            ))}
          </div>

          <div className="mss-glass-card rounded-3xl p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between text-xs font-semibold text-[#6F7977]">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#005F56]/10 px-3 py-1 text-[#005F56] dark:bg-[#7DD6C9]/20 dark:text-[#7DD6C9]">
                <Sparkles className="h-3.5 w-3.5" />
                {gkQuestion.category.toUpperCase()} · #{gkAnswered + 1}
              </span>
              <span>{isNe ? 'असिमित प्रश्नहरू' : 'Unlimited Mode'}</span>
            </div>

            <div className="space-y-1.5">
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#181C1B] dark:text-white leading-snug">
                {isNe ? gkQuestion.questionNe : gkQuestion.questionEn}
              </h2>
              <p className="text-xs sm:text-sm text-[#3E4947] dark:text-[#BDC9C6]">
                {isNe ? gkQuestion.questionEn : gkQuestion.questionNe}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {gkQuestion.optionsNe.map((optNe, idx) => {
                const optEn = gkQuestion.optionsEn[idx];
                const isChosen = gkSelected === idx;
                const isRight = idx === gkQuestion.correctIndex;
                let cls =
                  'border-[#BDC9C6] bg-white text-[#181C1B] hover:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-white';
                if (gkSelected !== null) {
                  if (isRight) {
                    cls = 'border-emerald-600 bg-emerald-50 text-emerald-950 dark:bg-emerald-950/60 dark:text-emerald-100';
                  } else if (isChosen) {
                    cls = 'border-rose-500 bg-rose-50 text-rose-950 dark:bg-rose-950/60 dark:text-rose-100';
                  }
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={gkSelected !== null}
                    onClick={() => handleGkOption(idx)}
                    className={`flex min-h-[52px] items-center justify-between gap-2 rounded-2xl border-2 px-4 py-3 text-left text-sm font-semibold transition ${cls}`}
                  >
                    <span>{isNe ? optNe : optEn}</span>
                    {gkSelected !== null && isRight && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />}
                    {gkSelected !== null && isChosen && !isRight && <XCircle className="h-5 w-5 shrink-0 text-rose-500" />}
                  </button>
                );
              })}
            </div>

            {gkSelected !== null && (
              <div className="rounded-2xl border border-[#005F56]/25 bg-[#005F56]/8 p-4 text-sm text-[#181C1B] dark:border-[#7DD6C9]/25 dark:bg-[#005F56]/20 dark:text-white">
                <p className="font-bold text-[#005F56] dark:text-[#7DD6C9]">
                  {gkSelected === gkQuestion.correctIndex
                    ? isNe ? '🎉 सही उत्तर! (+10 pts)' : '🎉 Correct! (+10 pts)'
                    : isNe ? '💡 सही जानकारी:' : '💡 Explanation:'}
                </p>
                <p className="mt-1">{isNe ? gkQuestion.explanationNe : gkQuestion.explanationEn}</p>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleNextGk}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#005F56] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#004E47] dark:bg-[#7DD6C9] dark:text-[#003732]"
              >
                <span>{isNe ? 'अर्को प्रश्न (Unlimited)' : 'Next Question'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODE 2: 420+ PLAYABLE TEXT GAMES ================= */}
      {mode === 'text-games' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {TEXT_GAME_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setGameType(cat.id);
                  setGameLevel(1);
                  setGameSelected(null);
                  setShowHint(false);
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  gameType === cat.id
                    ? 'bg-[#C87A14] text-white'
                    : 'border border-[#BDC9C6] bg-white text-[#3E4947] hover:border-[#C87A14] dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-[#DFE3E1]'
                }`}
              >
                {isNe ? cat.labelNe : cat.labelEn}
              </button>
            ))}
          </div>

          <div className="mss-glass-card rounded-3xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
              <span className="rounded-full bg-[#C87A14]/15 px-3 py-1 font-bold text-[#844229] dark:bg-[#F5B041]/20 dark:text-[#F5B041]">
                {isNe ? textChallenge.titleNe : textChallenge.titleEn}
              </span>
              <div className="flex items-center gap-2 text-[#3E4947] dark:text-[#BDC9C6]">
                <span>Level {gameLevel} / {TOTAL_TEXT_GAMES}</span>
                <button
                  type="button"
                  onClick={() => setShowHint((h) => !h)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#BDC9C6] bg-white px-2.5 py-1 text-xs font-semibold text-[#005F56] dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-[#7DD6C9]"
                >
                  <Lightbulb className="h-3.5 w-3.5" />
                  <span>{isNe ? 'सङ्केत' : 'Hint'}</span>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#181C1B] dark:text-white leading-snug">
                {isNe ? textChallenge.promptNe : textChallenge.promptEn}
              </h2>
              {showHint && (
                <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
                  💡 {isNe ? textChallenge.hintNe : textChallenge.hintEn}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {textChallenge.options.map((opt) => {
                const isChosen = gameSelected === opt;
                const isRight = opt === textChallenge.answer;
                let cls =
                  'border-[#BDC9C6] bg-white text-[#181C1B] hover:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-white';
                if (gameSelected !== null) {
                  if (isRight) {
                    cls = 'border-emerald-600 bg-emerald-50 text-emerald-950 dark:bg-emerald-950/60 dark:text-emerald-100';
                  } else if (isChosen) {
                    cls = 'border-rose-500 bg-rose-50 text-rose-950 dark:bg-rose-950/60 dark:text-rose-100';
                  }
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={gameSelected !== null}
                    onClick={() => handleGameOption(opt)}
                    className={`flex min-h-[52px] items-center justify-between gap-2 rounded-2xl border-2 px-4 py-3 text-left text-sm font-bold transition ${cls}`}
                  >
                    <span>{opt}</span>
                    {gameSelected !== null && isRight && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />}
                    {gameSelected !== null && isChosen && !isRight && <XCircle className="h-5 w-5 shrink-0 text-rose-500" />}
                  </button>
                );
              })}
            </div>

            {gameSelected !== null && (
              <div className="rounded-2xl border border-[#005F56]/25 bg-[#005F56]/8 p-4 text-sm text-[#181C1B] dark:border-[#7DD6C9]/25 dark:bg-[#005F56]/20 dark:text-white">
                <p className="font-bold text-[#005F56] dark:text-[#7DD6C9]">
                  {gameSelected === textChallenge.answer
                    ? isNe ? '🎉 उत्कृष्ट! (+10 pts)' : '🎉 Awesome! (+10 pts)'
                    : isNe ? '✅ सही उत्तर:' : '✅ Correct Answer:'}
                </p>
                <p className="mt-1">{isNe ? textChallenge.explanationNe : textChallenge.explanationEn}</p>
              </div>
            )}

            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={handlePrevGame}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#BDC9C6] bg-white px-4 py-2 text-xs font-bold text-[#181C1B] dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-white"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>{isNe ? 'अघिल्लो' : 'Prev'}</span>
              </button>
              <button
                type="button"
                onClick={handleNextGame}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#005F56] px-5 py-2 text-xs font-bold text-white hover:bg-[#004E47] dark:bg-[#7DD6C9] dark:text-[#003732]"
              >
                <span>{isNe ? 'अर्को गेम' : 'Next Game'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODE 3: SEARCHABLE GK TEXT FACTS ================= */}
      {mode === 'gk-facts' && (
        <div className="space-y-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6F7977]" />
            <input
              type="text"
              value={factQuery}
              onChange={(e) => setFactQuery(e.target.value)}
              placeholder={isNe ? 'सामान्य ज्ञान खोज्नुहोस्...' : 'Search GK facts...'}
              className="w-full rounded-2xl border border-[#BDC9C6] bg-white py-2.5 pl-10 pr-4 text-sm text-[#181C1B] focus:border-[#005F56] focus:outline-none dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredFacts.map((fact) => (
              <div
                key={fact.id}
                className="mss-glass-card rounded-2xl p-4 space-y-1.5"
              >
                <span className="inline-block rounded-full bg-[#005F56]/10 px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#005F56] dark:bg-[#7DD6C9]/20 dark:text-[#7DD6C9]">
                  {fact.category}
                </span>
                <h3 className="font-display text-sm sm:text-base font-bold text-[#181C1B] dark:text-white">
                  {isNe ? fact.qNe : fact.qEn}
                </h3>
                <p className="text-sm font-bold text-[#005F56] dark:text-[#7DD6C9]">
                  ✅ {isNe ? fact.answerNe : fact.answerEn}
                </p>
                <p className="text-xs text-[#3E4947] dark:text-[#BDC9C6]">
                  {isNe ? fact.factNe : fact.factEn}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
