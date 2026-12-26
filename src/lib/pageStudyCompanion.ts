// 100% Offline Page Study Companion Engine
// Automatically builds Part 1/2/3 structure, Page Q&A (प्रश्न–उत्तर), Word Meanings (शब्द–अर्थ),
// and Lesson Grammar (पाठको व्याकरण) right beneath any opened PDF book — and caches offline!

import {
  ENGLISH_NEPALI_GRAMMAR_TOPICS,
  NEPALI_GRAMMAR_TOPICS,
  type GrammarTopic,
} from './grammarData';
import {
  getAllOfflineDictionaryEntries,
  nepaliToPhoneticRoman,
  type OfflineWordEntry,
} from './offlineDictionary';
import { toNepaliDigits } from './nepalDateUtils';
import type { Book, Chapter, ChapterStudyPack } from '../types';

export interface BookPartItem {
  partNumber: number;
  id: string;
  labelNe: string;
  labelEn: string;
  title: string;
  startPage: number;
  endPage: number;
}

export interface PageQaPair {
  id: string;
  question: string;
  answer: string;
  badgeNe: string;
  badgeEn: string;
  speakLang: 'ne' | 'en';
}

export interface PageWordMeaning {
  word: string;
  meaning: string;
  pronunciation?: string;
  category?: string;
  speakLang: 'ne' | 'en';
}

export interface PageGrammarSpotlight {
  id: string;
  tagNe: string;
  tagEn: string;
  detectedWords: string[];
  ruleNe: string;
  ruleEn: string;
  example: string;
  linkedTopic?: GrammarTopic;
}

export interface PageStudyCompanionData {
  bookId: string;
  pageNumber: number;
  partLabelNe: string;
  partLabelEn: string;
  isNepaliContent: boolean;
  summaryText: string;
  qaList: PageQaPair[];
  wordMeanings: PageWordMeaning[];
  grammarPoints: PageGrammarSpotlight[];
  savedOfflineAt: number;
}

const OFFLINE_COMPANION_CACHE_KEY = 'smart_school_page_companion_v1';
const MAX_CACHED_PAGES = 60;

// Lazily indexed offline dictionary maps for O(1) instant word-meaning scanning
let dictCache: {
  byEn: Map<string, OfflineWordEntry>;
  byNe: Map<string, OfflineWordEntry>;
} | null = null;

function getDictMaps() {
  if (dictCache) return dictCache;
  const entries = getAllOfflineDictionaryEntries();
  const byEn = new Map<string, OfflineWordEntry>();
  const byNe = new Map<string, OfflineWordEntry>();
  for (const e of entries) {
    const enKey = e.en.trim().toLowerCase();
    if (enKey && !enKey.includes(' ') && !byEn.has(enKey)) {
      byEn.set(enKey, e);
    }
    const neParts = e.ne.split(/[/,]/).map((s) => s.trim()).filter(Boolean);
    for (const np of neParts) {
      if (np.length >= 2 && !np.includes(' ') && !byNe.has(np)) {
        byNe.set(np, e);
      }
    }
  }
  dictCache = { byEn, byNe };
  return dictCache;
}

/**
 * Builds clean "Part 1 / Part 2 / Part 3" (पाठ १ / पाठ २ / पाठ ३) structure for ANY book.
 * Uses real detected chapters if present, or cleanly splits the textbook into manageable parts.
 */
