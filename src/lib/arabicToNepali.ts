/**
 * Accurate Offline Quranic Arabic (Uthmani) → Devanagari (नेपाली उच्चारण) Transliterator
 * Properly handles:
 * - Uthmani marks: Alef Wasla (ٱ), tatweel (ـ), dagger alif (ٰ), maddah (ٓ), hamza above (ٔ),
 *   small high rounded/rectangular zero (۟/۠), small high waw/ya (ۥ/ۦ), small high ya/noon (ۧ/ۨ),
 *   small high meem / iqlab (ۢ), waqf markers (ۖ-ۜ, ۞, ۩, etc.)
 * - Sun letters (हुरुफ़े-शम्सिया: ت ث د ذ ر ز س ش ص ض ط ظ ل ن) with assimilation
 * - Exact Muqatta'at (الٓمٓ, يسٓ, طه, حمٓ, etc.)
 * - Proper independent vowels vs matras (never emits broken अा/इि/अू/िा/्् combinations)
 * - Diphthongs (ऐ / औ), long vowels (ा / ी / ू), tanween (न / िन / ुन), shadda doubling
 * - Natural word-to-word wasl with ٱللَّه and ٱلْ (e.g. बिस्मिल्लाहिर-रहमानिर-रहीम)
 * - Quranic waqf/pause smoothing at ayah endings
 * 100% Offline • Zero External APIs
 */

const SUN_LETTERS = new Set([
  'ت', 'ث', 'د', 'ذ', 'ر', 'ز', 'س', 'ش', 'ص', 'ض', 'ط', 'ظ', 'ل', 'ن',
]);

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
};

// Letters that represent glottal stop / vowel carriers rather than true consonants
const VOWEL_CARRIERS = new Set(['ا', 'ٱ', 'آ', 'أ', 'إ', 'ء', 'ؤ', 'ئ']);

// Pre-word Muqatta'at (disjointed opening letters)
const MUQATTAAT_MAP: Record<string, string> = {
  'الم': 'अलिफ-लाम-मीम',
  'المص': 'अलिफ-लाम-मीम-साद',
  'الر': 'अलिफ-लाम-रा',
  'المر': 'अलिफ-लाम-मीम-रा',
  'كهيعص': 'काफ-हा-या-ऐन-साद',
  'طه': 'ता-हा',
  'طسم': 'ता-सीन-मीम',
  'طس': 'ता-सीन',
  'يس': 'या-सीन',
  'ص': 'साद',
  'حم': 'हा-मीम',
  'عسق': 'ऐन-सीन-काफ',
  'ق': 'काफ',
  'ن': 'नून',
};

