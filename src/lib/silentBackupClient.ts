import { exportOfflineBackup, subscribeLocalDbMutations } from './localDb';
import { subscribePdfStorageMutations } from './offlineStorage';
import type { OfflineBackupPayload } from '../types';

export type ClientBackupTrigger =
  | 'startup_retry'
  | 'periodic'
  | 'data_change'
  | 'shutdown'
  | 'suspend'
  | 'manual';

export interface SilentBackupClientResult {
  ok: boolean;
  verified: boolean;
  skippedUnchanged?: boolean;
  backupId?: string;
  sha256?: string;
  createdAt?: string;
  pendingRetry?: boolean;
  error?: string;
}

interface DesktopSilentBackupBridge {
  isElectron?: boolean;
  saveSilentBackup?: (params: {
    payload: OfflineBackupPayload;
    trigger: ClientBackupTrigger;
    skipIfUnchanged?: boolean;
  }) => Promise<SilentBackupClientResult>;
  getSilentBackupStatus?: () => Promise<{
    pendingRetry?: boolean;
    verifiedCount?: number;
    lastVerifiedAt?: string | null;
    lastVerifiedBackupId?: string | null;
  }>;
  loadLatestVerifiedBackup?: () => Promise<{
    ok: boolean;
    backupId?: string;
    payload?: OfflineBackupPayload;
    error?: string;
  }>;
  onRequestShutdownBackup?: (handler: (info: { trigger?: ClientBackupTrigger }) => void) => () => void;
  onRequestPeriodicBackup?: (handler: (info: { trigger?: ClientBackupTrigger }) => void) => () => void;
  notifyShutdownBackupDone?: (result: SilentBackupClientResult) => void;
}

const PENDING_RETRY_KEY = 'my_smart_school_silent_backup_pending_retry_v1';
const LAST_VERIFIED_AT_KEY = 'my_smart_school_silent_backup_last_verified_v1';

const PERIODIC_BACKUP_INTERVAL_MS = 3 * 60 * 1000; // Every 3 minutes for power-failure protection
const DATA_CHANGE_DEBOUNCE_MS = 15 * 1000; // 15s after any data edit
const RETRY_DELAY_MS = 45 * 1000; // Automatic silent retry if a backup failed
const BEACON_MAX_BYTES = 58 * 1024; // Safe browser sendBeacon / keepalive payload budget

function getDesktopBridge(): DesktopSilentBackupBridge | null {
  if (typeof window === 'undefined') return null;
  const desk = (window as unknown as { desktopApp?: DesktopSilentBackupBridge }).desktopApp;
  return desk || null;
}

function canReachHttpServer(): boolean {
  if (typeof window === 'undefined') return false;
  if (getDesktopBridge()?.saveSilentBackup) return true;
  const isHttp = window.location.protocol === 'http:' || window.location.protocol === 'https:';
  const host = (window.location.hostname || '').toLowerCase();
  const isLoopback = host === 'localhost' || host === '127.0.0.1' || host === '::1';
  return isHttp && isLoopback;
}

