import { CDC_PRIMARY_BUNDLED_BOOKS } from './cdcBooksPrimary';
import { CDC_LOWER_SEC_BUNDLED_BOOKS } from './cdcBooksLowerSec';
import { CDC_SEC_BUNDLED_BOOKS } from './cdcBooksSec';
import type { CdcBundledBook } from './cdcTextbookTypes';
import {
  NEPAL_CDC_CLASS_1_TO_10_CATALOG,
  type NepalCdcCatalogBook,
} from './nepalCdcCatalog';
import { toNepaliClassLabel } from './classroomLogic';
import { dbDeleteMany, dbGetAll, dbPut, dbPutMany } from './localDb';
import type { Book, Chapter, TextChunk } from '../types';
import type { EducationBookChapter } from '../types/islamicEducation';

export const ALL_BUNDLED_CDC_TEXTBOOKS: CdcBundledBook[] = [
  ...CDC_PRIMARY_BUNDLED_BOOKS,
  ...CDC_LOWER_SEC_BUNDLED_BOOKS,
  ...CDC_SEC_BUNDLED_BOOKS,
];

const BY_ID_MAP = new Map<string, CdcBundledBook>();
for (const book of ALL_BUNDLED_CDC_TEXTBOOKS) {
  BY_ID_MAP.set(book.id, book);
}

/**
 * Resolves ANY CDC book reference (canonical id `cdc_g1_nepali`, `school_cdc_g1_nepali`,
 * fileName, or Nepali/English title) to its 100%-offline illustrated textbook bundle.
 */
export function getBundledCdcTextbook(
  bookIdOrMeta?: string | null,
  meta?: { fileName?: string; title?: string }
): CdcBundledBook | null {
  const candidates: string[] = [];
  if (bookIdOrMeta) {
    const clean = bookIdOrMeta.trim();
    candidates.push(clean);
    if (clean.startsWith('school_')) {
      candidates.push(clean.slice('school_'.length));
    }
  }

  for (const id of candidates) {
    const direct = BY_ID_MAP.get(id);
    if (direct) return direct;
  }

  const fnLower = (meta?.fileName || '').trim().toLowerCase();
  const titleLower = (meta?.title || '').trim().toLowerCase();

  if (fnLower || titleLower) {
    const matchedCatalog = NEPAL_CDC_CLASS_1_TO_10_CATALOG.find(
      (cat) =>
        (fnLower && cat.fileName.toLowerCase() === fnLower) ||
        (titleLower &&
          (cat.titleNe.toLowerCase() === titleLower ||
            cat.titleEn.toLowerCase() === titleLower ||
            titleLower.includes(cat.titleNe.toLowerCase())))
    );
    if (matchedCatalog) {
      return BY_ID_MAP.get(matchedCatalog.id) || null;
    }

    const matchedBook = ALL_BUNDLED_CDC_TEXTBOOKS.find(
      (b) =>
        titleLower &&
        (b.titleNe.toLowerCase() === titleLower ||
          b.titleEn.toLowerCase() === titleLower)
    );
    if (matchedBook) return matchedBook;
  }

  return null;
}

export interface SerializedCdcEducationChapter extends EducationBookChapter {
  unitLabel?: string;
  pageRange?: string;
  titleNe?: string;
  titleEn?: string;
  imageUrl?: string;
  imageCaption?: string;
  stickers?: Array<{ stickerId: string; label: string; sublabel?: string }>;
  keyPoints?: Array<{ term: string; meaning: string }>;
  exampleBox?: { title: string; content: string };
}

/**
 * Serializes a bundled CDC textbook into lightweight UTF-8 JSON bytes
 * compatible with EducationDownloadManager & EducationOfflineReader (zero external PDF!).
 */
export function getBundledCdcTextbookJsonBytes(bookId: string): ArrayBuffer | null {
  const textbook = getBundledCdcTextbook(bookId);
  if (!textbook) return null;

  const chapters: SerializedCdcEducationChapter[] = textbook.chapters.map((ch) => {
    const primaryProse = [ch.bodyNe, ch.bodyEn && ch.bodyEn !== ch.bodyNe ? ch.bodyEn : '']
      .filter(Boolean)
      .join('\n\n');

    const keyPointLines =
      ch.keyPoints.length > 0
        ? '\n\nKey Terms:\n' + ch.keyPoints.map((kp) => `• ${kp.term}: ${kp.meaning}`).join('\n')
        : '';

    return {
      id: ch.id,
      number: ch.number,
      unitLabel: ch.unitLabel,
      pageRange: ch.pageRange,
      title: textbook.language === 'ne' ? ch.titleNe : `${ch.titleEn} (${ch.titleNe})`,
      titleNe: ch.titleNe,
      titleEn: ch.titleEn,
      pageStart: ch.number,
      pageEnd: ch.number,
      summary: ch.titleEn,
      content: `${primaryProse}${keyPointLines}`,
      translationNe: textbook.language === 'ne' ? ch.bodyNe : undefined,
      imageUrl: ch.imageUrl,
      imageCaption: ch.imageCaption,
      stickers: ch.stickers,
      keyPoints: ch.keyPoints,
      exampleBox: ch.exampleBox,
      quiz: ch.quiz.map((q) => ({
        id: q.id,
        question: q.question,
        options: q.options,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
      })),
    };
  });

  const payload = JSON.stringify({
    format: 'chapter-json',
    bookId: textbook.id,
    title: textbook.titleEn,
    titleNe: textbook.titleNe,
    stickersEnabled: true,
    primarySticker: textbook.primarySticker,
    coverImageUrl: textbook.coverImageUrl,
    chapters,
  });

  return new TextEncoder().encode(payload).buffer;
}