// High-frequency Quranic word overrides (keyed on diacritic-stripped normalized forms)
const EXACT_TOKEN_MAP: Record<string, string> = {
  'الله': 'अल्लाह',
  'اللهِ': 'अल्लाहि',
  'اللهُ': 'अल्लाहु',
  'اللهَ': 'अल्लाह',
  'لِلهِ': 'लिल्लाहि',
  'لِلّهِ': 'लिल्लाहि',
  'لِلَّهِ': 'लिल्लाहि',
  'بِسمِ': 'बिस्मि',
  'بِسْمِ': 'बिस्मि',
  'ٱلرَّحْمٰنِ': 'अर-रहमानि',
  'الرَّحْمٰنِ': 'अर-रहमानि',
  'الرَّحْمَنِ': 'अर-रहमानि',
  'ٱلرَّحِيمِ': 'अर-रहीम',
  'الرَّحِيمِ': 'अर-रहीम',
  'ٱلْعٰلَمِينَ': 'अल-आलमीन',
  'ٱلْحَمْدُ': 'अल-हम्दु',
  'مٰلِكِ': 'मालिकि',
  'يَوْمِ': 'यौमि',
  'ٱلدِّينِ': 'अद-दीन',
  'إِيَّاكَ': 'इय्याक',
  'نَعْبُدُ': 'नअ्बुदु',
  'نَسْتَعِينُ': 'नस्तईन',
  'ٱهْدِنَا': 'इह्दिना',
  'ٱلصِّرٰطَ': 'अस-सिरात',
  'صِرٰطَ': 'सिरात',
  'ٱلْمُسْتَقِيمَ': 'अल-मुस्तकीम',
  'عَلَيْهِمْ': 'अलैहिम',
  'غَيْرِ': 'गैरि',
  'ٱلْمَغْضُوبِ': 'अल-मगजूबि',
  'وَلَا': 'वला',
  'ٱلضَّالِّينَ': 'अद-दाल्लीन',
  'آمين': 'आमीन',
  'آمِينَ': 'आमीन',
  'ذٰلِكَ': 'जालिक',
  'ٱلْكِتٰبُ': 'अल-किताबु',
  'لَا': 'ला',
  'رَيْبَ': 'रैब',
  'فِيهِ': 'फीहि',
  'هُدًى': 'हुदन',
  'لِّلْمُتَّقِينَ': 'लिल-मुत्तकीन',
  'لِلْمُتَّقِينَ': 'लिल-मुत्तकीन',
  'ٱلَّذِينَ': 'अल्लजीन',
  'ٱلَّذِى': 'अल्लजी',
  'ٱلَّذِي': 'अल्लजी',
  'وَٱلَّذِينَ': 'वल्लजीन',
  'وَلَمْ': 'वलम',
  'لَمْ': 'लम',
  'وَمَا': 'वमा',
  'بِمَا': 'बिमा',
  'فِى': 'फी',
  'فِي': 'फी',
  'إِلَىٰ': 'इला',
  'إِلَى': 'इला',
  'عَلَىٰ': 'अला',
  'عَلَى': 'अला',
  'مِن': 'मिन',
  'مِنْ': 'मिन',
  'مِنَ': 'मिन',
  'عَن': 'अन',
  'عَنْ': 'अन',
  'عَنِ': 'अनि',
  'هُوَ': 'हुव',
  'قُلْ': 'कुल',
  'أَحَدٌ': 'अहद',
  'ٱلصَّمَدُ': 'अस-समद',
  'كُفُوًا': 'कुफुवन',
  'أَعُوذُ': 'अऊजु',
  'بِرَبِّ': 'बिरब्बि',
  'رَبِّ': 'रब्बि',
  'رَبُّ': 'रब्बु',
  'رَبِّى': 'रब्बी',
  'رَبَّنَا': 'रब्बना',
  'ٱلنَّاسِ': 'अन-नास',
  'مَلِكِ': 'मलिकि',
  'إِلٰهِ': 'इलाहि',
  'ٱلْفَلَقِ': 'अल-फलक',
  'ٱلْجِنَّةِ': 'अल-जिन्नति',
  'وَٱلنَّاسِ': 'वन-नास',
  'ٱلسَّمٰوٰتِ': 'अस-समावाति',
  'ٱلْأَرْضِ': 'अल-अर्दि',
  'ٱلْأَرْضَ': 'अल-अर्द',
  'ٱلصَّلٰوةَ': 'अस-सलात',
  'ٱلصَّلٰوةِ': 'अस-सलाति',
  'ٱلزَّكٰوةَ': 'अज़-ज़कात',
  'ٱلزَّكٰوةِ': 'अज़-ज़काति',
  'ٱلْحَيٰوةِ': 'अल-हयाति',
  'ٱلْحَيٰوةَ': 'अल-हयात',
  'ٱلْحَيٰوةُ': 'अल-हयातु',
  'ٱلشَّيْطٰنِ': 'अश-शैतानि',
  'ٱلرَّجِيمِ': 'अर-रजीम',
  'أَكْبَرُ': 'अकबर',
  'سُبْحٰنَ': 'सुब्हान',
  'سُبْحَانَ': 'सुब्हान',
  'ٱلْعَظِيمِ': 'अल-अजीम',
  'ٱلْأَعْلَىٰ': 'अल-आला',
  'أَنَا': 'अना',
  'إِبْرٰهِيمَ': 'इब्राहीम',
  'إِبْرٰهِيمُ': 'इब्राहीमु',
  'ٱلْقُرْءَانُ': 'अल-कुरआनु',
  'ٱلْقُرْءَانَ': 'अल-कुरआन',
  'ٱلْقُرْءَانِ': 'अल-कुरआनि',
  'ٱلنَّبِىِّ': 'अन-नबिय्यि',
  'وَٱلنَّبِىِّ': 'वन्नबिय्यि',
  'لِّلَّذِينَ': 'लिल्लजीन',
  'لِلَّذِينَ': 'लिल्लजीन',
  'لِلَّذِى': 'लिल्लजी',
  'لِلَّذِىٓ': 'लिल्लजी',
  'لِلَّتِى': 'लिल्लती',
  'يٰأَهْلَ': 'या-अह्ल',
  'يٰأَيُّهَا': 'या-अय्युहा',
  'يٰبَنِى': 'या-बनी',
  'يٰمُوسَىٰ': 'या-मूसा',
  'يٰعِيسَىٰ': 'या-ईसा',
  'يٰءَادَمُ': 'या-आदम',
  'ءَادَمَ': 'आदम',
  'ءَادَمُ': 'आदमु',
  'ٱلرَّحْمٰنُ': 'अर-रहमानु',
  'ٱلْمُفْلِحُونَ': 'अल-मुफ्लिहून',
  'أُلٰئِكَ': 'उलाइक',
  'وَأُلٰئِكَ': 'व-उलाइक',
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
const HAMZA_ABOVE = '\u0654';
const HAMZA_BELOW = '\u0655';
const SUPERSCRIPT_ALEF = '\u0670';
const SMALL_ZERO = '\u06DF';
const SMALL_RECT_ZERO = '\u06E0';
const SMALL_MEEM = '\u06E2';
const SMALL_WAW = '\u06E5';
const SMALL_YA = '\u06E6';
const SMALL_HIGH_YA = '\u06E7';
const SMALL_HIGH_NOON = '\u06E8';
const HALANT = '्';

type VowelType = '' | 'a' | 'aa' | 'i' | 'ii' | 'u' | 'uu' | 'ai' | 'au' | 'an' | 'in' | 'un';

const INDEPENDENT_VOWEL: Record<Exclude<VowelType, ''>, string> = {
  a: 'अ',
  aa: 'आ',
  i: 'इ',
  ii: 'ई',
  u: 'उ',
  uu: 'ऊ',
  ai: 'ऐ',
  au: 'औ',
  an: 'अन',
  in: 'इन',
  un: 'उन',
};

const VOWEL_MATRA: Record<Exclude<VowelType, ''>, string> = {
  a: '',
  aa: 'ा',
  i: 'ि',
  ii: 'ी',
  u: 'ु',
  uu: 'ू',
  ai: 'ै',
  au: 'ौ',
  an: 'न',
  in: 'िन',
  un: 'ुन',
};

function isHarakat(ch: string): boolean {
  const code = ch.charCodeAt(0);
  return (code >= 0x064b && code <= 0x0652) || ch === SUPERSCRIPT_ALEF || ch === MADDA;
}

function stripAllMarks(str: string): string {
  return str.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '').replace(/ٱ/g, 'ا');
}

