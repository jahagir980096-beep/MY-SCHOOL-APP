import type {
  NslDownloadedPack,
  NslProgressState,
  NslSectionId,
  NslSignItem,
} from '../types/nepaliSignLanguage';

const DB_NAME = 'my_smart_school_nsl_v1';
const DB_VERSION = 1;
const STORE_PACKS = 'lesson_packs';
const STORE_VIDEOS = 'video_blobs';
const STORE_PROGRESS = 'progress_state';

const LOCAL_PROGRESS_PREFIX = 'mss_nsl_progress_v1_';

export const DEFAULT_NSL_PROGRESS: NslProgressState = {
  completedSignIds: [],
  favoriteSignIds: [],
  downloadedSectionIds: [],
  stars: 0,
  streakDays: 0,
  lastActiveDate: '',
  earnedBadgeIds: [],
  quizHistory: [],
};

function openNslDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PACKS)) {
        db.createObjectStore(STORE_PACKS, { keyPath: 'sectionId' });
      }
      if (!db.objectStoreNames.contains(STORE_VIDEOS)) {
        db.createObjectStore(STORE_VIDEOS, { keyPath: 'signId' });
      }
      if (!db.objectStoreNames.contains(STORE_PROGRESS)) {
        db.createObjectStore(STORE_PROGRESS, { keyPath: 'profileKey' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open NSL database'));
  });
}

function getTodayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

export function computeEarnedBadges(state: NslProgressState): string[] {
  const badges = new Set<string>(state.earnedBadgeIds);
  if (state.completedSignIds.length >= 1) badges.add('first-sign');
  if (state.completedSignIds.length >= 15) badges.add('quick-learner');
  if (state.completedSignIds.length >= 50) badges.add('sign-explorer');
  if (state.stars >= 10) badges.add('star-collector');
  if (state.stars >= 50) badges.add('nsl-champion');
  if (state.quizHistory.some((q) => q.score === q.total && q.total >= 5)) {
    badges.add('quiz-master');
  }
  if (state.downloadedSectionIds.length >= 1) {
    badges.add('offline-ready');
  }
  return Array.from(badges);
}

export function updateDailyStreak(state: NslProgressState): NslProgressState {
  const today = getTodayIso();
  if (state.lastActiveDate === today) return state;

  let nextStreak = 1;
  if (state.lastActiveDate) {
    const prev = new Date(state.lastActiveDate);
    const curr = new Date(today);
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) {
      nextStreak = Math.max(1, state.streakDays + 1);
    }
  }
  return {
    ...state,
    streakDays: nextStreak,
    lastActiveDate: today,
  };
}

export async function loadNslProgress(profileKey: string): Promise<NslProgressState> {
  const safeKey = profileKey || 'guest';
  try {
    const db = await openNslDb();
    const record = await new Promise<{ profileKey: string; state: NslProgressState } | undefined>(
      (resolve, reject) => {
        const tx = db.transaction(STORE_PROGRESS, 'readonly');
        const req = tx.objectStore(STORE_PROGRESS).get(safeKey);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      }
    );
    if (record?.state) {
      return { ...DEFAULT_NSL_PROGRESS, ...record.state };
    }
  } catch {
    // Fallback to localStorage below
  }

  try {
    const raw = localStorage.getItem(`${LOCAL_PROGRESS_PREFIX}${safeKey}`);
    if (raw) {
      return { ...DEFAULT_NSL_PROGRESS, ...(JSON.parse(raw) as Partial<NslProgressState>) };
    }
  } catch {
    // ignore storage errors
  }

  return { ...DEFAULT_NSL_PROGRESS };
}

export async function saveNslProgress(
  profileKey: string,
  state: NslProgressState
): Promise<void> {
  const safeKey = profileKey || 'guest';
  const normalized: NslProgressState = {
    ...state,
    earnedBadgeIds: computeEarnedBadges(state),
  };

  try {
    localStorage.setItem(`${LOCAL_PROGRESS_PREFIX}${safeKey}`, JSON.stringify(normalized));
  } catch {
    // ignore localStorage quota errors
  }

  try {
    const db = await openNslDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PROGRESS, 'readwrite');
      tx.objectStore(STORE_PROGRESS).put({ profileKey: safeKey, state: normalized });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // IndexedDB unavailable; localStorage already updated
  }
}

export async function saveOfflineSectionPack(
  sectionId: NslSectionId,
  items: NslSignItem[]
): Promise<NslDownloadedPack> {
  const pack: NslDownloadedPack = {
    sectionId,
    savedAt: Date.now(),
    itemCount: items.length,
    items,
  };
  const db = await openNslDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_PACKS, 'readwrite');
    tx.objectStore(STORE_PACKS).put(pack);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  return pack;
}

export async function loadOfflineSectionPacks(): Promise<NslDownloadedPack[]> {
  try {
    const db = await openNslDb();
    return await new Promise<NslDownloadedPack[]>((resolve, reject) => {
      const tx = db.transaction(STORE_PACKS, 'readonly');
      const req = tx.objectStore(STORE_PACKS).getAll();
      req.onsuccess = () => resolve((req.result as NslDownloadedPack[]) || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export interface NslCachedVideoRecord {
  signId: string;
  blob: Blob;
  mimeType: string;
  fileName: string;
  savedAt: number;
}

export async function saveLocalSignVideoBlob(
  signId: string,
  fileOrBlob: Blob,
  fileName: string
): Promise<void> {
  const db = await openNslDb();
  const record: NslCachedVideoRecord = {
    signId,
    blob: fileOrBlob,
    mimeType: fileOrBlob.type || 'video/mp4',
    fileName,
    savedAt: Date.now(),
  };
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_VIDEOS, 'readwrite');
    tx.objectStore(STORE_VIDEOS).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadLocalSignVideoBlob(
  signId: string
): Promise<NslCachedVideoRecord | null> {
  try {
    const db = await openNslDb();
    const record = await new Promise<NslCachedVideoRecord | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_VIDEOS, 'readonly');
      const req = tx.objectStore(STORE_VIDEOS).get(signId);
      req.onsuccess = () => resolve(req.result as NslCachedVideoRecord | undefined);
      req.onerror = () => reject(req.error);
    });
    return record || null;
  } catch {
    return null;
  }
}

export async function removeLocalSignVideoBlob(signId: string): Promise<void> {
  try {
    const db = await openNslDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_VIDEOS, 'readwrite');
      tx.objectStore(STORE_VIDEOS).delete(signId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export async function listCachedVideoSignIds(): Promise<string[]> {
  try {
    const db = await openNslDb();
    return await new Promise<string[]>((resolve, reject) => {
      const tx = db.transaction(STORE_VIDEOS, 'readonly');
      const req = tx.objectStore(STORE_VIDEOS).getAllKeys();
      req.onsuccess = () => resolve((req.result as string[]) || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

/**
 * Attempts direct fetch caching for permissive / same-origin or Electron CORS-free environments.
 * Never throws when cross-origin browser policy prevents blob fetch; returns 'cached' | 'cors-blocked'.
 */
export async function tryCachePublicMp4Video(
  signId: string,
  mp4Url: string
): Promise<'cached' | 'cors-blocked'> {
  try {
    const res = await fetch(mp4Url, { mode: 'cors' });
    if (!res.ok) return 'cors-blocked';
    const blob = await res.blob();
    if (!blob || blob.size < 1024) return 'cors-blocked';
    await saveLocalSignVideoBlob(signId, blob, mp4Url.split('/').pop() || `${signId}.mp4`);
    return 'cached';
  } catch {
    return 'cors-blocked';
  }
}
