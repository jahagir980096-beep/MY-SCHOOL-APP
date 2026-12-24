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
const VOICE_MODE_KEY = 'mss_quran_voice_mode_v1';
const TR_VOICE_LANG_KEY = 'mss_quran_tr_voice_lang_v1';
const LEGACY_AUDIO_CACHE_NAME = 'mss_quran_audio_v1';
const LEGACY_META_STORAGE_KEY = 'mss_quran_audio_meta_v1';
const LEGACY_ENGLISH_SURAH_PREFIX = 'mss_quran_en_surah_v1_';
const STOP_QURAN_AUDIO_EVENT = 'mss:stop-quran-audio';

export type QuranRepeatMode = 'off' | 'ayah' | 'surah';
export type QuranVoiceMode = 'quran-only' | 'quran-translation';
export type QuranTranslationVoiceLang = 'ne' | 'en' | 'ur';
export type QuranPlaybackPhase = 'arabic' | 'translation';

export interface QuranAyahTranslationPack {
  ne?: string;
  ur?: string;
  en?: string;
}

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
  voiceMode: QuranVoiceMode;
  translationVoiceLang: QuranTranslationVoiceLang;
  playbackPhase: QuranPlaybackPhase;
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

export function loadSavedVoiceMode(): QuranVoiceMode {
  try {
    const saved = localStorage.getItem(VOICE_MODE_KEY);
    if (saved === 'quran-translation' || saved === 'quran-only') return saved;
  } catch {
    // ignore
  }
  return 'quran-only';
}

export function saveVoiceMode(mode: QuranVoiceMode): void {
  try {
    localStorage.setItem(VOICE_MODE_KEY, mode);
  } catch {
    // ignore
  }
}

export function loadSavedTranslationVoiceLang(): QuranTranslationVoiceLang {
  try {
    const saved = localStorage.getItem(TR_VOICE_LANG_KEY);
    if (saved === 'ne' || saved === 'en' || saved === 'ur') return saved;
  } catch {
    // ignore
  }
  return 'ne';
}

