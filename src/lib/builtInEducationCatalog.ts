import { NEPAL_CDC_CLASS_1_TO_10_CATALOG, type NepalCdcCatalogBook } from './nepalCdcCatalog';
import { ALIF_BA_LETTERS, NOORANI_QAIDA_LESSONS } from './urduIslamicData';
import {
  buildBundledIslamicCurriculumCatalogBooks,
  getBundledIslamicCurriculumSpec,
  serializeBundledIslamicCurriculumJson,
} from './islamicBundledBooks';
import {
  ARABI_HINDI_KOSH_BOOK_ID,
  buildArabiHindiKoshCatalogBook,
  serializeArabiHindiKoshOfflineJson,
} from './arabiHindiKoshData';
import type {
  EducationBookChapter,
  EducationCatalogBook,
} from '../types/islamicEducation';

/**
 * Safely inspect whether a Fetch Response or binary buffer is HTML (e.g., Express SPA
 * fallback serving `index.html` when an older Windows `.exe` does not have a newer API route).
 */
export function isHtmlContentType(contentType: string | null | undefined): boolean {
  return /\btext\/html\b|\bapplication\/xhtml\+xml\b/i.test(contentType || '');
}

export function looksLikeHtmlText(text: string): boolean {
  const trimmed = text.trimStart().slice(0, 64).toLowerCase();
  return (
    trimmed.startsWith('<!doctype') ||
    trimmed.startsWith('<html') ||
    trimmed.startsWith('<head') ||
    trimmed.startsWith('<body') ||
    trimmed.startsWith('<meta') ||
    trimmed.startsWith('<script')
  );
}

export function looksLikeHtmlBytes(bytes: ArrayBuffer | Uint8Array): boolean {
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (view.byteLength === 0) return false;
  const sampleLen = Math.min(view.byteLength, 128);
  const sample = new TextDecoder('utf-8', { fatal: false }).decode(view.subarray(0, sampleLen));
  return looksLikeHtmlText(sample);
}

export function isValidPdfBytes(bytes: ArrayBuffer | Uint8Array | null | undefined): boolean {
  if (!bytes) return false;
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (view.byteLength < 512) return false;
  const limit = Math.min(16, view.byteLength - 4);
  for (let i = 0; i <= limit; i++) {
    if (
      view[i] === 0x25 &&
      view[i + 1] === 0x50 &&
      view[i + 2] === 0x44 &&
      view[i + 3] === 0x46
    ) {
      return true;
    }
  }
  return false;
}

export interface SafeJsonResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  isHtmlFallback: boolean;
  errorMessage?: string;
}

/**
 * Parses a Fetch Response as JSON without EVER throwing
 * `Unexpected token '<', "<!doctype "... is not valid JSON`.
 */
export async function safeParseJsonResponse<T = Record<string, unknown>>(
  resp: Response
): Promise<SafeJsonResult<T>> {
  const contentType = resp.headers.get('content-type') || '';
  if (isHtmlContentType(contentType)) {
    return {
      ok: false,
      status: resp.status,
      data: null,
      isHtmlFallback: true,
      errorMessage: 'API route not available on this server version (built-in offline mode active).',
    };
  }

  let rawText = '';
  try {
    rawText = await resp.text();
  } catch (err) {
    return {
      ok: false,
      status: resp.status,
      data: null,
      isHtmlFallback: false,
      errorMessage: err instanceof Error ? err.message : 'Unable to read server response.',
    };
  }

  if (!rawText.trim()) {
    return {
      ok: resp.ok,
      status: resp.status,
      data: null,
      isHtmlFallback: false,
      errorMessage: resp.ok ? undefined : `Server returned empty response (HTTP ${resp.status}).`,
    };
  }

  if (looksLikeHtmlText(rawText)) {
    return {
      ok: false,
      status: resp.status,
      data: null,
      isHtmlFallback: true,
      errorMessage: 'API route not available on this server version (built-in offline mode active).',
    };
  }

  try {
    const parsed = JSON.parse(rawText) as T;
    return {
      ok: resp.ok,
      status: resp.status,
      data: parsed,
      isHtmlFallback: false,
    };
  } catch {
    return {
      ok: false,
      status: resp.status,
      data: null,
      isHtmlFallback: false,
      errorMessage: `Invalid server response (HTTP ${resp.status}).`,
    };
  }
}

const BUILTIN_CREATED_AT = '2026-12-12T00:00:00.000Z';

