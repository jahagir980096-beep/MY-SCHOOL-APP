import type { CdcBundledBook, CdcBundledChapter } from './cdcTextbookTypes';
import { NEPAL_CDC_GRADE1_CHAPTERS } from './nepalCdcGrade1Data';
import { APP_IMAGES } from './subjectIcons';
import type { CdcStickerId } from '../components/CdcStickerSvg';

function pickGrade1Stickers(subjectId: string, chapterNum: number): Array<{ stickerId: CdcStickerId; label: string; sublabel: string }> {
  if (subjectId === 'nepali') {
    if (chapterNum === 1) {
      return [
        { stickerId: 'varnamala_lotus', label: 'वर्णमाला (क–ज्ञ)', sublabel: 'स्वर र व्यञ्जन अक्षर' },
        { stickerId: 'flag_heritage', label: 'झ बाट झण्डा', sublabel: 'नेपालको राष्ट्रिय झण्डा' },
      ];
    }
    if (chapterNum === 2) {
      return [
        { stickerId: 'sun_hill_nepal', label: 'डाँडामाथि सूर्य', sublabel: 'उज्यालो र ऊर्जा' },
        { stickerId: 'matra_book_pen', label: 'ऊ वर्ण लेखन', sublabel: 'ऊष्मा र ऊर्जा शब्द' },
      ];
    }
    if (chapterNum === 3) {
      return [
        { stickerId: 'matra_book_pen', label: 'मात्रा अभ्यास', sublabel: 'कापी · किताब · केरा' },
        { stickerId: 'story_library', label: 'सरल वाक्य', sublabel: 'पढ्ने र लेख्ने अभ्यास' },
      ];
    }
    return [
      { stickerId: 'rhyme_kukhuri', label: 'कुखुरी काँ', sublabel: 'नेपाली बालगीत' },
      { stickerId: 'sun_hill_nepal', label: 'हाम्रो विद्यालय', sublabel: 'चित्र वर्णन' },
    ];
  }
  if (subjectId === 'english') {
    if (chapterNum === 1) {
      return [
        { stickerId: 'greetings_namaste', label: 'Good Morning', sublabel: 'Polite Greetings' },
        { stickerId: 'story_library', label: 'My Classroom', sublabel: 'Open your book' },
      ];
    }
    return [
      { stickerId: 'alphabet_apple', label: 'Aa – Zz Chart', sublabel: 'Apple · Ball · Cat' },
      { stickerId: 'grammar_parts', label: 'Phonics Sounds', sublabel: 'Short Words' },
    ];
  }
  if (subjectId === 'math') {
    if (chapterNum <= 2) {
      return [
        { stickerId: 'counting_abacus', label: 'गन्ती र जोड (+)', sublabel: 'Abacus Counting' },
        { stickerId: 'nepal_coins', label: 'नेपाली रूपैयाँ', sublabel: 'रू १, रू ५, रू १०' },
      ];
    }
    return [
      { stickerId: 'shapes_geometry', label: 'आकारहरू', sublabel: 'त्रिकोण · गोलो · वर्ग' },
      { stickerId: 'clock_time', label: 'समय र घडी', sublabel: 'बिहान र दिउँसो' },
    ];
  }
  return [
    { stickerId: 'family_home', label: 'मेरो घर र परिवार', sublabel: 'आमाबाबु र दाजुदिदी' },
    { stickerId: 'hygiene_handwash', label: 'सफा र स्वस्थ बानी', sublabel: 'हात धुने र सरसफाइ' },
  ];
}

function buildGrade1Chapters(subjectId: 'nepali' | 'english' | 'math' | 'serofero'): CdcBundledChapter[] {
  return NEPAL_CDC_GRADE1_CHAPTERS.filter((ch) => ch.subjectId === subjectId).map((ch) => ({
    id: ch.id,
    number: ch.chapterNumber,
    unitLabel: `पाठ ${ch.chapterNumber}`,
    pageRange: ch.pageRange,
    titleNe: ch.titleNe,
    titleEn: ch.titleEn,
    stickers: pickGrade1Stickers(subjectId, ch.chapterNumber),
    imageUrl: ch.imageUrl,
    imageCaption: ch.imageCaptionNe,
    bodyNe: [ch.lessonTextNe, ch.explanationNe].filter(Boolean).join('\n\n'),
    bodyEn: [ch.lessonTextEn, ch.explanationEn].filter(Boolean).join('\n\n'),
    keyPoints: ch.keyWords.map((k) => ({
      term: k.word,
      meaning: `${k.meaningNe}${k.meaningEn ? ` (${k.meaningEn})` : ''}`,
    })),
    exampleBox: ch.revisionPointsNe.length
      ? {
          title: 'मुख्य सिकाइ बुँदा (Key Points)',
          content: ch.revisionPointsNe.map((r) => `• ${r}`).join('\n'),
        }
      : undefined,
    quiz: ch.quizQuestions.map((q) => ({
      id: q.id,
      question: q.questionNe,
      options: q.options,
      correctIndex: q.correctIndex,
      explanation: q.explanationNe,
    })),
  }));
}

