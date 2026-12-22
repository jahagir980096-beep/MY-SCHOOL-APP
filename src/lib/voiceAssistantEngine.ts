/**
 * ULTRA FAST VOICE ASSISTANT ENGINE (Hindi · Nepali · English)
 * - Instant native Web SpeechRecognition (zero API calls for commands)
 * - Real-time interim display + immediate local command execution
 * - Duplicate-command cooldown, timeout, and graceful error recovery
 * - Instant non-overlapping native SpeechSynthesis TTS (Pause / Resume / Stop / Repeat)
 * - Lightweight global action bus so active views respond immediately
 */

import {
  startHybridVoiceListening,
  stopHybridVoiceListening,
  stopSpeaking as stopOnlineSpeaking,
  type VoiceMicSession,
} from './voiceAndAi';
import { dispatchStopQuranAudio } from './quranAudioEngine';

export type AssistantLang = 'auto' | 'hi' | 'ne' | 'en';
export type DetectedLang = 'hi' | 'ne' | 'en';

export type VoiceCommandId =
  | 'open_home'
  | 'open_math'
  | 'open_english'
  | 'open_nepali'
  | 'open_surroundings'
  | 'start_learning'
  | 'open_practice'
  | 'next_question'
  | 'prev_question'
  | 'check_answer'
  | 'read_lesson'
  | 'repeat'
  | 'stop_reading'
  | 'open_parent';

export interface MatchedVoiceCommand {
  command: VoiceCommandId;
  detectedLang: DetectedLang;
  confidence: 'exact' | 'phrase';
  rawText: string;
}

export interface VoiceActionEventDetail {
  command: VoiceCommandId;
  detectedLang: DetectedLang;
  rawText: string;
  handled: boolean;
}

export interface VoiceCapabilities {
  hasSpeechRecognition: boolean;
  hasSpeechSynthesis: boolean;
  availableVoicesCount: number;
  hasHindiVoice: boolean;
  hasNepaliVoice: boolean;
  hasEnglishVoice: boolean;
}

export interface AssistantSpeechState {
  status: 'idle' | 'speaking' | 'paused';
  lang: DetectedLang;
  lastText: string;
  voiceName: string | null;
}

const VOICE_ACTION_EVENT = 'mss:voice-command-action';
const COMMAND_COOLDOWN_MS = 1200;
const LISTEN_TIMEOUT_MS = 9000;

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence?: number;
}
interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}
interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}
interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function getVoiceCapabilities(): VoiceCapabilities {
  const hasSpeechRecognition = Boolean(getSpeechRecognitionCtor());
  const hasSpeechSynthesis =
    typeof window !== 'undefined' && 'speechSynthesis' in window;
  let voices: SpeechSynthesisVoice[] = [];
  if (hasSpeechSynthesis) {
    try {
      voices = window.speechSynthesis.getVoices() || [];
    } catch {
      voices = [];
    }
  }
  return {
    hasSpeechRecognition,
    hasSpeechSynthesis,
    availableVoicesCount: voices.length,
    hasHindiVoice: voices.some((v) => /^hi\b/i.test(v.lang)),
    hasNepaliVoice: voices.some((v) => /^ne\b/i.test(v.lang)),
    hasEnglishVoice: voices.some((v) => /^en\b/i.test(v.lang)),
  };
}

