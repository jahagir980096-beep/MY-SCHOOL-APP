import type { CdcBundledBook } from './cdcTextbookTypes';
import { APP_IMAGES } from './subjectIcons';

export const CDC_SEC_BUNDLED_BOOKS: CdcBundledBook[] = [
  // ======================== कक्षा ९ (Grade 9) ========================
  {
    id: 'cdc_g9_nepali',
    gradeNumber: 9,
    classLabelNe: 'कक्षा ९',
    subjectName: 'Nepali',
    titleNe: 'नेपाली - कक्षा ९',
    titleEn: 'Nepali - Class 9',
    language: 'ne',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'story_library',
    coverImageUrl: APP_IMAGES.nepaliBookCover,
    chapters: [
      {
        id: 'g9_ne_1',
        number: 1,
        unitLabel: 'पाठ १',
        pageRange: 'पृ. १–२६',
        titleNe: 'साहित्य विधा, विवेचना र छन्द परिचय',
        titleEn: 'Literary Analysis, Metre & Critical Reading',
        stickers: [
          { stickerId: 'story_library', label: 'नेपाली साहित्य', sublabel: 'कविता · निबन्ध · कथा' },
          { stickerId: 'mountain_everest', label: 'सन्दर्भ र भाव', sublabel: 'विवेचनात्मक उत्तर' },
        ],
        bodyNe:
          'माध्यमिक तह (कक्षा ९) मा कविता, कथा, निबन्ध, नाटक र जीवनी विधाको गहन अध्ययन गरिन्छ। विवेचनात्मक उत्तर लेख्दा पाठको मूल विचार, पात्रको चरित्रचित्रण र समाजसँगको सम्बन्ध स्पष्ट पारिन्छ।',
        keyPoints: [
          { term: 'चरित्रचित्रण', meaning: 'पात्रका गुण, दोष र भूमिकाको विश्लेषण' },
          { term: 'अलंकार र रस', meaning: 'काव्यलाई सुन्दर र भावपूर्ण बनाउने तत्व' },
        ],
        quiz: [
          {
            id: 'g9_ne_1_q1',
            question: 'कुनै कथाको मुख्य सन्देश र पात्रको गुण–दोष केलाउने प्रक्रियालाई के भनिन्छ?',
            options: ['विवेचना / समीक्षा', 'अक्षर चिन्ने', 'श्रुतिलेखन'],
            correctIndex: 0,
            explanation: 'गहन विश्लेषण र मूल्याङ्कनलाई विवेचना वा समीक्षा भनिन्छ।',
          },
        ],
      },
      {
        id: 'g9_ne_2',
        number: 2,
        unitLabel: 'पाठ २',
        pageRange: 'पृ. २७–५४',
        titleNe: 'व्याकरण: पदसङ्गति, वाक्य परिवर्तन र समास',
        titleEn: 'Grammar: Agreement, Clause Conversion & Compounds',
        stickers: [
          { stickerId: 'grammar_parts', label: 'पदसङ्गति', sublabel: 'लिङ्ग · वचन · पुरुष · आदर' },
          { stickerId: 'matra_book_pen', label: 'समास र विग्रह', sublabel: 'द्वन्द्व · तत्पुरुष · बहुव्रीहि' },
        ],
        bodyNe:
          'पदसङ्गतिमा कर्ताको लिङ्ग, वचन, पुरुष र आदरअनुसार क्रियापद मिल्नुपर्छ:\n• सामान्य आदर: भाइ पढ्छ। • मध्यम आदर: दाजु पढ्नुहुन्छ। • उच्च आदर: गुरुआमा पढाउनुहुन्छ।\nसमास उदाहरण: आमा र बुबा = आमाबुबा (द्वन्द्व), निलो कमल = नीलकमल (कर्मधारय)।',
        keyPoints: [
          { term: 'पदसङ्गति', meaning: 'वाक्यका पदहरूबीच व्याकरणिक मेल' },
          { term: 'अर्थ परिवर्तन', meaning: 'उखान–टुक्का र पारिभाषिक शब्द प्रयोग' },
        ],
        quiz: [
          {
            id: 'g9_ne_2_q1',
            question: '"माता र पिता" समस्त शब्द कुन समासको उदाहरण हो?',
            options: ['द्वन्द्व समास', 'द्विगु समास', 'अव्ययीभाव'],
            correctIndex: 0,
            explanation: 'दुवै पद प्रधान भई "र" संयोजक लोप हुने समास द्वन्द्व हो (मातापिता)।',
          },
        ],
      },
      {
        id: 'g9_ne_3',
        number: 3,
        unitLabel: 'पाठ ३',
        pageRange: 'पृ. ५५–८२',
        titleNe: 'बुँदा टिपोट, सारांश र सम्पादकीय/वादविवाद लेखन',
        titleEn: 'Note-making, Summary & Debate Writing',
        stickers: [
          { stickerId: 'matra_book_pen', label: 'सारांश लेखन', sublabel: '१/३ शब्द सीमा' },
          { stickerId: 'democracy_vote', label: 'वादविवाद सीप', sublabel: 'तर्क र प्रमाण' },
        ],
        bodyNe:
          'अनुच्छेदबाट मुख्य ४ बुँदा टिप्दा प्रत्येक बुँदा छोटा र एउटै काल/ढाँचामा असमापिका क्रिया वा नामिक रूपमा लेखिन्छ। सारांश लेख्दा एक-तिहाइ शब्दमा शीर्षक सहित लेख्नुपर्छ।',
        keyPoints: [
          { term: 'शीर्षक चयन', meaning: 'अनुच्छेदको केन्द्रीय भाव झल्काउने छोटो नाम' },
          { term: 'उद्देश्य', meaning: 'अनावश्यक उदाहरण र दोहोरिएका कुरा हटाउनु' },
        ],
        quiz: [
          {
            id: 'g9_ne_3_q1',
            question: 'सारांश लेखनमा कस्ता विवरण हटाउनुपर्छ?',
            options: ['अनावश्यक उदाहरण र उखान विस्तार', 'मुख्य विषयवस्तु', 'शीर्षक'],
            correctIndex: 0,
            explanation: 'सारांशमा मुख्य विचार मात्र राखी लामा उदाहरण हटाइन्छ।',
          },
        ],
      },
    ],
  },
  {
    id: 'cdc_g9_math',
    gradeNumber: 9,
    classLabelNe: 'कक्षा ९',
    subjectName: 'Mathematics',
    titleNe: 'Mathematics - कक्षा ९',
    titleEn: 'Mathematics - Class 9',
    language: 'en',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'algebra_balance',
    coverImageUrl: APP_IMAGES.mathTablesCover,
    chapters: [
      {
        id: 'g9_ma_1',
        number: 1,
        unitLabel: 'Unit 1',
        pageRange: 'Pages 1–38',
        titleNe: 'समूह गणना, कर–छुट र चक्रीय ब्याज',
        titleEn: 'Set Cardinality, Taxation & Compound Interest',
        stickers: [
          { stickerId: 'fractions_pie', label: 'n(A∪B) Formula', sublabel: 'n(A)+n(B)-n(A∩B)' },
          { stickerId: 'nepal_coins', label: 'Tax & Interest', sublabel: 'Income Tax & Commission' },
        ],
        bodyNe:
          '• Cardinality Formula: n(A ∪ B) = n(A) + n(B) - n(A ∩ B), and n(U) = n(A ∪ B) + n(A ∪ B)′.\n• Home/Utility Arithmetic: VAT, income tax slabs, commission, and household electricity/water tariff calculation.',
        keyPoints: [
          { term: 'Only A: n₀(A)', meaning: 'n(A) - n(A ∩ B)' },
          { term: 'Net Salary', meaning: 'Total Income - Tax / Deductions' },
        ],
        quiz: [
          {
            id: 'g9_ma_1_q1',
            question: 'If n(A) = 25, n(B) = 20, and n(A ∩ B) = 5, find n(A ∪ B):',
            options: ['40', '45', '50'],
            correctIndex: 0,
            explanation: '25 + 20 - 5 = 40.',
          },
        ],
      },
      {
        id: 'g9_ma_2',
        number: 2,
        unitLabel: 'Unit 2',
        pageRange: 'Pages 39–80',
        titleNe: 'बीजगणित: करणी (Surds), घाताङ्क र द्विघात समीकरण',
        titleEn: 'Indices, Quadratic Equations & Prism Mensuration',
        stickers: [
          { stickerId: 'algebra_balance', label: 'ax² + bx + c = 0', sublabel: 'Quadratic Equations' },
          { stickerId: 'shapes_geometry', label: 'Prism & Cylinder', sublabel: 'CSA · TSA · Volume' },
        ],
        bodyNe:
          '• Surds: √12 = √(4 × 3) = 2√3. Rationalize 1/√a by multiplying numerator and denominator by √a.\n• Cylinder formulas: Curved Surface Area = 2πrh, Total Surface Area = 2πr(r + h), Volume = πr²h.',
        keyPoints: [
          { term: 'TSA of Cylinder', meaning: '2πr(r + h)' },
          { term: 'Volume of Prism', meaning: 'Area of Cross-section × Height' },
        ],
        quiz: [
          {
            id: 'g9_ma_2_q1',
            question: 'Simplify √45 in simplest radical (surd) form:',
            options: ['3√5', '5√3', '9√5'],
            correctIndex: 0,
            explanation: '√45 = √(9 × 5) = 3√5.',
          },
        ],
      },
      {
        id: 'g9_ma_3',
        number: 3,
        unitLabel: 'Unit 3',
        pageRange: 'Pages 81–120',
        titleNe: 'साध्यहरू (Theorems), त्रिकोणमिति र सम्भाव्यता',
        titleEn: 'Geometry Theorems, Trigonometry Ratios & Probability',
        stickers: [
          { stickerId: 'trigonometry_ladder', label: 'sin · cos · tan', sublabel: 'SOH · CAH · TOA' },
          { stickerId: 'triangle_angles', label: 'Circle & Triangle', sublabel: 'Mid-point & Parallelogram Theorems' },
        ],
        bodyNe:
          'Right-angled Trigonometry ratios (with angle θ):\n• sin θ = p / h (Opposite / Hypotenuse)\n• cos θ = b / h (Adjacent / Hypotenuse)\n• tan θ = p / b (Opposite / Adjacent)\nProbability of event E: P(E) = n(E) / n(S), always between 0 and 1.',
        keyPoints: [
          { term: 'sin 30°', meaning: '1/2 (0.5)' },
          { term: 'tan 45°', meaning: '1' },
        ],
        quiz: [
          {
            id: 'g9_ma_3_q1',
            question: 'In a right triangle, what is the value of tan 45°?',
            options: ['1', '0', '√3'],
            correctIndex: 0,
            explanation: 'At 45°, perpendicular equals base (p = b), so tan 45° = p/b = 1.',
          },
        ],
      },
    ],
  },
  {
    id: 'cdc_g9_science',
    gradeNumber: 9,
    classLabelNe: 'कक्षा ९',
    subjectName: 'Science & Technology',
    titleNe: 'Science and Technology - कक्षा ९',
    titleEn: 'Science and Technology - Class 9',
    language: 'en',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'science_lab',
    coverImageUrl: APP_IMAGES.scienceBookCover,
    chapters: [
      {
        id: 'g9_sc_1',
        number: 1,
        unitLabel: 'Unit 1',
        pageRange: 'Pages 1–42',
        titleNe: 'न्युटनका चालका नियम, गुरुत्वाकर्षण र कार्य–ऊर्जा',
        titleEn: "Newton's Laws of Motion, Gravity & Machines",
        stickers: [
          { stickerId: 'solar_system_earth', label: "Newton's 3 Laws", sublabel: 'F = ma · Action = Reaction' },
          { stickerId: 'science_lab', label: 'MA · VR · Efficiency', sublabel: 'η = (MA / VR) × 100%' },
        ],
        bodyNe:
          "• Newton's 1st Law (Inertia): A body stays at rest or uniform motion unless acted on by an external force.\n• 2nd Law: Force F = mass × acceleration (F = ma).\n• 3rd Law: Every action has an equal and opposite reaction.\n• Mechanical Advantage (MA) = Load / Effort; Efficiency η = (MA / VR) × 100%.",
        keyPoints: [
          { term: 'Unit of Force', meaning: '1 Newton = 1 kg·m/s²' },
          { term: 'Ideal Machine', meaning: 'Efficiency = 100% (frictionless)' },
        ],
        quiz: [
          {
            id: 'g9_sc_1_q1',
            question: 'How much force gives a 5 kg mass an acceleration of 2 m/s²?',
            options: ['10 N', '2.5 N', '7 N'],
            correctIndex: 0,
            explanation: 'F = m × a = 5 × 2 = 10 N.',
          },
        ],
      },
      {
        id: 'g9_sc_2',
        number: 2,
        unitLabel: 'Unit 2',
        pageRange: 'Pages 43–84',
        titleNe: 'विद्युत् नियम (Ohm’s Law), रासायनिक बन्धन र ग्यासहरू',
        titleEn: "Ohm's Law, Chemical Bonding & Gases",
        stickers: [
          { stickerId: 'electric_circuit', label: 'V = I × R', sublabel: "Ohm's Law & Circuits" },
          { stickerId: 'science_lab', label: 'Ionic & Covalent', sublabel: 'Octet Rule & Valency' },
        ],
        bodyNe:
          "Ohm's Law: At constant temperature, potential difference (V) is directly proportional to current (I): V = I × R (Voltage = Current × Resistance in Ohms Ω).\nChemical Bonds: Electrovalent (Ionic, transfer of electrons like NaCl) and Covalent (sharing electrons like H₂O, CH₄).",
        keyPoints: [
          { term: 'Unit of Resistance', meaning: 'Ohm (Ω)' },
          { term: 'Valency', meaning: 'Combining capacity of an element' },
        ],
        quiz: [
          {
            id: 'g9_sc_2_q1',
            question: 'If current I = 2 A flows through a 6 Ω resistor, what is the voltage V?',
            options: ['12 V', '3 V', '8 V'],
            correctIndex: 0,
            explanation: 'By Ohm’s Law: V = I × R = 2 × 6 = 12 V.',
          },
        ],
      },
      {
        id: 'g9_sc_3',
        number: 3,
        unitLabel: 'Unit 3',
        pageRange: 'Pages 85–128',
        titleNe: 'वर्गीकरण (Taxonomy), मानव स्नायु प्रणाली र ब्रह्माण्ड',
        titleEn: 'Classification of Organisms, Nervous System & Universe',
        stickers: [
          { stickerId: 'human_body_heart', label: 'Human Nervous System', sublabel: 'Brain · Spinal Cord · Nerves' },
          { stickerId: 'plant_leaf_sun', label: '5 Kingdoms', sublabel: 'Monera to Animalia' },
        ],
        bodyNe:
          'Whittaker classified living beings into 5 Kingdoms: Monera (bacteria), Protista (amoeba), Fungi (mushroom), Plantae, and Animalia.\nThe human nervous system consists of Central Nervous System (Brain & Spinal Cord), Peripheral Nervous System, and Autonomic Nervous System.',
        keyPoints: [
          { term: 'Neuron', meaning: 'Structural and functional unit of the nervous system' },
          { term: 'Bryophyta', meaning: 'Amphibians of the plant kingdom (mosses)' },
        ],
        quiz: [
          {
            id: 'g9_sc_3_q1',
            question: 'What is the basic structural unit of the nervous system?',
            options: ['Neuron', 'Nephron', 'Alveolus'],
            correctIndex: 0,
            explanation: 'Neurons transmit electrical nerve impulses throughout the body.',
          },
        ],
      },
    ],
  },
  {
    id: 'cdc_g9_social',
    gradeNumber: 9,
    classLabelNe: 'कक्षा ९',
    subjectName: 'Social Studies',
    titleNe: 'सामाजिक अध्ययन - कक्षा ९',
    titleEn: 'Social Studies - Class 9',
    language: 'ne',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'democracy_vote',
    coverImageUrl: APP_IMAGES.nepaliBookCover,
    chapters: [
      {
        id: 'g9_so_1',
        number: 1,
        unitLabel: 'एकाइ १',
        pageRange: 'पृ. १–३५',
        titleNe: 'मानव विकास सूचकाङ्क (HDI) र सामाजिक रूपान्तरण',
        titleEn: 'Human Development Index & Social Reform',
        stickers: [
          { stickerId: 'graph_chart', label: 'HDI मापन', sublabel: 'स्वास्थ्य · शिक्षा · आय' },
          { stickerId: 'democracy_vote', label: 'नागरिक सचेतना', sublabel: 'सामाजिक कुप्रथा अन्त्य' },
        ],
        bodyNe:
          'मानव विकास सूचकाङ्क (HDI) तीन प्रमुख आधारमा मापन गरिन्छ: औसत आयु (स्वास्थ्य), साक्षरता दर (शिक्षा) र प्रतिव्यक्ति आय (जीवनस्तर)। सामाजिक सचेतनाले बालविवाह, दाइजो र विभेद अन्त्य गर्न मद्दत गर्छ।',
        keyPoints: [
          { term: 'HDI का ३ आधार', meaning: 'स्वास्थ्य, शिक्षा र प्रतिव्यक्ति आम्दानी' },
          { term: 'समाज कल्याण', meaning: 'असहाय, ज्येष्ठ नागरिक र बालबालिकाको संरक्षण' },
        ],
        quiz: [
          {
            id: 'g9_so_1_q1',
            question: 'मानव विकास सूचकाङ्क (HDI) मापन गर्ने मुख्य आधारमा कुन पर्दछ?',
            options: ['स्वास्थ्य, शिक्षा र आय', 'केवल जनसङ्ख्या', 'भूगोल मात्र'],
            correctIndex: 0,
            explanation: 'UNDP ले स्वास्थ्य, शिक्षा र आयका आधारमा HDI गणना गर्छ।',
          },
        ],
      },
      {
        id: 'g9_so_2',
        number: 2,
        unitLabel: 'एकाइ २',
        pageRange: 'पृ. ३६–७४',
        titleNe: 'नेपालको संविधान २०७२ का मुख्य विशेषता र मौलिक हक',
        titleEn: 'Constitution of Nepal 2072 & Fundamental Rights',
        stickers: [
          { stickerId: 'democracy_vote', label: 'संविधान २०७२', sublabel: '३१ मौलिक हक' },
          { stickerId: 'flag_heritage', label: 'सङ्घीय लोकतन्त्र', sublabel: 'समानुपातिक समावेशी' },
        ],
        bodyNe:
          'नेपालको संविधान २०७२ को भाग ३ (धारा १६ देखि ४६) मा ३१ वटा मौलिक हकको व्यवस्था छ, जस्तै: सम्मानपूर्वक बाँच्न पाउने हक, स्वतन्त्रताको हक, समानताको हक, शिक्षा सम्बन्धी हक र बालबालिकाको हक।',
        keyPoints: [
          { term: 'भाग ३ (धारा १६–४६)', meaning: 'नेपाली नागरिकका ३१ वटा मौलिक हक' },
          { term: 'संविधान दिवस', meaning: 'असोज ३ गते' },
        ],
        quiz: [
          {
            id: 'g9_so_2_q1',
            question: 'नेपालको संविधान २०७२ मा कतिवटा मौलिक हकको व्यवस्था गरिएको छ?',
            options: ['३१ वटा', '१५ वटा', '७ वटा'],
            correctIndex: 0,
            explanation: 'संविधानको भाग ३ मा ३१ मौलिक हक उल्लेख छन्।',
          },
        ],
      },
      {
        id: 'g9_so_3',
        number: 3,
        unitLabel: 'एकाइ ३',
        pageRange: 'पृ. ७५–११२',
        titleNe: 'औद्योगिक क्रान्ति, पुनर्जागरण र नेपालको वैदेशिक व्यापार',
        titleEn: 'Renaissance, Industrial Revolution & Foreign Trade',
        stickers: [
          { stickerId: 'nepal_coins', label: 'आयात र निर्यात', sublabel: 'व्यापार घाटा न्यूनीकरण' },
          { stickerId: 'nepal_map_regions', label: 'भौगोलिक नक्सा', sublabel: 'आँकडा विश्लेषण' },
        ],
        bodyNe:
          'पुनर्जागरण (Renaissance) युरोपमा १४औँ–१६औँ शताब्दीमा कला र विज्ञानको पुनरुत्थान थियो। स्वदेशी वस्तु उत्पादन बढाई निर्यात प्रवर्द्धन गर्दा देशको व्यापार घाटा घट्छ।',
        keyPoints: [
          { term: 'व्यापार सन्तुलन', meaning: 'निर्यात र आयातबीचको अनुपात' },
          { term: 'औद्योगिक क्रान्ति', meaning: '१८औँ शताब्दीमा बेलायतबाट सुरु भएको यान्त्रिक क्रान्ति' },
        ],
        quiz: [
          {
            id: 'g9_so_3_q1',
            question: 'नेपालमा निर्यात बढाएर के घटाउन सकिन्छ?',
            options: ['व्यापार घाटा', 'आम्दानी', 'रोजगारी'],
            correctIndex: 0,
            explanation: 'स्वदेशी उत्पादन निर्यात गर्दा आयात–निर्यातबीचको व्यापार घाटा घट्छ।',
          },
        ],
      },
    ],
  },

  // ======================== कक्षा १० (Grade 10 - SEE) ========================
  {
    id: 'cdc_g10_nepali',
    gradeNumber: 10,
    classLabelNe: 'कक्षा १०',
    subjectName: 'Nepali',
    titleNe: 'नेपाली - कक्षा १०',
    titleEn: 'Nepali - Class 10 (SEE)',
    language: 'ne',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'story_library',
    coverImageUrl: APP_IMAGES.nepaliBookCover,
    chapters: [
      {
        id: 'g10_ne_1',
        number: 1,
        unitLabel: 'पाठ १ (SEE)',
        pageRange: 'पृ. १–३२',
        titleNe: 'माध्यमिक साहित्य विवेचना, रस–छन्द र सन्दर्भ व्याख्या',
        titleEn: 'SEE Literature Analysis & Critical Appreciation',
        stickers: [
          { stickerId: 'story_library', label: 'SEE साहित्य खण्ड', sublabel: 'उपन्यास · कथा · निबन्ध' },
          { stickerId: 'mountain_everest', label: 'सन्दर्भ व्याख्या', sublabel: 'उच्च अङ्क लेखन विधि' },
        ],
        bodyNe:
          'SEE परीक्षामा सन्दर्भ सहित व्याख्या लेख्दा: (१) पाठ र लेखकको परिचय, (२) उद्धृत अंशको स्पष्ट र गहन अर्थ, र (३) भाषाशैली तथा सन्देश गरी तीन अनुच्छेदमा लेख्नुपर्छ।',
        keyPoints: [
          { term: 'विवेचनात्मक उत्तर', meaning: 'आलोचनात्मक तर्क र पाठको उदाहरण सहित उत्तर' },
          { term: 'वाङ्मय', meaning: 'नेपाली भाषा र साहित्यको समग्र भण्डार' },
        ],
        quiz: [
          {
            id: 'g10_ne_1_q1',
            question: 'सन्दर्भ सहित व्याख्याको पहिलो अनुच्छेदमा के लेखिन्छ?',
            options: ['पाठ, विधा र लेखकको परिचय', 'कथाको अन्त्य', 'शब्दार्थ सूची'],
            correctIndex: 0,
            explanation: 'पहिलो अनुच्छेदमा सन्दर्भ (कहाँबाट र कसको रचना हो) स्पष्ट लेखिन्छ।',
          },
        ],
      },
      {
        id: 'g10_ne_2',
        number: 2,
        unitLabel: 'पाठ २ (SEE)',
        pageRange: 'पृ. ३३–६८',
        titleNe: 'SEE व्याकरण: काल–पक्ष, भाव, वाच्य र पदवर्ग',
        titleEn: 'SEE Grammar: Aspect, Mood, Voice & Syntax',
        stickers: [
          { stickerId: 'grammar_parts', label: 'काल र पक्ष', sublabel: 'सामान्य · अपूर्ण · पूर्ण · अज्ञात' },
          { stickerId: 'matra_book_pen', label: 'उक्ति परिवर्तन', sublabel: 'प्रत्यक्ष ↔ अप्रत्यक्ष' },
        ],
        bodyNe:
          'भूतकालका पक्षहरू:\n• सामान्य भूत: उसले पढ्यो।\n• अपूर्ण भूत: ऊ पढ्दै थियो।\n• पूर्ण भूत: उसले पढेको थियो।\n• अज्ञात भूत: उसले पढेछ।\n• अभ्यस्त भूत: ऊ सधैँ पढ्थ्यो।\nभाव (Mood): सामान्य, आज्ञार्थ, इच्छार्थ र सम्भावनार्थ।',
        keyPoints: [
          { term: 'प्रत्यक्ष उक्ति', meaning: 'वक्ताको भनाइलाई जस्ताको तस्तै उद्धरण चिन्ह ("...") भित्र राख्नु' },
          { term: 'संयुक्त वाक्य', meaning: 'र, तर, अनि, वा, तर पनि ले जोडिएको वाक्य' },
        ],
        quiz: [
          {
            id: 'g10_ne_2_q1',
            question: '"ऊ बिहानै हिँडेछ" वाक्य कुन भूतकालको पक्ष हो?',
            options: ['अज्ञात भूत', 'पूर्ण भूत', 'अभ्यस्त भूत'],
            correctIndex: 0,
            explanation: '"एछ" प्रत्ययले अज्ञात भूत जनाउँछ।',
          },
        ],
      },
      {
        id: 'g10_ne_3',
        number: 3,
        unitLabel: 'पाठ ३ (SEE)',
        pageRange: 'पृ. ६९–९८',
        titleNe: 'व्यावहारिक लेखन: समालोचना, वक्तृता, चिठी र निबन्ध',
        titleEn: 'Applied Writing: Review, Speech & Essays',
        stickers: [
          { stickerId: 'matra_book_pen', label: 'सार लेखन र बुँदा', sublabel: 'SEE पूर्ण अभ्यास' },
          { stickerId: 'democracy_vote', label: 'व्यावहारिक लेखन', sublabel: 'निवेदन · विज्ञप्ति · विज्ञापन' },
        ],
        bodyNe:
          'SEE व्यावहारिक लेखनमा निमन्त्रणा, बधाई/समवेदना, विज्ञापन, सूचना, घरायसी/कार्यालयीय चिठी र तार्किक निबन्ध सोधिन्छ। स्पष्ट ढाँचा, मिति, विषय, शुद्ध वर्णविन्यास र सन्तुलित समय व्यवस्थापनले पूरा अङ्क प्राप्त हुन्छ।',
        keyPoints: [
          { term: 'निबन्ध संरचना', meaning: 'आदि (भूमिका) + मध्य (विस्तार) + अन्त्य (निष्कर्ष)' },
          { term: 'वर्णविन्यास', meaning: 'श/ष/स, ब/व र ह्रस्व/दीर्घ शुद्धता' },
        ],
        quiz: [
          {
            id: 'g10_ne_3_q1',
            question: 'कुनै निबन्धलाई प्रभावकारी बनाउन मुख्यतः कति चरणमा बाँडेर लेखिन्छ?',
            options: ['३ चरण (आदि, मध्य, अन्त्य)', '१ चरण मात्र', '५ शीर्षक अलगअलग'],
            correctIndex: 0,
            explanation: 'उत्कृष्ट निबन्ध भूमिका, मुख्य भाग र निष्कर्ष गरी ३ खण्डमा लेखिन्छ।',
          },
        ],
      },
    ],
  },
  {
    id: 'cdc_g10_english',
    gradeNumber: 10,
    classLabelNe: 'कक्षा १०',
    subjectName: 'English',
    titleNe: 'English - कक्षा १०',
    titleEn: 'English - Class 10 (SEE)',
    language: 'en',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'grammar_parts',
    coverImageUrl: APP_IMAGES.englishBookCover,
    chapters: [
      {
        id: 'g10_en_1',
        number: 1,
        unitLabel: 'Unit 1 (SEE)',
        pageRange: 'Pages 1–36',
        titleNe: 'SEE Grammar Mastery: Voice, Speech & Conditionals',
        titleEn: 'Voice, Reported Speech & Type 3 Conditionals',
        stickers: [
          { stickerId: 'grammar_parts', label: 'SEE Grammar Rules', sublabel: 'Voice · Speech · Tags · Concord' },
          { stickerId: 'story_library', label: 'Conditionals Type 1–3', sublabel: 'had + V3 ... would have + V3' },
        ],
        bodyNe:
          '• Third Conditional (Unreal Past): "If he had worked harder, he would have passed." (If + had + V3, ... would have + V3).\n• Subject-Verb Agreement (Concord): "Either Sita or her friends are coming." "The number of students is growing." "Each of the boys has a book."',
        keyPoints: [
          { term: 'Neither/Either ... nor/or', meaning: 'Verb agrees with the nearer subject' },
          { term: 'Passive of Modals', meaning: 'can/should/must + be + V3' },
        ],
        quiz: [
          {
            id: 'g10_en_1_q1',
            question: 'Choose correct verb: "Each of the girls ___ won a prize."',
            options: ['has', 'have', 'were'],
            correctIndex: 0,
            explanation: '"Each of + plural noun" always takes a singular verb ("has").',
          },
        ],
      },
      {
        id: 'g10_en_2',
        number: 2,
        unitLabel: 'Unit 2 (SEE)',
        pageRange: 'Pages 37–72',
        titleNe: 'Unseen Reading Passage & Vocabulary Techniques',
        titleEn: 'Reading Comprehension & Context Clues',
        stickers: [
          { stickerId: 'story_library', label: 'Seen & Unseen Passages', sublabel: 'Skimming & Scanning' },
          { stickerId: 'matra_book_pen', label: 'Vocabulary Tips', sublabel: 'Prefix · Root · Suffix' },
        ],
        bodyNe:
          'Skimming means reading quickly for the overall main idea. Scanning means searching for specific numbers, dates, or names.\nFor True / False / Not Given: rely strictly on facts inside the passage, not outside guesses.',
        keyPoints: [
          { term: 'Skimming', meaning: 'अनुच्छेदको मुख्य विषय छिट्टै बुझ्न पढ्ने तरिका' },
          { term: 'Scanning', meaning: 'विशेष शब्द, मिति वा नाम छिट्टै खोज्ने तरिका' },
        ],
        quiz: [
          {
            id: 'g10_en_2_q1',
            question: 'Reading quickly just to find a specific date or name is called:',
            options: ['Scanning', 'Skimming', 'Proofreading'],
            correctIndex: 0,
            explanation: 'Scanning locates specific facts quickly without reading every word.',
          },
        ],
      },
      {
        id: 'g10_en_3',
        number: 3,
        unitLabel: 'Unit 3 (SEE)',
        pageRange: 'Pages 73–110',
        titleNe: 'Guided & Free Writing: Email, Review & Essay',
        titleEn: 'Book/Film Review, Formal Email & Argumentative Essay',
        stickers: [
          { stickerId: 'democracy_vote', label: 'Formal Writing', sublabel: 'Essay · Email · CV' },
          { stickerId: 'greetings_namaste', label: 'Book Review', sublabel: 'Summary & Recommendation' },
        ],
        bodyNe:
          'In SEE Writing tasks: organize ideas into clear paragraphs with cohesive linkers (Firstly, Moreover, However, Consequently, In conclusion). For a CV/Resume, list Personal Details, Objective, Academic Qualification, Skills, and References.',
        keyPoints: [
          { term: 'Linkers', meaning: 'Furthermore, However, Therefore, In summary' },
          { term: 'Book Review', meaning: 'Title, Author, Plot overview (no spoilers), Strengths, Recommendation' },
        ],
        quiz: [
          {
            id: 'g10_en_3_q1',
            question: 'Which linker introduces a contrasting point?',
            options: ['However', 'Moreover', 'Similarly'],
            correctIndex: 0,
            explanation: '"However" shows contrast between two ideas.',
          },
        ],
      },
    ],
  },
  {
    id: 'cdc_g10_math',
    gradeNumber: 10,
    classLabelNe: 'कक्षा १०',
    subjectName: 'Mathematics',
    titleNe: 'Mathematics - कक्षा १०',
    titleEn: 'Mathematics - Class 10 (SEE)',
    language: 'en',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'trigonometry_ladder',
    coverImageUrl: APP_IMAGES.mathTablesCover,
    chapters: [
      {
        id: 'g10_ma_1',
        number: 1,
        unitLabel: 'Unit 1 (SEE)',
        pageRange: 'Pages 1–42',
        titleNe: 'चक्रीय ब्याज (CI), मुद्रा विनिमय र जनसङ्ख्या वृद्धि',
        titleEn: 'Compound Interest, Money Exchange & Population Growth',
        stickers: [
          { stickerId: 'nepal_coins', label: 'CI = P[(1+R/100)^T - 1]', sublabel: 'Compound Interest' },
          { stickerId: 'graph_chart', label: 'Population Growth', sublabel: 'Pt = P(1 + R/100)^T' },
        ],
        bodyNe:
          '• Annual Compound Interest: CA = P(1 + R/100)^T; CI = CA - P.\n• Half-yearly CI: CA = P(1 + R/200)^(2T).\n• Compound Depreciation (machine value drop): V_t = V₀(1 - R/100)^T.',
        exampleBox: {
          title: 'Key SEE Comparison',
          content: 'Growth / Interest uses (+ R/100)^T\nDepreciation uses (- R/100)^T',
        },
        keyPoints: [
          { term: 'Half-yearly CI', meaning: 'दर आधा (R/2) र समय दोब्बर (2T) हुन्छ' },
          { term: 'Currency Exchange', meaning: 'Bank buying rate vs selling rate' },
        ],
        quiz: [
          {
            id: 'g10_ma_1_q1',
            question: 'Which formula models depreciation of a vehicle over T years?',
            options: ['V₀(1 - R/100)^T', 'V₀(1 + R/100)^T', 'P × T × R / 100'],
            correctIndex: 0,
            explanation: 'Depreciation reduces value annually using (1 - R/100)^T.',
          },
        ],
      },
      {
        id: 'g10_ma_2',
        number: 2,
        unitLabel: 'Unit 2 (SEE)',
        pageRange: 'Pages 43–88',
        titleNe: 'पिरामिड, सोली (Cone), गोला र ज्यामितीय साध्यहरू',
        titleEn: 'Pyramid, Cone, Sphere & Circle Theorems',
        stickers: [
          { stickerId: 'shapes_geometry', label: 'Cone · Sphere · Pyramid', sublabel: 'V(Sphere) = (4/3)πr³' },
          { stickerId: 'triangle_angles', label: 'Circle Theorems', sublabel: 'Central = 2 × Inscribed' },
        ],
        bodyNe:
          '• Square Pyramid: Volume = (1/3)a²h; TSA = a² + 2al (slant height l = √(h² + (a/2)²)).\n• Cone: CSA = πrl; TSA = πr(r + l); Volume = (1/3)πr²h.\n• Circle Theorems: Central angle is double the standing inscribed angle on the same arc; opposite angles of a cyclic quadrilateral add up to 180°.',
        keyPoints: [
          { term: 'Cyclic Quadrilateral', meaning: 'Opposite angles sum to 180° (∠A + ∠C = 180°)' },
          { term: 'Volume of Cone', meaning: '(1/3)πr²h' },
        ],
        quiz: [
          {
            id: 'g10_ma_2_q1',
            question: 'If central angle on arc AB is 100°, what is the inscribed angle on the same arc?',
            options: ['50°', '200°', '100°'],
            correctIndex: 0,
            explanation: 'The inscribed angle is half of the central angle on the same arc.',
          },
        ],
      },
      {
        id: 'g10_ma_3',
        number: 3,
        unitLabel: 'Unit 3 (SEE)',
        pageRange: 'Pages 89–132',
        titleNe: 'उचाइ र दूरी (Trigonometry) तथा तथ्याङ्क–सम्भाव्यता',
        titleEn: 'Height & Distance, Statistics (Quartiles) & Probability',
        stickers: [
          { stickerId: 'trigonometry_ladder', label: 'Angle of Elevation', sublabel: 'tan θ = Height / Distance' },
          { stickerId: 'graph_chart', label: 'Mean, Median, Q₁, Q₃', sublabel: 'Grouped Data Statistics' },
        ],
        bodyNe:
          '• Angle of Elevation (उन्नतांश कोण): Looking upward from horizontal eye level; tan θ = h / d.\n• Grouped Median Formula: Md = L + ((N/2 - c.f.) / f) × i.\n• Probability Mutually Exclusive events: P(A or B) = P(A) + P(B).',
        keyPoints: [
          { term: 'Angle of Depression', meaning: 'माथिबाट तल हेर्दा बन्ने अवनति कोण (Alternate = Elevation)' },
          { term: 'Q₁ and Q₃', meaning: 'Position N/4 and 3N/4 in cumulative frequency' },
        ],
        quiz: [
          {
            id: 'g10_ma_3_q1',
            question: 'What is the median class position in grouped data with total frequency N = 40?',
            options: ['N/2 = 20', 'N/4 = 10', '3N/4 = 30'],
            correctIndex: 0,
            explanation: 'Median uses N/2 = 40/2 = 20 in the cumulative frequency column.',
          },
        ],
      },
    ],
  },
  {
    id: 'cdc_g10_science',
    gradeNumber: 10,
    classLabelNe: 'कक्षा १०',
    subjectName: 'Science & Technology',
    titleNe: 'विज्ञान तथा प्रविधि - कक्षा १०',
    titleEn: 'Science and Technology - Class 10 (SEE)',
    language: 'ne',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'science_lab',
    coverImageUrl: APP_IMAGES.scienceBookCover,
    chapters: [
      {
        id: 'g10_sc_1',
        number: 1,
        unitLabel: 'एकाइ १ (SEE)',
        pageRange: 'पृ. १–४८',
        titleNe: 'गुरुत्वाकर्षण, तरल चाप (Archimedes) र ताप–प्रकाश',
        titleEn: 'Gravitation, Archimedes Principle & Lenses',
        stickers: [
          { stickerId: 'solar_system_earth', label: 'F = G(m₁m₂)/d²', sublabel: 'गुरुत्वाकर्षण बल' },
          { stickerId: 'water_cycle', label: 'पास्कल र आर्किमिडिज', sublabel: 'ऊर्ध्वचाप र प्लवन नियम' },
        ],
        bodyNe:
          '• न्युटनको गुरुत्वाकर्षण नियम: F = G(m₁m₂)/d², जहाँ G = 6.67 × 10⁻¹¹ Nm²/kg²। पृथ्वीको गुरुत्व प्रवेग g = GM/R² (औसत ९.८ m/s²)।\n• पास्कलको नियममा हाइड्रोलिक प्रेस, ब्रेक र लिफ्ट चल्दछन्। लेन्स सामर्थ्य P = 1 / f(m) (एकाइ: Dioptre D)।',
        keyPoints: [
          { term: 'g को मान', meaning: 'ध्रुवमा ९.८३ m/s² (बढी), भूमध्यरेखामा ९.७८ m/s² (कम)' },
          { term: 'Convex vs Concave Lens', meaning: 'उत्तल (+) ले दूरदृष्टि र अवतल (-) ले अदूरदृष्टि सुधार गर्छ' },
        ],
        quiz: [
          {
            id: 'g10_sc_1_q1',
            question: 'यदि दुई पिण्डबीचको दूरी आधा गरियो भने गुरुत्वाकर्षण बल कति गुणा हुन्छ?',
            options: ['४ गुणा बढ्छ', '२ गुणा घट्छ', 'उति नै रहन्छ'],
            correctIndex: 0,
            explanation: 'F ∝ 1/d² भएकाले दूरी d/2 गर्दा बल (1/(1/2)²) = ४ गुणा हुन्छ।',
          },
        ],
      },
      {
        id: 'g10_sc_2',
        number: 2,
        unitLabel: 'एकाइ २ (SEE)',
        pageRange: 'पृ. ४९–९८',
        titleNe: 'आधुनिक आवर्त तालिका, रासायनिक प्रतिक्रिया र हाइड्रोकार्बन',
        titleEn: 'Modern Periodic Table, Reactions & Hydrocarbons',
        stickers: [
          { stickerId: 'science_lab', label: 'मोस्ले आवर्त नियम', sublabel: 's, p, d, f ब्लक र धातु' },
          { stickerId: 'electric_circuit', label: 'विद्युत् र ट्रान्सफर्मर', sublabel: 'V₁/V₂ = N₁/N₂' },
        ],
        bodyNe:
          'आधुनिक आवर्त तालिका (Moseley) परमाणु सङ्ख्यामा आधारित छ (१८ समूह र ७ पिरियड)।\n• ट्रान्सफर्मर (Transformer) ले AC भोल्टेज बढाउन (Step-up) वा घटाउन (Step-down) मद्दत गर्छ।\n• हाइड्रोकार्बन: संतृप्त (Alkane: C_n H_{2n+2}, एकल बन्धन जस्तै मिथेन CH₄) र असंतृप्त (Alkene/Alkyne)।',
        keyPoints: [
          { term: 'समूह १७ (Halogens)', meaning: 'F, Cl, Br, I (अत्यधिक सक्रिय अधातु)' },
          { term: 'निष्क्रिय ग्यास (Group 18)', meaning: 'He, Ne, Ar (अष्टक पूरा भएका)' },
        ],
        quiz: [
          {
            id: 'g10_sc_2_q1',
            question: 'आधुनिक आवर्त तालिका कुन गुणको आधारमा बनाइएको छ?',
            options: ['परमाणु सङ्ख्या (Atomic Number)', 'परमाणु भार', 'रङ'],
            correctIndex: 0,
            explanation: 'हेनरी मोस्लेले तत्त्वको परमाणु सङ्ख्याका आधारमा आधुनिक आवर्त तालिका बनाए।',
          },
        ],
      },
      {
        id: 'g10_sc_3',
        number: 3,
        unitLabel: 'एकाइ ३ (SEE)',
        pageRange: 'पृ. ९९–१४६',
        titleNe: 'आनुवंशिकता (Mendel), रक्तसञ्चार र मौरी पालन',
        titleEn: 'Genetics (Mendel), Blood Circulation & Sericulture/Apiculture',
        stickers: [
          { stickerId: 'human_body_heart', label: 'रक्तसञ्चार र हृदयरोग', sublabel: 'RBC · WBC · Platelets' },
          { stickerId: 'plant_leaf_sun', label: 'मेन्डेलको नियम', sublabel: 'F₁ र F₂ पुस्ता (3:1)' },
        ],
        bodyNe:
          'ग्रेगर जोहान मेन्डेललाई आनुवंशिकताका पिता (Father of Genetics) भनिन्छ। मटर (Pisum sativum) मा एकल वर्ण संकरण (Monohybrid cross) मा F₂ पुस्ताको Phenotypic अनुपात ३:१ र Genotypic अनुपात १:२:१ हुन्छ।\nमानव क्रोमोजोम २३ जोडी (४६ वटा) हुन्छन् (XX महिला, XY पुरुष)।',
        keyPoints: [
          { term: 'RBC / WBC / Platelets', meaning: 'अक्सिजन बोक्ने / रोगसँग लड्ने / रगत जम्माउने' },
          { term: 'मौरी र रेशम किरा', meaning: 'नेपालको कृषि आय र परागसेचनमा महत्त्वपूर्ण भूमिका' },
        ],
        quiz: [
          {
            id: 'g10_sc_3_q1',
            question: 'मेन्डेलको एकल वर्ण संकरण (Monohybrid Cross) को F₂ Phenotypic अनुपात कति हुन्छ?',
            options: ['३ : १', '१ : २ : १', '९ : ३ : ३ : १'],
            correctIndex: 0,
            explanation: 'तीनवटा प्रबल (Tall) र एउटा अप्रबल (Dwarf) गरी ३ : १ अनुपात आउँछ।',
          },
        ],
      },
    ],
  },
  {
    id: 'cdc_g10_social',
    gradeNumber: 10,
    classLabelNe: 'कक्षा १०',
    subjectName: 'Social Studies',
    titleNe: 'सामाजिक अध्ययन - कक्षा १०',
    titleEn: 'Social Studies - Class 10 (SEE)',
    language: 'ne',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'nepal_map_regions',
    coverImageUrl: APP_IMAGES.nepaliBookCover,
    chapters: [
      {
        id: 'g10_so_1',
        number: 1,
        unitLabel: 'एकाइ १ (SEE)',
        pageRange: 'पृ. १–३८',
        titleNe: 'राष्ट्रिय गौरवका आयोजना र दिगो विकास साझेदारी',
        titleEn: 'National Pride Projects & Sustainable Development',
        stickers: [
          { stickerId: 'mountain_everest', label: 'राष्ट्रिय गौरव आयोजना', sublabel: 'मेलम्ची · तामाकोसी · गौतमबुद्ध विमानस्थल' },
          { stickerId: 'democracy_vote', label: 'निर्वाचन प्रणाली', sublabel: 'नागरिक सचेतना' },
        ],
        bodyNe:
          'नेपालको आर्थिक समृद्धिका लागि सिक्टा सिँचाइ, माथिल्लो तामाकोसी जलविद्युत्, मेलम्ची खानेपानी, मध्यपहाडी लोकमार्ग र हुलाकी राजमार्ग जस्ता राष्ट्रिय गौरवका आयोजना सञ्चालनमा छन्। निर्वाचनमा १८ वर्ष पूरा भएका नेपाली नागरिकले मतदान गर्न पाउँछन्।',
        keyPoints: [
          { term: 'मिश्रित निर्वाचन प्रणाली', meaning: 'प्रत्यक्ष र समानुपातिक प्रणालीको संयोजन' },
          { term: 'संवैधानिक निकाय', meaning: 'लोकसेवा, अख्तियार, निर्वाचन र महालेखा परीक्षक' },
        ],
        quiz: [
          {
            id: 'g10_so_1_q1',
            question: 'नेपालमा मतदान गर्न न्यूनतम कति वर्ष उमेर पूरा हुनुपर्छ?',
            options: ['१८ वर्ष', '१६ वर्ष', '२१ वर्ष'],
            correctIndex: 0,
            explanation: 'संविधानअनुसार १८ वर्ष पूरा भएका नागरिक मतदाता हुन योग्य हुन्छन्।',
          },
        ],
      },
      {
        id: 'g10_so_2',
        number: 2,
        unitLabel: 'एकाइ २ (SEE)',
        pageRange: 'पृ. ३९–७८',
        titleNe: '२००७ देखि २०७२ सम्मको इतिहास र विश्वयुद्ध प्रभाव',
        titleEn: 'Modern Nepal History (2007–2072) & World Wars',
        stickers: [
          { stickerId: 'flag_heritage', label: 'ऐतिहासिक जनआन्दोलन', sublabel: '२०४६ र २०६२/६३' },
          { stickerId: 'story_library', label: 'प्रथम र द्वितीय विश्वयुद्ध', sublabel: 'UN स्थापना (१९४५)' },
        ],
        bodyNe:
          'वि.सं. २०१७ मा पञ्चायती व्यवस्था लागू भयो र २०४६ को जनआन्दोलनबाट बहुदलीय प्रजातन्त्र पुनःस्थापना भयो। वि.सं. २०६२/६३ को जनआन्दोलनपछि २०६५ जेठ १५ मा सङ्घीय लोकतान्त्रिक गणतन्त्र घोषणा र २०७२ असोज ३ मा नयाँ संविधान जारी भयो।',
        keyPoints: [
          { term: 'गणतन्त्र दिवस', meaning: 'वि.सं. २०६५ जेठ १५ गते' },
          { term: 'संयुक्त राष्ट्रसङ्घ (UN)', meaning: 'विश्व शान्तिका लागि २४ अक्टोबर १९४५ मा स्थापना' },
        ],
        quiz: [
          {
            id: 'g10_so_2_q1',
            question: 'नेपालमा सङ्घीय लोकतान्त्रिक गणतन्त्रको घोषणा कहिले भयो?',
            options: ['वि.सं. २०६५ जेठ १५', 'वि.सं. २०४६ चैत २६', 'वि.सं. २०३६'],
            correctIndex: 0,
            explanation: 'संविधान सभाको पहिलो बैठकले वि.सं. २०६५ जेठ १५ मा गणतन्त्र घोषणा गर्यो।',
          },
        ],
      },
      {
        id: 'g10_so_3',
        number: 3,
        unitLabel: 'एकाइ ३ (SEE)',
        pageRange: 'पृ. ७९–११८',
        titleNe: 'विश्व हावापानी क्षेत्र, समय गणना र जनसङ्ख्या व्यवस्थापन',
        titleEn: 'World Climates, Time Zones & Population Policy',
        stickers: [
          { stickerId: 'solar_system_earth', label: 'समय गणना (१° = ४ मिनेट)', sublabel: 'नेपाल GMT +५:४५' },
          { stickerId: 'nepal_map_regions', label: 'नेपाल नक्सा अभ्यास', sublabel: 'SEE नक्सा चित्रण' },
        ],
        bodyNe:
          'पृथ्वी २४ घण्टामा ३६०° घुम्ने हुनाले १° देशान्तर फरक हुँदा ४ मिनेट समय फरक हुन्छ (१५° = १ घण्टा)। नेपालको प्रमाणिक समय दोलखाको गौरीशङ्कर हिमाल भएर जाने ८६°१५\' पूर्वी देशान्तरबाट लिइएको छ, जुन GMT भन्दा ५ घण्टा ४५ मिनेट छिटो छ।',
        keyPoints: [
          { term: 'नेपाल प्रमाणिक समय', meaning: 'GMT + ५ घण्टा ४५ मिनेट (८६°१५\' पूर्व)' },
          { term: 'विश्व हावापानी', meaning: 'भूमध्यरेखीय, सवाना, मरुभूमि, भूमध्यसागरीय, टुन्ड्रा' },
        ],
        quiz: [
          {
            id: 'g10_so_3_q1',
            question: '१५ डिग्री देशान्तरको फरक हुँदा समयमा कति अन्तर आउँछ?',
            options: ['१ घण्टा (६० मिनेट)', '१५ मिनेट', '४ घण्टा'],
            correctIndex: 0,
            explanation: '१° बराबर ४ मिनेट भएकाले १५° × ४ = ६० मिनेट (१ घण्टा) हुन्छ।',
          },
        ],
      },
    ],
  },
  {
    id: 'cdc_g10_opt_math',
    gradeNumber: 10,
    classLabelNe: 'कक्षा १०',
    subjectName: 'Optional Mathematics',
    titleNe: 'ऐच्छिक गणित (Optional Mathematics) - कक्षा १०',
    titleEn: 'Optional Mathematics - Class 10 (SEE)',
    language: 'en',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'trigonometry_ladder',
    coverImageUrl: APP_IMAGES.mathTablesCover,
    chapters: [
      {
        id: 'g10_opt_1',
        number: 1,
        unitLabel: 'Unit 1 (Opt. Math)',
        pageRange: 'Pages 1–42',
        titleNe: 'फलन, बहुपद, अनुक्रम र आव्यूह (Functions & Matrices)',
        titleEn: 'Composite Functions, Polynomials, Sequences & Matrices',
        stickers: [
          { stickerId: 'algebra_balance', label: 'f⁻¹(x) & (gof)(x)', sublabel: 'Remainder & Factor Theorem' },
          { stickerId: 'graph_chart', label: '2×2 Matrix Inverse', sublabel: 'Cramer’s Rule & Determinant' },
        ],
        bodyNe:
          '• Remainder Theorem: If polynomial f(x) is divided by (x - a), remainder is f(a).\n• Geometric Sequence (GP): t_n = a · r^(n-1); Sum S_n = a(r^n - 1)/(r - 1).\n• Matrix Determinant of [[a, b], [c, d]] is |A| = ad - bc. A⁻¹ exists only if |A| ≠ 0.',
        keyPoints: [
          { term: 'Inverse Function', meaning: 'Swap x and y in y = f(x) and solve for y' },
          { term: 'Singular Matrix', meaning: 'Determinant |A| = 0 (no inverse exists)' },
        ],
        quiz: [
          {
            id: 'g10_opt_1_q1',
            question: 'What is the determinant of matrix A = [[3, 2], [1, 4]]?',
            options: ['10', '14', '2'],
            correctIndex: 0,
            explanation: '|A| = (3 × 4) - (2 × 1) = 12 - 2 = 10.',
          },
        ],
      },
      {
        id: 'g10_opt_2',
        number: 2,
        unitLabel: 'Unit 2 (Opt. Math)',
        pageRange: 'Pages 43–88',
        titleNe: 'त्रिकोणमितीय सर्वसमिका (Identities) र बहुगुण कोण',
        titleEn: 'Trigonometric Ratios, Multiple Angles & Equations',
        stickers: [
          { stickerId: 'trigonometry_ladder', label: 'sin 2A = 2 sin A cos A', sublabel: 'Trigonometric Identities' },
          { stickerId: 'triangle_angles', label: 'CAST Rule (0°–360°)', sublabel: 'Solving Trig Equations' },
        ],
        bodyNe:
          'Essential Formulas:\n• sin²θ + cos²θ = 1\n• sec²θ - tan²θ = 1\n• cosec²θ - cot²θ = 1\n• Multiple Angles: sin 2A = 2 sin A cos A; cos 2A = cos²A - sin²A = 1 - 2 sin²A = 2 cos²A - 1.\n• CAST Rule identifies positive ratios in Quadrants I (All), II (Sin), III (Tan), IV (Cos).',
        keyPoints: [
          { term: 'tan 2A', meaning: '(2 tan A) / (1 - tan²A)' },
          { term: 'Sub-multiple sin A', meaning: '2 sin(A/2) cos(A/2)' },
        ],
        quiz: [
          {
            id: 'g10_opt_2_q1',
            question: 'Which identity equals sin 2A?',
            options: ['2 sin A cos A', 'cos²A - sin²A', 'sin²A + cos²A'],
            correctIndex: 0,
            explanation: 'Double angle formula for sine is sin 2A = 2 sin A cos A.',
          },
        ],
      },
      {
        id: 'g10_opt_3',
        number: 3,
        unitLabel: 'Unit 3 (Opt. Math)',
        pageRange: 'Pages 89–134',
        titleNe: 'कोअर्डिनेट ज्यामिति, सदिश (Vectors) र रूपान्तरण',
        titleEn: 'Pair of Lines, Circles, Vectors & Matrix Transformation',
        stickers: [
          { stickerId: 'triangle_angles', label: 'Circle: (x-h)²+(y-k)²=r²', sublabel: 'Coordinate Geometry' },
          { stickerId: 'graph_chart', label: 'Dot Product (a · b)', sublabel: 'Vector Geometry & Transformations' },
        ],
        bodyNe:
          '• Angle θ between lines with slopes m₁ and m₂: tan θ = ± (m₁ - m₂) / (1 + m₁m₂).\n• Parallel lines: m₁ = m₂; Perpendicular lines: m₁ × m₂ = -1.\n• Dot Product of Vectors a and b: a · b = |a||b| cos θ = x₁x₂ + y₁y₂. Two vectors are perpendicular when a · b = 0.',
        keyPoints: [
          { term: 'Pair of Lines', meaning: 'ax² + 2hxy + by² = 0 (Perpendicular if a + b = 0)' },
          { term: 'Reflection in x-axis', meaning: '(x, y) -> (x, -y) via [[1,0],[0,-1]]' },
        ],
        quiz: [
          {
            id: 'g10_opt_3_q1',
            question: 'If two lines with slopes m₁ and m₂ are perpendicular, what is m₁ × m₂?',
            options: ['-1', '1', '0'],
            correctIndex: 0,
            explanation: 'The product of slopes of two non-vertical perpendicular lines is always -1.',
          },
        ],
      },
    ],
  },
];
