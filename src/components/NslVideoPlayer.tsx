import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  CheckCircle2,
  ExternalLink,
  Film,
  HardDriveDownload,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Trash2,
  Upload,
  WifiOff,
} from 'lucide-react';
import type { NslLocale, NslSignItem, NslVideoReference } from '../types/nepaliSignLanguage';
import {
  loadLocalSignVideoBlob,
  removeLocalSignVideoBlob,
  saveLocalSignVideoBlob,
  tryCachePublicMp4Video,
} from '../lib/nslOfflineStore';

const PLAYBACK_RATES = [0.25, 0.5, 0.75, 1] as const;

interface NslVideoPlayerProps {
  sign: NslSignItem;
  locale: NslLocale;
  onVideoWatched?: (signId: string) => void;
  onVideoCachedChange?: (signId: string, cached: boolean) => void;
}

const LABELS = {
  ne: {
    slowSpeed: 'गति (Slow Motion)',
    repeatOn: 'दोहोर्याउनुहोस्: चालु',
    repeatOff: 'दोहोर्याउनुहोस्: बन्द',
    replay: 'फेरि हेर्नुहोस्',
    play: 'चलाउनुहोस्',
    pause: 'रोक्नुहोस्',
    mirrorOn: 'अभ्यास ऐना (Mirror) बन्द',
    mirrorOff: 'अभ्यास ऐना (Camera Mirror)',
    mirrorErr: 'क्यामेरा अनुमति उपलब्ध छैन — भिडियो हेरेर हात अभ्यास गर्नुहोस्।',
    officialSource: 'आधिकारिक स्रोत खोल्नुहोस्',
    primaryVideo: 'मुख्य भिडियो',
    altVideo: 'वैकल्पिक पाठ भिडियो',
    saveOfflineVid: 'अफलाइन भिडियो सेभ',
    savedOfflineBadge: 'अफलाइन भिडियो सेभ छ',
    importLocalVid: 'लोकल MP4/WebM जोड्नुहोस्',
    removeLocalVid: 'लोकल भिडियो हटाउनुहोस्',
    offlineVideoNotice:
      'नेट नहुँदा पनि लोकल/सेभ गरिएको भिडियो ०.२५x स्लो-मोसनमा सिधै चल्छ। आधिकारिक स्रोत बाह्य CORS रोकिएको खण्डमा अभिभावक/शिक्षकले लोकल MP4 जोड्न सक्नुहुन्छ।',
    videoError:
      'अहिले अनलाइन भिडियो लोड हुन सकेन। इन्टरनेट जाँच गर्नुहोस् वा तलको "लोकल MP4/WebM जोड्नुहोस्" प्रयोग गरी अफलाइन चलाउनुहोस्।',
  },
  hi: {
    slowSpeed: 'गति (Slow Motion)',
    repeatOn: 'दोहराएँ (Loop): चालू',
    repeatOff: 'दोहराएँ (Loop): बंद',
    replay: 'शुरू से देखें',
    play: 'चलाएँ',
    pause: 'रोकें',
    mirrorOn: 'प्रैक्टिस मिरर बंद करें',
    mirrorOff: 'प्रैक्टिस मिरर (कैमरा)',
    mirrorErr: 'कैमरा उपलब्ध नहीं है — वीडियो देखकर हाथों का अभ्यास करें।',
    officialSource: 'आधिकारिक स्रोत खोलें',
    primaryVideo: 'मुख्य वीडियो',
    altVideo: 'वैकल्पिक वीडियो',
    saveOfflineVid: 'ऑफलाइन वीडियो सेव',
    savedOfflineBadge: 'ऑफलाइन सेव उपलब्ध',
    importLocalVid: 'लोकल MP4/WebM जोड़ें',
    removeLocalVid: 'लोकल वीडियो हटाएँ',
    offlineVideoNotice:
      'बिना इंटरनेट भी सेव किया गया वीडियो 0.25x स्लो-मोशन में चलेगा। यदि ब्राउज़र बाहरी वीडियो डाउनलोड रोके, तो शिक्षक/अभिभावक लोकल MP4 जोड़ सकते हैं।',
    videoError:
      'ऑनलाइन वीडियो लोड नहीं हो सका। इंटरनेट जांचें या "लोकल MP4/WebM जोड़ें" से ऑफलाइन वीडियो चलाएँ।',
  },
  en: {
    slowSpeed: 'Speed (Slow Motion)',
    repeatOn: 'Repeat Loop: ON',
    repeatOff: 'Repeat Loop: OFF',
    replay: 'Replay',
    play: 'Play',
    pause: 'Pause',
    mirrorOn: 'Close Practice Mirror',
    mirrorOff: 'Practice Mirror (Camera)',
    mirrorErr: 'Camera permission unavailable — follow along directly with the video.',
    officialSource: 'Open Official Source',
    primaryVideo: 'Primary Video',
    altVideo: 'Alternate Video',
    saveOfflineVid: 'Save Video Offline',
    savedOfflineBadge: 'Saved Offline',
    importLocalVid: 'Attach Local MP4/WebM',
    removeLocalVid: 'Remove Offline Video',
    offlineVideoNotice:
      'Saved/local videos play offline at 0.25x–1x slow motion. If browser security blocks cross-origin MP4 caching, parents/teachers can attach a local MP4 file here.',
    videoError:
      'Could not stream online video right now. Check connection or attach a local MP4/WebM clip for offline playback.',
  },
} as const;