function normalizeText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[।॥.,!?'"“”‘’;:()\[\]{}\-_/\\]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function detectVoiceLanguage(
  rawText: string,
  preferred: AssistantLang = 'auto',
  uiFallback: DetectedLang = 'ne'
): DetectedLang {
  const text = normalizeText(rawText);
  if (!text) return preferred === 'auto' ? uiFallback : preferred;

  const hasDevanagari = /[\u0900-\u097F]/.test(text);
  if (hasDevanagari) {
    const tokens = new Set(text.split(' ').filter(Boolean));
    const hasWord = (w: string) => (w.includes(' ') ? text.includes(w) : tokens.has(w));
    const neWords = [
      'खोल्नु', 'खोल्नुहोस्', 'खोल', 'पढ्नु', 'पढ्नुहोस्', 'पढ', 'पढेर', 'पढ्न',
      'अर्को', 'अघिल्लो', 'मेरो', 'रोक्नु', 'रोक्नुहोस्', 'रोक', 'बन्द',
      'फेरि', 'अङ्ग्रेजी', 'सेरोफेरो', 'हाम्रो', 'गृहपृष्ठ', 'जाँच', 'जाँच्न',
      'सुरु', 'गर', 'गरौँ', 'गर्नुहोस्', 'भन', 'सुनाउ', 'सुनाउनुहोस्',
      'ड्यासबोर्ड', 'यो', 'हो', 'छ', 'छन्', 'किन', 'के', 'कसरी', 'पढाइ',
      'दोहोर्याउ', 'दोहोराउनुहोस्', 'पछाडि', 'अगाडि', 'जाऊ',
    ];
    const hiWords = [
      'खोलो', 'खोलें', 'खोलिए', 'पढ़ो', 'पढ़िए', 'पढ़ना', 'पढ़कर', 'पढ़ाई',
      'अगला', 'पिछला', 'मेरा', 'हिंदी', 'हिन्दी', 'रोको', 'रुको', 'बंद',
      'फिर से', 'फिर', 'दोहराओ', 'दोबारा', 'सवाल', 'जांच', 'जांचो', 'जांचें',
      'शुरू', 'करो', 'करें', 'बोलो', 'सुनाओ', 'माता', 'पिता', 'परिवेश',
      'अंग्रेजी', 'इंग्लिश', 'होम', 'डैशबोर्ड', 'पैरेंट', 'यह', 'इसे',
      'है', 'हैं', 'हूँ', 'क्यों', 'क्या', 'कैसे', 'कहाँ', 'कौन', 'पीछे', 'आगे', 'जाओ',
    ];
    const neScore = neWords.filter(hasWord).length;
    const hiScore = hiWords.filter(hasWord).length;
    if (neScore > hiScore) return 'ne';
    if (hiScore > neScore) return 'hi';
    return preferred === 'hi' ? 'hi' : preferred === 'ne' ? 'ne' : uiFallback === 'hi' ? 'hi' : 'ne';
  }

  // Romanized Hindi / Nepali keywords
  if (/\b(kholo|shuru|agla|pichla|sawal|uttar|janch|padho|roko|ruko|phir se|dohrao|band karo|parivesh|mata pita)\b/.test(text)) {
    return 'hi';
  }
  if (/\b(khola|kholnu|suru|arko|aghillo|prashna|jancha|padha|padhnu|roka|banda|feri|serofero|grihapristha|gar)\b/.test(text)) {
    return 'ne';
  }

  if (preferred === 'en') return 'en';
  if (/[a-z]/.test(text)) return 'en';
  return preferred === 'auto' ? uiFallback : preferred;
}

interface CommandPattern {
  command: VoiceCommandId;
  /** Exact normalized phrases (fast instant trigger even on interim result) */
  phrases: string[];
  /** Flexible regex for spoken variations */
  regex: RegExp;
}

