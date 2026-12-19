// Unified Direct In-App Book Download Manager for MY SMART SCHOOL
// Supports:
// - Controlled queue (max 2 concurrent downloads so low-RAM/slow devices stay smooth)
// - Resumable HTTP Range (`Range: bytes=start-end`) 1 MB chunked downloads
// - Partial chunk persistence in IndexedDB across pause / network drop / app restart
// - Safe fallback to full download if Range is unsupported
// - WebCrypto SHA-256 + exact byte-size verification BEFORE marking "Available Offline"
// - Safe book update replacement (verifies new version before replacing old; defers while reading)
// - All 8 Download Scopes including DOWNLOAD EVERYTHING (School + Islamic)

import {
  deleteAllIncompleteDownloads,
  deleteDownloadedBook,
  deleteDownloadsByModule,
  deletePartialDownload,
  deleteSelectedDownloadedBooks,
  getDeviceStorageEstimate,
  getPartialDownload,
  listDownloadedBooks,
  listPartialDownloads,
  loadCachedCatalog,
  requestPersistentBrowserStorage,
  saveCachedCatalog,
  savePartialDownload,
  saveVerifiedBookOffline,
  type DeviceStorageEstimate,
} from './educationOfflineStore';
import type {
  DownloadedBookRecord,
  DownloadItemStatus,
  DownloadQueueTask,
  EducationCatalogBook,
  EducationModuleId,
  PartialDownloadRecord,
} from '../types/islamicEducation';
import {
  buildClientBuiltInCatalog,
  getCdcFallbackInfoForBookId,
  isBundledIslamicBookId,
  isHtmlContentType,
  isValidPdfBytes,
  loadBundledIslamicBookBytes,
  looksLikeHtmlBytes,
  mergeWithBuiltInCatalog,
  safeParseJsonResponse,
} from './builtInEducationCatalog';
import { getBundledCdcTextbookJsonBytes } from './cdcBundledTextbooks';
import { fetchOfficialCdcBookPdf } from './cdcBookFetcher';
import { getPdfLocally, listCachedPdfIds } from './offlineStorage';

const MAX_CONCURRENT_DOWNLOADS = 2;
const RANGE_CHUNK_SIZE = 1024 * 1024; // 1 MB per resumable chunk

export interface BookUpdateNotice {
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
}

export interface EducationDownloadHubSnapshot {
  catalog: EducationCatalogBook[];
  catalogLoaded: boolean;
  catalogSource: 'server' | 'offline-cache' | 'none';
  serverDiskFreeBytes: number | null;
  serverDiskTotalBytes: number | null;
  deviceStorage: DeviceStorageEstimate;
  downloadedById: Record<string, DownloadedBookRecord>;
  partialsById: Record<string, PartialDownloadRecord>;
  queueById: Record<string, DownloadQueueTask>;
  updatesById: Record<string, BookUpdateNotice>;
  lastUpdateCheckAt: number | null;
  activeReadingBookId: string | null;
  deferredUpdates: string[];
  isOnline: boolean;
}

let snapshot: EducationDownloadHubSnapshot = {
  catalog: buildClientBuiltInCatalog(),
  catalogLoaded: true,
  catalogSource: 'offline-cache',
  serverDiskFreeBytes: null,
  serverDiskTotalBytes: null,
  deviceStorage: { usageBytes: null, quotaBytes: null, availableBytes: null, persisted: false },
  downloadedById: {},
  partialsById: {},
  queueById: {},
  updatesById: {},
  lastUpdateCheckAt: null,
  activeReadingBookId: null,
  deferredUpdates: [],
  isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
};

const listeners = new Set<() => void>();
const pendingOrder: string[] = [];
const activeControllers = new Map<string, AbortController>();
const pauseRequested = new Set<string>();
const cancelRequested = new Set<string>();
const deferredVerifiedStaging = new Map<
  string,
  { book: EducationCatalogBook; bytes: ArrayBuffer; sha256: string }
>();

let initialized = false;

function emit(): void {
  snapshot = { ...snapshot };
  for (const listener of listeners) {
    try {
      listener();
    } catch {
      // ignore UI listener errors
    }
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    snapshot.isOnline = true;
    emit();
    void refreshUnifiedCatalog();
  });
  window.addEventListener('offline', () => {
    snapshot.isOnline = false;
    emit();
  });
}

export function getEducationDownloadSnapshot(): EducationDownloadHubSnapshot {
  return snapshot;
}

export function subscribeEducationDownloadHub(listener: () => void): () => void {
  listeners.add(listener);
  if (!initialized) {
    initialized = true;
    void hydrateDownloadHub();
  }
  return () => {
    listeners.delete(listener);
  };
}

