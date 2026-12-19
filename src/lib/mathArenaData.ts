import { toNepaliDigits } from './nepalDateUtils';

export interface MathArenaQuestion {
  prompt: string;
  promptNe: string;
  speakTextNe: string;
  answer: number;
  options: number[];
  hintEn: string;
  hintNe: string;
}

export type MathChallengeCategory = 'all' | 'arithmetic' | 'word_problem';

export interface MathPracticeChallenge extends MathArenaQuestion {
  id: string;
  category: 'arithmetic' | 'word_problem';
  topicLabelEn: string;
  topicLabelNe: string;
}

export interface MathWorldMeta {
  worldNumber: number;
  id: string;
  titleEn: string;
  titleNe: string;
  titleUr: string;
  startLevel: number;
  endLevel: number;
  gradeRange: string;
  topicLabel: string;
}

export const MATH_WORLDS: MathWorldMeta[] = [
  {
    worldNumber: 1,
    id: 'addition-camp',
    titleEn: 'Addition Basecamp',
    titleNe: 'जोड शिविर',
    titleUr: 'جمع کیمپ',
    startLevel: 1,
    endLevel: 12,
    gradeRange: 'Class 1–2',
    topicLabel: 'Counting & Addition',
  },
  {
    worldNumber: 2,
    id: 'subtraction-valley',
    titleEn: 'Subtraction Valley',
    titleNe: 'घटाउ उपत्यका',
    titleUr: 'تفریق وادی',
    startLevel: 13,
    endLevel: 24,
    gradeRange: 'Class 1–3',
    topicLabel: 'Subtraction Sprint',
  },
  {
    worldNumber: 3,
    id: 'tables-fortress',
    titleEn: 'Times Tables Fortress',
    titleNe: 'गुणन तालिका किल्ला',
    titleUr: 'ضرب پہاڑے قلعہ',
    startLevel: 25,
    endLevel: 36,
    gradeRange: 'Class 2–5',
    topicLabel: 'Tables 2× to 20×',
  },
  {
    worldNumber: 4,
    id: 'division-river',
    titleEn: 'Division Rapids',
    titleNe: 'भाग नदी',
    titleUr: 'تقسیم ندی',
    startLevel: 37,
    endLevel: 48,
    gradeRange: 'Class 3–6',
    topicLabel: 'Division & Sharing',
  },
  {
    worldNumber: 5,
    id: 'bodmas-bridge',
    titleEn: 'BODMAS Bridge',
    titleNe: 'मिश्रित हिसाब पुल',
    titleUr: 'مخلوط حساب پل',
    startLevel: 49,
    endLevel: 60,
    gradeRange: 'Class 4–7',
    topicLabel: 'Mixed Operations',
  },
  {
    worldNumber: 6,
    id: 'missing-puzzle',
    titleEn: 'Balance Scale Peak',
    titleNe: 'खाली स्थान पजल',
    titleUr: 'توازن پزل چوٹی',
    startLevel: 61,
    endLevel: 72,
    gradeRange: 'Class 3–7',
    topicLabel: 'Missing Numbers',
  },
  {
    worldNumber: 7,
    id: 'percent-market',
    titleEn: 'Percentage & NPR Market',
    titleNe: 'प्रतिशत र पैसा बजार',
    titleUr: 'فیصد اور حساب بازار',
    startLevel: 73,
    endLevel: 84,
    gradeRange: 'Class 5–8',
    topicLabel: 'Percent & Money',
  },
  {
    worldNumber: 8,
    id: 'squares-powers',
    titleEn: 'Squares & Roots Lab',
    titleNe: 'वर्ग र वर्गमूल',
    titleUr: 'مربع اور جذر',
    startLevel: 85,
    endLevel: 96,
    gradeRange: 'Class 6–9',
    topicLabel: 'Squares, Cubes & Roots',
  },
  {
    worldNumber: 9,
    id: 'geometry-tower',
    titleEn: 'Geometry & Shapes',
    titleNe: 'ज्यामिति र क्षेत्रफल',
    titleUr: 'جیومیٹری اور رقبہ',
    startLevel: 97,
    endLevel: 108,
    gradeRange: 'Class 5–10',
    topicLabel: 'Area, Perimeter & Angles',
  },
  {
    worldNumber: 10,
    id: 'algebra-summit',
    titleEn: 'Algebra Grandmaster',
    titleNe: 'बीजगणित शिखर',
    titleUr: 'الجبرا چوٹی',
    startLevel: 109,
    endLevel: 120,
    gradeRange: 'Class 7–10',
    topicLabel: 'Linear Equations & Speed',
  },
  {
    worldNumber: 11,
    id: 'word-problems-village',
    titleEn: 'Nepali Word Problems',
    titleNe: 'दैनिक शब्द समस्या',
    titleUr: 'روزمرہ الفاظ کے مسائل',
    startLevel: 121,
    endLevel: 135,
    gradeRange: 'Class 2–7',
    topicLabel: 'Story Math & NPR Money',
  },
  {
    worldNumber: 12,
    id: 'word-problems-pro',
    titleEn: 'Word Problem Grandmaster',
    titleNe: 'उच्च शब्द समस्या शिखर',
    titleUr: 'اعلیٰ حسابی چیلنج',
    startLevel: 136,
    endLevel: 150,
    gradeRange: 'Class 5–10',
    topicLabel: 'Discount, Profit & Speed Stories',
  },
];

export const TOTAL_MATH_LEVELS = 150;
export const QUESTIONS_PER_MATH_LEVEL = 8; // 150 * 8 = 1,200 level challenges
export const TOTAL_MATH_PRACTICE_CHALLENGES = 1200;