export function buildBookParts(book: Book, chapters: Chapter[], totalPages: number): BookPartItem[] {
  const safeTotal = Math.max(1, totalPages || book.totalPages || 1);
  if (chapters.length > 0) {
    const sorted = [...chapters].sort((a, b) => a.startPage - b.startPage);
    return sorted.map((ch, idx) => ({
      partNumber: idx + 1,
      id: ch.id,
      labelNe: `पाठ ${toNepaliDigits(idx + 1)}`,
      labelEn: `Part ${idx + 1}`,
      title: ch.title.trim() || `Part ${idx + 1}`,
      startPage: Math.max(1, ch.startPage),
      endPage: Math.min(safeTotal, Math.max(ch.startPage, ch.endPage)),
    }));
  }

  // Auto-divide into clean Part 1, Part 2, Part 3... (approx 6–8 pages per part)
  const chunkSize = safeTotal <= 12 ? 3 : safeTotal <= 36 ? 5 : 8;
  const parts: BookPartItem[] = [];
  let partIdx = 1;
  for (let start = 1; start <= safeTotal; start += chunkSize) {
    const end = Math.min(safeTotal, start + chunkSize - 1);
    parts.push({
      partNumber: partIdx,
      id: `${book.id}_auto_part_${partIdx}`,
      labelNe: `पाठ ${toNepaliDigits(partIdx)}`,
      labelEn: `Part ${partIdx}`,
      title: `पृष्ठ ${toNepaliDigits(start)}–${toNepaliDigits(end)} (Pages ${start}–${end})`,
      startPage: start,
      endPage: end,
    });
    partIdx++;
  }
  return parts;
}

function detectIsNepaliText(text: string, book: Book): boolean {
  const devCount = (text.match(/[\u0900-\u097F]/g) || []).length;
  const latCount = (text.match(/[A-Za-z]/g) || []).length;
  if (devCount > 15 && devCount >= latCount * 0.5) return true;
  if (latCount > 25 && devCount < 8) return false;
  return /nepali|नेपाली|गणित|सेरोफेरो|सामाजिक|विज्ञान/.test(
    `${book.subjectName} ${book.title}`.toLowerCase()
  );
}

function cleanSentences(rawText: string): string[] {
  return rawText
    .replace(/\r/g, '\n')
    .split(/(?<=[।.?!])\s+|\n{2,}/)
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter((s) => s.length >= 16 && s.length <= 260)
    .filter((s) => !/^\d+$/.test(s) && !/^page\s*\d+$/i.test(s));
}

function extractWordMeaningsFromText(
  pageText: string,
  approvedPack?: ChapterStudyPack
): PageWordMeaning[] {
  const { byEn, byNe } = getDictMaps();
  const seen = new Set<string>();
  const results: PageWordMeaning[] = [];

  // 1. First include Parent-approved important words if available
  if (approvedPack?.importantWords?.length) {
    for (const iw of approvedPack.importantWords.slice(0, 8)) {
      const key = iw.word.trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      const isNeWord = /[\u0900-\u097F]/.test(iw.word);
      results.push({
        word: iw.word.trim(),
        meaning: iw.meaning?.trim() || (isNeWord ? 'पाठको महत्त्वपूर्ण शब्द' : 'Key lesson word'),
        pronunciation: isNeWord ? nepaliToPhoneticRoman(iw.word) : undefined,
        speakLang: isNeWord ? 'ne' : 'en',
      });
    }
  }

  // 2. Scan real English words on the current PDF page against offline English->Nepali dictionary
  const enTokens = pageText.match(/\b[A-Za-z]{3,20}\b/g) || [];
  const skipCommonEn = new Set([
    'the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'her', 'was', 'one', 'our',
    'out', 'has', 'his', 'how', 'its', 'may', 'who', 'did', 'get', 'let', 'put', 'too', 'use',
    'that', 'with', 'have', 'this', 'will', 'your', 'from', 'they', 'been', 'into', 'than',
    'then', 'them', 'some', 'such', 'what', 'when', 'were', 'which', 'their', 'there', 'these',
    'those', 'about', 'would', 'could', 'should', 'page', 'unit', 'lesson', 'class',
  ]);

  for (const raw of enTokens) {
    if (results.length >= 14) break;
    const lower = raw.toLowerCase();
    if (skipCommonEn.has(lower) || seen.has(lower)) continue;
    const stem = lower.endsWith('ies')
      ? lower.slice(0, -3) + 'y'
      : lower.endsWith('es')
        ? lower.slice(0, -2)
        : lower.endsWith('s')
          ? lower.slice(0, -1)
          : lower.endsWith('ing') && lower.length > 5
            ? lower.slice(0, -3)
            : lower.endsWith('ed') && lower.length > 4
              ? lower.slice(0, -2)
              : lower;
    const entry = byEn.get(lower) || byEn.get(stem);
    if (entry) {
      seen.add(lower);
      results.push({
        word: entry.en,
        meaning: entry.ne,
        pronunciation: entry.roman,
        category: entry.category,
        speakLang: 'en',
      });
    }
  }

  // 3. Scan real Nepali words on the current PDF page against offline Nepali->English dictionary
  const neTokens = pageText.match(/[\u0900-\u097F]{2,18}/g) || [];
  const skipCommonNe = new Set([
    'र', 'मा', 'को', 'का', 'की', 'ले', 'लाई', 'छ', 'छन्', 'छु', 'थियो', 'थिए', 'हो', 'हुन्',
    'यो', 'त्यो', 'यी', 'ती', 'पनि', 'तर', 'अनि', 'गरेर', 'गर्नुहोस्', 'भनेर', 'बाट', 'भए',
  ]);

  for (const raw of neTokens) {
    if (results.length >= 16) break;
    const cleaned = raw.trim();
    if (skipCommonNe.has(cleaned) || seen.has(cleaned)) continue;
    // Also strip common Nepali case suffixes (ले, लाई, मा, को, हरू) to find root dictionary word
    const stripped = cleaned.replace(/(हरू|लाई|बाट|देखि|सँग|ले|मा|को|का|की)$/, '');
    const entry = byNe.get(cleaned) || (stripped.length >= 2 ? byNe.get(stripped) : undefined);
    if (entry) {
      seen.add(cleaned);
      results.push({
        word: entry.ne.split('/')[0].trim(),
        meaning: `${entry.en}`,
        pronunciation: entry.roman,
        category: entry.category,
        speakLang: 'ne',
      });
    }
  }

  return results.slice(0, 12);
}