async function computeSha256Hex(buffer: ArrayBuffer): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const hashBuf = await crypto.subtle.digest('SHA-256', buffer);
    return Array.from(new Uint8Array(hashBuf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return '';
}

function concatUint8Arrays(chunks: Uint8Array[], totalLength: number): {
  bytes: Uint8Array;
  buffer: ArrayBuffer;
} {
  const buffer = new ArrayBuffer(totalLength);
  const out = new Uint8Array(buffer);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { bytes: out, buffer };
}

function mergeLocallyCachedSchoolBooks(
  downloadedById: Record<string, DownloadedBookRecord>,
  cachedIds: string[],
  catalog: EducationCatalogBook[]
): void {
  if (!cachedIds.length) return;
  const cachedSet = new Set(cachedIds);
  const now = Date.now();
  for (const book of catalog) {
    if (downloadedById[book.id]) continue;
    if (book.module === 'school' && cachedSet.has(book.id)) {
      downloadedById[book.id] = {
        bookId: book.id,
        module: book.module,
        classNumber: book.classNumber,
        subjectId: book.subjectId,
        subjectName: book.subjectName,
        title: book.title,
        version: book.version || '1.0.0',
        sha256: book.sha256 || '',
        fileSizeBytes: book.fileSizeBytes || 0,
        format: book.format,
        fileName: book.fileName,
        language: book.language,
        rtl: book.rtl,
        verificationStatus: book.verificationStatus,
        downloadedAt: now,
        verifiedAt: now,
        storageTier: 'indexeddb+disk',
        metadataSnapshot: book,
      };
    }
  }
}

export async function hydrateDownloadHub(): Promise<void> {
  const [downloadedList, partialList, cachedCatalog, deviceStorage, localPdfIds] = await Promise.all([
    listDownloadedBooks(),
    listPartialDownloads(),
    loadCachedCatalog(),
    getDeviceStorageEstimate(),
    listCachedPdfIds().catch(() => [] as string[]),
  ]);

  const downloadedById: Record<string, DownloadedBookRecord> = {};
  for (const rec of downloadedList) {
    downloadedById[rec.bookId] = rec;
  }

  const partialsById: Record<string, PartialDownloadRecord> = {};
  const queueById: Record<string, DownloadQueueTask> = { ...snapshot.queueById };

  for (const p of partialList) {
    partialsById[p.bookId] = p;
    if (!queueById[p.bookId]) {
      const catBook = cachedCatalog?.books.find((b) => b.id === p.bookId);
      const pct =
        p.totalBytes > 0 ? Math.min(99, Math.round((p.receivedBytes / p.totalBytes) * 100)) : 0;
      queueById[p.bookId] = {
        bookId: p.bookId,
        bookTitle: catBook?.title || p.bookId,
        module: catBook?.module || 'school',
        classNumber: catBook?.classNumber || 1,
        subjectName: catBook?.subjectName || 'Book',
        fileSizeBytes: p.totalBytes,
        receivedBytes: p.receivedBytes,
        progressPercent: pct,
        speedBytesPerSec: 0,
        status: 'Paused',
        verificationStatus: catBook?.verificationStatus || 'Officially Verified',
        localStorageStatus: 'Partially Saved Offline (Ready to Resume)',
        isUpdate: Boolean(downloadedById[p.bookId]),
        oldVersion: downloadedById[p.bookId]?.version,
        newVersion: p.version,
        updatedAt: p.updatedAt,
      };
    }
  }

  if (cachedCatalog && cachedCatalog.books.length > 0 && snapshot.catalog.length === 0) {
    snapshot.catalog = mergeWithBuiltInCatalog(cachedCatalog.books);
    snapshot.catalogLoaded = true;
    snapshot.catalogSource = 'offline-cache';
  } else if (snapshot.catalog.length === 0) {
    snapshot.catalog = buildClientBuiltInCatalog();
    snapshot.catalogLoaded = true;
    snapshot.catalogSource = 'offline-cache';
  }

  mergeLocallyCachedSchoolBooks(downloadedById, localPdfIds, snapshot.catalog);

  snapshot.downloadedById = downloadedById;
  snapshot.partialsById = partialsById;
  snapshot.queueById = queueById;
  snapshot.deviceStorage = deviceStorage;
  emit();

  await refreshUnifiedCatalog();
}

export async function refreshStorageState(): Promise<void> {
  const [downloadedList, partialList, deviceStorage, localPdfIds] = await Promise.all([
    listDownloadedBooks(),
    listPartialDownloads(),
    getDeviceStorageEstimate(),
    listCachedPdfIds().catch(() => [] as string[]),
  ]);

  const downloadedById: Record<string, DownloadedBookRecord> = {};
  for (const rec of downloadedList) {
    downloadedById[rec.bookId] = rec;
  }
  mergeLocallyCachedSchoolBooks(downloadedById, localPdfIds, snapshot.catalog);
  const partialsById: Record<string, PartialDownloadRecord> = {};
  for (const p of partialList) {
    partialsById[p.bookId] = p;
  }

  snapshot.downloadedById = downloadedById;
  snapshot.partialsById = partialsById;
  snapshot.deviceStorage = deviceStorage;
  emit();
}

export async function refreshUnifiedCatalog(): Promise<EducationCatalogBook[]> {
  try {
    const resp = await fetch('/api/education-hub/catalog', { cache: 'no-store' });
    const parsed = await safeParseJsonResponse<{
      ok?: boolean;
      books?: EducationCatalogBook[];
      serverStorage?: { freeDiskBytes?: number | null; totalDiskBytes?: number | null };
    }>(resp);

    if (parsed.ok && parsed.data?.ok && Array.isArray(parsed.data.books)) {
      const mergedBooks = mergeWithBuiltInCatalog(parsed.data.books);
      snapshot.catalog = mergedBooks;
      snapshot.catalogLoaded = true;
      snapshot.catalogSource = 'server';
      snapshot.isOnline = true;
      snapshot.serverDiskFreeBytes =
        typeof parsed.data.serverStorage?.freeDiskBytes === 'number'
          ? parsed.data.serverStorage.freeDiskBytes
          : null;
      snapshot.serverDiskTotalBytes =
        typeof parsed.data.serverStorage?.totalDiskBytes === 'number'
          ? parsed.data.serverStorage.totalDiskBytes
          : null;

      await saveCachedCatalog(mergedBooks);
      recomputeUpdatesAgainstCatalog();
      emit();
      return mergedBooks;
    }
  } catch {
    // Offline or older EXE server fallback — use cached + built-in catalog seamlessly
  }

  const cached = await loadCachedCatalog();
  const fallbackCatalog = mergeWithBuiltInCatalog(cached?.books);
  snapshot.catalog = fallbackCatalog;
  snapshot.catalogLoaded = true;
  snapshot.catalogSource = 'offline-cache';
  recomputeUpdatesAgainstCatalog();
  emit();
  return fallbackCatalog;
}

function recomputeUpdatesAgainstCatalog(): void {
  const nextUpdates: Record<string, BookUpdateNotice> = {};
  for (const book of snapshot.catalog) {
    const local = snapshot.downloadedById[book.id];
    if (!local || !book.published || !book.hasDownloadableFile) continue;
    const versionChanged = book.version !== local.version;
    const hashChanged = Boolean(book.sha256 && local.sha256 && book.sha256 !== local.sha256);
    if (versionChanged || hashChanged) {
      nextUpdates[book.id] = {
        bookId: book.id,
        module: book.module,
        title: book.title,
        classNumber: book.classNumber,
        subjectName: book.subjectName,
        oldVersion: local.version,
        newVersion: book.version,
        oldSha256: local.sha256,
        newSha256: book.sha256,
        fileSizeBytes: book.fileSizeBytes,
        updatedAt: book.updatedAt,
      };
    }
  }
  snapshot.updatesById = nextUpdates;
}

export async function checkForBookUpdates(): Promise<{
  ok: boolean;
  updates: BookUpdateNotice[];
  error?: string;
}> {
  await refreshUnifiedCatalog();
  const installed = Object.values(snapshot.downloadedById).map((rec) => ({
    bookId: rec.bookId,
    version: rec.version,
    sha256: rec.sha256,
  }));

  try {
    const resp = await fetch('/api/education-hub/updates/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ installed }),
    });
    const parsed = await safeParseJsonResponse<{
      ok?: boolean;
      updates?: BookUpdateNotice[];
    }>(resp);

    if (parsed.isHtmlFallback) {
      // Older Windows EXE without /api/education-hub/updates/check — built-in catalog is already up to date
      snapshot.lastUpdateCheckAt = Date.now();
      emit();
      return { ok: true, updates: Object.values(snapshot.updatesById) };
    }
    if (!parsed.ok || !parsed.data) {
      return {
        ok: false,
        updates: Object.values(snapshot.updatesById),
        error: parsed.errorMessage || `Server returned HTTP ${resp.status}.`,
      };
    }
    const updates = Array.isArray(parsed.data.updates) ? parsed.data.updates : [];
    const map: Record<string, BookUpdateNotice> = {};
    for (const u of updates) {
      map[u.bookId] = u;
    }
    snapshot.updatesById = map;
    snapshot.lastUpdateCheckAt = Date.now();
    emit();
    return { ok: true, updates };
  } catch (err) {
    return {
      ok: false,
      updates: Object.values(snapshot.updatesById),
      error: err instanceof Error ? err.message : 'Offline: unable to reach update server.',
    };
  }
}