const COMMAND_PATTERNS: CommandPattern[] = [
  {
    command: 'stop_reading',
    phrases: [
      'stop', 'stop reading', 'stop voice', 'quiet', 'pause',
      'पढ़ना बंद करो', 'बंद करो', 'रुको', 'रोको', 'चुप हो जाओ', 'आवाज बंद करो',
      'पढ्न बन्द गर', 'बन्द गर', 'रोक', 'रोक्नुहोस्', 'आवाज बन्द गर',
      'stop karo', 'roko', 'ruko', 'band karo', 'banda gara', 'chup',
    ],
    regex: /\b(stop reading|stop voice|stop speaking|be quiet)\b|^(stop|pause|रोको|रुको|रोक|रोक्नुहोस्|बंद करो|बन्द गर)$|पढ़ना बंद|पढ्न बन्द|आवाज बंद|आवाज बन्द/i,
  },
  {
    command: 'repeat',
    phrases: [
      'repeat', 'say again', 'read again', 'once more',
      'फिर से', 'फिर से बोलो', 'दोहराओ', 'दोबारा पढ़ो', 'एक बार फिर',
      'फेरि', 'फेरि भन', 'फेरि पढ', 'दोहोर्याउ', 'दोहोराउनुहोस्',
      'phir se', 'dohrao', 'feri bhana', 'feri padha', 'dobara',
    ],
    regex: /\b(repeat|say again|read again|once more|dobara|dohrao|phir se)\b|दोहराओ|फिर से|फेरि भन|फेरि पढ|दोहोर्याउ|दोबारा/i,
  },
  {
    command: 'read_lesson',
    phrases: [
      'read this lesson', 'read lesson', 'read aloud', 'read page', 'read this',
      'यह पाठ पढ़ो', 'पाठ पढ़ो', 'पढ़कर सुनाओ', 'पढ़ो', 'इसे पढ़ो',
      'यो पाठ पढ', 'पाठ पढ', 'पढेर सुनाउ', 'पढेर सुनाउनुहोस्', 'पढ',
      'read this lesson', 'paath padho', 'path padha', 'padhkar sunao',
    ],
    regex: /\b(read this lesson|read lesson|read aloud|read this page|read the lesson|paath padh|path padh|padhkar sunao|padhera sunau)\b|पाठ पढ़|पाठ पढ|पढ़कर सुना|पढेर सुना|इसे पढ़ो|यो पाठ पढ/i,
  },
  {
    command: 'next_question',
    phrases: [
      'next question', 'next', 'next page', 'next lesson', 'go next',
      'अगला प्रश्न', 'अगला सवाल', 'अगला', 'नेक्स्ट', 'आगे बढ़ो',
      'अर्को प्रश्न', 'अर्को', 'अगाडि जाऊ', 'अर्को पाठ',
      'agla sawal', 'agla prashna', 'agla', 'arko prashna', 'arko',
    ],
    regex: /\b(next question|next page|next lesson|go next|agla sawal|agla prashna|arko prashna|arko)\b|^(next|अगला|अर्को|नेक्स्ट)$|अगला प्रश्न|अगला सवाल|अर्को प्रश्न|अर्को पाठ|आगे बढ़ो|अगाडि/i,
  },
  {
    command: 'prev_question',
    phrases: [
      'previous question', 'previous', 'prev', 'last question', 'previous page', 'previous lesson',
      'पिछला प्रश्न', 'पिछला सवाल', 'पिछला', 'पीछे जाओ',
      'अघिल्लो प्रश्न', 'अघिल्लो', 'पछाडि जाऊ', 'अघिल्लो पाठ',
      'pichla sawal', 'pichla prashna', 'pichla', 'aghillo prashna', 'aghillo',
    ],
    regex: /\b(previous question|prev question|previous page|previous lesson|last question|pichla sawal|pichla prashna|aghillo prashna|aghillo)\b|^(previous|prev|पिछला|अघिल्लो)$|पिछला प्रश्न|पिछला सवाल|अघिल्लो प्रश्न|अघिल्लो पाठ|पीछे जाओ|पछाडि/i,
  },
  {
    command: 'check_answer',
    phrases: [
      'check my answer', 'check answer', 'submit answer', 'submit exam', 'submit',
      'मेरा उत्तर जांचो', 'उत्तर जांचो', 'जवाब चेक करो', 'चेक करो', 'उत्तर देखो',
      'मेरो उत्तर जाँच', 'उत्तर जाँच', 'उत्तर हेर', 'चेक गर', 'सबमिट गर',
      'check my answer', 'uttar janch', 'jawab check', 'submit karo',
    ],
    regex: /\b(check my answer|check answer|submit answer|submit exam|uttar janch|jawab check)\b|उत्तर जांच|उत्तर जाँच|मेरा उत्तर|मेरो उत्तर|जवाब चेक|चेक करो|चेक गर/i,
  },
  {
    command: 'open_parent',
    phrases: [
      'open parent dashboard', 'parent dashboard', 'parent mode', 'open parent', 'parents',
      'अभिभावक डैशबोर्ड खोलो', 'अभिभावक डैशबोर्ड', 'माता पिता डैशबोर्ड', 'पैरेंट डैशबोर्ड',
      'अभिभावक ड्यासबोर्ड खोल', 'अभिभावक ड्यासबोर्ड', 'अभिभावक मोड',
      'parent dashboard', 'parent kholo', 'abhivavak',
    ],
    regex: /\b(parent dashboard|parent mode|open parent|parents dashboard)\b|अभिभावक|माता पिता|पैरेंट|अभिभावक मोड/i,
  },
  {
    command: 'open_practice',
    phrases: [
      'open practice', 'start practice', 'practice', 'open exam', 'start exam', 'quiz', 'test',
      'अभ्यास खोलो', 'अभ्यास शुरू करो', 'अभ्यास', 'परीक्षा खोलो', 'टेस्ट खोलो',
      'अभ्यास खोल', 'अभ्यास सुरु गर', 'परीक्षा खोल', 'टेस्ट',
      'practice kholo', 'abhyas kholo', 'abhyas', 'exam kholo',
    ],
    regex: /\b(open practice|start practice|practice exam|open exam|start exam|take quiz|abhyas|practice kholo)\b|^(practice|exam|quiz|अभ्यास|परीक्षा)$|अभ्यास खोल|अभ्यास सुरु|अभ्यास शुरू|परीक्षा खोल|टेस्ट खोल/i,
  },
  {
    command: 'open_math',
    phrases: [
      'open mathematics', 'open math', 'open maths', 'mathematics', 'math', 'maths',
      'गणित खोलो', 'गणित', 'मैथ खोलो', 'मैथ्स खोलो',
      'गणित खोल', 'गणित विषय',
      'math kholo', 'maths kholo', 'ganit kholo', 'ganit',
    ],
    regex: /\b(open math|open maths|open mathematics|math kholo|ganit kholo|ganit)\b|^(math|maths|mathematics|गणित)$|गणित खोल|मैथ खोल|मैथ्स खोल/i,
  },
  {
    command: 'open_english',
    phrases: [
      'open english', 'english', 'my english',
      'अंग्रेजी खोलो', 'इंग्लिश खोलो', 'अंग्रेजी', 'इंग्लिश',
      'अङ्ग्रेजी खोल', 'अङ्ग्रेजी', 'अंग्रेजी विषय',
      'english kholo', 'angrezi kholo',
    ],
    regex: /\b(open english|my english|english kholo|angrezi kholo)\b|^(english|अंग्रेजी|अङ्ग्रेजी|इंग्लिश)$|अंग्रेजी खोल|अङ्ग्रेजी खोल|इंग्लिश खोल/i,
  },
  {
    command: 'open_nepali',
    phrases: [
      'open nepali', 'nepali', 'mero nepali',
      'नेपाली खोलो', 'नेपाली',
      'नेपाली खोल', 'मेरो नेपाली',
      'nepali kholo', 'nepali khola',
    ],
    regex: /\b(open nepali|mero nepali|nepali kholo|nepali khola)\b|^(nepali|नेपाली)$|नेपाली खोल|मेरो नेपाली/i,
  },
  {
    command: 'open_surroundings',
    phrases: [
      'open our surroundings', 'our surroundings', 'open serofero', 'serofero', 'hamro serofero', 'open surroundings',
      'हमारा परिवेश खोलो', 'हमारा परिवेश', 'परिवेश खोलो', 'सेरोफेरो खोलो',
      'हाम्रो सेरोफेरो खोल', 'हाम्रो सेरोफेरो', 'सेरोफेरो खोल', 'सेरोफेरो',
      'serofero kholo', 'hamro serofero', 'parivesh kholo',
    ],
    regex: /\b(our surroundings|open surroundings|open serofero|hamro serofero|serofero|parivesh)\b|हमारा परिवेश|परिवेश खोल|हाम्रो सेरोफेरो|सेरोफेरो/i,
  },
  {
    command: 'start_learning',
    phrases: [
      'start learning', 'let us learn', 'begin learning', 'study now', 'open books', 'open library',
      'पढ़ाई शुरू करो', 'सीखना शुरू करो', 'पढ़ाई शुरू', 'किताब खोलो',
      'पढाइ सुरु गर', 'सिक्न सुरु गर', 'किताब खोल', 'पुस्तकालय खोल',
      'padhai shuru', 'padhai suru', 'kitab kholo', 'start study',
    ],
    regex: /\b(start learning|begin learning|start study|open library|open books|padhai shuru|padhai suru|kitab kholo)\b|पढ़ाई शुरू|सीखना शुरू|पढाइ सुरु|सिक्न सुरु|किताब खोल|पुस्तकालय खोल/i,
  },
  {
    command: 'open_home',
    phrases: [
      'open home', 'go home', 'home page', 'home', 'dashboard',
      'होम खोलो', 'होम जाओ', 'होम पेज', 'होम', 'मुख्य पृष्ठ खोलो',
      'गृहपृष्ठ खोल', 'गृहपृष्ठ', 'होम खोल', 'घर जाऊ',
      'home kholo', 'ghar jao', 'grihapristha',
    ],
    regex: /\b(open home|go home|home page|open dashboard|home kholo|grihapristha)\b|^(home|dashboard|होम|गृहपृष्ठ)$|होम खोल|होम जाओ|गृहपृष्ठ खोल|मुख्य पृष्ठ/i,
  },
];

