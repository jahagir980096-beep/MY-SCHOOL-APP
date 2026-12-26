import type {
  AiConversation,
  Assignment,
  Book,
  CdcLearningState,
  Chapter,
  ChapterIllustrationAsset,
  ChapterStudyPack,
  ClassroomRecord,
  CustomQaItem,
  ExamAttempt,
  LocalAuthAccount,
  OfflineBackupPayload,
  PendingProcessingJob,
  PracticeQuestionSet,
  ReadingProgress,
  StudentProfile,
  StudySession,
  Subject,
  TextChunk,
} from '../types';
import { getPdfFromIndexedDbOnly, listCachedPdfIds, savePdfLocally } from './offlineStorage';

const DEFAULT_LOCAL_DB_NAME = 'my_smart_school_offline_db_v1';
const ACTIVE_DB_SCOPE_KEY = 'my_smart_school_active_account_scope_v1';
const DB_VERSION = 4;

export type StoreName =
  | 'meta'
  | 'studentProfiles'
  | 'classrooms'
  | 'subjects'
  | 'books'
  | 'chapters'
  | 'chunks'
  | 'chapterAssets'
  | 'chapterStudyPacks'
  | 'processingQueue'
  | 'readingProgress'
  | 'studySessions'
  | 'aiConversations'
  | 'practiceQuestions'
  | 'examAttempts'
  | 'assignments'
  | 'customQa';

const ALL_STORES: StoreName[] = [
  'meta',
  'studentProfiles',
  'classrooms',
  'subjects',
  'books',
  'chapters',
  'chunks',
  'chapterAssets',
  'chapterStudyPacks',
  'processingQueue',
  'readingProgress',
  'studySessions',
  'aiConversations',
  'practiceQuestions',
  'examAttempts',
  'assignments',
  'customQa',
];

function sanitizeScopeId(raw?: string | null): string {
  const trimmed = (raw || '').trim();
  if (!trimmed || trimmed === 'local') return 'local';
  const stripped = trimmed.startsWith('u_') ? trimmed.slice(2) : trimmed;
  const cleaned = stripped.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
  if (!cleaned) return 'local';
  return `u_${cleaned}`;
}

function readPersistedDbScope(): string {
  try {
    if (typeof localStorage === 'undefined') return 'local';
    const raw = localStorage.getItem(ACTIVE_DB_SCOPE_KEY);
    return sanitizeScopeId(raw);
  } catch {
    return 'local';
  }
}

let activeDbScope: string = readPersistedDbScope();
let dbPromise: Promise<IDBDatabase> | null = null;

export function getActiveLocalDbScope(): string {
  return activeDbScope;
}

export function getDbNameForScope(scope: string): string {
  return scope === 'local' ? DEFAULT_LOCAL_DB_NAME : `my_smart_school_${scope}_v1`;
}

export async function setActiveLocalDbScope(rawScope: string | null | undefined): Promise<string> {
  const nextScope = sanitizeScopeId(rawScope);
  if (nextScope !== activeDbScope) {
    const prevPromise = dbPromise;
    dbPromise = null;
    if (prevPromise) {
      try {
        const prevDb = await prevPromise;
        prevDb.close();
      } catch {
        // ignore close errors
      }
    }
    activeDbScope = nextScope;
  }
  try {
    if (typeof localStorage !== 'undefined') {
      if (nextScope === 'local') {
        localStorage.removeItem(ACTIVE_DB_SCOPE_KEY);
      } else {
        localStorage.setItem(ACTIVE_DB_SCOPE_KEY, nextScope);
      }
    }
  } catch {
    // ignore storage errors
  }
  return activeDbScope;
}

function openLocalDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  const dbName = getDbNameForScope(activeDbScope);
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(dbName, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      const tx = req.transaction;
      for (const storeName of ALL_STORES) {
        const store = db.objectStoreNames.contains(storeName)
          ? tx?.objectStore(storeName)
          : db.createObjectStore(storeName, { keyPath: 'id' });
        if ((storeName === 'chunks' || storeName === 'chapters') && store && !store.indexNames.contains('by_bookId')) {
          store.createIndex('by_bookId', 'bookId', { unique: false });
        }
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error);
    };
  });
  return dbPromise;
}

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Pure-JS deterministic SHA-256 so PIN hashing produces the EXACT same hash
 * across HTTPS, HTTP localhost, iframes, and Electron file:// URLs.
 */
