import {
  NEPAL_CDC_CLASS_1_TO_10_CATALOG,
  type NepalCdcCatalogBook,
} from './src/lib/nepalCdcCatalog';
import { fetchHamroPatroCalendarFromUpstream } from './src/lib/hamroPatroParser';

interface WorkerAssetsBinding {
  fetch(request: Request): Promise<Response>;
}

interface WorkerEnv {
  ASSETS?: WorkerAssetsBinding;
  GEMINI_API_KEY?: string;
  GOOGLE_API_KEY?: string;
}

interface WorkerExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
}

interface CloudflareCacheStorage {
  default?: Cache;
}

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Range',
  'Access-Control-Expose-Headers':
    'Content-Type, Content-Length, Content-Range, Accept-Ranges, X-CDC-Cache, X-CDC-Size',
};

const FIREBASE_PROJECT_ID = 'intricate-hull-0kpm1';
const SUPER_ADMIN_OWNER_EMAIL = 'jahagir8525@gmail.com';
const GOOGLE_SECURETOKEN_JWK_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const ARCHIVE_ITEM_ID = 'dli.language.0095';
const ARCHIVE_TOTAL_PAGES = 279;

const FULL_SUPER_ADMIN_PERMISSIONS = {
  manageUsers: true,
  manageBooks: true,
  manageClasses: true,
  manageIslamic: true,
  manageComputer: true,
  manageDigitalTeacher: true,
  viewAuditLogs: true,
  manageSecurity: true,
  manageSettings: true,
};

interface GoogleJwkKey {
  kid?: string;
  kty: string;
  n?: string;
  e?: string;
  alg?: string;
  use?: string;
}

interface VerifiedEdgeClaims {
  uid: string;
  email: string;
  emailVerified: boolean;
  name: string;
}

let edgeJwkCache: { keys: GoogleJwkKey[]; expiresAt: number } | null = null;

function base64UrlToUint8Array(input: string): Uint8Array {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.length % 4 === 0 ? normalized : normalized + '='.repeat(4 - (normalized.length % 4));
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function fetchGoogleSecureTokenJwks(forceRefresh = false): Promise<GoogleJwkKey[]> {
  const now = Date.now();
  if (!forceRefresh && edgeJwkCache && edgeJwkCache.expiresAt > now) {
    return edgeJwkCache.keys;
  }
  const resp = await fetch(GOOGLE_SECURETOKEN_JWK_URL, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  if (!resp.ok) {
    throw new Error('Unable to fetch authentication keys.');
  }
  const data = (await resp.json()) as { keys?: GoogleJwkKey[] };
  const keys = Array.isArray(data.keys) ? data.keys : [];
  const cc = resp.headers.get('cache-control') || '';
  const maxAgeMatch = /max-age=(\d+)/i.exec(cc);
  const maxAgeSec = maxAgeMatch ? Math.min(86400, Math.max(300, Number(maxAgeMatch[1]))) : 3600;
  edgeJwkCache = { keys, expiresAt: now + maxAgeSec * 1000 };
  return keys;
}

async function verifyFirebaseIdTokenEdge(
  idToken: string
): Promise<{ ok: true; claims: VerifiedEdgeClaims } | { ok: false; error: string }> {
  const token = (idToken || '').trim();
  if (!token || token.length > 8192) {
    return { ok: false, error: 'Authentication token is missing or invalid.' };
  }
  const parts = token.split('.');
  if (parts.length !== 3) {
    return { ok: false, error: 'Malformed authentication token.' };
  }

  let header: { alg?: unknown; kid?: unknown };
  let payload: Record<string, unknown>;
  try {
    const decoder = new TextDecoder('utf-8');
    header = JSON.parse(decoder.decode(base64UrlToUint8Array(parts[0]))) as { alg?: unknown; kid?: unknown };
    payload = JSON.parse(decoder.decode(base64UrlToUint8Array(parts[1]))) as Record<string, unknown>;
  } catch {
    return { ok: false, error: 'Unable to parse authentication token.' };
  }

  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid.trim()) {
    return { ok: false, error: 'Unsupported token signature algorithm.' };
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const expectedIssuer = `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`;
  const aud = typeof payload.aud === 'string' ? payload.aud : '';
  const iss = typeof payload.iss === 'string' ? payload.iss : '';
  const sub = typeof payload.sub === 'string' ? payload.sub.trim() : '';
  const exp = typeof payload.exp === 'number' ? payload.exp : 0;
  const iat = typeof payload.iat === 'number' ? payload.iat : 0;

  if (aud !== FIREBASE_PROJECT_ID) {
    return { ok: false, error: 'Authentication token audience mismatch.' };
  }
  if (iss !== expectedIssuer) {
    return { ok: false, error: 'Authentication token issuer mismatch.' };
  }
  if (!sub || sub.length > 128) {
    return { ok: false, error: 'Authentication token subject is missing.' };
  }
  if (!Number.isFinite(exp) || exp <= nowSec) {
    return { ok: false, error: 'Authentication session has expired. Please sign in again.' };
  }
  if (!Number.isFinite(iat) || iat > nowSec + 300) {
    return { ok: false, error: 'Authentication token timestamp is invalid.' };
  }

  let keys: GoogleJwkKey[];
  try {
    keys = await fetchGoogleSecureTokenJwks(false);
    if (!keys.some((k) => k.kid === header.kid)) {
      keys = await fetchGoogleSecureTokenJwks(true);
    }
  } catch {
    return { ok: false, error: 'Authentication verification service temporarily unavailable.' };
  }

  const jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) {
    return { ok: false, error: 'Signing key not recognized. Please sign in again.' };
  }

  try {
    const cryptoKey = await crypto.subtle.importKey(
      'jwk',
      jwk as JsonWebKey,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify']
    );
    const signingInput = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
    const signature = base64UrlToUint8Array(parts[2]);
    const valid = await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      cryptoKey,
      signature as BufferSource,
      signingInput
    );
    if (!valid) {
      return { ok: false, error: 'Invalid authentication token signature.' };
    }
  } catch {
    return { ok: false, error: 'Authentication signature verification failed.' };
  }

  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  const emailVerified = payload.email_verified === true;
  if (!email) {
    return { ok: false, error: 'Verified Gmail address is required.' };
  }
  const name =
    typeof payload.name === 'string' && payload.name.trim()
      ? payload.name.trim().slice(0, 120)
      : email.split('@')[0] || 'User';

  return {
    ok: true,
    claims: {
      uid: sub,
      email,
      emailVerified,
      name,
    },
  };
}

function authJsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

function extractEdgeBearerToken(request: Request): string | null {
  const authHeader = request.headers.get('Authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return token || null;
}

function createDefaultPlatformSettings() {
  return {
    allowStudentRegistration: true,
    allowParentRegistration: true,
    requireEmailVerification: true,
    maxFailedLoginAttempts: 5,
    lockoutDurationMinutes: 15,
    minPasswordLength: 8,
    requireStrongPasswordSymbol: false,
    modules: {
      classes1To10: true,
      booksAndMaterials: true,
      quranAndIslamic: true,
      computerClasses: true,
      digitalTeacher: true,
    },
    maintenanceMode: false,
    updatedAt: Date.now(),
    updatedBy: SUPER_ADMIN_OWNER_EMAIL,
  };
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...CORS_HEADERS,
    },
  });
}

function isHtmlContentType(contentType: string | null | undefined): boolean {
  return /\btext\/html\b|\bapplication\/xhtml\+xml\b/i.test(contentType || '');
}

function isAllowedOfficialCdcPdfUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    const pathname = parsed.pathname;
    if (!pathname.toLowerCase().endsWith('.pdf')) return false;
    if (host === 'pustakalaya.org' && pathname.startsWith('/media/uploads/documents/')) return true;
    if (host === 'giwmscdnone.gov.np' && pathname.startsWith('/media/pdf_upload/')) return true;
    if ((host === 'moecdc.gov.np' || host === 'www.moecdc.gov.np') && pathname.toLowerCase().endsWith('.pdf')) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function findCatalogBookById(rawBookId: string): NepalCdcCatalogBook | null {
  const clean = rawBookId.trim();
  if (!clean) return null;
  const stripped = clean.startsWith('school_') ? clean.slice('school_'.length) : clean;
  return (
    NEPAL_CDC_CLASS_1_TO_10_CATALOG.find(
      (item) => item.id === stripped || item.id === clean || `school_${item.id}` === clean
    ) || null
  );
}

function sanitizeKey(raw: string): string {
  return (raw || 'textbook').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80) || 'textbook';
}

function getDefaultEdgeCache(): Cache | null {
  try {
    const storage = (globalThis as unknown as { caches?: CloudflareCacheStorage }).caches;
    return storage?.default ?? null;
  } catch {
    return null;
  }
}

function peekAndBuildPdfStream(
  upstream: Response,
  isPartialRange: boolean
): Promise<{ ok: true; stream: ReadableStream<Uint8Array> } | { ok: false; error: string }> {
  const body = upstream.body;
  if (!body) {
    return Promise.resolve({ ok: false, error: 'Upstream returned an empty PDF stream.' });
  }
  const reader = body.getReader();
  return reader.read().then(({ done, value }) => {
    if (done || !value || value.byteLength === 0) {
      return { ok: false, error: 'Official PDF server returned an empty response.' };
    }

    const headText = new TextDecoder('utf-8', { fatal: false })
      .decode(value.subarray(0, Math.min(128, value.byteLength)))
      .trimStart()
      .toLowerCase();
    if (
      headText.startsWith('<!doctype') ||
      headText.startsWith('<html') ||
      headText.startsWith('<head') ||
      headText.startsWith('<body')
    ) {
      void reader.cancel().catch(() => {});
      return { ok: false, error: 'Upstream textbook URL returned HTML instead of a PDF.' };
    }

    if (!isPartialRange) {
      const limit = Math.min(16, value.byteLength - 4);
      let hasPdfHeader = false;
      for (let i = 0; i <= limit; i++) {
        if (
          value[i] === 0x25 &&
          value[i + 1] === 0x50 &&
          value[i + 2] === 0x44 &&
          value[i + 3] === 0x46
        ) {
          hasPdfHeader = true;
          break;
        }
      }
      if (!hasPdfHeader && value.byteLength >= 4) {
        void reader.cancel().catch(() => {});
        return { ok: false, error: 'Downloaded file was not a valid PDF document.' };
      }
    }

    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(value);
      },
      async pull(controller) {
        const next = await reader.read();
        if (next.done) {
          controller.close();
          return;
        }
        controller.enqueue(next.value);
      },
      cancel(reason) {
        return reader.cancel(reason);
      },
    });

    return { ok: true, stream };
  });
}

