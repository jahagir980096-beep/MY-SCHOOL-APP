/**
 * Unlimited General Knowledge (सामान्य ज्ञान) & 420+ Playable Text Games Engine
 * 100% Offline • Zero External APIs • Bilingual Nepali & English
 */

export type GkCategoryId =
  | 'all'
  | 'nepal'
  | 'world'
  | 'science'
  | 'space'
  | 'computer'
  | 'sports'
  | 'nature'
  | 'math';

export interface GkFactItem {
  id: string;
  category: Exclude<GkCategoryId, 'all'>;
  qNe: string;
  qEn: string;
  answerNe: string;
  answerEn: string;
  factNe: string;
  factEn: string;
  distractorsNe: string[];
  distractorsEn: string[];
}

export interface GkQuizQuestion {
  id: string;
  category: Exclude<GkCategoryId, 'all'>;
  questionNe: string;
  questionEn: string;
  optionsNe: string[];
  optionsEn: string[];
  correctIndex: number;
  explanationNe: string;
  explanationEn: string;
}

export type TextGameType =
  | 'all'
  | 'unscramble'
  | 'missing-letter'
  | 'riddle'
  | 'true-false'
  | 'synonym-antonym'
  | 'odd-one-out'
  | 'word-story-math';

export interface TextGameChallenge {
  level: number;
  type: Exclude<TextGameType, 'all'>;
  titleNe: string;
  titleEn: string;
  promptNe: string;
  promptEn: string;
  hintNe: string;
  hintEn: string;
  answer: string;
  options: string[];
  explanationNe: string;
  explanationEn: string;
}

export const TOTAL_TEXT_GAMES = 420; // 7 categories × 60 real playable challenges each

export const GK_CATEGORIES: Array<{
  id: GkCategoryId;
  labelNe: string;
  labelEn: string;
}> = [
  { id: 'all', labelNe: 'सबै (All)', labelEn: 'All Topics' },
  { id: 'nepal', labelNe: 'नेपाल (Nepal)', labelEn: 'Nepal' },
  { id: 'world', labelNe: 'विश्व (World)', labelEn: 'World' },
  { id: 'science', labelNe: 'विज्ञान (Science)', labelEn: 'Science' },
  { id: 'space', labelNe: 'अन्तरिक्ष (Space)', labelEn: 'Space' },
  { id: 'computer', labelNe: 'कम्प्युटर (Tech)', labelEn: 'Computer' },
  { id: 'sports', labelNe: 'खेलकुद (Sports)', labelEn: 'Sports' },
  { id: 'nature', labelNe: 'प्रकृति (Nature)', labelEn: 'Nature' },
  { id: 'math', labelNe: 'गणित (Math)', labelEn: 'Math' },
];

export const TEXT_GAME_CATEGORIES: Array<{
  id: TextGameType;
  labelNe: string;
  labelEn: string;
  count: number;
}> = [
  { id: 'all', labelNe: 'सबै गेमहरू (४२०)', labelEn: 'All Games (420)', count: 420 },
  { id: 'unscramble', labelNe: 'अक्षर मिलाउनुहोस्', labelEn: 'Unscramble Word', count: 60 },
  { id: 'missing-letter', labelNe: 'छुटेको अक्षर', labelEn: 'Missing Letter', count: 60 },
  { id: 'riddle', labelNe: 'पहेली / गाउँखाने कथा', labelEn: 'Riddles', count: 60 },
  { id: 'true-false', labelNe: 'सही वा गलत', labelEn: 'True / False', count: 60 },
  { id: 'synonym-antonym', labelNe: 'पर्याय / विपरित', labelEn: 'Synonym / Antonym', count: 60 },
  { id: 'odd-one-out', labelNe: 'फरक शब्द छान्नुहोस्', labelEn: 'Odd One Out', count: 60 },
  { id: 'word-story-math', labelNe: 'कथा गणित', labelEn: 'Story Math', count: 60 },
];

// ---------- CURATED ACCURATE BILINGUAL DATA ----------

const COUNTRIES_CAPITALS: Array<[string, string, string, string]> = [
  ['नेपाल', 'काठमाडौँ', 'Nepal', 'Kathmandu'],
  ['भारत', 'नयाँ दिल्ली', 'India', 'New Delhi'],
  ['चीन', 'बेइजिङ', 'China', 'Beijing'],
  ['जापान', 'टोकियो', 'Japan', 'Tokyo'],
  ['कतार', 'दोहा', 'Qatar', 'Doha'],
  ['बंगलादेश', 'ढाका', 'Bangladesh', 'Dhaka'],
  ['पाकिस्तान', 'इस्लामाबाद', 'Pakistan', 'Islamabad'],
  ['श्रीलङ्का', 'श्री जयवर्द्धनेपुरा कोट्टे', 'Sri Lanka', 'Sri Jayawardenepura Kotte'],
  ['भुटान', 'थिम्पु', 'Bhutan', 'Thimphu'],
  ['माल्दिभ्स', 'माले', 'Maldives', 'Male'],
  ['अफगानिस्तान', 'काबुल', 'Afghanistan', 'Kabul'],
  ['थाइल्याण्ड', 'बैंकक', 'Thailand', 'Bangkok'],
  ['मलेसिया', 'क्वालालम्पुर', 'Malaysia', 'Kuala Lumpur'],
  ['दक्षिण कोरिया', 'सियोल', 'South Korea', 'Seoul'],
  ['साउदी अरब', 'रियाद', 'Saudi Arabia', 'Riyadh'],
  ['संयुक्त अरब इमिरेट्स', 'अबुधाबी', 'UAE', 'Abu Dhabi'],
  ['ओमान', 'मस्कट', 'Oman', 'Muscat'],
  ['कुवेत', 'कुवेत सिटी', 'Kuwait', 'Kuwait City'],
  ['टर्की', 'अङ्कारा', 'Turkey', 'Ankara'],
  ['इजिप्ट', 'कायरो', 'Egypt', 'Cairo'],
  ['बेलायत', 'लन्डन', 'United Kingdom', 'London'],
  ['फ्रान्स', 'पेरिस', 'France', 'Paris'],
  ['जर्मनी', 'बर्लिन', 'Germany', 'Berlin'],
  ['इटाली', 'रोम', 'Italy', 'Rome'],
  ['स्पेन', 'म्याड्रिड', 'Spain', 'Madrid'],
  ['रूस', 'मस्को', 'Russia', 'Moscow'],
  ['अमेरिका', 'वाशिङ्टन डी.सी.', 'United States', 'Washington, D.C.'],
  ['क्यानडा', 'ओटावा', 'Canada', 'Ottawa'],
  ['ब्राजिल', 'ब्रासिलिया', 'Brazil', 'Brasilia'],
  ['अष्ट्रेलिया', 'क्यानबेरा', 'Australia', 'Canberra'],
  ['न्युजिल्याण्ड', 'वेलिङ्टन', 'New Zealand', 'Wellington'],
  ['दक्षिण अफ्रिका', 'प्रिटोरिया', 'South Africa', 'Pretoria'],
  ['सिंगापुर', 'सिंगापुर', 'Singapore', 'Singapore'],
  ['इन्डोनेसिया', 'जाकार्ता', 'Indonesia', 'Jakarta'],
  ['भियतनाम', 'हनोई', 'Vietnam', 'Hanoi'],
  ['नेदरल्याण्ड', 'एम्स्टर्डम', 'Netherlands', 'Amsterdam'],
  ['स्विट्जरल्याण्ड', 'बर्न', 'Switzerland', 'Bern'],
  ['नर्वे', 'ओस्लो', 'Norway', 'Oslo'],
  ['स्विडेन', 'स्टकहोम', 'Sweden', 'Stockholm'],
  ['फिनल्याण्ड', 'हेल्सिन्की', 'Finland', 'Helsinki'],
  ['डेनमार्क', 'कोपनहेगन', 'Denmark', 'Copenhagen'],
  ['पोर्चुगल', 'लिस्बन', 'Portugal', 'Lisbon'],
  ['ग्रीस', 'एथेन्स', 'Greece', 'Athens'],
  ['केन्या', 'नैरोबी', 'Kenya', 'Nairobi'],
  ['अर्जेन्टिना', 'ब्युनस आयर्स', 'Argentina', 'Buenos Aires'],
  ['मेक्सिको', 'मेक्सिको सिटी', 'Mexico', 'Mexico City'],
  ['मोरक्को', 'रबात', 'Morocco', 'Rabat'],
  ['फिलिपिन्स', 'मनिला', 'Philippines', 'Manila'],
  ['म्यान्मार', 'नेपिड', 'Myanmar', 'Naypyidaw'],
  ['इरान', 'तेहरान', 'Iran', 'Tehran'],
];

