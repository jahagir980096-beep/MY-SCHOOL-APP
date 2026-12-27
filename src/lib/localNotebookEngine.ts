export type LocalNotebookLang = 'ne' | 'en' | 'ur';
export type LocalStudioMode = 'study_guide' | 'summary' | 'faq' | 'flashcards' | 'quiz' | 'podcast';

export interface LocalNotebookSourceInput {
  title: string;
  content: string;
}

export interface LocalCitationRef {
  sourceIndex: number;
  sourceTitle: string;
  quote: string;
}

export interface LocalAskResult {
  answer: string;
  citations: LocalCitationRef[];
  followUpQuestions: string[];
  source: 'local_offline';
}

export interface LocalStudyGuideResult {
  title: string;
  overview: string;
  keyPoints: string[];
  keyTerms: Array<{ term: string; definition: string }>;
  examTips: string[];
}

export interface LocalFaqResult {
  title: string;
  items: Array<{ question: string; answer: string; sourceIndex: number }>;
}

export interface LocalFlashcardsResult {
  title: string;
  cards: Array<{ front: string; back: string; sourceIndex: number }>;
}

export interface LocalQuizResult {
  title: string;
  questions: Array<{
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
    sourceIndex: number;
  }>;
}

export interface LocalPodcastResult {
  title: string;
  summary: string;
  turns: Array<{
    speaker: string;
    speakerName: string;
    text: string;
  }>;
}

const STOP_WORDS = new Set([
  'the', 'is', 'are', 'was', 'were', 'a', 'an', 'of', 'to', 'in', 'on', 'for', 'and', 'or', 'by',
  'with', 'this', 'that', 'what', 'which', 'how', 'why', 'when', 'where', 'from', 'into', 'about',
  'can', 'do', 'does', 'did', 'tell', 'me', 'give', 'please', 'explain', 'say', 'write', 'short',
  'को', 'का', 'की', 'मा', 'र', 'छ', 'छन्', 'हो', 'हुन्', 'थियो', 'यो', 'त्यो', 'यी', 'तिनी',
  'के', 'कसरी', 'किन', 'कहाँ', 'कहिले', 'भन्ने', 'बारेमा', 'बताउनुहोस्', 'दिनुहोस्', 'गर', 'गर्नुहोस्',
  'ले', 'लाई', 'बाट', 'देखि', 'सँग', 'तथा', 'वा', 'पनि', 'नै', 'तर', 'छैन', 'हुँदैन',
  'کا', 'کی', 'کے', 'میں', 'اور', 'ہے', 'ہیں', 'یہ', 'وہ', 'کیا', 'کیسے', 'بتائیں', 'سے', 'کو',
]);

function normalizeText(text: string): string {
  return text.replace(/\r\n/g, '\n').replace(/\s+/g, ' ').trim();
}

function tokenize(text: string): string[] {
  const matches = text.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) || [];
  return matches.filter((tok) => tok.length >= 2 && !STOP_WORDS.has(tok));
}

function splitSentences(text: string): string[] {
  const normalized = text.replace(/\r\n/g, '\n');
  const lines = normalized.split(/\n+/);
  const out: string[] = [];
  for (const line of lines) {
    const clean = line.trim();
    if (!clean) continue;
    const parts = clean.split(/(?<=[।.!?؟۔])\s+/u);
    for (const part of parts) {
      const s = part.trim();
      if (s.length >= 12) out.push(s);
    }
  }
  return out;
}

interface ExtractedSentence {
  sourceIndex: number;
  sourceTitle: string;
  text: string;
  tokens: string[];
  score: number;
}

interface TermPair {
  term: string;
  definition: string;
  sourceIndex: number;
  sourceTitle: string;
}