async function handleCdcDownloadOrStream(
  request: Request,
  ctx: WorkerExecutionContext,
  overrideBookId?: string
): Promise<Response> {
  const reqUrl = new URL(request.url);
  let bookId = (overrideBookId || reqUrl.searchParams.get('bookId') || '').trim();
  let pdfUrl = (reqUrl.searchParams.get('pdfUrl') || '').trim();
  let fileName = (reqUrl.searchParams.get('fileName') || '').trim();

  if (request.method === 'POST') {
    try {
      const body = (await request.json()) as {
        bookId?: unknown;
        pdfUrl?: unknown;
        fileName?: unknown;
      };
      if (typeof body.bookId === 'string' && body.bookId.trim()) bookId = body.bookId.trim();
      if (typeof body.pdfUrl === 'string' && body.pdfUrl.trim()) pdfUrl = body.pdfUrl.trim();
      if (typeof body.fileName === 'string' && body.fileName.trim()) fileName = body.fileName.trim();
    } catch {
      return jsonResponse({ error: 'Invalid JSON request payload.' }, 400);
    }
  }

  const catalogMatch = findCatalogBookById(bookId);
  const resolvedPdfUrl = pdfUrl || catalogMatch?.pdfUrl || '';
  const resolvedFileName = fileName || catalogMatch?.fileName || 'textbook.pdf';
  const safeKey = sanitizeKey(bookId || catalogMatch?.id || resolvedFileName);

  if (!resolvedPdfUrl || !isAllowedOfficialCdcPdfUrl(resolvedPdfUrl)) {
    return jsonResponse(
      { error: 'Only official Nepal CDC / E-Pustakalaya PDF URLs are allowed.' },
      400
    );
  }

  const rangeHeader = request.headers.get('Range');
  const isHead = request.method === 'HEAD';
  const edgeCache = getDefaultEdgeCache();
  const cacheKeyUrl = new URL(`/__cdc_cache/${encodeURIComponent(safeKey)}.pdf`, reqUrl.origin);
  cacheKeyUrl.searchParams.set('u', resolvedPdfUrl);
  const cacheKey = new Request(cacheKeyUrl.toString(), { method: 'GET' });

  // Serve from Cloudflare Edge Cache when no partial Range header is requested
  if (edgeCache && !rangeHeader && !isHead) {
    try {
      const cached = await edgeCache.match(cacheKey);
      if (cached && cached.ok && !isHtmlContentType(cached.headers.get('Content-Type'))) {
        const headers = new Headers(cached.headers);
        Object.entries(CORS_HEADERS).forEach(([k, v]) => headers.set(k, v));
        headers.set('X-CDC-Cache', 'HIT');
        headers.set('Content-Disposition', `inline; filename="${safeKey}.pdf"`);
        return new Response(cached.body, {
          status: 200,
          headers,
        });
      }
    } catch {
      // Cache read failure is non-fatal
    }
  }

  let upstream: Response | null = null;
  let lastErrMsg = 'Official textbook server could not be reached. Please retry.';

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const headers: Record<string, string> = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) MY-SMART-SCHOOL/1.0',
        Accept: 'application/pdf,*/*;q=0.8',
      };
      if (rangeHeader) {
        headers.Range = rangeHeader;
      }

      const resp = await fetch(resolvedPdfUrl, {
        method: isHead ? 'HEAD' : 'GET',
        redirect: 'follow',
        headers,
      });

      if (resp.ok) {
        upstream = resp;
        break;
      }
      lastErrMsg = `Official textbook server returned HTTP ${resp.status}.`;
      if (resp.status < 500) break;
    } catch (err) {
      lastErrMsg = err instanceof Error ? err.message : lastErrMsg;
    }
    if (attempt === 0) {
      await new Promise((r) => setTimeout(r, 400));
    }
  }

  if (!upstream) {
    return jsonResponse({ error: lastErrMsg }, 502);
  }

  if (isHtmlContentType(upstream.headers.get('Content-Type'))) {
    return jsonResponse(
      { error: 'Official textbook URL returned an HTML webpage instead of a PDF file.' },
      502
    );
  }

  const contentLenHeader = upstream.headers.get('Content-Length');
  const contentRangeHeader = upstream.headers.get('Content-Range');
  const acceptRangesHeader = upstream.headers.get('Accept-Ranges') || 'bytes';
  const contentLenNum = Number(contentLenHeader || 0);
  if (contentLenNum > 85 * 1024 * 1024) {
    return jsonResponse({ error: 'Textbook PDF exceeds 85 MB safety limit.' }, 413);
  }

  const outHeaders = new Headers({
    'Content-Type': 'application/pdf',
    'Accept-Ranges': acceptRangesHeader,
    'Cache-Control': 'public, max-age=86400',
    'X-CDC-Cache': 'MISS',
    'Content-Disposition': `inline; filename="${safeKey}.pdf"`,
    ...CORS_HEADERS,
  });
  if (contentLenHeader) {
    outHeaders.set('Content-Length', contentLenHeader);
    outHeaders.set('X-CDC-Size', contentLenHeader);
  }
  if (contentRangeHeader) {
    outHeaders.set('Content-Range', contentRangeHeader);
  }

  if (isHead) {
    return new Response(null, {
      status: upstream.status === 206 ? 206 : 200,
      headers: outHeaders,
    });
  }

  const isPartialRange = Boolean(rangeHeader) || upstream.status === 206;
  const verified = await peekAndBuildPdfStream(upstream, isPartialRange);
  if (!verified.ok) {
    return jsonResponse({ error: verified.error }, 502);
  }

  const response = new Response(verified.stream, {
    status: upstream.status === 206 ? 206 : 200,
    headers: outHeaders,
  });

  if (edgeCache && !isPartialRange && response.status === 200) {
    try {
      ctx.waitUntil(edgeCache.put(cacheKey, response.clone()).catch(() => {}));
    } catch {
      // Ignore cache write limits for oversized files
    }
  }

  return response;
}