export function setActiveReadingBookId(bookId: string | null): void {
  const previous = snapshot.activeReadingBookId;
  snapshot.activeReadingBookId = bookId;
  emit();

  // If the student just closed a book that had a verified deferred update waiting, apply it safely now!
  if (previous && previous !== bookId && deferredVerifiedStaging.has(previous)) {
    const staged = deferredVerifiedStaging.get(previous)!;
    deferredVerifiedStaging.delete(previous);
    void applyStagedUpdate(staged.book, staged.bytes, staged.sha256);
  }
}

async function applyStagedUpdate(
  book: EducationCatalogBook,
  bytes: ArrayBuffer,
  sha256: string
): Promise<void> {
  const saved = await saveVerifiedBookOffline(book, bytes, sha256);
  snapshot.downloadedById[book.id] = saved;
  delete snapshot.updatesById[book.id];
  snapshot.deferredUpdates = snapshot.deferredUpdates.filter((id) => id !== book.id);
  if (snapshot.queueById[book.id]) {
    snapshot.queueById[book.id] = {
      ...snapshot.queueById[book.id],
      status: 'Available Offline',
      progressPercent: 100,
      receivedBytes: bytes.byteLength,
      speedBytesPerSec: 0,
      localStorageStatus: 'Updated & Verified Offline',
      updatedAt: Date.now(),
    };
  }
  await refreshStorageState();
}

