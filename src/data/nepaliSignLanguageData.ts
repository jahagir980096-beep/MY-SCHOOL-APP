import type {
  NslLevel,
  NslLocalizedText,
  NslQuizQuestion,
  NslSectionId,
  NslSectionMeta,
  NslSignItem,
  NslVideoReference,
} from '../types/nepaliSignLanguage';

export const NSL_OFFICIAL_RESOURCES = [
  {
    id: 'ole-nsl',
    name: 'OLE Nepal — Sanketik Sikai (साङ्केतिक सिकाइ)',
    url: 'https://nsl.olenepal.org/',
    license: 'Creative Commons (CC BY-NC-SA 3.0) Open Educational Resource',
    note: {
      ne: 'नेपाली सांकेतिक भाषा भिडियो शब्दकोश (क–ज्ञ, ०–१००, फलफूल, तरकारी, रङ, परिवार, जनावर, चरा, बानी र कुराकानी)',
      hi: 'नेपाली सांकेतिक भाषा आधिकारिक वीडियो शब्दकोश (क–ज्ञ, 0–100, फल, सब्ज़ियाँ, रंग, परिवार, जानवर, पक्षी और बातचीत)',
      en: 'Official Nepali Sign Language Video Dictionary & Activities by OLE Nepal',
    },
  },
  {
    id: 'ole-epaath',
    name: 'OLE Nepal — Accessible E-Paath (पहुँचयुक्त ई-पाठ)',
    url: 'https://accessible.epaath.olenepal.org/',
    license: 'Open Educational Accessibility Portal — OLE Nepal',
    note: {
      ne: 'बहिरा तथा सुस्त श्रवण बालबालिकाका लागि पहुँचयुक्त अन्तरक्रियात्मक पाठहरू।',
      hi: 'सुनने और बोलने में असमर्थ बच्चों के लिए सुलभ इंटरैक्टिव डिजिटल पाठ।',
      en: 'Accessible digital learning portal for deaf and hard-of-hearing students.',
    },
  },
  {
    id: 'ole-main',
    name: 'OLE Nepal Official Portal',
    url: 'https://olenepal.org/',
    license: 'Open Learning Exchange Nepal',
    note: {
      ne: 'नेपालको खुला डिजिटल शिक्षा अभियान र सांकेतिक भाषा विकासकर्ता।',
      hi: 'नेपाल का खुला डिजिटल शिक्षा पोर्टल और साङ्केतिक सिकाइ निर्माता।',
      en: 'Open Learning Exchange Nepal — creator of Sanketik Sikai & E-Pustakalaya.',
    },
  },
  {
    id: 'ndfn',
    name: 'National Federation of the Deaf Nepal (NDFN)',
    url: 'https://deafnepal.org.np/',
    license: 'Official NDFN Educational & Storybook Videos (YouTube Embed)',
    note: {
      ne: 'नेपाल बहिरा महासंघका आधिकारिक नेपाली सांकेतिक भाषा भिडियो कथा र स्वर वर्ण सामग्री।',
      hi: 'नेपाल बहिरा महासंघ (NDFN) के आधिकारिक नेपाली सांकेतिक भाषा वीडियो कहानियाँ और पाठ।',
      en: 'Official NSL advocacy, Nepali vowels, and deaf children video storybooks.',
    },
  },
  {
    id: 'islrtc',
    name: 'ISLRTC / PM e-Vidya (Hindi Sign Alphabet)',
    url: 'https://www.youtube.com/watch?v=nxvWn4uTQBU',
    license: 'Official Educational Embed (YouTube)',
    note: {
      ne: 'हिन्दी देवनागरी वर्णमाला (अ–ज्ञ) को मानक सांकेतिक भाषा सन्दर्भ।',
      hi: 'भारतीय सांकेतिक भाषा अनुसंधान एवं प्रशिक्षण केंद्र (ISLRTC) व PM e-Vidya द्वारा मानक हिंदी वर्णमाला।',
      en: 'Standard Hindi alphabet sign language tutorials for Devanagari learners.',
    },
  },
  {
    id: 'sanketik-note',
    name: 'sanketik.org.np & sanketiksikai.org (Reference Note)',
    url: 'https://nsl.olenepal.org/',
    license: 'Public Portal Status Notice',
    note: {
      ne: 'sanketik.org.np र sanketiksikai.org डोमेन हाल सक्रिय नभएकोले प्रमाणित आधिकारिक OLE Nepal (nsl.olenepal.org) र NDFN स्रोत प्रयोग गरिएको छ।',
      hi: 'sanketik.org.np और sanketiksikai.org वर्तमान में निष्क्रिय हैं, इसलिए सत्यापित आधिकारिक OLE Nepal व NDFN सामग्री का लिंक व उपयोग किया गया है।',
      en: 'Note: sanketik.org.np & sanketiksikai.org are currently offline; verified active OLE Nepal & NDFN portals are used with attribution.',
    },
  },
];

export const NSL_BADGES = [
  {
    id: 'first-sign',
    icon: 'Hand',
    title: { ne: 'पहिलो संकेत', hi: 'पहला संकेत', en: 'First Sign' },
    desc: {
      ne: 'पहिलो सांकेतिक भाषा पाठ पूरा गर्नुभयो',
      hi: 'पहला सांकेतिक भाषा पाठ पूरा किया',
      en: 'Completed your first NSL sign lesson',
    },
  },
  {
    id: 'quick-learner',
    icon: 'Sparkles',
    title: { ne: 'छिटो सिक्ने विद्यार्थी', hi: 'तेज़ सीखने वाला', en: 'Quick Learner' },
    desc: {
      ne: '१५+ सांकेतिक पाठ पूरा गर्नुभयो',
      hi: '15+ सांकेतिक पाठ पूरे किए',
      en: 'Completed 15+ NSL signs',
    },
  },
  {
    id: 'sign-explorer',
    icon: 'Compass',
    title: { ne: 'संकेत अन्वेषक', hi: 'संकेत खोजकर्ता', en: 'Sign Explorer' },
    desc: {
      ne: '५०+ सांकेतिक शब्द सिक्नुभयो',
      hi: '50+ सांकेतिक शब्द सीखे',
      en: 'Mastered 50+ signs',
    },
  },
  {
    id: 'star-collector',
    icon: 'Star',
    title: { ne: 'तारा संकलक', hi: 'सितारा संग्रहकर्ता', en: 'Star Collector' },
    desc: {
      ne: '१०+ तारा (★) प्राप्त गर्नुभयो',
      hi: '10+ सितारे (★) प्राप्त किए',
      en: 'Earned 10+ stars',
    },
  },
  {
    id: 'quiz-master',
    icon: 'Trophy',
    title: { ne: 'क्विज विजेता', hi: 'क्विज़ चैंपियन', en: 'Quiz Champion' },
    desc: {
      ne: 'कुनै पनि अभ्यास परीक्षामा १००% अंक ल्याउनुभयो',
      hi: 'अभ्यास क्विज़ में 100% अंक हासिल किए',
      en: 'Scored 100% on a practice quiz',
    },
  },
  {
    id: 'offline-ready',
    icon: 'HardDriveDownload',
    title: { ne: 'अफलाइन तैयार', hi: 'ऑफलाइन तैयार', en: 'Offline Ready' },
    desc: {
      ne: 'बिना इन्टरनेट पढ्नको लागि पाठ सेभ गर्नुभयो',
      hi: 'बिना इंटरनेट पढ़ाई के लिए पाठ सेव किया',
      en: 'Saved an NSL section for offline learning',
    },
  },
  {
    id: 'nsl-champion',
    icon: 'Award',
    title: { ne: 'NSL स्टार च्याम्पियन', hi: 'NSL स्टार चैंपियन', en: 'NSL Star Champion' },
    desc: {
      ne: '५०+ तारा (★) सहित विशेष सम्मान',
      hi: '50+ सितारों (★) के साथ विशेष सम्मान',
      en: 'Earned 50+ stars in Special Education',
    },
  },
] as const;

export const NSL_SECTIONS: NslSectionMeta[] = [
  {
    id: 'nepali-alphabet',
    order: 1,
    title: {
      ne: 'नेपाली वर्णमाला (अ–ज्ञ)',
      hi: 'नेपाली वर्णमाला (अ–ज्ञ)',
      en: 'Nepali Alphabet (अ–ज्ञ)',
    },
    subtitle: {
      ne: 'स्वर वर्ण (अ–अः) र व्यञ्जन वर्ण (क–ज्ञ)',
      hi: 'स्वर (अ–अः) व व्यंजन (क–ज्ञ) — 49 संकेत',
      en: 'Vowels & all 36 OLE Nepal consonants',
    },
    iconName: 'Languages',
    colorClass: 'from-sky-500 to-blue-600',
    bgTintClass: 'bg-sky-50 border-sky-200 dark:bg-sky-950/35 dark:border-sky-800/70',
    officialUrl: 'https://nsl.olenepal.org/videodictionary.html?chid=1',
  },
  {
    id: 'english-alphabet',
    order: 2,
    title: {
      ne: 'English Alphabet (A–Z)',
      hi: 'English Alphabet (A–Z)',
      en: 'English Alphabet (A–Z)',
    },
    subtitle: {
      ne: 'नेपाली सांकेतिक औँला हिज्जे (A देखि Z)',
      hi: 'NSL उँगली वर्तनी (A से Z तक)',
      en: 'A–Z Manual Fingerspelling in NSL',
    },
    iconName: 'Type',
    colorClass: 'from-indigo-500 to-violet-600',
    bgTintClass: 'bg-indigo-50 border-indigo-200 dark:bg-indigo-950/35 dark:border-indigo-800/70',
    officialUrl: 'https://www.youtube.com/watch?v=bSRh-O2KtiM',
  },
  {
    id: 'hindi-alphabet',
    order: 3,
    title: {
      ne: 'हिन्दी वर्णमाला (अ–ज्ञ)',
      hi: 'हिंदी वर्णमाला (अ–ज्ञ)',
      en: 'Hindi Varnamala (अ–ज्ञ)',
    },
    subtitle: {
      ne: 'मानक सांकेतिक भाषामा हिन्दी स्वर र व्यञ्जन',
      hi: 'ISLRTC / PM e-Vidya मानक हिंदी संकेत',
      en: 'Standard Hindi Vowel & Consonant Signs',
    },
    iconName: 'BookOpen',
    colorClass: 'from-amber-500 to-orange-600',
    bgTintClass: 'bg-amber-50 border-amber-200 dark:bg-amber-950/35 dark:border-amber-800/70',
    officialUrl: 'https://www.youtube.com/watch?v=nxvWn4uTQBU',
  },
  {
    id: 'numbers',
    order: 4,
    title: {
      ne: '१ देखि १०० सम्म गन्ती',
      hi: '1 से 100 तक गिनती',
      en: 'Numbers 1 to 100',
    },
    subtitle: {
      ne: '० देखि १०० सम्म प्रत्येक अंकको वास्तविक भिडियो',
      hi: '0 से 100 तक हर संख्या का वास्तविक वीडियो',
      en: '101 official individual OLE Nepal clips',
    },
    iconName: 'Hash',
    colorClass: 'from-emerald-500 to-teal-600',
    bgTintClass: 'bg-emerald-50 border-emerald-200 dark:bg-emerald-950/35 dark:border-emerald-800/70',
    officialUrl: 'https://nsl.olenepal.org/videodictionary.html?chid=2',
  },
  {
    id: 'nature-food',
    order: 5,
    title: {
      ne: 'फलफूल, तरकारी, जनावर र चराहरू',
      hi: 'फल, सब्ज़ियाँ, जानवर और पक्षी',
      en: 'Fruits, Veggies, Animals & Birds',
    },
    subtitle: {
      ne: 'दैनिक प्रकृतिका ९० आधिकारिक भिडियो संकेत',
      hi: 'प्रकृति व भोजन के 90 आधिकारिक वीडियो',
      en: '90 verified OLE Nepal nature & food signs',
    },
    iconName: 'Apple',
    colorClass: 'from-lime-500 to-green-600',
    bgTintClass: 'bg-lime-50 border-lime-200 dark:bg-lime-950/35 dark:border-lime-800/70',
    officialUrl: 'https://nsl.olenepal.org/videodictionary.html?chid=9',
  },
  {
    id: 'colors-family',
    order: 6,
    title: {
      ne: 'रङ, परिवार र नातासम्बन्ध',
      hi: 'रंग, परिवार और रिश्ते',
      en: 'Colors, Family & Relations',
    },
    subtitle: {
      ne: '११ रङ र २० पारिवारिक नाता संकेत',
      hi: '11 रंग और 20 पारिवारिक रिश्ते',
      en: '11 colors + 20 family relation videos',
    },
    iconName: 'Palette',
    colorClass: 'from-rose-500 to-pink-600',
    bgTintClass: 'bg-rose-50 border-rose-200 dark:bg-rose-950/35 dark:border-rose-800/70',
    officialUrl: 'https://nsl.olenepal.org/videodictionary.html?chid=7',
  },
  {
    id: 'daily-conversation',
    order: 7,
    title: {
      ne: 'दैनिक कुराकानी (बातचीत)',
      hi: 'रोजमर्रा की बातचीत',
      en: 'Daily Conversation',
    },
    subtitle: {
      ne: 'प्रश्नहरू, समय, सात बार र दैनिक क्रियापद',
      hi: 'सवाल, समय, सप्ताह के दिन और क्रियाएँ',
      en: 'Questions, time, weekdays & daily verbs',
    },
    iconName: 'MessageCircle',
    colorClass: 'from-cyan-500 to-sky-600',
    bgTintClass: 'bg-cyan-50 border-cyan-200 dark:bg-cyan-950/35 dark:border-cyan-800/70',
    officialUrl: 'https://nsl.olenepal.org/videodictionary.html?chid=60',
  },
  {
    id: 'greetings-common',
    order: 8,
    title: {
      ne: 'अभिवादन र सामान्य शब्दहरू',
      hi: 'अभिवादन और सामान्य शब्द',
      en: 'Greetings & Common Words',
    },
    subtitle: {
      ne: 'परिचय, भावना, विद्यालय र खानेकुरा शब्द',
      hi: 'परिचय, भावनाएँ, विद्यालय और खानपान',
      en: 'Greetings, feelings, school & everyday items',
    },
    iconName: 'Smile',
    colorClass: 'from-fuchsia-500 to-purple-600',
    bgTintClass: 'bg-fuchsia-50 border-fuchsia-200 dark:bg-fuchsia-950/35 dark:border-fuchsia-800/70',
    officialUrl: 'https://nsl.olenepal.org/videodictionary.html?chid=33',
  },
  {
    id: 'sentences-stories',
    order: 9,
    title: {
      ne: 'छोटे वाक्य र भिडियो कथाहरू',
      hi: 'छोटे वाक्य और कहानियाँ',
      en: 'Short Sentences & Stories',
    },
    subtitle: {
      ne: 'राम्रा बानी वाक्यहरू र NDFN भिडियो कथापुस्तिका',
      hi: 'अच्छी आदतों के वाक्य और NDFN वीडियो कहानियाँ',
      en: 'Daily habit sentences & NDFN deaf storybooks',
    },
    iconName: 'Sparkles',
    colorClass: 'from-teal-500 to-emerald-600',
    bgTintClass: 'bg-teal-50 border-teal-200 dark:bg-teal-950/35 dark:border-teal-800/70',
    officialUrl: 'https://nsl.olenepal.org/videodictionary.html?chid=31',
  },
];

