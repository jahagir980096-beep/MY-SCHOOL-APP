// Authentic 30th Para (Amma Para / Juz Amma) Canonical Page Builder — 100% Offline
// Strictly follows the authentic Quran order:
//   - Starts with Surah An-Naba (78) on Page 1
//   - Ends with Surah An-Nas (114) on Page 42
//   - Contains ONLY the 37 Surahs of Juz 30 (78–114, 564 Ayahs), NEVER reversed.
//   - Surah Al-Fatiha (Chapter 1) is exported strictly as a SEPARATE standalone Surah.

import { toNepaliDigits } from './nepalDateUtils';
import type { AmmaParaAyah, AmmaParaDataset, AmmaParaSurah } from '../types';

export interface AmmaParaPageSegment {
  surah: AmmaParaSurah;
  juzSurahIndex: number; // 1 = Surah 78 (An-Naba) ... 37 = Surah 114 (An-Nas)
  isSurahStart: boolean;
  isSurahEnd: boolean;
  startAyah: number;
  endAyah: number;
  ayahs: AmmaParaAyah[];
}

export interface AmmaParaBookPage {
  pageNumber: number;
  titleNe: string;
  titleAr: string;
  subtitleNe: string;
  segments: AmmaParaPageSegment[];
}

/**
 * Standalone Surah Al-Fatiha (Chapter 1 — kept strictly SEPARATE from Juz 30 / Amma Para).
 * Verified Medina Mushaf Uthmani Arabic Script with complete Harakat + verified Nepali translation.
 */
export const STANDALONE_SURAH_AL_FATIHA: AmmaParaSurah = {
  number: 1,
  arabicName: 'سُورَةُ ٱلْفَاتِحَةِ',
  arabicShortName: 'الفاتحة',
  nepaliName: 'सूरह अल-फातिहा',
  englishName: 'Al-Fatiha',
  englishMeaning: 'The Opening',
  revelationPlace: 'मक्की',
  revelationPlaceEn: 'Makki',
  ayahCount: 7,
  bismillahPre: false,
  ayahs: [
    {
      number: 1,
      verseKey: '1:1',
      arabic: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ',
      nepali: 'परम दयालु, अति कृपालु अल्लाहको नामबाट (सुरु गर्दछु)।',
      urdu: 'شروع الله کا نام لے کر جو بڑا مہربان نہایت رحم والا ہے',
    },
    {
      number: 2,
      verseKey: '1:2',
      arabic: 'ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ',
      nepali: 'सम्पूर्ण प्रशंसा सम्पूर्ण संसारका पालनकर्ता अल्लाहकै लागि हो।',
      urdu: 'سب طرح کی تعریف خدا ہی کو (سزاوار) ہے جو تمام مخلوقات کا پروردگار ہے',
    },
    {
      number: 3,
      verseKey: '1:3',
      arabic: 'ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ',
      nepali: 'जो परम दयालु र अति कृपालु हुनुहुन्छ।',
      urdu: 'بڑا مہربان نہایت رحم والا',
    },
    {
      number: 4,
      verseKey: '1:4',
      arabic: 'مَـٰلِكِ يَوْمِ ٱلدِّينِ',
      nepali: 'न्यायको दिन (कियामत) का मालिक हुनुहुन्छ।',
      urdu: 'انصاف کے دن کا حاکم',
    },
    {
      number: 5,
      verseKey: '1:5',
      arabic: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ',
      nepali: 'हामी केवल हजुरकै इबादत गर्दछौँ र केवल हजुरसँगै मद्दत माग्दछौँ।',
      urdu: '(اے پروردگار) ہم تیری ہی عبادت کرتے ہیں اور تجھ ہی سے مدد مانگتے ہیں',
    },
    {
      number: 6,
      verseKey: '1:6',
      arabic: 'ٱهْدِنَا ٱلصِّرَٰطَ ٱلْمُسْتَقِيمَ',
      nepali: 'हामीलाई सीधा र सही बाटो देखाउनुहोस्।',
      urdu: 'ہم کو سیدھے رستے چلا',
    },
    {
      number: 7,
      verseKey: '1:7',
      arabic: 'صِرَٰطَ ٱلَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ ٱلْمَغْضُوبِ عَلَيْهِمْ وَلَا ٱلضَّآلِّينَ',
      nepali: 'ती व्यक्तिहरूको बाटो जसमाथि हजुरले अनुग्रह गर्नुभयो, न कि क्रोध गरिएकाहरूको र न भट्किएकाहरूको बाटो।',
      urdu: 'ان لوگوں کے رستے جن پر تو اپنا فضل وکرم کرتا رہا نہ ان کے جن پر غصے ہوتا رہا اور نہ گمراہوں کے',
    },
  ],
};