function buildPageQuestionsAndAnswers(
  book: Book,
  pageNumber: number,
  pageText: string,
  partTitle: string,
  isNepali: boolean,
  approvedPack?: ChapterStudyPack
): PageQaPair[] {
  const qaList: PageQaPair[] = [];

  // 1. Include Parent-Approved Q&A for this chapter first (if any)
  if (approvedPack) {
    const approvedItems = [
      ...approvedPack.shortQuestions,
      ...approvedPack.fillBlanks,
      ...approvedPack.mcqs,
    ].slice(0, 4);
    approvedItems.forEach((item, idx) => {
      qaList.push({
        id: `approved_${item.id || idx}`,
        question: item.question,
        answer: item.answer,
        badgeNe: 'स्वीकृत प्रश्न–उत्तर',
        badgeEn: 'Approved Q&A',
        speakLang: /[\u0900-\u097F]/.test(item.question) ? 'ne' : 'en',
      });
    });
  }

  const sentences = cleanSentences(pageText);

  // 2. Detect existing questions already printed inside the PDF textbook page!
  const printedQuestions = sentences.filter((s) => s.includes('?')).slice(0, 3);
  printedQuestions.forEach((qText, idx) => {
    const nextIdx = sentences.indexOf(qText) + 1;
    const nearbyAnswer =
      sentences[nextIdx] && !sentences[nextIdx].includes('?')
        ? sentences[nextIdx]
        : sentences.find((s) => !s.includes('?') && s.length > 22) ||
          (isNepali
            ? 'यस प्रश्नको उत्तर माथिको पाठको अनुच्छेद पढेर आफ्नै शब्दमा लेख्नुहोस्।'
            : 'Read the passage on this page carefully and answer in your own simple sentence.');
    qaList.push({
      id: `printed_q_${pageNumber}_${idx}`,
      question: qText,
      answer: nearbyAnswer,
      badgeNe: 'किताबको प्रश्न',
      badgeEn: 'Book Question',
      speakLang: /[\u0900-\u097F]/.test(qText) ? 'ne' : 'en',
    });
  });

  // 3. Generate grounded Q&A pairs from key informative sentences on this page
  const infoSentences = sentences.filter((s) => !s.includes('?'));
  if (infoSentences.length > 0 && qaList.length < 4) {
    const first = infoSentences[0];
    qaList.push({
      id: `auto_main_${pageNumber}`,
      question: isNepali
        ? `पृष्ठ ${toNepaliDigits(pageNumber)} (${partTitle}) मा मुख्य कुरा के बताइएको छ?`
        : `What is the main point on Page ${pageNumber} (${partTitle})?`,
      answer: first,
      badgeNe: 'मुख्य प्रश्न–उत्तर',
      badgeEn: 'Key Q&A',
      speakLang: isNepali ? 'ne' : 'en',
    });
  }

  for (let i = 1; i < infoSentences.length && qaList.length < 4; i++) {
    const sent = infoSentences[i];
    if (isNepali) {
      // Extract subject/topic words from start of sentence to form a natural Nepali question
      const words = sent.split(/\s+/).filter(Boolean);
      const topic = words.slice(0, Math.min(3, words.length)).join(' ');
      qaList.push({
        id: `auto_ne_${pageNumber}_${i}`,
        question: `"${topic}..." को बारेमा यस पाठले के भन्छ?`,
        answer: sent,
        badgeNe: 'पाठ अभ्यास',
        badgeEn: 'Lesson Q&A',
        speakLang: 'ne',
      });
    } else {
      const words = sent.split(/\s+/).filter(Boolean);
      const topic = words.slice(0, Math.min(3, words.length)).join(' ');
      qaList.push({
        id: `auto_en_${pageNumber}_${i}`,
        question: `What does this page explain about "${topic}..."?`,
        answer: sent,
        badgeNe: 'पाठ अभ्यास',
        badgeEn: 'Lesson Q&A',
        speakLang: 'en',
      });
    }
  }

  // 4. Fallback for picture-heavy pages (like Class 1 illustrated stories)
  if (qaList.length === 0) {
    qaList.push(
      {
        id: `pic_q1_${pageNumber}`,
        question: isNepali
          ? `पृष्ठ ${toNepaliDigits(pageNumber)} को चित्रमा के-के देख्न सकिन्छ?`
          : `What can you see in the picture on Page ${pageNumber}?`,
        answer: isNepali
          ? `माथिको ${book.title} (पृष्ठ ${toNepaliDigits(pageNumber)}) को चित्र ध्यान दिएर हेर्नुहोस् र चित्रमा देखिएका वस्तु, पात्र र रङहरूको नाम भन्नुहोस्।`
          : `Look carefully at the picture on Page ${pageNumber} of ${book.title} and name the people, objects, and colours you see.`,
        badgeNe: 'चित्र अभ्यास',
        badgeEn: 'Picture Q&A',
        speakLang: isNepali ? 'ne' : 'en',
      },
      {
        id: `pic_q2_${pageNumber}`,
        question: isNepali
          ? 'यो पाठ पढेर हामीले के नयाँ कुरा सिक्यौँ?'
          : 'What new thing did we learn from this page?',
        answer: isNepali
          ? 'पाठका मुख्य शब्दहरू उच्चारण गरेर पढ्नुहोस् र कापीमा सफा अक्षरमा २ वाक्य लेख्ने अभ्यास गर्नुहोस्।'
          : 'Read the key words aloud and practice writing two neat sentences in your notebook.',
        badgeNe: 'अभ्यास',
        badgeEn: 'Practice',
        speakLang: isNepali ? 'ne' : 'en',
      }
    );
  }

  return qaList.slice(0, 5);
}

