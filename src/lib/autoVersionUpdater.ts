/**
 * Automatic Version Updater for Deployed Web / GitHub / Cloudflare Builds
 * - Periodically checks ./version.json (with cache: 'no-store') when online.
 * - When a newer build is deployed, shows a brief non-blocking notice, clears stale
 *   Service Worker / HTTP caches (NEVER touching localStorage, IndexedDB, or Firestore),
 *   and automatically reloads the browser into the latest version.
 * - Guarded with sessionStorage so a reload loop can never occur.
 */

interface RemoteVersionManifest {
  version?: string;
  buildNumber?: string;
  builtAt?: string;
  releaseTag?: string;
  releaseUrl?: string;
  apkUrl?: string;
  exeUrl?: string;
  githubRepo?: string;
}

export type AppUpdateCheckStatus =
  | 'idle'
  | 'checking'
  | 'up-to-date'
  | 'update-available'
  | 'offline'
  | 'error';

export interface AppUpdateCheckState {
  status: AppUpdateCheckStatus;
  currentVersion: string;
  currentBuild: string;
  remoteVersion?: string;
  remoteBuild?: string;
  releaseTag?: string;
  releaseUrl?: string;
  apkUrl?: string;
  exeUrl?: string;
  lastCheckedAt?: number;
  message?: string;
}

function sanitizeHttpsUrl(raw?: string): string | undefined {
  if (!raw || typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('https://')) return undefined;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' ? parsed.toString() : undefined;
  } catch {
    return undefined;
  }
}

export function isNewerSemver(remote: string, current: string): boolean {
  const pa = String(remote || '0.0.0').replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(current || '0.0.0').replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0);
  }
  return false;
}

export function getDesktopUpdaterBridge(): {
  isElectron?: boolean;
  version?: string;
  installExeUpdate?: (exeUrl: string) => Promise<{ ok: boolean; error?: string }>;
  openExternalSafe?: (url: string) => Promise<boolean>;
} | null {
  if (typeof window === 'undefined') return null;
  const desk = (
    window as unknown as {
      desktopApp?: {
        isElectron?: boolean;
        version?: string;
        installExeUpdate?: (exeUrl: string) => Promise<{ ok: boolean; error?: string }>;
        openExternalSafe?: (url: string) => Promise<boolean>;
      };
    }
  ).desktopApp;
  return desk || null;
}

export async function runDesktopExeAutoUpdate(
  overrideExeUrl?: string
): Promise<{ ok: boolean; error?: string }> {
  const desk = getDesktopUpdaterBridge();
  const exeUrl = sanitizeHttpsUrl(overrideExeUrl || currentState.exeUrl);
  if (!desk?.installExeUpdate) {
    return { ok: false, error: 'Automatic EXE updater is only available inside the Windows desktop app.' };
  }
  if (!exeUrl) {
    return { ok: false, error: 'No Windows EXE installer URL found for this release.' };
  }
  return desk.installExeUpdate(exeUrl);
}

const CHECK_INTERVAL_MS = 3 * 60 * 1000;
const INITIAL_DELAY_MS = 3000;
const RELOAD_GUARD_KEY = 'mss_auto_reloaded_build_v1';

let started = false;
let updating = false;
let lastManifest: RemoteVersionManifest | null = null;
const listeners = new Set<(state: AppUpdateCheckState) => void>();

function getCurrentVersion(): string {
  return typeof __APP_VERSION__ !== 'undefined' && __APP_VERSION__ ? __APP_VERSION__ : '';
}

function getCurrentBuild(): string {
  return typeof __APP_BUILD_NUMBER__ !== 'undefined' && __APP_BUILD_NUMBER__
    ? __APP_BUILD_NUMBER__
    : '';
}

let currentState: AppUpdateCheckState = {
  status: 'idle',
  currentVersion: getCurrentVersion(),
  currentBuild: getCurrentBuild(),
};