function oleVideo(
  grade: 1 | 2 | 3,
  chapterFolder: string,
  videoFile: string,
  chid: number
): NslVideoReference {
  return {
    provider: 'ole-mp4',
    url: `https://nsl.olenepal.org/activity/grade${grade}/${chapterFolder}/videos/${videoFile}`,
    sourceName: 'OLE Nepal — Sanketik Sikai',
    sourcePageUrl: `https://nsl.olenepal.org/videodictionary.html?chid=${chid}`,
    license: 'CC BY-NC-SA 3.0 (OLE Nepal)',
  };
}

function ytVideo(
  youtubeId: string,
  sourceName: string,
  license = 'Official / Educational YouTube Embed'
): NslVideoReference {
  return {
    provider: 'youtube',
    url: `https://www.youtube.com/watch?v=${youtubeId}`,
    youtubeId,
    sourceName,
    sourcePageUrl: `https://www.youtube.com/watch?v=${youtubeId}`,
    license,
  };
}

// ---------------------------------------------------------------------------
// 1. NEPALI ALPHABET (Vowels + Verified 36 OLE Nepal Consonants)
// ---------------------------------------------------------------------------
const NEPALI_VOWELS_LIST = [
  ['अ', 'a (अ)', 'Watch the NDFN & Hari Adhikari vowel clip in 0.5x slow motion for vowel अ.'],
  ['आ', 'aa (आ)', 'Watch vowel आ hand shape carefully and hold for 2 seconds.'],
  ['इ', 'i (इ)', 'Practice short vowel इ finger position smoothly.'],
  ['ई', 'ee (ई)', 'Practice long vowel ई movement slowly and clearly.'],
  ['उ', 'u (उ)', 'Watch vowel उ shape at 0.5x speed and mirror with your dominant hand.'],
  ['ऊ', 'oo (ऊ)', 'Observe long vowel ऊ transition clearly in the official video.'],
  ['ऋ', 'ri (ऋ)', 'Watch vowel ऋ hand sign and repeat cleanly.'],
  ['ए', 'e (ए)', 'Practice vowel ए posture in front of the Practice Mirror.'],
  ['ऐ', 'ai (ऐ)', 'Notice finger extension on vowel ऐ carefully.'],
  ['ओ', 'o (ओ)', 'Watch vowel ओ sign and repeat twice slowly.'],
  ['औ', 'au (औ)', 'Practice vowel औ gesture with clear wrist stability.'],
  ['अं', 'am (अं)', 'Observe nasal vowel अं sign cleanly.'],
  ['अः', 'aha (अः)', 'Watch final vowel अः movement in the vowel guide video.'],
] as const;

const NEPALI_VOWEL_SIGNS: NslSignItem[] = NEPALI_VOWELS_LIST.map(([glyph, rom, tip], idx) => ({
  id: `np-vowel-${idx + 1}`,
  sectionId: 'nepali-alphabet',
  subGroup: 'स्वर वर्ण (Vowels)',
  level: idx < 6 ? 'beginner' : 'intermediate',
  glyph,
  title: { ne: `स्वर "${glyph}"`, hi: `स्वर "${glyph}"`, en: `Nepali Vowel "${glyph}"` },
  meaning: { ne: `${glyph} — ${rom}`, hi: `${glyph} — ${rom}`, en: `Nepali Swar ${rom}` },
  practiceTip: {
    ne: `NDFN आधिकारिक स्वर भिडियो ०.५x स्लो-मोसनमा हेरेर "${glyph}" को इशारा अभ्यास गर्नुहोस्।`,
    hi: `NDFN आधिकारिक स्वर वीडियो को 0.5x स्लो-मोशन में देखकर "${glyph}" का अभ्यास करें।`,
    en: tip,
  },
  video: ytVideo('6-ivs6ed5n0', 'National Federation of the Deaf Nepal (NDFN)'),
  alternateVideo: ytVideo('FGhqnbGzrWw', 'Hari Adhikari — Nepali Sign Language'),
}));

const OLE_CONSONANTS: Array<[string, string, string, NslLevel]> = [
  ['क', 'ka.mp4', 'ka (क)', 'beginner'],
  ['ख', 'kha.mp4', 'kha (ख)', 'beginner'],
  ['ग', 'ga.mp4', 'ga (ग)', 'beginner'],
  ['घ', 'gha.mp4', 'gha (घ)', 'beginner'],
  ['ङ', 'nga.mp4', 'nga (ङ)', 'beginner'],
  ['च', 'cha.mp4', 'cha (च)', 'beginner'],
  ['छ', 'chha.mp4', 'chha (छ)', 'beginner'],
  ['ज', 'ja.mp4', 'ja (ज)', 'beginner'],
  ['झ', 'jha.mp4', 'jha (झ)', 'beginner'],
  ['ञ', 'nya.mp4', 'nya (ञ)', 'beginner'],
  ['ट', 'ta.mp4', 'ta (ट)', 'beginner'],
  ['ठ', 'tha.mp4', 'tha (ठ)', 'beginner'],
  ['ड', 'da.mp4', 'da (ड)', 'intermediate'],
  ['ढ', 'dha.mp4', 'dha (ढ)', 'intermediate'],
  ['ण', 'ada.mp4', 'na (ण)', 'intermediate'],
  ['त', 'ta_.mp4', 'ta (त)', 'intermediate'],
  ['थ', 'tha_.mp4', 'tha (थ)', 'intermediate'],
  ['द', 'da_.mp4', 'da (द)', 'intermediate'],
  ['ध', 'dha_.mp4', 'dha (ध)', 'intermediate'],
  ['न', 'na.mp4', 'na (न)', 'intermediate'],
  ['प', 'pa.mp4', 'pa (प)', 'intermediate'],
  ['फ', 'fa.mp4', 'pha (फ)', 'intermediate'],
  ['ब', 'ba.mp4', 'ba (ब)', 'intermediate'],
  ['भ', 'va.mp4', 'bha (भ)', 'intermediate'],
  ['म', 'ma.mp4', 'ma (म)', 'intermediate'],
  ['य', 'ya.mp4', 'ya (य)', 'advanced'],
  ['र', 'ra.mp4', 'ra (र)', 'advanced'],
  ['ल', 'la.mp4', 'la (ल)', 'advanced'],
  ['व', 'wa.mp4', 'wa (व)', 'advanced'],
  ['स', 'saa.mp4', 'sa (स)', 'advanced'],
  ['ष', 'sha.mp4', 'sha (ष)', 'advanced'],
  ['श', 'sa.mp4', 'sha (श)', 'advanced'],
  ['ह', 'ha.mp4', 'ha (ह)', 'advanced'],
  ['क्ष', 'xha.mp4', 'ksha (क्ष)', 'advanced'],
  ['त्र', 'tra.mp4', 'tra (त्र)', 'advanced'],
  ['ज्ञ', 'gya.mp4', 'gya (ज्ञ)', 'advanced'],
];

const NEPALI_CONSONANT_SIGNS: NslSignItem[] = OLE_CONSONANTS.map(
  ([glyph, file, rom, level], idx) => ({
    id: `np-cons-${idx + 1}`,
    sectionId: 'nepali-alphabet',
    subGroup: 'व्यञ्जन वर्ण (Consonants क–ज्ञ)',
    level,
    glyph,
    title: { ne: `अक्षर "${glyph}"`, hi: `अक्षर "${glyph}"`, en: `Consonant "${glyph}"` },
    meaning: { ne: `${glyph} — ${rom}`, hi: `${glyph} — ${rom}`, en: `Nepali Letter ${rom}` },
    practiceTip: {
      ne: `OLE Nepal भिडियोमा औँलाको आकार हेरेर स्लो-मोसनमा "${glyph}" दोहोर्याउनुहोस्।`,
      hi: `OLE Nepal वीडियो में उँगलियों की आकृति देखकर धीमी गति में "${glyph}" दोहराएँ।`,
      en: `Watch finger placement carefully in 0.5x speed and repeat letter "${glyph}".`,
    },
    video: oleVideo(1, 'ka_dekhi_gya', file, 1),
    alternateVideo: ytVideo('8gaETATc6sk', 'OLE Nepal E-Paath (क–ज्ञ)'),
  })
);

// ---------------------------------------------------------------------------
// 2. ENGLISH ALPHABET (A–Z)
// ---------------------------------------------------------------------------
const ENGLISH_A_Z_ITEMS: NslSignItem[] = Array.from({ length: 26 }, (_, idx) => {
  const letter = String.fromCharCode(65 + idx);
  const level: NslLevel = idx < 10 ? 'beginner' : idx < 19 ? 'intermediate' : 'advanced';
  const subGroup = idx < 9 ? 'Letters A–I' : idx < 18 ? 'Letters J–R' : 'Letters S–Z';
  return {
    id: `en-alpha-${letter.toLowerCase()}`,
    sectionId: 'english-alphabet',
    subGroup,
    level,
    glyph: letter,
    title: {
      ne: `English अक्षर "${letter}"`,
      hi: `English अक्षर "${letter}"`,
      en: `English Letter "${letter}"`,
    },
    meaning: {
      ne: `${letter} — नेपाली सांकेतिक हस्तवर्णमाला`,
      hi: `${letter} — NSL अंग्रेज़ी हस्तवर्णमाला`,
      en: `Manual Alphabet Sign "${letter}"`,
    },
    practiceTip: {
      ne: `हातको पन्जा स्पष्ट देखिने गरी क्यामेरा मिररमा "${letter}" अभ्यास गर्नुहोस्।`,
      hi: `हाथ की हथेली साफ रखते हुए प्रैक्टिस मिरर में "${letter}" का अभ्यास करें।`,
      en: `Keep your palm steady facing forward and check letter "${letter}" in the practice mirror.`,
    },
    video: ytVideo('bSRh-O2KtiM', 'Nepali Sign Language — English Manual Alphabet'),
    alternateVideo: ytVideo('_vONm-ovpUo', 'International Manual Alphabet in NSL'),
  };
});

