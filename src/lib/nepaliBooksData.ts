export interface BuiltinNepaliPage {
  pageNumber: number;
  headingNe: string;
  headingEn: string;
  textNe: string;
  textEn: string;
}

export interface BuiltinNepaliBook {
  id: string;
  titleNe: string;
  titleEn: string;
  subjectNe: string;
  classLevel: string;
  accent: 'blue' | 'emerald' | 'amber';
  pages: BuiltinNepaliPage[];
}

export const BUILTIN_NEPALI_BOOKS: BuiltinNepaliBook[] = [
  {
    id: 'builtin_ne_reader',
    titleNe: 'मेरो नेपाली किताब',
    titleEn: 'Nepali Textbook & Grammar',
    subjectNe: 'नेपाली',
    classLevel: 'कक्षा ६',
    accent: 'blue',
    pages: [
      {
        pageNumber: 1,
        headingNe: 'पाठ १: मेरो सुन्दर देश नेपाल',
        headingEn: 'Lesson 1: My Beautiful Country Nepal',
        textNe: `नेपाल एसिया महादेशमा अवस्थित एक सुन्दर हिमाली देश हो। नेपाललाई भौगोलिक रूपमा तीन भागमा बाँडिएको छ — हिमाली प्रदेश, पहाडी प्रदेश र तराई प्रदेश।

नेपालमा विश्वको सबैभन्दा अग्लो शिखर सगरमाथा (८,८४८.८६ मिटर) अवस्थित छ। शान्तिका अग्रदूत गौतम बुद्धको जन्मस्थल लुम्बिनी पनि नेपालमै पर्छ।

मुख्य तथ्यहरू:
• राजधानी: काठमाडौँ
• राष्ट्रिय फूल: लालीगुराँस
• राष्ट्रिय पन्छी: डाँफे
• राष्ट्रिय जनावर: गाई`,
        textEn: `Nepal is a beautiful Himalayan country located in Asia. Geographically, Nepal is divided into three regions — Mountain (Himal), Hilly (Pahad), and Terai plains.

The world’s highest mountain peak, Mount Everest (Sagarmatha — 8,848.86 meters), lies in Nepal. Lumbini, the birthplace of Gautam Buddha, is also in Nepal.

Key Facts:
• Capital: Kathmandu
• National Flower: Rhododendron (Lali Gurans)
• National Bird: Himalayan Monal (Danphe)
• National Animal: Cow`,
      },
      {
        pageNumber: 2,
        headingNe: 'पाठ २: नेपाली वर्णमाला र व्याकरण',
        headingEn: 'Lesson 2: Nepali Alphabet & Grammar',
        textNe: `नेपाली भाषा देवनागरी लिपिमा लेखिन्छ। यसमा स्वर वर्ण र व्यञ्जन वर्ण हुन्छन्।

१. स्वर वर्ण (Vowels): अ, आ, इ, ई, उ, ऊ, ऋ, ए, ऐ, ओ, औ, अं, अः
२. व्यञ्जन वर्ण (Consonants): क, ख, ग, घ, ङ · च, छ, ज, झ, ञ · ट, ठ, ड, ढ, ण · त, थ, द, ध, न · प, फ, ब, भ, म · य, र, ल, व, श, ष, स, ह, क्ष, त्र, ज्ञ

शब्दका मुख्य भेदहरू:
• नाम (Noun): व्यक्ति, वस्तु वा स्थानको नाम (जस्तै: काठमाडौँ, किताब, राम)
• सर्वनाम (Pronoun): नामको सट्टा प्रयोग हुने शब्द (जस्तै: म, तिमी, ऊ, हामी)
• क्रिया (Verb): काम बुझाउने शब्द (जस्तै: पढ्नु, लेख्नु, जानु)`,
        textEn: `The Nepali language is written in the Devanagari script. It consists of Vowels (Swar) and Consonants (Byanjan).

1. Vowels: अ, आ, इ, ई, उ, ऊ, ऋ, ए, ऐ, ओ, औ
2. Main Parts of Speech:
• Noun (नाम): Name of a person, place, or thing (e.g., Kathmandu, book, Ram)
• Pronoun (सर्वनाम): Replaces a noun (e.g., I, you, he, we)
• Verb (क्रिया): Action word (e.g., read, write, go)`,
      },
      {
        pageNumber: 3,
        headingNe: 'पाठ ३: असल विद्यार्थीको बानी',
        headingEn: 'Lesson 3: Good Habits of a Student',
        textNe: `असल विद्यार्थी सधैँ बिहान चाँडै उठ्छन् र समयको पालना गर्छन्। उनीहरू हरेक दिन नियमित पढाइ गर्छन् र गृहकार्य समयमा पूरा गर्छन्।

असल विद्यार्थीका ५ गुणहरू:
१. आमाबुबा र शिक्षकको सम्मान गर्नु।
२. सत्य बोल्नु र अरूलाई सहयोग गर्नु।
३. सफासुग्घर रहनु र स्वास्थ्यको ख्याल गर्नु।
४. नबुझेको प्रश्न डराउन नपरी सोध्नु।
५. समय खेर नफाली नियमित अभ्यास गर्नु।`,
        textEn: `A good student always wakes up early and values time. They study regularly every day and complete homework on time.

5 Qualities of a Good Student:
1. Respect parents and teachers.
2. Speak the truth and help others.
3. Stay clean and take care of health.
4. Ask questions confidently whenever something is unclear.
5. Practice every day without wasting time.`,
      },
    ],
  },
  {
    id: 'builtin_ne_math',
    titleNe: 'नेपाली गणित (Math)',
    titleEn: 'Nepali Mathematics — Fractions, Area & Algebra',
    subjectNe: 'नेपाली गणित',
    classLevel: 'कक्षा ६',
    accent: 'emerald',
    pages: [
      {
        pageNumber: 1,
        headingNe: 'पाठ १: भिन्न र दशमलव (Fractions & Decimals)',
        headingEn: 'Chapter 1: Fractions & Decimals',
        textNe: `कुनै पूर्ण वस्तुलाई बराबर भागमा बाँड्दा त्यसको एक वा बढी भागलाई भिन्न (Fraction) भनिन्छ।
भिन्न = अंश (Numerator) / हर (Denominator)

उदाहरण १ (भिन्नको जोड):
१/४ + २/४ = (१ + २)/४ = ३/४

उदाहरण २ (असमान हर भएको जोड):
१/३ + १/४
• ल.स. (LCM) = १२
• (४ + ३)/१२ = ७/१२

भिन्नलाई दशमलवमा बदल्ने:
• १/२ = ०.५
• १/४ = ०.२५
• ३/४ = ०.७५`,
        textEn: `When a whole is divided into equal parts, one or more parts form a Fraction.
Fraction = Numerator / Denominator

Example 1 (Like Denominators):
1/4 + 2/4 = 3/4

Example 2 (Unlike Denominators):
1/3 + 1/4 -> LCM = 12 -> (4 + 3)/12 = 7/12

Fractions to Decimals:
• 1/2 = 0.5
• 1/4 = 0.25
• 3/4 = 0.75`,
      },
      {
        pageNumber: 2,
        headingNe: 'पाठ २: परिमिति र क्षेत्रफल (Perimeter & Area)',
        headingEn: 'Chapter 2: Perimeter & Area',
        textNe: `कुनै बन्द आकृतिको बाहिरी घेराको कुल लम्बाइलाई परिमिति (Perimeter) भनिन्छ। भित्री सतहको नापलाई क्षेत्रफल (Area) भनिन्छ।

महत्त्वपूर्ण सूत्रहरू:
१. आयत (Rectangle):
   • परिमिति = २ × (लम्बाइ + चौडाइ)
   • क्षेत्रफल = लम्बाइ × चौडाइ

२. वर्ग (Square):
   • परिमिति = ४ × भुजा
   • क्षेत्रफल = भुजा × भुजा

उदाहरण: १२ मिटर लामो र ८ मिटर चौडा बगैँचाको क्षेत्रफल कति हुन्छ?
उत्तर: क्षेत्रफल = १२ × ८ = ९६ वर्ग मिटर।`,
        textEn: `Perimeter is the total boundary length around a closed shape. Area is the surface covered inside it.

Key Formulas:
1. Rectangle:
   • Perimeter = 2 × (Length + Breadth)
   • Area = Length × Breadth

2. Square:
   • Perimeter = 4 × Side
   • Area = Side × Side

Example: Find the area of a garden 12m long and 8m wide.
Answer: Area = 12 × 8 = 96 square meters.`,
      },
      {
        pageNumber: 3,
        headingNe: 'पाठ ३: प्रतिशत र नाफा-नोक्सान (Percentage & Profit)',
        headingEn: 'Chapter 3: Percentage, Profit & Loss',
        textNe: `सयमा कति भाग भन्ने बुझाउन प्रतिशत (%) प्रयोग गरिन्छ।

सूत्रहरू:
• प्रतिशत = (प्राप्त भाग / कुल भाग) × १००%
• नाफा (Profit) = बिक्री मूल्य (SP) − क्रय मूल्य (CP)
• नोक्सान (Loss) = क्रय मूल्य (CP) − बिक्री मूल्य (SP)
• नाफा प्रतिशत = (नाफा / क्रय मूल्य) × १००%

उदाहरण: एउटा किताब रु. २०० मा किनेर रु. २४० मा बेचियो। कति प्रतिशत नाफा भयो?
समाधान:
• नाफा = २४० − २०० = रु. ४०
• नाफा % = (४० / २००) × १०० = २०%`,
        textEn: `Percentage (%) means parts per hundred.

Formulas:
• Percentage = (Part / Whole) × 100%
• Profit = Selling Price (SP) − Cost Price (CP)
• Loss = Cost Price (CP) − Selling Price (SP)
• Profit % = (Profit / CP) × 100%

Example: A book bought for Rs. 200 is sold for Rs. 240. Find Profit %.
Solution: Profit = 240 − 200 = Rs. 40 -> Profit % = (40 / 200) × 100 = 20%.`,
      },
      {
        pageNumber: 4,
        headingNe: 'पाठ ४: सरल समीकरण र बीजगणित (Simple Equations)',
        headingEn: 'Chapter 4: Simple Algebra Equations',
        textNe: `अज्ञात सङ्ख्या देखाउन x, y जस्ता अक्षर प्रयोग गरिन्छ। यसलाई चल (Variable) भनिन्छ।

उदाहरण १: x + ७ = १५ हल गर्नुहोस्।
• x = १५ − ७
• x = ८

उदाहरण २: ३x = २४ हल गर्नुहोस्।
• x = २४ / ३
• x = ८

उदाहरण ३: २x + ५ = १९ हल गर्नुहोस्।
• २x = १९ − ५ = १४
• x = १४ / २ = ७`,
        textEn: `Letters like x and y represent unknown numbers called variables.

Example 1: Solve x + 7 = 15
• x = 15 − 7 = 8

Example 2: Solve 3x = 24
• x = 24 / 3 = 8

Example 3: Solve 2x + 5 = 19
• 2x = 19 − 5 = 14 -> x = 7`,
      },
    ],
  },
  {
    id: 'builtin_ne_science',
    titleNe: 'नेपाली विज्ञान (Science)',
    titleEn: 'Nepali Science & Environment',
    subjectNe: 'नेपाली विज्ञान',
    classLevel: 'कक्षा ६',
    accent: 'amber',
    pages: [
      {
        pageNumber: 1,
        headingNe: 'पाठ १: प्रकाश संश्लेषण (Photosynthesis)',
        headingEn: 'Chapter 1: Photosynthesis in Plants',
        textNe: `हरिया बिरुवाहरूले सूर्यको प्रकाश, पानी र कार्बनडाइअक्साइड प्रयोग गरी पातमा आफ्नै खाना बनाउने प्रक्रियालाई प्रकाश संश्लेषण भनिन्छ।

पातमा हरितकण (Chlorophyll) हुन्छ जसले सूर्यको प्रकाश सोस्छ। जराबाट पानी पातसम्म पुग्छ र पातका स-साना प्वाल (Stomata) बाट हावा भित्र-बाहिर जान्छ।

समीकरण:
कार्बनडाइअक्साइड + पानी + सूर्यको प्रकाश → ग्लुकोज (खाना) + अक्सिजन`,
        textEn: `Photosynthesis is the process by which green plants make their own food in their leaves using sunlight, water, and carbon dioxide.

Chlorophyll traps sunlight, roots carry water upward, and stomata exchange gases.

Equation: Carbon Dioxide + Water + Sunlight -> Glucose (Food) + Oxygen`,
      },
      {
        pageNumber: 2,
        headingNe: 'पाठ २: सन्तुलित आहार र पोषण',
        headingEn: 'Chapter 2: Balanced Diet & Nutrients',
        textNe: `हाम्रो शरीरलाई स्वस्थ र बलियो राख्न पाँच मुख्य पोषक तत्त्व चाहिन्छ:
१. कार्बोहाइड्रेट: शक्ति दिन्छ (भात, रोटी, आलु)।
२. प्रोटिन: शरीरको वृद्धि गर्छ (दाल, दूध, अण्डा, गेडागुडी)।
३. चिल्लो पदार्थ (Fat): तातो र ऊर्जा दिन्छ (घिउ, तेल, बदाम)।
४. भिटामिन: रोगबाट बचाउँछ (फलफूल, हरियो सागसब्जी)।
५. खनिज (Minerals): हड्डी र रगत बलियो बनाउँछ (क्याल्सियम, फलाम, आयोडिन)।`,
        textEn: `Our body needs five main nutrients to stay healthy and strong:
1. Carbohydrates: Give energy (rice, bread, potato).
2. Proteins: Build and repair the body (lentils, milk, eggs).
3. Fats: Give warmth and stored energy (ghee, oil, nuts).
4. Vitamins: Protect from diseases (fruits, leafy greens).
5. Minerals: Strengthen bones and blood (calcium, iron, iodine).`,
      },
    ],
  },
];
