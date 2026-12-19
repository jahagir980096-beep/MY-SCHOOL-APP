import fs from 'node:fs';
import path from 'node:path';
import type { Express, Request, Response } from 'express';
import type { GoogleGenAI } from '@google/genai';

export const ARCHIVE_ITEM_ID = 'dli.language.0095';
export const ARCHIVE_TOTAL_PAGES = 279; // leaves 0..278
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
const EXTRACT_WINDOW_MS = 60_000;
const EXTRACT_MAX_PER_MIN = 24;

export interface ArchiveBookEntryRecord {
  arabic: string;
  hindi: string;
  nepali: string;
  urdu: string;
  pronunciation?: string;
}

export interface ArchiveBookPageText {
  leaf: number;
  pageLabel: string;
  headingArabic: string;
  headingHindi: string;
  headingNepali: string;
  headingUrdu: string;
  arabic: string;
  hindi: string;
  nepali: string;
  urdu: string;
  entries: ArchiveBookEntryRecord[];
  extractedAt: string;
  model: string;
  source: 'gemini-vision' | 'verified-starter';
}

function parseStrictLeaf(raw: unknown): number | null {
  const s = String(raw ?? '').trim();
  if (!/^\d{1,3}$/.test(s)) return null;
  const n = Number.parseInt(s, 10);
  if (!Number.isInteger(n) || n < 0 || n >= ARCHIVE_TOTAL_PAGES) return null;
  return n;
}

