/**
 * 100% ONLINE-ONLY VERIFIED HOLY QURAN STREAMING AUDIO ENGINE
 * - Streams authentic Qari MP3 recitations directly from EveryAyah.com (HTTP 200/206 + CORS)
 * - ZERO offline downloads, ZERO Cache Storage, ZERO local audio files, ZERO AI-generated audio
 * - Supports all 114 Surahs & all 6,236 Ayahs with 6 verified Qari voices
 * - Progressive HTMLAudioElement streaming directly over the internet
 * - Mutual stop event bus to prevent audio overlap with the Voice Assistant
 */

export interface QuranReciter {
  id: string;
  nameEn: string;
  nameAr: string;
  nameNe: string;
  style: string;
  bitrate: string;
  everyAyahFolder: string;
  sourceLabel: string;
}

export const QURAN_RECITERS: QuranReciter[] = [
  {
    id: 'alafasy',
    nameEn: 'Mishary Rashid Alafasy',
    nameAr: 'مشاري راشد العفاسي',
    nameNe: 'मिशारी राशिद अल-अफासी',
    style: 'Murattal',
    bitrate: '128 kbps',
    everyAyahFolder: 'Alafasy_128kbps',
    sourceLabel: 'EveryAyah.com',
  },
  {
    id: 'husary',
    nameEn: 'Mahmoud Khalil Al-Husary',
    nameAr: 'محمود خليل الحصري',
    nameNe: 'महमूद खलील अल-हुसरी',
    style: 'Murattal (Learning)',
    bitrate: '128 kbps',
    everyAyahFolder: 'Husary_128kbps',
    sourceLabel: 'EveryAyah.com',
  },
  {
    id: 'abdulbasit',
    nameEn: 'Abdul Basit Abdus Samad',
    nameAr: 'عبد الباسط عبد الصمد',
    nameNe: 'अब्दुल बासित अब्दुस समद',
    style: 'Murattal',
    bitrate: '192 kbps',
    everyAyahFolder: 'Abdul_Basit_Murattal_192kbps',
    sourceLabel: 'EveryAyah.com',
  },
  {
    id: 'sudais',
    nameEn: 'Abdur-Rahman As-Sudais',
    nameAr: 'عبد الرحمن السديس',
    nameNe: 'अब्दुर्रहमान अस-सुदैस',
    style: 'Murattal (Masjid al-Haram)',
    bitrate: '192 kbps',
    everyAyahFolder: 'Abdurrahmaan_As-Sudais_192kbps',
    sourceLabel: 'EveryAyah.com',
  },
  {
    id: 'minshawi',
    nameEn: 'Mohamed Siddiq Al-Minshawi',
    nameAr: 'محمد صديق المنشاوي',
    nameNe: 'मुहम्मद सिद्दीक अल-मिन्शावी',
    style: 'Murattal',
    bitrate: '128 kbps',
    everyAyahFolder: 'Minshawy_Murattal_128kbps',
    sourceLabel: 'EveryAyah.com',
  },
  {
    id: 'maher',
    nameEn: 'Maher Al-Muaiqly',
    nameAr: 'ماهر المعيقلي',
    nameNe: 'माहिर अल-मुऐकली',
    style: 'Murattal',
    bitrate: '128 kbps',
    everyAyahFolder: 'MaherAlMuaiqly128kbps',
    sourceLabel: 'EveryAyah.com',
  },
];

export const DEFAULT_RECITER_ID = 'alafasy';
const SELECTED_RECITER_KEY = 'mss_quran_reciter_v1';
const LEGACY_AUDIO_CACHE_NAME = 'mss_quran_audio_v1';
const LEGACY_META_STORAGE_KEY = 'mss_quran_audio_meta_v1';
const LEGACY_ENGLISH_SURAH_PREFIX = 'mss_quran_en_surah_v1_';
const STOP_QURAN_AUDIO_EVENT = 'mss:stop-quran-audio';

export type QuranRepeatMode = 'off' | 'ayah' | 'surah';

export type QuranPlaybackStatus =
  | 'idle'
  | 'loading'
  | 'playing'
  | 'paused'
  | 'error'
  | 'offline';