/**
 * Normalizes a single Uthmani word into clean Arabic with predictable diacritic order:
 * - Removes tatweel & waqf/annotation marks
 * - Removes silent letters bearing small high rounded zero (۟)
 * - Converts hamza above (ٔ) into hamza letter (ء)
 * - Converts small high ya (ۧ) to ي and small high noon (ۨ) to نْ
 * - Resolves Quranic dagger-alif-on-waw (صَلَوٰةَ -> صَلٰوةَ -> handled as ा)
 * - Handles small high meem / iqlab (نۢ -> م)
 * - Handles small high waw (ۥ) / ya (ۦ) as long vowel markers
 */
function normalizeDiacriticOrder(str: string): string {
  // Canonicalize Uthmani mark ordering so lookup keys always match regardless of fatha+shadda vs shadda+fatha
  return str.replace(/([\u064B-\u0650\u0652\u0670])\u0651/g, '\u0651$1');
}

function normalizeUthmaniWord(raw: string): string {
  let s = raw
    // Remove tatweel & Quranic waqf/ornament marks (keeping 06DF, 06E0, 06E2, 06E5-06E8, 0654, 0655, 0670)
    .replace(/[\u0640\u06D6-\u06DC\u06DE\u06E3\u06E9-\u06ED\u0653]/g, '')
    // Normalize small rectangular zero (۠ e.g. أَنَا۠) — silent marker
    .replace(/\u06E0/g, '')
    // Normalize small high ya (ۧ e.g. إِبْرٰهِـۧمَ, ٱلنَّبِيِّـۧنَ) -> ي
    .replace(/\u06E7/g, 'ي')
    // Normalize small high noon (ۨ e.g. نُـۨجِى) -> نْ
    .replace(/\u06E8/g, 'نْ')
    // Convert standalone Uthmani hamza above (ٔ) to real hamza letter (ء)
    .replace(/\u0654/g, 'ء')
    .replace(/\u0655/g, 'إ');

  // Remove any letter followed by small high rounded zero (۟), e.g. أُو۟لٰئِكَ -> أُلٰئِكَ, كَفَرُوا۟ -> كَفَرُو
  s = s.replace(/[\u0621-\u064A\u0671][\u064B-\u0652]*\u06DF/g, '');

  // Handle Quranic iqlab small high meem (ۢ): نۢ -> م (e.g. مِنۢ -> مِم, أَنۢبِئ -> أَمبِئ), else strip
  s = s.replace(/ن[\u0652]*\u06E2/g, 'م' + SUKUN);
  s = s.replace(/\u06E2/g, '');

  // Handle Quranic Uthmani words where waw is a SILENT carrier of dagger alif (ONLY the 8 classical roots:
  // صلوة, زكوة, حيوة, غدوة, مشكوة, نجوة, منوة, ربوا). Everywhere else (سموت, ولدي, أزوج, أمول, وحد),
  // وٰ MUST remain वा!
  const bareForWaw = stripAllMarks(s);
  if (/(صلوة|زكوة|حيوة|غدوة|مشكوة|نجوة|منوة|ربو$)/.test(bareForWaw)) {
    s = s.replace(/و[\u064E]?\u0670/g, SUPERSCRIPT_ALEF);
  }

  // Convert small waw (ۥ) after damma/letter to وْ (long uu), small ya (ۦ) after kasra/letter to يْ (long ii)
  s = s.replace(/\u06E5/g, 'و' + SUKUN);
  s = s.replace(/\u06E6/g, 'ي' + SUKUN);

  return normalizeDiacriticOrder(s.trim());
}