function sha256PureJs(input: string): string {
  const bytes = new TextEncoder().encode(input);
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);

  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((n) => n.toString(16).padStart(8, '0'))
    .join('');
}

function fnvLegacyHash(normalized: string): string {
  const data = new TextEncoder().encode(`my-smart-school-offline-salt::${normalized}`);
  let h = 2166136261;
  for (let i = 0; i < data.length; i++) {
    h ^= data[i];
    h = Math.imul(h, 16777619);
  }
  return `fnv_${(h >>> 0).toString(16)}`;
}

export async function hashPin(pin: string): Promise<string> {
  const normalized = pin.trim();
  if (!normalized) return '';
  return sha256PureJs(`my-smart-school-offline-salt::${normalized}`);
}

export async function verifyPin(pin: string, storedHash?: string): Promise<boolean> {
  if (!storedHash) return false;
  const normalized = pin.trim();
  if (!normalized) return false;
  const sha = await hashPin(normalized);
  if (sha === storedHash) return true;
  if (fnvLegacyHash(normalized) === storedHash) return true;
  return false;
}

export async function dbGetAll<T>(storeName: StoreName): Promise<T[]> {
  const db = await openLocalDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve((req.result as T[]) || []);
    req.onerror = () => reject(req.error);
  });
}

export async function dbGetByIndex<T>(
  storeName: StoreName,
  indexName: string,
  value: IDBValidKey
): Promise<T[]> {
  const db = await openLocalDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    if (!store.indexNames.contains(indexName)) {
      const fallbackReq = store.getAll();
      fallbackReq.onsuccess = () => {
        const all = (fallbackReq.result as Array<Record<string, unknown>>) || [];
        resolve(all.filter((row) => row[indexName.replace(/^by_/, '')] === value) as T[]);
      };
      fallbackReq.onerror = () => reject(fallbackReq.error);
      return;
    }
    const req = store.index(indexName).getAll(value);
    req.onsuccess = () => resolve((req.result as T[]) || []);
    req.onerror = () => reject(req.error);
  });
}

export async function dbGetById<T>(storeName: StoreName, id: string): Promise<T | null> {
  const db = await openLocalDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).get(id);
    req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
    req.onerror = () => reject(req.error);
  });
}

const localDbMutationListeners = new Set<(storeName: StoreName) => void>();

export function subscribeLocalDbMutations(listener: (storeName: StoreName) => void): () => void {
  localDbMutationListeners.add(listener);
  return () => {
    localDbMutationListeners.delete(listener);
  };
}

function emitLocalDbMutation(storeName: StoreName): void {
  for (const listener of localDbMutationListeners) {
    try {
      listener(storeName);
    } catch {
      // ignore listener errors
    }
  }
}

export async function dbPut<T extends { id: string }>(storeName: StoreName, item: T): Promise<void> {
  const db = await openLocalDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(item);
    tx.oncomplete = () => {
      emitLocalDbMutation(storeName);
      resolve();
    };
    tx.onerror = () => reject(tx.error);
  });
}

export async function dbPutMany<T extends { id: string }>(storeName: StoreName, items: T[]): Promise<void> {
  if (items.length === 0) return;
  const db = await openLocalDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    for (const item of items) {
      store.put(item);
    }
    tx.oncomplete = () => {
      emitLocalDbMutation(storeName);
      resolve();
    };
    tx.onerror = () => reject(tx.error);
  });
}

export async function dbDelete(storeName: StoreName, id: string): Promise<void> {
  const db = await openLocalDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(id);
    tx.oncomplete = () => {
      emitLocalDbMutation(storeName);
      resolve();
    };
    tx.onerror = () => reject(tx.error);
  });
}

