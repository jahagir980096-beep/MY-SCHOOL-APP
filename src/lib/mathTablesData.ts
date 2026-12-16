// ============================================================================
// 100% OFFLINE MULTIPLICATION TABLES 2 TO 20 (पहाड़ा २ देखि २० सम्म)
// Spoken English ("2 ones are 2" / "2 one-za 2") & Authentic नेपाली ("२ एकान् २")
// ============================================================================

export interface MathTableRow {
  base: number;
  multiplier: number;
  product: number;
  eqEn: string;
  eqNe: string;
  spokenEn: string;
  readGuideEn: string;
  spokenNe: string;
  romanNe: string;
}

export interface MathTableData {
  base: number;
  baseNe: string;
  titleEn: string;
  titleNe: string;
  rows: MathTableRow[];
  fullSpeechEn: string;
  fullSpeechNe: string;
}

const NEPALI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];

export function toNepaliDigits(num: number): string {
  return String(num)
    .split('')
    .map((ch) => (ch >= '0' && ch <= '9' ? NEPALI_DIGITS[Number(ch)] : ch))
    .join('');
}

const EN_MULTIPLIER_WORDS: Record<number, { spoken: string; guide: string }> = {
  1: { spoken: 'ones are', guide: 'one-za' },
  2: { spoken: 'twos are', guide: 'two-za' },
  3: { spoken: 'threes are', guide: 'three-za' },
  4: { spoken: 'fours are', guide: 'four-za' },
  5: { spoken: 'fives are', guide: 'five-za' },
  6: { spoken: 'sixes are', guide: 'six-za' },
  7: { spoken: 'sevens are', guide: 'seven-za' },
  8: { spoken: 'eights are', guide: 'eight-za' },
  9: { spoken: 'nines are', guide: 'nine-za' },
  10: { spoken: 'tens are', guide: 'ten-za' },
};

const NE_MULTIPLIER_WORDS: Record<number, { ne: string; roman: string }> = {
  1: { ne: 'एकान्', roman: 'ekaan' },
  2: { ne: 'दुना', roman: 'duna' },
  3: { ne: 'तियाँ', roman: 'tiyaan' },
  4: { ne: 'चौको', roman: 'chauko' },
  5: { ne: 'पन्चे', roman: 'panche' },
  6: { ne: 'छक्का', roman: 'chhakka' },
  7: { ne: 'सत्ता', roman: 'satta' },
  8: { ne: 'अठ्ठा', roman: 'aththa' },
  9: { ne: 'नवाँ', roman: 'nawaan' },
  10: { ne: 'दसान्', roman: 'dasaan' },
};

const NE_BASE_WORDS: Record<number, { ne: string; roman: string }> = {
  2: { ne: 'दुई', roman: 'Dui' },
  3: { ne: 'तीन', roman: 'Tin' },
  4: { ne: 'चार', roman: 'Char' },
  5: { ne: 'पाँच', roman: 'Panch' },
  6: { ne: 'छ', roman: 'Chha' },
  7: { ne: 'सात', roman: 'Saat' },
  8: { ne: 'आठ', roman: 'Aath' },
  9: { ne: 'नौ', roman: 'Nau' },
  10: { ne: 'दस', roman: 'Das' },
  11: { ne: 'एघार', roman: 'Eghara' },
  12: { ne: 'बाह्र', roman: 'Bahra' },
  13: { ne: 'तेह्र', roman: 'Tehra' },
  14: { ne: 'चौध', roman: 'Chaudha' },
  15: { ne: 'पन्ध्र', roman: 'Pandhra' },
  16: { ne: 'सोह्र', roman: 'Sohra' },
  17: { ne: 'सत्र', roman: 'Satra' },
  18: { ne: 'अठार', roman: 'Athara' },
  19: { ne: 'उन्नाइस', roman: 'Unnais' },
  20: { ne: 'बीस', roman: 'Bis' },
};

function buildTable(base: number): MathTableData {
  const baseNeDigits = toNepaliDigits(base);
  const baseWordNe = NE_BASE_WORDS[base] || { ne: baseNeDigits, roman: String(base) };

  const rows: MathTableRow[] = [];
  for (let m = 1; m <= 10; m++) {
    const product = base * m;
    const enM = EN_MULTIPLIER_WORDS[m];
    const neM = NE_MULTIPLIER_WORDS[m];
    const mNeDigits = toNepaliDigits(m);
    const prodNeDigits = toNepaliDigits(product);

    rows.push({
      base,
      multiplier: m,
      product,
      eqEn: `${base} × ${m} = ${product}`,
      eqNe: `${baseNeDigits} × ${mNeDigits} = ${prodNeDigits}`,
      spokenEn: `${base} ${enM.spoken} ${product}`,
      readGuideEn: `${base} ${enM.guide} ${product}`,
      spokenNe: `${baseWordNe.ne} ${neM.ne} ${prodNeDigits}`,
      romanNe: `${baseWordNe.roman} ${neM.roman} ${product}`,
    });
  }

  return {
    base,
    baseNe: baseNeDigits,
    titleEn: `Table of ${base}`,
    titleNe: `${baseNeDigits} को पहाड़ा (${baseWordNe.ne})`,
    rows,
    fullSpeechEn: `Table of ${base}. ${rows.map((r) => r.spokenEn).join('. ')}.`,
    fullSpeechNe: `${baseWordNe.ne} को पहाड़ा। ${rows.map((r) => r.spokenNe).join('। ')}।`,
  };
}

export const MATH_TABLES_2_TO_20: MathTableData[] = Array.from({ length: 19 }, (_, idx) =>
  buildTable(idx + 2)
);