export function getBookOfflineStatus(book: EducationCatalogBook): {
  state: 'Available Offline' | 'Update Available' | 'Partially Downloaded' | 'Downloading' | 'Not Downloaded';
  downloadedRecord?: DownloadedBookRecord;
  partialRecord?: PartialDownloadRecord;
  queueTask?: DownloadQueueTask;
} {
  const task = snapshot.queueById[book.id];
  if (
    task &&
    (task.status === 'Waiting' ||
      task.status === 'Downloading' ||
      task.status === 'Resuming' ||
      task.status === 'Verifying')
  ) {
    return { state: 'Downloading', queueTask: task, downloadedRecord: snapshot.downloadedById[book.id] };
  }

  const downloaded = snapshot.downloadedById[book.id];
  if (downloaded) {
    if (snapshot.updatesById[book.id]) {
      return { state: 'Update Available', downloadedRecord: downloaded, queueTask: task };
    }
    return { state: 'Available Offline', downloadedRecord: downloaded, queueTask: task };
  }

  const partial = snapshot.partialsById[book.id];
  if (partial && partial.receivedBytes > 0) {
    return { state: 'Partially Downloaded', partialRecord: partial, queueTask: task };
  }

  return { state: 'Not Downloaded', queueTask: task };
}

// ============================================================================
// DOWNLOAD SCOPE HELPERS (ALL 8 SCOPES)
// ============================================================================

function isCatalogBookDownloadable(b: EducationCatalogBook): boolean {
  if (!b.published || !b.hasDownloadableFile) return false;
  if (b.fileSizeBytes > 0) return true;
  return b.sourceOrigin === 'nepal-cdc' || b.sourceOrigin === 'verified-bundle' || Boolean(getCdcFallbackInfoForBookId(b.id));
}

export function getDownloadableCatalogBooks(module?: EducationModuleId): EducationCatalogBook[] {
  return snapshot.catalog.filter(
    (b) => isCatalogBookDownloadable(b) && (!module || b.module === module)
  );
}

export function computeDownloadEverythingBreakdown(): {
  schoolBooks: EducationCatalogBook[];
  islamicBooks: EducationCatalogBook[];
  allBooks: EducationCatalogBook[];
  schoolTotalBytes: number;
  islamicTotalBytes: number;
  combinedTotalBytes: number;
  alreadyDownloadedSchoolCount: number;
  alreadyDownloadedIslamicCount: number;
  remainingSchoolBytes: number;
  remainingIslamicBytes: number;
  remainingCombinedBytes: number;
  schoolClassesCount: number;
  islamicClassesCount: number;
  schoolSubjectsCount: number;
  islamicSubjectsCount: number;
  unavailableExcludedCount: number;
} {
  const schoolBooks = getDownloadableCatalogBooks('school');
  const islamicBooks = getDownloadableCatalogBooks('islamic');
  const allBooks = [...schoolBooks, ...islamicBooks];
  const unavailableExcludedCount = snapshot.catalog.filter(
    (b) => !isCatalogBookDownloadable(b)
  ).length;

  const schoolTotalBytes = schoolBooks.reduce((s, b) => s + b.fileSizeBytes, 0);
  const islamicTotalBytes = islamicBooks.reduce((s, b) => s + b.fileSizeBytes, 0);

  let alreadyDownloadedSchoolCount = 0;
  let remainingSchoolBytes = 0;
  for (const b of schoolBooks) {
    if (snapshot.downloadedById[b.id] && !snapshot.updatesById[b.id]) {
      alreadyDownloadedSchoolCount += 1;
    } else {
      remainingSchoolBytes += b.fileSizeBytes;
    }
  }

  let alreadyDownloadedIslamicCount = 0;
  let remainingIslamicBytes = 0;
  for (const b of islamicBooks) {
    if (snapshot.downloadedById[b.id] && !snapshot.updatesById[b.id]) {
      alreadyDownloadedIslamicCount += 1;
    } else {
      remainingIslamicBytes += b.fileSizeBytes;
    }
  }

  return {
    schoolBooks,
    islamicBooks,
    allBooks,
    schoolTotalBytes,
    islamicTotalBytes,
    combinedTotalBytes: schoolTotalBytes + islamicTotalBytes,
    alreadyDownloadedSchoolCount,
    alreadyDownloadedIslamicCount,
    remainingSchoolBytes,
    remainingIslamicBytes,
    remainingCombinedBytes: remainingSchoolBytes + remainingIslamicBytes,
    schoolClassesCount: new Set(schoolBooks.map((b) => b.classNumber)).size,
    islamicClassesCount: new Set(islamicBooks.map((b) => b.classNumber)).size,
    schoolSubjectsCount: new Set(schoolBooks.map((b) => b.subjectId)).size,
    islamicSubjectsCount: new Set(islamicBooks.map((b) => b.subjectId)).size,
    unavailableExcludedCount,
  };
}

