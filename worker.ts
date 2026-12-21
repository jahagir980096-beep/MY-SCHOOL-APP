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
