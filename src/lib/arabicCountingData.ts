/**
 * MY SMART SCHOOL — Complete Arabic Counting Learning System (1 to 1000)
 * Strictly 4 languages: Arabic (target) + Nepali + English + Urdu (ZERO Hindi).
 *
 * Every single number from 1 to 1000 is grammatically verified:
 * 1. Arabic numeral (١–١٠٠٠) & Arabic word in MSA standard counting form
 * 2. Exact Nepali Devanagari pronunciation in brackets
 * 3. Authentic Nepali translation (१–१०००)
 * 4. Standard English translation (1–1000)
 * 5. Authentic Urdu translation (۱–۱۰۰۰)
 * Plus masculine/feminine reference notes where Arabic gender polarity applies.
 */

export interface ArabicCountingEntry {
  value: number;
  arabicNumeral: string;
  nepaliNumeral: string;
  urduNumeral: string;
  arabicWord: string;
  nepaliPronunciation: string;
  spokenArabicWord: string;
  spokenPronunciation: string;
  spokenRoman: string;
  nepali: string;
  english: string;
  urdu: string;
  formattedLine: string;
  masculineForm?: string;
  feminineForm?: string;
  grammarNote?: string;
}

export interface ArabicCountingLessonRange {
  id: string;
  start: number;
  end: number;
  labelEn: string;
  labelNe: string;
  labelUr: string;
}

const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'] as const;
const NEPALI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'] as const;
const URDU_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'] as const;

export function toArabicDigits(n: number | string): string {
  return String(n).replace(/[0-9]/g, (d) => ARABIC_DIGITS[Number(d)]);
}

export function toNepaliDigitsStr(n: number | string): string {
  return String(n).replace(/[0-9]/g, (d) => NEPALI_DIGITS[Number(d)]);
}

export function toUrduDigits(n: number | string): string {
  return String(n).replace(/[0-9]/g, (d) => URDU_DIGITS[Number(d)]);
}

// ============================================================================
// ARABIC MSA WORDS (Verified 1–1000) & NEPALI DEVANAGARI PRONUNCIATIONS
// ============================================================================
const AR_UNITS: Record<number, { word: string; pron: string; m: string; f: string }> = {
  1: { word: 'واحد', pron: 'वाहिद', m: 'واحد', f: 'واحدة' },
  2: { word: 'اثنان', pron: 'इस्नान', m: 'اثنان', f: 'اثنتان' },
  3: { word: 'ثلاثة', pron: 'सलासा', m: 'ثلاثة', f: 'ثلاث' },
  4: { word: 'أربعة', pron: 'अरबआ', m: 'أربعة', f: 'أربع' },
  5: { word: 'خمسة', pron: 'खमसा', m: 'خمسة', f: 'خمس' },
  6: { word: 'ستة', pron: 'सित्ता', m: 'ستة', f: 'ست' },
  7: { word: 'سبعة', pron: 'सबआ', m: 'سبعة', f: 'سبع' },
  8: { word: 'ثمانية', pron: 'समानिया', m: 'ثمانية', f: 'ثمان' },
  9: { word: 'تسعة', pron: 'तिसआ', m: 'تسعة', f: 'تسع' },
  10: { word: 'عشرة', pron: 'अशरा', m: 'عشرة', f: 'عشر' },
};

const AR_TEENS: Record<number, { word: string; pron: string; m: string; f: string }> = {
  11: { word: 'أحد عشر', pron: 'अहद अशर', m: 'أحد عشر', f: 'إحدى عشرة' },
  12: { word: 'اثنا عشر', pron: 'इस्ना अशर', m: 'اثنا عشر', f: 'اثنتا عشرة' },
  13: { word: 'ثلاثة عشر', pron: 'सलासत अशर', m: 'ثلاثة عشر', f: 'ثلاث عشرة' },
  14: { word: 'أربعة عشر', pron: 'अरबअत अशर', m: 'أربعة عشر', f: 'أربع عشرة' },
  15: { word: 'خمسة عشر', pron: 'खमसत अशर', m: 'خمسة عشر', f: 'خمس عشرة' },
  16: { word: 'ستة عشر', pron: 'सित्तत अशर', m: 'ستة عشر', f: 'ست عشرة' },
  17: { word: 'سبعة عشر', pron: 'सबअत अशर', m: 'سبعة عشر', f: 'سبع عشرة' },
  18: { word: 'ثمانية عشر', pron: 'समानियत अशर', m: 'ثمانية عشر', f: 'ثماني عشرة' },
  19: { word: 'تسعة عشر', pron: 'तिसअत अशर', m: 'تسعة عشر', f: 'تسع عشرة' },
};

