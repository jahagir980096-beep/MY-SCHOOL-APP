import { answerOfflineQuestion, type OfflineTutorResponse } from './offlineEngine';
import { nepaliToPhoneticRoman, translateOfflineFromDictionary } from './offlineDictionary';
import { retrieveRelevantChunks } from './rag';
import { canReachHttpApi, resolveApiUrl } from './apiBase';
import type { Citation, StudyLanguage, TextChunk } from '../types';

export interface OnlineAiStatus {
  browserOnline: boolean;
  serverAiReady: boolean;
  checkedAt: number;
}

export interface HybridAnswerResult extends OfflineTutorResponse {
  source: 'online_ai' | 'offline';
}

export interface TranslationResult {
  translatedText: string;
  pronunciation: string;
  exampleSentence: string;
  from: StudyLanguage;
  to: StudyLanguage;
  source: 'online_ai' | 'offline';
}

// ============================================================================
// 1. AUTOMATIC ONLINE / OFFLINE AI DETECTOR
//    - Only Online Q&A and full-sentence Translation use online internet when connected.
//    - Voice Speech works 100% OFFLINE & INSTANTLY by default!
// ============================================================================

let currentStatus: OnlineAiStatus = {
  browserOnline: typeof navigator !== 'undefined' ? navigator.onLine : false,
  serverAiReady: false,
  checkedAt: 0,
};

const statusListeners = new Set<(status: OnlineAiStatus) => void>();
let statusInitialized = false;

function emitStatus() {
  for (const fn of statusListeners) {
    try {
      fn({ ...currentStatus });
    } catch {
      // ignore
    }
  }
}

export async function refreshOnlineAiStatus(): Promise<OnlineAiStatus> {
  const browserOnline = typeof navigator !== 'undefined' ? navigator.onLine : false;
  let serverAiReady = false;

  const statusUrl = resolveApiUrl('/api/ai/status');
  if (browserOnline && canReachHttpApi(statusUrl)) {
    try {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 3000);
      const res = await fetch(statusUrl, {
        method: 'GET',
        cache: 'no-store',
        signal: controller.signal,
      });
      window.clearTimeout(timeout);
      if (res.ok) {
        const data = (await res.json()) as { online?: boolean; geminiConfigured?: boolean };
        serverAiReady = Boolean(data.online && data.geminiConfigured);
      }
    } catch {
      serverAiReady = false;
    }
  }

  currentStatus = {
    browserOnline,
    serverAiReady,
    checkedAt: Date.now(),
  };
  emitStatus();
  return currentStatus;
}

export function getOnlineAiStatus(): OnlineAiStatus {
  return { ...currentStatus };
}

export function subscribeOnlineAiStatus(listener: (status: OnlineAiStatus) => void): () => void {
  statusListeners.add(listener);

  if (!statusInitialized && typeof window !== 'undefined') {
    statusInitialized = true;
    const handleNetChange = () => {
      void refreshOnlineAiStatus();
    };
    window.addEventListener('online', handleNetChange);
    window.addEventListener('offline', handleNetChange);
    void refreshOnlineAiStatus();
  }

  listener({ ...currentStatus });
  return () => {
    statusListeners.delete(listener);
  };
}

// ============================================================================
// 2. PERSISTED VOICE SETTINGS (Speed Slow/Fast + Online/Offline Voice Mode)
// ============================================================================

export type VoiceMode = 'auto' | 'online_only' | 'offline_only';
export type OnlineVoiceName = 'Kore' | 'Zephyr' | 'Puck' | 'Charon' | 'Fenrir';

export const ONLINE_VOICE_OPTIONS: Array<{
  name: OnlineVoiceName;
  labelEn: string;
  labelNe: string;
}> = [
  { name: 'Kore', labelEn: 'Kore (Clear Warm)', labelNe: 'Kore (स्पष्ट र न्यानो)' },
  { name: 'Zephyr', labelEn: 'Zephyr (Soft Bright)', labelNe: 'Zephyr (मधुर र उज्यालो)' },
  { name: 'Puck', labelEn: 'Puck (Friendly Energetic)', labelNe: 'Puck (मित्रवत र छरितो)' },
  { name: 'Charon', labelEn: 'Charon (Deep Calm)', labelNe: 'Charon (गम्भीर र शान्त)' },
  { name: 'Fenrir', labelEn: 'Fenrir (Bold Strong)', labelNe: 'Fenrir (बलियो र स्पष्ट)' },
];

export interface VoiceSettings {
  rate: number; // 0.6 to 2.0 (default 1.0 for clear natural speech)
  pitch: number; // 0.6 to 1.4 (default 1.0)
  volume: number; // 0.2 to 1.0 (default 1.0)
  enVoiceName: string; // '' = Auto Best Quality English
  neVoiceName: string; // '' = Auto Best Quality Nepali
  onlineVoiceName: OnlineVoiceName; // Studio online voice (NE/EN/UR/AR)
  voiceMode: VoiceMode; // 'auto' = Online + Offline Fallback; 'online_only' = Online TTS Only; 'offline_only' = Local OS Only
  preferOnlineHdNepali: boolean; // Online HD TTS (falls back smoothly in 'auto' mode)
}

const VOICE_SETTINGS_KEY = 'smart_school_voice_settings_v2';
const LEGACY_VOICE_SETTINGS_KEY = 'smart_school_voice_settings_v1';

const DEFAULT_VOICE_SETTINGS: VoiceSettings = {
  rate: 1.0,
  pitch: 1.0,
  volume: 1.0,
  enVoiceName: '',
  neVoiceName: '',
  onlineVoiceName: 'Kore',
  voiceMode: 'online_only',
  preferOnlineHdNepali: true,
};

function clampOnlineVoiceName(raw: unknown): OnlineVoiceName {
  if (raw === 'Zephyr' || raw === 'Puck' || raw === 'Charon' || raw === 'Fenrir') return raw;
  return 'Kore';
}

function clampVoiceMode(_raw: unknown): VoiceMode {
  return 'online_only';
}

function clampPitch(raw: unknown): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return Math.max(0.6, Math.min(1.4, Math.round(raw * 20) / 20));
  }
  return DEFAULT_VOICE_SETTINGS.pitch;
}

function clampVolume(raw: unknown): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return Math.max(0.2, Math.min(1.0, Math.round(raw * 20) / 20));
  }
  return DEFAULT_VOICE_SETTINGS.volume;
}

function loadVoiceSettings(): VoiceSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_VOICE_SETTINGS };
  try {
    const rawV2 = window.localStorage.getItem(VOICE_SETTINGS_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Partial<VoiceSettings>;
      const rate =
        typeof parsed.rate === 'number' && Number.isFinite(parsed.rate)
          ? Math.max(0.6, Math.min(2.0, Math.round(parsed.rate * 20) / 20))
          : DEFAULT_VOICE_SETTINGS.rate;
      return {
        rate,
        pitch: clampPitch(parsed.pitch),
        volume: clampVolume(parsed.volume),
        enVoiceName: typeof parsed.enVoiceName === 'string' ? parsed.enVoiceName : '',
        neVoiceName: typeof parsed.neVoiceName === 'string' ? parsed.neVoiceName : '',
        onlineVoiceName: clampOnlineVoiceName(parsed.onlineVoiceName),
        voiceMode: clampVoiceMode(parsed.voiceMode),
        preferOnlineHdNepali:
          typeof parsed.preferOnlineHdNepali === 'boolean' ? parsed.preferOnlineHdNepali : true,
      };
    }
    const rawV1 = window.localStorage.getItem(LEGACY_VOICE_SETTINGS_KEY);
    if (rawV1) {
      const parsed = JSON.parse(rawV1) as Partial<VoiceSettings>;
      const rate =
        typeof parsed.rate === 'number' && Number.isFinite(parsed.rate)
          ? Math.max(0.6, Math.min(2.0, Math.round(parsed.rate * 20) / 20))
          : DEFAULT_VOICE_SETTINGS.rate;
      return {
        ...DEFAULT_VOICE_SETTINGS,
        rate,
        voiceMode: clampVoiceMode(parsed.voiceMode),
        enVoiceName: typeof parsed.enVoiceName === 'string' ? parsed.enVoiceName : '',
        neVoiceName: typeof parsed.neVoiceName === 'string' ? parsed.neVoiceName : '',
        preferOnlineHdNepali: true,
      };
    }
    return { ...DEFAULT_VOICE_SETTINGS };
  } catch {
    return { ...DEFAULT_VOICE_SETTINGS };
  }
}

let voiceSettings: VoiceSettings = loadVoiceSettings();
const voiceSettingsListeners = new Set<(settings: VoiceSettings) => void>();

export function getVoiceSettings(): VoiceSettings {
  return { ...voiceSettings };
}

export function updateVoiceSettings(patch: Partial<VoiceSettings>): VoiceSettings {
  const nextRate =
    typeof patch.rate === 'number' && Number.isFinite(patch.rate)
      ? Math.max(0.6, Math.min(2.0, Math.round(patch.rate * 20) / 20))
      : voiceSettings.rate;
  const nextPitch =
    typeof patch.pitch === 'number' ? clampPitch(patch.pitch) : voiceSettings.pitch;
  const nextVolume =
    typeof patch.volume === 'number' ? clampVolume(patch.volume) : voiceSettings.volume;
  const nextMode =
    patch.voiceMode !== undefined ? clampVoiceMode(patch.voiceMode) : voiceSettings.voiceMode;
  const nextOnlineVoice =
    patch.onlineVoiceName !== undefined
      ? clampOnlineVoiceName(patch.onlineVoiceName)
      : voiceSettings.onlineVoiceName;

  voiceSettings = {
    ...voiceSettings,
    ...patch,
    rate: nextRate,
    pitch: nextPitch,
    volume: nextVolume,
    onlineVoiceName: nextOnlineVoice,
    voiceMode: nextMode,
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(VOICE_SETTINGS_KEY, JSON.stringify(voiceSettings));
    } catch {
      // ignore storage quota errors
    }
  }

  if (currentAudioEl) {
    try {
      currentAudioEl.playbackRate = Math.max(0.6, Math.min(2.0, voiceSettings.rate));
      currentAudioEl.volume = Math.max(0.2, Math.min(1.0, voiceSettings.volume));
    } catch {
      // ignore
    }
  }

  for (const fn of voiceSettingsListeners) {
    try {
      fn({ ...voiceSettings });
    } catch {
      // ignore
    }
  }

  return { ...voiceSettings };
}

export function subscribeVoiceSettings(listener: (settings: VoiceSettings) => void): () => void {
  voiceSettingsListeners.add(listener);
  listener({ ...voiceSettings });
  return () => {
    voiceSettingsListeners.delete(listener);
  };
}

// ============================================================================
// 3. BULLETPROOF DUAL ONLINE + OFFLINE VOICE ENGINE (EN / नेपाली / اردو / AR)
// ============================================================================

export interface VoicePlaybackState {
  isSpeaking: boolean;
  isPaused: boolean;
  isLoadingAudio: boolean;
  activeId: string | null;
  sequenceId: string | null;
  engine: 'online_tts' | 'offline_speech' | null;
  activeVoiceName: string | null;
  lastError: string | null;
  statusMessage: string | null;
}

let playbackState: VoicePlaybackState = {
  isSpeaking: false,
  isPaused: false,
  isLoadingAudio: false,
  activeId: null,
  sequenceId: null,
  engine: null,
  activeVoiceName: null,
  lastError: null,
  statusMessage: null,
};

let lastOnlineTtsError: string | null = null;

const voiceListeners = new Set<(state: VoicePlaybackState) => void>();
let currentAudioEl: HTMLAudioElement | null = null;
let currentAudioUrl: string | null = null;
let activeUtterance: SpeechSynthesisUtterance | null = null;
let speakSessionId = 0;
const ttsAudioCache = new Map<string, string>();
const ttsInflightRequests = new Map<string, Promise<string | null>>();
const CLIENT_TTS_CACHE_MAX = 120;

let cachedVoices: SpeechSynthesisVoice[] = [];
let voiceKeepAliveTimer: number | null = null;
let voiceWatchdogTimer: number | null = null;
let voiceStartDelayTimer: number | null = null;
let sequenceSyncTimer: number | null = null;

function clearVoiceTimers() {
  if (voiceKeepAliveTimer !== null) {
    window.clearInterval(voiceKeepAliveTimer);
    voiceKeepAliveTimer = null;
  }
  if (voiceWatchdogTimer !== null) {
    window.clearTimeout(voiceWatchdogTimer);
    voiceWatchdogTimer = null;
  }
  if (voiceStartDelayTimer !== null) {
    window.clearTimeout(voiceStartDelayTimer);
    voiceStartDelayTimer = null;
  }
  if (sequenceSyncTimer !== null) {
    window.clearInterval(sequenceSyncTimer);
    sequenceSyncTimer = null;
  }
}

