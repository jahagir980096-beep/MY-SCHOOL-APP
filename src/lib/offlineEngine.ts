import type {
  ChapterStudyPack,
  Citation,
  ExamDifficulty,
  ExamQuestion,
  GeneratedQuestion,
  QuestionType,
  StudyLanguage,
  TextChunk,
} from '../types';
import { extractKeywords, retrieveRelevantChunks, tokenizeText } from './rag';

export interface DetectedChapterDraft {
  chapterNumber: number;
  title: string;
  startPage: number;
  endPage: number;
  summary: string;
}

const CHAPTER_REGEX =
  /^(?:chapter|unit|lesson|module|part|topic|section|पाठ|अध्याय|एकाइ|इकाई)\s*([0-9०-९IVXLCDM]+)?\s*[:.\-–—]?\s*(.*)$/i;

const SCANNED_PLACEHOLDER_RX =
  /\[(?:scanned|image-based)\s*(?:\/\s*image-based)?\s*page|no embedded text layer|manual page text|ocr pending/i;

function isPlaceholderChunkText(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return true;
  if (SCANNED_PLACEHOLDER_RX.test(trimmed) && trimmed.length < 220) return true;
  return false;
}

function splitSentences(text: string, minLen = 18): string[] {
  const normalized = text.replace(/\r\n/g, '\n');
  const rawLines = normalized.split(/\n+/);
  const results: string[] = [];

  for (const line of rawLines) {
    const cleanLine = line.replace(/\s+/g, ' ').trim();
    if (!cleanLine || isPlaceholderChunkText(cleanLine)) continue;
    const parts = cleanLine.split(/(?<=[.!?।])\s+/);
    for (const part of parts) {
      const s = part.trim();
      if (s.length >= minLen && s.length <= 420) {
        results.push(s);
      }
    }
  }
  return results;
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function replaceTermUnicodeSafe(sentence: string, term: string, replacement: string, replaceAll = false): string {
  const escaped = escapeRegex(term);
  const isAscii = /^[a-z0-9_]+$/i.test(term);
  const pattern = isAscii ? `\\b${escaped}\\b` : escaped;
  const flags = replaceAll ? 'gi' : 'i';
  return sentence.replace(new RegExp(pattern, flags), replacement);
}

const CROSS_LINGUAL_HINTS: Array<[RegExp, string]> = [
  [/प्रकाश\s*संश्लेषण|प्रकाशसंश्लेषण|हरितकण/i, 'photosynthesis chlorophyll stomata glucose sunlight plant'],
  [/पौध|बिरुवा|पात|पत्त/i, 'plant leaf photosynthesis chlorophyll starch roots'],
  [/भोजन|आहार|पोषक|प्रोटीन|विटामिन|खनिज/i, 'food nutrients balanced diet carbohydrates proteins vitamins minerals deficiency'],
  [/सौर\s*मंडल|सौर्यमण्डल|सूर्य|ग्रह|पृथ्वी|घूर्णन|परिक्रमण/i, 'solar system sun planets earth rotation revolution orbit seasons'],
  [/भिन्न|दशमलव|अंश|हर/i, 'fraction numerator denominator decimal lcm proper improper'],
  [/कोण|त्रिभुज|क्षेत्रफल|परिमाप|ज्यामिति/i, 'angle triangle perimeter area rectangle square geometry degrees'],
  [/बीजगणित|समीकरण|चर/i, 'algebra variable constant equation linear'],
  [/संज्ञा|सर्वनाम|क्रिया|विशेषण|काल|व्याकरण/i, 'noun pronoun verb adjective tense grammar sentence parts speech'],
  [/नेपाल|हिमाल|पहाड|तराई|नदी|कोशी|सगरमाथा/i, 'nepal himalayan mountain hill terai everest koshi gandaki karnali geography'],
  [/लोकतंत्र|प्रजातन्त्र|नागरिक|कर्तव्य|अधिकार/i, 'democracy citizen civic duties community rights voting'],
];

function expandCrossLingualQuery(query: string): string {
  const additions: string[] = [];
  for (const [rx, terms] of CROSS_LINGUAL_HINTS) {
    if (rx.test(query)) additions.push(terms);
  }
  return additions.length > 0 ? `${query} ${additions.join(' ')}` : query;
}

function cleanSnippet(text: string, maxLen = 220): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen - 3).trim()}...`;
}

export function detectChaptersOffline(
  pages: Array<{ pageNumber: number; text: string }>,
  totalPages: number,
  bookTitle: string
): DetectedChapterDraft[] {
  const found: Array<{ title: string; startPage: number; preview: string }> = [];

  for (const page of pages) {
    const lines = page.text
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length >= 3 && l.length <= 95);

    const topLines = lines.slice(0, 8);
    for (let i = 0; i < topLines.length; i++) {
      const line = topLines[i];
      const match = line.match(CHAPTER_REGEX);
      if (match) {
        let label = line;
        if ((!match[2] || match[2].trim().length < 2) && topLines[i + 1] && topLines[i + 1].length <= 75) {
          label = `${line} - ${topLines[i + 1]}`;
        }
        const alreadyNear = found.some((f) => Math.abs(f.startPage - page.pageNumber) <= 1);
        if (!alreadyNear) {
          found.push({
            title: label.slice(0, 110),
            startPage: page.pageNumber,
            preview: cleanSnippet(page.text, 140),
          });
        }
        break;
      }
    }
  }

  if (found.length >= 2) {
    return found.slice(0, 30).map((item, idx) => {
      const next = found[idx + 1];
      const endPage = next ? Math.max(item.startPage, next.startPage - 1) : totalPages;
      return {
        chapterNumber: idx + 1,
        title: item.title,
        startPage: item.startPage,
        endPage,
        summary: item.preview || `Covers pages ${item.startPage} to ${endPage}.`,
      };
    });
  }

  // Fallback: organize cleanly into balanced study units
  const chunkSize = totalPages <= 12 ? Math.max(1, totalPages) : totalPages <= 40 ? 8 : 15;
  const result: DetectedChapterDraft[] = [];
  let num = 1;
  for (let start = 1; start <= totalPages; start += chunkSize) {
    const end = Math.min(totalPages, start + chunkSize - 1);
    const firstPage = pages.find((p) => p.pageNumber >= start && p.pageNumber <= end && p.text.trim().length > 20);
    const firstLine = firstPage?.text
      .split('\n')
      .map((l) => l.trim())
      .find((l) => l.length >= 5 && l.length <= 75);
    result.push({
      chapterNumber: num,
      title: totalPages <= 12 ? `${bookTitle} (Complete)` : firstLine ? `Unit ${num}: ${firstLine}` : `Unit ${num} (Pages ${start}–${end})`,
      startPage: start,
      endPage: end,
      summary: firstPage ? cleanSnippet(firstPage.text, 140) : `Pages ${start} to ${end}`,
    });
    num++;
  }
  return result;
}

const LANGUAGE_HEADERS: Record<
  StudyLanguage,
  {
    summaryPrefix: string;
    notesPrefix: string;
    examPrefix: string;
    wordsPrefix: string;
    examplesPrefix: string;
    notFound: string;
    additionalTip: string;
    simpleGuide: string;
  }
> = {
  en: {
    summaryPrefix: 'Textbook Chapter Summary',
    notesPrefix: 'Short Revision Notes (From Textbook)',
    examPrefix: 'Important Exam Questions (Based on Textbook)',
    wordsPrefix: 'Key & Difficult Terms from the Textbook',
    examplesPrefix: 'Examples & Evidence from the Textbook',
    notFound:
      'I could not find a direct match for this question in the currently uploaded textbooks. Please check that the relevant textbook PDF is uploaded and indexed in the Digital Library, or try selecting a specific book/chapter.',
    additionalTip:
      'Study Tip (Offline Tutor): Re-read the cited pages carefully, underline key definitions, and try writing a 2-sentence answer in your own words.',
    simpleGuide:
      'Step-by-step understanding: Break the main concept into (1) definition, (2) key facts from the cited page, and (3) one real-world example.',
  },
  ne: {
    summaryPrefix: 'पाठ्यपुस्तकको सारांश (Textbook Summary)',
    notesPrefix: 'छोटो रिभिजन नोट्स (पाठ्यपुस्तकमा आधारित)',
    examPrefix: 'परीक्षाका लागि महत्त्वपूर्ण प्रश्नहरू (पाठ्यपुस्तकबाट)',
    wordsPrefix: 'पाठ्यपुस्तकका मुख्य तथा कठिन शब्दहरू',
    examplesPrefix: 'पाठ्यपुस्तकका उदाहरण र मुख्य बुँदाहरू',
    notFound:
      'अपलोड गरिएका पाठ्यपुस्तकहरूमा यो प्रश्नको सिधा उत्तर भेटिएन। कृपया सम्बन्धित किताबको PDF लाइब्रेरीमा अपलोड भएको छ कि छैन जाँच गर्नुहोस् वा खास किताब र अध्याय छान्नुहोस्।',
    additionalTip:
      'अध्ययन सुझाव (अफलाइन टिचर): तल दिइएको पृष्ठ नम्बर खोलेर मुख्य परिभाषा र बुँदाहरू दोहोर्‍याएर पढ्नुहोस् र आफ्नै शब्दमा लेख्ने अभ्यास गर्नुहोस्।',
    simpleGuide:
      'सजिलो बुझाइ: पहिले मुख्य परिभाषा बुझ्नुहोस्, त्यसपछि पाठ्यपुस्तकका मुख्य तथ्यहरू र एउटा दैनिक जीवनको उदाहरण जोडेर याद गर्नुहोस्।',
  },
  ur: {
    summaryPrefix: 'درسی کتاب کا خلاصہ (Textbook Summary)',
    notesPrefix: 'مختصر نظرثانی نوٹس (درسی کتاب سے)',
    examPrefix: 'امتحان کے اہم سوالات (درسی کتاب کی بنیاد پر)',
    wordsPrefix: 'درسی کتاب کے اہم اور مشکل الفاظ',
    examplesPrefix: 'درسی کتاب سے مثالیں اور اہم نکات',
    notFound:
      'اس سوال کا براہ راست جواب موجودہ کتابوں میں نہیں ملا۔ براہ کرم متعلقہ کتاب منتخب کریں یا لائبریری میں کتاب چیک کریں۔',
    additionalTip:
      'مطالعہ کا مشورہ (آف لائن استاد): دیے گئے صفحہ نمبر کو غور سے دوبارہ پڑھیں، اہم نکات یاد کریں اور اپنے الفاظ میں لکھنے کی مشق کریں۔',
    simpleGuide:
      'آسان تفہیم: پہلے بنیادی تعریف سمجھیں، پھر کتاب کے اہم حقائق اور ایک روزمرہ زندگی کی مثال کے ساتھ یاد کریں۔',
  },
};

function guessSyllables(word: string): string {
  const clean = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!clean) return word;
  if (clean.length <= 4) return clean;
  const parts = clean.match(/[^aeiouy]*[aeiouy]+(?:[^aeiouy](?![aeiouy]))?/g);
  return parts && parts.length > 1 ? parts.join('-') : clean;
}

export interface OfflineTutorResponse {
  foundInTextbook: boolean;
  textbookAnswer: string;
  additionalExplanation: string;
  citations: Citation[];
}

export function answerOfflineQuestion(params: {
  question: string;
  mode?: string;
  language: StudyLanguage;
  classLevel?: string;
  allChunks: TextChunk[];
  bookId?: string;
  chapterId?: string;
  chapterStartPage?: number;
  chapterEndPage?: number;
}): OfflineTutorResponse {
  const { question, mode = 'answer', language, classLevel, allChunks, bookId, chapterId, chapterStartPage, chapterEndPage } = params;
  const langCopy = LANGUAGE_HEADERS[language] || LANGUAGE_HEADERS.en;

  const isBroadMode = [
    'summarize',
    'short_notes',
    'exam_questions',
    'difficult_words',
    'explain',
    'simple_en',
    'nepali',
    'examples',
  ].includes(mode);

  const isGenericPrompt =
    isBroadMode ||
    /^(explain this|summarize|make crisp|list and explain|give clear|prepare the most|answer the key question|यो पाठको)/i.test(
      question.trim()
    );

  const expandedQuery = expandCrossLingualQuery(question);
  const queryForSearch = isGenericPrompt ? '' : expandedQuery;

  const ranked = retrieveRelevantChunks(allChunks, queryForSearch, {
    bookId,
    chapterId,
    chapterStartPage,
    chapterEndPage,
    topK: 6,
  });

  // For specific questions, ensure we have a meaningful match; if a specific chapter is chosen, allow lower threshold
  const minScore = chapterId ? 0.15 : 0.25;
  const hasRealMatch =
    ranked.length > 0 && (isGenericPrompt || ranked[0].score >= minScore);

  if (!hasRealMatch) {
    return {
      foundInTextbook: false,
      textbookAnswer: langCopy.notFound,
      additionalExplanation: langCopy.simpleGuide,
      citations: [],
    };
  }

  const topChunks = ranked.filter((r, idx) => idx === 0 || r.score >= 0.25 || isGenericPrompt).slice(0, 5);
  const queryTerms = tokenizeText(expandedQuery);

  // Rank individual sentences from the retrieved textbook chunks
  const candidateSentences: Array<{
    sentence: string;
    score: number;
    chunk: TextChunk;
  }> = [];

  for (const { chunk, score: chunkScore } of topChunks) {
    const sentences = splitSentences(chunk.text);
    for (const sentence of sentences) {
      const lower = sentence.toLowerCase();
      let sScore = chunkScore * 0.4;
      for (const term of queryTerms) {
        if (lower.includes(term)) sScore += 1.2;
      }
      if (/\b(is|are|means|defined as|called|consists of|because|therefore|example|for instance|अर्थ|भनिन्छ|कहलाता|उदाहरण)\b/i.test(sentence)) {
        sScore += 0.45;
      }
      candidateSentences.push({ sentence, score: sScore, chunk });
    }
  }

  candidateSentences.sort((a, b) => b.score - a.score || a.chunk.pageNumber - b.chunk.pageNumber);

  // Deduplicate sentences
  const uniqueSentences: typeof candidateSentences = [];
  const seen = new Set<string>();
  for (const item of candidateSentences) {
    const key = item.sentence.toLowerCase().slice(0, 60);
    if (!seen.has(key)) {
      seen.add(key);
      uniqueSentences.push(item);
    }
    if (uniqueSentences.length >= 8) break;
  }

  const citations: Citation[] = topChunks.slice(0, 4).map(({ chunk }) => ({
    bookTitle: chunk.bookTitle,
    chapterTitle: chunk.chapterTitle || `Page ${chunk.pageNumber}`,
    pageNumber: chunk.pageNumber,
    quote: cleanSnippet(chunk.text, 160),
  }));

  const combinedText = topChunks.map((t) => t.chunk.text).join('\n');
  const keyTerms = extractKeywords(combinedText, 12);

  let textbookAnswer = '';
  let additionalExplanation = '';

  if (mode === 'summarize') {
    const bullets = uniqueSentences.slice(0, 5).map((s) => `• ${s.sentence} (Page ${s.chunk.pageNumber})`);
    textbookAnswer = `${langCopy.summaryPrefix}:\n\n${bullets.join('\n')}`;
    additionalExplanation = `${langCopy.simpleGuide}\n\nKey concepts covered: ${keyTerms.slice(0, 8).join(', ')}.`;
  } else if (mode === 'short_notes') {
    const bullets = uniqueSentences.slice(0, 6).map((s, idx) => `${idx + 1}. ${s.sentence} [p. ${s.chunk.pageNumber}]`);
    textbookAnswer = `${langCopy.notesPrefix}:\n\n${bullets.join('\n')}`;
    additionalExplanation = `Key terms to memorize${classLevel ? ` (${classLevel})` : ''}: ${keyTerms.slice(0, 10).join(', ')}.\n\n${langCopy.additionalTip}`;
  } else if (mode === 'difficult_words') {
    const difficult = extractKeywords(combinedText, 30)
      .filter((w) => w.length >= 6)
      .slice(0, 8);
    const lines = difficult.map((word) => {
      const ctx = uniqueSentences.find((s) => s.sentence.toLowerCase().includes(word));
      const syl = /^[a-z]+$/i.test(word) ? ` (${guessSyllables(word)})` : '';
      return `• **${word}**${syl}: ${ctx ? cleanSnippet(ctx.sentence, 150) : 'Key term used in this chapter.'}`;
    });
    textbookAnswer =
      lines.length > 0
        ? `${langCopy.wordsPrefix}:\n\n${lines.join('\n')}`
        : `${langCopy.wordsPrefix}:\n\n${uniqueSentences.slice(0, 4).map((s) => `• ${s.sentence}`).join('\n')}`;
    additionalExplanation = `Practice reading each word aloud using the syllable guide, and use each word in one sentence of your own. ${langCopy.additionalTip}`;
  } else if (mode === 'exam_questions') {
    const examLines = uniqueSentences.slice(0, 5).map((s, idx) => {
      const term = extractKeywords(s.sentence, 2)[0] || 'this concept';
      return `${idx + 1}. Explain "${term}" based on Page ${s.chunk.pageNumber}.\n   Answer clue: ${cleanSnippet(s.sentence, 160)}`;
    });
    textbookAnswer = `${langCopy.examPrefix}:\n\n${examLines.join('\n\n')}`;
    additionalExplanation = `Exam Strategy: Practice writing clear 3–5 line answers for each question above and use the Practice Exam tab to test yourself offline.`;
  } else if (mode === 'examples') {
    const exampleSentences = uniqueSentences.filter((s) =>
      /\b(example|instance|such as|like|including|e\.g\.|उदाहरण|जस्तै)\b/i.test(s.sentence)
    );
    const chosen = (exampleSentences.length > 0 ? exampleSentences : uniqueSentences).slice(0, 5);
    textbookAnswer = `${langCopy.examplesPrefix}:\n\n${chosen.map((s) => `• ${s.sentence} (Page ${s.chunk.pageNumber})`).join('\n')}`;
    additionalExplanation = `Try connecting these textbook points to something you observe at home or school. ${langCopy.additionalTip}`;
  } else {
    // Default: answer / explain / simple_en / nepali / hindi
    const core = uniqueSentences.slice(0, 4);
    if (core.length > 0) {
      textbookAnswer = core.map((s) => `${s.sentence} (Page ${s.chunk.pageNumber})`).join('\n\n');
    } else {
      textbookAnswer = cleanSnippet(topChunks[0].chunk.text, 550);
    }

    const extraLines = [
      langCopy.simpleGuide,
      keyTerms.length > 0 ? `Important keywords from this topic: ${keyTerms.slice(0, 7).join(', ')}.` : '',
      langCopy.additionalTip,
    ].filter(Boolean);
    additionalExplanation = extraLines.join('\n\n');
  }

  return {
    foundInTextbook: true,
    textbookAnswer,
    additionalExplanation,
    citations,
  };
}

function pickDistractors(correctTerm: string, pool: string[], count = 3): string[] {
  const correctLower = correctTerm.toLowerCase();
  const isDevanagari = /[\u0900-\u097F]/.test(correctTerm);
  const minWordLen = isDevanagari ? 2 : 3;
  const filtered = pool.filter(
    (w) =>
      w.toLowerCase() !== correctLower &&
      w.length >= minWordLen &&
      !correctLower.includes(w.toLowerCase()) &&
      !w.toLowerCase().includes(correctLower)
  );
  const unique = Array.from(new Set(filtered));
  const distractors: string[] = [];
  for (const w of unique) {
    distractors.push(isDevanagari ? w : w.charAt(0).toUpperCase() + w.slice(1));
    if (distractors.length >= count) break;
  }
  const fallbacks = isDevanagari
    ? ['माथिको कुनै पनि होइन', 'अन्य विषयवस्तु', 'फरक उत्तर', 'सम्बन्धित होइन']
    : ['None of the above', 'General concept', 'Unrelated factor', 'Alternative process'];
  while (distractors.length < count) {
    distractors.push(fallbacks[distractors.length % fallbacks.length]);
  }
  return distractors;
}

function deterministicShuffle<T>(arr: T[], seed: number): T[] {
  const copy = [...arr];
  let s = seed + 17;
  for (let i = copy.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = s % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function extractFactCandidates(chunks: TextChunk[]) {
  const usableChunks = chunks.filter((c) => !isPlaceholderChunkText(c.text));
  const allKeywords = extractKeywords(usableChunks.map((c) => c.text).join(' '), 80);
  const candidates: Array<{
    sentence: string;
    keyword: string;
    pageNumber: number;
    chapterTitle: string;
  }> = [];
  const seenSentences = new Set<string>();

  const collect = (minSentenceLen: number, minAsciiKwLen: number, minIndicKwLen: number) => {
    for (const chunk of usableChunks) {
      const sentences = splitSentences(chunk.text, minSentenceLen);
      for (const sentence of sentences) {
        if (sentence.length < minSentenceLen || sentence.length > 320) continue;
        const normKey = sentence.toLowerCase();
        if (seenSentences.has(normKey)) continue;
        const kws = extractKeywords(sentence, 6).filter((w) => {
          const isIndic = /[\u0900-\u097F\u0600-\u06FF]/.test(w);
          return w.length >= (isIndic ? minIndicKwLen : minAsciiKwLen);
        });
        if (kws.length === 0) continue;
        seenSentences.add(normKey);
        candidates.push({
          sentence,
          keyword: kws[0],
          pageNumber: chunk.pageNumber,
          chapterTitle: chunk.chapterTitle || `Page ${chunk.pageNumber}`,
        });
      }
    }
  };

  // Pass 1: Standard clean textbook sentences
  collect(28, 4, 3);
  // Pass 2: Shorter Grade 1-5 sentences, poems, exercises & Nepali lines
  if (candidates.length < 5) {
    collect(12, 3, 2);
  }
  // Pass 3: Sparse bullet/list chunks — build clean short snippet candidates directly
  if (candidates.length === 0 && usableChunks.length > 0) {
    for (const chunk of usableChunks) {
      const snippet = cleanSnippet(chunk.text, 180);
      if (snippet.length < 8) continue;
      const kws = extractKeywords(snippet, 4).filter((w) => w.length >= 2);
      if (kws.length === 0) continue;
      candidates.push({
        sentence: snippet,
        keyword: kws[0],
        pageNumber: chunk.pageNumber,
        chapterTitle: chunk.chapterTitle || `Page ${chunk.pageNumber}`,
      });
    }
  }

  return { candidates, allKeywords };
}

export function generateOfflineQuestions(params: {
  questionType: QuestionType;
  count: number;
  bookTitle: string;
  chapterTitle?: string;
  chunks: TextChunk[];
}): GeneratedQuestion[] {
  const { questionType, count, bookTitle, chapterTitle, chunks } = params;
  const { candidates, allKeywords } = extractFactCandidates(chunks);

  if (candidates.length === 0) {
    return [
      {
        id: 'q1',
        prompt: `Summarize the main topic covered in ${chapterTitle || bookTitle}.`,
        modelAnswer: cleanSnippet(chunks[0]?.text || 'Refer to the uploaded textbook chapter.', 260),
        explanation: 'Generated directly from the uploaded textbook content.',
        pageReference: chunks[0]?.pageNumber || 1,
      },
    ];
  }

  // Spread selections evenly across candidates
  const desired = Math.min(Math.max(1, count), Math.max(1, candidates.length));
  const step = candidates.length > desired ? (candidates.length - 1) / Math.max(1, desired - 1) : 1;
  const picked = Array.from({ length: desired }, (_, i) => candidates[Math.min(candidates.length - 1, Math.round(i * step))]);

  if (questionType === 'match') {
    const pairs = picked.slice(0, Math.min(5, picked.length)).map((c) => {
      const term = c.keyword.charAt(0).toUpperCase() + c.keyword.slice(1);
      const clue = cleanSnippet(replaceTermUnicodeSafe(c.sentence, c.keyword, '_____', true), 110);
      return { left: term, right: clue };
    });
    return [
      {
        id: 'q1',
        prompt: `Match each textbook key term from "${chapterTitle || bookTitle}" with its correct statement:`,
        modelAnswer: pairs.map((p) => `${p.left} → ${p.right}`).join('\n'),
        explanation: `All terms are taken directly from ${bookTitle} (Page ${picked[0].pageNumber}).`,
        pageReference: picked[0].pageNumber,
        matchPairs: pairs,
      },
    ];
  }

  return picked.map((item, idx) => {
    const id = `q${idx + 1}`;
    const capKey = item.keyword.charAt(0).toUpperCase() + item.keyword.slice(1);
    const blanked = replaceTermUnicodeSafe(item.sentence, item.keyword, '________');

    if (questionType === 'mcq') {
      const distractors = pickDistractors(item.keyword, allKeywords, 3);
      const rawOptions = [capKey, ...distractors];
      const options = deterministicShuffle(rawOptions, idx + item.pageNumber);
      const correctOptionIndex = options.indexOf(capKey);

      return {
        id,
        prompt: `Complete the textbook statement: "${blanked}"`,
        options,
        correctOptionIndex,
        modelAnswer: capKey,
        explanation: `According to ${bookTitle} (Page ${item.pageNumber}): ${item.sentence}`,
        pageReference: item.pageNumber,
      };
    }

    if (questionType === 'true_false') {
      const makeFalse = idx % 2 === 1 && allKeywords.length > 3;
      const altWord = pickDistractors(item.keyword, allKeywords, 1)[0];
      const statement = makeFalse
        ? replaceTermUnicodeSafe(item.sentence, item.keyword, altWord)
        : item.sentence;
      const correctOptionIndex = makeFalse ? 1 : 0;

      return {
        id,
        prompt: `True or False: ${statement}`,
        options: ['True', 'False'],
        correctOptionIndex,
        modelAnswer: makeFalse ? 'False' : 'True',
        explanation: makeFalse
          ? `False. The textbook states on Page ${item.pageNumber}: "${item.sentence}"`
          : `True. Directly stated on Page ${item.pageNumber} of ${bookTitle}.`,
        pageReference: item.pageNumber,
      };
    }

    if (questionType === 'fill_blank') {
      return {
        id,
        prompt: `Fill in the blank: ${blanked}`,
        modelAnswer: capKey,
        explanation: `Textbook reference (Page ${item.pageNumber}): ${item.sentence}`,
        pageReference: item.pageNumber,
      };
    }

    if (questionType === 'long' || questionType === 'important_exam') {
      const neighbor = candidates[Math.min(candidates.length - 1, idx + 1)];
      const longAnswer =
        neighbor && neighbor.sentence !== item.sentence
          ? `${item.sentence} ${neighbor.sentence}`
          : item.sentence;
      return {
        id,
        prompt:
          questionType === 'important_exam'
            ? `[Exam Practice] Explain the concept of "${capKey}" as described in ${item.chapterTitle}.`
            : `Write a detailed explanation about "${capKey}" based on ${item.chapterTitle}.`,
        modelAnswer: longAnswer,
        explanation: `Refer to Page ${item.pageNumber} of ${bookTitle} for full details.`,
        pageReference: item.pageNumber,
      };
    }

    // Default: short answer
    return {
      id,
      prompt: `What does the textbook explain about "${capKey}"?`,
      modelAnswer: item.sentence,
      explanation: `Source: ${bookTitle}, ${item.chapterTitle}, Page ${item.pageNumber}.`,
      pageReference: item.pageNumber,
    };
  });
}

export function evaluateOfflineWrittenAnswer(params: {
  studentAnswer: string;
  modelAnswer: string;
}): { isCorrect: boolean; score: number; feedback: string; tip: string } {
  const { studentAnswer, modelAnswer } = params;
  const trimmed = studentAnswer.trim();
  if (!trimmed) {
    return {
      isCorrect: false,
      score: 0,
      feedback: 'No answer written yet.',
      tip: 'Read the textbook page reference and try writing the main idea in your own words.',
    };
  }

  const modelLower = modelAnswer.toLowerCase().trim();
  const studentLower = trimmed.toLowerCase();

  // Exact or near-exact short answer / fill-in-the-blank match
  if (studentLower === modelLower || (modelLower.length <= 25 && studentLower.includes(modelLower))) {
    return {
      isCorrect: true,
      score: 10,
      feedback: 'Excellent! Your answer matches the textbook accurately.',
      tip: 'Great work—keep revising regularly.',
    };
  }

  const modelTerms = Array.from(new Set(tokenizeText(modelAnswer)));
  const studentTerms = new Set(tokenizeText(studentAnswer));

  if (modelTerms.length === 0) {
    const pass = trimmed.length >= 12;
    return {
      isCorrect: pass,
      score: pass ? 8 : 4,
      feedback: pass ? 'Good effort!' : 'Try expanding your answer with more detail from the textbook.',
      tip: 'Compare your answer with the textbook model answer below.',
    };
  }

  const matched: string[] = [];
  const missing: string[] = [];
  for (const term of modelTerms) {
    if (studentTerms.has(term) || studentLower.includes(term)) {
      matched.push(term);
    } else {
      missing.push(term);
    }
  }

  const ratio = matched.length / modelTerms.length;
  const score = Math.min(10, Math.max(1, Math.round(ratio * 10)));
  const isCorrect = score >= 6;

  const feedback =
    score >= 8
      ? 'Great job! You included the key concepts from the textbook.'
      : score >= 6
        ? 'Good answer! You covered the main idea, and you can make it even stronger.'
        : 'Partially correct. Compare your answer with the textbook model answer to strengthen key points.';

  const tip =
    missing.length > 0
      ? `Try including key textbook terms like: ${missing.slice(0, 4).join(', ')}.`
      : 'Well-structured answer!';

  return { isCorrect, score, feedback, tip };
}

export function generateOfflineExam(params: {
  difficulty: ExamDifficulty;
  questionCount: number;
  bookTitle: string;
  chunks: TextChunk[];
  approvedPacks?: ChapterStudyPack[];
  fallbackQuestions?: ExamQuestion[];
}): ExamQuestion[] {
  const { difficulty, questionCount, bookTitle, chunks, approvedPacks, fallbackQuestions } = params;
  const results: ExamQuestion[] = [];

  // 1. Prioritize Parent-Approved Smart Book Study Pack MCQs if available
  if (approvedPacks && approvedPacks.length > 0) {
    for (const pack of approvedPacks) {
      if (pack.approvalStatus !== 'approved') continue;
      const packMcqs = [...(pack.mcqs || []), ...(pack.practiceTestQuestions || [])];
      for (const entry of packMcqs) {
        if (!entry.options || entry.options.length < 2) continue;
        const correctIdx =
          typeof entry.correctOptionIndex === 'number' &&
          entry.correctOptionIndex >= 0 &&
          entry.correctOptionIndex < entry.options.length
            ? entry.correctOptionIndex
            : Math.max(0, entry.options.findIndex((o) => o.trim().toLowerCase() === entry.answer.trim().toLowerCase()));
        results.push({
          id: `exam_q_${results.length + 1}`,
          question: entry.question,
          options: entry.options,
          correctIndex: correctIdx,
          explanation: entry.explanation || `Textbook answer (Page ${entry.pageReference}): ${entry.answer}`,
          pageReference: entry.pageReference || 1,
          chapterTitle: pack.chapterTitle || `Page ${entry.pageReference || 1}`,
        });
        if (results.length >= questionCount) return results;
      }
    }
  }

  // 2. Build questions directly from extracted textbook passages (Unicode Nepali + English)
  const { candidates, allKeywords } = extractFactCandidates(chunks);

  if (candidates.length > 0) {
    const filtered = candidates.filter((c) => {
      if (difficulty === 'easy') return c.sentence.length <= 150;
      if (difficulty === 'hard') return c.sentence.length >= 75;
      return true;
    });

    const source = filtered.length >= 3 ? filtered : candidates;
    const needed = Math.max(0, questionCount - results.length);
    const count = Math.min(needed, Math.max(1, source.length));
    const step = source.length > count ? (source.length - 1) / Math.max(1, count - 1) : 1;

    for (let idx = 0; idx < count; idx++) {
      const item = source[Math.min(source.length - 1, Math.round(idx * step))];
      const isDevanagari = /[\u0900-\u097F]/.test(item.keyword);
      const displayKey = isDevanagari
        ? item.keyword
        : item.keyword.charAt(0).toUpperCase() + item.keyword.slice(1);
      const blanked = replaceTermUnicodeSafe(item.sentence, item.keyword, '________');
      const distractors = pickDistractors(item.keyword, allKeywords, 3);
      const options = deterministicShuffle([displayKey, ...distractors], (idx + results.length) * 13 + item.pageNumber);
      const correctIndex = options.indexOf(displayKey);

      const stem = isDevanagari
        ? difficulty === 'hard'
          ? `${item.chapterTitle} अनुसार खाली ठाउँमा मिल्ने सही शब्द छान्नुहोस्:\n"${blanked}"`
          : `पाठ्यपुस्तक (${bookTitle}) अनुसार खाली ठाउँ भर्नुहोस्:\n"${blanked}"`
        : difficulty === 'hard'
          ? `Based on ${item.chapterTitle}, which term correctly completes this textbook concept?\n"${blanked}"`
          : difficulty === 'easy'
            ? `Choose the correct word from the textbook: "${blanked}"`
            : `According to ${bookTitle}, fill in the missing term: "${blanked}"`;

      results.push({
        id: `exam_q_${results.length + 1}`,
        question: stem,
        options,
        correctIndex,
        explanation: `Textbook reference (Page ${item.pageNumber}, ${item.chapterTitle}): ${item.sentence}`,
        pageReference: item.pageNumber,
        chapterTitle: item.chapterTitle,
      });
    }
  }

  if (results.length > 0) {
    return results.slice(0, questionCount);
  }

  // 3. Fallback for scanned / image-only PDFs with zero embedded text layer
  if (fallbackQuestions && fallbackQuestions.length > 0) {
    const shuffled = deterministicShuffle(fallbackQuestions, bookTitle.length * 31 + questionCount);
    return shuffled.slice(0, Math.min(questionCount, shuffled.length)).map((q, idx) => ({
      ...q,
      id: `exam_q_${idx + 1}`,
    }));
  }

  return [];
}

export function lookupWordOffline(params: {
  selection: string;
  context: string;
  allChunks: TextChunk[];
  language: StudyLanguage;
}): {
  term: string;
  pronunciation: string;
  simpleMeaning: string;
  example: string;
  matchedPages: Array<{ bookTitle: string; pageNumber: number; snippet: string }>;
} {
  const { selection, context, allChunks, language } = params;
  const term = selection.trim().slice(0, 80);
  const termLower = term.toLowerCase();
  const pronunciation = /^[a-z\s-]+$/i.test(term)
    ? term
        .split(/\s+/)
        .map((w) => guessSyllables(w))
        .join(' ')
    : term;

  // Find occurrences across uploaded textbooks
  const matchedPages: Array<{ bookTitle: string; pageNumber: number; snippet: string }> = [];
  for (const ch of allChunks) {
    if (ch.text.toLowerCase().includes(termLower)) {
      const sentence =
        splitSentences(ch.text).find((s) => s.toLowerCase().includes(termLower)) || cleanSnippet(ch.text, 160);
      matchedPages.push({
        bookTitle: ch.bookTitle,
        pageNumber: ch.pageNumber,
        snippet: cleanSnippet(sentence, 180),
      });
      if (matchedPages.length >= 3) break;
    }
  }

  const contextSentence =
    splitSentences(context).find((s) => s.toLowerCase().includes(termLower)) ||
    matchedPages[0]?.snippet ||
    cleanSnippet(context, 180);

  const simpleMeaning =
    language === 'ne'
      ? `पाठ्यपुस्तकमा "${term}" को प्रयोग: ${contextSentence}`
      : `Textbook context for "${term}": ${contextSentence}`;

  const example =
    matchedPages.length > 0
      ? `Found in ${matchedPages[0].bookTitle} (Page ${matchedPages[0].pageNumber}): "${matchedPages[0].snippet}"`
      : `Read the surrounding paragraph carefully to understand how "${term}" connects to the topic.`;

  return {
    term,
    pronunciation,
    simpleMeaning,
    example,
    matchedPages,
  };
}

export interface ExtractedPageQa {
  id: string;
  bookId: string;
  bookTitle: string;
  pageNumber: number;
  printedPageNumber: number | null;
  chapterTitle: string;
  question: string;
  answer: string;
  category: 'textbook' | 'definition' | 'short' | 'important';
}

/**
 * Builds real, zero-dummy Questions & Answers directly from the extracted text
 * of every page (Page 1, Page 2, Page 3...) of a loaded PDF textbook.
 * 1) First detects explicit Q&A pairs already present in the PDF text.
 * 2) Then builds accurate definition & concept Q&As strictly from the real page sentences.
 */
export function buildPageWiseQaFromChunks(chunks: TextChunk[], bookTitle: string): ExtractedPageQa[] {
  if (chunks.length === 0) return [];

  // Group all chunks by exact PDF page number
  const byPage = new Map<
    number,
    { bookId: string; chapterTitle: string; printedPageNumber: number | null; text: string }
  >();
  const sorted = [...chunks].sort((a, b) => a.pageNumber - b.pageNumber || a.chunkIndex - b.chunkIndex);

  for (const ch of sorted) {
    const existing = byPage.get(ch.pageNumber);
    if (!existing) {
      byPage.set(ch.pageNumber, {
        bookId: ch.bookId,
        chapterTitle: ch.chapterTitle || `Page ${ch.pageNumber}`,
        printedPageNumber: ch.printedPageNumber ?? null,
        text: ch.text,
      });
    } else {
      existing.text = `${existing.text}\n${ch.text}`;
    }
  }

  const results: ExtractedPageQa[] = [];

  for (const [pageNumber, entry] of byPage.entries()) {
    const pageText = entry.text.trim();
    if (pageText.length < 20) continue;

    const pageSeen = new Set<string>();
    const addQa = (
      question: string,
      answer: string,
      category: ExtractedPageQa['category']
    ) => {
      const qClean = question.replace(/\s+/g, ' ').trim();
      const aClean = answer.replace(/\s+/g, ' ').trim();
      if (qClean.length < 10 || aClean.length < 12) return;
      const dedupeKey = qClean.toLowerCase().slice(0, 55);
      if (pageSeen.has(dedupeKey)) return;
      pageSeen.add(dedupeKey);
      results.push({
        id: `auto_qa_${entry.bookId}_p${pageNumber}_${results.length + 1}`,
        bookId: entry.bookId,
        bookTitle,
        pageNumber,
        printedPageNumber: entry.printedPageNumber,
        chapterTitle: entry.chapterTitle,
        question: qClean,
        answer: aClean,
        category,
      });
    };

    // 1. Parse explicit Q:/Ans: and प्रश्न:/उत्तर: pairs (both inline and multiline)
    const inlineQaRegex =
      /(?:^|[\n.।!?]\s*)(?:Q\.?\s*\d*|Question\s*\d*|प्रश्न\s*[0-9०-९]*)\s*[:.\-–]?\s*([^\n?]+?\?)\s*(?:Ans\.?|Answer|A\.?|उत्तर)\s*[:.\-–]?\s*([^\n]+(?:\n(?!(?:Q\.?\s*\d*|Question\s*\d*|प्रश्न\s*[0-9०-९]*)\s*[:.\-–]?)[^\n]+)?)/gi;

    let remainingText = pageText;
    let inlineMatch: RegExpExecArray | null;
    while ((inlineMatch = inlineQaRegex.exec(pageText)) !== null) {
      const qText = inlineMatch[1]?.trim() || '';
      const aText = inlineMatch[2]?.trim() || '';
      if (qText.length >= 6 && aText.length >= 10) {
        addQa(qText, aText, 'textbook');
        remainingText = remainingText.replace(inlineMatch[0], '\n');
      }
    }

    const lines = remainingText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    for (let i = 0; i < lines.length; i++) {
      const qMatch = lines[i].match(
        /^(?:Q\.?\s*\d*|Question\s*\d*|प्रश्न\s*[0-9०-९]*)\s*[:.\-–]?\s*(.+)$/i
      );
      if (qMatch && qMatch[1] && qMatch[1].length >= 8) {
        const nextLine = lines[i + 1] || '';
        const aMatch = nextLine.match(
          /^(?:Ans\.?|Answer|A\.?|उत्तर)\s*[:.\-–]?\s*(.+)$/i
        );
        if (aMatch && aMatch[1]) {
          addQa(qMatch[1], aMatch[1], 'textbook');
          i++;
        }
      }
    }

    const GENERIC_SKIP_TERMS = new Set([
      'anything', 'something', 'everything', 'nothing', 'someone', 'everyone',
      'because', 'through', 'between', 'without', 'another', 'different', 'important',
      'example', 'answer', 'question', 'following', 'called', 'known', 'makes', 'using',
      'किसे', 'कहते', 'कहलाता', 'कहलाती', 'कैसे', 'क्या', 'होता', 'होती', 'होते', 'भनिन्छ', 'हुन्छ', 'प्रश्न', 'उत्तर', 'किसी', 'वस्तु', 'क्रिया',
    ]);

    const extractCleanTopicTerm = (sentence: string, devanagari: boolean): string | null => {
      if (devanagari) {
        const words = (sentence.match(/[\u0900-\u097F]{2,}/g) || []).filter(
          (w) => !GENERIC_SKIP_TERMS.has(w) && w.length >= 2
        );
        return words[0] || null;
      }
      const kws = extractKeywords(sentence, 5).filter(
        (w) => w.length >= 4 && !GENERIC_SKIP_TERMS.has(w.toLowerCase())
      );
      if (!kws[0]) return null;
      return kws[0].charAt(0).toUpperCase() + kws[0].slice(1);
    };

    const usedTerms = new Set<string>();

    // 2. Extract genuine definition & explanation Q&As from real textbook sentences on this page
    const sentences = splitSentences(remainingText);
    const isDevanagari = /[\u0900-\u097F]/.test(remainingText);

    for (const sentence of sentences) {
      if (pageSeen.size >= 4) break;
      if (/^(?:Q\.?|Question|Ans\.?|Answer|प्रश्न|उत्तर)\s*[:.\-–]/i.test(sentence)) continue;

      // Pattern A: English definition ("X is defined as...", "X is the process...", "X are...")
      const defEn = sentence.match(
        /^([A-Z][A-Za-z0-9\s\-]{2,42}?)\s+(is defined as|is the|is a|is an|are the|are|means|refers to)\s+(.{18,})$/
      );
      if (defEn) {
        const subject = defEn[1].trim();
        const verb = defEn[2].toLowerCase().startsWith('are') ? 'are' : 'is';
        if (
          subject.split(/\s+/).length <= 6 &&
          !/^(this|that|these|those|it|there|here|they|we|you|some|many|all|anything|something)\b/i.test(subject)
        ) {
          usedTerms.add(subject.toLowerCase());
          addQa(`What ${verb} ${subject}?`, sentence, 'definition');
          continue;
        }
      }

      // Pattern B: Nepali definition ("... भनिन्छ।", "... हो।", "... हुन्छ।")
      if (isDevanagari && /(?:भनिन्छ|हो|हुन्छ|भन्नाले)/.test(sentence)) {
        const term = extractCleanTopicTerm(sentence, true);
        if (term && !usedTerms.has(term)) {
          usedTerms.add(term);
          addQa(`"${term}" भनेको के हो? (पृष्ठ ${pageNumber})`, sentence, 'definition');
          continue;
        }
      }
    }

    // 3. Fill up to 3 high-value concept Q&As per page from the richest sentences on that exact page
    for (let i = 0; i < sentences.length && pageSeen.size < 3; i++) {
      const sentence = sentences[i];
      if (/^(?:Q\.?|Question|Ans\.?|Answer|प्रश्न|उत्तर)\s*[:.\-–]/i.test(sentence)) continue;
      const keyTerm = extractCleanTopicTerm(sentence, isDevanagari);
      if (!keyTerm || usedTerms.has(keyTerm.toLowerCase())) continue;
      usedTerms.add(keyTerm.toLowerCase());

      const nextSentence = sentences[i + 1];
      const combinedAnswer =
        nextSentence && sentence.length < 130 ? `${sentence} ${nextSentence}` : sentence;

      if (isDevanagari) {
        addQa(
          `पृष्ठ ${pageNumber} अनुसार "${keyTerm}" बारे बुझाइदिनुहोस्।`,
          combinedAnswer,
          pageSeen.size === 0 ? 'important' : 'short'
        );
      } else {
        addQa(
          `Explain "${keyTerm}" as taught on Page ${pageNumber}.`,
          combinedAnswer,
          pageSeen.size === 0 ? 'important' : 'short'
        );
      }
    }

    // Fallback if page has short text (e.g., bullet notes or headings)
    if (pageSeen.size === 0 && pageText.length >= 20) {
      const heading = lines[0]?.slice(0, 75) || `Page ${pageNumber}`;
      addQa(
        `What are the key points covered on Page ${pageNumber} (${heading})?`,
        cleanSnippet(pageText, 380),
        'short'
      );
    }
  }

  return results;
}