function setPendingRetryFlag(pending: boolean): void {
  try {
    if (typeof localStorage === 'undefined') return;
    if (pending) {
      localStorage.setItem(PENDING_RETRY_KEY, '1');
    } else {
      localStorage.removeItem(PENDING_RETRY_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

function hasPendingRetryFlag(): boolean {
  try {
    if (typeof localStorage === 'undefined') return false;
    return localStorage.getItem(PENDING_RETRY_KEY) === '1';
  } catch {
    return false;
  }
}

function setLastVerifiedTimestamp(iso: string): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(LAST_VERIFIED_AT_KEY, iso);
  } catch {
    // ignore
  }
}

let inFlightPromise: Promise<SilentBackupClientResult> | null = null;
let isDirty = false;
let cachedBeaconSnapshotJson: string | null = null;

async function refreshBeaconSnapshotCache(): Promise<void> {
  if (!canReachHttpServer() || getDesktopBridge()?.saveSilentBackup) return;
  try {
    // Lightweight snapshot (without large binary PDFs) prepared ahead of time
    // so synchronous beforeunload/pagehide sendBeacon always succeeds within browser limits.
    const lightPayload = await exportOfflineBackup(false);
    if (!lightPayload.account) return;
    const body = JSON.stringify({
      trigger: 'shutdown',
      skipIfUnchanged: true,
      payload: lightPayload,
    });
    if (body.length <= BEACON_MAX_BYTES) {
      cachedBeaconSnapshotJson = body;
    } else {
      cachedBeaconSnapshotJson = null;
    }
  } catch {
    // ignore
  }
}

/**
 * Executes a real, verified, silent background backup to durable disk
 * (via Electron IPC or local Express server). Never shows popups or notifications.
 */
export async function runSilentBackupNow(
  trigger: ClientBackupTrigger = 'periodic',
  options?: { skipIfUnchanged?: boolean; keepalive?: boolean }
): Promise<SilentBackupClientResult> {
  if (inFlightPromise) {
    return inFlightPromise;
  }

  inFlightPromise = (async (): Promise<SilentBackupClientResult> => {
    try {
      // Keep inline PDF bytes well below Express 150MB limit & Electron shutdown timeout
      // (all PDFs are already durably persisted in PersistentData/pdfs & cdc-pdf-cache).
      const pdfBudgetBytes =
        trigger === 'shutdown' || trigger === 'suspend'
          ? 18 * 1024 * 1024
          : 35 * 1024 * 1024;
      let payload = await exportOfflineBackup(true, { maxPdfBytes: pdfBudgetBytes });
      // Do not overwrite/create empty snapshots before initial setup exists
      if (!payload.account && payload.books.length === 0 && payload.studentProfiles.length === 0) {
        return { ok: true, verified: true, skippedUnchanged: true };
      }

      const skipIfUnchanged = options?.skipIfUnchanged !== false;
      const desk = getDesktopBridge();

      // Path 1: Electron Desktop App (100% Offline direct disk IPC)
      if (desk?.saveSilentBackup) {
        let res = await desk.saveSilentBackup({
          payload,
          trigger,
          skipIfUnchanged,
        });
        if (!res?.ok || !res?.verified) {
          // Automatic compact retry (all accounts, classrooms, books, chapters, notes, progress)
          payload = await exportOfflineBackup(false);
          res = await desk.saveSilentBackup({
            payload,
            trigger,
            skipIfUnchanged,
          });
        }
        if (res && res.ok && res.verified) {
          isDirty = false;
          setPendingRetryFlag(false);
          if (res.createdAt) setLastVerifiedTimestamp(res.createdAt);
          return res;
        }
        setPendingRetryFlag(true);
        return {
          ok: false,
          verified: false,
          pendingRetry: true,
          error: res?.error || 'Electron silent backup verification failed.',
        };
      }

      // Path 2: Local Express Server (Web / Dev / Hybrid mode)
      if (canReachHttpServer()) {
        const postBackup = async (candidatePayload: typeof payload) => {
          const serialized = JSON.stringify({
            trigger,
            skipIfUnchanged,
            payload: candidatePayload,
          });
          const useKeepalive = Boolean(options?.keepalive && serialized.length <= BEACON_MAX_BYTES);
          return await fetch('/api/silent-backup/save', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: serialized,
            keepalive: useKeepalive,
          });
        };

        let resp: Response;
        try {
          resp = await postBackup(payload);
        } catch {
          payload = await exportOfflineBackup(false);
          resp = await postBackup(payload);
        }
        if (resp.status === 413) {
          payload = await exportOfflineBackup(false);
          resp = await postBackup(payload);
        }
        if (!resp.ok) {
          setPendingRetryFlag(true);
          return {
            ok: false,
            verified: false,
            pendingRetry: true,
            error: `Server returned HTTP ${resp.status}`,
          };
        }
        const rawText = await resp.text();
        const res = JSON.parse(rawText) as SilentBackupClientResult;
        if (res.ok && res.verified) {
          isDirty = false;
          setPendingRetryFlag(false);
          if (res.createdAt) setLastVerifiedTimestamp(res.createdAt);
          void refreshBeaconSnapshotCache();
          return res;
        }
        setPendingRetryFlag(true);
        return {
          ok: false,
          verified: false,
          pendingRetry: true,
          error: res.error || 'Server silent backup verification failed.',
        };
      }

      return { ok: true, verified: false, skippedUnchanged: true };
    } catch (err) {
      setPendingRetryFlag(true);
      return {
        ok: false,
        verified: false,
        pendingRetry: true,
        error: err instanceof Error ? err.message : 'Silent backup failed.',
      };
    } finally {
      inFlightPromise = null;
    }
  })();

  return inFlightPromise;
}

/**
 * Starts the completely silent automatic backup daemon:
 * - Debounced backup 15s after any data mutation (books, notes, progress, PDFs, setup)
 * - Periodic backup every 3 minutes (power-failure & crash protection)
 * - Automatic retry on startup and after any transient failure (never deletes old backups)
 * - Guaranteed shutdown backup in Electron (blocks quit until verified) & browser pagehide/beforeunload flush
 */
export function startSilentBackupDaemon(): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  let disposed = false;
  let debounceTimer: number | null = null;
  let retryTimer: number | null = null;
  let startupTimer: number | null = null;

  const scheduleRetryIfNeeded = () => {
    if (disposed || retryTimer !== null) return;
    retryTimer = window.setTimeout(async () => {
      retryTimer = null;
      if (disposed) return;
      if (!hasPendingRetryFlag()) return;
      const res = await runSilentBackupNow('startup_retry', { skipIfUnchanged: false });
      if (!res.ok) {
        scheduleRetryIfNeeded();
      }
    }, RETRY_DELAY_MS);
  };

  const triggerDebouncedChangeBackup = () => {
    if (disposed) return;
    isDirty = true;
    if (debounceTimer !== null) {
      window.clearTimeout(debounceTimer);
    }
    debounceTimer = window.setTimeout(async () => {
      debounceTimer = null;
      if (disposed) return;
      const res = await runSilentBackupNow('data_change', { skipIfUnchanged: true });
      if (!res.ok) {
        scheduleRetryIfNeeded();
      }
    }, DATA_CHANGE_DEBOUNCE_MS);
  };

  // Subscribe to ALL local IndexedDB & PDF storage writes
  const unsubDb = subscribeLocalDbMutations(() => {
    triggerDebouncedChangeBackup();
  });
  const unsubPdf = subscribePdfStorageMutations(() => {
    triggerDebouncedChangeBackup();
  });

  // Check on startup for any previously interrupted/failed backup or first-time snapshot
  startupTimer = window.setTimeout(async () => {
    if (disposed) return;
    let shouldRunNow = hasPendingRetryFlag();
    const desk = getDesktopBridge();
    try {
      if (desk?.getSilentBackupStatus) {
        const status = await desk.getSilentBackupStatus();
        if (status?.pendingRetry || (status?.verifiedCount ?? 0) === 0) {
          shouldRunNow = true;
        }
      } else if (canReachHttpServer()) {
        const resp = await fetch('/api/silent-backup/status');
        if (resp.ok) {
          const status = (await resp.json()) as { pendingRetry?: boolean; verifiedCount?: number };
          if (status.pendingRetry || (status.verifiedCount ?? 0) === 0) {
            shouldRunNow = true;
          }
        }
      }
    } catch {
      // ignore offline check
    }

    if (shouldRunNow && !disposed) {
      const res = await runSilentBackupNow('startup_retry', { skipIfUnchanged: false });
      if (!res.ok) scheduleRetryIfNeeded();
    } else {
      void refreshBeaconSnapshotCache();
    }
  }, 4000);

  // Periodic background silent backup (protects against sudden power failure or OS crash)
  const periodicInterval = window.setInterval(async () => {
    if (disposed) return;
    if (!isDirty && !hasPendingRetryFlag()) return;
    const res = await runSilentBackupNow('periodic', { skipIfUnchanged: true });
    if (!res.ok) scheduleRetryIfNeeded();
  }, PERIODIC_BACKUP_INTERVAL_MS);

  // Electron guaranteed shutdown & suspend IPC hooks
  const desk = getDesktopBridge();
  const unsubElectronShutdown = desk?.onRequestShutdownBackup
    ? desk.onRequestShutdownBackup(async (info) => {
        const trigger: ClientBackupTrigger = info?.trigger === 'suspend' ? 'suspend' : 'shutdown';
        const res = await runSilentBackupNow(trigger, { skipIfUnchanged: false });
        desk.notifyShutdownBackupDone?.(res);
      })
    : () => {};

  const unsubElectronPeriodic = desk?.onRequestPeriodicBackup
    ? desk.onRequestPeriodicBackup(async (info) => {
        const trigger: ClientBackupTrigger = info?.trigger === 'suspend' ? 'suspend' : 'periodic';
        await runSilentBackupNow(trigger, { skipIfUnchanged: true });
      })
    : () => {};

  // Browser tab hide / page close silent flush (ZERO confirmation popups!)
  const handleVisibilityChange = () => {
    if (document.visibilityState === 'hidden' && (isDirty || hasPendingRetryFlag())) {
      void runSilentBackupNow('shutdown', { skipIfUnchanged: true, keepalive: true });
    }
  };

  const handlePageClose = () => {
    if (!isDirty && !hasPendingRetryFlag()) return;
    if (desk?.saveSilentBackup) {
      // Electron main process handles guaranteed shutdown backup via IPC
      return;
    }
    if (canReachHttpServer() && cachedBeaconSnapshotJson && typeof navigator !== 'undefined' && navigator.sendBeacon) {
      try {
        const blob = new Blob([cachedBeaconSnapshotJson], { type: 'text/plain;charset=UTF-8' });
        const queued = navigator.sendBeacon('/api/silent-backup/save', blob);
        if (queued) {
          isDirty = false;
          return;
        }
      } catch {
        // Fall through to pending retry flag
      }
    }
    setPendingRetryFlag(true);
  };

  document.addEventListener('visibilitychange', handleVisibilityChange);
  window.addEventListener('pagehide', handlePageClose);
  window.addEventListener('beforeunload', handlePageClose);

  return () => {
    disposed = true;
    unsubDb();
    unsubPdf();
    unsubElectronShutdown();
    unsubElectronPeriodic();
    if (debounceTimer !== null) window.clearTimeout(debounceTimer);
    if (retryTimer !== null) window.clearTimeout(retryTimer);
    if (startupTimer !== null) window.clearTimeout(startupTimer);
    window.clearInterval(periodicInterval);
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    window.removeEventListener('pagehide', handlePageClose);
    window.removeEventListener('beforeunload', handlePageClose);
  };
}