export function matchVoiceCommand(
  rawText: string,
  preferredLang: AssistantLang = 'auto',
  uiFallback: DetectedLang = 'ne',
  isFinal = true
): MatchedVoiceCommand | null {
  const norm = normalizeText(rawText);
  if (!norm) return null;
  const detectedLang = detectVoiceLanguage(norm, preferredLang, uiFallback);

  for (const pat of COMMAND_PATTERNS) {
    if (pat.phrases.some((p) => normalizeText(p) === norm)) {
      return { command: pat.command, detectedLang, confidence: 'exact', rawText };
    }
  }
  // Only run broader regex matching on final results or multi-word phrases so interim fragments don't misfire
  if (isFinal || norm.split(' ').length >= 2) {
    for (const pat of COMMAND_PATTERNS) {
      if (pat.regex.test(norm)) {
        return { command: pat.command, detectedLang, confidence: 'phrase', rawText };
      }
    }
  }
  return null;
}

export const COMMAND_REPLY_TEXT: Record<
  VoiceCommandId,
  Record<DetectedLang, string>
> = {
  open_home: {
    en: 'Opening Home.',
    hi: 'होम खोल रहा हूँ।',
    ne: 'गृहपृष्ठ खोल्दैछु।',
  },
  open_math: {
    en: 'Opening Mathematics.',
    hi: 'गणित खोल रहा हूँ।',
    ne: 'गणित खोल्दैछु।',
  },
  open_english: {
    en: 'Opening English.',
    hi: 'अंग्रेजी खोल रहा हूँ।',
    ne: 'अङ्ग्रेजी खोल्दैछु।',
  },
  open_nepali: {
    en: 'Opening Nepali.',
    hi: 'नेपाली खोल रहा हूँ।',
    ne: 'नेपाली खोल्दैछु।',
  },
  open_surroundings: {
    en: 'Opening Our Surroundings.',
    hi: 'हमारा परिवेश खोल रहा हूँ।',
    ne: 'हाम्रो सेरोफेरो खोल्दैछु।',
  },
  start_learning: {
    en: 'Starting your lessons.',
    hi: 'पढ़ाई शुरू कर रहा हूँ।',
    ne: 'पढाइ सुरु गर्दैछु।',
  },
  open_practice: {
    en: 'Opening Practice.',
    hi: 'अभ्यास खोल रहा हूँ।',
    ne: 'अभ्यास खोल्दैछु।',
  },
  next_question: {
    en: 'Next.',
    hi: 'अगला प्रश्न।',
    ne: 'अर्को प्रश्न।',
  },
  prev_question: {
    en: 'Previous.',
    hi: 'पिछला प्रश्न।',
    ne: 'अघिल्लो प्रश्न।',
  },
  check_answer: {
    en: 'Checking your answer.',
    hi: 'आपका उत्तर जांच रहा हूँ।',
    ne: 'तपाईंको उत्तर जाँच्दैछु।',
  },
  read_lesson: {
    en: 'Reading this lesson.',
    hi: 'यह पाठ पढ़ रहा हूँ।',
    ne: 'यो पाठ पढ्दैछु।',
  },
  repeat: {
    en: 'Repeating.',
    hi: 'फिर से सुना रहा हूँ।',
    ne: 'फेरि सुनाउँदैछु।',
  },
  stop_reading: {
    en: 'Stopped.',
    hi: 'बंद कर दिया।',
    ne: 'रोकियो।',
  },
  open_parent: {
    en: 'Opening Parent Dashboard.',
    hi: 'अभिभावक डैशबोर्ड खोल रहा हूँ।',
    ne: 'अभिभावक ड्यासबोर्ड खोल्दैछु।',
  },
};