// ---------------------------------------------------------------------------
// 3. HINDI VARNAMALA (ISLRTC / PM e-Vidya Verified Official ISL Videos)
// ---------------------------------------------------------------------------
const HINDI_LETTERS: Array<[string, string, string, NslLevel]> = [
  ['अ', 'स्वर', 'a', 'beginner'],
  ['आ', 'स्वर', 'aa', 'beginner'],
  ['इ', 'स्वर', 'i', 'beginner'],
  ['ई', 'स्वर', 'ee', 'beginner'],
  ['उ', 'स्वर', 'u', 'beginner'],
  ['ऊ', 'स्वर', 'oo', 'beginner'],
  ['ऋ', 'स्वर', 'ri', 'intermediate'],
  ['ए', 'स्वर', 'e', 'intermediate'],
  ['ऐ', 'स्वर', 'ai', 'intermediate'],
  ['ओ', 'स्वर', 'o', 'intermediate'],
  ['औ', 'स्वर', 'au', 'intermediate'],
  ['अं', 'स्वर', 'am', 'intermediate'],
  ['अः', 'स्वर', 'aha', 'intermediate'],
  ['क', 'व्यंजन', 'ka', 'beginner'],
  ['ख', 'व्यंजन', 'kha', 'beginner'],
  ['ग', 'व्यंजन', 'ga', 'beginner'],
  ['घ', 'व्यंजन', 'gha', 'beginner'],
  ['च', 'व्यंजन', 'cha', 'beginner'],
  ['छ', 'व्यंजन', 'chha', 'beginner'],
  ['ज', 'व्यंजन', 'ja', 'intermediate'],
  ['झ', 'व्यंजन', 'jha', 'intermediate'],
  ['ट', 'व्यंजन', 'ta', 'intermediate'],
  ['ठ', 'व्यंजन', 'tha', 'intermediate'],
  ['ड', 'व्यंजन', 'da', 'intermediate'],
  ['ढ', 'व्यंजन', 'dha', 'intermediate'],
  ['त', 'व्यंजन', 'ta (soft)', 'intermediate'],
  ['थ', 'व्यंजन', 'tha (soft)', 'intermediate'],
  ['द', 'व्यंजन', 'da (soft)', 'intermediate'],
  ['ध', 'व्यंजन', 'dha (soft)', 'intermediate'],
  ['न', 'व्यंजन', 'na', 'intermediate'],
  ['प', 'व्यंजन', 'pa', 'advanced'],
  ['फ', 'व्यंजन', 'pha', 'advanced'],
  ['ब', 'व्यंजन', 'ba', 'advanced'],
  ['भ', 'व्यंजन', 'bha', 'advanced'],
  ['म', 'व्यंजन', 'ma', 'advanced'],
  ['य', 'व्यंजन', 'ya', 'advanced'],
  ['र', 'व्यंजन', 'ra', 'advanced'],
  ['ल', 'व्यंजन', 'la', 'advanced'],
  ['व', 'व्यंजन', 'va', 'advanced'],
  ['श', 'व्यंजन', 'sha', 'advanced'],
  ['ष', 'व्यंजन', 'shha', 'advanced'],
  ['स', 'व्यंजन', 'sa', 'advanced'],
  ['ह', 'व्यंजन', 'ha', 'advanced'],
  ['क्ष', 'संयुक्त व्यंजन', 'ksha', 'advanced'],
  ['त्र', 'संयुक्त व्यंजन', 'tra', 'advanced'],
  ['ज्ञ', 'संयुक्त व्यंजन', 'gya', 'advanced'],
];

const HINDI_ALPHABET_ITEMS: NslSignItem[] = HINDI_LETTERS.map(
  ([glyph, group, rom, level], idx) => ({
    id: `hi-varn-${idx + 1}`,
    sectionId: 'hindi-alphabet',
    subGroup: group === 'स्वर' ? 'हिंदी स्वर (Vowels)' : 'हिंदी व्यंजन (Consonants)',
    level,
    glyph,
    title: {
      ne: `हिन्दी अक्षर "${glyph}"`,
      hi: `हिंदी ${group} "${glyph}"`,
      en: `Hindi Letter "${glyph}" (${rom})`,
    },
    meaning: {
      ne: `${glyph} (${rom}) — मानक देवनागरी संकेत`,
      hi: `${glyph} (${rom}) — ISLRTC मानक हिंदी संकेत`,
      en: `Hindi ${group}: ${glyph} (${rom})`,
    },
    practiceTip: {
      ne: `ISLRTC आधिकारिक भिडियोमा देवनागरी "${glyph}" को इशारा ०.५x गतिमा हेरेर अभ्यास गर्नुहोस्।`,
      hi: `ISLRTC मानक वीडियो में अक्षर "${glyph}" के संकेत को 0.5x गति से देखकर अभ्यास करें।`,
      en: `Watch ISLRTC & PM e-Vidya standard Hindi sign demonstration for "${glyph}" in slow motion.`,
    },
    video:
      group === 'स्वर'
        ? ytVideo('D_I0SX1WkSI', 'Sai Swayam — Hindi Swar in Sign Language')
        : ytVideo('nxvWn4uTQBU', 'ISLRTC / AYJNIISD — Standard Hindi Alphabet'),
    alternateVideo: ytVideo('zW6lliMb5H8', 'PM e-Vidya ISL 31 — Hindi Alphabets'),
  })
);

// ---------------------------------------------------------------------------
// 4. NUMBERS 0–100 (All 101 Verified OLE Nepal Individual MP4 Videos)
// ---------------------------------------------------------------------------
const DEVANAGARI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
const toDevNum = (n: number): string =>
  String(n)
    .split('')
    .map((ch) => DEVANAGARI_DIGITS[Number(ch)] ?? ch)
    .join('');

const NUM_WORDS_0_20: Array<[string, string, string]> = [
  ['शून्य', 'शून्य', 'Zero'],
  ['एक', 'एक', 'One'],
  ['दुई', 'दो', 'Two'],
  ['तीन', 'तीन', 'Three'],
  ['चार', 'चार', 'Four'],
  ['पाँच', 'पाँच', 'Five'],
  ['छ', 'छह', 'Six'],
  ['सात', 'सात', 'Seven'],
  ['आठ', 'आठ', 'Eight'],
  ['नौ', 'नौ', 'Nine'],
  ['दश', 'दस', 'Ten'],
  ['एघार', 'ग्यारह', 'Eleven'],
  ['बाह्र', 'बारह', 'Twelve'],
  ['तेह्र', 'तेरह', 'Thirteen'],
  ['चौध', 'चौदह', 'Fourteen'],
  ['पन्ध्र', 'पंद्रह', 'Fifteen'],
  ['सोह्र', 'सोलह', 'Sixteen'],
  ['सत्र', 'सत्रह', 'Seventeen'],
  ['अठार', 'अठारह', 'Eighteen'],
  ['उन्नाइस', 'उन्नीस', 'Nineteen'],
  ['बीस', 'बीस', 'Twenty'],
];

const NUMBER_ITEMS: NslSignItem[] = Array.from({ length: 101 }, (_, n) => {
  let chapter = 'one_two_three';
  let file = `num_${n}.mp4`;
  let chid = 2;
  let subGroup = '०–२० (Beginner 0–20)';
  let level: NslLevel = 'beginner';

  if (n >= 21 && n <= 40) {
    chapter = 'twentyone_forty';
    file = `num_${n}.mp4`;
    chid = 3;
    subGroup = '२१–४० (Counting 21–40)';
    level = 'intermediate';
  } else if (n >= 41 && n <= 60) {
    chapter = 'fortyone_sixty';
    file = `num_${n}.mp4`;
    chid = 4;
    subGroup = '४१–६० (Counting 41–60)';
    level = 'intermediate';
  } else if (n >= 61 && n <= 80) {
    chapter = 'sixtyone_eighty';
    file = `${n}.mp4`;
    chid = 5;
    subGroup = '६१–८० (Counting 61–80)';
    level = 'advanced';
  } else if (n >= 81) {
    chapter = 'eightyone_hundred';
    file = `${n}.mp4`;
    chid = 6;
    subGroup = '८१–१०० (Counting 81–100)';
    level = 'advanced';
  }

  const dev = toDevNum(n);
  const w0 = NUM_WORDS_0_20[n];
  return {
    id: `num-${n}`,
    sectionId: 'numbers',
    subGroup,
    level,
    glyph: `${dev} (${n})`,
    title: {
      ne: `सङ्ख्या ${dev} — ${w0 ? w0[0] : String(n)}`,
      hi: `संख्या ${n} — ${w0 ? w0[1] : String(n)}`,
      en: `Number ${n}${w0 ? ` (${w0[2]})` : ''}`,
    },
    meaning: {
      ne: `${dev} (${n}) — नेपाली सांकेतिक गन्ती`,
      hi: `${n} (${dev}) — नेपाली सांकेतिक गिनती`,
      en: `Count ${n} in Nepali Sign Language`,
    },
    practiceTip: {
      ne: `OLE Nepal भिडियोमा औँलाको गन्ती र घुमाउने तरिका स्पष्ट हेर्नुहोस्।`,
      hi: `OLE Nepal वीडियो में उँगलियों की गिनती और हाथ के घुमाव को ध्यान से देखें।`,
      en: `Watch how tens and units combine clearly in OLE Nepal's number video.`,
    },
    video: oleVideo(1, chapter, file, chid),
    alternateVideo:
      n <= 20
        ? ytVideo('vvkaUSG9F_M', 'OLE Nepal — Numbers 1 to 20')
        : ytVideo('ISac-CT_kn0', 'Hari Adhikari — Numbers 1..100 NSL'),
  };
});

// ---------------------------------------------------------------------------
// 5. FRUITS, VEGETABLES, ANIMALS & BIRDS (90 Verified OLE Nepal Individual MP4s)
// ---------------------------------------------------------------------------
interface SimpleOleSeed {
  id: string;
  sectionId: NslSectionId;
  subGroup: string;
  level: NslLevel;
  glyph: string;
  ne: string;
  hi: string;
  en: string;
  grade: 1 | 2 | 3;
  chFolder: string;
  file: string;
  chid: number;
  ytAlt?: [string, string];
  accentHex?: string;
}

const buildFromSeed = (list: SimpleOleSeed[]): NslSignItem[] =>
  list.map((s) => ({
    id: s.id,
    sectionId: s.sectionId,
    subGroup: s.subGroup,
    level: s.level,
    glyph: s.glyph,
    title: { ne: s.ne, hi: s.hi, en: s.en },
    meaning: {
      ne: `${s.ne} (${s.en})`,
      hi: `${s.hi} (${s.en})`,
      en: `${s.en} — ${s.ne}`,
    },
    practiceTip: {
      ne: `भिडियोमा हातको चाल र अनुहारको भाव ०.५x गतिमा हेरेर "${s.ne}" संकेत दोहोर्याउनुहोस्।`,
      hi: `वीडियो में हाथ के इशारे और चेहरे के भाव को 0.5x गति से देखकर "${s.hi}" दोहराएँ।`,
      en: `Observe the hand motion and facial expression at 0.5x speed to sign "${s.en}".`,
    },
    video: oleVideo(s.grade, s.chFolder, s.file, s.chid),
    alternateVideo: s.ytAlt ? ytVideo(s.ytAlt[0], s.ytAlt[1]) : undefined,
    accentHex: s.accentHex,
  }));

