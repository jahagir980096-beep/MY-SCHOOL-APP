import type { CdcSubjectId } from '../types';
import { APP_IMAGES } from './subjectIcons';

export interface CdcMatchingPair {
  left: string;
  right: string;
}

export interface CdcQuizQuestion {
  id: string;
  questionNe: string;
  questionEn: string;
  options: string[];
  correctIndex: number;
  hintNe: string;
  hintEn: string;
  explanationNe: string;
}

export interface CdcOralPrompt {
  promptNe: string;
  promptEn: string;
  targetSpeech: string;
  lang: 'ne' | 'en';
}

export interface CdcChapter {
  id: string;
  subjectId: CdcSubjectId;
  gradeLevel: 1;
  chapterNumber: number;
  officialTextbookName: string;
  pageRange: string;
  titleNe: string;
  titleEn: string;
  skillTag?: 'Listening' | 'Speaking' | 'Reading' | 'Writing' | 'Core';
  learningObjectivesNe: string[];
  learningObjectivesEn: string[];
  imageUrl?: string;
  imageCaptionNe: string;
  lessonTextNe: string;
  lessonTextEn: string;
  audioScriptNe: string;
  audioScriptEn: string;
  explanationNe: string;
  explanationEn: string;
  keyWords: Array<{ word: string; meaningNe: string; meaningEn: string; sound?: string }>;
  interactiveLab:
    | 'nepali_varnamala'
    | 'nepali_matra'
    | 'nepali_circle_uu'
    | 'nepali_tracing'
    | 'nepali_dictation'
    | 'english_alphabet_board'
    | 'english_speaking_mic'
    | 'english_phonics'
    | 'english_tracing'
    | 'math_counting_ops'
    | 'math_compare'
    | 'math_shapes_patterns'
    | 'math_measure_time'
    | 'math_nepal_money'
    | 'serofero_explorer';
  tracingChars?: string[];
  matchingPairs: CdcMatchingPair[];
  oralPrompt: CdcOralPrompt;
  practicalTaskNe: string;
  practicalTaskEn: string;
  homeworkNe: string;
  homeworkEn: string;
  revisionPointsNe: string[];
  quizQuestions: CdcQuizQuestion[];
}

export interface CdcSubjectMeta {
  id: CdcSubjectId;
  gradeLevel: 1;
  nameNe: string;
  nameEn: string;
  officialTextbook: string;
  publisherNote: string;
  coverImage: string;
  accentBg: string;
  accentText: string;
  accentBorder: string;
  shortDescNe: string;
  shortDescEn: string;
  defaultDailyMinutes: number;
}

export const NEPAL_CDC_SUBJECTS: CdcSubjectMeta[] = [
  {
    id: 'nepali',
    gradeLevel: 1,
    nameNe: 'नेपाली',
    nameEn: 'Nepali',
    officialTextbook: 'मेरो नेपाली कक्षा १',
    publisherNote: 'नेपाल सरकार, शिक्षा मन्त्रालय, पाठ्यक्रम विकास केन्द्र (CDC)',
    coverImage: APP_IMAGES.nepaliBookCover,
    accentBg: 'bg-rose-50 dark:bg-rose-950/40',
    accentText: 'text-rose-700 dark:text-rose-300',
    accentBorder: 'border-rose-200 dark:border-rose-900/60',
    shortDescNe: 'वर्णमाला, मात्रा, शब्द, वाक्य, कविता र अक्षर लेखन',
    shortDescEn: 'Varnamala, Matra, Words, Reading, Poems & Tracing',
    defaultDailyMinutes: 15,
  },
  {
    id: 'english',
    gradeLevel: 1,
    nameNe: 'English',
    nameEn: 'English',
    officialTextbook: 'My English Book 1',
    publisherNote: 'Government of Nepal, Curriculum Development Centre (CDC)',
    coverImage: APP_IMAGES.englishBookCover,
    accentBg: 'bg-sky-50 dark:bg-sky-950/40',
    accentText: 'text-sky-700 dark:text-sky-300',
    accentBorder: 'border-sky-200 dark:border-sky-900/60',
    shortDescNe: 'Listening, Speaking, Reading र Writing अभ्यास',
    shortDescEn: 'Listening, Speaking, Reading, Phonics & Letter Writing',
    defaultDailyMinutes: 15,
  },
  {
    id: 'math',
    gradeLevel: 1,
    nameNe: 'गणित',
    nameEn: 'Mathematics',
    officialTextbook: 'मेरो गणित कक्षा १',
    publisherNote: 'नेपाल सरकार, पाठ्यक्रम विकास केन्द्र (CDC)',
    coverImage: APP_IMAGES.nepalMathScene,
    accentBg: 'bg-amber-50 dark:bg-amber-950/40',
    accentText: 'text-amber-700 dark:text-amber-300',
    accentBorder: 'border-amber-200 dark:border-amber-900/60',
    shortDescNe: 'गन्ती, जोड, घटाउ, आकार, समय र नेपाली रूपैयाँ (रू)',
    shortDescEn: 'Counting, Addition, Subtraction, Shapes, Time & NPR Money',
    defaultDailyMinutes: 15,
  },
  {
    id: 'serofero',
    gradeLevel: 1,
    nameNe: 'हाम्रो सेरोफेरो',
    nameEn: 'Our Surroundings',
    officialTextbook: 'हाम्रो सेरोफेरो कक्षा १',
    publisherNote: 'नेपाल सरकार, पाठ्यक्रम विकास केन्द्र (CDC)',
    coverImage: APP_IMAGES.nepalSeroferoCover,
    accentBg: 'bg-emerald-50 dark:bg-emerald-950/40',
    accentText: 'text-emerald-700 dark:text-emerald-300',
    accentBorder: 'border-emerald-200 dark:border-emerald-900/60',
    shortDescNe: 'म, परिवार, विद्यालय, शरीर, बोटबिरुवा, जनावर र नेपाल',
    shortDescEn: 'Myself, Family, School, Health, Nature & Nepal Culture',
    defaultDailyMinutes: 10,
  },
];

// Official Nepal Chart Data (Matching User's Attached Charts IMG_1853 & IMG_1854)
export const NEPALI_SWAR_VARNA = [
  { char: 'अ', roman: 'a', word: 'अनार', meaningEn: 'Pomegranate', emoji: '🍎' },
  { char: 'आ', roman: 'aa', word: 'आमा', meaningEn: 'Mother', emoji: '👩' },
  { char: 'इ', roman: 'i', word: 'इनार', meaningEn: 'Well', emoji: '⛲' },
  { char: 'ई', roman: 'ee', word: 'ईश्वर', meaningEn: 'God', emoji: '🙏' },
  { char: 'उ', roman: 'u', word: 'उखु', meaningEn: 'Sugarcane', emoji: '🎋' },
  { char: 'ऊ', roman: 'oo', word: 'ऊन', meaningEn: 'Wool', emoji: '🧶' },
  { char: 'ऋ', roman: 'ri', word: 'ऋषि', meaningEn: 'Sage', emoji: '🧘' },
  { char: 'ए', roman: 'e', word: 'एकतारे', meaningEn: 'Ektare', emoji: '🪕' },
  { char: 'ऐ', roman: 'ai', word: 'ऐना', meaningEn: 'Mirror', emoji: '🪞' },
  { char: 'ओ', roman: 'o', word: 'ओखर', meaningEn: 'Walnut', emoji: '🌰' },
  { char: 'औ', roman: 'au', word: 'औषधि', meaningEn: 'Medicine', emoji: '💊' },
  { char: 'अं', roman: 'am', word: 'अङ्गुर', meaningEn: 'Grapes', emoji: '🍇' },
  { char: 'अः', roman: 'aha', word: 'अः', meaningEn: 'Visarga', emoji: '✨' },
];

export const NEPALI_VYANJAN_VARNA = [
  { char: 'क', roman: 'ka', word: 'कमल', meaningEn: 'Lotus', emoji: '🪷' },
  { char: 'ख', roman: 'kha', word: 'खरायो', meaningEn: 'Rabbit', emoji: '🐇' },
  { char: 'ग', roman: 'ga', word: 'गमला', meaningEn: 'Flowerpot', emoji: '🪴' },
  { char: 'घ', roman: 'gha', word: 'घर', meaningEn: 'House', emoji: '🏠' },
  { char: 'ङ', roman: 'nga', word: 'नङ', meaningEn: 'Nail', emoji: '💅' },
  { char: 'च', roman: 'cha', word: 'चरा', meaningEn: 'Bird', emoji: '🐦' },
  { char: 'छ', roman: 'chha', word: 'छाता', meaningEn: 'Umbrella', emoji: '☂️' },
  { char: 'ज', roman: 'ja', word: 'जरायो', meaningEn: 'Deer', emoji: '🦌' },
  { char: 'झ', roman: 'jha', word: 'झण्डा', meaningEn: 'Nepal Flag', emoji: '🇳🇵' },
  { char: 'ञ', roman: 'yna', word: 'ञ', meaningEn: 'Yna', emoji: '📝' },
  { char: 'ट', roman: 'ta', word: 'टमाटर', meaningEn: 'Tomato', emoji: '🍅' },
  { char: 'ठ', roman: 'tha', word: 'ठेकी', meaningEn: 'Wooden Pot', emoji: '🏺' },
  { char: 'ड', roman: 'da', word: 'डमरु', meaningEn: 'Damaru Drum', emoji: '🥁' },
  { char: 'ढ', roman: 'dha', word: 'ढोका', meaningEn: 'Door', emoji: '🚪' },
  { char: 'ण', roman: 'ana', word: 'बाण', meaningEn: 'Arrow', emoji: '🏹' },
  { char: 'त', roman: 'ta', word: 'तारा', meaningEn: 'Star', emoji: '⭐' },
  { char: 'थ', roman: 'tha', word: 'थाल', meaningEn: 'Plate', emoji: '🍽️' },
  { char: 'द', roman: 'da', word: 'दमकल', meaningEn: 'Fire Engine', emoji: '🚒' },
  { char: 'ध', roman: 'dha', word: 'धनुष', meaningEn: 'Bow', emoji: '🏹' },
  { char: 'न', roman: 'na', word: 'नरिवल', meaningEn: 'Coconut', emoji: '🥥' },
  { char: 'प', roman: 'pa', word: 'परेवा', meaningEn: 'Pigeon', emoji: '🕊️' },
  { char: 'फ', roman: 'pha', word: 'फर्सी', meaningEn: 'Pumpkin', emoji: '🎃' },
  { char: 'ब', roman: 'ba', word: 'बाघ', meaningEn: 'Tiger', emoji: '🐯' },
  { char: 'भ', roman: 'bha', word: 'भालु', meaningEn: 'Bear', emoji: '🐻' },
  { char: 'म', roman: 'ma', word: 'माछा', meaningEn: 'Fish', emoji: '🐟' },
  { char: 'य', roman: 'ya', word: 'याक', meaningEn: 'Yak', emoji: '🐃' },
  { char: 'र', roman: 'ra', word: 'रथ', meaningEn: 'Chariot', emoji: '🛞' },
  { char: 'ल', roman: 'la', word: 'लालीगुराँस', meaningEn: 'Rhododendron', emoji: '🌺' },
  { char: 'व', roman: 'wa', word: 'वकिल', meaningEn: 'Lawyer', emoji: '⚖️' },
  { char: 'श', roman: 'sha', word: 'शहर', meaningEn: 'City', emoji: '🏙️' },
  { char: 'ष', roman: 'sha', word: 'षट्कोण', meaningEn: 'Hexagon', emoji: '⬡' },
  { char: 'स', roman: 'sa', word: 'सुन', meaningEn: 'Gold', emoji: '🪙' },
  { char: 'ह', roman: 'ha', word: 'हात्ती', meaningEn: 'Elephant', emoji: '🐘' },
  { char: 'क्ष', roman: 'ksha', word: 'क्षमा', meaningEn: 'Forgiveness', emoji: '🙏' },
  { char: 'त्र', roman: 'tra', word: 'त्रिभुज', meaningEn: 'Triangle', emoji: '🔺' },
  { char: 'ज्ञ', roman: 'gya', word: 'विज्ञान', meaningEn: 'Science', emoji: '🔬' },
];

export const NEPALI_MATRA_LIST = [
  { swar: 'आ', symbol: 'ा', name: 'आकार (ा)', example: 'का', word: 'कापी (Copy)' },
  { swar: 'इ', symbol: 'ि', name: 'ह्रस्व इकार (ि)', example: 'कि', word: 'किताब (Book)' },
  { swar: 'ई', symbol: 'ी', name: 'दीर्घ ईकार (ी)', example: 'की', word: 'कीरा (Insect)' },
  { swar: 'उ', symbol: 'ु', name: 'ह्रस्व उकार (ु)', example: 'कु', word: 'कुकुर (Dog)' },
  { swar: 'ऊ', symbol: 'ू', name: 'दीर्घ ऊकार (ू)', example: 'कू', word: 'फूल (Flower)' },
  { swar: 'ए', symbol: 'े', name: 'एकार (े)', example: 'के', word: 'केरा (Banana)' },
  { swar: 'ऐ', symbol: 'ै', name: 'ऐकार (ै)', example: 'कै', word: 'कैँची (Scissors)' },
  { swar: 'ओ', symbol: 'ो', name: 'ओकार (ो)', example: 'को', word: 'कोइली (Cuckoo)' },
  { swar: 'औ', symbol: 'ौ', name: 'औकार (ौ)', example: 'कौ', word: 'कौवा (Crow)' },
  { swar: 'अं', symbol: 'ं', name: 'अनुस्वार (ं)', example: 'कं', word: 'घण्टी (Bell)' },
];

