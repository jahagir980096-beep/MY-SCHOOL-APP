import React, { useEffect, useState } from 'react';
import {
  Headphones,
  Loader2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  RotateCcw,
  SkipBack,
  SkipForward,
  Square,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  QURAN_RECITERS,
  cycleQuranRepeatMode,
  formatQuranTime,
  getQuranPlaybackState,
  getReciterById,
  pauseQuranAudio,
  resumeQuranAudio,
  seekQuranAudio,
  setQuranAudioReciter,
  setQuranAudioVolume,
  setQuranBackgroundPlay,
  setQuranTranslationVoiceLang,
  setQuranVoiceMode,
  stopQuranAudio,
  streamQuranAyah,
  subscribeQuranPlaybackState,
  toggleQuranAudioMute,
  type QuranPlaybackState,
  type QuranTranslationVoiceLang,
} from '../lib/quranAudioEngine';

interface QuranOnlineAudioBarProps {
  surahNumber: number;
  ayahNumber: number;
  surahAyahCount: number;
  surahLabel: string;
  pageVerseKeys?: string[];
  uiLang: 'ne' | 'en' | 'ur';
  onRequestPlaySurah?: () => void;
  onNavigateAyah?: (surahNumber: number, ayahNumber: number) => void;
  compact?: boolean;
}

