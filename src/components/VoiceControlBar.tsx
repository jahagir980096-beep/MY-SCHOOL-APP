import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Gauge,
  Loader2,
  Pause,
  Play,
  SlidersHorizontal,
  Square,
  Volume1,
  Volume2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import {
  detectVoiceSupport,
  getVoiceSettings,
  getVoiceState,
  listAvailableVoices,
  pauseOrResumeSpeaking,
  speakTextHybrid,
  stopSpeaking,
  subscribeVoiceSettings,
  subscribeVoiceState,
  updateVoiceSettings,
  type VoiceMode,
  type VoicePlaybackState,
  type VoiceSettings,
} from '../lib/voiceAndAi';
import { useSchool } from '../context/SchoolContext';

const SPEED_PRESETS: Array<{ labelEn: string; labelNe: string; rate: number }> = [
  { labelEn: 'Slow', labelNe: 'बिस्तारै', rate: 0.75 },
  { labelEn: 'Normal', labelNe: 'सामान्य', rate: 1.0 },
  { labelEn: 'Fast', labelNe: 'छिटो', rate: 1.25 },
  { labelEn: '1.5x', labelNe: '१.५x', rate: 1.5 },
];

const VOICE_MODE_OPTIONS: Array<{
  mode: VoiceMode;
  labelEn: string;
  labelNe: string;
  sublabelEn: string;
  sublabelNe: string;
  activeClass: string;
}> = [
  {
    mode: 'auto',
    labelEn: 'Auto',
    labelNe: 'अटो (स्वतः)',
    sublabelEn: 'Online + Offline',
    sublabelNe: 'अनलाइन + अफलाइन',
    activeClass: 'bg-blue-700 text-white',
  },
  {
    mode: 'online_only',
    labelEn: 'Smart HD',
    labelNe: 'स्मार्ट HD',
    sublabelEn: 'Cloud + Auto Local',
    sublabelNe: 'क्लाउड + लोकल',
    activeClass: 'bg-indigo-700 text-white',
  },
  {
    mode: 'offline_only',
    labelEn: 'Offline Only',
    labelNe: 'अफलाइन मात्र',
    sublabelEn: 'Microsoft / OS',
    sublabelNe: 'माइक्रोसफ्ट / OS',
    activeClass: 'bg-emerald-700 text-white',
  },
];

interface VoiceControlBarProps {
  /** 'compact' = top header button + popover; 'inline' = inline 1-line speed preset strip + settings trigger */
  variant?: 'compact' | 'inline';
}