/**
 * Installs or updates an illustrated text+stickers CDC book straight into `localDb`
 * in <20 ms with ZERO PDF download and strict per-class `classroomId` isolation.
 */
export async function installBundledCdcBookIntoLocalDb(params: {
  item: NepalCdcCatalogBook;
  ownerId: string;
  subjectId: string;
  subjectName: string;
  classroomId?: string;
  existingBooks?: Book[];
}): Promise<{ book: Book; chapters: Chapter[]; chunks: TextChunk[] }> {
  const { item, ownerId, subjectId, subjectName, classroomId } = params;
  const bundled = getBundledCdcTextbook(item.id, {
    fileName: item.fileName,
    title: item.titleNe,
  });
  if (!bundled) {
    throw new Error(`Bundled textbook not found for ${item.id}`);
  }

  const allBooks = params.existingBooks || (await dbGetAll<Book>('books'));
  const existingForClass = allBooks.find(
    (b) =>
      (b.id === item.id ||
        b.fileName.toLowerCase() === item.fileName.toLowerCase() ||
        b.title.toLowerCase() === item.titleNe.toLowerCase()) &&
      (!classroomId || !b.classroomId || b.classroomId === classroomId)
  );

  // Use deterministic per-class ID when needed, or canonical CDC ID when unoccupied across classes
  const occupiedOtherClass = allBooks.find(
    (b) => b.id === item.id && classroomId && b.classroomId && b.classroomId !== classroomId
  );
  const bookId = existingForClass
    ? existingForClass.id
    : occupiedOtherClass && classroomId
      ? `${classroomId}_${item.id}`
      : item.id;

  const now = Date.now();
  const chapters: Chapter[] = [];
  const chunks: TextChunk[] = [];
  let totalBytesEstimate = 0;

  bundled.chapters.forEach((ch, idx) => {
    const pageNumber = idx + 1;
    const chapterId = `${bookId}_ch_${pageNumber}`;
    const fullText = [
      `${ch.unitLabel}: ${ch.titleNe} (${ch.titleEn})`,
      ch.bodyNe,
      ch.bodyEn && ch.bodyEn !== ch.bodyNe ? ch.bodyEn : '',
      ch.exampleBox ? `${ch.exampleBox.title}\n${ch.exampleBox.content}` : '',
      ch.keyPoints.map((kp) => `${kp.term}: ${kp.meaning}`).join('\n'),
    ]
      .filter(Boolean)
      .join('\n\n');

    totalBytesEstimate += new TextEncoder().encode(fullText).byteLength;

    chapters.push({
      id: chapterId,
      bookId,
      classroomId,
      ownerId,
      title: bundled.language === 'ne' ? `${ch.unitLabel}: ${ch.titleNe}` : `${ch.unitLabel}: ${ch.titleEn}`,
      chapterNumber: pageNumber,
      startPage: pageNumber,
      endPage: pageNumber,
      summary: ch.titleEn,
      digitalText: fullText,
      importantWords: ch.keyPoints.map((kp) => ({
        word: kp.term,
        meaning: kp.meaning,
        pageNumber,
      })),
      createdAt: existingForClass?.createdAt || now,
      updatedAt: now,
    });

    chunks.push({
      id: `${chapterId}_chunk_0`,
      bookId,
      bookTitle: item.titleNe,
      subjectId,
      chapterId,
      chapterTitle:
        bundled.language === 'ne' ? `${ch.unitLabel}: ${ch.titleNe}` : `${ch.unitLabel}: ${ch.titleEn}`,
      pageNumber,
      chunkIndex: 0,
      text: fullText,
      sourceType: 'manual_text',
      keywords: ch.keyPoints.map((kp) => kp.term.toLowerCase()),
      ownerId,
      createdAt: now,
    });
  });

  const book: Book = {
    id: bookId,
    ownerId,
    classroomId: classroomId || existingForClass?.classroomId,
    title: item.titleNe,
    subjectId,
    subjectName,
    classLevel: toNepaliClassLabel(item.gradeNumber),
    academicYear: existingForClass?.academicYear || '2082/2083',
    author: item.publisher || 'Curriculum Development Centre (CDC), Nepal',
    publisher: item.publisher || 'Curriculum Development Centre (CDC), Nepal',
    language: item.language,
    description: `${bundled.titleEn} · Illustrated Offline Text & Stickers (${chapters.length} Lessons)`,
    version: '2.0.0-text-stickers',
    coverColor: '#0F766E',
    coverImageDataUrl: bundled.coverImageUrl,
    status: 'active',
    conversionStatus: 'approved_smart_book',
    approvedByParent: true,
    hasExtractedText: true,
    preferredReadingMode: 'digital_text',
    totalPages: chapters.length,
    fileSizeBytes: Math.max(totalBytesEstimate, existingForClass?.fileSizeBytes || 0),
    fileName: item.fileName,
    indexStatus: 'indexed',
    indexedPages: chapters.length,
    chunkCount: chunks.length,
    createdAt: existingForClass?.createdAt || now,
    updatedAt: now,
  };

  // Replace stale chapters/chunks cleanly without losing any other class's books
  const [oldChapters, oldChunks] = await Promise.all([
    dbGetAll<Chapter>('chapters'),
    dbGetAll<TextChunk>('chunks'),
  ]);
  const staleChapterIds = oldChapters.filter((c) => c.bookId === bookId).map((c) => c.id);
  const staleChunkIds = oldChunks.filter((c) => c.bookId === bookId).map((c) => c.id);

  if (staleChapterIds.length > 0) await dbDeleteMany('chapters', staleChapterIds);
  if (staleChunkIds.length > 0) await dbDeleteMany('chunks', staleChunkIds);

  await dbPut('books', book);
  await dbPutMany('chapters', chapters);
  await dbPutMany('chunks', chunks);

  return { book, chapters, chunks };
}