// Official Nepal Bilingual A-Z Chart (Matching User's Attached Makalu Chart IMG_1854)
export const ENGLISH_GRADE1_ALPHABET = [
  { upper: 'A', lower: 'a', phonetic: '/æ/ ए', word: 'Apple', meaningNe: 'स्याउ', emoji: '🍎' },
  { upper: 'B', lower: 'b', phonetic: '/b/ ब', word: 'Ball', meaningNe: 'भकुण्डो', emoji: '⚽' },
  { upper: 'C', lower: 'c', phonetic: '/k/ क', word: 'Cat', meaningNe: 'बिरालो', emoji: '🐱' },
  { upper: 'D', lower: 'd', phonetic: '/d/ ड', word: 'Dog', meaningNe: 'कुकुर', emoji: '🐶' },
  { upper: 'E', lower: 'e', phonetic: '/e/ ए', word: 'Elephant', meaningNe: 'हात्ती', emoji: '🐘' },
  { upper: 'F', lower: 'f', phonetic: '/f/ फ', word: 'Flag', meaningNe: 'झण्डा', emoji: '🇳🇵' },
  { upper: 'G', lower: 'g', phonetic: '/g/ ग', word: 'Grapes', meaningNe: 'अङ्गुर', emoji: '🍇' },
  { upper: 'H', lower: 'h', phonetic: '/h/ ह', word: 'Horse', meaningNe: 'घोडा', emoji: '🐴' },
  { upper: 'I', lower: 'i', phonetic: '/ɪ/ इ', word: 'Ice cream', meaningNe: 'आइसक्रिम', emoji: '🍦' },
  { upper: 'J', lower: 'j', phonetic: '/dʒ/ ज', word: 'Jug', meaningNe: 'जग', emoji: '🫖' },
  { upper: 'K', lower: 'k', phonetic: '/k/ क', word: 'Kite', meaningNe: 'चङ्गा', emoji: '🪁' },
  { upper: 'L', lower: 'l', phonetic: '/l/ ल', word: 'Lion', meaningNe: 'सिंह', emoji: '🦁' },
  { upper: 'M', lower: 'm', phonetic: '/m/ म', word: 'Monkey', meaningNe: 'बाँदर', emoji: '🐒' },
  { upper: 'N', lower: 'n', phonetic: '/n/ न', word: 'Nail', meaningNe: 'नङ', emoji: '💅' },
  { upper: 'O', lower: 'o', phonetic: '/ɒ/ अ', word: 'Orange', meaningNe: 'सुन्तला', emoji: '🍊' },
  { upper: 'P', lower: 'p', phonetic: '/p/ प', word: 'Parrot', meaningNe: 'सुगा', emoji: '🦜' },
  { upper: 'Q', lower: 'q', phonetic: '/kw/ क्व', word: 'Quill', meaningNe: 'प्वाँख', emoji: '🪶' },
  { upper: 'R', lower: 'r', phonetic: '/r/ र', word: 'Rabbit', meaningNe: 'खरायो', emoji: '🐇' },
  { upper: 'S', lower: 's', phonetic: '/s/ स', word: 'Snake', meaningNe: 'सर्प', emoji: '🐍' },
  { upper: 'T', lower: 't', phonetic: '/t/ ट', word: 'Tiger', meaningNe: 'बाघ', emoji: '🐯' },
  { upper: 'U', lower: 'u', phonetic: '/ʌ/ अ', word: 'Umbrella', meaningNe: 'छाता', emoji: '☂️' },
  { upper: 'V', lower: 'v', phonetic: '/v/ भ', word: 'Van', meaningNe: 'गाडी', emoji: '🚐' },
  { upper: 'W', lower: 'w', phonetic: '/w/ व', word: 'Watch', meaningNe: 'घडी', emoji: '⌚' },
  { upper: 'X', lower: 'x', phonetic: '/ks/ एक्स', word: 'X-ray', meaningNe: 'एक्स-रे', emoji: '🩻' },
  { upper: 'Y', lower: 'y', phonetic: '/j/ य', word: 'Yak', meaningNe: 'चौरीगाई', emoji: '🐃' },
  { upper: 'Z', lower: 'z', phonetic: '/z/ ज', word: 'Zebra', meaningNe: 'जेब्रा', emoji: '🦓' },
];