async function handleCdcSearch(request: Request): Promise<Response> {
  try {
    const reqUrl = new URL(request.url);
    const rawQ = (reqUrl.searchParams.get('q') || '').trim().slice(0, 120);
    if (!rawQ) {
      return jsonResponse({ results: [] });
    }

    const searchUrl = `https://pustakalaya.org/en/search/?q=${encodeURIComponent(rawQ)}`;
    const searchResp = await fetch(searchUrl, {
      headers: { 'User-Agent': 'MY-SMART-SCHOOL/1.0' },
    });
    if (!searchResp.ok) {
      return jsonResponse({ error: `Official library returned HTTP ${searchResp.status}` }, 502);
    }

    const html = await searchResp.text();
    const docMatches = Array.from(
      new Map(
        [...html.matchAll(/href="(\/documents\/detail\/([a-f0-9-]+)\/)"[^>]*>([\s\S]*?)<\/a>/gi)]
          .map(
            (m) =>
              [
                m[2],
                m[3].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
              ] as [string, string]
          )
          .filter(([, title]) => title.length > 3 && title !== 'Read')
      ).entries()
    ).slice(0, 8);

    const resolved = await Promise.all(
      docMatches.map(async ([docId, title]) => {
        try {
          const detailResp = await fetch(`https://pustakalaya.org/documents/detail/${docId}/`, {
            headers: { 'User-Agent': 'MY-SMART-SCHOOL/1.0' },
          });
          if (!detailResp.ok) return null;
          const detailHtml = await detailResp.text();
          const pdfRel = detailHtml.match(/\/media\/uploads\/documents\/[^"'<> ]+\.pdf/i)?.[0];
          if (!pdfRel) return null;
          const pdfUrl = `https://pustakalaya.org${encodeURI(decodeURI(pdfRel))}`;
          if (!isAllowedOfficialCdcPdfUrl(pdfUrl)) return null;
          const fileName = decodeURIComponent(pdfRel.split('/').pop() || `${docId}.pdf`).replace(
            /[^a-zA-Z0-9._-]/g,
            '_'
          );
          return {
            id: `epustak_${docId.slice(0, 12)}`,
            title,
            pdfUrl,
            fileName: fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`,
            sourceLabel: 'Official E-Pustakalaya (Nepal CDC)',
          };
        } catch {
          return null;
        }
      })
    );

    return jsonResponse({ results: resolved.filter(Boolean) });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Official library search failed.' },
      502
    );
  }
}

const GEMINI_INTERACTIONS_V1BETA_URL =
  'https://generativelanguage.googleapis.com/v1beta/interactions';
const ALLOWED_AI_LANGS = new Set(['en', 'ne', 'both']);
const ALLOWED_TTS_VOICES = new Set(['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr']);
const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/webm;codecs=opus',
  'audio/ogg',
  'audio/ogg;codecs=opus',
  'audio/mp4',
  'audio/aac',
  'audio/m4a',
  'audio/x-m4a',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/flac',
]);

const EDGE_AI_RATE_WINDOW_MS = 60_000;
const EDGE_AI_RATE_MAX = 36;
const EDGE_TTS_RATE_MAX = 180;
const edgeAiRateBuckets = new Map<string, number[]>();
const edgeTtsRateBuckets = new Map<string, number[]>();
const edgeTtsCache = new Map<string, string>();
const EDGE_TTS_CACHE_MAX = 60;

function getEdgeGeminiKey(env: WorkerEnv): string {
  const primary = typeof env.GEMINI_API_KEY === 'string' ? env.GEMINI_API_KEY.trim() : '';
  if (primary) return primary;
  return typeof env.GOOGLE_API_KEY === 'string' ? env.GOOGLE_API_KEY.trim() : '';
}

function checkEdgeRateLimit(
  buckets: Map<string, number[]>,
  maxRequests: number,
  request: Request
): { allowed: boolean; retryAfterSec: number } {
  const ip = (request.headers.get('CF-Connecting-IP') || 'edge').slice(0, 64);
  const now = Date.now();
  const prev = buckets.get(ip) || [];
  const recent = prev.filter((ts) => now - ts < EDGE_AI_RATE_WINDOW_MS);
  if (recent.length >= maxRequests) {
    buckets.set(ip, recent);
    const oldest = recent[0] || now;
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((EDGE_AI_RATE_WINDOW_MS - (now - oldest)) / 1000)),
    };
  }
  recent.push(now);
  buckets.set(ip, recent);
  if (buckets.size > 500) {
    const firstKey = buckets.keys().next().value;
    if (firstKey) buckets.delete(firstKey);
  }
  return { allowed: true, retryAfterSec: 0 };
}

function normalizeEdgeAudioMime(mime: unknown): string {
  if (typeof mime !== 'string') return 'audio/webm';
  const lowered = mime.trim().toLowerCase();
  const cleaned = lowered.split(';')[0].trim();
  if (cleaned === 'audio/x-wav') return 'audio/wav';
  if (cleaned === 'audio/m4a' || cleaned === 'audio/x-m4a') return 'audio/mp4';
  if (ALLOWED_AUDIO_MIMES.has(lowered) || ALLOWED_AUDIO_MIMES.has(cleaned)) {
    return cleaned;
  }
  return 'audio/webm';
}

function safeEdgeAiError(err: unknown): string {
  const msg = err instanceof Error ? err.message || '' : '';
  if (/API_KEY_INVALID|PERMISSION_DENIED/i.test(msg)) {
    return 'Google Gemini service key is missing or invalid on the server.';
  }
  if (/RESOURCE_EXHAUSTED|\b429\b|quota|rate limit/i.test(msg)) {
    return 'Voice & study service usage limit reached temporarily. Please try again in a moment.';
  }
  if (/abort|timed out|timeout/i.test(msg)) {
    return 'Connection timed out. Please check your internet and try again.';
  }
  return 'Study request failed.';
}

interface InteractionContentPart {
  type?: string;
  text?: string;
  data?: string;
  mime_type?: string;
}

interface InteractionStep {
  type?: string;
  content?: InteractionContentPart[];
}

interface InteractionRestResponse {
  output_text?: string;
  output_audio?: { data?: string; mime_type?: string };
  steps?: InteractionStep[];
  error?: { message?: string; status?: string; code?: number };
}

function extractInteractionText(data: InteractionRestResponse): string {
  if (typeof data.output_text === 'string' && data.output_text.trim()) {
    return data.output_text;
  }
  const steps = Array.isArray(data.steps) ? data.steps : [];
  for (let i = steps.length - 1; i >= 0; i--) {
    const step = steps[i];
    if (step?.type === 'model_output' && Array.isArray(step.content)) {
      const joined = step.content
        .filter((c) => c?.type === 'text' && typeof c.text === 'string')
        .map((c) => c.text as string)
        .join('');
      if (joined.trim()) return joined;
    }
  }
  return '';
}

function extractInteractionAudio(
  data: InteractionRestResponse
): { data: string; mime_type?: string } | null {
  if (data.output_audio?.data) {
    return { data: data.output_audio.data, mime_type: data.output_audio.mime_type };
  }
  const steps = Array.isArray(data.steps) ? data.steps : [];
  for (let i = steps.length - 1; i >= 0; i--) {
    const step = steps[i];
    if (step?.type === 'model_output' && Array.isArray(step.content)) {
      for (let j = step.content.length - 1; j >= 0; j--) {
        const part = step.content[j];
        if (part?.type === 'audio' && typeof part.data === 'string' && part.data.length > 0) {
          return { data: part.data, mime_type: part.mime_type };
        }
      }
    }
  }
  return null;
}

function bytesToBase64Edge(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function wrapEdgePcmAsWavIfNeeded(b64: string, mime?: string): string {
  const binary = atob(b64);
  const len = binary.length;
  const pcm = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    pcm[i] = binary.charCodeAt(i);
  }
  const hasRiff =
    pcm.byteLength >= 12 &&
    pcm[0] === 0x52 &&
    pcm[1] === 0x49 &&
    pcm[2] === 0x46 &&
    pcm[3] === 0x46;
  if (hasRiff || (mime && mime.includes('wav') && pcm.byteLength >= 44)) {
    return b64;
  }
  // Wrap headerless 24kHz mono 16-bit LE PCM in a valid 44-byte RIFF/WAVE header
  const sampleRate = 24000;
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const out = new Uint8Array(44 + pcm.byteLength);
  const view = new DataView(out.buffer);
  out.set([0x52, 0x49, 0x46, 0x46], 0); // RIFF
  view.setUint32(4, 36 + pcm.byteLength, true);
  out.set([0x57, 0x41, 0x56, 0x45], 8); // WAVE
  out.set([0x66, 0x6d, 0x74, 0x20], 12); // fmt 
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  out.set([0x64, 0x61, 0x74, 0x61], 36); // data
  view.setUint32(40, pcm.byteLength, true);
  out.set(pcm, 44);
  return bytesToBase64Edge(out);
}

async function callGeminiInteractions(
  apiKey: string,
  payload: Record<string, unknown>,
  timeoutMs: number
): Promise<InteractionRestResponse> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(GEMINI_INTERACTIONS_V1BETA_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
        'User-Agent': 'aistudio-build',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const text = await resp.text();
    let parsed: InteractionRestResponse = {};
    try {
      parsed = JSON.parse(text) as InteractionRestResponse;
    } catch {
      parsed = {};
    }
    if (!resp.ok) {
      const errMsg = parsed.error?.message || `Gemini HTTP ${resp.status}`;
      throw new Error(`${resp.status} ${parsed.error?.status || ''} ${errMsg}`.trim());
    }
    return parsed;
  } finally {
    clearTimeout(timer);
  }
}

function stripEdgeJsonFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
  }
  return trimmed;
}

async function generateEdgeJsonWithFallback(params: {
  apiKey: string;
  input: string;
  systemInstruction: string;
  schema: Record<string, unknown>;
  timeoutMs?: number;
  preferFast?: boolean;
}): Promise<string> {
  const attempts: Array<{ model: string; thinking_level: 'low' | 'minimal'; timeoutMs: number }> =
    params.preferFast
      ? [
          { model: 'gemini-3.5-flash-lite', thinking_level: 'minimal', timeoutMs: params.timeoutMs ?? 9_000 },
          { model: 'gemini-helium', thinking_level: 'minimal', timeoutMs: params.timeoutMs ?? 10_000 },
        ]
      : [
          { model: 'gemini-4-hydrogen', thinking_level: 'low', timeoutMs: params.timeoutMs ?? 18_000 },
          { model: 'gemini-3.5-flash-lite', thinking_level: 'minimal', timeoutMs: params.timeoutMs ?? 18_000 },
        ];
  let lastErr: unknown;
  for (let i = 0; i < attempts.length; i++) {
    const attempt = attempts[i];
    try {
      const res = await callGeminiInteractions(
        params.apiKey,
        {
          model: attempt.model,
          input: params.input,
          system_instruction: params.systemInstruction,
          generation_config: { thinking_level: attempt.thinking_level },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: params.schema,
          },
          store: false,
        },
        attempt.timeoutMs
      );
      const out = extractInteractionText(res).trim();
      if (out) return stripEdgeJsonFences(out);
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : '';
      const isTransient = /\b(503|429)\b|UNAVAILABLE|RESOURCE_EXHAUSTED|abort|timeout/i.test(msg);
      if (!isTransient && i === attempts.length - 1) throw err;
    }
  }
  throw lastErr ?? new Error('Online study generation unavailable.');
}

async function handleEdgeAiTranscribe(request: Request, env: WorkerEnv): Promise<Response> {
  try {
    const limit = checkEdgeRateLimit(edgeAiRateBuckets, EDGE_AI_RATE_MAX, request);
    if (!limit.allowed) {
      return jsonResponse(
        { error: `Voice limit reached temporarily. Retry in ${limit.retryAfterSec}s.` },
        429
      );
    }
    const apiKey = getEdgeGeminiKey(env);
    if (!apiKey) {
      return jsonResponse(
        { error: 'Online voice recognition service is not configured on Cloudflare (GEMINI_API_KEY secret missing).' },
        503
      );
    }

    let body: { audioBase64?: unknown; mimeType?: unknown; language?: unknown };
    try {
      body = (await request.json()) as {
        audioBase64?: unknown;
        mimeType?: unknown;
        language?: unknown;
      };
    } catch {
      return jsonResponse({ error: 'Invalid JSON request payload.' }, 400);
    }

    const audioBase64 = typeof body.audioBase64 === 'string' ? body.audioBase64.trim() : '';
    if (!audioBase64 || audioBase64.length < 32 || audioBase64.length > 12_000_000) {
      return jsonResponse({ error: 'Valid recorded audio is required.' }, 400);
    }

    const mimeType = normalizeEdgeAudioMime(body.mimeType);
    const rawLang = typeof body.language === 'string' ? body.language.trim().toLowerCase() : 'ne';
    const language = rawLang === 'en' || rawLang === 'ur' || rawLang === 'ar' || rawLang === 'ne' ? rawLang : 'ne';

    const instruction =
      language === 'ne'
        ? 'Transcribe the exact spoken words accurately into Nepali Devanagari script (नेपाली देवनागरी). If the speaker clearly speaks English words or sentences, write them accurately in English. Return ONLY the clean spoken text with proper punctuation, nothing else. If there is only silence or background noise with no speech, return an empty response.'
        : language === 'ur'
          ? 'Transcribe the exact spoken words accurately into Urdu script (اردو) or English if spoken in English. Return ONLY the clean spoken text, nothing else. If there is only silence or background noise, return an empty response.'
          : language === 'ar'
            ? 'Transcribe the exact spoken words accurately into Arabic script (العربية). Return ONLY the clean spoken text, nothing else. If there is only silence or background noise, return an empty response.'
            : 'Transcribe the exact spoken words accurately into clean English (or Nepali Devanagari if the speaker clearly speaks Nepali). Return ONLY the clean spoken text with proper punctuation, nothing else. If there is only silence or background noise with no speech, return an empty response.';

    const attempts: Array<{ model: string; timeoutMs: number; thinkingLevel?: 'minimal' | 'low' }> = [
      { model: 'gemini-3.5-transcribe', timeoutMs: 11_000 },
      { model: 'gemini-4-hydrogen', timeoutMs: 10_000, thinkingLevel: 'low' },
      { model: 'gemini-helium', timeoutMs: 9_000, thinkingLevel: 'minimal' },
    ];

    let transcript = '';
    let usedModel = '';
    let lastErr: unknown;

    for (const attempt of attempts) {
      try {
        const payload: Record<string, unknown> = {
          model: attempt.model,
          input: [
            { type: 'audio', data: audioBase64, mime_type: mimeType },
            { type: 'text', text: instruction },
          ],
          store: false,
        };
        if (attempt.thinkingLevel) {
          payload.generation_config = { thinking_level: attempt.thinkingLevel };
        }
        const res = await callGeminiInteractions(apiKey, payload, attempt.timeoutMs);
        const rawOut = extractInteractionText(res)
          .replace(/^\s*["'“”]+|["'“”]+\s*$/g, '')
          .replace(/^\[?(?:silence|no speech|inaudible|background noise|music|applause)\]?\.?$/gi, '')
          .trim();

        if (/^\[[^\]]{1,40}\]$/.test(rawOut) || /^\([^)]{1,40}\)$/.test(rawOut)) {
          transcript = '';
          usedModel = attempt.model;
          break;
        }
        if (rawOut) {
          transcript = rawOut;
          usedModel = attempt.model;
          break;
        }
      } catch (err) {
        lastErr = err;
      }
    }

    if (!usedModel && lastErr) {
      const msg = lastErr instanceof Error ? lastErr.message : '';
      const status = /RESOURCE_EXHAUSTED|\b429\b/i.test(msg) ? 429 : 500;
      return jsonResponse({ error: safeEdgeAiError(lastErr) }, status);
    }

    return jsonResponse({
      transcript,
      language,
      provider: 'google-gemini',
      model: usedModel || 'gemini-3.5-transcribe',
    });
  } catch (err) {
    return jsonResponse({ error: safeEdgeAiError(err) }, 500);
  }
}

async function buildEdgeTtsCacheRequest(
  bcp47Language: string,
  voiceName: string,
  cleanText: string
): Promise<Request> {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(`${bcp47Language}::${voiceName}::${cleanText}`)
  );
  const hex = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return new Request(`https://tts-cache.mysmartschool.internal/v1/${bcp47Language}/${voiceName}/${hex}`);
}

async function handleEdgeAiTts(
  request: Request,
  env: WorkerEnv,
  ctx?: WorkerExecutionContext
): Promise<Response> {
  try {
    const apiKey = getEdgeGeminiKey(env);
    if (!apiKey) {
      return jsonResponse(
        {
          error: 'Google Online Voice service is not configured on Cloudflare (GEMINI_API_KEY secret missing).',
          code: 'TTS_NOT_CONFIGURED',
        },
        503
      );
    }

    let body: { text?: unknown; language?: unknown; voiceName?: unknown; speechStyle?: unknown };
    try {
      body = (await request.json()) as {
        text?: unknown;
        language?: unknown;
        voiceName?: unknown;
        speechStyle?: unknown;
      };
    } catch {
      return jsonResponse({ error: 'Invalid JSON request payload.' }, 400);
    }

    const rawText = typeof body.text === 'string' ? body.text.trim() : '';
    if (!rawText) {
      return jsonResponse({ error: 'Text is required for speech.', code: 'TEXT_REQUIRED' }, 400);
    }

    const language =
      body.language === 'ne' || body.language === 'ur' || body.language === 'ar'
        ? body.language
        : 'en';
    const speechStyle =
      body.speechStyle === 'spoken_arabic_local' ? 'spoken_arabic_local' : 'default';
    const cleanText = rawText
      .replace(/[#*_`~<>|\\]/g, ' ')
      .replace(/https?:\/\/\S+/g, ' ')
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u2022\u25AA\u25CF\u25CB\u25A0]/gu, ' ')
      .replace(/[-–—_=]{2,}/g, ', ')
      .replace(/\.{3,}/g, '. ')
      .replace(/।\s*/g, '। ')
      .replace(/\(\s*\)/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 1600);

    if (!cleanText) {
      return jsonResponse({ error: 'Speakable text is required.', code: 'TEXT_REQUIRED' }, 400);
    }

    const voiceName =
      typeof body.voiceName === 'string' && ALLOWED_TTS_VOICES.has(body.voiceName)
        ? body.voiceName
        : 'Kore';
    const bcp47Language =
      language === 'ne'
        ? 'ne-NP'
        : language === 'ur'
          ? 'ur-PK'
          : language === 'ar'
            ? 'ar-SA'
            : 'en-US';

    // Keep fast low-latency lite model first ONLY for spoken_arabic_local counting.
    // Restore flagship expressive gemini-3.8-flash-tts first for Nepali Quran translation & narration!
    const ttsModels =
      speechStyle === 'spoken_arabic_local'
        ? (['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts'] as const)
        : (['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts'] as const);
    const primaryModel = ttsModels[0];

    const cacheKeyText =
      speechStyle === 'default'
        ? `${primaryModel}::${cleanText}`
        : `${primaryModel}::${speechStyle}::${cleanText}`;
    const cacheKey = `${bcp47Language}::${voiceName}::${cacheKeyText}`;
    const cachedAudio = edgeTtsCache.get(cacheKey);
    if (cachedAudio) {
      edgeTtsCache.delete(cacheKey);
      edgeTtsCache.set(cacheKey, cachedAudio);
      return jsonResponse({
        audioBase64: cachedAudio,
        mimeType: 'audio/wav',
        language,
        bcp47Language,
        provider: 'google-gemini',
        model: primaryModel,
        voiceName,
        cached: true,
      });
    }

    // Persistent Cloudflare Edge Cache check (zero Gemini quota cost on repeated phrases/numbers)
    const edgeCache = getDefaultEdgeCache();
    let edgeCacheReq: Request | null = null;
    if (edgeCache) {
      try {
        edgeCacheReq = await buildEdgeTtsCacheRequest(bcp47Language, voiceName, cacheKeyText);
        const edgeHit = await edgeCache.match(edgeCacheReq);
        if (edgeHit) {
          const hitText = await edgeHit.text();
          return new Response(hitText, {
            status: 200,
            headers: {
              'Content-Type': 'application/json; charset=utf-8',
              'X-TTS-Cache': 'HIT',
              ...CORS_HEADERS,
            },
          });
        }
      } catch {
        edgeCacheReq = null;
      }
    }

    const limit = checkEdgeRateLimit(edgeTtsRateBuckets, EDGE_TTS_RATE_MAX, request);
    if (!limit.allowed) {
      return jsonResponse(
        { error: `Voice limit reached temporarily. Retry in ${limit.retryAfterSec}s.` },
        429
      );
    }

    const style =
      speechStyle === 'spoken_arabic_local' && language === 'ar'
        ? 'Natural everyday spoken Arabic by a real warm human speaker in relaxed daily conversation (casual local Gulf/everyday Arabic accent, e.g. wahad, itnen, talata, arba, khamsa). NOT robotic, NOT stiff formal newsreader, NOT slow Quran recitation. Count briskly, smoothly, and steadily at a quick natural human pace with only a very short crisp beat at each ۔ mark, then stop immediately.'
        : language === 'ne'
          ? 'Studio-clean, razor-sharp, natural native Nepali speaker (शुद्ध नेपाली भाषा, no Hindi accent). Speak clearly with distinct consonants and vowels, calm warm teacher tone, clean silence between sentences, zero mumbling, steady natural pace, and a crisp pause at each । mark.'
          : language === 'ur'
            ? 'Studio-clean, crystal-clear native Urdu speaker with a warm, respectful teacher tone, crisp Urdu articulation, steady pacing, clean silence between sentences, and a brief clear pause at each ۔ mark.'
            : language === 'ar'
              ? 'Studio-clean, respectful Arabic teacher reciting Arabic letters, words and ayat distinctly with accurate Makhraj, steady pacing, and a brief clear pause at each ۔ mark.'
              : 'Studio-clean, crystal-clear, warm English teacher with crisp enunciation, zero mumbling, steady natural pacing, and clean pauses at punctuation.';

    let base64Audio: string | null = null;
    let usedModel: string = primaryModel;
    let lastErr: unknown;

    for (const ttsModel of ttsModels) {
      try {
        const res = await callGeminiInteractions(
          apiKey,
          {
            model: ttsModel,
            input: [
              {
                type: 'text',
                text: cleanText,
                annotations: [{ type: 'speech_metadata', style }],
              },
            ],
            response_format: { type: 'audio' },
            generation_config: {
              speech_config: [{ language: bcp47Language, voice: voiceName }],
            },
            store: false,
          },
          ttsModel === 'gemini-3.8-flash-tts' ? 14_000 : 10_000
        );
        const audio = extractInteractionAudio(res);
        if (audio?.data) {
          base64Audio = wrapEdgePcmAsWavIfNeeded(audio.data, audio.mime_type);
          usedModel = ttsModel;
          break;
        }
      } catch (err) {
        lastErr = err;
        const errMsg = err instanceof Error ? err.message : '';
        if (/RESOURCE_EXHAUSTED|\b429\b/i.test(errMsg)) {
          break;
        }
      }
    }

    if (!base64Audio) {
      if (lastErr) {
        const msg = lastErr instanceof Error ? lastErr.message : '';
        const status = /RESOURCE_EXHAUSTED|\b429\b/i.test(msg) ? 429 : 500;
        return jsonResponse({ error: safeEdgeAiError(lastErr) }, status);
      }
      return jsonResponse({ error: 'No audio returned by online speech model.' }, 502);
    }

    if (edgeTtsCache.size >= EDGE_TTS_CACHE_MAX) {
      const oldestKey = edgeTtsCache.keys().next().value;
      if (oldestKey) edgeTtsCache.delete(oldestKey);
    }
    edgeTtsCache.set(cacheKey, base64Audio);

    const payloadJson = JSON.stringify({
      audioBase64: base64Audio,
      mimeType: 'audio/wav',
      language,
      bcp47Language,
      provider: 'google-gemini',
      model: usedModel,
      voiceName,
    });

    if (edgeCache && edgeCacheReq) {
      const cacheable = new Response(payloadJson, {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'public, max-age=604800',
        },
      });
      if (ctx) {
        ctx.waitUntil(edgeCache.put(edgeCacheReq, cacheable).catch(() => {}));
      } else {
        void edgeCache.put(edgeCacheReq, cacheable).catch(() => {});
      }
    }

    return new Response(payloadJson, {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-TTS-Cache': 'MISS',
        ...CORS_HEADERS,
      },
    });
  } catch (err) {
    return jsonResponse({ error: safeEdgeAiError(err) }, 500);
  }
}

async function handleEdgeAiAsk(request: Request, env: WorkerEnv): Promise<Response> {
  try {
    const limit = checkEdgeRateLimit(edgeAiRateBuckets, EDGE_AI_RATE_MAX, request);
    if (!limit.allowed) {
      return jsonResponse(
        { error: `Please pause briefly (${limit.retryAfterSec}s) before asking another question.` },
        429
      );
    }
    const apiKey = getEdgeGeminiKey(env);
    if (!apiKey) {
      return jsonResponse(
        { error: 'Online study service is not configured on Cloudflare (GEMINI_API_KEY secret missing).' },
        503
      );
    }

    let body: {
      question?: unknown;
      language?: unknown;
      classLevel?: unknown;
      mode?: unknown;
      bookTitle?: unknown;
      contextSnippets?: unknown;
    };
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return jsonResponse({ error: 'Invalid JSON request payload.' }, 400);
    }

    const question = typeof body.question === 'string' ? body.question.trim().slice(0, 1200) : '';
    if (!question) {
      return jsonResponse({ error: 'Question is required.' }, 400);
    }

    const language =
      typeof body.language === 'string' && ALLOWED_AI_LANGS.has(body.language)
        ? body.language
        : 'en';
    const classLevel =
      typeof body.classLevel === 'string' && body.classLevel.trim()
        ? body.classLevel.trim().slice(0, 40)
        : 'Grade 1 (कक्षा १)';
    const mode = typeof body.mode === 'string' ? body.mode.trim().slice(0, 40) : 'answer';
    const bookTitle = typeof body.bookTitle === 'string' ? body.bookTitle.trim().slice(0, 160) : '';

    const snippetsRaw = Array.isArray(body.contextSnippets) ? body.contextSnippets : [];
    const sanitizedSnippets = snippetsRaw
      .slice(0, 6)
      .map((item) => {
        if (!item || typeof item !== 'object') return null;
        const s = item as Record<string, unknown>;
        const page = typeof s.pageNumber === 'number' ? Math.max(1, Math.floor(s.pageNumber)) : 1;
        const bTitle = typeof s.bookTitle === 'string' ? s.bookTitle.slice(0, 120) : bookTitle;
        const chTitle = typeof s.chapterTitle === 'string' ? s.chapterTitle.slice(0, 120) : '';
        const text = typeof s.text === 'string' ? s.text.slice(0, 900) : '';
        if (!text.trim()) return null;
        return `[Book: ${bTitle || 'Textbook'} | Chapter: ${chTitle || 'Page ' + page} | Page ${page}]\n${text}`;
      })
      .filter((x): x is string => Boolean(x));

    const langRule =
      language === 'ne'
        ? 'Respond strictly in very simple, warm, child-friendly Nepali (सरल नेपाली देवनागरी लिपि) suitable for a Nepal Grade 1 school child. Never use Hindi words where standard Nepali words exist.'
        : language === 'both'
          ? 'Provide the answer in very simple child-friendly English followed by warm, simple Nepali (सरल नेपाली).'
          : 'Respond strictly in simple, child-friendly English (with easy Nepali pronunciation tips when teaching words).';

    const systemInstruction = [
      `You are a kind, encouraging primary school teacher for a ${classLevel} student following the Government of Nepal Curriculum Development Centre (CDC) syllabus in MY SMART SCHOOL.`,
      'Always follow the Nepal CDC Grade 1 syllabus (never default to CBSE/ICSE/Common Core).',
      langRule,
      'Core Nepal CDC Grade 1 Teaching Rules:',
      '1) Explain lessons simply using familiar Nepali examples (स्याउ, पेन्सिल, लालीगुराँस, गाई, डाँफे, नेपाली रूपैयाँ रू).',
      '2) When teaching English words, give easy pronunciation guidance and keep grammar age-appropriate.',
      '3) When teaching Mathematics, explain clearly step by step with counting objects.',
      '4) NEVER scold the child—always encourage gently (e.g., "स्याबास!", "धेरै राम्रो प्रयास!").',
      '5) When asking the child to practice or check understanding, ask ONLY ONE short question at a time, and give a helpful HINT before giving away the answer if the mode is "hint_quiz" or practice.',
      '6) If the child seems stuck or asks to repeat, gently repeat the concept in simpler words and recommend a short revision.',
      '7) Grounding rule: If official textbook excerpts are provided and answer the question, use them strictly, cite the exact textbook/page, and set foundInTextbook=true. NEVER invent official CDC textbook chapter numbers or claim supplementary AI examples are official CDC textbook pages.',
      '8) If no matching textbook excerpt is provided, set foundInTextbook=false and give a clear, accurate, child-friendly explanation in textbookAnswer, plus a warm hint, pronunciation/example tip, or 1 gentle follow-up practice question in additionalExplanation.',
    ].join(' ');

    const promptParts = [
      `Study Mode: ${mode}`,
      bookTitle ? `Selected Official Textbook: ${bookTitle}` : '',
      sanitizedSnippets.length > 0
        ? `Official Textbook / Lesson Excerpts (Ground Truth):\n${sanitizedSnippets.join('\n\n')}`
        : 'No matching textbook excerpts were provided; answer accurately as a helpful Nepal CDC teacher without inventing fake CDC chapter numbers.',
      `Student Question: ${question}`,
    ].filter(Boolean);

    const rawJson = await generateEdgeJsonWithFallback({
      apiKey,
      input: promptParts.join('\n\n'),
      systemInstruction,
      schema: {
        type: 'object',
        properties: {
          textbookAnswer: {
            type: 'string',
            description: 'Complete, accurate, student-friendly answer in the requested language.',
          },
          additionalExplanation: {
            type: 'string',
            description: 'Helpful simple example, memory tip, or short bilingual summary.',
          },
          foundInTextbook: {
            type: 'boolean',
            description: 'True if the provided textbook excerpts directly contained the answer.',
          },
        },
        required: ['textbookAnswer', 'additionalExplanation', 'foundInTextbook'],
      },
    });

    const parsed = JSON.parse(rawJson) as {
      textbookAnswer?: string;
      additionalExplanation?: string;
      foundInTextbook?: boolean;
    };

    return jsonResponse({
      textbookAnswer: parsed.textbookAnswer || 'No answer generated.',
      additionalExplanation: parsed.additionalExplanation || '',
      foundInTextbook: Boolean(parsed.foundInTextbook),
      source: 'online_ai',
    });
  } catch (err) {
    return jsonResponse({ error: safeEdgeAiError(err) }, 500);
  }
}

async function handleEdgeAiTranslate(request: Request, env: WorkerEnv): Promise<Response> {
  try {
    const apiKey = getEdgeGeminiKey(env);
    if (!apiKey) {
      return jsonResponse(
        { error: 'Online translation service is not configured on Cloudflare (GEMINI_API_KEY secret missing).' },
        503
      );
    }

    let body: { text?: unknown; from?: unknown; to?: unknown };
    try {
      body = (await request.json()) as { text?: unknown; from?: unknown; to?: unknown };
    } catch {
      return jsonResponse({ error: 'Invalid JSON request payload.' }, 400);
    }

    const text = typeof body.text === 'string' ? body.text.trim().slice(0, 3000) : '';
    if (!text) {
      return jsonResponse({ error: 'Text to translate is required.' }, 400);
    }

    const from = body.from === 'ne' ? 'ne' : 'en';
    const to = body.to === 'en' ? 'en' : 'ne';
    const directionText =
      from === 'en' && to === 'ne'
        ? 'Translate from English into natural, accurate Nepali (नेपाली देवनागरी लिपि). Never use Hindi words where standard Nepali words exist.'
        : 'Translate from Nepali (नेपाली) into natural, accurate English.';

    const rawJson = await generateEdgeJsonWithFallback({
      apiKey,
      input: `Translate the following text:\n\n${text}`,
      systemInstruction: `You are an expert English-Nepali bilingual school translator. ${directionText} Provide accurate translation, easy Roman pronunciation (for Nepali output) or pronunciation guide (for English output), and 1 short school-friendly example sentence.`,
      schema: {
        type: 'object',
        properties: {
          translatedText: {
            type: 'string',
            description: 'The clean translated text in the target language.',
          },
          pronunciation: {
            type: 'string',
            description: 'Simple phonetic/Roman pronunciation.',
          },
          exampleSentence: {
            type: 'string',
            description: 'One short example sentence using the translated meaning.',
          },
        },
        required: ['translatedText', 'pronunciation', 'exampleSentence'],
      },
    });

    const parsed = JSON.parse(rawJson) as {
      translatedText?: string;
      pronunciation?: string;
      exampleSentence?: string;
    };

    return jsonResponse({
      translatedText: parsed.translatedText || '',
      pronunciation: parsed.pronunciation || '',
      exampleSentence: parsed.exampleSentence || '',
      from,
      to,
      source: 'online_ai',
    });
  } catch (err) {
    return jsonResponse({ error: safeEdgeAiError(err) }, 500);
  }
}

async function handleEdgeNotebookAsk(request: Request, env: WorkerEnv): Promise<Response> {
  try {
    const limit = checkEdgeRateLimit(edgeAiRateBuckets, EDGE_AI_RATE_MAX, request);
    if (!limit.allowed) {
      return jsonResponse(
        { error: `Please pause briefly (${limit.retryAfterSec}s) before asking another question.` },
        429
      );
    }
    const apiKey = getEdgeGeminiKey(env);
    if (!apiKey) {
      return jsonResponse({ error: 'Online study service is not configured on Cloudflare.' }, 503);
    }

    const body = (await request.json().catch(() => ({}))) as {
      question?: unknown;
      language?: unknown;
      sources?: unknown;
      history?: unknown;
    };

    const question = typeof body.question === 'string' ? body.question.trim().slice(0, 1200) : '';
    if (!question) return jsonResponse({ error: 'Question is required.' }, 400);

    const language =
      body.language === 'ne' || body.language === 'ur' || body.language === 'en' ? body.language : 'ne';

    const sourcesRaw = Array.isArray(body.sources) ? body.sources : [];
    const sanitizedSources = sourcesRaw
      .slice(0, 12)
      .map((item, idx) => {
        if (!item || typeof item !== 'object') return null;
        const s = item as Record<string, unknown>;
        const title = typeof s.title === 'string' ? s.title.trim().slice(0, 140) : `Source ${idx + 1}`;
        const content = typeof s.content === 'string' ? s.content.trim().slice(0, 4500) : '';
        return content ? { index: idx + 1, title, content } : null;
      })
      .filter((x): x is { index: number; title: string; content: string } => x !== null);

    if (sanitizedSources.length === 0) {
      return jsonResponse({ error: 'Please select at least one source with content.' }, 400);
    }

    const historyRaw = Array.isArray(body.history) ? body.history : [];
    const historyBlock = historyRaw
      .slice(-6)
      .map((h) => {
        if (!h || typeof h !== 'object') return '';
        const rec = h as Record<string, unknown>;
        const role = rec.role === 'assistant' ? 'Assistant' : 'User';
        const text = typeof rec.text === 'string' ? rec.text.trim().slice(0, 500) : '';
        return text ? `${role}: ${text}` : '';
      })
      .filter(Boolean)
      .join('\n');

    const langLabel =
      language === 'ne'
        ? 'clear, natural, student-friendly Nepali (Devanagari script)'
        : language === 'ur'
          ? 'clear, natural Urdu'
          : 'clear, simple, student-friendly English';

    const sourceBlock = sanitizedSources
      .map((s) => `[Source ${s.index}] ${s.title}\n${s.content}`)
      .join('\n\n---\n\n');

    const rawJson = await generateEdgeJsonWithFallback({
      apiKey,
      input: [
        `NUMBERED SOURCES:\n${sourceBlock}`,
        historyBlock ? `RECENT CONVERSATION:\n${historyBlock}` : '',
        `STUDENT QUESTION: ${question}`,
      ]
        .filter(Boolean)
        .join('\n\n'),
      systemInstruction: `You are MY SMART SCHOOL's grounded Study Notebook Assistant (like NotebookLM). Respond in ${langLabel}. Answer STRICTLY using facts present in the numbered sources. Cite supporting sources inline using [1], [2]. Return short supporting quotes and 3 follow-up questions.`,
      timeoutMs: 9_000,
      preferFast: true,
      schema: {
        type: 'object',
        properties: {
          answer: { type: 'string' },
          citations: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                sourceIndex: { type: 'integer' },
                quote: { type: 'string' },
              },
              required: ['sourceIndex', 'quote'],
            },
          },
          followUpQuestions: { type: 'array', items: { type: 'string' } },
        },
        required: ['answer', 'citations', 'followUpQuestions'],
      },
    });

    const parsed = JSON.parse(rawJson) as {
      answer?: string;
      citations?: Array<{ sourceIndex?: number; quote?: string }>;
      followUpQuestions?: string[];
    };
    const titleByIndex = new Map(sanitizedSources.map((s) => [s.index, s.title]));
    const safeCitations = (Array.isArray(parsed.citations) ? parsed.citations : [])
      .map((c) => {
        const idx = Math.floor(Number(c.sourceIndex || 1));
        const safeIdx = titleByIndex.has(idx) ? idx : sanitizedSources[0].index;
        return {
          sourceIndex: safeIdx,
          sourceTitle: titleByIndex.get(safeIdx) || `Source ${safeIdx}`,
          quote: typeof c.quote === 'string' ? c.quote.trim().slice(0, 260) : '',
        };
      })
      .filter((c) => c.quote.length > 0)
      .slice(0, 8);

    return jsonResponse({
      ok: true,
      answer: typeof parsed.answer === 'string' ? parsed.answer.trim() : '',
      citations: safeCitations,
      followUpQuestions: (Array.isArray(parsed.followUpQuestions) ? parsed.followUpQuestions : [])
        .filter((q): q is string => typeof q === 'string' && q.trim().length > 0)
        .slice(0, 3),
      source: 'online_ai',
    });
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Notebook request failed.' }, 500);
  }
}

async function handleEdgeNotebookStudio(request: Request, env: WorkerEnv): Promise<Response> {
  try {
    const limit = checkEdgeRateLimit(edgeAiRateBuckets, EDGE_AI_RATE_MAX, request);
    if (!limit.allowed) {
      return jsonResponse(
        { error: `Please pause briefly (${limit.retryAfterSec}s) before generating again.` },
        429
      );
    }
    const apiKey = getEdgeGeminiKey(env);
    if (!apiKey) {
      return jsonResponse({ error: 'Online study service is not configured on Cloudflare.' }, 503);
    }

    const body = (await request.json().catch(() => ({}))) as {
      mode?: unknown;
      language?: unknown;
      sources?: unknown;
    };

    const mode = typeof body.mode === 'string' ? body.mode.trim() : 'summary';
    const allowedModes = new Set(['study_guide', 'summary', 'faq', 'flashcards', 'quiz', 'podcast']);
    if (!allowedModes.has(mode)) return jsonResponse({ error: 'Unsupported studio mode.' }, 400);

    const language =
      body.language === 'ne' || body.language === 'ur' || body.language === 'en' ? body.language : 'ne';

    const sourcesRaw = Array.isArray(body.sources) ? body.sources : [];
    const sanitizedSources = sourcesRaw
      .slice(0, 12)
      .map((item, idx) => {
        if (!item || typeof item !== 'object') return null;
        const s = item as Record<string, unknown>;
        const title = typeof s.title === 'string' ? s.title.trim().slice(0, 140) : `Source ${idx + 1}`;
        const content = typeof s.content === 'string' ? s.content.trim().slice(0, 4000) : '';
        return content ? { index: idx + 1, title, content } : null;
      })
      .filter((x): x is { index: number; title: string; content: string } => x !== null);

    if (sanitizedSources.length === 0) {
      return jsonResponse({ error: 'Please select at least one source first.' }, 400);
    }

    const langLabel =
      language === 'ne'
        ? 'clear, natural Nepali (Devanagari script)'
        : language === 'ur'
          ? 'clear, natural Urdu'
          : 'clear, simple English';

    const sourceBlock = sanitizedSources
      .map((s) => `[Source ${s.index}] ${s.title}\n${s.content}`)
      .join('\n\n---\n\n');

    const systemInstruction = `You are MY SMART SCHOOL Studio Generator (inspired by NotebookLM). Write strictly in ${langLabel} based ONLY on the provided sources.`;

    if (mode === 'summary' || mode === 'study_guide') {
      const rawJson = await generateEdgeJsonWithFallback({
        apiKey,
        input:
          mode === 'study_guide'
            ? `Create a structured exam-ready Study Guide from these sources:\n\n${sourceBlock}`
            : `Create a crisp Executive Summary and key bullet points from these sources:\n\n${sourceBlock}`,
        systemInstruction,
        timeoutMs: 10_000,
        preferFast: true,
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            overview: { type: 'string' },
            keyPoints: { type: 'array', items: { type: 'string' } },
            keyTerms: {
              type: 'array',
              items: {
                type: 'object',
                properties: { term: { type: 'string' }, definition: { type: 'string' } },
                required: ['term', 'definition'],
              },
            },
            examTips: { type: 'array', items: { type: 'string' } },
          },
          required: ['title', 'overview', 'keyPoints', 'keyTerms', 'examTips'],
        },
      });
      return jsonResponse({ ok: true, mode, data: JSON.parse(rawJson), source: 'online_ai' });
    }

    if (mode === 'faq') {
      const rawJson = await generateEdgeJsonWithFallback({
        apiKey,
        input: `Generate 6 helpful Frequently Asked Questions (FAQ) and clear answers grounded strictly in these sources:\n\n${sourceBlock}`,
        systemInstruction,
        timeoutMs: 10_000,
        preferFast: true,
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            items: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  question: { type: 'string' },
                  answer: { type: 'string' },
                  sourceIndex: { type: 'integer' },
                },
                required: ['question', 'answer', 'sourceIndex'],
              },
            },
          },
          required: ['title', 'items'],
        },
      });
      return jsonResponse({ ok: true, mode, data: JSON.parse(rawJson), source: 'online_ai' });
    }

    if (mode === 'flashcards') {
      const rawJson = await generateEdgeJsonWithFallback({
        apiKey,
        input: `Generate 8 crisp study flashcards strictly from these sources:\n\n${sourceBlock}`,
        systemInstruction,
        timeoutMs: 10_000,
        preferFast: true,
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            cards: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  front: { type: 'string' },
                  back: { type: 'string' },
                  sourceIndex: { type: 'integer' },
                },
                required: ['front', 'back', 'sourceIndex'],
              },
            },
          },
          required: ['title', 'cards'],
        },
      });
      return jsonResponse({ ok: true, mode, data: JSON.parse(rawJson), source: 'online_ai' });
    }

    if (mode === 'quiz') {
      const rawJson = await generateEdgeJsonWithFallback({
        apiKey,
        input: `Generate 5 multiple-choice quiz questions with exactly 4 options each, 0-based correctIndex, and explanation strictly from these sources:\n\n${sourceBlock}`,
        systemInstruction,
        timeoutMs: 10_000,
        preferFast: true,
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            questions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  question: { type: 'string' },
                  options: { type: 'array', items: { type: 'string' } },
                  correctIndex: { type: 'integer' },
                  explanation: { type: 'string' },
                  sourceIndex: { type: 'integer' },
                },
                required: ['question', 'options', 'correctIndex', 'explanation', 'sourceIndex'],
              },
            },
          },
          required: ['title', 'questions'],
        },
      });
      return jsonResponse({ ok: true, mode, data: JSON.parse(rawJson), source: 'online_ai' });
    }

    const speakerAName = language === 'ne' ? 'सीता दिदी (शिक्षक)' : language === 'ur' ? 'استانی' : 'Host Maya';
    const speakerBName = language === 'ne' ? 'आरभ (जिज्ञासु)' : language === 'ur' ? 'طالب علم' : 'Host Aarav';
    const rawJson = await generateEdgeJsonWithFallback({
      apiKey,
      input: [
        `Write an engaging 2-speaker Audio Overview podcast dialogue (8 to 10 short turns, each 1–3 sentences) explaining the key ideas from these sources.`,
        `Speaker A is "${speakerAName}" and Speaker B is "${speakerBName}". No markdown symbols, brackets, or asterisks.`,
        `SOURCES:\n${sourceBlock}`,
      ].join('\n\n'),
      systemInstruction,
      timeoutMs: 11_000,
      preferFast: true,
      schema: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          summary: { type: 'string' },
          turns: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                speaker: { type: 'string' },
                speakerName: { type: 'string' },
                text: { type: 'string' },
              },
              required: ['speaker', 'speakerName', 'text'],
            },
          },
        },
        required: ['title', 'summary', 'turns'],
      },
    });
    return jsonResponse({ ok: true, mode, data: JSON.parse(rawJson), source: 'online_ai' });
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Studio generation failed.' }, 500);
  }
}