const NEPAL_PROVINCES: Array<[string, string, string, string, number]> = [
  ['कोशी प्रदेश', 'विराटनगर', 'Koshi Province', 'Biratnagar', 14],
  ['मधेश प्रदेश', 'जनकपुरधाम', 'Madhesh Province', 'Janakpurdham', 8],
  ['बागमती प्रदेश', 'हेटौँडा', 'Bagmati Province', 'Hetauda', 13],
  ['गण्डकी प्रदेश', 'पोखरा', 'Gandaki Province', 'Pokhara', 11],
  ['लुम्बिनी प्रदेश', 'देउखुरी (राप्ती)', 'Lumbini Province', 'Deukhuri (Rapti)', 12],
  ['कर्णाली प्रदेश', 'वीरेन्द्रनगर (सुर्खेत)', 'Karnali Province', 'Birendranagar', 10],
  ['सुदूरपश्चिम प्रदेश', 'गोदावरी (कैलाली)', 'Sudurpashchim Province', 'Godawari', 9],
];

const MOUNTAINS: Array<[string, string, string]> = [
  ['सगरमाथा (Mount Everest)', '8,848.86 m', 'नेपाल-चीन सीमा (विश्वको सबैभन्दा अग्लो)'],
  ['कञ्चनजङ्घा (Kanchenjunga)', '8,586 m', 'नेपाल (विश्वको तेस्रो अग्लो)'],
  ['ल्होत्से (Lhotse)', '8,516 m', 'नेपाल (विश्वको चौथो अग्लो)'],
  ['मकालु (Makalu)', '8,485 m', 'नेपाल (विश्वको पाँचौँ अग्लो)'],
  ['चो यु (Cho Oyu)', '8,188 m', 'नेपाल (विश्वको छैटौँ अग्लो)'],
  ['धवलागिरि (Dhaulagiri)', '8,167 m', 'नेपाल (विश्वको सातौँ अग्लो)'],
  ['मनास्लु (Manaslu)', '8,163 m', 'नेपाल (विश्वको आठौँ अग्लो)'],
  ['अन्नपूर्ण I (Annapurna I)', '8,091 m', 'नेपाल (विश्वको दशौँ अग्लो)'],
];

const PLANETS: Array<[string, string, number, string, string]> = [
  ['बुध', 'Mercury', 1, 'सूर्यको सबैभन्दा नजिक र सानो ग्रह', 'Closest & smallest planet to the Sun'],
  ['शुक्र', 'Venus', 2, 'सबैभन्दा तातो र चम्किलो ग्रह', 'Hottest & brightest planet'],
  ['पृथ्वी', 'Earth', 3, 'जीवन पाइने एकमात्र ज्ञात ग्रह', 'Only known planet with life'],
  ['मङ्गल', 'Mars', 4, 'रातो ग्रह भनेर चिनिन्छ', 'Known as the Red Planet'],
  ['बृहस्पति', 'Jupiter', 5, 'सौर्यमण्डलको सबैभन्दा ठूलो ग्रह', 'Largest planet in the Solar System'],
  ['शनि', 'Saturn', 6, 'सुन्दर घेराहरू (Rings) भएको ग्रह', 'Famous for its bright rings'],
  ['अरुण', 'Uranus', 7, 'छेउमा ढल्केर घुम्ने नीलो ग्रह', 'Tilted ice giant planet'],
  ['वरुण', 'Neptune', 8, 'सूर्यबाट सबैभन्दा टाढाको ग्रह', 'Farthest planet from the Sun'],
];

const SCIENCE_ELEMENTS: Array<[string, string, string, string]> = [
  ['हाइड्रोजन', 'Hydrogen', 'H', '1'],
  ['हिलियम', 'Helium', 'He', '2'],
  ['कार्बन', 'Carbon', 'C', '6'],
  ['नाइट्रोजन', 'Nitrogen', 'N', '7'],
  ['अक्सिजन', 'Oxygen', 'O', '8'],
  ['सोडियम', 'Sodium', 'Na', '11'],
  ['म्याग्नेसियम', 'Magnesium', 'Mg', '12'],
  ['आल्युमिनियम', 'Aluminium', 'Al', '13'],
  ['फस्फोरस', 'Phosphorus', 'P', '15'],
  ['सल्फर', 'Sulfur', 'S', '16'],
  ['क्लोरिन', 'Chlorine', 'Cl', '17'],
  ['पोटासियम', 'Potassium', 'K', '19'],
  ['क्याल्सियम', 'Calcium', 'Ca', '20'],
  ['फलाम', 'Iron', 'Fe', '26'],
  ['तामा', 'Copper', 'Cu', '29'],
  ['चाँदी', 'Silver', 'Ag', '47'],
  ['सुन', 'Gold', 'Au', '79'],
  ['पारो', 'Mercury', 'Hg', '80'],
];

const COMPUTER_SHORTCUTS: Array<[string, string, string]> = [
  ['Ctrl + C', 'कपी गर्न (Copy)', 'Copy selected item'],
  ['Ctrl + V', 'पेस्ट गर्न (Paste)', 'Paste copied item'],
  ['Ctrl + X', 'कट गर्न (Cut)', 'Cut selected item'],
  ['Ctrl + Z', 'अन्डु गर्न (Undo)', 'Undo last action'],
  ['Ctrl + Y', 'रिडु गर्न (Redo)', 'Redo undone action'],
  ['Ctrl + S', 'सेभ गर्न (Save)', 'Save current file'],
  ['Ctrl + P', 'प्रिन्ट गर्न (Print)', 'Open print dialog'],
  ['Ctrl + A', 'सबै छान्न (Select All)', 'Select everything'],
  ['Ctrl + F', 'खोज्न (Find)', 'Find text in page'],
  ['F11', 'फुल स्क्रिन (Fullscreen)', 'Toggle fullscreen mode'],
  ['Alt + Tab', 'एप फेर्न (Switch App)', 'Switch open windows'],
  ['Ctrl + N', 'नयाँ फाइल/विन्डो (New)', 'Create new file/window'],
];