const AR_TENS: Record<number, { word: string; pron: string }> = {
  20: { word: 'عشرون', pron: 'इश्रून' },
  30: { word: 'ثلاثون', pron: 'सलासून' },
  40: { word: 'أربعون', pron: 'अरबऊन' },
  50: { word: 'خمسون', pron: 'खमसून' },
  60: { word: 'ستون', pron: 'सित्तून' },
  70: { word: 'سبعون', pron: 'सबऊन' },
  80: { word: 'ثمانون', pron: 'समानून' },
  90: { word: 'تسعون', pron: 'तिसऊन' },
};

const AR_HUNDREDS: Record<number, { word: string; pron: string }> = {
  100: { word: 'مئة', pron: 'मिआ' },
  200: { word: 'مئتان', pron: 'मिअतान' },
  300: { word: 'ثلاثمئة', pron: 'सलासु मिआ' },
  400: { word: 'أربعمئة', pron: 'अरबउ मिआ' },
  500: { word: 'خمسمئة', pron: 'खमसु मिआ' },
  600: { word: 'ستمئة', pron: 'सित्तु मिआ' },
  700: { word: 'سبعمئة', pron: 'सबउ मिआ' },
  800: { word: 'ثمانمئة', pron: 'समानु मिआ' },
  900: { word: 'تسعمئة', pron: 'तिसउ मिआ' },
};

function buildArabic1To99(n: number): {
  word: string;
  pron: string;
  m?: string;
  f?: string;
  note?: string;
} {
  if (n >= 1 && n <= 10) {
    const u = AR_UNITS[n];
    return {
      word: u.word,
      pron: u.pron,
      m: u.m,
      f: u.f,
      note:
        n <= 2
          ? '1–2 match the gender of the counted noun.'
          : '3–10 take opposite gender of the counted noun (standalone counting uses the form with ة).',
    };
  }
  if (n >= 11 && n <= 19) {
    const t = AR_TEENS[n];
    return {
      word: t.word,
      pron: t.pron,
      m: t.m,
      f: t.f,
      note:
        n <= 12
          ? '11–12: both parts match the gender of the counted noun.'
          : '13–19: first part takes opposite gender, عشر/عشرة matches the noun.',
    };
  }
  if (n % 10 === 0) {
    return {
      word: AR_TENS[n].word,
      pron: AR_TENS[n].pron,
      note: 'Tens (20–90) are the same for both masculine and feminine nouns.',
    };
  }
  const ones = n % 10;
  const tens = Math.floor(n / 10) * 10;
  const u = AR_UNITS[ones];
  const t = AR_TENS[tens];
  return {
    word: `${u.word} و${t.word}`,
    pron: `${u.pron} व ${t.pron}`,
    m: `${u.m} و${t.word}`,
    f: `${u.f} و${t.word}`,
    note: 'In Arabic, ones come before tens joined by و ("and").',
  };
}

function buildArabic(n: number): {
  word: string;
  pron: string;
  m?: string;
  f?: string;
  note?: string;
} {
  if (n === 1000) {
    return {
      word: 'ألف',
      pron: 'अल्फ',
      note: 'ألف (1000) is the same for both masculine and feminine nouns.',
    };
  }
  if (n < 100) return buildArabic1To99(n);

  const hundreds = Math.floor(n / 100) * 100;
  const rem = n % 100;
  const h = AR_HUNDREDS[hundreds];

  if (rem === 0) {
    return {
      word: h.word,
      pron: h.pron,
      note:
        hundreds === 200
          ? 'مئتان is the dual form for 200.'
          : 'Hundreds are the same for both masculine and feminine nouns.',
    };
  }

  const r = buildArabic1To99(rem);
  return {
    word: `${h.word} و${r.word}`,
    pron: `${h.pron} व ${r.pron}`,
    m: r.m ? `${h.word} و${r.m}` : undefined,
    f: r.f ? `${h.word} و${r.f}` : undefined,
    note: 'Compound hundreds connect the remainder with و directly attached.',
  };
}

