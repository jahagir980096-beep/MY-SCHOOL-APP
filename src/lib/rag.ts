import type { Chapter, TextChunk } from '../types';

const STOP_WORDS = new Set([
  'the', 'is', 'in', 'at', 'of', 'on', 'and', 'a', 'an', 'to', 'for', 'with',
  'by', 'from', 'as', 'that', 'this', 'are', 'was', 'were', 'be', 'it', 'or',
  'what', 'why', 'how', 'when', 'where', 'who', 'which', 'explain', 'give',
  'me', 'answer', 'question', 'chapter', 'page', 'book', 'about', 'can', 'you',
  'into', 'their', 'there', 'these', 'those', 'have', 'has', 'had', 'will',
  'would', 'could', 'should', 'make', 'short', 'notes', 'summarize', 'summary',
  'important', 'exam', 'questions', 'simple', 'english', 'nepali', 'hindi',
  'examples', 'difficult', 'words', 'meaning', 'tell', 'please',
  'का', 'के', 'की', 'को', 'मा', 'र', 'छ', 'छन्', 'हो', 'हुन्', 'है', 'हैं', 'में', 'से', 'पर', 'और', 'एक', 'यह', 'वह',
]);

export function tokenizeText(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

export function extractKeywords(text: string, maxCount = 24): string[] {
  const words = tokenizeText(text);
  const freq = new Map<string, number>();
  for (const w of words) {
    freq.set(w, (freq.get(w) || 0) + 1);
  }
  return Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
    .slice(0, maxCount)
    .map(([word]) => word.slice(0, 50));
}

export function splitPageIntoChunks(pageText: string, maxChars = 850, overlap = 120): string[] {
  const cleaned = pageText.replace(/\r\n/g, '\n').replace(/[ \t]+/g, ' ').trim();
  if (!cleaned) return [];
  if (cleaned.length <= maxChars) return [cleaned];

  const chunks: string[] = [];
  let start = 0;
  while (start < cleaned.length) {
    let end = Math.min(start + maxChars, cleaned.length);
    if (end < cleaned.length) {
      const lastBreak = Math.max(
        cleaned.lastIndexOf('\n', end),
        cleaned.lastIndexOf('. ', end),
        cleaned.lastIndexOf('। ', end)
      );
      if (lastBreak > start + maxChars * 0.48) {
        end = lastBreak + 1;
      }
    }
    const piece = cleaned.slice(start, end).trim();
    if (piece.length > 0) chunks.push(piece);
    if (end >= cleaned.length) break;
    start = Math.max(0, end - overlap);
  }
  return chunks;
}

export function findChapterForPage(pageNumber: number, chapters: Chapter[]): Chapter | undefined {
  return chapters.find((ch) => pageNumber >= ch.startPage && pageNumber <= ch.endPage);
}

export interface RankedChunk {
  chunk: TextChunk;
  score: number;
}

/**
 * 100% Offline BM25-inspired + phrase + prefix textbook passage retriever.
 * Works across English, Nepali, and Hindi Devanagari text with zero internet.
 */
export function retrieveRelevantChunks(
  chunks: TextChunk[],
  query: string,
  options?: {
    bookId?: string;
    chapterId?: string;
    chapterStartPage?: number;
    chapterEndPage?: number;
    topK?: number;
  }
): RankedChunk[] {
  const topK = options?.topK ?? 6;
  let pool = chunks;

  if (options?.bookId) {
    pool = pool.filter((c) => c.bookId === options.bookId);
  }
  if (options?.chapterStartPage && options?.chapterEndPage) {
    const inRange = pool.filter(
      (c) => c.pageNumber >= options.chapterStartPage! && c.pageNumber <= options.chapterEndPage!
    );
    if (inRange.length > 0) pool = inRange;
  } else if (options?.chapterId) {
    const inChapter = pool.filter((c) => c.chapterId === options.chapterId);
    if (inChapter.length > 0) pool = inChapter;
  }

  if (pool.length === 0) return [];

  const queryLower = query.toLowerCase().trim();
  const queryTerms = tokenizeText(query);

  // If query is a broad study command (e.g. "Summarize this chapter"), return evenly spread chunks
  if (queryTerms.length === 0) {
    const sorted = [...pool].sort((a, b) => a.pageNumber - b.pageNumber || a.chunkIndex - b.chunkIndex);
    if (sorted.length <= topK) {
      return sorted.map((chunk) => ({ chunk, score: 0.5 }));
    }
    const step = (sorted.length - 1) / Math.max(1, topK - 1);
    const picked: RankedChunk[] = [];
    for (let i = 0; i < topK; i++) {
      picked.push({ chunk: sorted[Math.round(i * step)], score: 0.5 });
    }
    return picked;
  }

  // Compute document frequency (IDF) across pool
  const docFreq = new Map<string, number>();
  const tokenizedPool = pool.map((chunk) => {
    const lower = chunk.text.toLowerCase();
    const tokens = tokenizeText(chunk.text);
    const tokenSet = new Set(tokens);
    for (const term of queryTerms) {
      if (tokenSet.has(term) || lower.includes(term)) {
        docFreq.set(term, (docFreq.get(term) || 0) + 1);
      }
    }
    return { chunk, lower, tokens, tokenSet };
  });

  const N = pool.length;
  const avgLen =
    tokenizedPool.reduce((sum, item) => sum + item.tokens.length, 0) / Math.max(1, N);
  const k1 = 1.4;
  const b = 0.65;

  const scored: RankedChunk[] = tokenizedPool.map(({ chunk, lower, tokens, tokenSet }) => {
    let score = 0;

    // Exact phrase match bonus
    if (queryLower.length >= 4 && lower.includes(queryLower)) {
      score += 3.5;
    }

    // Chapter title boost
    if (chunk.chapterTitle) {
      const chLower = chunk.chapterTitle.toLowerCase();
      for (const term of queryTerms) {
        if (chLower.includes(term)) score += 0.9;
      }
    }

    // BM25 term scoring + substring fallback for inflections/Devanagari forms
    let matchedTerms = 0;
    for (const term of queryTerms) {
      const df = docFreq.get(term) || 0;
      if (df === 0) continue;
      const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));

      let tf = 0;
      if (tokenSet.has(term)) {
        for (const tok of tokens) {
          if (tok === term) tf++;
        }
      } else if (term.length >= 4 && lower.includes(term)) {
        tf = 0.7;
      }

      if (tf > 0) {
        matchedTerms++;
        const denom = tf + k1 * (1 - b + (b * tokens.length) / Math.max(1, avgLen));
        score += idf * ((tf * (k1 + 1)) / Math.max(0.01, denom));
      }
    }

    // Coverage ratio bonus
    if (matchedTerms > 0) {
      score += (matchedTerms / queryTerms.length) * 1.4;
    }

    return { chunk, score };
  });

  scored.sort((a, b) => b.score - a.score || a.chunk.pageNumber - b.chunk.pageNumber);
  return scored.slice(0, topK);
}