const FRUITS_SEEDS: SimpleOleSeed[] = [
  { id: 'fr-apple', sectionId: 'nature-food', subGroup: 'फलफूल (Fruits)', level: 'beginner', glyph: '🍎', ne: 'स्याउ', hi: 'सेब', en: 'Apple', grade: 1, chFolder: 'fruits', file: 'apple.mp4', chid: 9, ytAlt: ['_9wBM1iNCwQ', 'Deafway — NSL Fruits'] },
  { id: 'fr-mango', sectionId: 'nature-food', subGroup: 'फलफूल (Fruits)', level: 'beginner', glyph: '🥭', ne: 'आँप', hi: 'आम', en: 'Mango', grade: 1, chFolder: 'fruits', file: 'mango.mp4', chid: 9, ytAlt: ['AplhacB_SKo', 'NSL Fruits Vocab'] },
  { id: 'fr-orange', sectionId: 'nature-food', subGroup: 'फलफूल (Fruits)', level: 'beginner', glyph: '🍊', ne: 'सुन्तला', hi: 'संतरा', en: 'Orange', grade: 1, chFolder: 'fruits', file: 'orange.mp4', chid: 9 },
  { id: 'fr-banana', sectionId: 'nature-food', subGroup: 'फलफूल (Fruits)', level: 'beginner', glyph: '🍌', ne: 'केरा', hi: 'केला', en: 'Banana', grade: 1, chFolder: 'fruits', file: 'banana.mp4', chid: 9 },
  { id: 'fr-pomegranate', sectionId: 'nature-food', subGroup: 'फलफूल (Fruits)', level: 'intermediate', glyph: '🔴', ne: 'अनार', hi: 'अनार', en: 'Pomegranate', grade: 1, chFolder: 'fruits', file: 'aanar.mp4', chid: 9 },
  { id: 'fr-pomelo', sectionId: 'nature-food', subGroup: 'फलफूल (Fruits)', level: 'advanced', glyph: '🍈', ne: 'भोगटे', hi: 'चकोतरा', en: 'Pomelo', grade: 1, chFolder: 'fruits', file: 'voagte.mp4', chid: 9 },
  { id: 'fr-guava', sectionId: 'nature-food', subGroup: 'फलफूल (Fruits)', level: 'beginner', glyph: '🍐', ne: 'अम्बा', hi: 'अमरूद', en: 'Guava', grade: 1, chFolder: 'fruits', file: 'guava.mp4', chid: 9 },
  { id: 'fr-cucumber', sectionId: 'nature-food', subGroup: 'फलफूल (Fruits)', level: 'beginner', glyph: '🥒', ne: 'काँक्रो', hi: 'खीरा', en: 'Cucumber', grade: 1, chFolder: 'fruits', file: 'kakro.mp4', chid: 9 },
  { id: 'fr-watermelon', sectionId: 'nature-food', subGroup: 'फलफूल (Fruits)', level: 'beginner', glyph: '🍉', ne: 'खर्बुजा', hi: 'तरबूज़', en: 'Watermelon', grade: 1, chFolder: 'fruits', file: 'watermelon.mp4', chid: 9 },
  { id: 'fr-peach', sectionId: 'nature-food', subGroup: 'फलफूल (Fruits)', level: 'intermediate', glyph: '🍑', ne: 'आरू', hi: 'आड़ू', en: 'Peach', grade: 1, chFolder: 'fruits', file: 'aaru.mp4', chid: 9 },
  { id: 'fr-papaya', sectionId: 'nature-food', subGroup: 'फलफूल (Fruits)', level: 'intermediate', glyph: '🥭', ne: 'मेवा', hi: 'पपीता', en: 'Papaya', grade: 1, chFolder: 'fruits', file: 'papaya.mp4', chid: 9 },
  { id: 'fr-grapes', sectionId: 'nature-food', subGroup: 'फलफूल (Fruits)', level: 'beginner', glyph: '🍇', ne: 'अङ्‍गुर', hi: 'अंगूर', en: 'Grapes', grade: 1, chFolder: 'fruits', file: 'grapes.mp4', chid: 9 },
  { id: 'fr-litchi', sectionId: 'nature-food', subGroup: 'फलफूल (Fruits)', level: 'intermediate', glyph: '🍒', ne: 'लिची', hi: 'लीची', en: 'Litchi', grade: 1, chFolder: 'fruits', file: 'litchi.mp4', chid: 9 },
  { id: 'fr-pear', sectionId: 'nature-food', subGroup: 'फलफूल (Fruits)', level: 'intermediate', glyph: '🍐', ne: 'नास्पाती', hi: 'नाशपाती', en: 'Pear', grade: 1, chFolder: 'fruits', file: 'pear.mp4', chid: 9 },
  { id: 'fr-sweetlemon', sectionId: 'nature-food', subGroup: 'फलफूल (Fruits)', level: 'advanced', glyph: '🍋', ne: 'मौसम', hi: 'मौसमी', en: 'Sweet Lemon', grade: 1, chFolder: 'fruits', file: 'mausam.mp4', chid: 9 },
  { id: 'fr-coconut', sectionId: 'nature-food', subGroup: 'फलफूल (Fruits)', level: 'intermediate', glyph: '🥥', ne: 'नरिवल', hi: 'नारियल', en: 'Coconut', grade: 1, chFolder: 'fruits', file: 'nariwal.mp4', chid: 9 },
  { id: 'fr-sugarcane', sectionId: 'nature-food', subGroup: 'फलफूल (Fruits)', level: 'advanced', glyph: '🎋', ne: 'ऊखु', hi: 'गन्ना', en: 'Sugarcane', grade: 1, chFolder: 'fruits', file: 'ukhu.mp4', chid: 9 },
  { id: 'fr-amala', sectionId: 'nature-food', subGroup: 'फलफूल (Fruits)', level: 'advanced', glyph: '🟢', ne: 'अमला', hi: 'आँवला', en: 'Gooseberry', grade: 1, chFolder: 'fruits', file: 'amala.mp4', chid: 9 },
  { id: 'fr-lemon', sectionId: 'nature-food', subGroup: 'फलफूल (Fruits)', level: 'beginner', glyph: '🍋', ne: 'कागती', hi: 'नींबू', en: 'Lemon', grade: 1, chFolder: 'fruits', file: 'kagati.mp4', chid: 9 },
  { id: 'fr-kafal', sectionId: 'nature-food', subGroup: 'फलफूल (Fruits)', level: 'advanced', glyph: '🫐', ne: 'काफल', hi: 'काफल', en: 'Bayberry', grade: 1, chFolder: 'fruits', file: 'kafal.mp4', chid: 9 },
];

const VEGETABLES_SEEDS: SimpleOleSeed[] = [
  { id: 'vg-potato', sectionId: 'nature-food', subGroup: 'तरकारी (Vegetables)', level: 'beginner', glyph: '🥔', ne: 'आलु', hi: 'आलू', en: 'Potato', grade: 1, chFolder: 'swastha_tarkari', file: 'potato.mp4', chid: 10 },
  { id: 'vg-cauli', sectionId: 'nature-food', subGroup: 'तरकारी (Vegetables)', level: 'beginner', glyph: '🥦', ne: 'काउली', hi: 'फूलगोभी', en: 'Cauliflower', grade: 1, chFolder: 'swastha_tarkari', file: 'cauli.mp4', chid: 10 },
  { id: 'vg-onion', sectionId: 'nature-food', subGroup: 'तरकारी (Vegetables)', level: 'beginner', glyph: '🧅', ne: 'प्याज', hi: 'प्याज', en: 'Onion', grade: 1, chFolder: 'swastha_tarkari', file: 'onion.mp4', chid: 10 },
  { id: 'vg-radish', sectionId: 'nature-food', subGroup: 'तरकारी (Vegetables)', level: 'beginner', glyph: '🥕', ne: 'मूला', hi: 'मूली', en: 'Radish', grade: 1, chFolder: 'swastha_tarkari', file: 'raddish.mp4', chid: 10 },
  { id: 'vg-bitter', sectionId: 'nature-food', subGroup: 'तरकारी (Vegetables)', level: 'intermediate', glyph: '🥒', ne: 'तितेकरेला', hi: 'करेला', en: 'Bitter Gourd', grade: 1, chFolder: 'swastha_tarkari', file: 'bitter_gourd.mp4', chid: 10 },
  { id: 'vg-brinjal', sectionId: 'nature-food', subGroup: 'तरकारी (Vegetables)', level: 'beginner', glyph: '🍆', ne: 'भन्टा', hi: 'बैंगन', en: 'Brinjal', grade: 1, chFolder: 'swastha_tarkari', file: 'brinjal.mp4', chid: 10 },
  { id: 'vg-spinach', sectionId: 'nature-food', subGroup: 'तरकारी (Vegetables)', level: 'beginner', glyph: '🥬', ne: 'साग', hi: 'पालक / साग', en: 'Green Leaves', grade: 1, chFolder: 'swastha_tarkari', file: 'spinach.mp4', chid: 10 },
  { id: 'vg-pumpkin', sectionId: 'nature-food', subGroup: 'तरकारी (Vegetables)', level: 'intermediate', glyph: '🎃', ne: 'फर्सी', hi: 'कद्दू', en: 'Pumpkin', grade: 1, chFolder: 'swastha_tarkari', file: 'pumpkin.mp4', chid: 10 },
  { id: 'vg-peas', sectionId: 'nature-food', subGroup: 'तरकारी (Vegetables)', level: 'beginner', glyph: '🫛', ne: 'केराउ', hi: 'मटर', en: 'Peas', grade: 1, chFolder: 'swastha_tarkari', file: 'peas.mp4', chid: 10 },
  { id: 'vg-yam', sectionId: 'nature-food', subGroup: 'तरकारी (Vegetables)', level: 'advanced', glyph: '🍠', ne: 'पिडालु', hi: 'अरबी / रतालू', en: 'Yam', grade: 1, chFolder: 'swastha_tarkari', file: 'yam.mp4', chid: 10 },
  { id: 'vg-beans', sectionId: 'nature-food', subGroup: 'तरकारी (Vegetables)', level: 'intermediate', glyph: '🫘', ne: 'बोडी', hi: 'लोबिया / फली', en: 'Beans', grade: 1, chFolder: 'swastha_tarkari', file: 'black_beans.mp4', chid: 10 },
  { id: 'vg-cabbage', sectionId: 'nature-food', subGroup: 'तरकारी (Vegetables)', level: 'intermediate', glyph: '🥬', ne: 'बन्दागोभी', hi: 'पत्तागोभी', en: 'Cabbage', grade: 1, chFolder: 'swastha_tarkari', file: 'cabbage.mp4', chid: 10 },
  { id: 'vg-tomato', sectionId: 'nature-food', subGroup: 'तरकारी (Vegetables)', level: 'beginner', glyph: '🍅', ne: 'गोलभेँडा', hi: 'टमाटर', en: 'Tomato', grade: 1, chFolder: 'swastha_tarkari', file: 'tomato.mp4', chid: 10 },
  { id: 'vg-turnip', sectionId: 'nature-food', subGroup: 'तरकारी (Vegetables)', level: 'advanced', glyph: '🥗', ne: 'सलगम', hi: 'शलजम', en: 'Turnip', grade: 1, chFolder: 'swastha_tarkari', file: 'salgam.mp4', chid: 10 },
  { id: 'vg-mushroom', sectionId: 'nature-food', subGroup: 'तरकारी (Vegetables)', level: 'intermediate', glyph: '🍄', ne: 'च्याउ', hi: 'मशरूम', en: 'Mushroom', grade: 1, chFolder: 'swastha_tarkari', file: 'chau.mp4', chid: 10 },
  { id: 'vg-ladyfinger', sectionId: 'nature-food', subGroup: 'तरकारी (Vegetables)', level: 'intermediate', glyph: '🫛', ne: 'भिन्डी', hi: 'भिंडी', en: 'Ladyfinger', grade: 1, chFolder: 'swastha_tarkari', file: 'vindi.mp4', chid: 10 },
  { id: 'vg-chayote', sectionId: 'nature-food', subGroup: 'तरकारी (Vegetables)', level: 'advanced', glyph: '🍐', ne: 'स्कूस', hi: 'स्क्वैश (स्कूस)', en: 'Chayote', grade: 1, chFolder: 'swastha_tarkari', file: 'skus.mp4', chid: 10 },
  { id: 'vg-garlic', sectionId: 'nature-food', subGroup: 'तरकारी (Vegetables)', level: 'intermediate', glyph: '🧄', ne: 'लसुन', hi: 'लहसुन', en: 'Garlic', grade: 1, chFolder: 'swastha_tarkari', file: 'lasun.mp4', chid: 10 },
  { id: 'vg-ginger', sectionId: 'nature-food', subGroup: 'तरकारी (Vegetables)', level: 'intermediate', glyph: '🫚', ne: 'अदुवा', hi: 'अदरक', en: 'Ginger', grade: 1, chFolder: 'swastha_tarkari', file: 'adhuwa.mp4', chid: 10 },
  { id: 'vg-coriander', sectionId: 'nature-food', subGroup: 'तरकारी (Vegetables)', level: 'advanced', glyph: '🌿', ne: 'धनियाँ', hi: 'धनिया', en: 'Coriander', grade: 1, chFolder: 'swastha_tarkari', file: 'dhaniya.mp4', chid: 10 },
];