const BUNDLED_ISLAMIC_BOOK_IDS = new Set([
  'islamic_quran_nepali_complete',
  'islamic_quran_translation_nepali',
  'islamic_amma_para_juz30',
  'islamic_noorani_qaida_urdu',
  ARABI_HINDI_KOSH_BOOK_ID,
]);

export function isBundledIslamicBookId(bookId: string): boolean {
  return BUNDLED_ISLAMIC_BOOK_IDS.has(bookId) || Boolean(getBundledIslamicCurriculumSpec(bookId));
}

/**
 * Matches a unified School CDC book ID (`cdc_g1_math` or `school_cdc_g1_math`)
 * to its official Nepal CDC catalog entry so downloads and reading work even on older `.exe` servers.
 */
export function getCdcFallbackInfoForBookId(bookId: string): NepalCdcCatalogBook | null {
  const clean = bookId.trim();
  const stripped = clean.startsWith('school_') ? clean.slice('school_'.length) : clean;
  return (
    NEPAL_CDC_CLASS_1_TO_10_CATALOG.find(
      (item) => item.id === stripped || item.id === clean || `school_${item.id}` === clean
    ) || null
  );
}

/**
 * Builds the 100% offline client-side catalog of verified built-in Islamic Education books
 * and official Nepal CDC Class 1–10 School Education books (matching `educationHubEngine.ts` IDs).
 * Guarantees Islamic & School/Math books ALWAYS appear even offline or on older Windows `.exe` builds.
 */