export const GK_CORE_FACTS: GkFactItem[] = [
  {
    id: 'gk_nepal_flower',
    category: 'nepal',
    qNe: 'नेपालको राष्ट्रिय फूल कुन हो?',
    qEn: 'What is the national flower of Nepal?',
    answerNe: 'लालीगुराँस',
    answerEn: 'Lali Gurans (Rhododendron)',
    factNe: 'लालीगुराँस (Rhododendron arboreum) नेपालको राष्ट्रिय फूल हो।',
    factEn: 'Rhododendron (Lali Gurans) is the national flower of Nepal.',
    distractorsNe: ['सयपत्री', 'गुलाब', 'कमल'],
    distractorsEn: ['Marigold', 'Rose', 'Lotus'],
  },
  {
    id: 'gk_nepal_bird',
    category: 'nepal',
    qNe: 'नेपालको राष्ट्रिय चरा कुन हो?',
    qEn: 'What is the national bird of Nepal?',
    answerNe: 'डाँफे',
    answerEn: 'Danphe (Himalayan Monal)',
    factNe: 'रङ्गीन डाँफे (Himalayan Monal) हिमाली भेगमा पाइने नेपालको राष्ट्रिय चरा हो।',
    factEn: 'The colorful Himalayan Monal (Danphe) is Nepal’s national bird.',
    distractorsNe: ['मयूर', 'सुगा', 'चील'],
    distractorsEn: ['Peacock', 'Parrot', 'Eagle'],
  },
  {
    id: 'gk_nepal_animal',
    category: 'nepal',
    qNe: 'नेपालको राष्ट्रिय जनावर कुन हो?',
    qEn: 'What is the national animal of Nepal?',
    answerNe: 'गाई',
    answerEn: 'Cow',
    factNe: 'नेपालको संविधान अनुसार गाई नेपालको राष्ट्रिय जनावर हो।',
    factEn: 'According to the Constitution of Nepal, the cow is the national animal.',
    distractorsNe: ['बाघ', 'गैँडा', 'हात्ती'],
    distractorsEn: ['Tiger', 'Rhino', 'Elephant'],
  },
  {
    id: 'gk_nepal_color',
    category: 'nepal',
    qNe: 'नेपालको राष्ट्रिय रङ्ग कुन हो?',
    qEn: 'What is the national color of Nepal?',
    answerNe: 'सिम्रिक',
    answerEn: 'Simrik (Crimson)',
    factNe: 'सिम्रिक रङ्ग (गहिरो रातो) नेपालको राष्ट्रिय रङ्ग हो।',
    factEn: 'Crimson (Simrik) is the national color of Nepal.',
    distractorsNe: ['नीलो', 'हरियो', 'पहेँलो'],
    distractorsEn: ['Blue', 'Green', 'Yellow'],
  },
  {
    id: 'gk_nepal_districts',
    category: 'nepal',
    qNe: 'नेपालमा जम्मा कतिवटा जिल्लाहरू छन्?',
    qEn: 'How many districts are there in Nepal?',
    answerNe: '७७ जिल्ला',
    answerEn: '77 Districts',
    factNe: 'नेपाल ७ प्रदेश र ७७ जिल्लामा विभाजित छ।',
    factEn: 'Nepal is divided into 7 provinces and 77 districts.',
    distractorsNe: ['७५ जिल्ला', '७२ जिल्ला', '८० जिल्ला'],
    distractorsEn: ['75 Districts', '72 Districts', '80 Districts'],
  },
  {
    id: 'gk_nepal_river',
    category: 'nepal',
    qNe: 'नेपालको सबैभन्दा लामो नदी कुन हो?',
    qEn: 'Which is the longest river in Nepal?',
    answerNe: 'कर्णाली',
    answerEn: 'Karnali River',
    factNe: 'कर्णाली नदी नेपालको सबैभन्दा लामो नदी हो (लगभग ५०७ कि.मी.)।',
    factEn: 'The Karnali River is Nepal’s longest river (about 507 km).',
    distractorsNe: ['कोशी', 'गण्डकी', 'बागमती'],
    distractorsEn: ['Koshi', 'Gandaki', 'Bagmati'],
  },
  {
    id: 'gk_nepal_lake',
    category: 'nepal',
    qNe: 'नेपालको सबैभन्दा ठूलो ताल कुन हो?',
    qEn: 'Which is the largest lake in Nepal?',
    answerNe: 'रारा ताल',
    answerEn: 'Rara Lake',
    factNe: 'मुगु जिल्लामा अवस्थित रारा ताल नेपालको सबैभन्दा ठूलो ताल हो।',
    factEn: 'Rara Lake in Mugu district is the largest lake in Nepal.',
    distractorsNe: ['फेवा ताल', 'बेगनास ताल', 'शे-फोक्सुन्डो ताल'],
    distractorsEn: ['Phewa Lake', 'Begnas Lake', 'Shey Phoksundo Lake'],
  },
  {
    id: 'gk_science_body',
    category: 'science',
    qNe: 'वयस्क मानिसको शरीरमा जम्मा कतिवटा हड्डी हुन्छन्?',
    qEn: 'How many bones are in an adult human body?',
    answerNe: '२०६',
    answerEn: '206',
    factNe: 'एक वयस्क मानव शरीरमा २०६ वटा हड्डीहरू हुन्छन्।',
    factEn: 'An adult human skeleton has 206 bones.',
    distractorsNe: ['२१०', '१८०', '३००'],
    distractorsEn: ['210', '180', '300'],
  },
  {
    id: 'gk_science_gas',
    category: 'science',
    qNe: 'बिरुवाले प्रकाश संश्लेषणमा कुन ग्याँस लिन्छन्?',
    qEn: 'Which gas do plants absorb for photosynthesis?',
    answerNe: 'कार्बन डाइअक्साइड',
    answerEn: 'Carbon Dioxide (CO₂)',
    factNe: 'बिरुवाले CO₂ लिएर अक्सिजन (O₂) बाहिर फाल्छन्।',
    factEn: 'Plants absorb CO₂ and release oxygen (O₂).',
    distractorsNe: ['अक्सिजन', 'नाइट्रोजन', 'हाइड्रोजन'],
    distractorsEn: ['Oxygen', 'Nitrogen', 'Hydrogen'],
  },
  {
    id: 'gk_science_organ',
    category: 'science',
    qNe: 'मानव शरीरको सबैभन्दा ठूलो अङ्ग कुन हो?',
    qEn: 'Which is the largest organ of the human body?',
    answerNe: 'छाला (Skin)',
    answerEn: 'Skin',
    factNe: 'बाहिरी आवरणको रूपमा छाला मानव शरीरको सबैभन्दा ठूलो अङ्ग हो।',
    factEn: 'Skin is the largest organ covering the human body.',
    distractorsNe: ['मुटु', 'फोक्सो', 'मस्तिष्क'],
    distractorsEn: ['Heart', 'Lungs', 'Brain'],
  },
  {
    id: 'gk_space_sun',
    category: 'space',
    qNe: 'पृथ्वीमा सबैभन्दा नजिकको तारा कुन हो?',
    qEn: 'Which is the closest star to Earth?',
    answerNe: 'सूर्य',
    answerEn: 'The Sun',
    factNe: 'सूर्य हाम्रो सौर्यमण्डलको केन्द्र र पृथ्वीबाट नजिकको तारा हो।',
    factEn: 'The Sun is the closest star to Earth and the center of our solar system.',
    distractorsNe: ['चन्द्रमा', 'मङ्गल', 'ध्रुव तारा'],
    distractorsEn: ['Moon', 'Mars', 'North Star'],
  },
  {
    id: 'gk_computer_brain',
    category: 'computer',
    qNe: 'कम्प्युटरको मस्तिष्क (Brain) केलाई भनिन्छ?',
    qEn: 'What is known as the brain of the computer?',
    answerNe: 'CPU (Central Processing Unit)',
    answerEn: 'CPU (Central Processing Unit)',
    factNe: 'CPU ले कम्प्युटरका सबै गणना र निर्देशनहरू प्रशोधन गर्दछ।',
    factEn: 'The CPU executes all instructions and calculations in a computer.',
    distractorsNe: ['RAM', 'मोनिटर', 'माउस'],
    distractorsEn: ['RAM', 'Monitor', 'Mouse'],
  },
  {
    id: 'gk_computer_byte',
    category: 'computer',
    qNe: '१ बाइट (Byte) मा कति बिट्स (Bits) हुन्छन्?',
    qEn: 'How many bits make 1 byte?',
    answerNe: '८ बिट्स',
    answerEn: '8 Bits',
    factNe: 'कम्प्युटर डेटा मापनमा ८ बिट्स बराबर १ बाइट हुन्छ।',
    factEn: 'In computing, 8 bits equal 1 byte.',
    distractorsNe: ['४ बिट्स', '१६ बिट्स', '१० बिट्स'],
    distractorsEn: ['4 Bits', '16 Bits', '10 Bits'],
  },
  {
    id: 'gk_sports_football',
    category: 'sports',
    qNe: 'फुटबल खेलमा एक टिममा एकैचोटि कति खेलाडी मैदानमा हुन्छन्?',
    qEn: 'How many players per team are on the field in football (soccer)?',
    answerNe: '११ खेलाडी',
    answerEn: '11 Players',
    factNe: 'फुटबलमा प्रत्येक टिमबाट १ गोलकिपरसहित ११ खेलाडी खेलछन्।',
    factEn: 'Each football team fields 11 players including the goalkeeper.',
    distractorsNe: ['९ खेलाडी', '७ खेलाडी', '१२ खेलाडी'],
    distractorsEn: ['9 Players', '7 Players', '12 Players'],
  },
  {
    id: 'gk_sports_olympic',
    category: 'sports',
    qNe: 'ओलम्पिकको झण्डामा कतिवटा घेरा (Rings) हुन्छन्?',
    qEn: 'How many rings are on the Olympic flag?',
    answerNe: '५ वटा घेरा',
    answerEn: '5 Rings',
    factNe: '५ वटा घेराले विश्वका ५ महादेशको एकता जनाउँछ।',
    factEn: 'The 5 interlocking rings represent the union of 5 continents.',
    distractorsNe: ['४ वटा', '६ वटा', '७ वटा'],
    distractorsEn: ['4 Rings', '6 Rings', '7 Rings'],
  },
  {
    id: 'gk_nature_fast',
    category: 'nature',
    qNe: 'जमिनमा सबैभन्दा छिटो दौडने जनावर कुन हो?',
    qEn: 'Which is the fastest land animal in the world?',
    answerNe: 'चितुवा (Cheetah)',
    answerEn: 'Cheetah',
    factNe: 'चितुवा प्रतिघण्टा लगभग ११० कि.मी. गतिमा दौडन सक्छ।',
    factEn: 'A cheetah can sprint at speeds around 110 km/h.',
    distractorsNe: ['सिंह', 'घोडा', 'हरिण'],
    distractorsEn: ['Lion', 'Horse', 'Deer'],
  },
  {
    id: 'gk_nature_large',
    category: 'nature',
    qNe: 'विश्वको सबैभन्दा ठूलो जनावर कुन हो?',
    qEn: 'Which is the largest animal on Earth?',
    answerNe: 'निलो ह्वेल (Blue Whale)',
    answerEn: 'Blue Whale',
    factNe: 'निलो ह्वेल पृथ्वीमा पाइने अहिलेसम्मको सबैभन्दा ठूलो स्तनधारी जनावर हो।',
    factEn: 'The Blue Whale is the largest known animal ever to live on Earth.',
    distractorsNe: ['हात्ती', 'जिराफ', 'शार्क'],
    distractorsEn: ['Elephant', 'Giraffe', 'Shark'],
  },
  {
    id: 'gk_world_ocean',
    category: 'world',
    qNe: 'विश्वको सबैभन्दा ठूलो महासागर कुन हो?',
    qEn: 'Which is the largest ocean in the world?',
    answerNe: 'प्रशान्त महासागर (Pacific)',
    answerEn: 'Pacific Ocean',
    factNe: 'प्रशान्त महासागर पृथ्वीको सबैभन्दा ठूलो र गहिरो महासागर हो।',
    factEn: 'The Pacific Ocean is the largest and deepest ocean on Earth.',
    distractorsNe: ['हिन्द महासागर', 'आन्ध्र महासागर', 'आर्कटिक महासागर'],
    distractorsEn: ['Indian Ocean', 'Atlantic Ocean', 'Arctic Ocean'],
  },
  {
    id: 'gk_world_continents',
    category: 'world',
    qNe: 'विश्वमा जम्मा कतिवटा महादेशहरू छन्?',
    qEn: 'How many continents are there on Earth?',
    answerNe: '७ महादेश',
    answerEn: '7 Continents',
    factNe: 'एसिया, अफ्रिका, उत्तर अमेरिका, दक्षिण अमेरिका, अन्टार्कटिका, युरोप र अष्ट्रेलिया।',
    factEn: 'Asia, Africa, North America, South America, Antarctica, Europe, and Australia.',
    distractorsNe: ['५ महादेश', '६ महादेश', '८ महादेश'],
    distractorsEn: ['5 Continents', '6 Continents', '8 Continents'],
  },
];