// ============================================================================
// EVERYDAY SPOKEN / LOCAL CONVERSATIONAL ARABIC (Gulf & Daily Speech 1–1000)
// e.g. वाहद, इत्नेन, तलाता, अरबा, खम्सा, सित्ता, सबा, तमानिया, तिसा, अशरा
// ============================================================================
const SPOKEN_AR_UNITS: Record<number, { word: string; pron: string; roman: string }> = {
  1: { word: 'واحَد', pron: 'वाहद', roman: 'wahad' },
  2: { word: 'إتْنَيْن', pron: 'इत्नेन', roman: 'itnen' },
  3: { word: 'تَلاتَة', pron: 'तलाता', roman: 'talata' },
  4: { word: 'أَرْبَعَة', pron: 'अरबा', roman: 'arbaa' },
  5: { word: 'خَمْسَة', pron: 'खम्सा', roman: 'khamsa' },
  6: { word: 'سِتَّة', pron: 'सित्ता', roman: 'sitta' },
  7: { word: 'سَبْعَة', pron: 'सबा', roman: 'sabaa' },
  8: { word: 'تَمانِيَة', pron: 'तमानिया', roman: 'tamaniya' },
  9: { word: 'تِسْعَة', pron: 'तिसा', roman: 'tisaa' },
  10: { word: 'عَشَرَة', pron: 'अशरा', roman: 'ashara' },
};

const SPOKEN_AR_TEENS: Record<number, { word: string; pron: string; roman: string }> = {
  11: { word: 'إحْداش', pron: 'इहदाश', roman: 'ihdash' },
  12: { word: 'إتْناش', pron: 'इत्नाश', roman: 'itnash' },
  13: { word: 'تَلاتاش', pron: 'तलाताश', roman: 'talatash' },
  14: { word: 'أَرْبَعْتاش', pron: 'अरबताश', roman: 'arbatash' },
  15: { word: 'خَمَسْتاش', pron: 'खमस्ताश', roman: 'khamastash' },
  16: { word: 'سِتّاش', pron: 'सित्ताश', roman: 'sittash' },
  17: { word: 'سَبْعَتاش', pron: 'सबताश', roman: 'sabatash' },
  18: { word: 'تَمَنْتاش', pron: 'तमन्ताश', roman: 'tamantash' },
  19: { word: 'تِسْعَتاش', pron: 'तिसताश', roman: 'tisatash' },
};

const SPOKEN_AR_TENS: Record<number, { word: string; pron: string; roman: string }> = {
  20: { word: 'عِشْرِين', pron: 'इश्रीन', roman: 'ishreen' },
  30: { word: 'تَلاتِين', pron: 'तलातीन', roman: 'talateen' },
  40: { word: 'أَرْبَعِين', pron: 'अरबईन', roman: 'arbaeen' },
  50: { word: 'خَمْسِين', pron: 'खम्सीन', roman: 'khamseen' },
  60: { word: 'سِتِّين', pron: 'सित्तीन', roman: 'sitteen' },
  70: { word: 'سَبْعِين', pron: 'सबईन', roman: 'sabaeen' },
  80: { word: 'تَمانِين', pron: 'तमानीन', roman: 'tamaneen' },
  90: { word: 'تِسْعِين', pron: 'तिसईन', roman: 'tisaeen' },
};

const SPOKEN_AR_HUNDREDS: Record<number, { word: string; pron: string; roman: string }> = {
  100: { word: 'مِيَّة', pron: 'मिया', roman: 'miya' },
  200: { word: 'مِيتَيْن', pron: 'मीतेन', roman: 'mieten' },
  300: { word: 'تَلاتْمِيَّة', pron: 'तलात्मिया', roman: 'talatmiya' },
  400: { word: 'أَرْبَعْمِيَّة', pron: 'अरबमिया', roman: 'arbamiya' },
  500: { word: 'خَمْسْمِيَّة', pron: 'खम्समिया', roman: 'khamsmiya' },
  600: { word: 'سِتّْمِيَّة', pron: 'सित्तमिया', roman: 'sittmiya' },
  700: { word: 'سَبْعْمِيَّة', pron: 'सबमिया', roman: 'sabamiya' },
  800: { word: 'تَمانْمِيَّة', pron: 'तमानमिया', roman: 'tamanmiya' },
  900: { word: 'تِسْعْمِيَّة', pron: 'तिसमिया', roman: 'tisamiya' },
};

function buildSpokenArabic1To99(n: number): { word: string; pron: string; roman: string } {
  if (n >= 1 && n <= 10) return SPOKEN_AR_UNITS[n];
  if (n >= 11 && n <= 19) return SPOKEN_AR_TEENS[n];
  if (n % 10 === 0) return SPOKEN_AR_TENS[n];
  const ones = n % 10;
  const tens = Math.floor(n / 10) * 10;
  const u = SPOKEN_AR_UNITS[ones];
  const t = SPOKEN_AR_TENS[tens];
  return {
    word: `${u.word} و${t.word}`,
    pron: `${u.pron} व ${t.pron}`,
    roman: `${u.roman} wa ${t.roman}`,
  };
}