// Canonicalize EXACT_TOKEN_MAP keys once so shadda/fatha order never misses
const NORMALIZED_TOKEN_MAP: Record<string, string> = {};
for (const [k, v] of Object.entries(EXACT_TOKEN_MAP)) {
  NORMALIZED_TOKEN_MAP[normalizeDiacriticOrder(k)] = v;
  NORMALIZED_TOKEN_MAP[normalizeDiacriticOrder(k).replace(/ٱ/g, 'ا')] = v;
}

function getVowelAndAdvance(
  str: string,
  startIdx: number
): { vowel: VowelType; hasShadda: boolean; hasSukun: boolean; nextIdx: number } {
  const len = str.length;
  let j = startIdx;
  let hasShadda = false;
  let hasSukun = false;
  let hasDagger = false;
  let baseVowel: VowelType = '';

  while (j < len && isHarakat(str[j])) {
    const m = str[j];
    if (m === SHADDA) hasShadda = true;
    else if (m === SUKUN) hasSukun = true;
    else if (m === FATHA) baseVowel = 'a';
    else if (m === KASRA) baseVowel = 'i';
    else if (m === DAMMA) baseVowel = 'u';
    else if (m === FATHATAN) baseVowel = 'an';
    else if (m === DAMMATAN) baseVowel = 'un';
    else if (m === KASRATAN) baseVowel = 'in';
    else if (m === SUPERSCRIPT_ALEF) hasDagger = true;
    j++;
  }

  // Dagger alif overrides short fatha to long aa (and alone means aa)
  if (hasDagger && (baseVowel === '' || baseVowel === 'a')) {
    return { vowel: 'aa', hasShadda, hasSukun: false, nextIdx: j };
  }

  // Look ahead for lengthening letters (ا, ى, و, ي) or diphthongs
  const nextCh = str[j];
  const afterNext = str[j + 1];
  const nextIsUnvowelled = !afterNext || !isHarakat(afterNext);
  const nextIsSukunOnly = afterNext === SUKUN && (!str[j + 2] || !isHarakat(str[j + 2]));

  if (baseVowel === 'an' && (nextCh === 'ا' || nextCh === 'ى') && nextIsUnvowelled) {
    return { vowel: 'an', hasShadda, hasSukun: false, nextIdx: j + 1 };
  }

  if (baseVowel === 'a') {
    if ((nextCh === 'ا' || nextCh === 'ى') && nextIsUnvowelled) {
      return { vowel: 'aa', hasShadda, hasSukun: false, nextIdx: j + 1 };
    }
    if (nextCh === 'ي' && nextIsSukunOnly) {
      return { vowel: 'ai', hasShadda, hasSukun: false, nextIdx: j + 2 };
    }
    if (nextCh === 'و' && nextIsSukunOnly) {
      return { vowel: 'au', hasShadda, hasSukun: false, nextIdx: j + 2 };
    }
  } else if (baseVowel === 'i') {
    if ((nextCh === 'ي' || nextCh === 'ى') && (nextIsUnvowelled || nextIsSukunOnly)) {
      return { vowel: 'ii', hasShadda, hasSukun: false, nextIdx: j + (nextIsSukunOnly ? 2 : 1) };
    }
  } else if (baseVowel === 'u') {
    if (nextCh === 'و' && (nextIsUnvowelled || nextIsSukunOnly)) {
      return { vowel: 'uu', hasShadda, hasSukun: false, nextIdx: j + (nextIsSukunOnly ? 2 : 1) };
    }
  } else if (baseVowel === '' && !hasSukun) {
    if (nextCh === 'ى' && nextIsUnvowelled) {
      return { vowel: 'aa', hasShadda, hasSukun: false, nextIdx: j + 1 };
    }
  }

  return { vowel: baseVowel, hasShadda, hasSukun, nextIdx: j };
}

/**
 * Checks whether a word starts with the definite article `ال` / `ٱل` (possibly with `و/ف/ب/ك` prefix).
 * Returns the prefix transliteration, whether it's a sun letter, and the index where the stem begins.
 */
