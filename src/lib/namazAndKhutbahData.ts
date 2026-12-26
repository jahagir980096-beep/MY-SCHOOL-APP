/**
 * Complete Offline Namaz & Jummah Khutbah Guide (Trilingual: Nepali · Urdu · English)
 * Every Arabic recitation includes exact Nepali Devanagari transliteration (नेपाली उच्चारण)
 * so learners who cannot read Arabic script can recite accurately.
 */

export interface PrayerRakaatInfo {
  id: string;
  nameNe: string;
  nameUr: string;
  nameEn: string;
  timeNe: string;
  timeEn: string;
  sunnatBefore: string;
  farz: string;
  sunnatAfter: string;
  nafl: string;
  witr?: string;
  totalRakaat: number;
  summaryNe: string;
  summaryUr: string;
  summaryEn: string;
}

export interface NamazRecitationStep {
  id: string;
  stepNumber: number;
  postureNe: string;
  postureUr: string;
  postureEn: string;
  repeatNe: string;
  repeatEn: string;
  arabic: string;
  nepaliPronunciation: string;
  meaningNe: string;
  meaningUr: string;
  meaningEn: string;
}

export interface SpecialNamazGuide {
  id: 'witr' | 'janaza' | 'taraweeh' | 'jummah';
  titleNe: string;
  titleUr: string;
  titleEn: string;
  rakaatBadge: string;
  introNe: string;
  introUr: string;
  introEn: string;
  steps: NamazRecitationStep[];
}

export const FIVE_DAILY_PRAYERS: PrayerRakaatInfo[] = [
  {
    id: 'fajr',
    nameNe: 'फजर (Fajr)',
    nameUr: 'فجر (Fajr)',
    nameEn: 'Fajr (Dawn)',
    timeNe: 'बिहान मिर्मिरे उज्यालोदेखि सूर्योदयअघि',
    timeEn: 'From dawn until before sunrise',
    sunnatBefore: '२ सुन्नत (मुअक्कदा)',
    farz: '२ फर्ज',
    sunnatAfter: '—',
    nafl: '—',
    totalRakaat: 4,
    summaryNe: 'जम्मा ४ रिकात: पहिले २ सुन्नत, अनि २ फर्ज।',
    summaryUr: 'کل ۴ رکعتیں: ۲ سنت مؤکدہ، ۲ فرض۔',
    summaryEn: 'Total 4 Rakaat: 2 Sunnah Muakkadah, then 2 Fard.',
  },
  {
    id: 'zuhr',
    nameNe: 'जुहर (Zuhr)',
    nameUr: 'ظہر (Zuhr)',
    nameEn: 'Zuhr (Noon)',
    timeNe: 'मध्याह्न घाम ढलेपछिदेखि अस्रको समयअघि',
    timeEn: 'After midday zenith until Asr',
    sunnatBefore: '४ सुन्नत (मुअक्कदा)',
    farz: '४ फर्ज',
    sunnatAfter: '२ सुन्नत (मुअक्कदा)',
    nafl: '२ नफिल',
    totalRakaat: 12,
    summaryNe: 'जम्मा १२ रिकात: ४ सुन्नत + ४ फर्ज + २ सुन्नत + २ नफिल।',
    summaryUr: 'کل ۱۲ رکعتیں: ۴ سنت + ۴ فرض + ۲ سنت + ۲ نفل۔',
    summaryEn: 'Total 12 Rakaat: 4 Sunnah + 4 Fard + 2 Sunnah + 2 Nafl.',
  },
  {
    id: 'asr',
    nameNe: 'अस्र (Asr)',
    nameUr: 'عصر (Asr)',
    nameEn: 'Asr (Afternoon)',
    timeNe: 'दिउँसो छाया दोब्बर भएपछि सूर्यास्तअघि',
    timeEn: 'Mid-afternoon until before sunset',
    sunnatBefore: '४ सुन्नत (गैर मुअक्कदा)',
    farz: '४ फर्ज',
    sunnatAfter: '—',
    nafl: '—',
    totalRakaat: 8,
    summaryNe: 'जम्मा ८ रिकात: ४ सुन्नत (गैर मुअक्कदा) + ४ फर्ज।',
    summaryUr: 'کل ۸ رکعتیں: ۴ سنت غیر مؤکدہ + ۴ فرض۔',
    summaryEn: 'Total 8 Rakaat: 4 Sunnah (optional) + 4 Fard.',
  },
  {
    id: 'maghrib',
    nameNe: 'मगरिब (Maghrib)',
    nameUr: 'مغرب (Maghrib)',
    nameEn: 'Maghrib (Sunset)',
    timeNe: 'सूर्यास्त भएलगत्तै रातो उज्यालो हराउनुअघि',
    timeEn: 'Immediately after sunset until dusk',
    sunnatBefore: '—',
    farz: '३ फर्ज',
    sunnatAfter: '२ सुन्नत (मुअक्कदा)',
    nafl: '२ नफिल',
    totalRakaat: 7,
    summaryNe: 'जम्मा ७ रिकात: ३ फर्ज + २ सुन्नत + २ नफिल।',
    summaryUr: 'کل ۷ رکعتیں: ۳ فرض + ۲ سنت + ۲ نفل۔',
    summaryEn: 'Total 7 Rakaat: 3 Fard + 2 Sunnah + 2 Nafl.',
  },
  {
    id: 'isha',
    nameNe: 'इशा (Isha)',
    nameUr: 'عشاء (Isha)',
    nameEn: 'Isha (Night)',
    timeNe: 'रातो उज्यालो हराएपछि बिहान फजरअघि',
    timeEn: 'From nightfall until before Fajr',
    sunnatBefore: '४ सुन्नत (गैर मुअक्कदा)',
    farz: '४ फर्ज',
    sunnatAfter: '२ सुन्नत (मुअक्कदा)',
    nafl: '२ नफिल + २ नफिल (वितरपछि)',
    witr: '३ वितर (वाजिब)',
    totalRakaat: 17,
    summaryNe: 'जम्मा १७ रिकात: ४ सुन्नत + ४ फर्ज + २ सुन्नत + २ नफिल + ३ वितर + २ नफिल।',
    summaryUr: 'کل ۱۷ رکعتیں: ۴ سنت + ۴ فرض + ۲ سنت + ۲ نفل + ۳ وتر + ۲ نفل۔',
    summaryEn: 'Total 17 Rakaat: 4 Sunnah + 4 Fard + 2 Sunnah + 2 Nafl + 3 Witr + 2 Nafl.',
  },
];

