import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Express, Request, Response } from 'express';
import { NEPAL_CDC_CLASS_1_TO_10_CATALOG } from '../lib/nepalCdcCatalog';
import {
  ISLAMIC_EDUCATION_CATEGORIES,
  getIslamicCategoryById,
  isRtlLanguage,
} from '../lib/islamicEducationCatalog';
import { ALIF_BA_LETTERS, NOORANI_QAIDA_LESSONS } from '../lib/urduIslamicData';
import {
  BUNDLED_ISLAMIC_CURRICULUM_BOOKS,
  buildBundledIslamicCurriculumCatalogBooks,
  serializeBundledIslamicCurriculumJson,
} from '../lib/islamicBundledBooks';
import {
  ARABI_HINDI_KOSH_BOOK_ID,
  buildArabiHindiKoshCatalogBook,
  serializeArabiHindiKoshOfflineJson,
} from '../lib/arabiHindiKoshData';
import type {
  BookContentFormat,
  BookLanguageCode,
  BookVerificationLabel,
  EducationBookChapter,
  EducationCatalogBook,
  EducationModuleId,
} from '../types/islamicEducation';

const VALID_VERIFICATION_LABELS = new Set<BookVerificationLabel>([
  'Officially Verified',
  'Publisher Verified',
  'Parent Approved',
  'Proposed',
  'Awaiting Verification',
]);

const VALID_LANGUAGES = new Set<BookLanguageCode>(['ar', 'ur', 'ne', 'hi', 'en']);

interface PersistedParentCatalogStore {
  version: number;
  customBooks: EducationCatalogBook[];
  downloadCounts: Record<string, number>;
  updatedAt: string;
}

interface ResolvedFileAsset {
  filePath?: string;
  memoryBuffer?: Buffer;
  contentType: string;
  fileName: string;
  sizeBytes: number;
  sha256: string;
}

