import {
  isHtmlContentType,
  isValidPdfBytes,
  looksLikeHtmlBytes,
  safeParseJsonResponse,
} from './builtInEducationCatalog';

export interface FetchOfficialCdcBookParams {
  bookId: string;
  pdfUrl: string;
  fileName: string;
  signal?: AbortSignal;
}

export interface FetchOfficialCdcBookResult {
  buffer: ArrayBuffer;
  wasCacheHit: boolean;
  source: 'api-post' | 'api-get' | 'static-cache' | 'direct-cors';
}

export class CdcFetchError extends Error {
  statusCode?: number;
  isStaticHost405: boolean;

  constructor(message: string, options?: { statusCode?: number; isStaticHost405?: boolean }) {
    super(message);
    this.name = 'CdcFetchError';
    this.statusCode = options?.statusCode;
    this.isStaticHost405 = Boolean(options?.isStaticHost405);
  }
}

function buildSafeCacheKey(bookId: string, fileName: string): string {
  return ((bookId || fileName || 'book').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80)) || 'book';
}

export async function fetchOfficialCdcBookPdf(
  params: FetchOfficialCdcBookParams
): Promise<FetchOfficialCdcBookResult> {
  const { bookId, pdfUrl, fileName, signal } = params;
  let lastErrorMsg = '';
  let lastStatus: number | undefined;
  let sawStaticHostRejection = false;

  // 1. Primary: POST /api/cdc-books/download (Cloudflare Worker / Express / Electron)
  try {
    const resp = await fetch('/api/cdc-books/download', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({ bookId, pdfUrl, fileName }),
    });

    if (resp.ok && !isHtmlContentType(resp.headers.get('content-type'))) {
      const buf = await resp.arrayBuffer();
      if (!looksLikeHtmlBytes(buf) && isValidPdfBytes(buf)) {
        return {
          buffer: buf,
          wasCacheHit: resp.headers.get('X-CDC-Cache') === 'HIT',
          source: 'api-post',
        };
      }
      lastErrorMsg = 'डाउनलोड भएको फाइल मान्य PDF होइन।';
    } else {
      lastStatus = resp.status;
      const errParsed = await safeParseJsonResponse<{ error?: string }>(resp);
      if (resp.status === 405 || resp.status === 404 || resp.status === 501 || errParsed.isHtmlFallback) {
        sawStaticHostRejection = true;
      }
      lastErrorMsg = errParsed.data?.error || errParsed.errorMessage || `HTTP ${resp.status}`;
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    lastErrorMsg = err instanceof Error ? err.message : lastErrorMsg;
  }

  // 2. Fallback: GET /api/cdc-books/download?... (works through GET-only proxies & edge caches)
  try {
    const qs = new URLSearchParams({ bookId, pdfUrl, fileName }).toString();
    const getResp = await fetch(`/api/cdc-books/download?${qs}`, {
      method: 'GET',
      cache: 'no-store',
      signal,
    });
    if (getResp.ok && !isHtmlContentType(getResp.headers.get('content-type'))) {
      const buf = await getResp.arrayBuffer();
      if (!looksLikeHtmlBytes(buf) && isValidPdfBytes(buf)) {
        return {
          buffer: buf,
          wasCacheHit: getResp.headers.get('X-CDC-Cache') === 'HIT',
          source: 'api-get',
        };
      }
    } else {
      lastStatus = getResp.status;
      if (getResp.status === 405 || getResp.status === 404 || getResp.status === 501) {
        sawStaticHostRejection = true;
      }
      const errParsed = await safeParseJsonResponse<{ error?: string }>(getResp);
      if (errParsed.isHtmlFallback) {
        sawStaticHostRejection = true;
      }
      if (!lastErrorMsg && (errParsed.data?.error || errParsed.errorMessage)) {
        lastErrorMsg = errParsed.data?.error || errParsed.errorMessage || '';
      }
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
  }

  // 3. Fallback: Pre-cached static asset in ./cdc-pdf-cache/<safeKey>.pdf (when hosted statically)
  try {
    const safeKey = buildSafeCacheKey(bookId, fileName);
    const staticResp = await fetch(`./cdc-pdf-cache/${encodeURIComponent(safeKey)}.pdf`, {
      method: 'GET',
      cache: 'no-store',
      signal,
    });
    if (staticResp.ok && !isHtmlContentType(staticResp.headers.get('content-type'))) {
      const buf = await staticResp.arrayBuffer();
      if (!looksLikeHtmlBytes(buf) && isValidPdfBytes(buf)) {
        return {
          buffer: buf,
          wasCacheHit: true,
          source: 'static-cache',
        };
      }
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
  }

  // 4. Fallback: Direct official CORS fetch (works on Electron / Desktop / CORS-enabled mirrors)
  if (/^https:\/\//i.test(pdfUrl)) {
    try {
      const directResp = await fetch(pdfUrl, {
        method: 'GET',
        mode: 'cors',
        redirect: 'follow',
        signal,
      });
      if (directResp.ok && !isHtmlContentType(directResp.headers.get('content-type'))) {
        const buf = await directResp.arrayBuffer();
        if (!looksLikeHtmlBytes(buf) && isValidPdfBytes(buf)) {
          return {
            buffer: buf,
            wasCacheHit: false,
            source: 'direct-cors',
          };
        }
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') throw err;
    }
  }

  if (sawStaticHostRejection) {
    throw new CdcFetchError(
      `वेब सर्भरमा किताब प्रोक्सी सक्रिय छैन (${lastStatus ? `HTTP ${lastStatus}` : 'API Unavailable'})। तलको "Direct Download" बाट PDF खोलेर "Import PDF" थिच्नुहोस् वा Worker सहित पुन: Deploy गर्नुहोस्।`,
      { statusCode: lastStatus, isStaticHost405: true }
    );
  }

  throw new CdcFetchError(
    lastErrorMsg || 'सरकारी किताब सर्भरमा जोडिन सकिएन। कृपया इन्टरनेट जाँचेर Retry थिच्नुहोस्।',
    { statusCode: lastStatus, isStaticHost405: false }
  );
}
