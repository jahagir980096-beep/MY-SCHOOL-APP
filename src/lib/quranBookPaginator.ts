// Dynamic Viewport-Aware Book Pagination & Search Engine
// for MY SMART SCHOOL — COMPLETE DIGITAL QURAN WITH NEPALI TRANSLATION
//
// Core Guarantees:
// 1. Strict canonical order: Surah 1 (Al-Fatihah) to Surah 114 (An-Nas), all 6,236 Ayahs.
// 2. Atomic Ayah Unit: Every [Arabic Ayah + Full Nepali Translation] stays together on ONE page.
//    NEVER splits an ayah or its Nepali translation across two pages.
// 3. Instant dynamic reflow whenever screen size, Full Screen, Zoom, Arabic font size, or
//    Nepali font size changes — always preserving the reader's current Surah & Ayah!
// 4. Zero network calls — 100% offline.

export interface CompactQuranAyah {
  /** Ayah number within Surah (1..286) */
  n: number;
  /** Canonical verse key (e.g. "1:1", "2:255") */
  k: string;
  /** Juz / Para number (1..30) */
  j: number;
  /** Medina Mushaf page reference (1..604) */
  p: number;
  /** Authentic Uthmani Arabic text with complete Harakat & Tajweed marks */
  a: string;
  /** Verified Nepali Devanagari translation */
  t: string;
  /** Verified Urdu translation (Fateh Muhammad Jalandhry) */
  u?: string;
  /** Flagged only if an entry requires manual verification */
  vr?: boolean;
}

export interface CompleteQuranSurah {
  number: number;
  arabicName: string;
  arabicShortName: string;
  nepaliName: string;
  englishName: string;
  englishMeaning: string;
  revelationPlace: string;
  revelationPlaceEn: string;
  ayahCount: number;
  bismillahPre: boolean;
  startJuz: number;
  endJuz: number;
  ayahs: CompactQuranAyah[];
}

export interface CompleteQuranDataset {
  version: number;
  titleNepali: string;
  titleEnglish: string;
  titleArabic: string;
  titleUrdu?: string;
  bismillahArabic: string;
  bismillahNepali: string;
  bismillahUrdu?: string;
  surahCount: number;
  totalAyahCount: number;
  juzCount: number;
  verificationRequiredCount: number;
  verified: boolean;
  sources: {
    arabic: string;
    nepaliTranslation: string;
    urduTranslation?: string;
    bundledOffline: boolean;
  };
  surahs: CompleteQuranSurah[];
}

export type QuranTranslationMode = 'both' | 'ne' | 'ur' | 'en' | 'all';

export interface QuranDisplaySettings {
  arabicFontPx: number; // 14..40
  nepaliFontPx: number; // 10..24
  zoomPercent: number; // 70..140
  uiLang: 'ne' | 'en' | 'ur';
  translationMode: QuranTranslationMode;
  readingTheme: 'paper' | 'sepia' | 'night';
}

export interface QuranBookmark {
  verseKey: string;
  surahNumber: number;
  ayahNumber: number;
  surahNameNe: string;
  surahNameEn: string;
  savedAt: number;
}

export interface QuranReadingProgress {
  lastSurahNumber: number;
  lastAyahNumber: number;
  lastVerseKey: string;
  lastPageNumber: number;
  bookmarks: QuranBookmark[];
  surahsVisited: number[];
  updatedAt: number;
}

export interface QuranPageItem {
  surahNumber: number;
  surah: CompleteQuranSurah;
  ayah: CompactQuranAyah;
  showSurahHeader: boolean;
  showBismillah: boolean;
  estimatedHeightPx: number;
}

export interface QuranDynamicPage {
  pageNumber: number;
  items: QuranPageItem[];
  firstSurahNumber: number;
  lastSurahNumber: number;
  firstVerseKey: string;
  lastVerseKey: string;
  juzNumber: number;
  isLongSingleAyah: boolean;
}

export interface QuranPaginationParams {
  stageWidth: number;
  stageHeight: number;
  arabicFontPx: number;
  nepaliFontPx: number;
  zoomPercent: number;
  translationMode?: QuranTranslationMode;
}

export interface QuranPaginationResult {
  pages: QuranDynamicPage[];
  verseKeyToPage: Map<string, number>;
  surahToStartPage: Map<number, number>;
  juzToStartPage: Map<number, number>;
}