function extractSentencesFromSources(sources: LocalNotebookSourceInput[]): ExtractedSentence[] {
  const items: ExtractedSentence[] = [];
  sources.forEach((src, i) => {
    const sourceIndex = i + 1;
    const sourceTitle = (src.title || `Source ${sourceIndex}`).trim();
    const sents = splitSentences(src.content || '');
    for (const s of sents.slice(0, 60)) {
      const cleaned = s.slice(0, 320);
      items.push({
        sourceIndex,
        sourceTitle,
        text: cleaned,
        tokens: tokenize(cleaned),
        score: 0,
      });
    }
  });
  return items;
}

function extractTermPairs(sources: LocalNotebookSourceInput[]): TermPair[] {
  const pairs: TermPair[] = [];
  const seen = new Set<string>();
  sources.forEach((src, i) => {
    const sourceIndex = i + 1;
    const sourceTitle = (src.title || `Source ${sourceIndex}`).trim();
    const rawChunks = (src.content || '').split(/[\n]+|(?:[।.۔]\s*)/u);
    for (const chunk of rawChunks) {
      const m = /^\s*([^:—\-]{2,48})\s*[:—\-]\s*(.{4,180})\s*$/.exec(chunk.trim());
      if (!m) continue;
      const term = m[1].replace(/^[\d•*\-.\s]+/, '').trim();
      const definition = m[2].trim().replace(/[।.]$/, '');
      if (term.length < 2 || definition.length < 3) continue;
      const key = term.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      pairs.push({ term, definition, sourceIndex, sourceTitle });
      if (pairs.length >= 20) return;
    }
  });
  return pairs;
}

function labelFor(lang: LocalNotebookLang, ne: string, en: string, ur: string): string {
  if (lang === 'en') return en;
  if (lang === 'ur') return ur;
  return ne;
}

function buildFollowUps(
  lang: LocalNotebookLang,
  sources: LocalNotebookSourceInput[],
  terms: TermPair[]
): string[] {
  const firstTitle = (sources[0]?.title || 'Source').slice(0, 40);
  const firstTerm = terms[0]?.term;
  if (lang === 'en') {
    return [
      `Summarize the main points of "${firstTitle}"`,
      firstTerm ? `What does "${firstTerm}" mean?` : 'What are the most important facts to remember?',
      'Give me 3 practice questions for my exam',
    ];
  }
  if (lang === 'ur') {
    return [
      `"${firstTitle}" کا خلاصہ بتائیں`,
      firstTerm ? `"${firstTerm}" کا کیا مطلب ہے؟` : 'اس سبق کے اہم نکات کیا ہیں؟',
      'امتحان کے لیے 3 اہم سوال بتائیں',
    ];
  }
  return [
    `"${firstTitle}" को मुख्य सारांश के हो?`,
    firstTerm ? `"${firstTerm}" को अर्थ के हो?` : 'यो पाठका सबैभन्दा महत्वपूर्ण बुँदाहरू के हुन्?',
    'परीक्षाको लागि मुख्य बुँदा र अभ्यास प्रश्न दिनुहोस्',
  ];
}