export const VoiceControlBar: React.FC<VoiceControlBarProps> = ({ variant = 'inline' }) => {
  const { preferredLanguage } = useSchool();
  const isNe = preferredLanguage === 'ne';
  const [settings, setSettings] = useState<VoiceSettings>(() => getVoiceSettings());
  const [voiceState, setVoiceState] = useState<VoicePlaybackState>(() => getVoiceState());
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [open, setOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const unsub1 = subscribeVoiceSettings(setSettings);
    const unsub2 = subscribeVoiceState(setVoiceState);
    void listAvailableVoices().then(setVoices);
    return () => {
      unsub1();
      unsub2();
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    void listAvailableVoices().then(setVoices);
    const handleOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const supportInfo = useMemo(() => detectVoiceSupport(voices), [voices]);

  const englishVoices = useMemo(
    () => voices.filter((v) => v.lang.toLowerCase().startsWith('en')),
    [voices]
  );

  const nepaliVoices = useMemo(
    () =>
      voices.filter(
        (v) =>
          v.lang.toLowerCase().startsWith('ne') ||
          /nepali|hemkala|sagar/i.test(v.name)
      ),
    [voices]
  );

  const isPlaybackActive = voiceState.isSpeaking || voiceState.isPaused || voiceState.isLoadingAudio;
  const canPauseResume = (voiceState.isSpeaking || voiceState.isPaused) && !voiceState.isLoadingAudio;

  const handleSelectMode = (mode: VoiceMode) => {
    stopSpeaking();
    updateVoiceSettings({
      voiceMode: mode,
      preferOnlineHdNepali: mode !== 'offline_only',
    });
  };

  const modeBadgeLabel =
    settings.voiceMode === 'offline_only'
      ? isNe
        ? 'अफलाइन'
        : 'Offline'
      : settings.voiceMode === 'online_only'
        ? isNe
          ? 'स्मार्ट'
          : 'Smart'
        : isNe
          ? 'अटो'
          : 'Auto';

  const settingsPopover = open && (
    <div className="fixed inset-x-3 top-16 z-50 max-h-[82vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96 dark:border-slate-700 dark:bg-slate-900">
      <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 dark:border-slate-800">
        <div>
          <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
            <Volume2 className="h-4 w-4 text-blue-700 dark:text-blue-400" />
            {isNe ? 'आवाज सेटिङ (अनलाइन + अफलाइन)' : 'Voice Controls (Online + Offline)'}
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {isNe
              ? 'लोकल Microsoft / System आवाज र क्लाउड आवाज (EN · नेपाली · اردو)'
              : 'Local Microsoft / System Voice & Cloud Voice (EN · नेपाली · اردو)'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
          aria-label="Close voice settings"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Live Playback / Loading / Status Banner */}
      {(isPlaybackActive || voiceState.statusMessage) && (
        <div
          className={`mt-3 rounded-xl border px-3 py-2 text-[11px] ${
            voiceState.isLoadingAudio
              ? 'border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-200'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              {voiceState.isLoadingAudio ? (
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-blue-600 dark:text-blue-400" />
              ) : voiceState.engine === 'online_tts' ? (
                <Wifi className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <WifiOff className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              )}
              <span className="font-semibold truncate">
                {voiceState.statusMessage ||
                  (voiceState.isPaused
                    ? isNe
                      ? 'आवाज रोकिएको छ'
                      : 'Voice Paused'
                    : voiceState.engine === 'online_tts'
                      ? isNe
                        ? 'अनलाइन आवाज बज्दैछ'
                        : 'Playing Online Voice'
                      : isNe
                        ? 'अफलाइन लोकल आवाज बज्दैछ'
                        : 'Playing Offline Local Voice')}
              </span>
            </div>
            {isPlaybackActive && (
              <div className="flex items-center gap-1 shrink-0">
                {canPauseResume && (
                  <button
                    type="button"
                    onClick={() => pauseOrResumeSpeaking(!voiceState.isPaused)}
                    className="inline-flex items-center gap-1 rounded-md bg-white/90 px-2 py-0.5 text-[10px] font-bold text-slate-800 border border-slate-200 hover:bg-white dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700"
                  >
                    {voiceState.isPaused ? <Play className="h-2.5 w-2.5" /> : <Pause className="h-2.5 w-2.5" />}
                    {voiceState.isPaused ? (isNe ? 'सुचारु' : 'Resume') : isNe ? 'रोक्नुहोस्' : 'Pause'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={stopSpeaking}
                  className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-rose-700"
                >
                  <Square className="h-2.5 w-2.5" />
                  {isNe ? 'बन्द' : 'Stop'}
                </button>
              </div>
            )}
          </div>
          {voiceState.activeVoiceName && (
            <p className="mt-1 text-[10px] opacity-80 truncate">
              {isNe ? 'सक्रिय आवाज:' : 'Active Voice:'} {voiceState.activeVoiceName}
            </p>
          )}
        </div>
      )}

      {/* Voice Mode: 3-Way Selector (Auto / Smart HD / Offline Only) */}
      <div className="mt-3 space-y-1.5">
        <span className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
          {isNe ? 'आवाज मोड (अटो / अफलाइन)' : 'Voice Mode (Auto / Offline)'}
        </span>
        <div className="grid grid-cols-3 gap-1.5">
          {VOICE_MODE_OPTIONS.map((opt) => {
            const active = settings.voiceMode === opt.mode;
            return (
              <button
                key={opt.mode}
                type="button"
                onClick={() => handleSelectMode(opt.mode)}
                className={`rounded-lg py-1.5 px-1.5 text-center transition-colors ${
                  active
                    ? opt.activeClass
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <span className="block text-[11px] font-bold leading-tight">
                  {isNe ? opt.labelNe : opt.labelEn}
                </span>
                <span className={`block text-[9px] leading-tight mt-0.5 ${active ? 'opacity-90' : 'text-slate-500 dark:text-slate-400'}`}>
                  {isNe ? opt.sublabelNe : opt.sublabelEn}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Speed Presets + Fine Slider */}
      <div className="mt-3 space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            {isNe ? 'बोल्ने गति (बिस्तारै / छिटो)' : 'Speech Speed (Slow / Fast)'}
          </span>
          <span className="font-mono-num font-bold text-blue-700 dark:text-blue-400">
            {settings.rate.toFixed(2)}x
          </span>
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {SPEED_PRESETS.map((p) => {
            const active = Math.abs(settings.rate - p.rate) < 0.03;
            return (
              <button
                key={p.labelEn}
                type="button"
                onClick={() => updateVoiceSettings({ rate: p.rate })}
                className={`rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-blue-700 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {isNe ? p.labelNe : p.labelEn}
              </button>
            );
          })}
        </div>

        <input
          type="range"
          min={0.6}
          max={2.0}
          step={0.05}
          value={settings.rate}
          onChange={(e) => updateVoiceSettings({ rate: Number(e.target.value) })}
          className="w-full accent-blue-700"
          aria-label="Voice speed slider"
        />
        <div className="flex justify-between text-[10px] text-slate-400">
          <span>0.6x Slow</span>
          <span>1.0x Normal</span>
          <span>1.5x Fast</span>
          <span>2.0x Ultra</span>
        </div>

        {/* Pitch & Volume Controls */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <div>
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-slate-600 dark:text-slate-300">Pitch</span>
              <span className="font-mono-num font-bold text-slate-700 dark:text-slate-200">
                {settings.pitch.toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min={0.6}
              max={1.4}
              step={0.05}
              value={settings.pitch}
              onChange={(e) => updateVoiceSettings({ pitch: Number(e.target.value) })}
              className="mt-1 w-full accent-blue-700"
              aria-label="Voice pitch slider"
            />
          </div>
          <div>
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-slate-600 dark:text-slate-300 inline-flex items-center gap-1">
                <Volume1 className="h-3 w-3" /> Volume
              </span>
              <span className="font-mono-num font-bold text-slate-700 dark:text-slate-200">
                {Math.round(settings.volume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.2}
              max={1.0}
              step={0.05}
              value={settings.volume}
              onChange={(e) => updateVoiceSettings({ volume: Number(e.target.value) })}
              className="mt-1 w-full accent-blue-700"
              aria-label="Voice volume slider"
            />
          </div>
        </div>
      </div>

      {/* English & Nepali Voice Selectors */}
      <div className="mt-3.5 space-y-2.5 border-t border-slate-100 pt-3 dark:border-slate-800">
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            English Offline Voice (Microsoft / OS)
          </label>
          <select
            value={settings.enVoiceName}
            onChange={(e) => updateVoiceSettings({ enVoiceName: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="">Auto Best ({supportInfo.bestEnName})</option>
            {englishVoices.map((v) => (
              <option key={`${v.name}_${v.lang}`} value={v.name}>
                {v.name} ({v.lang}) — {v.localService ? 'Offline Local' : 'Online'}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            नेपाली (Nepali) Offline Voice
          </label>
          <select
            value={settings.neVoiceName}
            onChange={(e) => updateVoiceSettings({ neVoiceName: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="">Auto Best ({supportInfo.nepaliModeLabel})</option>
            {nepaliVoices.map((v) => (
              <option key={`${v.name}_${v.lang}`} value={v.name}>
                {v.name} ({v.lang}) — {v.localService ? 'Offline Local' : 'Online'}
              </option>
            ))}
          </select>
          <div className="mt-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-[10px] leading-relaxed text-slate-600 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
            <p className="font-semibold text-slate-700 dark:text-slate-200">
              {supportInfo.microsoftVoicesCount} Microsoft · {supportInfo.localVoiceCount} Offline Local · {supportInfo.totalVoiceCount} Total Voices
            </p>
            <p className="mt-0.5">{supportInfo.honestNoticeNe}</p>
            <p className="mt-0.5 text-slate-500 dark:text-slate-400">{supportInfo.honestNoticeEn}</p>
          </div>
        </div>
      </div>

      {/* Instant Voice Test Buttons */}
      <div className="mt-3.5 grid grid-cols-3 gap-1.5 border-t border-slate-100 pt-3 dark:border-slate-800">
        <button
          type="button"
          onClick={() =>
            void speakTextHybrid({
              text: 'Hello! Voice is working clearly both online and offline.',
              language: 'en',
              activeId: 'test_en',
            })
          }
          className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-2 text-xs font-semibold ${
            voiceState.isSpeaking && voiceState.activeId === 'test_en'
              ? 'border-rose-600 bg-rose-600 text-white'
              : 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
          }`}
        >
          {voiceState.isSpeaking && voiceState.activeId === 'test_en' ? (
            <Square className="h-3 w-3" />
          ) : (
            <Volume2 className="h-3.5 w-3.5" />
          )}
          EN
        </button>
        <button
          type="button"
          onClick={() =>
            void speakTextHybrid({
              text: 'नमस्ते! नेपाली आवाज अनलाइन र अफलाइन दुवैमा स्पष्ट बोल्छ।',
              language: 'ne',
              activeId: 'test_ne',
            })
          }
          className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-2 text-xs font-semibold ${
            voiceState.isSpeaking && voiceState.activeId === 'test_ne'
              ? 'border-rose-600 bg-rose-600 text-white'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
          }`}
        >
          {voiceState.isSpeaking && voiceState.activeId === 'test_ne' ? (
            <Square className="h-3 w-3" />
          ) : (
            <Volume2 className="h-3.5 w-3.5" />
          )}
          नेपाली
        </button>
        <button
          type="button"
          onClick={() =>
            void speakTextHybrid({
              text: 'السلام علیکم! اردو آواز آن لائن اور آف لائن دونوں میں کام کر رہی ہے۔',
              language: 'ur',
              romanFallback: 'Assalam-o-Alaikum! Urdu aawaaz online aur offline dono mein kaam kar rahi hai.',
              activeId: 'test_ur',
            })
          }
          className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-2 text-xs font-semibold ${
            voiceState.isSpeaking && voiceState.activeId === 'test_ur'
              ? 'border-rose-600 bg-rose-600 text-white'
              : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
          }`}
        >
          {voiceState.isSpeaking && voiceState.activeId === 'test_ur' ? (
            <Square className="h-3 w-3" />
          ) : (
            <Volume2 className="h-3.5 w-3.5" />
          )}
          اردو
        </button>
      </div>
    </div>
  );

  if (variant === 'compact') {
    return (
      <div ref={popoverRef} className="relative flex items-center gap-1">
        {canPauseResume && (
          <button
            type="button"
            onClick={() => pauseOrResumeSpeaking(!voiceState.isPaused)}
            title={voiceState.isPaused ? (isNe ? 'आवाज सुचारु' : 'Resume voice') : isNe ? 'आवाज रोक्नुहोस्' : 'Pause voice'}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-200 whitespace-nowrap"
          >
            {voiceState.isPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
            <span className="hidden sm:inline">
              {voiceState.isPaused ? (isNe ? 'सुचारु' : 'Resume') : isNe ? 'रोक्नुहोस्' : 'Pause'}
            </span>
          </button>
        )}
        {isPlaybackActive && (
          <button
            type="button"
            onClick={stopSpeaking}
            title={isNe ? 'आवाज बन्द' : 'Stop speaking'}
            className="inline-flex h-8 items-center gap-1 rounded-lg bg-rose-600 px-2 text-xs font-semibold text-white hover:bg-rose-700 whitespace-nowrap"
          >
            {voiceState.isLoadingAudio ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Square className="h-3 w-3" />
            )}
            <span className="hidden sm:inline">{isNe ? 'बन्द' : 'Stop'}</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          title={isNe ? 'आवाज गति र सेटिङ' : 'Online & Offline Voice Speed, Mode & Quality Settings'}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 whitespace-nowrap"
        >
          <Gauge className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" />
          <span className="hidden md:inline">{modeBadgeLabel}</span>
          <span className="font-mono-num text-blue-700 dark:text-blue-400">
            {settings.rate.toFixed(2).replace(/\.00$/, '.0')}x
          </span>
        </button>
        {settingsPopover}
      </div>
    );
  }

  return (
    <div
      ref={popoverRef}
      className="relative flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800/60"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-200 mr-1">
          <Volume2 className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" />
          {isNe ? `आवाज (${modeBadgeLabel}):` : `Voice (${modeBadgeLabel}):`}
        </span>
        {SPEED_PRESETS.map((p) => {
          const active = Math.abs(settings.rate - p.rate) < 0.03;
          return (
            <button
              key={p.labelEn}
              type="button"
              onClick={() => updateVoiceSettings({ rate: p.rate })}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                active
                  ? 'bg-blue-700 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-blue-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200'
              }`}
            >
              {isNe ? p.labelNe : p.labelEn}
            </button>
          );
        })}
        <span className="ml-1 font-mono-num text-xs font-bold text-blue-700 dark:text-blue-400">
          {settings.rate.toFixed(2)}x
        </span>
      </div>

      <div className="flex items-center gap-1.5">
        {canPauseResume && (
          <button
            type="button"
            onClick={() => pauseOrResumeSpeaking(!voiceState.isPaused)}
            className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-200"
          >
            {voiceState.isPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
            {voiceState.isPaused ? (isNe ? 'सुचारु' : 'Resume') : isNe ? 'रोक्नुहोस्' : 'Pause'}
          </button>
        )}
        {isPlaybackActive && (
          <button
            type="button"
            onClick={stopSpeaking}
            className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700"
          >
            {voiceState.isLoadingAudio ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Square className="h-3 w-3" />
            )}
            {isNe ? 'बन्द' : 'Stop'}
          </button>
        )}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          {isNe ? 'आवाज सेटिङ' : 'Voice Settings'}
        </button>
      </div>

      {settingsPopover}
    </div>
  );
};
