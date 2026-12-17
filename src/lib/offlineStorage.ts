import {
  NEPAL_CDC_CLASS_1_TO_10_CATALOG,
  type NepalCdcCatalogBook,
} from './nepalCdcCatalog';
import { fetchOfficialCdcBookPdf } from './cdcBookFetcher';

const DB_NAME = 'my_smart_school_ai_offline';
const DB_VERSION = 1;
const STORE_PDFS = 'pdf_files';

// Singleton IndexedDB handle so we never re-open IndexedDB on every PDF read/write
let cachedDbPromise: Promise<IDBDatabase> | null = null;

// Lightweight in-memory LRU byte cache (max 2 PDFs) for instant book reopening
const MAX_MEMORY_PDF_CACHE = 2;
const memoryPdfBytesCache = new Map<string, ArrayBuffer>();

export interface PdfRecoveryMeta {
  fileName?: string;
  title?: string;
}

function setMemoryPdfCache(bookId: string, bytes: ArrayBuffer): void {
  if (memoryPdfBytesCache.has(bookId)) {
    memoryPdfBytesCache.delete(bookId);
  }
  memoryPdfBytesCache.set(bookId, bytes);
  if (memoryPdfBytesCache.size > MAX_MEMORY_PDF_CACHE) {
    const oldestKey = memoryPdfBytesCache.keys().next().value;
    if (oldestKey) memoryPdfBytesCache.delete(oldestKey);
  }
}

function isValidPdfBuffer(buf: ArrayBuffer | null | undefined): buf is ArrayBuffer {
  if (!buf || buf.byteLength < 1024) return false;
  const header = new Uint8Array(buf, 0, 4);
  return header[0] === 0x25 && header[1] === 0x50 && header[2] === 0x44 && header[3] === 0x46; // %PDF
}

function isCloudHostedDomain(): boolean {
  if (typeof window === 'undefined') return false;
  const host = (window.location.hostname || '').toLowerCase();
  return /\.(workers\.dev|pages\.dev|web\.app|firebaseapp\.com|github\.io|netlify\.app|vercel\.app)$/i.test(
    host
  );
}

function canUseLocalServerHttp(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof fetch === 'function' &&
    (window.location.protocol === 'http:' || window.location.protocol === 'https:') &&
    !isCloudHostedDomain()
  );
}

function openDb(): Promise<IDBDatabase> {
  if (cachedDbPromise) return cachedDbPromise;
  cachedDbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PDFS)) {
        db.createObjectStore(STORE_PDFS);
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onclose = () => {
        cachedDbPromise = null;
      };
      resolve(db);
    };
    req.onerror = () => {
      cachedDbPromise = null;
      reject(req.error);
    };
  });
  return cachedDbPromise;
}

const pdfMutationListeners = new Set<() => void>();

export function subscribePdfStorageMutations(listener: () => void): () => void {
  pdfMutationListeners.add(listener);
  return () => {
    pdfMutationListeners.delete(listener);
  };
}

function emitPdfMutation(): void {
  for (const listener of pdfMutationListeners) {
    try {
      listener();
    } catch {
      // ignore listener errors
    }
  }
}

async function putPdfInIndexedDb(bookId: string, bytes: ArrayBuffer): Promise<void> {
  const db = await openDb();
  setMemoryPdfCache(bookId, bytes);
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PDFS, 'readwrite');
    tx.objectStore(STORE_PDFS).put(bytes, bookId);
    tx.oncomplete = () => {
      emitPdfMutation();
      resolve();
    };
    tx.onerror = () => reject(tx.error);
  });
}