// Official Nepali spoken numbers 0..99 for natural TTS pronunciation
const NEPALI_ONES_TO_99: readonly string[] = [
  'शून्य', 'एक', 'दुई', 'तीन', 'चार', 'पाँच', 'छ', 'सात', 'आठ', 'नौ', 'दश',
  'एघार', 'बाह्र', 'तेह्र', 'चौध', 'पन्ध्र', 'सोह्र', 'सत्र', 'अठार', 'उन्नाइस', 'बीस',
  'एक्काइस', 'बाइस', 'तेइस', 'चौबीस', 'पच्चीस', 'छब्बीस', 'सत्ताइस', 'अठ्ठाइस', 'उनन्तीस', 'तीस',
  'एकतीस', 'बत्तीस', 'तेत्तीस', 'चौँतीस', 'पैंतीस', 'छत्तीस', 'सैंतीस', 'अठतीस', 'उनन्चालीस', 'चालीस',
  'एकचालीस', 'बयालीस', 'त्रिचालीस', 'चवालीस', 'पैंतालीस', 'छयालीस', 'सतचालीस', 'अठचालीस', 'उनन्चास', 'पचास',
  'एकाउन्न', 'बाउन्न', 'त्रिपन्न', 'चौवन्न', 'पचपन्न', 'छपन्न', 'सन्ताउन्न', 'अन्ठाउन्न', 'उनन्साठी', 'साठी',
  'एकसट्ठी', 'बैसट्ठी', 'त्रिसट्ठी', 'चौंसट्ठी', 'पैंसट्ठी', 'छैसट्ठी', 'सतसट्ठी', 'अठसट्ठी', 'उनन्सत्तरी', 'सत्तरी',
  'एकहत्तर', 'बहत्तर', 'तिहत्तर', 'चौहत्तर', 'पचहत्तर', 'छयहत्तर', 'सतहत्तर', 'अठहत्तर', 'उनासी', 'असी',
  'एकासी', 'बयासी', 'त्रियासी', 'चौरासी', 'पचासी', 'छयासी', 'सतासी', 'अठासी', 'उनान्नब्बे', 'नब्बे',
  'एकानब्बे', 'बयानब्बे', 'त्रियानब्बे', 'चौरानब्बे', 'पन्चानब्बे', 'छयानब्बे', 'सन्तानब्बे', 'अन्ठानब्बे', 'उनान्सय',
];

export function numberToNepaliWords(n: number): string {
  if (!Number.isFinite(n)) return 'शून्य';
  const rounded = Math.round(n);
  if (rounded < 0) return `ऋण ${numberToNepaliWords(Math.abs(rounded))}`;
  if (rounded < 100) return NEPALI_ONES_TO_99[rounded] || toNepaliDigits(rounded);

  if (rounded < 1000) {
    const hundreds = Math.floor(rounded / 100);
    const rem = rounded % 100;
    const prefix = `${NEPALI_ONES_TO_99[hundreds]} सय`;
    return rem === 0 ? prefix : `${prefix} ${numberToNepaliWords(rem)}`;
  }

  if (rounded < 100000) {
    const thousands = Math.floor(rounded / 1000);
    const rem = rounded % 1000;
    const prefix = `${numberToNepaliWords(thousands)} हजार`;
    return rem === 0 ? prefix : `${prefix} ${numberToNepaliWords(rem)}`;
  }

  return toNepaliDigits(rounded);
}

export function getWorldForLevel(level: number): MathWorldMeta {
  const clamped = Math.max(1, Math.min(TOTAL_MATH_LEVELS, Math.round(level)));
  return (
    MATH_WORLDS.find((w) => clamped >= w.startLevel && clamped <= w.endLevel) || MATH_WORLDS[0]
  );
}