export const QuranOnlineAudioBar: React.FC<QuranOnlineAudioBarProps> = ({
  surahNumber,
  ayahNumber,
  surahAyahCount,
  surahLabel,
  pageVerseKeys,
  uiLang,
  onRequestPlaySurah,
  onNavigateAyah,
  compact = false,
}) => {
  const [playback, setPlayback] = useState<QuranPlaybackState>(() => getQuranPlaybackState());
  const isNe = uiLang === 'ne';
  const isUr = uiLang === 'ur';

  useEffect(() => {
    return subscribeQuranPlaybackState(setPlayback);
  }, []);

  const currentPlaybackKey = `${playback.surahNumber}:${playback.ayahNumber}`;
  const isTrackOnCurrentPage =
    pageVerseKeys && pageVerseKeys.length > 0
      ? pageVerseKeys.includes(currentPlaybackKey)
      : playback.surahNumber === surahNumber;

  const isPlaying = playback.status === 'playing';
  const isLoading = playback.status === 'loading';
  const isPaused = playback.status === 'paused';
  const isError = playback.status === 'error';
  const isOffline = !playback.isOnline || playback.status === 'offline';

  // If paused on a different page, display and target the currently opened page
  const useLivePlaybackTrack =
    isPlaying || isLoading || (isPaused && isTrackOnCurrentPage);

  const activeSurah = useLivePlaybackTrack ? playback.surahNumber : surahNumber;
  const activeAyah = useLivePlaybackTrack ? playback.ayahNumber : ayahNumber;
  const activeTotalAyahs = useLivePlaybackTrack
    ? playback.surahAyahCount
    : Math.max(1, surahAyahCount);
  const activeSurahLabel = useLivePlaybackTrack ? playback.surahLabel : surahLabel;
  const isPausedHere = isPaused && isTrackOnCurrentPage;
  const isPlayingDifferentPage = (isPlaying || isLoading) && !isTrackOnCurrentPage;

  const currentReciter = getReciterById(playback.reciterId);

  const handlePlayCurrentPage = () => {
    void streamQuranAyah({
      surahNumber,
      ayahNumber,
      surahAyahCount: Math.max(1, surahAyahCount),
      surahLabel,
      continuousMode: true,
    });
  };

  const handlePlayPauseResume = () => {
    if (isPlaying || isLoading) {
      pauseQuranAudio();
      return;
    }
    if (isPausedHere) {
      void resumeQuranAudio();
      return;
    }
    handlePlayCurrentPage();
  };

  const handleFullSurahPlay = () => {
    if (onRequestPlaySurah) {
      onRequestPlaySurah();
      return;
    }
    onNavigateAyah?.(surahNumber, 1);
    void streamQuranAyah({
      surahNumber,
      ayahNumber: 1,
      surahAyahCount: Math.max(1, surahAyahCount),
      surahLabel,
      continuousMode: true,
    });
  };

  const handlePrevAyah = () => {
    const prev = Math.max(1, activeAyah - 1);
    onNavigateAyah?.(activeSurah, prev);
    void streamQuranAyah({
      surahNumber: activeSurah,
      ayahNumber: prev,
      surahAyahCount: activeTotalAyahs,
      surahLabel: activeSurahLabel,
      continuousMode: true,
    });
  };

  const handleNextAyah = () => {
    const next = Math.min(activeTotalAyahs, activeAyah + 1);
    onNavigateAyah?.(activeSurah, next);
    void streamQuranAyah({
      surahNumber: activeSurah,
      ayahNumber: next,
      surahAyahCount: activeTotalAyahs,
      surahLabel: activeSurahLabel,
      continuousMode: true,
    });
  };

  const handleRetry = () => {
    void streamQuranAyah({
      surahNumber: activeSurah,
      ayahNumber: activeAyah,
      surahAyahCount: activeTotalAyahs,
      surahLabel: activeSurahLabel,
      continuousMode: true,
    });
  };

  const repeatLabel =
    playback.repeatMode === 'ayah'
      ? isUr
        ? 'آیت دہرائیں'
        : isNe
          ? 'आयत दोहोर्याउने'
          : 'Repeat Ayah'
      : playback.repeatMode === 'surah'
        ? isUr
          ? 'سورہ دہرائیں'
          : isNe
            ? 'सूरह दोहोर्याउने'
            : 'Repeat Surah'
        : isUr
          ? 'دہرانا بند'
          : isNe
            ? 'दोहोर्याउने बन्द'
            : 'Repeat Off';

  const trLangLabel =
    playback.translationVoiceLang === 'ur'
      ? isUr
        ? 'اردو ترجمہ'
        : isNe
          ? 'उर्दू अनुवाद'
          : 'Urdu Translation'
      : playback.translationVoiceLang === 'en'
        ? isUr
          ? 'انگریزی ترجمہ'
          : isNe
            ? 'अंग्रेजी अनुवाद'
            : 'English Translation'
        : isUr
          ? 'نیپالی ترجمہ'
          : isNe
            ? 'नेपाली अनुवाद'
            : 'Nepali Translation';

  const isSpeakingTranslation = playback.playbackPhase === 'translation';

  const statusText = isOffline
    ? isUr
      ? 'انٹرنیٹ نہیں ہے · صرف آن لائن تلاوت'
      : isNe
        ? 'इन्टरनेट छैन · अनलाइन तिलावत मात्र'
        : 'Offline · Online Audio Only'
    : isLoading
      ? isUr
        ? 'آڈیو لوڈ ہو رہا ہے...'
        : isNe
          ? 'अनलाइन आवाज लोड हुँदैछ...'
          : 'Buffering stream...'
      : isPlaying && isSpeakingTranslation
        ? isUr
          ? `${trLangLabel} پڑھا جا رہا ہے...`
          : isNe
            ? `${trLangLabel} सुनाइँदैछ...`
            : `Reading ${trLangLabel}...`
        : isPlaying
          ? isUr
            ? 'آن لائن تلاوت جاری ہے'
            : isNe
              ? 'अनलाइन तिलावत चलिरहेको छ'
              : 'Streaming online'
          : isPausedHere && isSpeakingTranslation
            ? isUr
              ? `${trLangLabel} رکا ہوا`
              : isNe
                ? `${trLangLabel} रोकिएको`
                : `${trLangLabel} paused`
            : isPausedHere
              ? isUr
                ? 'رکا ہوا'
                : isNe
                  ? 'रोकिएको'
                  : 'Paused'
              : isError
                ? isUr
                  ? 'نیٹ ورک خرابی'
                  : isNe
                    ? 'नेटवर्क समस्या'
                    : 'Stream error'
                : isUr
                  ? 'صرف آن لائن · اصل قاری تلاوت'
                  : isNe
                    ? 'अनलाइन मात्र · मूल कारी तिलावत'
                    : 'Online Only · Authentic Qari';

  const progressMax = playback.duration > 0 ? playback.duration : 1;
  const progressValue = Math.min(playback.currentTime, progressMax);

  return (
    <div
      className={`border-b border-emerald-200/80 bg-gradient-to-r from-[#064E46] via-[#0A5F55] to-[#083B35] text-white dark:border-emerald-900/70 ${
        compact ? 'px-2.5 py-1.5' : 'px-3 py-2 sm:px-4'
      }`}
      role="region"
      aria-label="Online Quran Audio Player"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Track Info + Online-Only Status Badge */}
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
              isOffline
                ? 'bg-rose-500/30 text-rose-100 border border-rose-300/40'
                : 'bg-emerald-400/20 text-emerald-100 border border-emerald-300/30'
            }`}
          >
            {isOffline ? <WifiOff className="h-3 w-3" /> : <Wifi className="h-3 w-3" />}
            <span>{isOffline ? 'Offline' : 'Online'}</span>
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold leading-tight text-amber-200">
              {activeSurahLabel} ({activeSurah}:{activeAyah}/{activeTotalAyahs})
            </p>
            <p className="truncate text-[10px] text-emerald-100/90">
              {statusText} · {currentReciter.sourceLabel}
            </p>
          </div>
        </div>

        {/* Transport Controls: Prev · Play/Pause/Resume · Stop · Next · Full Surah · Repeat */}
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={handlePrevAyah}
            disabled={activeAyah <= 1 || isOffline}
            title={isNe ? 'अघिल्लो आयत' : 'Previous Ayah'}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20 disabled:opacity-35"
          >
            <SkipBack className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={handlePlayPauseResume}
            disabled={isOffline}
            title={isPlaying ? 'Pause' : isPausedHere ? 'Resume' : 'Play'}
            className="inline-flex h-8 min-w-[74px] items-center justify-center gap-1 rounded-lg bg-amber-400 px-2.5 text-xs font-extrabold text-[#063631] shadow-xs hover:bg-amber-300 disabled:opacity-45"
          >
            {isLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : isPlaying ? (
              <Pause className="h-3.5 w-3.5 fill-current" />
            ) : (
              <Play className="h-3.5 w-3.5 fill-current" />
            )}
            <span>
              {isLoading
                ? '...'
                : isPlaying
                  ? isNe
                    ? 'पज'
                    : isUr
                      ? 'روکیں'
                      : 'Pause'
                  : isPausedHere
                    ? isNe
                      ? 'जारी'
                      : isUr
                        ? 'جاری'
                        : 'Resume'
                    : isNe
                      ? 'सुन्नुहोस्'
                      : isUr
                        ? 'سنیں'
                        : 'Play'}
            </span>
          </button>

          {isPlayingDifferentPage && (
            <button
              type="button"
              onClick={handlePlayCurrentPage}
              disabled={isOffline}
              title={
                isUr
                  ? 'اس صفحے کی تلاوت شروع کریں'
                  : isNe
                    ? 'यो पेजको तिलावत सुन्नुहोस्'
                    : 'Play this open page'
              }
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-amber-300/70 bg-amber-300/20 px-2 text-[11px] font-bold text-amber-200 hover:bg-amber-300/35 disabled:opacity-45"
            >
              <Play className="h-3 w-3 fill-current" />
              <span>{isUr ? 'یہ صفحہ' : isNe ? 'यो पेज' : 'This Page'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => stopQuranAudio(true)}
            disabled={playback.status === 'idle' || playback.status === 'offline'}
            title={isNe ? 'बन्द गर्नुहोस्' : 'Stop'}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-rose-500/40 disabled:opacity-35"
          >
            <Square className="h-3 w-3 fill-current" />
          </button>

          <button
            type="button"
            onClick={handleNextAyah}
            disabled={activeAyah >= activeTotalAyahs || isOffline}
            title={isNe ? 'अर्को आयत' : 'Next Ayah'}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20 disabled:opacity-35"
          >
            <SkipForward className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setQuranBackgroundPlay(!playback.backgroundPlay)}
            title={
              playback.backgroundPlay
                ? isNe
                  ? 'ब्याकग्राउन्ड प्ले बन्द गर्नुहोस्'
                  : 'Turn off Background Play'
                : isNe
                  ? 'ब्याकग्राउन्डमा सुन्नुहोस् (माथि प्लेयर देखिनेछ)'
                  : 'Play in Background (shows top bar)'
            }
            className={`inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[11px] font-bold transition ${
              playback.backgroundPlay
                ? 'bg-amber-300 text-[#063631] shadow-xs'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Headphones className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">
              {isUr ? 'بیک گراؤنڈ' : isNe ? 'ब्याकग्राउन्ड' : 'Background'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => cycleQuranRepeatMode()}
            title={repeatLabel}
            className={`inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[11px] font-bold transition ${
              playback.repeatMode !== 'off'
                ? 'bg-emerald-300 text-[#063631]'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            {playback.repeatMode === 'ayah' ? (
              <Repeat1 className="h-3.5 w-3.5" />
            ) : (
              <Repeat className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">
              {playback.repeatMode === 'ayah'
                ? isNe
                  ? 'आयत'
                  : 'Ayah'
                : playback.repeatMode === 'surah'
                  ? isNe
                    ? 'सूरह'
                    : 'Surah'
                  : isNe
                    ? 'दोहोर्याउ'
                    : 'Repeat'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleFullSurahPlay}
            disabled={isOffline}
            title={isNe ? 'पूरा सूरह चलाउनुहोस्' : 'Play Full Surah'}
            className="hidden md:inline-flex h-8 items-center gap-1 rounded-lg bg-white/12 px-2 text-[11px] font-bold text-amber-100 hover:bg-white/20 disabled:opacity-35"
          >
            <span>{isUr ? 'مکمل سورہ' : isNe ? 'पूरा सूरह' : 'Full Surah'}</span>
          </button>
        </div>

        {/* Qari Voice Selector */}
        <div className="flex items-center gap-1.5">
          <select
            value={playback.reciterId}
            onChange={(e) => setQuranAudioReciter(e.target.value)}
            aria-label="Select Qari Reciter"
            className="h-8 max-w-[180px] sm:max-w-[210px] rounded-lg border border-white/25 bg-[#053B34] px-2 text-[11px] font-semibold text-white outline-none focus:border-amber-300"
          >
            {QURAN_RECITERS.map((r) => (
              <option key={r.id} value={r.id}>
                {isUr ? r.nameAr : isNe ? r.nameNe : r.nameEn}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Progress Bar + Time + Volume Control */}
      <div className="mt-1.5 flex flex-wrap items-center gap-2 sm:gap-3">
        <div className="flex min-w-[160px] flex-1 items-center gap-2">
          <span className="font-mono-num w-9 text-right text-[10px] font-semibold text-emerald-100">
            {formatQuranTime(playback.currentTime)}
          </span>
          <input
            type="range"
            min={0}
            max={progressMax}
            step={0.1}
            value={progressValue}
            disabled={playback.duration <= 0 || isOffline}
            onChange={(e) => seekQuranAudio(Number(e.target.value))}
            aria-label="Audio playback progress"
            className="h-1.5 flex-1 cursor-pointer accent-amber-400 disabled:opacity-45"
          />
          <span className="font-mono-num w-9 text-[10px] font-semibold text-emerald-100">
            {formatQuranTime(playback.duration)}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={toggleQuranAudioMute}
            aria-label={playback.muted ? 'Unmute' : 'Mute'}
            className="flex h-6 w-6 items-center justify-center rounded text-emerald-100 hover:bg-white/15"
          >
            {playback.muted || playback.volume === 0 ? (
              <VolumeX className="h-3.5 w-3.5" />
            ) : (
              <Volume2 className="h-3.5 w-3.5" />
            )}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={playback.muted ? 0 : playback.volume}
            onChange={(e) => setQuranAudioVolume(Number(e.target.value))}
            aria-label="Audio volume"
            className="h-1.5 w-16 sm:w-20 cursor-pointer accent-amber-400"
          />
        </div>
      </div>

      {/* 2-Option Voice Mode (Only Quran vs Quran + Translation) + Language Selector (Nepali / English / Urdu) */}
      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/12 pt-1.5">
        <div
          className="inline-flex items-center rounded-lg bg-[#04302A] p-0.5 ring-1 ring-white/15"
          role="group"
          aria-label="Quran playback mode"
        >
          <button
            type="button"
            onClick={() => setQuranVoiceMode('quran-only')}
            aria-pressed={playback.voiceMode === 'quran-only'}
            className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
              playback.voiceMode === 'quran-only'
                ? 'bg-amber-400 text-[#063631] shadow-xs'
                : 'text-emerald-100 hover:bg-white/10'
            }`}
          >
            {isUr ? 'صرف قرآن' : isNe ? 'कुरआन मात्र' : 'Only Quran'}
          </button>
          <button
            type="button"
            onClick={() => setQuranVoiceMode('quran-translation')}
            aria-pressed={playback.voiceMode === 'quran-translation'}
            className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
              playback.voiceMode === 'quran-translation'
                ? 'bg-amber-400 text-[#063631] shadow-xs'
                : 'text-emerald-100 hover:bg-white/10'
            }`}
          >
            {isUr ? 'قرآن + ترجمہ' : isNe ? 'कुरआन + अनुवाद' : 'Quran + Translation'}
          </button>
        </div>

        {playback.voiceMode === 'quran-translation' && (
          <div
            className="flex flex-wrap items-center gap-1"
            role="group"
            aria-label="Translation voice language"
          >
            <span className="mr-0.5 text-[10px] font-semibold text-emerald-100/85">
              {isUr ? 'زبان:' : isNe ? 'भाषा:' : 'Language:'}
            </span>
            {(
              [
                { id: 'ne', label: 'नेपाली' },
                { id: 'en', label: 'English' },
                { id: 'ur', label: 'اردو' },
              ] as Array<{ id: QuranTranslationVoiceLang; label: string }>
            ).map((opt) => {
              const active = playback.translationVoiceLang === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setQuranTranslationVoiceLang(opt.id)}
                  aria-pressed={active}
                  className={`rounded-md border px-2 py-0.5 text-[11px] font-bold transition ${
                    active
                      ? 'border-emerald-200 bg-emerald-300 text-[#063631] shadow-xs'
                      : 'border-white/20 bg-white/10 text-emerald-50 hover:bg-white/20'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Graceful Error / Offline Notice + Retry */}
      {(isError || isOffline) && (
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-300/40 bg-rose-950/50 px-2.5 py-1 text-[11px] text-rose-100">
          <span>
            {isOffline
              ? isUr
                ? 'قرآن آڈیو صرف انٹرنیٹ کے ساتھ چلتا ہے۔ آف لائن پلے بیک دستیاب نہیں ہے۔'
                : isNe
                  ? 'कुरआन अडियो इन्टरनेट हुँदा मात्र चल्छ। अफलाइन अडियो उपलब्ध छैन।'
                  : 'Quran audio requires an active internet connection. Offline playback is disabled.'
              : playback.errorMessage || 'Could not stream recitation from server.'}
          </span>
          {!isOffline && (
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-1 rounded bg-white/15 px-2 py-0.5 text-[11px] font-bold text-white hover:bg-white/25"
            >
              <RotateCcw className="h-3 w-3" />
              <span>{isNe ? 'फेरि प्रयास' : isUr ? 'دوبارہ کوشش' : 'Retry'}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
