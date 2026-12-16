import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Square,
  SquareStack,
  Volume2,
} from 'lucide-react';
import {
  ALIF_BA_LETTERS,
  AMMA_PARA_SURAHS,
  NOORANI_QAIDA_LESSONS,
} from '../lib/urduIslamicData';
import {
  getVoiceState,
  speakSequenceHybrid,
  stopSpeaking,
  subscribeVoiceState,
  type VoicePlaybackState,
} from '../lib/voiceAndAi';
import { VoiceControlBar } from './VoiceControlBar';

export type UrduQaidaTab = 'alif-ba' | 'noorani-qaida' | 'amma-para';

interface UrduQaidaViewProps {
  initialTab?: UrduQaidaTab;
}

export const UrduQaidaView: React.FC<UrduQaidaViewProps> = ({ initialTab = 'alif-ba' }) => {
  const [activeTab, setActiveTab] = useState<UrduQaidaTab>(initialTab);

  // Alif Ba state
  const [arabicOnly, setArabicOnly] = useState(false);
  const [letterIdx, setLetterIdx] = useState(0);

  // Noorani Qaida state
  const [lessonIdx, setLessonIdx] = useState(0);

  // Amma Para state
  const [surahIdx, setSurahIdx] = useState(0);
  const [ayatMode, setAyatMode] = useState<'single' | 'full'>('single');
  const [ayatIdx, setAyatIdx] = useState(0);
  const [translationLang, setTranslationLang] = useState<'ur' | 'en' | 'ne' | 'all'>('all');

  // Voice state
  const [voiceState, setVoiceState] = useState<VoicePlaybackState>(() => getVoiceState());
  useEffect(() => subscribeVoiceState(setVoiceState), []);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Alif Ba filtered letters
  const visibleLetters = useMemo(
    () => (arabicOnly ? ALIF_BA_LETTERS.filter((l) => l.isArabicCore) : ALIF_BA_LETTERS),
    [arabicOnly]
  );
  const safeLetterIdx = Math.min(letterIdx, Math.max(0, visibleLetters.length - 1));
  const activeLetter = visibleLetters[safeLetterIdx] || visibleLetters[0];

  // Active Noorani Qaida Lesson
  const safeLessonIdx = Math.min(lessonIdx, NOORANI_QAIDA_LESSONS.length - 1);
  const activeLesson = NOORANI_QAIDA_LESSONS[safeLessonIdx];

  // Active Amma Para Surah & Ayat
  const safeSurahIdx = Math.min(surahIdx, AMMA_PARA_SURAHS.length - 1);
  const activeSurah = AMMA_PARA_SURAHS[safeSurahIdx];
  const safeAyatIdx = Math.min(ayatIdx, Math.max(0, activeSurah.ayat.length - 1));
  const activeAyat = activeSurah.ayat[safeAyatIdx] || activeSurah.ayat[0];

  // Sequential Alif Ba reading (e.g. Alif -> Ba -> Pa -> Ta -> Tta -> Sa...)
  const alifBaSeqId = `alifba_seq_${arabicOnly ? 'ar' : 'ur'}`;
  const isAlifBaPlaying =
    (voiceState.isSpeaking || voiceState.isLoadingAudio) &&
    voiceState.sequenceId === alifBaSeqId;

  const startAlifBaSequence = (startIdx: number, includeExample = false) => {
    const items = visibleLetters.map((item) => ({
      id: `alifba_tile_${item.id}`,
      text: includeExample ? `${item.nameUr}، ${item.exampleUr}` : item.nameUr,
      language: (arabicOnly ? 'ar' : 'ur') as 'ar' | 'ur',
      romanFallback: includeExample ? `${item.nameRoman}. ${item.exampleRoman}.` : item.nameRoman,
    }));
    void speakSequenceHybrid({
      items,
      startIndex: startIdx,
      sequenceId: alifBaSeqId,
      pauseBetweenMs: includeExample ? 350 : 260,
      onItemStart: (idx) => {
        setLetterIdx(idx);
      },
    });
  };

  // Sequential Noorani Qaida reading (tile 1 -> tile 2 -> tile 3...)
  const qaidaSeqId = `qaida_seq_${activeLesson.lessonNumber}`;
  const isQaidaPlaying =
    (voiceState.isSpeaking || voiceState.isLoadingAudio) &&
    voiceState.sequenceId === qaidaSeqId;

  const startQaidaSequence = (startIdx: number) => {
    const items = activeLesson.tiles.map((tile, idx) => ({
      id: `qaida_l${activeLesson.lessonNumber}_t${idx}`,
      text: tile.arabic,
      language: 'ar' as const,
      romanFallback: tile.roman,
    }));
    void speakSequenceHybrid({
      items,
      startIndex: startIdx,
      sequenceId: qaidaSeqId,
      pauseBetweenMs: 320,
    });
  };

  // Sequential Amma Para Surah / Ayat reading (Ayat 1 -> Ayat 2 -> Ayat 3...)
  const surahSeqId = `surah_seq_${activeSurah.id}`;
  const isSurahPlaying =
    (voiceState.isSpeaking || voiceState.isLoadingAudio) &&
    voiceState.sequenceId === surahSeqId;

  const startSurahSequence = (startIdx: number) => {
    const items = activeSurah.ayat.map((a) => ({
      id: `ayat_${activeSurah.id}_${a.ayatNumber}`,
      text: a.arabic,
      language: 'ar' as const,
      romanFallback: a.roman,
    }));
    void speakSequenceHybrid({
      items,
      startIndex: startIdx,
      sequenceId: surahSeqId,
      pauseBetweenMs: 400,
      onItemStart: (idx) => {
        setAyatIdx(idx);
      },
    });
  };

  const handleListenFullSurah = () => {
    if (isSurahPlaying) {
      stopSpeaking();
    } else {
      startSurahSequence(0);
    }
  };

  return (
    <div className="flex h-[calc(100vh-104px)] min-h-[520px] flex-col gap-2 overflow-hidden">
      {/* COMPACT SINGLE-ROW TOP NAVIGATION + OFFLINE VOICE BAR */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              {
                id: 'alif-ba' as const,
                titleUr: 'ألف با',
                titleEn: `Alif Ba (${ALIF_BA_LETTERS.length})`,
              },
              {
                id: 'noorani-qaida' as const,
                titleUr: 'نورانی قاعدہ',
                titleEn: `Qaida (${NOORANI_QAIDA_LESSONS.length})`,
              },
              {
                id: 'amma-para' as const,
                titleUr: 'عمّ پارہ',
                titleEn: `Amma Para (${AMMA_PARA_SURAHS.length})`,
              },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  stopSpeaking();
                  setActiveTab(tab.id);
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
                  active
                    ? 'border-emerald-700 bg-emerald-700 text-white shadow-xs'
                    : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-emerald-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                <span dir="rtl" className="text-sm font-bold leading-none">
                  {tab.titleUr}
                </span>
                <span>· {tab.titleEn}</span>
              </button>
            );
          })}
        </div>

        <div className="shrink-0">
          <VoiceControlBar variant="inline" />
        </div>
      </div>

      {/* ===================================================================== */}
      {/* TAB 1: ALIF BA — ALL 38 URDU / 29 ARABIC LETTERS FIT IN ONE DISPLAY! */}
      {/* ===================================================================== */}
      {activeTab === 'alif-ba' && activeLetter && (
        <div className="flex flex-1 min-h-0 flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-2.5 sm:p-3 overflow-hidden dark:border-slate-800 dark:bg-slate-900">
          {/* Compact Controls Row */}
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setArabicOnly(false);
                    setLetterIdx(0);
                  }}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-bold ${
                    !arabicOnly
                      ? 'bg-white text-emerald-700 shadow-xs dark:bg-slate-900 dark:text-emerald-400'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  All Urdu ({ALIF_BA_LETTERS.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setArabicOnly(true);
                    setLetterIdx(0);
                  }}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-bold ${
                    arabicOnly
                      ? 'bg-white text-emerald-700 shadow-xs dark:bg-slate-900 dark:text-emerald-400'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Arabic Core (29)
                </button>
              </div>
              <span className="hidden xl:inline text-[11px] text-slate-500 dark:text-slate-400">
                कुनै पनि अक्षर थिच्नुहोस् — लगातार (अलिफ → बा → पा...) पढेर सुनाउनेछ।
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  if (isAlifBaPlaying) {
                    stopSpeaking();
                  } else {
                    startAlifBaSequence(0, false);
                  }
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-white transition-colors ${
                  isAlifBaPlaying
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-emerald-700 hover:bg-emerald-800'
                }`}
              >
                {isAlifBaPlaying ? <Square className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                <span>{isAlifBaPlaying ? 'Stop (रोक्नुहोस्)' : 'Play All: Alif → Ba → Ta...'}</span>
              </button>
              <button
                type="button"
                disabled={safeLetterIdx <= 0}
                onClick={() => {
                  stopSpeaking();
                  setLetterIdx((i) => Math.max(0, i - 1));
                }}
                className="inline-flex items-center gap-0.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <span className="font-mono-num text-xs font-bold text-slate-600 dark:text-slate-400 px-1">
                {safeLetterIdx + 1}/{visibleLetters.length}
              </span>
              <button
                type="button"
                disabled={safeLetterIdx >= visibleLetters.length - 1}
                onClick={() => {
                  stopSpeaking();
                  setLetterIdx((i) => Math.min(visibleLetters.length - 1, i + 1));
                }}
                className="inline-flex items-center gap-0.5 rounded-lg bg-emerald-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Compact Horizontal Focal Letter Banner (~84px height — leaves maximum space for all 38 letters!) */}
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50/50 px-3 py-2 dark:border-emerald-900/60 dark:bg-slate-800/60">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-14 w-16 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-white shadow-2xs dark:border-slate-700 dark:bg-slate-900">
                <span
                  dir="rtl"
                  className="font-display text-4xl font-bold leading-none text-emerald-700 dark:text-emerald-400"
                >
                  {activeLetter.letter}
                </span>
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span dir="rtl" className="text-lg font-bold text-slate-900 dark:text-white">
                    {activeLetter.nameUr}
                  </span>
                  <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    {activeLetter.nameRoman} ({activeLetter.sound})
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate max-w-[460px]">
                  <span className="font-semibold">Makhraj:</span> {activeLetter.makhrajNote}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="text-right">
                <p dir="rtl" className="text-xl font-bold leading-tight text-slate-900 dark:text-white">
                  {activeLetter.exampleUr}
                </p>
                <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  {activeLetter.exampleRoman} ·{' '}
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {activeLetter.exampleEn}
                  </span>{' '}
                  · <span className="text-blue-700 dark:text-blue-400">{activeLetter.exampleNe}</span>
                </p>
              </div>

              {(() => {
                const vid = `alifba_tile_${activeLetter.id}`;
                const speaking =
                  (voiceState.isSpeaking || voiceState.isLoadingAudio) &&
                  voiceState.activeId === vid;
                return (
                  <button
                    type="button"
                    onClick={() =>
                      speaking ? stopSpeaking() : startAlifBaSequence(safeLetterIdx, true)
                    }
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold whitespace-nowrap ${
                      speaking
                        ? 'bg-rose-600 text-white'
                        : 'bg-emerald-700 text-white hover:bg-emerald-800'
                    }`}
                  >
                    {speaking ? <Square className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                    <span>{speaking ? 'Stop' : 'Listen'}</span>
                  </button>
                );
              })()}
            </div>
          </div>

          {/* FULL RTL AUTO-FIT LETTER GRID: ALL 38 LETTERS FIT IN ONE SINGLE DISPLAY WITH ZERO SCROLLING! */}
          <div
            dir="rtl"
            className={`grid flex-1 min-h-0 auto-rows-fr gap-1.5 ${
              arabicOnly
                ? 'grid-cols-6 sm:grid-cols-8 lg:grid-cols-10'
                : 'grid-cols-6 sm:grid-cols-8 lg:grid-cols-10'
            }`}
          >
            {visibleLetters.map((item, idx) => {
              const selected = idx === safeLetterIdx;
              const isTileSpeaking =
                (voiceState.isSpeaking || voiceState.isLoadingAudio) &&
                voiceState.activeId === `alifba_tile_${item.id}`;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setLetterIdx(idx);
                    startAlifBaSequence(idx, false);
                  }}
                  className={`flex min-h-0 flex-col items-center justify-center rounded-xl border px-1 py-1 transition-all ${
                    isTileSpeaking
                      ? 'border-blue-600 bg-blue-600 text-white shadow-md ring-2 ring-blue-300'
                      : selected
                        ? 'border-emerald-700 bg-emerald-700 text-white shadow-xs'
                        : 'border-slate-200 bg-slate-50/70 text-slate-900 hover:border-emerald-400 hover:bg-white dark:border-slate-700 dark:bg-slate-800/50 dark:text-white'
                  }`}
                >
                  <span className="text-xl sm:text-2xl font-bold leading-none">{item.letter}</span>
                  <span
                    dir="ltr"
                    className={`mt-1 text-[9px] sm:text-[10px] font-semibold leading-none truncate max-w-full ${
                      isTileSpeaking || selected
                        ? 'text-emerald-100'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {item.nameRoman}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: NOORANI QAIDA (نورانی قاعدہ — SINGLE-DISPLAY COMPACT BOARD)    */}
      {/* ===================================================================== */}
      {activeTab === 'noorani-qaida' && activeLesson && (
        <div className="flex flex-1 min-h-0 flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-3 overflow-hidden dark:border-slate-800 dark:bg-slate-900">
          {/* Compact Lesson Strip */}
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
              {NOORANI_QAIDA_LESSONS.map((les, idx) => (
                <button
                  key={les.lessonNumber}
                  type="button"
                  onClick={() => {
                    stopSpeaking();
                    setLessonIdx(idx);
                  }}
                  className={`shrink-0 rounded-lg px-2.5 py-1 font-mono-num text-xs font-bold whitespace-nowrap transition-colors ${
                    idx === safeLessonIdx
                      ? 'bg-emerald-700 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  L.{les.lessonNumber}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => (isQaidaPlaying ? stopSpeaking() : startQaidaSequence(0))}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-bold text-white whitespace-nowrap ${
                  isQaidaPlaying ? 'bg-rose-600 hover:bg-rose-700' : 'bg-emerald-700 hover:bg-emerald-800'
                }`}
              >
                {isQaidaPlaying ? <Square className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                <span>{isQaidaPlaying ? 'Stop' : 'Play Full Lesson'}</span>
              </button>
              <button
                type="button"
                disabled={safeLessonIdx <= 0}
                onClick={() => {
                  stopSpeaking();
                  setLessonIdx((i) => Math.max(0, i - 1));
                }}
                className="inline-flex items-center gap-0.5 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <button
                type="button"
                disabled={safeLessonIdx >= NOORANI_QAIDA_LESSONS.length - 1}
                onClick={() => {
                  stopSpeaking();
                  setLessonIdx((i) => Math.min(NOORANI_QAIDA_LESSONS.length - 1, i + 1));
                }}
                className="inline-flex items-center gap-0.5 rounded-lg bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Compact Lesson Header */}
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-50/60 px-3 py-1.5 dark:bg-slate-800/50">
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-2">
                <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  {activeLesson.titleEn}
                </h2>
                <span className="text-xs font-medium text-blue-700 dark:text-blue-400">
                  · {activeLesson.titleNe}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                {activeLesson.ruleSummary}
              </p>
            </div>
            <p dir="rtl" className="shrink-0 font-display text-lg font-bold text-emerald-700 dark:text-emerald-400">
              {activeLesson.titleAr}
            </p>
          </div>

          {/* Auto-Fit Practice Tiles Board */}
          <div
            dir="rtl"
            className={`grid flex-1 min-h-0 auto-rows-fr gap-2 overflow-y-auto ${
              activeLesson.lessonNumber === 9
                ? 'grid-cols-1 md:grid-cols-2'
                : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4'
            }`}
          >
            {activeLesson.tiles.map((tile, idx) => {
              const vid = `qaida_l${activeLesson.lessonNumber}_t${idx}`;
              const speaking =
                (voiceState.isSpeaking || voiceState.isLoadingAudio) && voiceState.activeId === vid;
              return (
                <button
                  key={`${activeLesson.lessonNumber}_${idx}`}
                  type="button"
                  onClick={() => startQaidaSequence(idx)}
                  className={`flex min-h-0 flex-col items-center justify-center gap-1 rounded-xl border p-2 text-center transition-all ${
                    speaking
                      ? 'border-emerald-700 bg-emerald-700 text-white shadow-md ring-2 ring-emerald-300'
                      : 'border-slate-200 bg-slate-50/70 text-slate-900 hover:border-emerald-500 hover:bg-white dark:border-slate-700 dark:bg-slate-800/40 dark:text-white'
                  }`}
                >
                  <span
                    className={`font-bold leading-snug ${
                      activeLesson.lessonNumber === 9 ? 'text-xl' : 'text-2xl'
                    }`}
                  >
                    {tile.arabic}
                  </span>
                  <div dir="ltr" className="space-y-0.5">
                    <p
                      className={`text-[11px] font-bold ${
                        speaking ? 'text-white' : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {tile.roman}
                    </p>
                    <p
                      className={`text-[10px] leading-tight line-clamp-2 ${
                        speaking ? 'text-emerald-100' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {tile.meaning}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: AMMA PARA (عمّ پارہ — COMPACT SINGLE-DISPLAY SURAH WORKSPACE)  */}
      {/* ===================================================================== */}
      {activeTab === 'amma-para' && activeSurah && (
        <div className="flex flex-1 min-h-0 flex-col gap-2 overflow-hidden">
          {/* Compact Surah Selector Strip */}
          <div className="shrink-0 flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-1.5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-1 items-center gap-1.5 overflow-x-auto py-0.5">
              {AMMA_PARA_SURAHS.map((s, idx) => {
                const active = idx === safeSurahIdx;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      stopSpeaking();
                      setSurahIdx(idx);
                      setAyatIdx(0);
                    }}
                    className={`shrink-0 rounded-lg border px-2.5 py-1 text-left transition-colors whitespace-nowrap ${
                      active
                        ? 'border-emerald-700 bg-emerald-700 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-emerald-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <span dir="rtl" className="text-xs font-bold">
                      {s.nameUr}
                    </span>{' '}
                    <span className={`text-[10px] ${active ? 'text-emerald-100' : 'text-slate-500 dark:text-slate-400'}`}>
                      ({s.ayat.length})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Surah Single-Display Workspace */}
          <div className="flex flex-1 min-h-0 flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-3 overflow-hidden dark:border-slate-800 dark:bg-slate-900">
            {/* Compact Header + Controls */}
            <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
              <div className="min-w-0">
                <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                  #{activeSurah.surahNumber} · {activeSurah.nameEn} ({activeSurah.nameNe})
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <div className="inline-flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => setAyatMode('single')}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold ${
                      ayatMode === 'single'
                        ? 'bg-white text-emerald-700 shadow-xs dark:bg-slate-900 dark:text-emerald-400'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <SquareStack className="h-3 w-3" />
                    1-by-1
                  </button>
                  <button
                    type="button"
                    onClick={() => setAyatMode('full')}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold ${
                      ayatMode === 'full'
                        ? 'bg-white text-emerald-700 shadow-xs dark:bg-slate-900 dark:text-emerald-400'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <LayoutGrid className="h-3 w-3" />
                    Full
                  </button>
                </div>

                <div className="inline-flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'ur', label: 'اردو' },
                      { id: 'en', label: 'EN' },
                      { id: 'ne', label: 'नेपाली' },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTranslationLang(t.id)}
                      className={`rounded-md px-2 py-1 text-[11px] font-bold ${
                        translationLang === t.id
                          ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-900 dark:text-blue-400'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleListenFullSurah}
                  className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-bold text-white whitespace-nowrap ${
                    isSurahPlaying ? 'bg-rose-600' : 'bg-emerald-700 hover:bg-emerald-800'
                  }`}
                >
                  {isSurahPlaying ? <Square className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                  <span>{isSurahPlaying ? 'Stop' : 'Listen Surah'}</span>
                </button>
              </div>
            </div>

            {activeSurah.bismillah && (
              <div className="shrink-0 rounded-lg border border-emerald-200 bg-emerald-50/50 py-1 px-3 text-center dark:border-emerald-900/50 dark:bg-emerald-950/20">
                <p dir="rtl" className="text-lg font-bold text-emerald-900 dark:text-emerald-300">
                  بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ
                </p>
              </div>
            )}

            {/* 1-BY-1 AYAT MODE (Fits completely in one display) */}
            {ayatMode === 'single' && activeAyat ? (
              <div className="flex flex-1 min-h-0 flex-col gap-2 overflow-hidden">
                <div className="shrink-0 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1 overflow-x-auto py-0.5">
                    {activeSurah.ayat.map((a, idx) => (
                      <button
                        key={a.ayatNumber}
                        type="button"
                        onClick={() => {
                          stopSpeaking();
                          setAyatIdx(idx);
                        }}
                        className={`h-7 min-w-[38px] shrink-0 rounded-md px-2 font-mono-num text-[11px] font-bold ${
                          idx === safeAyatIdx
                            ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                            : 'border border-slate-200 bg-white text-slate-600 hover:border-emerald-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                        }`}
                      >
                        A.{a.ayatNumber}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={safeAyatIdx <= 0}
                      onClick={() => {
                        stopSpeaking();
                        setAyatIdx((i) => Math.max(0, i - 1));
                      }}
                      className="inline-flex h-7 items-center gap-0.5 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      Prev
                    </button>
                    <button
                      type="button"
                      disabled={safeAyatIdx >= activeSurah.ayat.length - 1}
                      onClick={() => {
                        stopSpeaking();
                        setAyatIdx((i) => Math.min(activeSurah.ayat.length - 1, i + 1));
                      }}
                      className="inline-flex h-7 items-center gap-0.5 rounded-lg bg-emerald-700 px-2.5 text-xs font-semibold text-white disabled:opacity-40"
                    >
                      Next
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-1 min-h-0 flex-col justify-center gap-3 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/40">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-num text-xs font-bold text-emerald-700 dark:text-emerald-400">
                      Ayat {activeAyat.ayatNumber} · {activeSurah.nameEn}
                    </span>
                    {(() => {
                      const vid = `ayat_${activeSurah.id}_${activeAyat.ayatNumber}`;
                      const speaking =
                        (voiceState.isSpeaking || voiceState.isLoadingAudio) &&
                        voiceState.activeId === vid;
                      return (
                        <button
                          type="button"
                          onClick={() =>
                            speaking ? stopSpeaking() : startSurahSequence(safeAyatIdx)
                          }
                          className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-bold ${
                            speaking
                              ? 'bg-rose-600 text-white'
                              : 'bg-emerald-700 text-white hover:bg-emerald-800'
                          }`}
                        >
                          {speaking ? <Square className="h-3 w-3" /> : <Volume2 className="h-3.5 w-3.5" />}
                          <span>{speaking ? 'Stop' : 'Listen & Continue'}</span>
                        </button>
                      );
                    })()}
                  </div>

                  <p
                    dir="rtl"
                    className="text-right text-2xl sm:text-3xl font-bold leading-[1.85] text-slate-900 dark:text-white"
                  >
                    {activeAyat.arabic}
                  </p>

                  <p className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs sm:text-sm font-semibold text-emerald-800 dark:border-slate-700 dark:bg-slate-900 dark:text-emerald-300">
                    {activeAyat.roman}
                  </p>

                  <div className="space-y-1.5 border-t border-slate-200 pt-2 dark:border-slate-700">
                    {(translationLang === 'all' || translationLang === 'ur') && (
                      <p dir="rtl" className="text-right text-sm sm:text-base font-medium text-slate-900 dark:text-slate-100">
                        {activeAyat.urdu}
                      </p>
                    )}
                    {(translationLang === 'all' || translationLang === 'en') && (
                      <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200">
                        {activeAyat.english}
                      </p>
                    )}
                    {(translationLang === 'all' || translationLang === 'ne') && (
                      <p className="text-xs sm:text-sm text-blue-800 dark:text-blue-300">
                        {activeAyat.nepali}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              /* FULL SURAH MODE */
              <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-1">
                {activeSurah.ayat.map((a, idx) => {
                  const vid = `ayat_${activeSurah.id}_${a.ayatNumber}`;
                  const speaking =
                    (voiceState.isSpeaking || voiceState.isLoadingAudio) &&
                    voiceState.activeId === vid;
                  return (
                    <div
                      key={a.ayatNumber}
                      className={`rounded-xl border p-3 space-y-1.5 transition-all ${
                        speaking
                          ? 'border-emerald-600 bg-emerald-50/80 ring-2 ring-emerald-200 dark:border-emerald-500 dark:bg-emerald-950/30 dark:ring-emerald-900'
                          : 'border-slate-200 bg-slate-50/60 dark:border-slate-700 dark:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-num text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                          Ayat {a.ayatNumber}
                        </span>
                        <button
                          type="button"
                          onClick={() => startSurahSequence(idx)}
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                            speaking
                              ? 'bg-rose-600 text-white'
                              : 'border border-slate-200 bg-white text-slate-700 hover:border-emerald-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                          }`}
                        >
                          {speaking ? <Square className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
                          <span>{speaking ? 'Stop' : 'Listen'}</span>
                        </button>
                      </div>
                      <p
                        dir="rtl"
                        className="text-right text-xl sm:text-2xl font-bold leading-[1.8] text-slate-900 dark:text-white"
                      >
                        {a.arabic}
                      </p>
                      <p className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                        {a.roman}
                      </p>
                      {(translationLang === 'all' || translationLang === 'ur') && (
                        <p dir="rtl" className="text-right text-sm text-slate-800 dark:text-slate-200">
                          {a.urdu}
                        </p>
                      )}
                      {(translationLang === 'all' || translationLang === 'en') && (
                        <p className="text-xs text-slate-700 dark:text-slate-300">{a.english}</p>
                      )}
                      {(translationLang === 'all' || translationLang === 'ne') && (
                        <p className="text-xs text-blue-700 dark:text-blue-400">{a.nepali}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