function persistPdfToDiskBackground(bookId: string, bytes: ArrayBuffer): void {
  if (!canUseLocalServerHttp() || !isValidPdfBuffer(bytes)) return;
  try {
    const copy = bytes.slice(0);
    void fetch(`/api/local-pdfs/${encodeURIComponent(bookId)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/pdf' },
      body: copy,
    }).catch(() => {
      // Older server versions without /api/local-pdfs silently ignore this
    });
  } catch {
    // ignore background disk sync failures
  }
}

export interface LocalPdfUploadConfig {
  maxPdfMb: number;
  maxPdfBytes: number;
  chunkSizeBytes: number;
  chunkedUploadSupported: boolean;
  rangeStreamingSupported: boolean;
  freeDiskBytes: number | null;
  totalDiskBytes: number | null;
}

const DEFAULT_UPLOAD_CONFIG: LocalPdfUploadConfig = {
  maxPdfMb: 500,
  maxPdfBytes: 500 * 1024 * 1024,
  chunkSizeBytes: 4 * 1024 * 1024,
  chunkedUploadSupported: false,
  rangeStreamingSupported: false,
  freeDiskBytes: null,
  totalDiskBytes: null,
};

let cachedUploadConfig: { value: LocalPdfUploadConfig; fetchedAt: number } | null = null;

export async function getLocalPdfUploadConfig(forceRefresh = false): Promise<LocalPdfUploadConfig> {
  if (!canUseLocalServerHttp()) return DEFAULT_UPLOAD_CONFIG;
  if (!forceRefresh && cachedUploadConfig && Date.now() - cachedUploadConfig.fetchedAt < 30_000) {
    return cachedUploadConfig.value;
  }
  try {
    const res = await fetch('/api/local-pdfs/config', { cache: 'no-store' });
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (res.ok && ct.includes('json')) {
      const data = (await res.json()) as Partial<LocalPdfUploadConfig>;
      const next: LocalPdfUploadConfig = {
        maxPdfMb: typeof data.maxPdfMb === 'number' && data.maxPdfMb >= 50 ? data.maxPdfMb : 500,
        maxPdfBytes:
          typeof data.maxPdfBytes === 'number' && data.maxPdfBytes >= 50 * 1024 * 1024
            ? data.maxPdfBytes
            : 500 * 1024 * 1024,
        chunkSizeBytes:
          typeof data.chunkSizeBytes === 'number' && data.chunkSizeBytes >= 512 * 1024
            ? data.chunkSizeBytes
            : 4 * 1024 * 1024,
        chunkedUploadSupported: Boolean(data.chunkedUploadSupported),
        rangeStreamingSupported: Boolean(data.rangeStreamingSupported),
        freeDiskBytes: typeof data.freeDiskBytes === 'number' ? data.freeDiskBytes : null,
        totalDiskBytes: typeof data.totalDiskBytes === 'number' ? data.totalDiskBytes : null,
      };
      cachedUploadConfig = { value: next, fetchedAt: Date.now() };
      return next;
    }
  } catch {
    // Fallback to default config if offline or server does not expose /config
  }
  return DEFAULT_UPLOAD_CONFIG;
}

export interface ChunkedUploadProgress {
  uploadId: string;
  chunkIndex: number;
  totalChunks: number;
  uploadedBytes: number;
  totalBytes: number;
  percent: number;
}

export class ResumableUploadError extends Error {
  uploadId: string;
  constructor(message: string, uploadId: string) {
    super(message);
    this.name = 'ResumableUploadError';
    this.uploadId = uploadId;
  }
}

export async function uploadPdfChunkedToLocalServer(
  bookId: string,
  file: File,
  options?: {
    resumeUploadId?: string;
    onProgress?: (p: ChunkedUploadProgress) => void;
    onUploadId?: (uploadId: string) => void;
  }
): Promise<{ uploadId: string; streamUrl: string; sizeBytes: number } | null> {
  if (!canUseLocalServerHttp()) return null;

  const cfg = await getLocalPdfUploadConfig();
  if (!cfg.chunkedUploadSupported) return null;

  const chunkSize = cfg.chunkSizeBytes || 4 * 1024 * 1024;
  const totalChunks = Math.max(1, Math.ceil(file.size / chunkSize));

  const initResp = await fetch('/api/local-pdfs/upload/init', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      bookId,
      fileName: file.name,
      totalSize: file.size,
      totalChunks,
      uploadId: options?.resumeUploadId,
    }),
  });

  const initJson = (await initResp.json().catch(() => ({}))) as {
    ok?: boolean;
    uploadId?: string;
    receivedChunks?: number[];
    error?: string;
  };
  if (!initResp.ok || !initJson.ok || !initJson.uploadId) {
    throw new Error(initJson.error || `Failed to start PDF upload (HTTP ${initResp.status}).`);
  }

  const uploadId = initJson.uploadId;
  options?.onUploadId?.(uploadId);
  const alreadyUploaded = new Set<number>(
    Array.isArray(initJson.receivedChunks) ? initJson.receivedChunks : []
  );

  let uploadedBytes = 0;
  for (const idx of alreadyUploaded) {
    const start = idx * chunkSize;
    const end = Math.min(file.size, start + chunkSize);
    uploadedBytes += Math.max(0, end - start);
  }

  for (let i = 0; i < totalChunks; i++) {
    if (alreadyUploaded.has(i)) {
      options?.onProgress?.({
        uploadId,
        chunkIndex: i + 1,
        totalChunks,
        uploadedBytes,
        totalBytes: file.size,
        percent: Math.min(99, Math.round((uploadedBytes / Math.max(1, file.size)) * 100)),
      });
      continue;
    }

    const start = i * chunkSize;
    const end = Math.min(file.size, start + chunkSize);
    const slice = file.slice(start, end);

    let chunkOk = false;
    let lastErr = 'Network error during chunk upload.';
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const putResp = await fetch(
          `/api/local-pdfs/upload/${encodeURIComponent(uploadId)}/chunk/${i}`,
          {
            method: 'PUT',
            headers: { 'Content-Type': 'application/octet-stream' },
            body: slice,
          }
        );
        if (putResp.ok) {
          chunkOk = true;
          break;
        }
        const errBody = (await putResp.json().catch(() => ({}))) as { error?: string };
        lastErr = errBody.error || `Chunk ${i + 1}/${totalChunks} failed (HTTP ${putResp.status}).`;
      } catch (err) {
        lastErr = err instanceof Error ? err.message : lastErr;
      }
      if (attempt < 3) {
        await new Promise((r) => setTimeout(r, 400 * attempt));
      }
    }

    if (!chunkOk) {
      throw new ResumableUploadError(
        `${lastErr} Click Resume/Retry to continue from chunk ${i + 1}/${totalChunks}.`,
        uploadId
      );
    }

    uploadedBytes += end - start;
    options?.onProgress?.({
      uploadId,
      chunkIndex: i + 1,
      totalChunks,
      uploadedBytes,
      totalBytes: file.size,
      percent: Math.min(99, Math.round((uploadedBytes / Math.max(1, file.size)) * 100)),
    });
  }

  const completeResp = await fetch(
    `/api/local-pdfs/upload/${encodeURIComponent(uploadId)}/complete`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    }
  );
  const completeJson = (await completeResp.json().catch(() => ({}))) as {
    ok?: boolean;
    streamUrl?: string;
    sizeBytes?: number;
    error?: string;
  };
  if (!completeResp.ok || !completeJson.ok) {
    throw new ResumableUploadError(
      completeJson.error || 'Failed to finalize uploaded PDF.',
      uploadId
    );
  }

  emitPdfMutation();
  return {
    uploadId,
    streamUrl: completeJson.streamUrl || `/api/local-pdfs/${encodeURIComponent(bookId)}`,
    sizeBytes: completeJson.sizeBytes || file.size,
  };
}

export async function getPdfStreamUrlIfAvailable(
  bookId: string
): Promise<{ streamUrl: string; sizeBytes: number; supportsRange: boolean } | null> {
  if (!canUseLocalServerHttp()) return null;
  const streamUrl = `/api/local-pdfs/${encodeURIComponent(bookId)}`;
  try {
    const resp = await fetch(streamUrl, { method: 'HEAD', cache: 'no-store' });
    if (!resp.ok) return null;
    const contentType = (resp.headers.get('Content-Type') || '').toLowerCase();
    // Critical: reject Express SPA HTML fallback (older EXE servers without /api/local-pdfs)
    if (!contentType.includes('application/pdf') && !contentType.includes('application/octet-stream')) {
      return null;
    }
    const len = Number(resp.headers.get('Content-Length') || 0);
    const acceptRanges = (resp.headers.get('Accept-Ranges') || '').toLowerCase();
    if (len > 1024) {
      return {
        streamUrl,
        sizeBytes: len,
        supportsRange: acceptRanges.includes('bytes'),
      };
    }
  } catch {
    // ignore
  }
  return null;
}

export async function hasIndexedDbQuotaFor(bytesNeeded: number): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.storage?.estimate) {
    return bytesNeeded <= 80 * 1024 * 1024;
  }
  try {
    const est = await navigator.storage.estimate();
    if (typeof est.quota === 'number' && typeof est.usage === 'number') {
      const free = est.quota - est.usage;
      return free > bytesNeeded + 40 * 1024 * 1024;
    }
  } catch {
    // ignore estimate failure
  }
  return bytesNeeded <= 80 * 1024 * 1024;
}

export async function savePdfLocally(
  bookId: string,
  bytes: ArrayBuffer,
  fallbackMeta?: PdfRecoveryMeta
): Promise<void> {
  const canFitIdb = await hasIndexedDbQuotaFor(bytes.byteLength);
  if (canFitIdb) {
    await putPdfInIndexedDb(bookId, bytes);
  }
  persistPdfToDiskBackground(bookId, bytes);

  // Also mirror under canonical Nepal CDC ID (e.g., cdc_g1_nepali) so books survive app updates
  // and are recognized immediately across both Book Library and Download Center without re-downloading.
  const matched = matchCatalogBook(bookId, fallbackMeta);
  if (matched && matched.id !== bookId) {
    if (canFitIdb) {
      await putPdfInIndexedDb(matched.id, bytes).catch(() => {});
    }
    persistPdfToDiskBackground(matched.id, bytes);
  }
}

/**
 * Reads a PDF strictly from memory / IndexedDB without hitting the local server.
 * Used during backup export so offline backups never stall on network requests.
 */
export async function getPdfFromIndexedDbOnly(bookId: string): Promise<ArrayBuffer | null> {
  const cached = memoryPdfBytesCache.get(bookId);
  if (cached && cached.byteLength > 0) {
    return cached;
  }
  try {
    const db = await openDb();
    const bytes = await new Promise<ArrayBuffer | null>((resolve, reject) => {
      const tx = db.transaction(STORE_PDFS, 'readonly');
      const req = tx.objectStore(STORE_PDFS).get(bookId);
      req.onsuccess = () => resolve((req.result as ArrayBuffer | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
    if (bytes && bytes.byteLength > 0) {
      setMemoryPdfCache(bookId, bytes);
    }
    return bytes;
  } catch {
    return null;
  }
}

function normalizeLookup(val?: string): string {
  return (val || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

export function matchCatalogBook(bookId: string, meta?: PdfRecoveryMeta): NepalCdcCatalogBook | null {
  const cleanId = bookId.trim();
  const cleanFile = normalizeLookup(meta?.fileName);
  const cleanTitle = normalizeLookup(meta?.title);

  for (const item of NEPAL_CDC_CLASS_1_TO_10_CATALOG) {
    if (item.id === cleanId || cleanId.includes(item.id)) return item;
    if (cleanFile && normalizeLookup(item.fileName) === cleanFile) return item;
    if (
      cleanTitle &&
      (normalizeLookup(item.titleNe) === cleanTitle || normalizeLookup(item.titleEn) === cleanTitle)
    ) {
      return item;
    }
  }

  // Fallback match for ALL Nepal CDC subjects with grade number (Nepali, English, Math, Science, Social, Serofero, Health)
  const probe = `${cleanTitle} ${cleanFile}`;
  if (probe.trim()) {
    const nepDigits: Record<string, string> = {
      '०': '0', '१': '1', '२': '2', '३': '3', '४': '4',
      '५': '5', '६': '6', '७': '7', '८': '8', '९': '9',
    };
    const asciiProbe = probe.replace(/[०-९]/g, (d) => nepDigits[d] || d);
    const gradeMatch = asciiProbe.match(/(?:class|grade|कक्षा|g)\s*[_-]?\s*(10|[1-9])\b/);
    const gradeNum = gradeMatch ? Number(gradeMatch[1]) : 0;
    if (gradeNum >= 1 && gradeNum <= 10) {
      const subjectChecks: Array<{ test: RegExp; matchSubject: (sub: string) => boolean }> = [
        {
          test: /opt|optional|ऐच्छिक/,
          matchSubject: (s) => s.includes('optional'),
        },
        {
          test: /math|ganit|गणित/,
          matchSubject: (s) => s === 'mathematics',
        },
        {
          test: /nepali|नेपाली/,
          matchSubject: (s) => s === 'nepali',
        },
        {
          test: /english|अंग्रेजी/,
          matchSubject: (s) => s === 'english',
        },
        {
          test: /serofero|सेरोफेरो/,
          matchSubject: (s) => s.includes('serofero'),
        },
        {
          test: /science|विज्ञान/,
          matchSubject: (s) => s.includes('science'),
        },
        {
          test: /social|सामाजिक/,
          matchSubject: (s) => s.includes('social'),
        },
        {
          test: /health|स्वास्थ्य/,
          matchSubject: (s) => s.includes('health'),
        },
      ];
      for (const check of subjectChecks) {
        if (check.test.test(asciiProbe)) {
          const found = NEPAL_CDC_CLASS_1_TO_10_CATALOG.find(
            (item) => item.gradeNumber === gradeNum && check.matchSubject(item.subjectName.toLowerCase())
          );
          if (found) return found;
        }
      }
    }
  }
  return null;
}

async function fetchValidLocalDiskPdf(idKey: string): Promise<ArrayBuffer | null> {
  try {
    const resp = await fetch(`/api/local-pdfs/${encodeURIComponent(idKey)}`, {
      cache: 'no-store',
    });
    if (!resp.ok) return null;
    const ct = (resp.headers.get('content-type') || '').toLowerCase();
    if (ct.includes('text/html')) return null;
    const buf = await resp.arrayBuffer();
    return isValidPdfBuffer(buf) ? buf : null;
  } catch {
    return null;
  }
}

async function recoverPdfFromLocalDisk(
  bookId: string,
  fallbackMeta?: PdfRecoveryMeta
): Promise<ArrayBuffer | null> {
  const matched = matchCatalogBook(bookId, fallbackMeta);

  // Step 1: Try persistent local disk store (/api/local-pdfs/:bookId) ONLY on local desktop/LAN servers
  if (canUseLocalServerHttp()) {
    const keysToTry = matched && matched.id !== bookId ? [bookId, matched.id] : [bookId];
    for (const key of keysToTry) {
      const buf = await fetchValidLocalDiskPdf(key);
      if (buf) {
        if (await hasIndexedDbQuotaFor(buf.byteLength)) {
          await putPdfInIndexedDb(bookId, buf).catch(() => {});
          if (matched && matched.id !== bookId) {
            await putPdfInIndexedDb(matched.id, buf).catch(() => {});
          }
        }
        return buf;
      }
    }
  }

  // Step 2: Zero-internet / cloud recovery from CDC cache or Worker stream
  if (!matched) return null;
  if (typeof window === 'undefined' || (window.location.protocol !== 'http:' && window.location.protocol !== 'https:')) {
    return null;
  }

  try {
    const fetched = await fetchOfficialCdcBookPdf({
      bookId: matched.id,
      pdfUrl: matched.pdfUrl,
      fileName: matched.fileName,
    });
    const buf = fetched.buffer;
    if (await hasIndexedDbQuotaFor(buf.byteLength)) {
      await putPdfInIndexedDb(bookId, buf).catch(() => {});
      if (matched.id !== bookId) {
        await putPdfInIndexedDb(matched.id, buf).catch(() => {});
      }
    }
    persistPdfToDiskBackground(bookId, buf);
    if (matched.id !== bookId) {
      persistPdfToDiskBackground(matched.id, buf);
    }
    return buf;
  } catch {
    return null;
  }
}

export async function getPdfLocally(
  bookId: string,
  fallbackMeta?: PdfRecoveryMeta
): Promise<ArrayBuffer | null> {
  const fromIdb = await getPdfFromIndexedDbOnly(bookId);
  if (fromIdb && fromIdb.byteLength > 0) {
    return fromIdb;
  }
  // Check IndexedDB under canonical CDC ID (e.g., cdc_g1_nepali) before touching network/disk
  const matched = matchCatalogBook(bookId, fallbackMeta);
  if (matched && matched.id !== bookId) {
    const fromCanonicalIdb = await getPdfFromIndexedDbOnly(matched.id);
    if (fromCanonicalIdb && fromCanonicalIdb.byteLength > 0) {
      return fromCanonicalIdb;
    }
  }
  return await recoverPdfFromLocalDisk(bookId, fallbackMeta);
}

export async function deletePdfLocally(bookId: string): Promise<void> {
  memoryPdfBytesCache.delete(bookId);
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PDFS, 'readwrite');
      const req = tx.objectStore(STORE_PDFS).delete(bookId);
      req.onsuccess = () => {};
      tx.oncomplete = () => {
        emitPdfMutation();
        resolve();
      };
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore local cleanup failure
  }
}

export async function listCachedPdfIds(): Promise<string[]> {
  const merged = new Set<string>();
  try {
    const db = await openDb();
    const idbIds = await new Promise<string[]>((resolve, reject) => {
      const tx = db.transaction(STORE_PDFS, 'readonly');
      const req = tx.objectStore(STORE_PDFS).getAllKeys();
      req.onsuccess = () => resolve((req.result as string[]) || []);
      req.onerror = () => reject(req.error);
    });
    for (const id of idbIds) merged.add(id);
  } catch {
    // ignore idb failure
  }
  if (canUseLocalServerHttp()) {
    for (const endpoint of ['/api/local-pdfs', '/api/cdc-books/cached']) {
      try {
        const res = await fetch(endpoint, { cache: 'no-store' });
        const ct = (res.headers.get('content-type') || '').toLowerCase();
        if (res.ok && ct.includes('json')) {
          const data = (await res.json()) as { ids?: string[] };
          if (Array.isArray(data.ids)) {
            for (const id of data.ids) merged.add(id);
          }
        }
      } catch {
        // ignore offline
      }
    }
  }
  return Array.from(merged);
}
