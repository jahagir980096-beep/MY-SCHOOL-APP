import React, { useEffect, useState } from 'react';
import { Loader2, Pause, Play, Volume2, X } from 'lucide-react';
import {
  getReciterById,
  pauseQuranAudio,
  resumeQuranAudio,
  stopQuranAudio,
  subscribeQuranPlaybackState,
  type QuranPlaybackState,
} from '../lib/quranAudioEngine';

interface GlobalQuranHeaderPlayerProps {
  variant: 'header' | 'mobile-strip';
  isNe: boolean;
  onOpenQuran: () => void;
}

/**
 * Real, live global Quran audio Play / Pause / Stop controller.
 * Subscribes directly to the singleton HTMLAudioElement engine in quranAudioEngine.ts,
 * so playback keeps working smoothly across every screen and can be paused/resumed/stopped
 * from the top header on both desktop and mobile.
 */
export const GlobalQuranHeaderPlayer: React.FC<GlobalQuranHeaderPlayerProps> = ({
  variant,
  isNe,
  onOpenQuran,
}) => {
  const [playback, setPlayback] = useState<QuranPlaybackState | null>(null);

  useEffect(() => {
    return subscribeQuranPlaybackState((next) => {
      setPlayback(next);
    });
  }, []);

  if (!playback || !playback.backgroundPlay) return null;
  const isActive =
    playback.status === 'playing' ||
    playback.status === 'paused' ||
    playback.status === 'loading';
  if (!isActive) return null;

  const isPlaying = playback.status === 'playing';
  const isLoading = playback.status === 'loading';
  const reciter = getReciterById(playback.reciterId);
  const titleText = `${playback.surahLabel} · ${playback.ayahNumber}/${playback.surahAyahCount}`;
  const trLangLabel =
    playback.translationVoiceLang === 'ur'
      ? isNe ? 'उर्दू अनुवाद' : 'Urdu Translation'
      : playback.translationVoiceLang === 'en'
        ? isNe ? 'अंग्रेजी अनुवाद' : 'English Translation'
        : isNe ? 'नेपाली अनुवाद' : 'Nepali Translation';
  const activeSubtitle =
    playback.playbackPhase === 'translation' ? trLangLabel : reciter.nameEn;

  const handleToggle = () => {
    if (isPlaying || isLoading) {
      pauseQuranAudio();
    } else {
      void resumeQuranAudio();
    }
  };

  const handleStop = () => {
    stopQuranAudio(true);
  };

  if (variant === 'mobile-strip') {
    return (
      <div
        className="flex sm:hidden items-center justify-between gap-2 border-t border-emerald-200/70 bg-emerald-50/95 px-2.5 py-1.5 text-emerald-950 dark:border-emerald-800/60 dark:bg-emerald-950/85 dark:text-emerald-50"
        role="region"
        aria-label={isNe ? 'कुरआन अडियो नियन्त्रण' : 'Quran audio controls'}
      >
        <button
          type="button"
          onClick={onOpenQuran}
          className="flex min-w-0 flex-1 items-center gap-2 text-left"
          title={isNe ? 'कुरआन खोल्नुहोस्' : 'Open Quran'}
        >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-emerald-700 text-white dark:bg-emerald-500 dark:text-emerald-950">
            <Volume2 className="h-3.5 w-3.5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[11px] font-bold leading-tight">
              {titleText}
            </span>
            <span className="block truncate text-[10px] text-emerald-700 dark:text-emerald-300">
              {isLoading
                ? isNe ? 'लोड हुँदैछ...' : 'Loading...'
                : isPlaying
                  ? activeSubtitle
                  : isNe ? 'रोकिएको छ (Paused)' : 'Paused'}
            </span>
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={handleToggle}
            aria-label={
              isPlaying || isLoading
                ? isNe ? 'कुरआन पज गर्नुहोस्' : 'Pause Quran audio'
                : isNe ? 'कुरआन प्ले गर्नुहोस्' : 'Play Quran audio'
            }
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-700 text-white shadow-xs transition hover:bg-emerald-800 active:scale-95 dark:bg-emerald-400 dark:text-emerald-950"
          >
            {isLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : isPlaying ? (
              <Pause className="h-3.5 w-3.5" />
            ) : (
              <Play className="h-3.5 w-3.5 translate-x-[0.5px]" />
            )}
          </button>
          <button
            type="button"
            onClick={handleStop}
            aria-label={isNe ? 'कुरआन बन्द गर्नुहोस्' : 'Stop Quran audio'}
            title={isNe ? 'बन्द गर्नुहोस्' : 'Stop'}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-emerald-300/80 bg-white text-emerald-800 transition hover:bg-rose-50 hover:text-rose-700 hover:border-rose-300 dark:border-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="hidden sm:flex h-9 items-center justify-between gap-3 border-t border-emerald-200/75 bg-emerald-50/95 px-4 text-emerald-950 dark:border-emerald-800/60 dark:bg-emerald-950/90 dark:text-emerald-50"
      role="region"
      aria-label={isNe ? 'कुरआन अडियो नियन्त्रण' : 'Quran audio controls'}
    >
      <button
        type="button"
        onClick={onOpenQuran}
        title={isNe ? 'कुरआन पृष्ठ खोल्नुहोस्' : 'Open Quran page'}
        className="flex min-w-0 flex-1 items-center gap-2 text-left hover:opacity-90"
      >
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-emerald-700 text-white dark:bg-emerald-500 dark:text-emerald-950">
          <Volume2 className={`h-3.5 w-3.5 ${isPlaying ? 'animate-pulse' : ''}`} />
        </span>
        <span className="truncate text-xs font-bold">{titleText}</span>
        <span className="truncate rounded-md bg-emerald-200/70 px-2 py-0.5 text-[10px] font-semibold text-emerald-900 dark:bg-emerald-900/70 dark:text-emerald-200">
          {isLoading
            ? isNe
              ? 'लोड हुँदैछ...'
              : 'Loading...'
            : isPlaying
              ? activeSubtitle
              : isNe
                ? 'रोकिएको छ (Paused)'
                : 'Paused'}
        </span>
      </button>

      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={handleToggle}
          aria-label={
            isPlaying || isLoading
              ? isNe
                ? 'कुरआन पज गर्नुहोस्'
                : 'Pause Quran audio'
              : isNe
                ? 'कुरआन प्ले गर्नुहोस्'
                : 'Play Quran audio'
          }
          title={
            isPlaying || isLoading
              ? isNe
                ? 'पज (Pause)'
                : 'Pause'
              : isNe
                ? 'प्ले (Play)'
                : 'Play'
          }
          className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-emerald-700 px-2.5 text-[11px] font-bold text-white shadow-xs transition hover:bg-emerald-800 active:scale-95 dark:bg-emerald-400 dark:text-emerald-950"
        >
          {isLoading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : isPlaying ? (
            <Pause className="h-3.5 w-3.5" />
          ) : (
            <Play className="h-3.5 w-3.5 translate-x-[0.5px]" />
          )}
          <span>
            {isLoading
              ? '...'
              : isPlaying || isLoading
                ? isNe
                  ? 'पज'
                  : 'Pause'
                : isNe
                  ? 'प्ले'
                  : 'Play'}
          </span>
        </button>

        <button
          type="button"
          onClick={handleStop}
          aria-label={isNe ? 'कुरआन बन्द गर्नुहोस्' : 'Stop Quran audio'}
          title={isNe ? 'बन्द गर्नुहोस् (Stop)' : 'Stop'}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-emerald-300/80 bg-white text-emerald-800 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:border-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-100 dark:hover:bg-rose-950/60 dark:hover:text-rose-300"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