function emitState(patch: Partial<AppUpdateCheckState>): AppUpdateCheckState {
  currentState = {
    ...currentState,
    ...patch,
    currentVersion: getCurrentVersion() || currentState.currentVersion,
    currentBuild: getCurrentBuild() || currentState.currentBuild,
  };
  listeners.forEach((fn) => {
    try {
      fn(currentState);
    } catch {
      // ignore subscriber errors
    }
  });
  return currentState;
}

export function getAppUpdateCheckState(): AppUpdateCheckState {
  return {
    ...currentState,
    currentVersion: getCurrentVersion() || currentState.currentVersion,
    currentBuild: getCurrentBuild() || currentState.currentBuild,
  };
}

export function subscribeAppUpdateState(
  listener: (state: AppUpdateCheckState) => void
): () => void {
  listeners.add(listener);
  listener(getAppUpdateCheckState());
  return () => {
    listeners.delete(listener);
  };
}

function showUpdatingBanner(newVersion: string): void {
  if (typeof document === 'undefined' || document.getElementById('mss-auto-update-banner')) {
    return;
  }
  const banner = document.createElement('div');
  banner.id = 'mss-auto-update-banner';
  banner.setAttribute('role', 'status');
  banner.style.position = 'fixed';
  banner.style.top = '12px';
  banner.style.left = '50%';
  banner.style.transform = 'translateX(-50%)';
  banner.style.zIndex = '99999';
  banner.style.background = '#005F56';
  banner.style.color = '#FFFFFF';
  banner.style.padding = '10px 18px';
  banner.style.borderRadius = '9999px';
  banner.style.fontSize = '13px';
  banner.style.fontWeight = '700';
  banner.style.boxShadow = '0 10px 25px rgba(0,0,0,0.22)';
  banner.style.maxWidth = '92vw';
  banner.style.textAlign = 'center';
  banner.textContent = `नयाँ संस्करण v${newVersion} उपलब्ध छ — स्वतः अपडेट हुँदैछ...`;
  document.body.appendChild(banner);
}

async function applyAutoUpdate(manifest: RemoteVersionManifest): Promise<void> {
  if (updating) return;
  updating = true;

  const targetId = manifest.buildNumber || manifest.version || manifest.builtAt || 'latest';
  try {
    sessionStorage.setItem(RELOAD_GUARD_KEY, targetId);
  } catch {
    // ignore storage errors
  }

  showUpdatingBanner(manifest.version || 'latest');

  // Unregister stale Service Workers so browser fetches fresh index.html and JS chunks
  try {
    if ('serviceWorker' in navigator && typeof navigator.serviceWorker.getRegistrations === 'function') {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister().catch(() => false)));
    }
  } catch {
    // ignore
  }

  // Clear HTTP/SW Cache Storage only (preserves all localStorage, IndexedDB & Firestore student data)
  try {
    if ('caches' in window && window.caches) {
      const keys = await window.caches.keys();
      await Promise.all(keys.map((k) => window.caches.delete(k).catch(() => false)));
    }
  } catch {
    // ignore
  }

  window.setTimeout(() => {
    window.location.reload();
  }, 1100);
}

export async function applyPendingAppUpdate(): Promise<void> {
  if (!lastManifest) return;
  await applyAutoUpdate(lastManifest);
}