export const NAMAZ_STEP_BY_STEP: NamazRecitationStep[] = [
  {
    id: 'step_takbeer',
    stepNumber: 1,
    postureNe: 'तकबीर-ए-तहरीमा (नियतपछि कानसम्म हात उठाउँदै)',
    postureUr: 'تکبیرِ تحریمہ (نیت کے بعد ہاتھ اٹھاتے ہوئے)',
    postureEn: 'Takbeer-e-Tahrima (Raising hands after Niyyah)',
    repeatNe: '१ पटक',
    repeatEn: '1 time',
    arabic: 'اللَّهُ أَكْبَرُ',
    nepaliPronunciation: 'अल्लाहु अकबर',
    meaningNe: 'अल्लाह सबैभन्दा महान हुनुहुन्छ।',
    meaningUr: 'اللہ سب سے بڑا ہے۔',
    meaningEn: 'Allah is the Greatest.',
  },
  {
    id: 'step_sana',
    stepNumber: 2,
    postureNe: 'सना (कयाममा हात बाँधेर — पहिलो रिकातमा मात्र)',
    postureUr: 'ثناء (قیام میں ہاتھ باندھ کر — صرف پہلی رکعت میں)',
    postureEn: 'Sana (Standing in Qiyam — 1st Rakaat only)',
    repeatNe: '१ पटक',
    repeatEn: '1 time',
    arabic: 'سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ وَتَبَارَكَ اسْمُكَ وَتَعَالَى جَدُّكَ وَلَا إِلَهَ غَيْرُكَ',
    nepaliPronunciation: 'सुब्हानक अल्लाहुम्म व बिहम्दिका, व तबारकस्मुक, व तआला जद्दुक, व ला इलाह गैरुक।',
    meaningNe: 'हे अल्लाह! तपाईं पवित्र हुनुहुन्छ, तपाईंको प्रशंसा छ, तपाईंको नाम बरकतवाला छ, तपाईंको शान उच्च छ र तपाईंबाहेक कोही पूज्य छैन।',
    meaningUr: 'اے اللہ! تو پاک ہے اپنی تعریف کے ساتھ، تیرا نام برکت والا ہے، تیری شان بلند ہے اور تیرے سوا کوئی معبود نہیں۔',
    meaningEn: 'Glory be to You, O Allah, and praise be to You; blessed is Your name, exalted is Your majesty, and there is no god besides You.',
  },
  {
    id: 'step_fatiha',
    stepNumber: 3,
    postureNe: 'तअव्वुज, तस्मिया र सुरह अल-फातिहा (हरेक रिकातमा)',
    postureUr: 'تعوذ، تسمیہ اور سورہ الفاتحہ (ہر رکعت میں)',
    postureEn: 'Ta’awwuz, Tasmiyah & Surah Al-Fatihah (Every Rakaat)',
    repeatNe: 'हरेक रिकातमा १ पटक (अन्तिममा आमीन भन्नुहोस्)',
    repeatEn: 'Once in every Rakaat',
    arabic: 'أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ ۝ بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ۝ الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ ۝ الرَّحْمَٰنِ الرَّحِيمِ ۝ مَالِكِ يَوْمِ الدِّينِ ۝ إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ ۝ اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ ۝ صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ',
    nepaliPronunciation: 'अऊजु बिल्लाहि मिनश्शैतानिर्रजीम। बिस्मिल्लाहिर्रहमानिर्रहीम। अल-हम्दु लिल्लाहि रब्बिल आलमीन। अर्रहमानिर्रहीम। मालिकि यौमिद्दीन। इय्याक नअ्बुदु व इय्याक नस्तईन। इह्दिनस् सिरातल मुस्तकीम। सिरातल्लजीन अनअम्त अलैहिम गैरील मगजूबि अलैहिम वलद्दाल्लीन। (आमीन)',
    meaningNe: 'म धिक्कारिएको शैतानबाट अल्लाहको शरण माग्छु। परम कृपालु र अत्यन्त दयालु अल्लाहको नाममा। सम्पूर्ण प्रशंसा अल्लाहकै लागि हो जो सारा संसारका पालनकर्ता हुनुहुन्छ। परम कृपालु, अत्यन्त दयालु। न्यायको दिनका मालिक। हामी तपाईंको मात्र इबादत गर्छौँ र तपाईंसँगै मद्दत माग्छौँ। हामीलाई सोझो बाटो देखाउनुहोस्—ती मानिसहरूको बाटो जसलाई तपाईंले इनाम दिनुभयो, क्रोधमा परेका र भड्केकाहरूको होइन। (आमीन)',
    meaningUr: 'میں اللہ کی پناہ مانگتا ہوں شیطان مردود سے۔ شروع اللہ کے نام سے جو بڑا مہربان نہایت رحم والا ہے۔ تمام تعریفیں اللہ کے لیے ہیں جو تمام جہانوں کا رب ہے، بڑا مہربان نہایت رحم والا، بدلے کے دن کا مالک۔ ہم تیری ہی عبادت کرتے ہیں اور تجھی سے مدد مانگتے ہیں۔ ہمیں سیدھا راستہ دکھا، ان لوگوں کا راستہ جن پر تو نے انعام کیا، نہ ان کا جن پر غضب ہوا اور نہ گمراہوں کا۔ (آمین)',
    meaningEn: 'I seek refuge in Allah from the accursed Satan. In the name of Allah, the Most Gracious, the Most Merciful. All praise is for Allah, Lord of all worlds, the Most Gracious, the Most Merciful, Master of the Day of Judgment. You alone we worship, and You alone we ask for help. Guide us to the straight path — the path of those upon whom You have bestowed favor, not of those who have evoked anger or of those who are astray. (Ameen)',
  },
  {
    id: 'step_ruku',
    stepNumber: 4,
    postureNe: 'रुकु (घुँडामा हात राखेर निहुरिँदै)',
    postureUr: 'رکوع (گھٹنوں پر ہاتھ رکھ کر جھکتے ہوئے)',
    postureEn: 'Ruku (Bowing with hands on knees)',
    repeatNe: 'कम्तीमा ३, ५ वा ७ पटक',
    repeatEn: '3, 5, or 7 times',
    arabic: 'سُبْحَانَ رَبِّيَ الْعَظِيمِ',
    nepaliPronunciation: 'सुब्हान रब्बियल अजीम',
    meaningNe: 'मेरा महान पालनकर्ता (अल्लाह) पवित्र हुनुहुन्छ।',
    meaningUr: 'پاک ہے میرا رب جو بڑی عظمت والا ہے۔',
    meaningEn: 'Glory be to my Lord, the Most Great.',
  },
  {
    id: 'step_qauma',
    stepNumber: 5,
    postureNe: 'कौमा (रुकुबाट सिधा उठ्दै गर्दा)',
    postureUr: 'قومہ (رکوع سے سیدھا کھڑا ہوتے ہوئے)',
    postureEn: 'Qauma (Standing straight after Ruku)',
    repeatNe: '१ पटक',
    repeatEn: '1 time',
    arabic: 'سَمِعَ اللَّهُ لِمَنْ حَمِدَهُ ۝ رَبَّنَا وَلَكَ الْحَمْدُ',
    nepaliPronunciation: 'समिअल्लाहु लिमन हमिदह। रब्बना व लकल हम्द।',
    meaningNe: 'अल्लाहले उसको प्रशंसा सुन्नुहुन्छ जसले उहाँको तारीफ गर्छ। हे हाम्रा पालनकर्ता! सबै प्रशंसा तपाईंको लागि हो।',
    meaningUr: 'اللہ نے اس کی سن لی جس نے اس کی تعریف کی۔ اے ہمارے رب! تمام تعریفیں تیرے ہی لیے ہیں۔',
    meaningEn: 'Allah hears the one who praises Him. Our Lord, to You belongs all praise.',
  },
  {
    id: 'step_sajda',
    stepNumber: 6,
    postureNe: 'सजदा (निधार, नाक, दुई हत्केला, घुँडा र पैताला जमिनमा राखेर)',
    postureUr: 'سجدہ (پیشانی، ناک، ہاتھ، گھٹنے اور پاؤں زمین پر رکھ کر)',
    postureEn: 'Sajda (Prostration — forehead, nose, palms, knees & toes down)',
    repeatNe: 'कम्तीमा ३, ५ वा ७ पटक (हरेक रिकातमा २ सजदा)',
    repeatEn: '3, 5, or 7 times (2 Sajdas per Rakaat)',
    arabic: 'سُبْحَانَ رَبِّيَ الْأَعْلَى',
    nepaliPronunciation: 'सुब्हान रब्बियल आला',
    meaningNe: 'मेरा सर्वोच्च (सबैभन्दा उच्च) पालनकर्ता अल्लाह पवित्र हुनुहुन्छ।',
    meaningUr: 'پاک ہے میرا رب جو سب سے بلند ہے۔',
    meaningEn: 'Glory be to my Lord, the Most High.',
  },
  {
    id: 'step_jalsa',
    stepNumber: 7,
    postureNe: 'जल्सा (दुई सजदाको बीचमा शान्त भएर बस्दा)',
    postureUr: 'جلسہ (دو سجدوں کے درمیان بیٹھ کر)',
    postureEn: 'Jalsa (Sitting briefly between the two Sajdas)',
    repeatNe: '१ पटक',
    repeatEn: '1 time',
    arabic: 'رَبِّ اغْفِرْ لِي وَارْحَمْنِي',
    nepaliPronunciation: 'रब्बिग्फिर ली वर-हम्नी (वा शान्त भएर १ क्षण बस्नु)',
    meaningNe: 'हे मेरा रब! मलाई माफ गर्नुहोस् र ममाथि दया गर्नुहोस्।',
    meaningUr: 'اے میرے رب! مجھے بخش دے اور مجھ پر رحم فرما۔',
    meaningEn: 'My Lord, forgive me and have mercy upon me.',
  },
  {
    id: 'step_tashahhud',
    stepNumber: 8,
    postureNe: 'अत्तहियात / तशह्हुद (दोस्रो र अन्तिम रिकातमा बसेर)',
    postureUr: 'تشہد / التحیات (دوسری اور آخری رکعت کے قعدہ میں)',
    postureEn: 'Tashahhud / Attahiyyat (Sitting in 2nd & final Rakaat)',
    repeatNe: '१ पटक',
    repeatEn: '1 time',
    arabic: 'التَّحِيَّاتُ لِلَّهِ وَالصَّلَوَاتُ وَالطَّيِّبَاتُ السَّلَامُ عَلَيْكَ أَيُّهَا النَّبِيُّ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ السَّلَامُ عَلَيْنَا وَعَلَى عِبَادِ اللَّهِ الصَّالِحِينَ أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ',
    nepaliPronunciation: 'अत्तहिय्यातु लिल्लाहि वस् सलवातु वत्तय्यिबातु। अस्सलामु अलैक अय्युहन्नबिय्यु व रह्मतुल्लाहि व बरकातुहु। अस्सलामु अलैना व अला इबादिल्लाहिस् सालिहीन। अश्हदु अल्ला इलाह इल्लल्लाहु व अश्हदु अन्न मुहम्मदन अब्दुहु व रसूलुहु।',
    meaningNe: 'सबै आदर, नमाज र पवित्र कुराहरू अल्लाहकै लागि हुन्। हे नबी! तपाईंमाथि सलाम, अल्लाहको रहमत र बरकत होस्। हामीमाथि र अल्लाहका नेक बन्दाहरूमाथि सलाम होस्। म साक्षी दिन्छु कि अल्लाहबाहेक कोही पूज्य छैन र मुहम्मद (स.अ.) उहाँका बन्दा र रसूल हुनुहुन्छ।',
    meaningUr: 'تمام قولی، بدنی اور مالی عبادتیں اللہ کے لیے ہیں۔ اے نبی! آپ پر سلام اور اللہ کی رحمت و برکتیں ہوں۔ ہم پر اور اللہ کے نیک بندوں پر سلام ہو۔ میں گواہی دیتا ہوں کہ اللہ کے سوا کوئی معبود نہیں اور محمد ﷺ اس کے بندے اور رسول ہیں۔',
    meaningEn: 'All greetings, prayers, and good deeds belong to Allah. Peace be upon you, O Prophet, and the mercy and blessings of Allah. Peace be upon us and upon the righteous servants of Allah. I bear witness that there is no god but Allah and Muhammad is His servant and messenger.',
  },
  {
    id: 'step_durood',
    stepNumber: 9,
    postureNe: 'दुरूद-ए-इब्राहिम (अन्तिम बैठकमा)',
    postureUr: 'درودِ ابراہیم (آخری قعدہ میں)',
    postureEn: 'Durood-e-Ibrahim (Final sitting)',
    repeatNe: '१ पटक',
    repeatEn: '1 time',
    arabic: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَجِيدٌ ۝ اللَّهُمَّ بَارِكْ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ كَمَا بَارَكْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَجِيدٌ',
    nepaliPronunciation: 'अल्लाहुम्म सल्लि अला मुहम्मदिन व अला आलि मुहम्मदिन कमा सल्लैत अला इब्राहीम व अला आलि इब्राहीम इन्नक हमीदुम मजीद। अल्लाहुम्म बारिक अला मुहम्मदिन व अला आलि मुहम्मदिन कमा बारक्त अला इब्राहीम व अला आलि इब्राहीम इन्नक हमीदुम मजीद।',
    meaningNe: 'हे अल्लाह! हजरत मुहम्मद (स.अ.) र उहाँको परिवारमाथि रहमत पठाउनुहोस् जसरी तपाईंले इब्राहीम (अ.स.) र उहाँको परिवारमाथि रहमत पठाउनुभयो; निश्चय नै तपाईं प्रशंसा र महानताका योग्य हुनुहुन्छ। हे अल्लाह! मुहम्मद (स.अ.) र उहाँको परिवारमाथि बरकत पठाउनुहोस् जसरी तपाईंले इब्राहीम (अ.स.) र उहाँको परिवारमाथि बरकत पठाउनुभयो; निश्चय नै तपाईं प्रशंसा र महानताका योग्य हुनुहुन्छ।',
    meaningUr: 'اے اللہ! محمد ﷺ اور ان کی آل پر رحمت نازل فرما جیسے تو نے ابراہیمؑ اور ان کی آل پر رحمت نازل فرمائی، بیشک تو تعریف کے لائق اور بزرگی والا ہے۔ اے اللہ! محمد ﷺ اور ان کی آل پر برکت نازل فرما جیسے تو نے ابراہیمؑ اور ان کی آل پر برکت نازل فرمائی، بیشک تو تعریف کے لائق اور بزرگی والا ہے۔',
    meaningEn: 'O Allah, send mercy upon Muhammad and upon the family of Muhammad, as You sent mercy upon Ibrahim and upon the family of Ibrahim; indeed, You are Praiseworthy and Glorious. O Allah, bless Muhammad and the family of Muhammad, as You blessed Ibrahim and the family of Ibrahim; indeed, You are Praiseworthy and Glorious.',
  },
  {
    id: 'step_salam',
    stepNumber: 10,
    postureNe: 'दुआ मसुरा र सलाम (दायाँ र बायाँ फर्केर)',
    postureUr: 'دعا ماثورہ اور سلام (دائیں اور بائیں طرف)',
    postureEn: 'Dua Masurah & Salam (Right then Left)',
    repeatNe: 'दायाँ १ पटक, बायाँ १ पटक',
    repeatEn: 'Once Right, Once Left',
    arabic: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ ۝ السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ',
    nepaliPronunciation: 'रब्बना आतिना फिद्दुनिया हसनतन व फिल आखिरति हसनतन व किना अजाबन्नार। — अस्सलामु अलैकुम व रह्मतुल्लाह (पहिले दायाँ, अनि बायाँ)।',
    meaningNe: 'हे हाम्रा रब! हामीलाई दुनियाँ र आखिरत दुवैमा भलाइ दिनुहोस् र नर्कको आगोबाट बचाउनुहोस्। — तपाईंमाथि शान्ति र अल्लाहको रहमत होस्।',
    meaningUr: 'اے ہمارے رب! ہمیں دنیا اور آخرت میں بھلائی عطا فرما اور ہمیں دوزخ کے عذاب سے بچا۔ — تم پر سلامتی اور اللہ کی رحمت ہو۔',
    meaningEn: 'Our Lord, grant us good in this world and in the Hereafter, and protect us from the fire. Peace and mercy of Allah be upon you.',
  },
];