export const CDC_PRIMARY_BUNDLED_BOOKS: CdcBundledBook[] = [
  // ======================== कक्षा १ (Grade 1) ========================
  {
    id: 'cdc_g1_nepali',
    gradeNumber: 1,
    classLabelNe: 'कक्षा १',
    subjectName: 'Nepali',
    titleNe: 'मेरो नेपाली - कक्षा १',
    titleEn: 'Mero Nepali - Class 1',
    language: 'ne',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'varnamala_lotus',
    coverImageUrl: APP_IMAGES.nepaliBookCover,
    chapters: buildGrade1Chapters('nepali'),
  },
  {
    id: 'cdc_g1_english',
    gradeNumber: 1,
    classLabelNe: 'कक्षा १',
    subjectName: 'English',
    titleNe: 'My English - कक्षा १',
    titleEn: 'My English - Class 1',
    language: 'en',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'alphabet_apple',
    coverImageUrl: APP_IMAGES.englishBookCover,
    chapters: buildGrade1Chapters('english'),
  },
  {
    id: 'cdc_g1_math',
    gradeNumber: 1,
    classLabelNe: 'कक्षा १',
    subjectName: 'Mathematics',
    titleNe: 'My Mathematics - कक्षा १',
    titleEn: 'My Mathematics - Class 1',
    language: 'en',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'counting_abacus',
    coverImageUrl: APP_IMAGES.mathTablesCover,
    chapters: buildGrade1Chapters('math'),
  },
  {
    id: 'cdc_g1_serofero',
    gradeNumber: 1,
    classLabelNe: 'कक्षा १',
    subjectName: 'Hamro Serofero',
    titleNe: 'हाम्रो सेरोफेरो - कक्षा १',
    titleEn: 'Hamro Serofero - Class 1',
    language: 'ne',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'family_home',
    coverImageUrl: APP_IMAGES.nepalSeroferoCover,
    chapters: buildGrade1Chapters('serofero'),
  },

  // ======================== कक्षा २ (Grade 2) ========================
  {
    id: 'cdc_g2_nepali',
    gradeNumber: 2,
    classLabelNe: 'कक्षा २',
    subjectName: 'Nepali',
    titleNe: 'मेरो नेपाली - कक्षा २',
    titleEn: 'Mero Nepali - Class 2',
    language: 'ne',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'matra_book_pen',
    coverImageUrl: APP_IMAGES.nepaliBookCover,
    chapters: [
      {
        id: 'g2_ne_1',
        number: 1,
        unitLabel: 'पाठ १',
        pageRange: 'पृ. १–१२',
        titleNe: 'हाम्रो प्यारो विद्यालय र साथीभाइ',
        titleEn: 'Our Lovely School & Friends',
        stickers: [
          { stickerId: 'sun_hill_nepal', label: 'सुन्दर विद्यालय', sublabel: 'हिमालमुनिको पाठशाला' },
          { stickerId: 'story_library', label: 'साथीसँग पढाइ', sublabel: 'मिलेर काम गर्ने बानी' },
        ],
        bodyNe:
          'हाम्रो विद्यालय गाउँको बीचमा सफा र हरियो चौरको छेउमा छ। बिहान १० बजे घण्टी बजेपछि हामी सबै लाइन लागेर राष्ट्रिय गान गाउँछौँ।\n\nकक्षा २ मा हामी संयुक्त अक्षर (जस्तै: क्+ष=क्ष, त्+र=त्र, ज्+ञ=ज्ञ, स्कुल, विद्यालय) शुद्धसँग पढ्न र लेख्न सिक्छौँ। साथीलाई माया र गुरुलाई आदर गर्नुपर्छ।',
        bodyEn:
          'Our school stands cleanly by the green field. At 10 AM, students gather for the assembly and sing the national song before learning Nepali compound letters and reading stories together.',
        keyPoints: [
          { term: 'संयुक्त अक्षर', meaning: 'दुई अक्षर मिलेर बनेको रूप (जस्तै: स्कु+ल = स्कुल)' },
          { term: 'राष्ट्रिय गान', meaning: 'देशको सम्मानमा गाइने गीत' },
          { term: 'अनुशासन', meaning: 'नियम र समयको पालना गर्नु' },
        ],
        exampleBox: {
          title: 'शब्द अभ्यास (Word Practice)',
          content: 'वि + द्या + ल + य = विद्यालय\nप्र + शा + न्त = प्रशान्त\nमि + त् + र = मित्र',
        },
        quiz: [
          {
            id: 'g2_ne_1_q1',
            question: 'विद्यालयमा घण्टी बजेपछि विद्यार्थीहरू के गर्छन्?',
            options: ['लाइन लागेर राष्ट्रिय गान गाउँछन्', 'घर फर्कन्छन्', 'सुत्छन्'],
            correctIndex: 0,
            explanation: 'सबै विद्यार्थी लाइन लागेर प्रार्थना र राष्ट्रिय गान गाउँछन्।',
          },
        ],
      },
      {
        id: 'g2_ne_2',
        number: 2,
        unitLabel: 'पाठ २',
        pageRange: 'पृ. १३–२४',
        titleNe: 'ऋतु र प्रकृतिको कविता (वसन्त र वर्षा)',
        titleEn: 'Seasons & Nature Poem',
        stickers: [
          { stickerId: 'plant_leaf_sun', label: 'हरियो वन', sublabel: 'फूल र पातको बगैँचा' },
          { stickerId: 'water_cycle', label: 'वर्षाको पानी', sublabel: 'बोटबिरुवा र खोला' },
        ],
        bodyNe:
          'आयो वसन्त पलाए मुना,\nसुमधुर गीत गाए चरा र पुतली।\nअसारमा पर्यो झमझम पानी,\nरोपाइँमा रमाए किसान दाइ अनि नानी।\n\nप्रकृतिले हामीलाई स्वच्छ हावा, फलफूल र अन्न दिन्छ। त्यसैले बिरुवा रोप्ने र पानी जोगाउने बानी बसाल्नुपर्छ।',
        keyPoints: [
          { term: 'वसन्त ऋतु', meaning: 'नयाँ पात र फूल फक्रने सुन्दर समय' },
          { term: 'रोपाइँ', meaning: 'खेतमा धान रोप्ने रमाइलो काम' },
        ],
        quiz: [
          {
            id: 'g2_ne_2_q1',
            question: 'नयाँ मुना र फूल कुन ऋतुमा पलाउँछन्?',
            options: ['वसन्त ऋतु', 'शिशिर ऋतु', 'हिउँद'],
            correctIndex: 0,
            explanation: 'वसन्त ऋतुमा रूखमा नयाँ मुना र फूल फक्रन्छन्।',
          },
        ],
      },
      {
        id: 'g2_ne_3',
        number: 3,
        unitLabel: 'पाठ ३',
        pageRange: 'पृ. २५–३८',
        titleNe: 'कथा: इमान्दार काठदाउरे र बन्चरो',
        titleEn: 'Story: The Honest Woodcutter',
        stickers: [
          { stickerId: 'rhyme_kukhuri', label: 'कथा र नैतिक शिक्षा', sublabel: 'सत्य बोल्ने बानी' },
          { stickerId: 'matra_book_pen', label: 'नेपाली व्याकरण', sublabel: 'नाम र सर्वनाम' },
        ],
        bodyNe:
          'एक जना गरिब तर इमान्दार दाउरे खोलाको छेउमा दाउरा काट्दै थिए। अचानक उनको फलामको बन्चरो गहिरो पानीमा खस्यो।\n\nखोलाको देवदूतले सुन र चाँदीको बन्चरो देखाउँदा पनि उनले "यो मेरो होइन, मेरो त फलामको हो" भने। उनको सत्य बोलीबाट खुसी भएर देवदूतले तीनै वटा बन्चरो उपहार दिए।',
        keyPoints: [
          { term: 'इमान्दार', meaning: 'सत्य बोल्ने र लोभ नगर्ने व्यक्ति' },
          { term: 'नैतिक शिक्षा', meaning: 'सधैँ सत्य बोल्दा सबैको विश्वास र फल पाइन्छ।' },
        ],
        quiz: [
          {
            id: 'g2_ne_3_q1',
            question: 'दाउरेको बन्चरो केबाट बनेको थियो?',
            options: ['फलाम', 'सुन', 'चाँदी'],
            correctIndex: 0,
            explanation: 'दाउरेसँग फलामको साधारण बन्चरो मात्र थियो।',
          },
        ],
      },
    ],
  },
  {
    id: 'cdc_g2_english',
    gradeNumber: 2,
    classLabelNe: 'कक्षा २',
    subjectName: 'English',
    titleNe: 'My English - कक्षा २',
    titleEn: 'My English - Class 2',
    language: 'en',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'greetings_namaste',
    coverImageUrl: APP_IMAGES.englishBookCover,
    chapters: [
      {
        id: 'g2_en_1',
        number: 1,
        unitLabel: 'Unit 1',
        pageRange: 'Pages 1–16',
        titleNe: 'मेरो दैनिक कार्य र समय (Daily Routines)',
        titleEn: 'Me, My Family & Daily Routine',
        stickers: [
          { stickerId: 'clock_time', label: 'Daily Schedule', sublabel: 'Wake up · Study · Play' },
          { stickerId: 'greetings_namaste', label: 'Polite Words', sublabel: 'Please & Thank you' },
        ],
        bodyNe:
          'I wake up at 6 o’clock in the morning. I brush my teeth and wash my face. At 9:30, I eat dal-bhat with my family and walk to school.\n\nUse simple present sentences: "I read a book." "She goes to school." "We help our parents."',
        bodyEn:
          'Practice describing daily habits in clear English sentences with time expressions such as in the morning, at noon, and in the evening.',
        keyPoints: [
          { term: 'Wake up', meaning: 'बिहान निद्राबाट उठ्नु' },
          { term: 'Brush teeth', meaning: 'दाँत माझ्नु' },
          { term: 'Respect elders', meaning: 'ठूलाबडालाई आदर गर्नु' },
        ],
        exampleBox: {
          title: 'Sentence Pattern',
          content: 'I + Action Word: I read. / I write. / I help.\nHe/She + Action+s: He reads. / She writes.',
        },
        quiz: [
          {
            id: 'g2_en_1_q1',
            question: 'Which sentence is grammatically correct?',
            options: ['She goes to school.', 'She go to school.', 'She going school.'],
            correctIndex: 0,
            explanation: 'With "He" or "She", we add -es/-s to the verb: goes.',
          },
        ],
      },
      {
        id: 'g2_en_2',
        number: 2,
        unitLabel: 'Unit 2',
        pageRange: 'Pages 17–32',
        titleNe: 'रङ, जनावर र आकार वर्णन (Describing Words)',
        titleEn: 'Colors, Animals & Adjectives',
        stickers: [
          { stickerId: 'alphabet_apple', label: 'Red Apple', sublabel: 'Color + Noun' },
          { stickerId: 'grammar_parts', label: 'Adjectives', sublabel: 'Big · Small · Tall' },
        ],
        bodyNe:
          'Words that describe color, size, or shape are describing words (Adjectives).\n\nExamples: "A green parrot sits on a tall tree." "The red bus stops near our small house."',
        keyPoints: [
          { term: 'Tall / Short', meaning: 'अग्लो / होचो' },
          { term: 'Big / Small', meaning: 'ठूलो / सानो' },
          { term: 'Clean / Neat', meaning: 'सफा / चिटिक्क परेको' },
        ],
        quiz: [
          {
            id: 'g2_en_2_q1',
            question: 'Find the describing word in: "A green leaf"',
            options: ['green', 'leaf', 'A'],
            correctIndex: 0,
            explanation: '"green" describes the color of the leaf.',
          },
        ],
      },
      {
        id: 'g2_en_3',
        number: 3,
        unitLabel: 'Unit 3',
        pageRange: 'Pages 33–48',
        titleNe: 'प्रश्न सोध्ने र उत्तर दिने अभ्यास (Wh-Questions)',
        titleEn: 'Asking Questions: Who, What, Where',
        stickers: [
          { stickerId: 'story_library', label: 'Reading Box', sublabel: 'Short Dialogues' },
          { stickerId: 'family_home', label: 'At Home', sublabel: 'Where is the book?' },
        ],
        bodyNe:
          '• Who is your best friend? -> Sita is my best friend.\n• What is on the table? -> There is a notebook on the table.\n• Where do birds live? -> Birds live in nests.',
        keyPoints: [
          { term: 'Who', meaning: 'को (मानिस सोध्न)' },
          { term: 'What', meaning: 'के (वस्तु सोध्न)' },
          { term: 'Where', meaning: 'कहाँ (ठाउँ सोध्न)' },
        ],
        quiz: [
          {
            id: 'g2_en_3_q1',
            question: '___ do you live? (Asking about place)',
            options: ['Where', 'Who', 'When'],
            correctIndex: 0,
            explanation: 'We use "Where" to ask about a place.',
          },
        ],
      },
    ],
  },
  {
    id: 'cdc_g2_math',
    gradeNumber: 2,
    classLabelNe: 'कक्षा २',
    subjectName: 'Mathematics',
    titleNe: 'मेरो गणित - कक्षा २',
    titleEn: 'Mero Ganit (Mathematics) - Class 2',
    language: 'ne',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'counting_abacus',
    coverImageUrl: APP_IMAGES.mathTablesCover,
    chapters: [
      {
        id: 'g2_ma_1',
        number: 1,
        unitLabel: 'एकाइ १',
        pageRange: 'पृ. १–२०',
        titleNe: '३ अङ्कका सङ्ख्या र स्थानीय मान (१००–९९९)',
        titleEn: '3-Digit Numbers & Place Value',
        stickers: [
          { stickerId: 'counting_abacus', label: 'स्थानीय मान', sublabel: 'सय · दस · एक' },
          { stickerId: 'nepal_coins', label: 'नोट गन्ती', sublabel: 'रू १०० को गन्ती' },
        ],
        bodyNe:
          '१० वटा दस मिल्यो भने १ सय (१००) बन्छ। तीन अङ्कको सङ्ख्यामा दायाँबाट क्रमशः एक (Ones), दस (Tens) र सय (Hundreds) स्थान हुन्छ।\n\nजस्तै: ३४५ = ३ सय + ४ दस + ५ एक = तीन सय पैंतालीस।',
        keyPoints: [
          { term: 'सयको स्थान (Hundreds)', meaning: '३४५ मा ३ को मान ३०० हुन्छ' },
          { term: 'दसको स्थान (Tens)', meaning: '३४५ मा ४ को मान ४० हुन्छ' },
          { term: 'ठूलो/सानो चिन्ह', meaning: '४५० > ३९० (४५० ठूलो हो)' },
        ],
        exampleBox: {
          title: 'विस्तारित रूप (Expanded Form)',
          content: '५८२ = ५०० + ८० + २\n७०९ = ७०० + ० + ९',
        },
        quiz: [
          {
            id: 'g2_ma_1_q1',
            question: '६३८ मा ३ को स्थानीय मान कति हो?',
            options: ['३०', '३००', '३'],
            correctIndex: 0,
            explanation: '३ दस स्थानमा भएकाले यसको मान ३० हुन्छ।',
          },
        ],
      },
      {
        id: 'g2_ma_2',
        number: 2,
        unitLabel: 'एकाइ २',
        pageRange: 'पृ. २१–४२',
        titleNe: 'हासिल सहितको जोड, घटाउ र गुणन तालिका (२–१०)',
        titleEn: 'Addition with Carry, Subtraction & Times Tables',
        stickers: [
          { stickerId: 'fractions_pie', label: 'समान भाग', sublabel: 'गुणन र भाग' },
          { stickerId: 'counting_abacus', label: 'जोड र घटाउ', sublabel: 'दैनिक हिसाब' },
        ],
        bodyNe:
          'एक स्थानको जोड १० वा सोभन्दा बढी भएमा १ दस अर्को स्थानमा हासिल (Carry over) पठाइन्छ।\n\nगुणन (Multiplication) भनेको एउटै सङ्ख्या पटक–पटक जोड्नु हो: ४ + ४ + ४ = ३ × ४ = १२।',
        exampleBox: {
          title: 'उदाहरण (Solved Example)',
          content: '  ४७\n+ ३८\n-----\n  ८५  (७+८=१५ को ५, हासिल १; ४+३+१=८)',
        },
        keyPoints: [
          { term: 'हासिल (Carry)', meaning: '१० भएपछि दस स्थानमा १ थप्नु' },
          { term: 'गुणन तालिका', meaning: '२ देखि १० सम्मको पहाडा (Multiplication Tables)' },
        ],
        quiz: [
          {
            id: 'g2_ma_2_q1',
            question: '६ × ४ कति हुन्छ?',
            options: ['२४', '२०', '१०'],
            correctIndex: 0,
            explanation: '६ लाई ४ पटक जोड्दा (६+६+६+६) २४ हुन्छ।',
          },
        ],
      },
      {
        id: 'g2_ma_3',
        number: 3,
        unitLabel: 'एकाइ ३',
        pageRange: 'पृ. ४३–६०',
        titleNe: 'ज्यामितीय आकार, घडी र नेपाली रूपैयाँ (रू)',
        titleEn: 'Shapes, Time on Clock & Nepali Rupees',
        stickers: [
          { stickerId: 'clock_time', label: 'घडी पढाइ', sublabel: 'बजे र मिनेट' },
          { stickerId: 'shapes_geometry', label: 'आकार पहिचान', sublabel: 'त्रिभुज · वृत्त · वर्ग' },
        ],
        bodyNe:
          'घडीमा सानो सुईले घण्टा र ठूलो सुईले मिनेट देखाउँछ। १ घण्टा = ६० मिनेट र १ दिन = २४ घण्टा हुन्छ।\n\nनेपाली रूपैयाँ (रू) मा नोट र सिक्का हुन्छन्: रू १, रू २, रू ५, रू १०, रू २०, रू ५०, रू १००।',
        keyPoints: [
          { term: '१ दिन', meaning: '२४ घण्टा' },
          { term: '१ घण्टा', meaning: '६० मिनेट' },
          { term: 'नेपाली मुद्रा', meaning: 'रूपैयाँ (रू) र पैसा (१०० पैसा = १ रूपैयाँ)' },
        ],
        quiz: [
          {
            id: 'g2_ma_3_q1',
            question: 'रू ५० को नोटमा रू २० थप्दा जम्मा कति रूपैयाँ हुन्छ?',
            options: ['रू ७०', 'रू ६०', 'रू ३०'],
            correctIndex: 0,
            explanation: '५० + २० = रू ७०।',
          },
        ],
      },
    ],
  },
  {
    id: 'cdc_g2_serofero',
    gradeNumber: 2,
    classLabelNe: 'कक्षा २',
    subjectName: 'Hamro Serofero',
    titleNe: 'हाम्रो सेरोफेरो - कक्षा २',
    titleEn: 'Hamro Serofero - Class 2',
    language: 'ne',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'hygiene_handwash',
    coverImageUrl: APP_IMAGES.nepalSeroferoCover,
    chapters: [
      {
        id: 'g2_sf_1',
        number: 1,
        unitLabel: 'विषयक्षेत्र १',
        pageRange: 'पृ. १–१८',
        titleNe: 'व्यक्तिगत सरसफाइ, पोसिलो खाना र सुरक्षा',
        titleEn: 'Hygiene, Healthy Food & Safety',
        stickers: [
          { stickerId: 'hygiene_handwash', label: 'साबुन पानीले हात धुने', sublabel: 'कीटाणुबाट सुरक्षा' },
          { stickerId: 'human_body_heart', label: 'बलियो शरीर', sublabel: 'सागसब्जी र फलफूल' },
        ],
        bodyNe:
          'खाना खानुअघि र शौचालय प्रयोग गरेपछि साबुन पानीले मिचीमिची हात धुनुपर्छ। हरियो सागसब्जी, दाल, भात, दूध र ताजा फलफूल खाँदा शरीर बलियो हुन्छ।\n\nबाटो काट्दा जेब्रा क्रसिङ (Zebra Crossing) प्रयोग गर्नुपर्छ र आगो वा धारिलो वस्तुसँग खेल्नुहुँदैन।',
        keyPoints: [
          { term: 'स्वच्छ पानी', meaning: 'उमालेको वा फिल्टर गरेको पानी पिउनुपर्छ' },
          { term: 'सडक सुरक्षा', meaning: 'सधैँ बायाँ छेउबाट हिँड्ने र जेब्रा क्रसिङबाट बाटो काट्ने' },
        ],
        quiz: [
          {
            id: 'g2_sf_1_q1',
            question: 'सडक पार गर्दा कहाँबाट हिँड्नुपर्छ?',
            options: ['जेब्रा क्रसिङबाट', 'सडकको बीचबाट दौडेर', 'आँखा चिम्लेर'],
            correctIndex: 0,
            explanation: 'जेब्रा क्रसिङ पैदल यात्रुले सुरक्षित बाटो काट्ने ठाउँ हो।',
          },
        ],
      },
      {
        id: 'g2_sf_2',
        number: 2,
        unitLabel: 'विषयक्षेत्र २',
        pageRange: 'पृ. १९–३८',
        titleNe: 'बोटबिरुवा, जनावर र हाम्रो समुदायका पेसा',
        titleEn: 'Plants, Animals & Community Helpers',
        stickers: [
          { stickerId: 'plant_leaf_sun', label: 'बोटबिरुवाको भाग', sublabel: 'जरा · डाँठ · पात · फूल' },
          { stickerId: 'family_home', label: 'हाम्रो समुदाय', sublabel: 'किसान · शिक्षक · डाक्टर' },
        ],
        bodyNe:
          'बिरुवाको जरा माटोमुनि हुन्छ जसले पानी र मल सोस्छ। पातले घामको प्रकाशमा बिरुवाको लागि खाना बनाउँछ।\n\nसमुदायमा किसानले अन्न उब्जाउनुहुन्छ, शिक्षकले पढाउनुहुन्छ, डाक्टरले बिरामी जाँच्नुहुन्छ र दर्जीले लुगा सिलाउनुहुन्छ।',
        keyPoints: [
          { term: 'जरा (Root)', meaning: 'बिरुवालाई अड्याउने र पानी सोस्ने भाग' },
          { term: 'समुदायका सहयोगी', meaning: 'सबै पेसा सम्मानयोग्य हुन्छन्' },
        ],
        quiz: [
          {
            id: 'g2_sf_2_q1',
            question: 'बिरुवाको कुन भागले माटोबाट पानी सोस्छ?',
            options: ['जरा', 'फूल', 'फल'],
            correctIndex: 0,
            explanation: 'जराले माटोबाट पानी र खनिज पदार्थ सोस्छ।',
          },
        ],
      },
      {
        id: 'g2_sf_3',
        number: 3,
        unitLabel: 'विषयक्षेत्र ३',
        pageRange: 'पृ. ३९–५८',
        titleNe: 'हाम्रो मौसम, दिशा र सार्वजनिक सम्पत्तिको सुरक्षा',
        titleEn: 'Seasons, Weather & Public Property Care',
        stickers: [
          { stickerId: 'sun_hill_nepal', label: 'घाम र मौसम', sublabel: 'गर्मी · वर्षा · जाडो' },
          { stickerId: 'water_cycle', label: 'पानी बचाऔँ', sublabel: 'धारा र कुवा सफा राखौँ' },
        ],
        bodyNe:
          'एक वर्षमा मौसम बदलिरहन्छ: गर्मीमा हल्का सुती लुगा लगाइन्छ, वर्षामा छाता ओढिन्छ र जाडोमा न्यानो ऊनी लुगा लगाइन्छ।\n\nविद्यालय, बाटो, बगैँचा र पानीको धारा हामी सबैको साझा सार्वजनिक सम्पत्ति हुन्। यिनको सुरक्षा र सरसफाइ गर्नु सबैको कर्तव्य हो।',
        keyPoints: [
          { term: 'सार्वजनिक सम्पत्ति', meaning: 'सबैले साझा रूपमा प्रयोग गर्ने विद्यालय, बाटो र धारा' },
          { term: 'हरियाली', meaning: 'वातावरण जोगाउन घर–विद्यालय वरिपरि बिरुवा रोप्ने' },
        ],
        quiz: [
          {
            id: 'g2_sf_3_q1',
            question: 'जाडो मौसममा कस्तो लुगा लगाउनु उपयुक्त हुन्छ?',
            options: ['न्यानो ऊनी लुगा', 'पातलो सुती लुगा', 'भिजेको लुगा'],
            correctIndex: 0,
            explanation: 'जाडोमा चिसोबाट बच्न न्यानो ऊनी लुगा लगाउनुपर्छ।',
          },
        ],
      },
    ],
  },

  // ======================== कक्षा ३ (Grade 3) ========================
  {
    id: 'cdc_g3_nepali',
    gradeNumber: 3,
    classLabelNe: 'कक्षा ३',
    subjectName: 'Nepali',
    titleNe: 'मेरो नेपाली - कक्षा ३',
    titleEn: 'Mero Nepali - Class 3',
    language: 'ne',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'flag_heritage',
    coverImageUrl: APP_IMAGES.nepaliBookCover,
    chapters: [
      {
        id: 'g3_ne_1',
        number: 1,
        unitLabel: 'पाठ १',
        pageRange: 'पृ. १–१४',
        titleNe: 'मेरो देश नेपाल (कविता र शब्द भण्डार)',
        titleEn: 'My Country Nepal (Poem & Vocabulary)',
        stickers: [
          { stickerId: 'mountain_everest', label: 'सगरमाथा', sublabel: 'विश्वको अग्लो शिखर' },
          { stickerId: 'flag_heritage', label: 'चन्द्रसूर्य झण्डा', sublabel: 'हाम्रो पहिचान' },
        ],
        bodyNe:
          'उत्तरमा सेतो हिमाल हाँस्छ,\nपहाडमा हरियो वन नाँच्छ।\nदक्षिणमा समथर तराईको फाँट,\nमिलेर बसेका छौँ सबै जातजाति एकै साथ।\n\nनेपाल प्राकृतिक सौन्दर्य, सगरमाथा, लुम्बिनी र बहुभाषिक संस्कृतिको साझा फूलबारी हो।',
        keyPoints: [
          { term: 'सगरमाथा', meaning: '८,८४८.८६ मिटर अग्लो विश्वकै सर्वोच्च शिखर' },
          { term: 'सद्भाव', meaning: 'सबै मिलेर भाइचारामा बस्नु' },
        ],
        quiz: [
          {
            id: 'g3_ne_1_q1',
            question: 'नेपालको दक्षिण भागमा के पर्छ?',
            options: ['समथर तराई', 'सगरमाथा हिमाल', 'समुद्र'],
            correctIndex: 0,
            explanation: 'नेपालको दक्षिणमा अन्नको भण्डार मानिने समथर तराई पर्छ।',
          },
        ],
      },
      {
        id: 'g3_ne_2',
        number: 2,
        unitLabel: 'पाठ २',
        pageRange: 'पृ. १५–२८',
        titleNe: 'समयको महत्त्व र व्याकरण (काल र वचन)',
        titleEn: 'Value of Time & Grammar (Tense & Number)',
        stickers: [
          { stickerId: 'clock_time', label: 'समयको महत्व', sublabel: 'समय बितेपछि फर्कँदैन' },
          { stickerId: 'grammar_parts', label: 'वचन र काल', sublabel: 'एकवचन ↔ बहुवचन' },
        ],
        bodyNe:
          'बगेको खोला र बितेको समय कहिल्यै फर्कँदैन। आजको काम भोलि भनी साँच्नुहुँदैन।\n\nव्याकरण नियम:\n• एकवचन -> बहुवचन: किताब -> किताबहरू, केटो -> केटाहरू, घर -> घरहरू।\n• काल: भूतकाल (पढ्यो), वर्तमान काल (पढ्छ), भविष्यत् काल (पढ्नेछ)।',
        keyPoints: [
          { term: 'वर्तमान काल', meaning: 'अहिले भइरहेको काम (म लेख्दै छु)' },
          { term: 'एकवचन र बहुवचन', meaning: 'एक र एकभन्दा बढी जनाउने शब्द रूप' },
        ],
        quiz: [
          {
            id: 'g3_ne_2_q1',
            question: '"रामले भोलि चिठी लेख्नेछ" कुन कालको वाक्य हो?',
            options: ['भविष्यत् काल', 'भूतकाल', 'वर्तमान काल'],
            correctIndex: 0,
            explanation: '"भोलि" र "लेख्नेछ" ले भविष्यमा हुने काम जनाउँछ।',
          },
        ],
      },
      {
        id: 'g3_ne_3',
        number: 3,
        unitLabel: 'पाठ ३',
        pageRange: 'पृ. २९–४४',
        titleNe: 'सामाजिक सहयोग र चिट्ठी लेखन',
        titleEn: 'Helping Community & Letter Writing',
        stickers: [
          { stickerId: 'matra_book_pen', label: 'चिट्ठी लेखन', sublabel: 'मिति · सम्बोधन · विवरण' },
          { stickerId: 'family_home', label: 'समुदाय सेवा', sublabel: 'सरसफाइ अभियान' },
        ],
        bodyNe:
          'कक्षा ३ का विद्यार्थीहरूले टोलमा फोहोर मैला व्यवस्थापन गर्न र बिरुवा रोप्न समूह बनाए। चिठी लेख्दा माथि दायाँतिर मिति र ठेगाना, बायाँतिर आदरणीय सम्बोधन (जस्तै: पूजनीय आमाबाबु / प्यारो साथी) लेखिन्छ।',
        keyPoints: [
          { term: 'घरायसी चिट्ठी', meaning: 'परिवार र साथीलाई पठाइने सन्देश' },
          { term: 'सामूहिक कार्य', meaning: 'सबै मिलेर टोल र विद्यालय सफा राख्नु' },
        ],
        quiz: [
          {
            id: 'g3_ne_3_q1',
            question: 'चिट्ठीको सबैभन्दा माथि दायाँ कुनामा के लेखिन्छ?',
            options: ['मिति र ठाउँ', 'हस्ताक्षर', 'निष्कर्ष'],
            correctIndex: 0,
            explanation: 'नेपाली चिट्ठीको माथि दायाँ कुनामा ठाउँ र मिति लेखिन्छ।',
          },
        ],
      },
    ],
  },
  {
    id: 'cdc_g3_english',
    gradeNumber: 3,
    classLabelNe: 'कक्षा ३',
    subjectName: 'English',
    titleNe: 'My English - कक्षा ३',
    titleEn: 'My English - Class 3',
    language: 'en',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'grammar_parts',
    coverImageUrl: APP_IMAGES.englishBookCover,
    chapters: [
      {
        id: 'g3_en_1',
        number: 1,
        unitLabel: 'Unit 1',
        pageRange: 'Pages 1–20',
        titleNe: 'नम्र अनुरोध र समय बताउने (Requests & Time)',
        titleEn: 'Polite Requests & Telling Time',
        stickers: [
          { stickerId: 'greetings_namaste', label: 'May I Help You?', sublabel: 'Polite Conversation' },
          { stickerId: 'clock_time', label: 'Quarter Past', sublabel: 'Telling Time' },
        ],
        bodyNe:
          'We use "May I...", "Could you please...", and "Excuse me" to speak politely.\n• "May I come in, teacher?" — "Yes, please come in."\n• "What time is it?" — "It is half past ten (10:30)."',
        keyPoints: [
          { term: 'Half past 10', meaning: '१०:३० (साढे दस)' },
          { term: 'Quarter past 4', meaning: '४:१५ (सवा चार)' },
          { term: 'Prepositions', meaning: 'in, on, under, beside, behind' },
        ],
        quiz: [
          {
            id: 'g3_en_1_q1',
            question: 'What is another way to say 7:30?',
            options: ['Half past seven', 'Quarter to seven', 'Seven o’clock'],
            correctIndex: 0,
            explanation: '30 minutes after the hour is called "half past".',
          },
        ],
      },
      {
        id: 'g3_en_2',
        number: 2,
        unitLabel: 'Unit 2',
        pageRange: 'Pages 21–40',
        titleNe: 'पर्व, प्रकृति र अनुच्छेद लेखन (Festivals & Paragraphs)',
        titleEn: 'Festivals of Nepal & Short Paragraphs',
        stickers: [
          { stickerId: 'flag_heritage', label: 'Festivals', sublabel: 'Dashain · Tihar · Eid · Lhosar' },
          { stickerId: 'story_library', label: 'Paragraph Writing', sublabel: '4–6 Clear Sentences' },
        ],
        bodyNe:
          'Nepal celebrates many joyful festivals such as Dashain, Tihar, Chhath, Eid, Christmas, and Lhosar. People clean their homes, wear neat clothes, share delicious food, and wish peace and happiness to neighbors.',
        keyPoints: [
          { term: 'Singular / Plural', meaning: 'book -> books, child -> children, box -> boxes' },
          { term: 'Past Tense', meaning: 'visited, celebrated, played, ate' },
        ],
        quiz: [
          {
            id: 'g3_en_2_q1',
            question: 'What is the plural of "child"?',
            options: ['children', 'childs', 'childes'],
            correctIndex: 0,
            explanation: 'Child has an irregular plural: children.',
          },
        ],
      },
      {
        id: 'g3_en_3',
        number: 3,
        unitLabel: 'Unit 3',
        pageRange: 'Pages 41–62',
        titleNe: 'नक्सा, जनावर संसार र स्वास्थ्य (Nature & Health)',
        titleEn: 'Our Earth, Healthy Habits & Picture Stories',
        stickers: [
          { stickerId: 'hygiene_handwash', label: 'Healthy Habits', sublabel: 'Clean Food & Exercise' },
          { stickerId: 'solar_system_earth', label: 'Clean Earth', sublabel: 'Plant More Trees' },
        ],
        bodyNe:
          'Eating fresh fruits, drinking clean boiled water, and playing outdoors keep our body strong. Throwing waste in dustbins keeps our school and village clean.\n\nUse linking words: "First, wash your hands. Next, sit cleanly. Then, eat your meal."',
        keyPoints: [
          { term: 'Sequence Words', meaning: 'First, Next, Then, Finally' },
          { term: 'Healthy Snack', meaning: 'Fresh fruits, roasted corn, milk, vegetables' },
        ],
        quiz: [
          {
            id: 'g3_en_3_q1',
            question: 'Where should we throw paper waste at school?',
            options: ['In the dustbin', 'In the playground', 'Under the desk'],
            correctIndex: 0,
            explanation: 'Throwing waste into the dustbin keeps the classroom clean.',
          },
        ],
      },
    ],
  },
  {
    id: 'cdc_g3_math',
    gradeNumber: 3,
    classLabelNe: 'कक्षा ३',
    subjectName: 'Mathematics',
    titleNe: 'My Mathematics - कक्षा ३',
    titleEn: 'My Mathematics - Class 3',
    language: 'en',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'fractions_pie',
    coverImageUrl: APP_IMAGES.mathTablesCover,
    chapters: [
      {
        id: 'g3_ma_1',
        number: 1,
        unitLabel: 'Unit 1',
        pageRange: 'Pages 1–24',
        titleNe: '४ अङ्कका सङ्ख्या र सापटी सहित घटाउ',
        titleEn: '4-Digit Numbers, Addition & Borrowing Subtraction',
        stickers: [
          { stickerId: 'counting_abacus', label: 'Thousands (१०००)', sublabel: '4-Digit Place Value' },
          { stickerId: 'nepal_coins', label: 'NPR Bills', sublabel: 'Rs 100 · Rs 500 · Rs 1000' },
        ],
        bodyNe:
          'Ten hundreds make 1 thousand (1,000). A 4-digit number has Thousands, Hundreds, Tens, and Ones.\nExample: 4,265 = 4,000 + 200 + 60 + 5.',
        exampleBox: {
          title: 'Subtraction with Borrowing',
          content: '  503\n- 248\n-----\n  255  (Borrow from Hundreds to Tens, then Ones)',
        },
        keyPoints: [
          { term: 'Smallest 4-digit', meaning: '1,000 (एक हजार)' },
          { term: 'Greatest 4-digit', meaning: '9,999 (नौ हजार नौ सय उनान्सय)' },
        ],
        quiz: [
          {
            id: 'g3_ma_1_q1',
            question: 'What is 1,000 + 400 + 50 + 2?',
            options: ['1,452', '1,542', '14,052'],
            correctIndex: 0,
            explanation: 'Putting the place values together gives 1,452.',
          },
        ],
      },
      {
        id: 'g3_ma_2',
        number: 2,
        unitLabel: 'Unit 2',
        pageRange: 'Pages 25–48',
        titleNe: 'भिन्न (Fractions), मापन र परिमिति',
        titleEn: 'Fractions, Measurement (kg/litre/m) & Bar Graph',
        stickers: [
          { stickerId: 'fractions_pie', label: '1/2, 1/3, 1/4', sublabel: 'Parts of a Whole' },
          { stickerId: 'graph_chart', label: 'Pictograph', sublabel: 'Data Chart' },
        ],
        bodyNe:
          'When a whole roti or apple is cut into 4 equal pieces, each piece is 1/4 (one-fourth). Top number is Numerator and bottom is Denominator.\n\nMetric conversions:\n• 1 metre = 100 cm\n• 1 kilogram = 1,000 grams\n• 1 litre = 1,000 millilitres',
        keyPoints: [
          { term: 'Half (आधा)', meaning: '1/2 (२ बराबर भागमध्ये १ भाग)' },
          { term: '1 kg', meaning: '1,000 grams' },
          { term: '1 litre', meaning: '1,000 ml' },
        ],
        quiz: [
          {
            id: 'g3_ma_2_q1',
            question: 'How many grams make 2 kilograms?',
            options: ['2,000 g', '200 g', '500 g'],
            correctIndex: 0,
            explanation: '1 kg = 1,000 g, so 2 kg = 2,000 g.',
          },
        ],
      },
      {
        id: 'g3_ma_3',
        number: 3,
        unitLabel: 'Unit 3',
        pageRange: 'Pages 49–72',
        titleNe: 'सरल भाग (Division), ज्यामिति र नेपाली पात्रो',
        titleEn: 'Division, Geometry Shapes & Nepali Calendar',
        stickers: [
          { stickerId: 'shapes_geometry', label: 'Plane Shapes', sublabel: 'Sides & Corners' },
          { stickerId: 'clock_time', label: '12 Months', sublabel: 'Baisakh to Chaitra' },
        ],
        bodyNe:
          'Division means equal sharing: If 24 pencils are shared equally among 6 students, each gets 24 ÷ 6 = 4 pencils.\n\nA triangle has 3 sides and 3 corners. A square has 4 equal sides. There are 12 months in a Bikram Sambat year starting with Baisakh.',
        keyPoints: [
          { term: 'Remainder (शेष)', meaning: 'भाग गर्दा बाँकी रहने सङ्ख्या (17 ÷ 5 = 3, remainder 2)' },
          { term: '1 Year', meaning: '12 Months = 365 Days (1 Week = 7 Days)' },
        ],
        quiz: [
          {
            id: 'g3_ma_3_q1',
            question: 'How many pencils does each child get when 35 pencils are divided among 5 children?',
            options: ['7', '6', '5'],
            correctIndex: 0,
            explanation: '35 ÷ 5 = 7.',
          },
        ],
      },
    ],
  },
  {
    id: 'cdc_g3_serofero',
    gradeNumber: 3,
    classLabelNe: 'कक्षा ३',
    subjectName: 'Hamro Serofero',
    titleNe: 'हाम्रो सेरोफेरो - कक्षा ३',
    titleEn: 'Hamro Serofero - Class 3',
    language: 'ne',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'plant_leaf_sun',
    coverImageUrl: APP_IMAGES.nepalSeroferoCover,
    chapters: [
      {
        id: 'g3_sf_1',
        number: 1,
        unitLabel: 'एकाइ १',
        pageRange: 'पृ. १–२४',
        titleNe: 'सजीव र निर्जीव, बिरुवा र जनावरको वासस्थान',
        titleEn: 'Living Things, Plants & Animal Habitats',
        stickers: [
          { stickerId: 'plant_leaf_sun', label: 'सजीव प्राणी', sublabel: 'बढ्ने र सास फेर्ने' },
          { stickerId: 'water_cycle', label: 'जलचक्र र मौसम', sublabel: 'बादल · वर्षा · नदी' },
        ],
        bodyNe:
          'सास फेर्ने, खाना खाने, बढ्ने र सन्तान उत्पादन गर्ने वस्तु सजीव हुन् (जस्तै: मानिस, गाई, चरा, रूख)। ढुङ्गा, टेबल, माटो र पानी निर्जीव हुन्।\n\nमाछा पानीमा बस्छ, चरा रूखको गुँडमा बस्छ र याक हिमाली भेगमा बस्छ।',
        keyPoints: [
          { term: 'सजीव (Living)', meaning: 'बढ्छ, सास फेर्छ र खाना खान्छ' },
          { term: 'निर्जीव (Non-living)', meaning: 'बढ्दैन र सास फेर्दैन' },
        ],
        quiz: [
          {
            id: 'g3_sf_1_q1',
            question: 'तलकामध्ये कुन वस्तु सजीव हो?',
            options: ['हरियो बिरुवा', 'काठको बेन्च', 'ढुङ्गा'],
            correctIndex: 0,
            explanation: 'बिरुवाले सास फेर्छ र बढ्छ, त्यसैले यो सजीव हो।',
          },
        ],
      },
      {
        id: 'g3_sf_2',
        number: 2,
        unitLabel: 'एकाइ २',
        pageRange: 'पृ. २५–४८',
        titleNe: 'दिशा, नक्सा, स्थानीय सरकार र ट्राफिक नियम',
        titleEn: 'Directions, Map, Local Community & Traffic Rules',
        stickers: [
          { stickerId: 'nepal_map_regions', label: 'दिशा र नक्सा', sublabel: 'पूर्व · पश्चिम · उत्तर · दक्षिण' },
          { stickerId: 'democracy_vote', label: 'वडा र पालिका', sublabel: 'सार्वजनिक सम्पत्तिको सुरक्षा' },
        ],
        bodyNe:
          'बिहान सूर्य उदाउने दिशा पूर्व (East) हो र अस्ताउने दिशा पश्चिम (West) हो। पूर्वतिर फर्कँदा बायाँतिर उत्तर (North) र दायाँतिर दक्षिण (South) पर्छ।\n\nट्राफिक बत्ती: रातो = रोकिनुहोस्, पहेँलो = तयार हुनुहोस्, हरियो = अघि बढ्नुहोस्।',
        keyPoints: [
          { term: 'चार दिशा', meaning: 'पूर्व, पश्चिम, उत्तर र दक्षिण' },
          { term: 'ट्राफिक बत्ती', meaning: 'रातो (रोकिने), पहेँलो (तयार), हरियो (जाने)' },
        ],
        quiz: [
          {
            id: 'g3_sf_2_q1',
            question: 'ट्राफिक सिग्नलमा कुन रङको बत्ती बलेपछि गाडी रोक्नुपर्छ?',
            options: ['रातो (Red)', 'हरियो (Green)', 'निलो'],
            correctIndex: 0,
            explanation: 'रातो बत्तीले सवारी र यात्रुलाई रोकिन संकेत गर्छ।',
          },
        ],
      },
      {
        id: 'g3_sf_3',
        number: 3,
        unitLabel: 'एकाइ ३',
        pageRange: 'पृ. ४९–७०',
        titleNe: 'मानव शरीर, सन्तुलित आहार र विपद्बाट सुरक्षा',
        titleEn: 'Sense Organs, Balanced Diet & Disaster Safety',
        stickers: [
          { stickerId: 'human_body_heart', label: 'पाँच ज्ञानेन्द्रिय', sublabel: 'आँखा · कान · नाक · जिब्रो · छाला' },
          { stickerId: 'hygiene_handwash', label: 'स्वास्थ्य र सुरक्षा', sublabel: 'भूकम्प र बाढी सावधानी' },
        ],
        bodyNe:
          'हाम्रो शरीरमा ५ वटा ज्ञानेन्द्रिय छन्: आँखा (हेर्न), कान (सुन्न), नाक (सुँघ्न), जिब्रो (स्वाद लिन) र छाला (छोएर थाहा पाउन)।\n\nभूकम्प आएमा नआत्तिई सुरक्षित खुला ठाउँमा जानुपर्छ वा बलियो टेबलमुनि टाउको जोगाएर बस्नुपर्छ।',
        keyPoints: [
          { term: 'सन्तुलित आहार', meaning: 'दाल, भात, तरकारी, दूध र फलफूल सन्तुलित मात्रामा' },
          { term: 'प्राथमिक उपचार', meaning: 'चोट लाग्दा सफा पानी र मलहमले तुरुन्त सेवा गर्नु' },
        ],
        quiz: [
          {
            id: 'g3_sf_3_q1',
            question: 'आवाज सुन्नका लागि कुन ज्ञानेन्द्रिय प्रयोग हुन्छ?',
            options: ['कान', 'नाक', 'छाला'],
            correctIndex: 0,
            explanation: 'कान हाम्रो सुन्ने ज्ञानेन्द्रिय हो।',
          },
        ],
      },
    ],
  },

  // ======================== कक्षा ४ (Grade 4) ========================
  {
    id: 'cdc_g4_nepali',
    gradeNumber: 4,
    classLabelNe: 'कक्षा ४',
    subjectName: 'Nepali',
    titleNe: 'नेपाली - कक्षा ४',
    titleEn: 'Nepali - Class 4',
    language: 'ne',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'story_library',
    coverImageUrl: APP_IMAGES.nepaliBookCover,
    chapters: [
      {
        id: 'g4_ne_1',
        number: 1,
        unitLabel: 'पाठ १',
        pageRange: 'पृ. १–१८',
        titleNe: 'मातृभूमि कविता, जीवनी र शब्दार्थ अभ्यास',
        titleEn: 'Patriotic Poem, Biography & Vocabulary',
        stickers: [
          { stickerId: 'mountain_everest', label: 'मेरो मातृभूमि', sublabel: 'प्राकृतिक सम्पदा' },
          { stickerId: 'story_library', label: 'प्रेरणादायी जीवनी', sublabel: 'मेहनत र लगनशीलता' },
        ],
        bodyNe:
          'कक्षा ४ मा हामी गद्य र पद्य (कविता र कथा) भाव बुझेर सस्वर वाचन गर्न सिक्छौँ। जीवनीले महान् व्यक्तिहरूको बाल्यकाल र परिश्रमबाट प्रेरणा लिन सिकाउँछ।\n\nपर्यायवाची शब्द:\n• सूर्य = रवि, दिनकर, भानु\n• जल = पानी, नीर\n• फूल = पुष्प, सुमन',
        keyPoints: [
          { term: 'पर्यायवाची शब्द', meaning: 'उस्तै अर्थ दिने शब्दहरू' },
          { term: 'विपरीतार्थी शब्द', meaning: 'उल्टो अर्थ (उज्यालो ↔ अँध्यारो, मेहनती ↔ अल्छी)' },
        ],
        quiz: [
          {
            id: 'g4_ne_1_q1',
            question: '"अँध्यारो" को विपरीतार्थी शब्द कुन हो?',
            options: ['उज्यालो', 'राति', 'कालो'],
            correctIndex: 0,
            explanation: 'अँध्यारो को उल्टो अर्थ उज्यालो हुन्छ।',
          },
        ],
      },
      {
        id: 'g4_ne_2',
        number: 2,
        unitLabel: 'पाठ २',
        pageRange: 'पृ. १९–४२',
        titleNe: 'व्याकरण: नाम, सर्वनाम, विशेषण, क्रिया र निवेदन',
        titleEn: 'Grammar & School Application Writing',
        stickers: [
          { stickerId: 'grammar_parts', label: 'पदवर्ग (Word Classes)', sublabel: 'नाम · सर्वनाम · विशेषण' },
          { stickerId: 'matra_book_pen', label: 'निवेदन ढाँचा', sublabel: 'श्रीमान् प्रधानाध्यापकज्यू' },
        ],
        bodyNe:
          '• नाम: व्यक्ति, ठाउँ वा वस्तुको नाम (राम, काठमाडौँ, हिमाल)\n• सर्वनाम: नामको सट्टामा आउने शब्द (ऊ, तिमी, हामी, यो)\n• विशेषण: नामको गुण/सङ्ख्या बताउने (राम्रो, अग्लो, पाँच)\n\nबिदाको निवेदन लेख्दा प्रधानाध्यापकज्यूलाई सम्बोधन गरी बिदा चाहिने कारण र दिन स्पष्ट लेख्नुपर्छ।',
        keyPoints: [
          { term: 'क्रियापद (Verb)', meaning: 'वाक्यको काम टुङ्ग्याउने शब्द (पढ्छ, गयो)' },
          { term: 'लेख्य चिन्ह', meaning: 'पूर्णविराम (।), अल्पविराम (,), प्रश्नवाचक (?)' },
        ],
        quiz: [
          {
            id: 'g4_ne_2_q1',
            question: '"हामी" कुन पदवर्गमा पर्छ?',
            options: ['सर्वनाम', 'विशेषण', 'क्रिया'],
            correctIndex: 0,
            explanation: '"हामी" नामको सट्टामा प्रयोग हुने सर्वनाम हो।',
          },
        ],
      },
      {
        id: 'g4_ne_3',
        number: 3,
        unitLabel: 'पाठ ३',
        pageRange: 'पृ. ४३–६६',
        titleNe: 'पर्यावरण संरक्षण संवाद र अनुच्छेद रचना',
        titleEn: 'Environment Dialogue & Paragraph Composition',
        stickers: [
          { stickerId: 'plant_leaf_sun', label: 'हरित नेपाल', sublabel: 'वृक्षरोपण अभियान' },
          { stickerId: 'water_cycle', label: 'स्वच्छ मुहान', sublabel: 'नदी र वन संरक्षण' },
        ],
        bodyNe:
          'गाउँ र सहरमा रूखबिरुवा रोपेर हरियाली बढाउँदा शुद्ध अक्सिजन पाइन्छ र पहिरो रोकिन्छ। प्लास्टिक जथाभावी फाल्दा माटो र नदी प्रदूषित हुन्छन्।\n\nसंवाद लेख्दा दुई वा बढी पात्रले पालैपालो स्पष्ट र मर्यादित भाषामा बोलेको कुरा लेखिन्छ।',
        keyPoints: [
          { term: 'संवाद (Dialogue)', meaning: 'दुई व्यक्तिबीचको स्वाभाविक कुराकानी' },
          { term: 'पर्यावरण', meaning: 'हाम्रो वरपरको हावा, पानी, माटो र वनस्पति' },
        ],
        quiz: [
          {
            id: 'g4_ne_3_q1',
            question: 'भूक्षय र पहिरो रोक्न के गर्नु सबैभन्दा उपयोगी हुन्छ?',
            options: ['वृक्षरोपण गर्नु', 'प्लास्टिक जलाउनु', 'रूख काट्नु'],
            correctIndex: 0,
            explanation: 'रूखका जराले माटो कसेर राख्छ र पहिरो रोक्छ।',
          },
        ],
      },
    ],
  },
  {
    id: 'cdc_g4_english',
    gradeNumber: 4,
    classLabelNe: 'कक्षा ४',
    subjectName: 'English',
    titleNe: 'English - कक्षा ४',
    titleEn: 'English - Class 4',
    language: 'en',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'grammar_parts',
    coverImageUrl: APP_IMAGES.englishBookCover,
    chapters: [
      {
        id: 'g4_en_1',
        number: 1,
        unitLabel: 'Unit 1',
        pageRange: 'Pages 1–28',
        titleNe: 'अनुच्छेद पठन र काल प्रयोग (Reading & Tenses)',
        titleEn: 'Reading Comprehension & Simple Tenses',
        stickers: [
          { stickerId: 'story_library', label: 'Story Reading', sublabel: 'Main Idea & Moral' },
          { stickerId: 'grammar_parts', label: 'Tenses Chart', sublabel: 'Present · Past · Future' },
        ],
        bodyNe:
          '• Simple Present: Habits and facts — "Water boils at 100°C. Birds fly in the sky."\n• Simple Past: Completed actions — "Yesterday we visited Lumbini."\n• Simple Future: Upcoming actions — "Tomorrow I will draw a map of Nepal."',
        keyPoints: [
          { term: 'Articles (a, an, the)', meaning: 'an apple (vowel sound), a book, the sun' },
          { term: 'Conjunctions', meaning: 'and, but, because, or' },
        ],
        quiz: [
          {
            id: 'g4_en_1_q1',
            question: 'Choose the correct article: "___ elephant is big."',
            options: ['An', 'A', 'Two'],
            correctIndex: 0,
            explanation: '"Elephant" begins with a vowel sound, so we use "An".',
          },
        ],
      },
      {
        id: 'g4_en_2',
        number: 2,
        unitLabel: 'Unit 2',
        pageRange: 'Pages 29–54',
        titleNe: 'तुलनात्मक विशेषण र निबन्ध लेखन (Comparison & Writing)',
        titleEn: 'Comparatives, Superlatives & Guided Writing',
        stickers: [
          { stickerId: 'mountain_everest', label: 'Highest Peak', sublabel: 'tall · taller · tallest' },
          { stickerId: 'greetings_namaste', label: 'Dialogue Practice', sublabel: 'Giving Directions' },
        ],
        bodyNe:
          'Adjectives change form when comparing two or more things:\n• tall -> taller -> tallest (Mt. Everest is the highest mountain in the world.)\n• good -> better -> best',
        keyPoints: [
          { term: 'Comparative (-er)', meaning: 'दुई वस्तुबीच तुलना (Pokhara is smaller than Kathmandu.)' },
          { term: 'Superlative (-est)', meaning: 'सबैभन्दा उच्च गुण (the tallest, the fastest)' },
        ],
        quiz: [
          {
            id: 'g4_en_2_q1',
            question: 'Mt. Everest is the ___ mountain in the world.',
            options: ['highest', 'higher', 'high'],
            correctIndex: 0,
            explanation: 'With "the", we use the superlative form "highest".',
          },
        ],
      },
      {
        id: 'g4_en_3',
        number: 3,
        unitLabel: 'Unit 3',
        pageRange: 'Pages 55–80',
        titleNe: 'सूचना पढाइ र कथा सारांश (Notices & Short Letters)',
        titleEn: 'Reading Charts, Notices & Postcards',
        stickers: [
          { stickerId: 'matra_book_pen', label: 'Short Postcard', sublabel: 'Greeting · Message · Closing' },
          { stickerId: 'clock_time', label: 'School Timetable', sublabel: 'Days & Subjects' },
        ],
        bodyNe:
          'Tables and timetables organize information neatly so we can find facts quickly. Check headings, days of the week, and timings carefully before answering questions.\n\nExample: "Science class starts at 11:00 AM on Monday."',
        keyPoints: [
          { term: 'Postcard Parts', meaning: 'Date, Greeting, Short News, Signature, Address' },
          { term: 'Modal "Can"', meaning: 'Shows ability ("I can swim. Birds can fly.")' },
        ],
        quiz: [
          {
            id: 'g4_en_3_q1',
            question: 'Which modal word expresses ability?',
            options: ['can', 'never', 'under'],
            correctIndex: 0,
            explanation: '"can" is used to express what someone is able to do.',
          },
        ],
      },
    ],
  },
  {
    id: 'cdc_g4_math',
    gradeNumber: 4,
    classLabelNe: 'कक्षा ४',
    subjectName: 'Mathematics',
    titleNe: 'Mathematics - कक्षा ४',
    titleEn: 'Mathematics - Class 4',
    language: 'en',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'triangle_angles',
    coverImageUrl: APP_IMAGES.mathTablesCover,
    chapters: [
      {
        id: 'g4_ma_1',
        number: 1,
        unitLabel: 'Unit 1',
        pageRange: 'Pages 1–28',
        titleNe: 'कोणहरू, रेखाखण्ड र त्रिभुजका प्रकार',
        titleEn: 'Angles, Line Segments & Types of Triangles',
        stickers: [
          { stickerId: 'triangle_angles', label: 'Right Angle (90°)', sublabel: 'Acute · Right · Obtuse' },
          { stickerId: 'shapes_geometry', label: 'Perimeter & Area', sublabel: 'Square & Rectangle' },
        ],
        bodyNe:
          '• Acute Angle: Less than 90° (e.g. 45°)\n• Right Angle: Exactly 90° (corner of a book)\n• Obtuse Angle: Between 90° and 180° (e.g. 120°)\n• Straight Angle: 180°\n\nThe sum of all three interior angles of any triangle is always 180°.',
        exampleBox: {
          title: 'Perimeter Formula',
          content: 'Perimeter of Rectangle = 2 × (Length + Breadth)\nArea of Rectangle = Length × Breadth',
        },
        keyPoints: [
          { term: 'Protractor (चाँद)', meaning: 'कोण नाप्ने ज्यामितीय उपकरण (degrees °)' },
          { term: 'Triangle Angle Sum', meaning: 'त्रिभुजका भित्री कोणको योग = 180°' },
        ],
        quiz: [
          {
            id: 'g4_ma_1_q1',
            question: 'What is the measure of a right angle?',
            options: ['90°', '45°', '180°'],
            correctIndex: 0,
            explanation: 'A right angle always measures exactly 90 degrees.',
          },
        ],
      },
      {
        id: 'g4_ma_2',
        number: 2,
        unitLabel: 'Unit 2',
        pageRange: 'Pages 29–60',
        titleNe: '६ अङ्कका सङ्ख्या, गुणनखण्ड, भिन्न र दशमलव',
        titleEn: 'Large Numbers, Factors, Fractions & Decimals',
        stickers: [
          { stickerId: 'fractions_pie', label: 'Fractions & Decimals', sublabel: '1/4 = 0.25 · 1/2 = 0.5' },
          { stickerId: 'counting_abacus', label: 'Nepali Lakh System', sublabel: '१,००,००० (1 Lakh)' },
        ],
        bodyNe:
          'In the Devanagari/Nepali numbering system: 100 Thousands = 1 Lakh (१,००,०००).\n\nProper fractions have numerator < denominator (3/5). Decimals represent tenths (0.1 = 1/10) and hundredths (0.01 = 1/100).',
        keyPoints: [
          { term: 'Equivalent Fractions', meaning: '1/2 = 2/4 = 3/6 = 0.5' },
          { term: 'Prime Number', meaning: '१ र आफैँले मात्र भाग जाने सङ्ख्या (2, 3, 5, 7, 11)' },
        ],
        quiz: [
          {
            id: 'g4_ma_2_q1',
            question: 'Which fraction is equal to 0.5?',
            options: ['1/2', '1/4', '2/5'],
            correctIndex: 0,
            explanation: '1 divided by 2 equals 0.5.',
          },
        ],
      },
      {
        id: 'g4_ma_3',
        number: 3,
        unitLabel: 'Unit 3',
        pageRange: 'Pages 61–90',
        titleNe: 'बिल हिसाब, ग्राफ र एकाइ रूपान्तरण',
        titleEn: 'Money Bills, Bar Graphs & Unit Conversion',
        stickers: [
          { stickerId: 'nepal_coins', label: 'Shopping Bill', sublabel: 'Total Cost & Change' },
          { stickerId: 'graph_chart', label: 'Bar Graph', sublabel: 'Compare Data Visually' },
        ],
        bodyNe:
          'When buying multiple items at a shop, multiply price × quantity for each item and add all amounts for the Grand Total.\n\nMetric conversions:\n• 1 km = 1,000 m\n• 1 hour = 60 minutes = 3,600 seconds\n• 1 day = 24 hours',
        exampleBox: {
          title: 'Mini Shop Bill Example',
          content: '3 Notebooks @ Rs 50 = Rs 150\n2 Pens @ Rs 25 = Rs 50\nTotal = Rs 200',
        },
        keyPoints: [
          { term: '1 km', meaning: '1,000 metres' },
          { term: 'Bar Graph', meaning: 'Rectangular bars showing frequency or quantity' },
        ],
        quiz: [
          {
            id: 'g4_ma_3_q1',
            question: 'How many minutes are there in 3 hours?',
            options: ['180 minutes', '120 minutes', '90 minutes'],
            correctIndex: 0,
            explanation: '3 × 60 = 180 minutes.',
          },
        ],
      },
    ],
  },
  {
    id: 'cdc_g4_science',
    gradeNumber: 4,
    classLabelNe: 'कक्षा ४',
    subjectName: 'Science & Technology',
    titleNe: 'Science and Technology - कक्षा ४',
    titleEn: 'Science and Technology - Class 4',
    language: 'en',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'plant_leaf_sun',
    coverImageUrl: APP_IMAGES.scienceBookCover,
    chapters: [
      {
        id: 'g4_sc_1',
        number: 1,
        unitLabel: 'Unit 1',
        pageRange: 'Pages 1–26',
        titleNe: 'मेरुदण्ड भएका/नभएका जीव र बिरुवाको वर्गीकरण',
        titleEn: 'Vertebrates, Invertebrates & Life Process of Plants',
        stickers: [
          { stickerId: 'plant_leaf_sun', label: 'Photosynthesis', sublabel: 'Sunlight + Water + CO2' },
          { stickerId: 'science_lab', label: 'Scientific Observation', sublabel: 'Classify & Experiment' },
        ],
        bodyNe:
          'Animals with a backbone are Vertebrates (fish, frog, bird, cow, human). Animals without a backbone are Invertebrates (earthworm, butterfly, snail).\n\nGreen plants make their own food in leaves using chlorophyll, sunlight, water, and carbon dioxide (Photosynthesis).',
        keyPoints: [
          { term: 'Vertebrate', meaning: 'मेरुदण्ड (ढाडको हड्डी) भएका जीव' },
          { term: 'Chlorophyll', meaning: 'पातलाई हरियो बनाउने र घाम सोस्ने तत्त्व' },
        ],
        quiz: [
          {
            id: 'g4_sc_1_q1',
            question: 'Which of these is an invertebrate (has no backbone)?',
            options: ['Butterfly', 'Fish', 'Pigeon'],
            correctIndex: 0,
            explanation: 'Insects such as butterflies do not have an internal backbone.',
          },
        ],
      },
      {
        id: 'g4_sc_2',
        number: 2,
        unitLabel: 'Unit 2',
        pageRange: 'Pages 27–54',
        titleNe: 'पदार्थका अवस्था, ऊर्जा र सौर्यमण्डल',
        titleEn: 'States of Matter, Energy & Our Earth',
        stickers: [
          { stickerId: 'water_cycle', label: 'Solid · Liquid · Gas', sublabel: 'Ice · Water · Steam' },
          { stickerId: 'solar_system_earth', label: 'Earth & Sun', sublabel: 'Day, Night & Seasons' },
        ],
        bodyNe:
          'Matter exists in three common states: Solid (fixed shape & volume, e.g. stone), Liquid (takes container shape, e.g. water), and Gas (spreads out, e.g. air/oxygen).\n\nEarth rotates on its axis once in 24 hours causing day and night.',
        keyPoints: [
          { term: 'Evaporation', meaning: 'तातेर पानी बाफ (Steam) बन्ने प्रक्रिया' },
          { term: 'Rotation', meaning: 'पृथ्वी आफ्नै अक्षमा २४ घण्टामा एक पटक घुम्नु' },
        ],
        quiz: [
          {
            id: 'g4_sc_2_q1',
            question: 'What causes day and night on Earth?',
            options: ['Rotation of the Earth on its axis', 'Phases of the Moon', 'Rainfall'],
            correctIndex: 0,
            explanation: 'Earth spinning on its axis every 24 hours creates day and night.',
          },
        ],
      },
      {
        id: 'g4_sc_3',
        number: 3,
        unitLabel: 'Unit 3',
        pageRange: 'Pages 55–82',
        titleNe: 'माटो, प्राकृतिक प्रकोप र डिजिटल उपकरण सुरक्षा',
        titleEn: 'Soil Conservation, Weather & ICT Basics',
        stickers: [
          { stickerId: 'water_cycle', label: 'Soil & Water', sublabel: 'Stop Erosion' },
          { stickerId: 'electric_circuit', label: 'Safe ICT Use', sublabel: 'Computer · Keyboard · Screen' },
        ],
        bodyNe:
          'Topsoil contains humus needed for crops to grow. Planting trees and terrace farming on hills protect soil from being washed away by rain.\n\nIn ICT (Information & Communication Technology), computers and tablets help us read digital books, draw, and calculate safely with balanced screen breaks.',
        keyPoints: [
          { term: 'Humus', meaning: 'माटोलाई मलिलो बनाउने कुहिएका पात र जैविक पदार्थ' },
          { term: 'Terrace Farming', meaning: 'पहाडी भिरमा गरा बनाएर गरिने खेती' },
        ],
        quiz: [
          {
            id: 'g4_sc_3_q1',
            question: 'What makes topsoil dark and fertile for plants?',
            options: ['Humus', 'Plastic', 'Gravel'],
            correctIndex: 0,
            explanation: 'Humus enriches soil with organic nutrients.',
          },
        ],
      },
    ],
  },
  {
    id: 'cdc_g4_social',
    gradeNumber: 4,
    classLabelNe: 'कक्षा ४',
    subjectName: 'Social Studies',
    titleNe: 'सामाजिक अध्ययन तथा मानव मूल्य शिक्षा - कक्षा ४',
    titleEn: 'Social Studies & Human Values - Class 4',
    language: 'ne',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'nepal_map_regions',
    coverImageUrl: APP_IMAGES.nepaliBookCover,
    chapters: [
      {
        id: 'g4_so_1',
        number: 1,
        unitLabel: 'एकाइ १',
        pageRange: 'पृ. १–२६',
        titleNe: 'मानव मूल्य, सहानुभूति र हाम्रो स्थानीय तह',
        titleEn: 'Human Values & Local Municipality',
        stickers: [
          { stickerId: 'greetings_namaste', label: 'मानव मूल्य शिक्षा', sublabel: 'सत्य · अहिंसा · सहयोग' },
          { stickerId: 'democracy_vote', label: 'गाउँपालिका र नगरपालिका', sublabel: 'वडा सेवा र कर्तव्य' },
        ],
        bodyNe:
          'इमान्दारी, सहिष्णुता, करुणा, नियम पालन र अरूलाई सम्मान गर्नु असल नागरिकका गुण हुन्।\n\nनेपालमा ७५३ वटा स्थानीय तह (महानगरपालिका, उपमहानगरपालिका, नगरपालिका र गाउँपालिका) छन् जसले जन्मदर्ता, खानेपानी, सडक र विद्यालयमा सहयोग गर्छन्।',
        keyPoints: [
          { term: 'स्थानीय तह', meaning: 'नेपालमा जम्मा ७५३ स्थानीय सरकार' },
          { term: 'समानुभूति', meaning: 'अरूको दुःख र भावना बुझेर सहयोग गर्नु' },
        ],
        quiz: [
          {
            id: 'g4_so_1_q1',
            question: 'नेपालमा जम्मा कतिवटा स्थानीय तह छन्?',
            options: ['७५३', '७७', '७'],
            correctIndex: 0,
            explanation: 'नेपालमा ७ प्रदेश, ७७ जिल्ला र ७५३ स्थानीय तह छन्।',
          },
        ],
      },
      {
        id: 'g4_so_2',
        number: 2,
        unitLabel: 'एकाइ २',
        pageRange: 'पृ. २७–५२',
        titleNe: 'नेपालका तीन भौगोलिक प्रदेश र प्राकृतिक सम्पदा',
        titleEn: 'Himal, Pahad & Terai Regions of Nepal',
        stickers: [
          { stickerId: 'nepal_map_regions', label: 'भौगोलिक विविधता', sublabel: 'हिमाल · पहाड · तराई' },
          { stickerId: 'mountain_everest', label: 'सम्पदा संरक्षण', sublabel: 'नदीनाला र वनजङ्गल' },
        ],
        bodyNe:
          'नेपाल भौगोलिक रूपमा तीन भागमा बाँडिएको छ:\n१. हिमाली प्रदेश (उत्तर): चिसो हावापानी, सगरमाथा लगायत अग्ला हिमाल, याक र स्याउ खेती।\n२. पहाडी प्रदेश (मध्य): रमाइलो हावापानी, नदीनाला, काठमाडौँ र पोखरा उपत्यका।\n३. तराई प्रदेश (दक्षिण): समथर उर्वर भूमि, धान–गहुँ–उखु उत्पादन।',
        keyPoints: [
          { term: 'हिमाली प्रदेश', meaning: 'चिसो हावापानी र सेता हिमशृङ्खला' },
          { term: 'तराई प्रदेश', meaning: 'नेपालको अन्न भण्डार (समथर भूमि)' },
        ],
        quiz: [
          {
            id: 'g4_so_2_q1',
            question: 'अन्न उत्पादनका लागि प्रसिद्ध "अन्न भण्डार" भनिने नेपालको भाग कुन हो?',
            options: ['तराई प्रदेश', 'हिमाली प्रदेश', 'चुरे शिखर'],
            correctIndex: 0,
            explanation: 'समथर र मलिलो माटोका कारण तराईलाई अन्नको भण्डार भनिन्छ।',
          },
        ],
      },
      {
        id: 'g4_so_3',
        number: 3,
        unitLabel: 'एकाइ ३',
        pageRange: 'पृ. ५३–७८',
        titleNe: 'प्राचीन गौरव, कला–संस्कृति र आर्थिक क्रियाकलाप',
        titleEn: 'Cultural Heritage & Local Economy',
        stickers: [
          { stickerId: 'flag_heritage', label: 'मन्दिर र गुम्बा', sublabel: 'सांस्कृतिक सम्पदा' },
          { stickerId: 'nepal_coins', label: 'कृषि र उद्योग', sublabel: 'स्थानीय उत्पादन' },
        ],
        bodyNe:
          'नेपाल विभिन्न जातजाति, भाषा र धर्मको साझा घर हो। पशुपतिनाथ, स्वयम्भूनाथ, जानकी मन्दिर, लुम्बिनी र मुक्तिनाथ नेपालका प्रमुख सांस्कृतिक र धार्मिक धरोहर हुन्।\n\nखेतीपाती, पशुपालन, हस्तकला र पर्यटन हाम्रा मुख्य आर्थिक आधार हुन्।',
        keyPoints: [
          { term: 'हस्तकला', meaning: 'हातले बनाइने ढाका टोपी, थान्का, माटाका भाँडा र बाँसका सामग्री' },
          { term: 'साझा संस्कृति', meaning: 'सबै धर्म र भाषाको सम्मान गर्नु' },
        ],
        quiz: [
          {
            id: 'g4_so_3_q1',
            question: 'प्रसिद्ध जानकी मन्दिर नेपालको कुन सहरमा अवस्थित छ?',
            options: ['जनकपुर', 'पोखरा', 'जुम्ला'],
            correctIndex: 0,
            explanation: 'जानकी मन्दिर मधेश प्रदेशको जनकपुरधाममा पर्दछ।',
          },
        ],
      },
    ],
  },

  // ======================== कक्षा ५ (Grade 5) ========================
  {
    id: 'cdc_g5_nepali',
    gradeNumber: 5,
    classLabelNe: 'कक्षा ५',
    subjectName: 'Nepali',
    titleNe: 'नेपाली - कक्षा ५',
    titleEn: 'Nepali - Class 5',
    language: 'ne',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'story_library',
    coverImageUrl: APP_IMAGES.nepaliBookCover,
    chapters: [
      {
        id: 'g5_ne_1',
        number: 1,
        unitLabel: 'पाठ १',
        pageRange: 'पृ. १–२०',
        titleNe: 'प्रकृतिको गीत, बोध प्रश्नोत्तर र उखान–टुक्का',
        titleEn: 'Nature Poem, Comprehension & Proverbs',
        stickers: [
          { stickerId: 'sun_hill_nepal', label: 'नेपाली साहित्य', sublabel: 'पद्य र गद्य वाचन' },
          { stickerId: 'story_library', label: 'उखान र टुक्का', sublabel: 'मौलिक अभिव्यक्ति' },
        ],
        bodyNe:
          'प्रत्येक अनुच्छेद पढिसकेपछि मुख्य भाव बुझेर आफ्नै शब्दमा उत्तर लेख्नुपर्छ।\n\nकेही लोकप्रिय नेपाली उखान:\n• "नाच्न नजान्ने आँगन टेढो" — आफ्नो कमजोरी नमानी अरूलाई दोष दिनु।\n• "अल्छीको घरमा भूतको बास" — परिश्रम नगर्ने मान्छे पछि पर्छ।',
        keyPoints: [
          { term: 'सार लेखन', meaning: 'लामो अनुच्छेदलाई एक-तिहाइ शब्दमा छोटकरीमा लेख्नु' },
          { term: 'उखान', meaning: 'परम्परागत अनुभव बोकेको छोटो भनाइ' },
        ],
        quiz: [
          {
            id: 'g5_ne_1_q1',
            question: 'कुनै अनुच्छेदको मुख्य विचार नछुटाई छोटकरीमा लेख्ने कलालाई के भनिन्छ?',
            options: ['सार लेखन', 'अक्षर लेखन', 'चिट्ठी लेखन'],
            correctIndex: 0,
            explanation: 'मुख्य कुरालाई छोटो रूपमा लेख्नुलाई सार लेखन (सारांश) भनिन्छ।',
          },
        ],
      },
      {
        id: 'g5_ne_2',
        number: 2,
        unitLabel: 'पाठ २',
        pageRange: 'पृ. २१–४५',
        titleNe: 'व्याकरण: लिङ्ग, वचन, कारक, विभक्ति र निबन्ध',
        titleEn: 'Grammar (Gender, Case, Clauses) & Essay',
        stickers: [
          { stickerId: 'grammar_parts', label: 'कारक र विभक्ति', sublabel: 'ले · लाई · बाट · को' },
          { stickerId: 'matra_book_pen', label: 'निबन्ध लेखन', sublabel: 'परिचय · मुख्य भाग · निष्कर्ष' },
        ],
        bodyNe:
          'वाक्यमा नाम/सर्वनामलाई क्रियासँग जोड्ने चिन्हलाई विभक्ति भनिन्छ (ले, लाई, बाट, द्वारा, को, मा)।\n• पुलिङ्ग ↔ स्त्रीलिङ्ग: बुबा ↔ आमा, काका ↔ काकी, भाले ↔ पोथी।\n• निबन्धका ३ चरण: सुरुवात (परिचय), मुख्य विवरण र निष्कर्ष।',
        keyPoints: [
          { term: 'विभक्ति चिन्ह', meaning: 'ले, लाई, बाट, मा, को, का, की' },
          { term: 'शुद्ध हिज्जे', meaning: 'ह्रस्व (ि, ु) र दीर्घ (ी, ू) को सही प्रयोग' },
        ],
        quiz: [
          {
            id: 'g5_ne_2_q1',
            question: '"किसानले खेत जोत्यो" वाक्यमा कुन विभक्ति लागेको छ?',
            options: ['ले', 'मा', 'लाई'],
            correctIndex: 0,
            explanation: 'कर्ता "किसान" सँग "ले" विभक्ति जोडिएको छ।',
          },
        ],
      },
      {
        id: 'g5_ne_3',
        number: 3,
        unitLabel: 'पाठ ३',
        pageRange: 'पृ. ४६–७२',
        titleNe: 'विज्ञान र देशप्रेम: जीवनी तथा संवाद अभ्यास',
        titleEn: 'Science Essay, Biography & Critical Comprehension',
        stickers: [
          { stickerId: 'science_lab', label: 'विज्ञान र प्रविधि', sublabel: 'वैज्ञानिक दृष्टिकोण' },
          { stickerId: 'flag_heritage', label: 'वीर पुर्खा', sublabel: 'इतिहास र गौरव' },
        ],
        bodyNe:
          'आजको युग विज्ञान र प्रविधिको युग हो। हामीले मोबाइल, कम्प्युटर र सौर्य ऊर्जालाई अध्ययन र सिर्जनात्मक काममा सही उपयोग गर्नुपर्छ।\n\nशब्दकोश (Dictionary) मा नेपाली शब्दहरू वर्णानुक्रम (अ–अः, क–ज्ञ) अनुसार खोजिन्छ।',
        keyPoints: [
          { term: 'वर्णानुक्रम', meaning: 'अक्षरको क्रमअनुसार शब्द सजाउने तरिका' },
          { term: 'संयुक्त अक्षर', meaning: 'क्ष (क्+ष), त्र (त्+र), ज्ञ (ज्+ञ)' },
        ],
        quiz: [
          {
            id: 'g5_ne_3_q1',
            question: '"क्ष" कुन दुई व्यञ्जन मिलेर बनेको संयुक्त अक्षर हो?',
            options: ['क् + ष', 'त् + र', 'ज् + ञ'],
            correctIndex: 0,
            explanation: 'क् र ष मिलेर "क्ष" संयुक्त व्यञ्जन बन्छ।',
          },
        ],
      },
    ],
  },
  {
    id: 'cdc_g5_english',
    gradeNumber: 5,
    classLabelNe: 'कक्षा ५',
    subjectName: 'English',
    titleNe: 'English - कक्षा ५',
    titleEn: 'English - Class 5',
    language: 'en',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'grammar_parts',
    coverImageUrl: APP_IMAGES.englishBookCover,
    chapters: [
      {
        id: 'g5_en_1',
        number: 1,
        unitLabel: 'Unit 1',
        pageRange: 'Pages 1–28',
        titleNe: 'संवाद, कथा बुझाइ र व्याकरण (Pronouns & Tenses)',
        titleEn: 'Conversations, Stories & Continuous Tenses',
        stickers: [
          { stickerId: 'greetings_namaste', label: 'English Speaking', sublabel: 'Asking & Answering' },
          { stickerId: 'grammar_parts', label: 'Continuous Tense', sublabel: 'is / am / are + V-ing' },
        ],
        bodyNe:
          'Present Continuous shows action happening right now:\n"I am reading." "They are playing football." "Water is flowing."\n\nPast Continuous shows action happening at a past time: "She was studying when the rain started."',
        keyPoints: [
          { term: 'Adverb (-ly)', meaning: 'slowly, neatly, happily, bravely' },
          { term: 'Synonyms', meaning: 'happy = glad, begin = start, clever = smart' },
        ],
        quiz: [
          {
            id: 'g5_en_1_q1',
            question: 'Which sentence is in Present Continuous tense?',
            options: ['They are planting trees.', 'They planted trees.', 'They plant trees.'],
            correctIndex: 0,
            explanation: '"are + verb-ing" forms the Present Continuous tense.',
          },
        ],
      },
      {
        id: 'g5_en_2',
        number: 2,
        unitLabel: 'Unit 2',
        pageRange: 'Pages 29–58',
        titleNe: 'चिठी, सूचना र पोस्टर लेखन (Letters & Notices)',
        titleEn: 'Friendly Letters, Notices & Short Essays',
        stickers: [
          { stickerId: 'story_library', label: 'Creative Writing', sublabel: 'Notice & Letter Format' },
          { stickerId: 'matra_book_pen', label: 'Punctuation', sublabel: 'Capital Letters & Commas' },
        ],
        bodyNe:
          'A school Notice tells everyone about an upcoming event with Title, Date, Time, Venue, and Signature.\nA friendly letter starts with Date, "Dear [Name],", main message, and closes with "Your loving friend,". ',
        keyPoints: [
          { term: 'Notice Elements', meaning: 'Heading, Date, Event Time/Place, Who Issued It' },
          { term: 'Antonyms', meaning: 'honest ↔ dishonest, polite ↔ rude, ancient ↔ modern' },
        ],
        quiz: [
          {
            id: 'g5_en_2_q1',
            question: 'What is the opposite (antonym) of "ancient"?',
            options: ['modern', 'old', 'early'],
            correctIndex: 0,
            explanation: 'Ancient means very old; modern means present-day.',
          },
        ],
      },
      {
        id: 'g5_en_3',
        number: 3,
        unitLabel: 'Unit 3',
        pageRange: 'Pages 59–88',
        titleNe: 'वाचन, प्रश्न टैग र सरल निबन्ध (Question Tags & Stories)',
        titleEn: 'Question Tags, Prepositions & Report Writing',
        stickers: [
          { stickerId: 'grammar_parts', label: 'Question Tags', sublabel: "isn't it? · don't they?" },
          { stickerId: 'sun_hill_nepal', label: 'Travel Journal', sublabel: 'Visiting Beautiful Places' },
        ],
        bodyNe:
          'Question Tags turn a statement into a short question:\n• Positive statement -> Negative tag: "She reads fast, doesn’t she?"\n• Negative statement -> Positive tag: "They didn’t come late, did they?"',
        keyPoints: [
          { term: 'Collective Nouns', meaning: 'a flock of birds, a herd of cattle, a team of players' },
          { term: 'Prepositions of Time', meaning: 'at 7 AM, on Monday, in Baisakh' },
        ],
        quiz: [
          {
            id: 'g5_en_3_q1',
            question: 'Complete the question tag: "He is a good student, ___?"',
            options: ["isn't he", 'is he', "doesn't he"],
            correctIndex: 0,
            explanation: 'Positive "He is..." takes the negative tag "isn’t he?".',
          },
        ],
      },
    ],
  },
  {
    id: 'cdc_g5_math',
    gradeNumber: 5,
    classLabelNe: 'कक्षा ५',
    subjectName: 'Mathematics',
    titleNe: 'Mathematics - कक्षा ५',
    titleEn: 'Mathematics - Class 5',
    language: 'en',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'fractions_pie',
    coverImageUrl: APP_IMAGES.mathTablesCover,
    chapters: [
      {
        id: 'g5_ma_1',
        number: 1,
        unitLabel: 'Unit 1',
        pageRange: 'Pages 1–32',
        titleNe: 'ल.स. र म.स. (LCM & HCF), भिन्न र प्रतिशत',
        titleEn: 'HCF, LCM, Fractions Operations & Percentage (%)',
        stickers: [
          { stickerId: 'fractions_pie', label: 'Fraction & %', sublabel: '1/2 = 50% · 1/4 = 25%' },
          { stickerId: 'algebra_balance', label: 'BODMAS / Simplification', sublabel: 'Order of Operations' },
        ],
        bodyNe:
          '• HCF (Highest Common Factor): Greatest number dividing two numbers without remainder (HCF of 12 and 18 = 6).\n• LCM (Least Common Multiple): Smallest common multiple (LCM of 4 and 6 = 12).\n• Percentage means "per 100": 35% = 35/100 = 0.35.',
        exampleBox: {
          title: 'Order of Operations (DMAS)',
          content: 'Divide -> Multiply -> Add -> Subtract\nExample: 8 + 12 ÷ 3 × 2 = 8 + 4 × 2 = 8 + 8 = 16',
        },
        keyPoints: [
          { term: 'Fraction to %', meaning: 'Multiply by 100% (e.g. 3/4 × 100% = 75%)' },
          { term: 'Unitary Method', meaning: 'Find cost of 1 item first, then multiply for many' },
        ],
        quiz: [
          {
            id: 'g5_ma_1_q1',
            question: 'What is 3/4 written as a percentage?',
            options: ['75%', '50%', '25%'],
            correctIndex: 0,
            explanation: '(3 / 4) × 100% = 75%.',
          },
        ],
      },
      {
        id: 'g5_ma_2',
        number: 2,
        unitLabel: 'Unit 2',
        pageRange: 'Pages 33–64',
        titleNe: 'सरल बीजगणित (x), आयतन र औसत',
        titleEn: 'Introductory Algebra, Volume & Average',
        stickers: [
          { stickerId: 'algebra_balance', label: 'Variables (x, y)', sublabel: 'x + 4 = 10 => x = 6' },
          { stickerId: 'shapes_geometry', label: 'Volume (V = l×b×h)', sublabel: 'Cube & Cuboid' },
        ],
        bodyNe:
          'In Algebra, letters like x and y represent unknown numbers: If x + 7 = 15, then x = 15 - 7 = 8.\n\nAverage (Mean) = Sum of all quantities ÷ Number of quantities.\nVolume of a Cuboid = Length × Breadth × Height (cubic units).',
        keyPoints: [
          { term: 'Average', meaning: 'योगफल ÷ सङ्ख्या (Sum ÷ Count)' },
          { term: 'Volume of Cube', meaning: 'l³ (l × l × l)' },
        ],
        quiz: [
          {
            id: 'g5_ma_2_q1',
            question: 'If x + 5 = 12, what is the value of x?',
            options: ['7', '17', '5'],
            correctIndex: 0,
            explanation: '12 - 5 = 7.',
          },
        ],
      },
      {
        id: 'g5_ma_3',
        number: 3,
        unitLabel: 'Unit 3',
        pageRange: 'Pages 65–95',
        titleNe: 'समूह (Sets), त्रिभुजका कोण र क्षेत्रफल',
        titleEn: 'Introduction to Sets, Triangles & Area',
        stickers: [
          { stickerId: 'triangle_angles', label: 'Types of Triangles', sublabel: 'Equilateral · Isosceles' },
          { stickerId: 'graph_chart', label: 'Ordered Sets', sublabel: 'A = {1, 2, 3, 4}' },
        ],
        bodyNe:
          'A Set is a well-defined collection of distinct objects written inside curly brackets { }, for example V = {a, e, i, o, u}.\n\nTriangles by sides:\n• Equilateral: all 3 sides equal (each angle 60°)\n• Isosceles: 2 sides equal\n• Scalene: all 3 sides different.',
        keyPoints: [
          { term: 'Set Notation', meaning: 'Capital letter = {elements separated by commas}' },
          { term: 'Equilateral Triangle', meaning: 'सबै ३ भुजा बराबर र प्रत्येक कोण ६०°' },
        ],
        quiz: [
          {
            id: 'g5_ma_3_q1',
            question: 'What is each angle of an equilateral triangle?',
            options: ['60°', '90°', '45°'],
            correctIndex: 0,
            explanation: '180° ÷ 3 equal angles = 60° each.',
          },
        ],
      },
    ],
  },
  {
    id: 'cdc_g5_science',
    gradeNumber: 5,
    classLabelNe: 'कक्षा ५',
    subjectName: 'Science & Technology',
    titleNe: 'Science and Technology - कक्षा ५',
    titleEn: 'Science and Technology - Class 5',
    language: 'en',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'human_body_heart',
    coverImageUrl: APP_IMAGES.scienceBookCover,
    chapters: [
      {
        id: 'g5_sc_1',
        number: 1,
        unitLabel: 'Unit 1',
        pageRange: 'Pages 1–30',
        titleNe: 'मानव शरीर प्रणाली (पाचन र श्वासप्रश्वास) र पोषण',
        titleEn: 'Human Digestive System, Respiration & Nutrition',
        stickers: [
          { stickerId: 'human_body_heart', label: 'Human Organ Systems', sublabel: 'Heart · Lungs · Stomach' },
          { stickerId: 'hygiene_handwash', label: 'Balanced Diet', sublabel: 'Nutrients & Cleanliness' },
        ],
        bodyNe:
          'Living bodies work through organ systems:\n• Digestive System: Breaks food into simple nutrients (Mouth -> Food pipe -> Stomach -> Small & Large intestine).\n• Respiratory System: Nose, windpipe, and lungs take in oxygen and release carbon dioxide.\n• Circulatory System: Heart pumps blood through arteries and veins.',
        keyPoints: [
          { term: 'Oxygen (O2)', meaning: 'हामी सास फेर्दा भित्र लिने जीवनदायी ग्यास' },
          { term: 'Balanced Diet', meaning: 'Carbohydrates, Proteins, Fats, Vitamins, Minerals & Water' },
        ],
        quiz: [
          {
            id: 'g5_sc_1_q1',
            question: 'Which organ pumps blood throughout the human body?',
            options: ['Heart', 'Stomach', 'Kidney'],
            correctIndex: 0,
            explanation: 'The heart pumps blood continuously through blood vessels.',
          },
        ],
      },
      {
        id: 'g5_sc_2',
        number: 2,
        unitLabel: 'Unit 2',
        pageRange: 'Pages 31–62',
        titleNe: 'सरल यन्त्र (Simple Machines), चुम्बक र बिजुली',
        titleEn: 'Simple Machines, Magnetism & Electricity',
        stickers: [
          { stickerId: 'magnet_compass', label: 'Magnet Poles (N–S)', sublabel: 'Attract & Repel' },
          { stickerId: 'electric_circuit', label: 'Simple Circuit', sublabel: 'Cell · Wire · Switch · Bulb' },
        ],
        bodyNe:
          'Simple machines make work easier and faster: Lever (see-saw, scissors), Pulley (drawing water from a well), Wheel & Axle, Inclined Plane, Wedge, and Screw.\n\nMagnets have two poles (North and South): unlike poles attract (N-S) and like poles repel (N-N). Conductors like copper allow electricity to flow.',
        keyPoints: [
          { term: '6 Simple Machines', meaning: 'Lever, Pulley, Wheel & Axle, Inclined plane, Wedge, Screw' },
          { term: 'Insulators', meaning: 'प्लास्टिक, सुक्खा काठ र रबर (बिजुली नबग्ने)' },
        ],
        quiz: [
          {
            id: 'g5_sc_2_q1',
            question: 'Which material is a good conductor of electricity?',
            options: ['Copper wire', 'Rubber', 'Dry plastic'],
            correctIndex: 0,
            explanation: 'Metals like copper allow electric current to flow easily.',
          },
        ],
      },
      {
        id: 'g5_sc_3',
        number: 3,
        unitLabel: 'Unit 3',
        pageRange: 'Pages 63–92',
        titleNe: 'प्रकाश, छाया, सौर्यमण्डल र वातावरण संरक्षण',
        titleEn: 'Light, Shadows, Planets & Environment',
        stickers: [
          { stickerId: 'solar_system_earth', label: '8 Planets', sublabel: 'Sun at the Center' },
          { stickerId: 'plant_leaf_sun', label: 'Ecosystem', sublabel: 'Producers & Consumers' },
        ],
        bodyNe:
          'Light travels in a straight line. Transparent objects (clear glass) let light pass through, while opaque objects (wood, stone) block light and form shadows.\n\nOur Solar System has 8 planets orbiting the Sun: Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, and Neptune.',
        keyPoints: [
          { term: 'Opaque Object', meaning: 'प्रकाश छिर्न नदिने वस्तु (काठ, भित्ता) जसले छाया बनाउँछ' },
          { term: 'Earth', meaning: 'सूर्यबाट तेस्रो स्थानमा रहेको जीवित ग्रह' },
        ],
        quiz: [
          {
            id: 'g5_sc_3_q1',
            question: 'Which is the largest planet in our Solar System?',
            options: ['Jupiter', 'Mars', 'Mercury'],
            correctIndex: 0,
            explanation: 'Jupiter is the largest planet in our Solar System.',
          },
        ],
      },
    ],
  },
  {
    id: 'cdc_g5_social',
    gradeNumber: 5,
    classLabelNe: 'कक्षा ५',
    subjectName: 'Social Studies',
    titleNe: 'सामाजिक अध्ययन तथा मानव मूल्य शिक्षा - कक्षा ५',
    titleEn: 'Social Studies & Human Values - Class 5',
    language: 'ne',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'flag_heritage',
    coverImageUrl: APP_IMAGES.nepaliBookCover,
    chapters: [
      {
        id: 'g5_so_1',
        number: 1,
        unitLabel: 'एकाइ १',
        pageRange: 'पृ. १–३०',
        titleNe: 'मौलिक अधिकार, कर्तव्य र नेपालको संविधान',
        titleEn: 'Rights, Duties & Civic Responsibility',
        stickers: [
          { stickerId: 'democracy_vote', label: 'अधिकार र कर्तव्य', sublabel: 'बाल अधिकार संरक्षण' },
          { stickerId: 'flag_heritage', label: 'राष्ट्रिय एकता', sublabel: 'विविधतामा एकता' },
        ],
        bodyNe:
          'नेपालको संविधानले बालबालिकाको शिक्षा, स्वास्थ्य, सुरक्षा र पहिचानको अधिकार सुनिश्चित गरेको छ। अधिकारसँगै देशको कानुन मान्नु, सार्वजनिक सम्पत्ति जोगाउनु र वातावरण सफा राख्नु हाम्रो कर्तव्य हो।',
        keyPoints: [
          { term: 'बाल अधिकार', meaning: 'बाँच्न पाउने, पढ्न पाउने, सुरक्षा र सहभागिताको अधिकार' },
          { term: 'कर्तव्य', meaning: 'नियम मान्ने, कर तिर्ने र देशको सम्मान गर्ने' },
        ],
        quiz: [
          {
            id: 'g5_so_1_q1',
            question: 'अधिकार र कर्तव्यबीच कस्तो सम्बन्ध हुन्छ?',
            options: ['दुवै एकअर्काका पूरक हुन्', 'अधिकार मात्र चाहिन्छ', 'कुनै सम्बन्ध छैन'],
            correctIndex: 0,
            explanation: 'हामीले आफ्नो कर्तव्य पूरा गरेमा सबैको अधिकार सुरक्षित हुन्छ।',
          },
        ],
      },
      {
        id: 'g5_so_2',
        number: 2,
        unitLabel: 'एकाइ २',
        pageRange: 'पृ. ३१–६०',
        titleNe: 'नेपालका प्रदेशहरू, ऐतिहासिक स्थल र विश्व सम्पदा',
        titleEn: 'Provinces of Nepal & World Heritage Sites',
        stickers: [
          { stickerId: 'nepal_map_regions', label: 'नेपालका ७ प्रदेश', sublabel: 'कोशी देखि सुदूरपश्चिम' },
          { stickerId: 'mountain_everest', label: 'लुम्बिनी र सगरमाथा', sublabel: 'विश्व सम्पदा सूची' },
        ],
        bodyNe:
          'नेपालमा ७ वटा प्रदेश र ७७ जिल्ला छन्: कोशी, मधेश, बागमती, गण्डकी, लुम्बिनी, कर्णाली र सुदूरपश्चिम प्रदेश।\n\nनेपालका विश्व सम्पदा स्थलहरूमा लुम्बिनी (गौतम बुद्धको जन्मस्थल), सगरमाथा राष्ट्रिय निकुञ्ज, चितवन राष्ट्रिय निकुञ्ज र काठमाडौँ उपत्यकाका ऐतिहासिक दरबार क्षेत्र पर्दछन्।',
        keyPoints: [
          { term: 'लुम्बिनी', meaning: 'शान्तिका अग्रदूत गौतम बुद्धको जन्मभूमि' },
          { term: '७ प्रदेश', meaning: 'नेपालको संघीय प्रशासनिक विभाजन' },
        ],
        quiz: [
          {
            id: 'g5_so_2_q1',
            question: 'नेपालमा जम्मा कतिवटा प्रदेश रहेका छन्?',
            options: ['७ प्रदेश', '५ प्रदेश', '१४ प्रदेश'],
            correctIndex: 0,
            explanation: 'नेपालको संविधानअनुसार ७ वटा प्रदेश र ७७ वटा जिल्ला छन्।',
          },
        ],
      },
      {
        id: 'g5_so_3',
        number: 3,
        unitLabel: 'एकाइ ३',
        pageRange: 'पृ. ६१–९२',
        titleNe: 'नक्सा कार्य, नेपालको गौरव र डिजिटल नागरिकता',
        titleEn: 'Map Work, National Pride & Safe Digital Citizen',
        stickers: [
          { stickerId: 'nepal_map_regions', label: 'नक्सा र मापन', sublabel: 'सङ्केत र रङ प्रयोग' },
          { stickerId: 'democracy_vote', label: 'जिम्मेवार नागरिक', sublabel: 'सहयोग र अनुशासन' },
        ],
        bodyNe:
          'नेपालको नक्सामा हिमाललाई खैरो/सेतो, पहाडलाई हल्का पहेंलो/हरियो र तराईलाई हरियो रङले देखाइन्छ। निलो रङले नदी र ताल जनाउँछ।\n\nडिजिटल युगमा इन्टरनेट र कम्प्युटर प्रयोग गर्दा आफ्नो व्यक्तिगत पासवर्ड सुरक्षित राख्नु र सभ्य भाषा बोल्नु असल डिजिटल नागरिकको गुण हो।',
        keyPoints: [
          { term: 'नक्साका तत्त्व', meaning: 'शीर्षक, दिशा (उत्तर), स्केल र सङ्केत सूचक' },
          { term: 'सगरमाथा र बुद्ध', meaning: 'विश्वभर नेपाल चिनाउने गौरवशाली पहिचान' },
        ],
        quiz: [
          {
            id: 'g5_so_3_q1',
            question: 'भौगोलिक नक्सामा नदी, ताल र पानीको भाग कुन रङले देखाइन्छ?',
            options: ['निलो', 'रातो', 'कालो'],
            correctIndex: 0,
            explanation: 'नक्सामा पानीका स्रोतहरू सधैँ निलो रङले देखाइन्छ।',
          },
        ],
      },
    ],
  },
];