export function answerNotebookLocally(params: {
  question: string;
  language: LocalNotebookLang;
  sources: LocalNotebookSourceInput[];
}): LocalAskResult {
  const { question, language, sources } = params;
  const validSources = sources.filter((s) => s.content && s.content.trim().length > 0);
  if (validSources.length === 0) {
    return {
      answer: labelFor(
        language,
        'पहिले बायाँ तर्फबाट कम्तीमा १ स्रोत (किताब वा नोट) थप्नुहोस् र छान्नुहोस्।',
        'Please add and check at least 1 source on the left first.',
        'پہلے بائیں طرف کم از کم ایک ماخذ شامل اور منتخب کریں۔'
      ),
      citations: [],
      followUpQuestions: [],
      source: 'local_offline',
    };
  }

  const sentences = extractSentencesFromSources(validSources);
  const terms = extractTermPairs(validSources);
  const qLower = question.toLowerCase();
  const isSummaryQuery = /summary|summarize|overview|main point|सारांश|मुख्य|के छ|सुरु|خلاصہ|اہم/.test(qLower);
  const isTermsQuery = /word|term|meaning|vocab|शब्द|अर्थ|परिभाषा|الفاظ|معنی/.test(qLower);
  const qTokens = tokenize(question);

  // Score sentences by keyword overlap + phrase match + position bonus for summaries
  const scored = sentences.map((s, idx) => {
    let score = 0;
    const sLower = s.text.toLowerCase();
    for (const tok of qTokens) {
      if (s.tokens.includes(tok)) {
        score += 4;
      } else if (sLower.includes(tok)) {
        score += 2;
      }
    }
    if (isSummaryQuery && idx < 6) {
      score += 3;
    }
    if (isTermsQuery && /[:—\-]/.test(s.text)) {
      score += 3;
    }
    if (s.text.length >= 30 && s.text.length <= 220) {
      score += 0.5;
    }
    return { ...s, score };
  });

  scored.sort((a, b) => b.score - a.score);

  const chosen: ExtractedSentence[] = [];
  const usedTexts = new Set<string>();
  const topPool = scored.filter((s) => s.score > 0);
  const candidates = topPool.length > 0 ? topPool : sentences.slice(0, 4);

  for (const item of candidates) {
    const key = item.text.slice(0, 60).toLowerCase();
    if (usedTexts.has(key)) continue;
    usedTexts.add(key);
    chosen.push(item);
    if (chosen.length >= 4) break;
  }

  const hasDirectMatch = topPool.length > 0 || isSummaryQuery || isTermsQuery;
  const citations: LocalCitationRef[] = chosen.map((c) => ({
    sourceIndex: c.sourceIndex,
    sourceTitle: c.sourceTitle,
    quote: c.text.slice(0, 220),
  }));

  let answer = '';
  if (isTermsQuery && terms.length > 0) {
    const lines = terms.slice(0, 6).map((t) => `• ${t.term}: ${t.definition} [${t.sourceIndex}]`);
    answer =
      labelFor(
        language,
        'छानिएका स्रोतहरूबाट मुख्य शब्द र अर्थहरू:\n',
        'Key terms and meanings from your selected sources:\n',
        'منتخب ذرائع سے اہم الفاظ اور معنی:\n'
      ) + lines.join('\n');
  } else if (chosen.length === 0) {
    answer = labelFor(
      language,
      'यो प्रश्नको प्रत्यक्ष उत्तर छानिएका स्रोतहरूमा भेटिएन। कृपया सम्बन्धित पाठ वा नोट थप्नुहोस्।',
      'No direct answer was found in the selected sources. Please add a related chapter or note.',
      'منتخب ذرائع میں اس سوال کا براہ راست جواب نہیں ملا۔ براہ کرم متعلقہ سبق شامل کریں۔'
    );
  } else {
    const header = hasDirectMatch
      ? labelFor(
          language,
          'छानिएका स्रोतहरूको आधारमा उत्तर:\n',
          'Based on your selected sources:\n',
          'آپ کے منتخب ذرائع کی بنیاد پر جواب:\n'
        )
      : labelFor(
          language,
          'तपाईंको प्रश्नसँग ठ्याक्कै मिल्दो शब्द नभेटिए पनि स्रोतका मुख्य बुँदाहरू यी हुन्:\n',
          'No exact keyword match was found, so here are the most relevant points from your sources:\n',
          'ہو بہو الفاظ نہیں ملے، تاہم ذرائع کے اہم نکات یہ ہیں:\n'
        );
    const body = chosen.map((c) => `• ${c.text} [${c.sourceIndex}]`).join('\n');
    answer = header + body;
  }

  return {
    answer,
    citations,
    followUpQuestions: buildFollowUps(language, validSources, terms),
    source: 'local_offline',
  };
}

