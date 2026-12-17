import type { CdcBundledBook } from './cdcTextbookTypes';
import { APP_IMAGES } from './subjectIcons';

export const CDC_LOWER_SEC_BUNDLED_BOOKS: CdcBundledBook[] = [
  // ======================== कक्षा ६ (Grade 6) ========================
  {
    id: 'cdc_g6_nepali',
    gradeNumber: 6,
    classLabelNe: 'कक्षा ६',
    subjectName: 'Nepali',
    titleNe: 'नेपाली - कक्षा ६',
    titleEn: 'Nepali - Class 6',
    language: 'ne',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'story_library',
    coverImageUrl: APP_IMAGES.nepaliBookCover,
    chapters: [
      {
        id: 'g6_ne_1',
        number: 1,
        unitLabel: 'पाठ १',
        pageRange: 'पृ. १–१६',
        titleNe: 'राष्ट्रिय भावना र पद्यांश व्याख्या',
        titleEn: 'National Spirit & Poem Explanation',
        stickers: [
          { stickerId: 'mountain_everest', label: 'मेरो प्यारो नेपाल', sublabel: 'हिमाल · पहाड · तराई' },
          { stickerId: 'story_library', label: 'भाव विस्तार', sublabel: 'पद्यांश व्याख्या विधि' },
        ],
        bodyNe:
          'नेपाली कवितामा छन्द र लयको विशेष महत्त्व हुन्छ। पद्यांशको व्याख्या गर्दा तीन भागमा लेखिन्छ: सन्दर्भ (कवि र कविताको नाम), मूल व्याख्या (सरल भाव) र निष्कर्ष (मुख्य सन्देश)।',
        keyPoints: [
          { term: 'सन्दर्भ', meaning: 'प्रस्तुत अंश कुन पाठ र रचनाकारबाट लिइएको हो' },
          { term: 'तत्सम शब्द', meaning: 'संस्कृतबाट जस्ताको तस्तै आएका शब्द (सूर्य, ज्ञान, विद्या)' },
        ],
        quiz: [
          {
            id: 'g6_ne_1_q1',
            question: 'तत्सम शब्दको उदाहरण कुन हो?',
            options: ['विद्या', 'घाम', 'पात'],
            correctIndex: 0,
            explanation: 'संस्कृतबाट बिना परिवर्तन नेपालीमा प्रयोग हुने "विद्या" तत्सम शब्द हो।',
          },
        ],
      },
      {
        id: 'g6_ne_2',
        number: 2,
        unitLabel: 'पाठ २',
        pageRange: 'पृ. १७–३४',
        titleNe: 'व्याकरण: उपसर्ग, प्रत्यय र समास परिचय',
        titleEn: 'Prefix, Suffix & Word Formation',
        stickers: [
          { stickerId: 'grammar_parts', label: 'शब्द निर्माण', sublabel: 'उपसर्ग + मूल शब्द + प्रत्यय' },
          { stickerId: 'matra_book_pen', label: 'हिज्जे नियम', sublabel: 'शुद्ध नेपाली लेखन' },
        ],
        bodyNe:
          '• उपसर्ग (अगाडि लाग्ने): अ + ज्ञान = अज्ञान, वि + देश = विदेश, सु + पुत् = सुपुत्र।\n• प्रत्यय (पछाडि लाग्ने): मानव + ता = मानवता, इमान + दार = इमानदार, पढ् + आइ = पढाइ।',
        keyPoints: [
          { term: 'उपसर्ग', meaning: 'शब्दको अगाडि जोडिएर नया अर्थ बनाउने शब्दांश' },
          { term: 'प्रत्यय', meaning: 'शब्दको पछाडि जोडिएर नया शब्द बनाउने शब्दांश' },
        ],
        quiz: [
          {
            id: 'g6_ne_2_q1',
            question: '"सफलता" शब्दमा कुन प्रत्यय लागेको छ?',
            options: ['ता', 'स', 'फल'],
            correctIndex: 0,
            explanation: 'सफल + ता = सफलता (यहाँ "ता" प्रत्यय हो)।',
          },
        ],
      },
      {
        id: 'g6_ne_3',
        number: 3,
        unitLabel: 'पाठ ३',
        pageRange: 'पृ. ३५–५४',
        titleNe: 'संवाद, प्रतिवेदन र तर्कपूर्ण निबन्ध',
        titleEn: 'Dialogue, Report & Argumentative Essay',
        stickers: [
          { stickerId: 'greetings_namaste', label: 'संवाद कला', sublabel: 'विचार आदानप्रदान' },
          { stickerId: 'democracy_vote', label: 'वक्तृत्वकला', sublabel: 'तर्क सहित प्रस्तुति' },
        ],
        bodyNe:
          'प्रतिवेदन लेख्दा कार्यक्रमको मिति, स्थान, प्रमुख अतिथि, मुख्य गतिविधि र सुझाव स्पष्ट हुनुपर्छ। तर्कपूर्ण निबन्धमा विषयको पक्षमा उदाहरण सहित विचार प्रस्तुत गरिन्छ।',
        keyPoints: [
          { term: 'प्रतिवेदन', meaning: 'कुनै कार्यक्रम वा भ्रमणको वास्तविक विवरण' },
          { term: 'वक्तृत्वकला', meaning: 'मञ्चमा प्रभावकारी ढंगले बोल्ने सीप' },
        ],
        quiz: [
          {
            id: 'g6_ne_3_q1',
            question: 'कुनै शैक्षिक भ्रमणपछि तयार पारिने विवरणलाई के भनिन्छ?',
            options: ['प्रतिवेदन', 'कविता', 'निमन्त्रणा'],
            correctIndex: 0,
            explanation: 'भ्रमण वा कार्यक्रमको यथार्थ विवरणलाई प्रतिवेदन भनिन्छ।',
          },
        ],
      },
    ],
  },
  {
    id: 'cdc_g6_english',
    gradeNumber: 6,
    classLabelNe: 'कक्षा ६',
    subjectName: 'English',
    titleNe: 'English - कक्षा ६',
    titleEn: 'English - Class 6',
    language: 'en',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'grammar_parts',
    coverImageUrl: APP_IMAGES.englishBookCover,
    chapters: [
      {
        id: 'g6_en_1',
        number: 1,
        unitLabel: 'Unit 1',
        pageRange: 'Pages 1–28',
        titleNe: 'परिचय, निवेदन र Perfect Tenses',
        titleEn: 'Present Perfect Tense & Formal Requests',
        stickers: [
          { stickerId: 'grammar_parts', label: 'has / have + V3', sublabel: 'Present Perfect Tense' },
          { stickerId: 'greetings_namaste', label: 'Formal Politeness', sublabel: 'Would you mind...' },
        ],
        bodyNe:
          'Present Perfect Tense expresses actions connected to the present: "I have completed my homework." "She has visited Pokhara twice."\nStructure: Subject + has/have + Past Participle (V3).',
        keyPoints: [
          { term: 'V1 / V2 / V3', meaning: 'write / wrote / written · go / went / gone' },
          { term: 'Prepositions of Time', meaning: 'at 6 PM, on Monday, in Baisakh' },
        ],
        quiz: [
          {
            id: 'g6_en_1_q1',
            question: 'Complete: "He ___ already finished the chapter."',
            options: ['has', 'have', 'is'],
            correctIndex: 0,
            explanation: 'With singular third person "He", Present Perfect uses "has + V3".',
          },
        ],
      },
      {
        id: 'g6_en_2',
        number: 2,
        unitLabel: 'Unit 2',
        pageRange: 'Pages 29–58',
        titleNe: 'कहानी बोध र Active / Passive Voice परिचय',
        titleEn: 'Story Comprehension & Voice Introduction',
        stickers: [
          { stickerId: 'story_library', label: 'Short Stories', sublabel: 'Character & Plot' },
          { stickerId: 'matra_book_pen', label: 'Active & Passive', sublabel: 'Object + is/was + V3' },
        ],
        bodyNe:
          'Active Voice focuses on the doer: "Sita wrote a poem."\nPassive Voice focuses on the receiver: "A poem was written by Sita."',
        keyPoints: [
          { term: 'Subject & Object', meaning: 'Active object becomes Passive subject' },
          { term: 'By-phrase', meaning: 'by Sita, by the teacher' },
        ],
        quiz: [
          {
            id: 'g6_en_2_q1',
            question: 'Passive of "Ram reads a book." is:',
            options: ['A book is read by Ram.', 'A book was reading Ram.', 'Ram is book.'],
            correctIndex: 0,
            explanation: 'Simple present passive uses is/are + V3 (read).',
          },
        ],
      },
      {
        id: 'g6_en_3',
        number: 3,
        unitLabel: 'Unit 3',
        pageRange: 'Pages 59–88',
        titleNe: 'वातावरण निबन्ध र औपचारिक चिठी (Formal Letter)',
        titleEn: 'Environment Essay & Leave Application',
        stickers: [
          { stickerId: 'plant_leaf_sun', label: 'Save Environment', sublabel: 'Reduce · Reuse · Recycle' },
          { stickerId: 'story_library', label: 'Letter Format', sublabel: 'Salutation & Body' },
        ],
        bodyNe:
          'Formal Leave Application structure:\n1. Date & Recipient ("The Principal, ...")\n2. Subject ("Application for sick leave")\n3. Respectful body with reason & dates\n4. Closing ("Yours obediently,").',
        keyPoints: [
          { term: '3 Rs', meaning: 'Reduce, Reuse, Recycle for clean nature' },
          { term: 'Subject Line', meaning: 'Short 1-line summary of the letter' },
        ],
        quiz: [
          {
            id: 'g6_en_3_q1',
            question: 'Which closing fits a school application to the Principal?',
            options: ['Yours obediently,', 'Hey friend,', 'See you soon,'],
            correctIndex: 0,
            explanation: 'Formal school applications use respectful closings like "Yours obediently," or "Sincerely,".',
          },
        ],
      },
    ],
  },
  {
    id: 'cdc_g6_math',
    gradeNumber: 6,
    classLabelNe: 'कक्षा ६',
    subjectName: 'Mathematics',
    titleNe: 'गणित - कक्षा ६',
    titleEn: 'Mathematics - Class 6',
    language: 'ne',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'algebra_balance',
    coverImageUrl: APP_IMAGES.mathTablesCover,
    chapters: [
      {
        id: 'g6_ma_1',
        number: 1,
        unitLabel: 'एकाइ १',
        pageRange: 'पृ. १–३२',
        titleNe: 'पूर्ण सङ्ख्या (Integers), अनुपात र समानुपात',
        titleEn: 'Integers, Ratio & Proportion',
        stickers: [
          { stickerId: 'counting_abacus', label: 'सङ्ख्या रेखा', sublabel: '-३, -२, -१, ०, +१, +२' },
          { stickerId: 'fractions_pie', label: 'अनुपात (a : b)', sublabel: 'तुलना र समानुपात' },
        ],
        bodyNe:
          'धनात्मक (+१, +२...), शून्य (०) र ऋणात्मक (-१, -२...) सङ्ख्याको समूहलाई पूर्ण सङ्ख्या (Integers) भनिन्छ।\n• एउटै एकाइका दुई राशिको तुलनालाई अनुपात (a : b) भनिन्छ। जस्तै: १२ र १८ को सरल अनुपात २ : ३ हो।',
        keyPoints: [
          { term: 'ऋणात्मक सङ्ख्या', meaning: '० भन्दा सानो सङ्ख्या (-५ < -२)' },
          { term: 'समानुपात', meaning: 'a : b = c : d हुँदा ad = bc' },
        ],
        quiz: [
          {
            id: 'g6_ma_1_q1',
            question: '-७ र -३ मध्ये कुन सङ्ख्या ठूलो हो?',
            options: ['-३', '-७', 'दुवै बराबर'],
            correctIndex: 0,
            explanation: 'सङ्ख्या रेखामा दायाँतिर पर्ने भएकाले -३, -७ भन्दा ठूलो हो।',
          },
        ],
      },
      {
        id: 'g6_ma_2',
        number: 2,
        unitLabel: 'एकाइ २',
        pageRange: 'पृ. ३३–६८',
        titleNe: 'बीजगणितीय अभिव्यञ्जक र एक चर समीकरण',
        titleEn: 'Algebraic Expressions & Linear Equations',
        stickers: [
          { stickerId: 'algebra_balance', label: 'समीकरण सन्तुलन', sublabel: '2x + 3 = 11 => x = 4' },
          { stickerId: 'graph_chart', label: 'तथ्याङ्क र बार ग्राफ', sublabel: 'स्तम्भ चित्र' },
        ],
        bodyNe:
          'समान पदहरू (Like terms) मात्र जोड्न र घटाउन सकिन्छ: 3x + 5x = 8x तर 3x + 5y जोडिँदैन।\nसमीकरण हल: 2x + 4 = 14 => 2x = 10 => x = 5।',
        keyPoints: [
          { term: 'चल राशि (Variable)', meaning: 'मान परिवर्तन हुने अक्षर (x, y, a)' },
          { term: 'अचल राशि (Constant)', meaning: 'निश्चित अङ्क (२, ५, -१०)' },
        ],
        quiz: [
          {
            id: 'g6_ma_2_q1',
            question: 'यदि 3x = 18 भए x को मान कति हुन्छ?',
            options: ['६', '१५', '५४'],
            correctIndex: 0,
            explanation: 'x = 18 ÷ 3 = 6।',
          },
        ],
      },
      {
        id: 'g6_ma_3',
        number: 3,
        unitLabel: 'एकाइ ३',
        pageRange: 'पृ. ६९–१०२',
        titleNe: 'ज्यामिति: समानान्तर रेखा र बहुभुज क्षेत्रफल',
        titleEn: 'Parallel Lines, Angles & Area of Shapes',
        stickers: [
          { stickerId: 'triangle_angles', label: 'रेखा र कोण', sublabel: 'पूरक र सम्पूरक कोण' },
          { stickerId: 'shapes_geometry', label: 'क्षेत्रफल र परिमिति', sublabel: 'A = l × b' },
        ],
        bodyNe:
          '• पूरक कोण (Complementary): योगफल ९०° हुने दुई कोण।\n• सम्पूरक कोण (Supplementary): योगफल १८०° हुने दुई कोण।\n• सरल रेखामा बनेका आसन्न कोणको योग १८०° हुन्छ।',
        keyPoints: [
          { term: 'पूरक कोण', meaning: '९०° - कोण (जस्तै ३०° को पूरक ६०°)' },
          { term: 'सम्पूरक कोण', meaning: '१८०° - कोण (जस्तै ११०° को सम्पूरक ७०°)' },
        ],
        quiz: [
          {
            id: 'g6_ma_3_q1',
            question: '४०° को पूरक कोण कति डिग्री हुन्छ?',
            options: ['५०°', '१४०°', '४०°'],
            correctIndex: 0,
            explanation: '९०° - ४०° = ५०°।',
          },
        ],
      },
    ],
  },
  {
    id: 'cdc_g6_science',
    gradeNumber: 6,
    classLabelNe: 'कक्षा ६',
    subjectName: 'Science & Technology',
    titleNe: 'विज्ञान तथा प्रविधि - कक्षा ६',
    titleEn: 'Science and Technology - Class 6',
    language: 'ne',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'science_lab',
    coverImageUrl: APP_IMAGES.scienceBookCover,
    chapters: [
      {
        id: 'g6_sc_1',
        number: 1,
        unitLabel: 'एकाइ १',
        pageRange: 'पृ. १–३२',
        titleNe: 'वैज्ञानिक मापन (SI Units) र कोष (Cell) परिचय',
        titleEn: 'SI Measurement Units & Structure of a Cell',
        stickers: [
          { stickerId: 'science_lab', label: 'मापन उपकरण', sublabel: 'मिटर · किग्रा · सेकेन्ड' },
          { stickerId: 'plant_leaf_sun', label: 'जीव कोष (Cell)', sublabel: 'वनस्पति र प्राणी कोष' },
        ],
        bodyNe:
          'अन्तर्राष्ट्रिय प्रणाली (SI System) मा लम्बाइको एकाइ मिटर (m), पिण्डको किलोग्राम (kg) र समयको सेकेन्ड (s) हुन्छ।\n\nकोष (Cell) जीवहरूको आधारभूत संरचनात्मक र क्रियात्मक एकाइ हो। वनस्पति कोषमा कोषभित्ता (Cell wall) र हरितकण (Chloroplast) हुन्छ।',
        keyPoints: [
          { term: 'SI एकाइ', meaning: 'लम्बाइ: m, पिण्ड: kg, समय: s, तापक्रम: Kelvin' },
          { term: 'कोष (Cell)', meaning: 'जीव शरीर बन्ने सबैभन्दा सानो इँटा जस्तै एकाइ' },
        ],
        quiz: [
          {
            id: 'g6_sc_1_q1',
            question: 'पिण्ड (Mass) को SI एकाइ के हो?',
            options: ['किलोग्राम (kg)', 'मिटर (m)', 'लिटर'],
            correctIndex: 0,
            explanation: 'SI प्रणालीमा पिण्ड किलोग्राममा नापिन्छ।',
          },
        ],
      },
      {
        id: 'g6_sc_2',
        number: 2,
        unitLabel: 'एकाइ २',
        pageRange: 'पृ. ३३–६६',
        titleNe: 'बल, गति र मिश्रण छुट्याउने विधि',
        titleEn: 'Force, Motion & Separation of Mixtures',
        stickers: [
          { stickerId: 'water_cycle', label: 'फिल्टरेसन र वाष्पीकरण', sublabel: 'मिश्रण शुद्धीकरण' },
          { stickerId: 'magnet_compass', label: 'चुम्बकीय विधि', sublabel: 'फलाम र बालुवा छुट्याउने' },
        ],
        bodyNe:
          'कुनै वस्तुको अवस्था बदल्न तान्ने वा घचेट्ने प्रक्रियालाई बल (Force) भनिन्छ। बलको SI एकाइ न्युटन (N) हो।\nमिश्रण छुट्याउने विधिहरू: छान्ने (Filtration), थिग्र्याउने (Sedimentation), वाष्पीकरण (Evaporation) र चुम्बकीय पृथकीकरण।',
        keyPoints: [
          { term: 'बलको एकाइ', meaning: 'न्युटन (Newton - N)' },
          { term: 'वाष्पीकरण', meaning: 'नुनपानीबाट शुद्ध नुन प्राप्त गर्ने विधि' },
        ],
        quiz: [
          {
            id: 'g6_sc_2_q1',
            question: 'बालुवा र फलामको धुलोको मिश्रण कुन विधिले सजिलै छुट्याउन सकिन्छ?',
            options: ['चुम्बकीय पृथकीकरण', 'वाष्पीकरण', 'उमालेर'],
            correctIndex: 0,
            explanation: 'चुम्बकले फलामको धुलो तानेर बालुवाबाट अलग गर्छ।',
          },
        ],
      },
      {
        id: 'g6_sc_3',
        number: 3,
        unitLabel: 'एकाइ ३',
        pageRange: 'पृ. ६७–९८',
        titleNe: 'सौर्यमण्डल, पृथ्वी र वातावरण संरक्षण',
        titleEn: 'Solar System, Earth & Environmental Care',
        stickers: [
          { stickerId: 'solar_system_earth', label: 'सौर्यमण्डल', sublabel: 'सूर्य र ८ ग्रह' },
          { stickerId: 'electric_circuit', label: 'ऊर्जाका स्रोत', sublabel: 'सौर्य · जल · वायु ऊर्जा' },
        ],
        bodyNe:
          'सूर्यको वरिपरि बुध, शुक्र, पृथ्वी, मङ्गल, बृहस्पति, शनि, अरुण र वरुण गरी ८ ग्रह घुम्छन्। नवीकरणीय ऊर्जा (जलविद्युत्, सौर्य ऊर्जा, वायु ऊर्जा) ले प्रदूषण घटाउँछ।',
        keyPoints: [
          { term: 'सबैभन्दा ठूलो ग्रह', meaning: 'बृहस्पति (Jupiter)' },
          { term: 'नवीकरणीय ऊर्जा', meaning: 'कहिल्यै नसकिने सफा ऊर्जा (सौर्य र जल)' },
        ],
        quiz: [
          {
            id: 'g6_sc_3_q1',
            question: 'सौर्यमण्डलको सबैभन्दा ठूलो ग्रह कुन हो?',
            options: ['बृहस्पति (Jupiter)', 'मङ्गल (Mars)', 'शुक्र (Venus)'],
            correctIndex: 0,
            explanation: 'बृहस्पति सौर्यमण्डलको सबैभन्दा विशाल ग्रह हो।',
          },
        ],
      },
    ],
  },
  {
    id: 'cdc_g6_social',
    gradeNumber: 6,
    classLabelNe: 'कक्षा ६',
    subjectName: 'Social Studies',
    titleNe: 'सामाजिक अध्ययन तथा मानव मूल्य शिक्षा - कक्षा ६',
    titleEn: 'Social Studies & Human Values - Class 6',
    language: 'ne',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'democracy_vote',
    coverImageUrl: APP_IMAGES.nepaliBookCover,
    chapters: [
      {
        id: 'g6_so_1',
        number: 1,
        unitLabel: 'एकाइ १',
        pageRange: 'पृ. १–३०',
        titleNe: 'सभ्य समाज, मानव मूल्य र डिजिटल शिष्टाचार',
        titleEn: 'Civil Society, Ethics & Digital Citizenship',
        stickers: [
          { stickerId: 'greetings_namaste', label: 'सभ्य व्यवहार', sublabel: 'सम्मान र अनुशासन' },
          { stickerId: 'democracy_vote', label: 'सामुदायिक सहकार्य', sublabel: 'समावेशी समाज' },
        ],
        bodyNe:
          'सहयोग, समानता, करुणा र पारदर्शिताले सभ्य समाज निर्माण हुन्छ। इन्टरनेट र मोबाइल प्रयोग गर्दा अरूलाई चोट नपुर्याउने र व्यक्तिगत विवरण सुरक्षित राख्नु नै डिजिटल शिष्टाचार हो।',
        keyPoints: [
          { term: 'समावेशीकरण', meaning: 'सबै वर्ग र समुदायको समान सहभागिता' },
          { term: 'डिजिटल सुरक्षा', meaning: 'पासवर्ड सुरक्षित राख्ने र सही सूचना मात्र साझा गर्ने' },
        ],
        quiz: [
          {
            id: 'g6_so_1_q1',
            question: 'तलकामध्ये कुन असल डिजिटल बानी हो?',
            options: ['पासवर्ड गोप्य राख्ने र सत्य बुझ्ने', 'अपरिचितलाई पासवर्ड दिने', 'अरूलाई होच्याउने'],
            correctIndex: 0,
            explanation: 'सुरक्षित पासवर्ड र सम्मानजनक बोली असल डिजिटल नागरिकको पहिचान हो।',
          },
        ],
      },
      {
        id: 'g6_so_2',
        number: 2,
        unitLabel: 'एकाइ २',
        pageRange: 'पृ. ३१–६४',
        titleNe: 'नेपालको प्राचीन इतिहास (गोपाल, किरात र लिच्छवि काल)',
        titleEn: 'Ancient Nepal: Gopal, Kirat & Lichhavi Era',
        stickers: [
          { stickerId: 'flag_heritage', label: 'लिच्छवि स्वर्णयुग', sublabel: 'चाँगुनारायण र कला' },
          { stickerId: 'nepal_map_regions', label: 'प्राचीन उपत्यका', sublabel: 'व्यापार र संस्कृति' },
        ],
        bodyNe:
          'काठमाडौँ उपत्यकाको प्राचीन इतिहास गोपाल र महिषपाल वंशबाट सुरु हुन्छ। किरात कालमा यलम्बर प्रथम राजा थिए। लिच्छवि काललाई नेपालको प्राचीन कला, शिलालेख (मानदेवको चाँगुनारायण अभिलेख) र सुशासनका कारण स्वर्णयुग भनिन्छ।',
        keyPoints: [
          { term: 'मानदेव', meaning: 'प्रसिद्ध लिच्छवि राजा (चाँगुनारायण शिलालेख)' },
          { term: 'कैलाशकुट भवन', meaning: 'अंशुवर्माले बनाएको कलात्मक दरबार' },
        ],
        quiz: [
          {
            id: 'g6_so_2_q1',
            question: 'नेपालको इतिहासमा कुन काललाई कला र संस्कृतिको प्राचीन स्वर्णयुग भनिन्छ?',
            options: ['लिच्छवि काल', 'आधुनिक काल', 'किरात काल'],
            correctIndex: 0,
            explanation: 'लिच्छवि कालमा स्थापत्य, व्यापार र शासन प्रणाली उत्कृष्ट भएकाले स्वर्णयुग मानिन्छ।',
          },
        ],
      },
      {
        id: 'g6_so_3',
        number: 3,
        unitLabel: 'एकाइ ३',
        pageRange: 'पृ. ६५–९६',
        titleNe: 'पृथ्वीको अक्षांश–देशान्तर र कृषि–व्यापार',
        titleEn: 'Latitude, Longitude & Nepal Economy',
        stickers: [
          { stickerId: 'solar_system_earth', label: 'अक्षांश र देशान्तर', sublabel: 'भूमध्यरेखा (०°)' },
          { stickerId: 'nepal_coins', label: 'कृषि र पर्यटन', sublabel: 'दिगो आर्थिक विकास' },
        ],
        bodyNe:
          'पृथ्वीमा पूर्व–पश्चिम तानिएको काल्पनिक रेखा अक्षांश (Latitude) र उत्तर–दक्षिण तानिएको रेखा देशान्तर (Longitude) हो। नेपाल २६°२२\' देखि ३०°२७\' उत्तरी अक्षांश र ८०°०४\' देखि ८८°१२\' पूर्वी देशान्तरमा अवस्थित छ।',
        keyPoints: [
          { term: 'भूमध्यरेखा', meaning: 'पृथ्वीलाई उत्तरी र दक्षिणी गोलार्धमा बाँड्ने ०° अक्षांश' },
          { term: 'प्रमुख पेसा', meaning: 'कृषि, पशुपालन, पर्यटन र जलविद्युत्' },
        ],
        quiz: [
          {
            id: 'g6_so_3_q1',
            question: 'पृथ्वीमा पूर्व–पश्चिम तानिएका काल्पनिक रेखालाई के भनिन्छ?',
            options: ['अक्षांश (Latitude)', 'देशान्तर (Longitude)', 'कर्कटरिखा'],
            correctIndex: 0,
            explanation: 'भूमध्यरेखा समानान्तर पूर्व–पश्चिम खिचिएका रेखालाई अक्षांश भनिन्छ।',
          },
        ],
      },
    ],
  },

  // ======================== कक्षा ७ (Grade 7) ========================
  {
    id: 'cdc_g7_nepali',
    gradeNumber: 7,
    classLabelNe: 'कक्षा ७',
    subjectName: 'Nepali',
    titleNe: 'नेपाली - कक्षा ७',
    titleEn: 'Nepali - Class 7',
    language: 'ne',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'story_library',
    coverImageUrl: APP_IMAGES.nepaliBookCover,
    chapters: [
      {
        id: 'g7_ne_1',
        number: 1,
        unitLabel: 'पाठ १',
        pageRange: 'पृ. १–२२',
        titleNe: 'कथा, जीवनी र सन्दर्भ सहित व्याख्या',
        titleEn: 'Literature, Biography & Contextual Explanation',
        stickers: [
          { stickerId: 'story_library', label: 'नेपाली साहित्य', sublabel: 'कथा र जीवनी' },
          { stickerId: 'mountain_everest', label: 'राष्ट्रिय गौरव', sublabel: 'संस्कृति र सम्पदा' },
        ],
        bodyNe:
          'कथाका मुख्य तत्वहरू कथानक, पात्र, परिवेश र उद्देश्य हुन्। साहित्यकार आदिकवि भानुभक्त आचार्य, मोतीराम भट्ट र लक्ष्मीप्रसाद देवकोटाको योगदानले नेपाली भाषालाई समृद्ध बनाएको छ।',
        keyPoints: [
          { term: 'आदिकवि', meaning: 'भानुभक्त आचार्य (रामायण अनुवादक)' },
          { term: 'महाकवि', meaning: 'लक्ष्मीप्रसाद देवकोटा (मुनामदनका रचयिता)' },
        ],
        quiz: [
          {
            id: 'g7_ne_1_q1',
            question: '"मुनामदन" कृतिका लेखक को हुन्?',
            options: ['लक्ष्मीप्रसाद देवकोटा', 'भानुभक्त आचार्य', 'लेखनाथ पौड्याल'],
            correctIndex: 0,
            explanation: 'महाकवि लक्ष्मीप्रसाद देवकोटाले मुनामदन लेखेका हुन्।',
          },
        ],
      },
      {
        id: 'g7_ne_2',
        number: 2,
        unitLabel: 'पाठ २',
        pageRange: 'पृ. २३–४८',
        titleNe: 'व्याकरण: वाच्य, करण–अकरण र वाक्य संश्लेषण',
        titleEn: 'Grammar: Voice, Negation & Sentence Synthesis',
        stickers: [
          { stickerId: 'grammar_parts', label: 'वाच्य र करण–अकरण', sublabel: 'सकारात्मक ↔ नकारात्मक' },
          { stickerId: 'matra_book_pen', label: 'सन्धि र समास', sublabel: 'देव + आलय = देवालय' },
        ],
        bodyNe:
          '• करण ↔ अकरण: ऊ पढ्छ ↔ ऊ पढ्दैन। मैले लेखेँ ↔ मैले लेखिनँ।\n• वाच्य ३ प्रकारका हुन्छन्: कर्तृवाच्य (रामले भात खायो), कर्मवाच्य (रामद्वारा भात खाइयो), भाववाच्य (रामद्वारा सुतियो)।',
        keyPoints: [
          { term: 'सरल वाक्य', meaning: 'एउटा मात्र समापिका क्रिया भएको वाक्य' },
          { term: 'मिश्र वाक्य', meaning: 'मुख्य र आश्रित उपवाक्य मिलेको वाक्य (जब... तब)' },
        ],
        quiz: [
          {
            id: 'g7_ne_2_q1',
            question: '"बहिनीले गीत गाइन्" को अकरण रूप कुन हो?',
            options: ['बहिनीले गीत गाइनन्।', 'बहिनीले गीत गाए।', 'बहिनी गीत गाउँछे।'],
            correctIndex: 0,
            explanation: 'गाइन् को अकरण गाइनन् हुन्छ।',
          },
        ],
      },
      {
        id: 'g7_ne_3',
        number: 3,
        unitLabel: 'पाठ ३',
        pageRange: 'पृ. ४९–७०',
        titleNe: 'चिठी, निमन्त्रणा र तार्किक अनुच्छेद लेखन',
        titleEn: 'Official Letters & Structured Essays',
        stickers: [
          { stickerId: 'matra_book_pen', label: 'औपचारिक पत्र', sublabel: 'कार्यालयीय लेखन' },
          { stickerId: 'democracy_vote', label: 'सार्वजनिक सूचना', sublabel: 'स्पष्ट सन्देश' },
        ],
        bodyNe:
          'औपचारिक पत्रमा कार्यालयको नाम, मिति, विषय, विनम्र अनुरोध र निवेदकको पूरा विवरण लेखिन्छ। निबन्ध लेख्दा भूमिका, विषयको विश्लेषण र सकारात्मक निष्कर्ष समेट्नुपर्छ।',
        keyPoints: [
          { term: 'विषय लेखन', meaning: 'पत्रको उद्देश्य एक लाइनमा स्पष्ट पार्नु' },
          { term: 'सारांश', meaning: 'अनुच्छेदको एक-तिहाइ लम्बाइमा मुख्य आशय' },
        ],
        quiz: [
          {
            id: 'g7_ne_3_q1',
            question: 'कुनै अनुच्छेदको सारांश लेख्दा मूल अनुच्छेदको करिब कति भागमा लेखिन्छ?',
            options: ['एक-तिहाइ (१/३)', 'दोब्बर', 'जस्ताको तस्तै'],
            correctIndex: 0,
            explanation: 'सारांश करिब एक-तिहाइ शब्दमा लेखिनुपर्छ।',
          },
        ],
      },
    ],
  },
  {
    id: 'cdc_g7_english',
    gradeNumber: 7,
    classLabelNe: 'कक्षा ७',
    subjectName: 'English',
    titleNe: 'English - कक्षा ७',
    titleEn: 'English - Class 7',
    language: 'en',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'grammar_parts',
    coverImageUrl: APP_IMAGES.englishBookCover,
    chapters: [
      {
        id: 'g7_en_1',
        number: 1,
        unitLabel: 'Unit 1',
        pageRange: 'Pages 1–30',
        titleNe: 'Modals, Reported Speech र संवाद सीप',
        titleEn: 'Modal Verbs & Reported Speech Basics',
        stickers: [
          { stickerId: 'grammar_parts', label: 'can · must · should', sublabel: 'Modal Auxiliaries' },
          { stickerId: 'greetings_namaste', label: 'Reported Speech', sublabel: 'Direct -> Indirect' },
        ],
        bodyNe:
          '• Modals show ability, advice, or necessity: "We should keep our classroom clean." "Students must follow traffic signals."\n• Direct: Rita said, "I am happy." -> Indirect: Rita said that she was happy.',
        keyPoints: [
          { term: 'Should', meaning: 'Giving helpful advice (सल्लाह दिन)' },
          { term: 'Must', meaning: 'Strong rule or duty (अनिवार्य नियम)' },
        ],
        quiz: [
          {
            id: 'g7_en_1_q1',
            question: 'Change to Indirect: "Hari said, \'I play chess.\'"',
            options: ['Hari said that he played chess.', 'Hari said that he plays chess.', 'Hari said I play chess.'],
            correctIndex: 0,
            explanation: 'Simple present in direct speech shifts to simple past when the reporting verb is past ("said").',
          },
        ],
      },
      {
        id: 'g7_en_2',
        number: 2,
        unitLabel: 'Unit 2',
        pageRange: 'Pages 31–62',
        titleNe: 'Relative Clauses, Tag Questions र पठन बोध',
        titleEn: 'Relative Clauses & Question Tags',
        stickers: [
          { stickerId: 'story_library', label: 'who · which · where', sublabel: 'Relative Clauses' },
          { stickerId: 'matra_book_pen', label: 'Tag Questions', sublabel: "isn't it? · don't they?" },
        ],
        bodyNe:
          'Tag Question Rule: Positive statement -> Negative tag; Negative statement -> Positive tag.\n• "She likes music, doesn’t she?"\n• "They were not late, were they?"\nRelative pronouns connect clauses: who (people), which (things), where (places).',
        keyPoints: [
          { term: 'Positive -> Negative', meaning: 'You are a student, aren’t you?' },
          { term: 'Who / Which', meaning: 'The boy who won; the book which I read' },
        ],
        quiz: [
          {
            id: 'g7_en_2_q1',
            question: 'Add a tag question: "Nepal is beautiful, ___?"',
            options: ["isn't it", 'is it', "aren't it"],
            correctIndex: 0,
            explanation: 'Positive statement with "is" takes negative tag "isn’t it".',
          },
        ],
      },
      {
        id: 'g7_en_3',
        number: 3,
        unitLabel: 'Unit 3',
        pageRange: 'Pages 63–94',
        titleNe: 'प्रविधि र जीवनी लेखन (Biography & Paragraph)',
        titleEn: 'Writing Biographies & Informational Texts',
        stickers: [
          { stickerId: 'science_lab', label: 'Science & Tech', sublabel: 'Inventors & Discoveries' },
          { stickerId: 'story_library', label: 'Biography Map', sublabel: 'Birth · Work · Legacy' },
        ],
        bodyNe:
          'A biography tells the true life story of a notable person in chronological order: early life, education, major achievements, and contribution to society.',
        keyPoints: [
          { term: 'Chronological', meaning: 'समयको क्रमअनुसार (जन्म देखि उपलब्धि सम्म)' },
          { term: 'Topic Sentence', meaning: 'अनुच्छेदको मुख्य विचार बताउने पहिलो वाक्य' },
        ],
        quiz: [
          {
            id: 'g7_en_3_q1',
            question: 'In what order is a biography usually written?',
            options: ['Chronological time order', 'Random order', 'Alphabetical order'],
            correctIndex: 0,
            explanation: 'Biographies follow events from birth through later achievements.',
          },
        ],
      },
    ],
  },
  {
    id: 'cdc_g7_math',
    gradeNumber: 7,
    classLabelNe: 'कक्षा ७',
    subjectName: 'Mathematics',
    titleNe: 'गणित - कक्षा ७',
    titleEn: 'Mathematics - Class 7',
    language: 'ne',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'triangle_angles',
    coverImageUrl: APP_IMAGES.mathTablesCover,
    chapters: [
      {
        id: 'g7_ma_1',
        number: 1,
        unitLabel: 'एकाइ १',
        pageRange: 'पृ. १–३४',
        titleNe: 'समूह (Sets), नाफा–नोक्सान र साधारण ब्याज',
        titleEn: 'Sets, Profit & Loss, and Simple Interest',
        stickers: [
          { stickerId: 'nepal_coins', label: 'नाफा र ब्याज', sublabel: 'I = (P × T × R) / 100' },
          { stickerId: 'fractions_pie', label: 'समूह सिद्धान्त', sublabel: 'A ∪ B · A ∩ B' },
        ],
        bodyNe:
          '• परिभाषित वस्तुको सङ्ग्रहलाई समूह (Set) भनिन्छ। जस्तै: A = {2, 4, 6}।\n• नाफा = विक्रय मूल्य (SP) - क्रय मूल्य (CP)\n• साधारण ब्याज (I) = (साँवा P × समय T × दर R) ÷ १००।',
        exampleBox: {
          title: 'उदाहरण: साधारण ब्याज',
          content: 'P = रू ५,०००, T = २ वर्ष, R = १०%\nI = (5000 × 2 × 10) / 100 = रू १,०००',
        },
        keyPoints: [
          { term: 'नाफा %', meaning: '(नाफा ÷ क्रय मूल्य) × १००%' },
          { term: 'साधारण ब्याज', meaning: 'I = PTR / 100, मिश्रधन A = P + I' },
        ],
        quiz: [
          {
            id: 'g7_ma_1_q1',
            question: 'यदि क्रय मूल्य रू ५०० र विक्रय मूल्य रू ५७५ भए नाफा कति भयो?',
            options: ['रू ७५', 'रू ५०', 'रू २५'],
            correctIndex: 0,
            explanation: 'नाफा = SP - CP = ५७५ - ५०० = रू ७५।',
          },
        ],
      },
      {
        id: 'g7_ma_2',
        number: 2,
        unitLabel: 'एकाइ २',
        pageRange: 'पृ. ३५–७०',
        titleNe: 'घाताङ्क (Indices), सूत्र र एकघात समीकरण',
        titleEn: 'Laws of Indices, Algebraic Identities & Equations',
        stickers: [
          { stickerId: 'algebra_balance', label: '(a + b)²', sublabel: 'a² + 2ab + b²' },
          { stickerId: 'graph_chart', label: 'निर्देशाङ्क (x, y)', sublabel: 'Cartesian Plane' },
        ],
        bodyNe:
          'घाताङ्क नियम:\n• a^m × a^n = a^(m+n)\n• a^m ÷ a^n = a^(m-n)\n• a^0 = 1 (जहाँ a ≠ 0)\nमहत्त्वपूर्ण सूत्र: (a + b)² = a² + 2ab + b² र (a - b)² = a² - 2ab + b²।',
        keyPoints: [
          { term: 'a^0', meaning: 'कुनै पनि शून्येतर सङ्ख्याको घात ० हुँदा मान १ हुन्छ' },
          { term: 'x² - y²', meaning: '(x + y)(x - y)' },
        ],
        quiz: [
          {
            id: 'g7_ma_2_q1',
            question: '2³ × 2² को मान घाताङ्कमा कति हुन्छ?',
            options: ['2⁵ (= 32)', '2⁶', '4⁵'],
            correctIndex: 0,
            explanation: 'समान आधार हुँदा गुणनमा घात जोडिन्छ: 2^(3+2) = 2⁵।',
          },
        ],
      },
      {
        id: 'g7_ma_3',
        number: 3,
        unitLabel: 'एकाइ ३',
        pageRange: 'पृ. ७१–१०८',
        titleNe: 'त्रिभुजको समरूपता/सर्वसमता र वृत्त क्षेत्रफल',
        titleEn: 'Congruence, Triangles & Mensuration',
        stickers: [
          { stickerId: 'triangle_angles', label: 'SSS · SAS · ASA', sublabel: 'सर्वसम त्रिभुज' },
          { stickerId: 'shapes_geometry', label: 'वृत्त (Circle)', sublabel: 'C = 2πr · A = πr²' },
        ],
        bodyNe:
          'दुई त्रिभुजको आकार र नाप ठ्याक्कै बराबर भएमा तिनीहरू सर्वसम (Congruent, ≅) हुन्छन् (SSS, SAS, ASA, RHS तथ्यहरू)। त्रिभुजको कुनै एक भुजा लम्ब्याउँदा बनेको बाहिरी कोण दुई विपरीत भित्री कोणको योगसँग बराबर हुन्छ।',
        keyPoints: [
          { term: 'वृत्तको परिधि', meaning: 'C = 2πr (जहाँ π ≈ 22/7)' },
          { term: 'त्रिभुज क्षेत्रफल', meaning: '1/2 × आधार (b) × उचाइ (h)' },
        ],
        quiz: [
          {
            id: 'g7_ma_3_q1',
            question: 'कुनै त्रिभुजका दुई कोण ५०° र ६०° छन् भने तेस्रो कोण कति हुन्छ?',
            options: ['७०°', '८०°', '९०°'],
            correctIndex: 0,
            explanation: '१८०° - (५०° + ६०°) = ७०°।',
          },
        ],
      },
    ],
  },
  {
    id: 'cdc_g7_science',
    gradeNumber: 7,
    classLabelNe: 'कक्षा ७',
    subjectName: 'Science & Technology',
    titleNe: 'विज्ञान तथा प्रविधि - कक्षा ७',
    titleEn: 'Science and Technology - Class 7',
    language: 'ne',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'science_lab',
    coverImageUrl: APP_IMAGES.scienceBookCover,
    chapters: [
      {
        id: 'g7_sc_1',
        number: 1,
        unitLabel: 'एकाइ १',
        pageRange: 'पृ. १–३५',
        titleNe: 'परमाणु (Atom), अणु (Molecule) र अम्ल–क्षार',
        titleEn: 'Atoms, Elements & Acids-Bases',
        stickers: [
          { stickerId: 'science_lab', label: 'अम्ल र क्षार', sublabel: 'लिटमस पेपर परीक्षण' },
          { stickerId: 'plant_leaf_sun', label: 'तन्तु र अङ्ग', sublabel: 'वनस्पति प्रजनन' },
        ],
        bodyNe:
          'तत्त्वको सबैभन्दा सानो एकाइ परमाणु (Atom) हो। अम्ल (Acid) स्वादमा अमिलो हुन्छ र निलो लिटमसलाई रातो बनाउँछ (जस्तै: कागती र सिरका)। क्षार (Base) स्वादमा तीतो र स्पर्शमा चिप्लो हुन्छ र रातो लिटमसलाई निलो बनाउँछ।',
        keyPoints: [
          { term: 'प्रमुख तत्त्व संकेत', meaning: 'H (हाइड्रोजन), O (अक्सिजन), C (कार्बन), N (नाइट्रोजन)' },
          { term: 'अम्ल (Acid)', meaning: 'निलो लिटमस -> रातो (Blue to Red)' },
        ],
        quiz: [
          {
            id: 'g7_sc_1_q1',
            question: 'अम्लले निलो लिटमस पेपरलाई कुन रङमा बदल्छ?',
            options: ['रातो (Red)', 'हरियो', 'पहेँलो'],
            correctIndex: 0,
            explanation: 'अम्लले निलो लिटमसलाई रातो बनाउँछ।',
          },
        ],
      },
      {
        id: 'g7_sc_2',
        number: 2,
        unitLabel: 'एकाइ २',
        pageRange: 'पृ. ३६–७२',
        titleNe: 'ताप, प्रकाश परावर्तन र ध्वनि तरङ्ग',
        titleEn: 'Heat Transfer, Reflection of Light & Sound',
        stickers: [
          { stickerId: 'sun_hill_nepal', label: 'प्रकाश र ऐना', sublabel: 'परावर्तनको नियम' },
          { stickerId: 'electric_circuit', label: 'ताप प्रसारण', sublabel: 'चालन · संवहन · विकिरण' },
        ],
        bodyNe:
          'ताप ३ विधिबाट सर्छ: ठोसमा चालन (Conduction), तरल/ग्यासमा संवहन (Convection) र शून्यमा विकिरण (Radiation - सूर्यको ताप पृथ्वीमा आउनु)। समतल ऐनाबाट परावर्तन हुँदा आपतन कोण (∠i) = परावर्तन कोण (∠r) हुन्छ।',
        keyPoints: [
          { term: 'विकिरण (Radiation)', meaning: 'माध्यम बिना नै सूर्यको ताप पृथ्वीमा आउने विधि' },
          { term: 'ध्वनि (Sound)', meaning: 'कम्पनबाट उत्पन्न हुने तरङ्ग (शून्यमा यात्रा गर्दैन)' },
        ],
        quiz: [
          {
            id: 'g7_sc_2_q1',
            question: 'सूर्यको ताप पृथ्वीमा कुन विधिबाट आइपुग्छ?',
            options: ['विकिरण (Radiation)', 'चालन (Conduction)', 'संवहन'],
            correctIndex: 0,
            explanation: 'अन्तरिक्षमा हावा नहुँदा पनि विकिरण विधिबाट सूर्यको ताप पृथ्वीमा पुग्छ।',
          },
        ],
      },
      {
        id: 'g7_sc_3',
        number: 3,
        unitLabel: 'एकाइ ३',
        pageRange: 'पृ. ७३–१०५',
        titleNe: 'स्थिर विद्युत्, चुम्बक र माटो–चट्टान',
        titleEn: 'Static Electricity, Magnetism & Earth Rocks',
        stickers: [
          { stickerId: 'magnet_compass', label: 'चुम्बकीय क्षेत्र', sublabel: 'दिक्‌सूचक यन्त्र' },
          { stickerId: 'water_cycle', label: 'चट्टान चक्र', sublabel: 'आग्नेय · अवसादी · कायान्तरित' },
        ],
        bodyNe:
          'पृथ्वीमा तीन प्रकारका चट्टान पाइन्छन्: आग्नेय (Igneous - म्याग्मा जमेर), अवसादी (Sedimentary - तह जमेर) र कायान्तरित (Metamorphic - ताप र चापले रूप बदलिएर)।',
        keyPoints: [
          { term: 'आग्नेय चट्टान', meaning: 'लाभा/म्याग्मा सेलाएर बनेको कडा चट्टान (जस्तै: ग्रेनाइट)' },
          { term: 'मार्बल (Marble)', meaning: 'चुनढुङ्गाबाट बनेको कायान्तरित चट्टान' },
        ],
        quiz: [
          {
            id: 'g7_sc_3_q1',
            question: 'तह–तह भएर जमेर बन्ने चट्टान कुन हो?',
            options: ['अवसादी चट्टान (Sedimentary)', 'आग्नेय चट्टान', 'ग्रेनाइट'],
            correctIndex: 0,
            explanation: 'नदी र हावाले थुपारेका कण तह जमेर अवसादी चट्टान बन्छ।',
          },
        ],
      },
    ],
  },
  {
    id: 'cdc_g7_social',
    gradeNumber: 7,
    classLabelNe: 'कक्षा ७',
    subjectName: 'Social Studies',
    titleNe: 'सामाजिक अध्ययन तथा मानव मूल्य शिक्षा - कक्षा ७',
    titleEn: 'Social Studies & Human Values - Class 7',
    language: 'ne',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'nepal_map_regions',
    coverImageUrl: APP_IMAGES.nepaliBookCover,
    chapters: [
      {
        id: 'g7_so_1',
        number: 1,
        unitLabel: 'एकाइ १',
        pageRange: 'पृ. १–३२',
        titleNe: 'मल्ल काल, पृथ्वीनारायण शाह र नेपाल एकीकरण',
        titleEn: 'Malla Period & Unification of Nepal',
        stickers: [
          { stickerId: 'flag_heritage', label: 'मल्लकालीन कला', sublabel: 'पाटन · भक्तपुर · काठमाडौँ' },
          { stickerId: 'democracy_vote', label: 'नेपाल एकीकरण', sublabel: 'साझा फूलबारी नेपाल' },
        ],
        bodyNe:
          'मल्ल काल (जयस्थिति मल्ल, प्रताप मल्ल, भूपतीन्द्र मल्ल) काठमाडौँ उपत्यकाको कला, मन्दिर, दरबार र जात्राका लागि प्रसिद्ध छ। वि.सं. १८२५ मा पृथ्वीनारायण शाहले बाइसे–चौबिसे राज्य एकीकरण गरी आधुनिक नेपालको जग बसाल्नुभयो।',
        keyPoints: [
          { term: 'दिव्योपदेश', meaning: 'पृथ्वीनारायण शाहको राष्ट्र निर्माण सम्बन्धी महत्त्वपूर्ण उपदेश' },
          { term: 'पचपन्न झ्याले दरबार', meaning: 'भक्तपुरमा भूपतीन्द्र मल्लले बनाएको विश्वप्रसिद्ध कला' },
        ],
        quiz: [
          {
            id: 'g7_so_1_q1',
            question: '"नेपाल चार जात छत्तीस वर्णको साझा फूलबारी हो" भन्ने भनाइ कसको हो?',
            options: ['पृथ्वीनारायण शाह', 'भानुभक्त आचार्य', 'अंशुवर्मा'],
            correctIndex: 0,
            explanation: 'पृथ्वीनारायण शाहले आफ्नो दिव्योपदेशमा यो अमर वाक्य भन्नुभएको हो।',
          },
        ],
      },
      {
        id: 'g7_so_2',
        number: 2,
        unitLabel: 'एकाइ २',
        pageRange: 'पृ. ३३–६८',
        titleNe: 'संविधानवाद, लोकतन्त्र र मानव अधिकार',
        titleEn: 'Constitution, Democracy & Human Rights',
        stickers: [
          { stickerId: 'democracy_vote', label: 'तीन अङ्ग', sublabel: 'व्यवस्थापिका · कार्यपालिका · न्यायपालिका' },
          { stickerId: 'greetings_namaste', label: 'कानुनी राज्य', sublabel: 'समान न्याय' },
        ],
        bodyNe:
          'लोकतान्त्रिक शासनमा सरकारका तीन प्रमुख अङ्ग हुन्छन्: कानुन बनाउने व्यवस्थापिका (संसद्), कार्यान्वयन गर्ने कार्यपालिका (मन्त्रिपरिषद्) र न्याय दिने न्यायपालिका (अदालत)।',
        keyPoints: [
          { term: 'सङ्घीय गणतन्त्र', meaning: 'सङ्घ, प्रदेश र स्थानीय गरी तीन तहको सरकार' },
          { term: 'मौलिक हक', meaning: 'संविधानले ग्यारेन्टी गरेका नागरिक अधिकार' },
        ],
        quiz: [
          {
            id: 'g7_so_2_q1',
            question: 'देशको लागि आवश्यक कानुन निर्माण गर्ने राज्यको अङ्ग कुन हो?',
            options: ['व्यवस्थापिका (संसद्)', 'कार्यपालिका', 'न्यायपालिका'],
            correctIndex: 0,
            explanation: 'व्यवस्थापिकाले देशका लागि कानुन बनाउँछ।',
          },
        ],
      },
      {
        id: 'g7_so_3',
        number: 3,
        unitLabel: 'एकाइ ३',
        pageRange: 'पृ. ६९–९८',
        titleNe: 'विश्वका महादेश, महासागर र नेपालको जलस्रोत',
        titleEn: 'Continents, Oceans & Nepal River Systems',
        stickers: [
          { stickerId: 'nepal_map_regions', label: 'कोशी · गण्डकी · कर्णाली', sublabel: 'नेपालका प्रमुख नदी' },
          { stickerId: 'solar_system_earth', label: '७ महादेश', sublabel: 'एसिया देखि अन्टार्कटिका' },
        ],
        bodyNe:
          'विश्वमा ७ महादेश (एसिया सबैभन्दा ठूलो) र ५ महासागर (प्रशान्त महासागर सबैभन्दा ठूलो) छन्। नेपालमा सप्तकोशी, सप्तगण्डकी र कर्णाली तीन ठूला नदी प्रणाली हुन् जसबाट जलविद्युत् उत्पादन गरिन्छ।',
        keyPoints: [
          { term: 'सप्तकोशी', meaning: 'नेपालको सबैभन्दा ठूलो नदी प्रणाली' },
          { term: 'कर्णाली', meaning: 'नेपालको सबैभन्दा लामो नदी (५०७ किमी)' },
        ],
        quiz: [
          {
            id: 'g7_so_3_q1',
            question: 'नेपालको सबैभन्दा लामो नदी कुन हो?',
            options: ['कर्णाली', 'महाकाली', 'वाग्मती'],
            correctIndex: 0,
            explanation: 'कर्णाली नेपालको सबैभन्दा लामो नदी हो।',
          },
        ],
      },
    ],
  },

  // ======================== कक्षा ८ (Grade 8) ========================
  {
    id: 'cdc_g8_english',
    gradeNumber: 8,
    classLabelNe: 'कक्षा ८',
    subjectName: 'English',
    titleNe: 'English - कक्षा ८',
    titleEn: 'English - Class 8',
    language: 'en',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'grammar_parts',
    coverImageUrl: APP_IMAGES.englishBookCover,
    chapters: [
      {
        id: 'g8_en_1',
        number: 1,
        unitLabel: 'Unit 1',
        pageRange: 'Pages 1–32',
        titleNe: 'Conditional Sentences र Causative Verbs (BLE Focus)',
        titleEn: 'Conditional Sentences & Causative Verbs',
        stickers: [
          { stickerId: 'grammar_parts', label: 'If + V1, will + V1', sublabel: 'Zero, First & Second Conditional' },
          { stickerId: 'greetings_namaste', label: 'Make / Have / Get', sublabel: 'Causative Structures' },
        ],
        bodyNe:
          '• First Conditional (Likely): "If you study well, you will score high in BLE."\n• Second Conditional (Imaginary): "If I had wings, I would fly over Mt. Everest."\n• Causative: "The teacher made the students write an essay."',
        keyPoints: [
          { term: 'Type 1 Conditional', meaning: 'If + Present Simple, ... will + V1' },
          { term: 'Type 2 Conditional', meaning: 'If + Past Simple, ... would + V1' },
        ],
        quiz: [
          {
            id: 'g8_en_1_q1',
            question: 'Complete: "If it rains tomorrow, we ___ stay inside."',
            options: ['will', 'would have', 'were'],
            correctIndex: 0,
            explanation: 'Real future condition uses "If + present simple, will + V1".',
          },
        ],
      },
      {
        id: 'g8_en_2',
        number: 2,
        unitLabel: 'Unit 2',
        pageRange: 'Pages 33–66',
        titleNe: 'साहित्य, अनुच्छेद सार र Newspaper Report Writing',
        titleEn: 'News Reports, Summaries & Direct/Indirect Speech',
        stickers: [
          { stickerId: 'story_library', label: 'News Report', sublabel: 'Headline · Byline · Lead' },
          { stickerId: 'matra_book_pen', label: 'Connectors', sublabel: 'Although · Despite · Because' },
        ],
        bodyNe:
          'News Report Structure: Short bold Headline, Byline & Dateline (e.g. "Kathmandu, May 14:"), Lead paragraph answering Who/What/When/Where, and supporting details.\nConnectors contrast ideas: "Although it was cold, they climbed the trail." / "In spite of the cold, ..."',
        keyPoints: [
          { term: 'Although / Even though', meaning: 'Followed by a full clause (Subject + Verb)' },
          { term: 'Despite / In spite of', meaning: 'Followed by a noun phrase or V-ing' },
        ],
        quiz: [
          {
            id: 'g8_en_2_q1',
            question: 'Choose the right word: "___ the heavy rain, the match continued."',
            options: ['Despite', 'Although', 'Because'],
            correctIndex: 0,
            explanation: '"Despite" goes before a noun phrase ("the heavy rain").',
          },
        ],
      },
      {
        id: 'g8_en_3',
        number: 3,
        unitLabel: 'Unit 3',
        pageRange: 'Pages 67–98',
        titleNe: 'प्रभावकारी निबन्ध र CV / Letter to the Editor',
        titleEn: 'Persuasive Essays & Letter to the Editor',
        stickers: [
          { stickerId: 'democracy_vote', label: 'Civic Letters', sublabel: 'Letter to the Editor' },
          { stickerId: 'science_lab', label: 'Digital Literacy', sublabel: 'Critical Reading' },
        ],
        bodyNe:
          'When writing a Letter to the Editor about local cleanliness or road safety, state the problem clearly in Paragraph 1, explain impacts in Paragraph 2, and suggest practical solutions in Paragraph 3.',
        keyPoints: [
          { term: 'Editorial Letter', meaning: 'समाजको साझा समस्या पत्रिकामा उठाउने पत्र' },
          { term: 'Proofreading', meaning: 'व्याकरण, काल र हिज्जे जाँच गर्ने अन्तिम चरण' },
        ],
        quiz: [
          {
            id: 'g8_en_3_q1',
            question: 'What is the main purpose of a Letter to the Editor?',
            options: ['To raise public awareness on community issues', 'To invite a friend to dinner', 'To write a fictional poem'],
            correctIndex: 0,
            explanation: 'Letters to the editor draw public and authority attention to real civic concerns.',
          },
        ],
      },
    ],
  },
  {
    id: 'cdc_g8_math',
    gradeNumber: 8,
    classLabelNe: 'कक्षा ८',
    subjectName: 'Mathematics',
    titleNe: 'Mathematics - कक्षा ८',
    titleEn: 'Mathematics - Class 8',
    language: 'en',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'triangle_angles',
    coverImageUrl: APP_IMAGES.mathTablesCover,
    chapters: [
      {
        id: 'g8_ma_1',
        number: 1,
        unitLabel: 'Unit 1',
        pageRange: 'Pages 1–36',
        titleNe: 'पाइथागोरस प्रमेय र त्रिभुज/चतुर्भुज रचना (BLE)',
        titleEn: 'Pythagoras Theorem & Polygon Geometry',
        stickers: [
          { stickerId: 'triangle_angles', label: 'h² = p² + b²', sublabel: 'Pythagoras Theorem' },
          { stickerId: 'shapes_geometry', label: 'Polygons', sublabel: 'Sum = (n - 2) × 180°' },
        ],
        bodyNe:
          'In any right-angled triangle, the square of the hypotenuse (h) equals the sum of the squares of perpendicular (p) and base (b): h² = p² + b².\nCommon Pythagorean triples: (3, 4, 5), (5, 12, 13), (6, 8, 10).\nSum of interior angles of an n-sided polygon = (n - 2) × 180°.',
        exampleBox: {
          title: 'Worked Problem',
          content: 'If p = 6 cm and b = 8 cm:\nh = √(6² + 8²) = √(36 + 64) = √100 = 10 cm',
        },
        keyPoints: [
          { term: 'Hypotenuse (कर्ण)', meaning: 'समकोण (90°) को ठ्याक्कै अगाडिको सबैभन्दा लामो भुजा' },
          { term: 'Polygon Exterior Sum', meaning: 'कुनै पनि बहुभुजको बाहिरी कोणको योग = 360°' },
        ],
        quiz: [
          {
            id: 'g8_ma_1_q1',
            question: 'What is the hypotenuse if p = 3 cm and b = 4 cm?',
            options: ['5 cm', '7 cm', '12 cm'],
            correctIndex: 0,
            explanation: '√(3² + 4²) = √(9 + 16) = √25 = 5 cm.',
          },
        ],
      },
      {
        id: 'g8_ma_2',
        number: 2,
        unitLabel: 'Unit 2',
        pageRange: 'Pages 37–72',
        titleNe: 'युगपत समीकरण (Simultaneous Equations) र गुणनखण्ड',
        titleEn: 'Factorization, Quadratic Basics & Simultaneous Equations',
        stickers: [
          { stickerId: 'algebra_balance', label: 'x + y = 10, x - y = 2', sublabel: 'Elimination Method' },
          { stickerId: 'fractions_pie', label: 'Algebraic HCF/LCM', sublabel: 'Rational Expressions' },
        ],
        bodyNe:
          'To solve two linear equations in two variables (x + y = 10 and x - y = 2), add both equations to eliminate y: 2x = 12 => x = 6, then y = 4.\nFactorization formulas:\n• a² - b² = (a + b)(a - b)\n• a² + 2ab + b² = (a + b)²',
        keyPoints: [
          { term: 'Degree 1 Equation', meaning: 'ग्राफमा सधैँ सिधा रेखा (Straight line) बन्छ' },
          { term: 'Middle Term Split', meaning: 'x² + 5x + 6 = (x + 2)(x + 3)' },
        ],
        quiz: [
          {
            id: 'g8_ma_2_q1',
            question: 'Factorize: x² - 9',
            options: ['(x + 3)(x - 3)', '(x - 3)²', '(x + 9)(x - 1)'],
            correctIndex: 0,
            explanation: 'Using a² - b² = (a+b)(a-b), x² - 3² = (x+3)(x-3).',
          },
        ],
      },
      {
        id: 'g8_ma_3',
        number: 3,
        unitLabel: 'Unit 3',
        pageRange: 'Pages 73–108',
        titleNe: 'छुट, भ्याट (VAT), चक्रीय ब्याज र तथ्याङ्क',
        titleEn: 'Discount, VAT, Compound Interest & Mean/Median',
        stickers: [
          { stickerId: 'nepal_coins', label: '13% VAT & Discount', sublabel: 'SP = MP - Discount' },
          { stickerId: 'graph_chart', label: 'Mean · Median · Mode', sublabel: 'Statistics' },
        ],
        bodyNe:
          '• Discount is calculated on Marked Price (MP): SP = MP - Discount.\n• VAT (Value Added Tax in Nepal = 13%) is added on Selling Price: SP with VAT = SP + 13% of SP.\n• Median is the middle value when data is arranged in ascending order.',
        keyPoints: [
          { term: 'Nepal VAT Rate', meaning: '१३% मूल्य अभिवृद्धि कर (SP मा लाग्छ)' },
          { term: 'Mean (औसत)', meaning: 'Σx / N (सबै मानको योग ÷ सङ्ख्या)' },
        ],
        quiz: [
          {
            id: 'g8_ma_3_q1',
            question: 'Find the median of: 3, 7, 9, 12, 15',
            options: ['9', '7', '12'],
            correctIndex: 0,
            explanation: 'The numbers are in order and the middle (3rd) value is 9.',
          },
        ],
      },
    ],
  },
  {
    id: 'cdc_g8_science',
    gradeNumber: 8,
    classLabelNe: 'कक्षा ८',
    subjectName: 'Science & Technology',
    titleNe: 'विज्ञान तथा प्रविधि - कक्षा ८',
    titleEn: 'Science and Technology - Class 8',
    language: 'ne',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'science_lab',
    coverImageUrl: APP_IMAGES.scienceBookCover,
    chapters: [
      {
        id: 'g8_sc_1',
        number: 1,
        unitLabel: 'एकाइ १',
        pageRange: 'पृ. १–३८',
        titleNe: 'बल, गति, तरल चाप र कार्य–ऊर्जा–सामर्थ्य',
        titleEn: 'Velocity, Acceleration, Pressure & Power',
        stickers: [
          { stickerId: 'science_lab', label: 'चाप (P = F / A)', sublabel: 'पास्कल एकाइ (Pa)' },
          { stickerId: 'electric_circuit', label: 'कार्य र सामर्थ्य', sublabel: 'W = F × d · P = W / t' },
        ],
        bodyNe:
          '• गति (Velocity) = विस्थापन / समय (m/s)\n• प्रवेग (Acceleration, a) = (v - u) / t (m/s²)\n• एकाइ क्षेत्रफलमा लाग्ने लम्ब बललाई चाप (Pressure = F / A) भनिन्छ, जसको एकाइ पास्कल (Pa) हो। तरलको गहिराइसँगै चाप (P = hdg) बढ्छ।',
        keyPoints: [
          { term: 'कार्य (Work)', meaning: 'W = F × d (एकाइ: Joule)' },
          { term: 'सामर्थ्य (Power)', meaning: 'P = W / t (एकाइ: Watt)' },
        ],
        quiz: [
          {
            id: 'g8_sc_1_q1',
            question: 'चाप (Pressure) को SI एकाइ के हो?',
            options: ['पास्कल (Pa)', 'जुल (J)', 'वाट (W)'],
            correctIndex: 0,
            explanation: 'चाप N/m² अर्थात् पास्कल (Pa) मा नापिन्छ।',
          },
        ],
      },
      {
        id: 'g8_sc_2',
        number: 2,
        unitLabel: 'एकाइ २',
        pageRange: 'पृ. ३९–७४',
        titleNe: 'इलेक्ट्रोनिक संरचना, आवर्त तालिका र रासायनिक समीकरण',
        titleEn: 'Atomic Structure, Periodic Table (1–20) & Reactions',
        stickers: [
          { stickerId: 'science_lab', label: 'प्रोटोन · न्युट्रोन · इलेक्ट्रोन', sublabel: 'पेरिओडिक टेबल १–२०' },
          { stickerId: 'water_cycle', label: 'रासायनिक समीकरण', sublabel: '2H2 + O2 -> 2H2O' },
        ],
        bodyNe:
          'परमाणुको केन्द्रक (Nucleus) मा धनात्मक प्रोटोन (p⁺) र आवेशरहित न्युट्रोन (n⁰) हुन्छन्, र बाहिर कक्षमा ऋणात्मक इलेक्ट्रोन (e⁻) घुम्छन्। पहिलो २० तत्त्व (H देखि Ca सम्म) मा 2n² नियमअनुसार इलेक्ट्रोन (2, 8, 8, 2) भरिन्छन्।',
        keyPoints: [
          { term: 'परमाणु सङ्ख्या (Z)', meaning: 'केन्द्रकमा हुने प्रोटोनको सङ्ख्या' },
          { term: 'अणुसूत्र (Formula)', meaning: 'पानी: H₂O, नुन: NaCl, कार्बन डाइअक्साइड: CO₂' },
        ],
        quiz: [
          {
            id: 'g8_sc_2_q1',
            question: 'अक्सिजन (O) को परमाणु सङ्ख्या कति हो?',
            options: ['८', '६', '१२'],
            correctIndex: 0,
            explanation: 'अक्सिजन आवर्त तालिकाको ८औँ स्थानमा पर्छ।',
          },
        ],
      },
      {
        id: 'g8_sc_3',
        number: 3,
        unitLabel: 'एकाइ ३',
        pageRange: 'पृ. ७५–११२',
        titleNe: 'प्रजनन, पारिस्थितिक प्रणाली र प्रविधि (ICT)',
        titleEn: 'Reproduction, Ecosystem & Digital Technology',
        stickers: [
          { stickerId: 'plant_leaf_sun', label: 'खाद्य शृङ्खला', sublabel: 'उत्पादक -> उपभोक्ता' },
          { stickerId: 'human_body_heart', label: 'कोष विभाजन', sublabel: 'Mitosis र Meiosis' },
        ],
        bodyNe:
          'पारिस्थितिक प्रणाली (Ecosystem) मा जैविक घटक (उत्पादक हरियो बिरुवा, उपभोक्ता जीव र विच्छेदक ब्याक्टेरिया/ढुसी) तथा अजैविक घटक (हावा, पानी, माटो, प्रकाश) बीच सन्तुलन हुन्छ।',
        keyPoints: [
          { term: 'उत्पादक', meaning: 'प्रकाश संश्लेषणबाट खाना बनाउने हरियो वनस्पति' },
          { term: 'विच्छेदक', meaning: 'मरेका जीवलाई कुहाएर माटोमा मिलाउने सूक्ष्मजीव' },
        ],
        quiz: [
          {
            id: 'g8_sc_3_q1',
            question: 'पारिस्थितिक प्रणालीमा हरियो बिरुवालाई के भनिन्छ?',
            options: ['उत्पादक (Producer)', 'प्राथमिक उपभोक्ता', 'विच्छेदक'],
            correctIndex: 0,
            explanation: 'हरिया बिरुवाले सूर्यको ऊर्जा प्रयोग गरी खाना बनाउने भएकाले उत्पादक हुन्।',
          },
        ],
      },
    ],
  },
  {
    id: 'cdc_g8_social',
    gradeNumber: 8,
    classLabelNe: 'कक्षा ८',
    subjectName: 'Social Studies',
    titleNe: 'सामाजिक अध्ययन तथा मानव मूल्य शिक्षा - कक्षा ८',
    titleEn: 'Social Studies & Human Values - Class 8',
    language: 'ne',
    publisher: 'Curriculum Development Centre (CDC), Nepal',
    primarySticker: 'democracy_vote',
    coverImageUrl: APP_IMAGES.nepaliBookCover,
    chapters: [
      {
        id: 'g8_so_1',
        number: 1,
        unitLabel: 'एकाइ १',
        pageRange: 'पृ. १–३४',
        titleNe: 'दिगो विकास (SDGs), सङ्घीयता र सुशासन',
        titleEn: 'Sustainable Development, Federalism & Good Governance',
        stickers: [
          { stickerId: 'democracy_vote', label: 'सुशासन र पारदर्शिता', sublabel: 'नागरिक सहभागिता' },
          { stickerId: 'plant_leaf_sun', label: 'दिगो विकास लक्ष्य', sublabel: 'वातावरण र भविष्य सन्तुलन' },
        ],
        bodyNe:
          'भावी पुस्ताको आवश्यकतामा असर नपारी वर्तमान आवश्यकता पूरा गर्नु दिगो विकास (Sustainable Development) हो। सुशासनका चार आधार पारदर्शिता, जवाफदेहिता, सहभागिता र विधिको शासन हुन्।',
        keyPoints: [
          { term: 'विधिको शासन', meaning: 'कानुनभन्दा माथि कोही नहुनु' },
          { term: 'दिगो विकास', meaning: 'प्रकृति जोगाउँदै आर्थिक र सामाजिक उन्नति गर्नु' },
        ],
        quiz: [
          {
            id: 'g8_so_1_q1',
            question: 'सरकारी कामकाज जनताले स्पष्ट देख्न र जान्न पाउने अवस्था के हो?',
            options: ['पारदर्शिता (Transparency)', 'निरङ्कुशता', 'गोप्यता'],
            correctIndex: 0,
            explanation: 'पारदर्शिता सुशासनको प्रमुख स्तम्भ हो।',
          },
        ],
      },
      {
        id: 'g8_so_2',
        number: 2,
        unitLabel: 'एकाइ २',
        pageRange: 'पृ. ३५–७०',
        titleNe: 'राणा शासन, वि.सं. २००७ को क्रान्ति र आधुनिक नेपाल',
        titleEn: 'Rana Regime, 1951 Revolution & Modern History',
        stickers: [
          { stickerId: 'flag_heritage', label: 'प्रजातन्त्र २००७', sublabel: 'जनताको अधिकार उदय' },
          { stickerId: 'story_library', label: 'सहिदहरूको योगदान', sublabel: 'शुक्रराज · धर्मभक्त · गङ्गालाल · दशरथ' },
        ],
        bodyNe:
          'वि.सं. १९०३ को कोतपर्वपछि १०४ वर्षे जहानियाँ राणा शासन चल्यो। चार महान् सहिद (शुक्रराज शास्त्री, धर्मभक्त माथेमा, दशरथ चन्द, गङ्गालाल श्रेष्ठ) को बलिदान र जनआन्दोलनबाट वि.सं. २००७ फागुन ७ मा प्रजातन्त्र स्थापना भयो।',
        keyPoints: [
          { term: 'प्रजातन्त्र दिवस', meaning: 'वि.सं. २००७ फागुन ७ गते' },
          { term: 'संविधान सभा', meaning: '२०७२ असोज ३ मा नेपालको संविधान जारी' },
        ],
        quiz: [
          {
            id: 'g8_so_2_q1',
            question: 'नेपालमा पहिलो पटक प्रजातन्त्रको स्थापना कहिले भयो?',
            options: ['वि.सं. २००७ फागुन ७', 'वि.सं. १९९०', 'वि.सं. २०३६'],
            correctIndex: 0,
            explanation: '२००७ साल फागुन ७ गते राणा शासनको अन्त्य भई प्रजातन्त्र आयो।',
          },
        ],
      },
      {
        id: 'g8_so_3',
        number: 3,
        unitLabel: 'एकाइ ३',
        pageRange: 'पृ. ७१–१०४',
        titleNe: 'हावापानी परिवर्तन, विपद् व्यवस्थापन र अन्तर्राष्ट्रिय सम्बन्ध',
        titleEn: 'Climate Change, Disaster Preparedness & UN/SAARC',
        stickers: [
          { stickerId: 'water_cycle', label: 'जलवायु र विपद्', sublabel: 'भूकम्प · बाढी पहिरो सुरक्षा' },
          { stickerId: 'nepal_map_regions', label: 'SAARC र UN', sublabel: 'सार्क सचिवालय काठमाडौँ' },
        ],
        bodyNe:
          'हरितगृह ग्यास (CO₂) का कारण पृथ्वीको तापक्रम बढ्दा हिमाल पग्लने समस्या (Climate Change) बढेको छ। नेपाल संयुक्त राष्ट्रसङ्घ (UN) र सार्क (SAARC) को सक्रिय सदस्य राष्ट्र हो; सार्कको सचिवालय काठमाडौँमा छ।',
        keyPoints: [
          { term: 'SAARC स्थापना', meaning: 'डिसेम्बर ८, १९८५ (मुख्यालय: काठमाडौँ)' },
          { term: 'भूकम्प सुरक्षा', meaning: 'नआत्तिई टेबुलमुनि ओत लाग्ने र खुला चौरमा निस्कने' },
        ],
        quiz: [
          {
            id: 'g8_so_3_q1',
            question: 'दक्षिण एसियाली क्षेत्रीय सहयोग सङ्गठन (SAARC) को सचिवालय कुन सहरमा छ?',
            options: ['काठमाडौँ', 'ढाका', 'नयाँ दिल्ली'],
            correctIndex: 0,
            explanation: 'सार्क सचिवालय नेपालको राजधानी काठमाडौँ (ठमेल) मा रहेको छ।',
          },
        ],
      },
    ],
  },
];
