import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import pdfWorkerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import type {
  Book,
  Chapter,
  ChapterIllustrationAsset,
  ChapterQaEntry,
  ChapterStudyPack,
  ContentLanguage,
  DetectedPageText,
  SmartBookConversionStatus,
  StudyLanguage,
  TextChunk,
} from '../types';
import { dbDeleteMany, dbGetAll, dbPut, dbPutMany, generateId } from './localDb';
import { detectChaptersOffline } from './offlineEngine';
import { savePdfLocally } from './offlineStorage';
import {
  detectPrintedPageNumber,
  extractPageHeading,
  getPdfJsDocumentParams,
  validatePdfBytes,
  type PdfProcessProgress,
} from './pdfProcessor';
import { extractKeywords, findChapterForPage, splitPageIntoChunks } from './rag';
import { normalizeNepaliPdfText } from './preetiToUnicode';

if (typeof window !== 'undefined' && typeof pdfWorkerUrl === 'string' && pdfWorkerUrl.length > 0) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
}

export interface SmartBookChapterPreview {
  id: string;
  chapterNumber: number;
  title: string;
  startPage: number;
  endPage: number;
  summary: string;
  digitalText: string;
  wordCount: number;
}

export interface SmartBookPreviewResult {
  fileName: string;
  fileSizeBytes: number;
  duplicateHash: string;
  pdfBuffer: ArrayBuffer;
  totalPages: number;
  coverImageDataUrl?: string;
  pages: DetectedPageText[];
  chapters: SmartBookChapterPreview[];
  extractedAssets: Array<Omit<ChapterIllustrationAsset, 'bookId' | 'classroomId' | 'ownerId'>>;
  extractedTextPages: number;
  ocrPages: number;
  emptyPages: number;
  ocrPendingOffline: boolean;
  conversionStatus: SmartBookConversionStatus;
  warningMessage?: string;
}

/**
 * Clean Nepali Unicode (Devanagari) & English text normalization:
 * - Unicode NFC composition so matras & conjunct letters (क्ष, त्र, ज्ञ, क्र, प्र) render cleanly
 * - Removes invisible BOM / broken soft-hyphens while keeping paragraph structure intact
 */
export function normalizeDevanagariText(raw: string): string {
  if (!raw) return '';
  return normalizeNepaliPdfText(raw)
    .normalize('NFC')
    .replace(/\uFEFF|\u200B/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/([क-ह])\s+([ािीुूृेैोौंँः्])/g, '$1$2')
    .replace(/\s+([।,?!;:])/g, '$1')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

export async function computePdfDuplicateHash(buffer: ArrayBuffer): Promise<string> {
  const bytes = new Uint8Array(buffer);
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    try {
      const digest = await crypto.subtle.digest('SHA-256', bytes);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      // Fall through to deterministic non-crypto fingerprint
    }
  }
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  const step = Math.max(1, Math.floor(bytes.length / 4096));
  for (let i = 0; i < bytes.length; i += step) {
    h1 = Math.imul(h1 ^ bytes[i], 16777619) >>> 0;
    h2 = Math.imul(h2 ^ bytes[bytes.length - 1 - i], 2246822519) >>> 0;
  }
  return `fp_${bytes.length.toString(16)}_${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

export function deduplicateChapters(
  chapters: Array<{
    title: string;
    chapterNumber: number;
    startPage: number;
    endPage: number;
    summary?: string;
  }>
) {
  const seen = new Set<string>();
  const out: typeof chapters = [];
  for (const ch of chapters) {
    const key = `${ch.title.trim().toLowerCase()}::${ch.startPage}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      ...ch,
      chapterNumber: out.length + 1,
    });
  }
  return out;
}

/**
 * Client-side Canvas image enhancement (adaptive contrast + gentle sharpening)
 * for faded or low-clarity scanned textbook illustrations.
 */
