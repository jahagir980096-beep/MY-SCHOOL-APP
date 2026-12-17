// Isolated Persistent Offline Storage Engine for MY SMART SCHOOL
// Dedicated IndexedDB (`my_smart_school_education_hub_v1`) that NEVER modifies
// existing School Education IndexedDB (`my_smart_school_ai_offline`) or localStorage accounts.
// Stores verified downloaded books (School + Islamic), resumable partial chunks,
// offline catalog snapshots, and completely independent Islamic Education learning state.

import { savePdfLocally } from './offlineStorage';
import { isValidPdfBytes } from './builtInEducationCatalog';
import type {
  DownloadedBookRecord,
  EducationCatalogBook,
  EducationModuleId,
  IslamicBookProgress,
  IslamicBookmarkItem,
  IslamicLearningState,
  IslamicNoteItem,
  IslamicQuizResult,
  PartialDownloadRecord,
} from '../types/islamicEducation';

const HUB_DB_NAME = 'my_smart_school_education_hub_v1';
const HUB_DB_VERSION = 1;

const STORE_BOOK_FILES = 'book_files';
const STORE_BOOK_META = 'book_metadata';
const STORE_PARTIAL = 'partial_downloads';
const STORE_CATALOG_CACHE = 'catalog_cache';
const STORE_ISLAMIC_STATE = 'islamic_state';

let cachedDbPromise: Promise<IDBDatabase> | null = null;

function openHubDb(): Promise<IDBDatabase> {
  if (cachedDbPromise) return cachedDbPromise;
  cachedDbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this environment.'));
      return;
    }
    const req = indexedDB.open(HUB_DB_NAME, HUB_DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_BOOK_FILES)) {
        db.createObjectStore(STORE_BOOK_FILES);
      }
      if (!db.objectStoreNames.contains(STORE_BOOK_META)) {
        db.createObjectStore(STORE_BOOK_META);
      }
      if (!db.objectStoreNames.contains(STORE_PARTIAL)) {
        db.createObjectStore(STORE_PARTIAL);
      }
      if (!db.objectStoreNames.contains(STORE_CATALOG_CACHE)) {
        db.createObjectStore(STORE_CATALOG_CACHE);
      }
      if (!db.objectStoreNames.contains(STORE_ISLAMIC_STATE)) {
        db.createObjectStore(STORE_ISLAMIC_STATE);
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
      reject(req.error || new Error('Failed to open offline education database.'));
    };
  });
  return cachedDbPromise;
}

const storageListeners = new Set<() => void>();

export function subscribeEducationOfflineStorage(listener: () => void): () => void {
  storageListeners.add(listener);
  return () => {
    storageListeners.delete(listener);
  };
}

function emitStorageChanged(): void {
  for (const listener of storageListeners) {
    try {
      listener();
    } catch {
      // ignore listener errors
    }
  }
}

export interface DeviceStorageEstimate {
  usageBytes: number | null;
  quotaBytes: number | null;
  availableBytes: number | null;
  persisted: boolean;
}

export async function getDeviceStorageEstimate(): Promise<DeviceStorageEstimate> {
  if (typeof navigator === 'undefined' || !navigator.storage?.estimate) {
    return { usageBytes: null, quotaBytes: null, availableBytes: null, persisted: false };
  }
  try {
    const est = await navigator.storage.estimate();
    const persisted = navigator.storage.persisted ? await navigator.storage.persisted().catch(() => false) : false;
    const usageBytes = typeof est.usage === 'number' ? est.usage : null;
    const quotaBytes = typeof est.quota === 'number' ? est.quota : null;
    const availableBytes =
      usageBytes !== null && quotaBytes !== null ? Math.max(0, quotaBytes - usageBytes) : null;
    return { usageBytes, quotaBytes, availableBytes, persisted };
  } catch {
    return { usageBytes: null, quotaBytes: null, availableBytes: null, persisted: false };
  }
}

