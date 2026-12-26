import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import pdfWorkerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import type { Book, Chapter, DetectedPageText, TextChunk } from '../types';
import { dbDeleteMany, dbGetAll, dbPut, dbPutMany, generateId } from './localDb';
import { detectChaptersOffline } from './offlineEngine';
import {
  getLocalPdfUploadConfig,
  savePdfLocally,
  uploadPdfChunkedToLocalServer,
} from './offlineStorage';
import { extractKeywords, findChapterForPage, splitPageIntoChunks } from './rag';
import { normalizeNepaliPdfText } from './preetiToUnicode';

if (typeof window !== 'undefined' && typeof pdfWorkerUrl === 'string' && pdfWorkerUrl.length > 0) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
}

/** Default configurable ceiling (500 MB); real server cap is queried dynamically via /api/local-pdfs/config */
export const MAX_PDF_BYTES = 500 * 1024 * 1024;
export const LARGE_PDF_STREAM_THRESHOLD_BYTES = 48 * 1024 * 1024;
export const MIN_PDF_BYTES = 64;

export interface PdfValidationResult {
  valid: boolean;
  error?: string;
  sizeBytes: number;
  pdfVersion?: string;
}

export interface PdfSearchMatch {
  pageNumber: number;
  matchCount: number;
  snippet: string;
}

export interface PdfProcessProgress {
  stage: 'loading' | 'saving' | 'extracting' | 'ocr' | 'chapters' | 'indexing' | 'done';
  message: string;
  percent: number;
  currentPage?: number;
  totalPages?: number;
}

function resolvePdfJsAssetBaseUrl(subPath: string): string {
  const cleanSub = subPath.replace(/^\/+/, '');
  if (typeof window !== 'undefined' && window.location) {
    const protocol = window.location.protocol;
    if (protocol === 'http:' || protocol === 'https:') {
      // Absolute URL ensures pdf.worker.min.mjs (served from /assets/ or /node_modules/.vite/)
      // never resolves ./pdfjs/wasm/ relative to the worker script path and 404s.
      return `${window.location.origin}/${cleanSub}`;
    }
    try {
      return new URL(`./${cleanSub}`, window.location.href).href;
    } catch {
      return `./${cleanSub}`;
    }
  }
  return `./${cleanSub}`;
}

/**
 * Shared PDF.js loading configuration with offline WASM (OpenJPEG JPXDecode, JBIG2, QCMS ICC)
 * + CMap + Standard Font + ICC profile support so Nepali/Math scanned & CMYK PDFs render cleanly
 * without black or blank pages.
 */
export function getPdfJsDocumentParams(
  source: Uint8Array | { url: string; rangeChunkSize?: number }
) {
  const base = {
    cMapUrl: resolvePdfJsAssetBaseUrl('pdfjs/cmaps/'),
    cMapPacked: true,
    standardFontDataUrl: resolvePdfJsAssetBaseUrl('pdfjs/standard_fonts/'),
    wasmUrl: resolvePdfJsAssetBaseUrl('pdfjs/wasm/'),
    iccUrl: resolvePdfJsAssetBaseUrl('pdfjs/iccs/'),
    useSystemFonts: true,
    useWasm: true,
    useWorkerFetch: true,
    isEvalSupported: false,
  };
  if (source instanceof Uint8Array) {
    return { ...base, data: source };
  }
  return {
    ...base,
    url: source.url,
    rangeChunkSize: source.rangeChunkSize ?? 1024 * 1024,
    disableAutoFetch: true,
    disableStream: false,
  };
}

/**
 * Maximum physical canvas pixel area (width * height) to prevent iOS Safari / mobile GPU
 * canvas allocation failures that otherwise paint solid black or blank pages.
 */
const MAX_SAFE_CANVAS_PIXELS = 6_500_000;

/**
 * Safely renders a PDF.js v6 page onto an HTMLCanvasElement with:
 * - Dynamic DPR capped to device memory limits (crisp up to 2x, never black on iPhone/iPad)
 * - Exact pdfjs-dist v6 `transform` + `background: '#ffffff'` parameters
 * - Explicit white page pre-fill across the full physical pixel buffer
 */