export function generateNotebookStudioLocally(params: {
  mode: LocalStudioMode;
  language: LocalNotebookLang;
  sources: LocalNotebookSourceInput[];
}):
  | LocalStudyGuideResult
  | LocalFaqResult
  | LocalFlashcardsResult
  | LocalQuizResult
  | LocalPodcastResult {
  const { mode, language, sources } = params;
  const validSources = sources.filter((s) => s.content && s.content.trim().length > 0);
  const firstTitle = (validSources[0]?.title || 'Study Notes').slice(0, 70);
  const sentences = extractSentencesFromSources(validSources);
  const terms = extractTermPairs(validSources);

  if (mode === 'summary' || mode === 'study_guide') {
    const keyPoints = sentences
      .slice(0, mode === 'study_guide' ? 6 : 5)
      .map((s) => `${s.text} [${s.sourceIndex}]`);
    const fallbackPoints =
      keyPoints.length > 0
        ? keyPoints
        : [normalizeText(validSources[0]?.content || '').slice(0, 220)];

    const overview =
      sentences.length > 0
        ? sentences
            .slice(0, 2)
            .map((s) => s.text)
            .join(' ')
            .slice(0, 320)
        : normalizeText(validSources[0]?.content || '').slice(0, 280);

    const keyTerms =
      terms.length > 0
        ? terms.slice(0, 8).map((t) => ({ term: t.term, definition: t.definition }))
        : validSources.slice(0, 4).map((s, idx) => ({
            term: s.title.slice(0, 40),
            definition: normalizeText(s.content).slice(0, 120) || `Source ${idx + 1}`,
          }));

    const examTips =
      language === 'en'
        ? [
            'Read the key bullet points aloud once to memorize them faster.',
            'Practice the flashcards and quiz from this Studio tab.',
            'Write down difficult terms in your Notes pane for quick revision.',
          ]
        : language === 'ur'
          ? [
              'اہم نکات کو ایک بار بلند آواز میں دہرائیں تاکہ جلد یاد ہوں۔',
              'اسٹوڈیو سے فلیش کارڈز اور کوئز کی مشق کریں۔',
              'مشکل الفاظ اپنے نوٹس میں محفوظ کریں۔',
            ]
          : [
              'मुख्य बुँदाहरू एकपटक ठूलो स्वरमा पढेर दोहोर्याउनुहोस्।',
              'स्टुडियोको फ्ल्यासकार्ड र क्विजबाट आफैलाई जाँच्नुहोस्।',
              'कठिन शब्दहरू दायाँ तर्फको नोट्समा सेभ गरेर राख्नुहोस्।',
            ];

    return {
      title:
        mode === 'study_guide'
          ? labelFor(language, `स्टडी गाइड: ${firstTitle}`, `Study Guide: ${firstTitle}`, `اسٹڈی گائیڈ: ${firstTitle}`)
          : labelFor(language, `सारांश: ${firstTitle}`, `Summary: ${firstTitle}`, `خلاصہ: ${firstTitle}`),
      overview,
      keyPoints: fallbackPoints,
      keyTerms,
      examTips,
    };
  }

  if (mode === 'faq') {
    const items: LocalFaqResult['items'] = [];
    for (const t of terms.slice(0, 4)) {
      items.push({
        question: labelFor(
          language,
          `"${t.term}" भन्नाले के बुझिन्छ?`,
          `What does "${t.term}" mean?`,
          `"${t.term}" سے کیا مراد ہے؟`
        ),
        answer: t.definition,
        sourceIndex: t.sourceIndex,
      });
    }
    for (const s of sentences) {
      if (items.length >= 6) break;
      const snippet = s.text.split(/\s+/).slice(0, 5).join(' ');
      items.push({
        question: labelFor(
          language,
          `"${snippet}..." बारे मुख्य जानकारी के हो?`,
          `What does the source say about "${snippet}..."?`,
          `"${snippet}..." کے بارے میں کیا بتایا گیا ہے؟`
        ),
        answer: s.text,
        sourceIndex: s.sourceIndex,
      });
    }
    return {
      title: labelFor(language, `प्रायः सोधिने प्रश्न (FAQ): ${firstTitle}`, `FAQ: ${firstTitle}`, `اہم سوالات: ${firstTitle}`),
      items,
    };
  }

  if (mode === 'flashcards') {
    const cards: LocalFlashcardsResult['cards'] = [];
    for (const t of terms.slice(0, 8)) {
      cards.push({
        front: t.term,
        back: t.definition,
        sourceIndex: t.sourceIndex,
      });
    }
    for (const s of sentences) {
      if (cards.length >= 8) break;
      const words = s.text.split(/\s+/);
      if (words.length < 5) continue;
      cards.push({
        front: labelFor(
          language,
          `पूरा गर्नुहोस्: ${words.slice(0, 4).join(' ')} ...?`,
          `Complete: ${words.slice(0, 4).join(' ')} ...?`,
          `مکمل کریں: ${words.slice(0, 4).join(' ')} ...؟`
        ),
        back: s.text,
        sourceIndex: s.sourceIndex,
      });
    }
    if (cards.length === 0) {
      cards.push({
        front: firstTitle,
        back: normalizeText(validSources[0]?.content || '').slice(0, 220),
        sourceIndex: 1,
      });
    }
    return {
      title: labelFor(language, `फ्ल्यासकार्ड: ${firstTitle}`, `Flashcards: ${firstTitle}`, `فلیش کارڈز: ${firstTitle}`),
      cards,
    };
  }

  if (mode === 'quiz') {
    const questions: LocalQuizResult['questions'] = [];
    const poolDefs = terms.map((t) => t.definition);
    const defaultDistractors =
      language === 'en'
        ? ['Not mentioned in the source', 'Opposite of the lesson concept', 'Unrelated topic']
        : language === 'ur'
          ? ['ذریعے میں اس کا ذکر نہیں', 'سبق کے مفہوم کے برعکس', 'غیر متعلقہ موضوع']
          : ['स्रोतमा उल्लेख छैन', 'पाठको अर्थभन्दा विपरीत', 'असम्बन्धित विषय'];

    for (let i = 0; i < terms.length && questions.length < 5; i += 1) {
      const target = terms[i];
      const distractors: string[] = [];
      for (let j = 0; j < poolDefs.length && distractors.length < 3; j += 1) {
        if (j === i) continue;
        if (poolDefs[j] && poolDefs[j] !== target.definition && !distractors.includes(poolDefs[j])) {
          distractors.push(poolDefs[j].slice(0, 90));
        }
      }
      for (const d of defaultDistractors) {
        if (distractors.length >= 3) break;
        if (!distractors.includes(d)) distractors.push(d);
      }
      const correctIndex = i % 4;
      const options = [...distractors.slice(0, 3)];
      options.splice(correctIndex, 0, target.definition.slice(0, 90));
      questions.push({
        question: labelFor(
          language,
          `"${target.term}" को सही अर्थ वा जानकारी कुन हो?`,
          `Which option best matches "${target.term}"?`,
          `"${target.term}" کا درست جواب کون سا ہے؟`
        ),
        options,
        correctIndex,
        explanation: `${target.term}: ${target.definition}`,
        sourceIndex: target.sourceIndex,
      });
    }

    if (questions.length === 0) {
      const s0 = sentences[0] || {
        text: normalizeText(validSources[0]?.content || firstTitle).slice(0, 140),
        sourceIndex: 1,
        sourceTitle: firstTitle,
      };
      questions.push({
        question: labelFor(
          language,
          `स्रोत "${firstTitle}" अनुसार कुन भनाइ सही छ?`,
          `According to "${firstTitle}", which statement is correct?`,
          `"${firstTitle}" کے مطابق کون سا بیان درست ہے؟`
        ),
        options: [s0.text.slice(0, 95), ...defaultDistractors],
        correctIndex: 0,
        explanation: s0.text,
        sourceIndex: s0.sourceIndex,
      });
    }

    return {
      title: labelFor(language, `क्विज अभ्यास: ${firstTitle}`, `Practice Quiz: ${firstTitle}`, `مشقی کوئز: ${firstTitle}`),
      questions,
    };
  }

  // Audio Overview Podcast (2 speakers, warm & speakable)
  const speakerAName =
    language === 'en' ? 'Host Maya' : language === 'ur' ? 'استانی' : 'सीता दिदी (शिक्षक)';
  const speakerBName =
    language === 'en' ? 'Host Aarav' : language === 'ur' ? 'طالب علم' : 'आरभ (जिज्ञासु)';

  const turns: LocalPodcastResult['turns'] = [
    {
      speaker: 'A',
      speakerName: speakerAName,
      text: labelFor(
        language,
        `नमस्ते! आजको स्मार्ट अडियो रिभिजनमा स्वागत छ। आज हामी "${firstTitle}" को बारेमा सरल तरिकाले बुझ्नेछौँ।`,
        `Hello and welcome to our Audio Overview! Today we are exploring "${firstTitle}" in a clear, simple way.`,
        `سلام! آج کے آڈیو جائزے میں خوش آمدید۔ آج ہم "${firstTitle}" کو آسان انداز میں سمجھیں گے۔`
      ),
    },
    {
      speaker: 'B',
      speakerName: speakerBName,
      text: labelFor(
        language,
        'नमस्ते सीता दिदी! यो पाठमा सबैभन्दा पहिले के जान्न जरुरी छ?',
        'Hi Maya! What is the most important thing to understand first from these sources?',
        'السلام علیکم! اس سبق میں سب سے پہلے کون سی بات جاننا ضروری ہے؟'
      ),
    },
  ];

  const keyLines = sentences.slice(0, 3);
  if (keyLines.length > 0) {
    turns.push({
      speaker: 'A',
      speakerName: speakerAName,
      text: keyLines[0].text.replace(/\[\d+\]/g, ''),
    });
  }
  if (terms.length > 0) {
    turns.push({
      speaker: 'B',
      speakerName: speakerBName,
      text: labelFor(
        language,
        `वाह, रमाइलो रहेछ! अनि "${terms[0].term}" को अर्थ चाहिँ के हो?`,
        `That makes sense! And what does "${terms[0].term}" mean?`,
        `بہت خوب! اور "${terms[0].term}" کا کیا مطلب ہے؟`
      ),
    });
    turns.push({
      speaker: 'A',
      speakerName: speakerAName,
      text: terms
        .slice(0, 3)
        .map((t) => `${t.term}: ${t.definition}`)
        .join('. '),
    });
  }
  if (keyLines.length > 1) {
    turns.push({
      speaker: 'A',
      speakerName: speakerAName,
      text: keyLines.slice(1).map((k) => k.text).join(' '),
    });
  }
  turns.push({
    speaker: 'B',
    speakerName: speakerBName,
    text: labelFor(
      language,
      'धन्यवाद दिदी! अब म स्टुडियोको फ्ल्यासकार्ड र क्विज खेलेर अभ्यास गर्नेछु।',
      'Thanks! Now I feel ready to test myself with the flashcards and quiz.',
      'شکریہ! اب میں فلیش کارڈز اور کوئز سے مشق کروں گا۔'
    ),
  });

  return {
    title: labelFor(language, `अडियो ओभरभ्यु: ${firstTitle}`, `Audio Overview: ${firstTitle}`, `آڈیو خلاصہ: ${firstTitle}`),
    summary: labelFor(
      language,
      `"${firstTitle}" का मुख्य बुँदाहरूको २-स्पिकर छलफल।`,
      `A quick 2-speaker study conversation covering "${firstTitle}".`,
      `"${firstTitle}" کے اہم نکات پر مختصر گفتگو۔`
    ),
    turns,
  };
}