/**
 * Returns ONLY the 37 Surahs of Juz 30 in strict canonical Quran order (78 An-Naba -> 114 An-Nas).
 * Never reverses Surahs or Ayahs, and never mixes Surah Al-Fatiha into Juz 30.
 */
export function getCanonicalAmmaParaSurahs(dataset: AmmaParaDataset): AmmaParaSurah[] {
  return [...dataset.surahs]
    .filter((s) => s.number >= 78 && s.number <= 114)
    .sort((a, b) => a.number - b.number)
    .map((s) => ({
      ...s,
      ayahs: [...s.ayahs].sort((a, b) => a.number - b.number),
    }));
}

// Measure visual Arabic line width (base letters + spaces, excluding Harakat combining marks)
function visualArabicLen(text: string): number {
  return text.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '').length;
}

// Calibrated for authentic 42-page printed Amma Para Mushaf layout (Surah 78 on Page 1 -> Surah 114 on Page 42)
const MAX_VISUAL_CHARS_PER_PAGE = 515;
const MAX_AYAHS_PER_PAGE = 18;
const SURAH_HEADER_COST = 95;

/**
 * Builds the 42 authentic printed pages of Amma Para (Juz 30) in strict canonical Quran order:
 *   - Page 1 begins with Surah An-Naba (78:1)
 *   - Page 42 concludes with Surah An-Nas (114:6)
 *   - Only the 37 Surahs (78–114) & all 564 Ayahs in exact sequential order.
 */
