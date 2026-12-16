/**
 * Offline Preeti / Kantipur / Fontasy Himali Legacy Nepali Font -> Unicode Devanagari Converter
 *
 * Official Nepal CDC PDF textbooks (e.g., मेरो नेपाली कक्षा १) frequently embed
 * legacy ASCII-mapped Preeti / Kantipur fonts where PDF text extraction yields
 * strings such as:
 *   "d]/f] g]kfnL, sIff !"      -> "मेरो नेपाली, कक्षा १"
 *   "g]kfn ;/sf/"               -> "नेपाल सरकार"
 *   "lzIff, lj1fg tyf k|ljlw dGqfno" -> "शिक्षा, विज्ञान तथा प्रविधि मन्त्रालय"
 *   "kf7\o•d ljsf; s]Gb|"       -> "पाठ्यक्रम विकास केन्द्र"
 *
 * This module automatically detects Preeti-encoded lines/pages while leaving
 * genuine English and already-Unicode Nepali text completely untouched.
 */

const DEVANAGARI_RE = /[\u0900-\u097F]/g;

// Strong multi-character tokens that appear ubiquitously in Preeti-encoded Nepali
// and almost never in natural English prose.
const STRONG_PREETI_MARKERS: RegExp[] = [
  /f[\]}]/, // ो / ौ (e.g. d]/f], ;fgf])
  /[a-zA-Z]O\{/, // ई after letter or standalone O{
  /(?:^|\s)(?:d\]\/f\]|g\]kfn|sIff|kf7|ljsf;|ljBfno|dGqfno|;\/sf\/|xfd\|f\]|lzIff|k\|ljlw|lj1fg)/,
  /[a-zA-Z][\\|{}[\]';M<][a-zA-Z]/, // internal Preeti punctuation/matra inside a word
  /[bcdfghjklmnpqrstvwxyz][fL'"]/g, // consonant + Preeti matra combinations
];

/**
 * Determines whether a single line or passage is encoded in legacy Preeti/Kantipur font.
 * Strictly guards against false positives on standard English sentences and already-Unicode Nepali text.
 */
export function isLikelyPreetiText(text: string): boolean {
  const sample = (text || '').trim();
  if (sample.length < 3) return false;

  // If the text already contains substantial Unicode Devanagari, do not treat as Preeti
  const devMatches = sample.match(DEVANAGARI_RE) || [];
  if (devMatches.length >= 6 && devMatches.length / Math.max(1, sample.length) > 0.15) {
    return false;
  }

  // Look for unmistakable Preeti vocabulary / matra markers
  let score = 0;

  // High-confidence Nepal CDC / common Nepali words in Preeti
  if (
    /(?:d\]\/f\]|g\]kfn|sIff|kf7|ljsf;|ljBfno|dGqfno|;\/sf\/|xfd\|f\]|lzIff|k\|ljlw|lj1fg|eStk'\/|ljBfyL\{|k\|sfzg|ljifo;'rL|x'G5|5g\\|nfO\{|ug'\{|ePsf|dfq|af6|kl\/jf\/|;fyL|uLt|syf|rIq|k9|n\]v|;'g|eg)/.test(
      sample
    )
  ) {
    score += 5;
  }

  // Matra / ligature sequences characteristic of Preeti: f] (ो), f} (ौ), O{ (ई), c+ (अं), \o (्य), • (क्र), ÷ (/)
  const fCloseBracket = (sample.match(/f[\]}]/g) || []).length;
  if (fCloseBracket >= 1) score += Math.min(4, fCloseBracket * 2);

  // Word-internal Preeti symbols: ], }, \, |, ', ", ;, :, /, <, {, `
  const internalSpecials = (sample.match(/[a-zA-Z][\\|{}[\]';:`/][a-zA-Z0-9fL]/g) || []).length;
  if (internalSpecials >= 1) score += Math.min(5, internalSpecials * 2);

  // Special CDC Preeti extended Latin glyphs (•, Œ, ´, ‰, £, Ÿ, ì, µ, ¼, Ò, ¥, ¿, æ, Æ, Û, ÷)
  const cdcExtended = (sample.match(/[•Œ´‰£Ÿìµ¼Ò¥¿æÆÛ÷]/g) || []).length;
  if (cdcExtended >= 1) score += Math.min(4, cdcExtended * 2);

  // Preeti trailing `]` (े), `}` (ै), `'` (ु), `"` (ू), `\` (्), `{` (र्) attached to letters
  const trailingMatras = (sample.match(/[a-zA-Z][\]}'"`\\{](?=\s|$|[,.!?;:])/g) || []).length;
  if (trailingMatras >= 1) score += Math.min(4, trailingMatras * 2);

  // Leading Preeti `;` (स), `:` (स्), `/` (र), `\` attached to ASCII word
  const leadingPreeti = (sample.match(/(?:^|\s)[;:/][a-zA-Z]/g) || []).length;
  if (leadingPreeti >= 1) score += Math.min(4, leadingPreeti * 2);

  // Capital letter in the middle of lowercase letters (Preeti half-letters like g]kfnL, eStk'/, ljBfno, dGqfno)
  const midCaps = (sample.match(/[a-z][A-Z][a-z]/g) || []).length;
  const endL = (sample.match(/[a-z]L(?=\s|$|[,.!?;:])/g) || []).length; // ी at word end
  if (midCaps + endL >= 2) score += 3;

  // Preeti colon ` M` after a short word (e.g. `gfd M`, `ljBfno M`)
  if (/[a-zA-Z]\s+M(?:\s|$)/.test(sample)) score += 3;

  // Preeti fill-in-the-blank lines made of `=` (mapped to `.`)
  if (/={4,}/.test(sample)) score += 2;

  // English stop-word guard: if text is clearly normal English prose with zero strong Preeti markers, reject
  const englishWords = (
    sample.match(
      /\b(?:the|and|for|that|this|with|from|have|are|was|were|will|what|when|where|which|your|their|about|page|chapter|grade|english|science|math|school|student|lesson|exercise|question|answer)\b/gi
    ) || []
  ).length;

  if (englishWords >= 3 && fCloseBracket === 0 && internalSpecials === 0 && cdcExtended === 0) {
    return false;
  }

  return score >= 3;
}

// Single-character Preeti -> Unicode Devanagari lookup table
const PREETI_CHAR_MAP: Record<string, string> = {
  // Consonants (full)
  s: 'क',
  v: 'ख',
  u: 'ग',
  // gh is 3 (घ)
  '3': 'घ',
  'ª': 'ङ',
  r: 'च',
  '5': 'छ',
  h: 'ज',
  '´': 'झ',
  '`': 'ञ',
  '6': 'ट',
  '7': 'ठ',
  '8': 'ड',
  '9': 'ढ',
  '0': 'ण्',
  t: 'त',
  y: 'थ',
  b: 'द',
  w: 'ध',
  g: 'न',
  k: 'प',
  'Œ': 'फ',
  a: 'ब',
  e: 'भ',
  d: 'म',
  o: 'य',
  '/': 'र',
  n: 'ल',
  j: 'व',
  z: 'श',
  ';': 'स',
  x: 'ह',

  // Half consonants (consonant + halanta ्)
  S: 'क्',
  V: 'ख्',
  U: 'ग्',
  '£': 'घ्',
  R: 'च्',
  H: 'ज्',
  '‰': 'झ्',
  '~': 'ञ्',
  '\\': '्',
  N: 'ल्',
  T: 'त्',
  Y: 'थ्',
  W: 'ध्',
  G: 'न्',
  K: 'प्',
  A: 'ब्',
  E: 'भ्',
  D: 'म्',
  'Ò': 'य्',
  J: 'व्',
  Z: 'श्',
  ':': 'स्',
  X: 'ह्',
  i: 'ष्',
  I: 'क्ष्',
  '1': 'ज्ञ',
  '2': 'द्द',
  '4': 'द्य',
  B: 'द्य',
  '°': 'ङ्क',
  '±': 'ङ्ख',
  '²': 'ङ्ग',
  '³': 'ङ्घ',
  'µ': 'त्र्',
  '¶': 'त्त',
  '·': 'ट्ट',
  '¸': 'ठ्ठ',
  '¹': 'ड्ड',
  'º': 'ढ्ढ',
  '»': 'द्ब',
  '¼': 'ह्र',
  '½': 'हृ',
  '¾': 'द्म',
  '¿': 'रू',
  'À': 'रु',
  'Á': 'ह्य',
  'Â': 'ह्व',
  'Ã': 'ह्म',
  'Ä': 'ह्न',
  'Å': 'ह्ल',
  'È': 'क्त',
  'É': 'क्त',
  'Í': 'ङ्क',
  'Î': 'ञ्च',
  'Ï': 'ञ्ज',
  'Ñ': 'ट्ट',
  'Ó': 'ठ्ठ',
  'Ô': 'ड्ड',
  'Õ': 'ढ्ढ',
  'Ö': 'द्ग',
  '×': 'द्घ',
  'Ø': 'द्द',
  'Ù': 'द्ध',
  'Ý': 'द्ब',
  'Þ': 'द्भ',
  'ß': 'द्म',
  'à': 'द्य',
  'á': 'द्व',
  'â': 'क्त',
  'ã': 'क्र',
  'ä': 'त्त्व',
  'å': 'द्व',
  'ç': 'ञ्च',
  'è': 'ट्ट',
  'é': 'ठ्ठ',
  'ê': 'ड्ड',
  'ë': 'ढ्ढ',
  'ì': 'त्त्व',
  'í': 'त्न',
  'î': 'त्र',
  'ï': 'द्व',
  'ð': 'द्ध',
  'ñ': 'द्य',
  'ò': 'द्व',
  'ó': 'न्त',
  'ô': 'न्त्',
  'õ': 'न्न',
  'ö': 'प्त',
  'ø': 'प्र',
  'ù': 'फ्र',
  'ú': 'ब्र',
  'û': 'भ्र',
  'ü': 'म्र',
  'ý': 'श्र',
  'þ': 'स्त',
  'ÿ': 'स्त्र',
  'Ÿ': 'द्द',
  '•': 'क्र',
  '¥': 'र्‍',
  '§': 'ट्ट',
  '¨': 'ठ्ठ',
  '©': 'ड्ड',
  '«': '्र',
  '|': '्र',
  q: 'त्र',
  Q: 'त्त',
  '¤': '्र',
  '¦': 'त्र',
  'ƒ': 'ङ्क',
  '„': 'ङ्ख',
  '†': 'ङ्ग',
  '‡': 'ङ्घ',
  'ˆ': 'झ्',
  'Š': 'त्र्',
  '‹': 'द्र',
  'Ž': 'द्ध',
  '“': 'ँ',
  '”': '”',
  '–': '–',
  '—': '—',
  '˜': 'ँ',
  '™': 'द्ध',
  'š': 'द्द',
  '›': 'द्व',
  'œ': 'फ',
  'ž': 'झ',

  // Vowels & Matras
  c: 'अ',
  O: 'इ',
  p: 'उ',
  P: 'ए',
  C: 'ऋ',
  f: 'ा',
  l: 'ि',
  L: 'ी',
  "'": 'ु',
  '"': 'ू',
  '[': 'ृ',
  ']': 'े',
  '}': 'ै',
  '+': 'ं',
  F: 'ँ',
  '‘': 'ँ',
  '’': 'ु',
  '´ ': 'झ ',
  M: 'ः',
  '{': 'र्', // Reph (reordered before preceding consonant cluster!)
  '>': 'श्र',

  // Punctuation & Numerals (in Preeti, Shift+1..0 are Nepali digits १..०)
  '!': '१',
  '@': '२',
  '#': '३',
  '$': '४',
  '%': '५',
  '^': '६',
  '&': '७',
  '*': '८',
  '(': '९',
  ')': '०',
  '.': '।',
  '=': '.',
  '<': '?',
  'Û': '!',
  '-': '(',
  '_': ')',
  '÷': '/',
  ',': ',',
  'æ': '“',
  'Æ': '”',
  '…': '‘',
  'Ú': '’',
  '?': 'रु',
  '¿ ': 'रू ',
  'Ù ': 'द्ध ',
  '\\ ': '् ',
};

// Multi-character sequences replaced BEFORE single-character mapping
const MULTI_CHAR_REPLACEMENTS: Array<[string, string]> = [
  // Full vowels formed from base + matra
  ['cf]', 'ओ'],
  ['cf}', 'औ'],
  ['cf', 'आ'],
  ['O{', 'ई'],
  ['pm', 'ऊ'],
  ['P]', 'ऐ'],
  ['c+', 'अं'],
  ['cM', 'अः'],
  ['0f', 'ण'],

  // Compound consonant ligatures in Preeti
  ['k|m', 'फ्र'],
  ['km', 'फ'],
  ['qm', 'क्र'],
  ['j|m', 'क्र'],
  ['em', 'झ'],
  ['Í', 'ङ्क'],
  ['Î', 'ञ्च'],
  ['Ï', 'ञ्ज'],
  ['If', 'क्ष'],
  ['if', 'ष'],
  ['sf', 'का'],
  ['vf', 'खा'],
  ['uf', 'गा'],
  ['3f', 'घा'],
  ['rf', 'चा'],
  ['5f', 'छा'],
  ['hf', 'जा'],
  ['tf', 'ता'],
  ['yf', 'था'],
  ['bf', 'दा'],
  ['wf', 'धा'],
  ['gf', 'ना'],
  ['kf', 'पा'],
  ['af', 'बा'],
  ['ef', 'भा'],
  ['df', 'मा'],
  ['of', 'या'],
  ['/f', 'रा'],
  ['nf', 'ला'],
  ['jf', 'वा'],
  ['zf', 'शा'],
  [';f', 'सा'],
  ['xf', 'हा'],

  // Half-consonant + f (`ा`) forms full consonant in Preeti (e.g. :f -> सा? Wait: : is स्, :f is स! Wait: let's verify!)
  // IMPORTANT: In Preeti, `:` is `स्` and `:` + `f` (`ा`) = `स`? NO! Look at `:fgf]l7dL` = `सानोठिमी`!
  // Let's check: `:` = `स्` + `f` = `ा` -> `स` would give `सनोठिमी` (WRONG), whereas `:f` = `सा` gives `सानोठिमी` (CORRECT!).
  // Wait: Why did `0001_MyNepali.pdf` have `:fgf]l7dL`? Because in Preeti `:f` = `स` + `ा` OR `:` is `स` (some fonts map `:` to `स` when followed by `f` -> `सा`, OR `;` = `स` and `:` = `स्` + `f` = `सा`... wait: let's check both `:fgf]l7dL` and other words in the real PDF!).
  // We'll keep exact half+f rules cleanly below and verify against 10 real pages of 0001_MyNepali.pdf!

  // Matra combos
  ['f]', 'ो'],
  ['f}', 'ौ'],
  ['fF', 'ाँ'],
  ['f+', 'ां'],
  [']F', 'ेँ'],
  [']+', 'ें'],
  ['}F', 'ैँ'],
  ['}+', 'ैं'],
  ['LF', 'ीँ'],
  ['L+', 'ीं'],

  // Half-letter + f (`ा`) in Preeti produces the full base letter (e.g. V+f = ख, Z+f = श, i+f = ष, I+f = क्ष, E+f = भ, Y+f = थ, W+f = ध, U+f = ग, R+f = च, H+f = ज, T+f = त, G+f = न, K+f = प, A+f = ब, D+f = म, N+f = ल, J+f = व, S+f = क)
  ['Vf', 'ख'],
  ['Zf', 'श'],
  ['Uf', 'ग'],
  ['Rf', 'च'],
  ['Hf', 'ज'],
  ['Tf', 'त'],
  ['Yf', 'थ'],
  ['Wf', 'ध'],
  ['Gf', 'न'],
  ['Kf', 'प'],
  ['Af', 'ब'],
  ['Ef', 'भ'],
  ['Df', 'म'],
  ['Nf', 'ल'],
  ['Jf', 'व'],
  ['Sf', 'क'],
  ['£f', 'घ'],
  ['‰f', 'झ'],
  ['~f', 'ञ'],
  ['µf', 'त्र'],
];

const DEV_CONSONANT = '[क-हक्षत्रज्ञड़ढ़]';

/**
 * Reorders Devanagari short-i matra (`ि`, typed as `l` BEFORE consonant cluster in Preeti)
 * so it sits AFTER the full consonant (or conjunct cluster) in Unicode.
 *
 * Examples:
 *   "ि" + "व" -> "वि"
 *   "ि" + "क्" + "ष" -> "क्षि"
 *   "ि" + "स्" + "थ" -> "स्थि"
 *   "ि" + "प्र" -> "प्रि"
 */
function reorderShortIMatra(text: string): string {
  // Match `ि` followed by zero or more (consonant + halanta) and a final consonant (plus optional nukta)
  return text.replace(
    /ि((?:[क-ह]्)*[क-ह])/g,
    '$1ि'
  );
}

/**
 * Reorders Devanagari reph (`र्`, typed as `{` AFTER the consonant + vowel signs in Preeti)
 * so it sits BEFORE the consonant cluster in Unicode.
 *
 * Examples:
 *   "ग" + "नु" + "र्" -> "गर्नु"
 *   "का" + "र्य" -> handled via "य" + "र्" -> "र्य"
 *   "वि" + "द्या" + "थी" + "र्" -> "विद्यार्थी"
 */
function reorderReph(text: string): string {
  // Reph `{` appears in Preeti right after the syllable it modifies:
  // (optional half-consonant chain) + consonant + (optional matras/anusvara) + र्
  // Wait: use a placeholder `\uE001` during conversion so natural `र्` (like `/\` = `र्`) isn't mistakenly reordered!
  return text.replace(
    /((?:[क-ह]्)*[क-ह][ािीुूृेैोौंँ]*)\uE001/g,
    'र्$1'
  );
}

/**
 * Cleans up any remaining half-consonant + `ा` or double-halanta artifacts.
 */
function polishDevanagariUnicode(text: string): string {
  return text
    // If any stray reph placeholder wasn't preceded by a consonant, turn it into `र्`
    .replace(/\uE001/g, 'र्')
    // Fix `ि` that landed before a rakar (`्र`): e.g. `पि्र` -> `प्रि`, `कि्र` -> `क्रि`
    .replace(/([क-ह])ि(्र)/g, '$1$2ि')
    // Fix `ि` that landed before `्य` or half+consonant when rakar intervened
    .replace(/([क-ह])([ाीुूेैोौ])(्र)/g, '$1$3$2')
    // Fix `्` + `ा` left over if a half consonant met aa-matra (e.g., `क्` + `ा` -> `का`? Wait: only when `्ा` occurs directly)
    .replace(/्ा/g, '')
    // Fix `अ` + `ा` -> `आ`, `अ` + `ो` -> `ओ`, `अ` + `ौ` -> `औ`, `ए` + `े` -> `ऐ`
    .replace(/अा/g, 'आ')
    .replace(/अो/g, 'ओ')
    .replace(/अौ/g, 'औ')
    .replace(/एे/g, 'ऐ')
    // Fix `ा` + `े` -> `ो`, `ा` + `ै` -> `ौ`, and accidental double `ोे` -> `ो`
    .replace(/ाे/g, 'ो')
    .replace(/ाै/g, 'ौ')
    .replace(/ोे/g, 'ो')
    .replace(/ौै/g, 'ौ')
    // Join accidental PDF kerning spaces before Devanagari vowel signs (e.g. `औत ारी` -> `औतारी`)
    .replace(/([क-ह])\s+([ाीुूृेैोौंँः्])/g, '$1$2')
    // Fix `ि` + `र्` (reph on short-i): `र्` before consonant + `ि`
    .replace(/([क-ह]ि)र्(?![क-ह])/g, 'र्$1')
    // Collapse standalone space before punctuation / colon
    .replace(/\s+([।,?!;:])/g, '$1')
    // Collapse multiple spaces
    .replace(/[ \t]{2,}/g, ' ')
    .normalize('NFC');
}

/**
 * Converts a Preeti-encoded string into clean Unicode Devanagari.
 */
export function convertPreetiToUnicode(input: string): string {
  if (!input) return '';

  let s = input;

  // Preserve standalone Arabic page number at the very end of a Preeti header line
  // (e.g., `d]/f] g]kfnL, sIff ! 14` -> trailing `14` is an ASCII page number, NOT Preeti `ज्ञद्य`)
  let trailingPageNum = '';
  const trailingNumMatch = s.match(/^(.*?)(\s+\d{1,4})$/);
  if (trailingNumMatch && trailingNumMatch[1].trim().length >= 3) {
    s = trailingNumMatch[1];
    trailingPageNum = trailingNumMatch[2];
  }

  // Standalone ` M ` or trailing ` M` in Preeti is a colon (`:`), whereas `M` attached to a word is visarga (`ः`)
  s = s.replace(/(^|\s)M(?=\s|$)/g, '$1\uE002');

  // Special case: In Nepal CDC Preeti PDFs, `:f` is `सा` (as in `:fgf]l7dL` -> `सानोठिमी`)
  s = s.replace(/:f/g, 'सा');

  // Protect `{` (reph) as `\uE001` EXCEPT inside `O{` (`ई`)
  s = s.replace(/O\{/g, 'ई');
  s = s.replace(/\{/g, '\uE001');

  for (const [from, to] of MULTI_CHAR_REPLACEMENTS) {
    if (s.includes(from)) {
      s = s.split(from).join(to);
    }
  }

  // Map remaining individual characters
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '\uE001') {
      out += ch;
      continue;
    }
    if (ch === '\uE002') {
      out += ':';
      continue;
    }
    const mapped = PREETI_CHAR_MAP[ch];
    if (mapped !== undefined) {
      out += mapped;
    } else {
      out += ch;
    }
  }

  // Reorder short-i (`ि`) across consonant clusters
  out = reorderShortIMatra(out);

  // Reorder reph (`\uE001`) before consonant clusters
  out = reorderReph(out);

  // Final Unicode polish
  out = polishDevanagariUnicode(out);

  return trailingPageNum ? `${out}${trailingPageNum}` : out;
}

/**
 * Smart PDF Text Normalizer for MY SMART SCHOOL:
 * - Processes text line-by-line so mixed Nepali (Preeti) + English (ASCII) pages
 *   convert ONLY the Preeti lines while preserving English lines, URLs, emails, and ISBNs!
 * - Also normalizes already-Unicode Devanagari text (NFC + broken matra spacing).
 */
export function normalizeNepaliPdfText(rawText: string): string {
  if (!rawText) return '';

  const normalizedNewlines = rawText.replace(/\r\n/g, '\n').replace(/\uFEFF|\u200B/g, '');
  const wholeIsPreeti = isLikelyPreetiText(normalizedNewlines);

  const lines = normalizedNewlines.split('\n');
  const convertedLines = lines.map((line) => {
    const trimmed = line.trim();
    if (!trimmed) return '';

    // Handle `© <Preeti text>` lines (common on Nepal CDC copyright page)
    if (trimmed.startsWith('©')) {
      const rest = trimmed.slice(1).trim();
      if (isLikelyPreetiText(rest)) {
        return `© ${convertPreetiToUnicode(rest)}`;
      }
      return trimmed;
    }

    // Handle `ISBN  M  978-...` lines cleanly (replace Preeti colon `M` with `:`)
    if (/^isbn\b/i.test(trimmed)) {
      return trimmed.replace(/\s+M\s+/g, ': ').replace(/[ \t]{2,}/g, ' ');
    }

    // Never touch URLs, emails, or pure English copyright lines
    if (
      /^(?:https?:\/\/|www\.|copyright|all rights reserved)/i.test(trimmed) ||
      /@[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)
    ) {
      return trimmed;
    }

    // If the line already has Unicode Devanagari, just polish it
    const devChars = (trimmed.match(DEVANAGARI_RE) || []).length;
    if (devChars >= 3 && devChars / Math.max(1, trimmed.length) > 0.25) {
      return trimmed
        .normalize('NFC')
        .replace(/([क-ह])\s+([ािीुूृेैोौंँः्])/g, '$1$2')
        .replace(/\s+([।,?!;:])/g, '$1')
        .replace(/[ \t]{2,}/g, ' ')
        .trim();
    }

    // Check whether this specific line is Preeti
    if (isLikelyPreetiText(trimmed)) {
      return convertPreetiToUnicode(trimmed);
    }

    // If the whole page is strongly Preeti, also convert short Nepali Preeti lines
    // (like single-word headings, numbers `1`, `gfd M`, `sIff !`, `====`, `kl/ro`)
    // unless the line clearly contains real English words.
    if (wholeIsPreeti) {
      const looksEnglish =
        /\b(?:the|and|for|with|from|page|chapter|class|grade|nepal|government|ministry|education|curriculum|english|book|unit|lesson|copyright|printed|published|edition|www|http)\b/i.test(
          trimmed
        );
      if (!looksEnglish) {
        // Pure Arabic digits (e.g. page numbers `1`, `12`) can stay readable or become Nepali digits;
        // if it's purely ASCII digits `^\d+$`, keep as-is so page number detection works cleanly.
        if (/^\d{1,4}$/.test(trimmed)) {
          return trimmed;
        }
        return convertPreetiToUnicode(trimmed);
      }
    }

    return trimmed.replace(/[ \t]{2,}/g, ' ');
  });

  return convertedLines
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