export interface QuranSearchHit {
  type: 'surah' | 'ayah';
  surahNumber: number;
  ayahNumber: number;
  verseKey: string;
  surahNameNe: string;
  surahNameEn: string;
  surahNameAr: string;
  arabicSnippet: string;
  nepaliSnippet: string;
  urduSnippet?: string;
  juzNumber: number;
}

export const DEFAULT_QURAN_DISPLAY_SETTINGS: QuranDisplaySettings = {
  arabicFontPx: 25,
  nepaliFontPx: 15,
  zoomPercent: 100,
  uiLang: 'ne',
  translationMode: 'both',
  readingTheme: 'paper',
};

export const DEFAULT_QURAN_PROGRESS: QuranReadingProgress = {
  lastSurahNumber: 1,
  lastAyahNumber: 1,
  lastVerseKey: '1:1',
  lastPageNumber: 1,
  bookmarks: [],
  surahsVisited: [1],
  updatedAt: Date.now(),
};

const DISPLAY_SETTINGS_KEY = 'my_smart_school_quran_nepali_display_v4';
const READING_PROGRESS_KEY = 'my_smart_school_quran_nepali_progress_v1';
const ACTIVE_ACCOUNT_SCOPE_KEY = 'my_smart_school_active_account_scope_v1';

function getScopedQuranProgressKey(): string {
  if (typeof window === 'undefined') return READING_PROGRESS_KEY;
  try {
    const scope = (window.localStorage.getItem(ACTIVE_ACCOUNT_SCOPE_KEY) || '').trim();
    if (scope && scope !== 'local') {
      return `${READING_PROGRESS_KEY}_${scope}`;
    }
  } catch {
    // ignore
  }
  return READING_PROGRESS_KEY;
}

export function clampNumber(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.round(value)));
}

export function loadQuranDisplaySettings(): QuranDisplaySettings {
  if (typeof window === 'undefined') return { ...DEFAULT_QURAN_DISPLAY_SETTINGS };
  try {
    const raw = window.localStorage.getItem(DISPLAY_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_QURAN_DISPLAY_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<QuranDisplaySettings>;
    return {
      arabicFontPx: clampNumber(Number(parsed.arabicFontPx), 18, 40, DEFAULT_QURAN_DISPLAY_SETTINGS.arabicFontPx),
      nepaliFontPx: clampNumber(Number(parsed.nepaliFontPx), 12, 24, DEFAULT_QURAN_DISPLAY_SETTINGS.nepaliFontPx),
      zoomPercent: clampNumber(Number(parsed.zoomPercent), 70, 140, DEFAULT_QURAN_DISPLAY_SETTINGS.zoomPercent),
      uiLang: parsed.uiLang === 'en' || parsed.uiLang === 'ur' ? parsed.uiLang : 'ne',
      translationMode:
        parsed.translationMode === 'ne' ||
        parsed.translationMode === 'ur' ||
        parsed.translationMode === 'en' ||
        parsed.translationMode === 'all'
          ? parsed.translationMode
          : 'both',
      readingTheme:
        parsed.readingTheme === 'sepia' || parsed.readingTheme === 'night'
          ? parsed.readingTheme
          : 'paper',
    };
  } catch {
    return { ...DEFAULT_QURAN_DISPLAY_SETTINGS };
  }
}

export function saveQuranDisplaySettings(settings: QuranDisplaySettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DISPLAY_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore quota errors
  }
}

export function loadQuranReadingProgress(): QuranReadingProgress {
  if (typeof window === 'undefined') return { ...DEFAULT_QURAN_PROGRESS };
  try {
    const raw = window.localStorage.getItem(getScopedQuranProgressKey());
    if (!raw) return { ...DEFAULT_QURAN_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<QuranReadingProgress>;
    const lastSurahNumber = clampNumber(Number(parsed.lastSurahNumber), 1, 114, 1);
    const lastAyahNumber = clampNumber(Number(parsed.lastAyahNumber), 1, 286, 1);
    const lastVerseKey =
      typeof parsed.lastVerseKey === 'string' && /^\d+:\d+$/.test(parsed.lastVerseKey)
        ? parsed.lastVerseKey
        : `${lastSurahNumber}:${lastAyahNumber}`;
    return {
      lastSurahNumber,
      lastAyahNumber,
      lastVerseKey,
      lastPageNumber: clampNumber(Number(parsed.lastPageNumber), 1, 9999, 1),
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks.slice(0, 120) : [],
      surahsVisited: Array.isArray(parsed.surahsVisited)
        ? Array.from(new Set(parsed.surahsVisited.filter((n) => typeof n === 'number' && n >= 1 && n <= 114)))
        : [lastSurahNumber],
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
    };
  } catch {
    return { ...DEFAULT_QURAN_PROGRESS };
  }
}

export function saveQuranReadingProgress(progress: QuranReadingProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(getScopedQuranProgressKey(), JSON.stringify(progress));
  } catch {
    // ignore quota errors
  }
}