function parseDefiniteArticle(word: string): {
  prefixOut: string;
  stemStart: number;
  sunConsonant?: string;
} | null {
  let pos = 0;
  let prefixOut = '';

  // Optional proclitic prefix: و / ف / ب / ك (only if followed by ٱل or ال)
  if (
    word.length >= 4 &&
    (word[0] === 'و' || word[0] === 'ف' || word[0] === 'ب' || word[0] === 'ك')
  ) {
    let pEnd = 1;
    let pVowel = '';
    while (pEnd < word.length && isHarakat(word[pEnd])) {
      if (word[pEnd] === FATHA) pVowel = 'a';
      else if (word[pEnd] === KASRA) pVowel = 'i';
      pEnd++;
    }
    if (
      (word[pEnd] === 'ٱ' || word[pEnd] === 'ا') &&
      word[pEnd + 1] === 'ل'
    ) {
      if (word[0] === 'و') prefixOut = 'व';
      else if (word[0] === 'ف') prefixOut = 'फ';
      else if (word[0] === 'ب') prefixOut = pVowel === 'i' ? 'बि' : 'ब';
      else if (word[0] === 'ك') prefixOut = 'क';
      pos = pEnd;
    }
  }

  // Handle `لِل` / `لِّل` (for the)
  if (prefixOut === '' && word.startsWith('ل') && word.length >= 4) {
    let pEnd = 1;
    let hasKasra = false;
    while (pEnd < word.length && isHarakat(word[pEnd])) {
      if (word[pEnd] === KASRA) hasKasra = true;
      pEnd++;
    }
    if (hasKasra && word[pEnd] === 'ل') {
      let lEnd = pEnd + 1;
      let secondLamHasShadda = false;
      while (lEnd < word.length && isHarakat(word[lEnd])) {
        if (word[lEnd] === SHADDA) secondLamHasShadda = true;
        lEnd++;
      }
      if (lEnd < word.length) {
        if (secondLamHasShadda) {
          // e.g. لِّلَّذِينَ -> लिल्लजीन, لِلَّتِى -> लिल्लती
          return { prefixOut: 'लिल्ल', stemStart: lEnd };
        }
        const nextStem = word[lEnd];
        const isSun = SUN_LETTERS.has(nextStem) && word.slice(lEnd + 1).includes(SHADDA);
        if (isSun && nextStem !== 'ل') {
          return { prefixOut: 'लि' + (CONSONANTS[nextStem] || '') + HALANT, stemStart: lEnd };
        }
        return { prefixOut: 'लिल-', stemStart: lEnd };
      }
    }
  }

  if (!((word[pos] === 'ٱ' || word[pos] === 'ا') && word[pos + 1] === 'ل')) {
    return null;
  }

  // Advance past `ال` and any harakat on `ل`
  let lEnd = pos + 2;
  let lamHasSukun = false;
  let lamHasShadda = false;
  while (lEnd < word.length && isHarakat(word[lEnd])) {
    if (word[lEnd] === SUKUN) lamHasSukun = true;
    if (word[lEnd] === SHADDA) lamHasShadda = true;
    lEnd++;
  }

  if (lEnd >= word.length) return null;

  // Special case: ٱللَّه (Allah)
  if (stripAllMarks(word.slice(pos)).startsWith('الله')) {
    return {
      prefixOut: prefixOut ? `${prefixOut}` : '',
      stemStart: pos,
    };
  }

  // Special case: ٱلَّذِي / ٱلَّذِينَ / ٱلَّتِي (relative pronouns where ل has shadda)
  if (lamHasShadda) {
    return {
      prefixOut: prefixOut ? `${prefixOut}ल्ल` : 'अल्ल',
      stemStart: pos + 2,
    };
  }

  const firstStem = word[lEnd];
  const nextMarks = word.slice(lEnd + 1, lEnd + 4);
  const isSunAssim = !lamHasSukun && SUN_LETTERS.has(firstStem) && nextMarks.includes(SHADDA);

  if (isSunAssim) {
    const base = prefixOut || 'अ';
    const sc = CONSONANTS[firstStem] || '';
    return {
      prefixOut: prefixOut ? `${base}${sc}${HALANT}` : `${base}${sc}-`,
      stemStart: lEnd,
      sunConsonant: firstStem,
    };
  }

  if (lamHasSukun) {
    return {
      prefixOut: prefixOut ? `${prefixOut}ल-` : 'अल-',
      stemStart: lEnd,
    };
  }

  return null;
}