function sanitizeBookId(raw: string): string {
  const cleaned = String(raw || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
  if (cleaned.length < 2 || cleaned.length > 96) return '';
  return cleaned;
}

function resolveContainedPath(baseDir: string, fileName: string): string | null {
  const safeBase = path.resolve(baseDir);
  const candidate = path.resolve(safeBase, fileName);
  if (candidate !== safeBase && candidate.startsWith(safeBase + path.sep)) {
    return candidate;
  }
  return null;
}

function sha256Buffer(buf: Buffer): string {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function bumpMinorVersion(ver: string): string {
  const parts = String(ver || '1.0.0')
    .split('.')
    .map((p) => Number.parseInt(p, 10) || 0);
  while (parts.length < 3) parts.push(0);
  parts[1] += 1;
  parts[2] = 0;
  return `${parts[0]}.${parts[1]}.${parts[2]}`;
}

export function registerEducationHubRoutes(
  app: Express,
  options: {
    serverDirname: string;
    persistentDataDir: string;
    cdcPdfCacheDir: string;
    requireParentAuth: (req: Request, res: Response) => boolean;
    expressRawPdf: any;
  }
): void {
  const { serverDirname, persistentDataDir, cdcPdfCacheDir, requireParentAuth } = options;

  const hubRootDir = path.join(persistentDataDir, 'education-books');
  const hubFilesDir = path.join(hubRootDir, 'files');
  const hubCoversDir = path.join(hubRootDir, 'covers');
  const storePath = path.join(hubRootDir, 'catalog-store.json');

  const ensureDirs = () => {
    fs.mkdirSync(hubFilesDir, { recursive: true });
    fs.mkdirSync(hubCoversDir, { recursive: true });
  };

  // File hash cache keyed by `${filePath}|${size}|${mtimeMs}` so catalog responses are sub-millisecond
  const fileHashCache = new Map<string, { sizeBytes: number; sha256: string }>();

  const getFileSizeAndHash = (filePath: string): { sizeBytes: number; sha256: string } | null => {
    try {
      if (!fs.existsSync(filePath)) return null;
      const stat = fs.statSync(filePath);
      if (!stat.isFile() || stat.size <= 0) return null;
      const cacheKey = `${filePath}|${stat.size}|${stat.mtimeMs}`;
      const cached = fileHashCache.get(cacheKey);
      if (cached) return cached;
      const hash = crypto.createHash('sha256');
      const fd = fs.openSync(filePath, 'r');
      const chunk = Buffer.allocUnsafe(256 * 1024);
      try {
        let pos = 0;
        while (pos < stat.size) {
          const n = fs.readSync(fd, chunk, 0, chunk.length, pos);
          if (n <= 0) break;
          hash.update(n === chunk.length ? chunk : chunk.subarray(0, n));
          pos += n;
        }
      } finally {
        fs.closeSync(fd);
      }
      const computed = { sizeBytes: stat.size, sha256: hash.digest('hex') };
      fileHashCache.set(cacheKey, computed);
      return computed;
    } catch {
      return null;
    }
  };

  // Pre-build authentic Noorani Qaida & Urdu Alif Ba verified offline JSON payload once
  const qaidaBundlePayload = Buffer.from(
    JSON.stringify({
      id: 'islamic_noorani_qaida_urdu',
      title: 'Noorani Qaida & Urdu Alif Ba Primer',
      titleRtl: 'نورانی قاعدہ اور اردو الف با',
      verified: true,
      alphabetCount: ALIF_BA_LETTERS.length,
      lessonCount: NOORANI_QAIDA_LESSONS.length,
      alphabet: ALIF_BA_LETTERS,
      lessons: NOORANI_QAIDA_LESSONS,
    }),
    'utf8'
  );
  const qaidaBundleSha256 = sha256Buffer(qaidaBundlePayload);

  // Pre-build SHA-256 verified offline JSON buffers for all 19 additional Islamic curriculum books
  const bundledCurriculumAssets = new Map<
    string,
    { buffer: Buffer; sha256: string; fileName: string }
  >();
  for (const spec of BUNDLED_ISLAMIC_CURRICULUM_BOOKS) {
    const buffer = Buffer.from(serializeBundledIslamicCurriculumJson(spec), 'utf8');
    bundledCurriculumAssets.set(spec.id, {
      buffer,
      sha256: sha256Buffer(buffer),
      fileName: `${spec.id}.json`,
    });
  }

  const loadStore = (): PersistedParentCatalogStore => {
    ensureDirs();
    try {
      if (fs.existsSync(storePath)) {
        const parsed = JSON.parse(fs.readFileSync(storePath, 'utf8')) as Partial<PersistedParentCatalogStore>;
        return {
          version: 1,
          customBooks: Array.isArray(parsed.customBooks) ? parsed.customBooks : [],
          downloadCounts:
            parsed.downloadCounts && typeof parsed.downloadCounts === 'object'
              ? parsed.downloadCounts
              : {},
          updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
        };
      }
    } catch {
      // ignore corrupted store and start clean
    }
    return {
      version: 1,
      customBooks: [],
      downloadCounts: {},
      updatedAt: new Date().toISOString(),
    };
  };

  const saveStore = (store: PersistedParentCatalogStore): void => {
    ensureDirs();
    const tmp = `${storePath}.tmp_${Date.now()}`;
    store.updatedAt = new Date().toISOString();
    fs.writeFileSync(tmp, JSON.stringify(store, null, 2), 'utf8');
    fs.renameSync(tmp, storePath);
  };

  const incrementDownloadCount = (bookId: string): void => {
    try {
      const store = loadStore();
      store.downloadCounts[bookId] = (store.downloadCounts[bookId] || 0) + 1;
      saveStore(store);
    } catch {
      // non-fatal stats update
    }
  };

  const resolveSchoolCdcPdfPath = (bookId: string): string | null => {
    const safeId = sanitizeBookId(bookId);
    if (!safeId) return null;
    const candidates = [
      resolveContainedPath(path.join(persistentDataDir, 'pdfs'), `${safeId}.pdf`),
      resolveContainedPath(cdcPdfCacheDir, `${safeId}.pdf`),
      resolveContainedPath(path.resolve(serverDirname, 'cdc-pdf-cache'), `${safeId}.pdf`),
    ];
    for (const c of candidates) {
      if (c && fs.existsSync(c)) return c;
    }
    return null;
  };

  const buildVerifiedBundledIslamicBooks = (
    downloadCounts: Record<string, number>
  ): EducationCatalogBook[] => {
    const out: EducationCatalogBook[] = [];
    const nowIso = '2026-12-12T00:00:00.000Z';

    // 1. Complete Quran Sharif with Nepali Translation (114 Surahs, 6,236 Ayahs)
    const quranPath = path.resolve(serverDirname, 'src', 'data', 'completeQuranNepali.json');
    const quranInfo = getFileSizeAndHash(quranPath);
    if (quranInfo) {
      out.push({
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
        fileSizeBytes: quranInfo.sizeBytes,
        sha256: quranInfo.sha256,
        version: '1.0.0',
        published: true,
        hasDownloadableFile: true,
        verificationStatus: 'Officially Verified',
        religiousReviewApproved: true,
        religiousReviewNote: 'Verified Uthmani Arabic Harakat (114 Surahs, 6,236 Ayahs) + Official Nepali Translation ID 108.',
        chapters: [
          { id: 'q_juz_1', number: 1, title: 'Surah Al-Fatihah (1) — Al-Baqarah (2)', titleRtl: 'سورة الفاتحة — البقرة', pageStart: 1 },
          { id: 'q_juz_15', number: 2, title: 'Surah Al-Isra (17) — Al-Kahf (18)', titleRtl: 'سورة الإسراء — الكهف', pageStart: 282 },
          { id: 'q_juz_23', number: 3, title: 'Surah Ya-Sin (36) — Ar-Rahman (55)', titleRtl: 'سورة يس — الرحمن', pageStart: 440 },
          { id: 'q_juz_30', number: 4, title: 'Juz 30: Surah An-Naba (78) — An-Nas (114)', titleRtl: 'جزء عمّ (٧٨–١١٤)', pageStart: 582 },
        ],
        downloadCount: downloadCounts['islamic_quran_nepali_complete'] || 0,
        updatedAt: nowIso,
        createdAt: nowIso,
        builtInView: 'quran-nepali',
        sourceOrigin: 'verified-bundle',
      });

      // Also expose under Quran Translation category for Class 2 study progression
      out.push({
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
        fileSizeBytes: quranInfo.sizeBytes,
        sha256: quranInfo.sha256,
        version: '1.0.0',
        published: true,
        hasDownloadableFile: true,
        verificationStatus: 'Officially Verified',
        religiousReviewApproved: true,
        religiousReviewNote: 'Verified verse-by-verse Nepali Devanagari translation aligned with Medina Mushaf Arabic.',
        chapters: [
          { id: 'qt_1', number: 1, title: 'Surah Al-Fatihah (1) — Al-Ma\'idah (5)', titleRtl: 'الفاتحة — المائدة' },
          { id: 'qt_2', number: 2, title: 'Surah Al-An\'am (6) — At-Tawbah (9)', titleRtl: 'الأنعام — التوبة' },
          { id: 'qt_3', number: 3, title: 'Surah Yunus (10) — Al-Ankabut (29)', titleRtl: 'يونس — العنكبوت' },
          { id: 'qt_4', number: 4, title: 'Surah Ar-Rum (30) — An-Nas (114)', titleRtl: 'الروم — الناس' },
        ],
        downloadCount: downloadCounts['islamic_quran_translation_nepali'] || 0,
        updatedAt: nowIso,
        createdAt: nowIso,
        builtInView: 'quran-nepali',
        sourceOrigin: 'verified-bundle',
      });
    }

    // 2. Amma Para (30th Juz — 37 Surahs, 564 Ayahs)
    const ammaPath = path.resolve(serverDirname, 'src', 'data', 'ammaParaJuz30.json');
    const ammaInfo = getFileSizeAndHash(ammaPath);
    if (ammaInfo) {
      out.push({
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
        fileSizeBytes: ammaInfo.sizeBytes,
        sha256: ammaInfo.sha256,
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
        downloadCount: downloadCounts['islamic_amma_para_juz30'] || 0,
        updatedAt: nowIso,
        createdAt: nowIso,
        builtInView: 'amma-para',
        sourceOrigin: 'verified-bundle',
      });
    }

    // 3. Noorani Qaida & Urdu Alif Ba Primer
    out.push({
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
      fileSizeBytes: qaidaBundlePayload.length,
      sha256: qaidaBundleSha256,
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
      downloadCount: downloadCounts['islamic_noorani_qaida_urdu'] || 0,
      updatedAt: nowIso,
      createdAt: nowIso,
      builtInView: 'urdu-qaida',
      sourceOrigin: 'verified-bundle',
    });

    // 4. All 19 Verified Offline Islamic Curriculum Books covering all 18 Categories & Classes 1-10
    for (const extraBook of buildBundledIslamicCurriculumCatalogBooks(downloadCounts)) {
      const asset = bundledCurriculumAssets.get(extraBook.id);
      if (asset) {
        out.push({
          ...extraBook,
          fileSizeBytes: asset.buffer.length,
          sha256: asset.sha256,
        });
      }
    }

    // 5. Arabi-Nepali-Urdu Kosh (dli.language.0095 · 279 Pages · Arabic, Nepali, Urdu)
    const koshBook = buildArabiHindiKoshCatalogBook(downloadCounts[ARABI_HINDI_KOSH_BOOK_ID] || 0);
    const koshBuf = Buffer.from(serializeArabiHindiKoshOfflineJson(), 'utf8');
    out.push({
      ...koshBook,
      fileSizeBytes: koshBuf.length,
      sha256: sha256Buffer(koshBuf),
    });

    return out;
  };

  const buildSchoolEducationBooks = (
    downloadCounts: Record<string, number>
  ): EducationCatalogBook[] => {
    const out: EducationCatalogBook[] = [];
    const nowIso = '2026-12-12T00:00:00.000Z';

    NEPAL_CDC_CLASS_1_TO_10_CATALOG.forEach((cdc, idx) => {
      const pdfPath = resolveSchoolCdcPdfPath(cdc.id);
      const info = pdfPath ? getFileSizeAndHash(pdfPath) : null;
      out.push({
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
        fileSizeBytes: info?.sizeBytes || 18 * 1024 * 1024,
        sha256: info?.sha256 || '',
        version: '1.0.0',
        published: true,
        hasDownloadableFile: true,
        verificationStatus: 'Officially Verified',
        religiousReviewApproved: true,
        chapters: [],
        downloadCount: downloadCounts[cdc.id] || 0,
        updatedAt: nowIso,
        createdAt: nowIso,
        sourceOrigin: 'nepal-cdc',
      });
    });

    return out;
  };

  const buildUnifiedCatalog = (includeUnpublished = false): EducationCatalogBook[] => {
    const store = loadStore();
    const schoolBooks = buildSchoolEducationBooks(store.downloadCounts);
    const islamicBundled = buildVerifiedBundledIslamicBooks(store.downloadCounts);

    const customBooks = store.customBooks
      .filter((b) => includeUnpublished || b.published)
      .map((b) => {
        const ext = b.format === 'pdf' ? 'pdf' : 'json';
        const fp = resolveContainedPath(hubFilesDir, `${sanitizeBookId(b.id)}.${ext}`);
        const info = fp ? getFileSizeAndHash(fp) : null;
        return {
          ...b,
          fileSizeBytes: info?.sizeBytes ?? b.fileSizeBytes ?? 0,
          sha256: info?.sha256 || b.sha256 || '',
          hasDownloadableFile: Boolean(info && info.sizeBytes > 16),
          downloadCount: store.downloadCounts[b.id] || b.downloadCount || 0,
        };
      });

    // Merge with custom books overriding same ID if Parent updated an entry
    const byId = new Map<string, EducationCatalogBook>();
    for (const b of [...schoolBooks, ...islamicBundled, ...customBooks]) {
      byId.set(b.id, b);
    }

    return Array.from(byId.values()).sort((a, b) => {
      if (a.module !== b.module) return a.module === 'school' ? -1 : 1;
      if (a.classNumber !== b.classNumber) return a.classNumber - b.classNumber;
      return a.bookOrder - b.bookOrder;
    });
  };

  const resolveDownloadAsset = (bookId: string): { book: EducationCatalogBook; asset: ResolvedFileAsset } | null => {
    const catalog = buildUnifiedCatalog(true);
    const book = catalog.find((b) => b.id === bookId);
    if (!book || !book.hasDownloadableFile) return null;

    // 1. Check Parent-uploaded file first (supports version replacements!)
    const ext = book.format === 'pdf' ? 'pdf' : 'json';
    const customPath = resolveContainedPath(hubFilesDir, `${sanitizeBookId(book.id)}.${ext}`);
    if (customPath && fs.existsSync(customPath)) {
      const info = getFileSizeAndHash(customPath);
      if (info) {
        return {
          book,
          asset: {
            filePath: customPath,
            contentType: book.format === 'pdf' ? 'application/pdf' : 'application/json; charset=utf-8',
            fileName: book.fileName || `${book.id}.${ext}`,
            sizeBytes: info.sizeBytes,
            sha256: info.sha256,
          },
        };
      }
    }

    // 2. Official Nepal CDC School PDFs
    if (book.sourceOrigin === 'nepal-cdc') {
      const cdcPath = resolveSchoolCdcPdfPath(book.id);
      if (cdcPath) {
        const info = getFileSizeAndHash(cdcPath);
        if (info) {
          return {
            book,
            asset: {
              filePath: cdcPath,
              contentType: 'application/pdf',
              fileName: book.fileName || `${book.id}.pdf`,
              sizeBytes: info.sizeBytes,
              sha256: info.sha256,
            },
          };
        }
      }
    }

    // 3. Verified Bundled Islamic Books
    if (book.id === 'islamic_quran_nepali_complete' || book.id === 'islamic_quran_translation_nepali') {
      const qPath = path.resolve(serverDirname, 'src', 'data', 'completeQuranNepali.json');
      const info = getFileSizeAndHash(qPath);
      if (info) {
        return {
          book,
          asset: {
            filePath: qPath,
            contentType: 'application/json; charset=utf-8',
            fileName: 'completeQuranNepali.json',
            sizeBytes: info.sizeBytes,
            sha256: info.sha256,
          },
        };
      }
    }
    if (book.id === 'islamic_amma_para_juz30') {
      const aPath = path.resolve(serverDirname, 'src', 'data', 'ammaParaJuz30.json');
      const info = getFileSizeAndHash(aPath);
      if (info) {
        return {
          book,
          asset: {
            filePath: aPath,
            contentType: 'application/json; charset=utf-8',
            fileName: 'ammaParaJuz30.json',
            sizeBytes: info.sizeBytes,
            sha256: info.sha256,
          },
        };
      }
    }
    if (book.id === 'islamic_noorani_qaida_urdu') {
      return {
        book,
        asset: {
          memoryBuffer: qaidaBundlePayload,
          contentType: 'application/json; charset=utf-8',
          fileName: 'noorani-qaida-urdu.json',
          sizeBytes: qaidaBundlePayload.length,
          sha256: qaidaBundleSha256,
        },
      };
    }

    const curriculumAsset = bundledCurriculumAssets.get(book.id);
    if (curriculumAsset) {
      return {
        book,
        asset: {
          memoryBuffer: curriculumAsset.buffer,
          contentType: 'application/json; charset=utf-8',
          fileName: curriculumAsset.fileName,
          sizeBytes: curriculumAsset.buffer.length,
          sha256: curriculumAsset.sha256,
        },
      };
    }

    if (book.id === ARABI_HINDI_KOSH_BOOK_ID) {
      const koshBuf = Buffer.from(serializeArabiHindiKoshOfflineJson(), 'utf8');
      return {
        book,
        asset: {
          memoryBuffer: koshBuf,
          contentType: 'application/json; charset=utf-8',
          fileName: 'arabi-nepali-urdu-kosh-dli0095.json',
          sizeBytes: koshBuf.length,
          sha256: sha256Buffer(koshBuf),
        },
      };
    }

    return null;
  };

  // ============================================================================
  // PUBLIC / STUDENT IN-APP CATALOG, DOWNLOAD (WITH HTTP RANGE), UPDATES & COVERS
  // ============================================================================

  app.get('/api/education-hub/catalog', (req: Request, res: Response) => {
    try {
      const includeUnpublished = req.query.includeUnpublished === '1';
      if (includeUnpublished && !requireParentAuth(req, res)) {
        return;
      }
      const books = buildUnifiedCatalog(includeUnpublished);
      const schoolBooks = books.filter((b) => b.module === 'school' && b.hasDownloadableFile);
      const islamicBooks = books.filter((b) => b.module === 'islamic' && b.hasDownloadableFile);
      const totalSchoolBytes = schoolBooks.reduce((s, b) => s + b.fileSizeBytes, 0);
      const totalIslamicBytes = islamicBooks.reduce((s, b) => s + b.fileSizeBytes, 0);

      let freeDiskBytes: number | null = null;
      let totalDiskBytes: number | null = null;
      try {
        ensureDirs();
        const stfs = fs.statfsSync(hubRootDir);
        freeDiskBytes = Number(stfs.bavail) * Number(stfs.bsize);
        totalDiskBytes = Number(stfs.blocks) * Number(stfs.bsize);
      } catch {
        // non-fatal on filesystems without statfs
      }

      res.json({
        ok: true,
        categories: ISLAMIC_EDUCATION_CATEGORIES,
        books,
        serverStorage: {
          freeDiskBytes,
          totalDiskBytes,
        },
        summary: {
          totalBooks: books.length,
          downloadableBooks: schoolBooks.length + islamicBooks.length,
          schoolDownloadableCount: schoolBooks.length,
          islamicDownloadableCount: islamicBooks.length,
          totalSchoolBytes,
          totalIslamicBytes,
          totalAllBytes: totalSchoolBytes + totalIslamicBytes,
        },
        checkedAt: new Date().toISOString(),
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Failed to load catalog.' });
    }
  });

  const inflightCdcDownloads = new Map<string, Promise<string | null>>();

  const fetchAndCacheSchoolCdcPdf = async (bookId: string): Promise<string | null> => {
    const existing = resolveSchoolCdcPdfPath(bookId);
    if (existing) return existing;
    const cdcItem = NEPAL_CDC_CLASS_1_TO_10_CATALOG.find((c) => c.id === bookId);
    if (!cdcItem || !cdcItem.pdfUrl) return null;

    const existingPromise = inflightCdcDownloads.get(bookId);
    if (existingPromise) return existingPromise;

    const task = (async () => {
      fs.mkdirSync(cdcPdfCacheDir, { recursive: true });
      const safeId = sanitizeBookId(bookId);
      const targetPath = resolveContainedPath(cdcPdfCacheDir, `${safeId}.pdf`);
      if (!targetPath) return null;
      const tmpPath = `${targetPath}.tmp_${Date.now()}`;
      const MAX_BYTES = 250 * 1024 * 1024;
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 180_000);
        try {
          const resp = await fetch(cdcItem.pdfUrl, {
            redirect: 'follow',
            signal: controller.signal,
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) MY-SMART-SCHOOL/1.0',
              Accept: 'application/pdf,*/*;q=0.8',
            },
          });
          if (!resp.ok) return null;
          let total = 0;
          if (resp.body && typeof (resp.body as unknown as { getReader?: unknown }).getReader === 'function') {
            const reader = resp.body.getReader();
            const ws = fs.createWriteStream(tmpPath);
            try {
              while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                if (value && value.byteLength > 0) {
                  total += value.byteLength;
                  if (total > MAX_BYTES) throw new Error('CDC PDF too large');
                  if (!ws.write(Buffer.from(value))) {
                    await new Promise<void>((r) => ws.once('drain', r));
                  }
                }
              }
              await new Promise<void>((resolve, reject) => {
                ws.on('error', reject);
                ws.end(() => resolve());
              });
            } catch (e) {
              ws.destroy();
              throw e;
            }
          } else {
            const buf = Buffer.from(await resp.arrayBuffer());
            total = buf.length;
            fs.writeFileSync(tmpPath, buf);
          }

          if (total < 1024) return null;
          const fd = fs.openSync(tmpPath, 'r');
          const head = Buffer.alloc(4);
          fs.readSync(fd, head, 0, 4, 0);
          fs.closeSync(fd);
          if (head.toString('ascii') !== '%PDF') return null;

          fs.renameSync(tmpPath, targetPath);
          return targetPath;
        } finally {
          clearTimeout(timer);
        }
      } catch {
        return null;
      } finally {
        try {
          if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
        } catch {
          // ignore cleanup failure
        }
      }
    })();

    inflightCdcDownloads.set(bookId, task);
    try {
      return await task;
    } finally {
      inflightCdcDownloads.delete(bookId);
    }
  };

  app.head('/api/education-hub/books/:bookId/file', async (req: Request, res: Response) => {
    const bookId = sanitizeBookId(String(req.params.bookId || ''));
    const resolved = bookId ? resolveDownloadAsset(bookId) : null;
    if (resolved) {
      res.setHeader('Content-Type', resolved.asset.contentType);
      res.setHeader('Content-Length', String(resolved.asset.sizeBytes));
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('X-Content-SHA256', resolved.asset.sha256);
      res.setHeader('X-Book-Version', resolved.book.version);
      res.setHeader('Cache-Control', 'no-cache');
      res.status(200).end();
      return;
    }

    const cdcItem = bookId ? NEPAL_CDC_CLASS_1_TO_10_CATALOG.find((c) => c.id === bookId) : undefined;
    if (cdcItem?.pdfUrl) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 15_000);
        try {
          const probe = await fetch(cdcItem.pdfUrl, {
            method: 'GET',
            redirect: 'follow',
            signal: controller.signal,
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) MY-SMART-SCHOOL/1.0',
              Range: 'bytes=0-0',
            },
          });
          const cr = probe.headers.get('content-range') || '';
          const totalFromRange = Number(cr.split('/')[1] || 0);
          const totalLen = totalFromRange || Number(probe.headers.get('content-length') || 0);
          if (probe.ok && totalLen > 1024) {
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Length', String(totalLen));
            res.setHeader('Accept-Ranges', 'bytes');
            res.setHeader('X-Book-Version', '1.0.0');
            res.setHeader('Cache-Control', 'no-cache');
            res.status(200).end();
            return;
          }
        } finally {
          clearTimeout(timer);
        }
      } catch {
        // fall through to 404
      }
    }

    res.status(404).end();
  });

  app.get('/api/education-hub/books/:bookId/file', async (req: Request, res: Response) => {
    try {
      const bookId = sanitizeBookId(String(req.params.bookId || ''));
      let resolved = bookId ? resolveDownloadAsset(bookId) : null;
      if (!resolved && bookId) {
        const cached = await fetchAndCacheSchoolCdcPdf(bookId);
        if (cached) {
          resolved = resolveDownloadAsset(bookId);
        }
      }
      if (!resolved) {
        res.status(404).json({ ok: false, error: 'Book file is not available for download yet.' });
        return;
      }

      const { book, asset } = resolved;
      const totalSize = asset.sizeBytes;
      const rangeHeader = typeof req.headers.range === 'string' ? req.headers.range : '';

      res.setHeader('Content-Type', asset.contentType);
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('X-Content-SHA256', asset.sha256);
      res.setHeader('X-Book-Version', book.version);
      res.setHeader('Content-Disposition', `inline; filename="${asset.fileName.replace(/["\r\n]/g, '')}"`);
      res.setHeader('Cache-Control', 'private, max-age=3600');

      if (rangeHeader && rangeHeader.startsWith('bytes=')) {
        const match = rangeHeader.replace(/^bytes=/, '').match(/^(\d*)-(\d*)$/);
        if (!match) {
          res.status(416).setHeader('Content-Range', `bytes */${totalSize}`).end();
          return;
        }
        const start = match[1] ? Number.parseInt(match[1], 10) : 0;
        const end = match[2] ? Math.min(totalSize - 1, Number.parseInt(match[2], 10)) : totalSize - 1;
        if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start > end || start >= totalSize) {
          res.status(416).setHeader('Content-Range', `bytes */${totalSize}`).end();
          return;
        }

        if (start === 0) {
          incrementDownloadCount(book.id);
        }

        const chunkLength = end - start + 1;
        res.status(206);
        res.setHeader('Content-Range', `bytes ${start}-${end}/${totalSize}`);
        res.setHeader('Content-Length', String(chunkLength));

        if (asset.memoryBuffer) {
          res.end(asset.memoryBuffer.subarray(start, end + 1));
        } else if (asset.filePath) {
          const stream = fs.createReadStream(asset.filePath, { start, end });
          stream.on('error', () => {
            if (!res.headersSent) res.status(500).end();
            else res.end();
          });
          stream.pipe(res);
        }
        return;
      }

      incrementDownloadCount(book.id);
      res.status(200);
      res.setHeader('Content-Length', String(totalSize));
      if (asset.memoryBuffer) {
        res.end(asset.memoryBuffer);
      } else if (asset.filePath) {
        const stream = fs.createReadStream(asset.filePath);
        stream.on('error', () => {
          if (!res.headersSent) res.status(500).end();
          else res.end();
        });
        stream.pipe(res);
      }
    } catch (err) {
      if (!res.headersSent) {
        res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Download stream error.' });
      }
    }
  });

  app.get('/api/education-hub/covers/:fileName', (req: Request, res: Response) => {
    const safeName = String(req.params.fileName || '').replace(/[^a-zA-Z0-9._-]/g, '');
    if (!safeName || safeName.includes('..')) {
      res.status(400).end();
      return;
    }
    const target = resolveContainedPath(hubCoversDir, safeName);
    if (!target || !fs.existsSync(target)) {
      res.status(404).end();
      return;
    }
    const lower = safeName.toLowerCase();
    const mime = lower.endsWith('.png')
      ? 'image/png'
      : lower.endsWith('.webp')
        ? 'image/webp'
        : 'image/jpeg';
    res.setHeader('Content-Type', mime);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    fs.createReadStream(target).pipe(res);
  });

  app.post('/api/education-hub/updates/check', (req: Request, res: Response) => {
    try {
      const installedMap: Record<string, { version?: string; sha256?: string }> = {};
      const rawInstalled = req.body?.installed;
      if (Array.isArray(rawInstalled)) {
        for (const item of rawInstalled) {
          if (item && typeof item === 'object' && typeof item.bookId === 'string') {
            installedMap[item.bookId] = {
              version: typeof item.version === 'string' ? item.version : undefined,
              sha256: typeof item.sha256 === 'string' ? item.sha256 : undefined,
            };
          }
        }
      } else if (rawInstalled && typeof rawInstalled === 'object') {
        Object.assign(
          installedMap,
          rawInstalled as Record<string, { version?: string; sha256?: string }>
        );
      }

      const catalog = buildUnifiedCatalog(false).filter((b) => b.hasDownloadableFile);
      const updates: Array<{
        bookId: string;
        module: EducationModuleId;
        title: string;
        classNumber: number;
        subjectName: string;
        oldVersion: string;
        newVersion: string;
        oldSha256: string;
        newSha256: string;
        fileSizeBytes: number;
        updatedAt: string;
        reason: 'version_changed' | 'checksum_changed';
        book: EducationCatalogBook;
      }> = [];

      for (const book of catalog) {
        const local = installedMap[book.id];
        if (!local) continue;
        const versionChanged = Boolean(local.version && local.version !== book.version);
        const hashChanged = Boolean(local.sha256 && book.sha256 && local.sha256 !== book.sha256);
        if (versionChanged || hashChanged) {
          updates.push({
            bookId: book.id,
            module: book.module,
            title: book.title,
            classNumber: book.classNumber,
            subjectName: book.subjectName,
            oldVersion: local.version || '1.0.0',
            newVersion: book.version,
            oldSha256: local.sha256 || '',
            newSha256: book.sha256,
            fileSizeBytes: book.fileSizeBytes,
            updatedAt: book.updatedAt,
            reason: versionChanged ? 'version_changed' : 'checksum_changed',
            book,
          });
        }
      }

      res.json({
        ok: true,
        updatesAvailable: updates.length,
        updates,
        checkedAt: new Date().toISOString(),
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Update check failed.' });
    }
  });

  // ============================================================================
  // PARENT BOOK MANAGEMENT APIs (STRICT EXISTING requireParentAuth!)
  // ============================================================================

  const handleParentSaveBook = (req: Request, res: Response) => {
    if (!requireParentAuth(req, res)) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const moduleVal: EducationModuleId = body.module === 'school' ? 'school' : 'islamic';
      const classNumber = Math.max(1, Math.min(10, Number(body.classNumber) || 1));
      const title = String(body.title || '').trim();
      if (!title || title.length > 200) {
        res.status(400).json({ ok: false, error: 'Book title is required (max 200 characters).' });
        return;
      }

      const rawId = typeof body.id === 'string' && body.id.trim() ? sanitizeBookId(body.id) : '';
      const bookId =
        rawId ||
        `${moduleVal}_book_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`;

      const subjectId = String(body.subjectId || 'general').trim().slice(0, 64);
      const islamicCat = moduleVal === 'islamic' ? getIslamicCategoryById(subjectId) : undefined;
      const subjectName =
        String(body.subjectName || '').trim() ||
        islamicCat?.nameEn ||
        'General Subject';

      const langRaw = String(body.language || (moduleVal === 'islamic' ? 'ur' : 'ne')) as BookLanguageCode;
      const language: BookLanguageCode = VALID_LANGUAGES.has(langRaw) ? langRaw : 'en';
      const languagesInput = Array.isArray(body.languages)
        ? body.languages.filter((l): l is BookLanguageCode => VALID_LANGUAGES.has(l as BookLanguageCode))
        : [];
      const languages: BookLanguageCode[] = languagesInput.length > 0 ? languagesInput : [language];

      const rawVerLabel = String(body.verificationStatus || 'Awaiting Verification') as BookVerificationLabel;
      const verificationStatus: BookVerificationLabel = VALID_VERIFICATION_LABELS.has(rawVerLabel)
        ? rawVerLabel
        : 'Awaiting Verification';

      const religiousReviewApproved =
        moduleVal === 'islamic' ? Boolean(body.religiousReviewApproved) : true;
      let published = Boolean(body.published);
      // Islamic Education requires religious review approval before public publishing
      if (moduleVal === 'islamic' && published && !religiousReviewApproved) {
        published = false;
      }

      const formatRaw = String(body.format || 'pdf') as BookContentFormat;
      const format: BookContentFormat =
        formatRaw === 'chapter-json' || formatRaw === 'pdf' ? formatRaw : 'pdf';

      const rawChapters = Array.isArray(body.chapters) ? body.chapters : [];
      const chapters: EducationBookChapter[] = rawChapters
        .slice(0, 200)
        .map((ch: any, idx: number) => ({
          id: sanitizeBookId(String(ch?.id || `ch_${idx + 1}`)) || `ch_${idx + 1}`,
          number: Number(ch?.number) || idx + 1,
          title: String(ch?.title || `Chapter ${idx + 1}`).trim().slice(0, 200),
          titleRtl: typeof ch?.titleRtl === 'string' ? ch.titleRtl.trim().slice(0, 200) : undefined,
          pageStart: Number.isFinite(Number(ch?.pageStart)) ? Number(ch.pageStart) : undefined,
          pageEnd: Number.isFinite(Number(ch?.pageEnd)) ? Number(ch.pageEnd) : undefined,
          summary: typeof ch?.summary === 'string' ? ch.summary.trim().slice(0, 600) : undefined,
          content: typeof ch?.content === 'string' ? ch.content.slice(0, 20000) : undefined,
          contentRtl: typeof ch?.contentRtl === 'string' ? ch.contentRtl.slice(0, 20000) : undefined,
          translationNe: typeof ch?.translationNe === 'string' ? ch.translationNe.slice(0, 20000) : undefined,
        }));

      const store = loadStore();
      const existingIdx = store.customBooks.findIndex((b) => b.id === bookId);
      const existing = existingIdx >= 0 ? store.customBooks[existingIdx] : null;
      const nowIso = new Date().toISOString();

      const nextVersion =
        typeof body.version === 'string' && /^\d+\.\d+\.\d+$/.test(body.version.trim())
          ? body.version.trim()
          : existing
            ? body.bumpVersion
              ? bumpMinorVersion(existing.version)
              : existing.version
            : '1.0.0';

      const record: EducationCatalogBook = {
        id: bookId,
        module: moduleVal,
        classNumber,
        classLabel: moduleVal === 'islamic' ? `Islamic Class ${classNumber}` : `Class ${classNumber}`,
        subjectId,
        subjectName,
        title,
        titleSecondary: typeof body.titleSecondary === 'string' ? body.titleSecondary.trim().slice(0, 200) : existing?.titleSecondary,
        author: String(body.author || 'Authorized Author').trim().slice(0, 160),
        publisher: String(body.publisher || 'Authorized Publisher').trim().slice(0, 160),
        edition: String(body.edition || '1st Edition').trim().slice(0, 80),
        language,
        languages,
        rtl: languages.some(isRtlLanguage),
        bookOrder: Math.max(1, Math.min(999, Number(body.bookOrder) || existing?.bookOrder || 10)),
        coverImageUrl: existing?.coverImageUrl,
        format,
        fileName: existing?.fileName || `${bookId}.${format === 'pdf' ? 'pdf' : 'json'}`,
        fileSizeBytes: existing?.fileSizeBytes || 0,
        sha256: existing?.sha256 || '',
        version: nextVersion,
        published,
        hasDownloadableFile: existing?.hasDownloadableFile || false,
        verificationStatus,
        religiousReviewApproved,
        religiousReviewNote:
          typeof body.religiousReviewNote === 'string'
            ? body.religiousReviewNote.trim().slice(0, 400)
            : existing?.religiousReviewNote,
        chapters,
        downloadCount: store.downloadCounts[bookId] || existing?.downloadCount || 0,
        updatedAt: nowIso,
        createdAt: existing?.createdAt || nowIso,
        sourceOrigin: 'parent-uploaded',
      };

      // If chapter-json format and chapters contain content, materialize verified downloadable JSON file atomically!
      if (format === 'chapter-json' && chapters.length > 0 && chapters.some((c) => c.content || c.contentRtl)) {
        const jsonBuf = Buffer.from(
          JSON.stringify({
            id: record.id,
            title: record.title,
            titleSecondary: record.titleSecondary,
            module: record.module,
            classNumber: record.classNumber,
            subjectName: record.subjectName,
            language: record.language,
            rtl: record.rtl,
            version: record.version,
            verificationStatus: record.verificationStatus,
            chapters,
          }),
          'utf8'
        );
        const target = resolveContainedPath(hubFilesDir, `${bookId}.json`);
        if (target) {
          const tmp = `${target}.tmp_${Date.now()}`;
          fs.writeFileSync(tmp, jsonBuf);
          fs.renameSync(tmp, target);
          record.fileSizeBytes = jsonBuf.length;
          record.sha256 = sha256Buffer(jsonBuf);
          record.fileName = `${bookId}.json`;
          record.hasDownloadableFile = true;
        }
      }

      if (existingIdx >= 0) {
        store.customBooks[existingIdx] = record;
      } else {
        store.customBooks.push(record);
      }
      saveStore(store);

      res.json({
        ok: true,
        book: record,
        reviewWarning:
          moduleVal === 'islamic' && Boolean(body.published) && !religiousReviewApproved
            ? 'Islamic book saved as draft until Religious Content Review is approved.'
            : null,
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Failed to save book.' });
    }
  };
  app.post('/api/education-hub/parent/books', handleParentSaveBook);
  app.post('/api/education-hub/admin/books', handleParentSaveBook);

  // Upload or replace authorized PDF/JSON file for a Parent-managed book (atomic safe replacement!)
  const handleParentUploadBookFile = (req: Request, res: Response) => {
    if (!requireParentAuth(req, res)) return;
      try {
        const bookId = sanitizeBookId(String(req.params.bookId || ''));
        if (!bookId) {
          res.status(400).json({ ok: false, error: 'Invalid bookId.' });
          return;
        }
        const buf = req.body;
        if (!Buffer.isBuffer(buf) || buf.length < 32) {
          res.status(400).json({ ok: false, error: 'Missing or empty file payload.' });
          return;
        }

        const store = loadStore();
        const idx = store.customBooks.findIndex((b) => b.id === bookId);
        if (idx < 0) {
          res.status(404).json({ ok: false, error: 'Book metadata record not found. Create book metadata first.' });
          return;
        }

        const book = store.customBooks[idx];
        const isPdf = buf.subarray(0, 4).toString('ascii') === '%PDF';
        let detectedFormat: BookContentFormat = 'pdf';
        if (isPdf) {
          detectedFormat = 'pdf';
        } else {
          // Validate JSON format cleanly
          try {
            JSON.parse(buf.toString('utf8'));
            detectedFormat = 'chapter-json';
          } catch {
            res.status(400).json({
              ok: false,
              error: 'Uploaded file must be a valid PDF (%PDF) or valid JSON chapter file.',
            });
            return;
          }
        }

        const ext = detectedFormat === 'pdf' ? 'pdf' : 'json';
        const target = resolveContainedPath(hubFilesDir, `${bookId}.${ext}`);
        if (!target) {
          res.status(400).json({ ok: false, error: 'Invalid storage path.' });
          return;
        }

        // Safe atomic replacement: write temp -> compute SHA-256 -> atomic rename (preserves old valid file until verified!)
        const tmp = `${target}.tmp_${Date.now()}`;
        fs.writeFileSync(tmp, buf);
        const newSha256 = sha256Buffer(buf);
        const hadOldFile = Boolean(book.hasDownloadableFile && book.sha256 && book.sha256 !== newSha256);
        fs.renameSync(tmp, target);

        const nextVersion = hadOldFile ? bumpMinorVersion(book.version) : book.version || '1.0.0';
        const headerFileName = String(req.headers['x-file-name'] || '').replace(/[^a-zA-Z0-9._-]/g, '');

        const updated: EducationCatalogBook = {
          ...book,
          format: detectedFormat,
          fileName: headerFileName || `${bookId}.${ext}`,
          fileSizeBytes: buf.length,
          sha256: newSha256,
          version: nextVersion,
          hasDownloadableFile: true,
          updatedAt: new Date().toISOString(),
        };
        store.customBooks[idx] = updated;
        saveStore(store);

        res.json({
          ok: true,
          book: updated,
          sha256: newSha256,
          sizeBytes: buf.length,
          versionBumped: hadOldFile,
        });
      } catch (err) {
        res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'File upload failed.' });
      }
  };
  app.put('/api/education-hub/parent/books/:bookId/file', options.expressRawPdf, handleParentUploadBookFile);
  app.put('/api/education-hub/admin/books/:bookId/file', options.expressRawPdf, handleParentUploadBookFile);

  // Upload validated cover image (PNG/JPEG/WebP, max 4 MB)
  const handleParentUploadCover = (req: Request, res: Response) => {
    if (!requireParentAuth(req, res)) return;
      try {
        const bookId = sanitizeBookId(String(req.params.bookId || ''));
        if (!bookId) {
          res.status(400).json({ ok: false, error: 'Invalid bookId.' });
          return;
        }
        const buf = req.body;
        if (!Buffer.isBuffer(buf) || buf.length < 64 || buf.length > 4 * 1024 * 1024) {
          res.status(400).json({ ok: false, error: 'Cover image must be between 64 bytes and 4 MB.' });
          return;
        }
        const isPng = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
        const isJpg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
        const isWebp = buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP';
        if (!isPng && !isJpg && !isWebp) {
          res.status(400).json({ ok: false, error: 'Cover must be a valid PNG, JPEG, or WebP image.' });
          return;
        }

        const ext = isPng ? 'png' : isWebp ? 'webp' : 'jpg';
        const fileName = `${bookId}.${ext}`;
        const target = resolveContainedPath(hubCoversDir, fileName);
        if (!target) {
          res.status(400).json({ ok: false, error: 'Invalid cover path.' });
          return;
        }

        const store = loadStore();
        const idx = store.customBooks.findIndex((b) => b.id === bookId);
        if (idx < 0) {
          res.status(404).json({ ok: false, error: 'Book not found.' });
          return;
        }

        fs.writeFileSync(target, buf);
        const coverImageUrl = `/api/education-hub/covers/${encodeURIComponent(fileName)}?v=${Date.now()}`;
        store.customBooks[idx] = {
          ...store.customBooks[idx],
          coverImageUrl,
          updatedAt: new Date().toISOString(),
        };
        saveStore(store);

        res.json({ ok: true, coverImageUrl, book: store.customBooks[idx] });
      } catch (err) {
        res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Cover upload failed.' });
      }
  };
  app.put('/api/education-hub/parent/books/:bookId/cover', options.expressRawPdf, handleParentUploadCover);
  app.put('/api/education-hub/admin/books/:bookId/cover', options.expressRawPdf, handleParentUploadCover);

  const handleParentDeleteBook = (req: Request, res: Response) => {
    if (!requireParentAuth(req, res)) return;
    try {
      const bookId = sanitizeBookId(String(req.params.bookId || ''));
      if (!bookId) {
        res.status(400).json({ ok: false, error: 'Invalid bookId.' });
        return;
      }
      const store = loadStore();
      const idx = store.customBooks.findIndex((b) => b.id === bookId);
      if (idx < 0) {
        res.status(404).json({ ok: false, error: 'Custom book not found.' });
        return;
      }
      store.customBooks.splice(idx, 1);
      saveStore(store);

      // Remove associated custom files safely
      for (const ext of ['pdf', 'json']) {
        const fp = resolveContainedPath(hubFilesDir, `${bookId}.${ext}`);
        if (fp && fs.existsSync(fp)) fs.unlinkSync(fp);
      }
      for (const ext of ['png', 'jpg', 'webp']) {
        const cp = resolveContainedPath(hubCoversDir, `${bookId}.${ext}`);
        if (cp && fs.existsSync(cp)) fs.unlinkSync(cp);
      }

      res.json({ ok: true, deletedId: bookId });
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Delete failed.' });
    }
  };
  app.delete('/api/education-hub/parent/books/:bookId', handleParentDeleteBook);
  app.delete('/api/education-hub/admin/books/:bookId', handleParentDeleteBook);
}