export async function dbDeleteMany(storeName: StoreName, ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const db = await openLocalDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    for (const id of ids) {
      store.delete(id);
    }
    tx.oncomplete = () => {
      emitLocalDbMutation(storeName);
      resolve();
    };
    tx.onerror = () => reject(tx.error);
  });
}

export async function dbClearStore(storeName: StoreName): Promise<void> {
  const db = await openLocalDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

const ACCOUNT_MIRROR_BASE_KEY = 'my_smart_school_account_mirror_v3';

function getScopedAccountMirrorKey(): string {
  return activeDbScope === 'local'
    ? ACCOUNT_MIRROR_BASE_KEY
    : `${ACCOUNT_MIRROR_BASE_KEY}_${activeDbScope}`;
}

function readAccountMirror(): LocalAuthAccount | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(getScopedAccountMirrorKey());
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalAuthAccount>;
    if (parsed && parsed.id === 'primary' && typeof parsed.parentName === 'string') {
      return parsed as LocalAuthAccount;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function writeAccountMirror(account: LocalAuthAccount): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(getScopedAccountMirrorKey(), JSON.stringify(account));
  } catch {
    // ignore storage quota errors
  }
}

export async function clearLocalAccount(): Promise<void> {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(getScopedAccountMirrorKey());
    }
  } catch {
    // ignore storage errors
  }
  await dbDelete('meta', 'primary');
}

interface DesktopSetupBridge {
  saveParentSetupState?: (account: LocalAuthAccount) => Promise<unknown>;
  getParentSetupState?: () => Promise<{
    setupCompleted?: boolean;
    account?: LocalAuthAccount;
  } | null>;
}

function getDesktopSetupBridge(): DesktopSetupBridge | null {
  if (typeof window === 'undefined') return null;
  const desk = (window as unknown as { desktopApp?: DesktopSetupBridge }).desktopApp;
  return desk || null;
}

export async function getLocalAccount(): Promise<LocalAuthAccount | null> {
  const fromIdb = await dbGetById<LocalAuthAccount>('meta', 'primary');
  if (fromIdb) {
    writeAccountMirror(fromIdb);
    return fromIdb;
  }
  const mirrored = readAccountMirror();
  if (mirrored) {
    try {
      await dbPut('meta', mirrored);
    } catch {
      // ignore if IDB write fails
    }
    return mirrored;
  }
  // Electron durable disk fallback ONLY for local offline-only scope (never overwrite a Gmail user's isolated DB)
  if (activeDbScope === 'local') {
    const desk = getDesktopSetupBridge();
    if (desk?.getParentSetupState) {
      try {
        const persisted = await desk.getParentSetupState();
        if (persisted?.setupCompleted && persisted.account && persisted.account.parentName) {
          const restored: LocalAuthAccount = {
            ...persisted.account,
            id: 'primary',
            setupCompleted: true,
          };
          writeAccountMirror(restored);
          try {
            await dbPut('meta', restored);
          } catch {
            // ignore if IDB write fails
          }
          return restored;
        }
      } catch {
        // ignore IPC failure
      }
    }
  }
  return null;
}

export async function saveLocalAccount(account: LocalAuthAccount): Promise<void> {
  const normalized: LocalAuthAccount = {
    ...account,
    id: 'primary',
    setupCompleted: true,
  };
  writeAccountMirror(normalized);
  if (activeDbScope === 'local') {
    const desk = getDesktopSetupBridge();
    if (desk?.saveParentSetupState) {
      void desk.saveParentSetupState(normalized).catch(() => {});
    }
  }
  return dbPut('meta', normalized);
}

export async function getMetaFlag(id: string): Promise<boolean> {
  const rec = await dbGetById<{ id: string; value?: boolean }>('meta', id);
  return Boolean(rec?.value);
}

export async function setMetaFlag(id: string, value: boolean): Promise<void> {
  await dbPut('meta', { id, value } as unknown as { id: string });
}