export interface QuranPlaybackState {
  status: QuranPlaybackStatus;
  surahNumber: number;
  ayahNumber: number;
  surahAyahCount: number;
  surahLabel: string;
  reciterId: string;
  repeatMode: QuranRepeatMode;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  errorMessage: string | null;
  isOnline: boolean;
  continuousMode: boolean; // true = auto-advance to next Ayah (full Surah playback)
}

export function getReciterById(reciterId: string): QuranReciter {
  return QURAN_RECITERS.find((r) => r.id === reciterId) || QURAN_RECITERS[0];
}

export function loadSavedReciterId(): string {
  try {
    const saved = localStorage.getItem(SELECTED_RECITER_KEY);
    if (saved && QURAN_RECITERS.some((r) => r.id === saved)) return saved;
  } catch {
    // ignore storage errors
  }
  return DEFAULT_RECITER_ID;
}

export function saveReciterId(reciterId: string): void {
  if (!QURAN_RECITERS.some((r) => r.id === reciterId)) return;
  try {
    localStorage.setItem(SELECTED_RECITER_KEY, reciterId);
  } catch {
    // ignore
  }
}

export function buildAyahAudioUrl(
  reciterId: string,
  surahNumber: number,
  ayahNumber: number
): string {
  const reciter = getReciterById(reciterId);
  const s = Math.max(1, Math.min(114, Math.floor(surahNumber)));
  const a = Math.max(1, Math.min(286, Math.floor(ayahNumber)));
  const sPad = String(s).padStart(3, '0');
  const aPad = String(a).padStart(3, '0');
  return `https://everyayah.com/data/${reciter.everyAyahFolder}/${sPad}${aPad}.mp3`;
}

/**
 * One-time cleanup of any legacy offline Quran audio Cache Storage / metadata keys
 * so strictly zero offline Quran audio remains stored on the device.
 */
let legacyPurged = false;
export function purgeLegacyQuranAudioCache(): void {
  if (legacyPurged || typeof window === 'undefined') return;
  legacyPurged = true;
  try {
    if ('caches' in window && window.caches) {
      void window.caches.delete(LEGACY_AUDIO_CACHE_NAME).catch(() => {});
    }
  } catch {
    // ignore
  }
  try {
    window.localStorage.removeItem(LEGACY_META_STORAGE_KEY);
    const toRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(LEGACY_ENGLISH_SURAH_PREFIX)) toRemove.push(k);
    }
    for (const k of toRemove) window.localStorage.removeItem(k);
  } catch {
    // ignore
  }
}

// ---------- VOICE ASSISTANT CONFLICT PREVENTION ----------

export function dispatchStopQuranAudio(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(STOP_QURAN_AUDIO_EVENT));
}

export function subscribeStopQuranAudio(handler: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(STOP_QURAN_AUDIO_EVENT, handler);
  return () => window.removeEventListener(STOP_QURAN_AUDIO_EVENT, handler);
}

// ---------- PROGRESSIVE ONLINE-ONLY STREAMING CONTROLLER ----------

const initialOnline = typeof navigator === 'undefined' ? true : navigator.onLine !== false;

let state: QuranPlaybackState = {
  status: initialOnline ? 'idle' : 'offline',
  surahNumber: 1,
  ayahNumber: 1,
  surahAyahCount: 7,
  surahLabel: 'Al-Fatihah',
  reciterId: typeof window !== 'undefined' ? loadSavedReciterId() : DEFAULT_RECITER_ID,
  repeatMode: 'off',
  currentTime: 0,
  duration: 0,
  volume: 1,
  muted: false,
  errorMessage: null,
  isOnline: initialOnline,
  continuousMode: true,
};

const listeners = new Set<(s: QuranPlaybackState) => void>();
let audioEl: HTMLAudioElement | null = null;
let listenersBound = false;
let playSeq = 0;
let onAyahAdvanceCallback: ((surahNumber: number, ayahNumber: number) => void) | null = null;

function emit(patch: Partial<QuranPlaybackState>) {
  state = { ...state, ...patch };
  listeners.forEach((cb) => cb(state));
}