function buildPageGrammarPoints(
  pageText: string,
  isNepali: boolean
): PageGrammarSpotlight[] {
  const points: PageGrammarSpotlight[] = [];

  if (isNepali) {
    // Detect Nepali pronouns, verbs/tenses, vibhakti suffixes right inside the page text!
    const pronouns = Array.from(
      new Set(
        (pageText.match(/(?:^|\s)(म|हामी|तिमी|तपाईं|ऊ|उनी|उहाँ|यो|त्यो|यी|ती)(?=\s|[।,?!]|$)/g) || [])
          .map((w) => w.trim())
      )
    ).slice(0, 5);
    if (pronouns.length > 0) {
      points.push({
        id: 'ne_gram_sarvanaam',
        tagNe: 'सर्वनाम (Pronoun)',
        tagEn: 'Nepali Pronoun (सर्वनाम)',
        detectedWords: pronouns,
        ruleNe: 'नामको सट्टामा प्रयोग हुने शब्दलाई सर्वनाम भनिन्छ (जस्तै: म, हामी, तिमी, ऊ, यो, त्यो)।',
        ruleEn: 'Words used in place of nouns are Sarvanaam (e.g., म, हामी, ऊ, यो).',
        example: 'म किताब पढ्छु। हामी विद्यालय जान्छौँ।',
        linkedTopic: NEPALI_GRAMMAR_TOPICS.find((t) => t.id === 'ne_sarvanaam'),
      });
    }

    const verbs = Array.from(
      new Set(
        (pageText.match(/[\u0900-\u097F]+(?:छु|छ|छन्|छौ|छौँ|थियो|थिए|गर्यो|गर्‍यो|नेछ|नेछन्)(?=\s|[।,?!]|$)/g) || [])
          .map((w) => w.trim())
      )
    ).slice(0, 5);
    if (verbs.length > 0) {
      points.push({
        id: 'ne_gram_kriya',
        tagNe: 'क्रियापद र काल (Verb & Tense)',
        tagEn: 'Nepali Verb & Tense (क्रिया र काल)',
        detectedWords: verbs,
        ruleNe: 'काम गर्नु वा हुनु बुझाउने शब्द क्रियापद हो। छ/छन् → वर्तमान काल, थियो/यो → भूत काल, नेछ → भविष्यत् काल।',
        ruleEn: 'Verbs show action & time: छ/छन् = Present, थियो = Past, नेछ = Future.',
        example: 'उनी पढ्छिन् (वर्तमान) · उनी पढिन् (भूत) · उनी पढ्नेछिन् (भविष्यत्)।',
        linkedTopic: NEPALI_GRAMMAR_TOPICS.find((t) => t.id === 'ne_kriya_kaal'),
      });
    }

    const vibhaktiWords = Array.from(
      new Set(
        (pageText.match(/[\u0900-\u097F]{2,}(?:ले|लाई|बाट|मा|को)(?=\s|[।,?!]|$)/g) || [])
          .map((w) => w.trim())
      )
    ).slice(0, 5);
    if (vibhaktiWords.length > 0) {
      points.push({
        id: 'ne_gram_karak',
        tagNe: 'कारक र विभक्ति (ले, लाई, मा, को)',
        tagEn: 'Nepali Case Markers (विभक्ति)',
        detectedWords: vibhaktiWords,
        ruleNe: 'नाम वा सर्वनामको पछाडि जोडिने ले, लाई, बाट, मा, को चिह्नलाई विभक्ति भनिन्छ। यी नामसँग जोडेर लेखिन्छन्।',
        ruleEn: 'Vibhakti suffixes (ले, लाई, बाट, मा, को) attach directly to nouns to show relation.',
        example: 'रामले किताबमा नाम लेख्यो।',
        linkedTopic: NEPALI_GRAMMAR_TOPICS.find((t) => t.id === 'ne_karak_vibhakti'),
      });
    }

    // Ensure at least 2 helpful Nepali grammar cards even on short/illustrated pages
    if (points.length < 2) {
      points.push({
        id: 'ne_gram_naam_default',
        tagNe: 'नाम र विशेषण (Noun & Adjective)',
        tagEn: 'Nepali Noun & Adjective',
        detectedWords: ['नाम (व्यक्ति/ठाउँ/वस्तु)', 'विशेषण (रङ/गुण/सङ्ख्या)'],
        ruleNe: 'कुनै व्यक्ति, वस्तु वा ठाउँको नामलाई "नाम" र त्यसको गुण/रङ बताउने शब्दलाई "विशेषण" भनिन्छ।',
        ruleEn: 'Nouns name things/people; Adjectives describe their quality, colour, or number.',
        example: 'रातो फूल (रातो = विशेषण, फूल = नाम)।',
        linkedTopic: NEPALI_GRAMMAR_TOPICS.find((t) => t.id === 'ne_naam'),
      });
    }
  } else {
    // English page grammar detection (Articles, Pronouns, Be/Have Verbs, Prepositions)
    const articles = Array.from(
      new Set((pageText.match(/\b(a|an|the)\s+[A-Za-z]{2,15}\b/gi) || []).map((w) => w.trim()))
    ).slice(0, 5);
    if (articles.length > 0) {
      points.push({
        id: 'en_gram_articles',
        tagNe: 'Articles (A, An, The — आर्टिकल)',
        tagEn: 'Articles: A, An, The',
        detectedWords: articles,
        ruleNe: 'व्यञ्जन ध्वनि अगाडि "a", स्वर ध्वनि (a, e, i, o, u sound) अगाडि "an" र खास वस्तुअगाडि "the" प्रयोग हुन्छ।',
        ruleEn: 'Use "a" before consonant sounds, "an" before vowel sounds, and "the" for specific nouns.',
        example: 'a book (एउटा किताब) · an apple (एउटा स्याउ) · the sun (सूर्य)',
        linkedTopic: ENGLISH_NEPALI_GRAMMAR_TOPICS.find((t) => t.id === 'en_ne_articles'),
      });
    }

    const helpingVerbs = Array.from(
      new Set(
        (pageText.match(/\b(is|am|are|was|were|has|have|had|will|can)\b/gi) || []).map((w) =>
          w.toLowerCase()
        )
      )
    ).slice(0, 6);
    if (helpingVerbs.length > 0) {
      points.push({
        id: 'en_gram_verbs',
        tagNe: 'Helping Verbs (सहायक क्रिया)',
        tagEn: 'Auxiliary / Helping Verbs',
        detectedWords: helpingVerbs,
        ruleNe: 'I सँग am, एकवचन (He/She/It) सँग is/was/has, र बहुवचन (We/You/They) सँग are/were/have लाग्छ।',
        ruleEn: 'I + am · He/She/It + is/was/has · We/You/They + are/were/have.',
        example: 'She is reading. (उनी पढ्दै छिन्।) · They are happy. (उनीहरू खुसी छन्।)',
        linkedTopic: ENGLISH_NEPALI_GRAMMAR_TOPICS.find((t) => t.id === 'en_ne_be_have_do'),
      });
    }

    const preps = Array.from(
      new Set(
        (pageText.match(/\b(in|on|at|under|between|behind|with|from|to|for)\b/gi) || []).map((w) =>
          w.toLowerCase()
        )
      )
    ).slice(0, 6);
    if (preps.length > 0) {
      points.push({
        id: 'en_gram_preps',
        tagNe: 'Prepositions (नामयोगी: in, on, at...)',
        tagEn: 'Prepositions (in, on, at, under)',
        detectedWords: preps,
        ruleNe: 'in = भित्र, on = माथि, at = ठ्याक्कै समय/स्थान, under = मुनि, with = सँग।',
        ruleEn: 'Prepositions show position or time: in (inside), on (surface), at (exact time/place).',
        example: 'The book is on the table. (किताब टेबलमाथि छ।)',
        linkedTopic: ENGLISH_NEPALI_GRAMMAR_TOPICS.find((t) => t.id === 'en_ne_prepositions'),
      });
    }

    if (points.length < 2) {
      points.push({
        id: 'en_gram_tense_default',
        tagNe: 'Sentence Order & Present Tense',
        tagEn: 'English ↔ Nepali Sentence Order',
        detectedWords: ['Subject + Verb + Object', 'Present Tense'],
        ruleNe: 'अङ्ग्रेजीमा Subject + Verb + Object हुन्छ (I read a book), नेपालीमा कर्ता + कर्म + क्रिया हुन्छ (म किताब पढ्छु)।',
        ruleEn: 'English follows S + V + O ("I read a book"); Nepali follows S + O + V ("म किताब पढ्छु").',
        example: 'We learn English daily. = हामी हरेक दिन अङ्ग्रेजी सिक्छौँ।',
        linkedTopic: ENGLISH_NEPALI_GRAMMAR_TOPICS.find((t) => t.id === 'en_ne_present_tense'),
      });
    }
  }

  return points.slice(0, 3);
}