export function renderPdfPageToCanvas(params: {
  page: pdfjsLib.PDFPageProxy;
  canvas: HTMLCanvasElement;
  viewport: ReturnType<pdfjsLib.PDFPageProxy['getViewport']>;
  requestedDpr?: number;
  setCssSize?: boolean;
}): { cancel: () => void; promise: Promise<void> } {
  const { page, canvas, viewport, requestedDpr, setCssSize = true } = params;
  const cssWidth = Math.max(1, Math.floor(viewport.width));
  const cssHeight = Math.max(1, Math.floor(viewport.height));

  const rawDpr =
    typeof requestedDpr === 'number' && requestedDpr > 0
      ? requestedDpr
      : typeof window !== 'undefined'
        ? Math.min(window.devicePixelRatio || 1, 2)
        : 1;

  const baseArea = cssWidth * cssHeight;
  const maxDprForBudget =
    baseArea > 0 ? Math.sqrt(MAX_SAFE_CANVAS_PIXELS / baseArea) : 1;
  const effectiveDpr = Math.max(0.75, Math.min(rawDpr, maxDprForBudget));

  const physicalWidth = Math.max(1, Math.floor(cssWidth * effectiveDpr));
  const physicalHeight = Math.max(1, Math.floor(cssHeight * effectiveDpr));

  canvas.width = physicalWidth;
  canvas.height = physicalHeight;
  if (setCssSize) {
    canvas.style.width = `${cssWidth}px`;
    canvas.style.height = `${cssHeight}px`;
  }

  const ctx = canvas.getContext('2d', { alpha: false });
  if (ctx) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, physicalWidth, physicalHeight);
  }

  const transform =
    Math.abs(effectiveDpr - 1) > 0.001
      ? [effectiveDpr, 0, 0, effectiveDpr, 0, 0]
      : undefined;

  return page.render({
    canvas,
    viewport,
    transform,
    background: '#ffffff',
    intent: 'display',
  });
}

function validatePdfHeadAndTail(
  headBytes: Uint8Array,
  tailBytes: Uint8Array,
  sizeBytes: number,
  fileName: string,
  maxBytes: number
): PdfValidationResult {
  if (sizeBytes < MIN_PDF_BYTES) {
    return {
      valid: false,
      sizeBytes,
      error: `"${fileName}" is empty or too small to be a valid PDF file (फाइल खाली वा अधुरो छ)।`,
    };
  }
  if (sizeBytes > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    return {
      valid: false,
      sizeBytes,
      error: `"${fileName}" exceeds the configured ${maxMb} MB PDF limit (PDF फाइल ${maxMb} MB भन्दा सानो हुनुपर्छ)।`,
    };
  }

  let headStr = '';
  for (let i = 0; i < headBytes.byteLength; i++) {
    headStr += String.fromCharCode(headBytes[i]);
  }
  const headerMatch = headStr.match(/%PDF-(\d+\.\d+)/);
  if (!headerMatch) {
    return {
      valid: false,
      sizeBytes,
      error: `"${fileName}" is not a valid PDF document (invalid %PDF- header / अमान्य PDF फाइल)।`,
    };
  }

  let tailStr = '';
  for (let i = 0; i < tailBytes.byteLength; i++) {
    tailStr += String.fromCharCode(tailBytes[i]);
  }
  const hasEof = tailStr.includes('%%EOF');
  const hasStartXref =
    tailStr.includes('startxref') || tailStr.includes('/Root') || headStr.includes('obj');
  if (!hasEof || !hasStartXref) {
    return {
      valid: false,
      sizeBytes,
      error: `"${fileName}" appears to be corrupted or truncated (missing %%EOF / xref structure — फाइल बिग्रेको छ)।`,
    };
  }

  return {
    valid: true,
    sizeBytes,
    pdfVersion: headerMatch[1],
  };
}

/**
 * Validates raw PDF bytes for magic header (%PDF-), file size bounds,
 * and basic structural integrity (%%EOF / xref / obj markers) to detect corrupted PDFs safely.
 */
export function validatePdfBytes(
  bytes: Uint8Array,
  fileName = 'document.pdf',
  maxBytes = MAX_PDF_BYTES
): PdfValidationResult {
  const sizeBytes = bytes.byteLength;
  const head = bytes.subarray(0, Math.min(1024, sizeBytes));
  const tail = bytes.subarray(Math.max(0, sizeBytes - 4096), sizeBytes);
  return validatePdfHeadAndTail(head, tail, sizeBytes, fileName, maxBytes);
}

/**
 * Memory-safe File validation: inspects ONLY the first 1 KB and last 4 KB via File.slice()
 * so 100-500 MB PDFs validate instantly without allocating full-file RAM buffers.
 */
