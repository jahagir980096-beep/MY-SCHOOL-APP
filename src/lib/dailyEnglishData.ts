import { DAILY_ENGLISH_PART_1 } from './dailyEnglishSentencesPart1';
import { DAILY_ENGLISH_PART_2 } from './dailyEnglishSentencesPart2';
import { DAILY_ENGLISH_PART_3 } from './dailyEnglishSentencesPart3';
import { DAILY_ENGLISH_PART_4 } from './dailyEnglishSentencesPart4';

export type DailySentenceCategoryId =
  | 'all'
  | 'chart-29'
  | 'saved'
  | 'core'
  | 'greetings'
  | 'polite'
  | 'home'
  | 'family'
  | 'school'
  | 'food'
  | 'shopping'
  | 'travel'
  | 'health'
  | 'time-weather'
  | 'phone-tech'
  | 'work'
  | 'friends'
  | 'questions'
  | 'advice'
  | 'commands';

export interface DailySentenceEntry {
  id: number; // 1..N
  nepali: string;
  english: string;
  pronunciationNe: string;
  urdu: string;
  category: Exclude<DailySentenceCategoryId, 'all' | 'chart-29' | 'saved'>;
  isFromChart29: boolean;
}

export interface DailySentenceCategoryMeta {
  id: Exclude<DailySentenceCategoryId, 'all' | 'chart-29' | 'saved'>;
  labelNe: string;
  labelEn: string;
  labelUr: string;
}

export interface DailySentenceLessonPack {
  index: number;
  start: number;
  end: number;
  label: string;
}

export const DAILY_SENTENCE_CATEGORIES: readonly DailySentenceCategoryMeta[] = [
  { id: 'core', labelNe: 'मुख्य वाक्य', labelEn: 'Core Daily', labelUr: 'بنیادی جملے' },
  { id: 'greetings', labelNe: 'अभिवादन र परिचय', labelEn: 'Greetings', labelUr: 'سلام و تعارف' },
  { id: 'polite', labelNe: 'विनम्र कुराकानी', labelEn: 'Polite Talk', labelUr: 'شائستہ گفتگو' },
  { id: 'home', labelNe: 'घर र दिनचर्या', labelEn: 'Home & Routine', labelUr: 'گھر اور معمول' },
  { id: 'family', labelNe: 'परिवार', labelEn: 'Family', labelUr: 'خاندان' },
  { id: 'school', labelNe: 'विद्यालय र पढाइ', labelEn: 'School & Study', labelUr: 'اسکول و تعلیم' },
  { id: 'food', labelNe: 'खाना र भान्सा', labelEn: 'Food & Kitchen', labelUr: 'کھانا اور باورچی خانہ' },
  { id: 'shopping', labelNe: 'बजार र किनमेल', labelEn: 'Shopping', labelUr: 'خریداری اور بازار' },
  { id: 'travel', labelNe: 'यात्रा र बाटो', labelEn: 'Travel & Directions', labelUr: 'سفر اور راستے' },
  { id: 'health', labelNe: 'स्वास्थ्य र आपत', labelEn: 'Health & Emergency', labelUr: 'صحت اور ایمرجنسی' },
  { id: 'time-weather', labelNe: 'समय र मौसम', labelEn: 'Time & Weather', labelUr: 'وقت اور موسم' },
  { id: 'phone-tech', labelNe: 'फोन र इन्टरनेट', labelEn: 'Phone & Tech', labelUr: 'فون اور انٹرنیٹ' },
  { id: 'work', labelNe: 'काम र अफिस', labelEn: 'Work & Office', labelUr: 'کام اور دفتر' },
  { id: 'friends', labelNe: 'साथी र समाज', labelEn: 'Friends & Social', labelUr: 'دوست اور معاشرہ' },
  { id: 'questions', labelNe: 'प्रश्न र उत्तर', labelEn: 'Questions & Replies', labelUr: 'سوالات و جوابات' },
  { id: 'advice', labelNe: 'सल्लाह र संस्कार', labelEn: 'Advice & Values', labelUr: 'نصیحت اور اقدار' },
  { id: 'commands', labelNe: 'छोटा आदेश र क्रिया', labelEn: 'Short Commands', labelUr: 'مختصر احکامات' },
];

const RAW_ALL = [
  ...DAILY_ENGLISH_PART_1,
  ...DAILY_ENGLISH_PART_2,
  ...DAILY_ENGLISH_PART_3,
  ...DAILY_ENGLISH_PART_4,
];

export const DAILY_ENGLISH_SENTENCES_1000: readonly DailySentenceEntry[] = RAW_ALL.map(
  (item, idx) => ({
    id: idx + 1,
    nepali: item[0],
    english: item[1],
    pronunciationNe: item[2],
    urdu: item[3],
    category: item[4] as DailySentenceEntry['category'],
    isFromChart29: idx < 29,
  })
);

export const DAILY_ENGLISH_TOTAL_COUNT = DAILY_ENGLISH_SENTENCES_1000.length;

export const DAILY_ENGLISH_CATEGORY_MAP = new Map<string, DailySentenceCategoryMeta>(
  DAILY_SENTENCE_CATEGORIES.map((c) => [c.id, c])
);

const PACK_SIZE = 100;
export const DAILY_ENGLISH_LESSON_PACKS: readonly DailySentenceLessonPack[] = Array.from(
  { length: Math.ceil(DAILY_ENGLISH_TOTAL_COUNT / PACK_SIZE) },
  (_, idx) => {
    const start = idx * PACK_SIZE + 1;
    const end = Math.min(DAILY_ENGLISH_TOTAL_COUNT, (idx + 1) * PACK_SIZE);
    return {
      index: idx,
      start,
      end,
      label: `${start}–${end}`,
    };
  }
);

export function getDailySentencePack(start: number, end: number): DailySentenceEntry[] {
  return DAILY_ENGLISH_SENTENCES_1000.filter((s) => s.id >= start && s.id <= end);
}

export function formatDailySentenceLine(entry: DailySentenceEntry): string {
  return `${entry.id}. ${entry.nepali} — ${entry.english} — (${entry.pronunciationNe})`;
}