let companionStoreMem: Record<string, PageStudyCompanionData> | null = null;
let companionPersistTimer: ReturnType<typeof setTimeout> | null = null;

function readCompanionStore(): Record<string, PageStudyCompanionData> {
  if (companionStoreMem) return companionStoreMem;
  try {
    const raw = localStorage.getItem(OFFLINE_COMPANION_CACHE_KEY);
    companionStoreMem = raw ? (JSON.parse(raw) as Record<string, PageStudyCompanionData>) : {};
  } catch {
    companionStoreMem = {};
  }
  return companionStoreMem;
}

function scheduleCompanionPersist(): void {
  if (companionPersistTimer !== null) return;
  companionPersistTimer = setTimeout(() => {
    companionPersistTimer = null;
    if (!companionStoreMem) return;
    try {
      localStorage.setItem(OFFLINE_COMPANION_CACHE_KEY, JSON.stringify(companionStoreMem));
    } catch {
      // Ignore localStorage quota limits gracefully
    }
  }, 600);
}

function writeCompanionCache(key: string, data: PageStudyCompanionData): void {
  const store = readCompanionStore();
  store[key] = data;
  const keys = Object.keys(store);
  if (keys.length > MAX_CACHED_PAGES) {
    keys
      .sort((a, b) => (store[a]?.savedOfflineAt || 0) - (store[b]?.savedOfflineAt || 0))
      .slice(0, keys.length - MAX_CACHED_PAGES)
      .forEach((oldKey) => delete store[oldKey]);
  }
  scheduleCompanionPersist();
}

