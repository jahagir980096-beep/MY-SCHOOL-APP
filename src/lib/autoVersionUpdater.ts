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
}

const CHECK_INTERVAL_MS = 3 * 60 * 1000;
const INITIAL_DELAY_MS = 3000;
const RELOAD_GUARD_KEY = 'mss_auto_reloaded_build_v1';

let started = false;
let updating = false;

function getCurrentVersion(): string {
  return typeof __APP_VERSION__ !== 'undefined' && __APP_VERSION__ ? __APP_VERSION__ : '';
}

function getCurrentBuild(): string {
  return typeof __APP_BUILD_NUMBER__ !== 'undefined' && __APP_BUILD_NUMBER__
    ? __APP_BUILD_NUMBER__
    : '';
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

async function checkForNewVersion(): Promise<void> {
  if (updating || typeof window === 'undefined') return;
  if (window.location.protocol !== 'http:' && window.location.protocol !== 'https:') return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;

  const curVer = getCurrentVersion();
  const curBuild = getCurrentBuild();
  if (!curVer && !curBuild) return;

  try {
    const res = await fetch(`./version.json?_ts=${Date.now()}`, {
      method: 'GET',
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache' },
    });
    if (!res.ok) return;
    const ctype = (res.headers.get('content-type') || '').toLowerCase();
    if (!ctype.includes('json')) return;

    const data = (await res.json()) as RemoteVersionManifest;
    const remoteVer = (data.version || '').trim();
    const remoteBuild = (data.buildNumber || '').trim();
    if (!remoteVer && !remoteBuild) return;

    const versionChanged = Boolean(remoteVer && curVer && remoteVer !== curVer);
    const buildChanged = Boolean(remoteBuild && curBuild && remoteBuild !== curBuild);
    if (!versionChanged && !buildChanged) {
      try {
        sessionStorage.removeItem(RELOAD_GUARD_KEY);
      } catch {
        // ignore
      }
      return;
    }

    const targetId = remoteBuild || remoteVer;
    try {
      if (sessionStorage.getItem(RELOAD_GUARD_KEY) === targetId) return;
    } catch {
      // ignore
    }

    await applyAutoUpdate(data);
  } catch {
    // Silent fail when offline or version.json unavailable
  }
}

export function initAutoVersionUpdater(): void {
  if (started || typeof window === 'undefined') return;
  if (import.meta.env.DEV) return;
  if (window.location.protocol !== 'http:' && window.location.protocol !== 'https:') return;

  started = true;
  window.setTimeout(() => void checkForNewVersion(), INITIAL_DELAY_MS);
  window.setInterval(() => void checkForNewVersion(), CHECK_INTERVAL_MS);
  window.addEventListener('online', () => void checkForNewVersion());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      void checkForNewVersion();
    }
  });
}