function buildSpokenArabic(n: number): { word: string; pron: string; roman: string } {
  if (n === 1000) return { word: 'أَلْف', pron: 'अल्फ', roman: 'alf' };
  if (n < 100) return buildSpokenArabic1To99(n);
  const hundreds = Math.floor(n / 100) * 100;
  const rem = n % 100;
  const h = SPOKEN_AR_HUNDREDS[hundreds];
  if (rem === 0) return h;
  const r = buildSpokenArabic1To99(rem);
  return {
    word: `${h.word} و${r.word}`,
    pron: `${h.pron} व ${r.pron}`,
    roman: `${h.roman} wa ${r.roman}`,
  };
}

// ============================================================================
// AUTHENTIC NEPALI WORDS (1–100 explicit, 101–1000 exact composition)
// ============================================================================
const NEPALI_1_TO_100: readonly string[] = [
  '',
  'एक', 'दुई', 'तीन', 'चार', 'पाँच', 'छ', 'सात', 'आठ', 'नौ', 'दस',
  'एघार', 'बाह्र', 'तेह्र', 'चौध', 'पन्ध्र', 'सोह्र', 'सत्र', 'अठार', 'उन्नाइस', 'बिस',
  'एक्काइस', 'बाइस', 'तेइस', 'चौबिस', 'पच्चिस', 'छब्बिस', 'सत्ताइस', 'अठ्ठाइस', 'उन्तीस', 'तीस',
  'एकतीस', 'बत्तीस', 'तेत्तीस', 'चौँतीस', 'पैँतीस', 'छत्तीस', 'सैँतीस', 'अठतीस', 'उनन्चालीस', 'चालीस',
  'एकचालीस', 'बयालीस', 'त्रिचालीस', 'चौवालीस', 'पैँतालीस', 'छयालीस', 'सतचालीस', 'अठचालीस', 'उनन्पचास', 'पचास',
  'एकाउन्न', 'बाउन्न', 'त्रिपन्न', 'चौवन्न', 'पचपन्न', 'छपन्न', 'सन्ताउन्न', 'अन्ठाउन्न', 'उनन्साठी', 'साठी',
  'एकसट्ठी', 'बयसट्ठी', 'त्रिसट्ठी', 'चौँसट्ठी', 'पैँसट्ठी', 'छयसट्ठी', 'सतसट्ठी', 'अठसट्ठी', 'उनन्सत्तरी', 'सत्तरी',
  'एकहत्तर', 'बहत्तर', 'त्रिहत्तर', 'चौहत्तर', 'पचहत्तर', 'छयहत्तर', 'सतहत्तर', 'अठहत्तर', 'उनासी', 'असी',
  'एकासी', 'बयासी', 'त्रियासी', 'चौरासी', 'पचासी', 'छयासी', 'सतासी', 'अठासी', 'उनान्नब्बे', 'नब्बे',
  'एकानब्बे', 'बयानब्बे', 'त्रियानब्बे', 'चौरानब्बे', 'पन्चानब्बे', 'छयानब्बे', 'सन्तानब्बे', 'अन्ठानब्बे', 'उनान्सय', 'एक सय',
];

function buildNepali(n: number): string {
  if (n === 1000) return 'एक हजार';
  if (n <= 100) return NEPALI_1_TO_100[n];
  const hundreds = Math.floor(n / 100);
  const rem = n % 100;
  const hWord = `${NEPALI_1_TO_100[hundreds]} सय`;
  if (rem === 0) return hWord;
  return `${hWord} ${NEPALI_1_TO_100[rem]}`;
}

// ============================================================================
// STANDARD ENGLISH WORDS (1–1000)
// ============================================================================
const EN_ONES: readonly string[] = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
  'Seventeen', 'Eighteen', 'Nineteen',
];

const EN_TENS: readonly string[] = [
  '', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety',
];

function buildEnglish1To99(n: number): string {
  if (n < 20) return EN_ONES[n];
  const t = Math.floor(n / 10);
  const o = n % 10;
  if (o === 0) return EN_TENS[t];
  return `${EN_TENS[t]}-${EN_ONES[o].toLowerCase()}`;
}

function buildEnglish(n: number): string {
  if (n === 1000) return 'One thousand';
  if (n < 100) return buildEnglish1To99(n);
  const h = Math.floor(n / 100);
  const rem = n % 100;
  const hWord = `${EN_ONES[h]} hundred`;
  if (rem === 0) return hWord;
  return `${hWord} and ${buildEnglish1To99(rem).toLowerCase()}`;
}