export function dispatchVoiceAction(
  command: VoiceCommandId,
  detectedLang: DetectedLang,
  rawText: string
): boolean {
  if (typeof window === 'undefined') return false;
  const detail: VoiceActionEventDetail = {
    command,
    detectedLang,
    rawText,
    handled: false,
  };
  window.dispatchEvent(new CustomEvent<VoiceActionEventDetail>(VOICE_ACTION_EVENT, { detail }));
  return detail.handled;
}

export function subscribeVoiceAction(
  handler: (detail: VoiceActionEventDetail) => boolean | void
): () => void {
  if (typeof window === 'undefined') return () => {};
  const listener = (ev: Event) => {
    const custom = ev as CustomEvent<VoiceActionEventDetail>;
    if (!custom.detail) return;
    const consumed = handler(custom.detail);
    if (consumed) custom.detail.handled = true;
  };
  window.addEventListener(VOICE_ACTION_EVENT, listener);
  return () => window.removeEventListener(VOICE_ACTION_EVENT, listener);
}

// ---------- FAST NON-OVERLAPPING LOCAL SPEECHSYNTHESIS ----------

let assistantState: AssistantSpeechState = {
  status: 'idle',
  lang: 'ne',
  lastText: '',
  voiceName: null,
};
let assistantStateListeners = new Set<(s: AssistantSpeechState) => void>();
let speechSeq = 0;

function emitAssistantState(patch: Partial<AssistantSpeechState>) {
  assistantState = { ...assistantState, ...patch };
  assistantStateListeners.forEach((cb) => cb(assistantState));
}

export function getAssistantSpeechState(): AssistantSpeechState {
  return assistantState;
}

export function subscribeAssistantSpeechState(
  cb: (s: AssistantSpeechState) => void
): () => void {
  assistantStateListeners.add(cb);
  cb(assistantState);
  return () => assistantStateListeners.delete(cb);
}

function pickLocalFastVoice(lang: DetectedLang): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  let voices: SpeechSynthesisVoice[] = [];
  try {
    voices = window.speechSynthesis.getVoices() || [];
  } catch {
    return null;
  }
  if (voices.length === 0) return null;

  const findByPrefixes = (prefixes: string[]): SpeechSynthesisVoice | null => {
    for (const p of prefixes) {
      const localMatch = voices.find((v) => v.localService && v.lang.toLowerCase().startsWith(p));
      if (localMatch) return localMatch;
      const anyMatch = voices.find((v) => v.lang.toLowerCase().startsWith(p));
      if (anyMatch) return anyMatch;
    }
    return null;
  };

  if (lang === 'ne') {
    // Prefer native Nepali, gracefully fall back to Hindi Devanagari voice so Devanagari reads clearly offline
    return findByPrefixes(['ne-np', 'ne', 'hi-in', 'hi']);
  }
  if (lang === 'hi') {
    return findByPrefixes(['hi-in', 'hi', 'ne-np', 'ne']);
  }
  return findByPrefixes(['en-in', 'en-us', 'en-gb', 'en']);
}

export function stopAssistantSpeech(): void {
  speechSeq++;
  stopOnlineSpeaking();
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
  if (assistantState.status !== 'idle') {
    emitAssistantState({ status: 'idle', voiceName: null });
  }
}

export function pauseAssistantSpeech(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
      window.speechSynthesis.pause();
      emitAssistantState({ status: 'paused' });
    }
  } catch {
    // ignore
  }
}

export function resumeAssistantSpeech(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
      emitAssistantState({ status: 'speaking' });
    }
  } catch {
    // ignore
  }
}