export async function getCdcLearningState(): Promise<CdcLearningState | null> {
  const rec = await dbGetById<CdcLearningState & { id: string }>('meta', 'cdc_learning_state');
  return rec ? { ...rec, id: 'primary' } : null;
}

export async function saveCdcLearningState(state: CdcLearningState): Promise<void> {
  await dbPut('meta', { ...state, id: 'cdc_learning_state' });
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

export interface ExportBackupOptions {
  /** Optional binary byte budget for embedded PDFs (prevents HTTP 413 / OOM crashes). */
  maxPdfBytes?: number;
}

async function collectBaseBackupData() {
  const [
    account,
    studentProfiles,
    classrooms,
    subjects,
    books,
    chapters,
    chunks,
    chapterAssets,
    chapterStudyPacks,
    processingQueue,
    readingProgress,
    studySessions,
    aiConversations,
    practiceQuestions,
    examAttempts,
    assignments,
    customQa,
    cdcLearningState,
  ] = await Promise.all([
    getLocalAccount(),
    dbGetAll<StudentProfile>('studentProfiles'),
    dbGetAll<ClassroomRecord>('classrooms'),
    dbGetAll<Subject>('subjects'),
    dbGetAll<Book>('books'),
    dbGetAll<Chapter>('chapters'),
    dbGetAll<TextChunk>('chunks'),
    dbGetAll<ChapterIllustrationAsset>('chapterAssets'),
    dbGetAll<ChapterStudyPack>('chapterStudyPacks'),
    dbGetAll<PendingProcessingJob>('processingQueue'),
    dbGetAll<ReadingProgress>('readingProgress'),
    dbGetAll<StudySession>('studySessions'),
    dbGetAll<AiConversation>('aiConversations'),
    dbGetAll<PracticeQuestionSet>('practiceQuestions'),
    dbGetAll<ExamAttempt>('examAttempts'),
    dbGetAll<Assignment>('assignments'),
    dbGetAll<CustomQaItem>('customQa'),
    getCdcLearningState(),
  ]);

  let localStateSnapshot: OfflineBackupPayload['localStateSnapshot'];
  if (typeof localStorage !== 'undefined') {
    try {
      localStateSnapshot = {
        ammaParaProgressRaw: localStorage.getItem('my_smart_school_amma_para_progress_v1'),
        computerProgressRaw: localStorage.getItem('my_smart_school_computer_progress_v1'),
        theme: localStorage.getItem('smart_school_theme') || localStorage.getItem('my_smart_school_theme'),
        preferredLanguage:
          localStorage.getItem('smart_school_lang') || localStorage.getItem('my_smart_school_lang'),
      };
    } catch {
      // ignore storage access errors
    }
  }

  return {
    appName: 'MY SMART SCHOOL' as const,
    schemaVersion: 2 as const,
    exportedAt: new Date().toISOString(),
    account,
    studentProfiles,
    classrooms,
    subjects,
    books,
    chapters,
    chunks,
    chapterAssets,
    chapterStudyPacks,
    processingQueue,
    readingProgress,
    studySessions,
    aiConversations,
    practiceQuestions,
    examAttempts,
    assignments,
    customQa,
    cdcLearningState,
    localStateSnapshot,
  };
}

export async function exportOfflineBackup(
  includePdfs = true,
  options?: ExportBackupOptions
): Promise<OfflineBackupPayload> {
  const base = await collectBaseBackupData();
  const maxPdfBytes =
    typeof options?.maxPdfBytes === 'number' && options.maxPdfBytes > 0
      ? options.maxPdfBytes
      : Number.POSITIVE_INFINITY;

  let pdfFilesBase64: Record<string, string> | undefined;
  let pdfsIncluded = 0;
  let pdfsSkipped = 0;
  let totalPdfBytesIncluded = 0;

  if (includePdfs) {
    const ids = await listCachedPdfIds();
    // Prioritize non-CDC / user-uploaded PDFs first when a byte budget is applied
    // (CDC PDFs are permanently cached on local disk in PersistentData/cdc-pdf-cache).
    const sortedIds = [...ids].sort((a, b) => {
      const aIsCdc = a.startsWith('cdc_') ? 1 : 0;
      const bIsCdc = b.startsWith('cdc_') ? 1 : 0;
      return aIsCdc - bIsCdc;
    });
    pdfFilesBase64 = {};
    for (const id of sortedIds) {
      const buf = await getPdfFromIndexedDbOnly(id);
      if (!buf || buf.byteLength === 0) continue;
      if (totalPdfBytesIncluded + buf.byteLength > maxPdfBytes) {
        pdfsSkipped++;
        continue;
      }
      try {
        pdfFilesBase64[id] = arrayBufferToBase64(buf);
        totalPdfBytesIncluded += buf.byteLength;
        pdfsIncluded++;
      } catch {
        pdfsSkipped++;
      }
    }
  }

  const mode: 'full' | 'compact' | 'capped' = !includePdfs
    ? 'compact'
    : pdfsSkipped > 0
      ? 'capped'
      : 'full';

  return {
    ...base,
    pdfFilesBase64,
    backupMeta: {
      pdfsIncluded,
      pdfsSkipped,
      totalPdfBytesIncluded,
      mode,
    },
  };
}

/**
 * Builds a downloadable JSON Blob using small string chunks so exporting 40+ large PDFs
 * NEVER hits V8's single-string length ceiling (RangeError: Invalid string length).
 */
export async function buildOfflineBackupBlob(
  includePdfs = true,
  options?: ExportBackupOptions
): Promise<{
  blob: Blob;
  booksCount: number;
  pdfsIncluded: number;
  pdfsSkipped: number;
  totalPdfBytesIncluded: number;
}> {
  const base = await collectBaseBackupData();
  const maxPdfBytes =
    typeof options?.maxPdfBytes === 'number' && options.maxPdfBytes > 0
      ? options.maxPdfBytes
      : Number.POSITIVE_INFINITY;

  const baseJson = JSON.stringify(base);
  // Strip trailing '}' so we can append pdfFilesBase64 and backupMeta chunks cleanly
  const parts: string[] = [baseJson.slice(0, -1)];

  let pdfsIncluded = 0;
  let pdfsSkipped = 0;
  let totalPdfBytesIncluded = 0;

  if (includePdfs) {
    const ids = await listCachedPdfIds();
    const sortedIds = [...ids].sort((a, b) => {
      const aIsCdc = a.startsWith('cdc_') ? 1 : 0;
      const bIsCdc = b.startsWith('cdc_') ? 1 : 0;
      return aIsCdc - bIsCdc;
    });
    parts.push(',"pdfFilesBase64":{');
    let firstPdf = true;
    for (const id of sortedIds) {
      const buf = await getPdfFromIndexedDbOnly(id);
      if (!buf || buf.byteLength === 0) continue;
      if (totalPdfBytesIncluded + buf.byteLength > maxPdfBytes) {
        pdfsSkipped++;
        continue;
      }
      try {
        const b64 = arrayBufferToBase64(buf);
        parts.push(`${firstPdf ? '' : ','}${JSON.stringify(id)}:${JSON.stringify(b64)}`);
        firstPdf = false;
        totalPdfBytesIncluded += buf.byteLength;
        pdfsIncluded++;
      } catch {
        pdfsSkipped++;
      }
    }
    parts.push('}');
  }

  const mode: 'full' | 'compact' | 'capped' = !includePdfs
    ? 'compact'
    : pdfsSkipped > 0
      ? 'capped'
      : 'full';
  parts.push(
    `,"backupMeta":${JSON.stringify({
      pdfsIncluded,
      pdfsSkipped,
      totalPdfBytesIncluded,
      mode,
    })}}`
  );

  return {
    blob: new Blob(parts, { type: 'application/json' }),
    booksCount: base.books.length,
    pdfsIncluded,
    pdfsSkipped,
    totalPdfBytesIncluded,
  };
}

export async function importOfflineBackup(payload: OfflineBackupPayload): Promise<{
  booksRestored: number;
  pdfsRestored: number;
}> {
  const validAppName =
    payload?.appName === 'MY SMART SCHOOL' || payload?.appName === 'MY SMART SCHOOL AI';
  const validSchema = payload?.schemaVersion === 1 || payload?.schemaVersion === 2;
  if (!payload || !validAppName || !validSchema) {
    throw new Error('Invalid MY SMART SCHOOL backup file.');
  }

  for (const store of ALL_STORES) {
    await dbClearStore(store);
  }

  if (payload.account) {
    await saveLocalAccount(payload.account);
  }
  if (payload.cdcLearningState) {
    await saveCdcLearningState(payload.cdcLearningState);
  }
  if (payload.localStateSnapshot && typeof localStorage !== 'undefined') {
    try {
      if (typeof payload.localStateSnapshot.ammaParaProgressRaw === 'string') {
        localStorage.setItem(
          'my_smart_school_amma_para_progress_v1',
          payload.localStateSnapshot.ammaParaProgressRaw
        );
      }
      if (typeof payload.localStateSnapshot.computerProgressRaw === 'string') {
        localStorage.setItem(
          'my_smart_school_computer_progress_v1',
          payload.localStateSnapshot.computerProgressRaw
        );
      }
      if (typeof payload.localStateSnapshot.theme === 'string') {
        localStorage.setItem('smart_school_theme', payload.localStateSnapshot.theme);
        localStorage.setItem('my_smart_school_theme', payload.localStateSnapshot.theme);
      }
      if (typeof payload.localStateSnapshot.preferredLanguage === 'string') {
        localStorage.setItem('smart_school_lang', payload.localStateSnapshot.preferredLanguage);
        localStorage.setItem('my_smart_school_lang', payload.localStateSnapshot.preferredLanguage);
      }
    } catch {
      // ignore storage quota errors
    }
  }
  if (Array.isArray(payload.studentProfiles)) await dbPutMany('studentProfiles', payload.studentProfiles);
  if (Array.isArray(payload.classrooms)) await dbPutMany('classrooms', payload.classrooms);
  if (Array.isArray(payload.subjects)) await dbPutMany('subjects', payload.subjects);
  if (Array.isArray(payload.books)) await dbPutMany('books', payload.books);
  if (Array.isArray(payload.chapters)) await dbPutMany('chapters', payload.chapters);
  if (Array.isArray(payload.chunks)) await dbPutMany('chunks', payload.chunks);
  if (Array.isArray(payload.chapterAssets)) await dbPutMany('chapterAssets', payload.chapterAssets);
  if (Array.isArray(payload.chapterStudyPacks)) await dbPutMany('chapterStudyPacks', payload.chapterStudyPacks);
  if (Array.isArray(payload.processingQueue)) await dbPutMany('processingQueue', payload.processingQueue);
  if (Array.isArray(payload.readingProgress)) await dbPutMany('readingProgress', payload.readingProgress);
  if (Array.isArray(payload.studySessions)) await dbPutMany('studySessions', payload.studySessions);
  if (Array.isArray(payload.aiConversations)) await dbPutMany('aiConversations', payload.aiConversations);
  if (Array.isArray(payload.practiceQuestions)) await dbPutMany('practiceQuestions', payload.practiceQuestions);
  if (Array.isArray(payload.examAttempts)) await dbPutMany('examAttempts', payload.examAttempts);
  if (Array.isArray(payload.assignments)) await dbPutMany('assignments', payload.assignments);
  if (Array.isArray(payload.customQa)) await dbPutMany('customQa', payload.customQa);

  let pdfsRestored = 0;
  if (payload.pdfFilesBase64 && typeof payload.pdfFilesBase64 === 'object') {
    for (const [bookId, b64] of Object.entries(payload.pdfFilesBase64)) {
      if (typeof b64 === 'string' && b64.length > 0) {
        await savePdfLocally(bookId, base64ToArrayBuffer(b64));
        pdfsRestored++;
      }
    }
  }

  return {
    booksRestored: Array.isArray(payload.books) ? payload.books.length : 0,
    pdfsRestored,
  };
}
