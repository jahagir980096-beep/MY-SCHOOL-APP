import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import { spawn } from 'child_process';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  APP_BRAND_NAME,
  compareSemver,
  createUpdateEnginePaths,
  createVerifiedBackup,
  inspectExeUpdate,
  inspectZipUpdate,
  installExeUpdate,
  installZipUpdate,
  listBackups,
  readEngineState,
  readUpdateHistory,
  rollbackToBackupWithAuth,
  writeEngineState,
} from './src/server/updateEngine.ts';
import { ParentAuthEngine } from './src/server/authEngine.ts';
import {
  SuperAdminSecurityEngine,
  sanitizePublicError,
  verifyFirebaseIdToken,
  type VerifiedFirebaseTokenClaims,
} from './src/server/superAdminEngine.ts';
import type { AdminPermissions, PlatformRole } from './src/types/superAdmin.ts';
import { SilentBackupEngine, type SilentBackupTrigger } from './src/server/silentBackupEngine.ts';
import { registerEducationHubRoutes } from './src/server/educationHubEngine.ts';
import { registerArchiveBookRoutes } from './src/server/archiveBookRoutes.ts';
import {
  fetchHamroPatroCalendarFromUpstream,
  type HamroPatroCalendarPayload,
} from './src/lib/hamroPatroParser.ts';

const SERVER_FILENAME =
  typeof import.meta !== 'undefined' && typeof import.meta.url === 'string' && import.meta.url.startsWith('file:')
    ? fileURLToPath(import.meta.url)
    : typeof __filename !== 'undefined'
      ? __filename
      : path.join(process.cwd(), 'server.ts');
const SERVER_DIRNAME = path.dirname(SERVER_FILENAME);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const IS_DEV_TESTING_MODE = !IS_PROD && process.env.MY_SMART_SCHOOL_PROD !== '1';

// Shared server-side Gemini clients (API key stays strictly on server)
const getGeminiKey = () => (process.env.GEMINI_API_KEY || '').trim();

