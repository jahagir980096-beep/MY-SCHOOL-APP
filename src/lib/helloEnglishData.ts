import { OFFLINE_EN_NE_DICTIONARY, type OfflineWordEntry } from './offlineDictionary';

export type HelloEnglishChallengeKind = 'dialogue' | 'grammar' | 'vocabulary';

export interface HelloEnglishUnit {
  unitNumber: number;
  id: string;
  titleEn: string;
  titleNe: string;
  titleHi: string;
  titleUr: string;
  levelLabel: string;
}

export interface HelloEnglishChallenge {
  id: string;
  index: number; // 1..N
  unitId: string;
  kind: HelloEnglishChallengeKind;
  english: string;
  hindi: string;
  nepali: string;
  urdu: string;
  pronunciationHint: string;
  tip: string;
  // For Fill-in-the-blank / Quiz mode
  blankPrompt: string;
  options: string[];
  correctOptionIndex: number;
}

export const HELLO_ENGLISH_UNITS: HelloEnglishUnit[] = [
  {
    unitNumber: 1,
    id: 'greetings',
    titleEn: 'Greetings & Introductions',
    titleNe: 'अभिवादन र परिचय',
    titleHi: 'अभिवादन और परिचय',
    titleUr: 'سلام اور تعارف',
    levelLabel: 'Starter',
  },
  {
    unitNumber: 2,
    id: 'school-class',
    titleEn: 'School & Classroom Talk',
    titleNe: 'विद्यालय र कक्षा कुराकानी',
    titleHi: 'स्कूल और कक्षा बातचीत',
    titleUr: 'اسکول اور کلاس بات چیت',
    levelLabel: 'Starter',
  },
  {
    unitNumber: 3,
    id: 'daily-routine',
    titleEn: 'Daily Routine & Home',
    titleNe: 'दैनिक जीवन र घर',
    titleHi: 'दैनिक दिनचर्या और घर',
    titleUr: 'روزمرہ معمولات اور گھر',
    levelLabel: 'Elementary',
  },
  {
    unitNumber: 4,
    id: 'polite-requests',
    titleEn: 'Polite Requests & Questions',
    titleNe: 'विनम्र अनुरोध र प्रश्नहरू',
    titleHi: 'विनम्र अनुरोध और प्रश्न',
    titleUr: 'شائستہ درخواستیں اور سوالات',
    levelLabel: 'Elementary',
  },
  {
    unitNumber: 5,
    id: 'market-shopping',
    titleEn: 'Shopping & Market English',
    titleNe: 'किनमेल र बजार अंग्रेजी',
    titleHi: 'खरीदारी और बाज़ार अंग्रेज़ी',
    titleUr: 'خریداری اور بازار انگلش',
    levelLabel: 'Pre-Int',
  },
  {
    unitNumber: 6,
    id: 'travel-directions',
    titleEn: 'Travel & Directions',
    titleNe: 'यात्रा र बाटो सोधपुछ',
    titleHi: 'यात्रा और दिशा पूछना',
    titleUr: 'سفر اور راستہ پوچھنا',
    levelLabel: 'Pre-Int',
  },
  {
    unitNumber: 7,
    id: 'health-feelings',
    titleEn: 'Health, Doctor & Feelings',
    titleNe: 'स्वास्थ्य र भावनाहरू',
    titleHi: 'स्वास्थ्य, डॉक्टर और भावनाएं',
    titleUr: 'صحت اور احساسات',
    levelLabel: 'Intermediate',
  },
  {
    unitNumber: 8,
    id: 'grammar-tenses',
    titleEn: 'Spoken Grammar & Tenses',
    titleNe: 'बोलचालको ग्रामर र काल',
    titleHi: 'बोलचाल का ग्रामर और काल',
    titleUr: 'بول چال گرامر اور زمانے',
    levelLabel: 'Intermediate',
  },
  {
    unitNumber: 9,
    id: 'phone-social',
    titleEn: 'Phone Calls & Confidence',
    titleNe: 'फोन र आत्मविश्वास संवाद',
    titleHi: 'फोन कॉल और आत्मविश्वास',
    titleUr: 'فون کال اور خود اعتمادی',
    levelLabel: 'Upper-Int',
  },
  {
    unitNumber: 10,
    id: 'vocab-daily',
    titleEn: 'Core Daily Words (100+)',
    titleNe: 'दैनिक उपयोगी शब्द (१००+)',
    titleHi: 'रोज़मर्रा के शब्द (100+)',
    titleUr: 'روزمرہ الفاظ (۱۰۰+)',
    levelLabel: 'Mastery',
  },
  {
    unitNumber: 11,
    id: 'vocab-school-science',
    titleEn: 'Study, Science & Tech Words',
    titleNe: 'अध्ययन र विज्ञान शब्दहरू',
    titleHi: 'पढ़ाई और विज्ञान के शब्द',
    titleUr: 'تعلیم اور سائنس الفاظ',
    levelLabel: 'Mastery',
  },
  {
    unitNumber: 12,
    id: 'vocab-a-to-z',
    titleEn: 'Complete A–Z Speaking Vault (900+)',
    titleNe: 'सम्पूर्ण A–Z बोल्ने अभ्यास (९००+)',
    titleHi: 'संपूर्ण A–Z बोलने का अभ्यास (900+)',
    titleUr: 'مکمل A–Z بولنے کی مشق (۹۰۰+)',
    levelLabel: 'Pro Vault',
  },
];

interface RawPhraseSpec {
  unitId: string;
  kind: 'dialogue' | 'grammar';
  english: string;
  hindi: string;
  nepali: string;
  urdu: string;
  pronunciationHint: string;
  tip: string;
  blankTarget: string;
  distractors: [string, string, string];
}