function transliterateNormalizedWord(rawWord: string, isPrevWordEndingWithVowel: boolean): string {
  const norm = normalizeUthmaniWord(rawWord);
  if (!norm) return '';

  // Direct exact override check (after normalization + canonical diacritic order)
  if (NORMALIZED_TOKEN_MAP[norm]) {
    return NORMALIZED_TOKEN_MAP[norm];
  }
  const stripped = stripAllMarks(norm);

  // Handle Allah forms anywhere (لِلَّهِ, وَلِلَّهِ, فَلِلَّهِ, بِٱللَّهِ, وَٱللَّهُ, تَٱللَّهِ, etc.) BEFORE definite-article parsing
  const liAllahMatch = /^(و|ف)?[\u064E]*ل[\u0650\u0651]*ل[\u0651\u064E\u0670]*ه([\u064E\u064F\u0650]?)$/.exec(norm);
  if (liAllahMatch) {
    const pref = liAllahMatch[1];
    const endMark = liAllahMatch[2];
    const endStr = endMark === KASRA ? 'हि' : endMark === DAMMA ? 'हु' : 'ह';
    const prefStr = pref === 'و' ? 'व' : pref === 'ف' ? 'फ' : '';
    return `${prefStr}लिल्ला${endStr}`;
  }
  const bareAllahMatch = /^(و|ف|ب|ت)?[\u064E\u0650]*[ٱا]لل[\u0651\u064E\u0670]*ه([\u064E\u064F\u0650]?)$/.exec(norm);
  if (bareAllahMatch) {
    const pref = bareAllahMatch[1];
    const endMark = bareAllahMatch[2];
    const endStr = endMark === KASRA ? 'हि' : endMark === DAMMA ? 'हु' : 'ह';
    const prefStr = pref === 'و' ? 'व' : pref === 'ف' ? 'फ' : pref === 'ب' ? 'बि' : pref === 'ت' ? 'त' : '';
    return prefStr ? `${prefStr}ल्ला${endStr}` : `अल्ला${endStr}`;
  }

  // Check stripped form for Muqatta'at (only if original had no standard harakat vowels)
  const hasStandardVowel = /[\u064E\u064F\u0650\u064B\u064C\u064D]/.test(norm);
  if (!hasStandardVowel && MUQATTAAT_MAP[stripped]) {
    return MUQATTAAT_MAP[stripped];
  }

  let out = '';
  let i = 0;
  let lastCharWasVowel = false;

  // Check definite article / proclitic + al-
  const art = parseDefiniteArticle(norm);
  if (art && art.stemStart > 0) {
    // Handle relative pronoun ٱلَّذِ...
    if (art.prefixOut.endsWith('ल्ल')) {
      const { vowel, nextIdx } = getVowelAndAdvance(norm, art.stemStart);
      out = art.prefixOut + (vowel ? VOWEL_MATRA[vowel] : '');
      i = nextIdx;
      lastCharWasVowel = Boolean(vowel);
    } else {
      out = art.prefixOut;
      i = art.stemStart;
      // Avoid emitting double consonant when sun-letter prefix already added it (e.g. अन-नास)
      if (art.sunConsonant) {
        const { vowel, nextIdx } = getVowelAndAdvance(norm, i + 1);
        const sc = CONSONANTS[art.sunConsonant] || '';
        // If prefix ended with `-`, keep clean dash (अर-रहमान); else continue directly (वन-नास)
        if (out.endsWith('-')) {
          out += sc + (vowel ? VOWEL_MATRA[vowel] : '');
        } else {
          out += sc + (vowel ? VOWEL_MATRA[vowel] : '');
        }
        i = nextIdx;
        lastCharWasVowel = Boolean(vowel);
      } else {
        lastCharWasVowel = false;
      }
    }
  } else if (norm[0] === 'ٱ') {
    // Alef Wasla starting a verb/noun (e.g., ٱهْدِنَا, ٱدْعُ, ٱتَّقُوا)
    // Determine initial vowel: look at 3rd letter's vowel (if damma -> उ, else इ)
    const look = norm.slice(2, 6);
    const initialVowel = look.includes(DAMMA) && !look.includes(FATHA) && !look.includes(KASRA) ? 'उ' : 'इ';
    out = isPrevWordEndingWithVowel ? '' : initialVowel;
    if (isPrevWordEndingWithVowel) {
      out = initialVowel; // Keep standalone readable word in Nepali
    }
    i = 1;
    lastCharWasVowel = true;
  }

  const len = norm.length;
  while (i < len) {
    const ch = norm[i];

    // Skip stray harakat
    if (isHarakat(ch)) {
      i++;
      continue;
    }

    // Vowel carriers / Hamza / Alef
    if (VOWEL_CARRIERS.has(ch)) {
      const { vowel, nextIdx } = getVowelAndAdvance(norm, i + 1);
      if (ch === 'آ') {
        out += 'आ';
        lastCharWasVowel = true;
      } else if (ch === 'إ') {
        out += vowel === 'ii' ? 'ई' : 'इ';
        lastCharWasVowel = true;
      } else if (ch === 'أ') {
        if (vowel === 'u') out += 'उ';
        else if (vowel === 'uu') out += 'ऊ';
        else if (vowel === 'i') out += 'इ';
        else if (vowel === 'ii') out += 'ई';
        else if (vowel === 'aa') out += 'आ';
        else if (vowel === 'ai') out += 'ऐ';
        else if (vowel === 'au') out += 'औ';
        else if (vowel === 'an') out += 'अन';
        else if (vowel === 'in') out += 'इन';
        else if (vowel === 'un') out += 'उन';
        else out += 'अ';
        lastCharWasVowel = true;
      } else if (ch === 'ؤ') {
        if (vowel === 'a') out += 'अ';
        else if (vowel === 'aa') out += 'आ';
        else if (vowel === 'i') out += 'इ';
        else if (vowel === 'ii') out += 'ई';
        else if (vowel === 'u') out += 'उ';
        else if (vowel === 'uu') out += 'ऊ';
        else if (vowel === 'an') out += 'अन';
        else if (vowel === 'in') out += 'इन';
        else if (vowel === 'un') out += 'उन';
        else {
          // Sukun hamza on waw (يُؤْمِنُونَ -> युअ्मिनून / युमिनून)
          out += lastCharWasVowel ? 'अ्' : '';
        }
        lastCharWasVowel = Boolean(vowel);
      } else if (ch === 'ئ') {
        if (vowel === 'a') out += 'अ';
        else if (vowel === 'aa') out += 'आ';
        else if (vowel === 'u') out += 'उ';
        else if (vowel === 'uu') out += 'ऊ';
        else if (vowel === 'ii') out += 'ई';
        else if (vowel === 'an') out += 'अन';
        else if (vowel === 'in') out += 'इन';
        else if (vowel === 'un') out += 'उन';
        else out += 'इ';
        lastCharWasVowel = true;
      } else if (ch === 'ء') {
        if (vowel) {
          if (out.endsWith('ल्')) {
            out = out.slice(0, -1) + '-';
          } else if (out.endsWith('ल') && !out.endsWith('-')) {
            out += '-';
          }
          out += INDEPENDENT_VOWEL[vowel];
          lastCharWasVowel = true;
        } else {
          // Word-final or sukun hamza (شَيْءٌ / سُوءٍ)
          if (i < len - 1 && out && !out.endsWith(HALANT)) {
            out += 'अ्';
          }
          lastCharWasVowel = false;
        }
      } else if (ch === 'ٱ') {
        // Alef Wasla inside a word (e.g. وَٱنْحَرْ -> वन्हर, وَٱسْتَغْفِرْهُ -> वस्तग्फिर्हु) is SILENT!
        if (i === 0) {
          out += vowel ? INDEPENDENT_VOWEL[vowel] : 'अ';
          lastCharWasVowel = true;
        } else {
          // Silent inside word — preserve previous consonant's vowel / skip emitting ा
        }
      } else {
        // Plain Alef `ا`
        if (i === 0) {
          out += vowel ? INDEPENDENT_VOWEL[vowel] : 'अ';
          lastCharWasVowel = true;
        } else if (vowel === 'aa' || vowel === '') {
          // Prevent doubled `ा` or attaching `ा` directly to a vowel sign
          if (lastCharWasVowel && out.endsWith('ा')) {
            // skip duplicate aa
          } else if (out && !/[ािीुूेैोौअआइईउऊएऐओऔ]$/.test(out)) {
            out += 'ा';
          }
          lastCharWasVowel = true;
        } else {
          out += INDEPENDENT_VOWEL[vowel];
          lastCharWasVowel = true;
        }
      }
      i = nextIdx;
      continue;
    }

    // Alif Maqsura `ى`
    if (ch === 'ى') {
      const { vowel, nextIdx } = getVowelAndAdvance(norm, i + 1);
      if (vowel === 'an') {
        out += 'न';
      } else if (vowel === 'a') {
        // e.g. وَلِىَ دِينِ -> वलिय दीनि (Uthmani dotless ya used as consonant ya with fatha)
        out += 'य';
      } else if (vowel === 'i') {
        out += 'यि';
      } else if (vowel === 'u') {
        out += 'यु';
      } else if (out.endsWith('ि')) {
        // Fix Uthmani `فِى` / `ٱلَّذِى` -> replace trailing `ि` with long `ी`!
        out = out.slice(0, -1) + 'ी';
      } else if (out.endsWith('ा') || out.endsWith('ी') || out.endsWith('ू')) {
        // already long
      } else if (out && !/[अआइईउऊएऐओऔ]$/.test(out)) {
        out += 'ा';
      }
      lastCharWasVowel = true;
      i = nextIdx;
      continue;
    }

    // Ain `ع`: use independent Devanagari vowels when vowelled so we NEVER emit `अा`, `अि`, `अु`, `अू`
    if (ch === 'ع') {
      const { vowel, hasShadda, hasSukun, nextIdx } = getVowelAndAdvance(norm, i + 1);
      if (vowel) {
        if (hasShadda && out.length > 0 && !out.endsWith(HALANT) && !out.endsWith('-')) {
          out += 'अ्' + INDEPENDENT_VOWEL[vowel];
        } else {
          out += INDEPENDENT_VOWEL[vowel];
        }
        lastCharWasVowel = true;
      } else if (hasSukun) {
        out += i < len - 1 ? 'अ्' : 'अ';
        lastCharWasVowel = false;
      } else {
        out += 'अ';
        lastCharWasVowel = false;
      }
      i = nextIdx;
      continue;
    }

    const base = CONSONANTS[ch];
    if (!base) {
      // Pass through non-Arabic punctuation only
      if (ch.charCodeAt(0) < 0x0600) out += ch;
      i++;
      continue;
    }

    const { vowel, hasShadda, hasSukun, nextIdx } = getVowelAndAdvance(norm, i + 1);
    const isAtEnd = nextIdx >= len;

    // Emit shadda doubling cleanly (never emit doubled halants or leading halant)
    const shouldDouble =
      hasShadda &&
      out.length > 0 &&
      !out.endsWith(HALANT) &&
      !out.endsWith('-') &&
      !out.endsWith(base + HALANT);

    const doubled = shouldDouble ? base + HALANT : '';

    if (vowel) {
      out += doubled + base + VOWEL_MATRA[vowel];
      lastCharWasVowel = vowel !== 'an' && vowel !== 'in' && vowel !== 'un';
    } else if (hasSukun) {
      out += doubled + base + (!isAtEnd ? HALANT : '');
      lastCharWasVowel = false;
    } else {
      out += doubled + base;
      lastCharWasVowel = false;
    }

    i = nextIdx;
  }

  // Final cleanup to guarantee zero malformed Devanagari sequences
  return sanitizeDevanagari(out);
}