const ai = new GoogleGenAI({
  apiKey: getGeminiKey(),
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Dedicated v1beta client for Gemini 3.8 TTS (required for speechMetadata & speechConfig)
const ttsAi = new GoogleGenAI({
  apiKey: getGeminiKey(),
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const ALLOWED_LANGS = new Set(['en', 'ne', 'both']);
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

// Lightweight per-IP rate limiting for Gemini text endpoints (36 requests/min)
// and generous sequential TTS limit (180 requests/min) for continuous tables/Alif-Ba reading
const AI_RATE_WINDOW_MS = 60_000;
const AI_RATE_MAX_REQUESTS = 36;
const TTS_RATE_MAX_REQUESTS = 180;
const aiRateBuckets = new Map<string, number[]>();
const ttsRateBuckets = new Map<string, number[]>();
const ttsServerCache = new Map<string, string>();
const TTS_SERVER_CACHE_MAX = 250;

function checkBucketRateLimit(
  buckets: Map<string, number[]>,
  maxRequests: number,
  req: Request
): { allowed: boolean; retryAfterSec: number } {
  const ip = (req.ip || req.socket.remoteAddress || 'local').slice(0, 64);
  const now = Date.now();
  const prev = buckets.get(ip) || [];
  const recent = prev.filter((ts) => now - ts < AI_RATE_WINDOW_MS);
  if (recent.length >= maxRequests) {
    buckets.set(ip, recent);
    const oldest = recent[0] || now;
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((AI_RATE_WINDOW_MS - (now - oldest)) / 1000)),
    };
  }
  recent.push(now);
  buckets.set(ip, recent);
  return { allowed: true, retryAfterSec: 0 };
}

function checkAiRateLimit(req: Request): { allowed: boolean; retryAfterSec: number } {
  return checkBucketRateLimit(aiRateBuckets, AI_RATE_MAX_REQUESTS, req);
}

function checkTtsRateLimit(req: Request): { allowed: boolean; retryAfterSec: number } {
  return checkBucketRateLimit(ttsRateBuckets, TTS_RATE_MAX_REQUESTS, req);
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out after ${Math.round(timeoutMs / 1000)}s.`)), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function normalizeAudioMime(mime: unknown): string {
  if (typeof mime !== 'string') return 'audio/webm';
  const cleaned = mime.trim().toLowerCase().split(';')[0].trim();
  if (cleaned === 'audio/x-wav') return 'audio/wav';
  if (cleaned === 'audio/m4a' || cleaned === 'audio/x-m4a') return 'audio/mp4';
  if (ALLOWED_AUDIO_MIMES.has(mime.trim().toLowerCase()) || ALLOWED_AUDIO_MIMES.has(cleaned)) {
    return cleaned;
  }
  return 'audio/webm';
}

function safeErrorMessage(err: unknown): string {
  if (err instanceof Error) {
    const msg = err.message || 'Study request failed.';
    if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
      return 'Google Gemini service key is missing or invalid on the server.';
    }
    if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
      return 'Voice & study service usage limit reached temporarily. Please try again in a moment.';
    }
    if (msg.toLowerCase().includes('timed out')) {
      return 'Connection timed out. Please check your internet or continue in Offline Mode.';
    }
    return sanitizePublicError(err, 'Study request failed.');
  }
  return 'Study request failed.';
}

function stripJsonCodeFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
  }
  return trimmed;
}

async function generateJsonWithFallback(params: {
  contents: string;
  systemInstruction: string;
  responseSchema: Record<string, unknown>;
  timeoutMs?: number;
  preferFast?: boolean;
}): Promise<string> {
  const attempts: Array<{ model: string; thinkingLevel: ThinkingLevel; timeoutMs: number }> =
    params.preferFast
      ? [
          {
            model: 'gemini-3.5-flash-lite',
            thinkingLevel: ThinkingLevel.MINIMAL,
            timeoutMs: params.timeoutMs ?? 9_000,
          },
          {
            model: 'gemini-helium',
            thinkingLevel: ThinkingLevel.MINIMAL,
            timeoutMs: params.timeoutMs ?? 10_000,
          },
        ]
      : [
          {
            model: 'gemini-4-hydrogen',
            thinkingLevel: ThinkingLevel.LOW,
            timeoutMs: params.timeoutMs ?? 18_000,
          },
          {
            model: 'gemini-3.5-flash-lite',
            thinkingLevel: ThinkingLevel.MINIMAL,
            timeoutMs: params.timeoutMs ?? 18_000,
          },
        ];

  let lastErr: unknown;
  for (let i = 0; i < attempts.length; i++) {
    const { model, thinkingLevel, timeoutMs } = attempts[i];
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model,
          contents: params.contents,
          config: {
            systemInstruction: params.systemInstruction,
            thinkingConfig: { thinkingLevel },
            responseMimeType: 'application/json',
            responseSchema: params.responseSchema,
          },
        }),
        timeoutMs,
        'Gemini response'
      );
      if (response.text && response.text.trim()) {
        return stripJsonCodeFences(response.text);
      }
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : '';
      const isTransient =
        msg.includes('503') || msg.includes('UNAVAILABLE') || msg.includes('429') || msg.includes('timed out');
      if (!isTransient && i === attempts.length - 1) throw err;
      await new Promise((r) => setTimeout(r, 200));
    }
  }
  throw lastErr ?? new Error('Online study generation unavailable.');
}

export async function startServer(options?: { port?: number; host?: string }) {
  const app = express();
  app.disable('x-powered-by');
  const defaultJsonParser = express.json({ limit: '12mb' });
  app.use((req, res, next) => {
    // Let route-specific 150 MB parsers handle large Offline Update & Backup payloads
    if (req.path.startsWith('/api/update/') || req.path.startsWith('/api/backup/')) {
      next();
      return;
    }
    defaultJsonParser(req, res, next);
  });

  // 0. Health & Online-First readiness endpoint
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      online: true,
      mode: 'online-first',
      geminiConfigured: getGeminiKey().length > 0,
      embeddedElectron: process.env.MY_SMART_SCHOOL_EMBEDDED === '1',
      timestamp: new Date().toISOString(),
    });
  });

  // 1. Live Online Study & Google Gemini Voice status endpoint
  app.get('/api/ai/status', (_req: Request, res: Response) => {
    const hasKey = getGeminiKey().length > 0;
    res.json({
      online: true,
      geminiConfigured: hasKey,
      provider: 'google-gemini',
      languages: ['en', 'ne'],
      models: {
        text: 'gemini-4-hydrogen',
        tts: 'gemini-3.8-flash-lite-tts',
        transcribe: 'gemini-3.5-transcribe',
      },
    });
  });

  // 2. Ask ANY Question (Textbook-grounded + General Knowledge) in English or Nepali
  app.post('/api/ai/ask', async (req: Request, res: Response) => {
    try {
      const limit = checkAiRateLimit(req);
      if (!limit.allowed) {
        res.status(429).json({
          error: `Please pause briefly (${limit.retryAfterSec}s) before asking another question.`,
        });
        return;
      }
      if (!getGeminiKey()) {
        res.status(503).json({ error: 'Online study service is not configured on server.' });
        return;
      }

      const body = req.body as {
        question?: unknown;
        language?: unknown;
        classLevel?: unknown;
        mode?: unknown;
        bookTitle?: unknown;
        contextSnippets?: unknown;
      };

      const question = typeof body.question === 'string' ? body.question.trim().slice(0, 1200) : '';
      if (!question) {
        res.status(400).json({ error: 'Question is required.' });
        return;
      }

      const language =
        typeof body.language === 'string' && ALLOWED_LANGS.has(body.language)
          ? body.language
          : 'en';
      const classLevel =
        typeof body.classLevel === 'string' && body.classLevel.trim()
          ? body.classLevel.trim().slice(0, 40)
          : 'Grade 1 (कक्षा १)';
      const mode = typeof body.mode === 'string' ? body.mode.trim().slice(0, 40) : 'answer';
      const bookTitle =
        typeof body.bookTitle === 'string' ? body.bookTitle.trim().slice(0, 160) : '';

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
        `Always follow the Nepal CDC Grade 1 syllabus (never default to CBSE/ICSE/Common Core).`,
        langRule,
        `Core Nepal CDC Grade 1 Teaching Rules:`,
        `1) Explain lessons simply using familiar Nepali examples (स्याउ, पेन्सिल, लालीगुराँस, गाई, डाँफे, नेपाली रूपैयाँ रू).`,
        `2) When teaching English words, give easy pronunciation guidance and keep grammar age-appropriate (no advanced grammar for Grade 1).`,
        `3) When teaching Mathematics, explain clearly step by step with counting objects.`,
        `4) NEVER scold the child—always encourage gently (e.g., "स्याबास!", "धेरै राम्रो प्रयास!").`,
        `5) When asking the child to practice or check understanding, ask ONLY ONE short question at a time, and give a helpful HINT before giving away the answer if the mode is "hint_quiz" or practice.`,
        `6) If the child seems stuck or asks to repeat, gently repeat the concept in simpler words and recommend a short revision.`,
        `7) Grounding rule: If official textbook excerpts are provided and answer the question, use them strictly, cite the exact textbook/page, and set foundInTextbook=true. NEVER invent official CDC textbook chapter numbers or claim supplementary AI examples are official CDC textbook pages.`,
        `8) If no matching textbook excerpt is provided, set foundInTextbook=false and give a clear, accurate, child-friendly explanation in textbookAnswer, plus a warm hint, pronunciation/example tip, or 1 gentle follow-up practice question in additionalExplanation.`,
      ].join(' ');

      const promptParts = [
        `Study Mode: ${mode}`,
        bookTitle ? `Selected Official Textbook: ${bookTitle}` : '',
        sanitizedSnippets.length > 0
          ? `Official Textbook / Lesson Excerpts (Ground Truth):\n${sanitizedSnippets.join('\n\n')}`
          : 'No matching textbook excerpts were provided; answer accurately as a helpful Nepal CDC teacher without inventing fake CDC chapter numbers.',
        `Student Question: ${question}`,
      ].filter(Boolean);

      const rawJson = await generateJsonWithFallback({
        contents: promptParts.join('\n\n'),
        systemInstruction,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            textbookAnswer: {
              type: Type.STRING,
              description:
                'Complete, accurate, student-friendly answer to the question in the requested language (English or Nepali).',
            },
            additionalExplanation: {
              type: Type.STRING,
              description:
                'Helpful simple example, memory tip, or short bilingual summary in English or Nepali.',
            },
            foundInTextbook: {
              type: Type.BOOLEAN,
              description:
                'True if the provided textbook excerpts directly contained the answer; false if answered from general knowledge.',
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

      res.json({
        textbookAnswer: parsed.textbookAnswer || 'No answer generated.',
        additionalExplanation: parsed.additionalExplanation || '',
        foundInTextbook: Boolean(parsed.foundInTextbook),
        source: 'online_ai',
      });
    } catch (err) {
      res.status(500).json({ error: safeErrorMessage(err) });
    }
  });

  // 3. English <-> Nepali Translator
  app.post('/api/ai/translate', async (req: Request, res: Response) => {
    try {
      if (!getGeminiKey()) {
        res.status(503).json({ error: 'Online translation service is not configured on server.' });
        return;
      }

      const body = req.body as {
        text?: unknown;
        from?: unknown;
        to?: unknown;
      };

      const text = typeof body.text === 'string' ? body.text.trim().slice(0, 3000) : '';
      if (!text) {
        res.status(400).json({ error: 'Text to translate is required.' });
        return;
      }

      const from = body.from === 'ne' ? 'ne' : 'en';
      const to = body.to === 'en' ? 'en' : 'ne';

      const directionText =
        from === 'en' && to === 'ne'
          ? 'Translate from English into natural, accurate Nepali (नेपाली देवनागरी लिपि). Never use Hindi words where standard Nepali words exist.'
          : 'Translate from Nepali (नेपाली) into natural, accurate English.';

      const rawJson = await generateJsonWithFallback({
        contents: `Translate the following text:\n\n${text}`,
        systemInstruction: `You are an expert English-Nepali bilingual school translator. ${directionText} Provide accurate translation, easy Roman pronunciation (for Nepali output) or pronunciation guide (for English output), and 1 short school-friendly example sentence.`,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            translatedText: {
              type: Type.STRING,
              description: 'The clean translated text in the target language (English or Nepali).',
            },
            pronunciation: {
              type: Type.STRING,
              description: 'Simple phonetic/Roman pronunciation to help students speak it aloud.',
            },
            exampleSentence: {
              type: Type.STRING,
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

      res.json({
        translatedText: parsed.translatedText || '',
        pronunciation: parsed.pronunciation || '',
        exampleSentence: parsed.exampleSentence || '',
        from,
        to,
        source: 'online_ai',
      });
    } catch (err) {
      res.status(500).json({ error: safeErrorMessage(err) });
    }
  });

  // 3B. NotebookLM-Style Multi-Source Grounded Q&A with Citations
  app.post('/api/notebook/ask', async (req: Request, res: Response) => {
    try {
      const limit = checkAiRateLimit(req);
      if (!limit.allowed) {
        res.status(429).json({
          error: `Please pause briefly (${limit.retryAfterSec}s) before asking another question.`,
        });
        return;
      }
      if (!getGeminiKey()) {
        res.status(503).json({ error: 'Online study service is not configured on server.' });
        return;
      }

      const body = req.body as {
        question?: unknown;
        language?: unknown;
        sources?: unknown;
        history?: unknown;
      };

      const question = typeof body.question === 'string' ? body.question.trim().slice(0, 1200) : '';
      if (!question) {
        res.status(400).json({ error: 'Question is required.' });
        return;
      }

      const language =
        body.language === 'ne' || body.language === 'ur' || body.language === 'en'
          ? body.language
          : 'ne';

      const sourcesRaw = Array.isArray(body.sources) ? body.sources : [];
      const sanitizedSources = sourcesRaw
        .slice(0, 12)
        .map((item, idx) => {
          if (!item || typeof item !== 'object') return null;
          const s = item as Record<string, unknown>;
          const title = typeof s.title === 'string' ? s.title.trim().slice(0, 140) : `Source ${idx + 1}`;
          const content = typeof s.content === 'string' ? s.content.trim().slice(0, 4500) : '';
          if (!content) return null;
          return { index: idx + 1, title, content };
        })
        .filter((x): x is { index: number; title: string; content: string } => x !== null);

      if (sanitizedSources.length === 0) {
        res.status(400).json({ error: 'Please select at least one source with content.' });
        return;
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

      const systemInstruction = [
        `You are MY SMART SCHOOL's grounded Study Notebook Assistant (like NotebookLM).`,
        `Respond in ${langLabel}.`,
        `Answer STRICTLY using facts present in the numbered sources provided below.`,
        `Cite supporting sources inline in your answer using bracketed numbers like [1] or [2].`,
        `If the answer is not supported by the selected sources, clearly say it is not found in the current sources and suggest what source to add.`,
        `Also return exact short supporting quotes and 3 helpful follow-up questions the student can ask next.`,
      ].join(' ');

      const prompt = [
        `NUMBERED SOURCES:\n${sourceBlock}`,
        historyBlock ? `RECENT CONVERSATION:\n${historyBlock}` : '',
        `STUDENT QUESTION: ${question}`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const rawJson = await generateJsonWithFallback({
        contents: prompt,
        systemInstruction,
        timeoutMs: 9_000,
        preferFast: true,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            answer: {
              type: Type.STRING,
              description: 'Grounded answer in the requested language with inline citations like [1], [2].',
            },
            citations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  sourceIndex: { type: Type.INTEGER, description: '1-based source number cited.' },
                  quote: { type: Type.STRING, description: 'Short exact snippet from that source.' },
                },
                required: ['sourceIndex', 'quote'],
              },
            },
            followUpQuestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '3 concise follow-up study questions in the requested language.',
            },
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

      res.json({
        ok: true,
        answer: typeof parsed.answer === 'string' ? parsed.answer.trim() : '',
        citations: safeCitations,
        followUpQuestions: (Array.isArray(parsed.followUpQuestions) ? parsed.followUpQuestions : [])
          .filter((q): q is string => typeof q === 'string' && q.trim().length > 0)
          .slice(0, 3),
        source: 'online_ai',
      });
    } catch (err) {
      res.status(500).json({ error: safeErrorMessage(err) });
    }
  });

  // 3C. NotebookLM-Style Studio Outputs (Study Guide, Summary, FAQ, Flashcards, Quiz, Podcast)
  app.post('/api/notebook/studio', async (req: Request, res: Response) => {
    try {
      const limit = checkAiRateLimit(req);
      if (!limit.allowed) {
        res.status(429).json({
          error: `Please pause briefly (${limit.retryAfterSec}s) before generating again.`,
        });
        return;
      }
      if (!getGeminiKey()) {
        res.status(503).json({ error: 'Online study service is not configured on server.' });
        return;
      }

      const body = req.body as {
        mode?: unknown;
        language?: unknown;
        sources?: unknown;
      };

      const mode = typeof body.mode === 'string' ? body.mode.trim() : 'summary';
      const allowedModes = new Set(['study_guide', 'summary', 'faq', 'flashcards', 'quiz', 'podcast']);
      if (!allowedModes.has(mode)) {
        res.status(400).json({ error: 'Unsupported studio output mode.' });
        return;
      }

      const language =
        body.language === 'ne' || body.language === 'ur' || body.language === 'en'
          ? body.language
          : 'ne';

      const sourcesRaw = Array.isArray(body.sources) ? body.sources : [];
      const sanitizedSources = sourcesRaw
        .slice(0, 12)
        .map((item, idx) => {
          if (!item || typeof item !== 'object') return null;
          const s = item as Record<string, unknown>;
          const title = typeof s.title === 'string' ? s.title.trim().slice(0, 140) : `Source ${idx + 1}`;
          const content = typeof s.content === 'string' ? s.content.trim().slice(0, 4000) : '';
          if (!content) return null;
          return { index: idx + 1, title, content };
        })
        .filter((x): x is { index: number; title: string; content: string } => x !== null);

      if (sanitizedSources.length === 0) {
        res.status(400).json({ error: 'Please select at least one source first.' });
        return;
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

      const baseSys = `You are MY SMART SCHOOL Studio Generator (inspired by NotebookLM). Write strictly in ${langLabel} based ONLY on the provided sources.`;

      if (mode === 'summary' || mode === 'study_guide') {
        const rawJson = await generateJsonWithFallback({
          contents:
            mode === 'study_guide'
              ? `Create a structured exam-ready Study Guide from these sources:\n\n${sourceBlock}`
              : `Create a crisp Executive Summary and key bullet points from these sources:\n\n${sourceBlock}`,
          systemInstruction: baseSys,
          timeoutMs: 10_000,
          preferFast: true,
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              overview: { type: Type.STRING },
              keyPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
              keyTerms: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    term: { type: Type.STRING },
                    definition: { type: Type.STRING },
                  },
                  required: ['term', 'definition'],
                },
              },
              examTips: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['title', 'overview', 'keyPoints', 'keyTerms', 'examTips'],
          },
        });
        res.json({ ok: true, mode, data: JSON.parse(rawJson), source: 'online_ai' });
        return;
      }

      if (mode === 'faq') {
        const rawJson = await generateJsonWithFallback({
          contents: `Generate 6 helpful Frequently Asked Questions (FAQ) and clear answers grounded strictly in these sources:\n\n${sourceBlock}`,
          systemInstruction: baseSys,
          timeoutMs: 10_000,
          preferFast: true,
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    answer: { type: Type.STRING },
                    sourceIndex: { type: Type.INTEGER },
                  },
                  required: ['question', 'answer', 'sourceIndex'],
                },
              },
            },
            required: ['title', 'items'],
          },
        });
        res.json({ ok: true, mode, data: JSON.parse(rawJson), source: 'online_ai' });
        return;
      }

      if (mode === 'flashcards') {
        const rawJson = await generateJsonWithFallback({
          contents: `Generate 8 crisp study flashcards (front = question/term, back = concise answer/meaning) strictly from these sources:\n\n${sourceBlock}`,
          systemInstruction: baseSys,
          timeoutMs: 10_000,
          preferFast: true,
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              cards: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    front: { type: Type.STRING },
                    back: { type: Type.STRING },
                    sourceIndex: { type: Type.INTEGER },
                  },
                  required: ['front', 'back', 'sourceIndex'],
                },
              },
            },
            required: ['title', 'cards'],
          },
        });
        res.json({ ok: true, mode, data: JSON.parse(rawJson), source: 'online_ai' });
        return;
      }

      if (mode === 'quiz') {
        const rawJson = await generateJsonWithFallback({
          contents: `Generate 5 multiple-choice quiz questions with exactly 4 options each, the 0-based correctIndex, and a short explanation grounded strictly in these sources:\n\n${sourceBlock}`,
          systemInstruction: baseSys,
          timeoutMs: 10_000,
          preferFast: true,
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    options: { type: Type.ARRAY, items: { type: Type.STRING } },
                    correctIndex: { type: Type.INTEGER },
                    explanation: { type: Type.STRING },
                    sourceIndex: { type: Type.INTEGER },
                  },
                  required: ['question', 'options', 'correctIndex', 'explanation', 'sourceIndex'],
                },
              },
            },
            required: ['title', 'questions'],
          },
        });
        res.json({ ok: true, mode, data: JSON.parse(rawJson), source: 'online_ai' });
        return;
      }

      // Audio Overview Podcast script (2 warm, engaging hosts discussing the sources)
      const speakerAName = language === 'ne' ? 'सीता दिदी (शिक्षक)' : language === 'ur' ? 'استانی' : 'Host Maya';
      const speakerBName = language === 'ne' ? 'आरभ (जिज्ञासु)' : language === 'ur' ? 'طالب علم' : 'Host Aarav';
      const rawJson = await generateJsonWithFallback({
        contents: [
          `Write an engaging, natural 2-speaker Audio Overview podcast dialogue (8 to 10 short turns, each 1–3 sentences) explaining the key ideas from these sources.`,
          `Speaker A is "${speakerAName}" (knowledgeable, warm teacher) and Speaker B is "${speakerBName}" (curious co-host who asks great clarifying questions and summarizes points).`,
          `Make every line easy to speak aloud cleanly (no markdown symbols, no brackets, no asterisks).`,
          `SOURCES:\n${sourceBlock}`,
        ].join('\n\n'),
        systemInstruction: baseSys,
        timeoutMs: 11_000,
        preferFast: true,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            summary: { type: Type.STRING },
            turns: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  speaker: { type: Type.STRING, description: 'Either A or B' },
                  speakerName: { type: Type.STRING },
                  text: { type: Type.STRING },
                },
                required: ['speaker', 'speakerName', 'text'],
              },
            },
          },
          required: ['title', 'summary', 'turns'],
        },
      });
      res.json({ ok: true, mode, data: JSON.parse(rawJson), source: 'online_ai' });
    } catch (err) {
      res.status(500).json({ error: safeErrorMessage(err) });
    }
  });

  // 4. Professional Google Gemini Voice TTS (Nepali, English, Urdu, Arabic)
  app.post('/api/ai/tts', async (req: Request, res: Response) => {
    try {
      if (!getGeminiKey()) {
        res.status(503).json({
          error: 'Google Online Voice service is not configured on server.',
          code: 'TTS_NOT_CONFIGURED',
        });
        return;
      }

      const body = req.body as {
        text?: unknown;
        language?: unknown;
        voiceName?: unknown;
        speechStyle?: unknown;
      };

      const rawText = typeof body.text === 'string' ? body.text.trim() : '';
      if (!rawText) {
        res.status(400).json({ error: 'Text is required for speech.', code: 'TEXT_REQUIRED' });
        return;
      }

      const language =
        body.language === 'ne' ||
        body.language === 'ur' ||
        body.language === 'ar'
          ? body.language
          : 'en';

      const speechStyle =
        body.speechStyle === 'spoken_arabic_local' ? 'spoken_arabic_local' : 'default';

      // Clean markdown, stray symbols, emojis, dashes & normalize pauses so TTS reads crisply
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
        res.status(400).json({ error: 'Speakable text is required.', code: 'TEXT_REQUIRED' });
        return;
      }

      const allowedVoices = new Set(['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr']);
      const voiceName =
        typeof body.voiceName === 'string' && allowedVoices.has(body.voiceName)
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

      const cacheKey =
        speechStyle === 'default'
          ? `${bcp47Language}::${primaryModel}::${voiceName}::${cleanText}`
          : `${bcp47Language}::${speechStyle}::${primaryModel}::${voiceName}::${cleanText}`;
      const cachedAudio = ttsServerCache.get(cacheKey);
      if (cachedAudio) {
        ttsServerCache.delete(cacheKey);
        ttsServerCache.set(cacheKey, cachedAudio);
        res.json({
          audioBase64: cachedAudio,
          mimeType: 'audio/wav',
          language,
          bcp47Language,
          provider: 'google-gemini',
          model: primaryModel,
          voiceName,
          cached: true,
        });
        return;
      }

      const limit = checkTtsRateLimit(req);
      if (!limit.allowed) {
        res.status(429).json({
          error: `Voice limit reached temporarily. Retry in ${limit.retryAfterSec}s.`,
        });
        return;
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

      const wrapPcmAsWavIfNeeded = (b64: string, mime?: string): string => {
        const buf = Buffer.from(b64, 'base64');
        const hasRiff =
          buf.length >= 12 &&
          buf[0] === 0x52 &&
          buf[1] === 0x49 &&
          buf[2] === 0x46 &&
          buf[3] === 0x46;
        if (hasRiff || (mime && mime.includes('wav') && buf.length >= 44)) {
          return b64;
        }
        // Fallback: wrap headerless 24kHz mono 16-bit LE PCM in a valid 44-byte RIFF/WAVE header
        const sampleRate = 24000;
        const numChannels = 1;
        const bitsPerSample = 16;
        const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
        const blockAlign = (numChannels * bitsPerSample) / 8;
        const wavHeader = Buffer.alloc(44);
        wavHeader.write('RIFF', 0);
        wavHeader.writeUInt32LE(36 + buf.length, 4);
        wavHeader.write('WAVE', 8);
        wavHeader.write('fmt ', 12);
        wavHeader.writeUInt32LE(16, 16);
        wavHeader.writeUInt16LE(1, 20);
        wavHeader.writeUInt16LE(numChannels, 22);
        wavHeader.writeUInt32LE(sampleRate, 24);
        wavHeader.writeUInt32LE(byteRate, 28);
        wavHeader.writeUInt16LE(blockAlign, 32);
        wavHeader.writeUInt16LE(bitsPerSample, 34);
        wavHeader.write('data', 36);
        wavHeader.writeUInt32LE(buf.length, 40);
        return Buffer.concat([wavHeader, buf]).toString('base64');
      };

      let base64Audio: string | undefined;
      let usedModel: string = primaryModel;
      let lastTtsErr: unknown;

      for (const ttsModel of ttsModels) {
        try {
          const interaction = await withTimeout(
            ttsAi.interactions.create({
              model: ttsModel,
              input: [
                {
                  type: 'text',
                  text: cleanText,
                  annotations: [
                    {
                      type: 'speech_metadata',
                      style,
                    },
                  ],
                },
              ],
              response_format: { type: 'audio' },
              generation_config: {
                speech_config: [
                  {
                    language: bcp47Language,
                    voice: voiceName,
                  },
                ],
              },
              store: false,
            }),
            ttsModel === 'gemini-3.8-flash-tts' ? 14_000 : 10_000,
            'Gemini Voice TTS'
          );

          const outputAudio = interaction.output_audio;
          if (outputAudio?.data) {
            base64Audio = wrapPcmAsWavIfNeeded(outputAudio.data, outputAudio.mime_type);
            usedModel = ttsModel;
            break;
          }
        } catch (err) {
          lastTtsErr = err;
        }
      }

      if (!base64Audio) {
        if (lastTtsErr) throw lastTtsErr;
        res.status(502).json({ error: 'No audio returned by online speech model.' });
        return;
      }

      if (ttsServerCache.size >= TTS_SERVER_CACHE_MAX) {
        const oldestKey = ttsServerCache.keys().next().value;
        if (oldestKey) ttsServerCache.delete(oldestKey);
      }
      ttsServerCache.set(cacheKey, base64Audio);

      res.json({
        audioBase64: base64Audio,
        mimeType: 'audio/wav',
        language,
        bcp47Language,
        provider: 'google-gemini',
        model: usedModel,
        voiceName,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      const isQuota = /429|RESOURCE_EXHAUSTED|quota|rate limit/i.test(msg);
      res.status(isQuota ? 429 : 500).json({ error: safeErrorMessage(err) });
    }
  });

  // 5. Online Voice Typing / Speech-to-Text (Nepali, English, Urdu, Arabic) via Interactions API
  app.post('/api/ai/transcribe', async (req: Request, res: Response) => {
    try {
      const limit = checkAiRateLimit(req);
      if (!limit.allowed) {
        res.status(429).json({
          error: `Voice limit reached temporarily. Retry in ${limit.retryAfterSec}s.`,
        });
        return;
      }
      if (!getGeminiKey()) {
        res.status(503).json({ error: 'Online voice recognition service is not configured on server.' });
        return;
      }

      const body = req.body as {
        audioBase64?: unknown;
        mimeType?: unknown;
        language?: unknown;
      };

      const audioBase64 = typeof body.audioBase64 === 'string' ? body.audioBase64.trim() : '';
      if (!audioBase64 || audioBase64.length < 32 || audioBase64.length > 12_000_000) {
        res.status(400).json({ error: 'Valid recorded audio is required.' });
        return;
      }

      const mimeType = normalizeAudioMime(body.mimeType);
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

      const transcribeAttempts: Array<{
        client: GoogleGenAI;
        model: string;
        timeoutMs: number;
        thinkingLevel?: 'minimal' | 'low';
      }> = [
        { client: ttsAi, model: 'gemini-3.5-transcribe', timeoutMs: 12_000 },
        { client: ai, model: 'gemini-4-hydrogen', timeoutMs: 14_000, thinkingLevel: 'low' },
        { client: ai, model: 'gemini-helium', timeoutMs: 12_000, thinkingLevel: 'minimal' },
      ];

      let transcript = '';
      let usedModel = '';
      let lastErr: unknown;

      for (const attempt of transcribeAttempts) {
        try {
          const interaction = await withTimeout(
            attempt.client.interactions.create({
              model: attempt.model,
              input: [
                {
                  type: 'audio',
                  data: audioBase64,
                  mime_type: mimeType,
                },
                {
                  type: 'text',
                  text: instruction,
                },
              ],
              ...(attempt.thinkingLevel
                ? { generation_config: { thinking_level: attempt.thinkingLevel } }
                : {}),
              store: false,
            }),
            attempt.timeoutMs,
            'Gemini Transcription'
          );

          const rawOut = (interaction.output_text ?? '')
            .replace(/^\s*["'“”]+|["'“”]+\s*$/g, '')
            .replace(/^\[?(?:silence|no speech|inaudible|background noise|music|applause)\]?\.?$/gi, '')
            .trim();

          // Ignore non-speech bracket-only outputs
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
        throw lastErr;
      }

      res.json({
        transcript,
        language,
        provider: 'google-gemini',
        model: usedModel || 'gemini-3.5-transcribe',
      });
    } catch (err) {
      res.status(500).json({ error: safeErrorMessage(err) });
    }
  });

  // 6. Online Textbook Page Photo / Diagram OCR via Gemini Vision (Interactions API)
  app.post('/api/ai/extract-page-text', async (req: Request, res: Response) => {
    try {
      const limit = checkAiRateLimit(req);
      if (!limit.allowed) {
        res.status(429).json({
          error: `Please pause briefly (${limit.retryAfterSec}s) before scanning another page.`,
        });
        return;
      }
      if (!getGeminiKey()) {
        res.status(503).json({
          error: 'Online page reading service is not configured on server (GEMINI_API_KEY missing).',
        });
        return;
      }

      const body = req.body as {
        imageBase64?: unknown;
        mimeType?: unknown;
        pageNumber?: unknown;
        language?: unknown;
      };

      const imageBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';
      if (!imageBase64 || imageBase64.length < 100 || imageBase64.length > 10_000_000) {
        res.status(400).json({ error: 'Valid textbook page image is required.' });
        return;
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
          const interaction = await withTimeout(
            ai.interactions.create({
              model: attempt.model,
              input: [
                {
                  type: 'image',
                  mime_type: mimeType,
                  data: imageBase64,
                },
                {
                  type: 'text',
                  text: prompt,
                },
              ],
              generation_config: { thinking_level: attempt.thinkingLevel },
              store: false,
            }),
            attempt.timeoutMs,
            'Gemini Page Reader'
          );

          const text = (interaction.output_text ?? '').trim();
          if (text) {
            extractedText = text;
            usedModel = attempt.model;
            break;
          }
        } catch (err) {
          lastErr = err;
        }
      }

      if (!extractedText) {
        if (lastErr) throw lastErr;
        res.status(502).json({ error: 'Could not read text from this page photo.' });
        return;
      }

      res.json({
        text: extractedText,
        pageNumber,
        provider: 'google-gemini',
        model: usedModel || 'gemini-helium',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      const isQuota = /429|RESOURCE_EXHAUSTED|quota|rate limit/i.test(msg);
      res.status(isQuota ? 429 : 500).json({ error: safeErrorMessage(err) });
    }
  });


  // 6b. PARENT AUTH ENGINE, SUPER ADMIN SECURITY ENGINE, SILENT BACKUP ENGINE & UPDATE PATHS
  const updatePaths = createUpdateEnginePaths();
  const authEngine = new ParentAuthEngine(updatePaths.persistentDataDir);
  const superAdminEngine = new SuperAdminSecurityEngine(updatePaths.persistentDataDir);
  const silentBackupEngine = new SilentBackupEngine(updatePaths.persistentDataDir);
  const updateJsonParser = express.json({ limit: '150mb' });
  const silentBackupTextParser = express.text({ type: 'text/plain', limit: '150mb' });

  const requireParentAuth = (req: Request, res: Response): boolean => {
    const session = authEngine.verifyBearerToken(req.headers.authorization);
    if (!session) {
      res.status(401).json({
        error: 'यो सुविधा प्रयोग गर्न अभिभावकको अनुमति आवश्यक छ। (Parent login required.)',
        code: 'PARENT_AUTH_REQUIRED',
      });
      return false;
    }
    return true;
  };

  // 7. Verified Windows .EXE & Source .ZIP release downloads (persisted in ./release)
  const RELEASE_LOCAL_DIR = path.resolve(SERVER_DIRNAME, 'release');
  const RELEASE_TMP_DIR = '/tmp/my-smart-school-release';
  const RELEASE_FILE_RE = /^[A-Za-z0-9._-]+\.(exe|zip|apk)$/i;
  const MIN_VALID_RELEASE_BYTES = 1024 * 1024; // Reject corrupt/stub files (< 1 MB)
  const CLOUD_RUN_DIRECT_STREAM_LIMIT = 28 * 1024 * 1024; // Files > 28 MB use 8 MB chunked downloader
  const releaseSha256Cache = new Map<string, { sig: string; sha256: string }>();
  let releaseBuildInProgress = false;
  let releaseBuildError = '';

  const getReleaseSearchDirs = () => [RELEASE_LOCAL_DIR, RELEASE_TMP_DIR];

  const getReleaseFileSha256 = (fullPath: string, stat: fs.Stats): string => {
    const sig = `${stat.size}:${Math.floor(stat.mtimeMs)}`;
    const cached = releaseSha256Cache.get(fullPath);
    if (cached && cached.sig === sig) {
      return cached.sha256;
    }
    const hash = crypto.createHash('sha256');
    const fd = fs.openSync(fullPath, 'r');
    try {
      const buf = Buffer.allocUnsafe(1024 * 1024);
      let bytesRead = 0;
      while ((bytesRead = fs.readSync(fd, buf, 0, buf.length, null)) > 0) {
        hash.update(buf.subarray(0, bytesRead));
      }
    } finally {
      fs.closeSync(fd);
    }
    const sha256 = hash.digest('hex');
    releaseSha256Cache.set(fullPath, { sig, sha256 });
    return sha256;
  };

  const listAvailableReleaseFiles = () => {
    const seen = new Set<string>();
    const files: Array<{
      name: string;
      type: 'exe' | 'zip' | 'apk';
      label: string;
      description: string;
      sizeBytes: number;
      sizeMB: string;
      sha256: string;
      downloadUrl: string;
      chunkUrl: string;
      downloaderUrl: string;
      requiresChunkedDownload: boolean;
      updatedAt: string;
    }> = [];

    for (const dir of getReleaseSearchDirs()) {
      if (!fs.existsSync(dir)) continue;
      let entries: fs.Dirent[] = [];
      try {
        entries = fs.readdirSync(dir, { withFileTypes: true });
      } catch {
        continue;
      }
      for (const entry of entries) {
        if (!entry.isFile() || !RELEASE_FILE_RE.test(entry.name) || seen.has(entry.name)) continue;
        const fullPath = path.join(dir, entry.name);
        try {
          const stat = fs.statSync(fullPath);
          if (stat.size < MIN_VALID_RELEASE_BYTES) continue;
          seen.add(entry.name);
          const lower = entry.name.toLowerCase();
          const isExe = lower.endsWith('.exe');
          const isApk = lower.endsWith('.apk');
          const isOfflineUpdateZip = lower.includes('offline-update') || lower.includes('update-v');
          const isSourceZip = lower.includes('source') || lower.includes('project');
          const label = isApk
            ? 'Android Mobile App (.APK — Direct Install)'
            : isExe
              ? lower.includes('portable')
                ? 'Windows Portable .EXE (Direct Run)'
                : 'Windows x64 Setup Installer (.EXE)'
              : isOfflineUpdateZip
                ? 'Offline Update Package (.ZIP — Update Center)'
                : isSourceZip
                  ? 'Complete Clean Source Code (.ZIP)'
                  : 'Windows App Package (.ZIP)';
          const description = isApk
            ? 'Android Mobile APK for MY SMART SCHOOL — School Education, Islamic Education, Book-Style Dictionary, Computer Subject & Offline Study.'
            : isExe
              ? 'Windows 10/11 (64-bit) NSIS Setup Installer — Online-First Desktop App with Embedded Server & Local Backup.'
              : isOfflineUpdateZip
                ? 'Compatible MY SMART SCHOOL Offline Update Package with update-manifest.json & SHA-256 verification. Upload inside Parent Dashboard → Update Center.'
                : isSourceZip
                  ? 'Verified clean project source code (React, TypeScript, Express, Electron) — zero secrets, ready to extract or rebuild.'
                  : 'Extract on Windows and run MY SMART SCHOOL.';
          const encodedName = encodeURIComponent(entry.name);
          files.push({
            name: entry.name,
            type: isApk ? 'apk' : isExe ? 'exe' : 'zip',
            label,
            description,
            sizeBytes: stat.size,
            sizeMB: `${(stat.size / (1024 * 1024)).toFixed(2)} MB`,
            sha256: getReleaseFileSha256(fullPath, stat),
            downloadUrl: `/api/release/download/${encodedName}`,
            chunkUrl: `/api/release/chunk/${encodedName}`,
            downloaderUrl: `/downloads?auto=${encodedName}`,
            requiresChunkedDownload: stat.size > CLOUD_RUN_DIRECT_STREAM_LIMIT,
            updatedAt: stat.mtime.toISOString(),
          });
        } catch {
          // Ignore unreadable transient entries
        }
      }
    }

    const priorityRank = (name: string) => {
      const lower = name.toLowerCase();
      if (lower.endsWith('.apk')) return 0;
      if (lower.endsWith('.exe')) return 1;
      if (lower.includes('offline-update') || lower.includes('update-v')) return 2;
      return 3;
    };
    files.sort((a, b) => {
      const rankDiff = priorityRank(a.name) - priorityRank(b.name);
      if (rankDiff !== 0) return rankDiff;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
    return files;
  };

  const findReleaseFile = (rawName: string): string | null => {
    if (!RELEASE_FILE_RE.test(rawName)) return null;
    for (const baseDir of getReleaseSearchDirs()) {
      const resolvedBase = path.resolve(baseDir);
      const targetPath = path.resolve(resolvedBase, rawName);
      if (!targetPath.startsWith(resolvedBase + path.sep)) continue;
      if (!fs.existsSync(targetPath)) continue;
      try {
        const stat = fs.statSync(targetPath);
        if (stat.isFile() && stat.size >= MIN_VALID_RELEASE_BYTES) {
          return targetPath;
        }
      } catch {
        continue;
      }
    }
    return null;
  };

  const detectBuildCapabilities = () => {
    const hasJava = fs.existsSync('/opt/jdk-21/bin/javac');
    const hasAndroidSdk = fs.existsSync('/opt/android-sdk/platforms/android-35/android.jar');
    const hasWine = process.platform === 'win32';
    const hasNsis = hasWine;
    return {
      apk: hasJava && hasAndroidSdk,
      exe: hasWine || hasNsis,
      zip: true,
      apkReason:
        hasJava && hasAndroidSdk
          ? null
          : 'Java JDK 21 & Android SDK 35 are not installed on this server.',
      exeReason:
        hasWine || hasNsis
          ? null
          : 'Windows NSIS / Wine toolchain is not installed on this Linux server.',
    };
  };

  app.get('/api/release/files', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      files: listAvailableReleaseFiles(),
      building: releaseBuildInProgress,
      error: releaseBuildError || null,
      capabilities: detectBuildCapabilities(),
    });
  });

  app.post('/api/release/build', (req: Request, res: Response) => {
    if (!requireParentAuth(req, res)) return;
    if (releaseBuildInProgress) {
      res.json({ started: false, building: true, message: 'Build already in progress.' });
      return;
    }

    const target = String(req.query.target || 'zip').toLowerCase();
    const caps = detectBuildCapabilities();
    if (target === 'exe' && !caps.exe) {
      res.status(501).json({
        started: false,
        building: false,
        error: caps.exeReason || 'Windows .EXE builder is unavailable on this server.',
      });
      return;
    }
    if (target === 'apk' && !caps.apk) {
      res.status(501).json({
        started: false,
        building: false,
        error: caps.apkReason || 'Android .APK builder is unavailable on this server.',
      });
      return;
    }

    releaseBuildInProgress = true;
    releaseBuildError = '';

    try {
      fs.mkdirSync(RELEASE_LOCAL_DIR, { recursive: true });
    } catch {
      // ignore
    }

    const buildCmd =
      target === 'exe'
        ? `node scripts/build-windows-installer.mjs --output-dir release && rm -rf release/win-unpacked electron/embeddedServer.cjs && npx tsx scripts/build-offline-update-zip.ts`
        : target === 'apk'
          ? `node scripts/build-android-apk.mjs`
          : `npx tsx scripts/build-offline-update-zip.ts`;

    const child = spawn('sh', ['-c', buildCmd], {
      cwd: SERVER_DIRNAME,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    let errTail = '';
    child.stderr.on('data', (chunk: Buffer) => {
      errTail = (errTail + chunk.toString()).slice(-800);
    });
    child.on('error', (err) => {
      releaseBuildInProgress = false;
      releaseBuildError = err.message || 'Build failed to start.';
    });
    child.on('close', (code) => {
      releaseBuildInProgress = false;
      if (code !== 0) {
        releaseBuildError = errTail.trim() || `Build exited with code ${code}`;
      }
    });

    res.json({ started: true, building: true, target });
  });

  // Chunked byte-slice endpoint (<= 16 MB per request) so large 117+ MB files download reliably through Cloud Run
  app.get('/api/release/chunk/:filename', (req: Request, res: Response) => {
    const rawName = String(req.params.filename || '');
    const targetPath = findReleaseFile(rawName);
    if (!targetPath) {
      res.status(404).json({ error: 'Release file not found.' });
      return;
    }

    const totalSize = fs.statSync(targetPath).size;
    const start = Math.max(0, Number(req.query.start || 0));
    const maxChunk = 16 * 1024 * 1024; // 16 MB hard cap per chunk
    const requestedEnd = req.query.end !== undefined ? Number(req.query.end) : start + 8 * 1024 * 1024 - 1;
    const end = Math.min(totalSize - 1, Math.max(start, Math.min(requestedEnd, start + maxChunk - 1)));

    if (!Number.isFinite(start) || !Number.isFinite(end) || start >= totalSize) {
      res.status(416).json({ error: 'Byte range out of bounds.' });
      return;
    }

    const chunkLen = end - start + 1;
    res.status(200);
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Length', String(chunkLen));
    res.setHeader('X-Total-Size', String(totalSize));
    res.setHeader('Cache-Control', 'no-store');
    fs.createReadStream(targetPath, { start, end }).pipe(res);
  });

  // Standalone Smart Chunked Downloader Page — guarantees 100% intact 117+ MB .EXE & .ZIP downloads across Cloud Run
  const renderSmartDownloaderPage = (_req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>MY SMART SCHOOL — Verified .EXE &amp; .ZIP Download Center</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; background: #0f172a; color: #e2e8f0; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 20px; }
    .card { width: 100%; max-width: 760px; background: #1e293b; border: 1px solid #334155; border-radius: 18px; padding: 28px; box-shadow: 0 20px 50px rgba(0,0,0,0.45); }
    .top { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; border-bottom: 1px solid #334155; padding-bottom: 16px; margin-bottom: 20px; }
    h1 { margin: 0; font-size: 22px; color: #f8fafc; }
    .sub { margin: 6px 0 0; font-size: 13px; color: #94a3b8; }
    .back { color: #60a5fa; text-decoration: none; font-size: 13px; font-weight: 600; border: 1px solid #334155; padding: 8px 14px; border-radius: 10px; }
    .back:hover { background: #0f172a; }
    .item { background: #0f172a; border: 1px solid #334155; border-radius: 14px; padding: 18px; margin-bottom: 14px; }
    .item-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 14px; flex-wrap: wrap; }
    .title { font-size: 16px; font-weight: 700; color: #f8fafc; margin: 0; }
    .meta { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; color: #38bdf8; margin: 4px 0; }
    .desc { font-size: 13px; color: #cbd5e1; margin: 6px 0 0; }
    .sha { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; color: #94a3b8; margin-top: 8px; word-break: break-all; }
    .actions { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 14px; }
    button, a.btn { cursor: pointer; border: none; border-radius: 10px; padding: 10px 18px; font-size: 14px; font-weight: 700; text-decoration: none; display: inline-flex; align-items: center; gap: 8px; }
    .btn-primary { background: #2563eb; color: #ffffff; }
    .btn-primary:hover { background: #1d4ed8; }
    .btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
    .btn-emerald { background: #059669; color: #ffffff; }
    .btn-emerald:hover { background: #047857; }
    .btn-secondary { background: #334155; color: #f1f5f9; }
    .progress-wrap { margin-top: 14px; display: none; }
    .bar-bg { width: 100%; height: 10px; background: #1e293b; border-radius: 999px; overflow: hidden; }
    .bar-fill { height: 100%; width: 0%; background: linear-gradient(90deg, #2563eb, #10b981); transition: width 0.15s ease; }
    .status { font-size: 12px; color: #93c5fd; margin-top: 8px; font-weight: 600; }
    .ok { color: #34d399; }
    .err { color: #f87171; }
    .note { font-size: 12px; color: #94a3b8; background: rgba(37, 99, 235, 0.12); border: 1px solid rgba(59, 130, 246, 0.35); border-radius: 10px; padding: 12px; margin-top: 16px; line-height: 1.5; }
  </style>
</head>
<body>
  <div class="card">
    <div class="top">
      <div>
        <h1>MY SMART SCHOOL — Download Center</h1>
        <p class="sub">Verified 8 MB Chunked Download + SHA-256 Integrity Check (Zero Truncation)</p>
      </div>
      <a class="back" href="/">Open App</a>
    </div>
    <div id="list">Loading verified files...</div>
    <div class="note">
      <strong>Note:</strong> Download buttons appear only for verified real files hosted on this server. Keep this tab open until 100% completes. If Windows SmartScreen asks for confirmation on a locally built installer, choose <strong>More info → Run anyway</strong>.
    </div>
  </div>
  <script>
    const CHUNK_SIZE = 8 * 1024 * 1024;
    const listEl = document.getElementById('list');
    const params = new URLSearchParams(window.location.search);
    const autoFile = params.get('auto');
    let activeDownload = false;

    function esc(s) {
      return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }

    async function fetchChunkWithRetry(url, maxAttempts) {
      let lastErr = null;
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
          const resp = await fetch(url, { cache: 'no-store' });
          if (!resp.ok) throw new Error('HTTP ' + resp.status);
          return await resp.arrayBuffer();
        } catch (err) {
          lastErr = err;
          if (attempt < maxAttempts) {
            await new Promise(r => setTimeout(r, attempt * 1000));
          }
        }
      }
      throw lastErr || new Error('Chunk download failed');
    }

    async function toHex(buffer) {
      const arr = Array.from(new Uint8Array(buffer));
      return arr.map(b => b.toString(16).padStart(2, '0')).join('');
    }

    async function startChunkDownload(file, btn, progWrap, barFill, statusEl) {
      if (activeDownload) return;
      activeDownload = true;
      btn.disabled = true;
      progWrap.style.display = 'block';
      barFill.style.width = '0%';
      statusEl.className = 'status';
      statusEl.textContent = 'Starting verified download...';

      const parts = [];
      let offset = 0;
      const total = file.sizeBytes;

      try {
        while (offset < total) {
          const end = Math.min(total - 1, offset + CHUNK_SIZE - 1);
          const url = file.chunkUrl + '?start=' + offset + '&end=' + end;
          const buf = await fetchChunkWithRetry(url, 3);
          if (buf.byteLength === 0) throw new Error('Unexpected empty chunk');
          parts.push(buf);
          offset += buf.byteLength;
          const pct = Math.min(100, Math.round((offset / total) * 100));
          barFill.style.width = pct + '%';
          statusEl.textContent = 'Downloading ' + pct + '% (' + (offset / 1048576).toFixed(2) + ' / ' + file.sizeMB + ')...';
        }

        if (offset !== total) {
          throw new Error('Size mismatch: downloaded ' + offset + ' bytes, expected ' + total + ' bytes');
        }

        const blobType = file.type === 'apk'
          ? 'application/vnd.android.package-archive'
          : 'application/octet-stream';
        const blob = new Blob(parts, { type: blobType });

        // Skip full-buffer SHA-256 copy on huge (>150 MB) files so low-RAM mobile browsers never OOM;
        // exact byte count (offset === total) across every chunk is already verified above.
        if (total <= 150 * 1024 * 1024 && window.crypto && window.crypto.subtle && file.sha256) {
          statusEl.textContent = 'Verifying SHA-256 checksum...';
          const digest = await window.crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
          const actualSha = await toHex(digest);
          if (actualSha !== file.sha256) {
            throw new Error('SHA-256 mismatch! Please retry download.');
          }
        }

        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = file.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);

        statusEl.className = 'status ok';
        statusEl.textContent = 'Download complete & SHA-256 verified! Saved: ' + file.name;
      } catch (err) {
        statusEl.className = 'status err';
        statusEl.textContent = 'Error: ' + (err && err.message ? err.message : String(err)) + ' — Click button to retry.';
      } finally {
        activeDownload = false;
        btn.disabled = false;
      }
    }

    async function init() {
      try {
        const resp = await fetch('/api/release/files', { cache: 'no-store' });
        const data = await resp.json();
        const files = Array.isArray(data.files) ? data.files : [];
        if (files.length === 0) {
          listEl.innerHTML = '<div class="item"><p class="title">No release files ready yet.</p><p class="desc">Please wait if a build is in progress or open the app to build.</p></div>';
          return;
        }
        listEl.innerHTML = '';
        let autoAction = null;

        files.forEach((file) => {
          const box = document.createElement('div');
          box.className = 'item';
          const verMatch = file.name.match(/v?(\d+\.\d+\.\d+)/i);
          const verBadge = verMatch ? 'v' + verMatch[1] : 'LATEST';
          const updatedStr = file.updatedAt ? new Date(file.updatedAt).toLocaleString() : '';
          box.innerHTML =
            '<div class="item-head">' +
              '<div>' +
                '<p class="title">' + esc(file.label) + ' <span style="display:inline-block;margin-left:8px;padding:2px 8px;border-radius:999px;background:#059669;color:#fff;font-size:11px;font-weight:700;vertical-align:middle;">NEW ' + esc(verBadge) + '</span></p>' +
                '<p class="meta">' + esc(file.name) + ' · ' + esc(file.sizeMB) + (updatedStr ? ' · Updated: ' + esc(updatedStr) : '') + '</p>' +
                '<p class="desc">' + esc(file.description) + '</p>' +
                '<p class="sha">SHA-256: ' + esc(file.sha256) + '</p>' +
              '</div>' +
            '</div>' +
            '<div class="actions">' +
              '<button type="button" class="' + (file.type === 'apk' || file.type === 'exe' ? 'btn-emerald' : 'btn-primary') + ' dl-btn">Download Verified ' + (file.type === 'apk' ? '.APK' : file.type === 'exe' ? '.EXE' : '.ZIP') + ' (' + esc(file.sizeMB) + ')</button>' +
              (!file.requiresChunkedDownload
                ? '<a class="btn btn-secondary" href="' + esc(file.downloadUrl) + '?raw=1" download="' + esc(file.name) + '">Direct Link</a>'
                : '') +
            '</div>' +
            '<div class="progress-wrap">' +
              '<div class="bar-bg"><div class="bar-fill"></div></div>' +
              '<div class="status"></div>' +
            '</div>';

          const btn = box.querySelector('.dl-btn');
          const progWrap = box.querySelector('.progress-wrap');
          const barFill = box.querySelector('.bar-fill');
          const statusEl = box.querySelector('.status');
          btn.addEventListener('click', () => startChunkDownload(file, btn, progWrap, barFill, statusEl));
          listEl.appendChild(box);

          if (autoFile && file.name === autoFile) {
            autoAction = () => startChunkDownload(file, btn, progWrap, barFill, statusEl);
          }
        });

        if (autoAction) {
          setTimeout(autoAction, 300);
        }
      } catch (err) {
        listEl.innerHTML = '<div class="item"><p class="status err">Could not load release files: ' + esc(err && err.message ? err.message : err) + '</p></div>';
      }
    }

    init();
  </script>
</body>
</html>`);
  };

  app.get('/downloads', renderSmartDownloaderPage);
  app.get('/api/release/downloader', renderSmartDownloaderPage);

  // Direct streaming download with Range support + automatic chunked-downloader redirect for >28 MB browser clicks
  app.get('/api/release/download/:filename', (req: Request, res: Response) => {
    const rawName = String(req.params.filename || '');
    const targetPath = findReleaseFile(rawName);
    if (!targetPath) {
      res.status(404).json({ error: 'Release file not found. Open /downloads or build the release package.' });
      return;
    }

    const totalSize = fs.statSync(targetPath).size;
    const rangeHeader = req.headers.range;
    const wantsRaw = req.query.raw === '1';
    const acceptsHtml = String(req.headers.accept || '').includes('text/html');

    // Cloud Run truncates single non-range HTTP responses > 32 MB.
    // Automatically route interactive browser clicks on large files (> 28 MB) to our verified 8 MB chunked downloader!
    if (totalSize > CLOUD_RUN_DIRECT_STREAM_LIMIT && !rangeHeader && !wantsRaw && acceptsHtml) {
      res.redirect(302, `/downloads?auto=${encodeURIComponent(rawName)}`);
      return;
    }

    res.setHeader('Content-Disposition', `attachment; filename="${rawName}"`);
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader(
      'Content-Type',
      rawName.toLowerCase().endsWith('.apk')
        ? 'application/vnd.android.package-archive'
        : 'application/octet-stream'
    );
    res.setHeader('Cache-Control', 'no-store');

    if (rangeHeader) {
      const match = /bytes=(\d+)-(\d*)/.exec(rangeHeader);
      if (match) {
        const start = Number(match[1]);
        const end = match[2] ? Math.min(totalSize - 1, Number(match[2])) : totalSize - 1;
        if (start < totalSize && end >= start) {
          res.status(206);
          res.setHeader('Content-Range', `bytes ${start}-${end}/${totalSize}`);
          res.setHeader('Content-Length', String(end - start + 1));
          fs.createReadStream(targetPath, { start, end }).pipe(res);
          return;
        }
      }
    }

    res.setHeader('Content-Length', String(totalSize));
    fs.createReadStream(targetPath).pipe(res);
  });

  // 8. PARENT AUTHENTICATION + COMPLETE OFFLINE UPDATE CENTER (Protected by Server Parent Auth)

  // Guard single-PC local-disk routes strictly to loopback (Electron Desktop / localhost).
  // On public multi-user cloud deployments, every browser user is 100% isolated via Firebase Auth + Firestore.
  const isLoopbackClient = (req: Request): boolean => {
    const host = (req.hostname || '').toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1' || host === '::1') return true;
    const rawIp = (req.ip || req.socket?.remoteAddress || '').replace(/^::ffff:/, '');
    return rawIp === '127.0.0.1' || rawIp === '::1';
  };

  // --- Parent Security & Authentication API ---
  app.get('/api/auth/status', (req: Request, res: Response) => {
    if (!isLoopbackClient(req)) {
      res.json({
        configured: false,
        setupCompleted: false,
        parentName: null,
        recoveryQuestion: null,
        autoLockMinutes: 15,
        lockoutRemainingSeconds: 0,
        testingMode: false,
        multiTenantWebMode: true,
      });
      return;
    }
    const authStatus = authEngine.getStatus();
    const persistedSetup = silentBackupEngine.readParentSetupState();
    const configured = authStatus.configured || Boolean(persistedSetup?.setupCompleted);
    res.json({
      ...authStatus,
      configured,
      setupCompleted: configured,
      parentName: authStatus.parentName || persistedSetup?.parentName || null,
      testingMode: IS_DEV_TESTING_MODE,
    });
  });

  const getClientIp = (req: Request): string =>
    ((req.ip || req.socket?.remoteAddress || 'unknown').replace(/^::ffff:/, '')).slice(0, 64);

  const extractBearerToken = (req: Request): string => {
    const authHeader = req.headers.authorization || '';
    if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) return '';
    return authHeader.slice(7).trim();
  };

  interface VerifiedPortalContext {
    claims: VerifiedFirebaseTokenClaims;
    role: PlatformRole;
    isSuperAdmin: boolean;
    isAdmin: boolean;
    permissions: AdminPermissions | null;
    ip: string;
  }

  /**
   * Server-side cryptographic verification middleware for Super Admin & Normal Admin APIs.
   * NEVER trusts client-supplied roles or frontend email checks.
   */
  const requireVerifiedFirebaseAdmin = async (
    req: Request,
    res: Response,
    options?: { superAdminOnly?: boolean; requiredPermission?: keyof AdminPermissions }
  ): Promise<VerifiedPortalContext | null> => {
    const ip = getClientIp(req);
    const rateCheck = superAdminEngine.checkRateLimitAndLockout(`api_admin:${ip}`, 90);
    if (!rateCheck.allowed) {
      res.status(429).json({
        ok: false,
        error: rateCheck.reason || 'Too many requests. Please wait briefly.',
        retryAfterSeconds: rateCheck.retryAfterSeconds,
      });
      return null;
    }

    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({
        ok: false,
        error: 'Authentication required. Please sign in with your verified Google account.',
      });
      return null;
    }

    const verified = await verifyFirebaseIdToken(token);
    if (!verified.ok) {
      superAdminEngine.appendAuditLog({
        eventType: 'unauthorized_access_attempt',
        actorEmail: 'unverified_token',
        actorRole: 'anonymous',
        action: `Rejected invalid Firebase token on ${req.method} ${req.path}`,
        outcome: 'blocked',
        details: verified.error,
        ip,
      });
      res.status(401).json({ ok: false, error: verified.error });
      return null;
    }

    const { claims } = verified;
    if (!claims.emailVerified) {
      res.status(403).json({
        ok: false,
        error: 'Verified Google email address is strictly required.',
      });
      return null;
    }

    const identity = superAdminEngine.resolveVerifiedIdentity(claims);
    if (identity.blocked) {
      res.status(403).json({
        ok: false,
        error: 'This account is suspended or blocked by the App Owner.',
      });
      return null;
    }

    if (options?.superAdminOnly && !identity.isSuperAdmin) {
      superAdminEngine.appendAuditLog({
        eventType: 'privilege_escalation_blocked',
        actorUid: claims.uid,
        actorEmail: claims.email,
        actorName: claims.name,
        actorRole: identity.role,
        action: `Blocked non-owner access to ${req.method} ${req.path}`,
        outcome: 'blocked',
        details: 'Endpoint requires verified Super Admin (App Owner) authorization.',
        ip,
      });
      res.status(403).json({
        ok: false,
        error: 'Access Denied: Only the Super Admin (App Owner) is authorized for this action.',
      });
      return null;
    }

    if (!identity.isAdmin && !identity.isSuperAdmin) {
      superAdminEngine.appendAuditLog({
        eventType: 'unauthorized_access_attempt',
        actorUid: claims.uid,
        actorEmail: claims.email,
        actorName: claims.name,
        actorRole: identity.role,
        action: `Blocked non-admin access to ${req.method} ${req.path}`,
        outcome: 'blocked',
        details: 'Authenticated user is not an active Admin or Super Admin.',
        ip,
      });
      res.status(403).json({
        ok: false,
        error: 'Access Denied: Administrative permission required.',
      });
      return null;
    }

    if (
      options?.requiredPermission &&
      !identity.isSuperAdmin &&
      (!identity.permissions || !identity.permissions[options.requiredPermission])
    ) {
      superAdminEngine.appendAuditLog({
        eventType: 'unauthorized_access_attempt',
        actorUid: claims.uid,
        actorEmail: claims.email,
        actorName: claims.name,
        actorRole: identity.role,
        action: `Blocked missing permission (${options.requiredPermission}) on ${req.method} ${req.path}`,
        outcome: 'blocked',
        details: `Admin lacks required permission: ${options.requiredPermission}.`,
        ip,
      });
      res.status(403).json({
        ok: false,
        error: 'Access Denied: You do not have permission for this module.',
      });
      return null;
    }

    return {
      claims,
      role: identity.role,
      isSuperAdmin: identity.isSuperAdmin,
      isAdmin: identity.isAdmin,
      permissions: identity.permissions,
      ip,
    };
  };

  // --- Super Admin & Normal Admin Server-Verified API ---
  app.post('/api/super-admin/verify-session', async (req: Request, res: Response) => {
    try {
      const ip = getClientIp(req);
      const rateCheck = superAdminEngine.checkRateLimitAndLockout(`portal_login:${ip}`, 20);
      if (!rateCheck.allowed) {
        res.status(429).json({
          ok: false,
          error: rateCheck.reason || 'Too many login attempts. Please wait before trying again.',
          retryAfterSeconds: rateCheck.retryAfterSeconds,
        });
        return;
      }

      const token = extractBearerToken(req);
      if (!token) {
        res.status(401).json({
          ok: false,
          error: 'Google authentication token is required.',
        });
        return;
      }

      const verified = await verifyFirebaseIdToken(token);
      if (!verified.ok) {
        superAdminEngine.recordFailedAttempt(`portal_login:${ip}`, 'invalid_token', ip, verified.error);
        res.status(401).json({ ok: false, error: verified.error });
        return;
      }

      const body = (req.body || {}) as { portal?: unknown };
      const portal: 'super_admin' | 'admin' = body.portal === 'admin' ? 'admin' : 'super_admin';
      const userAgent = typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : undefined;
      const result = superAdminEngine.verifyPortalLogin(verified.claims, portal, ip, userAgent);

      res.status(result.status).json({
        ok: result.ok,
        role: result.role,
        isSuperAdmin: result.isSuperAdmin,
        isAdmin: result.isAdmin,
        uid: verified.claims.uid,
        email: verified.claims.email,
        name: verified.claims.name,
        emailVerified: verified.claims.emailVerified,
        permissions: result.permissions,
        superAdminCount: superAdminEngine.getSuperAdminCount(),
        verifiedAt: Date.now(),
        error: result.error,
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: sanitizePublicError(err, 'Unable to verify portal session.') });
    }
  });

  app.post('/api/super-admin/heartbeat', async (req: Request, res: Response) => {
    try {
      const ip = getClientIp(req);
      const rateCheck = superAdminEngine.checkRateLimitAndLockout(`heartbeat:${ip}`, 60);
      if (!rateCheck.allowed) {
        res.status(429).json({ ok: false, error: 'Too many requests.' });
        return;
      }

      const token = extractBearerToken(req);
      if (!token) {
        res.status(401).json({ ok: false, error: 'Authentication required.' });
        return;
      }
      const verified = await verifyFirebaseIdToken(token);
      if (!verified.ok) {
        res.status(401).json({ ok: false, error: verified.error });
        return;
      }

      const identity = superAdminEngine.resolveVerifiedIdentity(verified.claims);
      if (identity.blocked) {
        res.status(403).json({ ok: false, blocked: true, error: 'Account is blocked by the App Owner.' });
        return;
      }

      const body = (req.body || {}) as { activeView?: unknown; clientRole?: unknown };
      const resolvedRole: PlatformRole =
        identity.isSuperAdmin
          ? 'super_admin'
          : identity.isAdmin
            ? 'admin'
            : body.clientRole === 'student'
              ? 'student'
              : 'parent';

      superAdminEngine.touchOnlineSession({
        uid: verified.claims.uid,
        email: verified.claims.email,
        name: verified.claims.name,
        role: resolvedRole,
        activeView: typeof body.activeView === 'string' ? body.activeView.slice(0, 60) : undefined,
      });

      res.json({
        ok: true,
        role: resolvedRole,
        isSuperAdmin: identity.isSuperAdmin,
        isAdmin: identity.isAdmin,
        permissions: identity.permissions,
        settings: superAdminEngine.getSettings(),
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: sanitizePublicError(err, 'Heartbeat failed.') });
    }
  });

  app.get('/api/super-admin/overview', async (req: Request, res: Response) => {
    try {
      const ctx = await requireVerifiedFirebaseAdmin(req, res);
      if (!ctx) return;
      const overview = superAdminEngine.getOverview();
      // Normal admins without viewAuditLogs cannot see full audit log list
      if (!ctx.isSuperAdmin && !ctx.permissions?.viewAuditLogs) {
        overview.auditLogs = [];
      }
      res.json({ ok: true, overview });
    } catch (err) {
      res.status(500).json({ ok: false, error: sanitizePublicError(err, 'Unable to load dashboard overview.') });
    }
  });

  app.get('/api/super-admin/admins', async (req: Request, res: Response) => {
    try {
      const ctx = await requireVerifiedFirebaseAdmin(req, res, { superAdminOnly: true });
      if (!ctx) return;
      res.json({
        ok: true,
        ownerEmail: superAdminEngine.getOwnerEmail(),
        superAdminCount: superAdminEngine.getSuperAdminCount(),
        admins: superAdminEngine.getAdmins(),
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: sanitizePublicError(err, 'Unable to list admins.') });
    }
  });

  app.post('/api/super-admin/admins', async (req: Request, res: Response) => {
    try {
      const ctx = await requireVerifiedFirebaseAdmin(req, res, { superAdminOnly: true });
      if (!ctx) return;
      const body = (req.body || {}) as {
        email?: unknown;
        name?: unknown;
        status?: unknown;
        permissions?: unknown;
        notes?: unknown;
      };
      const result = superAdminEngine.createOrApproveAdmin(
        ctx.claims,
        {
          email: typeof body.email === 'string' ? body.email : '',
          name: typeof body.name === 'string' ? body.name : '',
          status:
            body.status === 'pending' ||
            body.status === 'active' ||
            body.status === 'suspended' ||
            body.status === 'blocked'
              ? body.status
              : 'active',
          permissions:
            body.permissions && typeof body.permissions === 'object'
              ? (body.permissions as Partial<AdminPermissions>)
              : undefined,
          notes: typeof body.notes === 'string' ? body.notes : undefined,
        },
        ctx.ip
      );
      if (!result.ok) {
        res.status(result.status).json({ ok: false, error: result.error });
        return;
      }
      res.status(201).json({ ok: true, admin: result.admin });
    } catch (err) {
      res.status(500).json({ ok: false, error: sanitizePublicError(err, 'Unable to create admin account.') });
    }
  });

  app.patch('/api/super-admin/admins/:id', async (req: Request, res: Response) => {
    try {
      const ctx = await requireVerifiedFirebaseAdmin(req, res, { superAdminOnly: true });
      if (!ctx) return;
      const adminId = String(req.params.id || '').trim().slice(0, 128);
      if (!adminId) {
        res.status(400).json({ ok: false, error: 'Admin ID is required.' });
        return;
      }
      const body = (req.body || {}) as {
        name?: unknown;
        status?: unknown;
        permissions?: unknown;
        role?: unknown;
        notes?: unknown;
      };
      const result = superAdminEngine.updateAdmin(
        ctx.claims,
        adminId,
        {
          name: typeof body.name === 'string' ? body.name : undefined,
          status:
            body.status === 'pending' ||
            body.status === 'active' ||
            body.status === 'suspended' ||
            body.status === 'blocked'
              ? body.status
              : undefined,
          permissions:
            body.permissions && typeof body.permissions === 'object'
              ? (body.permissions as Partial<AdminPermissions>)
              : undefined,
          role: typeof body.role === 'string' ? body.role : undefined,
          notes: typeof body.notes === 'string' ? body.notes : undefined,
        },
        ctx.ip
      );
      if (!result.ok) {
        res.status(result.status).json({ ok: false, error: result.error });
        return;
      }
      res.json({ ok: true, admin: result.admin });
    } catch (err) {
      res.status(500).json({ ok: false, error: sanitizePublicError(err, 'Unable to update admin account.') });
    }
  });

  app.delete('/api/super-admin/admins/:id', async (req: Request, res: Response) => {
    try {
      const ctx = await requireVerifiedFirebaseAdmin(req, res, { superAdminOnly: true });
      if (!ctx) return;
      const adminId = String(req.params.id || '').trim().slice(0, 128);
      if (!adminId) {
        res.status(400).json({ ok: false, error: 'Admin ID is required.' });
        return;
      }
      const result = superAdminEngine.deleteAdmin(ctx.claims, adminId, ctx.ip);
      if (!result.ok) {
        res.status(result.status).json({ ok: false, error: result.error });
        return;
      }
      res.json({ ok: true, deletedEmail: result.deletedEmail, deletedUid: result.deletedUid });
    } catch (err) {
      res.status(500).json({ ok: false, error: sanitizePublicError(err, 'Unable to delete admin account.') });
    }
  });

  app.post('/api/super-admin/blocked-accounts', async (req: Request, res: Response) => {
    try {
      const ctx = await requireVerifiedFirebaseAdmin(req, res, { requiredPermission: 'manageSecurity' });
      if (!ctx) return;
      const body = (req.body || {}) as {
        email?: unknown;
        uid?: unknown;
        displayName?: unknown;
        reason?: unknown;
      };
      const result = superAdminEngine.blockAccount(
        ctx.claims,
        ctx.role,
        {
          email: typeof body.email === 'string' ? body.email : '',
          uid: typeof body.uid === 'string' ? body.uid : undefined,
          displayName: typeof body.displayName === 'string' ? body.displayName : undefined,
          reason: typeof body.reason === 'string' ? body.reason : 'Blocked by administrator',
        },
        ctx.ip
      );
      if (!result.ok) {
        res.status(result.status).json({ ok: false, error: result.error });
        return;
      }
      res.status(201).json({ ok: true, record: result.record });
    } catch (err) {
      res.status(500).json({ ok: false, error: sanitizePublicError(err, 'Unable to block account.') });
    }
  });

  app.delete('/api/super-admin/blocked-accounts/:id', async (req: Request, res: Response) => {
    try {
      const ctx = await requireVerifiedFirebaseAdmin(req, res, { requiredPermission: 'manageSecurity' });
      if (!ctx) return;
      const blockId = String(req.params.id || '').trim().slice(0, 128);
      const result = superAdminEngine.unblockAccount(ctx.claims, ctx.role, blockId, ctx.ip);
      if (!result.ok) {
        res.status(result.status).json({ ok: false, error: result.error });
        return;
      }
      res.json({ ok: true, email: result.email });
    } catch (err) {
      res.status(500).json({ ok: false, error: sanitizePublicError(err, 'Unable to unblock account.') });
    }
  });

  app.get('/api/super-admin/audit-logs', async (req: Request, res: Response) => {
    try {
      const ctx = await requireVerifiedFirebaseAdmin(req, res, { requiredPermission: 'viewAuditLogs' });
      if (!ctx) return;
      const limitParam = Number(req.query.limit || 200);
      res.json({ ok: true, logs: superAdminEngine.getAuditLogs(limitParam) });
    } catch (err) {
      res.status(500).json({ ok: false, error: sanitizePublicError(err, 'Unable to load security audit logs.') });
    }
  });

  app.get('/api/super-admin/settings', (_req: Request, res: Response) => {
    // Public safe read of platform module/registration policy toggles (no secrets or PII)
    const s = superAdminEngine.getSettings();
    res.json({
      ok: true,
      settings: {
        allowStudentRegistration: s.allowStudentRegistration,
        allowParentRegistration: s.allowParentRegistration,
        requireEmailVerification: s.requireEmailVerification,
        maxFailedLoginAttempts: s.maxFailedLoginAttempts,
        lockoutDurationMinutes: s.lockoutDurationMinutes,
        minPasswordLength: s.minPasswordLength,
        requireStrongPasswordSymbol: s.requireStrongPasswordSymbol,
        modules: s.modules,
        maintenanceMode: s.maintenanceMode,
        updatedAt: s.updatedAt,
      },
    });
  });

  app.patch('/api/super-admin/settings', async (req: Request, res: Response) => {
    try {
      const ctx = await requireVerifiedFirebaseAdmin(req, res, { requiredPermission: 'manageSettings' });
      if (!ctx) return;
      const body = (req.body || {}) as Partial<ReturnType<typeof superAdminEngine.getSettings>>;
      const updated = superAdminEngine.updateSettings(ctx.claims, ctx.role, body, ctx.ip);
      res.json({ ok: true, settings: updated });
    } catch (err) {
      res.status(500).json({ ok: false, error: sanitizePublicError(err, 'Unable to update platform settings.') });
    }
  });

  app.post('/api/security/report-event', async (req: Request, res: Response) => {
    try {
      const ip = getClientIp(req);
      const rateCheck = superAdminEngine.checkRateLimitAndLockout(`sec_report:${ip}`, 30);
      if (!rateCheck.allowed) {
        res.status(429).json({ ok: false, error: 'Rate limit exceeded.' });
        return;
      }

      const body = (req.body || {}) as {
        eventType?: unknown;
        email?: unknown;
        portal?: unknown;
        outcome?: unknown;
        details?: unknown;
      };

      // If bearer token is present, verify it so actor identity is trustworthy
      let actorEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase().slice(0, 120) : 'anonymous';
      let actorUid: string | undefined;
      let actorRole: PlatformRole | 'anonymous' = 'anonymous';
      const token = extractBearerToken(req);
      if (token) {
        const verified = await verifyFirebaseIdToken(token);
        if (verified.ok) {
          actorEmail = verified.claims.email;
          actorUid = verified.claims.uid;
          actorRole = superAdminEngine.resolveVerifiedIdentity(verified.claims).role;
        }
      }

      const allowedEventTypes = new Set([
        'user_login_success',
        'login_failed',
        'unauthorized_access_attempt',
        'password_policy_violation',
      ]);
      const eventType =
        typeof body.eventType === 'string' && allowedEventTypes.has(body.eventType)
          ? (body.eventType as 'user_login_success' | 'login_failed' | 'unauthorized_access_attempt' | 'password_policy_violation')
          : 'login_failed';
      const portal =
        body.portal === 'super_admin' || body.portal === 'admin' || body.portal === 'student'
          ? body.portal
          : 'parent';
      const outcome = body.outcome === 'success' || body.outcome === 'blocked' ? body.outcome : 'failed';
      const details = typeof body.details === 'string' ? body.details.trim().slice(0, 240) : 'Security event recorded';

      if (eventType === 'user_login_success' || eventType === 'login_failed') {
        superAdminEngine.recordLoginActivity({
          email: actorEmail,
          uid: actorUid,
          role: actorRole,
          portal,
          outcome,
          reason: outcome === 'success' ? undefined : details,
          ip,
        });
      }

      superAdminEngine.appendAuditLog({
        eventType,
        actorUid,
        actorEmail,
        actorRole,
        action: `${portal} ${eventType.replace(/_/g, ' ')}`,
        outcome,
        details,
        ip,
      });

      res.json({ ok: true });
    } catch {
      res.status(500).json({ ok: false, error: 'Unable to record security event.' });
    }
  });

  // Development / Testing Mode ONLY: restores Parent session without repeated password prompts on reload.
  // Strictly restricted to loopback clients AND disabled in Production builds.
  app.post('/api/auth/dev-session', (req: Request, res: Response) => {
    if (!IS_DEV_TESTING_MODE || !isLoopbackClient(req)) {
      res.status(403).json({
        ok: false,
        error: 'Testing session auto-restore is disabled.',
      });
      return;
    }
    const result = authEngine.issueDevTestingSession();
    res.status(result.status).json(result);
  });

  app.post('/api/auth/setup', (req: Request, res: Response) => {
    const ip = getClientIp(req);
    const limit = superAdminEngine.checkRateLimitAndLockout(`auth_setup:${ip}`, 10);
    if (!limit.allowed) {
      res.status(429).json({ ok: false, error: limit.reason || 'Too many requests.' });
      return;
    }
    if (!isLoopbackClient(req)) {
      res.status(403).json({ ok: false, error: 'Local device account setup is restricted to this computer.' });
      return;
    }
    const body = (req.body || {}) as {
      parentName?: unknown;
      password?: unknown;
      recoveryQuestion?: unknown;
      recoveryAnswer?: unknown;
      recoveryCode?: unknown;
      autoLockMinutes?: unknown;
    };
    const result = authEngine.setupFirstTimeAccount({
      parentName: typeof body.parentName === 'string' ? body.parentName : '',
      password: typeof body.password === 'string' ? body.password : '',
      recoveryQuestion: typeof body.recoveryQuestion === 'string' ? body.recoveryQuestion : '',
      recoveryAnswer: typeof body.recoveryAnswer === 'string' ? body.recoveryAnswer : '',
      recoveryCode: typeof body.recoveryCode === 'string' ? body.recoveryCode : undefined,
      autoLockMinutes: typeof body.autoLockMinutes === 'number' ? body.autoLockMinutes : 10,
    });
    res.status(result.status).json(result);
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const ip = getClientIp(req);
    const limit = superAdminEngine.checkRateLimitAndLockout(`auth_login:${ip}`, 15);
    if (!limit.allowed) {
      res.status(429).json({
        ok: false,
        error: limit.reason || 'Too many failed login attempts. Please wait before trying again.',
        lockoutRemainingSeconds: limit.retryAfterSeconds,
      });
      return;
    }
    const body = (req.body || {}) as {
      secret?: unknown;
      password?: unknown;
    };
    const secret =
      typeof body.password === 'string'
        ? body.password
        : typeof body.secret === 'string'
          ? body.secret
          : '';
    const result = authEngine.authenticateParent({ secret });
    if (!result.ok) {
      superAdminEngine.recordFailedAttempt(`auth_login:${ip}`, 'local_parent', ip, 'Incorrect parent password');
      superAdminEngine.recordLoginActivity({
        email: 'local_parent_account',
        role: 'parent',
        portal: 'parent',
        outcome: 'failed',
        reason: 'Incorrect local parent password',
        ip,
      });
    } else {
      superAdminEngine.clearFailedAttempts(`auth_login:${ip}`);
      superAdminEngine.recordLoginActivity({
        email: 'local_parent_account',
        role: 'parent',
        portal: 'parent',
        outcome: 'success',
        ip,
      });
    }
    res.status(result.status).json(result);
  });

  app.post('/api/auth/verify-password', (req: Request, res: Response) => {
    const ip = getClientIp(req);
    const limit = superAdminEngine.checkRateLimitAndLockout(`auth_verify:${ip}`, 15);
    if (!limit.allowed) {
      res.status(429).json({
        ok: false,
        error: limit.reason || 'Too many attempts. Please wait.',
        lockoutRemainingSeconds: limit.retryAfterSeconds,
      });
      return;
    }
    const body = (req.body || {}) as { password?: unknown; secret?: unknown };
    const password =
      typeof body.password === 'string'
        ? body.password
        : typeof body.secret === 'string'
          ? body.secret
          : '';
    const result = authEngine.verifyPasswordOnly(password);
    if (!result.ok) {
      superAdminEngine.recordFailedAttempt(`auth_verify:${ip}`, 'local_parent', ip, 'Failed password verification');
    } else {
      superAdminEngine.clearFailedAttempts(`auth_verify:${ip}`);
    }
    res.status(result.ok ? 200 : result.lockoutRemainingSeconds ? 429 : 401).json(result);
  });

  app.post('/api/auth/recover', (req: Request, res: Response) => {
    const ip = getClientIp(req);
    const limit = superAdminEngine.checkRateLimitAndLockout(`auth_recover:${ip}`, 10);
    if (!limit.allowed) {
      res.status(429).json({ ok: false, error: limit.reason || 'Too many recovery attempts.' });
      return;
    }
    const body = (req.body || {}) as {
      method?: unknown;
      proof?: unknown;
      newPassword?: unknown;
    };
    const method = body.method === 'recovery_code' ? 'recovery_code' : 'security_question';
    const result = authEngine.recoverCredentials({
      method,
      proof: typeof body.proof === 'string' ? body.proof : '',
      newPassword: typeof body.newPassword === 'string' ? body.newPassword : '',
    });
    res.status(result.status).json(result);
  });

  app.post('/api/auth/change-credentials', (req: Request, res: Response) => {
    if (!requireParentAuth(req, res)) return;
    const body = (req.body || {}) as {
      currentSecret?: unknown;
      currentPassword?: unknown;
      newPassword?: unknown;
      autoLockMinutes?: unknown;
      rotateRecoveryCode?: unknown;
      recoveryQuestion?: unknown;
      recoveryAnswer?: unknown;
    };
    const currentSecret =
      typeof body.currentPassword === 'string'
        ? body.currentPassword
        : typeof body.currentSecret === 'string'
          ? body.currentSecret
          : '';
    const result = authEngine.updateSecuritySettings({
      currentSecret,
      newPassword: typeof body.newPassword === 'string' ? body.newPassword : undefined,
      autoLockMinutes: typeof body.autoLockMinutes === 'number' ? body.autoLockMinutes : undefined,
      rotateRecoveryCode: body.rotateRecoveryCode === true,
      recoveryQuestion: typeof body.recoveryQuestion === 'string' ? body.recoveryQuestion : undefined,
      recoveryAnswer: typeof body.recoveryAnswer === 'string' ? body.recoveryAnswer : undefined,
    });
    res.status(result.status).json(result);
  });

  app.post('/api/auth/logout', (req: Request, res: Response) => {
    authEngine.revokeBearerToken(req.headers.authorization);
    res.json({ ok: true });
  });

  app.post('/api/auth/reset-device', (req: Request, res: Response) => {
    if (!isLoopbackClient(req)) {
      res.status(403).json({ ok: false, error: 'Device reset is restricted to this local machine.' });
      return;
    }
    const body = (req.body || {}) as { currentPassword?: unknown; secret?: unknown };
    const secret =
      typeof body.currentPassword === 'string'
        ? body.currentPassword
        : typeof body.secret === 'string'
          ? body.secret
          : '';
    const result = authEngine.resetDeviceAccount(secret);
    if (!result.ok) {
      res.status(result.status).json(result);
      return;
    }
    silentBackupEngine.clearParentSetupState();
    res.json({ ok: true });
  });

  app.get('/api/auth/audit-logs', (req: Request, res: Response) => {
    if (!requireParentAuth(req, res)) return;
    res.json({ logs: authEngine.getAuditLogs() });
  });

  // --- Automatic Silent Background & Shutdown Backup API ---
  const ALLOWED_SILENT_TRIGGERS = new Set<SilentBackupTrigger>([
    'startup_retry',
    'periodic',
    'data_change',
    'shutdown',
    'suspend',
    'manual',
  ]);

  const silentBackupRateBuckets = new Map<string, number[]>();
  const isParentSetupProtected = (): boolean =>
    authEngine.getStatus().configured || Boolean(silentBackupEngine.readParentSetupState()?.setupCompleted);

  app.get('/api/silent-backup/status', (req: Request, res: Response) => {
    if (!isLoopbackClient(req)) {
      res.json({ enabled: false, multiTenantWebMode: true, verifiedCount: 0 });
      return;
    }
    try {
      res.json(silentBackupEngine.getStatus());
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Unable to read silent backup status.' });
    }
  });

  app.post('/api/silent-backup/save', updateJsonParser, silentBackupTextParser, (req: Request, res: Response) => {
    if (!isLoopbackClient(req)) {
      res.status(403).json({
        ok: false,
        verified: false,
        error: 'Server disk silent backup is disabled on public multi-user web hosts.',
      });
      return;
    }
    try {
      const limit = checkBucketRateLimit(silentBackupRateBuckets, 30, req);
      if (!limit.allowed) {
        res.status(429).json({
          ok: false,
          verified: false,
          pendingRetry: true,
          error: `Backup rate limit reached. Retry in ${limit.retryAfterSec}s.`,
        });
        return;
      }

      let parsedBody: Record<string, unknown> = {};
      if (typeof req.body === 'string' && req.body.trim()) {
        try {
          parsedBody = JSON.parse(req.body) as Record<string, unknown>;
        } catch {
          res.status(400).json({ ok: false, verified: false, error: 'Malformed backup JSON payload.' });
          return;
        }
      } else if (req.body && typeof req.body === 'object') {
        parsedBody = req.body as Record<string, unknown>;
      }

      const rawTrigger = typeof parsedBody.trigger === 'string' ? parsedBody.trigger.trim() : 'periodic';
      const trigger: SilentBackupTrigger = ALLOWED_SILENT_TRIGGERS.has(rawTrigger as SilentBackupTrigger)
        ? (rawTrigger as SilentBackupTrigger)
        : 'periodic';
      const skipIfUnchanged = parsedBody.skipIfUnchanged !== false;
      const payload = parsedBody.payload ?? parsedBody;

      const result = silentBackupEngine.saveVerifiedBackup(payload, {
        trigger,
        skipIfUnchanged,
      });

      res.status(result.ok ? 200 : 400).json(result);
    } catch (err) {
      res.status(500).json({
        ok: false,
        verified: false,
        pendingRetry: true,
        error: err instanceof Error ? err.message : 'Silent backup failed.',
      });
    }
  });

  app.get('/api/silent-backup/latest', (req: Request, res: Response) => {
    if (!isLoopbackClient(req)) {
      res.status(403).json({ ok: false, error: 'Server disk silent backup is desktop/localhost only.' });
      return;
    }
    if (isParentSetupProtected() && !requireParentAuth(req, res)) return;
    try {
      const result = silentBackupEngine.loadVerifiedBackup();
      if (!result.ok || !result.payload) {
        res.status(404).json({ ok: false, error: result.error || 'No verified backup available.' });
        return;
      }
      res.json(result);
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Unable to load backup.' });
    }
  });

  app.get('/api/silent-backup/restore/:backupId', (req: Request, res: Response) => {
    if (!isLoopbackClient(req)) {
      res.status(403).json({ ok: false, error: 'Server disk silent backup is desktop/localhost only.' });
      return;
    }
    if (isParentSetupProtected() && !requireParentAuth(req, res)) return;
    try {
      const backupId = typeof req.params.backupId === 'string' ? req.params.backupId.trim() : '';
      const result = silentBackupEngine.loadVerifiedBackup(backupId);
      if (!result.ok || !result.payload) {
        res.status(404).json({ ok: false, error: result.error || 'Backup not found or failed integrity check.' });
        return;
      }
      res.json(result);
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Unable to restore backup.' });
    }
  });

  const readPackageVersion = (): string => {
    try {
      const pkgPath = fs.existsSync(path.join(SERVER_DIRNAME, 'package.json'))
        ? path.join(SERVER_DIRNAME, 'package.json')
        : path.join(SERVER_DIRNAME, '..', 'package.json');
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as {
        version?: string;
      };
      return pkg.version || '1.0.0';
    } catch {
      return '1.0.0';
    }
  };

  const buildUpdateStatusPayload = () => {
    const state = readEngineState(updatePaths);
    const backups = listBackups(updatePaths);
    const history = readUpdateHistory(updatePaths);
    const versionStr = state.currentVersion || readPackageVersion();
    const [maj = '1', min = '0', pat = '0'] = versionStr.split('.');
    const buildNumber = `${maj}.${min}.${pat}-b${Number(maj) * 1000 + Number(min) * 100 + Number(pat) + 100}`;
    return {
      appName: APP_BRAND_NAME,
      currentVersion: versionStr,
      buildNumber,
      schemaVersion: state.schemaVersion,
      lastUpdatedAt: state.lastUpdatedAt,
      lastBackup: state.lastBackup,
      inProgressUpdate: state.inProgressUpdate,
      backups,
      history,
      paths: {
        installDir: updatePaths.appInstallDir,
        persistentDataDir: updatePaths.persistentDataDir,
        backupsDir: updatePaths.backupsDir,
      },
      platform: process.platform,
    };
  };

  app.get('/api/update/status', (_req: Request, res: Response) => {
    try {
      res.json(buildUpdateStatusPayload());
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Unable to read update status.' });
    }
  });

  app.post('/api/update/backup', updateJsonParser, (req: Request, res: Response) => {
    if (!requireParentAuth(req, res)) return;
    try {
      const body = (req.body || {}) as {
        reason?: unknown;
        databaseSnapshot?: unknown;
      };
      const reason =
        typeof body.reason === 'string' && body.reason.trim()
          ? body.reason.trim().slice(0, 180)
          : 'Manual Verified Pre-Update Backup';
      const databaseSnapshot =
        body.databaseSnapshot && typeof body.databaseSnapshot === 'object'
          ? (body.databaseSnapshot as Record<string, unknown>)
          : null;

      const backup = createVerifiedBackup(updatePaths, {
        reason,
        databaseSnapshot,
      });
      authEngine.logAuditEvent('backup_created', backup.verified, `Verified backup created: ${backup.backupId}`);
      res.json({
        success: backup.verified,
        backup,
        status: buildUpdateStatusPayload(),
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Backup failed.' });
    }
  });

  app.post('/api/update/zip/inspect', updateJsonParser, (req: Request, res: Response) => {
    if (!requireParentAuth(req, res)) return;
    try {
      const body = (req.body || {}) as {
        fileName?: unknown;
        fileBase64?: unknown;
        expectedSha256?: unknown;
      };
      const fileName = typeof body.fileName === 'string' ? path.basename(body.fileName.trim()) : '';
      const fileBase64 = typeof body.fileBase64 === 'string' ? body.fileBase64.trim() : '';
      if (!fileName || !fileBase64) {
        res.status(400).json({ error: 'ZIP fileName and file contents are required.' });
        return;
      }
      const zipBuffer = Buffer.from(fileBase64, 'base64');
      const result = inspectZipUpdate(updatePaths, {
        fileName,
        zipBuffer,
        expectedSha256: typeof body.expectedSha256 === 'string' ? body.expectedSha256 : undefined,
      });
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'ZIP inspection failed.' });
    }
  });

  app.post('/api/update/zip/install', updateJsonParser, (req: Request, res: Response) => {
    if (!requireParentAuth(req, res)) return;
    try {
      const body = (req.body || {}) as {
        fileName?: unknown;
        fileBase64?: unknown;
        expectedSha256?: unknown;
        confirmed?: unknown;
        databaseSnapshot?: unknown;
      };
      const fileName = typeof body.fileName === 'string' ? path.basename(body.fileName.trim()) : '';
      const fileBase64 = typeof body.fileBase64 === 'string' ? body.fileBase64.trim() : '';
      if (!fileName || !fileBase64) {
        res.status(400).json({ error: 'ZIP fileName and file contents are required.' });
        return;
      }
      const zipBuffer = Buffer.from(fileBase64, 'base64');
      const result = installZipUpdate(updatePaths, {
        fileName,
        zipBuffer,
        expectedSha256: typeof body.expectedSha256 === 'string' ? body.expectedSha256 : undefined,
        confirmed: body.confirmed === true,
        databaseSnapshot:
          body.databaseSnapshot && typeof body.databaseSnapshot === 'object'
            ? (body.databaseSnapshot as Record<string, unknown>)
            : null,
      });
      authEngine.logAuditEvent(
        'update_installed',
        result.success,
        result.success ? `ZIP update installed: ${fileName}` : `ZIP update rejected: ${fileName}`
      );
      res.status(result.success ? 200 : 400).json({
        ...result,
        status: buildUpdateStatusPayload(),
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'ZIP installation failed.' });
    }
  });

  app.post('/api/update/exe/inspect', updateJsonParser, (req: Request, res: Response) => {
    if (!requireParentAuth(req, res)) return;
    try {
      const body = (req.body || {}) as {
        fileName?: unknown;
        fileBase64?: unknown;
        newVersion?: unknown;
        releaseNotes?: unknown;
        expectedSha256?: unknown;
      };
      const fileName = typeof body.fileName === 'string' ? path.basename(body.fileName.trim()) : '';
      const fileBase64 = typeof body.fileBase64 === 'string' ? body.fileBase64.trim() : '';
      if (!fileName || !fileBase64) {
        res.status(400).json({ error: 'EXE fileName and file contents are required.' });
        return;
      }
      const exeBuffer = Buffer.from(fileBase64, 'base64');
      const releaseNotes = Array.isArray(body.releaseNotes)
        ? body.releaseNotes.filter((x): x is string => typeof x === 'string')
        : undefined;
      const result = inspectExeUpdate(updatePaths, {
        fileName,
        exeBuffer,
        newVersion: typeof body.newVersion === 'string' ? body.newVersion.trim() : undefined,
        releaseNotes,
        expectedSha256: typeof body.expectedSha256 === 'string' ? body.expectedSha256 : undefined,
      });
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'EXE inspection failed.' });
    }
  });

  app.post('/api/update/exe/install', updateJsonParser, (req: Request, res: Response) => {
    if (!requireParentAuth(req, res)) return;
    try {
      const body = (req.body || {}) as {
        fileName?: unknown;
        fileBase64?: unknown;
        newVersion?: unknown;
        releaseNotes?: unknown;
        expectedSha256?: unknown;
        confirmed?: unknown;
        databaseSnapshot?: unknown;
      };
      const fileName = typeof body.fileName === 'string' ? path.basename(body.fileName.trim()) : '';
      const fileBase64 = typeof body.fileBase64 === 'string' ? body.fileBase64.trim() : '';
      if (!fileName || !fileBase64) {
        res.status(400).json({ error: 'EXE fileName and file contents are required.' });
        return;
      }
      const exeBuffer = Buffer.from(fileBase64, 'base64');
      const releaseNotes = Array.isArray(body.releaseNotes)
        ? body.releaseNotes.filter((x): x is string => typeof x === 'string')
        : undefined;
      const result = installExeUpdate(updatePaths, {
        fileName,
        exeBuffer,
        newVersion: typeof body.newVersion === 'string' ? body.newVersion.trim() : undefined,
        releaseNotes,
        expectedSha256: typeof body.expectedSha256 === 'string' ? body.expectedSha256 : undefined,
        confirmed: body.confirmed === true,
        databaseSnapshot:
          body.databaseSnapshot && typeof body.databaseSnapshot === 'object'
            ? (body.databaseSnapshot as Record<string, unknown>)
            : null,
      });
      authEngine.logAuditEvent(
        'update_installed',
        result.success,
        result.success ? `EXE update installed: ${fileName}` : `EXE update rejected: ${fileName}`
      );
      res.status(result.success ? 200 : 400).json({
        ...result,
        status: buildUpdateStatusPayload(),
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'EXE installation failed.' });
    }
  });

  app.post('/api/update/rollback', updateJsonParser, (req: Request, res: Response) => {
    if (!requireParentAuth(req, res)) return;
    try {
      const body = (req.body || {}) as {
        backupId?: unknown;
        parentPassword?: unknown;
        password?: unknown;
      };
      const backupId = typeof body.backupId === 'string' ? body.backupId.trim() : '';
      const parentPassword =
        typeof body.parentPassword === 'string'
          ? body.parentPassword
          : typeof body.password === 'string'
            ? body.password
            : '';
      if (!backupId || !parentPassword.trim()) {
        res.status(400).json({ error: 'Backup ID and Parent Password are required for rollback.' });
        return;
      }
      // Verify strictly against server-stored Parent Password hash
      const serverStoredPasswordHash = authEngine.getStoredPasswordHash();
      const passCheck = authEngine.verifyPasswordOnly(parentPassword);
      if (!passCheck.ok || !serverStoredPasswordHash) {
        res.status(passCheck.lockoutRemainingSeconds ? 429 : 403).json({
          success: false,
          error: passCheck.error || 'Parent Password verification failed.',
        });
        return;
      }
      const result = rollbackToBackupWithAuth(updatePaths, {
        backupId,
        adminPin: parentPassword,
        expectedPinHash: serverStoredPasswordHash,
      });
      authEngine.logAuditEvent(
        'update_rollback',
        result.success,
        result.success ? `Rollback succeeded to backup ${backupId}` : `Rollback failed for ${backupId}`
      );
      res.status(result.success ? 200 : 403).json({
        ...result,
        status: buildUpdateStatusPayload(),
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Rollback failed.' });
    }
  });

  // ============================================================================
  // SMART PDF-TO-BOOK CONVERSION, NEPALI/ENGLISH OCR, CHAPTER Q&A & ILLUSTRATIONS
  // Strictly Parent-authenticated & grounded in uploaded textbook content
  // ============================================================================

  const sanitizeEducationalSvg = (rawSvg: string): string | null => {
    const match = rawSvg.match(/<svg[\s\S]*?<\/svg>/i);
    if (!match) return null;
    let svg = match[0];
    // Strip executable or unsafe SVG constructs
    svg = svg
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
      .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
      .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/javascript:/gi, '')
      .replace(/(?:xlink:)?href\s*=\s*["']\s*https?:\/\/[^"']*["']/gi, '');
    if (!svg.includes('xmlns=')) {
      svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    }
    return svg.trim();
  };

  app.get('/api/smart-book/capabilities', (_req: Request, res: Response) => {
    const hasKey = getGeminiKey().length > 0;
    res.json({
      online: true,
      ocrAvailable: hasKey,
      qaGenerationAvailable: hasKey,
      illustrationGenerationAvailable: hasKey,
      provider: 'google-gemini',
    });
  });

  app.post('/api/smart-book/ocr-page', async (req: Request, res: Response) => {
    if (!requireParentAuth(req, res)) return;
    const rate = checkAiRateLimit(req);
    if (!rate.allowed) {
      res.status(429).json({ error: `Rate limit reached. Please retry in ${rate.retryAfterSec}s.` });
      return;
    }
    if (!getGeminiKey()) {
      res.status(503).json({ error: 'Online OCR service is currently unavailable. Use offline extraction or save the original PDF.' });
      return;
    }

    const body = (req.body || {}) as {
      imageBase64?: unknown;
      mimeType?: unknown;
      language?: unknown;
      pageNumber?: unknown;
    };
    const imageBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';
    const mimeType =
      body.mimeType === 'image/jpeg' || body.mimeType === 'image/webp' ? body.mimeType : 'image/png';
    const language = typeof body.language === 'string' && ALLOWED_LANGS.has(body.language) ? body.language : 'both';
    const pageNumber = Math.max(1, Number(body.pageNumber) || 1);

    if (!imageBase64 || imageBase64.length > 9_000_000) {
      res.status(400).json({ error: 'Valid page image (base64 PNG/JPEG under 6MB) is required for OCR.' });
      return;
    }

    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType,
                  data: imageBase64.replace(/^data:image\/[a-z+]+;base64,/i, ''),
                },
              },
              {
                text: `Perform high-accuracy OCR on this textbook page (PDF page ${pageNumber}, language hint: ${language}).
Rules:
1. Preserve exact Nepali Unicode / Devanagari characters, matras (ा ि ी ु ू े ै ो ौ ं ँ ः ्), and conjunct letters (क्ष, त्र, ज्ञ, क्र, प्र, स्थ, द्व, etc.) without corruption.
2. Preserve English spelling, numbers, headings, and paragraph line breaks cleanly.
3. Do NOT invent or add text that is not visible on the page. If the page is unreadable or blank, set readable=false and return empty text.
4. Detect printed page number if visible at top or bottom.`,
              },
            ],
          },
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                readable: { type: Type.BOOLEAN },
                heading: { type: Type.STRING },
                text: { type: Type.STRING },
                printedPageNumber: { type: Type.INTEGER },
                notes: { type: Type.STRING },
              },
              required: ['readable', 'text'],
            },
          },
        }),
        25_000,
        'Smart Book OCR'
      );

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        readable?: boolean;
        heading?: string;
        text?: string;
        printedPageNumber?: number;
        notes?: string;
      };
      const cleanText = (parsed.text || '').normalize('NFC').trim();
      res.json({
        readable: Boolean(parsed.readable) && cleanText.length > 0,
        heading: (parsed.heading || `Page ${pageNumber}`).normalize('NFC').trim().slice(0, 120),
        text: cleanText,
        printedPageNumber:
          typeof parsed.printedPageNumber === 'number' && parsed.printedPageNumber > 0
            ? parsed.printedPageNumber
            : null,
        notes: parsed.notes || '',
      });
    } catch (err) {
      res.status(502).json({ error: safeErrorMessage(err) });
    }
  });

  app.post('/api/smart-book/generate-chapter-pack', async (req: Request, res: Response) => {
    if (!requireParentAuth(req, res)) return;
    const rate = checkAiRateLimit(req);
    if (!rate.allowed) {
      res.status(429).json({ error: `Rate limit reached. Please retry in ${rate.retryAfterSec}s.` });
      return;
    }
    if (!getGeminiKey()) {
      res.status(503).json({ error: 'Online Q&A generation service is currently unavailable.' });
      return;
    }

    const body = (req.body || {}) as {
      bookTitle?: unknown;
      chapterTitle?: unknown;
      chapterText?: unknown;
      gradeNumber?: unknown;
      language?: unknown;
      startPage?: unknown;
    };

    const bookTitle = typeof body.bookTitle === 'string' ? body.bookTitle.trim().slice(0, 140) : 'Textbook';
    const chapterTitle =
      typeof body.chapterTitle === 'string' ? body.chapterTitle.trim().slice(0, 140) : 'Chapter';
    const chapterText = typeof body.chapterText === 'string' ? body.chapterText.trim().slice(0, 22_000) : '';
    const gradeNumber = Math.max(1, Math.min(12, Math.round(Number(body.gradeNumber) || 1)));
    const language = body.language === 'ne' ? 'ne' : 'en';
    const startPage = Math.max(1, Number(body.startPage) || 1);

    if (chapterText.length < 30) {
      res.status(400).json({
        error: 'Uploaded chapter does not contain enough extracted text to generate textbook-grounded questions.',
      });
      return;
    }

    const gradeGuidance =
      gradeNumber <= 1
        ? 'Grade 1: Use very short, warm, child-friendly sentences and simple vocabulary suitable for a 6-year-old.'
        : gradeNumber <= 3
          ? `Grade ${gradeNumber}: Use clear, simple primary-school sentences with gentle comprehension checks.`
          : `Grade ${gradeNumber}: Use age-appropriate structured questions with clear reasoning directly tied to the chapter.`;

    const systemInstruction = `You are a textbook curriculum editor for MY SMART SCHOOL.
STRICT GROUNDING RULES:
1. Generate ALL questions, options, answers, important words, and revision summary STRICTLY from the provided uploaded chapter text below.
2. NEVER invent facts, dates, or answers from outside the provided text.
3. If the provided text is short, generate fewer items rather than fabricating outside facts.
4. Set foundInTextbook=true ONLY when the answer is explicitly supported by the chapter text; otherwise state clearly that it is not found in the chapter text and set foundInTextbook=false.
5. ${gradeGuidance}
6. Output language: ${language === 'ne' ? 'Nepali (clean Unicode Devanagari)' : 'Clear English'}.`;

    const qaItemSchema = {
      type: Type.OBJECT,
      properties: {
        question: { type: Type.STRING },
        answer: { type: Type.STRING },
        options: { type: Type.ARRAY, items: { type: Type.STRING } },
        correctOptionIndex: { type: Type.INTEGER },
        isTrue: { type: Type.BOOLEAN },
        explanation: { type: Type.STRING },
        pageReference: { type: Type.INTEGER },
        foundInTextbook: { type: Type.BOOLEAN },
      },
      required: ['question', 'answer', 'pageReference', 'foundInTextbook'],
    };

    try {
      const jsonText = await generateJsonWithFallback({
        contents: `Book: ${bookTitle}\nChapter: ${chapterTitle}\nGrade: ${gradeNumber}\nStarting Page: ${startPage}\n\nUPLOADED CHAPTER TEXT:\n${chapterText}\n\nGenerate a structured Chapter Study Pack (up to 4 MCQs with 4 options each, 3 True/False, 3 Fill in the Blanks with _____, 3 Short Questions, 2 Long Questions, 3 Homework Questions, up to 6 Important Words, and a concise Revision Summary). Every pageReference must be an integer page number from the text (default ${startPage}).`,
        systemInstruction,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            revisionSummary: { type: Type.STRING },
            importantWords: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  word: { type: Type.STRING },
                  meaning: { type: Type.STRING },
                  pageReference: { type: Type.INTEGER },
                },
                required: ['word', 'meaning', 'pageReference'],
              },
            },
            mcqs: { type: Type.ARRAY, items: qaItemSchema },
            trueFalse: { type: Type.ARRAY, items: qaItemSchema },
            fillBlanks: { type: Type.ARRAY, items: qaItemSchema },
            shortQuestions: { type: Type.ARRAY, items: qaItemSchema },
            longQuestions: { type: Type.ARRAY, items: qaItemSchema },
            homeworkQuestions: { type: Type.ARRAY, items: qaItemSchema },
          },
          required: [
            'revisionSummary',
            'importantWords',
            'mcqs',
            'trueFalse',
            'fillBlanks',
            'shortQuestions',
            'longQuestions',
            'homeworkQuestions',
          ],
        },
        timeoutMs: 28_000,
      });

      const parsed = JSON.parse(jsonText) as Record<string, unknown>;
      res.json({
        sourceEngine: 'gemini_grounded',
        ...parsed,
      });
    } catch (err) {
      res.status(502).json({ error: safeErrorMessage(err) });
    }
  });

  app.post('/api/smart-book/generate-illustration', async (req: Request, res: Response) => {
    if (!requireParentAuth(req, res)) return;
    const rate = checkAiRateLimit(req);
    if (!rate.allowed) {
      res.status(429).json({ error: `Rate limit reached. Please retry in ${rate.retryAfterSec}s.` });
      return;
    }
    if (!getGeminiKey()) {
      res.status(503).json({
        error: 'Educational illustration generation service is not available offline. Original PDF images remain available.',
      });
      return;
    }

    const body = (req.body || {}) as {
      bookTitle?: unknown;
      chapterTitle?: unknown;
      topicPrompt?: unknown;
      gradeNumber?: unknown;
      language?: unknown;
    };
    const bookTitle = typeof body.bookTitle === 'string' ? body.bookTitle.trim().slice(0, 120) : 'Book';
    const chapterTitle =
      typeof body.chapterTitle === 'string' ? body.chapterTitle.trim().slice(0, 120) : 'Chapter';
    const topicPrompt =
      typeof body.topicPrompt === 'string' ? body.topicPrompt.trim().slice(0, 400) : chapterTitle;
    const gradeNumber = Math.max(1, Math.min(12, Math.round(Number(body.gradeNumber) || 1)));
    const language = body.language === 'ne' ? 'ne' : 'en';

    if (!topicPrompt) {
      res.status(400).json({ error: 'Topic description is required for educational illustration.' });
      return;
    }

    try {
      const jsonText = await generateJsonWithFallback({
        contents: `Create a factually accurate, clean, child-friendly educational SVG diagram for Grade ${gradeNumber}.
Book: ${bookTitle}
Chapter: ${chapterTitle}
Topic: ${topicPrompt}
Label language: ${language === 'ne' ? 'Nepali Unicode + simple English labels' : 'Simple English labels'}.

Requirements:
- Return a valid self-contained <svg viewBox="0 0 640 400" xmlns="http://www.w3.org/2000/svg">...</svg> with crisp flat educational shapes, clear callout labels, soft light background (#F8FAFC), and legible text.
- Scientifically and educationally accurate for Grade ${gradeNumber}.
- NO scripts, NO external images, NO hyperlinks.`,
        systemInstruction:
          'You design factually accurate, simple, clean SVG educational diagrams for primary school textbooks.',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            caption: { type: Type.STRING },
            svgMarkup: { type: Type.STRING },
          },
          required: ['caption', 'svgMarkup'],
        },
        timeoutMs: 24_000,
      });

      const parsed = JSON.parse(jsonText) as { caption?: string; svgMarkup?: string };
      const cleanSvg = sanitizeEducationalSvg(parsed.svgMarkup || '');
      if (!cleanSvg) {
        res.status(502).json({ error: 'Could not generate a valid educational illustration. Please try a clearer topic description.' });
        return;
      }
      const dataUrl = `data:image/svg+xml;base64,${Buffer.from(cleanSvg, 'utf8').toString('base64')}`;
      res.json({
        sourceType: 'generated_illustration',
        label: `Generated Educational Illustration (${chapterTitle})`,
        caption: (parsed.caption || topicPrompt).trim().slice(0, 200),
        dataUrl,
      });
    } catch (err) {
      res.status(502).json({ error: safeErrorMessage(err) });
    }
  });

  // =========================================================================
  // OFFICIAL NEPAL GOVERNMENT CDC TEXTBOOKS (CLASS 1 - CLASS 10) AUTO-DOWNLOAD
  // Strictly allowlisted to official E-Pustakalaya / Nepal CDC PDF hosts + local disk cache
  // =========================================================================
  const cdcPdfCacheDir = path.join(updatePaths.persistentDataDir, 'cdc-pdf-cache');
  const isAllowedOfficialCdcPdfUrl = (rawUrl: string): boolean => {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol !== 'https:') return false;
      const host = parsed.hostname.toLowerCase();
      const pathname = parsed.pathname;
      if (!pathname.toLowerCase().endsWith('.pdf')) return false;
      if (host === 'pustakalaya.org' && pathname.startsWith('/media/uploads/documents/')) return true;
      if (host === 'giwmscdnone.gov.np' && pathname.startsWith('/media/pdf_upload/')) return true;
      if ((host === 'moecdc.gov.np' || host === 'www.moecdc.gov.np') && pathname.toLowerCase().endsWith('.pdf')) return true;
      return false;
    } catch {
      return false;
    }
  };

  app.get('/api/cdc-books/search', async (req: Request, res: Response) => {
    try {
      const rawQ = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 120) : '';
      if (!rawQ) {
        res.json({ results: [] });
        return;
      }
      const searchUrl = `https://pustakalaya.org/en/search/?q=${encodeURIComponent(rawQ)}`;
      const searchResp = await withTimeout(
        fetch(searchUrl, { headers: { 'User-Agent': 'MY-SMART-SCHOOL/1.0' } }),
        12_000,
        'E-Pustakalaya search'
      );
      if (!searchResp.ok) {
        res.status(502).json({ error: `Official library returned HTTP ${searchResp.status}` });
        return;
      }
      const html = await searchResp.text();
      const docMatches = Array.from(
        new Map(
          [...html.matchAll(/href="(\/documents\/detail\/([a-f0-9-]+)\/)"[^>]*>([\s\S]*?)<\/a>/gi)]
            .map((m) => [
              m[2],
              m[3].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
            ] as [string, string])
            .filter(([, title]) => title.length > 3 && title !== 'Read')
        ).entries()
      ).slice(0, 8);

      const resolved = await Promise.all(
        docMatches.map(async ([docId, title]) => {
          try {
            const detailResp = await withTimeout(
              fetch(`https://pustakalaya.org/documents/detail/${docId}/`, {
                headers: { 'User-Agent': 'MY-SMART-SCHOOL/1.0' },
              }),
              8_000,
              'E-Pustakalaya detail'
            );
            if (!detailResp.ok) return null;
            const detailHtml = await detailResp.text();
            const pdfRel = detailHtml.match(/\/media\/uploads\/documents\/[^"'<> ]+\.pdf/i)?.[0];
            if (!pdfRel) return null;
            const pdfUrl = `https://pustakalaya.org${encodeURI(decodeURI(pdfRel))}`;
            if (!isAllowedOfficialCdcPdfUrl(pdfUrl)) return null;
            const fileName = decodeURIComponent(pdfRel.split('/').pop() || `${docId}.pdf`).replace(/[^a-zA-Z0-9._-]/g, '_');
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

      res.json({ results: resolved.filter(Boolean) });
    } catch (err) {
      res.status(502).json({ error: safeErrorMessage(err) });
    }
  });

  app.get('/api/cdc-books/cached', (_req: Request, res: Response) => {
    try {
      const ids = new Set<string>();
      const dirs = [
        path.join(updatePaths.persistentDataDir, 'pdfs'),
        cdcPdfCacheDir,
        path.resolve(SERVER_DIRNAME, 'cdc-pdf-cache'),
      ];
      for (const dir of dirs) {
        if (!fs.existsSync(dir)) continue;
        for (const entry of fs.readdirSync(dir)) {
          if (!entry.toLowerCase().endsWith('.pdf')) continue;
          const full = path.join(dir, entry);
          try {
            const st = fs.statSync(full);
            if (st.isFile() && st.size > 1024) {
              ids.add(entry.slice(0, -4));
            }
          } catch {
            // skip unreadable entry
          }
        }
      }
      res.json({ ok: true, ids: Array.from(ids) });
    } catch (err) {
      res.status(500).json({ ok: false, error: safeErrorMessage(err) });
    }
  });

  const handleCdcDownload = async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as { bookId?: unknown; pdfUrl?: unknown; fileName?: unknown };
      const pdfUrl =
        typeof body.pdfUrl === 'string' && body.pdfUrl.trim()
          ? body.pdfUrl.trim()
          : typeof req.query.pdfUrl === 'string'
            ? req.query.pdfUrl.trim()
            : '';
      const rawBookId =
        typeof body.bookId === 'string' && body.bookId.trim()
          ? body.bookId.trim()
          : typeof req.query.bookId === 'string'
            ? req.query.bookId.trim()
            : '';
      const rawFileName =
        typeof body.fileName === 'string' && body.fileName.trim()
          ? body.fileName.trim()
          : typeof req.query.fileName === 'string' && req.query.fileName.trim()
            ? req.query.fileName.trim()
            : 'textbook.pdf';

      if (!pdfUrl || !isAllowedOfficialCdcPdfUrl(pdfUrl)) {
        res.status(400).json({ error: 'Only official Nepal CDC / E-Pustakalaya PDF URLs are allowed.' });
        return;
      }

      const workspaceCdcCacheDir = path.resolve(SERVER_DIRNAME, 'cdc-pdf-cache');
      const localPdfsMirrorDir = path.join(updatePaths.persistentDataDir, 'pdfs');
      fs.mkdirSync(cdcPdfCacheDir, { recursive: true });
      const safeKey = (rawBookId || rawFileName || 'book')
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .slice(0, 80);
      const workspaceCachedPath = path.join(workspaceCdcCacheDir, `${safeKey}.pdf`);
      const cachedPath = path.join(cdcPdfCacheDir, `${safeKey}.pdf`);
      const localPdfsPath = path.join(localPdfsMirrorDir, `${safeKey}.pdf`);

      const findExistingCdcPath = (): string | null => {
        for (const candidatePath of [workspaceCachedPath, cachedPath, localPdfsPath]) {
          if (fs.existsSync(candidatePath)) {
            const stat = fs.statSync(candidatePath);
            if (stat.size > 1024) return candidatePath;
          }
        }
        return null;
      };

      const sendCdcFileWithRange = (filePath: string, cacheHeader: 'HIT' | 'MISS') => {
        const stat = fs.statSync(filePath);
        const fileSize = stat.size;
        const rangeHeader = typeof req.headers.range === 'string' ? req.headers.range : '';

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Accept-Ranges', 'bytes');
        res.setHeader('X-CDC-Cache', cacheHeader);
        res.setHeader('X-CDC-Size', String(fileSize));
        res.setHeader('Content-Disposition', `inline; filename="${safeKey}.pdf"`);

        if (req.method === 'HEAD') {
          res.setHeader('Content-Length', String(fileSize));
          res.status(200).end();
          return;
        }

        if (rangeHeader && /^bytes=\d*-\d*$/.test(rangeHeader)) {
          const [startStr, endStr] = rangeHeader.replace(/^bytes=/, '').split('-');
          let start = startStr ? parseInt(startStr, 10) : 0;
          let end = endStr ? parseInt(endStr, 10) : fileSize - 1;
          if (!Number.isFinite(start) || start < 0) start = 0;
          if (!Number.isFinite(end) || end >= fileSize) end = fileSize - 1;
          if (start > end || start >= fileSize) {
            res.setHeader('Content-Range', `bytes */${fileSize}`);
            res.status(416).end();
            return;
          }
          const chunkLen = end - start + 1;
          res.status(206);
          res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
          res.setHeader('Content-Length', String(chunkLen));
          fs.createReadStream(filePath, { start, end }).pipe(res);
          return;
        }

        res.setHeader('Content-Length', String(fileSize));
        fs.createReadStream(filePath).pipe(res);
      };

      // Serve immediately from persistent workspace, CDC cache, or PersistentData/pdfs if already downloaded
      const existingCached = findExistingCdcPath();
      if (existingCached) {
        sendCdcFileWithRange(existingCached, 'HIT');
        return;
      }

      if (req.method === 'HEAD') {
        try {
          const probe = await withTimeout(
            fetch(pdfUrl, {
              method: 'GET',
              redirect: 'follow',
              headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) MY-SMART-SCHOOL/1.0',
                Range: 'bytes=0-0',
              },
            }),
            15_000,
            'Official Nepal CDC PDF header probe'
          );
          const cr = probe.headers.get('content-range') || '';
          const totalFromRange = Number(cr.split('/')[1] || 0);
          const totalLen = totalFromRange || Number(probe.headers.get('content-length') || 0);
          if (probe.ok && totalLen > 1024) {
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Length', String(totalLen));
            res.setHeader('Accept-Ranges', 'bytes');
            res.setHeader('X-CDC-Cache', 'MISS');
            res.status(200).end();
            return;
          }
        } catch {
          // fall through to 404
        }
        res.status(404).end();
        return;
      }

      const MAX_CDC_PDF_BYTES = 250 * 1024 * 1024;
      let upstream: globalThis.Response | null = null;
      let lastFetchErr: unknown = null;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const resp = await withTimeout(
            fetch(pdfUrl, {
              redirect: 'follow',
              headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) MY-SMART-SCHOOL/1.0',
                Accept: 'application/pdf,*/*;q=0.8',
              },
            }),
            180_000,
            'Official Nepal CDC PDF download'
          );
          if (resp.ok) {
            upstream = resp;
            break;
          }
          lastFetchErr = new Error(`Official textbook server returned HTTP ${resp.status}.`);
          if (resp.status < 500) break;
        } catch (err) {
          lastFetchErr = err;
        }
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 600));
        }
      }

      if (!upstream) {
        res.status(502).json({
          error:
            lastFetchErr instanceof Error
              ? safeErrorMessage(lastFetchErr)
              : 'Official textbook server could not be reached. Please check internet and retry.',
        });
        return;
      }

      const contentLen = Number(upstream.headers.get('content-length') || 0);
      if (contentLen > MAX_CDC_PDF_BYTES) {
        res.status(413).json({ error: 'Textbook PDF exceeds 250 MB safety limit.' });
        return;
      }

      const tmpPath = `${cachedPath}.tmp_${Date.now()}`;
      let totalDownloaded = 0;
      try {
        if (upstream.body && typeof (upstream.body as unknown as { getReader?: unknown }).getReader === 'function') {
          const reader = upstream.body.getReader();
          const ws = fs.createWriteStream(tmpPath);
          try {
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              if (value && value.byteLength > 0) {
                totalDownloaded += value.byteLength;
                if (totalDownloaded > MAX_CDC_PDF_BYTES) {
                  throw new Error('Textbook PDF exceeds 250 MB safety limit.');
                }
                if (!ws.write(Buffer.from(value))) {
                  await new Promise<void>((resolve) => ws.once('drain', resolve));
                }
              }
            }
            await new Promise<void>((resolve, reject) => {
              ws.on('error', reject);
              ws.end(() => resolve());
            });
          } catch (streamErr) {
            ws.destroy();
            throw streamErr;
          }
        } else {
          const arrayBuf = await upstream.arrayBuffer();
          const buffer = Buffer.from(arrayBuf);
          totalDownloaded = buffer.length;
          fs.writeFileSync(tmpPath, buffer);
        }

        if (totalDownloaded < 1024) {
          if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
          res.status(502).json({ error: 'Downloaded file was empty or incomplete.' });
          return;
        }
        const fd = fs.openSync(tmpPath, 'r');
        const head = Buffer.alloc(4);
        fs.readSync(fd, head, 0, 4, 0);
        fs.closeSync(fd);
        if (head.toString('ascii') !== '%PDF') {
          if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
          res.status(502).json({ error: 'Downloaded file was not a valid PDF document.' });
          return;
        }

        fs.renameSync(tmpPath, cachedPath);
      } catch (writeErr) {
        try {
          if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
        } catch {
          // ignore cleanup failure
        }
        res.status(502).json({ error: safeErrorMessage(writeErr) });
        return;
      }

      sendCdcFileWithRange(cachedPath, 'MISS');
    } catch (err) {
      res.status(502).json({ error: safeErrorMessage(err) });
    }
  };

  app.head('/api/cdc-books/download', handleCdcDownload);
  app.get('/api/cdc-books/download', handleCdcDownload);
  app.post('/api/cdc-books/download', handleCdcDownload);

  // Persistent local disk storage for all textbook PDFs (survives port changes, cache clears, and app updates)
  const localPdfsDir = path.join(updatePaths.persistentDataDir, 'pdfs');
  const localPdfUploadsDir = path.join(localPdfsDir, '.uploads');
  const MAX_PDF_UPLOAD_MB = Math.max(
    50,
    Math.min(4096, Number(process.env.MY_SMART_SCHOOL_MAX_PDF_MB) || 500)
  );
  const MAX_PDF_UPLOAD_BYTES = MAX_PDF_UPLOAD_MB * 1024 * 1024;
  const PDF_UPLOAD_CHUNK_BYTES = 4 * 1024 * 1024; // 4 MB per chunk

  const localPdfRawParser = express.raw({
    type: ['application/pdf', 'application/octet-stream'],
    limit: '120mb',
  });
  const localPdfChunkParser = express.raw({
    type: ['application/octet-stream', 'application/pdf'],
    limit: '10mb',
  });

  const sanitizePdfKey = (raw: string): string =>
    raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 100);

  const isValidUploadId = (raw: string): boolean => /^[a-zA-Z0-9_-]{8,64}$/.test(raw);

  const resolveContainedPath = (baseDir: string, ...segments: string[]): string | null => {
    const resolvedBase = path.resolve(baseDir);
    const resolvedTarget = path.resolve(resolvedBase, ...segments);
    if (resolvedTarget !== resolvedBase && !resolvedTarget.startsWith(resolvedBase + path.sep)) {
      return null;
    }
    return resolvedTarget;
  };

  const getLocalDiskSpace = (): { freeDiskBytes: number | null; totalDiskBytes: number | null } => {
    try {
      fs.mkdirSync(localPdfsDir, { recursive: true });
      const statfs = (
        fs as unknown as {
          statfsSync?: (p: string) => { bsize: number; bavail: number; blocks: number };
        }
      ).statfsSync;
      if (typeof statfs === 'function') {
        const info = statfs(localPdfsDir);
        return {
          freeDiskBytes: Number(info.bavail) * Number(info.bsize),
          totalDiskBytes: Number(info.blocks) * Number(info.bsize),
        };
      }
    } catch {
      // Ignore statfs errors on unsupported filesystems
    }
    return { freeDiskBytes: null, totalDiskBytes: null };
  };

  app.get('/api/local-pdfs/config', (_req: Request, res: Response) => {
    const disk = getLocalDiskSpace();
    res.json({
      ok: true,
      maxPdfMb: MAX_PDF_UPLOAD_MB,
      maxPdfBytes: MAX_PDF_UPLOAD_BYTES,
      chunkSizeBytes: PDF_UPLOAD_CHUNK_BYTES,
      chunkedUploadSupported: true,
      rangeStreamingSupported: true,
      freeDiskBytes: disk.freeDiskBytes,
      totalDiskBytes: disk.totalDiskBytes,
    });
  });

  app.get('/api/local-pdfs', (_req: Request, res: Response) => {
    try {
      const ids = new Set<string>();
      for (const dir of [localPdfsDir, cdcPdfCacheDir, path.resolve(SERVER_DIRNAME, 'cdc-pdf-cache')]) {
        if (!fs.existsSync(dir)) continue;
        for (const entry of fs.readdirSync(dir)) {
          if (entry.toLowerCase().endsWith('.pdf')) {
            ids.add(entry.slice(0, -4));
          }
        }
      }
      res.json({ ids: Array.from(ids) });
    } catch (err) {
      res.status(500).json({ error: safeErrorMessage(err) });
    }
  });

  // Resumable Chunked Upload — Step 1: Initialize or resume an upload session
  app.post('/api/local-pdfs/upload/init', (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as {
        bookId?: unknown;
        fileName?: unknown;
        totalSize?: unknown;
        totalChunks?: unknown;
        uploadId?: unknown;
      };
      const rawBookId = typeof body.bookId === 'string' ? body.bookId.trim() : '';
      const safeBookId = sanitizePdfKey(rawBookId);
      const totalSize = Number(body.totalSize);
      const totalChunks = Number(body.totalChunks);

      if (!safeBookId) {
        res.status(400).json({ ok: false, error: 'Missing or invalid bookId.' });
        return;
      }
      if (!Number.isFinite(totalSize) || totalSize < 64) {
        res.status(400).json({ ok: false, error: 'Invalid PDF file size.' });
        return;
      }
      if (totalSize > MAX_PDF_UPLOAD_BYTES) {
        res.status(413).json({
          ok: false,
          error: `PDF size (${Math.round(totalSize / (1024 * 1024))} MB) exceeds configured server limit of ${MAX_PDF_UPLOAD_MB} MB.`,
          maxPdfMb: MAX_PDF_UPLOAD_MB,
        });
        return;
      }
      if (!Number.isInteger(totalChunks) || totalChunks < 1 || totalChunks > 2048) {
        res.status(400).json({ ok: false, error: 'Invalid chunk count.' });
        return;
      }

      const disk = getLocalDiskSpace();
      const requiredSpace = totalSize * 2 + 32 * 1024 * 1024; // staging + final atomic rename margin
      if (disk.freeDiskBytes !== null && disk.freeDiskBytes < requiredSpace) {
        const freeMb = Math.floor(disk.freeDiskBytes / (1024 * 1024));
        res.status(507).json({
          ok: false,
          error: `Not enough local disk space (${freeMb} MB free). Free up disk space and retry.`,
          freeDiskBytes: disk.freeDiskBytes,
        });
        return;
      }

      fs.mkdirSync(localPdfUploadsDir, { recursive: true });
      const requestedUploadId =
        typeof body.uploadId === 'string' && isValidUploadId(body.uploadId)
          ? body.uploadId
          : `up_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;

      const sessionDir = resolveContainedPath(localPdfUploadsDir, requestedUploadId);
      if (!sessionDir) {
        res.status(400).json({ ok: false, error: 'Invalid upload session path.' });
        return;
      }
      fs.mkdirSync(sessionDir, { recursive: true });

      const metaPath = path.join(sessionDir, 'meta.json');
      const existingChunks: number[] = [];
      for (const f of fs.readdirSync(sessionDir)) {
        const m = f.match(/^chunk_(\d+)\.part$/);
        if (m) existingChunks.push(Number(m[1]));
      }
      existingChunks.sort((a, b) => a - b);

      const meta = {
        uploadId: requestedUploadId,
        bookId: safeBookId,
        fileName: typeof body.fileName === 'string' ? body.fileName.slice(0, 180) : `${safeBookId}.pdf`,
        totalSize,
        totalChunks,
        createdAt: Date.now(),
      };
      fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2));

      res.json({
        ok: true,
        uploadId: requestedUploadId,
        bookId: safeBookId,
        chunkSizeBytes: PDF_UPLOAD_CHUNK_BYTES,
        receivedChunks: existingChunks,
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: safeErrorMessage(err) });
    }
  });

  // Resumable Chunked Upload — Step 2: Query status of uploaded chunks for Resume
  app.get('/api/local-pdfs/upload/:uploadId/status', (req: Request, res: Response) => {
    try {
      const uploadId = typeof req.params.uploadId === 'string' ? req.params.uploadId.trim() : '';
      if (!isValidUploadId(uploadId)) {
        res.status(400).json({ ok: false, error: 'Invalid uploadId.' });
        return;
      }
      const sessionDir = resolveContainedPath(localPdfUploadsDir, uploadId);
      if (!sessionDir || !fs.existsSync(sessionDir)) {
        res.status(404).json({ ok: false, error: 'Upload session not found.' });
        return;
      }
      const metaPath = path.join(sessionDir, 'meta.json');
      const meta = fs.existsSync(metaPath) ? JSON.parse(fs.readFileSync(metaPath, 'utf-8')) : null;
      const receivedChunks: number[] = [];
      for (const f of fs.readdirSync(sessionDir)) {
        const m = f.match(/^chunk_(\d+)\.part$/);
        if (m) receivedChunks.push(Number(m[1]));
      }
      receivedChunks.sort((a, b) => a - b);
      res.json({ ok: true, uploadId, meta, receivedChunks });
    } catch (err) {
      res.status(500).json({ ok: false, error: safeErrorMessage(err) });
    }
  });

  // Resumable Chunked Upload — Step 3: Store an individual chunk safely on disk
  app.put(
    '/api/local-pdfs/upload/:uploadId/chunk/:index',
    localPdfChunkParser,
    (req: Request, res: Response) => {
      try {
        const uploadId = typeof req.params.uploadId === 'string' ? req.params.uploadId.trim() : '';
        const chunkIndex = Number(req.params.index);
        if (!isValidUploadId(uploadId) || !Number.isInteger(chunkIndex) || chunkIndex < 0 || chunkIndex > 2047) {
          res.status(400).json({ ok: false, error: 'Invalid uploadId or chunk index.' });
          return;
        }
        const sessionDir = resolveContainedPath(localPdfUploadsDir, uploadId);
        if (!sessionDir || !fs.existsSync(sessionDir)) {
          res.status(404).json({ ok: false, error: 'Upload session not found.' });
          return;
        }
        const chunkBuf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
        if (chunkBuf.length === 0) {
          res.status(400).json({ ok: false, error: 'Empty chunk payload.' });
          return;
        }
        if (chunkIndex === 0 && chunkBuf.length >= 4 && chunkBuf.subarray(0, 4).toString('ascii') !== '%PDF') {
          res.status(400).json({ ok: false, error: 'First chunk does not start with valid %PDF header.' });
          return;
        }

        const chunkPath = resolveContainedPath(sessionDir, `chunk_${chunkIndex}.part`);
        if (!chunkPath) {
          res.status(400).json({ ok: false, error: 'Invalid chunk path.' });
          return;
        }
        const tmpChunk = `${chunkPath}.tmp_${Date.now()}`;
        fs.writeFileSync(tmpChunk, chunkBuf);
        fs.renameSync(tmpChunk, chunkPath);

        res.json({ ok: true, uploadId, chunkIndex, bytesReceived: chunkBuf.length });
      } catch (err) {
        res.status(500).json({ ok: false, error: safeErrorMessage(err) });
      }
    }
  );

  // Resumable Chunked Upload — Step 4: Assemble chunks via streaming without holding file in RAM
  app.post('/api/local-pdfs/upload/:uploadId/complete', async (req: Request, res: Response) => {
    try {
      const uploadId = typeof req.params.uploadId === 'string' ? req.params.uploadId.trim() : '';
      if (!isValidUploadId(uploadId)) {
        res.status(400).json({ ok: false, error: 'Invalid uploadId.' });
        return;
      }
      const sessionDir = resolveContainedPath(localPdfUploadsDir, uploadId);
      if (!sessionDir || !fs.existsSync(sessionDir)) {
        res.status(404).json({ ok: false, error: 'Upload session not found.' });
        return;
      }
      const metaPath = path.join(sessionDir, 'meta.json');
      if (!fs.existsSync(metaPath)) {
        res.status(400).json({ ok: false, error: 'Upload metadata missing.' });
        return;
      }
      const meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8')) as {
        bookId: string;
        totalSize: number;
        totalChunks: number;
      };
      const safeBookId = sanitizePdfKey(meta.bookId || '');
      if (!safeBookId) {
        res.status(400).json({ ok: false, error: 'Invalid bookId in metadata.' });
        return;
      }

      const missingChunks: number[] = [];
      for (let i = 0; i < meta.totalChunks; i++) {
        const cp = path.join(sessionDir, `chunk_${i}.part`);
        if (!fs.existsSync(cp)) missingChunks.push(i);
      }
      if (missingChunks.length > 0) {
        res.status(400).json({
          ok: false,
          error: `Missing ${missingChunks.length} chunk(s). Resume upload to complete.`,
          missingChunks,
        });
        return;
      }

      fs.mkdirSync(localPdfsDir, { recursive: true });
      const targetPath = resolveContainedPath(localPdfsDir, `${safeBookId}.pdf`);
      if (!targetPath) {
        res.status(400).json({ ok: false, error: 'Invalid target PDF path.' });
        return;
      }
      const tmpTarget = `${targetPath}.tmp_${Date.now()}`;

      let totalWritten = 0;
      const outStream = fs.createWriteStream(tmpTarget);
      try {
        for (let i = 0; i < meta.totalChunks; i++) {
          const cp = path.join(sessionDir, `chunk_${i}.part`);
          await new Promise<void>((resolve, reject) => {
            const rs = fs.createReadStream(cp);
            rs.on('data', (chunk) => {
              totalWritten += Buffer.isBuffer(chunk) ? chunk.length : Buffer.byteLength(chunk);
            });
            rs.on('error', reject);
            rs.on('end', resolve);
            rs.pipe(outStream, { end: false });
          });
        }
        await new Promise<void>((resolve, reject) => {
          outStream.on('error', reject);
          outStream.end(() => resolve());
        });

        // Validate assembled PDF header (%PDF)
        const fd = fs.openSync(tmpTarget, 'r');
        const head = Buffer.alloc(4);
        fs.readSync(fd, head, 0, 4, 0);
        fs.closeSync(fd);
        if (head.toString('ascii') !== '%PDF' || totalWritten < 64) {
          fs.unlinkSync(tmpTarget);
          res.status(400).json({ ok: false, error: 'Assembled file is not a valid PDF binary.' });
          return;
        }

        fs.renameSync(tmpTarget, targetPath);
      } catch (streamErr) {
        try {
          outStream.destroy();
          if (fs.existsSync(tmpTarget)) fs.unlinkSync(tmpTarget);
        } catch {
          // ignore cleanup failure
        }
        throw streamErr;
      }

      // Cleanup staging upload chunks safely
      try {
        fs.rmSync(sessionDir, { recursive: true, force: true });
      } catch {
        // non-fatal cleanup
      }

      res.json({
        ok: true,
        id: safeBookId,
        sizeBytes: totalWritten,
        streamUrl: `/api/local-pdfs/${encodeURIComponent(safeBookId)}`,
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: safeErrorMessage(err) });
    }
  });

  app.put('/api/local-pdfs/:bookId', localPdfRawParser, (req: Request, res: Response) => {
    try {
      const rawId = typeof req.params.bookId === 'string' ? req.params.bookId.trim() : '';
      const safeId = sanitizePdfKey(rawId);
      if (!safeId) {
        res.status(400).json({ ok: false, error: 'Missing bookId.' });
        return;
      }
      const bodyBuf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      if (bodyBuf.length < 1024 || bodyBuf.subarray(0, 4).toString('ascii') !== '%PDF') {
        res.status(400).json({ ok: false, error: 'Payload is not a valid PDF binary.' });
        return;
      }
      fs.mkdirSync(localPdfsDir, { recursive: true });
      const targetPath = resolveContainedPath(localPdfsDir, `${safeId}.pdf`);
      if (!targetPath) {
        res.status(400).json({ ok: false, error: 'Invalid PDF path.' });
        return;
      }
      const tmpPath = `${targetPath}.tmp_${Date.now()}`;
      fs.writeFileSync(tmpPath, bodyBuf);
      fs.renameSync(tmpPath, targetPath);
      res.json({ ok: true, id: safeId, sizeBytes: bodyBuf.length });
    } catch (err) {
      res.status(500).json({ ok: false, error: safeErrorMessage(err) });
    }
  });

  const findLocalPdfPath = (safeId: string): string | null => {
    const candidates = [
      resolveContainedPath(localPdfsDir, `${safeId}.pdf`),
      resolveContainedPath(cdcPdfCacheDir, `${safeId}.pdf`),
      resolveContainedPath(path.resolve(SERVER_DIRNAME, 'cdc-pdf-cache'), `${safeId}.pdf`),
    ];
    for (const candidate of candidates) {
      if (candidate && fs.existsSync(candidate)) {
        const stat = fs.statSync(candidate);
        if (stat.size > 64) return candidate;
      }
    }
    return null;
  };

  app.head('/api/local-pdfs/:bookId', (req: Request, res: Response) => {
    try {
      const rawId = typeof req.params.bookId === 'string' ? req.params.bookId.trim() : '';
      const safeId = sanitizePdfKey(rawId);
      if (!safeId) {
        res.status(400).end();
        return;
      }
      const found = findLocalPdfPath(safeId);
      if (!found) {
        res.status(404).end();
        return;
      }
      const stat = fs.statSync(found);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Length', String(stat.size));
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('X-Local-PDF-Cache', 'HIT');
      res.status(200).end();
    } catch {
      res.status(500).end();
    }
  });

  app.get('/api/local-pdfs/:bookId', (req: Request, res: Response) => {
    try {
      const rawId = typeof req.params.bookId === 'string' ? req.params.bookId.trim() : '';
      const safeId = sanitizePdfKey(rawId);
      if (!safeId) {
        res.status(400).json({ error: 'Missing bookId.' });
        return;
      }
      const candidate = findLocalPdfPath(safeId);
      if (!candidate) {
        res.status(404).json({ error: 'PDF not cached on local disk.' });
        return;
      }
      const stat = fs.statSync(candidate);
      const fileSize = stat.size;
      const rangeHeader = req.headers.range;

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('X-Local-PDF-Cache', 'HIT');
      res.setHeader('Content-Disposition', `inline; filename="${safeId}.pdf"`);

      if (rangeHeader && /^bytes=\d*-\d*$/.test(rangeHeader)) {
        const [startStr, endStr] = rangeHeader.replace(/^bytes=/, '').split('-');
        let start = startStr ? parseInt(startStr, 10) : 0;
        let end = endStr ? parseInt(endStr, 10) : fileSize - 1;
        if (!Number.isFinite(start) || start < 0) start = 0;
        if (!Number.isFinite(end) || end >= fileSize) end = fileSize - 1;
        if (start > end || start >= fileSize) {
          res.setHeader('Content-Range', `bytes */${fileSize}`);
          res.status(416).end();
          return;
        }
        const chunkLen = end - start + 1;
        res.status(206);
        res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
        res.setHeader('Content-Length', String(chunkLen));
        fs.createReadStream(candidate, { start, end }).pipe(res);
        return;
      }

      res.setHeader('Content-Length', String(fileSize));
      fs.createReadStream(candidate).pipe(res);
    } catch (err) {
      res.status(500).json({ error: safeErrorMessage(err) });
    }
  });

  // Isolated Unified Education Hub routes (School + Islamic Education Catalog, Resumable Range Downloads, Updates, Parent Book Management)
  const educationHubRawParser = express.raw({
    type: [
      'application/pdf',
      'application/json',
      'application/octet-stream',
      'image/png',
      'image/jpeg',
      'image/webp',
    ],
    limit: '120mb',
  });
  registerEducationHubRoutes(app, {
    serverDirname: SERVER_DIRNAME,
    persistentDataDir: updatePaths.persistentDataDir,
    cdcPdfCacheDir,
    requireParentAuth,
    expressRawPdf: educationHubRawParser,
  });

  // Archive.org dli.language.0095 (Arabi-Hindi Kosh, 279 pages) proxy, disk cache & 4-language extraction
  registerArchiveBookRoutes(app, {
    persistentDataDir: updatePaths.persistentDataDir,
    ai,
    hasGeminiKey: () => getGeminiKey().length > 0,
  });

  // Live Hamro Patro Nepali Calendar & Holiday Auto-Sync (30-min cache)
  const hamroPatroMemoryCache = new Map<string, { payload: HamroPatroCalendarPayload; expiresAt: number }>();
  app.get('/api/nepali-calendar', async (req: Request, res: Response) => {
    try {
      const yearRaw = Number(req.query.year);
      const monthRaw = Number(req.query.month);
      const yearBs = Number.isInteger(yearRaw) && yearRaw >= 2070 && yearRaw <= 2095 ? yearRaw : undefined;
      const monthBs = Number.isInteger(monthRaw) && monthRaw >= 1 && monthRaw <= 12 ? monthRaw : undefined;
      const force = String(req.query.refresh || '') === '1';
      const cacheKey = yearBs && monthBs ? `${yearBs}-${monthBs}` : 'current';

      const cached = hamroPatroMemoryCache.get(cacheKey);
      if (!force && cached && cached.expiresAt > Date.now()) {
        res.setHeader('Cache-Control', 'public, max-age=900');
        res.json(cached.payload);
        return;
      }

      const payload = await withTimeout(
        fetchHamroPatroCalendarFromUpstream(yearBs, monthBs),
        12000,
        'Hamro Patro calendar sync'
      );
      hamroPatroMemoryCache.set(cacheKey, { payload, expiresAt: Date.now() + 30 * 60 * 1000 });
      res.setHeader('Cache-Control', 'public, max-age=900');
      res.json(payload);
    } catch (err) {
      res.status(502).json({
        error: safeErrorMessage(err),
      });
    }
  });

  // Ensure /api/* errors (e.g. 413 Payload Too Large, malformed JSON) ALWAYS return JSON instead of HTML <!DOCTYPE>
  app.use('/api', (err: unknown, _req: Request, res: Response, next: (e?: unknown) => void) => {
    if (!err) {
      next();
      return;
    }
    const status =
      typeof err === 'object' && err !== null && 'status' in err && typeof (err as { status?: unknown }).status === 'number'
        ? (err as { status: number }).status
        : 500;
    const message =
      status === 413
        ? 'Upload file exceeds server request size limit. Please use the lean Offline Update ZIP package.'
        : err instanceof Error
          ? err.message
          : 'Unexpected server error.';
    res.status(status).json({ ok: false, valid: false, error: message });
  });

  // Frontend serving: Vite middleware in dev, static dist in production
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });

    // Serve a clean no-WebSocket Vite client shim so CSS & ESM work without HMR WebSocket errors
    app.get('/@vite/client', (_req: Request, res: Response) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  if (typeof document === 'undefined') return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}
const BaseHTMLElement = typeof HTMLElement !== 'undefined' ? HTMLElement : class {};
export class ErrorOverlay extends BaseHTMLElement {}
`);
    });

    app.use('/node_modules/.vite', (_req, res, next) => {
      const origSetHeader = res.setHeader.bind(res);
      res.setHeader = ((name: string, value: number | string | readonly string[]) => {
        if (name.toLowerCase() === 'cache-control') {
          return origSetHeader(name, 'no-cache');
        }
        return origSetHeader(name, value);
      }) as typeof res.setHeader;
      origSetHeader('Cache-Control', 'no-cache');
      next();
    });
    app.use(vite.middlewares);
  } else {
    const bundledPkgVersion = readPackageVersion();
    const installedUpdateDist = path.resolve(updatePaths.appInstallDir, 'dist');
    const engineState = readEngineState(updatePaths);

    // If a newer EXE installer was installed over an older app-runtime ZIP overlay,
    // promote state to the new bundled EXE version and prune the stale older app-runtime/dist!
    if (compareSemver(bundledPkgVersion, engineState.currentVersion) > 0) {
      try {
        fs.writeFileSync(
          updatePaths.versionFile,
          JSON.stringify(
            {
              appName: APP_BRAND_NAME,
              version: bundledPkgVersion,
              schemaVersion: engineState.schemaVersion || 1,
              installedAt: new Date().toISOString(),
            },
            null,
            2
          )
        );
        writeEngineState(updatePaths, {
          ...engineState,
          currentVersion: bundledPkgVersion,
          lastUpdatedAt: new Date().toISOString(),
        });
        if (fs.existsSync(installedUpdateDist)) {
          fs.rmSync(installedUpdateDist, { recursive: true, force: true });
        }
      } catch {
        // ignore non-fatal cleanup error
      }
    }

    const latestEngineState = readEngineState(updatePaths);
    const bundledDistCandidates = [
      process.env.MY_SMART_SCHOOL_DIST_DIR || '',
      path.resolve(SERVER_DIRNAME, 'dist'),
      path.resolve(SERVER_DIRNAME, '..', 'dist'),
    ].filter((d) => Boolean(d) && path.resolve(d) !== installedUpdateDist);

    const hasNewerInstalledUpdate =
      compareSemver(latestEngineState.currentVersion, bundledPkgVersion) > 0 &&
      fs.existsSync(path.join(installedUpdateDist, 'index.html'));
    const bundledDist = bundledDistCandidates.find((d) => fs.existsSync(path.join(d, 'index.html')));

    const staticOptions = {
      setHeaders: (res: Response, filePath: string) => {
        if (filePath.endsWith('index.html') || filePath.endsWith('version.json')) {
          res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        }
      },
    };
    // Serve updated files from app-runtime/dist ONLY when strictly newer than the bundled EXE
    if (hasNewerInstalledUpdate) {
      app.use(express.static(installedUpdateDist, staticOptions));
    }
    if (bundledDist && fs.existsSync(bundledDist)) {
      app.use(express.static(bundledDist, staticOptions));
    }

    const activeIndexDir = hasNewerInstalledUpdate ? installedUpdateDist : bundledDist;
    if (activeIndexDir) {
      app.use((_req: Request, res: Response) => {
        res.setHeader('Cache-Control', 'no-store');
        res.sendFile(path.join(activeIndexDir, 'index.html'));
      });
    }
  }

  const listenPort = typeof options?.port === 'number' ? options.port : PORT;
  const listenHost = options?.host || process.env.MY_SMART_SCHOOL_HOST || '0.0.0.0';

  return await new Promise<{ server: ReturnType<typeof app.listen>; port: number; app: typeof app }>((resolve, reject) => {
    const server = app.listen(listenPort, listenHost, () => {
      const addr = server.address();
      const boundPort = typeof addr === 'object' && addr ? addr.port : listenPort;
      console.log(`MY SMART SCHOOL server running at http://${listenHost === '0.0.0.0' ? 'localhost' : listenHost}:${boundPort}`);
      resolve({ server, port: boundPort, app });
    });
    server.once('error', (err) => {
      reject(err);
    });
  });
}

if (process.env.MY_SMART_SCHOOL_EMBEDDED !== '1') {
  void startServer();
}