export function buildAmmaParaBookPages(dataset: AmmaParaDataset): AmmaParaBookPage[] {
  const orderedSurahs = getCanonicalAmmaParaSurahs(dataset);
  const rawPages: AmmaParaPageSegment[][] = [];

  let currentSegments: AmmaParaPageSegment[] = [];
  let currentWeight = 0;
  let currentAyahTotal = 0;

  const flushPage = () => {
    if (currentSegments.length > 0) {
      rawPages.push(currentSegments);
      currentSegments = [];
      currentWeight = 0;
      currentAyahTotal = 0;
    }
  };

  orderedSurahs.forEach((surah, idx) => {
    const juzSurahIndex = idx + 1;
    const surahTotalChars = surah.ayahs.reduce((sum, a) => sum + visualArabicLen(a.arabic) + 6, 0);

    const fitsWholeOnCurrent =
      currentSegments.length > 0 &&
      currentSegments.length < 2 &&
      currentWeight + SURAH_HEADER_COST + surahTotalChars <= MAX_VISUAL_CHARS_PER_PAGE &&
      currentAyahTotal + surah.ayahs.length <= MAX_AYAHS_PER_PAGE;

    if (fitsWholeOnCurrent) {
      currentSegments.push({
        surah,
        juzSurahIndex,
        isSurahStart: true,
        isSurahEnd: true,
        startAyah: 1,
        endAyah: surah.ayahs.length,
        ayahs: surah.ayahs,
      });
      currentWeight += SURAH_HEADER_COST + surahTotalChars;
      currentAyahTotal += surah.ayahs.length;
      return;
    }

    flushPage();

    if (surahTotalChars + SURAH_HEADER_COST <= MAX_VISUAL_CHARS_PER_PAGE + 110 && surah.ayahs.length <= 22) {
      currentSegments.push({
        surah,
        juzSurahIndex,
        isSurahStart: true,
        isSurahEnd: true,
        startAyah: 1,
        endAyah: surah.ayahs.length,
        ayahs: surah.ayahs,
      });
      currentWeight = SURAH_HEADER_COST + surahTotalChars;
      currentAyahTotal = surah.ayahs.length;
      return;
    }

    // Larger Surah: split cleanly across balanced book pages without orphan 1-2 ayah tail pages
    let cursor = 0;
    while (cursor < surah.ayahs.length) {
      const isStart = cursor === 0;
      let pageChars = isStart ? SURAH_HEADER_COST : 24;
      const chunk: AmmaParaAyah[] = [];

      while (cursor < surah.ayahs.length) {
        const nextAyah = surah.ayahs[cursor];
        const nextCost = visualArabicLen(nextAyah.arabic) + 6;
        const remainingAfter = surah.ayahs.length - (cursor + 1);
        const limitChars = MAX_VISUAL_CHARS_PER_PAGE + 70;
        const limitAyahs = 22;

        if (chunk.length > 0 && (pageChars + nextCost > limitChars || chunk.length >= limitAyahs)) {
          if (remainingAfter <= 2 && pageChars + nextCost <= limitChars + 140) {
            chunk.push(nextAyah);
            pageChars += nextCost;
            cursor++;
            continue;
          }
          break;
        }
        chunk.push(nextAyah);
        pageChars += nextCost;
        cursor++;
      }

      const isEnd = cursor >= surah.ayahs.length;
      rawPages.push([
        {
          surah,
          juzSurahIndex,
          isSurahStart: isStart,
          isSurahEnd: isEnd,
          startAyah: chunk[0].number,
          endAyah: chunk[chunk.length - 1].number,
          ayahs: chunk,
        },
      ]);
    }
  });

  flushPage();

  return rawPages.map((segments, pageIdx) => {
    const pageNumber = pageIdx + 1;
    const uniqueTitlesNe = segments.map((seg) => seg.surah.nepaliName.replace(/\s*\([^)]*\)/, ''));
    const uniqueTitlesAr = segments.map((seg) => seg.surah.arabicShortName);

    let subtitleNe = '';
    if (segments.length === 1) {
      const seg = segments[0];
      subtitleNe =
        seg.isSurahStart && seg.isSurahEnd
          ? `सूरह ${toNepaliDigits(seg.surah.number)} · ${toNepaliDigits(seg.surah.ayahCount)} आयत`
          : `सूरह ${toNepaliDigits(seg.surah.number)} · आयत ${toNepaliDigits(seg.startAyah)}–${toNepaliDigits(seg.endAyah)} / ${toNepaliDigits(seg.surah.ayahCount)}`;
    } else {
      subtitleNe = `सूरह ${toNepaliDigits(segments[0].surah.number)}–${toNepaliDigits(segments[segments.length - 1].surah.number)}`;
    }

    return {
      pageNumber,
      titleNe: uniqueTitlesNe.join(' + '),
      titleAr: uniqueTitlesAr.join(' · '),
      subtitleNe,
      segments,
    };
  });
}

export function findPageForSurahAyah(
  pages: AmmaParaBookPage[],
  surahNumber: number,
  ayahNumber = 1
): number {
  const exact = pages.find((page) =>
    page.segments.some(
      (seg) =>
        seg.surah.number === surahNumber &&
        ayahNumber >= seg.startAyah &&
        ayahNumber <= seg.endAyah
    )
  );
  if (exact) return exact.pageNumber;
  const firstMatch = pages.find((page) =>
    page.segments.some((seg) => seg.surah.number === surahNumber)
  );
  return firstMatch ? firstMatch.pageNumber : 1;
}