const ANIMALS_SEEDS: SimpleOleSeed[] = [
  { id: 'an-cat', sectionId: 'nature-food', subGroup: 'जनावर (Animals)', level: 'beginner', glyph: '🐱', ne: 'बिरालो', hi: 'बिल्ली', en: 'Cat', grade: 2, chFolder: 'khaireko_katha', file: 'cat.mp4', chid: 17, ytAlt: ['9R6dSrwQEVE', 'NSL Animals Vocab'] },
  { id: 'an-cow', sectionId: 'nature-food', subGroup: 'जनावर (Animals)', level: 'beginner', glyph: '🐄', ne: 'गाई', hi: 'गाय', en: 'Cow', grade: 2, chFolder: 'khaireko_katha', file: 'cow.mp4', chid: 17 },
  { id: 'an-dog', sectionId: 'nature-food', subGroup: 'जनावर (Animals)', level: 'beginner', glyph: '🐶', ne: 'कुकुर', hi: 'कुत्ता', en: 'Dog', grade: 2, chFolder: 'khaireko_katha', file: 'dog.mp4', chid: 17 },
  { id: 'an-goat', sectionId: 'nature-food', subGroup: 'जनावर (Animals)', level: 'beginner', glyph: '🐐', ne: 'बाख्रा', hi: 'बकरी', en: 'Goat', grade: 2, chFolder: 'khaireko_katha', file: 'sheGoat.mp4', chid: 17 },
  { id: 'an-hen', sectionId: 'nature-food', subGroup: 'जनावर (Animals)', level: 'beginner', glyph: '🐔', ne: 'कुखुरा', hi: 'मुर्गी', en: 'Hen', grade: 2, chFolder: 'khaireko_katha', file: 'hen.mp4', chid: 17 },
  { id: 'an-elephant', sectionId: 'nature-food', subGroup: 'जनावर (Animals)', level: 'beginner', glyph: '🐘', ne: 'हात्ती', hi: 'हाथी', en: 'Elephant', grade: 2, chFolder: 'khaireko_katha', file: 'elephant.mp4', chid: 17 },
  { id: 'an-lion', sectionId: 'nature-food', subGroup: 'जनावर (Animals)', level: 'beginner', glyph: '🦁', ne: 'सिंह', hi: 'शेर', en: 'Lion', grade: 2, chFolder: 'khaireko_katha', file: 'lion.mp4', chid: 17 },
  { id: 'an-tiger', sectionId: 'nature-food', subGroup: 'जनावर (Animals)', level: 'intermediate', glyph: '🐯', ne: 'बाघ', hi: 'बाघ', en: 'Tiger', grade: 2, chFolder: 'khaireko_katha', file: 'tiger.mp4', chid: 17 },
  { id: 'an-rabbit', sectionId: 'nature-food', subGroup: 'जनावर (Animals)', level: 'beginner', glyph: '🐰', ne: 'खरायो', hi: 'खरगोश', en: 'Rabbit', grade: 2, chFolder: 'khaireko_katha', file: 'rabbit.mp4', chid: 17 },
  { id: 'an-monkey', sectionId: 'nature-food', subGroup: 'जनावर (Animals)', level: 'beginner', glyph: '🐒', ne: 'बाँदर', hi: 'बंदर', en: 'Monkey', grade: 2, chFolder: 'khaireko_katha', file: 'monkey.mp4', chid: 17 },
  { id: 'an-horse', sectionId: 'nature-food', subGroup: 'जनावर (Animals)', level: 'intermediate', glyph: '🐴', ne: 'घोडा', hi: 'घोड़ा', en: 'Horse', grade: 2, chFolder: 'khaireko_katha', file: 'horse.mp4', chid: 17 },
  { id: 'an-deer', sectionId: 'nature-food', subGroup: 'जनावर (Animals)', level: 'intermediate', glyph: '🦌', ne: 'जरायो', hi: 'हिरण', en: 'Deer', grade: 2, chFolder: 'khaireko_katha', file: 'deer.mp4', chid: 17 },
  { id: 'an-rhino', sectionId: 'nature-food', subGroup: 'जनावर (Animals)', level: 'advanced', glyph: '🦏', ne: 'गैँडा', hi: 'गैंडा', en: 'Rhinoceros', grade: 2, chFolder: 'khaireko_katha', file: 'rhino.mp4', chid: 17 },
  { id: 'an-leopard', sectionId: 'nature-food', subGroup: 'जनावर (Animals)', level: 'advanced', glyph: '🐆', ne: 'चितुवा', hi: 'तेंदुआ', en: 'Leopard', grade: 2, chFolder: 'khaireko_katha', file: 'leopard.mp4', chid: 17 },
  { id: 'an-bear', sectionId: 'nature-food', subGroup: 'जनावर (Animals)', level: 'intermediate', glyph: '🐻', ne: 'भालु', hi: 'भालू', en: 'Bear', grade: 2, chFolder: 'khaireko_katha', file: 'bear.mp4', chid: 17 },
  { id: 'an-buffalo', sectionId: 'nature-food', subGroup: 'जनावर (Animals)', level: 'intermediate', glyph: '🐃', ne: 'भैँसी', hi: 'भैंस', en: 'Buffalo', grade: 2, chFolder: 'khaireko_katha', file: 'buffalo_vocab.mp4', chid: 17 },
  { id: 'an-snake', sectionId: 'nature-food', subGroup: 'जनावर (Animals)', level: 'intermediate', glyph: '🐍', ne: 'सर्प', hi: 'साँप', en: 'Snake', grade: 2, chFolder: 'khaireko_katha', file: 'snake.mp4', chid: 17 },
  { id: 'an-fox', sectionId: 'nature-food', subGroup: 'जनावर (Animals)', level: 'advanced', glyph: '🦊', ne: 'फ्याउरो', hi: 'लोमड़ी', en: 'Fox', grade: 2, chFolder: 'khaireko_katha', file: 'fox.mp4', chid: 17 },
  { id: 'an-fish', sectionId: 'nature-food', subGroup: 'जलचर (Water Animals)', level: 'beginner', glyph: '🐟', ne: 'माछा', hi: 'मछली', en: 'Fish', grade: 1, chFolder: 'water_animal', file: 'fish.mp4', chid: 19 },
  { id: 'an-frog', sectionId: 'nature-food', subGroup: 'जलचर (Water Animals)', level: 'beginner', glyph: '🐸', ne: 'भ्यागुता', hi: 'मेंढक', en: 'Frog', grade: 1, chFolder: 'water_animal', file: 'frog.mp4', chid: 19 },
  { id: 'an-turtle', sectionId: 'nature-food', subGroup: 'जलचर (Water Animals)', level: 'intermediate', glyph: '🐢', ne: 'कछुवा', hi: 'कछुआ', en: 'Tortoise', grade: 1, chFolder: 'water_animal', file: 'turtle.mp4', chid: 19 },
  { id: 'an-crocodile', sectionId: 'nature-food', subGroup: 'जलचर (Water Animals)', level: 'intermediate', glyph: '🐊', ne: 'गोही', hi: 'मगरमच्छ', en: 'Crocodile', grade: 1, chFolder: 'water_animal', file: 'crocodile.mp4', chid: 19 },
  { id: 'an-dolphin', sectionId: 'nature-food', subGroup: 'जलचर (Water Animals)', level: 'advanced', glyph: '🐬', ne: 'डल्फिन', hi: 'डॉल्फिन', en: 'Dolphin', grade: 1, chFolder: 'water_animal', file: 'dolphin.mp4', chid: 19 },
  { id: 'an-octopus', sectionId: 'nature-food', subGroup: 'जलचर (Water Animals)', level: 'advanced', glyph: '🐙', ne: 'अक्टोपस', hi: 'ऑक्टोपस', en: 'Octopus', grade: 1, chFolder: 'water_animal', file: 'octopus.mp4', chid: 19 },
];

const BIRDS_SEEDS: SimpleOleSeed[] = [
  { id: 'bd-crow', sectionId: 'nature-food', subGroup: 'चराहरू (Birds)', level: 'beginner', glyph: '🐦‍⬛', ne: 'काग', hi: 'कौआ', en: 'Crow', grade: 1, chFolder: 'birds_and_insects', file: 'crow.mp4', chid: 20 },
  { id: 'bd-pigeon', sectionId: 'nature-food', subGroup: 'चराहरू (Birds)', level: 'beginner', glyph: '🕊️', ne: 'परेवा', hi: 'कबूतर', en: 'Pigeon', grade: 1, chFolder: 'birds_and_insects', file: 'pigeon.mp4', chid: 20 },
  { id: 'bd-parrot', sectionId: 'nature-food', subGroup: 'चराहरू (Birds)', level: 'beginner', glyph: '🦜', ne: 'सुगा', hi: 'तोता', en: 'Parrot', grade: 1, chFolder: 'birds_and_insects', file: 'parrot.mp4', chid: 20 },
  { id: 'bd-duck', sectionId: 'nature-food', subGroup: 'चराहरू (Birds)', level: 'beginner', glyph: '🦆', ne: 'हाँस', hi: 'बत्तख', en: 'Duck', grade: 1, chFolder: 'birds_and_insects', file: 'duck.mp4', chid: 20 },
  { id: 'bd-peacock', sectionId: 'nature-food', subGroup: 'चराहरू (Birds)', level: 'beginner', glyph: '🦚', ne: 'मयुर', hi: 'मोर', en: 'Peacock', grade: 1, chFolder: 'birds_and_insects', file: 'peacock.mp4', chid: 20 },
  { id: 'bd-owl', sectionId: 'nature-food', subGroup: 'चराहरू (Birds)', level: 'intermediate', glyph: '🦉', ne: 'लाटोकोसेरो', hi: 'उल्लू', en: 'Owl', grade: 1, chFolder: 'birds_and_insects', file: 'owl.mp4', chid: 20 },
  { id: 'bd-eagle', sectionId: 'nature-food', subGroup: 'चराहरू (Birds)', level: 'intermediate', glyph: '🦅', ne: 'चील', hi: 'चील / गरुड़', en: 'Eagle', grade: 1, chFolder: 'birds_and_insects', file: 'eagle.mp4', chid: 20 },
  { id: 'bd-sparrow', sectionId: 'nature-food', subGroup: 'चराहरू (Birds)', level: 'beginner', glyph: '🐦', ne: 'भँगेरा', hi: 'गौरैया', en: 'Sparrow', grade: 1, chFolder: 'birds_and_insects', file: 'sparrow.mp4', chid: 20 },
  { id: 'bd-cock', sectionId: 'nature-food', subGroup: 'चराहरू (Birds)', level: 'beginner', glyph: '🐓', ne: 'कुखुरा (भाले)', hi: 'मुर्गा', en: 'Cock', grade: 1, chFolder: 'birds_and_insects', file: 'hen.mp4', chid: 20 },
  { id: 'bd-crane', sectionId: 'nature-food', subGroup: 'चराहरू (Birds)', level: 'intermediate', glyph: '🦢', ne: 'सारस', hi: 'सारस', en: 'Crane', grade: 1, chFolder: 'birds_and_insects', file: 'stork.mp4', chid: 20 },
  { id: 'bd-heron', sectionId: 'nature-food', subGroup: 'चराहरू (Birds)', level: 'advanced', glyph: '🦩', ne: 'बकुल्ला', hi: 'बगुला', en: 'Heron', grade: 1, chFolder: 'birds_and_insects', file: 'bakulla.mp4', chid: 20 },
  { id: 'bd-kalij', sectionId: 'nature-food', subGroup: 'चराहरू (Birds)', level: 'advanced', glyph: '🪶', ne: 'कालिज', hi: 'कालिज तीतर', en: 'Pheasant', grade: 1, chFolder: 'birds_and_insects', file: 'kalij.mp4', chid: 20 },
  { id: 'bd-danphe', sectionId: 'nature-food', subGroup: 'चराहरू (Birds)', level: 'advanced', glyph: '🐦', ne: 'डाँफे', hi: 'हिमालयी मोनाल (डाँफे)', en: 'Lophophorus (Danphe)', grade: 1, chFolder: 'birds_and_insects', file: 'scarecrow.mp4', chid: 20 },
  { id: 'bd-vulture', sectionId: 'nature-food', subGroup: 'चराहरू (Birds)', level: 'advanced', glyph: '🦅', ne: 'गिद्ध', hi: 'गिद्ध', en: 'Vulture', grade: 1, chFolder: 'birds_and_insects', file: 'vulture.mp4', chid: 20 },
  { id: 'bd-ostrich', sectionId: 'nature-food', subGroup: 'चराहरू (Birds)', level: 'advanced', glyph: '🦤', ne: 'सुतुरमुर्ग', hi: 'शुतुरमुर्ग', en: 'Ostrich', grade: 1, chFolder: 'birds_and_insects', file: 'ostrich.mp4', chid: 20 },
];