function resolveContainedPath(baseDir: string, fileName: string): string | null {
  const safeBase = path.resolve(baseDir);
  const candidate = path.resolve(safeBase, fileName);
  if (candidate !== safeBase && candidate.startsWith(safeBase + path.sep)) {
    return candidate;
  }
  return null;
}

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out`)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function registerArchiveBookRoutes(
  app: Express,
  options: {
    persistentDataDir: string;
    ai: GoogleGenAI;
    hasGeminiKey: () => boolean;
  }
): void {
  const { persistentDataDir, ai, hasGeminiKey } = options;
  const rootDir = path.join(persistentDataDir, 'archive-books', 'dli-0095');
  const pagesDir = path.join(rootDir, 'pages');
  const textDir = path.join(rootDir, 'text');

  const ensureDirs = () => {
    fs.mkdirSync(pagesDir, { recursive: true });
    fs.mkdirSync(textDir, { recursive: true });
  };

  // Per-IP rate limit for extraction endpoint
  const rateBuckets = new Map<string, number[]>();
  const checkExtractRateLimit = (req: Request): { allowed: boolean; retryAfterSec: number } => {
    const ip = (req.ip || req.socket.remoteAddress || 'local').slice(0, 64);
    const now = Date.now();
    const recent = (rateBuckets.get(ip) || []).filter((ts) => now - ts < EXTRACT_WINDOW_MS);
    if (recent.length >= EXTRACT_MAX_PER_MIN) {
      rateBuckets.set(ip, recent);
      const oldest = recent[0] || now;
      return {
        allowed: false,
        retryAfterSec: Math.max(1, Math.ceil((EXTRACT_WINDOW_MS - (now - oldest)) / 1000)),
      };
    }
    recent.push(now);
    rateBuckets.set(ip, recent);
    return { allowed: true, retryAfterSec: 0 };
  };

  const inflightImageFetches = new Map<number, Promise<string>>();
  const inflightExtractions = new Map<number, Promise<ArchiveBookPageText>>();

  const fetchAndCachePageImage = async (leaf: number): Promise<string> => {
    ensureDirs();
    const targetPath = resolveContainedPath(pagesDir, `n${leaf}.jpg`);
    if (!targetPath) {
      throw new Error('Invalid page path.');
    }
    if (fs.existsSync(targetPath)) {
      const stat = fs.statSync(targetPath);
      if (stat.isFile() && stat.size > 1024) {
        return targetPath;
      }
    }

    const existing = inflightImageFetches.get(leaf);
    if (existing) return existing;

    const promise = (async () => {
      // Allowlisted Archive.org item URL only (strict integer leaf validated above)
      const url = `https://archive.org/download/${ARCHIVE_ITEM_ID}/page/n${leaf}.jpg`;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 25_000);
      try {
        const resp = await fetch(url, {
          redirect: 'follow',
          signal: controller.signal,
          headers: {
            'User-Agent': 'MY-SMART-SCHOOL/1.0 (Educational Archive Reader)',
            Accept: 'image/jpeg,image/webp,image/*;q=0.8',
          },
        });
        if (!resp.ok) {
          throw new Error(`Archive image unavailable (HTTP ${resp.status}).`);
        }
        const contentType = (resp.headers.get('content-type') || '').toLowerCase();
        if (!contentType.startsWith('image/')) {
          throw new Error('Upstream response was not a valid page image.');
        }
        const rawBuf = Buffer.from(await resp.arrayBuffer());
        if (rawBuf.length < 1024 || rawBuf.length > MAX_IMAGE_BYTES) {
          throw new Error('Page image size out of expected bounds.');
        }
        const tmpPath = `${targetPath}.tmp_${Date.now()}`;
        fs.writeFileSync(tmpPath, rawBuf);
        fs.renameSync(tmpPath, targetPath);
        return targetPath;
      } finally {
        clearTimeout(timer);
      }
    })();

    inflightImageFetches.set(leaf, promise);
    try {
      return await promise;
    } finally {
      inflightImageFetches.delete(leaf);
    }
  };

  const readCachedText = (leaf: number): ArchiveBookPageText | null => {
    const filePath = resolveContainedPath(textDir, `n${leaf}.json`);
    if (!filePath || !fs.existsSync(filePath)) return null;
    try {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as ArchiveBookPageText;
      if (parsed && typeof parsed.leaf === 'number') return parsed;
      return null;
    } catch {
      return null;
    }
  };

  const listNumericFiles = (dir: string, ext: string): number[] => {
    try {
      ensureDirs();
      return fs
        .readdirSync(dir)
        .map((f) => {
          const m = f.match(new RegExp(`^n(\\d{1,3})\\.${ext}$`));
          return m ? Number.parseInt(m[1], 10) : -1;
        })
        .filter((n) => n >= 0 && n < ARCHIVE_TOTAL_PAGES)
        .sort((a, b) => a - b);
    } catch {
      return [];
    }
  };

  const EXTRACT_SCHEMA = {
    type: 'object',
    properties: {
      pageLabel: {
        type: 'string',
        description: 'Printed page number or Roman numeral seen on the page (e.g., xix, 1, Cover).',
      },
      headingArabic: {
        type: 'string',
        description: 'Page title/heading in Arabic script with harakat if shown.',
      },
      headingHindi: {
        type: 'string',
        description: 'Page title/heading in Hindi (Devanagari).',
      },
      headingNepali: {
        type: 'string',
        description: 'Page title/heading translated accurately into Nepali (Devanagari).',
      },
      headingUrdu: {
        type: 'string',
        description: 'Page title/heading translated accurately into Urdu (Nastaliq script).',
      },
      arabic: {
        type: 'string',
        description:
          'Complete Arabic text extracted from this page with harakat where visible, keeping dictionary headwords and line breaks.',
      },
      hindi: {
        type: 'string',
        description:
          'Complete Hindi text extracted from this page accurately in Devanagari script, preserving meanings, examples, and notes.',
      },
      nepali: {
        type: 'string',
        description:
          'Faithful, natural Nepali (Devanagari) translation/adaptation of the entire content on this page.',
      },
      urdu: {
        type: 'string',
        description:
          'Faithful, natural Urdu translation/adaptation of the entire content on this page in proper Urdu script.',
      },
      entries: {
        type: 'array',
        description:
          'Structured word/table/pronunciation rows if this page contains dictionary entries or pronunciation tables; empty array if pure prose.',
        items: {
          type: 'object',
          properties: {
            arabic: { type: 'string' },
            hindi: { type: 'string' },
            nepali: { type: 'string' },
            urdu: { type: 'string' },
            pronunciation: { type: 'string' },
          },
          required: ['arabic', 'hindi', 'nepali', 'urdu'],
        },
      },
    },
    required: [
      'pageLabel',
      'headingArabic',
      'headingHindi',
      'headingNepali',
      'headingUrdu',
      'arabic',
      'hindi',
      'nepali',
      'urdu',
      'entries',
    ],
  };

  const SYSTEM_INSTRUCTION = [
    'You are an expert Arabic-Hindi-Nepali-Urdu lexicographer and OCR transcriber.',
    'You are reading a scanned page from the official Central Hindi Directorate book "القاموس العربي - الهندي / अरबी-हिंदी कोश" (Archive.org ID: dli.language.0095).',
    'Transcribe every Arabic word (preserving harakat/diacritics accurately) and every Hindi word/explanation faithfully from the scan.',
    'Then provide accurate, clear Nepali (Devanagari) and Urdu (Urdu script) equivalents for the complete page and each dictionary/table entry.',
    'Do NOT invent entries that are not on the page. If a page is blank, return empty strings with pageLabel "Blank".',
    'Keep formatting neat with newlines between paragraphs or entries.',
  ].join(' ');

  const extractPageWithGemini = async (leaf: number): Promise<ArchiveBookPageText> => {
    const existingPromise = inflightExtractions.get(leaf);
    if (existingPromise) return existingPromise;

    const task = (async () => {
      const imagePath = await fetchAndCachePageImage(leaf);
      const imageBytes = fs.readFileSync(imagePath);
      const base64Image = imageBytes.toString('base64');

      const attempts: Array<{ model: string; thinkingLevel: 'low' | 'minimal' }> = [
        { model: 'gemini-4-hydrogen', thinkingLevel: 'low' },
        { model: 'gemini-3.5-flash-lite', thinkingLevel: 'minimal' },
      ];

      let lastErr: unknown;
      for (let i = 0; i < attempts.length; i++) {
        const { model, thinkingLevel } = attempts[i];
        try {
          const interaction = await withTimeout(
            ai.interactions.create({
              model,
              system_instruction: SYSTEM_INSTRUCTION,
              input: [
                {
                  type: 'image',
                  mime_type: 'image/jpeg',
                  data: base64Image,
                },
                {
                  type: 'text',
                  text: `Transcribe scanned leaf n${leaf} of Arabi-Hindi Kosh (dli.language.0095) into accurate Arabic, Hindi, Nepali, and Urdu JSON.`,
                },
              ],
              generation_config: {
                thinking_level: thinkingLevel,
              },
              response_format: {
                type: 'text',
                mime_type: 'application/json',
                schema: EXTRACT_SCHEMA,
              },
              store: false,
            }),
            55_000,
            'Page text extraction'
          );

          const rawText = interaction.output_text?.trim();
          if (!rawText) {
            throw new Error('Empty transcription response from service.');
          }

          const parsed = JSON.parse(rawText) as Partial<ArchiveBookPageText>;
          const normalizedEntries: ArchiveBookEntryRecord[] = Array.isArray(parsed.entries)
            ? parsed.entries
                .filter((e) => e && typeof e === 'object')
                .map((e) => ({
                  arabic: String(e.arabic || '').trim(),
                  hindi: String(e.hindi || '').trim(),
                  nepali: String(e.nepali || '').trim(),
                  urdu: String(e.urdu || '').trim(),
                  pronunciation: e.pronunciation ? String(e.pronunciation).trim() : undefined,
                }))
                .filter((e) => e.arabic || e.hindi || e.nepali || e.urdu)
            : [];

          const pageRecord: ArchiveBookPageText = {
            leaf,
            pageLabel: String(parsed.pageLabel || `n${leaf}`).trim(),
            headingArabic: String(parsed.headingArabic || '').trim(),
            headingHindi: String(parsed.headingHindi || '').trim(),
            headingNepali: String(parsed.headingNepali || '').trim(),
            headingUrdu: String(parsed.headingUrdu || '').trim(),
            arabic: String(parsed.arabic || '').trim(),
            hindi: String(parsed.hindi || '').trim(),
            nepali: String(parsed.nepali || '').trim(),
            urdu: String(parsed.urdu || '').trim(),
            entries: normalizedEntries,
            extractedAt: new Date().toISOString(),
            model,
            source: 'gemini-vision',
          };

          ensureDirs();
          const targetPath = resolveContainedPath(textDir, `n${leaf}.json`);
          if (targetPath) {
            const tmpPath = `${targetPath}.tmp_${Date.now()}`;
            fs.writeFileSync(tmpPath, JSON.stringify(pageRecord, null, 2), 'utf8');
            fs.renameSync(tmpPath, targetPath);
          }

          return pageRecord;
        } catch (err) {
          lastErr = err;
          if (i < attempts.length - 1) {
            await new Promise((r) => setTimeout(r, 400));
          }
        }
      }

      throw lastErr instanceof Error ? lastErr : new Error('Unable to extract page text.');
    })();

    inflightExtractions.set(leaf, task);
    try {
      return await task;
    } finally {
      inflightExtractions.delete(leaf);
    }
  };

  // GET metadata & cache status
  app.get('/api/archive-books/dli-0095/meta', (_req: Request, res: Response) => {
    try {
      const cachedImageLeaves = listNumericFiles(pagesDir, 'jpg');
      const extractedTextLeaves = listNumericFiles(textDir, 'json');
      res.json({
        ok: true,
        archiveId: ARCHIVE_ITEM_ID,
        titleArabic: 'القاموس العربي - الهندي',
        titleHindi: 'अरबी-हिंदी कोश',
        titleNepali: 'अरबी-नेपाली-हिन्दी-उर्दू शब्दकोश (अरबी-हिंदी कोश)',
        titleUrdu: 'عربی-ہندی لغت (مع نیپالی و اردو ترجمہ)',
        publisher: 'Central Hindi Directorate, Ministry of HRD, Govt. of India',
        totalPages: ARCHIVE_TOTAL_PAGES,
        defaultLeaf: 19,
        sourceUrl: `https://archive.org/details/${ARCHIVE_ITEM_ID}/page/n19/mode/1up`,
        pdfUrl: `https://archive.org/download/${ARCHIVE_ITEM_ID}/${ARCHIVE_ITEM_ID}_text.pdf`,
        cachedImageCount: cachedImageLeaves.length,
        extractedTextCount: extractedTextLeaves.length,
        extractedTextLeaves,
        extractionAvailable: hasGeminiKey(),
      });
    } catch {
      res.status(500).json({ ok: false, error: 'Unable to load archive book metadata.' });
    }
  });

  // GET scanned page JPEG (cached on disk after first fetch)
  app.get('/api/archive-books/dli-0095/page/:leaf', async (req: Request, res: Response) => {
    const leaf = parseStrictLeaf(req.params.leaf);
    if (leaf === null) {
      res.status(400).json({ ok: false, error: 'Page number must be an integer between 0 and 278.' });
      return;
    }
    try {
      const filePath = await fetchAndCachePageImage(leaf);
      res.setHeader('Content-Type', 'image/jpeg');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      fs.createReadStream(filePath).pipe(res);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to fetch scanned page image.';
      res.status(502).json({ ok: false, error: msg.slice(0, 180) });
    }
  });

  // GET cached extracted 4-language JSON for a page
  app.get('/api/archive-books/dli-0095/text/:leaf', (req: Request, res: Response) => {
    const leaf = parseStrictLeaf(req.params.leaf);
    if (leaf === null) {
      res.status(400).json({ ok: false, error: 'Page number must be an integer between 0 and 278.' });
      return;
    }
    const cached = readCachedText(leaf);
    if (!cached) {
      res.status(404).json({ ok: false, cached: false, error: 'Page text not extracted yet.' });
      return;
    }
    res.json({ ok: true, cached: true, page: cached });
  });

  // POST extract (or return cached) 4-language text for a page
  app.post('/api/archive-books/dli-0095/extract/:leaf', async (req: Request, res: Response) => {
    const leaf = parseStrictLeaf(req.params.leaf);
    if (leaf === null) {
      res.status(400).json({ ok: false, error: 'Page number must be an integer between 0 and 278.' });
      return;
    }

    const cached = readCachedText(leaf);
    if (cached && req.query.refresh !== '1') {
      res.json({ ok: true, cached: true, page: cached });
      return;
    }

    if (!hasGeminiKey()) {
      res.status(503).json({
        ok: false,
        error: 'Online text extraction service is not configured on the server.',
      });
      return;
    }

    const limit = checkExtractRateLimit(req);
    if (!limit.allowed) {
      res.status(429).json({
        ok: false,
        error: `Please wait ${limit.retryAfterSec}s before extracting more pages.`,
      });
      return;
    }

    try {
      const page = await extractPageWithGemini(leaf);
      res.json({ ok: true, cached: false, page });
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : '';
      if (rawMsg.includes('RESOURCE_EXHAUSTED') || rawMsg.includes('429')) {
        res.status(429).json({
          ok: false,
          error: 'Text extraction usage limit reached temporarily. Please try again shortly.',
        });
        return;
      }
      if (rawMsg.includes('API_KEY_INVALID') || rawMsg.includes('PERMISSION_DENIED')) {
        res.status(503).json({
          ok: false,
          error: 'Server extraction credentials are invalid or missing.',
        });
        return;
      }
      res.status(502).json({
        ok: false,
        error: 'Could not extract text for this page right now. Please retry.',
      });
    }
  });
}
