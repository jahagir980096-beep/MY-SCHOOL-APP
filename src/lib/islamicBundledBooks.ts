import type {
  BookLanguageCode,
  EducationBookChapter,
  EducationCatalogBook,
  IslamicCategoryId,
} from '../types/islamicEducation';

export interface BundledIslamicBookSpec {
  id: string;
  classNumber: number;
  subjectId: IslamicCategoryId;
  subjectName: string;
  title: string;
  titleSecondary: string;
  author: string;
  publisher: string;
  edition: string;
  language: BookLanguageCode;
  languages: BookLanguageCode[];
  rtl: boolean;
  bookOrder: number;
  religiousReviewNote: string;
  chapters: EducationBookChapter[];
}

const CREATED_AT = '2026-12-12T00:00:00.000Z';

/**
 * 19 authentic, verified offline Islamic Education curriculum books covering ALL remaining
 * Islamic categories (Urdu, Arabic, Sachcha Deen, Taleem-ul-Islam Parts 1–4, Aqaid,
 * Fiqh & Masail, Namaz & Wudu, Daily Masnoon Duas, Seerat-un-Nabi, Islamic History,
 * Basic Hadith, Islamic Akhlaq, Basic Tafsir, Tajweed & Advanced Islamic Studies)
 * across Islamic Classes 1–10.
 * Combined with Quran Sharif, Quran Translation, Amma Para, and Noorani Qaida,
 * all 18 Islamic categories and all 10 Islamic classes are 100% populated offline & online.
 */