function setVoiceState(
  next: Partial<VoicePlaybackState> &
    Pick<VoicePlaybackState, 'isSpeaking' | 'isLoadingAudio' | 'activeId' | 'sequenceId' | 'engine'>
) {
  playbackState = {
    isSpeaking: next.isSpeaking,
    isPaused: next.isPaused ?? false,
    isLoadingAudio: next.isLoadingAudio,
    activeId: next.activeId,
    sequenceId: next.sequenceId,
    engine: next.engine,
    activeVoiceName: next.activeVoiceName !== undefined ? next.activeVoiceName : playbackState.activeVoiceName,
    lastError: next.lastError !== undefined ? next.lastError : null,
    statusMessage: next.statusMessage !== undefined ? next.statusMessage : null,
  };
  for (const fn of voiceListeners) {
    try {
      fn({ ...playbackState });
    } catch {
      // ignore
    }
  }
}

export function getVoiceState(): VoicePlaybackState {
  return { ...playbackState };
}

export function subscribeVoiceState(listener: (state: VoicePlaybackState) => void): () => void {
  voiceListeners.add(listener);
  listener({ ...playbackState });
  return () => {
    voiceListeners.delete(listener);
  };
}

function cleanupHtmlAudioOnly() {
  if (currentAudioEl) {
    try {
      currentAudioEl.onended = null;
      currentAudioEl.onerror = null;
      currentAudioEl.pause();
      currentAudioEl.currentTime = 0;
    } catch {
      // ignore
    }
    currentAudioEl = null;
  }
  if (currentAudioUrl) {
    try {
      URL.revokeObjectURL(currentAudioUrl);
    } catch {
      // ignore
    }
    currentAudioUrl = null;
  }
}

export function stopSpeaking(): void {
  speakSessionId++;
  clearVoiceTimers();
  cleanupHtmlAudioOnly();
  activeUtterance = null;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      const synth = window.speechSynthesis;
      if (synth.speaking || synth.pending || synth.paused) {
        synth.cancel();
      }
    } catch {
      // ignore
    }
  }
  setVoiceState({
    isSpeaking: false,
    isPaused: false,
    isLoadingAudio: false,
    activeId: null,
    sequenceId: null,
    engine: null,
    activeVoiceName: null,
    lastError: null,
    statusMessage: null,
  });
}

export function pauseOrResumeSpeaking(pause: boolean): void {
  if (currentAudioEl) {
    try {
      if (pause) currentAudioEl.pause();
      else void currentAudioEl.play();
      setVoiceState({
        ...playbackState,
        isSpeaking: !pause,
        isPaused: pause,
      });
    } catch {
      // ignore
    }
    return;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      if (pause) window.speechSynthesis.pause();
      else window.speechSynthesis.resume();
      setVoiceState({
        ...playbackState,
        isSpeaking: !pause,
        isPaused: pause,
      });
    } catch {
      // ignore
    }
  }
}

function base64ToWavUrl(base64: string, mimeType = 'audio/wav'): string {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
}

function applyAudioQualitySettings(audio: HTMLAudioElement, rate: number, volume: number): void {
  const rawRate = Math.max(0.6, Math.min(2.0, rate));
  // Snap values within ±0.05 of 1.0 to exact native 1.0 so browsers skip WSOLA time-stretching artifacts
  const clampedRate = Math.abs(rawRate - 1.0) < 0.05 ? 1.0 : rawRate;
  const clampedVol = clampVolume(volume);
  audio.preload = 'auto';
  audio.volume = clampedVol;
  audio.playbackRate = clampedRate;
  // Preserve natural pitch so Nepali & English voices never distort at Slow/Fast speeds
  const anyAudio = audio as HTMLAudioElement & {
    preservesPitch?: boolean;
    mozPreservesPitch?: boolean;
    webkitPreservesPitch?: boolean;
  };
  if ('preservesPitch' in anyAudio) anyAudio.preservesPitch = true;
  if ('mozPreservesPitch' in anyAudio) anyAudio.mozPreservesPitch = true;
  if ('webkitPreservesPitch' in anyAudio) anyAudio.webkitPreservesPitch = true;
}

function refreshCachedVoicesSync(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  try {
    const list = window.speechSynthesis.getVoices();
    if (list && list.length > 0) {
      cachedVoices = list;
    }
  } catch {
    // ignore
  }
  return cachedVoices;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  refreshCachedVoicesSync();
  try {
    window.speechSynthesis.addEventListener?.('voiceschanged', () => {
      refreshCachedVoicesSync();
    });
  } catch {
    // ignore
  }
}

export function listAvailableVoices(): Promise<SpeechSynthesisVoice[]> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      resolve([]);
      return;
    }
    const existing = refreshCachedVoicesSync();
    if (existing.length > 0) {
      resolve(existing);
      return;
    }
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve(refreshCachedVoicesSync());
    };
    window.speechSynthesis.addEventListener?.('voiceschanged', finish, { once: true });
    window.setTimeout(finish, 300);
  });
}

function isOfflineLocalVoice(v: SpeechSynthesisVoice): boolean {
  if (v.localService === false) return false;
  if (/\bonline\b/i.test(v.name)) return false;
  return true;
}

function isEffectiveOfflineMode(): boolean {
  const settings = getVoiceSettings();
  if (settings.voiceMode === 'offline_only') return true;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
  return false;
}

/**
 * Offline Roman phonetic transliterator for Arabic / Urdu script so even without
 * an explicit romanFallback or installed Urdu/Arabic OS pack, speech NEVER goes silent.
 */
function urduArabicToPhoneticRoman(input: string): string {
  const map: Record<string, string> = {
    'ا': 'a',
    'أ': 'a',
    'إ': 'i',
    'آ': 'aa',
    'ب': 'b',
    'پ': 'p',
    'ت': 't',
    'ٹ': 't',
    'ث': 's',
    'ج': 'j',
    'چ': 'ch',
    'ح': 'h',
    'خ': 'kh',
    'د': 'd',
    'ڈ': 'd',
    'ذ': 'z',
    'ر': 'r',
    'ڑ': 'r',
    'ز': 'z',
    'ژ': 'zh',
    'س': 's',
    'ش': 'sh',
    'ص': 's',
    'ض': 'z',
    'ط': 't',
    'ظ': 'z',
    'ع': 'a',
    'غ': 'gh',
    'ف': 'f',
    'ق': 'q',
    'ک': 'k',
    'ك': 'k',
    'گ': 'g',
    'ل': 'l',
    'م': 'm',
    'ن': 'n',
    'ں': 'n',
    'و': 'o',
    'ہ': 'h',
    'ھ': 'h',
    'ه': 'h',
    'ة': 'h',
    'ء': '',
    'ی': 'i',
    'ي': 'i',
    'ے': 'e',
    'ئ': 'i',
    'ى': 'a',
    'َ': 'a',
    'ِ': 'i',
    'ُ': 'u',
    'ً': 'an',
    'ٍ': 'in',
    'ٌ': 'un',
    'ْ': '',
    'ّ': '',
    'ٰ': 'aa',
    '۔': '. ',
    '،': ', ',
    '؟': '? ',
  };
  let out = '';
  for (const ch of input) {
    if (ch in map) out += map[ch];
    else out += ch;
  }
  return out.replace(/\s+/g, ' ').trim();
}

function scoreEnglishVoice(v: SpeechSynthesisVoice, offlineOnly: boolean): number {
  const lang = v.lang.toLowerCase();
  const name = v.name.toLowerCase();
  if (!lang.startsWith('en')) return -500;

  const isLocal = isOfflineLocalVoice(v);
  if (offlineOnly && !isLocal) return -500;

  let score = 100;
  const isMicrosoft = /microsoft/i.test(name);
  const isNaturalOrNeural = /natural|neural/i.test(name);

  if (offlineOnly) {
    score += isLocal ? 500 : -500;
    // Prioritize Windows Microsoft Natural/Neural & SAPI Desktop voices offline
    if (isMicrosoft && isNaturalOrNeural) score += 110;
    else if (isMicrosoft && /aria|jenny|guy|ana|neerja|prabhat|zira|david|mark|heera|ravi/i.test(name)) score += 75;
    else if (isMicrosoft) score += 45;
  } else {
    if (isMicrosoft && isNaturalOrNeural) {
      score += 155;
    } else if (/natural|neural|google us english|google uk english|samantha|ava|aria|jenny|guy|neerja|prabhat|zira|david|rishi|heera/i.test(name)) {
      score += 125;
    } else if (isLocal) {
      score += 80;
    } else {
      score += 60;
    }
  }

  if (lang === 'en-us') score += 18;
  else if (lang === 'en-in') score += 16;
  else if (lang === 'en-gb') score += 14;
  else score += 8;

  if (/aria|jenny|guy|ana|neerja|prabhat|zira|david|mark|samantha|ava|alex|daniel|karen|rishi|veena|heera|ravi|natural|google/i.test(name)) {
    score += 35;
  } else if (/microsoft|apple|sapi/i.test(name)) {
    score += 20;
  }
  if (/espeak|festival/i.test(name)) score -= 12;
  return score;
}

function scoreNepaliVoice(
  v: SpeechSynthesisVoice,
  offlineOnly: boolean
): { score: number; tier: 'native_ne' | 'devanagari' | 'none' } {
  const lang = v.lang.toLowerCase();
  const name = v.name.toLowerCase();
  const isLocal = isOfflineLocalVoice(v);

  if (offlineOnly && !isLocal) {
    return { score: -500, tier: 'none' };
  }

  const isMicrosoft = /microsoft/i.test(name);
  const isNaturalOrNeural = /natural|neural/i.test(name);

  // Tier 1: True Native Nepali voice (prioritizing Microsoft Hemkala / Sagar Natural & local ne-NP)
  if (lang.startsWith('ne') || /nepali|hemkala|sagar/i.test(name)) {
    let score = isLocal ? 780 : 700;
    if (isMicrosoft && /hemkala|sagar/i.test(name)) score += 90;
    if (isNaturalOrNeural) score += 50;
    else if (/google|microsoft/i.test(name)) score += 30;
    return { score, tier: 'native_ne' };
  }

  // Tier 2: Devanagari script reader fallback (e.g. Marathi/Devanagari OS voices)
  if (lang.startsWith('mr') || /devanagari/i.test(name)) {
    let score = isLocal ? 560 : 520;
    if (/natural|neural|google|microsoft|apple/i.test(name)) {
      score += 30;
    }
    return { score, tier: 'devanagari' };
  }

  return { score: -500, tier: 'none' };
}

function scoreUrduArabicVoice(
  v: SpeechSynthesisVoice,
  target: 'ur' | 'ar',
  offlineOnly: boolean
): { score: number; tier: 'native' | 'none' } {
  const lang = v.lang.toLowerCase();
  const name = v.name.toLowerCase();
  const isLocal = isOfflineLocalVoice(v);

  if (offlineOnly && !isLocal) return { score: -500, tier: 'none' };

  if (target === 'ur' && (lang.startsWith('ur') || /urdu|uzma|asad|salman|gul/i.test(name))) {
    return { score: isLocal ? 750 : 680, tier: 'native' };
  }
  if (
    target === 'ar' &&
    (lang.startsWith('ar') || /arabic|maged|tarik|naayf|hoda|laila|mariam|zariyah|hamed/i.test(name))
  ) {
    return { score: isLocal ? 750 : 680, tier: 'native' };
  }
  return { score: -500, tier: 'none' };
}

export type SpeechLanguage = StudyLanguage | 'ur' | 'ar';

export interface OfflineVoiceChoice {
  voice: SpeechSynthesisVoice | null;
  mode:
    | 'native_ne'
    | 'devanagari_ne'
    | 'phonetic_roman_ne'
    | 'native_ur'
    | 'phonetic_roman_ur'
    | 'native_ar'
    | 'phonetic_roman_ar'
    | 'english';
  isLocalVoice: boolean;
}