export function speakAssistantFast(text: string, lang: DetectedLang = 'ne', rate = 0.98): boolean {
  const clean = text.replace(/[#*_`~]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!clean) return false;

  // Never allow overlapping voices or conflict with Quran recitation
  dispatchStopQuranAudio();
  stopAssistantSpeech();
  const mySeq = ++speechSeq;

  emitAssistantState({ lastText: clean, lang });

  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }

  try {
    const synth = window.speechSynthesis;
    const picked = pickLocalFastVoice(lang);
    const targetBcp47 = lang === 'hi' ? 'hi-IN' : lang === 'ne' ? 'ne-NP' : 'en-US';

    // Split long lessons into short natural sentences so speech starts immediately on Android
    const chunks = clean
      .split(/(?<=[.!?।॥])\s+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 24);

    if (chunks.length === 0) return false;

    let idx = 0;
    const speakNext = () => {
      if (mySeq !== speechSeq) return;
      if (idx >= chunks.length) {
        emitAssistantState({ status: 'idle', voiceName: null });
        return;
      }
      const u = new SpeechSynthesisUtterance(chunks[idx++]);
      u.lang = picked?.lang || targetBcp47;
      if (picked) u.voice = picked;
      u.rate = Math.max(0.7, Math.min(1.5, rate));
      u.pitch = 1.0;
      u.volume = 1.0;
      u.onstart = () => {
        if (mySeq !== speechSeq) return;
        emitAssistantState({
          status: 'speaking',
          lang,
          voiceName: picked?.name || targetBcp47,
        });
      };
      u.onend = () => {
        if (mySeq !== speechSeq) return;
        speakNext();
      };
      u.onerror = () => {
        if (mySeq !== speechSeq) return;
        emitAssistantState({ status: 'idle', voiceName: null });
      };
      synth.speak(u);
    };

    speakNext();
    return true;
  } catch {
    emitAssistantState({ status: 'idle', voiceName: null });
    return false;
  }
}

export function repeatLastAssistantSpeech(): boolean {
  if (!assistantState.lastText) return false;
  return speakAssistantFast(assistantState.lastText, assistantState.lang);
}

// ---------- INSTANT NATIVE SPEECH RECOGNITION CONTROLLER ----------

export interface FastListenSession {
  stop: () => void;
  abort: () => void;
}

export interface FastListenCallbacks {
  lang: AssistantLang;
  uiFallbackLang: DetectedLang;
  onListeningChange: (listening: boolean) => void;
  onInterim: (text: string) => void;
  onStatus?: (text: string) => void;
  onCommand: (match: MatchedVoiceCommand) => void;
  onQuestion: (text: string, detectedLang: DetectedLang) => void;
  onError: (message: string) => void;
}

let activeRecognition: SpeechRecognitionLike | null = null;
let activeHybridSession: VoiceMicSession | null = null;
let activeListenTimer: number | null = null;
let lastExecutedCommand = { key: '', at: 0 };
let browserSpeechNetworkFailed = false;
let fastListenSeq = 0;

export function stopFastListening(): void {
  fastListenSeq++;
  if (activeListenTimer !== null) {
    window.clearTimeout(activeListenTimer);
    activeListenTimer = null;
  }
  if (activeRecognition) {
    const rec = activeRecognition;
    activeRecognition = null;
    try {
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      rec.abort();
    } catch {
      // ignore
    }
  }
  if (activeHybridSession) {
    activeHybridSession = null;
    try {
      stopHybridVoiceListening();
    } catch {
      // ignore
    }
  }
}

function getFriendlyErrorMessage(code: string, lang: DetectedLang): string {
  if (code === 'not-allowed' || code === 'service-not-allowed') {
    if (lang === 'hi') return 'माइक्रोफोन की अनुमति नहीं है। कृपया ब्राउज़र में माइक अनुमति दें।';
    if (lang === 'ne') return 'माइक्रोफोनको अनुमति छैन। कृपया ब्राउजरमा माइक अनुमति दिनुहोस्।';
    return 'Microphone permission denied. Please allow microphone access.';
  }
  if (code === 'audio-capture') {
    if (lang === 'hi') return 'माइक्रोफोन नहीं मिला। कृपया माइक जाँच करें।';
    if (lang === 'ne') return 'माइक्रोफोन भेटिएन। कृपया माइक जाँच गर्नुहोस्।';
    return 'No microphone detected on this device.';
  }
  if (code === 'no-speech') {
    if (lang === 'hi') return 'कोई आवाज़ नहीं सुनी गई। दोबारा माइक दबाकर बोलें।';
    if (lang === 'ne') return 'कुनै आवाज सुनिएन। फेरि माइक थिचेर बोल्नुहोस्।';
    return 'No speech detected. Tap the mic and try again.';
  }
  if (code === 'network') {
    if (lang === 'hi') return 'ब्राउज़र वॉइस पहचान के लिए इंटरनेट कनेक्शन चाहिए।';
    if (lang === 'ne') return 'ब्राउजर आवाज पहिचानको लागि इन्टरनेट जडान चाहिन्छ।';
    return 'Network error during browser speech recognition.';
  }
  if (lang === 'hi') return 'आवाज़ नहीं पहचान सके। कृपया फिर से बोलें।';
  if (lang === 'ne') return 'आवाज पहिचान गर्न सकिएन। कृपया फेरि बोल्नुहोस्।';
  return 'Could not recognize speech. Please try again.';
}

export function startFastListening(callbacks: FastListenCallbacks): FastListenSession | null {
  const Ctor = getSpeechRecognitionCtor();
  const fallback = callbacks.uiFallbackLang;
  const hasGetUserMedia =
    typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia);

  // Stop any playing voice, Quran recitation & previous mic immediately for zero overlap
  dispatchStopQuranAudio();
  stopAssistantSpeech();
  stopFastListening();
  const mySeq = ++fastListenSeq;

  let settled = false;
  let usingFallback = false;
  let activeRecRef: SpeechRecognitionLike | null = null;
  let fallbackSessionRef: VoiceMicSession | null = null;

  const tryExecuteCommand = (match: MatchedVoiceCommand): boolean => {
    const now = Date.now();
    if (
      lastExecutedCommand.key === match.command &&
      now - lastExecutedCommand.at < COMMAND_COOLDOWN_MS
    ) {
      return false;
    }
    lastExecutedCommand = { key: match.command, at: now };
    settled = true;
    callbacks.onCommand(match);
    return true;
  };

  const launchOnlineFallback = () => {
    if (usingFallback || mySeq !== fastListenSeq) return;
    usingFallback = true;

    if (activeListenTimer !== null) {
      window.clearTimeout(activeListenTimer);
      activeListenTimer = null;
    }
    if (activeRecRef) {
      const oldRec = activeRecRef;
      activeRecRef = null;
      if (activeRecognition === oldRec) activeRecognition = null;
      try {
        oldRec.onresult = null;
        oldRec.onerror = null;
        oldRec.onend = null;
        oldRec.abort();
      } catch {
        // ignore
      }
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      callbacks.onError(
        fallback === 'hi'
          ? 'वॉइस पहचान के लिए इंटरनेट कनेक्शन चाहिए। ऑफलाइन के लिए नीचे के बटन उपयोग करें।'
          : fallback === 'ne'
            ? 'आवाज पहिचानको लागि इन्टरनेट जडान चाहिन्छ। अफलाइनमा तलका बटन प्रयोग गर्नुहोस्।'
            : 'Internet connection is required for voice recognition. Use the quick buttons below when offline.'
      );
      callbacks.onListeningChange(false);
      return;
    }

    if (!hasGetUserMedia) {
      callbacks.onError(
        fallback === 'hi'
          ? 'इस ब्राउज़र में माइक उपलब्ध नहीं है। कृपया नीचे के बटन दबाएँ या Chrome उपयोग करें।'
          : fallback === 'ne'
            ? 'यो ब्राउजरमा माइक उपलब्ध छैन। कृपया तलका बटन थिच्नुहोस् वा Chrome प्रयोग गर्नुहोस्।'
            : 'Microphone capture is unavailable in this browser. Tap a quick button below or use Chrome.'
      );
      callbacks.onListeningChange(false);
      return;
    }

    const transcribeLang = callbacks.lang === 'en' ? 'en' : 'ne';
    callbacks.onListeningChange(true);
    callbacks.onStatus?.(
      fallback === 'hi'
        ? 'सुन रहा हूँ... बोलकर रुकें'
        : fallback === 'en'
          ? 'Listening via online voice... speak now'
          : 'अनलाइन आवाजबाट सुन्दैछ... बोल्नुहोस्'
    );

    void startHybridVoiceListening({
      language: transcribeLang,
      onStatus: (statusText) => {
        if (mySeq !== fastListenSeq) return;
        callbacks.onStatus?.(statusText);
      },
      onTranscript: (rawTranscript) => {
        if (mySeq !== fastListenSeq || settled) return;
        const clean = rawTranscript.trim();
        if (!clean) return;
        callbacks.onInterim(clean);

        const matched = matchVoiceCommand(clean, callbacks.lang, fallback, true);
        if (matched) {
          tryExecuteCommand(matched);
          return;
        }
        settled = true;
        const detected = detectVoiceLanguage(clean, callbacks.lang, fallback);
        callbacks.onQuestion(clean, detected);
      },
      onError: (msg) => {
        if (mySeq !== fastListenSeq || settled) return;
        settled = true;
        callbacks.onError(msg);
      },
      onEnd: () => {
        if (mySeq !== fastListenSeq) return;
        fallbackSessionRef = null;
        activeHybridSession = null;
        callbacks.onListeningChange(false);
      },
    }).then((hybridSession) => {
      if (mySeq !== fastListenSeq) {
        hybridSession?.stop();
        return;
      }
      fallbackSessionRef = hybridSession;
      activeHybridSession = hybridSession;
    });
  };

  const sessionHandle: FastListenSession = {
    stop: () => {
      if (usingFallback) {
        // Trigger transcription of whatever audio has already been recorded
        fallbackSessionRef?.stop();
        return;
      }
      if (activeRecRef) {
        try {
          activeRecRef.stop();
        } catch {
          // ignore
        }
      }
      if (activeListenTimer !== null) {
        window.clearTimeout(activeListenTimer);
        activeListenTimer = null;
      }
      if (activeRecognition === activeRecRef) activeRecognition = null;
      callbacks.onListeningChange(false);
    },
    abort: () => {
      settled = true;
      stopFastListening();
      callbacks.onListeningChange(false);
    },
  };

  // If browser has no SpeechRecognition OR previously threw a network error (e.g. Electron EXE / WebView APK),
  // go straight to the working online mic transcriber (/api/ai/transcribe).
  if (!Ctor || browserSpeechNetworkFailed) {
    launchOnlineFallback();
    return sessionHandle;
  }

  const rec = new Ctor();
  activeRecRef = rec;
  activeRecognition = rec;
  rec.lang =
    callbacks.lang === 'hi'
      ? 'hi-IN'
      : callbacks.lang === 'en'
        ? 'en-US'
        : callbacks.lang === 'ne'
          ? 'ne-NP'
          : fallback === 'hi'
            ? 'hi-IN'
            : fallback === 'en'
              ? 'en-US'
              : 'ne-NP';
  rec.continuous = false;
  rec.interimResults = true;
  rec.maxAlternatives = 3;

  let latestTranscript = '';

  const finish = () => {
    if (activeListenTimer !== null) {
      window.clearTimeout(activeListenTimer);
      activeListenTimer = null;
    }
    if (activeRecognition === rec) activeRecognition = null;
    activeRecRef = null;
    callbacks.onListeningChange(false);
  };

  const executeCommandOnce = (match: MatchedVoiceCommand) => {
    const now = Date.now();
    if (
      lastExecutedCommand.key === match.command &&
      now - lastExecutedCommand.at < COMMAND_COOLDOWN_MS
    ) {
      return;
    }
    lastExecutedCommand = { key: match.command, at: now };
    settled = true;
    try {
      rec.stop();
    } catch {
      // ignore
    }
    finish();
    callbacks.onCommand(match);
  };

  rec.onstart = () => {
    if (mySeq !== fastListenSeq || usingFallback) return;
    callbacks.onListeningChange(true);
  };

  rec.onresult = (event) => {
    if (settled || mySeq !== fastListenSeq || usingFallback) return;
    let interimText = '';
    let finalText = '';
    const alternatives: string[] = [];

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      const top = result[0]?.transcript || '';
      if (result.isFinal) {
        finalText += ` ${top}`;
        for (let a = 0; a < result.length; a++) {
          const altText = result[a]?.transcript?.trim();
          if (altText) alternatives.push(altText);
        }
      } else {
        interimText += ` ${top}`;
        const altTop = top.trim();
        if (altTop) alternatives.push(altTop);
      }
    }

    const display = (finalText || interimText).trim();
    if (display) {
      latestTranscript = display;
      callbacks.onInterim(display);
    }

    // Try exact local command match immediately (even on interim!) for ultra-fast response
    for (const candidate of alternatives) {
      const matched = matchVoiceCommand(
        candidate,
        callbacks.lang,
        fallback,
        Boolean(finalText.trim())
      );
      if (matched) {
        executeCommandOnce(matched);
        return;
      }
    }

    // Final non-command utterance -> treat as a study question (AI used ONLY when needed)
    if (finalText.trim()) {
      settled = true;
      const q = finalText.trim();
      const lang = detectVoiceLanguage(q, callbacks.lang, fallback);
      finish();
      callbacks.onQuestion(q, lang);
    }
  };

  rec.onerror = (event) => {
    if (settled || mySeq !== fastListenSeq || usingFallback) return;
    if (event.error === 'aborted') {
      finish();
      return;
    }
    // Automatically fall back to online server transcription when browser speech API
    // fails with 'network' or 'service-not-allowed' (common in Electron EXE, APK WebView, Brave).
    if (
      event.error === 'network' ||
      event.error === 'service-not-allowed' ||
      event.error === 'language-not-supported'
    ) {
      if (event.error === 'network' || event.error === 'service-not-allowed') {
        browserSpeechNetworkFailed = true;
      }
      launchOnlineFallback();
      return;
    }
    settled = true;
    finish();
    callbacks.onError(getFriendlyErrorMessage(event.error, fallback));
  };

  rec.onend = () => {
    if (mySeq !== fastListenSeq || usingFallback) return;
    if (!settled) {
      if (latestTranscript.trim()) {
        const matched = matchVoiceCommand(latestTranscript, callbacks.lang, fallback, true);
        if (matched) {
          executeCommandOnce(matched);
          return;
        }
      }
      finish();
    }
  };

  try {
    rec.start();
    // Auto-timeout so mic never stays stuck open on low-end Android devices
    activeListenTimer = window.setTimeout(() => {
      if (!settled && !usingFallback && activeRecognition === rec) {
        try {
          rec.stop();
        } catch {
          // ignore
        }
        finish();
      }
    }, LISTEN_TIMEOUT_MS);
  } catch (err) {
    if (err instanceof Error && /permission/i.test(err.message)) {
      finish();
      callbacks.onError(getFriendlyErrorMessage('not-allowed', fallback));
      return null;
    }
    launchOnlineFallback();
  }

  return sessionHandle;
}