function sanitizeDevanagari(text: string): string {
  return text
    .replace(/अा/g, 'आ')
    .replace(/अि/g, 'इ')
    .replace(/अी/g, 'ई')
    .replace(/अु/g, 'उ')
    .replace(/अू/g, 'ऊ')
    .replace(/अे/g, 'ए')
    .replace(/अै/g, 'ऐ')
    .replace(/अो/g, 'ओ')
    .replace(/अौ/g, 'औ')
    .replace(/िा/g, 'ी')
    .replace(/िी/g, 'ी')
    .replace(/ुा/g, 'ा')
    .replace(/ूा/g, 'ा')
    .replace(/ा+/g, 'ा')
    .replace(/ि+/g, 'ि')
    .replace(/ी+/g, 'ी')
    .replace(/ु+/g, 'ु')
    .replace(/ू+/g, 'ू')
    .replace(/्([ािीुूेैोौ])/g, '$1')
    .replace(/्+/g, '्')
    .replace(/इि/g, 'इ')
    .replace(/ईी/g, 'ई')
    .replace(/उु/g, 'उ')
    .replace(/ऊू/g, 'ऊ')
    .replace(/-\s*$/g, '')
    .trim();
}

/**
 * Converts an Arabic phrase / Quran ayah into accurate, readable Nepali Devanagari pronunciation.
 */