const CURATED_SPOKEN_PHRASES: RawPhraseSpec[] = [
  // Unit 1: Greetings & Introductions
  {
    unitId: 'greetings',
    kind: 'dialogue',
    english: 'Hello, nice to meet you.',
    hindi: 'नमस्ते, आपसे मिलकर अच्छा लगा।',
    nepali: 'नमस्ते, तपाईंलाई भेटेर खुसी लाग्यो।',
    urdu: 'ہیلو، آپ سے مل کر خوشی ہوئی۔',
    pronunciationHint: 'हे-लो, नाइस टू मीट यू',
    tip: 'Use when meeting someone for the first time.',
    blankTarget: 'meet',
    distractors: ['meat', 'met', 'meeting'],
  },
  {
    unitId: 'greetings',
    kind: 'dialogue',
    english: 'Good morning, how are you today?',
    hindi: 'सुप्रभात, आज आप कैसे हैं?',
    nepali: 'शुभ प्रभात, आज तपाईंलाई कस्तो छ?',
    urdu: 'صبح بخیر، آج آپ کیسے ہیں؟',
    pronunciationHint: 'गुड मॉर्निंग, हाउ आर यू टु-डे',
    tip: 'Friendly morning greeting for teachers and elders.',
    blankTarget: 'how',
    distractors: ['who', 'what', 'where'],
  },
  {
    unitId: 'greetings',
    kind: 'dialogue',
    english: 'I am doing very well, thank you.',
    hindi: 'मैं बिल्कुल ठीक हूँ, धन्यवाद।',
    nepali: 'म धेरै सन्चै छु, धन्यवाद।',
    urdu: 'میں بالکل ٹھیک ہوں، شکریہ۔',
    pronunciationHint: 'आइ एम डूइंग वेरी वेल, थैंक यू',
    tip: 'Polite answer when someone asks how you are.',
    blankTarget: 'well',
    distractors: ['will', 'wall', 'wool'],
  },
  {
    unitId: 'greetings',
    kind: 'dialogue',
    english: 'What is your good name please?',
    hindi: 'कृपया आपका शुभ नाम क्या है?',
    nepali: 'कृपया तपाईंको नाम के हो?',
    urdu: 'برائے مہربانی آپ کا نام کیا ہے؟',
    pronunciationHint: 'व्हॉट इज योर गुड नेम प्लीज',
    tip: 'Ask politely with "please" at the end.',
    blankTarget: 'name',
    distractors: ['came', 'same', 'game'],
  },
  {
    unitId: 'greetings',
    kind: 'dialogue',
    english: 'My name is Aarav and I live in Nepal.',
    hindi: 'मेरा नाम आरव है और मैं नेपाल में रहता हूँ।',
    nepali: 'मेरो नाम आरव हो र म नेपालमा बस्छु।',
    urdu: 'میرا نام آرو ہے اور میں نیپال میں رہتا ہوں۔',
    pronunciationHint: 'माइ नेम इज आरव एंड आइ लिव इन नेपाल',
    tip: 'Say "I live in..." for your city or country.',
    blankTarget: 'live',
    distractors: ['life', 'leave', 'left'],
  },
  {
    unitId: 'greetings',
    kind: 'dialogue',
    english: 'See you again tomorrow morning.',
    hindi: 'कल सुबह फिर मिलते हैं।',
    nepali: 'भोलि बिहान फेरि भेटौँला।',
    urdu: 'کل صبح پھر ملیں گے۔',
    pronunciationHint: 'सी यू अ-गेन टु-मॉरो मॉर्निंग',
    tip: 'Natural way to say goodbye until the next day.',
    blankTarget: 'tomorrow',
    distractors: ['yesterday', 'today', 'already'],
  },
  {
    unitId: 'greetings',
    kind: 'dialogue',
    english: 'Please speak a little more slowly.',
    hindi: 'कृपया थोड़ा धीरे बोलिए।',
    nepali: 'कृपया अलि बिस्तारै बोल्नुहोस्।',
    urdu: 'براہِ کرم ذرا آہستہ بولیں۔',
    pronunciationHint: 'प्लीज स्पीक अ लिटल मोर स्लो-ली',
    tip: 'Very helpful sentence during English conversations.',
    blankTarget: 'slowly',
    distractors: ['slow', 'loudly', 'fast'],
  },
  {
    unitId: 'greetings',
    kind: 'dialogue',
    english: 'Thank you so much for your kind help.',
    hindi: 'आपकी मदद के लिए बहुत-बहुत धन्यवाद।',
    nepali: 'तपाईंको सहयोगको लागि धेरै धन्यवाद।',
    urdu: 'آپ کی مدد کے لیے بہت شکریہ۔',
    pronunciationHint: 'थैंक यू सो मच फॉर योर काइंड हेल्प',
    tip: '"Thank you so much" shows warm gratitude.',
    blankTarget: 'help',
    distractors: ['held', 'hope', 'hold'],
  },
  {
    unitId: 'greetings',
    kind: 'dialogue',
    english: 'You are most welcome anytime.',
    hindi: 'आपका हमेशा स्वागत है।',
    nepali: 'तपाईंलाई सधैँ स्वागत छ।',
    urdu: 'آپ کا ہمیشہ خیر مقدم ہے۔',
    pronunciationHint: 'यू आर मोस्ट वेल-कम एनी-टाइम',
    tip: 'Polite reply to "Thank you".',
    blankTarget: 'welcome',
    distractors: ['come', 'coming', 'welcomed'],
  },
  {
    unitId: 'greetings',
    kind: 'dialogue',
    english: 'Have a wonderful day ahead.',
    hindi: 'आपका दिन शुभ और मंगलमय हो।',
    nepali: 'तपाईंको दिन शुभ रहोस्।',
    urdu: 'آپ کا دن اچھا گزرے۔',
    pronunciationHint: 'हैव अ वंडर-फुल डे अ-हेड',
    tip: 'Great closing line when parting ways.',
    blankTarget: 'wonderful',
    distractors: ['wonder', 'wondering', 'wander'],
  },

  // Unit 2: School & Classroom
  {
    unitId: 'school-class',
    kind: 'dialogue',
    english: 'May I come in, teacher?',
    hindi: 'क्या मैं अंदर आ सकता हूँ, सर/मैडम?',
    nepali: 'के म भित्र आउन सक्छु, गुरु?',
    urdu: 'کیا میں اندر آ سکتا ہوں، استاد جی؟',
    pronunciationHint: 'मे आइ कम इन, टीचर',
    tip: 'Always use "May I" for polite classroom permission.',
    blankTarget: 'come',
    distractors: ['came', 'going', 'coming'],
  },
  {
    unitId: 'school-class',
    kind: 'dialogue',
    english: 'Excuse me, could you please repeat that?',
    hindi: 'माफ़ कीजिए, क्या आप इसे दोहरा सकते हैं?',
    nepali: 'माफ गर्नुहोस्, के कृपया फेरि भन्न सक्नुहुन्छ?',
    urdu: 'معاف کیجیے، کیا آپ یہ دوبارہ فرما سکتے ہیں؟',
    pronunciationHint: 'एक्स-क्यूज मी, कुड यू प्लीज रि-पीट दैट',
    tip: '"Repeat that" means to say it one more time.',
    blankTarget: 'repeat',
    distractors: ['reply', 'report', 'repair'],
  },
  {
    unitId: 'school-class',
    kind: 'dialogue',
    english: 'I have completed my homework on time.',
    hindi: 'मैंने अपना होमवर्क समय पर पूरा कर लिया है।',
    nepali: 'मैले मेरो गृहकार्य समयमै पूरा गरेको छु।',
    urdu: 'میں نے اپنا ہوم ورک وقت پر مکمل کر لیا ہے۔',
    pronunciationHint: 'आइ हैव कम्-प्ली-टेड माइ होम-वर्क ऑन टाइम',
    tip: 'Use "on time" when something is not late.',
    blankTarget: 'completed',
    distractors: ['complete', 'completing', 'competed'],
  },
  {
    unitId: 'school-class',
    kind: 'dialogue',
    english: 'Please open your textbook to page ten.',
    hindi: 'कृपया अपनी किताब का पेज नंबर दस खोलें।',
    nepali: 'कृपया किताबको पाना नम्बर दस खोल्नुहोस्।',
    urdu: 'برائے مہربانی کتاب کا صفحہ نمبر دس کھولیں۔',
    pronunciationHint: 'प्लीज ओ-पन योर टेक्स्ट-बुक टू पेज टेन',
    tip: '"To page..." specifies the exact page number.',
    blankTarget: 'open',
    distractors: ['opened', 'opens', 'opening'],
  },
  {
    unitId: 'school-class',
    kind: 'dialogue',
    english: 'I did not understand this math question.',
    hindi: 'मुझे यह गणित का सवाल समझ नहीं आया।',
    nepali: 'मैले यो गणितको प्रश्न बुझिनँ।',
    urdu: 'مجھے یہ ریاضی کا سوال سمجھ نہیں آیا۔',
    pronunciationHint: 'आइ डिड नॉट अंडर-स्टैंड दिस मैथ क्वेस्चन',
    tip: 'After "did not", always use base verb "understand".',
    blankTarget: 'understand',
    distractors: ['understood', 'understanding', 'understands'],
  },
  {
    unitId: 'school-class',
    kind: 'dialogue',
    english: 'May I borrow your extra blue pen?',
    hindi: 'क्या मैं आपका अतिरिक्त नीला पेन उधार ले सकता हूँ?',
    nepali: 'के म तपाईंको अर्को नीलो कलम सापटी लिन सक्छु?',
    urdu: 'کیا میں آپ کا اضافی نیلا قلم لے سکتا ہوں؟',
    pronunciationHint: 'मे आइ बॉ-रो योर एक्स-ट्रा ब्लू पेन',
    tip: '"Borrow" = take temporarily; "Lend" = give temporarily.',
    blankTarget: 'borrow',
    distractors: ['lend', 'buy', 'bring'],
  },
  {
    unitId: 'school-class',
    kind: 'dialogue',
    english: 'Let us practice reading English aloud.',
    hindi: 'आइए ज़ोर से अंग्रेज़ी पढ़ने का अभ्यास करें।',
    nepali: 'आउनुहोस्, ठूलो स्वरले अंग्रेजी पढ्ने अभ्यास गरौँ।',
    urdu: 'آئیے بلند آواز میں انگریزی پڑھنے کی مشق کریں۔',
    pronunciationHint: 'लेट अस प्रैक्टिस रीडिंग इंग्लिश अ-लाउड',
    tip: 'Reading aloud builds mouth muscle fluency.',
    blankTarget: 'aloud',
    distractors: ['allow', 'allowed', 'loud'],
  },
  {
    unitId: 'school-class',
    kind: 'dialogue',
    english: 'When is our next science test?',
    hindi: 'हमारा अगला विज्ञान टेस्ट कब है?',
    nepali: 'हाम्रो अर्को विज्ञान परीक्षा कहिले छ?',
    urdu: 'ہمارا اگلا سائنس ٹیسٹ کب ہے؟',
    pronunciationHint: 'व्हेन इज आवर नेक्स्ट साइंस टेस्ट',
    tip: 'Use "When" to ask about time or date.',
    blankTarget: 'When',
    distractors: ['Where', 'Who', 'Why'],
  },

  // Unit 3: Daily Routine & Home
  {
    unitId: 'daily-routine',
    kind: 'dialogue',
    english: 'I wake up early at six every morning.',
    hindi: 'मैं हर सुबह छह बजे जल्दी उठता हूँ।',
    nepali: 'म हरेक बिहान छ बजे चाँडै उठ्छु।',
    urdu: 'میں ہر صبح چھ بجے جلدی اٹھتا ہوں۔',
    pronunciationHint: 'आइ वेक अप अर-ली एट सिक्स एव-री मॉर्निंग',
    tip: 'Use "at" before exact clock times like "at six".',
    blankTarget: 'at',
    distractors: ['in', 'on', 'to'],
  },
  {
    unitId: 'daily-routine',
    kind: 'dialogue',
    english: 'I brush my teeth and wash my face.',
    hindi: 'मैं अपने दाँत साफ़ करता हूँ और चेहरा धोता हूँ।',
    nepali: 'म दाँत माझ्छु र मुख धुन्छु।',
    urdu: 'میں دانت صاف کرتا ہوں اور منہ دھوتا ہوں۔',
    pronunciationHint: 'आइ ब्रश माइ टीथ एंड वॉश माइ फेस',
    tip: '"Teeth" is plural of "tooth".',
    blankTarget: 'teeth',
    distractors: ['tooth', 'tooths', 'teethes'],
  },
  {
    unitId: 'daily-routine',
    kind: 'dialogue',
    english: 'Mom is cooking delicious food in the kitchen.',
    hindi: 'माँ रसोई में स्वादिष्ट खाना बना रही हैं।',
    nepali: 'आमा भान्सामा मिठो खाना पकाउँदै हुनुहुन्छ।',
    urdu: 'امی باورچی خانے میں لذیذ کھانا پکا رہی ہیں۔',
    pronunciationHint: 'मॉम इज कुकिंग डि-लिशस फूड इन द किचन',
    tip: 'Action happening right now uses is/are + verb-ing.',
    blankTarget: 'cooking',
    distractors: ['cook', 'cooked', 'cooks'],
  },
  {
    unitId: 'daily-routine',
    kind: 'dialogue',
    english: 'Please drink plenty of clean water daily.',
    hindi: 'कृपया रोज़ पर्याप्त साफ़ पानी पिएँ।',
    nepali: 'कृपया दैनिक प्रशस्त सफा पानी पिउनुहोस्।',
    urdu: 'برائے مہربانی روزانہ صاف پانی خوب پیئیں۔',
    pronunciationHint: 'प्लीज ड्रिंक प्लेन्टी ऑफ क्लीन वॉटर डे-ली',
    tip: '"Plenty of" means a good, healthy amount.',
    blankTarget: 'plenty',
    distractors: ['many', 'much', 'few'],
  },
  {
    unitId: 'daily-routine',
    kind: 'dialogue',
    english: 'I go to bed before ten at night.',
    hindi: 'मैं रात दस बजे से पहले सो जाता हूँ।',
    nepali: 'म राति दस बजे अगावै सुत्छु।',
    urdu: 'میں رات دس بجے سے پہلے سو جاتا ہوں۔',
    pronunciationHint: 'आइ गो टू बेड बि-फोर टेन एट नाइट',
    tip: 'Say "at night", "in the morning", "in the evening".',
    blankTarget: 'night',
    distractors: ['knight', 'right', 'light'],
  },
  {
    unitId: 'daily-routine',
    kind: 'dialogue',
    english: 'Can we clean our study table together?',
    hindi: 'क्या हम मिलकर अपनी स्टडी टेबल साफ़ करें?',
    nepali: 'के हामी मिलेर अध्ययन टेबल सफा गरौँ?',
    urdu: 'کیا ہم مل کر اپنا مطالعہ کا میز صاف کریں؟',
    pronunciationHint: 'कैन वी क्लीन आवर स्टडी टेबल टु-गेदर',
    tip: '"Together" means with each other.',
    blankTarget: 'together',
    distractors: ['alone', 'apart', 'gather'],
  },

  // Unit 4: Polite Requests & Questions
  {
    unitId: 'polite-requests',
    kind: 'dialogue',
    english: 'Could you please help me carry this bag?',
    hindi: 'क्या आप यह बैग उठाने में मेरी मदद करेंगे?',
    nepali: 'के तपाईं मलाई यो झोला बोक्न सघाउनुहुन्छ?',
    urdu: 'کیا آپ یہ بیگ اٹھانے میں میری مدد کر سکتے ہیں؟',
    pronunciationHint: 'कुड यू प्लीज हेल्प मी कैरी दिस बैग',
    tip: '"Could you please..." is extra polite.',
    blankTarget: 'Could',
    distractors: ['Should', 'Must', 'Shall'],
  },
  {
    unitId: 'polite-requests',
    kind: 'dialogue',
    english: 'Excuse me, is this seat empty?',
    hindi: 'माफ़ कीजिए, क्या यह सीट खाली है?',
    nepali: 'माफ गर्नुहोस्, के यो सिट खाली छ?',
    urdu: 'معاف کیجیے، کیا یہ نشست خالی ہے؟',
    pronunciationHint: 'एक्स-क्यूज मी, इज दिस सीट एम्प-टी',
    tip: 'Great question for buses, classrooms, or halls.',
    blankTarget: 'empty',
    distractors: ['full', 'busy', 'heavy'],
  },
  {
    unitId: 'polite-requests',
    kind: 'dialogue',
    english: 'Wait a minute, I am almost ready.',
    hindi: 'एक मिनट रुकिए, मैं लगभग तैयार हूँ।',
    nepali: 'एक मिनेट पर्खनुहोस्, म लगभग तयार छु।',
    urdu: 'ایک منٹ رکیں، میں تقریباً تیار ہوں۔',
    pronunciationHint: 'वेट अ मिनट, आइ एम ऑल-मोस्ट रेडी',
    tip: 'Natural everyday spoken phrase.',
    blankTarget: 'almost',
    distractors: ['already', 'always', 'also'],
  },
  {
    unitId: 'polite-requests',
    kind: 'dialogue',
    english: 'I am sorry, that was my mistake.',
    hindi: 'मुझे खेद है, वह मेरी गलती थी।',
    nepali: 'माफ गर्नुहोस्, त्यो मेरो गल्ती थियो।',
    urdu: 'معذرت، وہ میری غلطی تھی۔',
    pronunciationHint: 'आइ एम सॉरी, दैट वॉज माइ मिस्टेक',
    tip: 'Polite apology builds respect.',
    blankTarget: 'mistake',
    distractors: ['correct', 'magic', 'message'],
  },
  {
    unitId: 'polite-requests',
    kind: 'dialogue',
    english: 'May I have a glass of cold water?',
    hindi: 'क्या मुझे एक गिलास ठंडा पानी मिल सकता है?',
    nepali: 'के म एक गिलास चिसो पानी पाउन सक्छु?',
    urdu: 'کیا مجھے ایک گلاس ٹھنڈا پانی مل سکتا ہے؟',
    pronunciationHint: 'मे आइ हैव अ ग्लास ऑफ कोल्ड वॉटर',
    tip: 'Polite way to ask for water at home or outside.',
    blankTarget: 'glass',
    distractors: ['grass', 'class', 'plate'],
  },

  // Unit 5: Market & Shopping
  {
    unitId: 'market-shopping',
    kind: 'dialogue',
    english: 'How much does this notebook cost?',
    hindi: 'इस कॉपी की कीमत कितनी है?',
    nepali: 'यो कापीको मूल्य कति हो?',
    urdu: 'اس کاپی کی قیمت کتنی ہے؟',
    pronunciationHint: 'हाउ मच डज दिस नोट-बुक कॉस्ट',
    tip: 'Use "How much" when asking about price.',
    blankTarget: 'cost',
    distractors: ['cast', 'coast', 'lost'],
  },
  {
    unitId: 'market-shopping',
    kind: 'dialogue',
    english: 'Can you give me a small discount?',
    hindi: 'क्या आप मुझे थोड़ी छूट दे सकते हैं?',
    nepali: 'के तपाईं मलाई अलिकति छुट दिन सक्नुहुन्छ?',
    urdu: 'کیا آپ مجھے کچھ رعایت دے سکتے ہیں؟',
    pronunciationHint: 'कैन यू गिव मी अ स्मॉल डिस-काउंट',
    tip: 'Useful phrase when shopping at local stores.',
    blankTarget: 'discount',
    distractors: ['account', 'amount', 'count'],
  },
  {
    unitId: 'market-shopping',
    kind: 'dialogue',
    english: 'Please pack these fresh apples carefully.',
    hindi: 'कृपया इन ताज़ा सेबों को ध्यान से पैक करें।',
    nepali: 'कृपया यी ताजा स्याउ राम्रोसँग प्याक गर्नुहोस्।',
    urdu: 'براہِ کرم ان تازہ سیبوں کو احتیاط سے پیک کریں۔',
    pronunciationHint: 'प्लीज पैक दीज फ्रेश एपल्स केयर-फुली',
    tip: 'Adverbs ending in -ly describe how an action is done.',
    blankTarget: 'carefully',
    distractors: ['care', 'careful', 'caring'],
  },
  {
    unitId: 'market-shopping',
    kind: 'dialogue',
    english: 'Do you accept digital QR payment?',
    hindi: 'क्या आप डिजिटल क्यूआर पेमेंट लेते हैं?',
    nepali: 'के तपाईं डिजिटल QR भुक्तानी लिनुहुन्छ?',
    urdu: 'کیا آپ ڈیجیٹل کیو آر ادائیگی قبول کرتے ہیں؟',
    pronunciationHint: 'डू यू एक्स-सेप्ट डिजिटल क्यू-आर पे-मेंट',
    tip: '"Accept" means to agree to take.',
    blankTarget: 'accept',
    distractors: ['except', 'expect', 'access'],
  },
  {
    unitId: 'market-shopping',
    kind: 'dialogue',
    english: 'Here is your bill and remaining change.',
    hindi: 'यह रहा आपका बिल और बाकी खुले पैसे।',
    nepali: 'लिनुहोस् तपाईंको बिल र बाँकी खुद्रा पैसा।',
    urdu: 'یہ آپ کا بل اور باقی بقایا رقم ہے۔',
    pronunciationHint: 'हियर इज योर बिल एंड रि-मेनिंग चेंज',
    tip: '"Change" here means money returned after paying.',
    blankTarget: 'change',
    distractors: ['chance', 'charge', 'choose'],
  },

  // Unit 6: Travel & Directions
  {
    unitId: 'travel-directions',
    kind: 'dialogue',
    english: 'Go straight and turn left at the corner.',
    hindi: 'सीधे जाइए और कोने से बाएँ मुड़िए।',
    nepali: 'सिधा जानुहोस् र कुनामा बायाँ मोडिनुहोस्।',
    urdu: 'سیدھے جائیں اور کونے سے بائیں مڑیں۔',
    pronunciationHint: 'गो स्ट्रेट एंड टर्न लेफ्ट एट द कॉर्नर',
    tip: 'Key direction words: straight, turn left, turn right.',
    blankTarget: 'straight',
    distractors: ['street', 'strong', 'strange'],
  },
  {
    unitId: 'travel-directions',
    kind: 'dialogue',
    english: 'How far is the bus stop from here?',
    hindi: 'यहाँ से बस स्टॉप कितनी दूर है?',
    nepali: 'यहाँबाट बस स्टप कति टाढा छ?',
    urdu: 'یہاں سے بس اسٹاپ کتنی دور ہے؟',
    pronunciationHint: 'हाउ फार इज द बस स्टॉप फ्रॉम हियर',
    tip: 'Use "How far" to ask distance.',
    blankTarget: 'far',
    distractors: ['for', 'four', 'fur'],
  },
  {
    unitId: 'travel-directions',
    kind: 'dialogue',
    english: 'The hospital is right across the road.',
    hindi: 'अस्पताल सड़क के ठीक उस पार है।',
    nepali: 'अस्पताल सडकको ठीक पारि छ।',
    urdu: 'ہسپتال سڑک کے بالکل اس پار ہے۔',
    pronunciationHint: 'द हॉस्पिटल इज राइट अ-क्रॉस द रोड',
    tip: '"Across" means on the opposite side.',
    blankTarget: 'across',
    distractors: ['cross', 'along', 'under'],
  },
  {
    unitId: 'travel-directions',
    kind: 'dialogue',
    english: 'Which bus goes to Kathmandu?',
    hindi: 'काठमांडू जाने वाली बस कौन-सी है?',
    nepali: 'काठमाडौँ जाने बस कुन हो?',
    urdu: 'کٹھمنڈو جانے والی بس کون سی ہے؟',
    pronunciationHint: 'व्हिच बस गोज टू काठ-मां-डू',
    tip: 'Use "Which" when choosing among known buses/items.',
    blankTarget: 'Which',
    distractors: ['Who', 'Whom', 'Whose'],
  },
  {
    unitId: 'travel-directions',
    kind: 'dialogue',
    english: 'Please wear your helmet while riding.',
    hindi: 'सवारी करते समय कृपया हेलमेट पहनें।',
    nepali: 'चढ्दा कृपया हेलमेट लगाउनुहोस्।',
    urdu: 'سواری کرتے وقت براہِ کرم ہیلمٹ پہنیں۔',
    pronunciationHint: 'प्लीज वेयर योर हेल-मेट व्हाइल राइ-डिंग',
    tip: '"While riding" describes an action happening at the same time.',
    blankTarget: 'wear',
    distractors: ['where', 'were', 'wire'],
  },

  // Unit 7: Health & Feelings
  {
    unitId: 'health-feelings',
    kind: 'dialogue',
    english: 'I feel happy and energetic today.',
    hindi: 'आज मैं खुश और ऊर्जावान महसूस कर रहा हूँ।',
    nepali: 'आज म खुसी र फुर्तिलो महसुस गरिरहेको छु।',
    urdu: 'آج میں خوش اور توانا محسوس کر رہا ہوں۔',
    pronunciationHint: 'आइ फील हैप्पी एंड एनर्-जे-टिक टु-डे',
    tip: 'Use "I feel..." to express emotions clearly.',
    blankTarget: 'feel',
    distractors: ['fall', 'fell', 'fill'],
  },
  {
    unitId: 'health-feelings',
    kind: 'dialogue',
    english: 'Take proper rest and drink warm water.',
    hindi: 'उचित आराम करें और गुनगुना पानी पिएँ।',
    nepali: 'राम्रो आराम गर्नुहोस् र मनतातो पानी पिउनुहोस्।',
    urdu: 'مناسب آرام کریں اور گرم پانی پیئیں۔',
    pronunciationHint: 'टेक प्रॉपर रेस्ट एंड ड्रिंक वॉर्म वॉटर',
    tip: '"Warm water" means slightly hot, comfortable to drink.',
    blankTarget: 'warm',
    distractors: ['worm', 'warn', 'wear'],
  },
  {
    unitId: 'health-feelings',
    kind: 'dialogue',
    english: 'Wash your hands thoroughly with soap.',
    hindi: 'अपने हाथ साबुन से अच्छी तरह धोएँ।',
    nepali: 'आफ्ना हात साबुनले राम्ररी धुनुहोस्।',
    urdu: 'اپنے ہاتھ صابن سے اچھی طرح دھوئیں۔',
    pronunciationHint: 'वॉश योर हैंड्स थ-रो-ली विद सोप',
    tip: 'Healthy habit vocabulary.',
    blankTarget: 'soap',
    distractors: ['soup', 'shop', 'ship'],
  },
  {
    unitId: 'health-feelings',
    kind: 'dialogue',
    english: 'Do not worry, everything will be alright.',
    hindi: 'चिंता मत करो, सब कुछ ठीक हो जाएगा।',
    nepali: 'चिन्ता नगर्नुहोस्, सबै ठीक हुनेछ।',
    urdu: 'فکر نہ کریں، سب کچھ ٹھیک ہو جائے گا۔',
    pronunciationHint: 'डू नॉट वरी, एव-री-थिंग विल बी ऑल-राइट',
    tip: 'Encouraging sentence to comfort a friend.',
    blankTarget: 'worry',
    distractors: ['sorry', 'hurry', 'carry'],
  },

  // Unit 8: Spoken Grammar & Tenses
  {
    unitId: 'grammar-tenses',
    kind: 'grammar',
    english: 'She goes to school every single day.',
    hindi: 'वह हर दिन स्कूल जाती है।',
    nepali: 'उनी हरेक दिन विद्यालय जान्छिन्।',
    urdu: 'وہ ہر روز اسکول جاتی ہے۔',
    pronunciationHint: 'शी गोज टू स्कूल एव-री सिं-गल डे',
    tip: 'He/She/It in Present Simple takes -es/-s ("goes").',
    blankTarget: 'goes',
    distractors: ['go', 'going', 'gone'],
  },
  {
    unitId: 'grammar-tenses',
    kind: 'grammar',
    english: 'Yesterday I visited my grandparents.',
    hindi: 'कल मैंने अपने दादा-दादी से मुलाकात की।',
    nepali: 'हिजो मैले हजुरबुबा-हजुरआमालाई भेटेँ।',
    urdu: 'کل میں اپنے دادا دادی سے ملنے گیا۔',
    pronunciationHint: 'येस-टर-डे आइ वि-जि-टेड माइ ग्रैंड-पेरेंट्स',
    tip: '"Yesterday" signals Past Simple ("visited").',
    blankTarget: 'visited',
    distractors: ['visit', 'visits', 'visiting'],
  },
  {
    unitId: 'grammar-tenses',
    kind: 'grammar',
    english: 'We are learning spoken English together.',
    hindi: 'हम सब मिलकर अंग्रेज़ी बोलना सीख रहे हैं।',
    nepali: 'हामी मिलेर अंग्रेजी बोल्न सिकिरहेका छौँ।',
    urdu: 'ہم مل کر انگریزی بولنا سیکھ رہے ہیں۔',
    pronunciationHint: 'वी आर लर्-निंग स्पो-कन इंग्लिश टु-गेदर',
    tip: 'Plural subject "We" always pairs with "are".',
    blankTarget: 'are',
    distractors: ['is', 'am', 'was'],
  },
  {
    unitId: 'grammar-tenses',
    kind: 'grammar',
    english: 'The book is lying on the wooden desk.',
    hindi: 'किताब लकड़ी की मेज़ के ऊपर रखी है।',
    nepali: 'किताब काठको डेस्कमाथि राखिएको छ।',
    urdu: 'کتاب لکڑی کی میز کے اوپر رکھی ہے۔',
    pronunciationHint: 'द बुक इज लाइंग ऑन द वु-डन डेस्क',
    tip: 'Preposition "on" = touching the top surface.',
    blankTarget: 'on',
    distractors: ['in', 'under', 'into'],
  },
  {
    unitId: 'grammar-tenses',
    kind: 'grammar',
    english: 'She is an honest and hardworking girl.',
    hindi: 'वह एक ईमानदार और मेहनती लड़की है।',
    nepali: 'उनी एक इमानदार र मेहनती केटी हुन्।',
    urdu: 'وہ ایک ایماندار اور محنتی لڑکی ہے۔',
    pronunciationHint: 'शी इज एन ऑ-नेस्ट एंड हार्ड-वर्किंग गर्ल',
    tip: '"Honest" starts with silent "h" (vowel sound), so use "an"!',
    blankTarget: 'an',
    distractors: ['a', 'the', 'many'],
  },
  {
    unitId: 'grammar-tenses',
    kind: 'grammar',
    english: 'Tomorrow we will play a friendly match.',
    hindi: 'कल हम एक दोस्ताना मैच खेलेंगे।',
    nepali: 'भोलि हामी मैत्रीपूर्ण खेल खेल्नेछौँ।',
    urdu: 'کل ہم ایک دوستانہ میچ کھیلیں گے۔',
    pronunciationHint: 'टु-मॉरो वी विल प्ले अ फ्रेंड-ली मैच',
    tip: 'Future plans use "will" + base verb ("play").',
    blankTarget: 'will',
    distractors: ['did', 'was', 'were'],
  },
  {
    unitId: 'grammar-tenses',
    kind: 'grammar',
    english: 'Neither Rina nor Sita was late today.',
    hindi: 'न रीना और न सीता आज देर से आई।',
    nepali: 'आज न रीना न सीता ढिलो भइन्।',
    urdu: 'آج نہ رینا اور نہ سیتا دیر سے آئی۔',
    pronunciationHint: 'नी-दर रीना नॉर सीता वॉज लेट टु-डे',
    tip: '"Neither" always pairs with "nor".',
    blankTarget: 'nor',
    distractors: ['or', 'and', 'but'],
  },
  {
    unitId: 'grammar-tenses',
    kind: 'grammar',
    english: 'He has been studying since morning.',
    hindi: 'वह सुबह से पढ़ाई कर रहा है।',
    nepali: 'ऊ बिहानदेखि पढिरहेको छ।',
    urdu: 'وہ صبح سے پڑھائی کر رہا ہے۔',
    pronunciationHint: 'ही हैज बीन स्ट-डी-इंग सिन्स मॉर्निंग',
    tip: 'Use "since" for a starting point (since morning, since Monday).',
    blankTarget: 'since',
    distractors: ['for', 'from', 'by'],
  },

  // Unit 9: Phone Calls & Confidence
  {
    unitId: 'phone-social',
    kind: 'dialogue',
    english: 'Hello, who is speaking please?',
    hindi: 'हैलो, कृपया कौन बोल रहे हैं?',
    nepali: 'हेलो, कृपया को बोल्दै हुनुहुन्छ?',
    urdu: 'ہیلو، کون بول رہے ہیں؟',
    pronunciationHint: 'हे-लो, हू इज स्पी-किंग प्लीज',
    tip: 'Standard polite telephone opener.',
    blankTarget: 'speaking',
    distractors: ['talking', 'hearing', 'listening'],
  },
  {
    unitId: 'phone-social',
    kind: 'dialogue',
    english: 'Your voice is breaking up a little.',
    hindi: 'आपकी आवाज़ थोड़ी कट रही है।',
    nepali: 'तपाईंको आवाज अलिकति काटिएको छ।',
    urdu: 'آپ کی آواز تھوڑی کٹ رہی ہے۔',
    pronunciationHint: 'योर वॉइस इज ब्रे-किंग अप अ लिटल',
    tip: '"Breaking up" means poor phone signal audio.',
    blankTarget: 'voice',
    distractors: ['noise', 'choice', 'wise'],
  },
  {
    unitId: 'phone-social',
    kind: 'dialogue',
    english: 'I will call you back in five minutes.',
    hindi: 'मैं आपको पाँच मिनट में वापस कॉल करता हूँ।',
    nepali: 'म तपाईंलाई पाँच मिनेटमा फेरि फोन गर्छु।',
    urdu: 'میں آپ کو پانچ منٹ میں واپس کال کرتا ہوں۔',
    pronunciationHint: 'आइ विल कॉल यू बैक इन फाइव मि-नट्स',
    tip: '"Call back" means return someone’s phone call.',
    blankTarget: 'back',
    distractors: ['behind', 'return', 'again'],
  },
  {
    unitId: 'phone-social',
    kind: 'dialogue',
    english: 'Never give up, keep practicing daily.',
    hindi: 'कभी हार मत मानो, रोज़ अभ्यास जारी रखो।',
    nepali: 'कहिल्यै हार नमान्नुहोस्, दैनिक अभ्यास गरिरहनुहोस्।',
    urdu: 'کبھی ہار نہ مانیں، روزانہ مشق جاری رکھیں۔',
    pronunciationHint: 'नेवर गिव अप, कीप प्रैक्टि-सिंग डे-ली',
    tip: '"Give up" means quit; "keep + -ing" means continue.',
    blankTarget: 'practicing',
    distractors: ['practice', 'practiced', 'practices'],
  },
  {
    unitId: 'phone-social',
    kind: 'dialogue',
    english: 'Mistakes help us learn faster and better.',
    hindi: 'गलतियाँ हमें तेज़ और बेहतर सीखने में मदद करती हैं।',
    nepali: 'गल्तीहरूले हामीलाई छिटो र राम्रो सिक्न सघाउँछन्।',
    urdu: 'غلطیاں ہمیں تیز اور بہتر سیکھنے میں مدد دیتی ہیں۔',
    pronunciationHint: 'मिस-टेक्स हेल्प अस लर्न फास्टर एंड बेटर',
    tip: 'Speak freely without fear of mistakes!',
    blankTarget: 'faster',
    distractors: ['fasting', 'fast', 'fastest'],
  },
];