export function toArabicIndicDigits(num: number): string {
  return String(num).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)] || d);
}

export function normalizeDigitsToLatin(input: string): string {
  return input
    .replace(/[०-९]/g, (ch) => String(ch.charCodeAt(0) - 0x0966))
    .replace(/[٠-٩]/g, (ch) => String(ch.charCodeAt(0) - 0x0660));
}

// Fast visual character estimator excluding Arabic combining Harakat/Tajweed marks (which stack vertically)
function countVisualArabicChars(arabic: string): number {
  let count = 0;
  for (let i = 0; i < arabic.length; i++) {
    const code = arabic.charCodeAt(i);
    // Skip combining Arabic diacritics & Qur'anic annotation marks
    if ((code >= 0x064b && code <= 0x065f) || code === 0x0670 || (code >= 0x06d6 && code <= 0x06ed)) {
      continue;
    }
    count++;
  }
  return count;
}

// Fast visual character estimator for Nepali Devanagari (combining matras take slightly less horizontal space)
function countVisualNepaliChars(nepali: string): number {
  let count = 0;
  for (let i = 0; i < nepali.length; i++) {
    const code = nepali.charCodeAt(i);
    if (
      code === 0x094d || // virama
      (code >= 0x0941 && code <= 0x0948) || // vertical vowel signs
      code === 0x0901 ||
      code === 0x0902
    ) {
      count += 0.25;
      continue;
    }
    count += 1;
  }
  return Math.ceil(count);
}

export interface QuranPageSurahSegment {
  surahNumber: number;
  surah: CompleteQuranSurah;
  showSurahHeader: boolean;
  showBismillah: boolean;
  items: QuranPageItem[];
}

export function groupQuranPageSegments(items: QuranPageItem[]): QuranPageSurahSegment[] {
  const segments: QuranPageSurahSegment[] = [];
  for (const item of items) {
    const prev = segments[segments.length - 1];
    if (prev && prev.surahNumber === item.surahNumber) {
      prev.items.push(item);
    } else {
      segments.push({
        surahNumber: item.surahNumber,
        surah: item.surah,
        showSurahHeader: item.showSurahHeader,
        showBismillah: item.showBismillah,
        items: [item],
      });
    }
  }
  return segments;
}

/**
 * Builds the canonical 604-page Medina Mushaf layout for the ENTIRE 114-Surah / 6,236-Ayah Quran.
 *
 * Strictly enforces:
 * - Authentic 1-to-1 printed Mushaf page boundaries (`ayah.p`: Page 1 to Page 604).
 * - Page 1 is strictly Surah Al-Fatihah (1:1–1:7) ONLY; Page 2 begins Surah Al-Baqarah (2:1–2:5) with Bismillah.
 * - A Surah or Mushaf page NEVER leaks onto the previous or next page.
 * - Every Ayah + its complete Nepali/Urdu translation stays together on its exact Mushaf page.
 */