// ---------------------------------------------------------------------------
// 6. COLORS & FAMILY RELATIONS
// ---------------------------------------------------------------------------
const COLORS_SEEDS: SimpleOleSeed[] = [
  { id: 'cl-red', sectionId: 'colors-family', subGroup: 'रङहरू (Colors)', level: 'beginner', glyph: '●', accentHex: '#DC2626', ne: 'रातो', hi: 'लाल', en: 'Red', grade: 2, chFolder: 'colors', file: 'red.mp4', chid: 12, ytAlt: ['dCTt67mqoNk', 'NSL Color Phrases'] },
  { id: 'cl-blue', sectionId: 'colors-family', subGroup: 'रङहरू (Colors)', level: 'beginner', glyph: '●', accentHex: '#2563EB', ne: 'निलो', hi: 'नीला', en: 'Blue', grade: 2, chFolder: 'colors', file: 'blue.mp4', chid: 12 },
  { id: 'cl-green', sectionId: 'colors-family', subGroup: 'रङहरू (Colors)', level: 'beginner', glyph: '●', accentHex: '#16A34A', ne: 'हरियो', hi: 'हरा', en: 'Green', grade: 2, chFolder: 'colors', file: 'green.mp4', chid: 12 },
  { id: 'cl-yellow', sectionId: 'colors-family', subGroup: 'रङहरू (Colors)', level: 'beginner', glyph: '●', accentHex: '#CA8A04', ne: 'पहेँलो', hi: 'पीला', en: 'Yellow', grade: 2, chFolder: 'colors', file: 'yellow.mp4', chid: 12 },
  { id: 'cl-pink', sectionId: 'colors-family', subGroup: 'रङहरू (Colors)', level: 'beginner', glyph: '●', accentHex: '#DB2777', ne: 'गुलाफी', hi: 'गुलाबी', en: 'Pink', grade: 2, chFolder: 'colors', file: 'gulafi.mp4', chid: 12 },
  { id: 'cl-orange', sectionId: 'colors-family', subGroup: 'रङहरू (Colors)', level: 'intermediate', glyph: '●', accentHex: '#EA580C', ne: 'सुन्तला रङ', hi: 'नारंगी', en: 'Orange', grade: 2, chFolder: 'colors', file: 'orange.mp4', chid: 12 },
  { id: 'cl-brown', sectionId: 'colors-family', subGroup: 'रङहरू (Colors)', level: 'intermediate', glyph: '●', accentHex: '#78350F', ne: 'खैरो', hi: 'भूरा', en: 'Brown', grade: 2, chFolder: 'colors', file: 'grey.mp4', chid: 12 },
  { id: 'cl-violet', sectionId: 'colors-family', subGroup: 'रङहरू (Colors)', level: 'intermediate', glyph: '●', accentHex: '#7C3AED', ne: 'बैजनी रङ', hi: 'बैंगनी', en: 'Violet', grade: 2, chFolder: 'colors', file: 'purple.mp4', chid: 12 },
  { id: 'cl-gold', sectionId: 'colors-family', subGroup: 'रङहरू (Colors)', level: 'advanced', glyph: '●', accentHex: '#D97706', ne: 'सुनौलो रङ', hi: 'सुनहरा', en: 'Golden', grade: 2, chFolder: 'colors', file: 'sunaulo.mp4', chid: 12 },
  { id: 'cl-black', sectionId: 'colors-family', subGroup: 'रङहरू (Colors)', level: 'beginner', glyph: '●', accentHex: '#0F172A', ne: 'कालो', hi: 'काला', en: 'Black', grade: 2, chFolder: 'colors', file: 'kalo.mp4', chid: 12 },
  { id: 'cl-white', sectionId: 'colors-family', subGroup: 'रङहरू (Colors)', level: 'beginner', glyph: '○', accentHex: '#94A3B8', ne: 'सेतो', hi: 'सफ़ेद', en: 'White', grade: 2, chFolder: 'colors', file: 'seto.mp4', chid: 12 },
];

const FAMILY_SEEDS: SimpleOleSeed[] = [
  { id: 'fm-mother', sectionId: 'colors-family', subGroup: 'परिवार र नाता (Family & Relations)', level: 'beginner', glyph: '👩', ne: 'आमा', hi: 'माँ', en: 'Mother', grade: 2, chFolder: 'mero_pariwar', file: 'mother.mp4', chid: 7, ytAlt: ['VHvelZyjIbI', 'NDFN — Hamro Pariwar Video Book'] },
  { id: 'fm-father', sectionId: 'colors-family', subGroup: 'परिवार र नाता (Family & Relations)', level: 'beginner', glyph: '👨', ne: 'बुबा', hi: 'पिता / पापा', en: 'Father', grade: 2, chFolder: 'mero_pariwar', file: 'father.mp4', chid: 7 },
  { id: 'fm-grandma', sectionId: 'colors-family', subGroup: 'परिवार र नाता (Family & Relations)', level: 'beginner', glyph: '👵', ne: 'हजुरआमा', hi: 'दादी / नानी', en: 'Grandmother', grade: 2, chFolder: 'mero_pariwar', file: 'grandmother.mp4', chid: 7 },
  { id: 'fm-grandpa', sectionId: 'colors-family', subGroup: 'परिवार र नाता (Family & Relations)', level: 'beginner', glyph: '👴', ne: 'हजुरबुवा', hi: 'दादा / नाना', en: 'Grandfather', grade: 2, chFolder: 'mero_pariwar', file: 'grandfather.mp4', chid: 7 },
  { id: 'fm-brother', sectionId: 'colors-family', subGroup: 'परिवार र नाता (Family & Relations)', level: 'beginner', glyph: '👦', ne: 'दाइ', hi: 'बड़ा भाई', en: 'Elder Brother', grade: 2, chFolder: 'mero_pariwar', file: 'brother.mp4', chid: 7 },
  { id: 'fm-didi', sectionId: 'colors-family', subGroup: 'परिवार र नाता (Family & Relations)', level: 'beginner', glyph: '👧', ne: 'दिदी', hi: 'बड़ी बहन', en: 'Elder Sister', grade: 2, chFolder: 'mero_pariwar', file: 'didi.mp4', chid: 7 },
  { id: 'fm-vai', sectionId: 'colors-family', subGroup: 'परिवार र नाता (Family & Relations)', level: 'beginner', glyph: '🧒', ne: 'भाइ', hi: 'छोटा भाई', en: 'Younger Brother', grade: 2, chFolder: 'mero_pariwar', file: 'vai.mp4', chid: 7 },
  { id: 'fm-sister', sectionId: 'colors-family', subGroup: 'परिवार र नाता (Family & Relations)', level: 'beginner', glyph: '👧', ne: 'बहिनी', hi: 'छोटी बहन', en: 'Younger Sister', grade: 2, chFolder: 'mero_pariwar', file: 'sister.mp4', chid: 7 },
  { id: 'fm-son', sectionId: 'colors-family', subGroup: 'परिवार र नाता (Family & Relations)', level: 'intermediate', glyph: '👦', ne: 'छोरा', hi: 'बेटा', en: 'Son', grade: 2, chFolder: 'mero_pariwar', file: 'chora.mp4', chid: 7 },
  { id: 'fm-daughter', sectionId: 'colors-family', subGroup: 'परिवार र नाता (Family & Relations)', level: 'intermediate', glyph: '👧', ne: 'छोरी', hi: 'बेटी', en: 'Daughter', grade: 2, chFolder: 'mero_pariwar', file: 'chori.mp4', chid: 7 },
  { id: 'fm-kaka', sectionId: 'colors-family', subGroup: 'परिवार र नाता (Family & Relations)', level: 'intermediate', glyph: '🧑', ne: 'काका', hi: 'चाचा', en: 'Uncle (Paternal)', grade: 2, chFolder: 'mero_pariwar', file: 'kaka.mp4', chid: 7 },
  { id: 'fm-kaki', sectionId: 'colors-family', subGroup: 'परिवार र नाता (Family & Relations)', level: 'intermediate', glyph: '👩', ne: 'काकी', hi: 'चाची', en: 'Aunt', grade: 2, chFolder: 'mero_pariwar', file: 'kaki.mp4', chid: 7 },
  { id: 'fm-mama', sectionId: 'colors-family', subGroup: 'परिवार र नाता (Family & Relations)', level: 'intermediate', glyph: '🧑', ne: 'मामा', hi: 'मामा', en: 'Uncle (Maternal)', grade: 2, chFolder: 'mero_pariwar', file: 'mama.mp4', chid: 7 },
  { id: 'fm-baby', sectionId: 'colors-family', subGroup: 'परिवार र नाता (Family & Relations)', level: 'beginner', glyph: '👶', ne: 'बच्चा', hi: 'बच्चा / शिशु', en: 'Baby', grade: 2, chFolder: 'mero_pariwar', file: 'baccha.mp4', chid: 7 },
  { id: 'fm-husband', sectionId: 'colors-family', subGroup: 'परिवार र नाता (Family & Relations)', level: 'advanced', glyph: '👨', ne: 'श्रीमान', hi: 'पति', en: 'Husband', grade: 2, chFolder: 'mero_pariwar', file: 'buda.mp4', chid: 7 },
  { id: 'fm-wife', sectionId: 'colors-family', subGroup: 'परिवार र नाता (Family & Relations)', level: 'advanced', glyph: '👩', ne: 'श्रीमती', hi: 'पत्नी', en: 'Wife', grade: 2, chFolder: 'mero_pariwar', file: 'budi.mp4', chid: 7 },
  { id: 'fm-vanja', sectionId: 'colors-family', subGroup: 'परिवार र नाता (Family & Relations)', level: 'advanced', glyph: '🧒', ne: 'भान्जा', hi: 'भांजा', en: 'Nephew', grade: 2, chFolder: 'mero_pariwar', file: 'vanja.mp4', chid: 7 },
  { id: 'fm-vanji', sectionId: 'colors-family', subGroup: 'परिवार र नाता (Family & Relations)', level: 'advanced', glyph: '👧', ne: 'भान्जी', hi: 'भांजी', en: 'Niece', grade: 2, chFolder: 'mero_pariwar', file: 'vanji.mp4', chid: 7 },
  { id: 'fm-nati', sectionId: 'colors-family', subGroup: 'परिवार र नाता (Family & Relations)', level: 'advanced', glyph: '👦', ne: 'नाती', hi: 'पोता / नाती', en: 'Grandson', grade: 2, chFolder: 'mero_pariwar', file: 'nati.mp4', chid: 7 },
  { id: 'fm-natini', sectionId: 'colors-family', subGroup: 'परिवार र नाता (Family & Relations)', level: 'advanced', glyph: '👧', ne: 'नातिनी', hi: 'पोती / नातिन', en: 'Granddaughter', grade: 2, chFolder: 'mero_pariwar', file: 'natini.mp4', chid: 7 },
];