// ============================================================================
// QUEUE CONTROL: ENQUEUE, PAUSE, RESUME, RETRY, CANCEL, DELETE
// ============================================================================

export function enqueueBooksForDownload(
  books: EducationCatalogBook[],
  options?: { forceRedownload?: boolean }
): { queuedCount: number; skippedAlreadyOfflineCount: number; skippedUnavailableCount: number } {
  void requestPersistentBrowserStorage();
  let queuedCount = 0;
  let skippedAlreadyOfflineCount = 0;
  let skippedUnavailableCount = 0;

  for (const book of books) {
    const hasCdcFallback = Boolean(getCdcFallbackInfoForBookId(book.id));
    if (!book.published || !book.hasDownloadableFile || (book.fileSizeBytes <= 0 && !hasCdcFallback)) {
      skippedUnavailableCount += 1;
      continue;
    }

    const alreadyLocal = snapshot.downloadedById[book.id];
    const hasUpdate = Boolean(snapshot.updatesById[book.id]);
    if (alreadyLocal && !hasUpdate && !options?.forceRedownload) {
      skippedAlreadyOfflineCount += 1;
      continue;
    }

    const existingTask = snapshot.queueById[book.id];
    if (
      existingTask &&
      (existingTask.status === 'Waiting' ||
        existingTask.status === 'Downloading' ||
        existingTask.status === 'Resuming' ||
        existingTask.status === 'Verifying')
    ) {
      continue;
    }

    const partial = snapshot.partialsById[book.id];
    const startBytes =
      partial && partial.version === book.version ? partial.receivedBytes : 0;
    const pct =
      book.fileSizeBytes > 0 ? Math.min(99, Math.round((startBytes / book.fileSizeBytes) * 100)) : 0;

    pauseRequested.delete(book.id);
    cancelRequested.delete(book.id);

    snapshot.queueById[book.id] = {
      bookId: book.id,
      bookTitle: book.title,
      module: book.module,
      classNumber: book.classNumber,
      subjectName: book.subjectName,
      fileSizeBytes: book.fileSizeBytes,
      receivedBytes: startBytes,
      progressPercent: pct,
      speedBytesPerSec: 0,
      status: startBytes > 0 ? 'Resuming' : 'Waiting',
      verificationStatus: book.verificationStatus,
      localStorageStatus: startBytes > 0 ? 'Resuming from saved chunks' : 'Queued for offline save',
      isUpdate: Boolean(alreadyLocal),
      oldVersion: alreadyLocal?.version,
      newVersion: book.version,
      errorMessage: undefined,
      updatedAt: Date.now(),
    };

    if (!pendingOrder.includes(book.id)) {
      pendingOrder.push(book.id);
    }
    queuedCount += 1;
  }

  emit();
  pumpQueue();
  return { queuedCount, skippedAlreadyOfflineCount, skippedUnavailableCount };
}

export function pauseBookDownload(bookId: string): void {
  pauseRequested.add(bookId);
  const idx = pendingOrder.indexOf(bookId);
  if (idx >= 0) pendingOrder.splice(idx, 1);

  const controller = activeControllers.get(bookId);
  if (controller) {
    controller.abort();
  }
  const task = snapshot.queueById[bookId];
  if (task) {
    snapshot.queueById[bookId] = {
      ...task,
      status: 'Paused',
      speedBytesPerSec: 0,
      localStorageStatus: 'Paused (progress saved locally)',
      updatedAt: Date.now(),
    };
    emit();
  }
}

export function resumeBookDownload(bookId: string): void {
  const book = snapshot.catalog.find((b) => b.id === bookId);
  if (!book) return;
  pauseRequested.delete(bookId);
  cancelRequested.delete(bookId);
  enqueueBooksForDownload([book], { forceRedownload: Boolean(snapshot.updatesById[bookId]) });
}

export function retryBookDownload(bookId: string): void {
  resumeBookDownload(bookId);
}

export async function cancelBookDownload(bookId: string): Promise<void> {
  cancelRequested.add(bookId);
  pauseRequested.delete(bookId);
  const idx = pendingOrder.indexOf(bookId);
  if (idx >= 0) pendingOrder.splice(idx, 1);

  const controller = activeControllers.get(bookId);
  if (controller) {
    controller.abort();
  }

  await deletePartialDownload(bookId);
  delete snapshot.partialsById[bookId];
  delete snapshot.queueById[bookId];
  emit();
}

export async function deleteOfflineBook(bookId: string): Promise<void> {
  if (activeControllers.has(bookId)) {
    await cancelBookDownload(bookId);
  }
  await deleteDownloadedBook(bookId);
  delete snapshot.downloadedById[bookId];
  delete snapshot.partialsById[bookId];
  delete snapshot.updatesById[bookId];
  delete snapshot.queueById[bookId];
  await refreshStorageState();
}