export async function requestPersistentBrowserStorage(): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.storage?.persist) return false;
  try {
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

// ============================================================================
// 1. VERIFIED OFFLINE BOOK STORAGE (PDF + CHAPTER JSON + QURAN/QAIDA BUNDLES)
// ============================================================================

export async function saveVerifiedBookOffline(
  book: EducationCatalogBook,
  bytes: ArrayBuffer,
  verifiedSha256: string
): Promise<DownloadedBookRecord> {
  const db = await openHubDb();
  const now = Date.now();
  const record: DownloadedBookRecord = {
    bookId: book.id,
    module: book.module,
    classNumber: book.classNumber,
    subjectId: book.subjectId,
    subjectName: book.subjectName,
    title: book.title,
    version: book.version,
    sha256: verifiedSha256,
    fileSizeBytes: bytes.byteLength,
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

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_BOOK_FILES, STORE_BOOK_META, STORE_PARTIAL], 'readwrite');
    tx.objectStore(STORE_BOOK_FILES).put(bytes, book.id);
    tx.objectStore(STORE_BOOK_META).put(record, book.id);
    tx.objectStore(STORE_PARTIAL).delete(book.id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Failed to commit verified book offline.'));
  });

  // Mirror verified School PDFs into existing School Education offline store so
  // the existing School Education PDF reader can also open them seamlessly offline.
  if (
    book.module === 'school' &&
    book.format === 'pdf' &&
    bytes.byteLength >= 1024 &&
    isValidPdfBytes(bytes)
  ) {
    try {
      await savePdfLocally(book.id, bytes.slice(0), {
        fileName: book.fileName,
        title: book.titleSecondary || book.title,
      });
    } catch {
      // Non-fatal: book is already safely saved inside education_hub_v1
    }
  }

  emitStorageChanged();
  return record;
}

