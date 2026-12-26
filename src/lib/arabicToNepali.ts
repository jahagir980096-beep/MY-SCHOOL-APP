/**
 * Offline Arabic → Devanagari (नेपाली उच्चारण) Transliterator
 * Converts Arabic script with harakat (fatha, kasra, damma, sukun, shadda, tanween, madd)
 * into readable Nepali Devanagari pronunciation for learners who cannot read Arabic script.
 * 100% Offline • Zero External APIs
 */

const COMMON_WORD_OVERRIDES: Record<string, string> = {
  'الله': 'अल्लाह',
  'اللّٰه': 'अल्लाह',
  'اللَّه': 'अल्लाह',
  'اللَّهِ': 'अल्लाहि',
  'اللَّهُ': 'अल्लाहु',
  'اللَّهَ': 'अल्लाह',
  'لِلَّهِ': 'लिल्लाहि',
  'لِلّٰهِ': 'लिल्लाहि',
  'بِسْمِ': 'बिस्मि',
  'الرَّحْمَٰنِ': 'अर-रहमानि',
  'الرَّحْمَنِ': 'अर-रहमानि',
  'الرَّحِيمِ': 'अर-रहीमि',
  'الْعَالَمِينَ': 'अल-आलमीन',
  'الْحَمْدُ': 'अल-हम्दु',
  'مَالِكِ': 'मालिकि',
  'يَوْمِ': 'यौमि',
  'الدِّينِ': 'अद-दीनि',
  'إِيَّاكَ': 'इय्याक',
  'نَعْبُدُ': 'नअ्बुदु',
  'نَسْتَعِينُ': 'नस्तईनु',
  'اهْدِنَا': 'इह्दिना',
  'الصِّرَاطَ': 'अस-सिरात',
  'الْمُسْتَقِيمَ': 'अल-मुस्तकीम',
  'عَلَيْهِمْ': 'अलैहिम',
  'وَلَا': 'वला',
  'وَمَا': 'वमा',
  'فِي': 'फी',
  'مِنَ': 'मिन',
  'مِنْ': 'मिन',
  'إِلَى': 'इला',
  'عَلَى': 'अला',
  'عَنِ': 'अनि',
  'هُوَ': 'हुव',
  'قُلْ': 'कुल',
  'أَحَدٌ': 'अहद',
  'الصَّمَدُ': 'अस-समद',
  'أَكْبَرُ': 'अकबर',
  'سُبْحَانَ': 'सुब्हान',
  'रब्बिका': 'रब्बिक',
  'رَبِّ': 'रब्बि',
  'رَبُّ': 'रब्बु',
  'الْعَظِيمِ': 'अल-अजीमि',
  'الأَعْلَى': 'अल-आला',
  'الْأَعْلَى': 'अल-आला',
  'آمين': 'आमीन',
  'آمِينَ': 'आमीन',
};

const CONSONANTS: Record<string, string> = {
  'ب': 'ब',
  'ت': 'त',
  'ث': 'स',
  'ج': 'ज',
  'ح': 'ह',
  'خ': 'ख',
  'د': 'द',
  'ذ': 'ज',
  'ر': 'र',
  'ز': 'ज',
  'س': 'स',
  'ش': 'श',
  'ص': 'स',
  'ض': 'द',
  'ط': 'त',
  'ظ': 'ज',
  'ع': 'अ',
  'غ': 'ग',
  'ف': 'फ',
  'ق': 'क',
  'ك': 'क',
  'ل': 'ल',
  'م': 'म',
  'ن': 'न',
  'ه': 'ह',
  'و': 'व',
  'ي': 'य',
  'ى': 'ा',
  'ة': 'त',
  'ء': 'अ',
  'أ': 'अ',
  'إ': 'इ',
  'ؤ': 'उ',
  'ئ': 'इ',
  'ٱ': 'अ',
};

const FATHA = '\u064E';
const DAMMA = '\u064F';
const KASRA = '\u0650';
const SHADDA = '\u0651';
const SUKUN = '\u0652';
const FATHATAN = '\u064B';
const DAMMATAN = '\u064C';
const KASRATAN = '\u064D';
const MADDA = '\u0653';
const SUPERSCRIPT_ALEF = '\u0670';
const HALANT = '्';