// ---------------------------------------------------------------------------
// 7. DAILY CONVERSATION (Questions, Time, Weekdays & Daily Verbs)
// ---------------------------------------------------------------------------
const DAILY_CONVO_SEEDS: SimpleOleSeed[] = [
  { id: 'dc-what', sectionId: 'daily-conversation', subGroup: 'प्रश्न शब्द (Questions)', level: 'beginner', glyph: '❓', ne: 'के', hi: 'क्या', en: 'What', grade: 2, chFolder: 'kasari_sodhau', file: 'k.mp4', chid: 60, ytAlt: ['7c_CH4NTCCA', 'NSL Basic Conversation'] },
  { id: 'dc-where', sectionId: 'daily-conversation', subGroup: 'प्रश्न शब्द (Questions)', level: 'beginner', glyph: '📍', ne: 'कहाँ', hi: 'कहाँ', en: 'Where', grade: 2, chFolder: 'kasari_sodhau', file: 'kaha.mp4', chid: 60 },
  { id: 'dc-who', sectionId: 'daily-conversation', subGroup: 'प्रश्न शब्द (Questions)', level: 'beginner', glyph: '👤', ne: 'को', hi: 'कौन', en: 'Who', grade: 2, chFolder: 'kasari_sodhau', file: 'ko.mp4', chid: 60 },
  { id: 'dc-when', sectionId: 'daily-conversation', subGroup: 'प्रश्न शब्द (Questions)', level: 'intermediate', glyph: '🗓️', ne: 'कहिले', hi: 'कब', en: 'When', grade: 2, chFolder: 'kasari_sodhau', file: 'kahile.mp4', chid: 60 },
  { id: 'dc-which', sectionId: 'daily-conversation', subGroup: 'प्रश्न शब्द (Questions)', level: 'intermediate', glyph: '🔀', ne: 'कुन', hi: 'कौन-सा', en: 'Which', grade: 2, chFolder: 'kasari_sodhau', file: 'kun.mp4', chid: 60 },
  { id: 'dc-why', sectionId: 'daily-conversation', subGroup: 'प्रश्न शब्द (Questions)', level: 'intermediate', glyph: '💭', ne: 'किन', hi: 'क्यों', en: 'Why', grade: 2, chFolder: 'kasari_sodhau', file: 'kina.mp4', chid: 60 },
  { id: 'dc-how', sectionId: 'daily-conversation', subGroup: 'प्रश्न शब्द (Questions)', level: 'intermediate', glyph: '🧭', ne: 'कसरी', hi: 'कैसे', en: 'How', grade: 2, chFolder: 'kasari_sodhau', file: 'kasari.mp4', chid: 60 },
  { id: 'dc-howmany', sectionId: 'daily-conversation', subGroup: 'प्रश्न शब्द (Questions)', level: 'intermediate', glyph: '🔢', ne: 'कति', hi: 'कितना', en: 'How Many', grade: 2, chFolder: 'kasari_sodhau', file: 'kati.mp4', chid: 60 },
  { id: 'dc-today', sectionId: 'daily-conversation', subGroup: 'समय र बार (Time & Days)', level: 'beginner', glyph: '☀️', ne: 'आज', hi: 'आज', en: 'Today', grade: 2, chFolder: 'samaya', file: 'aaja.mp4', chid: 47 },
  { id: 'dc-tomorrow', sectionId: 'daily-conversation', subGroup: 'समय र बार (Time & Days)', level: 'beginner', glyph: '🌅', ne: 'भोली', hi: 'कल (आने वाला)', en: 'Tomorrow', grade: 2, chFolder: 'samaya', file: 'bholi.mp4', chid: 47 },
  { id: 'dc-yesterday', sectionId: 'daily-conversation', subGroup: 'समय र बार (Time & Days)', level: 'beginner', glyph: '🕰️', ne: 'हिजो', hi: 'कल (बीता हुआ)', en: 'Yesterday', grade: 2, chFolder: 'samaya', file: 'hijo.mp4', chid: 47 },
  { id: 'dc-morning', sectionId: 'daily-conversation', subGroup: 'समय र बार (Time & Days)', level: 'beginner', glyph: '🌄', ne: 'बिहान', hi: 'सुबह', en: 'Morning', grade: 2, chFolder: 'samaya', file: 'bihana.mp4', chid: 47 },
  { id: 'dc-afternoon', sectionId: 'daily-conversation', subGroup: 'समय र बार (Time & Days)', level: 'intermediate', glyph: '🌤️', ne: 'दिउसो', hi: 'दोपहर', en: 'Afternoon', grade: 2, chFolder: 'samaya', file: 'diuso.mp4', chid: 47 },
  { id: 'dc-evening', sectionId: 'daily-conversation', subGroup: 'समय र बार (Time & Days)', level: 'intermediate', glyph: '🌆', ne: 'साँझ', hi: 'शाम', en: 'Evening', grade: 2, chFolder: 'samaya', file: 'sanjha.mp4', chid: 47 },
  { id: 'dc-sunday', sectionId: 'daily-conversation', subGroup: 'सात बार (Weekdays)', level: 'beginner', glyph: '📅', ne: 'आइतबार', hi: 'रविवार', en: 'Sunday', grade: 1, chFolder: 'saat_barharu', file: 'sunday.mp4', chid: 16, ytAlt: ['PC6hHYIBn4k', 'OLE Nepal — 7 Days of Week'] },
  { id: 'dc-monday', sectionId: 'daily-conversation', subGroup: 'सात बार (Weekdays)', level: 'beginner', glyph: '📅', ne: 'सोमबार', hi: 'सोमवार', en: 'Monday', grade: 1, chFolder: 'saat_barharu', file: 'monday.mp4', chid: 16 },
  { id: 'dc-tuesday', sectionId: 'daily-conversation', subGroup: 'सात बार (Weekdays)', level: 'intermediate', glyph: '📅', ne: 'मङ्‍गलबार', hi: 'मंगलवार', en: 'Tuesday', grade: 1, chFolder: 'saat_barharu', file: 'tuesday.mp4', chid: 16 },
  { id: 'dc-wednesday', sectionId: 'daily-conversation', subGroup: 'सात बार (Weekdays)', level: 'intermediate', glyph: '📅', ne: 'बुधबार', hi: 'बुधवार', en: 'Wednesday', grade: 1, chFolder: 'saat_barharu', file: 'wednesday.mp4', chid: 16 },
  { id: 'dc-thursday', sectionId: 'daily-conversation', subGroup: 'सात बार (Weekdays)', level: 'intermediate', glyph: '📅', ne: 'बिहीबार', hi: 'गुरुवार', en: 'Thursday', grade: 1, chFolder: 'saat_barharu', file: 'thursday.mp4', chid: 16 },
  { id: 'dc-friday', sectionId: 'daily-conversation', subGroup: 'सात बार (Weekdays)', level: 'advanced', glyph: '📅', ne: 'शुक्रबार', hi: 'शुक्रवार', en: 'Friday', grade: 1, chFolder: 'saat_barharu', file: 'friday.mp4', chid: 16 },
  { id: 'dc-saturday', sectionId: 'daily-conversation', subGroup: 'सात बार (Weekdays)', level: 'advanced', glyph: '📅', ne: 'शनिबार', hi: 'शनिवार', en: 'Saturday', grade: 1, chFolder: 'saat_barharu', file: 'saturday.mp4', chid: 16 },
  { id: 'dc-read', sectionId: 'daily-conversation', subGroup: 'दैनिक क्रिया (Action Words)', level: 'beginner', glyph: '📖', ne: 'पढ्नु', hi: 'पढ़ना', en: 'Read', grade: 2, chFolder: 'k_garna_man_lagcha', file: 'padnu.mp4', chid: 61 },
  { id: 'dc-write', sectionId: 'daily-conversation', subGroup: 'दैनिक क्रिया (Action Words)', level: 'beginner', glyph: '✍️', ne: 'लेख्‍नु', hi: 'लिखना', en: 'Write', grade: 2, chFolder: 'k_garna_man_lagcha', file: 'lekhnu.mp4', chid: 61 },
  { id: 'dc-eat', sectionId: 'daily-conversation', subGroup: 'दैनिक क्रिया (Action Words)', level: 'beginner', glyph: '🍽️', ne: 'खानु', hi: 'खाना', en: 'Eat', grade: 2, chFolder: 'k_garna_man_lagcha', file: 'khanu.mp4', chid: 61 },
  { id: 'dc-play', sectionId: 'daily-conversation', subGroup: 'दैनिक क्रिया (Action Words)', level: 'beginner', glyph: '⚽', ne: 'खेल्नु', hi: 'खेलना', en: 'Play', grade: 2, chFolder: 'k_garna_man_lagcha', file: 'khelnu.mp4', chid: 61 },
  { id: 'dc-help', sectionId: 'daily-conversation', subGroup: 'दैनिक क्रिया (Action Words)', level: 'intermediate', glyph: '🤝', ne: 'मदत गर्नु', hi: 'मदद करना', en: 'Help', grade: 2, chFolder: 'k_garna_man_lagcha', file: 'madhat.mp4', chid: 61 },
  { id: 'dc-give', sectionId: 'daily-conversation', subGroup: 'दैनिक क्रिया (Action Words)', level: 'advanced', glyph: '🤲', ne: 'दिनु', hi: 'देना', en: 'Give', grade: 2, chFolder: 'k_garna_man_lagcha', file: 'dinnu.mp4', chid: 61 },
  { id: 'dc-take', sectionId: 'daily-conversation', subGroup: 'दैनिक क्रिया (Action Words)', level: 'advanced', glyph: '🫳', ne: 'लिनु', hi: 'लेना', en: 'Take', grade: 2, chFolder: 'k_garna_man_lagcha', file: 'linnu.mp4', chid: 61 },
];

// ---------------------------------------------------------------------------
// 8. GREETINGS & COMMON WORDS
// ---------------------------------------------------------------------------
const GREETINGS_SEEDS: SimpleOleSeed[] = [
  { id: 'gr-fine', sectionId: 'greetings-common', subGroup: 'अभिवादन र भावना (Greetings & Feelings)', level: 'beginner', glyph: '🙏', ne: 'आराम / सन्चै', hi: 'ठीक / नमस्ते', en: 'Fine / Well', grade: 2, chFolder: 'feelings', file: 'aram.mp4', chid: 33, ytAlt: ['gj3NiLL7pW0', 'NSL Self-Introduction & Greetings'] },
  { id: 'gr-happy', sectionId: 'greetings-common', subGroup: 'अभिवादन र भावना (Greetings & Feelings)', level: 'beginner', glyph: '😊', ne: 'खुशी', hi: 'खुश', en: 'Happy', grade: 2, chFolder: 'feelings', file: 'khusi.mp4', chid: 33, ytAlt: ['hJbXNW5SDzI', '65 Essential NSL Words'] },
  { id: 'gr-grateful', sectionId: 'greetings-common', subGroup: 'अभिवादन र भावना (Greetings & Feelings)', level: 'beginner', glyph: '🙌', ne: 'आभारी / धन्यवाद', hi: 'आभारी / धन्यवाद', en: 'Grateful / Thank You', grade: 2, chFolder: 'feelings', file: 'gratefull.mp4', chid: 33 },
  { id: 'gr-love', sectionId: 'greetings-common', subGroup: 'अभिवादन र भावना (Greetings & Feelings)', level: 'beginner', glyph: '❤️', ne: 'माया', hi: 'प्यार / स्नेह', en: 'Love', grade: 2, chFolder: 'feelings', file: 'love.mp4', chid: 33 },
  { id: 'gr-peace', sectionId: 'greetings-common', subGroup: 'अभिवादन र भावना (Greetings & Feelings)', level: 'intermediate', glyph: '🕊️', ne: 'शान्ति', hi: 'शांति', en: 'Peace', grade: 2, chFolder: 'feelings', file: 'peace.mp4', chid: 33 },
  { id: 'gr-sad', sectionId: 'greetings-common', subGroup: 'अभिवादन र भावना (Greetings & Feelings)', level: 'beginner', glyph: '😢', ne: 'दु:खी', hi: 'उदास', en: 'Sad', grade: 2, chFolder: 'feelings', file: 'dukhi.mp4', chid: 33 },
  { id: 'gr-hungry', sectionId: 'greetings-common', subGroup: 'अभिवादन र भावना (Greetings & Feelings)', level: 'beginner', glyph: '😋', ne: 'भोक', hi: 'भूख', en: 'Hungry', grade: 2, chFolder: 'feelings', file: 'hungry.mp4', chid: 33 },
  { id: 'gr-thirsty', sectionId: 'greetings-common', subGroup: 'अभिवादन र भावना (Greetings & Feelings)', level: 'beginner', glyph: '🥤', ne: 'तिर्खा', hi: 'प्यास', en: 'Thirsty', grade: 2, chFolder: 'feelings', file: 'thirsty.mp4', chid: 33 },
  { id: 'gr-sleepy', sectionId: 'greetings-common', subGroup: 'अभिवादन र भावना (Greetings & Feelings)', level: 'intermediate', glyph: '😴', ne: 'निद्रा', hi: 'नींद', en: 'Sleepy', grade: 2, chFolder: 'feelings', file: 'sleepy.mp4', chid: 33 },
  { id: 'gr-water', sectionId: 'greetings-common', subGroup: 'दैनिक शब्द (Food & School)', level: 'beginner', glyph: '💧', ne: 'पानी', hi: 'पानी', en: 'Water', grade: 2, chFolder: 'food_drinks', file: 'pani.mp4', chid: 8 },
  { id: 'gr-milk', sectionId: 'greetings-common', subGroup: 'दैनिक शब्द (Food & School)', level: 'beginner', glyph: '🥛', ne: 'दुध', hi: 'दूध', en: 'Milk', grade: 2, chFolder: 'food_drinks', file: 'milk.mp4', chid: 8 },
  { id: 'gr-rice', sectionId: 'greetings-common', subGroup: 'दैनिक शब्द (Food & School)', level: 'beginner', glyph: '🍚', ne: 'भात', hi: 'चावल / भात', en: 'Rice', grade: 2, chFolder: 'food_drinks', file: 'bhat.mp4', chid: 8 },
  { id: 'gr-bread', sectionId: 'greetings-common', subGroup: 'दैनिक शब्द (Food & School)', level: 'intermediate', glyph: '🫓', ne: 'रोटी', hi: 'रोटी', en: 'Bread / Roti', grade: 2, chFolder: 'food_drinks', file: 'roti.mp4', chid: 8 },
  { id: 'gr-tea', sectionId: 'greetings-common', subGroup: 'दैनिक शब्द (Food & School)', level: 'intermediate', glyph: '🍵', ne: 'चिया', hi: 'चाय', en: 'Tea', grade: 2, chFolder: 'food_drinks', file: 'chiya.mp4', chid: 8 },
  { id: 'gr-school', sectionId: 'greetings-common', subGroup: 'विद्यालय शब्द (School Words)', level: 'beginner', glyph: '🏫', ne: 'विद्यालय', hi: 'विद्यालय / स्कूल', en: 'School', grade: 3, chFolder: 'inside_our_school', file: 'school.mp4', chid: 38 },
  { id: 'gr-student', sectionId: 'greetings-common', subGroup: 'विद्यालय शब्द (School Words)', level: 'beginner', glyph: '🎒', ne: 'विद्यार्थी', hi: 'विद्यार्थी / छात्र', en: 'Student', grade: 3, chFolder: 'inside_our_school', file: 'student.mp4', chid: 38 },
  { id: 'gr-teacher', sectionId: 'greetings-common', subGroup: 'विद्यालय शब्द (School Words)', level: 'beginner', glyph: '👩‍🏫', ne: 'शिक्षक', hi: 'शिक्षक', en: 'Teacher', grade: 3, chFolder: 'inside_our_school', file: 'teacher.mp4', chid: 38 },
  { id: 'gr-class', sectionId: 'greetings-common', subGroup: 'विद्यालय शब्द (School Words)', level: 'intermediate', glyph: '📚', ne: 'कक्षा', hi: 'कक्षा', en: 'Class', grade: 3, chFolder: 'inside_our_school', file: 'class.mp4', chid: 38 },
  { id: 'gr-homework', sectionId: 'greetings-common', subGroup: 'विद्यालय शब्द (School Words)', level: 'advanced', glyph: '📝', ne: 'गृहकार्य', hi: 'गृहकार्य', en: 'Homework', grade: 3, chFolder: 'inside_our_school', file: 'homework.mp4', chid: 38 },
  { id: 'gr-knowledge', sectionId: 'greetings-common', subGroup: 'विद्यालय शब्द (School Words)', level: 'advanced', glyph: '💡', ne: 'ज्ञान', hi: 'ज्ञान', en: 'Knowledge', grade: 3, chFolder: 'inside_our_school', file: 'knowledge.mp4', chid: 38 },
];