function buildBlankSentence(sentence: string, target: string): string {
  const escaped = target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return sentence.replace(new RegExp(`\\b${escaped}\\b`), '_____');
}

function getUnitForDictEntry(entry: OfflineWordEntry, idx: number): string {
  if (idx < 100) return 'vocab-daily';
  if (
    entry.category === 'School & Study' ||
    entry.category === 'Science & Nature' ||
    entry.category === 'Mathematics'
  ) {
    return idx < 220 ? 'vocab-school-science' : 'vocab-a-to-z';
  }
  return 'vocab-a-to-z';
}

function buildHelloEnglishBank(): HelloEnglishChallenge[] {
  const list: HelloEnglishChallenge[] = [];
  let runningIdx = 1;

  // 1. Add all curated spoken dialogues & grammar items
  for (const item of CURATED_SPOKEN_PHRASES) {
    const rawOptions = [item.blankTarget, ...item.distractors];
    // Deterministic rotation based on runningIdx so correct answer isn't always A
    const shift = runningIdx % 4;
    const rotated = rawOptions.map((_, i) => rawOptions[(i + shift) % 4]);
    const correctOptionIndex = rotated.indexOf(item.blankTarget);

    list.push({
      id: `he_phrase_${runningIdx}`,
      index: runningIdx,
      unitId: item.unitId,
      kind: item.kind,
      english: item.english,
      hindi: item.hindi,
      nepali: item.nepali,
      urdu: item.urdu,
      pronunciationHint: item.pronunciationHint,
      tip: item.tip,
      blankPrompt: buildBlankSentence(item.english, item.blankTarget),
      options: rotated,
      correctOptionIndex,
    });
    runningIdx++;
  }

  // 2. Build 1,100+ Spoken Vocabulary & Meaning Practice Challenges from the verified 2,937-word dictionary
  const seenEnglish = new Set<string>(list.map((c) => c.english.toLowerCase()));
  const dict = OFFLINE_EN_NE_DICTIONARY;
  const TARGET_VOCAB_COUNT = 1100;

  for (let i = 0; i < dict.length && list.length < CURATED_SPOKEN_PHRASES.length + TARGET_VOCAB_COUNT; i++) {
    const entry = dict[i];
    const cleanEn = entry.en.trim();
    if (!cleanEn || cleanEn.length < 2 || seenEnglish.has(cleanEn.toLowerCase())) continue;
    seenEnglish.add(cleanEn.toLowerCase());

    // Pick 3 real distractors from distant positions in the dictionary
    const d1 = dict[(i + 73) % dict.length].ne;
    const d2 = dict[(i + 211) % dict.length].ne;
    const d3 = dict[(i + 419) % dict.length].ne;
    const rawOpts = [entry.ne, d1, d2, d3];
    const uniqueOpts = Array.from(new Set(rawOpts));
    let fallbackCursor = i + 503;
    while (uniqueOpts.length < 4) {
      const cand = dict[fallbackCursor % dict.length].ne;
      if (!uniqueOpts.includes(cand)) uniqueOpts.push(cand);
      fallbackCursor += 17;
    }

    const shift = runningIdx % 4;
    const rotated = uniqueOpts.map((_, idx) => uniqueOpts[(idx + shift) % 4]);
    const correctOptionIndex = rotated.indexOf(entry.ne);
    const unitId = getUnitForDictEntry(entry, i);

    list.push({
      id: `he_word_${runningIdx}`,
      index: runningIdx,
      unitId,
      kind: 'vocabulary',
      english: cleanEn,
      hindi: entry.ne,
      nepali: entry.ne,
      urdu: entry.roman,
      pronunciationHint: entry.roman,
      tip: `Category: ${entry.category} · Say "${cleanEn}" clearly and match meaning "${entry.ne}"`,
      blankPrompt: `Choose the meaning of "${cleanEn}":`,
      options: rotated,
      correctOptionIndex,
    });
    runningIdx++;
  }

  return list;
}