export function buildClientBuiltInCatalog(): EducationCatalogBook[] {
  const schoolBooks: EducationCatalogBook[] = NEPAL_CDC_CLASS_1_TO_10_CATALOG.map((cdc, idx) => ({
    id: cdc.id,
    module: 'school',
    classNumber: cdc.gradeNumber,
    classLabel: cdc.classLabelNe,
    subjectId: cdc.subjectName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    subjectName: cdc.subjectName,
    title: cdc.titleEn,
    titleSecondary: cdc.titleNe,
    author: cdc.publisher,
    publisher: cdc.publisher,
    edition: 'Official Nepal CDC Textbook',
    language: cdc.language === 'ne' ? 'ne' : 'en',
    languages: [cdc.language === 'ne' ? 'ne' : 'en'],
    rtl: false,
    bookOrder: idx + 1,
    format: 'pdf',
    fileName: cdc.fileName,
    fileSizeBytes: 0,
    sha256: '',
    version: '1.0.0',
    published: true,
    hasDownloadableFile: true,
    verificationStatus: 'Officially Verified',
    religiousReviewApproved: true,
    chapters: [],
    downloadCount: 0,
    updatedAt: BUILTIN_CREATED_AT,
    createdAt: BUILTIN_CREATED_AT,
    sourceOrigin: 'nepal-cdc',
  }));

  const islamicBooks: EducationCatalogBook[] = [
    {
      id: 'islamic_quran_nepali_complete',
      module: 'islamic',
      classNumber: 1,
      classLabel: 'Islamic Class 1',
      subjectId: 'quran-sharif',
      subjectName: 'Quran Sharif',
      title: 'Holy Quran Sharif (114 Surahs · Complete Arabic + Nepali)',
      titleSecondary: 'القرآن الكريم — पवित्र कुरआन (११४ सूरह)',
      author: 'Medina Mushaf Uthmani / Ahl Al-Hadith Central Society of Nepal',
      publisher: 'Verified Medina Mushaf & Official Nepal Translation',
      edition: 'Verified Complete Offline Edition',
      language: 'ar',
      languages: ['ar', 'ne'],
      rtl: true,
      bookOrder: 1,
      format: 'quran-json',
      fileName: 'completeQuranNepali.json',
      fileSizeBytes: 3_650_000,
      sha256: '',
      version: '1.0.0',
      published: true,
      hasDownloadableFile: true,
      verificationStatus: 'Officially Verified',
      religiousReviewApproved: true,
      religiousReviewNote:
        'Verified Uthmani Arabic Harakat (114 Surahs, 6,236 Ayahs) + Official Nepali Translation ID 108.',
      chapters: [
        { id: 'q_juz_1', number: 1, title: 'Surah Al-Fatihah (1) — Al-Baqarah (2)', titleRtl: 'سورة الفاتحة — البقرة', pageStart: 1 },
        { id: 'q_juz_15', number: 2, title: 'Surah Al-Isra (17) — Al-Kahf (18)', titleRtl: 'سورة الإسراء — الكهف', pageStart: 282 },
        { id: 'q_juz_23', number: 3, title: 'Surah Ya-Sin (36) — Ar-Rahman (55)', titleRtl: 'سورة يس — الرحمن', pageStart: 440 },
        { id: 'q_juz_30', number: 4, title: 'Juz 30: Surah An-Naba (78) — An-Nas (114)', titleRtl: 'جزء عمّ (٧٨–١١٤)', pageStart: 582 },
      ],
      downloadCount: 0,
      updatedAt: BUILTIN_CREATED_AT,
      createdAt: BUILTIN_CREATED_AT,
      builtInView: 'quran-nepali',
      sourceOrigin: 'verified-bundle',
    },
    {
      id: 'islamic_quran_translation_nepali',
      module: 'islamic',
      classNumber: 2,
      classLabel: 'Islamic Class 2',
      subjectId: 'quran-translation',
      subjectName: 'Quran Translation',
      title: 'Quran Translation (Verse-by-Verse Nepali + Uthmani Arabic)',
      titleSecondary: 'ترجمہ قرآن — कुरआन नेपाली अनुवाद',
      author: 'Ahl Al-Hadith Central Society of Nepal',
      publisher: 'Verified Official Nepal Quran Translation',
      edition: 'Complete 6,236 Ayahs Offline Edition',
      language: 'ne',
      languages: ['ne', 'ar'],
      rtl: true,
      bookOrder: 1,
      format: 'quran-json',
      fileName: 'completeQuranNepali.json',
      fileSizeBytes: 3_650_000,
      sha256: '',
      version: '1.0.0',
      published: true,
      hasDownloadableFile: true,
      verificationStatus: 'Officially Verified',
      religiousReviewApproved: true,
      religiousReviewNote:
        'Verified verse-by-verse Nepali Devanagari translation aligned with Medina Mushaf Arabic.',
      chapters: [
        { id: 'qt_1', number: 1, title: "Surah Al-Fatihah (1) — Al-Ma'idah (5)", titleRtl: 'الفاتحة — المائدة' },
        { id: 'qt_2', number: 2, title: "Surah Al-An'am (6) — At-Tawbah (9)", titleRtl: 'الأنعام — التوبة' },
        { id: 'qt_3', number: 3, title: 'Surah Yunus (10) — Al-Ankabut (29)', titleRtl: 'يونس — العنكبوت' },
        { id: 'qt_4', number: 4, title: 'Surah Ar-Rum (30) — An-Nas (114)', titleRtl: 'الروم — الناس' },
      ],
      downloadCount: 0,
      updatedAt: BUILTIN_CREATED_AT,
      createdAt: BUILTIN_CREATED_AT,
      builtInView: 'quran-nepali',
      sourceOrigin: 'verified-bundle',
    },
    {
      id: 'islamic_amma_para_juz30',
      module: 'islamic',
      classNumber: 1,
      classLabel: 'Islamic Class 1',
      subjectId: 'amma-para',
      subjectName: 'Amma Para',
      title: 'Amma Para (30th Juz · 37 Surahs · 564 Ayahs)',
      titleSecondary: 'عمّ پارہ (جزء عمّ) — अम्मा पारा',
      author: 'Medina Mushaf Uthmani / Ahl Al-Hadith Central Society of Nepal',
      publisher: 'Verified 30th Para Study Edition',
      edition: 'Canonical 42-Page Offline Edition',
      language: 'ar',
      languages: ['ar', 'ne'],
      rtl: true,
      bookOrder: 2,
      format: 'amma-para-json',
      fileName: 'ammaParaJuz30.json',
      fileSizeBytes: 340_000,
      sha256: '',
      version: '1.0.0',
      published: true,
      hasDownloadableFile: true,
      verificationStatus: 'Officially Verified',
      religiousReviewApproved: true,
      religiousReviewNote: 'Canonical 37 Surahs (Surah 78 An-Naba to Surah 114 An-Nas) verified.',
      chapters: [
        { id: 'ap_1', number: 1, title: 'Surah An-Naba (78) — Al-Infitar (82)', titleRtl: 'النبأ — الانفطار' },
        { id: 'ap_2', number: 2, title: 'Surah Al-Mutaffifin (83) — Ash-Shams (91)', titleRtl: 'المطففين — الشمس' },
        { id: 'ap_3', number: 3, title: 'Surah Al-Layl (92) — Al-Bayyinah (98)', titleRtl: 'الليل — البينة' },
        { id: 'ap_4', number: 4, title: 'Surah Az-Zalzalah (99) — An-Nas (114)', titleRtl: 'الزلزلة — الناس' },
      ],
      downloadCount: 0,
      updatedAt: BUILTIN_CREATED_AT,
      createdAt: BUILTIN_CREATED_AT,
      builtInView: 'amma-para',
      sourceOrigin: 'verified-bundle',
    },
    {
      id: 'islamic_noorani_qaida_urdu',
      module: 'islamic',
      classNumber: 1,
      classLabel: 'Islamic Class 1',
      subjectId: 'noorani-qaida',
      subjectName: 'Noorani Qaida',
      title: 'Noorani Qaida & Arabic/Urdu Alphabet Primer',
      titleSecondary: 'نورانی قاعدہ اور اردو الف با — नूरानी कायदा',
      author: 'MY SMART SCHOOL Verified Alphabet & Tajweed Primer',
      publisher: 'Offline Foundational Literacy Bundle',
      edition: '1.0.0 Offline Edition',
      language: 'ur',
      languages: ['ar', 'ur', 'ne', 'en'],
      rtl: true,
      bookOrder: 3,
      format: 'qaida-json',
      fileName: 'noorani-qaida-urdu.json',
      fileSizeBytes: 42_000,
      sha256: '',
      version: '1.0.0',
      published: true,
      hasDownloadableFile: true,
      verificationStatus: 'Parent Approved',
      religiousReviewApproved: true,
      religiousReviewNote: 'Standard 29 Arabic & 38 Urdu letters with Makhraj and Harakat lessons.',
      chapters: NOORANI_QAIDA_LESSONS.map((lesson, i) => ({
        id: `qaida_lesson_${lesson.lessonNumber}`,
        number: i + 1,
        title: `${lesson.titleEn} (${lesson.titleNe})`,
        titleRtl: lesson.titleAr,
        summary: lesson.ruleSummary,
      })),
      downloadCount: 0,
      updatedAt: BUILTIN_CREATED_AT,
      createdAt: BUILTIN_CREATED_AT,
      builtInView: 'urdu-qaida',
      sourceOrigin: 'verified-bundle',
    },
  ];

  const extraIslamicBooks = buildBundledIslamicCurriculumCatalogBooks();
  const arabiHindiKoshBook = buildArabiHindiKoshCatalogBook();
  return [...islamicBooks, arabiHindiKoshBook, ...extraIslamicBooks, ...schoolBooks];
}