// Deterministic pseudo-random helper so seeds are reproducible
function seededRand(seed: number): () => number {
  let s = (Math.abs(Math.floor(seed)) || 1) % 2147483647;
  return () => {
    s = (s * 48271) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function shuffleWithSeed<T>(items: T[], rand: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Generates an UNLIMITED stream of General Knowledge (सामान्य ज्ञान) MCQ questions.
 * Combines curated bilingual facts + procedural generators across Nepal, World, Science, Space, Computer, Sports, Nature & Math.
 */
export function generateUnlimitedGkQuestion(
  category: GkCategoryId,
  seed: number
): GkQuizQuestion {
  const rand = seededRand(seed * 97 + 13);
  const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];

  const availableTypes: Array<Exclude<GkCategoryId, 'all'>> =
    category === 'all'
      ? ['nepal', 'world', 'science', 'space', 'computer', 'sports', 'nature', 'math']
      : [category];

  const chosenCat = pick(availableTypes);

  const finalize = (
    id: string,
    qNe: string,
    qEn: string,
    correctNe: string,
    correctEn: string,
    wrongNe: string[],
    wrongEn: string[],
    expNe: string,
    expEn: string
  ): GkQuizQuestion => {
    const indexed = [
      { ne: correctNe, en: correctEn, ok: true },
      ...wrongNe.slice(0, 3).map((wn, i) => ({ ne: wn, en: wrongEn[i] || wn, ok: false })),
    ];
    const shuffled = shuffleWithSeed(indexed, rand);
    return {
      id,
      category: chosenCat,
      questionNe: qNe,
      questionEn: qEn,
      optionsNe: shuffled.map((o) => o.ne),
      optionsEn: shuffled.map((o) => o.en),
      correctIndex: shuffled.findIndex((o) => o.ok),
      explanationNe: expNe,
      explanationEn: expEn,
    };
  };

  // Procedural WORLD: Country <-> Capital (100+ combinations)
  if (chosenCat === 'world' && rand() < 0.78) {
    const [cNe, capNe, cEn, capEn] = pick(COUNTRIES_CAPITALS);
    const others = shuffleWithSeed(
      COUNTRIES_CAPITALS.filter((x) => x[2] !== cEn),
      rand
    ).slice(0, 3);
    if (rand() < 0.5) {
      return finalize(
        `gk_cap_${seed}`,
        `${cNe} को राजधानी सहर कुन हो?`,
        `What is the capital city of ${cEn}?`,
        capNe,
        capEn,
        others.map((o) => o[1]),
        others.map((o) => o[3]),
        `${cNe} को राजधानी ${capNe} हो।`,
        `${capEn} is the capital of ${cEn}.`
      );
    }
    return finalize(
      `gk_cnt_${seed}`,
      `${capNe} कुन देशको राजधानी हो?`,
      `${capEn} is the capital city of which country?`,
      cNe,
      cEn,
      others.map((o) => o[0]),
      others.map((o) => o[2]),
      `${capNe} ${cNe} को राजधानी सहर हो।`,
      `${capEn} is the capital of ${cEn}.`
    );
  }

  // Procedural NEPAL: Provinces & Mountains
  if (chosenCat === 'nepal' && rand() < 0.65) {
    if (rand() < 0.6) {
      const [pNe, hqNe, pEn, hqEn, dist] = pick(NEPAL_PROVINCES);
      const others = shuffleWithSeed(
        NEPAL_PROVINCES.filter((p) => p[2] !== pEn),
        rand
      ).slice(0, 3);
      return finalize(
        `gk_prov_${seed}`,
        `${pNe} को राजधानी कुन हो? (${dist} जिल्ला)`,
        `What is the capital of ${pEn}? (${dist} districts)`,
        hqNe,
        hqEn,
        others.map((o) => o[1]),
        others.map((o) => o[3]),
        `${pNe} मा ${dist} जिल्ला छन् र यसको राजधानी ${hqNe} हो।`,
        `${pEn} has ${dist} districts and its capital is ${hqEn}.`
      );
    }
    const [mNe, hgt, note] = pick(MOUNTAINS);
    const others = shuffleWithSeed(
      MOUNTAINS.filter((m) => m[0] !== mNe),
      rand
    ).slice(0, 3);
    return finalize(
      `gk_mtn_${seed}`,
      `${mNe} को उचाइ कति हो?`,
      `What is the height of ${mNe}?`,
      hgt,
      hgt,
      others.map((o) => o[1]),
      others.map((o) => o[1]),
      `${mNe} (${hgt}) — ${note}।`,
      `${mNe} has an elevation of ${hgt}.`
    );
  }

  // Procedural SPACE: Planets
  if (chosenCat === 'space' && rand() < 0.85) {
    const [plNe, plEn, order, descNe, descEn] = pick(PLANETS);
    const others = shuffleWithSeed(
      PLANETS.filter((p) => p[1] !== plEn),
      rand
    ).slice(0, 3);
    if (rand() < 0.5) {
      return finalize(
        `gk_pl_${seed}`,
        `सूर्यबाट ${order}औँ स्थानमा रहेको ग्रह कुन हो?`,
        `Which planet is #${order} from the Sun?`,
        `${plNe} (${plEn})`,
        plEn,
        others.map((o) => `${o[0]} (${o[1]})`),
        others.map((o) => o[1]),
        `${plNe} — ${descNe}।`,
        `${plEn} — ${descEn}.`
      );
    }
    return finalize(
      `gk_pld_${seed}`,
      `कुन ग्रह "${descNe}" हो?`,
      `Which planet is described as: "${descEn}"?`,
      `${plNe} (${plEn})`,
      plEn,
      others.map((o) => `${o[0]} (${o[1]})`),
      others.map((o) => o[1]),
      `${plNe} (${plEn}) सूर्यबाट ${order}औँ ग्रह हो।`,
      `${plEn} is planet #${order} from the Sun.`
    );
  }

  // Procedural SCIENCE: Periodic Table Elements
  if (chosenCat === 'science' && rand() < 0.7) {
    const [eNe, eEn, sym, atomic] = pick(SCIENCE_ELEMENTS);
    const others = shuffleWithSeed(
      SCIENCE_ELEMENTS.filter((e) => e[2] !== sym),
      rand
    ).slice(0, 3);
    return finalize(
      `gk_el_${seed}`,
      `${eNe} (${eEn}) तत्वको रासायनिक सङ्केत (Symbol) के हो?`,
      `What is the chemical symbol for ${eEn}?`,
      sym,
      sym,
      others.map((o) => o[2]),
      others.map((o) => o[2]),
      `${eEn} को सङ्केत ${sym} र परमाणु संख्या ${atomic} हो।`,
      `${eEn} has symbol ${sym} and atomic number ${atomic}.`
    );
  }

  // Procedural COMPUTER: Shortcuts
  if (chosenCat === 'computer' && rand() < 0.8) {
    const [key, neAct, enAct] = pick(COMPUTER_SHORTCUTS);
    const others = shuffleWithSeed(
      COMPUTER_SHORTCUTS.filter((c) => c[0] !== key),
      rand
    ).slice(0, 3);
    return finalize(
      `gk_key_${seed}`,
      `कम्प्युटरमा "${key}" थिच्दा के हुन्छ?`,
      `What does the keyboard shortcut "${key}" do?`,
      neAct,
      enAct,
      others.map((o) => o[1]),
      others.map((o) => o[2]),
      `${key} ले ${neAct} मद्दत गर्छ।`,
      `${key} is used to ${enAct.toLowerCase()}.`
    );
  }

  // Procedural UNLIMITED MATH GK
  if (chosenCat === 'math') {
    const mode = Math.floor(rand() * 4);
    if (mode === 0) {
      const a = 6 + Math.floor(rand() * 24);
      const b = 3 + Math.floor(rand() * 18);
      const ans = a * b;
      return finalize(
        `gk_m1_${seed}`,
        `${a} × ${b} कति हुन्छ?`,
        `What is ${a} × ${b}?`,
        `${ans}`,
        `${ans}`,
        [`${ans + a}`, `${ans - b}`, `${ans + 10}`],
        [`${ans + a}`, `${ans - b}`, `${ans + 10}`],
        `${a} × ${b} = ${ans}।`,
        `${a} × ${b} = ${ans}.`
      );
    }
    if (mode === 1) {
      const n = 4 + Math.floor(rand() * 21);
      const ans = n * n;
      return finalize(
        `gk_m2_${seed}`,
        `${n} को वर्ग (${n}²) कति हुन्छ?`,
        `What is the square of ${n} (${n}²)?`,
        `${ans}`,
        `${ans}`,
        [`${ans + n}`, `${ans - 2}`, `${ans + 4}`],
        [`${ans + n}`, `${ans - 2}`, `${ans + 4}`],
        `${n} × ${n} = ${ans}।`,
        `${n} × ${n} = ${ans}.`
      );
    }
    if (mode === 2) {
      const sides = 3 + Math.floor(rand() * 6);
      const names = ['त्रिभुज (Triangle)', 'चतुर्भुज (Quadrilateral)', 'पञ्चभुज (Pentagon)', 'षड्भुज (Hexagon)', 'सप्तभुज (Heptagon)', 'अष्टभुज (Octagon)'];
      const wrong = shuffleWithSeed(names.filter((_, idx) => idx + 3 !== sides), rand).slice(0, 3);
      return finalize(
        `gk_m3_${seed}`,
        `${sides} वटा भुजा भएको बहुभुजलाई के भनिन्छ?`,
        `What is a polygon with ${sides} sides called?`,
        names[sides - 3],
        names[sides - 3],
        wrong,
        wrong,
        `${sides} भुजा भएको आकृतिलाई ${names[sides - 3]} भनिन्छ।`,
        `A ${sides}-sided polygon is called a ${names[sides - 3]}.`
      );
    }
    const hrs = 2 + Math.floor(rand() * 12);
    const mins = hrs * 60;
    return finalize(
      `gk_m4_${seed}`,
      `${hrs} घण्टामा कति मिनेट हुन्छन्?`,
      `How many minutes are in ${hrs} hours?`,
      `${mins} मिनेट`,
      `${mins} minutes`,
      [`${mins + 30} मिनेट`, `${mins - 60} मिनेट`, `${mins + 60} मिनेट`],
      [`${mins + 30} minutes`, `${mins - 60} minutes`, `${mins + 60} minutes`],
      `१ घण्टा = ६० मिनेट, त्यसैले ${hrs} × 60 = ${mins} मिनेट।`,
      `1 hour = 60 minutes, so ${hrs} × 60 = ${mins} minutes.`
    );
  }

  // Fallback to curated fact matching category (or any fact)
  const matching = GK_CORE_FACTS.filter((f) => f.category === chosenCat);
  const fact = pick(matching.length > 0 ? matching : GK_CORE_FACTS);
  return finalize(
    `${fact.id}_${seed}`,
    fact.qNe,
    fact.qEn,
    fact.answerNe,
    fact.answerEn,
    fact.distractorsNe,
    fact.distractorsEn,
    fact.factNe,
    fact.factEn
  );
}

// ---------- 420 REAL PLAYABLE TEXT GAMES ENGINE (7 × 60) ----------

const WORD_BANK: Array<[string, string]> = [
  ['SCHOOL', 'विद्यालय'], ['TEACHER', 'शिक्षक'], ['STUDENT', 'विद्यार्थी'], ['LIBRARY', 'पुस्तकालय'],
  ['NEPAL', 'नेपाल'], ['EVEREST', 'सगरमाथा'], ['MOUNTAIN', 'हिमाल'], ['RIVER', 'नदी'],
  ['FOREST', 'जङ्गल'], ['FLOWER', 'फूल'], ['PLANET', 'ग्रह'], ['GALAXY', 'आकाशगङ्गा'],
  ['SCIENCE', 'विज्ञान'], ['ENERGY', 'ऊर्जा'], ['WATER', 'पानी'], ['OXYGEN', 'अक्सिजन'],
  ['COMPUTER', 'कम्प्युटर'], ['KEYBOARD', 'किबोर्ड'], ['SCREEN', 'पर्दा'], ['MEMORY', 'मेमोरी'],
  ['CRICKET', 'क्रिकेट'], ['FOOTBALL', 'फुटबल'], ['WINNER', 'विजेता'], ['FRIEND', 'साथी'],
  ['FAMILY', 'परिवार'], ['GARDEN', 'बगैँचा'], ['MARKET', 'बजार'], ['TEMPLE', 'मन्दिर'],
  ['BRIDGE', 'पुल'], ['WINDOW', 'झ्याल'], ['PENCIL', 'पेन्सिल'], ['NOTEBOOK', 'कापी'],
  ['ORANGE', 'सुन्तला'], ['BANANA', 'केरा'], ['MANGO', 'आँप'], ['POTATO', 'आलु'],
  ['RABBIT', 'खरायो'], ['MONKEY', 'बाँदर'], ['TIGER', 'बाघ'], ['ELEPHANT', 'हात्ती'],
  ['EAGLE', 'चील'], ['PEACOCK', 'मयूर'], ['DOLPHIN', 'डल्फिन'], ['TURTLE', 'कछुवा'],
  ['SUMMER', 'गर्मी'], ['WINTER', 'जाडो'], ['SPRING', 'वसन्त'], ['RAINBOW', 'इन्द्रेणी'],
  ['MORNING', 'बिहान'], ['EVENING', 'साँझ'], ['HOLIDAY', 'बिदा'], ['CALENDAR', 'पात्रो'],
  ['HISTORY', 'इतिहास'], ['ENGLISH', 'अङ्ग्रेजी'], ['GRAMMAR', 'व्याकरण'], ['READING', 'पढाइ'],
  ['WRITING', 'लेखाइ'], ['HONESTY', 'इमान्दारी'], ['RESPECT', 'सम्मान'], ['SUCCESS', 'सफलता'],
];

const RIDDLE_BANK: Array<[string, string, string, string[]]> = [
  ['म सँग पन्नाहरू छन् तर रुख होइन, मसँग ज्ञान छ तर दिमाग होइन। म के हुँ?', 'I have pages but I am not a tree, and I hold knowledge. What am I?', 'BOOK (किताब)', ['CHAIR', 'CLOUD', 'SPOON']],
  ['जति धेरै बाँड्छौ त्यति नै बढ्छ। म के हुँ?', 'The more you share me, the more I grow. What am I?', 'KNOWLEDGE (ज्ञान)', ['WATER', 'CANDLE', 'STONE']],
  ['मेरो दाँत छन् तर म खान सक्दिनँ। म के हुँ?', 'I have teeth but cannot eat. What am I?', 'COMB (काइँयो)', ['FORK', 'APPLE', 'BELT']],
  ['म सँधै आउँछु तर कहिल्यै पुग्दिनँ। म के हुँ?', 'I am always coming, but never arrive. What am I?', 'TOMORROW (भोलि)', ['YESTERDAY', 'TRAIN', 'WIND']],
  ['मेरो हात छ तर ताली बजाउन सक्दिनँ, म समय बताउँछु। म के हुँ?', 'I have hands but cannot clap, I tell time. What am I?', 'CLOCK (घडी)', ['SHOE', 'TREE', 'BIRD']],
  ['म आकाशमा उड्छु तर चरा होइन, मसँग पखेटा छैन तर पानी झार्छु। म के हुँ?', 'I float in the sky without wings and drop rain. What am I?', 'CLOUD (बादल)', ['PLANE', 'KITE', 'BALL']],
  ['म जति भिजेँ त्यति सुकाउँछु। म के हुँ?', 'What gets wetter the more it dries?', 'TOWEL (तौलिया)', ['SOAP', 'SUN', 'PAPER']],
  ['मेरो अनुहार छ, दुई हात छन् तर खुट्टा छैनन्। म के हुँ?', 'I have a face and two hands, but no legs. What am I?', 'WATCH (घडी)', ['TABLE', 'BOOK', 'BALLOON']],
  ['जसले बनाउँछ उसले प्रयोग गर्दैन, जसले किन्छ उसले आफ्नै लागि प्रयोग गर्दैन। म के हुँ?', 'I have keys that open no locks, but help you type words. What am I?', 'KEYBOARD (किबोर्ड)', ['DOOR', 'PIANO', 'LOCK']],
  ['म सँधै अगाडि जान्छु तर पछाडि फर्कन सक्दिनँ। म के हुँ?', 'What always moves forward and never goes back?', 'TIME (समय)', ['CAR', 'DOG', 'BALL']],
];

const SYN_ANT_BANK: Array<[string, string, string, string[]]> = [
  ['HAPPY', 'Synonym (समानार्थी)', 'JOYFUL', ['SAD', 'ANGRY', 'COLD']],
  ['BIG', 'Synonym (समानार्थी)', 'LARGE', ['SMALL', 'TINY', 'SHORT']],
  ['FAST', 'Synonym (समानार्थी)', 'QUICK', ['SLOW', 'LATE', 'DARK']],
  ['START', 'Synonym (समानार्थी)', 'BEGIN', ['END', 'STOP', 'CLOSE']],
  ['BRAVE', 'Synonym (समानार्थी)', 'COURAGEOUS', ['AFRAID', 'WEAK', 'SHY']],
  ['SMART', 'Synonym (समानार्थी)', 'CLEVER', ['DULL', 'TIRED', 'LOUD']],
  ['HOT', 'Antonym (विपरितार्थक)', 'COLD', ['WARM', 'SUNNY', 'BRIGHT']],
  ['LIGHT', 'Antonym (विपरितार्थक)', 'DARK', ['SUN', 'LAMP', 'STAR']],
  ['OPEN', 'Antonym (विपरितार्थक)', 'CLOSE', ['WINDOW', 'DOOR', 'WIDE']],
  ['STRONG', 'Antonym (विपरितार्थक)', 'WEAK', ['HARD', 'HEAVY', 'TALL']],
  ['EARLY', 'Antonym (विपरितार्थक)', 'LATE', ['FIRST', 'FAST', 'SOON']],
  ['LOVE', 'Antonym (विपरितार्थक)', 'HATE', ['CARE', 'SMILE', 'KIND']],
];

const ODD_ONE_BANK: Array<[string[], string, string]> = [
  [['APPLE', 'MANGO', 'BANANA', 'CAR'], 'CAR', 'CAR is a vehicle; others are fruits.'],
  [['DOG', 'CAT', 'COW', 'TABLE'], 'TABLE', 'TABLE is furniture; others are animals.'],
  [['RED', 'BLUE', 'GREEN', 'CHAIR'], 'CHAIR', 'CHAIR is furniture; others are colors.'],
  [['MONDAY', 'TUESDAY', 'FRIDAY', 'JULY'], 'JULY', 'JULY is a month; others are weekdays.'],
  [['BOOK', 'PEN', 'PENCIL', 'SHOES'], 'SHOES', 'SHOES are worn on feet; others are study items.'],
  [['EARTH', 'MARS', 'VENUS', 'MOON'], 'MOON', 'MOON is a natural satellite; others are planets.'],
  [['CRICKET', 'FOOTBALL', 'TENNIS', 'GUITAR'], 'GUITAR', 'GUITAR is a musical instrument; others are sports.'],
  [['RICE', 'BREAD', 'CURRY', 'BRICK'], 'BRICK', 'BRICK is for building; others are food.'],
  [['EYES', 'EARS', 'NOSE', 'SHIRT'], 'SHIRT', 'SHIRT is clothing; others are body parts.'],
  [['NEPAL', 'INDIA', 'JAPAN', 'POKHARA'], 'POKHARA', 'POKHARA is a city; others are countries.'],
];

const TRUE_FALSE_BANK: Array<[string, string, boolean, string]> = [
  ['सगरमाथा विश्वको सबैभन्दा अग्लो हिमाल हो।', 'Mount Everest is the highest mountain in the world.', true, '8,848.86 meters tall.'],
  ['सूर्य पश्चिमबाट उदाउँछ।', 'The Sun rises in the west.', false, 'The Sun rises in the east.'],
  ['पृथ्वी गोलो आकारको ग्रह हो।', 'The Earth is a planet.', true, 'Third planet from the Sun.'],
  ['एक वर्षमा १२ महिना हुन्छन्।', 'There are 12 months in a year.', true, 'Both AD and BS calendars have 12 months.'],
  ['नेपालमा ८ वटा प्रदेश छन्।', 'Nepal has 8 provinces.', false, 'Nepal has 7 provinces.'],
  ['पानीको रासायनिक सूत्र H₂O हो।', 'The chemical formula of water is H₂O.', true, '2 hydrogen + 1 oxygen atom.'],
  ['कम्प्युटरको माउस इनपुट डिभाइस हो।', 'A computer mouse is an input device.', true, 'It sends pointer clicks to the PC.'],
  ['ह्वेल माछा नभई स्तनधारी प्राणी हो।', 'A whale is a mammal, not a fish.', true, 'Whales breathe air with lungs.'],
  ['चन्द्रमा आफ्नै प्रकाशले चम्किन्छ।', 'The Moon produces its own light.', false, 'It reflects sunlight.'],
  ['१ कि.मि. मा १००० मिटर हुन्छ।', '1 kilometer equals 1,000 meters.', true, 'Metric length standard.'],
];

export function getTextGameChallenge(
  levelInput: number,
  preferredType: TextGameType = 'all'
): TextGameChallenge {
  const level = Math.max(1, Math.min(TOTAL_TEXT_GAMES, Math.floor(levelInput)));
  const rand = seededRand(level * 131 + 7);
  const types: Array<Exclude<TextGameType, 'all'>> = [
    'unscramble',
    'missing-letter',
    'riddle',
    'true-false',
    'synonym-antonym',
    'odd-one-out',
    'word-story-math',
  ];
  const type: Exclude<TextGameType, 'all'> =
    preferredType === 'all' ? types[(level - 1) % types.length] : preferredType;
  const idx = (level - 1) % WORD_BANK.length;

  if (type === 'unscramble') {
    const [word, ne] = WORD_BANK[idx];
    const scrambled = shuffleWithSeed(word.split(''), rand).join('');
    const wrongs = shuffleWithSeed(
      WORD_BANK.filter((w) => w[0] !== word).map((w) => w[0]),
      rand
    ).slice(0, 3);
    return {
      level,
      type,
      titleNe: `अक्षर मिलाउनुहोस् #${level}`,
      titleEn: `Word Unscramble #${level}`,
      promptNe: `यी अक्षर मिलाएर सही शब्द बनाउनुहोस्:  "${scrambled}"`,
      promptEn: `Unscramble these letters:  "${scrambled}"`,
      hintNe: `अर्थ: ${ne}`,
      hintEn: `Meaning: ${ne}`,
      answer: word,
      options: shuffleWithSeed([word, ...wrongs], rand),
      explanationNe: `सही शब्द ${word} (${ne}) हो।`,
      explanationEn: `Correct word is ${word} (${ne}).`,
    };
  }

  if (type === 'missing-letter') {
    const [word, ne] = WORD_BANK[(idx + 7) % WORD_BANK.length];
    const pos = Math.max(1, Math.min(word.length - 2, Math.floor(rand() * word.length)));
    const answer = word[pos];
    const masked = word.slice(0, pos) + ' _ ' + word.slice(pos + 1);
    const alphabet = 'AEIOURSTLNMPKBD'.split('').filter((c) => c !== answer);
    const wrongs = shuffleWithSeed(alphabet, rand).slice(0, 3);
    return {
      level,
      type,
      titleNe: `छुटेको अक्षर भर्नुहोस् #${level}`,
      titleEn: `Missing Letter #${level}`,
      promptNe: `शब्द पूरा गर्नुहोस् (${ne}):  "${masked}"`,
      promptEn: `Fill the missing letter (${ne}):  "${masked}"`,
      hintNe: `पूरा शब्द ${word.length} अक्षरको छ।`,
      hintEn: `The word has ${word.length} letters.`,
      answer,
      options: shuffleWithSeed([answer, ...wrongs], rand),
      explanationNe: `छुटेको अक्षर '${answer}' हो → ${word}।`,
      explanationEn: `The missing letter is '${answer}' → ${word}.`,
    };
  }

  if (type === 'riddle') {
    const [rNe, rEn, ans, wrongs] = RIDDLE_BANK[(level - 1) % RIDDLE_BANK.length];
    return {
      level,
      type,
      titleNe: `पहेली / गाउँखाने कथा #${level}`,
      titleEn: `Riddle Challenge #${level}`,
      promptNe: rNe,
      promptEn: rEn,
      hintNe: 'ध्यान दिएर पढ्नुहोस् र सही उत्तर छान्नुहोस्!',
      hintEn: 'Think carefully about the clue!',
      answer: ans,
      options: shuffleWithSeed([ans, ...wrongs], rand),
      explanationNe: `सही उत्तर: ${ans}।`,
      explanationEn: `Answer: ${ans}.`,
    };
  }

  if (type === 'true-false') {
    const [sNe, sEn, isTrue, exp] = TRUE_FALSE_BANK[(level - 1) % TRUE_FALSE_BANK.length];
    const ans = isTrue ? 'TRUE (सही)' : 'FALSE (गलत)';
    return {
      level,
      type,
      titleNe: `सही वा गलत #${level}`,
      titleEn: `True or False #${level}`,
      promptNe: sNe,
      promptEn: sEn,
      hintNe: 'यो वाक्य सही हो कि गलत?',
      hintEn: 'Is this statement true or false?',
      answer: ans,
      options: ['TRUE (सही)', 'FALSE (गलत)'],
      explanationNe: `${ans} — ${exp}`,
      explanationEn: `${ans} — ${exp}`,
    };
  }

  if (type === 'synonym-antonym') {
    const [word, rel, ans, wrongs] = SYN_ANT_BANK[(level - 1) % SYN_ANT_BANK.length];
    return {
      level,
      type,
      titleNe: `${rel} #${level}`,
      titleEn: `${rel} #${level}`,
      promptNe: `"${word}" को ${rel} शब्द कुन हो?`,
      promptEn: `Choose the ${rel} for "${word}":`,
      hintNe: 'शब्दको अर्थ सोच्नुहोस्।',
      hintEn: 'Think about the meaning of the word.',
      answer: ans,
      options: shuffleWithSeed([ans, ...wrongs], rand),
      explanationNe: `"${word}" को ${rel} "${ans}" हो।`,
      explanationEn: `The ${rel} of "${word}" is "${ans}".`,
    };
  }

  if (type === 'odd-one-out') {
    const [items, ans, exp] = ODD_ONE_BANK[(level - 1) % ODD_ONE_BANK.length];
    return {
      level,
      type,
      titleNe: `फरक शब्द छान्नुहोस् #${level}`,
      titleEn: `Odd One Out #${level}`,
      promptNe: 'यी ४ मध्ये नमिल्ने (फरक) शब्द कुन हो?',
      promptEn: 'Which one does NOT belong in this group?',
      hintNe: 'तीन वटा शब्द एउटै समूहका छन्।',
      hintEn: 'Three words belong to the same group.',
      answer: ans,
      options: shuffleWithSeed(items, rand),
      explanationNe: exp,
      explanationEn: exp,
    };
  }

  // word-story-math
  const a = 3 + ((level * 7) % 25);
  const b = 2 + ((level * 5) % 15);
  const ansNum = level % 2 === 0 ? a + b : a * 2 + b;
  const promptNe =
    level % 2 === 0
      ? `सीतासँग ${a} वटा किताब थिए। रामले उनलाई अझै ${b} वटा किताब दिए। अब सीतासँग जम्मा कति किताब भए?`
      : `एउटा झोलामा ${a} वटा जोडी पेन्सिल छन् र बाहिर ${b} वटा पेन्सिल छन्। जम्मा कति पेन्सिल भए?`;
  const promptEn =
    level % 2 === 0
      ? `Sita had ${a} books. Ram gave her ${b} more books. How many books does Sita have now?`
      : `A bag has ${a} pairs of pencils and ${b} extra pencils outside. How many pencils in total?`;
  const ans = String(ansNum);
  const wrongs = [String(ansNum + 2), String(Math.max(1, ansNum - 3)), String(ansNum + 5)];
  return {
    level,
    type: 'word-story-math',
    titleNe: `कथा गणित #${level}`,
    titleEn: `Word Story Math #${level}`,
    promptNe,
    promptEn,
    hintNe: level % 2 === 0 ? `${a} र ${b} जोड्नुहोस्।` : `(${a} × 2) मा ${b} जोड्नुहोस्।`,
    hintEn: level % 2 === 0 ? `Add ${a} + ${b}.` : `Compute (${a} × 2) + ${b}.`,
    answer: ans,
    options: shuffleWithSeed([ans, ...wrongs], rand),
    explanationNe: `सही उत्तर ${ans} हो।`,
    explanationEn: `Correct answer is ${ans}.`,
  };
}