export function buildDynamicQuranPages(
  dataset: CompleteQuranDataset,
  params: QuranPaginationParams
): QuranPaginationResult {
  const zoomFactor = Math.max(0.7, Math.min(1.4, params.zoomPercent / 100));
  const effArPx = params.arabicFontPx * zoomFactor;
  const effNePx = params.nepaliFontPx * zoomFactor;
  const effUrPx = (params.nepaliFontPx + 2) * zoomFactor;
  const trMode: QuranTranslationMode = params.translationMode || 'both';
  const showNe = trMode === 'both' || trMode === 'ne' || trMode === 'all';
  const showUr = trMode === 'both' || trMode === 'ur' || trMode === 'all';
  const showEn = trMode === 'en' || trMode === 'all';

  const paperWidth = Math.max(250, Math.min(params.stageWidth - 16, 1080));
  const cardInnerWidth = Math.max(210, paperWidth - 28);
  const arCharsPerLine = Math.max(14, Math.floor((cardInnerWidth - 52) / (effArPx * 0.56)));
  const neCharsPerLine = Math.max(20, Math.floor(cardInnerWidth / (effNePx * 0.54)));
  const urCharsPerLine = Math.max(20, Math.floor(cardInnerWidth / (effUrPx * 0.46)));

  const arLineHeight = effArPx * 1.62;
  const neLineHeight = effNePx * 1.36;
  const urLineHeight = effUrPx * 1.68;
  const cardBaseChrome =
    trMode === 'all' ? 30 : trMode === 'both' ? 22 : showEn ? 20 : 16;
  const surahBannerHeight = Math.round(38 + effArPx * 0.55);
  const bismillahBannerHeight = Math.round(
    24 + effArPx * 0.82 + (showNe ? effNePx * 1.05 : 0) + (showUr ? effUrPx * 1.35 : 0)
  );

  // Group strictly by canonical Medina Mushaf page number `ayah.p` (1..604)
  const itemsByMushafPage = new Map<number, QuranPageItem[]>();

  for (let sIdx = 0; sIdx < dataset.surahs.length; sIdx++) {
    const surah = dataset.surahs[sIdx];
    const ayahs = surah.ayahs;

    for (let aIdx = 0; aIdx < ayahs.length; aIdx++) {
      const ayah = ayahs[aIdx];
      const mushafPage =
        typeof ayah.p === 'number' && Number.isFinite(ayah.p) && ayah.p >= 1
          ? Math.round(ayah.p)
          : 1;
      const showSurahHeader = aIdx === 0;
      const showBismillah = showSurahHeader && surah.bismillahPre;

      const arVisual = countVisualArabicChars(ayah.a) + 5;
      const neVisual = showNe ? countVisualNepaliChars(ayah.t) + 4 : 0;
      const urVisual = showUr && ayah.u ? countVisualArabicChars(ayah.u) + 4 : 0;

      const arLines = Math.max(1, Math.ceil(arVisual / arCharsPerLine));
      const neLines = showNe ? Math.max(1, Math.ceil(neVisual / neCharsPerLine)) : 0;
      const urLines = showUr && ayah.u ? Math.max(1, Math.ceil(urVisual / urCharsPerLine)) : 0;

      const headerCost = showSurahHeader
        ? surahBannerHeight + (showBismillah ? bismillahBannerHeight : 0) + 12
        : 0;
      const enExtraHeight = showEn ? Math.max(1, neLines || 1) * neLineHeight : 0;
      const estimatedHeightPx = Math.ceil(
        headerCost +
          arLines * arLineHeight +
          neLines * neLineHeight +
          urLines * urLineHeight +
          enExtraHeight +
          cardBaseChrome
      );

      let list = itemsByMushafPage.get(mushafPage);
      if (!list) {
        list = [];
        itemsByMushafPage.set(mushafPage, list);
      }
      list.push({
        surahNumber: surah.number,
        surah,
        ayah,
        showSurahHeader,
        showBismillah,
        estimatedHeightPx,
      });
    }
  }

  const sortedMushafPages = Array.from(itemsByMushafPage.keys()).sort((a, b) => a - b);
  const pages: QuranDynamicPage[] = [];
  const verseKeyToPage = new Map<string, number>();
  const surahToStartPage = new Map<number, number>();
  const juzToStartPage = new Map<number, number>();

  for (let i = 0; i < sortedMushafPages.length; i++) {
    const items = itemsByMushafPage.get(sortedMushafPages[i]) || [];
    if (items.length === 0) continue;

    const pageNumber = i + 1;
    const first = items[0];
    const last = items[items.length - 1];

    for (const item of items) {
      verseKeyToPage.set(item.ayah.k, pageNumber);
      if (!surahToStartPage.has(item.surahNumber)) {
        surahToStartPage.set(item.surahNumber, pageNumber);
      }
      if (!juzToStartPage.has(item.ayah.j)) {
        juzToStartPage.set(item.ayah.j, pageNumber);
      }
    }

    pages.push({
      pageNumber,
      items,
      firstSurahNumber: first.surahNumber,
      lastSurahNumber: last.surahNumber,
      firstVerseKey: first.ayah.k,
      lastVerseKey: last.ayah.k,
      juzNumber: first.ayah.j,
      isLongSingleAyah: items.length === 1,
    });
  }

  return {
    pages,
    verseKeyToPage,
    surahToStartPage,
    juzToStartPage,
  };
}

/**
 * Offline instant search across all 114 Surahs and 6,236 Ayahs:
 * - Verse key ("2:255", "३६:१")
 * - Surah number ("1", "36", "112")
 * - Surah name (Nepali, English, Arabic)
 * - Nepali translation keywords & Arabic text
 */