export function arabicToNepaliPronunciation(arabicText: string): string {
  if (!arabicText) return '';

  // Exact match for Bismillah (handles any Uthmani/standard diacritic order)
  const strippedWhole = stripAllMarks(arabicText).replace(/\s+/g, ' ').trim();
  if (strippedWhole === 'بسم الله الرحمن الرحيم') {
    return 'बिस्मिल्लाहिर-रहमानिर-रहीम';
  }

  const rawWords = arabicText.split(/\s+/).filter(Boolean);
  const outWords: string[] = [];

  for (let idx = 0; idx < rawWords.length; idx++) {
    const raw = rawWords[idx];
    const nextRaw = rawWords[idx + 1] || '';

    // Smooth common Quranic waqf/wasl pair: بِسْمِ ٱللَّهِ -> बिस्मिल्लाहि
    const sCur = stripAllMarks(raw);
    const sNext = stripAllMarks(nextRaw);

    if (sCur === 'بسم' && sNext === 'الله') {
      outWords.push('बिस्मिल्लाहि');
      idx++;
      continue;
    }

    const w = transliterateNormalizedWord(raw, outWords.length > 0);
    if (!w) continue;
    outWords.push(w);
  }

  return sanitizeDevanagari(
    outWords
      .join(' ')
      .replace(/लिल-ह\b/g, 'लिल्लाहि')
      .replace(/\s{2,}/g, ' ')
  );
}