export async function checkForAppUpdateNow(options?: {
  autoApply?: boolean;
  respectReloadGuard?: boolean;
}): Promise<AppUpdateCheckState> {
  const autoApply = options?.autoApply ?? false;
  const respectReloadGuard = options?.respectReloadGuard ?? false;

  if (updating || typeof window === 'undefined') {
    return getAppUpdateCheckState();
  }
  if (window.location.protocol !== 'http:' && window.location.protocol !== 'https:') {
    return emitState({
      status: 'error',
      lastCheckedAt: Date.now(),
      message: 'Online update check is unavailable in this mode.',
    });
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return emitState({
      status: 'offline',
      lastCheckedAt: Date.now(),
      message: 'Offline — connect to the internet to check for updates.',
    });
  }

  const curVer = getCurrentVersion();
  const curBuild = getCurrentBuild();
  emitState({
    status: 'checking',
    message: 'Checking for updates...',
  });

  try {
    const res = await fetch(`./version.json?_ts=${Date.now()}`, {
      method: 'GET',
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache' },
    });
    if (!res.ok) {
      return emitState({
        status: 'error',
        lastCheckedAt: Date.now(),
        message: 'Could not reach update server right now.',
      });
    }
    const ctype = (res.headers.get('content-type') || '').toLowerCase();
    if (!ctype.includes('json')) {
      return emitState({
        status: 'up-to-date',
        lastCheckedAt: Date.now(),
        remoteVersion: curVer,
        remoteBuild: curBuild,
        message: `You are on the latest version (v${curVer || '1.1.5'}).`,
      });
    }

    const data = (await res.json()) as RemoteVersionManifest;
    const remoteVer = (data.version || '').trim();
    const remoteBuild = (data.buildNumber || '').trim();
    if (!remoteVer && !remoteBuild) {
      return emitState({
        status: 'error',
        lastCheckedAt: Date.now(),
        message: 'Invalid version manifest received.',
      });
    }

    const apkUrl = sanitizeHttpsUrl(data.apkUrl);
    const exeUrl = sanitizeHttpsUrl(data.exeUrl);
    const releaseUrl = sanitizeHttpsUrl(data.releaseUrl);
    const releaseTag = (data.releaseTag || '').trim() || undefined;

    const versionChanged = Boolean(remoteVer && curVer && remoteVer !== curVer);
    const buildChanged = Boolean(remoteBuild && curBuild && remoteBuild !== curBuild);

    if (!versionChanged && !buildChanged) {
      lastManifest = null;
      try {
        sessionStorage.removeItem(RELOAD_GUARD_KEY);
      } catch {
        // ignore
      }
      return emitState({
        status: 'up-to-date',
        remoteVersion: remoteVer || curVer,
        remoteBuild: remoteBuild || curBuild,
        releaseTag,
        releaseUrl,
        apkUrl,
        exeUrl,
        lastCheckedAt: Date.now(),
        message: `App is up to date (v${curVer || remoteVer}).`,
      });
    }

    lastManifest = data;
    const state = emitState({
      status: 'update-available',
      remoteVersion: remoteVer || curVer,
      remoteBuild: remoteBuild || curBuild,
      releaseTag,
      releaseUrl,
      apkUrl,
      exeUrl,
      lastCheckedAt: Date.now(),
      message: `New version v${remoteVer || 'latest'} is available!`,
    });

    if (autoApply) {
      const targetId = remoteBuild || remoteVer;
      if (respectReloadGuard) {
        try {
          if (sessionStorage.getItem(RELOAD_GUARD_KEY) === targetId) {
            return state;
          }
        } catch {
          // ignore
        }
      }
      await applyAutoUpdate(data);
    }

    return state;
  } catch {
    return emitState({
      status: 'error',
      lastCheckedAt: Date.now(),
      message: 'Could not check for updates right now. Please try again when online.',
    });
  }
}

export function initAutoVersionUpdater(): void {
  if (started || typeof window === 'undefined') return;
  if (import.meta.env.DEV) return;
  if (window.location.protocol !== 'http:' && window.location.protocol !== 'https:') return;

  started = true;
  const runBgCheck = () =>
    void checkForAppUpdateNow({ autoApply: true, respectReloadGuard: true });

  window.setTimeout(runBgCheck, INITIAL_DELAY_MS);
  window.setInterval(runBgCheck, CHECK_INTERVAL_MS);
  window.addEventListener('online', runBgCheck);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      runBgCheck();
    }
  });
}