function getOrCreateAudio(): HTMLAudioElement | null {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
  if (!audioEl) {
    audioEl = new Audio();
    audioEl.preload = 'none'; // strictly progressive stream on play — no pre-downloading
    audioEl.crossOrigin = 'anonymous';
    audioEl.volume = state.volume;
    audioEl.muted = state.muted;

    audioEl.addEventListener('loadstart', () => {
      if (audioEl?.src) {
        emit({ status: 'loading', errorMessage: null });
      }
    });
    audioEl.addEventListener('waiting', () => {
      if (state.status === 'playing') {
        emit({ status: 'loading' });
      }
    });
    audioEl.addEventListener('playing', () => {
      emit({ status: 'playing', errorMessage: null });
    });
    audioEl.addEventListener('pause', () => {
      if (state.status === 'playing' || state.status === 'loading') {
        // Ignore transient pause right before stop/ended
        if (audioEl && !audioEl.ended && audioEl.src) {
          emit({ status: 'paused' });
        }
      }
    });
    audioEl.addEventListener('timeupdate', () => {
      if (!audioEl) return;
      emit({
        currentTime: Number.isFinite(audioEl.currentTime) ? audioEl.currentTime : 0,
        duration: Number.isFinite(audioEl.duration) ? audioEl.duration : state.duration,
      });
    });
    audioEl.addEventListener('loadedmetadata', () => {
      if (!audioEl) return;
      emit({
        duration: Number.isFinite(audioEl.duration) ? audioEl.duration : 0,
      });
    });
    audioEl.addEventListener('ended', () => {
      handleTrackEnded();
    });
    audioEl.addEventListener('error', () => {
      if (!audioEl?.src) return;
      const online = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
      emit({
        status: online ? 'error' : 'offline',
        isOnline: online,
        errorMessage: online
          ? 'Could not stream this Ayah. Check your internet connection or try another Qari.'
          : 'Internet disconnected. Quran audio is online-only.',
      });
    });
  }

  if (!listenersBound && typeof window !== 'undefined') {
    listenersBound = true;
    purgeLegacyQuranAudioCache();

    window.addEventListener('online', () => {
      emit({
        isOnline: true,
        status: state.status === 'offline' ? 'idle' : state.status,
        errorMessage: state.status === 'offline' ? null : state.errorMessage,
      });
    });
    window.addEventListener('offline', () => {
      stopQuranAudio(false);
      emit({
        isOnline: false,
        status: 'offline',
        errorMessage: 'Internet disconnected. Quran audio requires an active online connection.',
      });
    });
    subscribeStopQuranAudio(() => {
      if (state.status === 'playing' || state.status === 'loading') {
        pauseQuranAudio();
      }
    });
  }

  return audioEl;
}

function handleTrackEnded(): void {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    stopQuranAudio(false);
    emit({
      isOnline: false,
      status: 'offline',
      errorMessage: 'Internet disconnected. Quran audio requires an active online connection.',
    });
    return;
  }

  if (state.repeatMode === 'ayah') {
    void streamQuranAyah({
      surahNumber: state.surahNumber,
      ayahNumber: state.ayahNumber,
      surahAyahCount: state.surahAyahCount,
      surahLabel: state.surahLabel,
      continuousMode: state.continuousMode,
    });
    return;
  }

  if (!state.continuousMode) {
    emit({ status: 'idle', currentTime: 0 });
    return;
  }

  if (state.ayahNumber < state.surahAyahCount) {
    const nextAyah = state.ayahNumber + 1;
    onAyahAdvanceCallback?.(state.surahNumber, nextAyah);
    void streamQuranAyah({
      surahNumber: state.surahNumber,
      ayahNumber: nextAyah,
      surahAyahCount: state.surahAyahCount,
      surahLabel: state.surahLabel,
      continuousMode: true,
    });
    return;
  }

  if (state.repeatMode === 'surah') {
    onAyahAdvanceCallback?.(state.surahNumber, 1);
    void streamQuranAyah({
      surahNumber: state.surahNumber,
      ayahNumber: 1,
      surahAyahCount: state.surahAyahCount,
      surahLabel: state.surahLabel,
      continuousMode: true,
    });
    return;
  }

  emit({ status: 'idle', currentTime: 0 });
}

export function getQuranPlaybackState(): QuranPlaybackState {
  return state;
}