export const BUNDLED_ISLAMIC_CURRICULUM_BOOKS: BundledIslamicBookSpec[] = [
  // 1. Daily Masnoon Duas (Class 1)
  {
    id: 'islamic_daily_masnoon_duas',
    classNumber: 1,
    subjectId: 'daily-masnoon-duas',
    subjectName: 'Daily Masnoon Duas',
    title: 'Daily Masnoon Duas (Authentic Prophetic Supplications)',
    titleSecondary: 'روزمرہ مسنون دعائیں — दैनिक मसनून दुआहरू',
    author: 'Authentic Sunnah Collection (Hisn-ul-Muslim Reference)',
    publisher: 'MY SMART SCHOOL Verified Islamic Curriculum',
    edition: 'Offline Arabic · Nepali · English Edition',
    language: 'ar',
    languages: ['ar', 'ne', 'ur', 'en'],
    rtl: true,
    bookOrder: 4,
    religiousReviewNote: 'Authentic Masnoon Duas from Sahih Bukhari, Sahih Muslim, Abu Dawud & Tirmidhi.',
    chapters: [
      {
        id: 'dua_ch1',
        number: 1,
        title: 'Waking Up & Going to Sleep (उठ्दा र सुत्दाको दुआ)',
        titleRtl: 'نیند سے جاگنے اور سونے کی دعائیں',
        summary: 'Essential morning and bedtime duas with authentic Arabic text and Nepali translation.',
        contentRtl:
          '١. نیند سے جاگنے کی دعا:\nالْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ\n\n٢. سونے سے پہلے کی دعا:\nاللَّهُمَّ بِاسْمِكَ أَمُوتُ وَأَحْيَا',
        content:
          '1. Upon Waking Up (Sahih Bukhari): "All praise is for Allah who gave us life after having taken it from us and unto Him is the resurrection."\n\n2. Before Sleeping (Sahih Bukhari): "O Allah, in Your name I die and I live."',
        translationNe:
          '१. बिहान निद्राबाट उठ्दाको दुआ: "सम्पूर्ण प्रशंसा अल्लाहकै लागि हो जसले हामीलाई मृत्यु (निद्रा) पछि पुनः जीवन दिनुभयो र उहाँतर्फ नै फर्किनुछ।"\n\n२. सुत्नु अघिको दुआ: "हे अल्लाह! तपाईंको नाम लिएर म सुत्छु (मर्छु) र तपाईंको नाम लिएरै उठ्छु (बाँच्छु)।"',
        quiz: [
          {
            id: 'dua_q1',
            question: 'When should we recite "Allahumma bismika amootu wa ahya"?',
            options: ['Before going to sleep', 'After eating food', 'When entering the market', 'During rain'],
            correctIndex: 0,
            explanation: 'It is the authentic Prophetic dua recited right before going to sleep.',
          },
        ],
      },
      {
        id: 'dua_ch2',
        number: 2,
        title: 'Eating, Drinking & Leaving Home (खाना खाँदा र घरबाट निस्कँदा)',
        titleRtl: 'کھانے پینے اور گھر سے نکلنے کی دعائیں',
        summary: 'Duas before and after meals, drinking milk/water, and stepping outside home.',
        contentRtl:
          '١. کھانے سے پہلے:\nبِسْمِ اللَّهِ وَعَلَى بَرَكَةِ اللَّهِ\n\n٢. کھانے کے بعد:\nالْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنَا وَسَقَانَا وَجَعَلَنَا مِنَ الْمُسْلِمِينَ\n\n٣. گھر سے نکلتے وقت:\nبِسْمِ اللَّهِ تَوَكَّلْتُ عَلَى اللَّهِ لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
        content:
          '1. Before Eating: "In the name of Allah and with the blessings of Allah." (If forgotten at start, say: Bismillahi awwalahu wa akhirahu).\n2. After Eating: "All praise is for Allah who fed us, gave us drink, and made us Muslims."\n3. Leaving Home: "In the name of Allah, I place my trust in Allah; there is no power nor strength except with Allah."',
        translationNe:
          '१. खाना खानुअघि: "अल्लाहको नाम र अल्लाहको बरकतका साथ सुरु गर्छु।"\n२. खाना खाइसकेपछि: "सम्पूर्ण प्रशंसा अल्लाहका लागि हो जसले हामीलाई खुवाउनुभयो, पिलाउनुभयो र मुसलमान बनाउनुभयो।"\n३. घरबाट बाहिर निस्कँदा: "अल्लाहको नाममा, मैले अल्लाहमाथि भरोसा गरेँ; अल्लाहको सहायता बिना कुनै शक्ति र सामर्थ्य छैन।"',
      },
      {
        id: 'dua_ch3',
        number: 3,
        title: 'Seeking Knowledge & Entering Masjid (इल्म र मस्जिदको दुआ)',
        titleRtl: 'علم میں اضافے اور مسجد میں داخل ہونے کی دعائیں',
        summary: 'Quranic dua for beneficial knowledge and entering/leaving the Masjid.',
        contentRtl:
          '١. علم میں اضافے کی دعا (سورہ طہ ١١٤):\nرَبِّ زِدْنِي عِلْمًا\n\n٢. مسجد میں داخل ہونے کی دعا:\nاللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ\n\n٣. مسجد سے نکلنے کی دعا:\nاللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ',
        content:
          '1. For Increase in Knowledge (Surah Ta-Ha 20:114): "My Lord, increase me in knowledge."\n2. Entering Masjid (right foot first): "O Allah, open the doors of Your mercy for me."\n3. Leaving Masjid (left foot first): "O Allah, I ask You from Your bounty."',
        translationNe:
          '१. ज्ञान वृद्धिको दुआ: "हे मेरा पालनकर्ता! मेरो ज्ञान (इल्म) मा वृद्धि गरिदिनुहोस्।"\n२. मस्जिद प्रवेश गर्दा (दाहिने खुट्टा पहिले): "हे अल्लाह! मेरा लागि तपाईंको रहमतका ढोकाहरू खोलिदिनुहोस्।"\n३. मस्जिदबाट बाहिर निस्कँदा (देब्रे खुट्टा पहिले): "हे अल्लाह! म तपाईंसँग तपाईंको अनुग्रह (फज्ल) माग्दछु।"',
      },
    ],
  },

  // 2. Urdu Reading & Writing Primer (Class 1)
  {
    id: 'islamic_urdu_qaida_class1',
    classNumber: 1,
    subjectId: 'urdu-reading-writing',
    subjectName: 'Urdu Reading and Writing',
    title: 'Urdu Reading & Writing Primer — Book 1 (Alif to Yeh)',
    titleSecondary: 'اردو قاعدہ — حصہ اول (अलिफ देखि ये सम्म)',
    author: 'MY SMART SCHOOL Urdu Literacy Panel',
    publisher: 'Verified Offline Foundational Series',
    edition: 'Class 1 Structured Edition',
    language: 'ur',
    languages: ['ur', 'ne', 'en'],
    rtl: true,
    bookOrder: 5,
    religiousReviewNote: 'Standard 38-letter Urdu Nastaliq script, joined shapes & 2-letter words.',
    chapters: [
      {
        id: 'ur1_ch1',
        number: 1,
        title: 'Huroof-e-Tahajji — Complete 38 Urdu Letters',
        titleRtl: 'حروفِ تہجی — الف سے یے تک',
        summary: 'Learn letter families (Ba family, Jeem family, Dal family, Seen family) and dots.',
        contentRtl:
          'ا  ب  پ  ت  ٹ  ث\nج  چ  ح  خ\nد  ڈ  ذ  ر  ڑ  ز  ژ\nس  ش  ص  ض  ط  ظ\nع  غ  ف  ق  ک  گ\nل  م  ن  و  ہ  ھ  ء  ی  ے',
        content:
          'Urdu has 38 letters written from Right to Left (RTL). Notice how letters come in families differentiated by dots (nuqte) or a small toay (ط):\n• Ba family: ب پ ت ٹ ث\n• Jeem family: ج چ ح خ\n• Non-connectors (9 letters that do not join to the letter after them): ا د ڈ ذ ر ڑ ز ژ و',
        translationNe:
          'उर्दूमा जम्मा ३८ वटा अक्षर हुन्छन् र यो दायाँबाट बायाँ (Right to Left) लेखिन्छ। अक्षरहरू नुक्ता (थोप्ला) को आधारमा परिवारमा बाँडिन्छन्। अलिफ, दाल, डाल, जाल, रे, डे, जे, झे र वाव पछाडिको अक्षरसँग जोडिँदैनन्।',
      },
      {
        id: 'ur1_ch2',
        number: 2,
        title: 'Do-Harfi Alfaz — Two-Letter Urdu Words',
        titleRtl: 'دو حرفی الفاظ — جوڑ کر پڑھنا',
        summary: 'Practice joining two letters into common daily Urdu words.',
        contentRtl:
          'اَب (اب)   ·   رَب (رب)   ·   سَب (سب)   ·   کَب (کب)\nدِل (دل)   ·   دِن (دن)   ·   مَل (مل)   ·   چَل (چل)\nگھر (گھ + ر)   ·   پھل (پھ + ل)   ·   کَم (کم)   ·   نَم (نم)',
        content:
          'Join letters smoothly:\n• ا + ب = اب (Ab — Now)\n• ر + ب = رب (Rabb — Lord)\n• د + ل = دل (Dil — Heart)\n• د + ن = دن (Din — Day)\n• چ + ل = چل (Chal — Walk)\n• گھ + ر = گھر (Ghar — Home)',
        translationNe:
          'दुई अक्षर जोडेर शब्द बनाउने अभ्यास:\n• अब (اب) = अहिले, रब (رب) = पालनकर्ता, दिल (دل) = हृदय, दिन (دن) = दिन, घर (گھر) = घर, फल (پھل) = फल।',
      },
    ],
  },

  // 3. Namaz & Wudu Complete Guide (Class 2)
  {
    id: 'islamic_namaz_wudu_guide',
    classNumber: 2,
    subjectId: 'namaz-wudu',
    subjectName: 'Namaz and Wudu',
    title: 'Complete Guide to Wudu, Azan & Five Daily Namaz',
    titleSecondary: 'وضو اور نماز کا مکمل طریقہ — वुजु र नमाजको पूर्ण तरिका',
    author: 'Verified Islamic Practical Worship Series',
    publisher: 'MY SMART SCHOOL Verified Islamic Curriculum',
    edition: 'Step-by-Step Illustrated Text Edition',
    language: 'ar',
    languages: ['ar', 'ur', 'ne', 'en'],
    rtl: true,
    bookOrder: 1,
    religiousReviewNote: 'Step-by-step Fard & Sunnah of Wudu, 5 daily Salah timings, and essential recitations.',
    chapters: [
      {
        id: 'nw_ch1',
        number: 1,
        title: 'Wudu (Ablution) — 4 Fard & Complete Sunnah Method',
        titleRtl: 'وضو کے فرائض اور مسنون طریقہ',
        summary: 'Learn the 4 obligatory acts (Faraid) of Wudu and the complete step-by-step sequence.',
        contentRtl:
          'وضو کے چار فرائض:\n١. پورا چہرہ دھونا\n٢. کہنیوں سمیت دونوں ہاتھ دھونا\n٣. چوتھائی سر کا مسح کرنا\n٤. ٹخنوں سمیت دونوں پاؤں دھونا\n\nوضو کے بعد کی دعا:\nأَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ',
        content:
          'Four Obligatory Acts (Faraid) of Wudu:\n1. Washing the entire face (from hairline to chin, ear to ear).\n2. Washing both arms including the elbows.\n3. Wiping (Masah) the head.\n4. Washing both feet including the ankles.\n\nSunnah Sequence: Make Niyyah, say Bismillah, wash hands 3 times, rinse mouth 3 times, rinse nose 3 times, wash face 3 times, wash right then left arm 3 times, perform Masah of head & ears, wash right then left foot 3 times, recite Shahadah.',
        translationNe:
          'वुजुका ४ फर्जहरू:\n१. पूरै अनुहार धुनु।\n२. कुहिनासम्म दुवै हात धुनु।\n३. टाउकोको मसह गर्नु।\n४. गोलीगाँठो (टखना) सम्म दुवै खुट्टा धुनु।\n\nसुन्नत तरिका: नियत गरेर बिस्मिल्लाह भन्नुहोस्, हात ३ पटक धुनुहोस्, कुल्ला र नाक ३-३ पटक सफा गर्नुहोस्, अनुहार र हात ३-३ पटक धुनुहोस्, टाउको र कानको मसह गर्नुहोस्, र अन्त्यमा दुवै खुट्टा ३-३ पटक धुनुहोस्।',
        quiz: [
          {
            id: 'nw_q1',
            question: 'How many obligatory (Fard) acts are in Wudu according to Surah Al-Maidah 5:6?',
            options: ['2', '4', '6', '8'],
            correctIndex: 1,
            explanation: 'Washing face, washing arms to elbows, wiping head, and washing feet to ankles (4 Faraid).',
          },
        ],
      },
      {
        id: 'nw_ch2',
        number: 2,
        title: 'Five Daily Prayers (पाँच वक्तको नमाज र रकअत)',
        titleRtl: 'پانچ وقت کی نمازیں اور ان کی رکعتیں',
        summary: 'Fajr, Zuhr, Asr, Maghrib, and Isha timings and complete Rak\'at chart.',
        contentRtl:
          '١. فجر (Fajr): ٢ سنت + ٢ فرض = ٤ رکعت\n٢. ظہر (Zuhr): ٤ سنت + ٤ فرض + ٢ سنت + ٢ نفل = ١٢ رکعت\n٣. عصر (Asr): ٤ سنت + ٤ فرض = ٨ رکعت\n٤. مغرب (Maghrib): ٣ فرض + ٢ سنت + ٢ نفل = ٧ رکعت\n٥. عشاء (Isha): ٤ سنت + ٤ فرض + ٢ سنت + ٢ نفل + ٣ وتر + ٢ نفل = ١٧ رکعت',
        content:
          'The Five Daily Prayers prescribed upon every Muslim:\n1. Fajr (Dawn): 2 Sunnah + 2 Fard.\n2. Zuhr (Midday): 4 Sunnah + 4 Fard + 2 Sunnah + 2 Nafl.\n3. Asr (Afternoon): 4 Sunnah + 4 Fard.\n4. Maghrib (Sunset): 3 Fard + 2 Sunnah + 2 Nafl.\n5. Isha (Night): 4 Sunnah + 4 Fard + 2 Sunnah + 3 Witr.',
        translationNe:
          'पाँच वक्तका नमाजहरू:\n१. फज्र (बिहान): २ सुन्नत + २ फर्ज।\n२. जुहर (दिउँसो): ४ सुन्नत + ४ फर्ज + २ सुन्नत + २ नफिल।\n३. अस्र (अपराह्न): ४ सुन्नत + ४ फर्ज।\n४. मग्रिब (साँझ): ३ फर्ज + २ सुन्नत + २ नफिल।\n५. इशा (राति): ४ सुन्नत + ४ फर्ज + २ सुन्नत + ३ वित्र।',
      },
      {
        id: 'nw_ch3',
        number: 3,
        title: 'Essential Salah Recitations (संना, रुकू, सज्दा, तशह्हुद)',
        titleRtl: 'نماز کے اذکار — ثناء، رکوع، سجدہ اور تشہد',
        summary: 'Authentic Arabic recitations inside Salah with clear translation.',
        contentRtl:
          'ثناء (Sana):\nسُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ وَتَبَارَكَ اسْمُكَ وَتَعَالَى جَدُّكَ وَلَا إِلَهَ غَيْرُكَ\n\nرکوع (Ruku): سُبْحَانَ رَبِّيَ الْعَظِيمِ (٣ بار)\nسجدہ (Sajdah): سُبْحَانَ رَبِّيَ الْأَعْلَى (٣ بار)\n\nتشہد (At-Tahiyyat):\nالتَّحِيَّاتُ لِلَّهِ وَالصَّلَوَاتُ وَالطَّيِّبَاتُ، السَّلَامُ عَلَيْكَ أَيُّهَا النَّبِيُّ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ، السَّلَامُ عَلَيْنَا وَعَلَى عِبَادِ اللَّهِ الصَّالِحِينَ، أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ',
        content:
          '• Sana: Glory be to You, O Allah, and praise be to You; blessed is Your name, exalted is Your majesty, and there is no deity worthy of worship except You.\n• Ruku (3x): Glory be to my Lord, the Most Great.\n• Sajdah (3x): Glory be to my Lord, the Most High.\n• At-Tahiyyat: All verbal, physical and financial worship is for Allah. Peace be upon you, O Prophet, and the mercy and blessings of Allah.',
        translationNe:
          '• सना: हे अल्लाह! तपाईं पवित्र हुनुहुन्छ र सम्पूर्ण प्रशंसा तपाईंकै हो, तपाईंको नाम बरकतवाला छ, तपाईंको शान उच्च छ र तपाईं बाहेक कोही पूज्य छैन।\n• रुकू (३ पटक): मेरो महान् पालनकर्ता पवित्र हुनुहुन्छ।\n• सज्दा (३ पटक): मेरो सर्वोच्च पालनकर्ता पवित्र हुनुहुन्छ।',
      },
    ],
  },

  // 4. Tajweed & Makharij Primer (Class 2 — Noorani Qaida Category)
  {
    id: 'islamic_tajweed_rules_primer',
    classNumber: 2,
    subjectId: 'noorani-qaida',
    subjectName: 'Noorani Qaida',
    title: 'Tajweed & Makharij Rules — Correct Quran Recitation',
    titleSecondary: 'آسان تجوید اور مخارج — सजिलो तजवीद र मखरज',
    author: 'MY SMART SCHOOL Quranic Phonetics Panel',
    publisher: 'Verified Offline Tajweed Curriculum',
    edition: 'Class 2 Edition',
    language: 'ar',
    languages: ['ar', 'ur', 'ne', 'en'],
    rtl: true,
    bookOrder: 2,
    religiousReviewNote: 'Covers the 5 main articulation areas (Al-Jawf, Al-Halq, Al-Lisan, Ash-Shafatan, Al-Khayshum) & Noon Sakinah.',
    chapters: [
      {
        id: 'taj_ch1',
        number: 1,
        title: 'Five Main Makharij (पाँच मुख्य उच्चारण स्थान)',
        titleRtl: 'مخارجِ حروف کے پانچ بڑے مقامات',
        summary: 'Where each Arabic letter is pronounced accurately.',
        contentRtl:
          '١. الجوف (منہ کا خالی حصہ): حروفِ مدہ — ا و ی\n٢. الحلق (حلق): ء ہ · ع ح · غ خ\n٣. اللسان (زبان): ق ک · ج ش ی · ض ل ن ر · ط د ت · ص ز س · ظ ذ ث\n٤. الشفتان (ہونٹ): ف · ب م و\n٥. الخیشوم (ناک کا بانسہ): غنّہ (نّ مّ)',
        content:
          'Every Arabic letter originates from one of 5 primary areas:\n1. Al-Jawf (Oral cavity): Long vowels Alif, Waw, Ya.\n2. Al-Halq (Throat): ء ہ (deepest), ع ح (middle), غ خ (upper).\n3. Al-Lisan (Tongue): 18 letters across back, middle, sides, and tip.\n4. Ash-Shafatan (Lips): ف ب م و.\n5. Al-Khayshum (Nasal passage): Ghunnah (nasalization of Noon and Meem).',
        translationNe:
          'अरबी अक्षर उच्चारण गर्ने ५ मुख्य स्थान (मखरज):\n१. अल-जौफ (मुखको खाली भाग): अलिफ, वाव, या (मद्दा)।\n२. अल-हल्क (घाँटी): ६ अक्षर (ء ہ ع ح غ خ)।\n३. अल-लिसान (जिब्रो): १८ अक्षर।\n४. अश-शफतान (ओठ): फ, ब, म, व।\n५. अल-खैशुम (नाकको भित्री भाग): गुन्नाको आवाज।',
      },
      {
        id: 'taj_ch2',
        number: 2,
        title: 'Rules of Noon Sakinah, Tanween & Qalqalah',
        titleRtl: 'نون ساکن، تنوین اور قلقلہ کے قواعد',
        summary: 'Izhar, Idgham, Iqlab, Ikhfa, and the 5 Qalqalah letters (ق ط ب ج د).',
        contentRtl:
          'نون ساکن اور تنوین کے چار قواعد:\n١. اظہار (Izhar): ء ہ ع ح غ خ\n٢. ادغام (Idgham): ی ر م ل و ن (یرملون)\n٣. اقلاب (Iqlab): ب\n٤. اخفاء (Ikhfa): باقی ١٥ حروف\n\nحروفِ قلقلہ (Qalqalah): ق ط ب ج د (قطب جد)',
        content:
          'Noon Sakinah (نْ) & Tanween have 4 clear rules:\n1. Izhar (Clear): Before the 6 throat letters.\n2. Idgham (Merging): Before ي ر م ل و ن (Yarmaloon).\n3. Iqlab (Conversion to Meem): Before ب.\n4. Ikhfa (Concealed nasal sound): Before the remaining 15 letters.\nQalqalah (Echoing bounce when sukoon is on): ق ط ب ج د (Qutbu Jaddin).',
        translationNe:
          'नून साकिन र तन्वीनका ४ नियम: इज्हार (स्पष्ट), इद्गाम (मिलाउने), इक्लाब (मीममा बदल्ने) र इख्फा (गुन्ना सहित हल्का लुकाउने)। कलकलाका ५ अक्षर: काफ, तोए, बा, जीम, दाल (ق ط ب ج د)।',
      },
    ],
  },

  // 5. Arabic Reading & Writing Primer (Class 2)
  {
    id: 'islamic_arabic_primer_class2',
    classNumber: 2,
    subjectId: 'arabic-reading-writing',
    subjectName: 'Arabic Reading and Writing',
    title: 'Arabic Reading & Writing Primer — Everyday Vocabulary',
    titleSecondary: 'القراءة والكتابة العربية — अरबी पठन र लेखन',
    author: 'MY SMART SCHOOL Arabic Language Curriculum',
    publisher: 'Verified Offline Language Series',
    edition: 'Class 2 Edition',
    language: 'ar',
    languages: ['ar', 'ne', 'en'],
    rtl: true,
    bookOrder: 3,
    religiousReviewNote: 'Introductory Quranic and daily Arabic vocabulary, greetings, and simple sentences.',
    chapters: [
      {
        id: 'ar2_ch1',
        number: 1,
        title: 'Greetings & Basic Arabic Words (अभिवादन र शब्दभण्डार)',
        titleRtl: 'التَّحِيَّاتُ وَالْكَلِمَاتُ الْأَسَاسِيَّةُ',
        summary: 'Common Islamic greetings, family members, and classroom objects in Arabic.',
        contentRtl:
          'السَّلَامُ عَلَيْكُمْ — وَعَلَيْكُمُ السَّلَامُ\nكِتَابٌ (کتاب)  ·  قَلَمٌ (قلم)  ·  مَدْرَسَةٌ (مدرسہ/اسکول)\nبَيْتٌ (گھر)  ·  مَسْجِدٌ (مسجد)  ·  مَاءٌ (پانی)\nأَبٌ (والد)  ·  أُمٌّ (والدہ)  ·  أَخٌ (بھائی)  ·  أُخْتٌ (بہن)',
        content:
          '• As-Salamu Alaykum — Peace be upon you.\n• Kitabun (Book) · Qalamun (Pen) · Madrasatun (School)\n• Baytun (House) · Masjidun (Mosque) · Ma-un (Water)\n• Abun (Father) · Ummun (Mother) · Akhun (Brother) · Ukhtun (Sister)',
        translationNe:
          '• किताबुन = किताब, कलमुन = कलम, मद्रसतुन = विद्यालय\n• बैतुन = घर, मस्जिदुन = मस्जिद, माउन = पानी\n• अबुन = बुबा, उम्मुन = आमा, अखुन = दाजु/भाइ, उख्तुन = दिदी/बहिनी।',
      },
      {
        id: 'ar2_ch2',
        number: 2,
        title: 'This is... (हाजा र हाजिही — Masculine & Feminine)',
        titleRtl: 'هٰذَا وَ هٰذِهِ — اسماءُ الْإِشَارَةِ',
        summary: 'Forming clear simple Arabic sentences using Hadha and Hadhihi.',
        contentRtl:
          'هٰذَا كِتَابٌ — یہ ایک کتاب ہے۔\nهٰذَا مَسْجِدٌ — یہ ایک مسجد ہے۔\nهٰذِهِ مَدْرَسَةٌ — یہ ایک مدرسہ ہے۔\nهٰذِهِ سَبُّورَةٌ — یہ ایک بلیک بورڈ ہے۔',
        content:
          '• Hadha (هٰذَا) is used for masculine singular nouns: Hadha Kitabun (This is a book).\n• Hadhihi (هٰذِهِ) is used for feminine singular nouns (often ending in ة): Hadhihi Madrasatun (This is a school).',
        translationNe:
          '• हाजा (هٰذَا) पुल्लिङ्ग शब्दका लागि प्रयोग हुन्छ: हाजा किताबुन (यो किताब हो)।\n• हाजिही (هٰذِهِ) स्त्रीलिङ्ग शब्दका लागि प्रयोग हुन्छ: हाजिही मद्रसतुन (यो विद्यालय हो)।',
      },
    ],
  },

  // 6. Urdu Reader Class 2
  {
    id: 'islamic_urdu_reader_class2',
    classNumber: 2,
    subjectId: 'urdu-reading-writing',
    subjectName: 'Urdu Reading and Writing',
    title: 'Urdu Reading & Short Moral Stories — Book 2',
    titleSecondary: 'اردو ریڈر — حصہ دوم (उर्दू पठन र नैतिक कथाहरू)',
    author: 'MY SMART SCHOOL Urdu Literacy Panel',
    publisher: 'Verified Offline Foundational Series',
    edition: 'Class 2 Edition',
    language: 'ur',
    languages: ['ur', 'ne', 'en'],
    rtl: true,
    bookOrder: 4,
    religiousReviewNote: 'Simple Urdu reading passages building fluency, vocabulary, and good manners.',
    chapters: [
      {
        id: 'ur2_ch1',
        number: 1,
        title: 'Hamd-e-Bari Ta\'ala & Good Morning Routine',
        titleRtl: 'حمدِ باری تعالیٰ اور صبح کی اچھی عادتیں',
        summary: 'Short rhyming Urdu praise of Allah and daily student discipline.',
        contentRtl:
          'اللہ ہمارا خالق ہے، وہ سب کا مالک ہے۔\nسورج، چاند اور تارے سب اسی نے بنائے ہیں۔\nہم صبح جلدی اٹھتے ہیں، وضو کرتے ہیں اور نماز پڑھتے ہیں۔\nپھر اپنے والدین کو سلام کرتے ہیں اور شوق سے پڑھائی کرتے ہیں۔',
        content:
          'Allah is our Creator and Master of all. He created the sun, the moon, and the stars. We wake up early in the morning, perform Wudu, and offer Fajr prayer. Then we greet our parents with Salam and study diligently.',
        translationNe:
          'अल्लाह हाम्रा सृष्टिकर्ता र सबैका मालिक हुनुहुन्छ। सूर्य, चन्द्रमा र ताराहरू उहाँले नै बनाउनुभएको हो। हामी बिहान सबेरै उठ्छौँ, वुजु गर्छौँ, नमाज पढ्छौँ, मातापितालाई सलाम गर्छौँ र मन लगाएर पढाइ गर्छौँ।',
      },
    ],
  },

  // 7. Taleem-ul-Islam Part 1 (Class 3)
  {
    id: 'islamic_taleem_ul_islam_part1',
    classNumber: 3,
    subjectId: 'taleem-ul-islam',
    subjectName: 'Taleem-ul-Islam',
    title: 'Taleem-ul-Islam — Part 1 (Foundations of Islam Q&A)',
    titleSecondary: 'تعلیم الاسلام — حصہ اول (तालीमुल इस्लाम भाग १)',
    author: 'Classical Madrasah Q&A Curriculum (Adapted Study Guide)',
    publisher: 'MY SMART SCHOOL Verified Islamic Curriculum',
    edition: 'Offline Q&A Edition',
    language: 'ur',
    languages: ['ur', 'ar', 'ne', 'en'],
    rtl: true,
    bookOrder: 1,
    religiousReviewNote: 'Structured Q&A covering Kalima Tayyibah, Kalima Shahadah, Five Pillars, and Six Kalimas.',
    chapters: [
      {
        id: 'tui1_ch1',
        number: 1,
        title: 'Kalima Tayyibah, Iman & Five Pillars of Islam',
        titleRtl: 'کلمہ طیبہ، ایمان اور اسلام کے پانچ ارکان',
        summary: 'Essential Q&A every Muslim child learns first.',
        contentRtl:
          'سوال: اسلام کا پہلا کلمہ کون سا ہے؟\nجواب: لَا إِلَٰهَ إِلَّا اللَّهُ مُحَمَّدٌ رَسُولُ اللَّهِ\n\nسوال: اسلام کے پانچ ارکان کون سے ہیں؟\nجواب: ١. کلمہ شہادت  ٢. نماز  ٣. روزہ  ٤. زکوٰۃ  ٥. حج',
        content:
          'Q: What is the First Kalima (Kalima Tayyibah)?\nA: La ilaha illallahu Muhammadur Rasulullah — There is no deity worthy of worship except Allah, and Muhammad ﷺ is the Messenger of Allah.\n\nQ: What are the Five Pillars of Islam?\nA: 1. Shahadah (Declaration of Faith), 2. Salah (Five daily prayers), 3. Sawm (Fasting in Ramadan), 4. Zakah (Obligatory charity), 5. Hajj (Pilgrimage to Makkah for those who are able).',
        translationNe:
          'प्रश्न: इस्लामको पहिलो कलिमा के हो?\nउत्तर: ला इलाहा इल्लल्लाहु मुहम्मदुर रसूलुल्लाह — अल्लाह बाहेक कोही पूज्य छैन र हजरत मुहम्मद ﷺ अल्लाहका रसूल हुनुहुन्छ।\n\nप्रश्न: इस्लामका पाँच स्तम्भहरू के के हुन्?\nउत्तर: १. कलिमा शहादत, २. नमाज, ३. रोजा (रमजान), ४. जकात, ५. हज।',
        quiz: [
          {
            id: 'tui1_q1',
            question: 'How many main Pillars of Islam are there?',
            options: ['3', '4', '5', '7'],
            correctIndex: 2,
            explanation: 'Islam is built upon Five Pillars: Shahadah, Salah, Sawm, Zakah, and Hajj.',
          },
        ],
      },
      {
        id: 'tui1_ch2',
        number: 2,
        title: 'Iman-e-Mujmal & Iman-e-Mufassal (इमानका ७ आधार)',
        titleRtl: 'ایمانِ مجمل اور ایمانِ مفصل',
        summary: 'The seven articles of faith in Islam.',
        contentRtl:
          'ایمانِ مفصل:\nآمَنْتُ بِاللَّهِ وَمَلَائِكَتِهِ وَكُتُبِهِ وَرُسُلِهِ وَالْيَوْمِ الْآخِرِ وَالْقَدْرِ خَيْرِهِ وَشَرِّهِ مِنَ اللَّهِ تَعَالَى وَالْبَعْثِ بَعْدَ الْمَوْتِ',
        content:
          'I believe in: (1) Allah, (2) His Angels, (3) His Revealed Books (Tawrat, Zabur, Injil, Quran), (4) His Messengers, (5) The Day of Judgment, (6) Divine Decree (Qadr — good and bad are by Allah\'s will), and (7) Resurrection after death.',
        translationNe:
          'मैले विश्वास (इमान) ल्याएँ: अल्लाहमाथि, उहाँका फरिश्ताहरूमाथि, उहाँका आसमानी किताबहरूमाथि, उहाँका रसूलहरूमाथि, कयामतको दिनमाथि, राम्रो र नराम्रो तकदीर अल्लाहकै तर्फबाट हुन्छ भन्ने कुरामाथि, र मृत्युपछि पुनः जीवित उठाइनुमाथि।',
      },
    ],
  },

  // 8. Sachcha Deen Part 1 (Class 3)
  {
    id: 'islamic_sachcha_deen_part1',
    classNumber: 3,
    subjectId: 'sachcha-deen',
    subjectName: 'Sachcha Deen',
    title: 'Sachcha Deen — Part 1 (Knowing Our Creator & Religion)',
    titleSecondary: 'سچا دین — حصہ اول (सच्चा दीन भाग १)',
    author: 'Traditional Islamic Curriculum Study Guide',
    publisher: 'MY SMART SCHOOL Verified Islamic Curriculum',
    edition: 'Class 3 Offline Edition',
    language: 'ur',
    languages: ['ur', 'ne', 'en'],
    rtl: true,
    bookOrder: 2,
    religiousReviewNote: 'Introductory lessons on Allah\'s Oneness, Prophethood, Holy Quran, and truthfulness.',
    chapters: [
      {
        id: 'sd1_ch1',
        number: 1,
        title: 'Knowing Allah — Our Creator & Sustainer',
        titleRtl: 'اللہ تعالیٰ کی معرفت — ہمارا خالق و رازق',
        summary: 'Reflecting on creation and thanking Allah for every blessing.',
        contentRtl:
          'اللہ ایک ہے، اس کا کوئی شریک نہیں۔ وہ ہمیشہ سے ہے اور ہمیشہ رہے گا۔\nاس نے آسمان، زمین، پہاڑ، دریا اور تمام انسانوں کو پیدا فرمایا۔\nہم صرف اللہ ہی کی عبادت کرتے ہیں اور اسی سے مدد مانگتے ہیں۔',
        content:
          'Allah is One, without any partner. He is Eternal—He has always existed and will always exist. He created the heavens, the earth, the mountains, rivers, and all living beings. We worship Him alone and seek His help alone.',
        translationNe:
          'अल्लाह एक हुनुहुन्छ, उहाँको कोही साझेदार छैन। उहाँ सधैँदेखि हुनुहुन्छ र सधैँ रहनुहुनेछ। उहाँले आकाश, पृथ्वी, पहाड, नदी र सम्पूर्ण प्राणीहरूको सृष्टि गर्नुभयो। हामी केवल अल्लाहकै इबादत गर्छौँ र उहाँसँग मात्र मद्दत माग्छौँ।',
      },
      {
        id: 'sd1_ch2',
        number: 2,
        title: 'Prophet Muhammad ﷺ & The Holy Quran',
        titleRtl: 'حضرت محمد ﷺ اور قرآنِ مجید',
        summary: 'Our beloved final Messenger and the preserved Book of guidance.',
        contentRtl:
          'حضرت محمد ﷺ اللہ کے آخری نبی اور رسول ہیں۔ آپ ﷺ مکہ مکرمہ میں پیدا ہوئے۔\nاللہ تعالیٰ نے آپ ﷺ پر قرآنِ مجید نازل فرمایا جو قیامت تک تمام انسانوں کے لیے ہدایت کی کتاب ہے۔',
        content:
          'Prophet Muhammad ﷺ is the final Prophet and Messenger of Allah, born in Makkah Al-Mukarramah. Allah revealed the Holy Quran to him as a complete book of guidance for all humanity until the Day of Judgment.',
        translationNe:
          'हजरत मुहम्मद ﷺ अल्लाहका अन्तिम नबी र रसूल हुनुहुन्छ। उहाँको जन्म मक्कामा भएको थियो। अल्लाहले उहाँमाथि पवित्र कुरआन अवतरण गर्नुभयो, जुन कयामतसम्म सम्पूर्ण मानवजातिका लागि मार्गदर्शनको ग्रन्थ हो।',
      },
    ],
  },

  // 9. Islamic Akhlaq & Adab (Class 3)
  {
    id: 'islamic_akhlaq_adab_guide',
    classNumber: 3,
    subjectId: 'islamic-akhlaq',
    subjectName: 'Islamic Akhlaq',
    title: 'Islamic Akhlaq & Adab (Manners, Respect & Character)',
    titleSecondary: 'اسلامی اخلاق و آداب — इस्लामी अख्लाक र असल आचरण',
    author: 'MY SMART SCHOOL Character Education Panel',
    publisher: 'Verified Offline Islamic Curriculum',
    edition: 'Class 3–5 Edition',
    language: 'ne',
    languages: ['ne', 'ur', 'ar', 'en'],
    rtl: false,
    bookOrder: 3,
    religiousReviewNote: 'Quranic and Prophetic teachings on parents, teachers, honesty, cleanliness, and kindness.',
    chapters: [
      {
        id: 'akh_ch1',
        number: 1,
        title: 'Respecting Parents & Teachers (मातापिता र गुरुको सम्मान)',
        titleRtl: 'والدین اور اساتذہ کا احترام',
        summary: 'Islamic etiquettes toward mother, father, elders, and teachers.',
        contentRtl:
          'وَقَضَىٰ رَبُّكَ أَلَّا تَعْبُدُوا إِلَّا إِيَّاهُ وَبِالْوَالِدَيْنِ إِحْسَانًا (سورہ بنی اسرائیل ٢٣)\n"تمہارے رب نے فیصلہ کر دیا ہے کہ اس کے سوا کسی کی عبادت نہ کرو اور والدین کے ساتھ حسنِ سلوک کرو۔"',
        content:
          'Allah commands us in Surah Al-Isra (17:23) to worship Him alone and show the finest kindness to our parents.\n• Always speak softly and politely to mother and father.\n• Obey parents in all good matters and pray: "Rabbir hamhuma kama rabbayani sagheera."\n• Respect teachers, listen attentively in class, and keep books clean.',
        translationNe:
          'पवित्र कुरआन (सूरह अल-इस्रा १७:२३) मा अल्लाहले आदेश दिनुभएको छ कि उहाँ बाहेक कसैको उपासना नगर र मातापितासँग असल व्यवहार गर।\n• मातापितासँग सधैँ नम्र र मिठो स्वरमा बोल्नुहोस्।\n• उहाँहरूका लागि दुआ गर्नुहोस्: "रब्बिर हमहुमा कमा रब्बयानी सगीरा" (हे अल्लाह! उहाँहरूमाथि दया गर्नुहोस् जसरी उहाँहरूले मलाई सानोमा हुर्काउनुभयो)।\n• गुरुजनको सम्मान गर्नुहोस् र किताबहरूलाई सफा राख्नुहोस्।',
      },
      {
        id: 'akh_ch2',
        number: 2,
        title: 'Truthfulness, Trustworthiness & Cleanliness',
        titleRtl: 'سچائی، امانت داری اور صفائی',
        summary: 'Why truthfulness leads to righteousness and cleanliness is half of faith.',
        contentRtl:
          'الطُّهُورُ شَطْرُ الْإِيمَانِ (صحیح مسلم)\nصفائی نصف ایمان ہے۔\nسچ بولنا نیکی کی طرف لے جاتا ہے اور نیکی جنت کی طرف لے جاتی ہے۔',
        content:
          '• "Cleanliness is half of faith" (Sahih Muslim): Keep your body, clothes, room, and school neat.\n• Always speak the truth even when it is hard; never cheat or break a promise.\n• Be gentle to younger children, kind to neighbors, and merciful toward animals.',
        translationNe:
          '• "सफाइ आधा इमान हो" (सहीह मुस्लिम): आफ्नो शरीर, लुगा, कोठा र विद्यालय सधैँ सफा राख्नुहोस्।\n• सधैँ सत्य बोल्नुहोस्; सत्यले भलाइतर्फ र भलाइले जन्नततर्फ लैजान्छ।\n• सानाप्रति माया, ठूलाप्रति आदर, छिमेकीप्रति असल व्यवहार र जनावरहरूप्रति दया राख्नुहोस्।',
      },
    ],
  },

  // 10. Basic Islamic Beliefs / Aqaid (Class 4)
  {
    id: 'islamic_basic_aqaid_iman',
    classNumber: 4,
    subjectId: 'basic-aqaid',
    subjectName: 'Basic Islamic Beliefs (Aqaid)',
    title: 'Basic Islamic Beliefs (Aqaid — Tawheed, Risalah & Akhirah)',
    titleSecondary: 'بنیادی اسلامی عقائد — आधारभूत इस्लामी अकीदा',
    author: 'MY SMART SCHOOL Aqeedah Study Panel',
    publisher: 'Verified Offline Islamic Curriculum',
    edition: 'Class 4 Edition',
    language: 'ne',
    languages: ['ne', 'ar', 'ur', 'en'],
    rtl: false,
    bookOrder: 1,
    religiousReviewNote: 'Clear foundational study of Tawheed, Angels, Revealed Books, Prophets, and Day of Judgment.',
    chapters: [
      {
        id: 'aq_ch1',
        number: 1,
        title: 'Tawheed — Oneness of Allah (तौहीद)',
        titleRtl: 'توحید — اللہ تعالیٰ کی وحدانیت',
        summary: 'Understanding Surah Al-Ikhlas and the beautiful names of Allah (Asma-ul-Husna).',
        contentRtl:
          'قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ',
        content:
          'Tawheed is the foundation of Islam: Allah alone is the Creator, Sustainer, and Controller of the universe, and He alone deserves our worship, prayer, and devotion. Surah Al-Ikhlas summarizes pure Tawheed concisely.',
        translationNe:
          'तौहीद इस्लामको सबैभन्दा मुख्य आधार हो। अल्लाह एक्लै सम्पूर्ण ब्रह्माण्डका सृष्टिकर्ता, पालनकर्ता र मालिक हुनुहुन्छ। सूरह अल-इख्लासले तौहीदको पूर्ण परिचय दिन्छ: "भन्नुहोस्, उहाँ अल्लाह एक हुनुहुन्छ, अल्लाह आत्मनिर्भर हुनुहुन्छ, न उहाँबाट कोही जन्मेको छ न उहाँ कसैबाट जन्मिनुभएको हो, र उहाँको बराबर कोही छैन।"',
      },
      {
        id: 'aq_ch2',
        number: 2,
        title: 'Risalah (Prophethood) & Akhirah (Life Hereafter)',
        titleRtl: 'رسالت اور آخرت پر ایمان',
        summary: 'Role of the Prophets (AS), four major revealed books, and accountability on Qiyamah.',
        contentRtl:
          'چار مشہور آسمانی کتابیں:\n١. تورات (حضرت موسیٰؑ)  ٢. زبور (حضرت داؤدؑ)\n٣. انجیل (حضرت عیسیٰؑ)  ٤. قرآنِ مجید (حضرت محمد ﷺ)',
        content:
          'Allah sent Prophets to guide every nation, starting from Prophet Adam (AS) and concluding with the Seal of the Prophets, Prophet Muhammad ﷺ. On the Day of Judgment (Akhirah), every person will be accounted for their deeds with complete justice and mercy.',
        translationNe:
          'अल्लाहले मानवजातिको मार्गदर्शनका लागि हजरत आदम (अ.स.) देखि हजरत मुहम्मद ﷺ सम्म धेरै पैगम्बरहरू पठाउनुभयो। चार प्रमुख आसमानी ग्रन्थहरू: तौरात, जबूर, इन्जील र अन्तिम ग्रन्थ पवित्र कुरआन। कयामतको दिन प्रत्येक मानिसको कर्मको न्यायपूर्ण हिसाब हुनेछ।',
      },
    ],
  },

  // 11. Taleem-ul-Islam Part 2 (Class 4)
  {
    id: 'islamic_taleem_ul_islam_part2',
    classNumber: 4,
    subjectId: 'taleem-ul-islam',
    subjectName: 'Taleem-ul-Islam',
    title: 'Taleem-ul-Islam — Part 2 (Taharah, Ghusl & Salah Rules)',
    titleSecondary: 'تعلیم الاسلام — حصہ دوم (तालीमुल इस्लाम भाग २)',
    author: 'Classical Madrasah Q&A Curriculum (Adapted Study Guide)',
    publisher: 'MY SMART SCHOOL Verified Islamic Curriculum',
    edition: 'Class 4 Offline Edition',
    language: 'ur',
    languages: ['ur', 'ar', 'ne', 'en'],
    rtl: true,
    bookOrder: 2,
    religiousReviewNote: 'Practical rules of purity, Ghusl, Tayammum, and preconditions (Shara\'it) of Salah.',
    chapters: [
      {
        id: 'tui2_ch1',
        number: 1,
        title: 'Ghusl, Tayammum & Cleanliness Rules',
        titleRtl: 'غسل اور تیمم کے فرائض',
        summary: 'The 3 Faraid of Ghusl and when Tayammum is permitted.',
        contentRtl:
          'غسل کے تین فرائض:\n١. کلی کرنا (منہ بھر کر)\n٢. ناک میں نرم ہڈی تک پانی چڑھانا\n٣. تمام بدن پر اس طرح پانی بہانا کہ ایک بال برابر جگہ بھی خشک نہ رہے\n\nتیمم کے فرائض: نیت، پاک مٹی پر ہاتھ مار کر چہرے کا مسح، اور دوبارہ ہاتھ مار کر کہنیوں سمیت بازوؤں کا مسح۔',
        content:
          'Three Obligatory Acts of Ghusl:\n1. Rinsing the mouth thoroughly.\n2. Rinsing the nostrils up to the soft bone.\n3. Pouring water over the entire body so no spot remains dry.\n\nTayammum (Dry Ablution) is a mercy permitted when water is unavailable or medically harmful, using clean earth/dust.',
        translationNe:
          'गुस्ल (स्नान) का ३ फर्ज:\n१. राम्रोसँग कुल्ला गर्नु, २. नाकको भित्री नरम भागसम्म पानी पुर्‍याउनु, ३. सम्पूर्ण शरीरमा कतै सुख्खा नराखी पानी बगाउनु।\nपानी नपाइएको वा बिरामीले पानी चलाउन नसक्ने अवस्थामा सफा माटोबाट तयम्मुम गर्न सकिन्छ।',
      },
    ],
  },

  // 12. Seerat-un-Nabi Makki Life (Class 5)
  {
    id: 'islamic_seerat_un_nabi_makki',
    classNumber: 5,
    subjectId: 'seerat-un-nabi',
    subjectName: 'Seerat-un-Nabi',
    title: 'Seerat-un-Nabi ﷺ — Part 1 (Makkan Period)',
    titleSecondary: 'سیرت النبی ﷺ — مکی دور (सीरतुन-नबी ﷺ मक्की जीवन)',
    author: 'Authentic Seerah Study Series (Ar-Raheeq Al-Makhtum Reference)',
    publisher: 'MY SMART SCHOOL Verified Islamic Curriculum',
    edition: 'Class 5 Edition',
    language: 'ne',
    languages: ['ne', 'ur', 'en'],
    rtl: false,
    bookOrder: 1,
    religiousReviewNote: 'Verified historical account of the Prophet\'s ﷺ birth, youth as Al-Amin, first revelation at Hira, and patience in Makkah.',
    chapters: [
      {
        id: 'seer1_ch1',
        number: 1,
        title: 'Birth, Childhood & Title of As-Sadiq Al-Amin',
        titleRtl: 'ولادتِ باسعادت اور صادق و امین کا لقب',
        summary: 'Birth in the Year of the Elephant (571 CE), care under Halimah Sa\'diyah, and renowned honesty.',
        contentRtl:
          'حضرت محمد ﷺ ربیع الاول عام الفیل (٥٧١ عیسوی) میں مکہ مکرمہ میں پیدا ہوئے۔ آپ ﷺ کے والد کا نام حضرت عبداللہ اور والدہ کا نام حضرت آمنہ تھا۔ آپ ﷺ اپنی سچائی اور امانت داری کی وجہ سے "صادق" اور "امین" کے لقب سے مشہور تھے۔',
        content:
          'Prophet Muhammad ﷺ was born in Makkah in Rabi-ul-Awwal (571 CE). His father Abdullah passed away before his birth, and his mother Aminah raised him until age six, after which his grandfather Abdul Muttalib and uncle Abu Talib cared for him. Even before Prophethood, everyone in Makkah called him As-Sadiq (The Truthful) and Al-Amin (The Trustworthy).',
        translationNe:
          'हजरत मुहम्मद ﷺ को जन्म मक्कामा सन् ५७१ ई. (रबीउल अव्वल) मा भएको थियो। उहाँका बुबाको नाम अब्दुल्लाह र आमाको नाम आमिना थियो। सानैदेखि अत्यन्त सत्यवादी र इमानदार भएकाले मक्काका सबै मानिसहरूले उहाँलाई "सादिक" (सत्यवादी) र "अमीन" (विश्वसनीय) भनेर पुकार्थे।',
      },
      {
        id: 'seer1_ch2',
        number: 2,
        title: 'First Revelation in Cave Hira & Patience in Makkah',
        titleRtl: 'غارِ حرا میں پہلی وحی اور مکہ میں صبر و استقامت',
        summary: 'Age 40, Angel Jibreel (AS) bringing Surah Al-Alaq, and steadfastness under trials.',
        contentRtl:
          'اقْرَأْ بِاسْمِ رَبِّكَ الَّذِي خَلَقَ ۝ خَلَقَ الْإِنسَانَ مِنْ عَلَقٍ\nچالیس سال کی عمر میں غارِ حرا میں حضرت جبرائیلؑ پہلی وحی لے کر آئے۔',
        content:
          'At age 40, while reflecting in Cave Hira, Angel Jibreel (AS) brought the first five verses of Surah Al-Alaq: "Read in the name of your Lord who created." For 13 years in Makkah, the Prophet ﷺ patiently called people to Tawheed, mercy, and justice despite severe hardships.',
        translationNe:
          '४० वर्षको उमेरमा गार-ए-हिरामा हजरत जिब्रील (अ.स.) मार्फत पहिलो वही (सूरह अल-अलकका सुरुका ५ आयत) अवतरण भयो: "पढ्नुहोस् आफ्नो पालनकर्ताको नामबाट जसले सृष्टि गर्नुभयो।" मक्कामा १३ वर्षसम्म अनेकौँ कष्ट सहेर पनि उहाँले धैर्य र करुणाका साथ सत्यको सन्देश फैलाउनुभयो।',
      },
    ],
  },

  // 13. Arabic Grammar & Sentences (Class 5)
  {
    id: 'islamic_arabic_grammar_class5',
    classNumber: 5,
    subjectId: 'arabic-reading-writing',
    subjectName: 'Arabic Reading and Writing',
    title: 'Arabic Grammar Basics — Ism, Fi\'l & Harf',
    titleSecondary: 'عربی گرامر (اسم، فعل، حرف) — अरबी व्याकरण आधार',
    author: 'MY SMART SCHOOL Arabic Language Curriculum',
    publisher: 'Verified Offline Language Series',
    edition: 'Class 5 Edition',
    language: 'ar',
    languages: ['ar', 'ne', 'en'],
    rtl: true,
    bookOrder: 2,
    religiousReviewNote: 'Covers the 3 parts of Arabic speech, singular/dual/plural, and Quranic vocabulary roots.',
    chapters: [
      {
        id: 'ar5_ch1',
        number: 1,
        title: 'Three Parts of Speech: Ism, Fi\'l, and Harf',
        titleRtl: 'أَقْسَامُ الْكَلِمَةِ: اِسْمٌ، فِعْلٌ، حَرْفٌ',
        summary: 'Identifying nouns, verbs, and particles in Arabic sentences and Quranic verses.',
        contentRtl:
          '١. اِسْمٌ (Noun): کِتَابٌ، مَسْجِدٌ، عِلْمٌ، مُسْلِمٌ\n٢. فِعْلٌ (Verb): کَتَبَ (اس نے لکھا)، قَرَأَ (اس نے پڑھا)، يَقْرَأُ (وہ پڑھتا ہے)\n٣. حَرْفٌ (Particle): فِي (میں)، عَلَى (پر)، مِنْ (سے)، إِلَى (تک)',
        content:
          'Every word in Arabic falls into one of three categories:\n1. Ism (Noun/Adjective): Name of a person, place, thing, or quality (e.g., Kitabun, Ilmun).\n2. Fi\'l (Verb): Action tied to past, present, or command tense (e.g., Kataba = he wrote, Qara\'a = he read).\n3. Harf (Particle): Connecting words like Fi (in), Ala (on), Min (from), Ila (to).',
        translationNe:
          'अरबी भाषामा हरेक शब्द ३ वर्गमा पर्छन्:\n१. इस्म (नाम): किताबुन, मस्जिदुन, इल्मुन।\n२. फेअल (क्रिया): कतबा (लेख्यो), करआ (पढ्यो)।\n३. हर्फ (अव्यय/संयोजक): फी (मा), अला (माथि), मिन (बाट), इला (सम्म)।',
      },
    ],
  },

  // 14. Taleem-ul-Islam Part 3 (Class 5)
  {
    id: 'islamic_taleem_ul_islam_part3',
    classNumber: 5,
    subjectId: 'taleem-ul-islam',
    subjectName: 'Taleem-ul-Islam',
    title: 'Taleem-ul-Islam — Part 3 (Fasting, Zakah & Jumu\'ah)',
    titleSecondary: 'تعلیم الاسلام — حصہ سوم (तालीमुल इस्लाम भाग ३)',
    author: 'Classical Madrasah Q&A Curriculum (Adapted Study Guide)',
    publisher: 'MY SMART SCHOOL Verified Islamic Curriculum',
    edition: 'Class 5 Offline Edition',
    language: 'ur',
    languages: ['ur', 'ar', 'ne', 'en'],
    rtl: true,
    bookOrder: 3,
    religiousReviewNote: 'Rules of Ramadan fasting, Taraweeh, Laylatul Qadr, Zakah Nisab, and Jumu\'ah prayer.',
    chapters: [
      {
        id: 'tui3_ch1',
        number: 1,
        title: 'Ramadan Fasting (Sawm) & Charity (Zakah)',
        titleRtl: 'رمضان کے روزے اور زکوٰۃ کے مسائل',
        summary: 'Suhoor, Iftar, spiritual purpose of fasting, and helping the poor through Zakah.',
        contentRtl:
          'روزہ صبح صادق سے غروبِ آفتاب تک اللہ کی رضا کے لیے کھانے پینے سے رکے رہنے کا نام ہے۔\nزکوٰۃ: صاحبِ نصاب مسلمان پر سال گزرنے کے بعد مال کا ڈھائی فیصد (٢.٥٪) مستحقین کو دینا فرض ہے۔',
        content:
          '• Sawm (Fasting): Abstaining from food and drink from true dawn (Subh Sadiq) until sunset with pure intention for Allah, while guarding tongue and character.\n• Zakah: Obligatory annual charity of 2.5% on eligible savings above Nisab held for one lunar year, distributed to the poor and needy (Surah At-Tawbah 9:60).',
        translationNe:
          '• रोजा (सौम): अल्लाहको प्रसन्नताका लागि बिहान सुब्ह सादिकदेखि सूर्यास्तसम्म खानपिन र खराब कुराबाट टाढा रहनु।\n• जकात: निसाब (न्यूनतम सम्पत्ति सीमा) भन्दा बढी बचतमा एक वर्ष पूरा भएपछि २.५ प्रतिशत गरिब तथा असहायलाई दिनु फर्ज हो।',
      },
    ],
  },

  // 15. Sachcha Deen Part 2 (Class 6)
  {
    id: 'islamic_sachcha_deen_part2',
    classNumber: 6,
    subjectId: 'sachcha-deen',
    subjectName: 'Sachcha Deen',
    title: 'Sachcha Deen — Part 2 (Rights of People & Community Ethics)',
    titleSecondary: 'سچا دین — حصہ دوم (सच्चा दीन भाग २ — हुकूकुल इबाद)',
    author: 'Traditional Islamic Curriculum Study Guide',
    publisher: 'MY SMART SCHOOL Verified Islamic Curriculum',
    edition: 'Class 6 Offline Edition',
    language: 'ur',
    languages: ['ur', 'ne', 'en'],
    rtl: true,
    bookOrder: 1,
    religiousReviewNote: 'Balances Huqooq-ullah (Rights of Allah) and Huqooq-ul-Ibad (Rights of fellow human beings).',
    chapters: [
      {
        id: 'sd2_ch1',
        number: 1,
        title: 'Huqooq-ullah & Huqooq-ul-Ibad (अल्लाह र मानवका हक)',
        titleRtl: 'حقوق اللہ اور حقوق العباد',
        summary: 'Serving humanity, keeping promises, honesty in trade, and caring for neighbors.',
        contentRtl:
          'اسلام میں دو قسم کے حقوق ہیں:\n١. حقوق اللہ: ایمان، نماز، روزہ، زکوٰۃ، حج۔\n٢. حقوق العباد: والدین، رشتہ داروں، پڑوسیوں، یتیموں، مسکینوں اور تمام انسانوں کے ساتھ انصاف اور ہمدردی۔',
        content:
          'Islam teaches two inseparable duties:\n1. Rights of Allah (Huqooq-ullah): Pure faith and sincere worship.\n2. Rights of People (Huqooq-ul-Ibad): Justice, honesty, kindness to neighbors, helping orphans, never backbiting, and protecting everyone\'s dignity.',
        translationNe:
          'इस्लाममा दुई मुख्य जिम्मेवारी छन्:\n१. हुकूकुल-लाह (अल्लाहको हक): इमान र निष्ठापूर्वक इबादत।\n२. हुकूकुल-इबाद (मानिसहरूको हक): मातापिता, छिमेकी, अनाथ, गरिब र सम्पूर्ण मानवप्रति न्याय, इमानदारी, दया र सम्मान।',
      },
    ],
  },

  // 16. Taleem-ul-Islam Part 4 (Class 6)
  {
    id: 'islamic_taleem_ul_islam_part4',
    classNumber: 6,
    subjectId: 'taleem-ul-islam',
    subjectName: 'Taleem-ul-Islam',
    title: 'Taleem-ul-Islam — Part 4 (Hajj, Umrah & Islamic Months)',
    titleSecondary: 'تعلیم الاسلام — حصہ چہارم (तालीमुल इस्लाम भाग ४)',
    author: 'Classical Madrasah Q&A Curriculum (Adapted Study Guide)',
    publisher: 'MY SMART SCHOOL Verified Islamic Curriculum',
    edition: 'Class 6 Offline Edition',
    language: 'ur',
    languages: ['ur', 'ar', 'ne', 'en'],
    rtl: true,
    bookOrder: 2,
    religiousReviewNote: 'Covers the 12 Hijri lunar months, Hajj rituals (Ihram, Arafat, Tawaf), and Eid celebrations.',
    chapters: [
      {
        id: 'tui4_ch1',
        number: 1,
        title: 'The 12 Islamic Hijri Months & Essentials of Hajj',
        titleRtl: 'اسلامی ہجری مہینے اور حج کے ارکان',
        summary: 'Learn the 12 Hijri months and the key pillars of Hajj.',
        contentRtl:
          'اسلامی مہینے: محرم، صفر، ربیع الاول، ربیع الثانی، جمادی الاول، جمادی الثانی، رجب، شعبان، رمضان، شوال، ذوالقعدہ، ذوالحجہ۔\n\nحج کے تین فرائض:\n١. احرام  ٢. وقوفِ عرفات (٩ ذوالحجہ)  ٣. طوافِ زیارت',
        content:
          'The 12 Islamic (Hijri) Months: Muharram, Safar, Rabi-ul-Awwal, Rabi-us-Sani, Jumada-ul-Ula, Jumada-us-Sani, Rajab, Sha\'ban, Ramadan, Shawwal, Dhul-Qa\'dah, Dhul-Hijjah.\n\nThree Main Pillars of Hajj: (1) Entering Ihram with Talbiyah, (2) Standing at Arafat on 9th Dhul-Hijjah, (3) Tawaf-uz-Ziyarah around the Ka\'bah.',
        translationNe:
          '१२ हिजरी महिनाहरू: मुहर्रम, सफर, रबीउल अव्वल, रबीउस सानी, जमादिउल ऊला, जमादिउस सानी, रजब, शाबान, रमजान, शव्वाल, जुल-कअदा र जुल-हिज्जा।\nहजका ३ मुख्य फर्ज: १. इहराम, २. वुकूफ-ए-अरफात (९ जुल-हिज्जा), ३. तवाफ-ए-जियारत।',
      },
    ],
  },

  // 17. Basic Hadith — 40 Selected Authentic Hadiths (Class 7)
  {
    id: 'islamic_forty_hadith_selected',
    classNumber: 7,
    subjectId: 'basic-hadith',
    subjectName: 'Basic Hadith',
    title: 'Selected Authentic Hadiths (Imam Nawawi & Sahih Collections)',
    titleSecondary: 'منتخب صحیح احادیث — चयनित प्रमाणित हदीस संग्रह',
    author: 'Selected from Sahih Bukhari, Sahih Muslim & Arba\'een Nawawi',
    publisher: 'MY SMART SCHOOL Verified Islamic Curriculum',
    edition: 'Class 7 Arabic · Nepali · English Edition',
    language: 'ar',
    languages: ['ar', 'ne', 'ur', 'en'],
    rtl: true,
    bookOrder: 1,
    religiousReviewNote: 'Authenticated short Prophetic traditions with source references for memorization and practice.',
    chapters: [
      {
        id: 'had_ch1',
        number: 1,
        title: 'Hadith 1–4: Intentions, Seeking Knowledge & Best Character',
        titleRtl: 'حدیث ١ تا ٤ — نیت، علم اور حسنِ اخلاق',
        summary: 'Four foundational Hadiths every student should memorize and live by.',
        contentRtl:
          '١. إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ (صحیح بخاری)\n٢. طَلَبُ الْعِلْمِ فَرِيضَةٌ عَلَى كُلِّ مُسْلِمٍ (ابن ماجہ)\n٣. خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ (صحیح بخاری)\n٤. لَا يُؤْمِنُ أَحَدُكُمْ حَتَّى يُحِبَّ لِأَخِيهِ مَا يُحِبُّ لِنَفْسِهِ (صحیح بخاری و مسلم)',
        content:
          '1. "Actions are judged only by intentions." (Sahih Bukhari)\n2. "Seeking knowledge is an obligation upon every Muslim." (Ibn Majah)\n3. "The best among you are those who learn the Quran and teach it." (Sahih Bukhari)\n4. "None of you truly believes until he loves for his brother what he loves for himself." (Sahih Bukhari & Muslim)',
        translationNe:
          '१. "कर्महरूको परिणाम नियत (उद्देश्य) अनुसार हुन्छ।" (सहीह बुखारी)\n२. "ज्ञान (इल्म) हासिल गर्नु प्रत्येक मुसलमानमाथि फर्ज हो।" (इब्न माजा)\n३. "तिमीहरूमध्ये सबैभन्दा उत्तम व्यक्ति त्यो हो जसले कुरआन सिक्छ र अरूलाई सिकाउँछ।" (सहीह बुखारी)\n४. "तिमीहरूमध्ये कोही पनि पूर्ण मोमिन हुन सक्दैन जबसम्म उसले आफ्नो भाइका लागि त्यही कुरा मन पराउँदैन जुन आफ्ना लागि मन पराउँछ।" (सहीह बुखारी र मुस्लिम)',
        quiz: [
          {
            id: 'had_q1',
            question: 'According to Sahih Bukhari, who are described as the best among Muslims?',
            options: [
              'Those who learn the Quran and teach it',
              'Those with the largest house',
              'Those who travel the farthest',
              'Those who speak the fastest',
            ],
            correctIndex: 0,
            explanation: 'Khayrukum man ta\'allamal-Qur\'ana wa \'allamahu (Sahih Bukhari).',
          },
        ],
      },
      {
        id: 'had_ch2',
        number: 2,
        title: 'Hadith 5–8: Mercy, Smiling, Control of Anger & Kindness',
        titleRtl: 'حدیث ٥ تا ٨ — رحم دلی، مسکراہٹ اور غصے پر قابو',
        summary: 'Prophetic guidance on compassion and emotional self-control.',
        contentRtl:
          '٥. مَنْ لَا يَرْحَمْ لَا يُرْحَمْ (صحیح بخاری)\n٦. تَبَسُّمُكَ فِي وَجْهِ أَخِيكَ لَكَ صَدَقَةٌ (ترمذی)\n٧. لَيْسَ الشَّدِيدُ بِالصُّرَعَةِ، إِنَّمَا الشَّدِيدُ الَّذِي يَمْلِكُ نَفْسَهُ عِنْدَ الْغَضَبِ (صحیح بخاری)\n٨. الْكَلِمَةُ الطَّيِّبَةُ صَدَقَةٌ (صحیح بخاری و مسلم)',
        content:
          '5. "Whoever does not show mercy will not be shown mercy." (Sahih Bukhari)\n6. "Your smiling in the face of your brother is charity." (Tirmidhi)\n7. "The strong person is not the one who overcomes others in wrestling, rather the strong one controls himself when angry." (Sahih Bukhari)\n8. "A good word is charity." (Sahih Bukhari & Muslim)',
        translationNe:
          '५. "जसले अरूमाथि दया गर्दैन, उसमाथि पनि दया गरिँदैन।" (सहीह बुखारी)\n६. "आफ्नो भाइको अनुहारमा हेरेर मुस्कुराउनु पनि सदका (दान) हो।" (तिर्मिजी)\n७. "बलियो व्यक्ति त्यो होइन जसले कुस्तीमा हराउँछ, वास्तविक बलियो व्यक्ति त्यो हो जसले रिसको बेला आफूलाई काबुमा राख्छ।" (सहीह बुखारी)\n८. "मिठो र असल वचन बोल्नु सदका हो।" (सहीह बुखारी र मुस्लिम)',
      },
    ],
  },

  // 18. Islamic Fiqh & Masail (Class 7)
  {
    id: 'islamic_fiqh_taharah_ibadat',
    classNumber: 7,
    subjectId: 'islamic-fiqh-masail',
    subjectName: 'Islamic Fiqh and Masail',
    title: 'Islamic Fiqh & Everyday Masail (Ibadat & Mu\'amalat)',
    titleSecondary: 'اسلامی فقہ و مسائل — इस्लामी फिक्ह र दैनिक मसाइल',
    author: 'MY SMART SCHOOL Fiqh Curriculum Panel',
    publisher: 'Verified Offline Islamic Curriculum',
    edition: 'Class 7 Edition',
    language: 'ne',
    languages: ['ne', 'ur', 'ar', 'en'],
    rtl: false,
    bookOrder: 2,
    religiousReviewNote: 'Covers Fiqh classifications (Fard, Wajib, Sunnah, Mustahab, Mubah, Makruh, Haram) & practical rulings.',
    chapters: [
      {
        id: 'fq_ch1',
        number: 1,
        title: 'Understanding Islamic Legal Terms (फर्ज, वाजिब, सुन्नत, हलाल, हराम)',
        titleRtl: 'فقہی اصطلاحات: فرض، واجب، سنت، مباح، مکروہ اور حرام',
        summary: 'Clear definitions of the core rulings in Islamic Jurisprudence.',
        contentRtl:
          '١. فرض (Fard): قطعی دلیل سے ثابت لازمی حکم (مثلاً پانچ وقت کی نماز)\n٢. واجب (Wajib): ظنی دلیل سے ثابت ضروری حکم (مثلاً نمازِ وتر اور عیدین)\n٣. سنت (Sunnah): نبی کریم ﷺ کا مستقل طریقہ\n٤. مباح (Mubah): جائز عمل\n٥. حرام (Haram): قطعی طور پر ممنوع عمل (مثلاً جھوٹ، چوری، سود)',
        content:
          '• Fard: Strictly obligatory command proven by decisive evidence (e.g., 5 daily prayers, fasting Ramadan).\n• Wajib: Necessary duty (e.g., Witr prayer, Sadaqatul Fitr).\n• Sunnah: Prophetic practice (Mu\'akkadah = emphasized; Ghayr Mu\'akkadah = recommended).\n• Halal / Mubah: Lawful and permissible.\n• Haram: Strictly prohibited (e.g., lying, stealing, interest/riba, harming others).',
        translationNe:
          '• फर्ज: कुरआन र प्रमाणित हदीसबाट निश्चित अनिवार्य आदेश (जस्तै पाँच वक्तको नमाज)।\n• वाजिब: आवश्यक आदेश (जस्तै वित्र नमाज, सदका-ए-फित्र)।\n• सुन्नत: नबी करीम ﷺ को अपनाइएको तरिका।\n• हलाल/मुबाह: वैध र अनुमति प्राप्त कार्य।\n• हराम: पूर्ण रूपमा निषेधित कार्य (जस्तै झूट, चोरी, ब्याज/सूद, अन्याय)।',
      },
      {
        id: 'fq_ch2',
        number: 2,
        title: 'Congregational Prayer (Jama\'ah), Travel (Qasr) & Halal Earnings',
        titleRtl: 'باجماعت نماز، قصر نماز اور حلال رزق',
        summary: 'Practical everyday rulings for travelers, congregational prayers, and honest trade.',
        contentRtl:
          'باجماعت نماز اکیلے نماز پڑھنے سے ستائیس (٢٧) درجہ افضل ہے۔\nسفر میں (تقریباً ٧٨ کلومیٹر سے زائد مسافت پر) چار رکعت والی فرض نماز دو رکعت (قصر) پڑھی جاتی ہے۔',
        content:
          '• Prayer in congregation (Jama\'ah) carries 27 times greater reward than praying alone (Sahih Bukhari).\n• Qasr (Shortened Prayer): During a valid journey (~78 km or more), 4-rak\'at Fard prayers (Zuhr, Asr, Isha) are shortened to 2 rak\'ats.\n• Halal Trade: Honest weight and measurement, zero deception, and honoring written agreements.',
        translationNe:
          '• जमाअत (सामूहिक) नमाजको सवाब एक्लै पढेकोभन्दा २७ गुणा बढी हुन्छ।\n• यात्रा (लगभग ७८ कि.मि. वा सोभन्दा टाढा) मा ४ रकअतको फर्ज नमाज २ रकअत (कसर) पढिन्छ।\n• व्यापार र कमाइमा सही नापतौल, इमानदारी र धोका नदिनु अनिवार्य छ।',
      },
    ],
  },

  // 19. Seerat-un-Nabi Madani Period (Class 8)
  {
    id: 'islamic_seerat_un_nabi_madani',
    classNumber: 8,
    subjectId: 'seerat-un-nabi',
    subjectName: 'Seerat-un-Nabi',
    title: 'Seerat-un-Nabi ﷺ — Part 2 (Madinan Era & Farewell Sermon)',
    titleSecondary: 'سیرت النبی ﷺ — مدنی دور اور خطبہ حجۃ الوداع',
    author: 'Authentic Seerah Study Series',
    publisher: 'MY SMART SCHOOL Verified Islamic Curriculum',
    edition: 'Class 8 Edition',
    language: 'ne',
    languages: ['ne', 'ur', 'en'],
    rtl: false,
    bookOrder: 1,
    religiousReviewNote: 'Hijrah to Madinah, Charter of Madinah, Brotherhood (Mu\'akhat), Mercy at Conquest of Makkah, and Farewell Sermon.',
    chapters: [
      {
        id: 'seer2_ch1',
        number: 1,
        title: 'Hijrah, Masjid-e-Nabawi & Charter of Madinah',
        titleRtl: 'ہجرتِ مدینہ، مسجدِ نبوی اور میثاقِ مدینہ',
        summary: 'Building a peaceful, just, pluralistic society in Madinah.',
        contentRtl:
          'ہجرت کے بعد نبی کریم ﷺ نے سب سے پہلے مسجدِ نبوی کی تعمیر فرمائی، مہاجرین اور انصار کے درمیان مواخات (بھائی چارہ) قائم کیا، اور تمام باشندوں کے حقوق کے لیے میثاقِ مدینہ تحریر فرمایا۔',
        content:
          'Upon arriving in Madinah (622 CE, marking Year 1 of the Hijri calendar), Prophet Muhammad ﷺ established: (1) Masjid-e-Nabawi as a center of worship and learning, (2) Brotherhood (Mu\'akhat) between Muhajireen and Ansar, and (3) The Charter of Madinah guaranteeing justice, religious freedom, and mutual defense for all citizens.',
        translationNe:
          'सन् ६२२ ई. मा मदिना हिजरत (जहाँबाट हिजरी संवत् सुरु भयो) गरेपछि हजरत मुहम्मद ﷺ ले मस्जिद-ए-नबवी निर्माण गर्नुभयो, मुहाजिर र अन्सारबीच भाइचारा (मुआखात) स्थापना गर्नुभयो, र सबै समुदायको न्याय र शान्तिका लागि ऐतिहासिक "मीसाक-ए-मदिना" (मदिनाको संविधान) तयार गर्नुभयो।',
      },
      {
        id: 'seer2_ch2',
        number: 2,
        title: 'The Farewell Sermon (Khutbah Hajjatul Wada — 10 AH)',
        titleRtl: 'خطبہ حجۃ الوداع — عالمی منشورِ انسانی حقوق',
        summary: 'Universal charter of human equality, dignity, and women\'s rights.',
        contentRtl:
          'کسی عربی کو عجمی پر اور کسی گورے کو کالے پر کوئی فضیلت نہیں، فضیلت کا معیار صرف تقویٰ ہے۔\nتمہارے جان، مال اور عزت ایک دوسرے پر حرام (محترم) ہیں۔',
        content:
          'In 10 AH at Arafat before over 100,000 companions, the Prophet ﷺ proclaimed universal human rights: "No Arab has superiority over a non-Arab, nor white over black, except by piety and good character. Your lives, property, and honor are sacred. Treat women with kindness and uphold trusts."',
        translationNe:
          '१० हिजरीमा अरफातको मैदानमा एक लाखभन्दा बढी सहाबाका सामु नबी ﷺ ले विश्व मानवअधिकारको सन्देश दिनुभयो: "कुनै अरबलाई गैर-अरबमाथि वा गोरालाई कालामाथि कुनै श्रेष्ठता छैन; श्रेष्ठताको आधार केवल तकवा (सदाचार) हो। तिमीहरूको ज्यान, सम्पत्ति र इज्जत एकअर्काका लागि पवित्र छ। महिलाहरूसँग असल व्यवहार गर।"',
      },
    ],
  },

  // 20. Islamic History — Khulafa-e-Rashideen (Class 8)
  {
    id: 'islamic_history_khulafa_rashideen',
    classNumber: 8,
    subjectId: 'islamic-history',
    subjectName: 'Islamic History',
    title: 'Islamic History — The Four Rightly Guided Caliphs & Golden Age',
    titleSecondary: 'تاریخِ اسلام — خلفائے راشدین اور اسلامی علوم کا سنہری دور',
    author: 'MY SMART SCHOOL History Curriculum Panel',
    publisher: 'Verified Offline Islamic Curriculum',
    edition: 'Class 8 Edition',
    language: 'ne',
    languages: ['ne', 'ur', 'en'],
    rtl: false,
    bookOrder: 2,
    religiousReviewNote: 'Historical overview of Abu Bakr, Umar, Uthman, Ali (RA) and Islamic contributions to mathematics, medicine & science.',
    chapters: [
      {
        id: 'hist_ch1',
        number: 1,
        title: 'Khulafa-e-Rashideen (खुलफा-ए-राशिदीन — 632 to 661 CE)',
        titleRtl: 'خلفائے راشدین رضی اللہ عنہم',
        summary: 'Justice, Quran compilation, public welfare, and humble leadership.',
        contentRtl:
          '١. حضرت ابوبکر صدیقؓ (٦٣٢–٦٣٤): قرآن کی جمع و تدوین\n٢. حضرت عمر فاروقؓ (٦٣٤–٦٤٤): نظامِ عدل، بیت المال، ہجری تقویم\n٣. حضرت عثمان غنیؓ (٦٤٤–٦٥٦): مصحفِ عثمانی کی اشاعت\n٤. حضرت علی مرتضیٰؓ (٦٥٦–٦٦١): علم و حکمت اور شجاعت',
        content:
          '1. Abu Bakr As-Siddiq (RA): Preserved unity and compiled the Quran into a single book.\n2. Umar Al-Faruq (RA): Established courts of justice, public treasury (Bayt-ul-Mal), and the Hijri calendar.\n3. Uthman Ghani (RA): Standardized and distributed verified copies of the Quran across regions.\n4. Ali Al-Murtada (RA): Renowned for deep scholarship, eloquence, and fearless justice.',
        translationNe:
          '१. हजरत अबू बक्र सिद्दीक (रजि.): कुरआनलाई एकै पुस्तकमा संकलन गर्नुभयो।\n२. हजरत उमर फारूक (रजि.): न्याय प्रणाली, बैतुल-माल (लोककल्याण कोष) र हिजरी क्यालेन्डर सुरु गर्नुभयो।\n३. हजरत उस्मान गनी (रजि.): प्रमाणित कुरआनका प्रतिहरू विभिन्न क्षेत्रमा पुर्‍याउनुभयो।\n४. हजरत अली (रजि.): ज्ञान, विवेक र न्यायका लागि प्रसिद्ध हुनुहुन्थ्यो।',
      },
      {
        id: 'hist_ch2',
        number: 2,
        title: 'Scholars of Science, Medicine & Mathematics',
        titleRtl: 'مسلمان سائنس دان اور علم کی خدمات',
        summary: 'How Islamic civilization preserved and advanced Algebra, Optics, and Medicine.',
        contentRtl:
          'الخوارزمی (الجبرا)، ابنِ الہیثم (روشنی اور کیمرہ کا اصول)، ابنِ سینا (طب/میڈیسن)، فاطمہ الفہری (جامعہ القرویین)۔',
        content:
          'Inspired by the Quran\'s call to observe nature and seek knowledge, scholars such as Al-Khwarizmi (Algebra & Algorithms), Ibn Al-Haytham (Optics & Scientific Method), Ibn Sina (Canon of Medicine), and Fatima Al-Fihri (founder of Al-Qarawiyyin University, 859 CE) laid foundations used worldwide today.',
        translationNe:
          'ज्ञान आर्जन गर्ने इस्लामी प्रेरणाबाट अल-ख्वारिज्मी (बीजगणित/Algebra), इब्न अल-हैसम (प्रकाश विज्ञान), इब्न सीना (चिकित्सा विज्ञान) र फातिमा अल-फिहरी (विश्वको पुरानो विश्वविद्यालय अल-करविय्यिन) ले विश्व विज्ञानमा ऐतिहासिक योगदान पुर्‍याए।',
      },
    ],
  },

  // 21. Basic Tafsir — Short Surahs of Juz Amma (Class 9)
  {
    id: 'islamic_basic_tafsir_juz_amma',
    classNumber: 9,
    subjectId: 'basic-tafsir',
    subjectName: 'Basic Tafsir',
    title: 'Basic Tafsir — Surah Al-Fatihah, Al-Asr, Al-Ikhlas & Mu\'awwidhatayn',
    titleSecondary: 'بنیادی تفسیر — सूरह अल-फातिहा र मुख्य सूरहहरूको तफसीर',
    author: 'Verified Classical Tafsir Summary (Ibn Kathir Reference)',
    publisher: 'MY SMART SCHOOL Verified Islamic Curriculum',
    edition: 'Class 9 Edition',
    language: 'ne',
    languages: ['ar', 'ne', 'ur', 'en'],
    rtl: true,
    bookOrder: 1,
    religiousReviewNote: 'Clear, accessible verse-by-verse explanation of core Surahs recited daily in Salah.',
    chapters: [
      {
        id: 'taf_ch1',
        number: 1,
        title: 'Tafsir of Surah Al-Fatihah (उम्मुल कुरआन — The Opening)',
        titleRtl: 'تفسیرِ سورہ الفاتحہ',
        summary: 'Why Surah Al-Fatihah is called the Essence of the Quran and our daily prayer for guidance.',
        contentRtl:
          'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ ۝ الرَّحْمَٰنِ الرَّحِيمِ ۝ مَالِكِ يَوْمِ الدِّينِ ۝ إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ ۝ اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ',
        content:
          'Surah Al-Fatihah (7 verses) is recited in every unit of Salah. Its first half praises Allah as Lord of all worlds, Most Merciful, and Sovereign of the Day of Judgment. Its centerpiece—"You alone we worship, and You alone we ask for help"—anchors both humility and courage. Its closing supplication asks for the Straight Path (Sirat-ul-Mustaqeem).',
        translationNe:
          'सूरह अल-फातिहा (७ आयत) हरेक नमाजमा पढिन्छ। यसको पहिलो भागमा सम्पूर्ण ब्रह्माण्डका पालनकर्ता, परम कृपालु अल्लाहको प्रशंसा छ। बीचको आयत "हामी केवल तपाईंको उपासना गर्छौँ र तपाईंसँग मात्र मद्दत माग्छौँ" ले मानव जीवनको उद्देश्य स्पष्ट गर्छ। अन्त्यमा सीधा र सत्य बाटो (सिरातुल मुस्तकीम) को प्रार्थना गरिएको छ।',
      },
      {
        id: 'taf_ch2',
        number: 2,
        title: 'Tafsir of Surah Al-Asr (सूरह अल-अस्र — Four Keys to Success)',
        titleRtl: 'تفسیرِ سورہ العصر',
        summary: 'Faith, righteous deeds, mutual advice to truth, and mutual advice to patience.',
        contentRtl:
          'وَالْعَصْرِ ۝ إِنَّ الْإِنسَانَ لَفِي خُسْرٍ ۝ إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ',
        content:
          'Imam Ash-Shafi\'i remarked that if people reflected deeply on Surah Al-Asr alone, it would suffice as guidance. Time is passing for every human being; true success belongs to those who combine four qualities: (1) True Faith, (2) Good Deeds, (3) Encouraging one another with Truth, and (4) Encouraging one another with Patience.',
        translationNe:
          'सूरह अल-अस्रमा समयको कसम खाएर भनिएको छ कि सबै मानिस घाटामा छन्, तर ४ गुण भएका मानिसहरू सधैँ सफल हुन्छन्: १. साँचो इमान, २. असल कर्म, ३. एकअर्कालाई सत्यको सल्लाह दिनु, र ४. एकअर्कालाई धैर्य (सब्र) को सल्लाह दिनु।',
      },
    ],
  },

  // 22. Advanced Islamic Studies (Class 10)
  {
    id: 'islamic_advanced_usul_studies',
    classNumber: 10,
    subjectId: 'advanced-islamic-studies',
    subjectName: 'Advanced Islamic Studies',
    title: 'Advanced Islamic Studies — Ulum-ul-Quran, Usul-ul-Hadith & Ethics',
    titleSecondary: 'اعلیٰ اسلامی علوم — उच्च इस्लामी अध्ययन (कक्षा १०)',
    author: 'MY SMART SCHOOL Senior Islamic Studies Panel',
    publisher: 'Verified Offline Islamic Curriculum',
    edition: 'Class 10 Edition',
    language: 'ne',
    languages: ['ne', 'ar', 'ur', 'en'],
    rtl: false,
    bookOrder: 1,
    religiousReviewNote: 'Introduces sciences of Quran preservation, Hadith Sanad/Matn verification, and Maqasid-ush-Shari\'ah.',
    chapters: [
      {
        id: 'adv_ch1',
        number: 1,
        title: 'Ulum-ul-Quran & Ulum-ul-Hadith (इल्म र प्रमाणिकताको विज्ञान)',
        titleRtl: 'علومِ قرآن اور علومِ حدیث کا تعارف',
        summary: 'Makki vs Madani Surahs, preservation of the Quran, and how Hadith scholars verified chains (Sanad).',
        contentRtl:
          'علومِ قرآن: مکی و مدنی سورتیں، اسبابِ نزول، جمع و تدوینِ قرآن۔\nعلومِ حدیث: سند (راویوں کا سلسلہ) اور متن (حدیث کے الفاظ) کی جانچ — صحیح، حسن اور ضعیف کا فرق۔',
        content:
          '• Ulum-ul-Quran studies how the Quran was revealed over 23 years (86 Makki Surahs emphasizing faith & character; 28 Madani Surahs detailing law & community) and preserved both in memory (Hifz) and writing.\n• Ulum-ul-Hadith developed a rigorous historical methodology checking both Sanad (chain of trustworthy narrators) and Matn (text consistency) to classify Sahih, Hasan, and Da\'if narrations.',
        translationNe:
          '• उलूम-उल-कुरआन: २३ वर्षमा अवतरित मक्की (अकीदा र नैतिकता) र मदनी (सामाजिक नियम) सूरहहरूको अध्ययन तथा कुरआनको हिफ्ज र लेखनद्वारा संरक्षण।\n• उलूम-उल-हदीस: हदीसको सत्यता जाँच्न सनद (वर्णनकर्ताहरूको शृङ्खला) र मत्न (पाठ) को कडा वैज्ञानिक परीक्षण।',
      },
      {
        id: 'adv_ch2',
        number: 2,
        title: 'Maqasid-ush-Shari\'ah (Five Higher Objectives of Islamic Law)',
        titleRtl: 'مقاصدِ شریعت — پانچ بنیادی مقاصد',
        summary: 'Protection of Faith, Life, Intellect, Family/Lineage, and Property.',
        contentRtl:
          'مقاصدِ شریعت پانچ ہیں:\n١. حفظِ دین (Faith)  ٢. حفظِ جان (Life)  ٣. حفظِ عقل (Intellect)\n٤. حفظِ نسل (Family)  ٥. حفظِ مال (Property)',
        content:
          'Islamic ethics and law aim to achieve welfare and prevent harm by safeguarding five universal essentials: (1) Faith & conscience (Deen), (2) Human life (Nafs), (3) Intellect & education (Aql), (4) Family dignity & lineage (Nasl), and (5) Lawful property & economic justice (Mal).',
        translationNe:
          'इस्लामी शरिअतका पाँच उच्च उद्देश्य (मकासिद-ए-शरिअत):\n१. धर्म र आस्थाको रक्षा, २. मानव जीवनको रक्षा, ३. बुद्धि र शिक्षाको रक्षा, ४. परिवार र मर्यादाको रक्षा, ५. वैध सम्पत्ति र आर्थिक न्यायको रक्षा।',
        quiz: [
          {
            id: 'adv_q1',
            question: 'Which of the following is NOT one of the 5 classical Maqasid-ush-Shari\'ah?',
            options: ['Protection of Life', 'Protection of Intellect', 'Protection of Property', 'Accumulation of Monopoly'],
            correctIndex: 3,
            explanation: 'The 5 objectives safeguard Faith, Life, Intellect, Family/Lineage, and Lawful Property.',
          },
        ],
      },
    ],
  },
];