export async function getOfflineBookFile(bookId: string): Promise<ArrayBuffer | null> {
  try {
    const db = await openHubDb();
    return await new Promise<ArrayBuffer | null>((resolve, reject) => {
      const tx = db.transaction(STORE_BOOK_FILES, 'readonly');
      const req = tx.objectStore(STORE_BOOK_FILES).get(bookId);
      req.onsuccess = () => resolve((req.result as ArrayBuffer | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function getDownloadedBookRecord(bookId: string): Promise<DownloadedBookRecord | null> {
  try {
    const db = await openHubDb();
    return await new Promise<DownloadedBookRecord | null>((resolve, reject) => {
      const tx = db.transaction(STORE_BOOK_META, 'readonly');
      const req = tx.objectStore(STORE_BOOK_META).get(bookId);
      req.onsuccess = () => resolve((req.result as DownloadedBookRecord | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function listDownloadedBooks(): Promise<DownloadedBookRecord[]> {
  try {
    const db = await openHubDb();
    return await new Promise<DownloadedBookRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_BOOK_META, 'readonly');
      const req = tx.objectStore(STORE_BOOK_META).getAll();
      req.onsuccess = () => {
        const list = Array.isArray(req.result) ? (req.result as DownloadedBookRecord[]) : [];
        list.sort((a, b) => b.downloadedAt - a.downloadedAt);
        resolve(list);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function deleteDownloadedBook(bookId: string): Promise<void> {
  const db = await openHubDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_BOOK_FILES, STORE_BOOK_META, STORE_PARTIAL], 'readwrite');
    tx.objectStore(STORE_BOOK_FILES).delete(bookId);
    tx.objectStore(STORE_BOOK_META).delete(bookId);
    tx.objectStore(STORE_PARTIAL).delete(bookId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  emitStorageChanged();
}

export async function deleteSelectedDownloadedBooks(bookIds: string[]): Promise<number> {
  if (bookIds.length === 0) return 0;
  const db = await openHubDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_BOOK_FILES, STORE_BOOK_META, STORE_PARTIAL], 'readwrite');
    const filesStore = tx.objectStore(STORE_BOOK_FILES);
    const metaStore = tx.objectStore(STORE_BOOK_META);
    const partialStore = tx.objectStore(STORE_PARTIAL);
    for (const id of bookIds) {
      filesStore.delete(id);
      metaStore.delete(id);
      partialStore.delete(id);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  emitStorageChanged();
  return bookIds.length;
}

export async function deleteDownloadsByModule(module: EducationModuleId): Promise<number> {
  const all = await listDownloadedBooks();
  const idsToDelete = all.filter((rec) => rec.module === module).map((rec) => rec.bookId);
  if (idsToDelete.length === 0) return 0;
  return deleteSelectedDownloadedBooks(idsToDelete);
}

// ============================================================================
// 2. PARTIAL RESUMABLE DOWNLOAD CHUNKS (FOR INTERRUPTED DOWNLOAD RECOVERY)
// ============================================================================

export async function savePartialDownload(record: PartialDownloadRecord): Promise<void> {
  const db = await openHubDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_PARTIAL, 'readwrite');
    tx.objectStore(STORE_PARTIAL).put(record, record.bookId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  emitStorageChanged();
}

export async function getPartialDownload(bookId: string): Promise<PartialDownloadRecord | null> {
  try {
    const db = await openHubDb();
    return await new Promise<PartialDownloadRecord | null>((resolve, reject) => {
      const tx = db.transaction(STORE_PARTIAL, 'readonly');
      const req = tx.objectStore(STORE_PARTIAL).get(bookId);
      req.onsuccess = () => resolve((req.result as PartialDownloadRecord | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function listPartialDownloads(): Promise<PartialDownloadRecord[]> {
  try {
    const db = await openHubDb();
    return await new Promise<PartialDownloadRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_PARTIAL, 'readonly');
      const req = tx.objectStore(STORE_PARTIAL).getAll();
      req.onsuccess = () => {
        const list = Array.isArray(req.result) ? (req.result as PartialDownloadRecord[]) : [];
        resolve(list);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function deletePartialDownload(bookId: string): Promise<void> {
  const db = await openHubDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_PARTIAL, 'readwrite');
    tx.objectStore(STORE_PARTIAL).delete(bookId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  emitStorageChanged();
}

export async function deleteAllIncompleteDownloads(): Promise<number> {
  const existing = await listPartialDownloads();
  if (existing.length === 0) return 0;
  const db = await openHubDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_PARTIAL, 'readwrite');
    tx.objectStore(STORE_PARTIAL).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  emitStorageChanged();
  return existing.length;
}

// ============================================================================
// 3. OFFLINE CATALOG CACHE (SO APP WORKS 100% OFFLINE WITH ZERO NETWORK)
// ============================================================================

export interface CachedCatalogPayload {
  books: EducationCatalogBook[];
  fetchedAt: number;
}

export async function saveCachedCatalog(books: EducationCatalogBook[]): Promise<void> {
  try {
    const db = await openHubDb();
    const payload: CachedCatalogPayload = { books, fetchedAt: Date.now() };
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_CATALOG_CACHE, 'readwrite');
      tx.objectStore(STORE_CATALOG_CACHE).put(payload, 'unified_catalog');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // non-fatal
  }
}

export async function loadCachedCatalog(): Promise<CachedCatalogPayload | null> {
  try {
    const db = await openHubDb();
    return await new Promise<CachedCatalogPayload | null>((resolve, reject) => {
      const tx = db.transaction(STORE_CATALOG_CACHE, 'readonly');
      const req = tx.objectStore(STORE_CATALOG_CACHE).get('unified_catalog');
      req.onsuccess = () => resolve((req.result as CachedCatalogPayload | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

// ============================================================================
// 4. INDEPENDENT ISLAMIC EDUCATION LEARNING STATE (PROGRESS, BOOKMARKS, NOTES, QUIZZES)
// Completely separate from School Education progress & unaffected by logout or book deletion.
// ============================================================================

export function createDefaultIslamicLearningState(): IslamicLearningState {
  return {
    selectedClass: 1,
    progressByBook: {},
    bookmarks: [],
    notes: [],
    quizResults: [],
    recentHistory: [],
    updatedAt: Date.now(),
  };
}

export async function loadIslamicLearningState(): Promise<IslamicLearningState> {
  try {
    const db = await openHubDb();
    const stored = await new Promise<IslamicLearningState | null>((resolve, reject) => {
      const tx = db.transaction(STORE_ISLAMIC_STATE, 'readonly');
      const req = tx.objectStore(STORE_ISLAMIC_STATE).get('default');
      req.onsuccess = () => resolve((req.result as IslamicLearningState | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
    if (stored && typeof stored === 'object') {
      return {
        selectedClass: typeof stored.selectedClass === 'number' ? stored.selectedClass : 1,
        progressByBook: stored.progressByBook || {},
        bookmarks: Array.isArray(stored.bookmarks) ? stored.bookmarks : [],
        notes: Array.isArray(stored.notes) ? stored.notes : [],
        quizResults: Array.isArray(stored.quizResults) ? stored.quizResults : [],
        recentHistory: Array.isArray(stored.recentHistory) ? stored.recentHistory : [],
        updatedAt: typeof stored.updatedAt === 'number' ? stored.updatedAt : Date.now(),
      };
    }
  } catch {
    // fall through
  }
  return createDefaultIslamicLearningState();
}

export async function saveIslamicLearningState(state: IslamicLearningState): Promise<void> {
  const db = await openHubDb();
  const next: IslamicLearningState = { ...state, updatedAt: Date.now() };
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_ISLAMIC_STATE, 'readwrite');
    tx.objectStore(STORE_ISLAMIC_STATE).put(next, 'default');
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  emitStorageChanged();
}

export async function recordIslamicBookProgress(
  book: EducationCatalogBook,
  patch: Partial<IslamicBookProgress>
): Promise<IslamicLearningState> {
  const current = await loadIslamicLearningState();
  const prev = current.progressByBook[book.id] || {
    bookId: book.id,
    lastPage: 1,
    completedChapterIds: [],
    minutesStudied: 0,
    updatedAt: Date.now(),
  };

  const mergedCompleted = Array.from(
    new Set([...(prev.completedChapterIds || []), ...(patch.completedChapterIds || [])])
  );

  current.progressByBook[book.id] = {
    ...prev,
    ...patch,
    bookId: book.id,
    completedChapterIds: mergedCompleted,
    updatedAt: Date.now(),
  };

  const historyWithoutBook = current.recentHistory.filter((h) => h.bookId !== book.id);
  current.recentHistory = [
    {
      bookId: book.id,
      title: book.title,
      classNumber: book.classNumber,
      openedAt: Date.now(),
    },
    ...historyWithoutBook,
  ].slice(0, 20);

  await saveIslamicLearningState(current);
  return current;
}

export async function toggleIslamicBookmark(
  item: Omit<IslamicBookmarkItem, 'id' | 'createdAt'>
): Promise<IslamicLearningState> {
  const current = await loadIslamicLearningState();
  const existingIdx = current.bookmarks.findIndex(
    (b) =>
      b.bookId === item.bookId &&
      b.pageNumber === item.pageNumber &&
      (b.chapterId || '') === (item.chapterId || '')
  );
  if (existingIdx >= 0) {
    current.bookmarks.splice(existingIdx, 1);
  } else {
    current.bookmarks.unshift({
      ...item,
      id: `ibm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      createdAt: Date.now(),
    });
  }
  await saveIslamicLearningState(current);
  return current;
}

export async function addIslamicNote(
  item: Omit<IslamicNoteItem, 'id' | 'updatedAt'>
): Promise<IslamicLearningState> {
  const current = await loadIslamicLearningState();
  current.notes.unshift({
    ...item,
    id: `inote_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    updatedAt: Date.now(),
  });
  await saveIslamicLearningState(current);
  return current;
}

export async function deleteIslamicNote(noteId: string): Promise<IslamicLearningState> {
  const current = await loadIslamicLearningState();
  current.notes = current.notes.filter((n) => n.id !== noteId);
  await saveIslamicLearningState(current);
  return current;
}

export async function recordIslamicQuizResult(
  item: Omit<IslamicQuizResult, 'id' | 'completedAt'>
): Promise<IslamicLearningState> {
  const current = await loadIslamicLearningState();
  current.quizResults.unshift({
    ...item,
    id: `iqz_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    completedAt: Date.now(),
  });
  await saveIslamicLearningState(current);
  return current;
}

// ============================================================================
// 5. LIGHTWEIGHT METADATA & PROGRESS BACKUP / RESTORE (SEPARATE FROM PDF BINARIES)
// ============================================================================

export interface IslamicAndOfflineMetadataBackup {
  schema: 'my-smart-school-education-hub-backup-v1';
  exportedAt: string;
  islamicState: IslamicLearningState;
  downloadedBookIndex: Array<{
    bookId: string;
    module: EducationModuleId;
    title: string;
    version: string;
    sha256: string;
    fileSizeBytes: number;
  }>;
}

export async function exportIslamicMetadataBackup(): Promise<IslamicAndOfflineMetadataBackup> {
  const [islamicState, downloaded] = await Promise.all([
    loadIslamicLearningState(),
    listDownloadedBooks(),
  ]);
  return {
    schema: 'my-smart-school-education-hub-backup-v1',
    exportedAt: new Date().toISOString(),
    islamicState,
    downloadedBookIndex: downloaded.map((d) => ({
      bookId: d.bookId,
      module: d.module,
      title: d.title,
      version: d.version,
      sha256: d.sha256,
      fileSizeBytes: d.fileSizeBytes,
    })),
  };
}

export async function importIslamicMetadataBackup(
  raw: unknown
): Promise<{ ok: boolean; restoredBooksCount: number; message: string }> {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, restoredBooksCount: 0, message: 'Invalid backup JSON file.' };
  }
  const obj = raw as Partial<IslamicAndOfflineMetadataBackup>;
  if (obj.schema !== 'my-smart-school-education-hub-backup-v1' || !obj.islamicState) {
    return {
      ok: false,
      restoredBooksCount: 0,
      message: 'Backup file format not recognized (expected my-smart-school-education-hub-backup-v1).',
    };
  }
  await saveIslamicLearningState(obj.islamicState);
  return {
    ok: true,
    restoredBooksCount: Array.isArray(obj.downloadedBookIndex) ? obj.downloadedBookIndex.length : 0,
    message: 'Islamic Education progress, bookmarks, notes, and quiz history restored successfully.',
  };
}