/**
 * Merges server/cached catalog books with the guaranteed built-in catalog so that
 * verified Islamic books and official School CDC books NEVER disappear.
 */
export function mergeWithBuiltInCatalog(
  incoming: EducationCatalogBook[] | null | undefined
): EducationCatalogBook[] {
  const builtIns = buildClientBuiltInCatalog();
  if (!Array.isArray(incoming) || incoming.length === 0) {
    return builtIns;
  }

  const byId = new Map<string, EducationCatalogBook>();
  for (const item of builtIns) {
    byId.set(item.id, item);
  }
  for (const item of incoming) {
    if (!item || !item.id) continue;
    const base = byId.get(item.id);
    if (base) {
      byId.set(item.id, {
        ...base,
        ...item,
        // Keep downloadable flag true for CDC/bundled items so user can download via CDC fallback
        hasDownloadableFile: item.hasDownloadableFile || base.hasDownloadableFile,
        chapters: item.chapters && item.chapters.length > 0 ? item.chapters : base.chapters,
        builtInView: item.builtInView || base.builtInView,
      });
    } else {
      byId.set(item.id, item);
    }
  }
  return Array.from(byId.values());
}

interface RawQuranJson {
  surahs?: Array<{
    number: number;
    englishName?: string;
    nepaliName?: string;
    arabicName?: string;
    ayahs?: Array<{
      n?: number;
      number?: number;
      a?: string;
      arabic?: string;
      t?: string;
      nepali?: string;
      translation?: string;
    }>;
  }>;
}

/**
 * Loads a bundled Islamic book's structured JSON directly from the local app bundle
 * so reading and offline saving work 100% without `/api/education-hub/*` server routes.
 */
