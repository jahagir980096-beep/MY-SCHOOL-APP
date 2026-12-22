/**
 * Resolves /api/* URLs consistently across Web (Cloudflare / AI Studio),
 * Windows EXE (Electron on http://127.0.0.1 or file://), and Android APK (Capacitor).
 *
 * - On Web (non-local host): always uses relative same-origin paths (e.g. /api/ai/tts).
 * - On EXE / APK: uses VITE_API_BASE_URL (when set at build time to your deployed
 *   Cloudflare Worker URL, e.g. https://school.<account>.workers.dev) so online AI
 *   and voice features work cleanly without bundling any API key into the app.
 */

const DEFAULT_NATIVE_REMOTE_API_BASE = 'https://school.erpshop.workers.dev';

function normalizeBaseUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/\/+$/, '');
}

export function getConfiguredRemoteApiBase(): string {
  return normalizeBaseUrl(import.meta.env.VITE_API_BASE_URL) || DEFAULT_NATIVE_REMOTE_API_BASE;
}

export function isEmbeddedOrNativeOrigin(): boolean {
  if (typeof window === 'undefined') return false;
  const { protocol, hostname } = window.location;
  if (protocol === 'file:' || protocol === 'capacitor:' || protocol === 'ionic:') {
    return true;
  }
  // Capacitor Android serves assets on https://localhost, Electron on http://127.0.0.1
  if (hostname === 'localhost' && protocol === 'https:') {
    return true;
  }
  if (hostname === '127.0.0.1' || hostname === 'localhost') {
    // Keep dev server relative so Vite/Express proxy works in development
    return !import.meta.env.DEV;
  }
  return false;
}

export function resolveApiUrl(apiPath: string): string {
  const path = apiPath.startsWith('/') ? apiPath : `/${apiPath}`;
  if (isEmbeddedOrNativeOrigin()) {
    const remoteBase = getConfiguredRemoteApiBase();
    if (remoteBase && /^https?:\/\//i.test(remoteBase)) {
      return `${remoteBase}${path}`;
    }
  }
  return path;
}

export function canReachHttpApi(resolvedUrl: string): boolean {
  if (typeof window === 'undefined') return false;
  if (/^https?:\/\//i.test(resolvedUrl)) return true;
  return window.location.protocol === 'http:' || window.location.protocol === 'https:';
}