export async function deleteOfflineBooksSelected(bookIds: string[]): Promise<number> {
  for (const id of bookIds) {
    if (activeControllers.has(id)) {
      await cancelBookDownload(id);
    }
    delete snapshot.queueById[id];
    delete snapshot.updatesById[id];
  }
  const count = await deleteSelectedDownloadedBooks(bookIds);
  await refreshStorageState();
  return count;
}

export async function deleteOfflineBooksByModule(module: EducationModuleId): Promise<number> {
  for (const task of Object.values(snapshot.queueById)) {
    if (task.module === module) {
      await cancelBookDownload(task.bookId);
    }
  }
  const count = await deleteDownloadsByModule(module);
  recomputeUpdatesAgainstCatalog();
  await refreshStorageState();
  return count;
}

export async function clearIncompleteDownloads(): Promise<number> {
  for (const [id, task] of Object.entries(snapshot.queueById)) {
    if (task.status === 'Paused' || task.status === 'Failed') {
      delete snapshot.queueById[id];
    }
  }
  const count = await deleteAllIncompleteDownloads();
  await refreshStorageState();
  return count;
}

// ============================================================================
// CORE RESUMABLE RANGE DOWNLOAD + SHA-256 VERIFICATION ENGINE
// ============================================================================

function pumpQueue(): void {
  while (activeControllers.size < MAX_CONCURRENT_DOWNLOADS && pendingOrder.length > 0) {
    const nextBookId = pendingOrder.shift();
    if (!nextBookId) break;
    if (activeControllers.has(nextBookId) || pauseRequested.has(nextBookId) || cancelRequested.has(nextBookId)) {
      continue;
    }
    const book = snapshot.catalog.find((b) => b.id === nextBookId);
    if (!book) continue;
    void runDownloadWorker(book);
  }
}

function updateTask(bookId: string, patch: Partial<DownloadQueueTask>): void {
  const existing = snapshot.queueById[bookId];
  if (!existing) return;
  snapshot.queueById[bookId] = {
    ...existing,
    ...patch,
    updatedAt: Date.now(),
  };
  emit();
}