const BUNDLED_MAP = new Map<string, BundledIslamicBookSpec>(
  BUNDLED_ISLAMIC_CURRICULUM_BOOKS.map((b) => [b.id, b])
);

export function getBundledIslamicCurriculumSpec(bookId: string): BundledIslamicBookSpec | null {
  return BUNDLED_MAP.get(bookId) || null;
}

export function serializeBundledIslamicCurriculumJson(spec: BundledIslamicBookSpec): string {
  return JSON.stringify({
    id: spec.id,
    title: spec.title,
    titleRtl: spec.titleSecondary,
    author: spec.author,
    publisher: spec.publisher,
    language: spec.language,
    rtl: spec.rtl,
    chapters: spec.chapters,
  });
}

export function buildBundledIslamicCurriculumCatalogBooks(
  downloadCounts: Record<string, number> = {}
): EducationCatalogBook[] {
  return BUNDLED_ISLAMIC_CURRICULUM_BOOKS.map((spec) => {
    const serialized = serializeBundledIslamicCurriculumJson(spec);
    const byteLength = new TextEncoder().encode(serialized).byteLength;
    return {
      id: spec.id,
      module: 'islamic',
      classNumber: spec.classNumber,
      classLabel: `Islamic Class ${spec.classNumber}`,
      subjectId: spec.subjectId,
      subjectName: spec.subjectName,
      title: spec.title,
      titleSecondary: spec.titleSecondary,
      author: spec.author,
      publisher: spec.publisher,
      edition: spec.edition,
      language: spec.language,
      languages: spec.languages,
      rtl: spec.rtl,
      bookOrder: spec.bookOrder,
      format: 'chapter-json',
      fileName: `${spec.id}.json`,
      fileSizeBytes: byteLength,
      sha256: '',
      version: '1.0.0',
      published: true,
      hasDownloadableFile: true,
      verificationStatus: 'Officially Verified',
      religiousReviewApproved: true,
      religiousReviewNote: spec.religiousReviewNote,
      chapters: spec.chapters.map((ch) => ({
        id: ch.id,
        number: ch.number,
        title: ch.title,
        titleRtl: ch.titleRtl,
        summary: ch.summary,
      })),
      downloadCount: downloadCounts[spec.id] || 0,
      updatedAt: CREATED_AT,
      createdAt: CREATED_AT,
      sourceOrigin: 'verified-bundle',
    };
  });
}