export function saveTranslationVoiceLang(lang: QuranTranslationVoiceLang): void {
  try {
    localStorage.setItem(TR_VOICE_LANG_KEY, lang);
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

// ---------- PROGRESSIVE FAST ONLINE STREAMING + TRANSLATION VOICE CONTROLLER ----------

const initialOnline = typeof navigator === 'undefined' ? true : navigator.onLine !== false;

let state: QuranPlaybackState = {
  status: initialOnline ? 'idle' : 'offline',
  surahNumber: 1,
  ayahNumber: 1,
  surahAyahCount: 7,
  surahLabel: 'Al-Fatihah',
  reciterId: typeof window !== 'undefined' ? loadSavedReciterId() : DEFAULT_RECITER_ID,
  repeatMode: 'off',
  voiceMode: typeof window !== 'undefined' ? loadSavedVoiceMode() : 'quran-only',
  translationVoiceLang:
    typeof window !== 'undefined' ? loadSavedTranslationVoiceLang() : 'ne',
  playbackPhase: 'arabic',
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
let preloadAudioEl: HTMLAudioElement | null = null;
let preloadedUrl = '';
let listenersBound = false;
let playSeq = 0;
let activeTrUtterance: SpeechSynthesisUtterance | null = null;
let onAyahAdvanceCallback: ((surahNumber: number, ayahNumber: number) => void) | null = null;
let translationResolver:
  | ((surahNumber: number, ayahNumber: number) => QuranAyahTranslationPack | null)
  | null = null;
let lastResolvedTrCache = new Map<string, QuranAyahTranslationPack>();

function emit(patch: Partial<QuranPlaybackState>) {
  state = { ...state, ...patch };
  listeners.forEach((cb) => cb(state));
}

function cancelTranslationSpeech(): void {
  activeTrUtterance = null;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

function preloadNextAyahAudio(
  reciterId: string,
  surahNumber: number,
  ayahNumber: number,
  ayahCount: number
): void {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return;
  if (ayahNumber >= ayahCount) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  const nextUrl = buildAyahAudioUrl(reciterId, surahNumber, ayahNumber + 1);
  if (preloadedUrl === nextUrl) return;
  preloadedUrl = nextUrl;
  try {
    if (!preloadAudioEl) {
      preloadAudioEl = new Audio();
      preloadAudioEl.preload = 'auto';
    }
    preloadAudioEl.src = nextUrl;
  } catch {
    // ignore preload errors
  }
}

function pickBestTranslationVoice(lang: QuranTranslationVoiceLang): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  if (voices.length === 0) return null;

  const preferredPrefixes =
    lang === 'ne'
      ? ['ne-np', 'ne', 'hi-in', 'hi']
      : lang === 'ur'
        ? ['ur-pk', 'ur-in', 'ur', 'ar', 'hi-in', 'hi']
        : ['en-us', 'en-gb', 'en-in', 'en'];

  for (const pref of preferredPrefixes) {
    const exact = voices.find((v) => v.lang.toLowerCase() === pref);
    if (exact) return exact;
    const starts = voices.find((v) => v.lang.toLowerCase().startsWith(pref));
    if (starts) return starts;
  }
  return null;
}

async function resolveTranslationText(
  surahNumber: number,
  ayahNumber: number,
  lang: QuranTranslationVoiceLang
): Promise<string> {
  const key = `${surahNumber}:${ayahNumber}`;
  const fromResolver = translationResolver?.(surahNumber, ayahNumber) || null;
  if (fromResolver) {
    lastResolvedTrCache.set(key, {
      ...lastResolvedTrCache.get(key),
      ...fromResolver,
    });
  }
  const cached = lastResolvedTrCache.get(key) || fromResolver || {};

  if (lang === 'en') {
    if (cached.en?.trim()) return cached.en.trim();
    const enMap = await loadSurahEnglishTranslation(surahNumber);
    const fetched = enMap[ayahNumber]?.trim() || '';
    if (fetched) {
      lastResolvedTrCache.set(key, { ...cached, en: fetched });
      return fetched;
    }
    return '';
  }
  if (lang === 'ur') {
    return (cached.ur || '').trim();
  }
  return (cached.ne || '').trim();
}

function advanceAfterAyahComplete(): void {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    stopQuranAudio(false);
    emit({
      isOnline: false,
      status: 'offline',
      playbackPhase: 'arabic',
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
    emit({ status: 'idle', playbackPhase: 'arabic', currentTime: 0 });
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

  emit({ status: 'idle', playbackPhase: 'arabic', currentTime: 0 });
}

async function speakCurrentAyahTranslation(mySeq: number): Promise<void> {
  if (mySeq !== playSeq) return;
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    advanceAfterAyahComplete();
    return;
  }

  const lang = state.translationVoiceLang;
  emit({
    status: 'playing',
    playbackPhase: 'translation',
    currentTime: state.duration || state.currentTime,
    errorMessage: null,
  });

  const text = await resolveTranslationText(state.surahNumber, state.ayahNumber, lang);
  if (mySeq !== playSeq) return;

  if (!text) {
    advanceAfterAyahComplete();
    return;
  }

  const cleaned = text.replace(/\s+/g, ' ').trim();
  const synth = window.speechSynthesis;
  try {
    synth.cancel();
  } catch {
    // ignore
  }

  await new Promise<void>((resolve) => {
    let finished = false;
    let safetyTimer: number | null = null;
    const done = () => {
      if (finished) return;
      finished = true;
      if (safetyTimer !== null) window.clearTimeout(safetyTimer);
      activeTrUtterance = null;
      resolve();
    };

    try {
      const utt = new SpeechSynthesisUtterance(cleaned);
      activeTrUtterance = utt;
      const pickedVoice = pickBestTranslationVoice(lang);
      if (pickedVoice) {
        utt.voice = pickedVoice;
        utt.lang = pickedVoice.lang;
      } else {
        utt.lang = lang === 'ne' ? 'ne-NP' : lang === 'ur' ? 'ur-PK' : 'en-US';
      }
      utt.rate = lang === 'en' ? 0.96 : 0.92;
      utt.volume = state.muted ? 0 : state.volume;
      utt.onend = done;
      utt.onerror = done;

      // Safety timer in case mobile WebView drops onend callback
      const estMs = Math.max(8_000, Math.min(45_000, cleaned.length * 140));
      safetyTimer = window.setTimeout(done, estMs);

      synth.speak(utt);
    } catch {
      done();
    }
  });

  if (mySeq !== playSeq) return;
  advanceAfterAyahComplete();
}

function getOrCreateAudio(): HTMLAudioElement | null {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
  if (!audioEl) {
    audioEl = new Audio();
    audioEl.preload = 'auto';
    audioEl.volume = state.volume;
    audioEl.muted = state.muted;

    audioEl.addEventListener('loadstart', () => {
      if (audioEl?.src && state.playbackPhase === 'arabic') {
        emit({ status: 'loading', errorMessage: null });
      }
    });
    audioEl.addEventListener('waiting', () => {
      if (state.status === 'playing' && state.playbackPhase === 'arabic') {
        emit({ status: 'loading' });
      }
    });
    audioEl.addEventListener('playing', () => {
      if (state.playbackPhase === 'arabic') {
        emit({ status: 'playing', errorMessage: null });
        preloadNextAyahAudio(
          state.reciterId,
          state.surahNumber,
          state.ayahNumber,
          state.surahAyahCount
        );
      }
    });
    audioEl.addEventListener('pause', () => {
      if (
        state.playbackPhase === 'arabic' &&
        (state.status === 'playing' || state.status === 'loading')
      ) {
        if (audioEl && !audioEl.ended && audioEl.src) {
          emit({ status: 'paused' });
        }
      }
    });
    audioEl.addEventListener('timeupdate', () => {
      if (!audioEl || state.playbackPhase !== 'arabic') return;
      emit({
        currentTime: Number.isFinite(audioEl.currentTime) ? audioEl.currentTime : 0,
        duration: Number.isFinite(audioEl.duration) ? audioEl.duration : state.duration,
      });
    });
    audioEl.addEventListener('loadedmetadata', () => {
      if (!audioEl || state.playbackPhase !== 'arabic') return;
      emit({
        duration: Number.isFinite(audioEl.duration) ? audioEl.duration : 0,
      });
    });
    audioEl.addEventListener('ended', () => {
      handleTrackEnded();
    });
    audioEl.addEventListener('error', () => {
      if (!audioEl?.src || state.playbackPhase !== 'arabic') return;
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
        playbackPhase: 'arabic',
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
  if (state.voiceMode === 'quran-translation') {
    const mySeq = ++playSeq;
    void speakCurrentAyahTranslation(mySeq);
    return;
  }
  advanceAfterAyahComplete();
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

export function setQuranTranslationResolver(
  resolver: ((surahNumber: number, ayahNumber: number) => QuranAyahTranslationPack | null) | null
): void {
  translationResolver = resolver;
}

export function setQuranVoiceMode(mode: QuranVoiceMode): void {
  saveVoiceMode(mode);
  if (mode === 'quran-only' && state.playbackPhase === 'translation') {
    playSeq++;
    cancelTranslationSpeech();
    emit({ voiceMode: mode, playbackPhase: 'arabic' });
    advanceAfterAyahComplete();
    return;
  }
  emit({ voiceMode: mode });
}

export function setQuranTranslationVoiceLang(lang: QuranTranslationVoiceLang): void {
  saveTranslationVoiceLang(lang);
  emit({ translationVoiceLang: lang });
  // Warm English translation early so there is zero pause after the Arabic Ayah ends
  if (lang === 'en' && (state.status === 'playing' || state.status === 'loading')) {
    void loadSurahEnglishTranslation(state.surahNumber);
  }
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
      playbackPhase: 'arabic',
      surahNumber: params.surahNumber,
      ayahNumber: params.ayahNumber,
      surahAyahCount: Math.max(1, params.surahAyahCount),
      surahLabel: params.surahLabel,
      errorMessage: 'Internet disconnected. Quran audio is online-only.',
    });
    return false;
  }

  // Stop any active Voice Assistant / Translation speech immediately so audio never overlaps
  cancelTranslationSpeech();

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

  // Warm English translation in background if user wants English translation voice
  if (state.voiceMode === 'quran-translation' && state.translationVoiceLang === 'en') {
    void loadSurahEnglishTranslation(surahNumber);
  }

  emit({
    status: 'loading',
    playbackPhase: 'arabic',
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
    audio.src = url;
    audio.volume = state.volume;
    audio.muted = state.muted;
    // Do NOT call redundant audio.load() — play() starts progressive streaming immediately!
    await audio.play();
    if (mySeq !== playSeq) return false;
    emit({ status: 'playing', playbackPhase: 'arabic', errorMessage: null });
    preloadNextAyahAudio(reciterId, surahNumber, ayahNumber, ayahCount);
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
  if (state.playbackPhase === 'translation') {
    cancelTranslationSpeech();
    emit({ status: 'paused' });
    return;
  }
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
  if (state.playbackPhase === 'translation' && state.voiceMode === 'quran-translation') {
    const mySeq = ++playSeq;
    void speakCurrentAyahTranslation(mySeq);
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
  cancelTranslationSpeech();
  try {
    await audioEl.play();
    emit({ status: 'playing', playbackPhase: 'arabic', errorMessage: null });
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
  cancelTranslationSpeech();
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
      playbackPhase: 'arabic',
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
  preloadedUrl = '';
  const wasActive = state.status === 'playing' || state.status === 'loading';
  emit({ reciterId });
  if (wasActive && state.playbackPhase === 'arabic') {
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
  if (!audioEl || !Number.isFinite(seconds) || state.playbackPhase !== 'arabic') return;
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
  if (activeTrUtterance) {
    activeTrUtterance.volume = clamped;
  }
  emit({ volume: clamped, muted: clamped === 0 });
}

export function toggleQuranAudioMute(): void {
  const nextMuted = !state.muted;
  if (audioEl) {
    audioEl.muted = nextMuted;
  }
  if (activeTrUtterance) {
    activeTrUtterance.volume = nextMuted ? 0 : state.volume;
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