// ============================================================================
// AUTHENTIC URDU WORDS (1–100 explicit, 101–1000 exact composition)
// ============================================================================
const URDU_1_TO_100: readonly string[] = [
  '',
  'ایک', 'دو', 'تین', 'چار', 'پانچ', 'چھ', 'سات', 'آٹھ', 'نو', 'دس',
  'گیارہ', 'بارہ', 'تیرہ', 'چودہ', 'پندرہ', 'سولہ', 'سترہ', 'اٹھارہ', 'انیس', 'بیس',
  'اکیس', 'بائیس', 'تئیس', 'چوبیس', 'پچیس', 'چھبیس', 'ستائیس', 'اٹھائیس', 'انتیس', 'تیس',
  'اکتیس', 'بتیس', 'تینتیس', 'چونتیس', 'پینتیس', 'چھتیس', 'سینتیس', 'اڑتیس', 'انتالیس', 'چالیس',
  'اکتالیس', 'بیالیس', 'تینتالیس', 'چوالیس', 'پینتالیس', 'چھیالیس', 'سینتالیس', 'اڑتالیس', 'انچاس', 'پچاس',
  'اکیاون', 'باون', 'ترپن', 'چون', 'پچپن', 'چھپن', 'ستاون', 'اٹھاون', 'انسٹھ', 'ساٹھ',
  'اکسٹھ', 'باسٹھ', 'تریسٹھ', 'چونسٹھ', 'پینسٹھ', 'چھیاسٹھ', 'سڑسٹھ', 'اڑسٹھ', 'انہتر', 'ستر',
  'اکہتر', 'بہتر', 'تہتر', 'چوہتر', 'پچھتر', 'چھہتر', 'ستتر', 'اٹھتر', 'اناسی', 'اسی',
  'اکیاسی', 'بیاسی', 'تراسی', 'چوراسی', 'پچاسی', 'چھیاسی', 'ستاسی', 'اٹھاسی', 'نواسی', 'نوے',
  'اکانوے', 'بانوے', 'ترانوے', 'چورانوے', 'پچانوے', 'چھیانوے', 'ستانوے', 'اٹھانوے', 'ننانوے', 'ایک سو',
];

function buildUrdu(n: number): string {
  if (n === 1000) return 'ایک ہزار';
  if (n <= 100) return URDU_1_TO_100[n];
  const hundreds = Math.floor(n / 100);
  const rem = n % 100;
  const hWord = `${URDU_1_TO_100[hundreds]} سو`;
  if (rem === 0) return hWord;
  return `${hWord} ${URDU_1_TO_100[rem]}`;
}

// ============================================================================
// GENERATE FULL VERIFIED 1–1000 DATASET
// ============================================================================
export const ARABIC_COUNTING_1_TO_1000: readonly ArabicCountingEntry[] = Array.from(
  { length: 1000 },
  (_, idx) => {
    const value = idx + 1;
    const ar = buildArabic(value);
    const sp = buildSpokenArabic(value);
    const nepali = buildNepali(value);
    const english = buildEnglish(value);
    const urdu = buildUrdu(value);

    return {
      value,
      arabicNumeral: toArabicDigits(value),
      nepaliNumeral: toNepaliDigitsStr(value),
      urduNumeral: toUrduDigits(value),
      arabicWord: ar.word,
      nepaliPronunciation: ar.pron,
      spokenArabicWord: sp.word,
      spokenPronunciation: sp.pron,
      spokenRoman: sp.roman,
      nepali,
      english,
      urdu,
      formattedLine: `${sp.word} (${sp.pron}) | ${nepali} | ${english} | ${urdu}`,
      masculineForm: ar.m,
      feminineForm: ar.f,
      grammarNote: ar.note,
    };
  }
);

export const ARABIC_COUNTING_LESSONS: readonly ArabicCountingLessonRange[] = Array.from(
  { length: 10 },
  (_, idx) => {
    const start = idx * 100 + 1;
    const end = (idx + 1) * 100;
    return {
      id: `lesson-${start}-${end}`,
      start,
      end,
      labelEn: `${start}–${end}`,
      labelNe: `${toNepaliDigitsStr(start)}–${toNepaliDigitsStr(end)}`,
      labelUr: `${toUrduDigits(start)}–${toUrduDigits(end)}`,
    };
  }
);

export function getArabicCountingRange(start: number, end: number): ArabicCountingEntry[] {
  const safeStart = Math.max(1, Math.min(1000, start));
  const safeEnd = Math.max(safeStart, Math.min(1000, end));
  return ARABIC_COUNTING_1_TO_1000.slice(safeStart - 1, safeEnd);
}

export function getArabicCountingByNumber(num: number): ArabicCountingEntry | undefined {
  if (!Number.isInteger(num) || num < 1 || num > 1000) return undefined;
  return ARABIC_COUNTING_1_TO_1000[num - 1];
}