export function pickBestOfflineVoice(
  voices: SpeechSynthesisVoice[],
  lang: SpeechLanguage,
  forceOfflineOnly?: boolean
): OfflineVoiceChoice {
  const offlineOnly = forceOfflineOnly ?? isEffectiveOfflineMode();
  const localOnly = voices.filter(isOfflineLocalVoice);
  const pool = offlineOnly ? (localOnly.length > 0 ? localOnly : voices) : voices;

  if (pool.length === 0) {
    return {
      voice: null,
      mode:
        lang === 'ne'
          ? 'phonetic_roman_ne'
          : lang === 'ur'
            ? 'phonetic_roman_ur'
            : lang === 'ar'
              ? 'phonetic_roman_ar'
              : 'english',
      isLocalVoice: true,
    };
  }

  const settings = getVoiceSettings();

  const pickBestEnglish = (): SpeechSynthesisVoice | null => {
    const sorted = [...pool].sort(
      (a, b) => scoreEnglishVoice(b, offlineOnly) - scoreEnglishVoice(a, offlineOnly)
    );
    if (sorted[0] && scoreEnglishVoice(sorted[0], offlineOnly) > 0) return sorted[0];
    return localOnly[0] || pool[0] || null;
  };

  if (lang === 'en') {
    if (settings.enVoiceName) {
      const explicit = voices.find((v) => v.name === settings.enVoiceName);
      if (explicit && (!offlineOnly || isOfflineLocalVoice(explicit))) {
        return { voice: explicit, mode: 'english', isLocalVoice: isOfflineLocalVoice(explicit) };
      }
    }
    const best = pickBestEnglish();
    return { voice: best, mode: 'english', isLocalVoice: best ? isOfflineLocalVoice(best) : true };
  }

  if (lang === 'ur' || lang === 'ar') {
    const ranked = pool
      .map((v) => ({ v, ...scoreUrduArabicVoice(v, lang, offlineOnly) }))
      .filter((item) => item.tier !== 'none')
      .sort((a, b) => b.score - a.score);

    if (ranked.length > 0) {
      return {
        voice: ranked[0].v,
        mode: lang === 'ur' ? 'native_ur' : 'native_ar',
        isLocalVoice: isOfflineLocalVoice(ranked[0].v),
      };
    }

    const fallbackEn = pickBestEnglish();
    return {
      voice: fallbackEn,
      mode: lang === 'ur' ? 'phonetic_roman_ur' : 'phonetic_roman_ar',
      isLocalVoice: fallbackEn ? isOfflineLocalVoice(fallbackEn) : true,
    };
  }

  // Nepali voice selection
  if (settings.neVoiceName) {
    const explicit = voices.find((v) => v.name === settings.neVoiceName);
    if (explicit && (!offlineOnly || isOfflineLocalVoice(explicit))) {
      const scored = scoreNepaliVoice(explicit, offlineOnly);
      if (scored.tier !== 'none') {
        return {
          voice: explicit,
          mode: scored.tier === 'native_ne' ? 'native_ne' : 'devanagari_ne',
          isLocalVoice: isOfflineLocalVoice(explicit),
        };
      }
    }
  }

  const rankedNe = pool
    .map((v) => ({ v, ...scoreNepaliVoice(v, offlineOnly) }))
    .filter((item) => item.tier !== 'none')
    .sort((a, b) => b.score - a.score);

  if (rankedNe.length > 0) {
    const best = rankedNe[0];
    return {
      voice: best.v,
      mode: best.tier === 'native_ne' ? 'native_ne' : 'devanagari_ne',
      isLocalVoice: isOfflineLocalVoice(best.v),
    };
  }

  const fallbackEn = pickBestEnglish();
  return {
    voice: fallbackEn,
    mode: 'phonetic_roman_ne',
    isLocalVoice: fallbackEn ? isOfflineLocalVoice(fallbackEn) : true,
  };
}

export function detectVoiceSupport(voices: SpeechSynthesisVoice[]): {
  hasNativeNepali: boolean;
  hasDevanagariFallback: boolean;
  hasMicrosoftNaturalNe: boolean;
  hasMicrosoftNaturalEn: boolean;
  microsoftVoicesCount: number;
  localVoiceCount: number;
  totalVoiceCount: number;
  bestEnName: string;
  bestNeName: string;
  nepaliModeLabel: string;
  honestNoticeEn: string;
  honestNoticeNe: string;
} {
  const localVoices = voices.filter(isOfflineLocalVoice);
  const enPick = pickBestOfflineVoice(voices, 'en');
  const nePick = pickBestOfflineVoice(voices, 'ne');
  const hasNativeNepali = voices.some(
    (v) => v.lang.toLowerCase().startsWith('ne') || /nepali|hemkala|sagar/i.test(v.name)
  );
  const hasDevanagariFallback = voices.some(
    (v) => v.lang.toLowerCase().startsWith('mr') || /devanagari/i.test(v.name)
  );
  const hasMicrosoftNaturalNe = voices.some(
    (v) =>
      /microsoft/i.test(v.name) &&
      (v.lang.toLowerCase().startsWith('ne') || /hemkala|sagar|nepali/i.test(v.name))
  );
  const hasMicrosoftNaturalEn = voices.some(
    (v) => /microsoft/i.test(v.name) && v.lang.toLowerCase().startsWith('en')
  );
  const microsoftVoicesCount = voices.filter((v) => /microsoft/i.test(v.name)).length;

  let nepaliModeLabel = 'Offline Nepali Phonetic Engine';
  if (nePick.mode === 'native_ne' && nePick.voice) {
    nepaliModeLabel = `Nepali (${nePick.voice.name})`;
  } else if (nePick.mode === 'devanagari_ne' && nePick.voice) {
    nepaliModeLabel = `Devanagari (${nePick.voice.name})`;
  }

  let honestNoticeEn = '';
  let honestNoticeNe = '';
  if (hasMicrosoftNaturalNe && hasMicrosoftNaturalEn) {
    honestNoticeEn = `Microsoft Nepali & English voices detected (${microsoftVoicesCount} Windows voices ready offline).`;
    honestNoticeNe = `Microsoft नेपाली र English आवाज उपलब्ध छन् (${microsoftVoicesCount} Windows आवाज अफलाइन तयार)।`;
  } else if (hasNativeNepali) {
    honestNoticeEn = `Native Nepali voice ready (${nePick.voice?.name || 'System Nepali'}).`;
    honestNoticeNe = `नेपाली आवाज तयार छ (${nePick.voice?.name || 'System Nepali'})।`;
  } else if (microsoftVoicesCount > 0) {
    honestNoticeEn = `Microsoft English voice detected (${enPick.voice?.name || 'Microsoft'}). Windows Nepali voice pack (Hemkala/Sagar) is not installed on this PC — Offline Nepali uses the Phonetic Engine, or use Online Voice for native Nepali.`;
    honestNoticeNe = `Microsoft English आवाज भेटियो (${enPick.voice?.name || 'Microsoft'})। यस कम्प्युटरमा Windows नेपाली आवाज (Hemkala/Sagar) इन्स्टल छैन — अफलाइन नेपालीमा Phonetic Engine चल्नेछ वा Online Voice प्रयोग गर्नुहोस्।`;
  } else {
    honestNoticeEn =
      'No Windows Microsoft voices detected in this browser. Offline voice uses the system SpeechSynthesis voice + Nepali Phonetic Engine; Online Voice uses Google Gemini Studio TTS.';
    honestNoticeNe =
      'यस ब्राउजरमा Windows Microsoft आवाज भेटिएन। अफलाइनमा सिस्टम आवाज + नेपाली Phonetic Engine चल्नेछ; अनलाइनमा Google Gemini Studio आवाज चल्छ।';
  }

  return {
    hasNativeNepali,
    hasDevanagariFallback,
    hasMicrosoftNaturalNe,
    hasMicrosoftNaturalEn,
    microsoftVoicesCount,
    localVoiceCount: localVoices.length,
    totalVoiceCount: voices.length,
    bestEnName: enPick.voice?.name || 'System Default',
    bestNeName: nePick.voice?.name || 'Nepali Phonetic Engine',
    nepaliModeLabel,
    honestNoticeEn,
    honestNoticeNe,
  };
}

function prepareSpeechChunks(text: string): string[] {
  const cleaned = text
    .replace(/[#*_`~]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return [];

  const rawParts = cleaned.split(/(?<=[.!?।؟])\s+/);
  const chunks: string[] = [];
  let buf = '';
  for (const part of rawParts) {
    if (!part.trim()) continue;
    if ((buf + ' ' + part).trim().length <= 180) {
      buf = (buf + ' ' + part).trim();
    } else {
      if (buf) chunks.push(buf);
      if (part.length > 190) {
        for (let i = 0; i < part.length; i += 170) {
          chunks.push(part.slice(i, i + 170));
        }
        buf = '';
      } else {
        buf = part.trim();
      }
    }
  }
  if (buf) chunks.push(buf);
  return chunks.slice(0, 28);
}

function normalizeNepaliForDevanagariReader(chunk: string): string {
  return chunk.replace(/।/g, '. ').replace(/\s+/g, ' ').trim();
}

function resolveEffectiveSpeechLang(trimmed: string, explicitLang?: SpeechLanguage): SpeechLanguage {
  const hasDevanagari = /[\u0900-\u097F]/.test(trimmed);
  const hasArabicUrdu = /[\u0600-\u06FF]/.test(trimmed);
  const lang: SpeechLanguage =
    explicitLang ?? (hasArabicUrdu ? 'ur' : hasDevanagari ? 'ne' : 'en');
  if (lang === 'ar') return 'ar';
  if (lang === 'ur' || hasArabicUrdu) return 'ur';
  if (hasDevanagari) return 'ne';
  return lang;
}

function splitOnlineTtsChunks(
  text: string,
  maxChars = 420,
  firstChunkMaxChars = 190
): string[] {
  const cleaned = text.replace(/[#*_`~]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  if (cleaned.length <= firstChunkMaxChars) return [cleaned];

  const sentences = cleaned.split(/(?<=[.!?।؟])\s+/);
  const out: string[] = [];
  let current = '';
  for (const s of sentences) {
    const part = s.trim();
    if (!part) continue;
    const limit = out.length === 0 ? firstChunkMaxChars : maxChars;
    if ((current ? `${current} ${part}` : part).length <= limit) {
      current = current ? `${current} ${part}` : part;
    } else {
      if (current) out.push(current);
      const activeLimit = out.length === 0 ? firstChunkMaxChars : maxChars;
      if (part.length > activeLimit) {
        // Split oversized sentence on comma/word boundaries so words never get cut mid-syllable
        let rest = part;
        while (rest.length > activeLimit) {
          const sliceLimit = out.length === 0 ? firstChunkMaxChars : maxChars;
          const windowText = rest.slice(0, sliceLimit);
          let splitAt = Math.max(windowText.lastIndexOf('।'), windowText.lastIndexOf(','), windowText.lastIndexOf(' '));
          if (splitAt < Math.floor(sliceLimit * 0.4)) splitAt = sliceLimit;
          out.push(rest.slice(0, splitAt).trim());
          rest = rest.slice(splitAt).trim();
        }
        current = rest;
      } else {
        current = part;
      }
    }
  }
  if (current) out.push(current);
  return out.filter(Boolean).slice(0, 24);
}

let serverTtsCooldownUntil = 0;

function shouldUseGoogleGeminiVoice(): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  if (typeof window !== 'undefined' && window.location.protocol === 'file:') return false;
  if (Date.now() < serverTtsCooldownUntil) return false;
  return true;
}

async function fetchGoogleGeminiTtsBase64Once(
  clipped: string,
  effectiveLang: SpeechLanguage,
  selectedVoice: OnlineVoiceName,
  speechStyle: 'default' | 'spoken_arabic_local' = 'default'
): Promise<{ audioBase64: string | null; retryable: boolean }> {
  let timer: number | null = null;
  try {
    const controller = new AbortController();
    // Generous 18s timeout to accommodate residential WiFi/4G latency + ~300KB WAV download
    timer = window.setTimeout(() => controller.abort(), 18_000);
    const res = await fetch(resolveApiUrl('/api/ai/tts'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: clipped,
        language: effectiveLang,
        voiceName: selectedVoice,
        ...(speechStyle !== 'default' ? { speechStyle } : {}),
      }),
      signal: controller.signal,
    });
    window.clearTimeout(timer);
    timer = null;

    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as { error?: string; code?: string };
      if (res.status === 429) {
        serverTtsCooldownUntil = Date.now() + 25_000;
        lastOnlineTtsError =
          errBody.error ||
          'Voice & study service usage limit reached temporarily. Please try again in a moment.';
        return { audioBase64: null, retryable: false };
      }
      if (res.status === 404 || res.status === 501 || errBody.code === 'TTS_NOT_CONFIGURED') {
        serverTtsCooldownUntil = Date.now() + 30_000;
        lastOnlineTtsError = errBody.error || `Online Voice failed (HTTP ${res.status}).`;
        return { audioBase64: null, retryable: false };
      }
      lastOnlineTtsError = errBody.error || `Online Voice failed (HTTP ${res.status}).`;
      return { audioBase64: null, retryable: res.status >= 500 };
    }
    const ctype = (res.headers.get('content-type') || '').toLowerCase();
    if (!ctype.includes('json')) {
      serverTtsCooldownUntil = Date.now() + 15_000;
      lastOnlineTtsError = 'Online Voice endpoint unavailable.';
      return { audioBase64: null, retryable: false };
    }
    const data = (await res.json()) as { audioBase64?: string; error?: string };
    if (data.audioBase64) {
      serverTtsCooldownUntil = 0;
      if (!currentStatus.serverAiReady) {
        currentStatus = {
          browserOnline: true,
          serverAiReady: true,
          checkedAt: Date.now(),
        };
        emitStatus();
      }
      return { audioBase64: data.audioBase64, retryable: false };
    }
    lastOnlineTtsError = data.error || 'Online Voice returned empty audio.';
    return { audioBase64: null, retryable: true };
  } catch (err) {
    if (timer !== null) window.clearTimeout(timer);
    const isAbort = err instanceof Error && err.name === 'AbortError';
    lastOnlineTtsError = isAbort
      ? 'Online Voice timed out. Please try again.'
      : err instanceof Error
        ? err.message
        : 'Online Voice network error.';
    return { audioBase64: null, retryable: true };
  }
}