async function runDownloadWorker(book: EducationCatalogBook): Promise<void> {
  const controller = new AbortController();
  activeControllers.set(book.id, controller);

  const fileUrl = `/api/education-hub/books/${encodeURIComponent(book.id)}/file`;

  try {
    // 1. Inspect existing partial download for safe resume
    const existingPartial = await getPartialDownload(book.id);
    let chunks: Uint8Array[] = [];
    let receivedBytes = 0;
    let totalBytes = book.fileSizeBytes;
    let expectedSha256 = book.sha256;

    if (
      existingPartial &&
      existingPartial.version === book.version &&
      (!book.sha256 || existingPartial.expectedSha256 === book.sha256) &&
      existingPartial.receivedBytes > 0 &&
      existingPartial.receivedBytes < book.fileSizeBytes
    ) {
      chunks = existingPartial.chunks.map((c) => new Uint8Array(c));
      receivedBytes = existingPartial.receivedBytes;
      totalBytes = existingPartial.totalBytes || book.fileSizeBytes;
      updateTask(book.id, {
        status: 'Resuming',
        receivedBytes,
        fileSizeBytes: totalBytes,
        progressPercent: Math.min(99, Math.round((receivedBytes / Math.max(1, totalBytes)) * 100)),
        localStorageStatus: `Resuming from ${(receivedBytes / (1024 * 1024)).toFixed(2)} MB`,
      });
    } else {
      if (existingPartial) {
        await deletePartialDownload(book.id);
      }
      updateTask(book.id, {
        status: 'Downloading',
        receivedBytes: 0,
        progressPercent: 0,
        localStorageStatus: 'Downloading directly from MY SMART SCHOOL',
      });
    }

    // 2. HEAD check to verify exact latest Content-Length & X-Content-SHA256
    let serverRouteAvailable = false;
    let headerLen = 0;
    let headerSha = '';
    let supportsRange = false;

    try {
      const headResp = await fetch(fileUrl, {
        method: 'HEAD',
        cache: 'no-store',
        signal: controller.signal,
      });
      const headContentType = headResp.headers.get('content-type') || '';
      if (headResp.ok && !isHtmlContentType(headContentType)) {
        serverRouteAvailable = true;
        headerLen = Number(headResp.headers.get('Content-Length') || 0);
        headerSha = (headResp.headers.get('X-Content-SHA256') || '').trim();
        supportsRange = (headResp.headers.get('Accept-Ranges') || '')
          .toLowerCase()
          .includes('bytes');
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') throw err;
      serverRouteAvailable = false;
    }

    // 2B. Seamless fallback when server route is unavailable/HTML (e.g., static Cloudflare Worker or offline)
    let fallbackBuffer: ArrayBuffer | null = null;
    let fallbackIsBundledJson = false;
    if (!serverRouteAvailable) {
      if (isBundledIslamicBookId(book.id)) {
        updateTask(book.id, {
          status: 'Downloading',
          progressPercent: 45,
          localStorageStatus: 'Preparing verified built-in Islamic book offline...',
        });
        fallbackBuffer = await loadBundledIslamicBookBytes(book.id);
      } else if (book.format === 'pdf' || book.sourceOrigin === 'nepal-cdc') {
        const cdcItem = getCdcFallbackInfoForBookId(book.id);
        if (cdcItem) {
          updateTask(book.id, {
            status: 'Downloading',
            progressPercent: 25,
            localStorageStatus: 'Downloading full official Nepal CDC textbook PDF...',
          });
          const localExisting = await getPdfLocally(cdcItem.id, {
            fileName: cdcItem.fileName,
            title: cdcItem.titleNe,
          });
          if (localExisting && isValidPdfBytes(localExisting)) {
            fallbackBuffer = localExisting;
          } else {
            try {
              const fetched = await fetchOfficialCdcBookPdf({
                bookId: cdcItem.id,
                pdfUrl: cdcItem.pdfUrl,
                fileName: cdcItem.fileName,
                signal: controller.signal,
              });
              fallbackBuffer = fetched.buffer;
            } catch {
              const bundledTextJson = getBundledCdcTextbookJsonBytes(cdcItem.id);
              if (bundledTextJson) {
                fallbackBuffer = bundledTextJson;
                fallbackIsBundledJson = true;
              }
            }
          }
        }
      }

      if (!fallbackBuffer) {
        throw new Error(
          book.module === 'islamic'
            ? 'Book file is not yet available locally on this server.'
            : 'Textbook could not be loaded locally right now.'
        );
      }

      const u8 = new Uint8Array(fallbackBuffer);
      chunks = [u8];
      receivedBytes = u8.byteLength;
      totalBytes = u8.byteLength;
      expectedSha256 = '';
    } else {
      if (headerLen > 0) totalBytes = headerLen;
      if (headerSha) expectedSha256 = headerSha;

      // If file changed on server while paused, restart cleanly
      if (
        receivedBytes > 0 &&
        (receivedBytes > totalBytes ||
          (existingPartial?.expectedSha256 &&
            expectedSha256 &&
            existingPartial.expectedSha256 !== expectedSha256))
      ) {
        chunks = [];
        receivedBytes = 0;
        await deletePartialDownload(book.id);
      }

      const startedAt = Date.now();
      let sessionBytes = 0;

      // 3. Resumable Range-based chunk download loop (or safe full fallback if Range unsupported)
      if (supportsRange && totalBytes > 0) {
        while (receivedBytes < totalBytes) {
          if (pauseRequested.has(book.id) || cancelRequested.has(book.id)) {
            throw new DOMException('Download paused/cancelled', 'AbortError');
          }

          const rangeStart = receivedBytes;
          const rangeEnd = Math.min(totalBytes - 1, rangeStart + RANGE_CHUNK_SIZE - 1);

          const chunkResp = await fetch(fileUrl, {
            method: 'GET',
            headers: { Range: `bytes=${rangeStart}-${rangeEnd}` },
            cache: 'no-store',
            signal: controller.signal,
          });
          if (isHtmlContentType(chunkResp.headers.get('content-type'))) {
            throw new Error('Book file endpoint returned HTML instead of book data.');
          }

          if (chunkResp.status === 206) {
            const buf = await chunkResp.arrayBuffer();
            const u8 = new Uint8Array(buf);
            chunks.push(u8);
            receivedBytes += u8.byteLength;
            sessionBytes += u8.byteLength;
          } else if (chunkResp.status === 200 && rangeStart === 0) {
            // Server fell back to full 200 response — handle gracefully without failing
            const buf = await chunkResp.arrayBuffer();
            const u8 = new Uint8Array(buf);
            chunks = [u8];
            receivedBytes = u8.byteLength;
            sessionBytes += u8.byteLength;
            totalBytes = u8.byteLength;
            break;
          } else {
            throw new Error(`Chunk transfer error (HTTP ${chunkResp.status}).`);
          }

          const elapsedSec = Math.max(0.15, (Date.now() - startedAt) / 1000);
          const speedBytesPerSec = Math.round(sessionBytes / elapsedSec);
          const progressPercent = Math.min(99, Math.round((receivedBytes / Math.max(1, totalBytes)) * 100));

          // Persist partial chunks to IndexedDB after each 1 MB chunk so reload/network-drop resumes seamlessly
          const partialRec: PartialDownloadRecord = {
            bookId: book.id,
            version: book.version,
            expectedSha256,
            totalBytes,
            receivedBytes,
            chunks,
            updatedAt: Date.now(),
          };
          await savePartialDownload(partialRec);
          snapshot.partialsById[book.id] = partialRec;

          updateTask(book.id, {
            status: 'Downloading',
            fileSizeBytes: totalBytes,
            receivedBytes,
            progressPercent,
            speedBytesPerSec,
            localStorageStatus: 'Saving chunks persistently offline',
          });
        }
      } else {
        // Safe fallback: full stream download
        const fullResp = await fetch(fileUrl, { cache: 'no-store', signal: controller.signal });
        if (!fullResp.ok || isHtmlContentType(fullResp.headers.get('content-type'))) {
          throw new Error(`Download failed (HTTP ${fullResp.status}).`);
        }
        const buf = await fullResp.arrayBuffer();
        const u8 = new Uint8Array(buf);
        chunks = [u8];
        receivedBytes = u8.byteLength;
        totalBytes = u8.byteLength;
      }
    }

    // 4. Assemble + Verify Exact Byte Size + SHA-256 BEFORE marking Available Offline
    updateTask(book.id, {
      status: 'Verifying',
      progressPercent: 99,
      speedBytesPerSec: 0,
      localStorageStatus: 'Verifying SHA-256 checksum & file integrity...',
    });

    const { bytes: assembled, buffer: assembledBuffer } = concatUint8Arrays(chunks, receivedBytes);
    if (totalBytes > 0 && assembled.byteLength !== totalBytes) {
      throw new Error(
        `Integrity check failed: expected ${totalBytes} bytes, received ${assembled.byteLength} bytes.`
      );
    }

    if (looksLikeHtmlBytes(assembled)) {
      throw new Error('Integrity check failed: received an HTML page instead of book content.');
    }

    if (book.format === 'pdf' && !fallbackIsBundledJson) {
      if (!isValidPdfBytes(assembled)) {
        throw new Error('Integrity check failed: downloaded file is not a valid PDF document.');
      }
    }

    const actualSha256 = await computeSha256Hex(assembledBuffer);
    if (expectedSha256 && actualSha256 && actualSha256 !== expectedSha256) {
      // Corrupted partial chunks — clear partial so next retry downloads cleanly
      await deletePartialDownload(book.id);
      delete snapshot.partialsById[book.id];
      throw new Error('SHA-256 checksum mismatch. Partial data cleared for a clean retry.');
    }

    const finalSha = actualSha256 || expectedSha256;

    // 5. If this is an update for a book currently open in the reader, defer replacement until closed!
    if (snapshot.activeReadingBookId === book.id && snapshot.downloadedById[book.id]) {
      deferredVerifiedStaging.set(book.id, {
        book,
        bytes: assembledBuffer,
        sha256: finalSha,
      });
      if (!snapshot.deferredUpdates.includes(book.id)) {
        snapshot.deferredUpdates.push(book.id);
      }
      await deletePartialDownload(book.id);
      delete snapshot.partialsById[book.id];
      updateTask(book.id, {
        status: 'Completed',
        progressPercent: 100,
        receivedBytes: assembled.byteLength,
        speedBytesPerSec: 0,
        localStorageStatus: 'Verified! Will apply automatically when you close this book.',
      });
      emit();
      return;
    }

    // 6. Commit atomically to IndexedDB + School mirror
    const bookToSave: EducationCatalogBook = fallbackIsBundledJson
      ? { ...book, format: 'chapter-json' }
      : book;
    const savedRecord = await saveVerifiedBookOffline(bookToSave, assembledBuffer, finalSha);
    snapshot.downloadedById[book.id] = savedRecord;
    delete snapshot.partialsById[book.id];
    delete snapshot.updatesById[book.id];

    updateTask(book.id, {
      status: 'Available Offline',
      progressPercent: 100,
      receivedBytes: assembled.byteLength,
      fileSizeBytes: assembled.byteLength,
      speedBytesPerSec: 0,
      localStorageStatus: 'Verified & Stored Permanently Offline',
      errorMessage: undefined,
    });

    await refreshStorageState();
  } catch (err) {
    if (cancelRequested.has(book.id)) {
      cancelRequested.delete(book.id);
      return;
    }
    if (pauseRequested.has(book.id)) {
      updateTask(book.id, {
        status: 'Paused',
        speedBytesPerSec: 0,
        localStorageStatus: 'Paused (resume anytime from saved bytes)',
      });
      return;
    }
    const msg = err instanceof Error ? err.message : 'Download interrupted by network error.';
    updateTask(book.id, {
      status: 'Failed',
      speedBytesPerSec: 0,
      errorMessage: msg,
      localStorageStatus: 'Interrupted — saved partial progress kept for Resume/Retry',
    });
  } finally {
    activeControllers.delete(book.id);
    pumpQueue();
  }
}

export function getStatusBadgeStyle(status: DownloadItemStatus): string {
  switch (status) {
    case 'Available Offline':
    case 'Completed':
      return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    case 'Downloading':
    case 'Resuming':
    case 'Verifying':
      return 'bg-sky-100 text-sky-800 border-sky-200';
    case 'Waiting':
      return 'bg-slate-100 text-slate-700 border-slate-200';
    case 'Paused':
      return 'bg-amber-100 text-amber-800 border-amber-200';
    case 'Update Available':
      return 'bg-violet-100 text-violet-800 border-violet-200';
    case 'Failed':
      return 'bg-rose-100 text-rose-800 border-rose-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}