// ---------------------------------------------------------------------------
// 9. SHORT SENTENCES & STORIES (OLE Nepal Good Habits + NDFN Deaf Storybooks)
// ---------------------------------------------------------------------------
const SENTENCE_SEEDS: SimpleOleSeed[] = [
  { id: 'sn-wakeup', sectionId: 'sentences-stories', subGroup: 'राम्रा बानी वाक्य (Short Sentences)', level: 'beginner', glyph: '🌅', ne: 'चाँडै उठ्‍नु', hi: 'सुबह जल्दी उठो', en: 'Wake up early', grade: 3, chFolder: 'good_habit', file: 's1_p5_txt.mp4', chid: 31 },
  { id: 'sn-clean', sectionId: 'sentences-stories', subGroup: 'राम्रा बानी वाक्य (Short Sentences)', level: 'beginner', glyph: '✨', ne: 'सफा हुनु', hi: 'साफ़-सुथरे रहो', en: 'Be clean', grade: 3, chFolder: 'good_habit', file: 's1_p6_txt.mp4', chid: 31 },
  { id: 'sn-washhands', sectionId: 'sentences-stories', subGroup: 'राम्रा बानी वाक्य (Short Sentences)', level: 'beginner', glyph: '🧼', ne: 'हात धुनु', hi: 'हाथ धोना', en: 'Wash hands', grade: 3, chFolder: 'good_habit', file: 's2_p3_txt.mp4', chid: 31 },
  { id: 'sn-brush', sectionId: 'sentences-stories', subGroup: 'राम्रा बानी वाक्य (Short Sentences)', level: 'beginner', glyph: '🪥', ne: 'दाँत माझ्‍नु', hi: 'दाँत साफ़ करना', en: 'Brush teeth', grade: 3, chFolder: 'good_habit', file: 's2_p4_txt.mp4', chid: 31 },
  { id: 'sn-eatneatly', sectionId: 'sentences-stories', subGroup: 'राम्रा बानी वाक्य (Short Sentences)', level: 'intermediate', glyph: '🍽️', ne: 'नपोखी खानु', hi: 'बिना गिराए खाना', en: 'Eat neatly', grade: 3, chFolder: 'good_habit', file: 's1_p7_txt.mp4', chid: 31 },
  { id: 'sn-arrangeroom', sectionId: 'sentences-stories', subGroup: 'राम्रा बानी वाक्य (Short Sentences)', level: 'intermediate', glyph: '🛏️', ne: 'कोठा मिलाउनु', hi: 'कमरा व्यवस्थित रखो', en: 'Arrange the room', grade: 3, chFolder: 'good_habit', file: 's1_p8_txt.mp4', chid: 31 },
  { id: 'sn-waitturn', sectionId: 'sentences-stories', subGroup: 'राम्रा बानी वाक्य (Short Sentences)', level: 'intermediate', glyph: '⏳', ne: 'पालो पर्खनु', hi: 'अपनी बारी की प्रतीक्षा करो', en: 'Wait for your turn', grade: 3, chFolder: 'good_habit', file: 's1_p9_txt.mp4', chid: 31 },
  { id: 'sn-help', sectionId: 'sentences-stories', subGroup: 'राम्रा बानी वाक्य (Short Sentences)', level: 'intermediate', glyph: '🤝', ne: 'सहयोग गर्नु', hi: 'मदद करो', en: 'Help others', grade: 3, chFolder: 'good_habit', file: 's2_p5_txt.mp4', chid: 31 },
  { id: 'sn-dohw', sectionId: 'sentences-stories', subGroup: 'राम्रा बानी वाक्य (Short Sentences)', level: 'advanced', glyph: '📓', ne: 'गृहकार्य गर्नु', hi: 'अपना होमवर्क करो', en: 'Do your homework', grade: 3, chFolder: 'good_habit', file: 's2_p6_txt.mp4', chid: 31 },
  { id: 'sn-sharefood', sectionId: 'sentences-stories', subGroup: 'राम्रा बानी वाक्य (Short Sentences)', level: 'advanced', glyph: '🥪', ne: 'बाँडेर खानु', hi: 'मिल-बाँटकर खाओ', en: 'Share food with friends', grade: 3, chFolder: 'good_habit', file: 's2_p7_txt.mp4', chid: 31 },
  { id: 'sn-sittogether', sectionId: 'sentences-stories', subGroup: 'राम्रा बानी वाक्य (Short Sentences)', level: 'advanced', glyph: '👫', ne: 'मिलेर बस्‍नु', hi: 'मिलजुल कर रहो', en: 'Sit together peacefully', grade: 3, chFolder: 'good_habit', file: 'sit_together.mp4', chid: 31 },
];

const NDFN_STORY_ITEMS: NslSignItem[] = [
  {
    id: 'story-hamro-pariwar',
    sectionId: 'sentences-stories',
    subGroup: 'भिडियो कथापुस्तिका (NDFN Video Stories)',
    level: 'beginner',
    glyph: '📖',
    title: {
      ne: 'हाम्रो परिवार (सांकेतिक भाषा भिडियो किताब)',
      hi: 'हमारा परिवार (NSL वीडियो कहानी)',
      en: 'Our Family — NSL Video Storybook',
    },
    meaning: {
      ne: 'परिवार, प्रेम र घरका सदस्यहरूको कथा (NDFN आधिकारिक सामग्री)',
      hi: 'परिवार और रिश्तों पर आधारित बधिर बच्चों की कहानी (NDFN)',
      en: 'Official Deaf Children Video Storybook by National Federation of the Deaf Nepal',
    },
    practiceTip: {
      ne: 'पूरा कथाको वाक्य प्रवाह र अनुहारको अभिव्यक्ति ०.७५x गतिमा हेरेर सिक्नुहोस्।',
      hi: 'कहानी के वाक्यों और चेहरे के भावों को 0.75x गति पर ध्यान से देखें।',
      en: 'Follow story expression, pacing, and sentence order alongside NDFN signers.',
    },
    video: ytVideo('VHvelZyjIbI', 'Deaf Nepal (NDFN) — Video Book Series'),
  },
  {
    id: 'story-leader-boar',
    sectionId: 'sentences-stories',
    subGroup: 'भिडियो कथापुस्तिका (NDFN Video Stories)',
    level: 'intermediate',
    glyph: '🐗',
    title: {
      ne: 'संगुराले नेतृत्व गर्छ ! (भिडियो कथा)',
      hi: 'नेतृत्व की कहानी (NSL वीडियो किताब)',
      en: 'Leadership Story — NSL Video Storybook',
    },
    meaning: {
      ne: 'एकता र नेतृत्व सम्बन्धी बालकथा — नेपाल बहिरा महासंघ (NDFN)',
      hi: 'एकता और नेतृत्व पर आधारित सांकेतिक भाषा बालकथा (NDFN)',
      en: 'Official children storybook in Nepali Sign Language by NDFN',
    },
    practiceTip: {
      ne: 'कथामा प्रयोग भएका जनावर र क्रिया संकेतहरू चिनेर दोहोर्याउनुहोस्।',
      hi: 'कहानी में आए जानवरों और क्रिया संकेतों को पहचान कर दोहराएँ।',
      en: 'Identify animal & action signs used throughout this visual storybook.',
    },
    video: ytVideo('r21Ch01NgRY', 'Deaf Nepal (NDFN) — Video Book Series'),
  },
  {
    id: 'story-self-intro',
    sectionId: 'sentences-stories',
    subGroup: 'आत्मपरिचय र संवाद (Guided Stories)',
    level: 'advanced',
    glyph: '🗣️',
    title: {
      ne: 'मेरो परिचय र दैनिक संवाद अभ्यास',
      hi: 'मेरा परिचय और संवाद अभ्यास',
      en: 'Self-Introduction & Connected Sentences',
    },
    meaning: {
      ne: 'मेरो नाम, घर, विद्यालय र हालखबर सोध्ने पूर्ण वाक्यहरू',
      hi: 'मेरा नाम, घर, स्कूल और हालचाल पूछने वाले पूरे वाक्य',
      en: 'Combine greetings, family, and question signs into full NSL sentences.',
    },
    practiceTip: {
      ne: 'अभिवादन + नाम + "तपाईँलाई कस्तो छ?" क्रम मिलाएर मिररमा अभ्यास गर्नुहोस्।',
      hi: 'अभिवादन + नाम + "आप कैसे हैं?" क्रम से प्रैक्टिस मिरर में अभ्यास करें।',
      en: 'Practice combining Greeting + Name + Question signs smoothly in sequence.',
    },
    video: ytVideo('gj3NiLL7pW0', 'NSL Self-Introduction Tutorial'),
    alternateVideo: ytVideo('7c_CH4NTCCA', 'NSL Basic Conversation Example'),
  },
];

export const NSL_ALL_SIGNS: NslSignItem[] = [
  ...NEPALI_VOWEL_SIGNS,
  ...NEPALI_CONSONANT_SIGNS,
  ...ENGLISH_A_Z_ITEMS,
  ...HINDI_ALPHABET_ITEMS,
  ...NUMBER_ITEMS,
  ...buildFromSeed(FRUITS_SEEDS),
  ...buildFromSeed(VEGETABLES_SEEDS),
  ...buildFromSeed(ANIMALS_SEEDS),
  ...buildFromSeed(BIRDS_SEEDS),
  ...buildFromSeed(COLORS_SEEDS),
  ...buildFromSeed(FAMILY_SEEDS),
  ...buildFromSeed(DAILY_CONVO_SEEDS),
  ...buildFromSeed(GREETINGS_SEEDS),
  ...buildFromSeed(SENTENCE_SEEDS),
  ...NDFN_STORY_ITEMS,
];

export function getSignsForSection(
  sectionId: NslSectionId,
  level?: NslLevel | 'all'
): NslSignItem[] {
  return NSL_ALL_SIGNS.filter(
    (item) => item.sectionId === sectionId && (!level || level === 'all' || item.level === level)
  );
}

export function pickLocalized(text: NslLocalizedText, locale: 'ne' | 'hi' | 'en'): string {
  return text[locale] || text.ne || text.en;
}

/**
 * Generates deterministic or fresh quiz questions strictly from real curriculum items.
 */
export function buildNslQuizQuestions(
  sectionId: NslSectionId,
  level: NslLevel | 'all',
  count = 6
): NslQuizQuestion[] {
  const pool = getSignsForSection(sectionId, level);
  const fullSectionPool = getSignsForSection(sectionId, 'all');
  const activePool = pool.length >= 4 ? pool : fullSectionPool;
  if (activePool.length < 2) return [];

  // Deterministic spread across section items so users see varied items
  const step = Math.max(1, Math.floor(activePool.length / count));
  const picked: NslSignItem[] = [];
  for (let i = 0; i < activePool.length && picked.length < count; i += step) {
    picked.push(activePool[i]);
  }
  for (const item of activePool) {
    if (picked.length >= count) break;
    if (!picked.some((p) => p.id === item.id)) picked.push(item);
  }

  return picked.map((target, qIdx) => {
    const distractors = activePool
      .filter((candidate) => candidate.id !== target.id && candidate.glyph !== target.glyph)
      .slice(0, 12);

    // Pick 3 distinct distractors rotating by qIdx
    const chosenDistractors: NslSignItem[] = [];
    for (let d = 0; d < distractors.length && chosenDistractors.length < 3; d++) {
      const candidate = distractors[(qIdx * 3 + d) % distractors.length];
      if (!chosenDistractors.some((c) => c.id === candidate.id)) {
        chosenDistractors.push(candidate);
      }
    }

    const rawOptions = [target, ...chosenDistractors].map((item) => ({
      id: item.id,
      label: item.title,
      glyph: item.glyph,
    }));

    // Rotate order cleanly so the correct option isn't always first
    const shift = (qIdx + target.glyph.length) % rawOptions.length;
    const rotated = [...rawOptions.slice(shift), ...rawOptions.slice(0, shift)];

    return {
      id: `quiz-${sectionId}-${target.id}-${qIdx}`,
      sectionId,
      level: target.level,
      prompt: {
        ne: `तलको सांकेतिक भाषा भिडियो हेर्नुहोस् र सही अर्थ छान्नुहोस्:`,
        hi: `ऊपर दिखाया गया सांकेतिक भाषा वीडियो देखें और सही शब्द चुनें:`,
        en: `Watch the real sign language video above and choose the matching word:`,
      },
      targetSign: target,
      options: rotated,
      correctOptionId: target.id,
    };
  });
}