async function fetchGoogleGeminiTtsBase64(
  text: string,
  effectiveLang: SpeechLanguage,
  options?: { speechStyle?: 'default' | 'spoken_arabic_local'; voiceName?: OnlineVoiceName }
): Promise<string | null> {
  lastOnlineTtsError = null;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    lastOnlineTtsError = 'इन्टरनेट जडान छैन। अनलाइन आवाजका लागि इन्टरनेट जोड्नुहोस्।';
    return null;
  }
  if (!shouldUseGoogleGeminiVoice()) {
    lastOnlineTtsError = 'Online Voice service is temporarily unavailable. Please try again.';
    return null;
  }

  const clipped = text.trim().slice(0, 1500);
  if (!clipped) return null;
  const speechStyle = options?.speechStyle === 'spoken_arabic_local' ? 'spoken_arabic_local' : 'default';
  const selectedVoice = clampOnlineVoiceName(
    options?.voiceName ?? getVoiceSettings().onlineVoiceName
  );
  const cacheKey =
    speechStyle === 'default'
      ? `${effectiveLang}::${selectedVoice}::${clipped}`
      : `${effectiveLang}::${speechStyle}::${selectedVoice}::${clipped}`;
  const cached = ttsAudioCache.get(cacheKey);
  if (cached) {
    ttsAudioCache.delete(cacheKey);
    ttsAudioCache.set(cacheKey, cached);
    return cached;
  }

  const inflight = ttsInflightRequests.get(cacheKey);
  if (inflight) return inflight;

  const task = (async (): Promise<string | null> => {
    let attempt = await fetchGoogleGeminiTtsBase64Once(
      clipped,
      effectiveLang,
      selectedVoice,
      speechStyle
    );
    if (!attempt.audioBase64 && attempt.retryable) {
      await new Promise((r) => window.setTimeout(r, 250));
      attempt = await fetchGoogleGeminiTtsBase64Once(
        clipped,
        effectiveLang,
        selectedVoice,
        speechStyle
      );
    }
    if (attempt.audioBase64) {
      if (ttsAudioCache.size >= CLIENT_TTS_CACHE_MAX) {
        const firstKey = ttsAudioCache.keys().next().value;
        if (firstKey) ttsAudioCache.delete(firstKey);
      }
      ttsAudioCache.set(cacheKey, attempt.audioBase64);
      return attempt.audioBase64;
    }
    return null;
  })().finally(() => {
    ttsInflightRequests.delete(cacheKey);
  });

  ttsInflightRequests.set(cacheKey, task);
  return task;
}

export function prefetchTtsAudio(params: {
  text: string;
  language: SpeechLanguage;
  speechStyle?: 'default' | 'spoken_arabic_local';
  voiceName?: OnlineVoiceName;
}): void {
  if (!shouldUseGoogleGeminiVoice()) return;
  const trimmed = params.text.trim();
  if (!trimmed) return;
  const effectiveLang = resolveEffectiveSpeechLang(trimmed, params.language);
  void fetchGoogleGeminiTtsBase64(trimmed, effectiveLang, {
    speechStyle: params.speechStyle,
    voiceName: params.voiceName,
  });
}

function speakBrowserReliableAsync(
  text: string,
  lang: SpeechLanguage,
  rate: number,
  mySession: number,
  activeId: string | null,
  sequenceId: string | null,
  romanFallback?: string,
  forceLocalOnly = false,
  keepAliveOnEnd = false
): Promise<boolean> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (completed: boolean) => {
      if (settled) return;
      settled = true;
      activeUtterance = null;
      clearVoiceTimers();
      if (!keepAliveOnEnd && mySession === speakSessionId) {
        setVoiceState({
          isSpeaking: false,
          isLoadingAudio: false,
          activeId: null,
          sequenceId: null,
          engine: null,
        });
      }
      resolve(completed);
    };

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      finish(false);
      return;
    }

    clearVoiceTimers();
    const synth = window.speechSynthesis;
    const voices = refreshCachedVoicesSync();
    const offlineOnly = forceLocalOnly || isEffectiveOfflineMode();
    const pick = pickBestOfflineVoice(voices, lang, offlineOnly);

    const localVoices = voices.filter(isOfflineLocalVoice);
    const safeLocalFallbackVoice =
      localVoices.find((v) => v.lang.toLowerCase().startsWith('en')) || localVoices[0] || null;

    const needsRomanForUrAr =
      (lang === 'ur' || lang === 'ar') &&
      (pick.mode === 'phonetic_roman_ur' || pick.mode === 'phonetic_roman_ar');

    const effectiveSourceText = needsRomanForUrAr
      ? romanFallback?.trim() || urduArabicToPhoneticRoman(text)
      : text;

    const chunks = prepareSpeechChunks(effectiveSourceText);
    if (chunks.length === 0) {
      finish(false);
      return;
    }

    const clampedRate = Math.max(0.6, Math.min(2.0, rate));
    const currentSettings = getVoiceSettings();
    const clampedPitch = clampPitch(currentSettings.pitch);
    const clampedVolume = clampVolume(currentSettings.volume);
    const engineKind: 'online_tts' | 'offline_speech' = pick.isLocalVoice
      ? 'offline_speech'
      : 'online_tts';
    const pickedVoiceName =
      pick.voice?.name ||
      (lang === 'ne' ? 'Offline Nepali Phonetic Engine' : 'System Offline Voice');

    setVoiceState({
      isSpeaking: true,
      isPaused: false,
      isLoadingAudio: false,
      activeId,
      sequenceId,
      engine: engineKind,
      activeVoiceName: pickedVoiceName,
      lastError: null,
      statusMessage:
        lang === 'ne' && pick.mode === 'phonetic_roman_ne'
          ? 'Offline Nepali Phonetic Engine'
          : `Offline: ${pickedVoiceName}`,
    });

    voiceKeepAliveTimer = window.setInterval(() => {
      if (mySession !== speakSessionId) {
        finish(false);
        return;
      }
      try {
        if (synth.paused && !playbackState.isPaused) synth.resume();
      } catch {
        // ignore
      }
    }, 5000);

    const speakChunkAt = (index: number, useSafeFallback: boolean) => {
      if (mySession !== speakSessionId) {
        finish(false);
        return;
      }
      if (index >= chunks.length) {
        finish(true);
        return;
      }

      const rawChunk = chunks[index];
      const chunkHasDevanagari = /[\u0900-\u097F]/.test(rawChunk);
      const chunkHasArabic = /[\u0600-\u06FF]/.test(rawChunk);

      let spokenChunk = rawChunk;
      const chunkVoice = useSafeFallback ? safeLocalFallbackVoice : pick.voice;
      let chunkLang = chunkVoice?.lang || 'en-US';

      if (useSafeFallback) {
        if (chunkHasDevanagari) {
          spokenChunk = nepaliToPhoneticRoman(rawChunk);
        } else if (chunkHasArabic) {
          spokenChunk = romanFallback?.trim() || urduArabicToPhoneticRoman(rawChunk);
        }
        chunkLang = chunkVoice?.lang || 'en-US';
      } else if (lang === 'ur' || lang === 'ar') {
        if (pick.mode === 'native_ur' || pick.mode === 'native_ar') {
          spokenChunk = rawChunk;
          chunkLang = chunkVoice?.lang || (lang === 'ar' ? 'ar-SA' : 'ur-PK');
        } else {
          spokenChunk = chunkHasArabic ? romanFallback?.trim() || urduArabicToPhoneticRoman(rawChunk) : rawChunk;
          chunkLang = chunkVoice?.lang || 'en-US';
        }
      } else if (lang === 'ne' || chunkHasDevanagari) {
        if (pick.mode === 'phonetic_roman_ne' && chunkHasDevanagari) {
          spokenChunk = nepaliToPhoneticRoman(rawChunk);
          chunkLang = chunkVoice?.lang || 'en-US';
        } else {
          spokenChunk = normalizeNepaliForDevanagariReader(rawChunk);
          chunkLang = chunkVoice?.lang || 'ne-NP';
        }
      } else {
        chunkLang = chunkVoice?.lang || 'en-US';
      }

      const utterance = new SpeechSynthesisUtterance(spokenChunk);
      activeUtterance = utterance;
      utterance.lang = chunkLang;
      if (chunkVoice) {
        utterance.voice = chunkVoice;
      }
      utterance.rate = clampedRate;
      utterance.pitch = clampedPitch;
      utterance.volume = clampedVolume;

      let started = false;
      let retried = false;

      const triggerSafeRetry = () => {
        if (retried || useSafeFallback || mySession !== speakSessionId) return;
        retried = true;
        try {
          if (synth.speaking || synth.pending) synth.cancel();
        } catch {
          // ignore
        }
        voiceStartDelayTimer = window.setTimeout(() => {
          if (mySession === speakSessionId) {
            setVoiceState({
              isSpeaking: true,
              isLoadingAudio: false,
              activeId,
              sequenceId,
              engine: 'offline_speech',
            });
            speakChunkAt(index, true);
          } else {
            finish(false);
          }
        }, 80);
      };

      utterance.onstart = () => {
        started = true;
        if (voiceWatchdogTimer !== null) {
          window.clearTimeout(voiceWatchdogTimer);
          voiceWatchdogTimer = null;
        }
      };

      utterance.onend = () => {
        if (voiceWatchdogTimer !== null) {
          window.clearTimeout(voiceWatchdogTimer);
          voiceWatchdogTimer = null;
        }
        if (mySession === speakSessionId) {
          speakChunkAt(index + 1, useSafeFallback);
        } else {
          finish(false);
        }
      };

      utterance.onerror = (ev) => {
        if (voiceWatchdogTimer !== null) {
          window.clearTimeout(voiceWatchdogTimer);
          voiceWatchdogTimer = null;
        }
        if (mySession !== speakSessionId) {
          finish(false);
          return;
        }
        if (ev.error === 'canceled' || ev.error === 'interrupted') {
          finish(false);
          return;
        }

        if (!useSafeFallback && !retried) {
          triggerSafeRetry();
          return;
        }

        finish(false);
      };

      if (!useSafeFallback) {
        if (voiceWatchdogTimer !== null) window.clearTimeout(voiceWatchdogTimer);
        voiceWatchdogTimer = window.setTimeout(() => {
          if (!started && mySession === speakSessionId && !synth.speaking && !synth.pending) {
            triggerSafeRetry();
          }
        }, 2400);
      }

      try {
        if (synth.paused) synth.resume();
        synth.speak(utterance);
      } catch {
        if (!useSafeFallback) {
          triggerSafeRetry();
        } else {
          finish(false);
        }
      }
    };

    let neededCancel = false;
    try {
      if (synth.speaking || synth.pending || synth.paused) {
        synth.cancel();
        neededCancel = true;
      }
    } catch {
      // ignore
    }

    if (neededCancel) {
      voiceStartDelayTimer = window.setTimeout(() => {
        if (mySession === speakSessionId) {
          speakChunkAt(0, false);
        } else {
          finish(false);
        }
      }, 75);
    } else {
      speakChunkAt(0, false);
    }
  });
}