export const NEPAL_CDC_GRADE1_CHAPTERS: CdcChapter[] = [
  // =========================================================================
  // 1. नेपाली — मेरो नेपाली कक्षा १ (Official Nepal CDC Textbook)
  // =========================================================================
  {
    id: 'cdc_g1_ne_1',
    subjectId: 'nepali',
    gradeLevel: 1,
    chapterNumber: 1,
    officialTextbookName: 'मेरो नेपाली कक्षा १',
    pageRange: 'पेज १–१२',
    titleNe: 'पाठ १: वर्णमाला (स्वर र व्यञ्जन पहिचान)',
    titleEn: 'Lesson 1: Nepali Alphabet (Vowels & Consonants)',
    skillTag: 'Core',
    learningObjectivesNe: [
      'स्वरवर्ण (अ देखि अः) र व्यञ्जनवर्ण (क देखि ज्ञ) चिन्न र शुद्ध उच्चारण गर्न।',
      'चित्र हेरेर अक्षर र शब्द पहिचान गर्न (जस्तै: क - कमल, झ - झण्डा, ल - लालीगुराँस)।',
    ],
    learningObjectivesEn: [
      'Recognize and pronounce Nepali vowels (अ–अः) and consonants (क–ज्ञ).',
      'Identify letters from everyday Nepal picture words.',
    ],
    imageUrl: APP_IMAGES.nepaliVyanjanChart,
    imageCaptionNe: 'नेपाली वर्णमाला चित्र चार्ट (क - कमल, ख - खरायो, झ - नेपालको झण्डा, ल - लालीगुराँस)',
    lessonTextNe:
      'नेपाली वर्णमालामा स्वरवर्ण (अ, आ, इ, ई, उ, ऊ, ऋ, ए, ऐ, ओ, औ, अं, अः) र व्यञ्जनवर्ण (क देखि ज्ञ सम्म) हुन्छन्। तलको हरेक अक्षरमा थिचेर स्पष्ट आवाज सुन्नुहोस् र सँगै उच्चारण गर्नुहोस्।',
    lessonTextEn:
      'Nepali Varnamala has Swar (vowels अ–अः) and Vyanjan (consonants क–ज्ञ). Tap every letter card below to hear its clear pronunciation and repeat aloud.',
    audioScriptNe:
      'नमस्ते नानीबाबु! आज हामी मेरो नेपाली कक्षा १ को वर्णमाला सिक्छौँ। अ बाट अनार, आ बाट आमा, क बाट कमल, ख बाट खरायो, घ बाट घर, झ बाट नेपालको झण्डा, र ल बाट लालीगुराँस हुन्छ।',
    audioScriptEn:
      'Namaste! Today we learn Nepali Varnamala from Mero Nepali Grade 1. Tap each letter to hear its clear sound.',
    explanationNe:
      'प्रत्येक अक्षरको आफ्नै आवाज र चित्र हुन्छ। पहिले स्वरवर्ण (अ–अः) र त्यसपछि व्यञ्जनवर्ण (क–ज्ञ) बिस्तारै पढौँ।',
    explanationEn:
      'Every letter has a clear sound and picture. Practice vowels first, then consonants slowly.',
    keyWords: [
      { word: 'कमल', meaningNe: 'पानीमा फुल्ने फूल', meaningEn: 'Lotus', sound: 'क + म + ल' },
      { word: 'खरायो', meaningNe: 'सेतो र सानो जनावर', meaningEn: 'Rabbit', sound: 'ख + रा + यो' },
      { word: 'झण्डा', meaningNe: 'नेपालको राष्ट्रिय झण्डा', meaningEn: 'Nepal Flag', sound: 'झ + ण्डा' },
      { word: 'लालीगुराँस', meaningNe: 'नेपालको राष्ट्रिय फूल', meaningEn: 'Rhododendron', sound: 'ला + ली + गु + राँ + स' },
    ],
    interactiveLab: 'nepali_varnamala',
    tracingChars: ['अ', 'आ', 'क', 'ख', 'ग', 'घ'],
    matchingPairs: [
      { left: 'क', right: 'कमल (Lotus)' },
      { left: 'ख', right: 'खरायो (Rabbit)' },
      { left: 'झ', right: 'झण्डा (Flag)' },
      { left: 'ल', right: 'लालीगुराँस (Rhododendron)' },
    ],
    oralPrompt: {
      promptNe: 'माइक थिचेर जोरले भन्नुहोस्: "क बाट कमल, घ बाट घर, झ बाट झण्डा"',
      promptEn: 'Tap mic and say aloud: "Ka baata kamal, Gha baata ghar, Jha baata jhanda"',
      targetSpeech: 'क बाट कमल घ बाट घर झ बाट झण्डा',
      lang: 'ne',
    },
    practicalTaskNe: 'आफ्नो घरवरिपरि देखिने "ग", "घ", र "च" बाट सुरु हुने ३ वटा वस्तुको नाम भन्नुहोस्।',
    practicalTaskEn: 'Name 3 things around your home starting with ग, घ, and च.',
    homeworkNe: 'कापीमा स्वरवर्ण (अ–अः) १ पटक र क, ख, ग, घ, ङ ५–५ पटक सफा अक्षरमा लेख्नुहोस्।',
    homeworkEn: 'Write अ–अः once and क, ख, ग, घ, ङ five times neatly in your notebook.',
    revisionPointsNe: [
      'स्वरवर्ण: अ, आ, इ, ई, उ, ऊ, ऋ, ए, ऐ, ओ, औ, अं, अः',
      'व्यञ्जनवर्ण: क देखि ज्ञ सम्म ३६ अक्षर',
      'झ बाट नेपालको झण्डा, ल बाट लालीगुराँस',
    ],
    quizQuestions: [
      {
        id: 'ne1_q1',
        questionNe: '"खरायो" शब्द कुन अक्षरबाट सुरु हुन्छ?',
        questionEn: 'Which letter starts the word "खरायो" (Rabbit)?',
        options: ['क', 'ख', 'ग', 'घ'],
        correctIndex: 1,
        hintNe: 'खरायो बोल्दा सुरुमा "ख" आवाज आउँछ।',
        hintEn: 'Listen to the first sound of Kharaayo.',
        explanationNe: 'स्याबास! "ख" बाट खरायो हुन्छ।',
      },
      {
        id: 'ne1_q2',
        questionNe: 'नेपालको राष्ट्रिय फूल "लालीगुराँस" कुन अक्षरबाट सुरु हुन्छ?',
        questionEn: 'Which letter starts "लालीगुराँस" (Rhododendron)?',
        options: ['र', 'म', 'ल', 'स'],
        correctIndex: 2,
        hintNe: 'ला-ली-गु-राँ-स को पहिलो अक्षर हेर्नुहोस्।',
        hintEn: 'Look at the first letter of Laliguras.',
        explanationNe: 'धेरै राम्रो! "ल" बाट लालीगुराँस हुन्छ।',
      },
    ],
  },
  {
    id: 'cdc_g1_ne_2',
    subjectId: 'nepali',
    gradeLevel: 1,
    chapterNumber: 2,
    officialTextbookName: 'मेरो नेपाली कक्षा १',
    pageRange: 'पेज २९',
    titleNe: 'पाठ २: चौतारीमा उत्सव (ऊ वर्ण पहिचान र थोप्लामा रेखा तान्नुहोस्)',
    titleEn: 'Lesson 2: Chautarima Utsav (Official CDC Page 29 — ऊ Recognition & Tracing)',
    skillTag: 'Reading',
    learningObjectivesNe: [
      'पाठ "चौतारीमा उत्सव" सुनेर स्पष्टसँग पढ्न र शब्द भन्न।',
      'शब्दहरूमा "ऊ" वर्ण चिनेर गोलो (O) घेरा लगाउन।',
      'थोप्लामा रेखा तानेर "ऊ" र "ू" मात्रा सुन्दर लेख्न।',
    ],
    learningObjectivesEn: [
      'Listen and read the official CDC story "Chautarima Utsav" (Page 29).',
      'Find and circle the letter "ऊ" inside Nepali words.',
      'Trace dotted lines to write "ऊ" and its matra "ू".',
    ],
    imageUrl: APP_IMAGES.meroNepaliPage29,
    imageCaptionNe: 'आधिकारिक पाठ्यपुस्तक: मेरो नेपाली, कक्षा १ — पेज २९ (चौतारीमा उत्सव)',
    lessonTextNe:
      '“चौतारीमा आओ ।” उत्सव जोडसित कराए । ऊष्मा आइन् । उदय पनि आए । उत्सवले भने, “पारि डाँडामा हेर त !” सबैले डाँडातिर हेरे । डाँडामाथि सूर्य उदाएको थियो । उत्सवले भने, “सूर्यले उज्यालो दिन्छ । सूर्यले ऊर्जा पनि दिन्छ ।”',
    lessonTextEn:
      '"Come to the Chautari!" Utsav called loudly. Ushma came. Udaya also came. Utsav said, "Look at the hill across!" Everyone looked at the hill. The sun had risen above the hill. Utsav said, "The sun gives light. The sun also gives energy."',
    audioScriptNe:
      'चौतारीमा उत्सव। चौतारीमा आओ! उत्सव जोडसित कराए। ऊष्मा आइन्। उदय पनि आए। उत्सवले भने, पारि डाँडामा हेर त! सबैले डाँडातिर हेरे। डाँडामाथि सूर्य उदाएको थियो। उत्सवले भने, सूर्यले उज्यालो दिन्छ। सूर्यले ऊर्जा पनि दिन्छ। शब्दहरू: उत्सव, ऊष्मा, ऊर्जा, उज्यालो, उदय।',
    audioScriptEn:
      'Official Grade 1 Nepali Page 29 story: Chautarima Utsav. Listen to the Nepali words: Utsav, Ushma, Urja, Ujyalo, Udaya.',
    explanationNe:
      'यो मेरो नेपाली कक्षा १ को पेज २९ को पाठ हो। यसमा सानो "उ" (उत्सव, उज्यालो, उदय) र लामो "ऊ" (ऊष्मा, ऊर्जा, ऊकार) को फरक सिकिन्छ। सूर्यले हामीलाई उज्यालो र ऊर्जा दिन्छ।',
    explanationEn:
      'This authentic Grade 1 CDC page teaches the difference between short "उ" (Utsav, Ujyalo, Udaya) and long "ऊ" (Ushma, Urja).',
    keyWords: [
      { word: 'उत्सव', meaningNe: 'बालकको नाम / खुसीको दिन', meaningEn: 'Utsav / Festival', sound: 'उ + त्स + व' },
      { word: 'ऊष्मा', meaningNe: 'तातोपन / बालिकाको नाम', meaningEn: 'Warmth / Ushma', sound: 'ऊ + ष्मा' },
      { word: 'ऊर्जा', meaningNe: 'शक्ति / तागत', meaningEn: 'Energy', sound: 'ऊ + र्जा' },
      { word: 'उज्यालो', meaningNe: 'प्रकाश', meaningEn: 'Bright Light', sound: 'उ + ज्या + लो' },
      { word: 'उदय', meaningNe: 'उदाउनु / बालकको नाम', meaningEn: 'Sunrise / Udaya', sound: 'उ + द + य' },
    ],
    interactiveLab: 'nepali_circle_uu',
    tracingChars: ['ऊ', 'उ', 'ू'],
    matchingPairs: [
      { left: 'सूर्यले के दिन्छ?', right: 'उज्यालो र ऊर्जा' },
      { left: 'ऊ बाट सुरु हुने शब्द', right: 'ऊर्जा / ऊष्मा' },
      { left: 'उ बाट सुरु हुने शब्द', right: 'उत्सव / उदय' },
      { left: 'सूर्य कहाँ उदाएको थियो?', right: 'डाँडामाथि' },
    ],
    oralPrompt: {
      promptNe: 'माइक थिचेर पढ्नुहोस्: "सूर्यले उज्यालो दिन्छ। सूर्यले ऊर्जा पनि दिन्छ।"',
      promptEn: 'Read aloud using mic: "Suryale ujyalo dinchha. Suryale urja pani dinchha."',
      targetSpeech: 'सूर्यले उज्यालो दिन्छ सूर्यले ऊर्जा पनि दिन्छ',
      lang: 'ne',
    },
    practicalTaskNe: 'तलको गतिविधिमा "ऊ" अक्षर भएका शब्दहरूमा गोलो (O) घेरा लगाउनुहोस् र क्यानभासमा "ऊ" लेख्ने अभ्यास गर्नुहोस्।',
    practicalTaskEn: 'Circle every word containing "ऊ" below and trace "ऊ" on the writing pad.',
    homeworkNe: 'मेरो नेपाली पेज २९ जस्तै कापीमा १० पटक "ऊ" र ५ वटा "उ/ऊ" शब्द लेख्नुहोस्।',
    homeworkEn: 'Write "ऊ" ten times and copy 5 words from Page 29.',
    revisionPointsNe: [
      'डाँडामाथि सूर्य उदाएको थियो।',
      'सूर्यले उज्यालो र ऊर्जा दिन्छ।',
      'ऊ अक्षर भएका शब्द: ऊकार, ऊर्जा, ऊष्मा, ऊरु, ऊष्ण।',
    ],
    quizQuestions: [
      {
        id: 'ne2_q1',
        questionNe: 'पाठअनुसार सूर्यले हामीलाई के-के दिन्छ?',
        questionEn: 'According to the lesson, what does the sun give us?',
        options: ['पानी र हिउँ', 'उज्यालो र ऊर्जा', 'माटो र ढुङ्गा', 'कापी र कलम'],
        correctIndex: 1,
        hintNe: 'उत्सवले अन्तिम वाक्यमा के भनेका थिए सम्झनुहोस्।',
        hintEn: 'Remember the last sentence Utsav said.',
        explanationNe: 'एकदम सही! सूर्यले उज्यालो र ऊर्जा दिन्छ।',
      },
      {
        id: 'ne2_q2',
        questionNe: 'तलकामध्ये कुन शब्द "ऊ" (दीर्घ ऊ) बाट सुरु हुन्छ?',
        questionEn: 'Which word starts with long "ऊ"?',
        options: ['उत्सव', 'उज्यालो', 'ऊर्जा', 'उदय'],
        correctIndex: 2,
        hintNe: 'ऊर्जा मा पछाडिपट्टि सानो पुच्छर (ऊ) हुन्छ।',
        hintEn: 'Look for the tail on ऊ.',
        explanationNe: 'स्याबास! "ऊर्जा" शब्द दीर्घ "ऊ" बाट सुरु हुन्छ।',
      },
    ],
  },
  {
    id: 'cdc_g1_ne_3',
    subjectId: 'nepali',
    gradeLevel: 1,
    chapterNumber: 3,
    officialTextbookName: 'मेरो नेपाली कक्षा १',
    pageRange: 'पेज ३५–४८',
    titleNe: 'पाठ ३: मात्रा, शब्द निर्माण र सरल वाक्य',
    titleEn: 'Lesson 3: Matra, Word Building & Simple Sentences',
    skillTag: 'Writing',
    learningObjectivesNe: [
      'आकार (ा), इकार (ि/ी), उकार (ु/ू), एकार (े/ै), ओकार (ो/ौ) मात्रा चिन्न।',
      'अक्षर र मात्रा जोडेर नयाँ शब्द र सरल वाक्य बनाउन।',
    ],
    learningObjectivesEn: [
      'Recognize Nepali vowel signs (Matra) and combine them with consonants.',
      'Build simple everyday Nepali words and short sentences.',
    ],
    imageUrl: APP_IMAGES.bilingualAlphabetChart,
    imageCaptionNe: 'नेपाली स्वर र मात्रा अभ्यास चार्ट',
    lessonTextNe:
      'व्यञ्जन अक्षरमा स्वरको चिह्न (मात्रा) जोड्दा नयाँ आवाज र शब्द बन्छन्। जस्तै: क + ा = का (कापी), क + ि = कि (किताब), क + े = के (केरा)। सरल वाक्य: म किताब पढ्छु। आमा खाना पकाउनुहुन्छ। चरा आकाशमा उड्छ।',
    lessonTextEn:
      'Adding a Matra to a consonant makes new sounds and words: कापी (copy), किताब (book), केरा (banana). Simple sentences: म किताब पढ्छु (I read a book).',
    audioScriptNe:
      'मात्रा अभ्यास। क मा आकार का, कापी। क मा इकार कि, किताब। फ मा ऊकार फू, फूल। क मा एकार के, केरा। सरल वाक्य पढौँ: म किताब पढ्छु। आमा खाना पकाउनुहुन्छ।',
    audioScriptEn: 'Nepali Matra practice: Kaapi, Kitaab, Phool, Kera.',
    explanationNe:
      'कुनै अक्षरमा दायाँतिर (ा) लगाए "आ" आवाज आउँछ, माथि (े) लगाए "ए" आवाज आउँछ। तलको मात्रा मेसिनमा अक्षर छानेर आवाज सुन्नुहोस्।',
    explanationEn:
      'Pick any letter and matra in the interactive builder below to hear how Nepali words are formed.',
    keyWords: [
      { word: 'कापी', meaningNe: 'लेख्ने कापी', meaningEn: 'Notebook', sound: 'का + पी' },
      { word: 'किताब', meaningNe: 'पढ्ने पुस्तक', meaningEn: 'Book', sound: 'कि + ता + ब' },
      { word: 'फूल', meaningNe: 'रङ्गीचङ्गी फूल', meaningEn: 'Flower', sound: 'फू + ल' },
      { word: 'केरा', meaningNe: 'पहेँलो फलफूल', meaningEn: 'Banana', sound: 'के + रा' },
    ],
    interactiveLab: 'nepali_matra',
    tracingChars: ['का', 'कि', 'कु', 'के', 'को'],
    matchingPairs: [
      { left: 'क + ा + पी', right: 'कापी' },
      { left: 'क + ि + ता + ब', right: 'किताब' },
      { left: 'फ + ू + ल', right: 'फूल' },
      { left: 'क + े + रा', right: 'केरा' },
    ],
    oralPrompt: {
      promptNe: 'माइक थिचेर भन्नुहोस्: "म मेरो किताब पढ्छु। फूल धेरै सुन्दर छ।"',
      promptEn: 'Say aloud: "Ma mero kitaab padhchhu. Phool dherai sundar chha."',
      targetSpeech: 'म मेरो किताब पढ्छु फूल धेरै सुन्दर छ',
      lang: 'ne',
    },
    practicalTaskNe: 'आकार (ा) मात्रा लागेका ४ वटा शब्द (जस्तै: आमा, बाबा, काका, मामा) लेख्नुहोस्।',
    practicalTaskEn: 'Write 4 words with the ा (aa) matra such as आमा, बाबा, काका, मामा.',
    homeworkNe: 'क देखि म सम्म आकार (ा) र एकार (े) मात्रा लगाएर कापीमा लेख्नुहोस्।',
    homeworkEn: 'Practice adding ा and े matras to letters क through म.',
    revisionPointsNe: [
      'मात्रा जोड्दा अक्षरको आवाज बदलिन्छ।',
      'सरल वाक्यमा कर्ता र क्रिया हुन्छ: म पढ्छु।',
    ],
    quizQuestions: [
      {
        id: 'ne3_q1',
        questionNe: '"किताब" शब्दमा "क" मा कुन मात्रा लागेको छ?',
        questionEn: 'Which matra is on "क" in the word "किताब"?',
        options: ['ा (आकार)', 'ि (ह्रस्व इकार)', 'े (एकार)', 'ो (ओकार)'],
        correctIndex: 1,
        hintNe: 'किताब को अगाडिबाट घुमेको मात्रा हेर्नुहोस्।',
        hintEn: 'Look at the sign curving from the left of क.',
        explanationNe: 'एकदम सही! "किताब" मा ह्रस्व इकार (ि) लागेको छ।',
      },
    ],
  },
  {
    id: 'cdc_g1_ne_4',
    subjectId: 'nepali',
    gradeLevel: 1,
    chapterNumber: 4,
    officialTextbookName: 'मेरो नेपाली कक्षा १',
    pageRange: 'पेज ५५–६८',
    titleNe: 'पाठ ४: कविता, बालगीत, चित्र वर्णन र सुनेर लेख्ने अभ्यास',
    titleEn: 'Lesson 4: Poems, Rhymes, Picture Description & Dictation',
    skillTag: 'Listening',
    learningObjectivesNe: [
      'नेपाली बालगीत र कविता लय हालेर गाउन।',
      'चित्र हेरेर २–३ सरल वाक्यमा वर्णन गर्न।',
      'आवाज सुनेर शुद्ध नेपाली शब्द लेख्न (Dictation)।',
    ],
    learningObjectivesEn: [
      'Sing Nepali children rhymes with rhythm.',
      'Describe a picture in 2–3 simple Nepali sentences.',
      'Listen to spoken Nepali words and write them correctly.',
    ],
    imageUrl: APP_IMAGES.nepalChildBanner,
    imageCaptionNe: 'चित्र वर्णन: हिमाल, हरियो डाँडा, हाम्रो कक्षा १ विद्यालय र पढिरहेका साथीहरू',
    lessonTextNe:
      'बालगीत — कुखुरी काँ:\nकुखुरी काँ, बासी भात खाँ,\nखोइ मेरो बासी भात? बिरालोले खायो।\nखोइ बिरालो? मुसा मार्न गयो!\n\nचित्र वर्णन:\nमाथिको चित्रमा सेतो हिमाल र हरियो डाँडा छ। सानो र सफा विद्यालयमा नेपालको झण्डा फहरिएको छ। नानीबाबुहरू सँगै बसेर किताब पढ्दै र चित्र बनाउँदै छन्।',
    lessonTextEn:
      'Traditional Nepali rhyme "Kukhuri Kaa" and picture description of a joyful Nepali Grade 1 school surrounded by green hills and Himalayas.',
    audioScriptNe:
      'बालगीत सुनौँ। कुखुरी काँ, बासी भात खाँ। खोइ मेरो बासी भात? बिरालोले खायो। खोइ बिरालो? मुसा मार्न गयो। अब चित्र हेरौँ: चित्रमा सेतो हिमाल, हरियो डाँडा र हाम्रो प्यारो विद्यालय छ।',
    audioScriptEn: 'Listen to the Nepali children rhyme Kukhuri Kaa and picture description.',
    explanationNe:
      'कविता र बालगीत गाउँदा नेपाली भाषा रमाइलोसँग सिकिन्छ। तल सुनेर लेख्ने अभ्यास (Dictation) पनि खेल्नुहोस्!',
    explanationEn:
      'Rhymes make Nepali joyful! Try the Listen & Write dictation activity below.',
    keyWords: [
      { word: 'हिमाल', meaningNe: 'हिउँले ढाकेको अग्लो पहाड', meaningEn: 'Himalayas', sound: 'हि + मा + ल' },
      { word: 'विद्यालय', meaningNe: 'पढ्ने ठाउँ (स्कुल)', meaningEn: 'School', sound: 'वि + द्या + ल + य' },
      { word: 'बिरालो', meaningNe: 'घरपालुवा जनावर', meaningEn: 'Cat', sound: 'बि + रा + लो' },
      { word: 'साथी', meaningNe: 'सँगै पढ्ने र खेल्ने मित्र', meaningEn: 'Friend', sound: 'सा + थी' },
    ],
    interactiveLab: 'nepali_dictation',
    tracingChars: ['हि', 'घ', 'फ', 'स', 'म'],
    matchingPairs: [
      { left: 'कुखुरी काँ', right: 'नेपाली बालगीत' },
      { left: 'हिमाल', right: 'सेतो र अग्लो' },
      { left: 'विद्यालय', right: 'पढ्ने ठाउँ' },
      { left: 'बिरालो', right: 'मुसा मार्ने जनावर' },
    ],
    oralPrompt: {
      promptNe: 'माइक थिचेर बालगीत गाउनुहोस्: "कुखुरी काँ, बासी भात खाँ"',
      promptEn: 'Sing the rhyme aloud: "Kukhuri kaa, baasi bhaat khaa"',
      targetSpeech: 'कुखुरी काँ बासी भात खाँ',
      lang: 'ne',
    },
    practicalTaskNe: 'माथिको विद्यालयको चित्र हेरेर आफ्ना बुबाआमालाई ३ वटा कुरा नेपालीमा सुनाउनुहोस्।',
    practicalTaskEn: 'Look at the Nepal school illustration and tell your parents 3 things you see.',
    homeworkNe: '"मेरो विद्यालय" बारे ३ वटा सरल वाक्य कापीमा लेख्नुहोस् र एउटा फूलको चित्र बनाउनुहोस्।',
    homeworkEn: 'Write 3 short sentences about your school and draw a flower.',
    revisionPointsNe: [
      'बालगीत लय हालेर पढ्नुपर्छ।',
      'चित्र हेर्दा रङ, मान्छे, र ठाउँको नाम भन्नुपर्छ।',
    ],
    quizQuestions: [
      {
        id: 'ne4_q1',
        questionNe: 'बालगीतअनुसार बिरालो कहाँ गयो?',
        questionEn: 'According to the rhyme, where did the cat go?',
        options: ['बजार गयो', 'मुसा मार्न गयो', 'सुत्न गयो', 'खोलामा गयो'],
        correctIndex: 1,
        hintNe: '"खोइ बिरालो?" पछि आउने लाइन सम्झनुहोस्।',
        hintEn: 'Remember the line after "Khoi biralo?".',
        explanationNe: 'स्याबास! बिरालो मुसा मार्न गयो।',
      },
    ],
  },

  // =========================================================================
  // 2. ENGLISH — My English Book 1 (Official Nepal CDC 4 Core Skills)
  // =========================================================================
  {
    id: 'cdc_g1_en_1',
    subjectId: 'english',
    gradeLevel: 1,
    chapterNumber: 1,
    officialTextbookName: 'My English Book 1',
    pageRange: 'Pages 1–18',
    titleNe: 'Unit 1 (Listening & Speaking): अभिवादन र मेरो परिचय (Greetings & Myself)',
    titleEn: 'Unit 1 (Listening & Speaking): Greetings, Classroom Talk & Myself',
    skillTag: 'Speaking',
    learningObjectivesNe: [
      'Namaste, Good morning, Thank you, Please भन्न र बुझ्न।',
      'अङ्ग्रेजीमा आफ्नो नाम र कक्षा बताउन (My name is ... I read in Grade 1)।',
      'कक्षाकोठाका सरल निर्देशन सुनेर पालना गर्न (Stand up, Sit down, Open your book)।',
    ],
    learningObjectivesEn: [
      'Greet politely: Namaste, Good morning, Hello, Thank you.',
      'Introduce oneself clearly: "My name is...", "I read in Grade 1."',
      'Listen and follow simple classroom instructions.',
    ],
    imageUrl: APP_IMAGES.nepalTeacherAvatar,
    imageCaptionNe: 'शिक्षिकासँग अङ्ग्रेजीमा अभिवादन र कुराकानी अभ्यास (Greetings & Classroom Talk)',
    lessonTextNe:
      'Teacher: Good morning, children!\nStudents: Good morning, Miss!\nTeacher: What is your name?\nAarav: My name is Aarav. I read in Grade 1. I live in Nepal.\nTeacher: Please open your book. Sit down nicely.\nStudents: Thank you, Miss!',
    lessonTextEn:
      'Teacher: Good morning, children!\nStudents: Good morning, Miss!\nTeacher: What is your name?\nAarav: My name is Aarav. I read in Grade 1. I live in Nepal.\nTeacher: Please open your book. Sit down nicely.\nStudents: Thank you, Miss!',
    audioScriptNe:
      'बिहान भेट्दा Good morning भनिन्छ। आफ्नो नाम बताउँदा My name is भनिन्छ। धन्यवाद दिँदा Thank you भनिन्छ।',
    audioScriptEn:
      'Good morning, children! What is your name? My name is Aarav. I read in Grade 1. Please stand up. Please sit down. Open your book. Thank you!',
    explanationNe:
      'कक्षा १ मा हामीले अङ्ग्रेजीका कठिन नियम होइन, दैनिक बोलिने मीठा र सरल वाक्य सिक्छौँ। माइक थिचेर बोल्ने अभ्यास गरौँ!',
    explanationEn:
      'In Grade 1, we learn warm everyday greetings and simple classroom sentences without heavy grammar.',
    keyWords: [
      { word: 'Good morning', meaningNe: 'शुभ प्रभात (बिहानको नमस्ते)', meaningEn: 'Morning greeting', sound: 'गुड मर्निङ' },
      { word: 'My name is...', meaningNe: 'मेरो नाम ... हो', meaningEn: 'Introducing yourself', sound: 'माई नेम इज' },
      { word: 'Thank you', meaningNe: 'धन्यवाद', meaningEn: 'Polite thanks', sound: 'थ्याङ्क यु' },
      { word: 'Open your book', meaningNe: 'तिम्रो किताब खोल', meaningEn: 'Classroom instruction', sound: 'ओपन योर बुक' },
    ],
    interactiveLab: 'english_speaking_mic',
    tracingChars: ['A', 'a', 'B', 'b'],
    matchingPairs: [
      { left: 'Good morning', right: 'बिहानको नमस्ते' },
      { left: 'Thank you', right: 'धन्यवाद' },
      { left: 'Stand up', right: 'उठ्नुहोस्' },
      { left: 'Open your book', right: 'किताब खोल्नुहोस्' },
    ],
    oralPrompt: {
      promptNe: 'माइक थिचेर अङ्ग्रेजीमा भन्नुहोस्: "Good morning. My name is Aarav. I read in Grade 1."',
      promptEn: 'Click Speak and say: "Good morning. My name is Aarav. I read in Grade 1."',
      targetSpeech: 'Good morning My name is Aarav I read in Grade 1',
      lang: 'en',
    },
    practicalTaskNe: 'आज बिहान आमाबुबालाई अङ्ग्रेजीमा "Good morning!" र "Thank you!" भन्नुहोस्।',
    practicalTaskEn: 'Say "Good morning!" and "Thank you!" to your parents today.',
    homeworkNe: 'आफ्नो परिचयका २ वाक्य ("My name is ___.", "I read in Grade 1.") पढेर सुनाउनुहोस्।',
    homeworkEn: 'Practice saying "My name is ___." and "I read in Grade 1." aloud 3 times.',
    revisionPointsNe: [
      'बिहान: Good morning · दिउँसो: Good afternoon · धन्यवाद: Thank you',
      'परिचय: My name is ___. I read in Grade 1.',
    ],
    quizQuestions: [
      {
        id: 'en1_q1',
        questionNe: 'कसैले तिमीलाई मद्दत गर्दा अङ्ग्रेजीमा के भन्नुपर्छ?',
        questionEn: 'What should you say when someone helps you?',
        options: ['Goodbye', 'Thank you', 'Sit down', 'Good night'],
        correctIndex: 1,
        hintNe: 'धन्यवादलाई अङ्ग्रेजीमा के भनिन्छ?',
        hintEn: 'Think of the polite words for Dhanyabaad.',
        explanationNe: 'स्याबास! मद्दत गर्दा "Thank you" भन्नुपर्छ।',
      },
      {
        id: 'en1_q2',
        questionNe: '"What is your name?" को सही उत्तर कुन हो?',
        questionEn: 'Which is the right answer to "What is your name?"',
        options: ['My name is Sita.', 'Open your book.', 'It is a red ball.', 'Good morning.'],
        correctIndex: 0,
        hintNe: 'नाम बताउँदा "My name is..." बाट सुरु हुन्छ।',
        hintEn: 'Start with "My name is...".',
        explanationNe: 'एकदम सही! "My name is Sita." सही उत्तर हो।',
      },
    ],
  },
  {
    id: 'cdc_g1_en_2',
    subjectId: 'english',
    gradeLevel: 1,
    chapterNumber: 2,
    officialTextbookName: 'My English Book 1',
    pageRange: 'Pages 19–42',
    titleNe: 'Unit 2 (Reading & Phonics): A–Z अक्षर, ध्वनि र सरल शब्द',
    titleEn: 'Unit 2 (Reading & Phonics): Alphabet A–Z, Letter Sounds & Simple Words',
    skillTag: 'Reading',
    learningObjectivesNe: [
      'ठूला अक्षर (A–Z) र साना अक्षर (a–z) चिन्न र उच्चारण गर्न।',
      'प्रत्येक अक्षरको Phonics ध्वनि सुन्न र सरल शब्द (cat, bat, sun, pen) पढ्न।',
    ],
    learningObjectivesEn: [
      'Recognize Capital (A–Z) and Small (a–z) letters with pictures.',
      'Blend phonics sounds to read simple 3-letter words (cat, dog, sun, pen).',
    ],
    imageUrl: APP_IMAGES.englishPuzzleBoard,
    imageCaptionNe: 'अङ्ग्रेजी साना अक्षर र चित्र पजल बोर्ड (a-z Phonics & Picture Words)',
    lessonTextNe:
      'A a — Apple (स्याउ), B b — Ball (भकुण्डो), C c — Cat (बिरालो), D d — Dog (कुकुर), F f — Flag (झण्डा), Y y — Yak (चौरीगाई)।\n\nPhonics Simple Words:\nc - a - t = cat (बिरालो) · b - a - t = bat (ब्याट) · s - u - n = sun (सूर्य) · p - e - n = pen (कलम) · d - o - g = dog (कुकुर)।',
    lessonTextEn:
      'Tap every letter on the A–Z board below to hear its name, phonics sound, English word, and Nepali meaning! Then blend simple words: c-a-t = cat, d-o-g = dog, s-u-n = sun, p-e-n = pen.',
    audioScriptNe:
      'ए फर एप्पल स्याउ, बी फर बल भकुण्डो, सी फर क्याट बिरालो, डी फर डग कुकुर, एफ फर फ्ल्याग झण्डा, वाई फर याक चौरीगाई।',
    audioScriptEn:
      'A for Apple. B for Ball. C for Cat. D for Dog. E for Elephant. F for Flag. Let us blend sounds: c, a, t, cat! d, o, g, dog! s, u, n, sun!',
    explanationNe:
      'अङ्ग्रेजी पढ्न सजिलो बनाउन हरेक अक्षरको आवाज (Phonics) जोड्नुपर्छ: जस्तै c (क) + a (ए) + t (ट) = cat (बिरालो)।',
    explanationEn:
      'Phonics helps children read effortlessly by blending each letter sound together.',
    keyWords: [
      { word: 'Apple', meaningNe: 'स्याउ', meaningEn: 'A red sweet fruit', sound: '/æ/ एप्पल' },
      { word: 'Cat', meaningNe: 'बिरालो', meaningEn: 'A small pet animal', sound: 'c-a-t क्याट' },
      { word: 'Sun', meaningNe: 'सूर्य / घाम', meaningEn: 'Shines in the sky', sound: 's-u-n सन' },
      { word: 'Yak', meaningNe: 'चौरीगाई', meaningEn: 'Mountain animal of Nepal', sound: 'y-a-k याक' },
    ],
    interactiveLab: 'english_alphabet_board',
    tracingChars: ['A', 'a', 'B', 'b', 'C', 'c', 'D', 'd'],
    matchingPairs: [
      { left: 'A — Apple', right: 'स्याउ' },
      { left: 'F — Flag', right: 'झण्डा' },
      { left: 'R — Rabbit', right: 'खरायो' },
      { left: 'Y — Yak', right: 'चौरीगाई' },
    ],
    oralPrompt: {
      promptNe: 'माइक थिचेर पढ्नुहोस्: "A for Apple, B for Ball, C for Cat, D for Dog"',
      promptEn: 'Speak aloud: "A for Apple, B for Ball, C for Cat, D for Dog"',
      targetSpeech: 'A for Apple B for Ball C for Cat D for Dog',
      lang: 'en',
    },
    practicalTaskNe: 'माथिको A–Z चार्टबाट कुनै ५ वटा अक्षर थिचेर सुन्नुहोस् र सँगै बोल्नुहोस्।',
    practicalTaskEn: 'Tap 5 letters on the interactive A–Z board and repeat each word aloud.',
    homeworkNe: 'A देखि M सम्म ठूला र साना अक्षर (Aa, Bb, Cc ... Mm) कापीमा लेख्नुहोस्।',
    homeworkEn: 'Write capital and small letters Aa to Mm neatly.',
    revisionPointsNe: [
      'अङ्ग्रेजीमा २६ वटा अक्षर (A देखि Z) हुन्छन्।',
      'Phonics: c-a-t = cat, d-o-g = dog, s-u-n = sun',
    ],
    quizQuestions: [
      {
        id: 'en2_q1',
        questionNe: 'Which letter starts the word "Yak" (चौरीगाई)?',
        questionEn: 'Which letter starts the word "Yak"?',
        options: ['W', 'X', 'Y', 'Z'],
        correctIndex: 2,
        hintNe: '"Yak" बोल्दा सुरुमा "य" (Y) आवाज आउँछ।',
        hintEn: 'Listen to the first sound of Yak.',
        explanationNe: 'Great job! Y is for Yak (चौरीगाई).',
      },
      {
        id: 'en2_q2',
        questionNe: 'Blend the sounds: s + u + n = ?',
        questionEn: 'Blend the sounds: s + u + n = ?',
        options: ['cat', 'sun', 'pen', 'dog'],
        correctIndex: 1,
        hintNe: 'स + अ + न = सन (सूर्य)।',
        hintEn: 'It shines bright in the morning sky.',
        explanationNe: 'Awesome! s + u + n makes "sun" (सूर्य).',
      },
    ],
  },
  {
    id: 'cdc_g1_en_3',
    subjectId: 'english',
    gradeLevel: 1,
    chapterNumber: 3,
    officialTextbookName: 'My English Book 1',
    pageRange: 'Pages 43–64',
    titleNe: 'Unit 3 (Listening & Reading): छोटो कथा र वाक्य (Short Story & Sentences)',
    titleEn: 'Unit 3 (Listening & Reading): Short Story "Raju and His Dog" & Comprehension',
    skillTag: 'Listening',
    learningObjectivesNe: [
      'छोटो अङ्ग्रेजी कथा ध्यान दिएर सुन्न र बुझ्न।',
      'सरल वाक्य पढेर सजिला प्रश्नको उत्तर दिन।',
    ],
    learningObjectivesEn: [
      'Listen carefully to a short Grade 1 story.',
      'Read simple sentences and answer easy comprehension questions.',
    ],
    imageUrl: APP_IMAGES.englishBookCover,
    imageCaptionNe: 'छोटो अङ्ग्रेजी कथा: राजु र उसको सानो कुकुर (Raju and His Dog)',
    lessonTextNe:
      'Story: Raju and His Dog\n\nRaju has a small brown dog.\nThe dog is named Moti.\nMoti likes to run and play with a red ball.\nEvery morning, Raju gives Moti clean water and food.\nRaju loves Moti very much.\n\nनेपाली अर्थ:\nराजुसँग एउटा सानो खैरो कुकुर छ। कुकुरको नाम मोती हो। मोती रातो भकुण्डोसँग खेल्न मन पराउँछ। हरेक बिहान राजुले मोतीलाई सफा पानी र खाना दिन्छ।',
    lessonTextEn:
      'Raju has a small brown dog. The dog is named Moti. Moti likes to run and play with a red ball. Every morning, Raju gives Moti clean water and food. Raju loves Moti very much.',
    audioScriptNe:
      'कथाको अर्थ: राजुसँग सानो खैरो कुकुर छ। उसको नाम मोती हो। मोती रातो भकुण्डोसँग खेल्छ।',
    audioScriptEn:
      'Story time! Raju and His Dog. Raju has a small brown dog. The dog is named Moti. Moti likes to run and play with a red ball. Every morning, Raju gives Moti clean water and food. Raju loves Moti very much.',
    explanationNe:
      'पहिले कथा अङ्ग्रेजीमा सुन्नुहोस्, अनि नेपाली अर्थ बुझ्नुहोस्। अब कथाका स-साना प्रश्नको उत्तर दिऔँ!',
    explanationEn:
      'Listen to the short story first, read sentence by sentence, and answer easy questions.',
    keyWords: [
      { word: 'Small', meaningNe: 'सानो', meaningEn: 'Little in size', sound: 'स्मल' },
      { word: 'Brown', meaningNe: 'खैरो रङ', meaningEn: 'A color', sound: 'ब्राउन' },
      { word: 'Red ball', meaningNe: 'रातो भकुण्डो', meaningEn: 'A toy to play with', sound: 'रेड बल' },
      { word: 'Clean water', meaningNe: 'सफा पानी', meaningEn: 'Fresh drinking water', sound: 'क्लिन वाटर' },
    ],
    interactiveLab: 'english_phonics',
    tracingChars: ['d', 'o', 'g', 'b', 'a', 'l'],
    matchingPairs: [
      { left: 'Dog’s name', right: 'Moti' },
      { left: 'Ball color', right: 'Red' },
      { left: 'Dog’s color', right: 'Brown' },
      { left: 'Raju gives Moti', right: 'Clean water & food' },
    ],
    oralPrompt: {
      promptNe: 'माइक थिचेर पढ्नुहोस्: "Raju has a small brown dog. The dog is named Moti."',
      promptEn: 'Read aloud: "Raju has a small brown dog. The dog is named Moti."',
      targetSpeech: 'Raju has a small brown dog The dog is named Moti',
      lang: 'en',
    },
    practicalTaskNe: 'कथा सुनेर भन्नुहोस्: तपाइँलाई मन पर्ने घरपालुवा जनावर कुन हो र त्यसको रङ कस्तो छ?',
    practicalTaskEn: 'Tell your favorite pet animal and its color in one simple English sentence.',
    homeworkNe: 'कापीमा ३ वटा सरल शब्द (dog, ball, water) सफासँग ३–३ पटक सार्नुहोस्।',
    homeworkEn: 'Copy write "dog", "ball", and "water" 3 times neatly.',
    revisionPointsNe: [
      'कुकुरको नाम: Moti · भकुण्डोको रङ: Red',
      'राजुले मोतीलाई सफा पानी र खाना दिन्छ।',
    ],
    quizQuestions: [
      {
        id: 'en3_q1',
        questionNe: 'What is the name of Raju’s dog?',
        questionEn: 'What is the name of Raju’s dog?',
        options: ['Sheru', 'Moti', 'Tommy', 'Kitty'],
        correctIndex: 1,
        hintNe: 'कथाको दोस्रो लाइन पढ्नुहोस्: "The dog is named..."',
        hintEn: 'Look at the second sentence of the story.',
        explanationNe: 'Wonderful! The dog is named Moti.',
      },
      {
        id: 'en3_q2',
        questionNe: 'What color is the ball?',
        questionEn: 'What color is the ball?',
        options: ['Blue', 'Green', 'Red', 'Yellow'],
        correctIndex: 2,
        hintNe: 'मोती कुन रङको बलसँग खेल्छ?',
        hintEn: 'Moti plays with a ___ ball.',
        explanationNe: 'Correct! It is a red ball (रातो भकुण्डो).',
      },
    ],
  },
  {
    id: 'cdc_g1_en_4',
    subjectId: 'english',
    gradeLevel: 1,
    chapterNumber: 4,
    officialTextbookName: 'My English Book 1',
    pageRange: 'Pages 65–84',
    titleNe: 'Unit 4 (Writing): रेखा अभ्यास, अक्षर र सरल वाक्य लेखन',
    titleEn: 'Unit 4 (Writing): Pre-Writing Strokes, Letter Tracing & Copy Writing',
    skillTag: 'Writing',
    learningObjectivesNe: [
      'ठाडो (|), तेर्सो (—), छड्के (/), र गोलो (O) रेखा तान्ने अभ्यास गर्न।',
      'ठूला (A–Z) र साना (a–z) अक्षरहरू औँला वा माउसले कोर्न।',
      'सरल शब्द र छोटो वाक्य ("I am happy.", "This is a cat.") सार्न।',
    ],
    learningObjectivesEn: [
      'Practice pre-writing strokes (standing, sleeping, slanting, curves).',
      'Trace Capital and Small English letters neatly.',
      'Copy write simple words and short Grade 1 sentences.',
    ],
    imageUrl: APP_IMAGES.bilingualAlphabetChart,
    imageCaptionNe: 'ठूला र साना अङ्ग्रेजी अक्षर लेखन अभ्यास चार्ट',
    lessonTextNe:
      'लेख्नुअघि हात बलियो बनाउन पहिले रेखा (Strokes) कोर्ने अभ्यास गरौँ: Standing line (|), Sleeping line (—), Slanting line (/ \\), Curve (C O)।\n\nCopy Writing Sentences:\n1. This is a book.\n2. I like apples.\n3. My school is nice.',
    lessonTextEn:
      'Practice pre-writing strokes first, then trace Capital & Small letters on the touchscreen/mouse pad below, and copy write simple Grade 1 sentences.',
    audioScriptNe: 'अब हामी स्क्रिनमा औँला वा माउसले अङ्ग्रेजी रेखा र अक्षर कोर्ने अभ्यास गर्छौँ।',
    audioScriptEn:
      'Let us practice writing! Trace standing lines, sleeping lines, capital letters A, B, C, and small letters a, b, c.',
    explanationNe:
      'तलको Writing Canvas मा थोप्ला-थोप्ला माथि बिस्तारै कोर्नुहोस् र "Save Writing Practice" थिच्नुहोस् — तपाइँले स्टार पाउनुहुनेछ!',
    explanationEn:
      'Trace slowly over the dotted guides on the interactive writing pad and save your practice to earn stars!',
    keyWords: [
      { word: 'Standing Line', meaningNe: 'ठाडो रेखा (|)', meaningEn: 'Straight line top to bottom' },
      { word: 'Sleeping Line', meaningNe: 'तेर्सो रेखा (—)', meaningEn: 'Flat line left to right' },
      { word: 'This is a book.', meaningNe: 'यो एउटा किताब हो।', meaningEn: 'Simple copy sentence' },
      { word: 'I like apples.', meaningNe: 'मलाई स्याउ मन पर्छ।', meaningEn: 'Simple copy sentence' },
    ],
    interactiveLab: 'english_tracing',
    tracingChars: ['|', '—', '/', 'O', 'A', 'a', 'B', 'b', 'C', 'c', 'M', 'm', 'S', 's'],
    matchingPairs: [
      { left: 'Capital A', right: 'Small a' },
      { left: 'Capital B', right: 'Small b' },
      { left: 'Capital M', right: 'Small m' },
      { left: 'Capital S', right: 'Small s' },
    ],
    oralPrompt: {
      promptNe: 'माइक थिचेर पढ्नुहोस्: "This is a book. I like apples."',
      promptEn: 'Say aloud: "This is a book. I like apples."',
      targetSpeech: 'This is a book I like apples',
      lang: 'en',
    },
    practicalTaskNe: 'Writing Pad मा कम्तीमा ३ वटा अक्षर (A, a, B) कोरेर Save थिच्नुहोस्।',
    practicalTaskEn: 'Trace at least 3 characters (A, a, B) on the interactive canvas and save.',
    homeworkNe: 'कापीमा "This is a book." र "I like apples." ३–३ पटक सफासँग सार्नुहोस्।',
    homeworkEn: 'Copy write "This is a book." and "I like apples." three times each.',
    revisionPointsNe: [
      'ठूलो अक्षर (Capital): A B C D · सानो अक्षर (Small): a b c d',
      'वाक्यको सुरुमा Capital letter र अन्त्यमा Full stop (.) हुन्छ।',
    ],
    quizQuestions: [
      {
        id: 'en4_q1',
        questionNe: 'Which is the matching small letter for "B"?',
        questionEn: 'Which is the matching small letter for "B"?',
        options: ['d', 'b', 'p', 'q'],
        correctIndex: 1,
        hintNe: 'b को पेट दायाँतिर फर्केको हुन्छ।',
        hintEn: 'Small b has its belly pointing right.',
        explanationNe: 'Well done! Capital B matches small b.',
      },
    ],
  },

  // =========================================================================
  // 3. गणित — मेरो गणित कक्षा १ (Official Nepal CDC Textbook)
  // =========================================================================
  {
    id: 'cdc_g1_math_1',
    subjectId: 'math',
    gradeLevel: 1,
    chapterNumber: 1,
    officialTextbookName: 'मेरो गणित कक्षा १',
    pageRange: 'पेज १–२४',
    titleNe: 'पाठ १: गन्ती, अङ्क पहिचान, लेखन र तुलना (Counting, Writing & Comparison)',
    titleEn: 'Lesson 1: Counting (1–100), Number Writing & Comparison (>, <, =)',
    skillTag: 'Core',
    learningObjectivesNe: [
      'चित्र र वस्तु गनेर १ देखि १०० (१–१००) सम्म गन्ती गर्न।',
      'अङ्क चिन्न र ० देखि ९ सम्म सफा लेख्न।',
      'ठूलो (>), सानो (<), र बराबर (=) सङ्ख्या छुट्याउन।',
    ],
    learningObjectivesEn: [
      'Count real objects from 1 to 100 in Nepali and English.',
      'Recognize and trace numerals 0–9 and ०–९.',
      'Compare two numbers using greater (>), smaller (<), and equal (=).',
    ],
    imageUrl: APP_IMAGES.nepalMathScene,
    imageCaptionNe: 'स्याउ, ब्लक, घडी र सिक्काबाट गन्ती र गणित सिकाइ',
    lessonTextNe:
      'वस्तु गनेर सङ्ख्या सिकौँ: १ (एक / One), २ (दुई / Two), ३ (तीन / Three), ४ (चार / Four), ५ (पाँच / Five), ६ (छ / Six), ७ (सात / Seven), ८ (आठ / Eight), ९ (नौ / Nine), १० (दस / Ten)।\n\nतुलना (Comparison): ५ स्याउ > ३ स्याउ (५ ठूलो हो), २ चरा < ४ चरा (२ सानो हो), ३ फूल = ३ फूल (बराबर हो)।',
    lessonTextEn:
      'Count objects one by one: 1 (१), 2 (२), 3 (३), 4 (४), 5 (५) up to 100. Compare groups: 5 > 3 (greater), 2 < 4 (smaller), 3 = 3 (equal).',
    audioScriptNe:
      'गणित गन्ती सिकौँ। एक, दुई, तीन, चार, पाँच, छ, सात, आठ, नौ, दस। पाँच तीनभन्दा ठूलो हुन्छ।',
    audioScriptEn:
      'Let us count together! One, two, three, four, five, six, seven, eight, nine, ten. Five is greater than three.',
    explanationNe:
      'औँला वा स्याउ गन्दै सङ्ख्या चिन्न धेरै सजिलो हुन्छ। तलको तुलना खेल र अङ्क लेखन अभ्यास गरौँ।',
    explanationEn:
      'Counting real objects like apples and blocks makes numbers fun and clear!',
    keyWords: [
      { word: '१–१० (1–10)', meaningNe: 'एक देखि दस सम्म', meaningEn: 'One to Ten' },
      { word: 'ठूलो (>)', meaningNe: 'बढी भएको सङ्ख्या', meaningEn: 'Greater than' },
      { word: 'सानो (<)', meaningNe: 'कम भएको सङ्ख्या', meaningEn: 'Smaller than' },
      { word: 'बराबर (=)', meaningNe: 'दुवैतिर उति नै', meaningEn: 'Equal to' },
    ],
    interactiveLab: 'math_compare',
    tracingChars: ['०', '१', '२', '३', '४', '५', '1', '2', '3', '4', '5'],
    matchingPairs: [
      { left: '३ (तीन)', right: '🍎🍎🍎' },
      { left: '५ (पाँच)', right: '⭐⭐⭐⭐⭐' },
      { left: '७ > ४', right: '७ ठूलो हो' },
      { left: '२ = २', right: 'दुवै बराबर छन्' },
    ],
    oralPrompt: {
      promptNe: 'माइक थिचेर १ देखि १० सम्म गन्ती भन्नुहोस्: "एक दुई तीन चार पाँच छ सात आठ नौ दस"',
      promptEn: 'Count 1 to 10 aloud: "One two three four five six seven eight nine ten"',
      targetSpeech: 'एक दुई तीन चार पाँच छ सात आठ नौ दस',
      lang: 'ne',
    },
    practicalTaskNe: 'आफ्नो झोलामा भएका कापी र पेन्सिल गनेर कुन धेरै छ बताउनुहोस्।',
    practicalTaskEn: 'Count the books and pencils in your bag and say which group has more.',
    homeworkNe: 'कापीमा १ देखि २० सम्म नेपाली (१–२०) र अङ्ग्रेजी (1–20) अङ्क लेख्नुहोस्।',
    homeworkEn: 'Write numbers 1 to 20 in both Nepali and English digits.',
    revisionPointsNe: [
      '१, २, ३, ४, ५, ६, ७, ८, ९, १० — वस्तु गनेर सङ्ख्या लेखिन्छ।',
      'ठूलो सङ्ख्यातिर खुला मुख (>) फर्किन्छ।',
    ],
    quizQuestions: [
      {
        id: 'm1_q1',
        questionNe: '८ र ५ मध्ये कुन सङ्ख्या ठूलो हो?',
        questionEn: 'Which number is greater: 8 or 5?',
        options: ['५ (5)', '८ (8)', 'दुवै बराबर', '० (0)'],
        correctIndex: 1,
        hintNe: '८ वटा स्याउ ५ वटा स्याउभन्दा धेरै हुन्छन्।',
        hintEn: '8 apples are more than 5 apples.',
        explanationNe: 'स्याबास! ८ ठूलो सङ्ख्या हो (८ > ५)।',
      },
      {
        id: 'm1_q2',
        questionNe: '६ पछि कुन सङ्ख्या आउँछ?',
        questionEn: 'Which number comes right after 6?',
        options: ['५ (5)', '७ (7)', '८ (8)', '४ (4)'],
        correctIndex: 1,
        hintNe: 'गन्ती गर्नुहोस्: ४, ५, ६, ...?',
        hintEn: 'Count: 4, 5, 6, ...?',
        explanationNe: 'धेरै राम्रो! ६ पछि ७ आउँछ।',
      },
    ],
  },
  {
    id: 'cdc_g1_math_2',
    subjectId: 'math',
    gradeLevel: 1,
    chapterNumber: 2,
    officialTextbookName: 'मेरो गणित कक्षा १',
    pageRange: 'पेज २५–५४',
    titleNe: 'पाठ २: जोड (+) र घटाउ (−) अभ्यास (Addition & Subtraction with Objects)',
    titleEn: 'Lesson 2: Visual Addition (+) & Subtraction (−) Step by Step',
    skillTag: 'Core',
    learningObjectivesNe: [
      'चित्र र वस्तु जोडेर सँगै गन्न (Addition up to 20)।',
      'वस्तुबाट झिकेर बाँकी गन्न (Subtraction up to 20)।',
      'दैनिक जीवनका सजिला जोड र घटाउ समस्या हल गर्न।',
    ],
    learningObjectivesEn: [
      'Add two groups of objects visually up to 20.',
      'Subtract by taking away objects and counting what remains.',
      'Solve everyday Grade 1 word problems.',
    ],
    imageUrl: APP_IMAGES.nepalMathScene,
    imageCaptionNe: 'स्याउ र ब्लक जोडेर र घटाएर सजिलो गणित सिकाइ',
    lessonTextNe:
      'जोड (+): सँगै मिसाउनुलाई जोड भनिन्छ।\nउदाहरण: ३ वटा स्याउ + २ वटा स्याउ = ५ वटा स्याउ (3 + 2 = 5)।\n\nघटाउ (−): झिक्नु वा कम गर्नुलाई घटाउ भनिन्छ।\nउदाहरण: ६ वटा तारा − २ वटा तारा = ४ वटा तारा (6 − 2 = 4)।',
    lessonTextEn:
      'Addition (+) means putting together: 3 apples + 2 apples = 5 apples. Subtraction (−) means taking away: 6 stars − 2 stars = 4 stars.',
    audioScriptNe:
      'जोड र घटाउ सिकौँ। ३ वटा स्याउमा २ वटा स्याउ थप्दा जम्मा ५ वटा स्याउ हुन्छन्। ६ वटा ताराबाट २ वटा तारा झिक्दा ४ वटा तारा बाँकी रहन्छन्।',
    audioScriptEn:
      'Addition means putting together! 3 plus 2 equals 5. Subtraction means taking away! 6 minus 2 equals 4.',
    explanationNe:
      'तलको अन्तरक्रियात्मक जोड-घटाउ बोर्डमा स्याउ थप्दै र घटाउँदै प्रत्यक्ष गनेर हेर्नुहोस्!',
    explanationEn:
      'Use the visual apple counter below to add and take away step by step.',
    keyWords: [
      { word: 'जोड (+)', meaningNe: 'थप्नु / सँगै गन्नु', meaningEn: 'Addition (Plus)' },
      { word: 'घटाउ (−)', meaningNe: 'झिक्नु / बाँकी गन्नु', meaningEn: 'Subtraction (Minus)' },
      { word: 'जम्मा (=)', meaningNe: 'कुल सङ्ख्या', meaningEn: 'Total / Equals' },
    ],
    interactiveLab: 'math_counting_ops',
    tracingChars: ['+', '-', '=', '5', '8'],
    matchingPairs: [
      { left: '३ + २', right: '५ (5)' },
      { left: '४ + ४', right: '८ (8)' },
      { left: '७ − ३', right: '४ (4)' },
      { left: '९ − ५', right: '४ (4)' },
    ],
    oralPrompt: {
      promptNe: 'माइक थिचेर भन्नुहोस्: "तीन जोड दुई बराबर पाँच। छ घटाउ दुई बराबर चार।"',
      promptEn: 'Say aloud: "Three plus two equals five. Six minus two equals four."',
      targetSpeech: 'तीन जोड दुई बराबर पाँच',
      lang: 'ne',
    },
    practicalTaskNe: 'आफ्नो हातका ५ औँलामा अर्को हातका ३ औँला जोडेर जम्मा कति हुन्छ गन्नुहोस्।',
    practicalTaskEn: 'Hold up 5 fingers and 3 fingers and count them all together.',
    homeworkNe: 'कापीमा ५ वटा जोड (जस्तै: 4+3, 5+2) र ५ वटा घटाउ (जस्तै: 8-3, 7-2) चित्र कोरेर हल गर्नुहोस्।',
    homeworkEn: 'Draw dots to solve 5 addition and 5 subtraction problems in your notebook.',
    revisionPointsNe: [
      'जोड (+) गर्दा सङ्ख्या बढ्छ।',
      'घटाउ (−) गर्दा सङ्ख्या घट्छ।',
      'कुनै सङ्ख्यामा ० जोड्दा वा घटाउँदा त्यही सङ्ख्या रहन्छ।',
    ],
    quizQuestions: [
      {
        id: 'm2_q1',
        questionNe: 'रीतासँग ४ वटा सुन्तला छन्। आमाले अरू ३ वटा दिनुभयो। अब जम्मा कति सुन्तला भए?',
        questionEn: 'Rita has 4 oranges. Mother gives 3 more. How many oranges in total?',
        options: ['६ (6)', '७ (7)', '८ (8)', '५ (5)'],
        correctIndex: 1,
        hintNe: '४ पछि ३ वटा गन्नुहोस्: ५, ६, ७।',
        hintEn: 'Count 3 forward from 4: 5, 6, 7.',
        explanationNe: 'एकदम सही! ४ + ३ = ७ वटा सुन्तला।',
      },
      {
        id: 'm2_q2',
        questionNe: 'रूखमा ९ वटा चरा थिए। ४ वटा उडेर गए। अब कति चरा बाँकी रहे?',
        questionEn: 'There were 9 birds on a tree. 4 flew away. How many birds are left?',
        options: ['५ (5)', '४ (4)', '६ (6)', '३ (3)'],
        correctIndex: 0,
        hintNe: '९ वटाबाट ४ वटा घटाउनुहोस् (9 − 4)।',
        hintEn: 'Take away 4 from 9.',
        explanationNe: 'स्याबास! ९ − ४ = ५ चरा बाँकी रहे।',
      },
    ],
  },
  {
    id: 'cdc_g1_math_3',
    subjectId: 'math',
    gradeLevel: 1,
    chapterNumber: 3,
    officialTextbookName: 'मेरो गणित कक्षा १',
    pageRange: 'पेज ५५–७४',
    titleNe: 'पाठ ३: आकार (Shapes), ढाँचा (Patterns), नाप र समय (Measurement & Time)',
    titleEn: 'Lesson 3: Shapes, Patterns, Measurement & Telling Time',
    skillTag: 'Core',
    learningObjectivesNe: [
      'गोलाकार (Circle), त्रिभुज (Triangle), वर्ग (Square), र आयत (Rectangle) चिन्न।',
      'रङ र आकारको ढाँचा (Pattern) पूरा गर्न।',
      'लामो/छोटो, गह्रौँ/हलुका चिन्न र घडीमा समय (O’clock) पढ्न।',
    ],
    learningObjectivesEn: [
      'Identify Circle, Triangle, Square, and Rectangle in real objects.',
      'Continue simple color and shape patterns.',
      'Compare Long/Short, Heavy/Light, and read hours on an analog clock.',
    ],
    imageUrl: APP_IMAGES.nepalMathScene,
    imageCaptionNe: 'ज्यामितीय आकार, ढाँचा र घडीको समय पहिचान',
    lessonTextNe:
      'आकारहरू (Shapes):\n• गोलाकार (Circle) — सिक्का, घडी, रोटी (० कुना)\n• त्रिभुज (Triangle) — नेपालको झण्डाको आकार, समोसा (३ भुजा)\n• वर्ग (Square) — चारै भुजा बराबर भएको कोठा (४ बराबर भुजा)\n• आयत (Rectangle) — किताब, ढोका, कालोपाटी (४ भुजा)\n\nसमय (Time): सानो सुई घण्टातिर र ठूलो सुई १२ मा हुँदा ठ्याक्कै घण्टा बज्छ (जस्तै: १०:०० बजे स्कुल जाने समय)।',
    lessonTextEn:
      'Shapes around us: Circle (roti, coin), Triangle (Nepal flag!), Square (chess box), Rectangle (book, door). Clock: Short hand shows hour, long hand on 12 means O’clock.',
    audioScriptNe:
      'आकार सिकौँ। रोटी र सिक्का गोलाकार हुन्छन्। नेपालको झण्डामा दुईवटा त्रिभुज छन्। किताब आयत आकारको हुन्छ। घडीको सानो सुई १० मा र ठूलो सुई १२ मा हुँदा दस बज्छ।',
    audioScriptEn:
      'Circle is round like a coin. Triangle has 3 sides like Nepal’s flag. Square has 4 equal sides. Rectangle looks like your textbook.',
    explanationNe:
      'हाम्रो घर र कक्षाकोठाका सामानमै सबै आकार लुकेका हुन्छन्। तलको आकार र घडी खेल चलाएर समय हेर्न सिकौँ।',
    explanationEn:
      'Explore shapes, complete patterns, and move the interactive clock hour hand below!',
    keyWords: [
      { word: 'गोलाकार (Circle)', meaningNe: 'गोलो आकार', meaningEn: 'Round shape, 0 corners' },
      { word: 'त्रिभुज (Triangle)', meaningNe: '३ कुना र ३ भुजा भएको', meaningEn: '3 sides & 3 corners' },
      { word: 'वर्ग (Square)', meaningNe: '४ बराबर भुजा भएको', meaningEn: '4 equal sides' },
      { word: 'आयत (Rectangle)', meaningNe: 'किताब जस्तो लामो ४ भुजा', meaningEn: '4 sides, opposite equal' },
    ],
    interactiveLab: 'math_shapes_patterns',
    tracingChars: ['O', '△', '□'],
    matchingPairs: [
      { left: 'सिक्का / रोटी', right: 'गोलाकार (Circle)' },
      { left: 'नेपालको झण्डा', right: 'त्रिभुज (Triangle)' },
      { left: 'किताब / ढोका', right: 'आयत (Rectangle)' },
      { left: 'लामो ↔ छोटो', right: 'नाप (Measurement)' },
    ],
    oralPrompt: {
      promptNe: 'माइक थिचेर भन्नुहोस्: "त्रिभुजका तीन भुजा हुन्छन्। बिहान दस बजे विद्यालय लाग्छ।"',
      promptEn: 'Say aloud: "A triangle has three sides. School starts at ten o’clock."',
      targetSpeech: 'त्रिभुजका तीन भुजा हुन्छन्',
      lang: 'ne',
    },
    practicalTaskNe: 'आफ्नो कोठामा एउटा गोलाकार र एउटा आयत आकारको वस्तु देखाउनुहोस्।',
    practicalTaskEn: 'Point to one Circle object and one Rectangle object in your room.',
    homeworkNe: 'कापीमा गोलाकार, त्रिभुज, वर्ग र आयतको चित्र बनाएर रङ भर्नुहोस्।',
    homeworkEn: 'Draw and color a Circle, Triangle, Square, and Rectangle in your notebook.',
    revisionPointsNe: [
      'त्रिभुज = ३ भुजा · वर्ग = ४ बराबर भुजा · गोलाकार = ० कुना',
      'बिहान १० बजे विद्यालय सुरु हुन्छ।',
    ],
    quizQuestions: [
      {
        id: 'm3_q1',
        questionNe: 'त्रिभुज (Triangle) का कति वटा भुजा (sides) हुन्छन्?',
        questionEn: 'How many sides does a Triangle have?',
        options: ['२', '३', '४', '५'],
        correctIndex: 1,
        hintNe: 'त्रि भनेको तीन हो।',
        hintEn: 'Tri means three.',
        explanationNe: 'स्याबास! त्रिभुजका ३ वटा भुजा हुन्छन्।',
      },
      {
        id: 'm3_q2',
        questionNe: 'तपाईंको पाठ्यपुस्तक (किताब) कुन आकारको हुन्छ?',
        questionEn: 'What shape is your textbook?',
        options: ['गोलाकार (Circle)', 'त्रिभुज (Triangle)', 'आयत (Rectangle)', 'तारा'],
        correctIndex: 2,
        hintNe: 'किताबका ४ भुजा हुन्छन् र आमने-सामनेका भुजा बराबर हुन्छन्।',
        hintEn: 'It has 4 sides with 2 long and 2 short sides.',
        explanationNe: 'एकदम सही! किताब आयत (Rectangle) आकारको हुन्छ।',
      },
    ],
  },
  {
    id: 'cdc_g1_math_4',
    subjectId: 'math',
    gradeLevel: 1,
    chapterNumber: 4,
    officialTextbookName: 'मेरो गणित कक्षा १',
    pageRange: 'पेज ७५–९२',
    titleNe: 'पाठ ४: नेपाली पैसा (रूपैयाँ रू) र व्यावहारिक गणित (Nepali Money & Practical Math)',
    titleEn: 'Lesson 4: Nepali Rupees (NPR / रू) & Everyday Practical Math',
    skillTag: 'Core',
    learningObjectivesNe: [
      'नेपाली सिक्का र नोटहरू (रू १, रू २, रू ५, रू १०, रू २०, रू ५०, रू १००) चिन्न।',
      'पसलमा सामान किन्दा जम्मा कति रूपैयाँ (रू) पर्छ हिसाब गर्न।',
    ],
    learningObjectivesEn: [
      'Recognize Nepali coins and banknotes (NPR 1, 2, 5, 10, 20, 50, 100).',
      'Add Nepali rupees to buy everyday school items in a practical shop.',
    ],
    imageUrl: APP_IMAGES.nepalMathScene,
    imageCaptionNe: 'नेपाली रूपैयाँ (रू) सिक्का र नोट गन्ने व्यावहारिक अभ्यास',
    lessonTextNe:
      'नेपालको पैसालाई रूपैयाँ (रू / NPR) भनिन्छ।\nसिक्का: रू १, रू २।\nनोटहरू: रू ५, रू १०, रू २०, रू ५०, रू १००।\n\nव्यावहारिक हिसाब: एउटा पेन्सिलको मूल्य रू १० र एउटा इरेजरको मूल्य रू ५ छ भने जम्मा मूल्य = रू १० + रू ५ = रू १५ हुन्छ।',
    lessonTextEn:
      'Nepal’s currency is Nepali Rupee (NPR / रू). Coins: रू 1, रू 2. Notes: रू 5, रू 10, रू 20, रू 50, रू 100. Example: Pencil (रू 10) + Eraser (रू 5) = रू 15.',
    audioScriptNe:
      'नेपालको पैसालाई रूपैयाँ भनिन्छ। रू ५ र रू १० जोड्दा रू १५ हुन्छ। तलको पसलमा नेपाली नोट थिचेर सही पैसा तिर्ने खेल खेलौँ।',
    audioScriptEn:
      'Nepal’s currency is the Nepali Rupee, NPR. Let us count रू 5, रू 10, and रू 20 notes in our practice shop!',
    explanationNe:
      'तलको "नेपाली रूपैयाँ पसल" मा पेन्सिल, कापी, वा स्याउ किन्न नोटहरू थिचेर ठीक रकम पुर्‍याउनुहोस्!',
    explanationEn:
      'Tap Nepali Rupee coins & notes in the interactive shop below to pay the exact price!',
    keyWords: [
      { word: 'रूपैयाँ (रू / NPR)', meaningNe: 'नेपालको मुद्रा', meaningEn: 'Nepali Rupee currency' },
      { word: 'रू ५ + रू ५ = रू १०', meaningNe: 'दुईवटा पाँचको नोट = दस रूपैयाँ', meaningEn: 'Two 5-rupee notes make 10' },
      { word: 'रू १० + रू १० = रू २०', meaningNe: 'दुईवटा दसको नोट = बीस रूपैयाँ', meaningEn: 'Two 10-rupee notes make 20' },
    ],
    interactiveLab: 'math_nepal_money',
    tracingChars: ['रू', '५', '१०', '२०'],
    matchingPairs: [
      { left: 'रू ५ + रू ५', right: 'रू १०' },
      { left: 'रू १० + रू ५', right: 'रू १५' },
      { left: 'रू १० + रू १०', right: 'रू २०' },
      { left: 'नेपालको मुद्रा', right: 'रूपैयाँ (NPR)' },
    ],
    oralPrompt: {
      promptNe: 'माइक थिचेर भन्नुहोस्: "दस रूपैयाँ र पाँच रूपैयाँ जोड्दा पन्ध्र रूपैयाँ हुन्छ।"',
      promptEn: 'Say aloud: "Ten rupees plus five rupees equals fifteen rupees."',
      targetSpeech: 'दस रूपैयाँ र पाँच रूपैयाँ जोड्दा पन्ध्र रूपैयाँ हुन्छ',
      lang: 'ne',
    },
    practicalTaskNe: 'तलको नेपाली पसल गतिविधिमा कापी (रू २५) किन्न रू २० र रू ५ को नोट छान्नुहोस्।',
    practicalTaskEn: 'In the Nepal Rupee Shop below, combine notes to pay रू 25 for a notebook.',
    homeworkNe: 'रू १० मा किन्न सकिने २ वटा स्कुलका सामानको नाम कापीमा लेख्नुहोस्।',
    homeworkEn: 'Write 2 school items you can buy with रू 10.',
    revisionPointsNe: [
      'नेपालको मुद्रा: नेपाली रूपैयाँ (रू / NPR)',
      'रू ५ + रू ५ = रू १० · रू १० + रू १० = रू २०',
    ],
    quizQuestions: [
      {
        id: 'm4_q1',
        questionNe: 'एउटा पेन्सिलको रू १० र एउटा कटरको रू ५ पर्छ। जम्मा कति रूपैयाँ पर्छ?',
        questionEn: 'A pencil costs NPR 10 and a sharpener costs NPR 5. What is the total cost?',
        options: ['रू १२', 'रू १५', 'रू २०', 'रू ५'],
        correctIndex: 1,
        hintNe: '१० मा ५ जोड्नुहोस्।',
        hintEn: 'Add 10 + 5.',
        explanationNe: 'स्याबास! रू १० + रू ५ = रू १५ पर्छ।',
      },
    ],
  },

  // =========================================================================
  // 4. हाम्रो सेरोफेरो — हाम्रो सेरोफेरो कक्षा १ (Official Nepal CDC Textbook)
  // =========================================================================
  {
    id: 'cdc_g1_hs_1',
    subjectId: 'serofero',
    gradeLevel: 1,
    chapterNumber: 1,
    officialTextbookName: 'हाम्रो सेरोफेरो कक्षा १',
    pageRange: 'पेज १–२२',
    titleNe: 'पाठ १: म, मेरो परिवार, विद्यालय र समुदाय (Myself, Family, School & Community)',
    titleEn: 'Lesson 1: Myself, My Family, My School & My Community',
    skillTag: 'Core',
    learningObjectivesNe: [
      'आफ्नो परिचय, परिवारका सदस्य र उनीहरूप्रति आदर गर्न सिक्न।',
      'विद्यालय र समुदायका सहयोगी व्यक्तिहरू (शिक्षक, किसान, डाक्टर) चिन्न।',
    ],
    learningObjectivesEn: [
      'Introduce oneself and respect family members (Aama, Buba, Hajurba, Hajurama).',
      'Recognize our school and helpful community workers in Nepal.',
    ],
    imageUrl: APP_IMAGES.nepalSeroferoCover,
    imageCaptionNe: 'मेरो परिवार, विद्यालय र नेपालको सुन्दर गाउँ/समुदाय',
    lessonTextNe:
      'म र मेरो परिवार:\nमेरो घरमा आमा, बुबा, हजुरबुबा, हजुरआमा र भाइबहिनी बस्नुहुन्छ। हामी सबै एकअर्कालाई माया र सम्मान गर्छौँ। ठूलालाई नमस्ते गर्छौँ।\n\nमेरो विद्यालय र समुदाय:\nहामी विद्यालयमा पढ्न, लेख्न र राम्रा बानी सिक्न जान्छौँ। हाम्रो समुदायमा किसानले अन्न फलाउनुहुन्छ, शिक्षकले पढाउनुहुन्छ, र डाक्टरले बिरामीको उपचार गर्नुहुन्छ।',
    lessonTextEn:
      'In my family live my mother (Aama), father (Buba), grandparents, and siblings. We love and respect elders by saying Namaste. In our community, teachers teach us, farmers grow crops, and doctors keep us healthy.',
    audioScriptNe:
      'नमस्ते! आज हामी हाम्रो सेरोफेरो कक्षा १ बाट म, मेरो परिवार, मेरो विद्यालय र समुदाय सिक्छौँ। हामी घरमा आमाबुबा र हजुरबुबा-हजुरआमालाई आदर गर्छौँ। समुदायमा किसान, शिक्षक र डाक्टरले हामीलाई सहयोग गर्नुहुन्छ।',
    audioScriptEn:
      'Today we learn about Myself, My Family, My School, and Our Community in Nepal.',
    explanationNe:
      'हामी सबै मिलेर घर, विद्यालय र छिमेकलाई सफा र खुसी राख्नुपर्छ।',
    explanationEn:
      'Families, schools, and neighbors work together to make a happy community.',
    keyWords: [
      { word: 'परिवार', meaningNe: 'आमाबुबा, हजुरबुबा-हजुरआमा र छोराछोरी', meaningEn: 'Family' },
      { word: 'विद्यालय', meaningNe: 'हामी पढ्ने स्कुल', meaningEn: 'School' },
      { word: 'किसान', meaningNe: 'खेतीपाती गरेर अन्न फलाउने', meaningEn: 'Farmer' },
      { word: 'नमस्ते', meaningNe: 'ठूलालाई गर्ने नेपाली अभिवादन', meaningEn: 'Namaste (Respectful greeting)' },
    ],
    interactiveLab: 'serofero_explorer',
    matchingPairs: [
      { left: 'शिक्षक (Teacher)', right: 'विद्यालयमा पढाउनुहुन्छ' },
      { left: 'किसान (Farmer)', right: 'खेतमा अन्न फलाउनुहुन्छ' },
      { left: 'डाक्टर (Doctor)', right: 'बिरामीको उपचार गर्नुहुन्छ' },
      { left: 'ठूलालाई अभिवादन', right: 'नमस्ते भन्छौँ' },
    ],
    oralPrompt: {
      promptNe: 'माइक थिचेर भन्नुहोस्: "म मेरो परिवार र विद्यालयलाई धेरै माया गर्छु।"',
      promptEn: 'Say aloud: "Ma mero pariwar ra vidyalayalai dherai maya garchhu."',
      targetSpeech: 'म मेरो परिवार र विद्यालयलाई धेरै माया गर्छु',
      lang: 'ne',
    },
    practicalTaskNe: 'आफ्नो परिवारका सदस्यहरूको नाम गन्नुहोस् र घरमा सानो काममा सघाउनुहोस्।',
    practicalTaskEn: 'Count how many people live in your family and help with one small task at home.',
    homeworkNe: 'आफ्ना परिवारका ३ जना सदस्यको नाम र आफ्नो विद्यालयको नाम कापीमा लेख्नुहोस्।',
    homeworkEn: 'Write the names of 3 family members and your school name.',
    revisionPointsNe: [
      'ठूलालाई नमस्ते र आदर गर्नुपर्छ।',
      'किसान, शिक्षक, डाक्टर हाम्रा समुदायका सहयोगी हुन्।',
    ],
    quizQuestions: [
      {
        id: 'hs1_q1',
        questionNe: 'हाम्रो लागि खेतमा अन्न र तरकारी कसले फलाउनुहुन्छ?',
        questionEn: 'Who grows food crops and vegetables for us?',
        options: ['किसान (Farmer)', 'पाइलट', 'चालक', 'हुलाकी'],
        correctIndex: 0,
        hintNe: 'खेतबारीमा काम गर्ने व्यक्तिलाई के भनिन्छ?',
        hintEn: 'Think of the person who works in the fields.',
        explanationNe: 'एकदम सही! किसानले खेतमा अन्न र तरकारी फलाउनुहुन्छ।',
      },
    ],
  },
  {
    id: 'cdc_g1_hs_2',
    subjectId: 'serofero',
    gradeLevel: 1,
    chapterNumber: 2,
    officialTextbookName: 'हाम्रो सेरोफेरो कक्षा १',
    pageRange: 'पेज २३–४८',
    titleNe: 'पाठ २: हाम्रो शरीर, खाना, सरसफाइ, स्वास्थ्य, सुरक्षा र राम्रा बानी',
    titleEn: 'Lesson 2: Our Body, Healthy Food, Cleanliness, Safety & Good Habits',
    skillTag: 'Core',
    learningObjectivesNe: [
      'शरीरका अङ्गहरू (आँखा, कान, नाक, मुख, हात, खुट्टा) र तिनका काम चिन्न।',
      'पोषिलो नेपाली खाना (दाल, भात, हरियो साग, फलफूल, दूध) को महत्त्व बुझ्न।',
      'सरसफाइ, साबुनपानीले हात धुने, सडक सुरक्षा र राम्रा बानी व्यवहारमा उतार्न।',
    ],
    learningObjectivesEn: [
      'Identify body parts and their functions.',
      'Choose healthy Nepal meals (Dal, Bhat, green vegetables, fruits, milk).',
      'Practice handwashing, hygiene, road safety, and good daily habits.',
    ],
    imageUrl: APP_IMAGES.nepalSeroferoCover,
    imageCaptionNe: 'स्वस्थ शरीर, पोषिलो नेपाली खाना र सफा बानी',
    lessonTextNe:
      'हाम्रो शरीर: आँखाले हेर्छौँ, कानले सुन्छौँ, नाकले सुँघ्छौँ, हातले काम गर्छौँ र खुट्टाले हिँड्छौँ।\n\nखाना र सरसफाइ: दाल, भात, हरियो सागसब्जी, फलफूल र दूधले हामीलाई बलियो बनाउँछ। खाना खानुअघि र शौचालय गएपछि साबुनपानीले मिचिमिची हात धुनुपर्छ। बिहान-बेलुका दाँत माझ्नुपर्छ।\n\nसुरक्षा र राम्रा बानी: बाटो काट्दा जेब्रा क्रसिङ प्रयोग गरौँ। आगो, चक्कु र बिजुलीको तार नछोऔँ। सधैँ सत्य बोलौँ।',
    lessonTextEn:
      'Eyes see, ears hear, nose smells, hands work, legs walk. Eat fresh Dal, Bhat, green vegetables, fruits, and milk. Wash hands with soap before eating and brush teeth twice daily. Stay safe from fire, knives, and traffic.',
    audioScriptNe:
      'हाम्रो शरीर र स्वास्थ्य। आँखाले हेर्छौँ, कानले सुन्छौँ। दाल, भात, हरियो साग र फलफूल हाम्रो स्वास्थ्यको लागि राम्रो हुन्छ। खाना खानुअघि सधैँ साबुनपानीले हात धुनुपर्छ। आगो र बिजुलीको तार कहिल्यै छुनु हुँदैन।',
    audioScriptEn:
      'Keep your body clean and healthy! Wash your hands with soap before meals, eat healthy food, and stay safe from fire and road traffic.',
    explanationNe:
      'सफा रहनु, पोषिलो खाना खानु र सुरक्षित बस्नु नै कक्षा १ का सबैभन्दा राम्रा बानी हुन्।',
    explanationEn:
      'Cleanliness, healthy food, and personal safety keep every child strong and smiling.',
    keyWords: [
      { word: 'आँखा / कान', meaningNe: 'हेर्ने र सुन्ने अङ्ग', meaningEn: 'Eyes / Ears' },
      { word: 'दाल भात साग', meaningNe: 'पोषिलो नेपाली खाना', meaningEn: 'Healthy Nepali meal' },
      { word: 'साबुनपानी', meaningNe: 'हात धुने सफा तरिका', meaningEn: 'Soap and clean water' },
      { word: 'सुरक्षा', meaningNe: 'आगो, चक्कु र गाडीबाट जोगिनु', meaningEn: 'Safety' },
    ],
    interactiveLab: 'serofero_explorer',
    matchingPairs: [
      { left: 'आँखा (Eyes)', right: 'हेर्ने काम' },
      { left: 'खाना खानुअघि', right: 'साबुनपानीले हात धुने' },
      { left: 'पोषिलो खाना', right: 'दाल, भात, हरियो साग' },
      { left: 'बाटो काट्दा', right: 'दायाँ-बायाँ हेर्ने / जेब्रा क्रसिङ' },
    ],
    oralPrompt: {
      promptNe: 'माइक थिचेर भन्नुहोस्: "म खाना खानुअघि सधैँ साबुनपानीले हात धुन्छु।"',
      promptEn: 'Say aloud: "Ma khana khanuaghi sadhai sabunpanile haat dhunchhu."',
      targetSpeech: 'म खाना खानुअघि सधैँ साबुनपानीले हात धुन्छु',
      lang: 'ne',
    },
    practicalTaskNe: 'आज साँझ खाना खानुअघि २० सेकेन्डसम्म साबुनपानीले हात धुने अभ्यास गर्नुहोस्।',
    practicalTaskEn: 'Wash your hands with soap and clean water for 20 seconds before dinner.',
    homeworkNe: 'आफ्ना ५ वटा शरीरका अङ्गको नाम र २ वटा राम्रा बानी कापीमा लेख्नुहोस्।',
    homeworkEn: 'Write 5 body parts and 2 good habits in your notebook.',
    revisionPointsNe: [
      'दिनमा २ पटक दाँत माझ्नुपर्छ र साबुनपानीले हात धुनुपर्छ।',
      'बासी र खुला राखेको खानेकुरा खानु हुँदैन।',
      'आगो, धारिलो चक्कु र बिजुलीबाट टाढा बस्नुपर्छ।',
    ],
    quizQuestions: [
      {
        id: 'hs2_q1',
        questionNe: 'खाना खानुअघि हामीले के गर्नुपर्छ?',
        questionEn: 'What should we do before eating food?',
        options: ['खेल्न जाने', 'साबुनपानीले हात धुने', 'सुत्ने', 'फोहोर छुने'],
        correctIndex: 1,
        hintNe: 'हातका कीटाणु हटाउन के गर्नुपर्छ?',
        hintEn: 'How do we remove germs from our hands?',
        explanationNe: 'स्याबास! खाना खानुअघि सधैँ साबुनपानीले हात धुनुपर्छ।',
      },
      {
        id: 'hs2_q2',
        questionNe: 'तलकामध्ये कुन वस्तु छुँदा खतरा हुन सक्छ?',
        questionEn: 'Which of these is unsafe for children to touch?',
        options: ['किताब', 'बिजुलीको तार र आगो', 'रबर बल', 'पेन्सिल'],
        correctIndex: 1,
        hintNe: 'आगो र बिजुलीले पोल्न वा करेन्ट लाग्न सक्छ।',
        hintEn: 'Think of what can burn or shock.',
        explanationNe: 'एकदम सही! बिजुलीको तार र आगो कहिल्यै छुनु हुँदैन।',
      },
    ],
  },
  {
    id: 'cdc_g1_hs_3',
    subjectId: 'serofero',
    gradeLevel: 1,
    chapterNumber: 3,
    officialTextbookName: 'हाम्रो सेरोफेरो कक्षा १',
    pageRange: 'पेज ४९–७६',
    titleNe: 'पाठ ३: बोटबिरुवा, जनावर, चराचुरुङ्गी र हाम्रो वातावरण',
    titleEn: 'Lesson 3: Plants, Animals, Birds & Our Nepal Environment',
    skillTag: 'Core',
    learningObjectivesNe: [
      'नेपालमा पाइने बोटबिरुवा (लालीगुराँस, पिपल, धान) चिन्न।',
      'घरपालुवा (गाई, बाख्रा, चौरीगाई) र जङ्गली (बाघ, हात्ती) जनावर छुट्याउन।',
      'चराचुरुङ्गी (डाँफे, भँगेरा, परेवा) र सफा वातावरणको संरक्षण गर्न सिक्न।',
    ],
    learningObjectivesEn: [
      'Recognize Nepal plants (Laliguras, Peepal, Rice).',
      'Distinguish domestic animals (Cow, Goat, Yak) from wild animals (Tiger, Elephant).',
      'Identify birds (Danphe, Sparrow, Pigeon) and care for nature.',
    ],
    imageUrl: APP_IMAGES.nepalSeroferoCover,
    imageCaptionNe: 'नेपालको प्रकृति: लालीगुराँस, डाँफे चरा, गाई र हरियो वातावरण',
    lessonTextNe:
      'बोटबिरुवा (Plants): बोटबिरुवाले हामीलाई शुद्ध हावा, फलफूल, फूल र छहारी दिन्छन्। लालीगुराँस नेपालको राष्ट्रिय फूल हो।\n\nजनावर (Animals): गाई, भैँसी, बाख्रा र चौरीगाई घरपालुवा जनावर हुन्। गाई नेपालको राष्ट्रिय जनावर हो। बाघ, भालु र हात्ती जङ्गलमा बस्ने जनावर हुन्।\n\nचराचुरुङ्गी र वातावरण: डाँफे नेपालको राष्ट्रिय चरा हो। भँगेरा, परेवा र सुगा हाम्रो वरपर देखिन्छन्। फोहोर सधैँ डस्टबिनमा फालेर वातावरण सफा राखौँ।',
    lessonTextEn:
      'Plants give us clean air, fruits, and shade. Laliguras is Nepal’s national flower. Cow is Nepal’s national animal. Danphe is Nepal’s national bird. Keep the environment clean by planting trees and using a dustbin.',
    audioScriptNe:
      'बोटबिरुवा, जनावर र चराचुरुङ्गी। लालीगुराँस नेपालको राष्ट्रिय फूल हो। गाई नेपालको राष्ट्रिय जनावर हो। डाँफे नेपालको राष्ट्रिय चरा हो। हामीले बिरुवा रोप्नुपर्छ र फोहोर डस्टबिनमा फाल्नुपर्छ।',
    audioScriptEn:
      'Laliguras is Nepal’s national flower, Cow is Nepal’s national animal, and Danphe is Nepal’s national bird. Always keep our environment green and clean.',
    explanationNe:
      'नेपाल हिमाल, पहाड र तराई मिलेर बनेको सुन्दर देश हो जहाँ थरीथरीका बोटबिरुवा, जनावर र चराचुरुङ्गी पाइन्छन्।',
    explanationEn:
      'Nepal’s Himalayas, hills, and Terai are home to rich plants, animals, and birds.',
    keyWords: [
      { word: 'लालीगुराँस', meaningNe: 'नेपालको राष्ट्रिय फूल', meaningEn: 'Rhododendron (National Flower)' },
      { word: 'गाई', meaningNe: 'नेपालको राष्ट्रिय जनावर', meaningEn: 'Cow (National Animal)' },
      { word: 'डाँफे', meaningNe: 'नेपालको राष्ट्रिय चरा', meaningEn: 'Himalayan Monal (National Bird)' },
      { word: 'वातावरण', meaningNe: 'हाम्रो वरपरको हावा, पानी र रूखबिरुवा', meaningEn: 'Environment' },
    ],
    interactiveLab: 'serofero_explorer',
    matchingPairs: [
      { left: 'राष्ट्रिय फूल', right: 'लालीगुराँस (Rhododendron)' },
      { left: 'राष्ट्रिय जनावर', right: 'गाई (Cow)' },
      { left: 'राष्ट्रिय चरा', right: 'डाँफे (Danphe)' },
      { left: 'फोहोर फाल्ने ठाउँ', right: 'डस्टबिन (Dustbin)' },
    ],
    oralPrompt: {
      promptNe: 'माइक थिचेर भन्नुहोस्: "लालीगुराँस नेपालको राष्ट्रिय फूल हो। डाँफे राष्ट्रिय चरा हो।"',
      promptEn: 'Say aloud: "Laliguras Nepalko rashtriya phool ho. Danphe rashtriya chara ho."',
      targetSpeech: 'लालीगुराँस नेपालको राष्ट्रिय फूल हो डाँफे राष्ट्रिय चरा हो',
      lang: 'ne',
    },
    practicalTaskNe: 'आफ्नो घरवरिपरि भएको कुनै एउटा बिरुवामा पानी हाल्नुहोस्।',
    practicalTaskEn: 'Water one plant or flower pot near your home today.',
    homeworkNe: '२ वटा घरपालुवा जनावर र २ वटा चराको नाम कापीमा लेख्नुहोस्।',
    homeworkEn: 'Write names of 2 domestic animals and 2 birds.',
    revisionPointsNe: [
      'राष्ट्रिय फूल: लालीगुराँस · राष्ट्रिय जनावर: गाई · राष्ट्रिय चरा: डाँफे',
      'रूखबिरुवाले शुद्ध हावा दिन्छन्।',
    ],
    quizQuestions: [
      {
        id: 'hs3_q1',
        questionNe: 'नेपालको राष्ट्रिय चरा कुन हो?',
        questionEn: 'Which is the national bird of Nepal?',
        options: ['काग', 'डाँफे (Danphe)', 'भँगेरा', 'हाँस'],
        correctIndex: 1,
        hintNe: 'रङ्गीन प्वाँख हुने हिमाली चरा कुन हो?',
        hintEn: 'The colorful Himalayan pheasant.',
        explanationNe: 'स्याबास! डाँफे नेपालको राष्ट्रिय चरा हो।',
      },
    ],
  },
  {
    id: 'cdc_g1_hs_4',
    subjectId: 'serofero',
    gradeLevel: 1,
    chapterNumber: 4,
    officialTextbookName: 'हाम्रो सेरोफेरो कक्षा १',
    pageRange: 'पेज ७७–९६',
    titleNe: 'पाठ ४: हाम्रा चाडपर्व, संस्कृति र हाम्रो देश नेपाल',
    titleEn: 'Lesson 4: Festivals, Culture & Our Country Nepal',
    skillTag: 'Core',
    learningObjectivesNe: [
      'नेपालका मुख्य चाडपर्वहरू (दशैं, तिहार, छठ, ल्होसार, ईद, माघी) चिन्न र सम्मान गर्न।',
      'नेपालको राष्ट्रिय झण्डा, सगरमाथा र लुम्बिनीबारे आधारभूत जानकारी जान्न।',
    ],
    learningObjectivesEn: [
      'Recognize and respect Nepal’s diverse festivals (Dashain, Tihar, Chhath, Lhosar, Eid, Maghi).',
      'Know Nepal’s unique triangular flag, Mount Everest (Sagarmatha), and Lumbini.',
    ],
    imageUrl: APP_IMAGES.nepalChildBanner,
    imageCaptionNe: 'हाम्रो देश नेपाल, राष्ट्रिय झण्डा, सगरमाथा र विविध चाडपर्व',
    lessonTextNe:
      'नेपालका चाडपर्व र संस्कृति:\nनेपालमा सबै जाति र धर्मका मानिस मिलेर बस्छन्। हामी दशैंमा टीका-जमरा लगाउँछौँ, तिहारमा देउसी-भैलो खेल्छौँ र झिलिमिली बत्ती बाल्छौँ। छठ, ल्होसार, ईद, माघी र क्रिसमस पनि हामी खुसीसाथ मनाउँछौँ।\n\nहाम्रो देश नेपाल:\nहाम्रो देशको नाम नेपाल हो। नेपालको झण्डा विश्वमै अनौठो दुई त्रिभुज आकारको छ जसमा सूर्य र चन्द्रमा छन्। विश्वको सबैभन्दा अग्लो हिमाल सगरमाथा नेपालमै छ। गौतम बुद्धको जन्मस्थल लुम्बिनी नेपालमै पर्छ।',
    lessonTextEn:
      'Nepal celebrates Dashain, Tihar, Chhath, Lhosar, Eid, and Maghi with harmony and joy. Nepal’s flag has two crimson triangles with sun and moon. Mount Everest (Sagarmatha) is the highest peak in the world, and Lumbini is the birthplace of Gautam Buddha.',
    audioScriptNe:
      'हाम्रा चाडपर्व र देश नेपाल। नेपालमा दशैं, तिहार, छठ, ल्होसार र ईद मिलेर मनाइन्छ। हाम्रो देश नेपालमा विश्वको सबैभन्दा अग्लो हिमाल सगरमाथा र गौतम बुद्धको जन्मस्थल लुम्बिनी छन्।',
    audioScriptEn:
      'We live in Nepal! We celebrate Dashain, Tihar, Chhath, Lhosar, and Eid together. Mount Everest and Lumbini are the pride of Nepal.',
    explanationNe:
      'सबैका चाडपर्व र संस्कृतिलाई सम्मान गर्नु नै सच्चा नेपालीको पहिचान हो।',
    explanationEn:
      'Respecting all cultures and festivals makes Nepal united and peaceful.',
    keyWords: [
      { word: 'दशैं र तिहार', meaningNe: 'टीका-जमरा र झिलिमिलीको चाड', meaningEn: 'Dashain & Tihar festivals' },
      { word: 'छठ / ल्होसार / ईद', meaningNe: 'नेपालका सुन्दर साझा चाडपर्व', meaningEn: 'Chhath / Lhosar / Eid' },
      { word: 'सगरमाथा', meaningNe: 'विश्वको सबैभन्दा अग्लो हिमाल', meaningEn: 'Mount Everest' },
      { word: 'लुम्बिनी', meaningNe: 'गौतम बुद्धको जन्मस्थल', meaningEn: 'Birthplace of Buddha' },
    ],
    interactiveLab: 'serofero_explorer',
    matchingPairs: [
      { left: 'सगरमाथा', right: 'विश्वको सबैभन्दा अग्लो हिमाल' },
      { left: 'लुम्बिनी', right: 'गौतम बुद्धको जन्मस्थल' },
      { left: 'तिहार', right: 'बत्ती र फूलको चाड' },
      { left: 'नेपालको झण्डा', right: 'दुई त्रिभुज, सूर्य र चन्द्रमा' },
    ],
    oralPrompt: {
      promptNe: 'माइक थिचेर भन्नुहोस्: "मेरो देशको नाम नेपाल हो। सगरमाथा नेपालमा छ।"',
      promptEn: 'Say aloud: "Mero deshko naam Nepal ho. Sagarmatha Nepalma chha."',
      targetSpeech: 'मेरो देशको नाम नेपाल हो सगरमाथा नेपालमा छ',
      lang: 'ne',
    },
    practicalTaskNe: 'नेपालको झण्डामा भएका सूर्य र चन्द्रमाको चित्र कापीमा बनाउनुहोस्।',
    practicalTaskEn: 'Draw the sun and moon inside Nepal’s two-triangle flag.',
    homeworkNe: 'तपाईंलाई सबैभन्दा मन पर्ने चाडपर्वको नाम र त्यतिबेला के गर्नुहुन्छ २ वाक्य लेख्नुहोस्।',
    homeworkEn: 'Write the name of your favorite festival and 2 things you do during it.',
    revisionPointsNe: [
      'चाडपर्व: दशैं, तिहार, छठ, ल्होसार, ईद, माघी',
      'विश्वको अग्लो हिमाल: सगरमाथा · बुद्धको जन्मस्थल: लुम्बिनी',
    ],
    quizQuestions: [
      {
        id: 'hs4_q1',
        questionNe: 'विश्वको सबैभन्दा अग्लो हिमाल कुन हो?',
        questionEn: 'Which is the highest mountain in the world?',
        options: ['अन्नपूर्ण', 'सगरमाथा (Mount Everest)', 'माछापुच्छ्रे', 'मनास्लु'],
        correctIndex: 1,
        hintNe: 'यो नेपालमै रहेको सबैभन्दा अग्लो हिमाल हो।',
        hintEn: 'Also called Mount Everest.',
        explanationNe: 'धेरै राम्रो! सगरमाथा विश्वको सबैभन्दा अग्लो हिमाल हो।',
      },
      {
        id: 'hs4_q2',
        questionNe: 'नेपालको राष्ट्रिय झण्डामा के-के चिह्न छन्?',
        questionEn: 'What symbols are on Nepal’s national flag?',
        options: ['चन्द्रमा र सूर्य', 'तारा र फूल', 'रूख र पहाड', 'चरा र माछा'],
        correctIndex: 0,
        hintNe: 'आकाशमा दिनमा र रातमा देखिने दुई कुरा।',
        hintEn: 'The moon and the sun.',
        explanationNe: 'स्याबास! नेपालको झण्डामा चन्द्रमा र सूर्य छन्।',
      },
    ],
  },
];

export function getCdcSubjectMeta(subjectId: CdcSubjectId): CdcSubjectMeta {
  return NEPAL_CDC_SUBJECTS.find((s) => s.id === subjectId) || NEPAL_CDC_SUBJECTS[0];
}

export function getCdcChaptersForSubject(subjectId: CdcSubjectId): CdcChapter[] {
  return NEPAL_CDC_GRADE1_CHAPTERS.filter((c) => c.subjectId === subjectId).sort(
    (a, b) => a.chapterNumber - b.chapterNumber
  );
}