export function subscribeQuranPlaybackState(
  cb: (s: QuranPlaybackState) => void
): () => void {
  if (typeof window !== 'undefined') purgeLegacyQuranAudioCache();
  listeners.add(cb);
  cb(state);
  return () => listeners.delete(cb);
}

export function setQuranAyahAdvanceListener(
  cb: ((surahNumber: number, ayahNumber: number) => void) | null
): void {
  onAyahAdvanceCallback = cb;
}

export function syncQuranAudioContext(params: {
  surahNumber: number;
  ayahNumber: number;
  surahAyahCount: number;
  surahLabel: string;
}): void {
  // Only update displayed target when idle/offline/error so active playback isn't overwritten
  if (state.status === 'idle' || state.status === 'offline' || state.status === 'error') {
    emit({
      surahNumber: params.surahNumber,
      ayahNumber: params.ayahNumber,
      surahAyahCount: Math.max(1, params.surahAyahCount),
      surahLabel: params.surahLabel,
    });
  }
}

export async function streamQuranAyah(params: {
  surahNumber: number;
  ayahNumber: number;
  surahAyahCount: number;
  surahLabel: string;
  reciterId?: string;
  continuousMode?: boolean;
}): Promise<boolean> {
  if (typeof window === 'undefined') return false;

  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
  if (!isOnline) {
    emit({
      isOnline: false,
      status: 'offline',
      surahNumber: params.surahNumber,
      ayahNumber: params.ayahNumber,
      surahAyahCount: Math.max(1, params.surahAyahCount),
      surahLabel: params.surahLabel,
      errorMessage: 'Internet disconnected. Quran audio is online-only.',
    });
    return false;
  }

  // Stop any active Voice Assistant / TTS speech immediately so audio never overlaps
  try {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  } catch {
    // ignore
  }

  const audio = getOrCreateAudio();
  if (!audio) {
    emit({
      status: 'error',
      errorMessage: 'HTML5 audio streaming is not supported in this browser.',
    });
    return false;
  }

  const reciterId = params.reciterId || state.reciterId || DEFAULT_RECITER_ID;
  const surahNumber = Math.max(1, Math.min(114, Math.floor(params.surahNumber)));
  const ayahCount = Math.max(1, Math.floor(params.surahAyahCount));
  const ayahNumber = Math.max(1, Math.min(ayahCount, Math.floor(params.ayahNumber)));
  const url = buildAyahAudioUrl(reciterId, surahNumber, ayahNumber);
  const mySeq = ++playSeq;

  emit({
    status: 'loading',
    isOnline: true,
    surahNumber,
    ayahNumber,
    surahAyahCount: ayahCount,
    surahLabel: params.surahLabel,
    reciterId,
    continuousMode: params.continuousMode ?? true,
    currentTime: 0,
    duration: 0,
    errorMessage: null,
  });

  try {
    audio.pause();
    audio.src = url;
    audio.volume = state.volume;
    audio.muted = state.muted;
    audio.load();
    await audio.play();
    if (mySeq !== playSeq) return false;
    emit({ status: 'playing', errorMessage: null });
    return true;
  } catch (err) {
    if (mySeq !== playSeq) return false;
    const onlineNow = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
    const isAbort = err instanceof DOMException && err.name === 'AbortError';
    if (isAbort) return false;
    emit({
      status: onlineNow ? 'error' : 'offline',
      isOnline: onlineNow,
      errorMessage: onlineNow
        ? 'Unable to start online recitation stream. Tap Play/Retry to try again.'
        : 'Internet disconnected. Quran audio is online-only.',
    });
    return false;
  }
}

export function pauseQuranAudio(): void {
  playSeq++;
  if (!audioEl) return;
  try {
    audioEl.pause();
    emit({ status: 'paused' });
  } catch {
    // ignore
  }
}