function isHarakat(ch: string): boolean {
  return ch >= '\u064B' && ch <= '\u065F' || ch === SUPERSCRIPT_ALEF;
}

function transliterateWord(rawWord: string): string {
  const clean = rawWord.replace(/[\u06D6-\u06ED\u0640]/g, '').trim();
  if (!clean) return '';
  if (COMMON_WORD_OVERRIDES[clean]) {
    return COMMON_WORD_OVERRIDES[clean];
  }

  let out = '';
  let i = 0;
  const len = clean.length;

  while (i < len) {
    const ch = clean[i];

    // Alef / Alef Maddah
    if (ch === 'آ') {
      out += 'आ';
      i++;
      continue;
    }
    if (ch === 'ا' || ch === 'ٱ') {
      if (i === 0) {
        const next = clean[i + 1];
        if (next === KASRA) { out += 'इ'; i += 2; continue; }
        if (next === DAMMA) { out += 'उ'; i += 2; continue; }
        out += 'अ';
      } else {
        out += 'ा';
      }
      i++;
      continue;
    }

    const base = CONSONANTS[ch];
    if (!base) {
      // Skip unknown combining marks or pass punctuation
      if (!isHarakat(ch)) out += ch;
      i++;
      continue;
    }

    // Read following harakat marks
    let hasShadda = false;
    let hasSukun = false;
    let vowel = '';
    let j = i + 1;
    while (j < len && isHarakat(clean[j])) {
      const m = clean[j];
      if (m === SHADDA) hasShadda = true;
      else if (m === SUKUN) hasSukun = true;
      else if (m === FATHA) vowel = 'a';
      else if (m === KASRA) vowel = 'i';
      else if (m === DAMMA) vowel = 'u';
      else if (m === FATHATAN) vowel = 'an';
      else if (m === DAMMATAN) vowel = 'un';
      else if (m === KASRATAN) vowel = 'in';
      else if (m === SUPERSCRIPT_ALEF) vowel = 'aa';
      else if (m === MADDA) vowel = 'aa';
      j++;
    }

    // Handle long vowels with following letter (ا / و / ي)
    const nextChar = clean[j];
    const nextMark = clean[j + 1];
    let consumedExtra = 0;
    if (vowel === 'a' && (nextChar === 'ا' || nextChar === 'ى') && (!nextMark || !isHarakat(nextMark))) {
      vowel = 'aa';
      consumedExtra = 1;
    } else if (vowel === 'i' && nextChar === 'ي' && (!nextMark || nextMark === SUKUN || !isHarakat(nextMark))) {
      vowel = 'ii';
      consumedExtra = nextMark === SUKUN ? 2 : 1;
    } else if (vowel === 'u' && nextChar === 'و' && (!nextMark || nextMark === SUKUN || !isHarakat(nextMark))) {
      vowel = 'uu';
      consumedExtra = nextMark === SUKUN ? 2 : 1;
    }

    const prefix = hasShadda && out.length > 0 ? base + HALANT : '';
    if (base === 'ा') {
      out += 'ा';
    } else if (vowel === 'a') {
      out += prefix + base;
    } else if (vowel === 'aa') {
      out += prefix + base + 'ा';
    } else if (vowel === 'i') {
      out += prefix + base + 'ि';
    } else if (vowel === 'ii') {
      out += prefix + base + 'ी';
    } else if (vowel === 'u') {
      out += prefix + base + 'ु';
    } else if (vowel === 'uu') {
      out += prefix + base + 'ू';
    } else if (vowel === 'an') {
      out += prefix + base + 'न';
    } else if (vowel === 'in') {
      out += prefix + base + 'िन';
    } else if (vowel === 'un') {
      out += prefix + base + 'ुन';
    } else if (hasSukun) {
      out += prefix + base + (j < len ? HALANT : '');
    } else {
      out += prefix + base;
    }

    i = j + consumedExtra;
  }

  return out;
}

/**
 * Converts an Arabic phrase / Quran ayah into readable Nepali Devanagari pronunciation.
 */
export function arabicToNepaliPronunciation(arabicText: string): string {
  if (!arabicText) return '';
  return arabicText
    .split(/(\s+)/)
    .map((part) => (/^\s+$/.test(part) ? part : transliterateWord(part)))
    .join('')
    .replace(/\s{2,}/g, ' ')
    .trim();
}