export async function validatePdfFile(
  file: File,
  maxBytesOverride?: number
): Promise<PdfValidationResult> {
  if (file.type && file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
    return {
      valid: false,
      sizeBytes: file.size,
      error: `"${file.name}" is not a PDF file (.pdf required / कृपया PDF फाइल मात्र छान्नुहोस्)।`,
    };
  }
  const cfg = maxBytesOverride ? null : await getLocalPdfUploadConfig();
  const maxBytes = maxBytesOverride || cfg?.maxPdfBytes || MAX_PDF_BYTES;
  if (file.size > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    return {
      valid: false,
      sizeBytes: file.size,
      error: `"${file.name}" (${Math.round(file.size / (1024 * 1024))} MB) exceeds the configured ${maxMb} MB server limit.`,
    };
  }

  const headBuf = await file.slice(0, Math.min(1024, file.size)).arrayBuffer();
  const tailBuf = await file.slice(Math.max(0, file.size - 4096), file.size).arrayBuffer();
  return validatePdfHeadAndTail(
    new Uint8Array(headBuf),
    new Uint8Array(tailBuf),
    file.size,
    file.name,
    maxBytes
  );
}

/**
 * Full-document Unicode search (English and Nepali Devanagari) across extracted PDF pages.
 */
export function searchPdfPages(
  pages: Array<{ pageNumber: number; text: string }>,
  query: string
): PdfSearchMatch[] {
  const cleanQuery = query.trim().toLowerCase();
  if (!cleanQuery) return [];

  const matches: PdfSearchMatch[] = [];
  for (const page of pages) {
    const raw = page.text || '';
    const lower = raw.toLowerCase();
    let idx = lower.indexOf(cleanQuery);
    if (idx === -1) continue;

    let count = 0;
    const firstIdx = idx;
    while (idx !== -1) {
      count++;
      idx = lower.indexOf(cleanQuery, idx + cleanQuery.length);
    }

    const start = Math.max(0, firstIdx - 40);
    const end = Math.min(raw.length, firstIdx + cleanQuery.length + 70);
    const snippet =
      (start > 0 ? '...' : '') +
      raw.slice(start, end).replace(/\s+/g, ' ').trim() +
      (end < raw.length ? '...' : '');

    matches.push({
      pageNumber: page.pageNumber,
      matchCount: count,
      snippet,
    });
  }
  return matches;
}

const DEVANAGARI_DIGITS: Record<string, string> = {
  '०': '0',
  '१': '1',
  '२': '2',
  '३': '3',
  '४': '4',
  '५': '5',
  '६': '6',
  '७': '7',
  '८': '8',
  '९': '9',
};

function normalizeDigits(str: string): string {
  return str.replace(/[०-९]/g, (d) => DEVANAGARI_DIGITS[d] || d);
}

/**
 * Automatically inspects top & bottom lines of a PDF page's text
 * to detect if a printed page number is written on the page (e.g., "Page 2", "पेज 3", "- 4 -").
 */