async function handleEdgeAiExtractPageText(request: Request, env: WorkerEnv): Promise<Response> {
  try {
    const limit = checkEdgeRateLimit(edgeAiRateBuckets, EDGE_AI_RATE_MAX, request);
    if (!limit.allowed) {
      return jsonResponse(
        { error: `Please pause briefly (${limit.retryAfterSec}s) before scanning another page.` },
        429
      );
    }
    const apiKey = getEdgeGeminiKey(env);
    if (!apiKey) {
      return jsonResponse(
        {
          error:
            'Online page reading service is not configured on Cloudflare (GEMINI_API_KEY secret missing).',
        },
        503
      );
    }

    let body: {
      imageBase64?: unknown;
      mimeType?: unknown;
      pageNumber?: unknown;
      language?: unknown;
    };
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return jsonResponse({ error: 'Invalid JSON request payload.' }, 400);
    }

    const imageBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';
    if (!imageBase64 || imageBase64.length < 100 || imageBase64.length > 10_000_000) {
      return jsonResponse({ error: 'Valid textbook page image is required.' }, 400);
    }

    const rawMime = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : 'image/jpeg';
    const mimeType =
      rawMime === 'image/png' || rawMime === 'image/webp' ? rawMime : 'image/jpeg';
    const pageNumber =
      typeof body.pageNumber === 'number' && Number.isFinite(body.pageNumber)
        ? Math.max(1, Math.floor(body.pageNumber))
        : 1;

    const prompt = [
      `You are an accurate OCR reader for a Nepal CDC school textbook page (Page ${pageNumber}).`,
      'Extract ALL visible printed text, headings, exercises, questions, math formulas/numbers, tables, and labels inside pictures or diagrams in exact top-to-bottom reading order.',
      'Ignore decorative icons, speaker/ear badges, emojis, borders, and cartoon shapes—NEVER transcribe icons as "@", "#", letters, or quotes.',
      'Preserve Nepali Devanagari script (नेपाली देवनागरी), matras (ा ि ी ु ू े ै ो ौ ं ँ ः ्), and conjunct letters (ज्ञ, क्ष, त्र, क्र, प्र, झैं, आएँ, गा, etc.) exactly as printed—never replace Nepali words with Hindi words or ASCII lookalikes.',
      'If the page mainly has an illustration, chart, or math diagram with little text, briefly describe what the picture/diagram shows in simple Nepali (1-3 short lines) after listing any printed labels/numbers.',
      'Return ONLY clean readable text with blank lines between paragraphs/sections. Do not add markdown fences or commentary about OCR.',
    ].join(' ');

    const attempts: Array<{ model: string; timeoutMs: number; thinkingLevel: 'minimal' | 'low' }> = [
      { model: 'gemini-helium', timeoutMs: 11_000, thinkingLevel: 'minimal' },
      { model: 'gemini-4-hydrogen', timeoutMs: 10_000, thinkingLevel: 'low' },
    ];

    let extractedText = '';
    let usedModel = '';
    let lastErr: unknown;

    for (const attempt of attempts) {
      try {
        const res = await callGeminiInteractions(
          apiKey,
          {
            model: attempt.model,
            input: [
              { type: 'image', mime_type: mimeType, data: imageBase64 },
              { type: 'text', text: prompt },
            ],
            generation_config: { thinking_level: attempt.thinkingLevel },
            store: false,
          },
          attempt.timeoutMs
        );
        const out = extractInteractionText(res).trim();
        if (out) {
          extractedText = out;
          usedModel = attempt.model;
          break;
        }
      } catch (err) {
        lastErr = err;
      }
    }

    if (!extractedText) {
      if (lastErr) {
        const msg = lastErr instanceof Error ? lastErr.message : '';
        const status = /RESOURCE_EXHAUSTED|\b429\b/i.test(msg) ? 429 : 500;
        return jsonResponse({ error: safeEdgeAiError(lastErr) }, status);
      }
      return jsonResponse({ error: 'Could not read text from this page photo.' }, 502);
    }

    return jsonResponse({
      text: extractedText,
      pageNumber,
      provider: 'google-gemini',
      model: usedModel || 'gemini-helium',
    });
  } catch (err) {
    return jsonResponse({ error: safeEdgeAiError(err) }, 500);
  }
}