export const NslVideoPlayer: React.FC<NslVideoPlayerProps> = ({
  sign,
  locale,
  onVideoWatched,
  onVideoCachedChange,
}) => {
  const t = LABELS[locale];
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const ytIframeRef = useRef<HTMLIFrameElement | null>(null);
  const mirrorVideoRef = useRef<HTMLVideoElement | null>(null);
  const mirrorStreamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [useAltVideo, setUseAltVideo] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [isLooping, setIsLooping] = useState<boolean>(true);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [localBlobUrl, setLocalBlobUrl] = useState<string | null>(null);
  const [localFileName, setLocalFileName] = useState<string | null>(null);
  const [cacheNotice, setCacheNotice] = useState<string>('');
  const [cachingNow, setCachingNow] = useState(false);
  const [streamError, setStreamError] = useState(false);
  const [mirrorActive, setMirrorActive] = useState(false);
  const [mirrorError, setMirrorError] = useState(false);

  const activeSource: NslVideoReference =
    useAltVideo && sign.alternateVideo ? sign.alternateVideo : sign.video;

  const stopMirror = useCallback(() => {
    if (mirrorStreamRef.current) {
      mirrorStreamRef.current.getTracks().forEach((tr) => tr.stop());
      mirrorStreamRef.current = null;
    }
    if (mirrorVideoRef.current) {
      mirrorVideoRef.current.srcObject = null;
    }
    setMirrorActive(false);
  }, []);

  // Load any locally cached/imported offline video blob when sign changes
  useEffect(() => {
    let cancelled = false;
    let createdObjectUrl: string | null = null;

    setUseAltVideo(false);
    setStreamError(false);
    setCacheNotice('');
    setIsPlaying(false);

    (async () => {
      const rec = await loadLocalSignVideoBlob(sign.id);
      if (cancelled) return;
      if (rec?.blob) {
        createdObjectUrl = URL.createObjectURL(rec.blob);
        setLocalBlobUrl(createdObjectUrl);
        setLocalFileName(rec.fileName);
        onVideoCachedChange?.(sign.id, true);
      } else {
        setLocalBlobUrl(null);
        setLocalFileName(null);
      }
    })();

    return () => {
      cancelled = true;
      if (createdObjectUrl) {
        URL.revokeObjectURL(createdObjectUrl);
      }
    };
  }, [sign.id, onVideoCachedChange]);

  // Ensure camera is released on unmount
  useEffect(() => () => stopMirror(), [stopMirror]);

  const sendYtCommand = useCallback((func: string, args: unknown[] = []) => {
    const win = ytIframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage(
      JSON.stringify({
        event: 'command',
        func,
        args,
      }),
      'https://www.youtube-nocookie.com'
    );
  }, []);

  // Apply playbackRate to native HTML5 video OR YouTube iframe
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = playbackRate;
    }
    if (!localBlobUrl && activeSource.provider === 'youtube') {
      sendYtCommand('setPlaybackRate', [playbackRate]);
    }
  }, [playbackRate, localBlobUrl, activeSource.provider, sendYtCommand]);

  const handleToggleMirror = async () => {
    if (mirrorActive) {
      stopMirror();
      return;
    }
    setMirrorError(false);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setMirrorError(true);
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      mirrorStreamRef.current = stream;
      setMirrorActive(true);
      requestAnimationFrame(() => {
        if (mirrorVideoRef.current) {
          mirrorVideoRef.current.srcObject = stream;
          void mirrorVideoRef.current.play().catch(() => {});
        }
      });
    } catch {
      setMirrorError(true);
    }
  };

  const handlePlayPause = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      void vid.play().catch(() => setStreamError(true));
    } else {
      vid.pause();
    }
  };

  const handleReplay = () => {
    const vid = videoRef.current;
    if (vid) {
      vid.currentTime = 0;
      vid.playbackRate = playbackRate;
      void vid.play().catch(() => setStreamError(true));
      return;
    }
    if (activeSource.provider === 'youtube') {
      sendYtCommand('seekTo', [0, true]);
      sendYtCommand('playVideo', []);
    }
  };

  const handleSpeedSelect = (rate: number) => {
    setPlaybackRate(rate);
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
    }
    if (!localBlobUrl && activeSource.provider === 'youtube') {
      sendYtCommand('setPlaybackRate', [rate]);
    }
  };

  const handleCacheOfflineMp4 = async () => {
    if (activeSource.provider !== 'ole-mp4') return;
    setCachingNow(true);
    setCacheNotice('');
    const result = await tryCachePublicMp4Video(sign.id, activeSource.url);
    if (result === 'cached') {
      const rec = await loadLocalSignVideoBlob(sign.id);
      if (rec?.blob) {
        const objUrl = URL.createObjectURL(rec.blob);
        setLocalBlobUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return objUrl;
        });
        setLocalFileName(rec.fileName);
        onVideoCachedChange?.(sign.id, true);
      }
      setCacheNotice(t.savedOfflineBadge);
    } else {
      setCacheNotice(t.offlineVideoNotice);
    }
    setCachingNow(false);
  };

  const handleLocalFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await saveLocalSignVideoBlob(sign.id, file, file.name);
    const objUrl = URL.createObjectURL(file);
    setLocalBlobUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return objUrl;
    });
    setLocalFileName(file.name);
    setStreamError(false);
    setCacheNotice(t.savedOfflineBadge);
    onVideoCachedChange?.(sign.id, true);
  };

  const handleRemoveOfflineVideo = async () => {
    await removeLocalSignVideoBlob(sign.id);
    setLocalBlobUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setLocalFileName(null);
    setCacheNotice('');
    onVideoCachedChange?.(sign.id, false);
  };

  const isHtml5Video = Boolean(localBlobUrl) || activeSource.provider === 'ole-mp4';
  const html5Src = localBlobUrl || (activeSource.provider === 'ole-mp4' ? activeSource.url : '');

  const ytEmbedUrl =
    !localBlobUrl && activeSource.provider === 'youtube' && activeSource.youtubeId
      ? `https://www.youtube-nocookie.com/embed/${activeSource.youtubeId}?rel=0&modestbranding=1&enablejsapi=1&loop=${
          isLooping ? 1 : 0
        }&playlist=${activeSource.youtubeId}`
      : '';

  return (
    <div className="space-y-3">
      {/* Video Stage + Optional Live Practice Mirror */}
      <div
        className={`grid gap-3 ${
          mirrorActive ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'
        }`}
      >
        {/* Main Authentic Sign Language Video Stage */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 shadow-sm dark:border-slate-700">
          {isHtml5Video ? (
            <div className="relative aspect-video w-full bg-slate-950">
              <video
                ref={videoRef}
                key={html5Src}
                src={html5Src}
                loop={isLooping}
                playsInline
                controls
                onPlay={() => {
                  setIsPlaying(true);
                  setStreamError(false);
                  if (videoRef.current) {
                    videoRef.current.playbackRate = playbackRate;
                  }
                  onVideoWatched?.(sign.id);
                }}
                onPause={() => setIsPlaying(false)}
                onEnded={() => {
                  setIsPlaying(false);
                  onVideoWatched?.(sign.id);
                }}
                onError={() => setStreamError(true)}
                className="h-full w-full object-contain"
              />
              {streamError && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950/92 p-5 text-center text-white">
                  <WifiOff className="h-8 w-8 text-amber-400" />
                  <p className="max-w-md text-sm font-medium leading-relaxed text-slate-200">
                    {t.videoError}
                  </p>
                  <a
                    href={activeSource.sourcePageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-sky-500"
                  >
                    <ExternalLink className="h-4 w-4" />
                    {t.officialSource}
                  </a>
                </div>
              )}
            </div>
          ) : (
            <div className="relative aspect-video w-full bg-slate-950">
              <iframe
                ref={ytIframeRef}
                key={ytEmbedUrl}
                src={ytEmbedUrl}
                title={sign.title[locale]}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                onLoad={() => {
                  onVideoWatched?.(sign.id);
                  setTimeout(() => sendYtCommand('setPlaybackRate', [playbackRate]), 500);
                }}
                className="h-full w-full border-0"
              />
            </div>
          )}

          {/* Bottom Stage Caption Bar (Nepali + Hindi + English) */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-slate-900 px-4 py-2.5 text-white">
            <div className="flex min-w-0 items-center gap-3">
              <span
                className="inline-flex h-10 min-w-[44px] items-center justify-center rounded-xl bg-slate-800 px-2.5 text-xl font-extrabold text-amber-300"
                style={
                  sign.accentHex
                    ? { backgroundColor: sign.accentHex, color: '#FFFFFF' }
                    : undefined
                }
              >
                {sign.glyph}
              </span>
              <div className="min-w-0">
                <p className="truncate text-base font-bold text-white">{sign.title[locale]}</p>
                <p className="truncate text-xs text-slate-300">
                  नेपाली: {sign.title.ne} · हिंदी: {sign.title.hi} · EN: {sign.title.en}
                </p>
              </div>
            </div>
            {localBlobUrl && (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600/25 px-2.5 py-1 text-xs font-bold text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {t.savedOfflineBadge}
              </span>
            )}
          </div>
        </div>

        {/* Optional Live Camera Practice Mirror */}
        {mirrorActive && (
          <div className="relative overflow-hidden rounded-2xl border border-teal-300 bg-slate-950 dark:border-teal-700">
            <div className="relative aspect-video w-full">
              <video
                ref={mirrorVideoRef}
                muted
                playsInline
                autoPlay
                className="h-full w-full -scale-x-100 object-cover"
              />
            </div>
            <div className="flex items-center justify-between border-t border-slate-800 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-teal-300">
              <span>Practice Mirror (Mirror View)</span>
              <button
                type="button"
                onClick={stopMirror}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-bold text-white hover:bg-slate-700"
              >
                <CameraOff className="h-3.5 w-3.5" />
                {t.mirrorOn}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Tactile Kid-Friendly Playback & Slow Motion Control Deck */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Play/Pause + Replay + Loop */}
          <div className="flex flex-wrap items-center gap-2">
            {isHtml5Video && (
              <button
                type="button"
                onClick={handlePlayPause}
                className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl bg-sky-600 px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-sky-700"
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {isPlaying ? t.pause : t.play}
              </button>
            )}

            <button
              type="button"
              onClick={handleReplay}
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-bold text-slate-800 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <RotateCcw className="h-4 w-4" />
              {t.replay}
            </button>

            <button
              type="button"
              onClick={() => setIsLooping((prev) => !prev)}
              aria-pressed={isLooping}
              className={`inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-bold transition ${
                isLooping
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <Repeat className="h-4 w-4" />
              {isLooping ? t.repeatOn : t.repeatOff}
            </button>
          </div>

          {/* Slow Motion Speed Controls */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-bold text-slate-600 dark:text-slate-300">
              {t.slowSpeed}:
            </span>
            {PLAYBACK_RATES.map((rate) => {
              const active = playbackRate === rate;
              return (
                <button
                  key={rate}
                  type="button"
                  onClick={() => handleSpeedSelect(rate)}
                  aria-pressed={active}
                  className={`min-h-[44px] min-w-[54px] whitespace-nowrap rounded-xl px-3 py-2 text-sm font-extrabold transition ${
                    active
                      ? 'bg-amber-500 text-slate-950 shadow-sm'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {rate}x
                </button>
              );
            })}
          </div>
        </div>

        {/* Secondary Utility Row: Camera Mirror, Alternate Video, Offline Video Attach, Attribution */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleToggleMirror}
              className={`inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                mirrorActive
                  ? 'bg-teal-600 text-white hover:bg-teal-700'
                  : 'border border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/40 dark:text-teal-200'
              }`}
            >
              {mirrorActive ? <CameraOff className="h-4 w-4" /> : <Camera className="h-4 w-4" />}
              {mirrorActive ? t.mirrorOn : t.mirrorOff}
            </button>

            {sign.alternateVideo && (
              <button
                type="button"
                onClick={() => {
                  setStreamError(false);
                  setUseAltVideo((prev) => !prev);
                }}
                className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-800 transition hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-200"
              >
                <Film className="h-4 w-4" />
                {useAltVideo ? t.primaryVideo : t.altVideo}
              </button>
            )}

            {activeSource.provider === 'ole-mp4' && !localBlobUrl && (
              <button
                type="button"
                disabled={cachingNow}
                onClick={handleCacheOfflineMp4}
                className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 disabled:opacity-60 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
              >
                <HardDriveDownload className="h-4 w-4" />
                {t.saveOfflineVid}
              </button>
            )}

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Upload className="h-4 w-4" />
              {t.importLocalVid}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="video/mp4,video/webm,video/*"
              onChange={handleLocalFileUpload}
              className="hidden"
            />

            {localBlobUrl && (
              <button
                type="button"
                onClick={handleRemoveOfflineVideo}
                title={localFileName || ''}
                className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {t.removeLocalVid}
              </button>
            )}
          </div>

          {/* Transparent Official Source Attribution Link */}
          <a
            href={activeSource.sourcePageUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-sky-700 underline-offset-2 hover:underline dark:text-sky-300"
          >
            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            <span>
              {activeSource.sourceName} · {activeSource.license}
            </span>
          </a>
        </div>

        {(mirrorError || cacheNotice) && (
          <p className="mt-2.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
            {mirrorError ? t.mirrorErr : cacheNotice}
          </p>
        )}
      </div>
    </div>
  );
};