async function playSingleItemWithinSession(params: {
  text: string;
  language?: SpeechLanguage;
  rate: number;
  mySession: number;
  activeId: string | null;
  sequenceId: string | null;
  romanFallback?: string;
  keepAliveOnEnd: boolean;
  prefetchNext?: { text: string; language?: SpeechLanguage } | null;
  speechStyle?: 'default' | 'spoken_arabic_local';
  voiceName?: OnlineVoiceName;
}): Promise<boolean> {
  const {
    text,
    language,
    rate,
    mySession,
    activeId,
    sequenceId,
    romanFallback,
    keepAliveOnEnd,
    prefetchNext,
    speechStyle = 'default',
    voiceName,
  } = params;
  const trimmed = text.trim();
  if (!trimmed || mySession !== speakSessionId) return false;

  clearVoiceTimers();
  cleanupHtmlAudioOnly();
  activeUtterance = null;

  const effectiveLang = resolveEffectiveSpeechLang(trimmed, language);

  if (shouldUseGoogleGeminiVoice()) {
    // Keep chunk 1 short (~190 chars) so playback starts fast while chunk 2+ prefetches in background
    const onlineChunks = splitOnlineTtsChunks(trimmed, 420, 190);
    let anyChunkFailed = false;
    let playedAtLeastOne = false;

    for (let cIdx = 0; cIdx < onlineChunks.length; cIdx++) {
      if (mySession !== speakSessionId) return false;
      const chunkText = onlineChunks[cIdx];
      const isLastChunk = cIdx === onlineChunks.length - 1;

      setVoiceState({
        isSpeaking: false,
        isPaused: false,
        isLoadingAudio: true,
        activeId,
        sequenceId,
        engine: 'online_tts',
        activeVoiceName: `Online Studio (${voiceName ?? getVoiceSettings().onlineVoiceName})`,
        lastError: null,
        statusMessage:
          onlineChunks.length > 1
            ? `Loading Online Voice (${cIdx + 1}/${onlineChunks.length})...`
            : 'Loading Online Voice...',
      });

      const audioBase64 = await fetchGoogleGeminiTtsBase64(chunkText, effectiveLang, {
        speechStyle,
        voiceName,
      });
      if (mySession !== speakSessionId) return false;

      if (!audioBase64) {
        anyChunkFailed = true;
        break;
      }

      // Only prefetch next chunk within the SAME long response (never speculative next-item calls)
      if (!isLastChunk) {
        void fetchGoogleGeminiTtsBase64(onlineChunks[cIdx + 1], effectiveLang, {
          speechStyle,
          voiceName,
        });
      }

      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
            window.speechSynthesis.cancel();
          }
        } catch {
          // ignore
        }
      }

      const played = await new Promise<boolean>((resolve) => {
        const url = base64ToWavUrl(audioBase64, 'audio/wav');
        currentAudioUrl = url;
        const audio = new Audio(url);
        applyAudioQualitySettings(audio, rate, getVoiceSettings().volume);
        currentAudioEl = audio;

        let settled = false;
        const done = (ok: boolean) => {
          if (settled) return;
          settled = true;
          cleanupHtmlAudioOnly();
          if (isLastChunk && !keepAliveOnEnd && mySession === speakSessionId) {
            setVoiceState({
              isSpeaking: false,
              isPaused: false,
              isLoadingAudio: false,
              activeId: null,
              sequenceId: null,
              engine: null,
              activeVoiceName: null,
              lastError: null,
              statusMessage: null,
            });
          }
          resolve(ok);
        };

        audio.onended = () => done(mySession === speakSessionId);
        audio.onerror = () => {
          lastOnlineTtsError = 'Audio playback failed in browser.';
          done(false);
        };

        audio
          .play()
          .then(() => {
            if (mySession === speakSessionId) {
              setVoiceState({
                isSpeaking: true,
                isPaused: false,
                isLoadingAudio: false,
                activeId,
                sequenceId,
                engine: 'online_tts',
                activeVoiceName: `Online Studio (${getVoiceSettings().onlineVoiceName})`,
                lastError: null,
                statusMessage:
                  onlineChunks.length > 1
                    ? `Online Voice (${cIdx + 1}/${onlineChunks.length})`
                    : 'Online Voice',
              });
            } else {
              done(false);
            }
          })
          .catch((err) => {
            lastOnlineTtsError =
              err instanceof Error ? err.message : 'Browser blocked audio playback.';
            done(false);
          });
      });

      if (mySession !== speakSessionId) return false;
      if (!played) {
        anyChunkFailed = true;
        break;
      }
      playedAtLeastOne = true;
    }

    if (playedAtLeastOne && !anyChunkFailed) return true;
  }

  if (mySession !== speakSessionId) return false;

  // Smart fallback: if Online Voice hit a 429 limit/outage, use a genuine native OS voice if available
  const availableVoices = await listAvailableVoices();
  if (mySession !== speakSessionId) return false;
  const nativePick = pickBestOfflineVoice(availableVoices, effectiveLang, false);
  const hasRealNativeVoice =
    Boolean(nativePick.voice) &&
    nativePick.mode !== 'phonetic_roman_ne' &&
    nativePick.mode !== 'phonetic_roman_ur' &&
    nativePick.mode !== 'phonetic_roman_ar';

  if (hasRealNativeVoice) {
    const spokeNative = await speakBrowserReliableAsync(
      trimmed,
      effectiveLang,
      rate,
      mySession,
      activeId,
      sequenceId,
      romanFallback,
      false,
      keepAliveOnEnd
    );
    if (spokeNative) return true;
  }

  if (mySession !== speakSessionId) return false;
  setVoiceState({
    isSpeaking: false,
    isLoadingAudio: false,
    activeId: null,
    sequenceId: null,
    engine: null,
    activeVoiceName: null,
    lastError: lastOnlineTtsError || 'अनलाइन आवाज सुन्न इन्टरनेट जडान आवश्यक छ।',
    statusMessage: 'Online Voice unavailable.',
  });
  return false;
}

/**
 * Dual Online (Professional Google Gemini Voice) + Offline Reliable Voice Speaker
 * Supports English, नेपाली, اردو & Arabic Quran!
 */
export async function speakTextHybrid(params: {
  text: string;
  language?: SpeechLanguage;
  rate?: number;
  activeId?: string;
  romanFallback?: string;
  speechStyle?: 'default' | 'spoken_arabic_local';
  voiceName?: OnlineVoiceName;
}): Promise<void> {
  const { text, activeId = null, romanFallback, speechStyle = 'default', voiceName } = params;
  const trimmed = text.trim();
  if (!trimmed) return;

  // Toggle off if already speaking this exact item
  if (
    activeId &&
    playbackState.activeId === activeId &&
    (playbackState.isSpeaking || playbackState.isLoadingAudio)
  ) {
    stopSpeaking();
    return;
  }

  // Reset cooldown only on explicit test/button click if it isn't an active 429 quota lock
  if (serverTtsCooldownUntil - Date.now() > 26_000) {
    serverTtsCooldownUntil = 0;
  }
  speakSessionId++;
  const mySession = speakSessionId;
  const settings = getVoiceSettings();
  const effectiveRate = typeof params.rate === 'number' ? params.rate : settings.rate;

  await playSingleItemWithinSession({
    text: trimmed,
    language: params.language,
    rate: effectiveRate,
    mySession,
    activeId,
    sequenceId: null,
    romanFallback,
    keepAliveOnEnd: false,
    prefetchNext: null,
    speechStyle,
    voiceName,
  });
}

export interface SpeechSequenceItem {
  id: string;
  text: string;
  language?: SpeechLanguage;
  romanFallback?: string;
}

interface SequenceChunk {
  startIndex: number;
  items: SpeechSequenceItem[];
  language: SpeechLanguage;
  combinedText: string;
}

function getSequenceSeparator(lang: SpeechLanguage): string {
  if (lang === 'ne') return ' । ';
  if (lang === 'ur' || lang === 'ar') return ' ۔ ';
  return '. ';
}

function buildSequenceChunks(
  items: SpeechSequenceItem[],
  startIndex: number
): SequenceChunk[] {
  const chunks: SequenceChunk[] = [];
  const MAX_ITEMS_PER_CHUNK = 12;
  const MAX_CHARS_PER_CHUNK = 520;

  let i = startIndex;
  while (i < items.length) {
    const first = items[i];
    if (!first || !first.text.trim()) {
      i++;
      continue;
    }
    const lang = resolveEffectiveSpeechLang(first.text.trim(), first.language);
    const sep = getSequenceSeparator(lang);
    const chunkStart = i;
    const chunkItems: SpeechSequenceItem[] = [];
    let combined = '';

    while (i < items.length && chunkItems.length < MAX_ITEMS_PER_CHUNK) {
      const cur = items[i];
      if (!cur || !cur.text.trim()) {
        i++;
        continue;
      }
      const curText = cur.text.trim().replace(/[.।۔!?]+$/u, '');
      const curLang = resolveEffectiveSpeechLang(curText, cur.language);
      if (chunkItems.length > 0 && curLang !== lang) break;

      const candidate = combined ? `${combined}${sep}${curText}` : curText;
      if (chunkItems.length > 0 && candidate.length > MAX_CHARS_PER_CHUNK) break;

      chunkItems.push(cur);
      combined = candidate;
      i++;
    }

    if (chunkItems.length > 0) {
      const ending = lang === 'ne' ? '।' : lang === 'ur' || lang === 'ar' ? '۔' : '.';
      chunks.push({
        startIndex: chunkStart,
        items: chunkItems,
        language: lang,
        combinedText: `${combined}${ending}`,
      });
    }
  }

  return chunks;
}

/**
 * Computes per-item start timestamps (in seconds) inside a batched 16-bit PCM WAV clip.
 * Uses actual PCM silence-gap detection aligned with character-weighted expectations so
 * visual highlighting tracks Google Gemini's voice item-by-item accurately.
 */
function computeSequenceItemTimestampsFromWav(
  base64Wav: string,
  items: SpeechSequenceItem[],
  durationSec: number
): number[] {
  const count = items.length;
  if (count <= 1 || !Number.isFinite(durationSec) || durationSec <= 0) {
    return [0];
  }

  // Weighted character expectation as baseline
  const weights = items.map((it) => Math.max(4, it.text.trim().length) + 3.5);
  const totalWeight = weights.reduce((s, w) => s + w, 0);
  const expected: number[] = [0];
  let acc = 0;
  for (let i = 0; i < count - 1; i++) {
    acc += weights[i];
    expected.push((acc / totalWeight) * durationSec);
  }

  try {
    const bin = atob(base64Wav);
    const len = bin.length;
    if (len < 64) return expected;

    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    const view = new DataView(bytes.buffer);

    // Check RIFF/WAVE header
    if (
      bytes[0] !== 0x52 ||
      bytes[1] !== 0x49 ||
      bytes[2] !== 0x46 ||
      bytes[3] !== 0x46
    ) {
      return expected;
    }

    const sampleRate = view.getUint32(24, true) || 24000;
    const bitsPerSample = view.getUint16(34, true) || 16;
    if (bitsPerSample !== 16) return expected;

    // Locate "data" subchunk
    let offset = 12;
    let dataOffset = 44;
    let dataSize = len - 44;
    while (offset + 8 <= len) {
      const id =
        String.fromCharCode(bytes[offset]) +
        String.fromCharCode(bytes[offset + 1]) +
        String.fromCharCode(bytes[offset + 2]) +
        String.fromCharCode(bytes[offset + 3]);
      const chunkSize = view.getUint32(offset + 4, true);
      if (id === 'data') {
        dataOffset = offset + 8;
        dataSize = Math.min(chunkSize, len - dataOffset);
        break;
      }
      offset += 8 + chunkSize + (chunkSize % 2);
    }

    const totalSamples = Math.floor(dataSize / 2);
    const frameSamples = Math.max(160, Math.floor(sampleRate * 0.02)); // 20ms frames
    const numFrames = Math.floor(totalSamples / frameSamples);
    if (numFrames < 10) return expected;

    const energies: number[] = new Array(numFrames);
    let maxRms = 0;
    for (let f = 0; f < numFrames; f++) {
      let sumSq = 0;
      const base = dataOffset + f * frameSamples * 2;
      for (let s = 0; s < frameSamples; s += 2) {
        const sample = view.getInt16(base + s * 2, true) / 32768;
        sumSq += sample * sample;
      }
      const rms = Math.sqrt(sumSq / (frameSamples / 2));
      energies[f] = rms;
      if (rms > maxRms) maxRms = rms;
    }

    if (maxRms <= 0.005) return expected;
    const silenceThreshold = Math.max(0.008, maxRms * 0.065);
    const frameSec = frameSamples / sampleRate;

    // Collect silence intervals >= 80ms (4 frames)
    const silences: Array<{ start: number; end: number; dur: number }> = [];
    let inSilence = false;
    let sStart = 0;
    for (let f = 0; f < numFrames; f++) {
      if (energies[f] < silenceThreshold) {
        if (!inSilence) {
          inSilence = true;
          sStart = f;
        }
      } else if (inSilence) {
        inSilence = false;
        const durFrames = f - sStart;
        if (durFrames >= 4) {
          silences.push({
            start: sStart * frameSec,
            end: f * frameSec,
            dur: durFrames * frameSec,
          });
        }
      }
    }

    // Snap each expected boundary j=1..count-1 to the best nearby silence end (onset of next item)
    const snapped: number[] = [0];
    const windowRadius = Math.max(0.45, Math.min(2.2, (durationSec / count) * 0.85));
    let minAllowed = 0.15;

    for (let j = 1; j < count; j++) {
      const expT = expected[j];
      let bestT = Math.max(minAllowed, expT);
      let bestScore = -Infinity;

      for (const gap of silences) {
        const candidateT = gap.end;
        if (candidateT < minAllowed || candidateT > durationSec - 0.12) continue;
        const dist = Math.abs(candidateT - expT);
        if (dist > windowRadius) continue;
        // Prefer longer pauses closer to expected timestamp
        const score = gap.dur * 2.5 - dist * 1.4;
        if (score > bestScore) {
          bestScore = score;
          bestT = candidateT;
        }
      }

      snapped.push(bestT);
      minAllowed = bestT + 0.14;
    }

    return snapped;
  } catch {
    return expected;
  }
}