export default {
  async fetch(
    request: Request,
    env: WorkerEnv,
    ctx: WorkerExecutionContext
  ): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname.startsWith('/api/')) {
      if (request.method === 'OPTIONS') {
        return new Response(null, { status: 204, headers: CORS_HEADERS });
      }

      if (url.pathname === '/api/health' && request.method === 'GET') {
        return jsonResponse({
          ok: true,
          online: true,
          mode: 'online-first',
          geminiConfigured: getEdgeGeminiKey(env).length > 0,
          embeddedElectron: false,
          timestamp: new Date().toISOString(),
        });
      }

      if (url.pathname === '/api/ai/status' && request.method === 'GET') {
        return jsonResponse({
          online: true,
          geminiConfigured: getEdgeGeminiKey(env).length > 0,
          provider: 'google-gemini',
          languages: ['en', 'ne'],
          models: {
            text: 'gemini-4-hydrogen',
            tts: 'gemini-3.8-flash-lite-tts',
            transcribe: 'gemini-3.5-transcribe',
          },
        });
      }

      if (url.pathname === '/api/ai/transcribe' && request.method === 'POST') {
        return handleEdgeAiTranscribe(request, env);
      }

      if (url.pathname === '/api/ai/tts' && request.method === 'POST') {
        return handleEdgeAiTts(request, env, ctx);
      }

      if (url.pathname === '/api/ai/ask' && request.method === 'POST') {
        return handleEdgeAiAsk(request, env);
      }

      if (url.pathname === '/api/ai/extract-page-text' && request.method === 'POST') {
        return handleEdgeAiExtractPageText(request, env);
      }

      if (url.pathname === '/api/ai/translate' && request.method === 'POST') {
        return handleEdgeAiTranslate(request, env);
      }

      if (url.pathname === '/api/notebook/ask' && request.method === 'POST') {
        return handleEdgeNotebookAsk(request, env);
      }

      if (url.pathname === '/api/notebook/studio' && request.method === 'POST') {
        return handleEdgeNotebookStudio(request, env);
      }

      if (url.pathname === '/api/cdc-books/cached' && request.method === 'GET') {
        return jsonResponse({ ok: true, ids: [] });
      }

      if (url.pathname === '/api/cdc-books/search' && request.method === 'GET') {
        return handleCdcSearch(request);
      }

      if (
        url.pathname === '/api/cdc-books/download' &&
        (request.method === 'POST' || request.method === 'GET' || request.method === 'HEAD')
      ) {
        return handleCdcDownloadOrStream(request, ctx);
      }

      if (url.pathname === '/api/education-hub/catalog' && request.method === 'GET') {
        return jsonResponse({ ok: true, books: [] });
      }

      if (url.pathname === '/api/nepali-calendar' && request.method === 'GET') {
        try {
          const yearRaw = Number(url.searchParams.get('year'));
          const monthRaw = Number(url.searchParams.get('month'));
          const yearBs = Number.isInteger(yearRaw) && yearRaw >= 2070 && yearRaw <= 2095 ? yearRaw : undefined;
          const monthBs = Number.isInteger(monthRaw) && monthRaw >= 1 && monthRaw <= 12 ? monthRaw : undefined;
          const force = url.searchParams.get('refresh') === '1';

          const cache = getDefaultEdgeCache();
          const cacheKeyReq = new Request(url.origin + `/api/nepali-calendar?year=${yearBs || 'cur'}&month=${monthBs || 'cur'}`);
          if (!force && cache) {
            const cachedResp = await cache.match(cacheKeyReq);
            if (cachedResp) return cachedResp;
          }

          const payload = await fetchHamroPatroCalendarFromUpstream(yearBs, monthBs);
          const response = new Response(JSON.stringify(payload), {
            status: 200,
            headers: {
              'Content-Type': 'application/json; charset=utf-8',
              'Cache-Control': 'public, max-age=1800',
              ...CORS_HEADERS,
            },
          });
          if (cache) {
            ctx.waitUntil(cache.put(cacheKeyReq, response.clone()));
          }
          return response;
        } catch (err) {
          return jsonResponse(
            { ok: false, error: err instanceof Error ? err.message : 'Hamro Patro sync failed.' },
            502
          );
        }
      }

      const eduBookFileMatch = url.pathname.match(/^\/api\/education-hub\/books\/([^/]+)\/file$/);
      if (eduBookFileMatch && (request.method === 'GET' || request.method === 'HEAD')) {
        const bookId = decodeURIComponent(eduBookFileMatch[1]);
        const catalogBook = findCatalogBookById(bookId);
        if (catalogBook) {
          return handleCdcDownloadOrStream(request, ctx, catalogBook.id);
        }
        return jsonResponse(
          {
            ok: false,
            error: 'Built-in Islamic book is available directly from the offline bundle.',
          },
          404
        );
      }

      // Allowlisted Archive.org dli.language.0095 (Arabi-Nepali-Urdu Kosh, 279 pages) proxy
      if (url.pathname === '/api/archive-books/dli-0095/meta' && request.method === 'GET') {
        return jsonResponse({
          ok: true,
          archiveId: ARCHIVE_ITEM_ID,
          titleArabic: 'القاموس العربي',
          titleNepali: 'अरबी-नेपाली-उर्दू शब्दकोश',
          titleUrdu: 'عربی-نیپالی-اردو لغت (نیپالی اور اردو ترجمہ کے ساتھ)',
          publisher: 'Historical Kosh Archive (dli.language.0095)',
          totalPages: ARCHIVE_TOTAL_PAGES,
          defaultLeaf: 19,
          sourceUrl: `https://archive.org/details/${ARCHIVE_ITEM_ID}/page/n19/mode/1up`,
          pdfUrl: `https://archive.org/download/${ARCHIVE_ITEM_ID}/${ARCHIVE_ITEM_ID}_text.pdf`,
          cachedImageCount: 0,
          extractedTextCount: 2,
          extractedTextLeaves: [0, 19],
          extractionAvailable: false,
        });
      }

      const archivePageMatch = url.pathname.match(/^\/api\/archive-books\/dli-0095\/page\/(\d{1,3})$/);
      if (archivePageMatch && (request.method === 'GET' || request.method === 'HEAD')) {
        const leaf = Number.parseInt(archivePageMatch[1], 10);
        if (!Number.isInteger(leaf) || leaf < 0 || leaf >= ARCHIVE_TOTAL_PAGES) {
          return jsonResponse({ ok: false, error: 'Page number must be between 0 and 278.' }, 400);
        }
        const cache = getDefaultEdgeCache();
        const cacheKey = new Request(url.origin + `/api/archive-books/dli-0095/page/${leaf}`);
        if (cache && request.method === 'GET') {
          const hit = await cache.match(cacheKey);
          if (hit) return hit;
        }
        try {
          const upstreamUrl = `https://archive.org/download/${ARCHIVE_ITEM_ID}/page/n${leaf}.jpg`;
          const upstream = await fetch(upstreamUrl, {
            method: request.method,
            redirect: 'follow',
            headers: {
              'User-Agent': 'MY-SMART-SCHOOL/1.0 (Educational Archive Reader)',
              Accept: 'image/jpeg,image/webp,image/*;q=0.8',
            },
          });
          if (!upstream.ok) {
            return jsonResponse({ ok: false, error: `Archive image unavailable (HTTP ${upstream.status}).` }, 502);
          }
          const ct = (upstream.headers.get('content-type') || '').toLowerCase();
          if (!ct.startsWith('image/')) {
            return jsonResponse({ ok: false, error: 'Upstream response was not a valid page image.' }, 502);
          }
          const outResp = new Response(upstream.body, {
            status: 200,
            headers: {
              'Content-Type': ct || 'image/jpeg',
              'Cache-Control': 'public, max-age=86400',
              'X-Content-Type-Options': 'nosniff',
            },
          });
          if (cache && request.method === 'GET') {
            ctx.waitUntil(cache.put(cacheKey, outResp.clone()));
          }
          return outResp;
        } catch {
          return jsonResponse({ ok: false, error: 'Unable to fetch scanned page image.' }, 502);
        }
      }

      if (url.pathname.startsWith('/api/super-admin/')) {
        // Non-sensitive public platform settings check
        if (url.pathname === '/api/super-admin/settings' && request.method === 'GET') {
          return authJsonResponse({ ok: true, settings: createDefaultPlatformSettings() });
        }

        // Every other Super Admin route strictly requires a verified Firebase RS256 ID token
        const token = extractEdgeBearerToken(request);
        if (!token) {
          return authJsonResponse({ ok: false, error: 'Google authentication token is required.' }, 401);
        }

        const verified = await verifyFirebaseIdTokenEdge(token);
        if (!verified.ok) {
          return authJsonResponse({ ok: false, error: verified.error }, 401);
        }

        const { claims } = verified;
        const isOwner = claims.emailVerified && claims.email === SUPER_ADMIN_OWNER_EMAIL;

        if (url.pathname === '/api/super-admin/verify-session' && request.method === 'POST') {
          if (!claims.emailVerified) {
            return authJsonResponse(
              { ok: false, error: 'Verified Google account is required for portal access.' },
              403
            );
          }
          if (!isOwner) {
            return authJsonResponse(
              {
                ok: false,
                error: 'Access Denied: Only the verified App Owner can sign in to the Super Admin Portal.',
              },
              403
            );
          }
          return authJsonResponse({
            ok: true,
            role: 'super_admin',
            isSuperAdmin: true,
            isAdmin: true,
            uid: claims.uid,
            email: claims.email,
            name: claims.name,
            emailVerified: true,
            permissions: FULL_SUPER_ADMIN_PERMISSIONS,
            superAdminCount: 1,
            verifiedAt: Date.now(),
          });
        }

        if (url.pathname === '/api/super-admin/heartbeat' && request.method === 'POST') {
          return authJsonResponse({
            ok: true,
            role: isOwner ? 'super_admin' : 'parent',
            isSuperAdmin: isOwner,
            isAdmin: isOwner,
            permissions: isOwner ? FULL_SUPER_ADMIN_PERMISSIONS : null,
            settings: createDefaultPlatformSettings(),
          });
        }

        // All remaining endpoints are strictly Owner-only
        if (!isOwner) {
          return authJsonResponse(
            { ok: false, error: 'Access Denied: Verified App Owner authorization required.' },
            403
          );
        }

        const now = Date.now();
        const ownerRecord = {
          id: 'owner_super_admin',
          uid: claims.uid,
          email: SUPER_ADMIN_OWNER_EMAIL,
          name: claims.name || 'App Owner (Super Admin)',
          role: 'super_admin' as const,
          status: 'active' as const,
          permissions: FULL_SUPER_ADMIN_PERMISSIONS,
          createdAt: now,
          updatedAt: now,
          createdBy: 'system_owner_bootstrap',
          lastLoginAt: now,
          loginCount: 1,
          loginHistory: [
            {
              timestamp: now,
              portal: 'super_admin' as const,
              outcome: 'success' as const,
            },
          ],
          notes: 'Primary App Creator & Master Super Admin (Protected)',
        };

        if (url.pathname === '/api/super-admin/overview' && request.method === 'GET') {
          return authJsonResponse({
            ok: true,
            overview: {
              ownerEmail: SUPER_ADMIN_OWNER_EMAIL,
              superAdminCount: 1,
              stats: {
                totalAdmins: 1,
                activeAdmins: 1,
                pendingAdmins: 0,
                suspendedAdmins: 0,
                blockedAdmins: 0,
                totalLoginActivity: 1,
                successfulLogins24h: 1,
                failedLoginAttempts: 0,
                unauthorizedAttempts: 0,
                blockedAccountsCount: 0,
                onlineUsersCount: 1,
              },
              onlineUsers: [
                {
                  sessionKey: claims.uid,
                  uid: claims.uid,
                  email: claims.email,
                  name: claims.name,
                  role: 'super_admin',
                  activeView: 'super-admin',
                  lastSeenAt: now,
                },
              ],
              admins: [ownerRecord],
              blockedAccounts: [],
              recentLogins: [
                {
                  id: `edge_login_${now}`,
                  timestamp: now,
                  email: claims.email,
                  uid: claims.uid,
                  name: claims.name,
                  role: 'super_admin',
                  portal: 'super_admin',
                  outcome: 'success',
                },
              ],
              auditLogs: [],
              settings: createDefaultPlatformSettings(),
              contentCatalog: {
                classesRange: 'Class 1–10',
                totalClasses: 10,
                islamicModules: ['Holy Quran', 'Amma Para', 'Noorani Qaida', 'Arabi-Nepali-Urdu Kosh'],
                computerCoursesCount: 10,
                digitalTeacherEnabled: true,
              },
            },
          });
        }

        if (url.pathname === '/api/super-admin/admins' && request.method === 'GET') {
          return authJsonResponse({ ok: true, admins: [ownerRecord] });
        }

        if (url.pathname === '/api/super-admin/audit-logs' && request.method === 'GET') {
          return authJsonResponse({ ok: true, auditLogs: [] });
        }

        return authJsonResponse(
          {
            ok: false,
            error: 'This administrative update requires the main server runtime with persistent storage.',
          },
          501
        );
      }

      if (url.pathname === '/api/release/files' && request.method === 'GET') {
        return jsonResponse({
          files: [],
          building: false,
          error: null,
          capabilities: {
            apk: false,
            exe: false,
            zip: false,
            apkReason: 'Static hosting does not compile or store Android APK binaries.',
            exeReason: 'Static hosting does not compile or store Windows EXE installers.',
          },
        });
      }

      return jsonResponse(
        { ok: false, error: `API route ${url.pathname} is not hosted on static edge worker.` },
        404
      );
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response('Static asset binding not configured.', { status: 500 });
  },
};