export async function resumeQuranAudio(): Promise<void> {
  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
  if (!isOnline) {
    emit({
      isOnline: false,
      status: 'offline',
      errorMessage: 'Internet disconnected. Quran audio is online-only.',
    });
    return;
  }
  if (!audioEl || !audioEl.src) {
    await streamQuranAyah({
      surahNumber: state.surahNumber,
      ayahNumber: state.ayahNumber,
      surahAyahCount: state.surahAyahCount,
      surahLabel: state.surahLabel,
      continuousMode: state.continuousMode,
    });
    return;
  }
  try {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
  try {
    await audioEl.play();
    emit({ status: 'playing', errorMessage: null });
  } catch {
    await streamQuranAyah({
      surahNumber: state.surahNumber,
      ayahNumber: state.ayahNumber,
      surahAyahCount: state.surahAyahCount,
      surahLabel: state.surahLabel,
      continuousMode: state.continuousMode,
    });
  }
}

export function stopQuranAudio(resetToIdle = true): void {
  playSeq++;
  if (audioEl) {
    try {
      audioEl.pause();
      audioEl.removeAttribute('src');
      audioEl.load();
    } catch {
      // ignore
    }
  }
  if (resetToIdle) {
    const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
    emit({
      status: isOnline ? 'idle' : 'offline',
      isOnline,
      currentTime: 0,
      duration: 0,
      errorMessage: null,
    });
  }
}

export function setQuranAudioReciter(reciterId: string): void {
  if (!QURAN_RECITERS.some((r) => r.id === reciterId)) return;
  saveReciterId(reciterId);
  const wasActive = state.status === 'playing' || state.status === 'loading';
  emit({ reciterId });
  if (wasActive) {
    void streamQuranAyah({
      surahNumber: state.surahNumber,
      ayahNumber: state.ayahNumber,
      surahAyahCount: state.surahAyahCount,
      surahLabel: state.surahLabel,
      reciterId,
      continuousMode: state.continuousMode,
    });
  }
}

export function cycleQuranRepeatMode(): QuranRepeatMode {
  const next: QuranRepeatMode =
    state.repeatMode === 'off' ? 'ayah' : state.repeatMode === 'ayah' ? 'surah' : 'off';
  emit({ repeatMode: next });
  return next;
}

export function seekQuranAudio(seconds: number): void {
  if (!audioEl || !Number.isFinite(seconds)) return;
  const max = Number.isFinite(audioEl.duration) ? audioEl.duration : state.duration;
  const clamped = Math.max(0, max > 0 ? Math.min(max, seconds) : seconds);
  try {
    audioEl.currentTime = clamped;
    emit({ currentTime: clamped });
  } catch {
    // ignore seek error before metadata
  }
}

export function setQuranAudioVolume(volume: number): void {
  const clamped = Math.max(0, Math.min(1, volume));
  if (audioEl) {
    audioEl.volume = clamped;
    audioEl.muted = clamped === 0;
  }
  emit({ volume: clamped, muted: clamped === 0 });
}

export function toggleQuranAudioMute(): void {
  const nextMuted = !state.muted;
  if (audioEl) {
    audioEl.muted = nextMuted;
  }
  emit({ muted: nextMuted });
}

export function formatQuranTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

// ---------- ONLINE-ONLY ENGLISH TRANSLATION (SAHEEH INTERNATIONAL) ----------
// Kept strictly in runtime memory only (never stored to localStorage or Cache Storage).

const englishSessionCache = new Map<number, Record<number, string>>();

export async function loadSurahEnglishTranslation(
  surahNumber: number
): Promise<Record<number, string>> {
  const s = Math.max(1, Math.min(114, Math.floor(surahNumber)));
  if (englishSessionCache.has(s)) return englishSessionCache.get(s)!;

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {};
  }

  try {
    const res = await fetch(`https://api.alquran.cloud/v1/surah/${s}/en.sahih`, {
      mode: 'cors',
      cache: 'no-store',
    });
    if (!res.ok) return {};
    const json = (await res.json()) as {
      data?: { ayahs?: Array<{ numberInSurah: number; text: string }> };
    };
    const ayahs = json?.data?.ayahs;
    if (!Array.isArray(ayahs) || ayahs.length === 0) return {};
    const map: Record<number, string> = {};
    for (const item of ayahs) {
      if (typeof item.numberInSurah === 'number' && typeof item.text === 'string') {
        map[item.numberInSurah] = item.text.trim();
      }
    }
    englishSessionCache.set(s, map);
    return map;
  } catch {
    return {};
  }
}