export const SPECIAL_NAMAZ_GUIDES: SpecialNamazGuide[] = [
  {
    id: 'witr',
    titleNe: 'वितरको नमाज (Witr Namaz)',
    titleUr: 'وتر کی نماز (نمازِ وتر)',
    titleEn: 'Witr Prayer (3 Rakaat Wajib)',
    rakaatBadge: '३ रिकात (इशामा)',
    introNe: 'इशाको नमाजको अन्तिममा ३ रिकात वितर पढिन्छ। तेस्रो रिकातमा सुरह फातिहा र अर्को सुरह पढेपछि हात कानसम्म उठाएर "अल्लाहु अकबर" भन्दै दुआ-ए-कुनूत पढिन्छ।',
    introUr: 'عشاء میں ۳ رکعت وتر واجب پڑھی جاتی ہیں۔ تیسری رکعت میں سورہ کے بعد تکبیر کہہ کر دعاِ قنوت پڑھی جاتی ہے۔',
    introEn: 'Prayed as 3 Rakaat Wajib at the end of Isha. In the 3rd Rakaat after reciting Surah Fatiha and a Surah, raise hands saying Allahu Akbar and recite Dua Qunoot.',
    steps: [
      {
        id: 'witr_qunoot',
        stepNumber: 1,
        postureNe: 'दुआ-ए-कुनूत (तेस्रो रिकातमा रुकु जानुअघि)',
        postureUr: 'دعاِ قنوت (تیسری رکعت میں رکوع سے پہلے)',
        postureEn: 'Dua Qunoot (3rd Rakaat before Ruku)',
        repeatNe: '१ पटक',
        repeatEn: '1 time',
        arabic: 'اللَّهُمَّ إِنَّا نَسْتَعِينُكَ وَنَسْتَغْفِرُكَ وَنُؤْمِنُ بِكَ وَنَتَوَكَّلُ عَلَيْكَ وَنُثْنِي عَلَيْكَ الْخَيْرَ وَنَشْكُرُكَ وَلَا نَكْفُرُكَ وَنَخْلَعُ وَنَتْرُكُ مَنْ يَفْجُرُكَ ۝ اللَّهُمَّ إِيَّاكَ نَعْبُدُ وَلَكَ نُصَلِّي وَنَسْجُدُ وَإِلَيْكَ نَسْعَى وَنَحْفِدُ وَنَرْجُو رَحْمَتَكَ وَنَخْشَى عَذَابَكَ إِنَّ عَذَابَكَ بِالْكُفَّارِ مُلْحِقٌ',
        nepaliPronunciation: 'अल्लाहुम्म इन्ना नस्तईनुक, व नस्तग्फिरुक, व नुअ्मिनु बिक, व नतवक्कलु अलैक, व नुस्नी अलैकल खैर, व नश्कुरुक व ला नक्फुरुक, व नख्लउ व नत्रुकु मैय्याफ्जुरुक। अल्लाहुम्म इय्याक नअ्बुदु, व लका नुसल्ली व नस्जुदु, व इलैक नस्आ व नहफिदु, व नर्जु रहमतक, व नख्शा अजाबक, इन्न अजाबक बिल कुफ्फारि मुल्हिक।',
        meaningNe: 'हे अल्लाह! हामी तपाईंसँग मद्दत र क्षमा माग्छौँ, तपाईंमाथि ईमान राख्छौँ र भरोसा गर्छौँ। तपाईंको राम्रो प्रशंसा गर्छौँ, कृतज्ञता व्यक्त गर्छौँ र अकृतज्ञ बन्दैनौँ। तपाईंको अवज्ञा गर्नेलाई त्यागिदिन्छौँ। हे अल्लाह! हामी तपाईंको मात्र इबादत, नमाज र सजदा गर्छौँ, तपाईंतर्फ नै दौडन्छौँ र समर्पित हुन्छौँ; तपाईंको रहमतको आशा राख्छौँ र तपाईंको अजाबबाट डराउँछौँ। निश्चय नै तपाईंको अजाब काफिरहरूलाई पुग्नेछ।',
        meaningUr: 'اے اللہ! ہم تجھ سے مدد اور بخشش مانگتے ہیں، تجھ پر ایمان اور بھروسہ کرتے ہیں، تیری بہترین تعریف اور شکر کرتے ہیں اور تیری ناشکری نہیں کرتے، اور جو تیری نافرمانی کرے اسے چھوڑ دیتے ہیں۔ اے اللہ! ہم تیری ہی عبادت کرتے ہیں، تیرے ہی لیے نماز اور سجدہ کرتے ہیں، تیری ہی طرف دوڑتے اور جھپٹتے ہیں، تیری رحمت کے امیدوار ہیں اور تیرے عذاب سے ڈرتے ہیں؛ بیشک تیرا عذاب کافروں کو پہنچنے والا ہے۔',
        meaningEn: 'O Allah, we seek Your help and forgiveness, believe and trust in You, praise You with all good, thank You and are not ungrateful, and disown those who disobey You. O Allah, You alone we worship, to You we pray and prostrate, toward You we hasten and serve; we hope for Your mercy and fear Your punishment. Indeed, Your punishment will overtake the disbelievers.',
      },
    ],
  },
  {
    id: 'janaza',
    titleNe: 'जनाजाको नमाज (Namaz-e-Janaza)',
    titleUr: 'نمازِ جنازہ',
    titleEn: 'Funeral Prayer (Namaz-e-Janaza)',
    rakaatBadge: '४ तकबीर (रुकु/सजदा छैन)',
    introNe: 'जनाजाको नमाज उभिएरै ४ पटक "अल्लाहु अकबर" भन्दै पढिन्छ। यसमा रुकु र सजदा हुँदैन।',
    introUr: 'نمازِ جنازہ کھڑے ہو کر ۴ تکبیروں کے ساتھ پڑھی جاتی ہے۔ اس میں رکوع اور سجدہ نہیں ہوتا۔',
    introEn: 'Performed standing with 4 Takbeers (Allahu Akbar). There is no Ruku or Sajda in Namaz-e-Janaza.',
    steps: [
      {
        id: 'jan_t1',
        stepNumber: 1,
        postureNe: 'पहिलो तकबीर पछि — सना (अतिरिक्त वाक्यसहित)',
        postureUr: 'پہلی تکبیر کے بعد — ثناء',
        postureEn: 'After 1st Takbeer — Sana',
        repeatNe: '१ पटक',
        repeatEn: '1 time',
        arabic: 'سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ وَتَبَارَكَ اسْمُكَ وَتَعَالَى جَدُّكَ وَجَلَّ ثَنَاؤُكَ وَلَا إِلَهَ غَيْرُكَ',
        nepaliPronunciation: 'सुब्हानक अल्लाहुम्म व बिहम्दिका, व तबारकस्मुक, व तआला जद्दुक, व जल्ल सनाउक, व ला इलाह गैरुक।',
        meaningNe: 'हे अल्लाह! तपाईं पवित्र हुनुहुन्छ र तपाईंको प्रशंसा छ, तपाईंको नाम बरकतवाला छ, तपाईंको शान उच्च छ, तपाईंको स्तुति महान छ र तपाईंबाहेक कोही पूज्य छैन।',
        meaningUr: 'اے اللہ! تو پاک ہے اپنی تعریف کے ساتھ، تیرا نام برکت والا ہے، تیری شان بلند ہے، تیری ثنا عظیم ہے اور تیرے سوا کوئی معبود نہیں۔',
        meaningEn: 'Glory be to You, O Allah, and praise be to You; blessed is Your name, exalted is Your majesty, mighty is Your praise, and there is no god besides You.',
      },
      {
        id: 'jan_t2',
        stepNumber: 2,
        postureNe: 'दोस्रो तकबीर पछि — दुरूद-ए-इब्राहिम',
        postureUr: 'دوسری تکبیر کے بعد — درودِ ابراہیم',
        postureEn: 'After 2nd Takbeer — Durood-e-Ibrahim',
        repeatNe: '१ पटक',
        repeatEn: '1 time',
        arabic: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَجِيدٌ ۝ اللَّهُمَّ بَارِكْ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ كَمَا بَارَكْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَجِيدٌ',
        nepaliPronunciation: 'अल्लाहुम्म सल्लि अला मुहम्मदिन व अला आलि मुहम्मदिन कमा सल्लैत अला इब्राहीम व अला आलि इब्राहीम इन्नक हमीदुम मजीद। अल्लाहुम्म बारिक अला मुहम्मदिन व अला आलि मुहम्मदिन कमा बारक्त अला इब्राहीम व अला आलि इब्राहीम इन्नक हमीदुम मजीद।',
        meaningNe: 'हे अल्लाह! हजरत मुहम्मद (स.अ.) र उहाँको परिवारमाथि रहमत पठाउनुहोस् जसरी तपाईंले इब्राहीम (अ.स.) र उहाँको परिवारमाथि रहमत पठाउनुभयो; निश्चय नै तपाईं प्रशंसा र महानताका योग्य हुनुहुन्छ। हे अल्लाह! मुहम्मद (स.अ.) र उहाँको परिवारमाथि बरकत पठाउनुहोस् जसरी तपाईंले इब्राहीम (अ.स.) र उहाँको परिवारमाथि बरकत पठाउनुभयो; निश्चय नै तपाईं प्रशंसा र महानताका योग्य हुनुहुन्छ।',
        meaningUr: 'اے اللہ! محمد ﷺ اور ان کی آل پر رحمت نازل فرما جیسے تو نے ابراہیمؑ اور ان کی آل پر رحمت نازل فرمائی، بیشک تو تعریف کے لائق اور بزرگی والا ہے۔ اے اللہ! محمد ﷺ اور ان کی آل پر برکت نازل فرما جیسے تو نے ابراہیمؑ اور ان کی آل پر برکت نازل فرمائی، بیشک تو تعریف کے لائق اور بزرگی والا ہے۔',
        meaningEn: 'O Allah, send mercy upon Muhammad and upon the family of Muhammad, as You sent mercy upon Ibrahim and upon the family of Ibrahim; indeed, You are Praiseworthy and Glorious. O Allah, bless Muhammad and the family of Muhammad, as You blessed Ibrahim and the family of Ibrahim; indeed, You are Praiseworthy and Glorious.',
      },
      {
        id: 'jan_t3',
        stepNumber: 3,
        postureNe: 'तेस्रो तकबीर पछि — मय्यतको लागि दुआ (बालिग पुरुष/महिला)',
        postureUr: 'تیسری تکبیر کے بعد — میت کے لیے دعا (بالغ مرد/عورت)',
        postureEn: 'After 3rd Takbeer — Complete Dua for the Deceased (Adult)',
        repeatNe: '१ पटक (अनि चौथो तकबीर पछि दुवैतर्फ सलाम)',
        repeatEn: 'Once, then 4th Takbeer & Salam',
        arabic: 'اللَّهُمَّ اغْفِرْ لِحَيِّنَا وَمَيِّتِنَا وَشَاهِدِنَا وَغَائِبِنَا وَصَغِيرِنَا وَكَبِيرِنَا وَذَكَرِنَا وَأُنْثَانَا ۝ اللَّهُمَّ مَنْ أَحْيَيْتَهُ مِنَّا فَأَحْيِهِ عَلَى الْإِسْلَامِ وَمَنْ تَوَفَّيْتَهُ مِنَّا فَتَوَفَّهُ عَلَى الْإِيمَانِ',
        nepaliPronunciation: 'अल्लाहुम्मग्फिर लि-हय्यिना व मय्यितिना, व शाहिदिना व गाइबिना, व सगीरिना व कबीरिना, व जकरिना व उन्साना। अल्लाहुम्म मन अह्यैतहु मिन्ना फ-अह्यिहि अलल इस्लाम, व मन तवफ्फैतहु मिन्ना फ-तवफ्फहु अलल ईमान।',
        meaningNe: 'हे अल्लाह! हाम्रा जीवित र मृतक, उपस्थित र अनुपस्थित, साना र ठूला, पुरुष र महिला सबैलाई माफ गर्नुहोस्। हे अल्लाह! हामीमध्ये जसलाई तपाईं जीवित राख्नुहुन्छ उसलाई इस्लाममाथि जीवित राख्नुहोस् र जसलाई मृत्यु दिनुहुन्छ उसलाई ईमानमाथि मृत्यु दिनुहोस्। (चौथो तकबीर पछि दुवैतिर सलाम फर्काउनुहोस्।)',
        meaningUr: 'اے اللہ! ہمارے زندوں، مردوں، حاضر و غائب، چھوٹوں و بڑوں اور مرد و عورت سب کی مغفرت فرما۔ اے اللہ! ہم میں سے جسے تو زندہ رکھے اسے اسلام پر زندہ رکھ اور جسے تو وفات دے اسے ایمان پر وفات دے۔ (پھر چوتھی تکبیر کہہ کر دونوں طرف سلام پھیر دیں۔)',
        meaningEn: 'O Allah, forgive our living and our dead, those present and absent, our young and old, our males and females. O Allah, whomever among us You keep alive, keep him alive upon Islam, and whomever among us You cause to die, cause him to die upon Iman. (Then say 4th Takbeer and turn for Salam on both sides.)',
      },
    ],
  },
  {
    id: 'taraweeh',
    titleNe: 'तरावीको नमाज (Taraweeh)',
    titleUr: 'نمازِ تراویح',
    titleEn: 'Taraweeh Prayer (Ramadan)',
    rakaatBadge: '२० रिकात (२-२ गरी)',
    introNe: 'रमजान महिनामा इशाको फर्ज र सुन्नत पछि तथा वितरभन्दा अघि २–२ रिकात गरी २० रिकात तरावी पढिन्छ। हरेक ४ रिकात पछि तस्बीह-ए-तरावीह पढेर केही क्षण विश्राम गरिन्छ।',
    introUr: 'رمضان المبارک میں عشاء کے بعد ۲۰ رکعت تراویح ۲-۲ کر کے پڑھی جاتی ہیں۔ ہر ۴ رکعت کے بعد تسبیحِ تراویح پڑھی جاتی ہے۔',
    introEn: 'In Ramadan after Isha (before Witr), 20 Rakaat are prayed in pairs of 2. After every 4 Rakaat, Tasbeeh-e-Taraweeh is recited.',
    steps: [
      {
        id: 'tar_tasbeeh',
        stepNumber: 1,
        postureNe: 'तस्बीह-ए-तरावीह (हरेक ४ रिकात पछि)',
        postureUr: 'تسبیحِ تراویح (ہر ۴ رکعت کے بعد)',
        postureEn: 'Tasbeeh-e-Taraweeh (After every 4 Rakaat)',
        repeatNe: '१ पटक (हरेक ४ रिकातपछि)',
        repeatEn: 'Once after every 4 Rakaat',
        arabic: 'سُبْحَانَ ذِي الْمُلْكِ وَالْمَلَكُوتِ سُبْحَانَ ذِي الْعِزَّةِ وَالْعَظَمَةِ وَالْهَيْبَةِ وَالْقُدْرَةِ وَالْكِبْرِيَاءِ وَالْجَبَرُوتِ سُبْحَانَ الْمَلِكِ الْحَيِّ الَّذِي لَا يَنَامُ وَلَا يَمُوتُ سُبُّوحٌ قُدُّوسٌ رَبُّنَا وَرَبُّ الْمَلَائِكَةِ وَالرُّوحِ',
        nepaliPronunciation: 'सुब्हान जिल मुल्कि वल मलकूत। सुब्हान जिल इज्जति वल अजमति वल हैबति वल कुदरति वल किब्रियाइ वल जबरूत। सुब्हानल मलिकिल हय्यिल्लजी ला यनामु व ला यमूत। सुब्बूहून कुद्दूसुन रब्बुना व रब्बुल मलाइकति वर्रूह।',
        meaningNe: 'पवित्र हुनुहुन्छ त्यो अल्लाह जो सम्पूर्ण राज्य, मलकूत, इज्जत, महानता, हैबत र शक्तिका मालिक हुनुहुन्छ; जो सधैँ जीवित हुनुहुन्छ, कहिल्यै निदाउनुहुन्न र मर्नुहुन्न। परम पवित्र हुनुहुन्छ, जो हाम्रा र सम्पूर्ण फरिश्ता तथा रूहका पालनकर्ता हुनुहुन्छ।',
        meaningUr: 'پاک ہے بادشاہی اور ملکوت والا، عزت، عظمت، ہیبت، قدرت، کبریائی اور جبروت والا، وہ بادشاہ جو ہمیشہ زندہ ہے، نہ سوتا ہے نہ مرتا ہے؛ نہایت پاک اور مقدس ہے جو ہمارا اور فرشتوں اور روح کا رب ہے۔',
        meaningEn: 'Glory be to the Possessor of the Kingdom and Sovereignty, Honor, Majesty, Awe, Power, Greatness, and Might; the Ever-Living King who neither sleeps nor dies; All-Glorious and Most Holy, our Lord and the Lord of the angels and the Spirit.',
      },
    ],
  },
  {
    id: 'jummah',
    titleNe: 'जुमाको खुतबा (Jummah Khutbah)',
    titleUr: 'خطبہ جمعہ',
    titleEn: 'Friday Sermon (Jummah Khutbah)',
    rakaatBadge: '२ खुतबा + २ फर्ज',
    introNe: 'शुक्रबार (जुमा) को दिन २ फर्ज नमाजभन्दा पहिले इमामले मिम्बरमा दुई खुतबा पढ्नुहुन्छ। खुतबाको समयमा चुपचाप ध्यान दिएर सुन्नुपर्छ।',
    introUr: 'جمعہ کی ۲ فرض نماز سے پہلے امام دو خطبے پڑھتے ہیں۔ خطبہ خاموشی اور توجہ سے سننا ضروری ہے۔',
    introEn: 'On Fridays before the 2 Fard prayer, the Imam delivers two Khutbahs from the minbar. Listeners remain silent and attentive.',
    steps: [
      {
        id: 'khutbah_1',
        stepNumber: 1,
        postureNe: 'पहिलो खुतबाको सुरुवात (खुटबा-ए-ऊला)',
        postureUr: 'پہلے خطبے کا آغاز',
        postureEn: 'Opening of 1st Khutbah',
        repeatNe: 'इमामले पढ्ने',
        repeatEn: 'Delivered by Imam',
        arabic: 'إِنَّ الْحَمْدَ لِلَّهِ نَحْمَدُهُ وَنَسْتَعِينُهُ وَنَسْتَغْفِرُهُ وَنَعُوذُ بِاللَّهِ مِنْ شُرُورِ أَنْفُسِنَا وَمِنْ سَيِّئَاتِ أَعْمَالِنَا',
        nepaliPronunciation: 'इन्नल हम्द लिल्लाहि, नह्मदुहु व नस्तईनुहु व नस्तग्फिरुहु, व नऊजु बिल्लाहि मिन शुरूरि अन्फुसिना व मिन सय्यिआति अअ्मालिना।',
        meaningNe: 'निश्चय नै सबै प्रशंसा अल्लाहकै लागि हो। हामी उहाँकै तारीफ गर्छौँ, मद्दत र क्षमा माग्छौँ र आफ्नो मन तथा नराम्रा कर्मका खराबीबाट अल्लाहको शरण लिन्छौँ।',
        meaningUr: 'بیشک تمام تعریفیں اللہ کے لیے ہیں، ہم اسی کی تعریف کرتے ہیں، مدد اور بخشش مانگتے ہیں اور اپنے نفس کی برائیوں اور برے اعمال کی خرابیوں سے اللہ کی پناہ مانگتے ہیں۔',
        meaningEn: 'Indeed, all praise is for Allah. We praise Him, seek His help and forgiveness, and seek refuge in Allah from the evils of our souls and bad deeds.',
      },
      {
        id: 'khutbah_2',
        stepNumber: 2,
        postureNe: 'दोस्रो खुतबाको मुख्य भाग (खुटबा-ए-सानिया)',
        postureUr: 'دوسرے خطبے کا اہم حصہ',
        postureEn: 'Main Supplication of 2nd Khutbah',
        repeatNe: 'जल्सा (छोटो बसाइ) पछि',
        repeatEn: 'After brief sitting',
        arabic: 'إِنَّ اللَّهَ يَأْمُرُ بِالْعَدْلِ وَالْإِحْسَانِ وَإِيتَاءِ ذِي الْقُرْبَى وَيَنْهَى عَنِ الْفَحْشَاءِ وَالْمُنْكَرِ وَالْبَغْيِ يَعِظُكُمْ لَعَلَّكُمْ تَذَكَّرُونَ',
        nepaliPronunciation: 'इन्नल्लाहा यअ्मुरु बिल-अद्लि वल-इहसानि व ईताइ जिल कुर्बा, व यन्हा अनिल फह्शाइ वल-मुन्करि वल-बग्यि, यइजु-कुम लअल्लकुम तजक्करून।',
        meaningNe: 'निश्चय नै अल्लाहले न्याय, भलाइ र नातेदारलाई सहयोग गर्ने आदेश दिनुहुन्छ र अश्लीलता, नराम्रो काम तथा अन्यायबाट रोक्नुहुन्छ; उहाँ तिमीहरूलाई नसीहत दिनुहुन्छ ताकि तिमीहरू सम्झना राख। (सुरह अन-नहल १६:९०)',
        meaningUr: 'بیشک اللہ انصاف، احسان اور رشتہ داروں کو دینے کا حکم دیتا ہے اور بے حیائی، برائی اور زیادتی سے منع کرتا ہے، وہ تمہیں نصیحت کرتا ہے تاکہ تم نصیحت حاصل کرو۔ (سورہ النحل ۱۶:۹۰)',
        meaningEn: 'Indeed, Allah commands justice, kindness, and giving to relatives, and forbids indecency, evil, and oppression; He instructs you that perhaps you will be reminded. (Surah An-Nahl 16:90)',
      },
    ],
  },
];