export async function enhanceImageDataUrl(dataUrl: string): Promise<string> {
  if (typeof document === 'undefined' || !dataUrl.startsWith('data:image/')) {
    return dataUrl;
  }
  if (dataUrl.startsWith('data:image/svg+xml')) {
    return dataUrl;
  }

  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const d = imageData.data;

        // Contrast & clarity boost (1.16x contrast + slight brightness normalization)
        const contrast = 1.16;
        const intercept = 128 * (1 - contrast) + 4;
        for (let i = 0; i < d.length; i += 4) {
          d[i] = Math.max(0, Math.min(255, d[i] * contrast + intercept));
          d[i + 1] = Math.max(0, Math.min(255, d[i + 1] * contrast + intercept));
          d[i + 2] = Math.max(0, Math.min(255, d[i + 2] * contrast + intercept));
        }
        ctx.putImageData(imageData, 0, 0);
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

async function runOnlineSmartOcr(params: {
  canvas: HTMLCanvasElement;
  pageNumber: number;
  language: ContentLanguage;
  parentAuthToken: string | null;
}): Promise<{ readable: boolean; text: string; heading: string; printedPageNumber: number | null } | null> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return null;
  if (!params.parentAuthToken) return null;
  try {
    const imageBase64 = params.canvas.toDataURL('image/jpeg', 0.86);
    const langHint =
      params.language === 'ne' ? 'ne' : params.language === 'en' ? 'en' : 'both';
    const res = await fetch('/api/smart-book/ocr-page', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${params.parentAuthToken}`,
      },
      body: JSON.stringify({
        imageBase64,
        mimeType: 'image/jpeg',
        language: langHint,
        pageNumber: params.pageNumber,
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      readable?: boolean;
      text?: string;
      heading?: string;
      printedPageNumber?: number | null;
    };
    return {
      readable: Boolean(data.readable && data.text?.trim()),
      text: normalizeDevanagariText(data.text || ''),
      heading: normalizeDevanagariText(data.heading || `Page ${params.pageNumber}`),
      printedPageNumber: data.printedPageNumber ?? null,
    };
  } catch {
    return null;
  }
}

/**
 * Full Smart PDF-to-Book Preview Pipeline:
 * 1. Validates PDF structure & computes duplicate hash
 * 2. Reads all pages, extracts text with Nepali Unicode normalization
 * 3. Runs Scanned PDF OCR via Parent-authenticated Gemini OCR (or marks Pending Offline when offline)
 * 4. Identifies original textbook illustrations/figures with exact page reference
 * 5. Structures into Chapters & returns complete Preview for Parent Approval
 */
export async function convertPdfToSmartBookPreview(params: {
  file: File;
  language?: ContentLanguage;
  enableOnlineOcr?: boolean;
  extractImages?: boolean;
  parentAuthToken?: string | null;
  maxOcrPages?: number;
  maxExtractedImages?: number;
  onProgress?: (p: PdfProcessProgress) => void;
}): Promise<SmartBookPreviewResult> {
  const {
    file,
    language = 'bilingual',
    enableOnlineOcr = true,
    extractImages = true,
    parentAuthToken = null,
    maxOcrPages = 20,
    maxExtractedImages = 40,
    onProgress,
  } = params;

  onProgress?.({ stage: 'loading', message: 'PDF फाइल जाँच हुँदैछ (Validating PDF)...', percent: 5 });

  const pdfBuffer = await file.arrayBuffer();
  const validation = validatePdfBytes(new Uint8Array(pdfBuffer), file.name);
  if (!validation.valid) {
    throw new Error(validation.error || 'अमान्य वा बिग्रेको PDF फाइल।');
  }

  const duplicateHash = await computePdfDuplicateHash(pdfBuffer);

  const loadingTask = pdfjsLib.getDocument(getPdfJsDocumentParams(new Uint8Array(pdfBuffer.slice(0))));
  const pdfDoc = await loadingTask.promise;
  const totalPages = pdfDoc.numPages;

  const pages: DetectedPageText[] = [];
  const extractedAssets: Array<Omit<ChapterIllustrationAsset, 'bookId' | 'classroomId' | 'ownerId'>> = [];

  let extractedTextPages = 0;
  let ocrPages = 0;
  let emptyPages = 0;
  let ocrAttempts = 0;
  let ocrPendingOffline = false;

  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;
  const now = Date.now();

  for (let p = 1; p <= totalPages; p++) {
    onProgress?.({
      stage: 'extracting',
      message: `पृष्ठ ${p}/${totalPages} पढ्दैछ (Extracting text & figures)...`,
      percent: 10 + Math.round((p / Math.max(1, totalPages)) * 68),
      currentPage: p,
      totalPages,
    });

    const page = await pdfDoc.getPage(p);
    const textContent = await page.getTextContent();

    let rawPageText = '';
    let lastY: number | null = null;
    for (const item of textContent.items) {
      if (!('str' in item)) continue;
      const y = Array.isArray(item.transform) ? Math.round(item.transform[5]) : null;
      if (lastY !== null && y !== null && Math.abs(y - lastY) > 6) {
        rawPageText += '\n';
      } else if (rawPageText && !rawPageText.endsWith(' ') && !rawPageText.endsWith('\n')) {
        rawPageText += ' ';
      }
      rawPageText += item.str;
      if (y !== null) lastY = y;
    }

    let cleanedText = normalizeDevanagariText(rawPageText);
    let sourceType: DetectedPageText['sourceType'] = cleanedText.length > 0 ? 'pdf_text' : 'empty';
    let printedPageNumber = detectPrintedPageNumber(cleanedText);
    let heading = extractPageHeading(cleanedText, p);

    const words = cleanedText ? cleanedText.split(/\s+/).filter(Boolean).length : 0;

    // Detect embedded photos, illustrations, or vector textbook designs on this PDF page
    let pageHasEmbeddedImage = p === 1;
    if (
      !pageHasEmbeddedImage &&
      extractImages &&
      extractedAssets.length < maxExtractedImages &&
      typeof document !== 'undefined'
    ) {
      try {
        const opList = await page.getOperatorList();
        const OPS = pdfjsLib.OPS;
        let drawingOps = 0;
        for (const fnId of opList.fnArray) {
          if (
            fnId === OPS.paintImageXObject ||
            fnId === OPS.paintInlineImageXObject ||
            fnId === OPS.paintImageMaskXObject ||
            fnId === OPS.paintFormXObjectBegin
          ) {
            pageHasEmbeddedImage = true;
            break;
          }
          if (fnId === OPS.fill || fnId === OPS.eoFill || fnId === OPS.stroke || fnId === OPS.fillStroke) {
            drawingOps++;
            if (drawingOps >= 18) {
              pageHasEmbeddedImage = true;
              break;
            }
          }
        }
      } catch {
        pageHasEmbeddedImage = false;
      }
    }

    let renderedCanvas: HTMLCanvasElement | null = null;
    const ensureRenderedCanvas = async (scale: number): Promise<HTMLCanvasElement | null> => {
      if (renderedCanvas) return renderedCanvas;
      if (typeof document === 'undefined') return null;
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.min(1600, Math.round(viewport.width));
      canvas.height = Math.min(2200, Math.round(viewport.height));
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      // Fill crisp white page background so transparent PDF photos/designs never render black
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      renderedCanvas = canvas;
      return canvas;
    };

    // Scanned / image-only PDF page OCR
    if (words < 10 && enableOnlineOcr && ocrAttempts < maxOcrPages) {
      if (!isOnline) {
        ocrPendingOffline = true;
      } else {
        ocrAttempts++;
        onProgress?.({
          stage: 'ocr',
          message: `Scanned पृष्ठ ${p}/${totalPages} मा नेपाली/English OCR चल्दैछ...`,
          percent: 10 + Math.round((p / Math.max(1, totalPages)) * 68),
          currentPage: p,
          totalPages,
        });
        const canvas = await ensureRenderedCanvas(1.6);
        if (canvas) {
          const ocrRes = await runOnlineSmartOcr({
            canvas,
            pageNumber: p,
            language,
            parentAuthToken,
          });
          if (ocrRes && ocrRes.readable && ocrRes.text.length > cleanedText.length) {
            cleanedText = ocrRes.text;
            heading = ocrRes.heading || extractPageHeading(cleanedText, p);
            printedPageNumber = ocrRes.printedPageNumber ?? detectPrintedPageNumber(cleanedText);
            sourceType = 'ocr_tesseract';
            ocrPages++;
          }
        }
      }
    }

    if (sourceType === 'pdf_text' && cleanedText.length >= 12) {
      extractedTextPages++;
    } else if (sourceType !== 'ocr_tesseract') {
      emptyPages++;
    }

    // Extract original PDF illustration / page design snapshot
    if (pageHasEmbeddedImage && extractedAssets.length < maxExtractedImages) {
      const canvas = await ensureRenderedCanvas(1.25);
      if (canvas) {
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        extractedAssets.push({
          id: generateId('asset'),
          pageNumber: p,
          sourceType: 'original_pdf_image',
          label: `Original Textbook Image · Page ${p}`,
          caption: heading && heading !== `Page ${p}` ? `${heading} (Page ${p})` : `Original PDF Figure from Page ${p}`,
          dataUrl,
          isEnhanced: false,
          approvedByParent: false,
          createdAt: now,
          updatedAt: now,
        });
      }
    }

    pages.push({
      pageNumber: p,
      printedPageNumber,
      heading,
      text: cleanedText,
      wordCount: cleanedText ? cleanedText.split(/\s+/).filter(Boolean).length : 0,
      sourceType,
    });
  }

  onProgress?.({ stage: 'chapters', message: 'अध्याय र पाठ संरचना तयार हुँदैछ (Structuring Chapters)...', percent: 88 });

  const detectedRaw = detectChaptersOffline(
    pages.map((pg) => ({ pageNumber: pg.pageNumber, text: pg.text })),
    pages.length,
    file.name.replace(/\.pdf$/i, '')
  );
  const dedupedChapters = deduplicateChapters(detectedRaw);

  const chapterPreviews: SmartBookChapterPreview[] = dedupedChapters.map((ch) => {
    const chPages = pages.filter((pg) => pg.pageNumber >= ch.startPage && pg.pageNumber <= ch.endPage);
    const digitalText = chPages
      .filter((pg) => pg.text.trim().length > 0)
      .map((pg) => `--- पृष्ठ ${pg.pageNumber}${pg.printedPageNumber ? ` (किताब पृष्ठ ${pg.printedPageNumber})` : ''} ---\n${pg.text}`)
      .join('\n\n');
    const wordCount = chPages.reduce((sum, pg) => sum + pg.wordCount, 0);
    return {
      id: generateId('ch'),
      chapterNumber: ch.chapterNumber,
      title: ch.title,
      startPage: ch.startPage,
      endPage: ch.endPage,
      summary: ch.summary || `Pages ${ch.startPage}-${ch.endPage}`,
      digitalText,
      wordCount,
    };
  });

  const usableTextPages = extractedTextPages + ocrPages;
  let conversionStatus: SmartBookConversionStatus = 'preview_pending';
  let warningMessage: string | undefined;

  if (usableTextPages === 0) {
    conversionStatus = 'ocr_needed';
    warningMessage = ocrPendingOffline
      ? 'यो Scanned PDF हो र अहिले इन्टरनेट बन्द छ। मूल PDF सुरक्षित रूपमा सेभ गर्न सकिन्छ र इन्टरनेट आएपछि OCR स्वतः सुरु हुनेछ।'
      : 'यस PDF बाट सफा Digital Text निकाल्न सकिएन (Scanned वा सुरक्षित PDF)। गलत टेक्स्ट देखाउनुको सट्टा मूल PDF सुरक्षित राखिनेछ।';
  } else if (emptyPages > usableTextPages) {
    warningMessage = `${usableTextPages}/${totalPages} पृष्ठबाट सफा टेक्स्ट निकालियो। बाँकी Scanned पृष्ठहरूका लागि मूल PDF पनि उपलब्ध रहनेछ।`;
  }

  onProgress?.({ stage: 'done', message: 'स्मार्ट बुक Preview तयार भयो!', percent: 100, currentPage: totalPages, totalPages });

  const coverAsset = extractedAssets.find((a) => a.pageNumber === 1);

  return {
    fileName: file.name,
    fileSizeBytes: file.size,
    duplicateHash,
    pdfBuffer,
    totalPages,
    coverImageDataUrl: coverAsset?.dataUrl,
    pages,
    chapters: chapterPreviews,
    extractedAssets,
    extractedTextPages,
    ocrPages,
    emptyPages,
    ocrPendingOffline,
    conversionStatus,
    warningMessage,
  };
}

/**
 * Saves a Parent-approved Smart Book (Original PDF + Structured Digital Chapters + TextChunks + Original/Generated Assets)
 * into IndexedDB without overwriting any other books!
 */
export async function saveApprovedSmartBookToLibrary(params: {
  preview: SmartBookPreviewResult;
  ownerId: string;
  classroomId: string;
  subjectId: string;
  subjectName: string;
  classLevel: string;
  academicYear: string;
  title: string;
  author?: string;
  publisher?: string;
  language?: ContentLanguage;
  description?: string;
  version?: string;
  coverColor?: string;
  existingBookIdToReplace?: string;
  chaptersOverride?: SmartBookChapterPreview[];
}): Promise<{ book: Book; chapters: Chapter[]; assetsCount: number }> {
  const { preview } = params;
  const now = Date.now();
  const bookId = params.existingBookIdToReplace || generateId('book');

  // If replacing an existing book, clean up only its old chapters/chunks while preserving book ID & progress!
  if (params.existingBookIdToReplace) {
    const [oldChapters, oldChunks] = await Promise.all([
      dbGetAll<Chapter>('chapters'),
      dbGetAll<TextChunk>('chunks'),
    ]);
    await dbDeleteMany(
      'chapters',
      oldChapters.filter((c) => c.bookId === bookId).map((c) => c.id)
    );
    await dbDeleteMany(
      'chunks',
      oldChunks.filter((c) => c.bookId === bookId).map((c) => c.id)
    );
  }

  // Always preserve original PDF binary safely
  await savePdfLocally(bookId, preview.pdfBuffer);

  const usableTextPages = preview.extractedTextPages + preview.ocrPages;
  const hasExtractedText = usableTextPages > 0;
  const finalChaptersSrc = params.chaptersOverride?.length ? params.chaptersOverride : preview.chapters;

  const chapters: Chapter[] = finalChaptersSrc.map((ch, idx) => ({
    id: ch.id || generateId('ch'),
    bookId,
    classroomId: params.classroomId,
    ownerId: params.ownerId,
    title: ch.title.trim() || `Chapter ${idx + 1}`,
    chapterNumber: idx + 1,
    startPage: ch.startPage,
    endPage: ch.endPage,
    summary: ch.summary,
    digitalText: ch.digitalText,
    createdAt: now,
    updatedAt: now,
  }));

  const chunks: TextChunk[] = [];
  for (const pg of preview.pages) {
    if (!pg.text.trim()) continue;
    const ch = findChapterForPage(pg.pageNumber, chapters);
    const parts = splitPageIntoChunks(pg.text, 1200);
    parts.forEach((part, idx) => {
      chunks.push({
        id: generateId('chk'),
        bookId,
        bookTitle: params.title.trim(),
        subjectId: params.subjectId,
        chapterId: ch?.id,
        chapterTitle: ch?.title,
        pageNumber: pg.pageNumber,
        printedPageNumber: pg.printedPageNumber,
        chunkIndex: idx,
        text: part,
        sourceType: pg.sourceType === 'ocr_tesseract' ? 'ocr_tesseract' : 'pdf_text',
        keywords: extractKeywords(part, 12),
        ownerId: params.ownerId,
        createdAt: now,
      });
    });
  }

  const assets: ChapterIllustrationAsset[] = preview.extractedAssets.map((asset) => {
    const ch = findChapterForPage(asset.pageNumber, chapters);
    return {
      ...asset,
      bookId,
      classroomId: params.classroomId,
      chapterId: ch?.id,
      approvedByParent: true,
      ownerId: params.ownerId,
      updatedAt: now,
    };
  });

  const book: Book = {
    id: bookId,
    ownerId: params.ownerId,
    classroomId: params.classroomId,
    title: params.title.trim(),
    subjectId: params.subjectId,
    subjectName: params.subjectName,
    classLevel: params.classLevel,
    academicYear: params.academicYear,
    author: params.author?.trim() || undefined,
    publisher: params.publisher?.trim() || undefined,
    language: params.language || 'bilingual',
    description: params.description?.trim() || undefined,
    version: params.version?.trim() || '1.0',
    coverColor: params.coverColor || 'blue',
    coverImageDataUrl: preview.coverImageDataUrl,
    status: 'active',
    conversionStatus: hasExtractedText ? 'approved_smart_book' : 'ocr_needed',
    approvedByParent: true,
    hasExtractedText,
    preferredReadingMode: 'original_pdf',
    duplicateHash: preview.duplicateHash,
    totalPages: preview.totalPages,
    fileSizeBytes: preview.fileSizeBytes,
    fileName: preview.fileName,
    indexStatus: hasExtractedText ? 'indexed' : 'pending',
    indexedPages: usableTextPages,
    ocrPages: preview.ocrPages,
    chunkCount: chunks.length,
    createdAt: now,
    updatedAt: now,
  };

  await dbPut('books', book);
  await dbPutMany('chapters', chapters);
  await dbPutMany('chunks', chunks);
  if (assets.length > 0) {
    await dbPutMany('chapterAssets', assets);
  }

  return { book, chapters, assetsCount: assets.length };
}

/**
 * Deterministic Offline Textbook-Grounded Chapter Study Pack Generator.
 * Strictly extracts questions, answers, fill-in-the-blanks, true/false & key words
 * ONLY from the uploaded chapter's actual text (zero fabricated outside facts!).
 * Always initializes with approvalStatus: 'pending_approval' so Parent must approve before Child sees it.
 */
export function buildOfflineChapterStudyPack(params: {
  bookId: string;
  bookTitle: string;
  classroomId?: string;
  subjectId: string;
  chapterId: string;
  chapterTitle: string;
  chapterText: string;
  startPage: number;
  gradeNumber: number;
  language: StudyLanguage;
  ownerId: string;
}): ChapterStudyPack {
  const now = Date.now();
  const clean = normalizeDevanagariText(params.chapterText || '')
    .replace(/---[^\n]+---/g, '\n')
    .trim();

  const rawSentences = clean
    .split(/(?<=[।.?!])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 16 && s.length <= 280);

  const usableSentences =
    rawSentences.length > 0
      ? rawSentences
      : clean
          .split(/\n+/)
          .map((s) => s.trim())
          .filter((s) => s.length >= 8);

  const isNe = params.language === 'ne';
  const grade = Math.max(1, Math.min(12, Math.round(params.gradeNumber || 1)));
  const maxItems = grade <= 1 ? 2 : grade <= 3 ? 3 : 4;

  // Extract meaningful words directly from the chapter text
  const stopWords = new Set([
    'the', 'and', 'for', 'that', 'this', 'with', 'from', 'have', 'were', 'been', 'into', 'they',
    'छ', 'छन्', 'हो', 'हुन्', 'र', 'मा', 'को', 'का', 'की', 'ले', 'लाई', 'बाट', 'पनि', 'यो', 'त्यो',
  ]);
  const tokens = clean
    .split(/[\s।,.;:?!()[\]"'—–\-/]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3 && !stopWords.has(t.toLowerCase()) && !/^\d+$/.test(t));

  const freq = new Map<string, number>();
  for (const t of tokens) {
    freq.set(t, (freq.get(t) || 0) + 1);
  }
  const topWords = Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([word]) => word);

  const importantWords = topWords.map((word) => {
    const ctxSentence =
      usableSentences.find((s) => s.includes(word)) ||
      (isNe ? 'पाठको मुख्य शब्द।' : 'Key term from this chapter.');
    return {
      word,
      meaning: ctxSentence.slice(0, 120),
      pageReference: params.startPage,
    };
  });

  const revisionSummary =
    usableSentences.slice(0, 3).join(' ') ||
    (isNe
      ? 'यस अध्यायमा पर्याप्त डिजिटल टेक्स्ट उपलब्ध छैन। मूल PDF हेर्नुहोस्।'
      : 'Not enough extracted text in this chapter for a summary. Refer to the original PDF.');

  const fillBlanks: ChapterQaEntry[] = [];
  const mcqs: ChapterQaEntry[] = [];
  const trueFalse: ChapterQaEntry[] = [];
  const shortQuestions: ChapterQaEntry[] = [];
  const longQuestions: ChapterQaEntry[] = [];
  const homeworkQuestions: ChapterQaEntry[] = [];

  for (let i = 0; i < Math.min(maxItems, usableSentences.length); i++) {
    const sentence = usableSentences[i];
    const sentenceWords = sentence
      .split(/[\s।,.;:?!()[\]"']+/)
      .filter((w) => w.length >= 3 && !stopWords.has(w.toLowerCase()));
    const answerWord = sentenceWords[Math.min(1, sentenceWords.length - 1)] || topWords[i] || '';

    if (answerWord && sentence.includes(answerWord)) {
      const blanked = sentence.replace(answerWord, '_____');
      fillBlanks.push({
        id: generateId('fb'),
        question: blanked,
        answer: answerWord,
        explanation: sentence,
        pageReference: params.startPage,
        foundInTextbook: true,
      });

      const distractors = topWords.filter((w) => w !== answerWord).slice(0, 3);
      while (distractors.length < 3) {
        distractors.push(isNe ? `विकल्प ${distractors.length + 2}` : `Option ${distractors.length + 2}`);
      }
      const options = [answerWord, ...distractors];
      mcqs.push({
        id: generateId('mcq'),
        question: isNe
          ? `खाली ठाउँमा सही शब्द छान्नुहोस्: ${blanked}`
          : `Choose the correct word from the chapter: ${blanked}`,
        options,
        correctOptionIndex: 0,
        answer: answerWord,
        explanation: sentence,
        pageReference: params.startPage,
        foundInTextbook: true,
      });
    }

    trueFalse.push({
      id: generateId('tf'),
      question: sentence,
      answer: isNe ? 'सही (True)' : 'True',
      isTrue: true,
      explanation: isNe ? 'यो वाक्य पाठमा सिधै उल्लेख छ।' : 'Directly stated in the uploaded chapter.',
      pageReference: params.startPage,
      foundInTextbook: true,
    });

    shortQuestions.push({
      id: generateId('sq'),
      question: isNe
        ? `"${params.chapterTitle}" पाठको मुख्य बुँदा ${i + 1} लेख्नुहोस्।`
        : `Write key fact #${i + 1} from "${params.chapterTitle}"${answerWord ? ` about "${answerWord}"` : ''}.`,
      answer: sentence,
      pageReference: params.startPage,
      foundInTextbook: true,
    });
  }

  if (usableSentences.length >= 2) {
    longQuestions.push({
      id: generateId('lq'),
      question: isNe
        ? `"${params.chapterTitle}" पाठको सारांश आफ्नै शब्दमा लेख्नुहोस्।`
        : `Summarize the main lessons taught in "${params.chapterTitle}" based on the textbook.`,
      answer: usableSentences.slice(0, Math.min(4, usableSentences.length)).join(' '),
      pageReference: params.startPage,
      foundInTextbook: true,
    });
  }

  homeworkQuestions.push({
    id: generateId('hw'),
    question: isNe
      ? `"${params.chapterTitle}" पाठका मुख्य शब्दहरू (${topWords.slice(0, 4).join(', ') || params.chapterTitle}) कपीमा सफा अक्षरमा लेखेर अभ्यास गर्नुहोस्।`
      : `Read "${params.chapterTitle}" carefully and write the key terms (${topWords.slice(0, 4).join(', ') || params.chapterTitle}) neatly in your notebook.`,
    answer: revisionSummary,
    pageReference: params.startPage,
    foundInTextbook: usableSentences.length > 0,
  });

  return {
    id: generateId('pack'),
    bookId: params.bookId,
    bookTitle: params.bookTitle,
    classroomId: params.classroomId,
    subjectId: params.subjectId,
    chapterId: params.chapterId,
    chapterTitle: params.chapterTitle,
    gradeNumber: grade,
    language: params.language,
    approvalStatus: 'pending_approval',
    importantWords,
    revisionSummary,
    mcqs,
    trueFalse,
    fillBlanks,
    shortQuestions,
    longQuestions,
    homeworkQuestions,
    practiceTestQuestions: [...mcqs, ...trueFalse],
    sourceEngine: 'offline_extracted',
    ownerId: params.ownerId,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Generates a Chapter Study Pack strictly grounded in the chapter's real extracted text.
 * Uses official Gemini server route (with Parent Bearer Auth) when online,
 * or falls back cleanly to offline textbook-grounded extraction.
 * ALWAYS returns approvalStatus: 'pending_approval' until explicitly approved by Parent.
 */
export async function generateChapterStudyPackHybrid(params: {
  bookId: string;
  bookTitle: string;
  classroomId?: string;
  subjectId: string;
  chapterId: string;
  chapterTitle: string;
  chapterText: string;
  startPage: number;
  gradeNumber: number;
  language: StudyLanguage;
  ownerId: string;
  parentAuthToken: string | null;
}): Promise<{ pack: ChapterStudyPack; usedOnline: boolean; offlineNotice?: string }> {
  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;
  if (isOnline && params.parentAuthToken && params.chapterText.trim().length >= 30) {
    try {
      const res = await fetch('/api/smart-book/generate-chapter-pack', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${params.parentAuthToken}`,
        },
        body: JSON.stringify({
          bookTitle: params.bookTitle,
          chapterTitle: params.chapterTitle,
          chapterText: params.chapterText,
          gradeNumber: params.gradeNumber,
          language: params.language,
          startPage: params.startPage,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          revisionSummary?: string;
          importantWords?: Array<{ word: string; meaning: string; pageReference?: number }>;
          mcqs?: Array<Partial<ChapterQaEntry>>;
          trueFalse?: Array<Partial<ChapterQaEntry>>;
          fillBlanks?: Array<Partial<ChapterQaEntry>>;
          shortQuestions?: Array<Partial<ChapterQaEntry>>;
          longQuestions?: Array<Partial<ChapterQaEntry>>;
          homeworkQuestions?: Array<Partial<ChapterQaEntry>>;
        };
        const now = Date.now();
        const mapEntries = (arr: Array<Partial<ChapterQaEntry>> | undefined, prefix: string): ChapterQaEntry[] =>
          (Array.isArray(arr) ? arr : [])
            .filter((item) => Boolean(item.question && item.answer))
            .map((item) => ({
              id: generateId(prefix),
              question: String(item.question || '').trim(),
              answer: String(item.answer || '').trim(),
              options: Array.isArray(item.options) ? item.options.map(String) : undefined,
              correctOptionIndex:
                typeof item.correctOptionIndex === 'number' ? item.correctOptionIndex : undefined,
              isTrue: typeof item.isTrue === 'boolean' ? item.isTrue : undefined,
              explanation: item.explanation ? String(item.explanation) : undefined,
              pageReference: Math.max(1, Number(item.pageReference) || params.startPage),
              foundInTextbook: item.foundInTextbook !== false,
            }));

        const mcqs = mapEntries(data.mcqs, 'mcq');
        const trueFalse = mapEntries(data.trueFalse, 'tf');
        const fillBlanks = mapEntries(data.fillBlanks, 'fb');
        const shortQuestions = mapEntries(data.shortQuestions, 'sq');
        const longQuestions = mapEntries(data.longQuestions, 'lq');
        const homeworkQuestions = mapEntries(data.homeworkQuestions, 'hw');

        const pack: ChapterStudyPack = {
          id: generateId('pack'),
          bookId: params.bookId,
          bookTitle: params.bookTitle,
          classroomId: params.classroomId,
          subjectId: params.subjectId,
          chapterId: params.chapterId,
          chapterTitle: params.chapterTitle,
          gradeNumber: params.gradeNumber,
          language: params.language,
          approvalStatus: 'pending_approval',
          importantWords: (data.importantWords || []).map((w) => ({
            word: String(w.word || '').trim(),
            meaning: String(w.meaning || '').trim(),
            pageReference: Math.max(1, Number(w.pageReference) || params.startPage),
          })),
          revisionSummary: String(data.revisionSummary || '').trim(),
          mcqs,
          trueFalse,
          fillBlanks,
          shortQuestions,
          longQuestions,
          homeworkQuestions,
          practiceTestQuestions: [...mcqs, ...trueFalse],
          sourceEngine: 'gemini_grounded',
          ownerId: params.ownerId,
          createdAt: now,
          updatedAt: now,
        };
        return { pack, usedOnline: true };
      }
    } catch {
      // Fall back cleanly to offline grounded extraction
    }
  }

  const offlinePack = buildOfflineChapterStudyPack(params);
  return {
    pack: offlinePack,
    usedOnline: false,
    offlineNotice: isOnline
      ? 'अफलाइन टेक्स्टमा आधारित ड्राफ्ट तयार गरिएको छ (Parent Approval आवश्यक)।'
      : 'इन्टरनेट उपलब्ध छैन — अफलाइन टेक्स्टबाट ड्राफ्ट प्रश्नहरू तयार गरिएका छन्।',
  };
}