export function getCachedPageCompanion(bookId: string, pageNumber: number): PageStudyCompanionData | null {
  const store = readCompanionStore();
  return store[`${bookId}_p${pageNumber}`] || null;
}

export function buildAndSavePageStudyCompanion(params: {
  book: Book;
  pageNumber: number;
  pageText: string;
  activePart: BookPartItem | null;
  approvedPack?: ChapterStudyPack;
}): PageStudyCompanionData {
  const { book, pageNumber, pageText, activePart, approvedPack } = params;
  const cleanText = (pageText || '').trim();
  const isNepali = detectIsNepaliText(cleanText, book);
  const partLabelNe = activePart
    ? `${activePart.labelNe}: ${activePart.title}`
    : `पृष्ठ ${toNepaliDigits(pageNumber)}`;
  const partLabelEn = activePart
    ? `${activePart.labelEn}: ${activePart.title}`
    : `Page ${pageNumber}`;

  const sentences = cleanSentences(cleanText);
  const summaryText =
    approvedPack?.revisionSummary ||
    sentences.slice(0, 2).join(' ') ||
    (isNepali
      ? `${book.title} को ${partLabelNe} (पृष्ठ ${toNepaliDigits(pageNumber)})। माथिको पाठ र चित्र हेरेर तलका प्रश्न–उत्तर, शब्द–अर्थ र व्याकरण अभ्यास गर्नुहोस्।`
      : `${book.title} — ${partLabelEn} (Page ${pageNumber}). Study the page above and practice the Q&A, Word Meanings, and Grammar below.`);

  const qaList = buildPageQuestionsAndAnswers(
    book,
    pageNumber,
    cleanText,
    activePart?.title || book.subjectName,
    isNepali,
    approvedPack
  );
  const wordMeanings = extractWordMeaningsFromText(cleanText, approvedPack);
  const grammarPoints = buildPageGrammarPoints(cleanText, isNepali);

  const data: PageStudyCompanionData = {
    bookId: book.id,
    pageNumber,
    partLabelNe,
    partLabelEn,
    isNepaliContent: isNepali,
    summaryText,
    qaList,
    wordMeanings,
    grammarPoints,
    savedOfflineAt: Date.now(),
  };

  // Automatically save offline so this page opens instantly even without internet
  writeCompanionCache(`${book.id}_p${pageNumber}`, data);
  return data;
}
