import type {
  BookLanguageCode,
  BookVerificationLabel,
  IslamicCategoryId,
  IslamicCategoryMeta,
} from '../types/islamicEducation';

export const ISLAMIC_CLASS_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

export const BOOK_LANGUAGE_OPTIONS: Array<{
  code: BookLanguageCode;
  label: string;
  nativeLabel: string;
  rtl: boolean;
}> = [
  { code: 'ar', label: 'Arabic', nativeLabel: 'العربية', rtl: true },
  { code: 'ur', label: 'Urdu', nativeLabel: 'اردو', rtl: true },
  { code: 'ne', label: 'Nepali', nativeLabel: 'नेपाली', rtl: false },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', rtl: false },
  { code: 'en', label: 'English', nativeLabel: 'English', rtl: false },
];

export const VERIFICATION_LABELS: BookVerificationLabel[] = [
  'Officially Verified',
  'Publisher Verified',
  'Parent Approved',
  'Proposed',
  'Awaiting Verification',
];

/**
 * All 18 Islamic Education Subject & Book Categories.
 * NOTE: These are organizational categories so Parents can configure
 * verified class-wise curricula via Parent Book Management.
 */
export const ISLAMIC_EDUCATION_CATEGORIES: IslamicCategoryMeta[] = [
  {
    id: 'noorani-qaida',
    order: 1,
    nameEn: 'Noorani Qaida',
    nameNe: 'नूरानी कायदा',
    nameArUr: 'نورانی قاعدہ',
    descriptionEn: 'Arabic letters, Makhraj, Harakat, Tanween, Sukoon & Tajweed foundation.',
    descriptionNe: 'अरबी अक्षर, मखरज, हरकत, तन्वीन र तजवीदको आधारभूत अभ्यास।',
    rtlPrimary: true,
  },
  {
    id: 'quran-sharif',
    order: 2,
    nameEn: 'Quran Sharif',
    nameNe: 'कुरआन शरीफ',
    nameArUr: 'القرآن الكريم',
    descriptionEn: 'Complete Holy Quran Uthmani Arabic script with full Harakat & Tajweed marks.',
    descriptionNe: 'सम्पू्र्ण पवित्र कुरआन शरीफ — प्रामाणिक अरबी लिपि र हरकत सहित।',
    rtlPrimary: true,
  },
  {
    id: 'amma-para',
    order: 3,
    nameEn: 'Amma Para',
    nameNe: 'अम्मा पारा (३०औँ पारा)',
    nameArUr: 'عمّ پارہ (جزء عمّ)',
    descriptionEn: '30th Juz of the Holy Quran (Surah An-Naba 78 to Surah An-Nas 114).',
    descriptionNe: 'पवित्र कुरआनको ३०औँ पारा (सूरह अन-नबा देखि सूरह अन-नास सम्म)।',
    rtlPrimary: true,
  },
  {
    id: 'urdu-reading-writing',
    order: 4,
    nameEn: 'Urdu Reading and Writing',
    nameNe: 'उर्दू पठन र लेखन',
    nameArUr: 'اردو خواندگی و تحریر',
    descriptionEn: 'Urdu Nastaliq alphabet (Alif to Yeh), joined forms, reading & handwriting.',
    descriptionNe: 'उर्दू अक्षर (अलिफ देखि ये), जोडेर पढ्ने र लेख्ने अभ्यास।',
    rtlPrimary: true,
  },
  {
    id: 'arabic-reading-writing',
    order: 5,
    nameEn: 'Arabic Reading and Writing',
    nameNe: 'अरबी पठन र लेखन',
    nameArUr: 'القراءة والكتابة العربية',
    descriptionEn: 'Arabic script reading, writing practice, vocabulary & grammar basics.',
    descriptionNe: 'अरबी भाषा पढ्ने, लेख्ने र आधारभूत शब्दभण्डार अभ्यास।',
    rtlPrimary: true,
  },
  {
    id: 'sachcha-deen',
    order: 6,
    nameEn: 'Sachcha Deen',
    nameNe: 'सच्चा दीन',
    nameArUr: 'سچا دین',
    descriptionEn: 'Parent-configurable verified Sachcha Deen syllabus books by class.',
    descriptionNe: 'अभिभावकद्वारा प्रमाणित सच्चा दीनका किताबहरू।',
    rtlPrimary: true,
  },
  {
    id: 'taleem-ul-islam',
    order: 7,
    nameEn: 'Taleem-ul-Islam',
    nameNe: 'तालीमुल इस्लाम',
    nameArUr: 'تعلیم الاسلام',
    descriptionEn: 'Parent-configurable verified Taleem-ul-Islam textbooks (Parts 1–4).',
    descriptionNe: 'प्रमाणित तालीमुल इस्लाम पाठ्यपुस्तकहरू (भाग १–४)।',
    rtlPrimary: true,
  },
  {
    id: 'basic-aqaid',
    order: 8,
    nameEn: 'Basic Islamic Beliefs (Aqaid)',
    nameNe: 'आधारभूत इस्लामी अकीदा',
    nameArUr: 'بنیادی اسلامی عقائد',
    descriptionEn: 'Foundational Islamic beliefs (Tawheed, Risalah, Akhirah) from verified books.',
    descriptionNe: 'तौहीद, रिसालत र आखिरत सम्बन्धी प्रमाणित आधारभूत अकीदा।',
    rtlPrimary: false,
  },
  {
    id: 'islamic-fiqh-masail',
    order: 9,
    nameEn: 'Islamic Fiqh and Masail',
    nameNe: 'इस्लामी फिक्ह र मसाइल',
    nameArUr: 'اسلامی فقہ و مسائل',
    descriptionEn: 'Verified Islamic jurisprudence & everyday practical guidance configured in Parent Book Management.',
    descriptionNe: 'दैनिक जीवनका प्रमाणित इस्लामी फिक्ह र मसाइलका किताबहरू।',
    rtlPrimary: false,
  },
  {
    id: 'namaz-wudu',
    order: 10,
    nameEn: 'Namaz and Wudu',
    nameNe: 'नमाज र वुजु',
    nameArUr: 'نماز اور وضو',
    descriptionEn: 'Verified step-by-step Wudu, Taharah & Salah guidebooks.',
    descriptionNe: 'वुजु, तहारत र नमाज सिक्ने प्रमाणित किताबहरू।',
    rtlPrimary: true,
  },
  {
    id: 'daily-masnoon-duas',
    order: 11,
    nameEn: 'Daily Masnoon Duas',
    nameNe: 'दैनिक मसनून दुआहरू',
    nameArUr: 'روزمرہ مسنون دعائیں',
    descriptionEn: 'Authenticated daily prophetic supplications with translations.',
    descriptionNe: 'दैनिक जीवनमा पढिने प्रमाणित मसनून दुआहरू अनुवाद सहित।',
    rtlPrimary: true,
  },
  {
    id: 'seerat-un-nabi',
    order: 12,
    nameEn: 'Seerat-un-Nabi',
    nameNe: 'सीरतुन-नबी ﷺ',
    nameArUr: 'سیرت النبی ﷺ',
    descriptionEn: 'Authentic biography of Prophet Muhammad ﷺ from verified texts.',
    descriptionNe: 'हजरत मुहम्मद ﷺ को प्रमाणित जीवनी (सीरत) अध्ययन।',
    rtlPrimary: false,
  },
  {
    id: 'islamic-history',
    order: 13,
    nameEn: 'Islamic History',
    nameNe: 'इस्लामी इतिहास',
    nameArUr: 'تاریخِ اسلام',
    descriptionEn: 'Verified Islamic history textbooks configured class-wise.',
    descriptionNe: 'कक्षा अनुसार प्रमाणित इस्लामी इतिहासका पाठ्यपुस्तकहरू।',
    rtlPrimary: false,
  },
  {
    id: 'basic-hadith',
    order: 14,
    nameEn: 'Basic Hadith',
    nameNe: 'आधारभूत हदीस',
    nameArUr: 'بنیادی احادیث',
    descriptionEn: 'Selected authentic Hadith collections uploaded & verified by scholars/Parent.',
    descriptionNe: 'प्रमाणित हदीस संग्रह (अभिभावकद्वारा प्रमाणित)।',
    rtlPrimary: true,
  },
  {
    id: 'islamic-akhlaq',
    order: 15,
    nameEn: 'Islamic Akhlaq',
    nameNe: 'इस्लामी अख्लाक र आदाब',
    nameArUr: 'اسلامی اخلاق و آداب',
    descriptionEn: 'Islamic manners, respect for parents & teachers, honesty and character.',
    descriptionNe: 'मातापिता र गुरुजनको सम्मान, सत्यता र असल आचरण।',
    rtlPrimary: false,
  },
  {
    id: 'quran-translation',
    order: 16,
    nameEn: 'Quran Translation',
    nameNe: 'कुरआन अनुवाद (नेपाली)',
    nameArUr: 'ترجمہ قرآن',
    descriptionEn: 'Authentic word-by-word & verse-by-verse Quran translation in Nepali & other languages.',
    descriptionNe: 'पवित्र कुरआनको प्रामाणिक नेपाली तथा अन्य भाषामा अनुवाद।',
    rtlPrimary: false,
  },
  {
    id: 'basic-tafsir',
    order: 17,
    nameEn: 'Basic Tafsir',
    nameNe: 'आधारभूत तफसीर',
    nameArUr: 'بنیادی تفسیر',
    descriptionEn: 'Verified Quranic explanation books configured for higher Islamic classes.',
    descriptionNe: 'माथिल्लो कक्षाका लागि प्रमाणित तफसीरका किताबहरू।',
    rtlPrimary: false,
  },
  {
    id: 'advanced-islamic-studies',
    order: 18,
    nameEn: 'Advanced Islamic Studies',
    nameNe: 'उच्च इस्लामी अध्ययन',
    nameArUr: 'اعلیٰ اسلامی علوم',
    descriptionEn: 'Higher-level Islamic curriculum books configured via Parent Book Management.',
    descriptionNe: 'उच्च कक्षाका लागि अभिभावकद्वारा व्यवस्थित इस्लामी किताबहरू।',
    rtlPrimary: false,
  },
];

export function getIslamicCategoryById(id: string): IslamicCategoryMeta | undefined {
  return ISLAMIC_EDUCATION_CATEGORIES.find((c) => c.id === id);
}

export function getIslamicCategoryName(id: IslamicCategoryId, lang: 'ne' | 'en' = 'en'): string {
  const meta = getIslamicCategoryById(id);
  if (!meta) return id;
  return lang === 'ne' ? meta.nameNe : meta.nameEn;
}

export function formatBytesReadable(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function isRtlLanguage(code: BookLanguageCode): boolean {
  return code === 'ar' || code === 'ur';
}