async function playBatchedChunkWithGoogleVoice(params: {
  chunk: SequenceChunk;
  nextChunk?: SequenceChunk | null;
  rate: number;
  mySession: number;
  sequenceId: string | null;
  hasMoreChunks: boolean;
  speechStyle?: 'default' | 'spoken_arabic_local';
  voiceName?: OnlineVoiceName;
  onItemStart?: (index: number, item: SpeechSequenceItem) => void;
}): Promise<boolean> {
  const {
    chunk,
    nextChunk = null,
    rate,
    mySession,
    sequenceId,
    hasMoreChunks,
    speechStyle = 'default',
    voiceName,
    onItemStart,
  } = params;
  if (mySession !== speakSessionId || chunk.items.length === 0) return false;

  clearVoiceTimers();
  cleanupHtmlAudioOnly();
  activeUtterance = null;
  if (!shouldUseGoogleGeminiVoice()) return false;

  const firstItem = chunk.items[0];
  try {
    onItemStart?.(chunk.startIndex, firstItem);
  } catch {
    // ignore
  }
  setVoiceState({
    isSpeaking: false,
    isLoadingAudio: true,
    activeId: firstItem.id,
    sequenceId,
    engine: 'online_tts',
  });

  const audioBase64 = await fetchGoogleGeminiTtsBase64(chunk.combinedText, chunk.language, {
    speechStyle,
    voiceName,
  });
  if (mySession !== speakSessionId) return false;
  if (!audioBase64) return false;

  // Prefetch the very next batch in the background right now while this batch plays
  if (nextChunk) {
    void fetchGoogleGeminiTtsBase64(nextChunk.combinedText, nextChunk.language, {
      speechStyle,
      voiceName,
    });
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // ignore
    }
  }

  return new Promise<boolean>((resolve) => {
    const url = base64ToWavUrl(audioBase64, 'audio/wav');
    currentAudioUrl = url;
    const audio = new Audio(url);
    applyAudioQualitySettings(audio, rate, getVoiceSettings().volume);
    currentAudioEl = audio;

    let itemStarts: number[] = [0];
    let currentLocalIdx = 0;
    let settled = false;

    const syncHighlight = () => {
      if (settled || mySession !== speakSessionId) return;
      const t = audio.currentTime;
      let nextIdx = currentLocalIdx;
      while (nextIdx + 1 < itemStarts.length && t >= itemStarts[nextIdx + 1]) {
        nextIdx++;
      }
      if (nextIdx !== currentLocalIdx) {
        currentLocalIdx = nextIdx;
        const activeItem = chunk.items[currentLocalIdx];
        if (activeItem) {
          try {
            onItemStart?.(chunk.startIndex + currentLocalIdx, activeItem);
          } catch {
            // ignore
          }
          setVoiceState({
            isSpeaking: true,
            isLoadingAudio: false,
            activeId: activeItem.id,
            sequenceId,
            engine: 'online_tts',
          });
        }
      }
    };

    const done = (ok: boolean) => {
      if (settled) return;
      settled = true;
      if (sequenceSyncTimer !== null) {
        window.clearInterval(sequenceSyncTimer);
        sequenceSyncTimer = null;
      }
      cleanupHtmlAudioOnly();
      if (!hasMoreChunks && mySession === speakSessionId) {
        setVoiceState({
          isSpeaking: false,
          isLoadingAudio: false,
          activeId: null,
          sequenceId: null,
          engine: null,
        });
      }
      resolve(ok);
    };

    audio.onloadedmetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        itemStarts = computeSequenceItemTimestampsFromWav(
          audioBase64,
          chunk.items,
          audio.duration
        );
      }
    };

    audio.ontimeupdate = syncHighlight;
    audio.onended = () => done(mySession === speakSessionId);
    audio.onerror = () => done(false);

    audio
      .play()
      .then(() => {
        if (mySession !== speakSessionId) {
          done(false);
          return;
        }
        if (itemStarts.length <= 1 && Number.isFinite(audio.duration) && audio.duration > 0) {
          itemStarts = computeSequenceItemTimestampsFromWav(
            audioBase64,
            chunk.items,
            audio.duration
          );
        }
        setVoiceState({
          isSpeaking: true,
          isLoadingAudio: false,
          activeId: firstItem.id,
          sequenceId,
          engine: 'online_tts',
        });
        sequenceSyncTimer = window.setInterval(syncHighlight, 75);
      })
      .catch(() => done(false));
  });
}

/**
 * Continuous Sequential Reader (for पहाड़ा 1→2→3...10, अलिफ़→बा→ता→सा..., क→ख→ग..., A→B→C..., Surahs):
 * - Starts from `startIndex` and automatically reads every subsequent item down the list!
 * - Online: Batches up to 12 items into ONE seamless Professional Google Gemini Voice (`Kore`) studio audio clip
 *   with PCM silence-boundary time-synced visual highlighting (zero quota drops, zero robotic fallback!).
 * - Offline / Fallback: Smoothly reads item-by-item via offline speech synthesis with highlights.
 */
export async function speakSequenceHybrid(params: {
  items: SpeechSequenceItem[];
  startIndex?: number;
  sequenceId?: string;
  rate?: number;
  pauseBetweenMs?: number;
  speechStyle?: 'default' | 'spoken_arabic_local';
  voiceName?: OnlineVoiceName;
  onItemStart?: (index: number, item: SpeechSequenceItem) => void;
  onComplete?: () => void;
}): Promise<void> {
  const {
    items,
    startIndex = 0,
    sequenceId = null,
    pauseBetweenMs = 260,
    speechStyle = 'default',
    voiceName,
    onItemStart,
    onComplete,
  } = params;

  if (!items || items.length === 0) return;
  const safeStart = Math.max(0, Math.min(items.length - 1, startIndex));
  const firstItem = items[safeStart];

  // Toggle off if the user tapped the exact active item or active sequence button while playing
  if (
    (playbackState.isSpeaking || playbackState.isLoadingAudio) &&
    ((firstItem?.id && playbackState.activeId === firstItem.id) ||
      (sequenceId && safeStart === 0 && playbackState.sequenceId === sequenceId))
  ) {
    stopSpeaking();
    return;
  }

  speakSessionId++;
  const mySession = speakSessionId;

  const chunks = buildSequenceChunks(items, safeStart);
  const useGoogle = shouldUseGoogleGeminiVoice();

  for (let cIdx = 0; cIdx < chunks.length; cIdx++) {
    if (mySession !== speakSessionId) return;

    const chunk = chunks[cIdx];
    const nextChunk = cIdx + 1 < chunks.length ? chunks[cIdx + 1] : null;
    const hasMoreChunks = Boolean(nextChunk);
    const effectiveRate =
      typeof params.rate === 'number' ? params.rate : getVoiceSettings().rate;

    let playedWithGoogle = false;
    if (useGoogle) {
      playedWithGoogle = await playBatchedChunkWithGoogleVoice({
        chunk,
        nextChunk,
        rate: effectiveRate,
        mySession,
        sequenceId,
        hasMoreChunks,
        speechStyle,
        voiceName,
        onItemStart,
      });
    }

    if (mySession !== speakSessionId) return;

    if (!playedWithGoogle) {
      const voicesNow = await listAvailableVoices();
      if (mySession !== speakSessionId) return;
      const chunkNativePick = pickBestOfflineVoice(voicesNow, chunk.language, false);
      const canFallbackNative =
        Boolean(chunkNativePick.voice) &&
        chunkNativePick.mode !== 'phonetic_roman_ne' &&
        chunkNativePick.mode !== 'phonetic_roman_ur' &&
        chunkNativePick.mode !== 'phonetic_roman_ar';

      let spokeBatchOffline = false;
      if (canFallbackNative) {
        spokeBatchOffline = true;
        for (let k = 0; k < chunk.items.length; k++) {
          if (mySession !== speakSessionId) return;
          const seqItem = chunk.items[k];
          try {
            onItemStart?.(chunk.startIndex + k, seqItem);
          } catch {
            // ignore
          }
          const ok = await speakBrowserReliableAsync(
            seqItem.text,
            seqItem.language ?? chunk.language,
            effectiveRate,
            mySession,
            seqItem.id,
            sequenceId,
            seqItem.romanFallback,
            false,
            hasMoreChunks || k + 1 < chunk.items.length
          );
          if (!ok) {
            spokeBatchOffline = false;
            break;
          }
        }
      }

      if (!spokeBatchOffline) {
        setVoiceState({
          isSpeaking: false,
          isLoadingAudio: false,
          activeId: null,
          sequenceId: null,
          engine: null,
          activeVoiceName: null,
          lastError: lastOnlineTtsError || 'अनलाइन आवाज सुन्न इन्टरनेट जडान आवश्यक छ।',
          statusMessage: 'Online Voice unavailable.',
        });
        break;
      }
    } else if (hasMoreChunks && pauseBetweenMs > 0) {
      await new Promise<void>((resolve) => {
        const t = window.setTimeout(resolve, pauseBetweenMs);
        if (mySession !== speakSessionId) {
          window.clearTimeout(t);
          resolve();
        }
      });
    }
  }

  if (mySession === speakSessionId) {
    setVoiceState({
      isSpeaking: false,
      isLoadingAudio: false,
      activeId: null,
      sequenceId: null,
      engine: null,
    });
    try {
      onComplete?.();
    } catch {
      // ignore
    }
  }
}

// ============================================================================
// 4. ONLINE STUDIO VOICE TYPING / MICROPHONE (NEPALI, ENGLISH, URDU, ARABIC)
//    - Primary: MediaRecorder (echoCancellation + noiseSuppression) + Voice Activity Auto-Stop
//    - Fallback: Pure Web Audio 16kHz Mono PCM WAV Recorder (works if MediaRecorder fails)
//    - Server: /api/ai/transcribe (Gemini 3.5 Transcribe via v1beta Interactions API)
//    - Zero offline SpeechRecognition interference (never mangles Nepali!)
// ============================================================================

export interface VoiceMicSession {
  stop: () => void;
}

let activeMicStopFn: (() => void) | null = null;
let micSessionSeq = 0;

export function stopHybridVoiceListening(): void {
  micSessionSeq++;
  const stopFn = activeMicStopFn;
  activeMicStopFn = null;
  if (stopFn) {
    try {
      stopFn();
    } catch {
      // ignore
    }
  }
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const comma = result.indexOf(',');
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read recorded audio.'));
    reader.readAsDataURL(blob);
  });
}