function seededRand(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

function buildOptions(answer: number, spread = 12, allowNegative = false): number[] {
  const opts = new Set<number>([answer]);
  let guard = 0;
  while (opts.size < 4 && guard < 60) {
    guard++;
    const mag = Math.floor(Math.random() * Math.max(4, spread)) + 1;
    const sign = Math.random() > 0.5 ? 1 : -1;
    let cand = answer + mag * sign;
    if (!allowNegative && cand < 0) cand = answer + mag;
    if (cand !== answer) opts.add(cand);
  }
  while (opts.size < 4) {
    opts.add(answer + opts.size);
  }
  return Array.from(opts).sort(() => Math.random() - 0.5);
}

const STORY_NAMES = [
  { en: 'Aarav', ne: 'आरव' },
  { en: 'Sita', ne: 'सीता' },
  { en: 'Rohan', ne: 'रोहन' },
  { en: 'Amina', ne: 'अमिना' },
  { en: 'Bikash', ne: 'बिकास' },
  { en: 'Nisha', ne: 'निशा' },
  { en: 'Kiran', ne: 'किरण' },
  { en: 'Priya', ne: 'प्रिया' },
  { en: 'Sameer', ne: 'समीर' },
  { en: 'Mina', ne: 'मिना' },
] as const;

function buildWordProblem(
  difficultyTier: number, // 1..10
  r1: number,
  r2: number,
  r3: number
): MathPracticeChallenge {
  const person = STORY_NAMES[Math.floor(r1 * STORY_NAMES.length) % STORY_NAMES.length];
  const partner =
    STORY_NAMES[(Math.floor(r2 * STORY_NAMES.length) + 3) % STORY_NAMES.length];
  const templateCount = difficultyTier >= 5 ? 12 : 8;
  const tplIdx = Math.floor(r3 * templateCount) % templateCount;

  const scale = Math.max(1, difficultyTier);
  let prompt = '';
  let promptNe = '';
  let speakTextNe = '';
  let answer = 0;
  let hintEn = '';
  let hintNe = '';
  let topicLabelEn = 'Word Problem';
  let topicLabelNe = 'शब्द समस्या';

  switch (tplIdx) {
    case 0: {
      // School notebooks addition
      const a = Math.floor(r1 * (12 + scale * 8)) + 4;
      const b = Math.floor(r2 * (10 + scale * 7)) + 3;
      answer = a + b;
      prompt = `${person.en} has ${a} notebooks and ${partner.en} gives ${b} more. How many notebooks in total?`;
      promptNe = `${person.ne} सँग ${toNepaliDigits(a)} वटा कापी छन् र ${partner.ne} ले थप ${toNepaliDigits(b)} वटा दिए। जम्मा कति वटा कापी भए?`;
      speakTextNe = `${person.ne} सँग ${numberToNepaliWords(a)} वटा कापी छन् र ${partner.ne} ले थप ${numberToNepaliWords(b)} वटा दिए। जम्मा कति वटा कापी भए?`;
      hintEn = `Add ${a} + ${b}.`;
      hintNe = `${toNepaliDigits(a)} र ${toNepaliDigits(b)} जोड्नुहोस्।`;
      topicLabelEn = 'School Supplies';
      topicLabelNe = 'विद्यालय सामग्री';
      break;
    }
    case 1: {
      // Shop change subtraction (NPR)
      const itemCost = (Math.floor(r1 * (8 + scale * 5)) + 2) * 10;
      const noteCandidates = [100, 200, 500, 1000, 2000];
      const paid =
        noteCandidates.find((note) => note >= itemCost + 20) ||
        Math.ceil((itemCost + 100) / 100) * 100;
      answer = paid - itemCost;
      prompt = `${person.en} buys a textbook for Rs. ${itemCost} and pays Rs. ${paid}. How much change is returned?`;
      promptNe = `${person.ne} ले रु. ${toNepaliDigits(itemCost)} को किताब किनेर पसलेलाई रु. ${toNepaliDigits(paid)} दिए। फिर्ता कति रुपैयाँ आउँछ?`;
      speakTextNe = `${person.ne} ले ${numberToNepaliWords(itemCost)} रुपैयाँको किताब किनेर पसलेलाई ${numberToNepaliWords(paid)} रुपैयाँ दिए। फिर्ता कति रुपैयाँ आउँछ?`;
      hintEn = `Subtract ${itemCost} from ${paid}.`;
      hintNe = `${toNepaliDigits(paid)} बाट ${toNepaliDigits(itemCost)} घटाउनुहोस्।`;
      topicLabelEn = 'NPR Market Change';
      topicLabelNe = 'बजार र पैसा हिसाब';
      break;
    }
    case 2: {
      // Boxes multiplication
      const boxes = Math.floor(r1 * (4 + scale)) + 3;
      const perBox = Math.floor(r2 * (6 + scale)) + 4;
      answer = boxes * perBox;
      prompt = `There are ${boxes} pencil boxes with ${perBox} pencils in each box. How many pencils altogether?`;
      promptNe = `${toNepaliDigits(boxes)} वटा बट्टामा हरेक बट्टामा ${toNepaliDigits(perBox)} वटा पेन्सिल छन्। जम्मा कति वटा पेन्सिल हुन्छन्?`;
      speakTextNe = `${numberToNepaliWords(boxes)} वटा बट्टामा हरेक बट्टामा ${numberToNepaliWords(perBox)} वटा पेन्सिल छन्। जम्मा कति वटा पेन्सिल हुन्छन्?`;
      hintEn = `Multiply ${boxes} × ${perBox}.`;
      hintNe = `${toNepaliDigits(boxes)} लाई ${toNepaliDigits(perBox)} ले गुणन गर्नुहोस्।`;
      topicLabelEn = 'Multiplication Story';
      topicLabelNe = 'गुणन शब्द समस्या';
      break;
    }
    case 3: {
      // Equal sharing division
      const students = Math.floor(r1 * (5 + scale)) + 3;
      const each = Math.floor(r2 * (6 + scale)) + 3;
      const total = students * each;
      answer = each;
      prompt = `${total} oranges are shared equally among ${students} friends. How many oranges does each get?`;
      promptNe = `${toNepaliDigits(total)} वटा सुन्तला ${toNepaliDigits(students)} जना साथीलाई बराबर बाँड्दा प्रत्येकले कति वटा पाउँछन्?`;
      speakTextNe = `${numberToNepaliWords(total)} वटा सुन्तला ${numberToNepaliWords(students)} जना साथीलाई बराबर बाँड्दा प्रत्येकले कति वटा पाउँछन्?`;
      hintEn = `Divide ${total} by ${students}.`;
      hintNe = `${toNepaliDigits(total)} लाई ${toNepaliDigits(students)} ले भाग गर्नुहोस्।`;
      topicLabelEn = 'Equal Sharing';
      topicLabelNe = 'बराबर भाग';
      break;
    }
    case 4: {
      // Fruit market remaining apples
      const initial = Math.floor(r1 * (30 + scale * 12)) + 20;
      const sold = Math.floor(r2 * Math.max(8, Math.floor(initial * 0.6))) + 4;
      answer = initial - sold;
      prompt = `A fruit shop had ${initial} apples. ${sold} apples were sold by afternoon. How many apples remain?`;
      promptNe = `एउटा फलफूल पसलमा ${toNepaliDigits(initial)} वटा स्याउ थिए। दिउँसो सम्म ${toNepaliDigits(sold)} वटा बिक्री भए। अब कति वटा बाँकी छन्?`;
      speakTextNe = `एउटा फलफूल पसलमा ${numberToNepaliWords(initial)} वटा स्याउ थिए। दिउँसो सम्म ${numberToNepaliWords(sold)} वटा बिक्री भए। अब कति वटा बाँकी छन्?`;
      hintEn = `Remaining = ${initial} − ${sold}.`;
      hintNe = `${toNepaliDigits(initial)} बाट ${toNepaliDigits(sold)} घटाउनुहोस्।`;
      topicLabelEn = 'Market Inventory';
      topicLabelNe = 'पसल हिसाब';
      break;
    }
    case 5: {
      // Bus / Travel total distance
      const d1 = Math.floor(r1 * (15 + scale * 8)) + 8;
      const d2 = Math.floor(r2 * (12 + scale * 6)) + 5;
      answer = d1 + d2;
      prompt = `A school bus travels ${d1} km in the morning and ${d2} km in the evening. Total distance travelled?`;
      promptNe = `एउटा विद्यालय बस बिहान ${toNepaliDigits(d1)} किलोमिटर र बेलुका ${toNepaliDigits(d2)} किलोमिटर गुड्यो। जम्मा कति किलोमिटर दूरी तय गर्‍यो?`;
      speakTextNe = `एउटा विद्यालय बस बिहान ${numberToNepaliWords(d1)} किलोमिटर र बेलुका ${numberToNepaliWords(d2)} किलोमिटर गुड्यो। जम्मा कति किलोमिटर दूरी तय गर्‍यो?`;
      hintEn = `Total distance = ${d1} + ${d2} km.`;
      hintNe = `${toNepaliDigits(d1)} र ${toNepaliDigits(d2)} किलोमिटर जोड्नुहोस्।`;
      topicLabelEn = 'Travel & Distance';
      topicLabelNe = 'यात्रा र दूरी';
      break;
    }
    case 6: {
      // Two-step shopping total
      const penPrice = Math.floor(r1 * 15) + 10;
      const penQty = Math.floor(r2 * 4) + 2;
      const rulerPrice = Math.floor(r3 * 25) + 15;
      answer = penPrice * penQty + rulerPrice;
      prompt = `${person.en} buys ${penQty} pens at Rs. ${penPrice} each and 1 geometry box for Rs. ${rulerPrice}. Total bill?`;
      promptNe = `${person.ne} ले रु. ${toNepaliDigits(penPrice)} का दरले ${toNepaliDigits(penQty)} वटा कलम र रु. ${toNepaliDigits(rulerPrice)} को ज्यामिति बक्स किने। जम्मा बिल कति भयो?`;
      speakTextNe = `${person.ne} ले ${numberToNepaliWords(penPrice)} रुपैयाँका दरले ${numberToNepaliWords(penQty)} वटा कलम र ${numberToNepaliWords(rulerPrice)} रुपैयाँको ज्यामिति बक्स किने। जम्मा बिल कति रुपैयाँ भयो?`;
      hintEn = `Calculate (${penPrice} × ${penQty}) + ${rulerPrice}.`;
      hintNe = `पहिले ${toNepaliDigits(penPrice)} × ${toNepaliDigits(penQty)} निकाली ${toNepaliDigits(rulerPrice)} जोड्नुहोस्।`;
      topicLabelEn = 'Multi-Step Bill';
      topicLabelNe = 'दोहोरो किनमेल बिल';
      break;
    }
    case 7: {
      // Weekly saving goal
      const dailySave = (Math.floor(r1 * (3 + scale)) + 1) * 10;
      const days = Math.floor(r2 * 6) + 5;
      answer = dailySave * days;
      prompt = `If ${person.en} saves Rs. ${dailySave} every day for ${days} days, how much money is saved?`;
      promptNe = `यदि ${person.ne} ले हरेक दिन रु. ${toNepaliDigits(dailySave)} का दरले ${toNepaliDigits(days)} दिन बचत गरेमा जम्मा कति रुपैयाँ बचत हुन्छ?`;
      speakTextNe = `यदि ${person.ne} ले हरेक दिन ${numberToNepaliWords(dailySave)} रुपैयाँका दरले ${numberToNepaliWords(days)} दिन बचत गरेमा जम्मा कति रुपैयाँ बचत हुन्छ?`;
      hintEn = `Multiply Rs. ${dailySave} × ${days} days.`;
      hintNe = `${toNepaliDigits(dailySave)} लाई ${toNepaliDigits(days)} ले गुणन गर्नुहोस्।`;
      topicLabelEn = 'Daily Savings';
      topicLabelNe = 'दैनिक बचत';
      break;
    }
    case 8: {
      // Percentage discount
      const pct = [10, 20, 25, 50][Math.floor(r1 * 4)];
      const mrp = (Math.floor(r2 * 10) + 4) * 100;
      const discount = Math.round((pct * mrp) / 100);
      answer = mrp - discount;
      prompt = `A school bag costs Rs. ${mrp} with a ${pct}% discount. What is the final price after discount?`;
      promptNe = `रु. ${toNepaliDigits(mrp)} पर्ने झोलामा ${toNepaliDigits(pct)}% छुट छ। छुटपछि झोलाको मूल्य कति पर्छ?`;
      speakTextNe = `${numberToNepaliWords(mrp)} रुपैयाँ पर्ने झोलामा ${numberToNepaliWords(pct)} प्रतिशत छुट छ। छुटपछि झोलाको मूल्य कति रुपैयाँ पर्छ?`;
      hintEn = `Discount is ${pct}% of ${mrp} = Rs. ${discount}. Subtract from ${mrp}.`;
      hintNe = `पहिले ${toNepaliDigits(mrp)} को ${toNepaliDigits(pct)} प्रतिशत = रु. ${toNepaliDigits(discount)} निकालेर घटाउनुहोस्।`;
      topicLabelEn = 'Discount & Percent';
      topicLabelNe = 'छुट र प्रतिशत';
      break;
    }
    case 9: {
      // Rectangular playground fence / area
      const len = Math.floor(r1 * 18) + 8;
      const wid = Math.floor(r2 * 10) + 4;
      answer = len * wid;
      prompt = `A rectangular school garden is ${len} m long and ${wid} m wide. What is its area (m²)?`;
      promptNe = `एउटा आयताकार विद्यालय बगैंचाको लम्बाइ ${toNepaliDigits(len)} मिटर र चौडाइ ${toNepaliDigits(wid)} मिटर छ। यसको क्षेत्रफल कति वर्ग मिटर हुन्छ?`;
      speakTextNe = `एउटा आयताकार विद्यालय बगैंचाको लम्बाइ ${numberToNepaliWords(len)} मिटर र चौडाइ ${numberToNepaliWords(wid)} मिटर छ। यसको क्षेत्रफल कति वर्ग मिटर हुन्छ?`;
      hintEn = `Area = length × width = ${len} × ${wid}.`;
      hintNe = `क्षेत्रफल = लम्बाइ × चौडाइ = ${toNepaliDigits(len)} × ${toNepaliDigits(wid)}।`;
      topicLabelEn = 'Geometry Word Problem';
      topicLabelNe = 'ज्यामिति शब्द समस्या';
      break;
    }
    case 10: {
      // Speed, distance, time
      const speed = (Math.floor(r1 * 6) + 3) * 10;
      const hours = Math.floor(r2 * 5) + 2;
      answer = speed * hours;
      prompt = `A bus moves at ${speed} km/hour for ${hours} hours. How many kilometres does it cover?`;
      promptNe = `एउटा बस प्रतिघण्टा ${toNepaliDigits(speed)} किलोमिटरको गतिमा ${toNepaliDigits(hours)} घण्टा गुड्छ। त्यसले कति किलोमिटर दूरी पार गर्छ?`;
      speakTextNe = `एउटा बस प्रतिघण्टा ${numberToNepaliWords(speed)} किलोमिटरको गतिमा ${numberToNepaliWords(hours)} घण्टा गुड्छ। त्यसले कति किलोमिटर दूरी पार गर्छ?`;
      hintEn = `Distance = Speed × Time = ${speed} × ${hours}.`;
      hintNe = `दूरी = गति × समय = ${toNepaliDigits(speed)} × ${toNepaliDigits(hours)}।`;
      topicLabelEn = 'Speed & Time';
      topicLabelNe = 'गति र समय';
      break;
    }
    default: {
      // Profit & Loss
      const cp = (Math.floor(r1 * 12) + 5) * 50;
      const profit = (Math.floor(r2 * 8) + 2) * 25;
      const sp = cp + profit;
      answer = profit;
      prompt = `A shopkeeper bought a jacket for Rs. ${cp} and sold it for Rs. ${sp}. How much profit did they earn?`;
      promptNe = `एक पसलेले रु. ${toNepaliDigits(cp)} मा किनेको ज्याकेट रु. ${toNepaliDigits(sp)} मा बेच्यो। उसलाई कति रुपैयाँ नाफा भयो?`;
      speakTextNe = `एक पसलेले ${numberToNepaliWords(cp)} रुपैयाँमा किनेको ज्याकेट ${numberToNepaliWords(sp)} रुपैयाँमा बेच्यो। उसलाई कति रुपैयाँ नाफा भयो?`;
      hintEn = `Profit = Selling Price − Cost Price = ${sp} − ${cp}.`;
      hintNe = `नाफा = बिक्री मूल्य घटाउ क्रय मूल्य = ${toNepaliDigits(sp)} घटाउ ${toNepaliDigits(cp)}।`;
      topicLabelEn = 'Profit & Loss';
      topicLabelNe = 'नाफा र नोक्सान';
      break;
    }
  }

  return {
    id: `wp_${difficultyTier}_${tplIdx}_${answer}`,
    category: 'word_problem',
    topicLabelEn,
    topicLabelNe,
    prompt,
    promptNe,
    speakTextNe,
    answer,
    options: buildOptions(answer, Math.max(8, Math.round(Math.abs(answer) * 0.25))),
    hintEn,
    hintNe,
  };
}

export function generateQuestionForLevel(level: number, qIndex: number): MathArenaQuestion {
  const lv = Math.max(1, Math.min(TOTAL_MATH_LEVELS, level));
  const world = getWorldForLevel(lv);
  const sub = ((lv - 1) % 15) + 1;
  const s1 = seededRand(lv * 31 + qIndex * 17 + 1);
  const s2 = seededRand(lv * 53 + qIndex * 29 + 7);
  const s3 = seededRand(lv * 71 + qIndex * 43 + 13);

  let prompt = '';
  let promptNe = '';
  let speakTextNe = '';
  let answer = 0;
  let hintEn = '';
  let hintNe = '';

  switch (world.worldNumber) {
    case 1: {
      // Addition 1..12
      const maxVal = sub <= 4 ? 10 + sub * 3 : sub <= 8 ? 30 + sub * 6 : 70 + sub * 10;
      const a = Math.floor(s1 * maxVal) + 1;
      const b = Math.floor(s2 * Math.max(5, Math.round(maxVal * 0.8))) + 1;
      answer = a + b;
      prompt = `${a} + ${b} = ?`;
      promptNe = `${toNepaliDigits(a)} + ${toNepaliDigits(b)} = ?`;
      speakTextNe = `${numberToNepaliWords(a)} र ${numberToNepaliWords(b)} जोड्दा कति हुन्छ?`;
      hintEn = `Add ${a} and ${b} together.`;
      hintNe = `${toNepaliDigits(a)} र ${toNepaliDigits(b)} जोड्नुहोस्।`;
      break;
    }
    case 2: {
      // Subtraction 13..24
      const maxVal = sub <= 4 ? 18 + sub * 4 : sub <= 8 ? 45 + sub * 8 : 110 + sub * 15;
      const b = Math.floor(s1 * Math.max(4, Math.round(maxVal * 0.6))) + 1;
      const diff = Math.floor(s2 * Math.max(4, Math.round(maxVal * 0.5))) + 1;
      const a = b + diff;
      answer = diff;
      prompt = `${a} − ${b} = ?`;
      promptNe = `${toNepaliDigits(a)} − ${toNepaliDigits(b)} = ?`;
      speakTextNe = `${numberToNepaliWords(a)} बाट ${numberToNepaliWords(b)} घटाउँदा कति बाँकी रहन्छ?`;
      hintEn = `Subtract ${b} from ${a}.`;
      hintNe = `${toNepaliDigits(a)} बाट ${toNepaliDigits(b)} घटाउनुहोस्।`;
      break;
    }
    case 3: {
      // Multiplication tables 2..20
      const tableMax = sub <= 4 ? 6 : sub <= 8 ? 12 : 20;
      const a = Math.floor(s1 * (tableMax - 1)) + 2;
      const b = Math.floor(s2 * 10) + 2;
      answer = a * b;
      prompt = `${a} × ${b} = ?`;
      promptNe = `${toNepaliDigits(a)} × ${toNepaliDigits(b)} = ?`;
      speakTextNe = `${numberToNepaliWords(a)} गुणन ${numberToNepaliWords(b)} कति हुन्छ?`;
      hintEn = `${a} groups of ${b}.`;
      hintNe = `${toNepaliDigits(a)} लाई ${toNepaliDigits(b)} पटक गुणन गर्नुहोस्।`;
      break;
    }
    case 4: {
      // Division 37..48
      const divMax = sub <= 4 ? 6 : sub <= 8 ? 12 : 18;
      const divisor = Math.floor(s1 * (divMax - 1)) + 2;
      const quotient = Math.floor(s2 * (6 + sub)) + 2;
      const dividend = divisor * quotient;
      answer = quotient;
      prompt = `${dividend} ÷ ${divisor} = ?`;
      promptNe = `${toNepaliDigits(dividend)} ÷ ${toNepaliDigits(divisor)} = ?`;
      speakTextNe = `${numberToNepaliWords(dividend)} लाई ${numberToNepaliWords(divisor)} ले भाग गर्दा कति हुन्छ?`;
      hintEn = `How many ${divisor}s fit in ${dividend}?`;
      hintNe = `${toNepaliDigits(dividend)} लाई ${toNepaliDigits(divisor)} ले भाग गर्नुहोस्।`;
      break;
    }
    case 5: {
      // BODMAS mixed 49..60
      const a = Math.floor(s1 * (4 + sub)) + 2;
      const b = Math.floor(s2 * 8) + 2;
      const c = Math.floor(seededRand(lv * 19 + qIndex) * 7) + 2;
      if (sub % 2 === 0) {
        answer = a + b * c;
        prompt = `${a} + ${b} × ${c} = ?`;
        promptNe = `${toNepaliDigits(a)} + ${toNepaliDigits(b)} × ${toNepaliDigits(c)} = ?`;
        speakTextNe = `${numberToNepaliWords(a)} जोड ${numberToNepaliWords(b)} गुणन ${numberToNepaliWords(c)} कति हुन्छ?`;
        hintEn = `Multiply ${b} × ${c} first, then add ${a}.`;
        hintNe = `पहिले ${toNepaliDigits(b)} × ${toNepaliDigits(c)} गुणन गरी ${toNepaliDigits(a)} जोड्नुहोस्।`;
      } else {
        answer = (a + b) * c;
        prompt = `(${a} + ${b}) × ${c} = ?`;
        promptNe = `(${toNepaliDigits(a)} + ${toNepaliDigits(b)}) × ${toNepaliDigits(c)} = ?`;
        speakTextNe = `कोष्ठक भित्र ${numberToNepaliWords(a)} र ${numberToNepaliWords(b)} जोडेर ${numberToNepaliWords(c)} ले गुणन गर्दा कति हुन्छ?`;
        hintEn = `Solve inside brackets (${a} + ${b}) first.`;
        hintNe = `पहिले कोष्ठक (${toNepaliDigits(a)} + ${toNepaliDigits(b)}) भित्रको जोड गर्नुहोस्।`;
      }
      break;
    }
    case 6: {
      // Missing number 61..72
      const a = Math.floor(s1 * (8 + sub * 2)) + 2;
      const x = Math.floor(s2 * (8 + sub * 2)) + 2;
      if (sub <= 6) {
        answer = x;
        prompt = `? + ${a} = ${x + a}`;
        promptNe = `? + ${toNepaliDigits(a)} = ${toNepaliDigits(x + a)}`;
        speakTextNe = `कुन सङ्ख्यामा ${numberToNepaliWords(a)} जोड्दा ${numberToNepaliWords(x + a)} बन्छ?`;
        hintEn = `Subtract ${a} from ${x + a}.`;
        hintNe = `${toNepaliDigits(x + a)} बाट ${toNepaliDigits(a)} घटाउनुहोस्।`;
      } else {
        const m = Math.floor(s1 * 11) + 2;
        const n = Math.floor(s2 * 10) + 2;
        answer = n;
        prompt = `${m} × ? = ${m * n}`;
        promptNe = `${toNepaliDigits(m)} × ? = ${toNepaliDigits(m * n)}`;
        speakTextNe = `${numberToNepaliWords(m)} लाई कुन सङ्ख्याले गुणन गर्दा ${numberToNepaliWords(m * n)} आउँछ?`;
        hintEn = `Divide ${m * n} by ${m}.`;
        hintNe = `${toNepaliDigits(m * n)} लाई ${toNepaliDigits(m)} ले भाग गर्नुहोस्।`;
      }
      break;
    }
    case 7: {
      // Percentage & Money NPR 73..84
      if (sub % 3 === 0) {
        const price = (Math.floor(s1 * 15) + 3) * 25;
        const paid = Math.ceil((price + 50) / 100) * 100;
        answer = paid - price;
        prompt = `Rs. ${paid} − Rs. ${price} = Rs. ?`;
        promptNe = `रु. ${toNepaliDigits(paid)} − रु. ${toNepaliDigits(price)} = रु. ?`;
        speakTextNe = `${numberToNepaliWords(paid)} रुपैयाँबाट ${numberToNepaliWords(price)} रुपैयाँ कटाउँदा कति बाँकी रहन्छ?`;
        hintEn = `Find remaining change from Rs. ${paid}.`;
        hintNe = `रु. ${toNepaliDigits(paid)} बाट रु. ${toNepaliDigits(price)} कटाउँदा बाँकी रकम निकाल्नुहोस्।`;
      } else {
        const pct = [10, 20, 25, 50, 75][Math.floor(s1 * 5)];
        const base = (Math.floor(s2 * 14) + 2) * 20;
        answer = Math.round((pct * base) / 100);
        prompt = `${pct}% of ${base} = ?`;
        promptNe = `${toNepaliDigits(base)} को ${toNepaliDigits(pct)}% = ?`;
        speakTextNe = `${numberToNepaliWords(base)} को ${numberToNepaliWords(pct)} प्रतिशत कति हुन्छ?`;
        hintEn = `Multiply ${pct} × ${base} and divide by 100.`;
        hintNe = `${toNepaliDigits(base)} को ${toNepaliDigits(pct)}% निकाल्नुहोस्।`;
      }
      break;
    }
    case 8: {
      // Squares, cubes, roots 85..96
      if (sub <= 4) {
        const n = Math.floor(s1 * (8 + sub)) + 2;
        answer = n * n;
        prompt = `${n}² = ?`;
        promptNe = `${toNepaliDigits(n)}² = ?`;
        speakTextNe = `${numberToNepaliWords(n)} को वर्ग कति हुन्छ?`;
        hintEn = `Multiply ${n} × ${n}.`;
        hintNe = `${toNepaliDigits(n)} लाई ${toNepaliDigits(n)} सँग गुणन गर्नुहोस्।`;
      } else if (sub <= 8) {
        const n = Math.floor(s1 * 15) + 2;
        answer = n;
        prompt = `√${n * n} = ?`;
        promptNe = `√${toNepaliDigits(n * n)} = ?`;
        speakTextNe = `${numberToNepaliWords(n * n)} को वर्गमूल कति हुन्छ?`;
        hintEn = `Which number squared equals ${n * n}?`;
        hintNe = `कुन सङ्ख्याको वर्ग ${toNepaliDigits(n * n)} हुन्छ?`;
      } else {
        const n = Math.floor(s1 * 7) + 2;
        const add = Math.floor(s2 * 15) + 1;
        answer = n * n * n + add;
        prompt = `${n}³ + ${add} = ?`;
        promptNe = `${toNepaliDigits(n)}³ + ${toNepaliDigits(add)} = ?`;
        speakTextNe = `${numberToNepaliWords(n)} को घनमा ${numberToNepaliWords(add)} जोड्दा कति हुन्छ?`;
        hintEn = `${n}³ = ${n * n * n}, then add ${add}.`;
        hintNe = `पहिले ${toNepaliDigits(n)}³ = ${toNepaliDigits(n * n * n)} निकाली ${toNepaliDigits(add)} जोड्नुहोस्।`;
      }
      break;
    }
    case 9: {
      // Geometry area, perimeter, angles 97..108
      if (sub <= 4) {
        const side = Math.floor(s1 * 18) + 3;
        answer = side * 4;
        prompt = `Perimeter of Square (side ${side} cm) = ?`;
        promptNe = `भुजा ${toNepaliDigits(side)} से.मि. भएको वर्गको परिमिति कति हुन्छ?`;
        speakTextNe = `${numberToNepaliWords(side)} सेन्टिमिटर भुजा भएको वर्गको परिमिति कति हुन्छ?`;
        hintEn = `Perimeter = 4 × side.`;
        hintNe = `वर्गको परिमिति = ४ × भुजा।`;
      } else if (sub <= 8) {
        const l = Math.floor(s1 * 12) + 4;
        const w = Math.floor(s2 * 9) + 2;
        answer = l * w;
        prompt = `Area of Rectangle (${l} × ${w}) = ?`;
        promptNe = `लम्बाइ ${toNepaliDigits(l)} र चौडाइ ${toNepaliDigits(w)} भएको आयतको क्षेत्रफल कति?`;
        speakTextNe = `${numberToNepaliWords(l)} लम्बाइ र ${numberToNepaliWords(w)} चौडाइ भएको आयतको क्षेत्रफल कति हुन्छ?`;
        hintEn = `Area = length × width.`;
        hintNe = `आयतको क्षेत्रफल = लम्बाइ × चौडाइ।`;
      } else {
        const a1 = Math.floor(s1 * 65) + 25;
        const a2 = Math.floor(s2 * 55) + 25;
        answer = 180 - a1 - a2;
        prompt = `Triangle angles: ${a1}° + ${a2}° + ?° = 180°`;
        promptNe = `त्रिभुजका कोणहरू: ${toNepaliDigits(a1)}° + ${toNepaliDigits(a2)}° + ?° = १८०°`;
        speakTextNe = `त्रिभुजका दुई कोण ${numberToNepaliWords(a1)} र ${numberToNepaliWords(a2)} डिग्री भए तेस्रो कोण कति डिग्री हुन्छ?`;
        hintEn = `Angles of a triangle add up to 180°.`;
        hintNe = `त्रिभुजका तीन कोणको योगफल १८०° हुन्छ।`;
      }
      break;
    }
    case 10: {
      // Algebra 109..120
      const x = Math.floor(s1 * (10 + sub)) + 2;
      const coeff = Math.floor(s2 * 5) + 2;
      const c = Math.floor(seededRand(lv * 41 + qIndex) * 18) + 3;
      if (sub <= 6) {
        answer = x;
        prompt = `${coeff}x + ${c} = ${coeff * x + c}  →  x = ?`;
        promptNe = `${toNepaliDigits(coeff)}x + ${toNepaliDigits(c)} = ${toNepaliDigits(coeff * x + c)} भए x कति?`;
        speakTextNe = `${numberToNepaliWords(coeff)} एक्स जोड ${numberToNepaliWords(c)} बराबर ${numberToNepaliWords(coeff * x + c)} भए एक्सको मान कति हुन्छ?`;
        hintEn = `Subtract ${c}, then divide by ${coeff}.`;
        hintNe = `पहिले ${toNepaliDigits(c)} घटाएर ${toNepaliDigits(coeff)} ले भाग गर्नुहोस्।`;
      } else {
        const y = Math.floor(s2 * 9) + 2;
        answer = coeff * x - y;
        prompt = `If x=${x}, y=${y}:  ${coeff}x − y = ?`;
        promptNe = `x=${toNepaliDigits(x)} र y=${toNepaliDigits(y)} भए ${toNepaliDigits(coeff)}x − y = ?`;
        speakTextNe = `एक्सको मान ${numberToNepaliWords(x)} र वाईको मान ${numberToNepaliWords(y)} भए ${numberToNepaliWords(coeff)} एक्स घटाउ वाई कति हुन्छ?`;
        hintEn = `Substitute x=${x} and y=${y}.`;
        hintNe = `x र y को मान राखेर हल गर्नुहोस्।`;
      }
      break;
    }
    case 11: {
      // World 11: Daily Nepali Word Problems (121..135)
      const wp = buildWordProblem(Math.max(2, Math.ceil(sub / 3)), s1, s2, s3);
      return wp;
    }
    default: {
      // World 12: Pro Word Problems & Mixed Championship (136..150)
      const wp = buildWordProblem(Math.min(10, 5 + Math.ceil(sub / 2)), s1, s2, s3);
      return wp;
    }
  }

  return {
    prompt,
    promptNe,
    speakTextNe,
    answer,
    options: buildOptions(answer, Math.max(8, Math.round(Math.abs(answer) * 0.25))),
    hintEn,
    hintNe,
  };
}

/**
 * Generates randomized arithmetic and real-life Nepali word-problem challenges
 * supporting endless 1,000+ unique practice rounds with instant Nepali TTS text.
 */
export function generateRandomMathChallenge(
  grade: number,
  category: MathChallengeCategory = 'all',
  seedIndex?: number
): MathPracticeChallenge {
  const clampedGrade = Math.max(1, Math.min(10, grade));
  const useRandom = seedIndex === undefined;
  const r1 = useRandom ? Math.random() : seededRand(seedIndex * 37 + 11);
  const r2 = useRandom ? Math.random() : seededRand(seedIndex * 61 + 23);
  const r3 = useRandom ? Math.random() : seededRand(seedIndex * 89 + 41);

  const pickWordProblem =
    category === 'word_problem' || (category === 'all' && r3 > 0.48);

  if (pickWordProblem) {
    return buildWordProblem(clampedGrade, r1, r2, useRandom ? Math.random() : r3);
  }

  // Randomized Arithmetic across 10 adaptive level styles
  const lvMin = Math.max(1, (clampedGrade - 1) * 10 + 1);
  const lvMax = Math.min(120, clampedGrade * 12);
  const pickedLv = Math.floor(r1 * (lvMax - lvMin + 1)) + lvMin;
  const qIndex = useRandom ? Math.floor(Math.random() * 5000) : seedIndex || 0;

  // For true randomization when playing Marathon/Practice, mix fresh Math.random operands
  const baseQ = generateQuestionForLevel(pickedLv, qIndex);
  const world = getWorldForLevel(pickedLv);
  return {
    ...baseQ,
    id: `arith_${pickedLv}_${qIndex}_${baseQ.answer}`,
    category: 'arithmetic',
    topicLabelEn: world.topicLabel,
    topicLabelNe: world.titleNe,
  };
}

/**
 * Deterministic catalog lookup for 1,200+ challenges (indices 0..1199) so users/tests
 * can verify or browse exact challenge numbers #1 through #1,200.
 */
export function getCatalogMathChallenge(
  index: number,
  grade = 5,
  category: MathChallengeCategory = 'all'
): MathPracticeChallenge {
  const idx = Math.max(0, Math.round(index));
  return generateRandomMathChallenge(grade, category, idx + 1);
}

export interface TrueFalseMathRound {
  expression: string;
  speakTextNe: string;
  isTrue: boolean;
  explanation: string;
}

export function generateTrueFalseMath(grade: number): TrueFalseMathRound {
  const q = generateQuestionForLevel(
    Math.min(120, Math.max(1, grade * 12 - Math.floor(Math.random() * 10))),
    Math.floor(Math.random() * 60)
  );
  const shouldBeTrue = Math.random() >= 0.45;
  const shownVal = shouldBeTrue
    ? q.answer
    : q.answer + (Math.random() > 0.5 ? 1 : -1) * (Math.floor(Math.random() * 5) + 1);
  const finalVal = Math.max(0, shownVal);
  const actuallyTrue = finalVal === q.answer;
  const lhs = q.prompt.replace(/\s*=\s*\?.*$/, '').trim();
  const baseSpeak = q.speakTextNe.replace(/कति हुन्छ\??|कति बाँकी रहन्छ\??/, '').trim();
  return {
    expression: `${lhs} = ${finalVal}`,
    speakTextNe: `के ${baseSpeak} ${numberToNepaliWords(finalVal)} बराबर हो? सही कि गलत?`,
    isTrue: actuallyTrue,
    explanation: `${lhs} = ${q.answer}`,
  };
}

export interface CompareMathRound {
  leftExpr: string;
  rightExpr: string;
  speakTextNe: string;
  leftVal: number;
  rightVal: number;
  correctSymbol: '<' | '=' | '>';
}

export function generateCompareMath(grade: number): CompareMathRound {
  const maxBase = Math.max(12, grade * 12);
  const a1 = Math.floor(Math.random() * maxBase) + 2;
  const b1 = Math.floor(Math.random() * maxBase) + 1;
  const leftVal = a1 + b1;

  let rightVal: number;
  let a2: number;
  let b2: number;
  if (Math.random() < 0.28) {
    a2 = Math.max(1, Math.floor(leftVal / 2));
    b2 = leftVal - a2;
    rightVal = a2 + b2;
  } else {
    a2 = Math.floor(Math.random() * maxBase) + 2;
    b2 = Math.floor(Math.random() * maxBase) + 1;
    rightVal = a2 + b2;
  }

  const correctSymbol: '<' | '=' | '>' =
    leftVal < rightVal ? '<' : leftVal > rightVal ? '>' : '=';

  return {
    leftExpr: `${a1} + ${b1}`,
    rightExpr: `${a2} + ${b2}`,
    speakTextNe: `बायाँतर्फ ${numberToNepaliWords(a1)} र ${numberToNepaliWords(b1)} र दायाँतर्फ ${numberToNepaliWords(a2)} र ${numberToNepaliWords(b2)} तुलना गर्नुहोस्।`,
    leftVal,
    rightVal,
    correctSymbol,
  };
}

export interface BubbleSumRound {
  target: number;
  op: '+' | '×';
  tiles: number[];
  speakTextNe: string;
}

export function generateBubbleSumRound(grade: number): BubbleSumRound {
  const useMult = grade >= 3 && Math.random() > 0.45;
  const maxN = useMult ? Math.min(12, 4 + grade) : Math.min(45, 10 + grade * 4);
  const x = Math.floor(Math.random() * (maxN - 2)) + 2;
  const y = Math.floor(Math.random() * (maxN - 2)) + 2;
  const target = useMult ? x * y : x + y;
  const tiles = [x, y];
  while (tiles.length < 9) {
    const cand = Math.floor(Math.random() * maxN) + 1;
    tiles.push(cand);
  }
  const op: '+' | '×' = useMult ? '×' : '+';
  return {
    target,
    op,
    tiles: tiles.sort(() => Math.random() - 0.5),
    speakTextNe:
      op === '×'
        ? `दुईवटा सङ्ख्या गुणन गरेर ${numberToNepaliWords(target)} बनाउनुहोस्।`
        : `दुईवटा सङ्ख्या जोडेर ${numberToNepaliWords(target)} बनाउनुहोस्।`,
  };
}