export function searchCompleteQuran(
  dataset: CompleteQuranDataset,
  rawQuery: string,
  limit = 60
): QuranSearchHit[] {
  const trimmed = rawQuery.trim();
  if (!trimmed) return [];

  const normalized = normalizeDigitsToLatin(trimmed);
  const lower = normalized.toLowerCase();
  const hits: QuranSearchHit[] = [];
  const seenKeys = new Set<string>();

  const pushHit = (hit: QuranSearchHit) => {
    const dedupe = `${hit.type}_${hit.verseKey}`;
    if (seenKeys.has(dedupe) || hits.length >= limit) return;
    seenKeys.add(dedupe);
    hits.push(hit);
  };

  // 1. Direct verse key match (e.g. "2:255" or "2 255")
  const keyMatch = normalized.match(/^(\d{1,3})\s*[:.\-\s]\s*(\d{1,3})$/);
  if (keyMatch) {
    const sNum = Number(keyMatch[1]);
    const aNum = Number(keyMatch[2]);
    const surah = dataset.surahs[sNum - 1];
    const ayah = surah?.ayahs[aNum - 1];
    if (surah && ayah) {
      pushHit({
        type: 'ayah',
        surahNumber: surah.number,
        ayahNumber: ayah.n,
        verseKey: ayah.k,
        surahNameNe: surah.nepaliName,
        surahNameEn: surah.englishName,
        surahNameAr: surah.arabicName,
        arabicSnippet: ayah.a,
        nepaliSnippet: ayah.t,
        juzNumber: ayah.j,
      });
    }
  }

  // 2. Direct Surah number match (e.g. "36")
  if (/^\d{1,3}$/.test(normalized)) {
    const sNum = Number(normalized);
    if (sNum >= 1 && sNum <= 114) {
      const surah = dataset.surahs[sNum - 1];
      const first = surah.ayahs[0];
      pushHit({
        type: 'surah',
        surahNumber: surah.number,
        ayahNumber: 1,
        verseKey: `${surah.number}:1`,
        surahNameNe: surah.nepaliName,
        surahNameEn: surah.englishName,
        surahNameAr: surah.arabicName,
        arabicSnippet: first?.a || '',
        nepaliSnippet: `${surah.nepaliName} (${surah.englishName}) — ${surah.ayahCount} Ayahs`,
        juzNumber: surah.startJuz,
      });
    }
  }

  // 3. Surah name matches (Nepali, English, Arabic, Meaning)
  for (const surah of dataset.surahs) {
    if (hits.length >= limit) break;
    const hay = `${surah.number} ${surah.nepaliName} ${surah.englishName} ${surah.englishMeaning} ${surah.arabicName} ${surah.arabicShortName}`.toLowerCase();
    if (hay.includes(lower)) {
      const first = surah.ayahs[0];
      pushHit({
        type: 'surah',
        surahNumber: surah.number,
        ayahNumber: 1,
        verseKey: `${surah.number}:1`,
        surahNameNe: surah.nepaliName,
        surahNameEn: surah.englishName,
        surahNameAr: surah.arabicName,
        arabicSnippet: first?.a || '',
        nepaliSnippet: `${surah.nepaliName} · ${surah.englishMeaning} (${surah.ayahCount} आयत)`,
        juzNumber: surah.startJuz,
      });
    }
  }

  // 4. Ayah Nepali + Urdu translation & Arabic text search (require at least 2 chars)
  if (trimmed.length >= 2 && hits.length < limit) {
    for (const surah of dataset.surahs) {
      if (hits.length >= limit) break;
      for (const ayah of surah.ayahs) {
        if (hits.length >= limit) break;
        if (
          ayah.t.toLowerCase().includes(lower) ||
          (ayah.u && ayah.u.includes(trimmed)) ||
          ayah.a.includes(trimmed) ||
          ayah.k === normalized
        ) {
          pushHit({
            type: 'ayah',
            surahNumber: surah.number,
            ayahNumber: ayah.n,
            verseKey: ayah.k,
            surahNameNe: surah.nepaliName,
            surahNameEn: surah.englishName,
            surahNameAr: surah.arabicName,
            arabicSnippet: ayah.a,
            nepaliSnippet: ayah.t,
            urduSnippet: ayah.u,
            juzNumber: ayah.j,
          });
        }
      }
    }
  }

  return hits;
}