function encodeFloat32ChunksToWavBase64(chunks: Float32Array[], sourceSampleRate: number): string {
  let totalLen = 0;
  for (const c of chunks) totalLen += c.length;
  if (totalLen === 0) return '';

  const merged = new Float32Array(totalLen);
  let offset = 0;
  for (const c of chunks) {
    merged.set(c, offset);
    offset += c.length;
  }

  const targetRate = 16000;
  let samples: Float32Array;
  if (sourceSampleRate > targetRate) {
    const ratio = sourceSampleRate / targetRate;
    const outLen = Math.max(1, Math.floor(merged.length / ratio));
    samples = new Float32Array(outLen);
    for (let i = 0; i < outLen; i++) {
      const start = Math.floor(i * ratio);
      const end = Math.min(merged.length, Math.floor((i + 1) * ratio));
      let sum = 0;
      let count = 0;
      for (let j = start; j < end; j++) {
        sum += merged[j];
        count++;
      }
      samples[i] = count > 0 ? sum / count : merged[start] || 0;
    }
  } else {
    samples = merged;
  }

  const actualRate = sourceSampleRate > targetRate ? targetRate : Math.round(sourceSampleRate);
  const dataBytes = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);

  const writeStr = (pos: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(pos + i, s.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, actualRate, true);
  view.setUint32(28, actualRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataBytes, true);

  let p = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(p, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    p += 2;
  }

  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function sendAudioToOnlineTranscribe(
  audioBase64: string,
  mimeType: string,
  language: StudyLanguage
): Promise<string> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 24_000);
  try {
    const res = await fetch(resolveApiUrl('/api/ai/transcribe'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ audioBase64, mimeType, language }),
      signal: controller.signal,
    });
    if (!res.ok) {
      const errData = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errData.error || 'Voice transcription failed.');
    }
    const data = (await res.json()) as { transcript?: string };
    if (!currentStatus.serverAiReady) {
      currentStatus = {
        ...currentStatus,
        browserOnline: true,
        serverAiReady: true,
        checkedAt: Date.now(),
      };
      emitStatus();
    }
    return (data.transcript || '').trim();
  } finally {
    window.clearTimeout(timer);
  }
}

export async function startHybridVoiceListening(params: {
  language: StudyLanguage;
  onInterim?: (text: string) => void;
  onStatus?: (statusText: string) => void;
  onTranscript: (text: string) => void;
  onError: (message: string) => void;
  onEnd: () => void;
}): Promise<VoiceMicSession | null> {
  const { language, onStatus, onTranscript, onError, onEnd } = params;

  stopSpeaking();
  stopHybridVoiceListening();
  const mySeq = ++micSessionSeq;

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    onError(
      language === 'ne'
        ? 'भ्वाइस टाइपिङ्गको लागि इन्टरनेट जडान आवश्यक छ।'
        : 'Internet connection is required for Online Voice Typing.'
    );
    onEnd();
    return null;
  }

  const hasGetUserMedia =
    typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia);

  if (!hasGetUserMedia) {
    onError(
      language === 'ne'
        ? 'यो यन्त्र वा ब्राउजरमा माइक (Microphone) उपलब्ध छैन।'
        : 'Microphone is not available in this browser or device.'
    );
    onEnd();
    return null;
  }

  onStatus?.(
    language === 'ne'
      ? 'माइक खोल्दैछ... कृपया अनुमति दिनुहोस्'
      : 'Opening microphone...'
  );

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
  } catch (err) {
    const errName = err instanceof Error ? err.name : '';
    if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
      onError(
        language === 'ne'
          ? 'माइक अनुमति (Microphone Permission) बन्द छ। ब्राउजर सेटिङमा Allow गर्नुहोस्।'
          : 'Microphone permission was blocked. Please allow microphone access in your browser.'
      );
    } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
      onError(
        language === 'ne'
          ? 'यो यन्त्रमा माइक भेटिएन। कृपया माइक जडान जाँच गर्नुहोस्।'
          : 'No microphone found on this device.'
      );
    } else if (errName === 'NotReadableError' || errName === 'TrackStartError') {
      onError(
        language === 'ne'
          ? 'माइक अर्को एपले प्रयोग गरिरहेको छ। कृपया बन्द गरेर फेरि प्रयास गर्नुहोस्।'
          : 'Microphone is busy in another app. Close it and try again.'
      );
    } else {
      onError(
        language === 'ne'
          ? 'माइक सुरु गर्न सकिएन। कृपया फेरि प्रयास गर्नुहोस्।'
          : 'Could not start microphone. Please try again.'
      );
    }
    onEnd();
    return null;
  }

  // If user cancelled or started a newer session while permission prompt was open
  if (mySeq !== micSessionSeq) {
    stream.getTracks().forEach((t) => t.stop());
    onEnd();
    return null;
  }

  const releaseTracks = () => {
    stream.getTracks().forEach((t) => {
      try {
        t.stop();
      } catch {
        // ignore
      }
    });
  };

  let finished = false;
  let stopTriggered = false;
  let autoStopTimer: number | null = null;
  let silenceMonitorTimer: number | null = null;
  let audioCtx: AudioContext | null = null;
  let pcmProcessor: ScriptProcessorNode | null = null;
  let pcmSource: MediaStreamAudioSourceNode | null = null;
  let pcmSampleRate = 16000;
  const pcmBackupChunks: Float32Array[] = [];
  let maxPeakLevel = 0;

  const cleanupMonitoring = () => {
    if (autoStopTimer !== null) {
      window.clearTimeout(autoStopTimer);
      autoStopTimer = null;
    }
    if (silenceMonitorTimer !== null) {
      window.clearInterval(silenceMonitorTimer);
      silenceMonitorTimer = null;
    }
    try {
      pcmProcessor?.disconnect();
    } catch {
      // ignore
    }
    try {
      pcmSource?.disconnect();
    } catch {
      // ignore
    }
    pcmProcessor = null;
    pcmSource = null;
    if (audioCtx) {
      void audioCtx.close().catch(() => {});
      audioCtx = null;
    }
  };

  const finalizeAudio = async (audioBase64: string, mimeType: string) => {
    if (finished) return;
    finished = true;
    activeMicStopFn = null;
    cleanupMonitoring();
    releaseTracks();

    if (!audioBase64 || audioBase64.length < 180) {
      onError(
        language === 'ne'
          ? 'आवाज रेकर्ड भएन। माइक नजिकबाट स्पष्ट बोल्नुहोस्।'
          : 'No voice captured. Please speak clearly near the microphone.'
      );
      onEnd();
      return;
    }

    onStatus?.(
      language === 'ne'
        ? 'आवाज लेखिँदैछ (Online Voice Typing)...'
        : 'Transcribing your voice...'
    );

    try {
      const finalTranscript = await sendAudioToOnlineTranscribe(audioBase64, mimeType, language);
      if (finalTranscript) {
        onTranscript(finalTranscript);
      } else {
        onError(
          language === 'ne'
            ? 'स्पष्ट आवाज सुनिएन। कृपया माइक नजिकबाट अलि चर्को बोल्नुहोस्।'
            : 'Could not hear any clear speech. Please speak closer to the microphone.'
        );
      }
    } catch (err) {
      onError(
        err instanceof Error
          ? err.message
          : language === 'ne'
            ? 'अनलाइन भ्वाइस टाइपिङ्ग असफल भयो। फेरि प्रयास गर्नुहोस्।'
            : 'Online voice typing failed. Please try again.'
      );
    } finally {
      onEnd();
    }
  };

  // Optional MediaRecorder + Web Audio RMS Monitor (with 16kHz PCM backup in same AudioContext)
  const canMediaRecord = typeof MediaRecorder !== 'undefined';
  let recorder: MediaRecorder | null = null;
  const mediaChunks: Blob[] = [];

  if (canMediaRecord) {
    try {
      const preferredMime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : MediaRecorder.isTypeSupported('audio/ogg;codecs=opus')
            ? 'audio/ogg;codecs=opus'
            : MediaRecorder.isTypeSupported('audio/mp4')
              ? 'audio/mp4'
              : '';
      recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          mediaChunks.push(ev.data);
        }
      };
    } catch {
      recorder = null;
    }
  }

  const triggerStop = () => {
    if (stopTriggered || finished) return;
    stopTriggered = true;
    cleanupMonitoring();

    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.requestData?.();
      } catch {
        // ignore
      }
      try {
        recorder.stop();
        return;
      } catch {
        // Fall through to PCM backup if recorder.stop() fails
      }
    }

    const wavB64 = encodeFloat32ChunksToWavBase64(pcmBackupChunks, pcmSampleRate);
    void finalizeAudio(wavB64, 'audio/wav');
  };

  activeMicStopFn = triggerStop;

  if (recorder) {
    recorder.onstop = async () => {
      if (finished) return;
      try {
        const blob = new Blob(mediaChunks, { type: recorder?.mimeType || 'audio/webm' });
        if (blob.size >= 350) {
          const b64 = await blobToBase64(blob);
          await finalizeAudio(b64, blob.type || 'audio/webm');
          return;
        }
      } catch {
        // Fall back to PCM WAV backup below
      }
      const wavB64 = encodeFloat32ChunksToWavBase64(pcmBackupChunks, pcmSampleRate);
      await finalizeAudio(wavB64, 'audio/wav');
    };
  }

  // Attach AudioContext for live speech indicator, auto-stop on silence, and PCM WAV backup
  try {
    const AudioCtxCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioCtxCtor) {
      audioCtx = new AudioCtxCtor();
      if (audioCtx.state === 'suspended') {
        void audioCtx.resume().catch(() => {});
      }
      pcmSampleRate = audioCtx.sampleRate || 16000;
      pcmSource = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 1024;
      pcmSource.connect(analyser);

      // Keep lightweight PCM backup whenever MediaRecorder is missing or flaky
      if (!recorder || typeof audioCtx.createScriptProcessor === 'function') {
        pcmProcessor = audioCtx.createScriptProcessor(2048, 1, 1);
        const silentGain = audioCtx.createGain();
        silentGain.gain.value = 0;
        pcmProcessor.onaudioprocess = (ev) => {
          if (stopTriggered || finished) return;
          const input = ev.inputBuffer.getChannelData(0);
          if (!recorder || pcmBackupChunks.length < 400) {
            pcmBackupChunks.push(new Float32Array(input));
          }
        };
        pcmSource.connect(pcmProcessor);
        pcmProcessor.connect(silentGain);
        silentGain.connect(audioCtx.destination);
      }

      const timeBuf = new Uint8Array(analyser.fftSize);
      const startTs = Date.now();
      let speechHeardAt = 0;
      let speechDurationMs = 0;
      let lastSpeechTs = 0;
      let lastStatusSpeechState: 'waiting' | 'speaking' = 'waiting';

      silenceMonitorTimer = window.setInterval(() => {
        if (stopTriggered || finished) return;
        analyser.getByteTimeDomainData(timeBuf);
        let sumSq = 0;
        for (let i = 0; i < timeBuf.length; i++) {
          const norm = (timeBuf[i] - 128) / 128;
          sumSq += norm * norm;
        }
        const rms = Math.sqrt(sumSq / timeBuf.length);
        if (rms > maxPeakLevel) maxPeakLevel = rms;
        const now = Date.now();

        if (rms > 0.016) {
          if (!speechHeardAt) speechHeardAt = now;
          lastSpeechTs = now;
          speechDurationMs += 120;
          if (lastStatusSpeechState !== 'speaking') {
            lastStatusSpeechState = 'speaking';
            onStatus?.(
              language === 'ne'
                ? '🗣️ आवाज सुन्दैछ... बोल्दै जानुहोस् (सकिएपछि Stop वा एकछिन रोक्नुहोस्)'
                : '🗣️ Hearing your voice... keep speaking (pause or tap Stop when done)'
            );
          }
        } else if (
          speechDurationMs >= 240 &&
          now - startTs >= 1200 &&
          lastSpeechTs > 0 &&
          now - lastSpeechTs >= 1750
        ) {
          triggerStop();
        }
      }, 120);
    }
  } catch {
    // AudioContext optional; manual Stop + 25s max timer always work
  }

  onStatus?.(
    language === 'ne'
      ? '🎤 माइक तयार छ... नेपाली वा English स्पष्ट बोल्नुहोस्'
      : '🎤 Mic ready... speak clearly in English or Nepali'
  );

  if (recorder) {
    try {
      recorder.start(200);
    } catch {
      recorder = null;
      if (!pcmProcessor) {
        releaseTracks();
        cleanupMonitoring();
        onError(
          language === 'ne'
            ? 'यस ब्राउजरमा आवाज रेकर्ड गर्न सकिएन।'
            : 'Audio recording failed in this browser.'
        );
        onEnd();
        return null;
      }
    }
  }

  autoStopTimer = window.setTimeout(() => {
    triggerStop();
  }, 25_000);

  return {
    stop: triggerStop,
  };
}

// ============================================================================
// 5. ENGLISH <-> NEPALI TRANSLATOR (360+ Offline Words + Online AI Sentences)
// ============================================================================