export async function loadBundledIslamicBookBytes(bookId: string): Promise<ArrayBuffer | null> {
  if (!isBundledIslamicBookId(bookId)) return null;

  try {
    if (
      bookId === 'islamic_quran_nepali_complete' ||
      bookId === 'islamic_quran_translation_nepali'
    ) {
      const mod = await import('../data/completeQuranNepali.json');
      const raw = (mod.default || mod) as RawQuranJson;
      const chapters: EducationBookChapter[] = (raw.surahs || []).map((s, idx) => ({
        id: `surah_${s.number}`,
        number: s.number,
        title: `${s.number}. ${s.englishName || `Surah ${s.number}`}${s.nepaliName ? ` (${s.nepaliName})` : ''}`,
        titleRtl: s.arabicName || '',
        pageStart: idx + 1,
        contentRtl: (s.ayahs || [])
          .map((ay) => `(${ay.n ?? ay.number ?? ''}) ${ay.a ?? ay.arabic ?? ''}`)
          .join('\n'),
        translationNe: (s.ayahs || [])
          .map((ay) => `${ay.n ?? ay.number ?? ''}. ${ay.t ?? ay.nepali ?? ay.translation ?? ''}`)
          .join('\n'),
      }));
      const payload = JSON.stringify({
        title:
          bookId === 'islamic_quran_translation_nepali'
            ? 'कुरआन नेपाली अनुवाद — Quran Translation'
            : 'القرآن الكريم — पवित्र कुरआन (Complete Quran Sharif)',
        chapters,
      });
      return new TextEncoder().encode(payload).buffer;
    }

    if (bookId === 'islamic_amma_para_juz30') {
      const mod = await import('../data/ammaParaJuz30.json');
      const raw = (mod.default || mod) as RawQuranJson;
      const chapters: EducationBookChapter[] = (raw.surahs || []).map((s, idx) => ({
        id: `surah_${s.number}`,
        number: s.number,
        title: `${s.number}. ${s.englishName || `Surah ${s.number}`}${s.nepaliName ? ` (${s.nepaliName})` : ''}`,
        titleRtl: s.arabicName || '',
        pageStart: idx + 1,
        contentRtl: (s.ayahs || [])
          .map((ay) => `(${ay.n ?? ay.number ?? ''}) ${ay.a ?? ay.arabic ?? ''}`)
          .join('\n'),
        translationNe: (s.ayahs || [])
          .map((ay) => `${ay.n ?? ay.number ?? ''}. ${ay.t ?? ay.nepali ?? ay.translation ?? ''}`)
          .join('\n'),
      }));
      const payload = JSON.stringify({
        title: 'عمّ پارہ — अम्मा पारा (Juz 30 / Amma Para)',
        chapters,
      });
      return new TextEncoder().encode(payload).buffer;
    }

    if (bookId === 'islamic_noorani_qaida_urdu') {
      const chapters: EducationBookChapter[] = [
        {
          id: 'qaida_lesson_0',
          number: 1,
          title: 'Alif Ba — Arabic & Urdu Alphabet (38 Letters)',
          titleRtl: 'حروفِ تہجی — الف سے یے',
          summary: 'Complete 29 Arabic & 38 Urdu letters with pronunciation and Makhraj guide.',
          contentRtl: ALIF_BA_LETTERS.map((l) => `${l.letter}  (${l.nameUr})`).join('   ·   '),
          content: ALIF_BA_LETTERS.map(
            (l) => `${l.letter} — ${l.nameRoman} (${l.sound}) · ${l.exampleEn} / ${l.exampleNe}`
          ).join('\n'),
        },
        ...NOORANI_QAIDA_LESSONS.map((les, idx) => ({
          id: `qaida_lesson_${les.lessonNumber}`,
          number: idx + 2,
          title: `${les.titleEn} (${les.titleNe})`,
          titleRtl: les.titleAr,
          summary: les.ruleSummary,
          contentRtl: les.tiles.map((t) => t.arabic).join('   ·   '),
          content: les.tiles.map((t) => `${t.arabic} — ${t.roman} (${t.meaning})`).join('\n'),
        })),
      ];
      const payload = JSON.stringify({
        title: 'نورانی قاعدہ اور اردو الف با — Noorani Qaida',
        chapters,
      });
      return new TextEncoder().encode(payload).buffer;
    }
    if (bookId === ARABI_HINDI_KOSH_BOOK_ID) {
      return new TextEncoder().encode(serializeArabiHindiKoshOfflineJson()).buffer;
    }
    const curriculumSpec = getBundledIslamicCurriculumSpec(bookId);
    if (curriculumSpec) {
      const payload = serializeBundledIslamicCurriculumJson(curriculumSpec);
      return new TextEncoder().encode(payload).buffer;
    }
  } catch {
    return null;
  }

  return null;
}