export function detectPrintedPageNumber(pageText: string): number | null {
  const lines = pageText
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return null;

  const edgeLines = [...lines.slice(0, 2), ...lines.slice(-2)];
  for (const rawLine of edgeLines) {
    const line = normalizeDigits(rawLine);
    const explicitMatch = line.match(
      /^(?:page|pg|p\.|पेज|पृष्ठ)\s*(?:no\.?|number|नंबर|संख्या)?\s*[:.\-#]?\s*(\d{1,4})(?:\s*(?:of|\/)\s*\d{1,4})?$/i
    );
    if (explicitMatch) {
      const n = Number(explicitMatch[1]);
      if (n >= 1 && n <= 3000) return n;
    }
    const standaloneMatch = line.match(/^[\-–—|[\]()\s]*(\d{1,4})[\-–—|[\]()\s]*$/);
    if (standaloneMatch) {
      const n = Number(standaloneMatch[1]);
      if (n >= 1 && n <= 3000) return n;
    }
  }
  return null;
}

export function extractPageHeading(pageText: string, pageNumber: number): string {
  const lines = pageText
    .split('\n')
    .map((l) => l.trim())
    .filter(
      (l) =>
        l.length >= 3 &&
        !/^(?:page|pg|p\.|पेज|पृष्ठ)?\s*[\-–—]?\s*\d{1,4}\s*[\-–—]?$/i.test(normalizeDigits(l))
    );
  if (lines.length === 0) return `Page ${pageNumber}`;
  return lines[0].slice(0, 90);
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

const tesseractWorkerCache = new Map<string, Promise<import('tesseract.js').Worker>>();

async function getOrCreateTesseractWorker(code: string): Promise<import('tesseract.js').Worker> {
  const existing = tesseractWorkerCache.get(code);
  if (existing) return existing;

  const promise = (async () => {
    const { createWorker } = await import('tesseract.js');
    return await Promise.race([
      createWorker(code),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Offline OCR language data unavailable')), 20_000)
      ),
    ]);
  })();

  tesseractWorkerCache.set(code, promise);
  promise.catch(() => {
    if (tesseractWorkerCache.get(code) === promise) {
      tesseractWorkerCache.delete(code);
    }
  });
  return promise;
}

export async function runOfflineTesseractOcr(
  input: HTMLCanvasElement | string,
  lang: 'eng' | 'eng+nep' | 'nep+eng' = 'eng'
): Promise<string> {
  const tryLang = async (code: string): Promise<string> => {
    const worker = await getOrCreateTesseractWorker(code);
    const result = await worker.recognize(input);
    return (result.data.text || '').trim();
  };

  try {
    return await tryLang(lang);
  } catch {
    if (lang !== 'eng') {
      try {
        // Retry with English only as a final fallback so English/math pages still extract
        return await tryLang('eng');
      } catch {
        return '';
      }
    }
    return '';
  }
}

interface VisualTextToken {
  str: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Multiply two 2D affine transform matrices [a, b, c, d, e, f] (same convention as PDF.js Util.transform).
 */
function multiplyAffine(m1: number[], m2: number[]): number[] {
  return [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
  ];
}

/**
 * Extracts text from a PDF page in strict visual reading order (top-to-bottom, left-to-right),
 * matching the actual printed page layout rather than the arbitrary internal PDF stream order.
 * Fixes jumbled ("नीचे ऊपर") text in Math/Science/CDC textbooks with boxes, headers, and diagrams.
 */
export async function extractOrderedTextFromPdfPage(
  page: pdfjsLib.PDFPageProxy,
  rotation = 0
): Promise<string> {
  const viewport = page.getViewport({ scale: 1, rotation });
  const textContent = await page.getTextContent();
  const vpTransform = Array.isArray(viewport.transform)
    ? (viewport.transform as number[])
    : [1, 0, 0, -1, 0, viewport.height];

  const tokens: VisualTextToken[] = [];
  const rawFallbackParts: string[] = [];
  for (const rawItem of textContent.items) {
    if (!('str' in rawItem)) continue;
    const textStr = rawItem.str;
    if (!textStr || !textStr.trim()) continue;
    rawFallbackParts.push(textStr);

    try {
      const itemTransform = Array.isArray(rawItem.transform)
        ? (rawItem.transform as number[])
        : [12, 0, 0, 12, 0, 0];
      const tx = multiplyAffine(vpTransform, itemTransform);

      const fontHeight = Math.max(
        6,
        Math.hypot(tx[2], tx[3]) || Math.hypot(itemTransform[0], itemTransform[1]) || 12
      );
      const width =
        typeof rawItem.width === 'number' && rawItem.width > 0
          ? rawItem.width
          : Math.max(4, textStr.length * fontHeight * 0.48);

      if (Number.isFinite(tx[4]) && Number.isFinite(tx[5])) {
        tokens.push({
          str: textStr,
          x: tx[4],
          y: tx[5],
          width,
          height: fontHeight,
        });
      }
    } catch {
      // Malformed transform item — still captured in rawFallbackParts
    }
  }

  if (tokens.length === 0) {
    return rawFallbackParts.length > 0
      ? normalizeNepaliPdfText(rawFallbackParts.join(' '))
      : '';
  }

  // Sort roughly top-to-bottom first, then cluster tokens onto the same visual line
  tokens.sort((a, b) => {
    const dy = a.y - b.y;
    if (Math.abs(dy) > 2) return dy;
    return a.x - b.x;
  });

  interface VisualLine {
    y: number;
    height: number;
    tokens: VisualTextToken[];
  }

  const lines: VisualLine[] = [];
  for (const token of tokens) {
    let matchedLine: VisualLine | null = null;
    let bestDy = Number.POSITIVE_INFINITY;

    for (let i = lines.length - 1; i >= Math.max(0, lines.length - 12); i--) {
      const candidate = lines[i];
      const tolerance = Math.max(4.5, Math.min(candidate.height, token.height) * 0.55);
      const dy = Math.abs(token.y - candidate.y);
      if (dy <= tolerance && dy < bestDy) {
        bestDy = dy;
        matchedLine = candidate;
      }
    }

    if (matchedLine) {
      matchedLine.tokens.push(token);
      // Keep running average Y so slightly tilted scans stay aligned
      const n = matchedLine.tokens.length;
      matchedLine.y = (matchedLine.y * (n - 1) + token.y) / n;
      matchedLine.height = Math.max(matchedLine.height, token.height);
    } else {
      lines.push({
        y: token.y,
        height: token.height,
        tokens: [token],
      });
    }
  }

  // Final strict top-to-bottom sort of lines
  lines.sort((a, b) => a.y - b.y);

  const outputLines: string[] = [];
  let prevLine: VisualLine | null = null;

  for (const line of lines) {
    // Sort tokens strictly left-to-right inside each visual line
    line.tokens.sort((a, b) => a.x - b.x);

    let lineText = '';
    let prevToken: VisualTextToken | null = null;

    for (const tok of line.tokens) {
      const cleanTok = tok.str.replace(/\s+/g, ' ');
      if (!cleanTok.trim()) continue;

      if (prevToken) {
        const prevRight = prevToken.x + prevToken.width;
        const gap = tok.x - prevRight;
        const avgCharW = Math.max(3.5, (prevToken.height + tok.height) * 0.24);

        if (gap > avgCharW * 4.5) {
          // Wide visual column gap (common in Math tables / exercises)
          lineText += '   ';
        } else if (
          gap > avgCharW * 0.22 &&
          !lineText.endsWith(' ') &&
          !cleanTok.startsWith(' ')
        ) {
          lineText += ' ';
        }
      }

      lineText += cleanTok;
      prevToken = tok;
    }

    const trimmedLine = lineText.replace(/[ \t]{4,}/g, '   ').trim();
    if (!trimmedLine) continue;

    if (prevLine) {
      const verticalGap = line.y - prevLine.y;
      const baseLineH = Math.max(10, (prevLine.height + line.height) * 0.5);
      // Insert a clean blank line when there is a noticeable paragraph / section break on the page
      if (verticalGap > baseLineH * 1.85) {
        outputLines.push('');
      }
    }

    outputLines.push(trimmedLine);
    prevLine = line;
  }

  return normalizeNepaliPdfText(outputLines.join('\n'));
}

async function extractTextFromPdfPage(page: pdfjsLib.PDFPageProxy): Promise<string> {
  return extractOrderedTextFromPdfPage(page, 0);
}

/**
 * Inspects any PDF file immediately and returns page-by-page detected text
 * (Page 1, Page 2, Page 3...) without mutating the database yet.
 */
export async function inspectPdfPagesOffline(params: {
  file: File;
  enableLocalOcr?: boolean;
  onProgress?: (p: PdfProcessProgress) => void;
}): Promise<{ totalPages: number; pages: DetectedPageText[] }> {
  const { file, enableLocalOcr = false, onProgress } = params;
  onProgress?.({ stage: 'loading', message: 'Validating & reading PDF file...', percent: 6 });

  const rawBuffer = await file.arrayBuffer();
  const pdfBytes = new Uint8Array(rawBuffer);
  const validation = validatePdfBytes(pdfBytes, file.name);
  if (!validation.valid) {
    throw new Error(validation.error || 'Corrupted or invalid PDF file.');
  }

  let pdfDoc: pdfjsLib.PDFDocumentProxy;
  try {
    pdfDoc = await pdfjsLib.getDocument(getPdfJsDocumentParams(pdfBytes)).promise;
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'PDF parser error';
    throw new Error(
      `Unable to open "${file.name}". The PDF may be corrupted or password-protected (${detail}).`
    );
  }

  const totalPages = pdfDoc.numPages;
  const pages: DetectedPageText[] = [];
  let ocrCount = 0;

  for (let p = 1; p <= totalPages; p++) {
    const pct = 10 + Math.round((p / totalPages) * 85);
    onProgress?.({
      stage: 'extracting',
      message: `Detecting Page ${p} of ${totalPages}...`,
      percent: pct,
      currentPage: p,
      totalPages,
    });

    const page = await pdfDoc.getPage(p);
    let text = await extractTextFromPdfPage(page);
    let sourceType: DetectedPageText['sourceType'] = text.length > 0 ? 'pdf_text' : 'empty';

    if (text.length < 30 && enableLocalOcr && ocrCount < 15) {
      onProgress?.({
        stage: 'ocr',
        message: `Running Offline OCR on Page ${p}...`,
        percent: pct,
        currentPage: p,
        totalPages,
      });
      try {
        const viewport = page.getViewport({ scale: 1.5 });
        const canvas = document.createElement('canvas');
        await renderPdfPageToCanvas({
          page,
          canvas,
          viewport,
          requestedDpr: 1,
          setCssSize: false,
        }).promise;
        const ocrText = await runOfflineTesseractOcr(canvas);
        if (ocrText.length > text.length) {
          text = ocrText;
          sourceType = 'ocr_tesseract';
          ocrCount++;
        }
      } catch {
        // Continue gracefully
      }
    }

    pages.push({
      pageNumber: p,
      printedPageNumber: detectPrintedPageNumber(text),
      heading: extractPageHeading(text, p),
      text,
      wordCount: countWords(text),
      sourceType,
    });
  }

  onProgress?.({
    stage: 'done',
    message: `Detected all ${totalPages} pages successfully!`,
    percent: 100,
    currentPage: totalPages,
    totalPages,
  });

  return { totalPages, pages };
}

export async function processAndIndexBookOffline(params: {
  file: File;
  title: string;
  subjectId: string;
  subjectName: string;
  classLevel: string;
  academicYear: string;
  author?: string;
  coverColor?: string;
  ownerId: string;
  classroomId?: string;
  enableLocalOcr?: boolean;
  resumeUploadId?: string;
  existingBookId?: string;
  onUploadSession?: (session: { uploadId: string; bookId: string }) => void;
  onProgress?: (p: PdfProcessProgress) => void;
}): Promise<{ book: Book; chapters: Chapter[]; chunks: TextChunk[]; pages: DetectedPageText[] }> {
  const {
    file,
    title,
    subjectId,
    subjectName,
    classLevel,
    academicYear,
    author,
    coverColor,
    ownerId,
    classroomId,
    enableLocalOcr = false,
    resumeUploadId,
    existingBookId,
    onUploadSession,
    onProgress,
  } = params;

  onProgress?.({ stage: 'loading', message: 'Validating PDF header & structure...', percent: 4 });

  const validation = await validatePdfFile(file);
  if (!validation.valid) {
    throw new Error(validation.error || 'Corrupted or invalid PDF file.');
  }

  const bookId = existingBookId || generateId('book');
  const now = Date.now();
  const isLargeFile = file.size >= LARGE_PDF_STREAM_THRESHOLD_BYTES;

  let pdfDoc: pdfjsLib.PDFDocumentProxy;
  let storedViaChunkedStream = false;

  if (isLargeFile) {
    // Large PDF (>48 MB, including >100 MB textbooks): stream via resumable 4 MB chunks to local disk first!
    onProgress?.({
      stage: 'saving',
      message: `Streaming large PDF (${Math.round(file.size / (1024 * 1024))} MB) in 4 MB chunks...`,
      percent: 6,
    });
    const uploaded = await uploadPdfChunkedToLocalServer(bookId, file, {
      resumeUploadId,
      onUploadId: (uploadId) => onUploadSession?.({ uploadId, bookId }),
      onProgress: (p) => {
        onProgress?.({
          stage: 'saving',
          message: `Uploading chunk ${p.chunkIndex}/${p.totalChunks} (${p.percent}%) — safe to resume...`,
          percent: 6 + Math.round(p.percent * 0.24),
        });
      },
    });

    if (uploaded) {
      storedViaChunkedStream = true;
      onProgress?.({
        stage: 'loading',
        message: 'Opening streamed PDF via HTTP Range reader...',
        percent: 32,
      });
      try {
        pdfDoc = await pdfjsLib.getDocument(
          getPdfJsDocumentParams({ url: uploaded.streamUrl, rangeChunkSize: 1024 * 1024 })
        ).promise;
      } catch (err) {
        const detail = err instanceof Error ? err.message : 'PDF parser error';
        throw new Error(
          `Failed to open streamed "${file.name}". The PDF may be corrupted or password-protected (${detail}).`
        );
      }
    } else {
      // Fallback when local server is not running (pure browser static host)
      const rawBuffer = await file.arrayBuffer();
      const pdfBytes = new Uint8Array(rawBuffer);
      try {
        pdfDoc = await pdfjsLib.getDocument(getPdfJsDocumentParams(pdfBytes)).promise;
      } catch (err) {
        const detail = err instanceof Error ? err.message : 'PDF parser error';
        throw new Error(
          `Failed to parse "${file.name}". The file may be corrupted or encrypted (${detail}).`
        );
      }
      onProgress?.({ stage: 'saving', message: 'Saving PDF to browser storage...', percent: 18 });
      await savePdfLocally(bookId, rawBuffer, { fileName: file.name, title });
    }
  } else {
    const rawBuffer = await file.arrayBuffer();
    const pdfCopyForStorage = rawBuffer.slice(0);
    const pdfBytes = new Uint8Array(rawBuffer);
    try {
      const loadingTask = pdfjsLib.getDocument(getPdfJsDocumentParams(pdfBytes));
      pdfDoc = await loadingTask.promise;
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'PDF parser error';
      throw new Error(
        `Failed to parse "${file.name}". The file may be corrupted or encrypted (${detail}).`
      );
    }
    onProgress?.({ stage: 'saving', message: 'Saving PDF to local computer storage...', percent: 14 });
    await savePdfLocally(bookId, pdfCopyForStorage, { fileName: file.name, title });
  }

  const totalPages = pdfDoc.numPages;

  // Render Page 1 cover thumbnail (with white background) so uploaded books display their real cover photo & design
  let coverImageDataUrl: string | undefined;
  if (typeof document !== 'undefined' && totalPages >= 1) {
    try {
      const coverPage = await pdfDoc.getPage(1);
      const baseVp = coverPage.getViewport({ scale: 1 });
      const targetWidth = 420;
      const scale = Math.max(0.4, Math.min(1.3, targetWidth / Math.max(1, baseVp.width)));
      const vp = coverPage.getViewport({ scale });
      const coverCanvas = document.createElement('canvas');
      await renderPdfPageToCanvas({
        page: coverPage,
        canvas: coverCanvas,
        viewport: vp,
        requestedDpr: 1,
        setCssSize: false,
      }).promise;
      coverImageDataUrl = coverCanvas.toDataURL('image/jpeg', 0.86);
    } catch {
      // Non-fatal — fall back to default subject cover if canvas unavailable
    }
  }

  if (storedViaChunkedStream) {
    onProgress?.({
      stage: 'extracting',
      message: `PDF saved cleanly (${Math.round(file.size / (1024 * 1024))} MB). Indexing ${totalPages} pages...`,
      percent: 36,
      totalPages,
    });
  }

  const initialBook: Book = {
    id: bookId,
    ownerId,
    classroomId,
    title: title.trim(),
    subjectId,
    subjectName,
    classLevel: classLevel.trim() || 'कक्षा १',
    academicYear: academicYear.trim() || String(new Date().getFullYear()),
    author: author?.trim() || '',
    coverColor: coverColor || 'blue',
    coverImageDataUrl,
    totalPages,
    fileSizeBytes: file.size,
    fileName: file.name,
    indexStatus: 'extracting',
    indexedPages: 0,
    ocrPages: 0,
    chunkCount: 0,
    createdAt: now,
    updatedAt: now,
  };
  await dbPut('books', initialBook);

  const pageRecords: Array<{
    pageNumber: number;
    printedPageNumber: number | null;
    heading: string;
    text: string;
    wordCount: number;
    sourceType: 'pdf_text' | 'ocr_tesseract';
  }> = [];

  let ocrPagesCount = 0;

  for (let p = 1; p <= totalPages; p++) {
    const pct = 18 + Math.round((p / totalPages) * 52);
    onProgress?.({
      stage: 'extracting',
      message: `Detecting & extracting Page ${p} of ${totalPages}...`,
      percent: pct,
      currentPage: p,
      totalPages,
    });

    const page = await pdfDoc.getPage(p);
    let extractedText = await extractTextFromPdfPage(page);
    let sourceType: 'pdf_text' | 'ocr_tesseract' = 'pdf_text';

    if (extractedText.length < 30 && enableLocalOcr && ocrPagesCount < 15) {
      onProgress?.({
        stage: 'ocr',
        message: `Running local OCR on scanned page ${p}...`,
        percent: pct,
        currentPage: p,
        totalPages,
      });
      try {
        const viewport = page.getViewport({ scale: 1.5 });
        const canvas = document.createElement('canvas');
        await renderPdfPageToCanvas({
          page,
          canvas,
          viewport,
          requestedDpr: 1,
          setCssSize: false,
        }).promise;
        const ocrText = await runOfflineTesseractOcr(canvas);
        if (ocrText.length > extractedText.length) {
          extractedText = ocrText;
          sourceType = 'ocr_tesseract';
          ocrPagesCount++;
        }
      } catch {
        // Continue gracefully if scanned page cannot be OCR'd offline
      }
    }

    pageRecords.push({
      pageNumber: p,
      printedPageNumber: detectPrintedPageNumber(extractedText),
      heading: extractPageHeading(extractedText, p),
      text: extractedText,
      wordCount: countWords(extractedText),
      sourceType,
    });
  }

  onProgress?.({
    stage: 'chapters',
    message: 'Detecting chapters and page sections offline...',
    percent: 76,
    totalPages,
  });

  const chapterDrafts = detectChaptersOffline(pageRecords, totalPages, title.trim());
  const chapters: Chapter[] = chapterDrafts.map((ch) => ({
    id: generateId('ch'),
    bookId,
    ownerId,
    title: ch.title,
    chapterNumber: ch.chapterNumber,
    startPage: ch.startPage,
    endPage: ch.endPage,
    summary: ch.summary,
    createdAt: now,
    updatedAt: now,
  }));
  await dbPutMany('chapters', chapters);

  onProgress?.({
    stage: 'indexing',
    message: 'Indexing Page 1, 2, 3... text for instant Q&A...',
    percent: 88,
    totalPages,
  });

  const chunks: TextChunk[] = [];
  for (const page of pageRecords) {
    if (!page.text || page.text.trim().length < 5) continue;
    const ch = findChapterForPage(page.pageNumber, chapters);
    const pieces = splitPageIntoChunks(page.text, 850, 120);
    pieces.forEach((piece, idx) => {
      chunks.push({
        id: generateId('chk'),
        bookId,
        bookTitle: title.trim(),
        subjectId,
        chapterId: ch?.id,
        chapterTitle: ch?.title || `Page ${page.pageNumber}`,
        pageNumber: page.pageNumber,
        printedPageNumber: page.printedPageNumber,
        chunkIndex: idx,
        text: piece,
        sourceType: page.sourceType,
        keywords: extractKeywords(piece, 22),
        ownerId,
        createdAt: now,
      });
    });
  }

  await dbPutMany('chunks', chunks);

  const finalBook: Book = {
    ...initialBook,
    indexStatus: 'indexed',
    indexedPages: pageRecords.filter((p) => p.text.trim().length >= 5).length,
    ocrPages: ocrPagesCount,
    chunkCount: chunks.length,
    updatedAt: Date.now(),
  };
  await dbPut('books', finalBook);

  onProgress?.({
    stage: 'done',
    message: `Ready! ${totalPages} pages detected & ${chunks.length} passages indexed offline.`,
    percent: 100,
    currentPage: totalPages,
    totalPages,
  });

  const detectedPages: DetectedPageText[] = pageRecords.map((p) => ({
    pageNumber: p.pageNumber,
    printedPageNumber: p.printedPageNumber,
    heading: p.heading,
    text: p.text,
    wordCount: p.wordCount,
    sourceType: p.text.trim().length > 0 ? p.sourceType : 'empty',
  }));

  return { book: finalBook, chapters, chunks, pages: detectedPages };
}

/**
 * Allows a parent or student to manually add/update text for any scanned page
 * so offline Digital Teacher, Q&A, and Practice Exams can study that page even
 * when a scanned PDF has no embedded text layer.
 */
export async function saveManualPageTextOffline(params: {
  book: Book;
  pageNumber: number;
  text: string;
  chapters: Chapter[];
  ownerId: string;
}): Promise<TextChunk[]> {
  const { book, pageNumber, text, chapters, ownerId } = params;
  const existingChunks = await dbGetAll<TextChunk>('chunks');
  const toDelete = existingChunks
    .filter((c) => c.bookId === book.id && c.pageNumber === pageNumber)
    .map((c) => c.id);
  if (toDelete.length > 0) {
    await dbDeleteMany('chunks', toDelete);
  }

  const ch = findChapterForPage(pageNumber, chapters);
  const pieces = splitPageIntoChunks(text, 850, 120);
  const now = Date.now();
  const newChunks: TextChunk[] = pieces.map((piece, idx) => ({
    id: generateId('chk'),
    bookId: book.id,
    bookTitle: book.title,
    subjectId: book.subjectId,
    chapterId: ch?.id,
    chapterTitle: ch?.title || `Page ${pageNumber}`,
    pageNumber,
    chunkIndex: idx,
    text: piece,
    sourceType: 'manual_text',
    keywords: extractKeywords(piece, 22),
    ownerId,
    createdAt: now,
  }));

  await dbPutMany('chunks', newChunks);

  const remainingCount =
    existingChunks.filter((c) => c.bookId === book.id).length - toDelete.length + newChunks.length;
  await dbPut('books', {
    ...book,
    chunkCount: remainingCount,
    indexedPages: Math.max(book.indexedPages || 0, pageNumber),
    indexStatus: 'indexed',
    updatedAt: now,
  });

  return newChunks;
}