export const HELLO_ENGLISH_CHALLENGES: HelloEnglishChallenge[] = buildHelloEnglishBank();
export const HELLO_ENGLISH_TOTAL_COUNT = HELLO_ENGLISH_CHALLENGES.length;

export function scoreSpokenEnglishMatch(
  targetText: string,
  spokenText: string
): {
  scorePct: number;
  passed: boolean;
  wordResults: Array<{ word: string; matched: boolean }>;
} {
  const cleanTokens = (txt: string) =>
    txt
      .toLowerCase()
      .replace(/[^a-z0-9'\s]/g, ' ')
      .split(/\s+/)
      .filter(Boolean);

  const targetWords = cleanTokens(targetText);
  const spokenSet = new Set(cleanTokens(spokenText));
  if (targetWords.length === 0) {
    return { scorePct: 0, passed: false, wordResults: [] };
  }

  let matchedCount = 0;
  const wordResults = targetWords.map((w) => {
    const ok =
      spokenSet.has(w) ||
      Array.from(spokenSet).some((sw) => sw.startsWith(w.slice(0, 3)) && Math.abs(sw.length - w.length) <= 2);
    if (ok) matchedCount++;
    return { word: w, matched: ok };
  });

  const scorePct = Math.round((matchedCount / targetWords.length) * 100);
  return {
    scorePct,
    passed: scorePct >= 65,
    wordResults,
  };
}