export async function translateEnglishNepali(params: {
  text: string;
  from: StudyLanguage;
  to: StudyLanguage;
}): Promise<TranslationResult> {
  const { text, from, to } = params;
  const trimmed = text.trim();
  if (!trimmed) {
    return {
      translatedText: '',
      pronunciation: '',
      exampleSentence: '',
      from,
      to,
      source: 'offline',
    };
  }

  // Instant Offline Dictionary check for single words / exact phrases (zero lag!)
  const offlineRes = translateOfflineFromDictionary(trimmed, from, to);
  const isShortWord = trimmed.split(/\s+/).length <= 3;

  // If offline dictionary matched an exact word/phrase and we are offline (or it's a single word),
  // return immediately unless Online AI is ready for longer sentences.
  const status =
    Date.now() - currentStatus.checkedAt > 30_000
      ? await refreshOnlineAiStatus()
      : currentStatus;

  if (offlineRes.matched && isShortWord && !status.serverAiReady) {
    return {
      translatedText: offlineRes.translatedText,
      pronunciation: offlineRes.pronunciation,
      exampleSentence: offlineRes.exampleSentence,
      from,
      to,
      source: 'offline',
    };
  }

  if (status.serverAiReady) {
    try {
      const res = await fetch(resolveApiUrl('/api/ai/translate'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: trimmed, from, to }),
      });
      if (res.ok) {
        const data = (await res.json()) as Partial<TranslationResult>;
        if (data.translatedText) {
          return {
            translatedText: data.translatedText,
            pronunciation: data.pronunciation || '',
            exampleSentence: data.exampleSentence || '',
            from,
            to,
            source: 'online_ai',
          };
        }
      }
    } catch {
      // Fallback to offline translator seamlessly
    }
  }

  return {
    translatedText: offlineRes.translatedText,
    pronunciation: offlineRes.pronunciation,
    exampleSentence: offlineRes.exampleSentence,
    from,
    to,
    source: 'offline',
  };
}

// ============================================================================
// 6. OFFLINE GENERAL MATH & KNOWLEDGE FALLBACK + HYBRID ONLINE AI ANSWERER
//    - Online AI works automatically when internet connects!
//    - Offline textbooks + math + GK + 360+ EN↔NE dictionary work without internet!
// ============================================================================

function trySolveOfflineMath(question: string, language: StudyLanguage): HybridAnswerResult | null {
  const q = question.trim();
  const exprMatch = q.match(/(?:what is|calculate|solve|=)?\s*([\d.\s+\-*/×÷x()]{3,40})\s*\??$/i);
  if (exprMatch) {
    const raw = exprMatch[1]
      .replace(/[×x]/gi, '*')
      .replace(/÷/g, '/')
      .replace(/\s+/g, '');
    if (/^[\d.+\-*/()]+$/.test(raw) && /[+\-*/]/.test(raw)) {
      try {
        const result = evaluateSimpleArithmetic(raw);
        if (result !== null && Number.isFinite(result)) {
          const formatted = Number.isInteger(result) ? String(result) : result.toFixed(4).replace(/\.?0+$/, '');
          return {
            foundInTextbook: false,
            textbookAnswer:
              language === 'ne'
                ? `गणित उत्तर: ${raw} = ${formatted}`
                : `Math Answer: ${raw} = ${formatted}`,
            additionalExplanation:
              language === 'ne'
                ? `अफलाइन गणित समाधान: पहिले कोष्ठक (), त्यसपछि गुणन/भाग (*, /), अनि जोड/घटाउ (+, -) गरिन्छ।`
                : `Solved using BODMAS order of operations (Brackets, Division/Multiplication, Addition/Subtraction).`,
            citations: [],
            source: 'offline',
          };
        }
      } catch {
        // ignore
      }
    }
  }
  return null;
}

function evaluateSimpleArithmetic(expr: string): number | null {
  let pos = 0;
  const parseExpr = (): number => {
    let val = parseTerm();
    while (pos < expr.length && (expr[pos] === '+' || expr[pos] === '-')) {
      const op = expr[pos++];
      const right = parseTerm();
      val = op === '+' ? val + right : val - right;
    }
    return val;
  };
  const parseTerm = (): number => {
    let val = parseFactor();
    while (pos < expr.length && (expr[pos] === '*' || expr[pos] === '/')) {
      const op = expr[pos++];
      const right = parseFactor();
      val = op === '*' ? val * right : right === 0 ? NaN : val / right;
    }
    return val;
  };
  const parseFactor = (): number => {
    if (expr[pos] === '(') {
      pos++;
      const val = parseExpr();
      if (expr[pos] === ')') pos++;
      return val;
    }
    let sign = 1;
    if (expr[pos] === '-') {
      sign = -1;
      pos++;
    }
    const start = pos;
    while (pos < expr.length && /[\d.]/.test(expr[pos])) pos++;
    if (start === pos) return NaN;
    return sign * Number(expr.slice(start, pos));
  };
  const out = parseExpr();
  return pos === expr.length ? out : null;
}

const OFFLINE_GK_FACTS: Array<{
  keywords: string[];
  en: string;
  ne: string;
}> = [
  {
    keywords: ['capital of nepal', 'नेपालको राजधानी', 'rajdhani'],
    en: 'Kathmandu is the capital city of Nepal. It is located in the Hilly (Bagmati) region.',
    ne: 'नेपालको राजधानी काठमाडौँ हो। यो बागमती प्रदेशको पहाडी उपत्यकामा अवस्थित छ।',
  },
  {
    keywords: ['highest mountain', 'mount everest', 'सगरमाथा', 'highest peak'],
    en: 'Mount Everest (Sagarmatha) is the highest mountain in the world, located in Nepal, with a height of 8,848.86 meters.',
    ne: 'संसारको सबैभन्दा अग्लो हिमाल सगरमाथा (Mount Everest) हो, जुन नेपालमा पर्छ। यसको उचाइ ८,८४८.८६ मिटर छ।',
  },
  {
    keywords: ['water formula', 'h2o', 'पानीको सूत्र'],
    en: 'The chemical formula of water is H2O (two atoms of Hydrogen and one atom of Oxygen).',
    ne: 'पानीको रासायनिक सूत्र H2O हो (दुई भाग हाइड्रोजन र एक भाग अक्सिजन)।',
  },
  {
    keywords: ['national flower', 'राष्ट्रिय फूल', 'rhododendron', 'लालीगुराँस'],
    en: 'The national flower of Nepal is Rhododendron (Lali Gurans / लालीगुराँस).',
    ne: 'नेपालको राष्ट्रिय फूल लालीगुराँस (Rhododendron) हो।',
  },
  {
    keywords: ['national bird', 'राष्ट्रिय पन्छी', 'danphe', 'डाँफे'],
    en: 'The national bird of Nepal is the Himalayan Monal (Danphe / डाँफे).',
    ne: 'नेपालको राष्ट्रिय पन्छी डाँफे (Danphe) हो।',
  },
  {
    keywords: ['gravity', 'newton', 'गुरुत्वाकर्षण'],
    en: 'Gravity is the natural force by which the Earth pulls all objects toward its center. Sir Isaac Newton explained the law of universal gravitation.',
    ne: 'गुरुत्वाकर्षण त्यो प्राकृतिक बल हो जसले पृथ्वीले सबै वस्तुहरूलाई आफ्नो केन्द्रतिर तान्छ। सर आइज्याक न्युटनले गुरुत्वाकर्षणको नियम पत्ता लगाएका हुन्।',
  },
  {
    keywords: ['computer', 'कम्प्युटर'],
    en: 'A computer is an electronic machine that accepts input data, processes it according to instructions, stores information, and produces accurate output.',
    ne: 'कम्प्युटर एउटा इलेक्ट्रोनिक यन्त्र हो जसले डेटा (Input) लिन्छ, प्रशोधन (Process) गर्छ र सही नतिजा (Output) दिन्छ।',
  },
];

function tryOfflineGeneralKnowledge(question: string, language: StudyLanguage): HybridAnswerResult | null {
  const lower = question.toLowerCase();

  const transMatch = question.match(
    /(?:translate|meaning of|नेपालीमा के भनिन्छ|अर्थ के हो|in nepali|in english)\s*[:\-]?\s*["']?(.+?)["']?\??$/i
  );
  if (transMatch && transMatch[1]) {
    const targetPhrase = transMatch[1]
      .replace(/\b(to nepali|in nepali|to english|in english|नेपालीमा|अङ्ग्रेजीमा)\b/gi, '')
      .trim();
    if (targetPhrase.length >= 2) {
      const isDevanagari = /[\u0900-\u097F]/.test(targetPhrase);
      const t = translateOfflineFromDictionary(
        targetPhrase,
        isDevanagari ? 'ne' : 'en',
        isDevanagari ? 'en' : 'ne'
      );
      if (t.matched) {
        return {
          foundInTextbook: false,
          textbookAnswer: `${targetPhrase} → ${t.translatedText} (${t.pronunciation})`,
          additionalExplanation: t.exampleSentence,
          citations: [],
          source: 'offline',
        };
      }
    }
  }

  for (const fact of OFFLINE_GK_FACTS) {
    if (fact.keywords.some((k) => lower.includes(k))) {
      return {
        foundInTextbook: false,
        textbookAnswer: language === 'ne' ? fact.ne : fact.en,
        additionalExplanation:
          language === 'ne'
            ? `अङ्ग्रेजीमा: ${fact.en}`
            : `In Nepali (नेपालीमा): ${fact.ne}`,
        citations: [],
        source: 'offline',
      };
    }
  }

  return null;
}

export async function askHybridQuestion(params: {
  question: string;
  mode?: string;
  language: StudyLanguage;
  classLevel?: string;
  allChunks: TextChunk[];
  bookId?: string;
  bookTitle?: string;
  chapterId?: string;
  chapterStartPage?: number;
  chapterEndPage?: number;
}): Promise<HybridAnswerResult> {
  const {
    question,
    mode = 'answer',
    language,
    classLevel = 'Grade 1 (कक्षा १)',
    allChunks,
    bookId,
    bookTitle,
    chapterId,
    chapterStartPage,
    chapterEndPage,
  } = params;

  const ranked = retrieveRelevantChunks(allChunks, question, {
    bookId,
    chapterId,
    chapterStartPage,
    chapterEndPage,
    topK: 5,
  });

  const relevantTop = ranked.filter((r, idx) => idx === 0 || r.score >= 0.25).slice(0, 4);
  const localCitations: Citation[] = relevantTop
    .filter((r) => r.score >= 0.25)
    .map(({ chunk }) => ({
      bookTitle: chunk.bookTitle,
      chapterTitle: chunk.chapterTitle || `Page ${chunk.pageNumber}`,
      pageNumber: chunk.pageNumber,
      quote: chunk.text.replace(/\s+/g, ' ').trim().slice(0, 160),
    }));

  const status =
    Date.now() - currentStatus.checkedAt > 30_000
      ? await refreshOnlineAiStatus()
      : currentStatus;

  if (status.serverAiReady) {
    try {
      const res = await fetch(resolveApiUrl('/api/ai/ask'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          language,
          classLevel,
          mode,
          bookTitle,
          contextSnippets: relevantTop.map(({ chunk }) => ({
            bookTitle: chunk.bookTitle,
            chapterTitle: chunk.chapterTitle || `Page ${chunk.pageNumber}`,
            pageNumber: chunk.pageNumber,
            text: chunk.text.slice(0, 850),
          })),
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          textbookAnswer?: string;
          additionalExplanation?: string;
          foundInTextbook?: boolean;
        };
        if (data.textbookAnswer) {
          return {
            foundInTextbook: Boolean(data.foundInTextbook && localCitations.length > 0),
            textbookAnswer: data.textbookAnswer,
            additionalExplanation: data.additionalExplanation || '',
            citations: data.foundInTextbook ? localCitations : [],
            source: 'online_ai',
          };
        }
      }
    } catch {
      // Fall back to offline mode cleanly if network drops mid-request
    }
  }

  const offlineBookAnswer = answerOfflineQuestion({
    question,
    mode,
    language,
    classLevel,
    allChunks,
    bookId,
    chapterId,
    chapterStartPage,
    chapterEndPage,
  });

  if (offlineBookAnswer.foundInTextbook) {
    return {
      ...offlineBookAnswer,
      source: 'offline',
    };
  }

  const mathAns = trySolveOfflineMath(question, language);
  if (mathAns) return mathAns;

  const gkAns = tryOfflineGeneralKnowledge(question, language);
  if (gkAns) return gkAns;

  return {
    ...offlineBookAnswer,
    additionalExplanation:
      language === 'ne'
        ? `${offlineBookAnswer.additionalExplanation}\n\nसुझाव: इन्टरनेट जोड्नेबित्तिकै Online Study Helper स्वतः सक्रिय हुन्छ र जुनसुकै प्रश्नको उत्तर नेपाली वा अङ्ग्रेजीमा दिन्छ।`
        : `${offlineBookAnswer.additionalExplanation}\n\nTip: As soon as internet is connected, Online Study Helper turns on automatically to answer any question outside your textbooks in English or Nepali.`,
    source: 'offline',
  };
}
