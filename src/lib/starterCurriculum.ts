import type { Assignment, Book, Chapter, Subject, TextChunk } from '../types';
import { dbGetAll, dbPut, dbPutMany, generateId } from './localDb';
import { buildOfflinePdfBuffer } from './pdfGenerator';
import { savePdfLocally } from './offlineStorage';
import { extractKeywords, splitPageIntoChunks } from './rag';

interface StarterChapterSeed {
  title: string;
  summary: string;
  pages: Array<{
    heading: string;
    body: string;
  }>;
}

interface StarterBookSeed {
  id: string;
  subjectMatch: string;
  title: string;
  author: string;
  coverColor: string;
  chapters: StarterChapterSeed[];
}

const STARTER_BOOKS: StarterBookSeed[] = [
  {
    id: 'book_starter_science',
    subjectMatch: 'Science',
    title: 'Integrated Science & Environment',
    author: 'School Curriculum Board (Offline Edition)',
    coverColor: 'emerald',
    chapters: [
      {
        title: 'Chapter 1: Photosynthesis & Plant Nutrition',
        summary: 'How green plants prepare food using sunlight, chlorophyll, water, and carbon dioxide.',
        pages: [
          {
            heading: 'Chapter 1: Photosynthesis & Plant Nutrition',
            body: `Green plants are called autotrophs because they manufacture their own food inside their leaves. The process by which green plants convert sunlight, water, and carbon dioxide into glucose and oxygen is called photosynthesis.

Photosynthesis takes place mainly in the leaves, which are known as the food factories of the plant. Leaves contain a green pigment called chlorophyll inside tiny structures called chloroplasts. Chlorophyll traps solar energy from sunlight.

Key Equation of Photosynthesis:
Carbon Dioxide + Water + Sunlight (with Chlorophyll) -> Glucose (Food) + Oxygen

* Roots absorb water and minerals from the soil and carry them to the leaves through xylem vessels.
* Tiny pores on the underside of leaves called stomata take in carbon dioxide from the air and release oxygen.
* Excess glucose made by plants is stored in the form of starch in leaves, roots, stems, and fruits.`,
          },
          {
            heading: '1.2 Conditions Necessary for Photosynthesis',
            body: `Four essential factors are required for photosynthesis to occur: sunlight, chlorophyll, carbon dioxide, and water. If any one of these four factors is missing, green plants cannot prepare starch.

Testing a Leaf for Starch (Iodine Test):
1. Boil a green leaf in water for two minutes to soften it and stop chemical reactions.
2. Place the leaf in a test tube with alcohol and heat it gently in a water bath to remove green chlorophyll.
3. Wash the decolorized leaf in warm water and add two drops of iodine solution.
4. The leaf turns blue-black, proving that starch is present in the leaf.

Why Photosynthesis Matters for All Life:
* It provides food directly for herbivores and indirectly for carnivores and humans.
* It releases oxygen gas, which all living organisms need for respiration.
* It maintains the natural balance between oxygen and carbon dioxide in Earth's atmosphere.`,
          },
        ],
      },
      {
        title: 'Chapter 2: Components of Food & Balanced Diet',
        summary: 'Nutrients including carbohydrates, proteins, fats, vitamins, minerals, and balanced nutrition.',
        pages: [
          {
            heading: 'Chapter 2: Components of Food & Balanced Diet',
            body: `Food contains chemical substances called nutrients that help our body grow, repair worn-out tissues, fight diseases, and produce energy for daily activities.

The five major nutrients in our food are:
1. Carbohydrates: Main energy-giving foods. Sources include rice, wheat, maize, potatoes, and sugar.
2. Fats: Concentrated energy-giving foods that also keep the body warm. Sources include ghee, butter, nuts, and cooking oils.
3. Proteins: Body-building foods required for growth and muscle repair. Sources include lentils (dal), beans, eggs, milk, fish, and meat.
4. Vitamins: Protective foods that guard our body against diseases. Vitamin A keeps eyes healthy, Vitamin C boosts immunity, and Vitamin D strengthens bones.
5. Minerals: Essential elements like calcium for strong bones and teeth, iron for healthy red blood cells, and iodine for proper thyroid function.

In addition to these five nutrients, our body needs dietary fibre (roughage) to help digestion and plenty of clean drinking water.`,
          },
          {
            heading: '2.2 Balanced Diet & Deficiency Diseases',
            body: `A balanced diet is a meal plan that contains all essential nutrients, roughage, and water in the right proportions needed for a person's age and activity level.

When a person lacks a specific nutrient for a long period of time, they may develop a deficiency disease:
* Vitamin A deficiency causes night blindness (poor vision in dim light).
* Vitamin B1 deficiency causes beriberi (weak muscles and low energy).
* Vitamin C deficiency causes scurvy (bleeding gums and slow-healing wounds).
* Vitamin D deficiency causes rickets (soft and bent bones in children).
* Iron deficiency causes anaemia (fatigue and pale skin due to low haemoglobin).
* Iodine deficiency causes goitre (swelling of the thyroid gland in the neck).

Healthy Habit: Eating seasonal fruits, green leafy vegetables, whole grains, pulses, and clean water every day prevents deficiency diseases.`,
          },
        ],
      },
      {
        title: 'Chapter 3: Our Solar System & Planet Earth',
        summary: 'The Sun, eight planets, rotation, revolution, day and night, and seasons.',
        pages: [
          {
            heading: 'Chapter 3: Our Solar System & Planet Earth',
            body: `The Solar System consists of the Sun at the centre and eight planets, their moons, dwarf planets, asteroids, and comets that revolve around it due to gravity.

The Sun is a medium-sized star made mostly of hot hydrogen and helium gases. It is the primary source of heat and light energy for all planets in the Solar System.

The Eight Planets in Order from the Sun:
1. Mercury - smallest planet and closest to the Sun.
2. Venus - hottest planet due to thick carbon dioxide clouds; called the Morning and Evening Star.
3. Earth - the third planet, known as the Blue Planet because 71 percent of its surface is covered with liquid water and it supports life.
4. Mars - called the Red Planet because of iron oxide dust on its surface.
5. Jupiter - the largest planet in the Solar System, famous for its Great Red Spot.
6. Saturn - famous for its bright icy rings.
7. Uranus - an ice giant that rotates on its side.
8. Neptune - the farthest planet, known for freezing supersonic winds.`,
          },
          {
            heading: '3.2 Rotation and Revolution of the Earth',
            body: `The Earth performs two important motions at the same time: rotation and revolution.

Rotation is the spinning of the Earth on its imaginary tilted axis from west to east.
* Earth takes about 24 hours (one day) to complete one full rotation.
* Rotation causes day and night. The side facing the Sun experiences daytime, while the opposite side experiences nighttime.

Revolution is the movement of the Earth around the Sun in a fixed oval path called an orbit.
* Earth takes 365 days and 6 hours (one year) to complete one revolution.
* Every four years, the extra 6 hours add up to 24 hours (1 full day), creating a Leap Year with 366 days (February has 29 days).
* The combination of Earth's revolution and its 23.5-degree axial tilt causes the four seasons: spring, summer, autumn, and winter.`,
          },
        ],
      },
    ],
  },
  {
    id: 'book_starter_math',
    subjectMatch: 'Mathematics',
    title: 'Core School Mathematics',
    author: 'School Curriculum Board (Offline Edition)',
    coverColor: 'indigo',
    chapters: [
      {
        title: 'Chapter 1: Fractions & Decimals',
        summary: 'Proper, improper, mixed fractions, addition, subtraction, and decimal conversion.',
        pages: [
          {
            heading: 'Chapter 1: Fractions & Decimals',
            body: `A fraction represents a part of a whole or a part of a collection. Every fraction has two numbers separated by a horizontal bar: the top number is called the numerator, and the bottom number is called the denominator.

Types of Fractions:
* Proper Fraction: The numerator is smaller than the denominator. Examples: 1/2, 3/4, 5/8.
* Improper Fraction: The numerator is greater than or equal to the denominator. Examples: 7/4, 9/5, 6/6.
* Mixed Number: A whole number combined with a proper fraction. Example: 1 3/4 equals 7/4.
* Equivalent Fractions: Fractions with different numerators and denominators that represent the same value, such as 1/2 = 2/4 = 4/8.

Adding Fractions with Like Denominators:
Keep the denominator the same and add the numerators.
Example: 2/7 + 3/7 = (2 + 3)/7 = 5/7.

Adding Fractions with Unlike Denominators:
First find the Least Common Multiple (LCM) of the denominators, convert both fractions to equivalent fractions, and then add the numerators.
Example: 1/3 + 1/4 = 4/12 + 3/12 = 7/12.`,
          },
          {
            heading: '1.2 Understanding Decimals',
            body: `A decimal is another way to write a fraction whose denominator is 10, 100, 1000, or any power of ten. The dot separating the whole number part from the fractional part is called the decimal point.

Place Values After the Decimal Point:
* First digit to the right: Tenths (1/10 = 0.1)
* Second digit to the right: Hundredths (1/100 = 0.01)
* Third digit to the right: Thousandths (1/1000 = 0.001)

Converting Fractions to Decimals:
Divide the numerator by the denominator.
* 1/2 = 0.5
* 1/4 = 0.25
* 3/4 = 0.75
* 3/10 = 0.3

Worked Word Problem:
Sita bought 2.5 kg of apples and 1.75 kg of oranges. What is the total weight of fruits?
Solution: Line up the decimal points: 2.50 + 1.75 = 4.25 kg.`,
          },
        ],
      },
      {
        title: 'Chapter 2: Basic Geometry — Angles & Triangles',
        summary: 'Types of angles, triangles by sides and angles, perimeter, and area formulas.',
        pages: [
          {
            heading: 'Chapter 2: Basic Geometry — Angles & Triangles',
            body: `An angle is formed when two rays start from the same endpoint, called the vertex. Angles are measured in degrees using a protractor.

Types of Angles:
* Acute Angle: Measures greater than 0 degrees and less than 90 degrees (example: 45 degrees).
* Right Angle: Measures exactly 90 degrees, like the corner of a notebook.
* Obtuse Angle: Measures greater than 90 degrees and less than 180 degrees (example: 120 degrees).
* Straight Angle: Measures exactly 180 degrees, forming a straight line.
* Complete Angle: Measures exactly 360 degrees (one full turn).

Angle Sum Property of a Triangle:
A triangle is a closed polygon with three sides and three angles. The sum of all three interior angles of any triangle is always equal to 180 degrees.
Example: If two angles of a triangle are 60 degrees and 70 degrees, the third angle is 180 - (60 + 70) = 50 degrees.`,
          },
          {
            heading: '2.2 Perimeter and Area Formulas',
            body: `Perimeter is the total length of the outer boundary of a closed flat figure. Area is the total amount of surface enclosed inside a flat figure, measured in square units (cm^2, m^2).

Essential Formulas for Exams:
1. Perimeter of a Rectangle = 2 x (Length + Breadth)
2. Area of a Rectangle = Length x Breadth
3. Perimeter of a Square = 4 x Side
4. Area of a Square = Side x Side
5. Perimeter of a Triangle = Side A + Side B + Side C
6. Area of a Triangle = (1/2) x Base x Height

Solved Example:
A rectangular school garden is 12 meters long and 8 meters wide.
* Perimeter = 2 x (12 + 8) = 2 x 20 = 40 meters.
* Area = 12 x 8 = 96 square meters.`,
          },
        ],
      },
      {
        title: 'Chapter 3: Introduction to Algebra',
        summary: 'Variables, constants, algebraic expressions, and solving simple linear equations.',
        pages: [
          {
            heading: 'Chapter 3: Introduction to Algebra',
            body: `Algebra uses letters like x, y, and n to represent unknown numbers. A letter whose value can change is called a variable, while a fixed number like 5 or 12 is called a constant.

Writing Algebraic Expressions:
* "Five more than a number x" is written as: x + 5
* "Three times a number y" is written as: 3y
* "A number n decreased by 7" is written as: n - 7

Solving Simple Linear Equations:
An equation has an equals sign (=) showing that the left side and right side have the same value. To solve an equation, perform the inverse operation on both sides:
Example 1: Solve x + 8 = 15. Subtract 8 from both sides: x = 15 - 8 = 7.
Example 2: Solve 4y = 28. Divide both sides by 4: y = 28 / 4 = 7.
Example 3: Solve 2x - 3 = 11. Add 3 to get 2x = 14, then divide by 2 to get x = 7.`,
          },
        ],
      },
    ],
  },
  {
    id: 'book_starter_english',
    subjectMatch: 'English',
    title: 'English Reader & Grammar',
    author: 'School Curriculum Board (Offline Edition)',
    coverColor: 'blue',
    chapters: [
      {
        title: 'Chapter 1: Parts of Speech & Sentence Structure',
        summary: 'Nouns, pronouns, verbs, adjectives, adverbs, prepositions, and sentence types.',
        pages: [
          {
            heading: 'Chapter 1: Parts of Speech & Sentence Structure',
            body: `Every English sentence is built from words that perform specific jobs. These word categories are known as the eight Parts of Speech.

1. Noun: Names a person, place, animal, thing, or idea (e.g., teacher, Kathmandu, library, honesty).
2. Pronoun: Replaces a noun to avoid repetition (e.g., he, she, it, they, we).
3. Verb: Expresses an action or state of being (e.g., read, write, calculate, is, become).
4. Adjective: Describes or qualifies a noun or pronoun (e.g., bright star, tall mountain, brave student).
5. Adverb: Modifies a verb, adjective, or another adverb, often telling how, when, or where (e.g., quickly, neatly, yesterday).
6. Preposition: Shows the relationship between a noun and another word (e.g., on the desk, under the tree, before noon).
7. Conjunction: Joins words or clauses together (e.g., and, but, because, although).
8. Interjection: Expresses sudden emotion (e.g., Hurray!, Oh!, Bravo!).

Every complete sentence has a Subject (who or what the sentence is about) and a Predicate (what is said about the subject).`,
          },
          {
            heading: '1.2 Tenses: Past, Present, and Future',
            body: `Tense shows the time of an action. Mastering the three main tenses helps you write clear essays and stories.

* Present Simple Tense: Used for daily habits and universal truths. Example: "The Earth revolves around the Sun." "Maya studies mathematics every evening."
* Past Simple Tense: Used for completed actions in the past. Example: "Yesterday, our class visited the science museum."
* Future Simple Tense: Used for actions that will happen later, using 'will' or 'shall'. Example: "Tomorrow, we will conduct an experiment on magnets."

Continuous Tenses show an ongoing action using a form of 'be' + verb-ing:
* Present Continuous: "Rohan is reading his digital science textbook."
* Past Continuous: "The students were solving geometry problems when the bell rang."`,
          },
        ],
      },
      {
        title: 'Chapter 2: Reading Comprehension — The Mountain Library',
        summary: 'Story reading comprehension, vocabulary building, and moral lessons.',
        pages: [
          {
            heading: 'Chapter 2: The Mountain Library',
            body: `High in a peaceful Himalayan valley stood a small school surrounded by pine trees and terraced fields. Every morning, students walked along winding stone paths carrying heavy bags filled with thick textbooks. On rainy monsoon days, pages often got wet and torn.

One spring morning, Headmistress Asha introduced a quiet wooden room filled with solar-powered offline study computers. Each computer held all the school textbooks, chapter notes, and practice quizzes without needing any internet tower.

"Knowledge should never stop when the clouds cover the valley," Headmistress Asha smiled. Twelve-year-old Kiran opened his science chapter on plants and used the built-in voice reader to practice difficult English pronunciations. Soon, students who once felt shy about reading aloud began leading class discussions with confidence.

Key Vocabulary:
* Terraced: Shaped into flat steps on a hillside for farming.
* Monsoon: The seasonal heavy rain wind in South Asia.
* Confidence: A strong belief in one's own ability to succeed.

Moral of the Story: Smart tools combined with daily curiosity make learning joyful and accessible everywhere.`,
          },
        ],
      },
    ],
  },
  {
    id: 'book_starter_social',
    subjectMatch: 'Social Studies',
    title: 'Our Society, Geography & Civics',
    author: 'School Curriculum Board (Offline Edition)',
    coverColor: 'amber',
    chapters: [
      {
        title: 'Chapter 1: Geography of Nepal & South Asia',
        summary: 'Three geographical regions (Mountain, Hill, Terai), major rivers, and climate.',
        pages: [
          {
            heading: 'Chapter 1: Geography of Nepal & South Asia',
            body: `Nepal is a landlocked Himalayan nation located in South Asia between India to the south, east, and west, and China (Tibet) to the north. Despite its compact area, it has extraordinary geographical and cultural diversity.

The Three Geographical Regions:
1. The Himalayan (Mountain) Region: Lies in the northern belt above 3,000 meters. It is home to Mount Everest (Sagarmatha, 8,848.86 m), the highest peak on Earth. The climate is cold, and people practice yak herding, mountaineering, and tourism.
2. The Hilly (Pahad) Region: Lies in the middle belt with green valleys like Kathmandu and Pokhara. It enjoys a pleasant temperate climate suitable for fruits, tea, maize, and terrace farming.
3. The Terai (Plains) Region: Lies in the fertile southern lowlands. Known as the "Granary of Nepal," its warm tropical climate and alluvial soil produce large harvests of rice, wheat, sugarcane, and vegetables.

Major River Systems:
Nepal's three largest perennial snow-fed river systems are the Koshi in the east, the Gandaki in the centre, and the Karnali in the west.`,
          },
        ],
      },
      {
        title: 'Chapter 2: Civic Duties, Community & Democracy',
        summary: 'Fundamental rights, duties of responsible citizens, and democratic values.',
        pages: [
          {
            heading: 'Chapter 2: Civic Duties, Community & Democracy',
            body: `A community is a group of people living together in the same neighbourhood or village who share resources, culture, and mutual cooperation. Every good citizen enjoys fundamental rights and also fulfills important civic duties.

Important Civic Duties of Students and Citizens:
* Respect teachers, parents, elders, and classmates of every background and language.
* Keep public spaces, classrooms, roads, and rivers clean and free of plastic waste.
* Protect public property such as schools, parks, libraries, and water taps.
* Follow traffic rules and help younger children and senior citizens cross roads safely.
* Conserve water, electricity, and trees for future generations.

What is Democracy?
Democracy is a system of government "of the people, by the people, and for the people," where citizens elect their representatives through free and fair voting and everyone is equal before the law.`,
          },
        ],
      },
    ],
  },
  {
    id: 'book_starter_nepali',
    subjectMatch: 'Nepali',
    title: 'मेरो नेपाली पाठ्यपुस्तक (Nepali Sahitya & Vyakaran)',
    author: 'पाठ्यक्रम विकास संस्करण (Offline)',
    coverColor: 'rose',
    chapters: [
      {
        title: 'पाठ १: हाम्रो सुन्दर हिमाल र प्रकृति',
        summary: 'नेपालको प्राकृतिक सौन्दर्य, हिमाल, नदीनाला र वातावरण संरक्षणको महत्त्व।',
        pages: [
          {
            heading: 'पाठ १: हाम्रो सुन्दर हिमाल र प्रकृति',
            body: `हाम्रो देश नेपाल प्राकृतिक सौन्दर्यले भरिपूर्ण देश हो। उत्तरतिर सेता टल्किने अग्ला हिमालहरू छन् भने बीचमा हरिया पहाड र दक्षिणतिर अन्न उत्पादन हुने समथर तराई छ। संसारको सबैभन्दा अग्लो शिखर सगरमाथा नेपालमै पर्दछ।

कोशी, गण्डकी र कर्णाली जस्ता ठूला नदीहरू हिमालबाट बगेर तराईका खेतबारी सिँचाइ गर्दछन्। वनजङ्गलले हामीलाई स्वच्छ हावा, शुद्ध पानी र जडीबुटी दिन्छन्। त्यसैले रूख रोप्नु र वातावरण सफा राख्नु प्रत्येक विद्यार्थीको कर्तव्य हो।

मुख्य शब्दार्थ (Key Vocabulary):
* सौन्दर्य — सुन्दरता, राम्राइ (Beauty)
* शिखर — पहाड वा हिमालको सबैभन्दा अग्लो टुप्पो (Peak)
3. अभ्यास प्रश्न र उत्तर (Practice Q&A):
प्रश्न: नेपालको सबैभन्दा अग्लो शिखर कुन हो?
उत्तर: संसारको सबैभन्दा अग्लो शिखर सगरमाथा (Mount Everest) नेपालमै पर्दछ।
प्रश्न: वनजङ्गलले हामीलाई के के दिन्छन्?
उत्तर: वनजङ्गलले हामीलाई स्वच्छ हावा, शुद्ध पानी र जडीबुटी दिन्छन्।`,
          },
        ],
      },
      {
        title: 'पाठ २: नेपाली व्याकरण — नाम, सर्वनाम र क्रिया',
        summary: 'शब्दवर्गको परिचय, परिभाषा र सरल उदाहरणहरू।',
        pages: [
          {
            heading: 'पाठ २: नेपाली व्याकरण — नाम, सर्वनाम र क्रिया',
            body: `वाक्यमा प्रयोग हुने शब्दहरूलाई तिनको कामअनुसार विभिन्न वर्गमा विभाजन गरिन्छ। नेपाली व्याकरणका तीन प्रमुख शब्दवर्ग यस प्रकार छन्:

१. नाम (Noun): कुनै व्यक्ति, वस्तु, स्थान, प्राणी वा भावको नाम बुझाउने शब्दलाई नाम भनिन्छ। उदाहरण: आरव, किताब, पोखरा, हिमाल, मित्रता।
२. सर्वनाम (Pronoun): नामको सट्टामा प्रयोग हुने शब्दलाई सर्वनाम भनिन्छ। उदाहरण: म, तिमी, ऊ, हामी, उनीहरू, यो, त्यो।
३. क्रिया (Verb): कुनै काम गर्नु वा हुनु बुझाउने शब्दलाई क्रिया भनिन्छ। उदाहरण: पढ्छ, लेख्छ, दौडिन्छ, खेल्छ, छ।

अभ्यास वाक्य:
"आरव विद्यालय जान्छ र ऊ ध्यान दिएर किताब पढ्छ।"
यहाँ 'आरव', 'विद्यालय', 'किताब' नाम हुन्; 'ऊ' सर्वनाम हो; र 'जान्छ', 'पढ्छ' क्रिया हुन्।

प्रश्न: नाम भन्नाले के बुझिन्छ?
उत्तर: कुनै व्यक्ति, वस्तु, स्थान, प्राणी वा भावको नाम बुझाउने शब्दलाई नाम भनिन्छ।
प्रश्न: सर्वनाम के हो?
उत्तर: नामको सट्टामा प्रयोग हुने शब्दलाई सर्वनाम भनिन्छ, जस्तै म, तिमी, ऊ, हामी।`,
          },
        ],
      },
    ],
  },
  {
    id: 'book_starter_bilingual',
    subjectMatch: 'English',
    title: 'English ↔ नेपाली Speaking & Translation Guide',
    author: 'Bilingual School Edition (Ready Pack)',
    coverColor: 'blue',
    chapters: [
      {
        title: 'Chapter 1: Everyday English ↔ Nepali Sentences',
        summary: 'Essential school, greeting, and daily spoken sentences in both English and Nepali.',
        pages: [
          {
            heading: 'Page 1: Daily School Greetings (English ↔ नेपाली)',
            body: `Learning both English and Nepali together helps students read textbooks, speak clearly, and write better exam answers.

Common English to Nepali Translations:
* Good morning, Teacher. = शुभ प्रभात, गुरु / शिक्षक। (Shubha Prabhat, Shikshak.)
* How are you today? = आज तपाईंलाई कस्तो छ? (Aaja tapailai kasto chha?)
* I am fine, thank you. = म सन्चै छु, धन्यवाद। (Ma sanchai chhu, dhanyabad.)
* May I ask a question? = के म एउटा प्रश्न सोध्न सक्छु? (Ke ma euta prashna sodhna sakchhu?)
* Please explain this chapter again. = कृपया यो पाठ फेरि बुझाइदिनुहोस्। (Kripaya yo paath pheri bujhaidinuhos.)
* I completed my homework. = मैले मेरो गृहकार्य पूरा गरें। (Maile mero grihakarya pura garen.)

Q: How do you say "Thank you" in Nepali?
Ans: "Thank you" in Nepali is "धन्यवाद" (Dhanyabad).
Q: How do you say "I am a student" in Nepali?
Ans: "I am a student" in Nepali is "म विद्यार्थी हुँ" (Ma bidyarthi hu).`,
          },
          {
            heading: 'Page 2: Science & Math Vocabulary (English ↔ नेपाली)',
            body: `Important textbook words in both English and Nepali for quick exam revision:

* Photosynthesis = प्रकाश संश्लेषण (Prakash Sanshleshan)
* Environment = वातावरण (Batawaran)
* Solar System = सौर्यमण्डल (Sauryamandal)
* Gravity = गुरुत्वाकर्षण (Gurutwakarshan)
* Balanced Diet = सन्तुलित आहार (Santulit Aahar)
* Fraction = भिन्न (Bhinna)
* Decimal = दशमलव (Dashamalav)
* Triangle = त्रिभुज (Tribhuj)
* Area = क्षेत्रफल (Kshetraphal)
* Perimeter = परिमिति (Parimiti)

Q: What is Photosynthesis called in Nepali?
Ans: Photosynthesis is called प्रकाश संश्लेषण (Prakash Sanshleshan) in Nepali.
Q: What is Balanced Diet called in Nepali?
Ans: Balanced Diet is called सन्तुलित आहार (Santulit Aahar) in Nepali.`,
          },
          {
            heading: 'Page 3: Reading & Listening Practice (EN ↔ नेपाली)',
            body: `Short Bilingual Reading Passage:
English: Nepal is a beautiful country of high mountains, green hills, and fertile plains. Mount Everest (Sagarmatha) is the highest peak in the world. Students should respect teachers, protect nature, and study every day.

नेपाली (Nepali): नेपाल अग्ला हिमाल, हरिया पहाड र उर्वर तराई भएको सुन्दर देश हो। सगरमाथा संसारको सबैभन्दा अग्लो शिखर हो। विद्यार्थीहरूले शिक्षकको सम्मान गर्नुपर्छ, प्रकृतिको संरक्षण गर्नुपर्छ र हरेक दिन अध्ययन गर्नुपर्छ।

Q: What is the highest peak in the world?
Ans: Mount Everest (Sagarmatha / सगरमाथा) is the highest peak in the world.
प्रश्न: विद्यार्थीहरूले के-के गर्नुपर्छ?
उत्तर: विद्यार्थीहरूले शिक्षकको सम्मान गर्नुपर्छ, प्रकृतिको संरक्षण गर्नुपर्छ र हरेक दिन अध्ययन गर्नुपर्छ।`,
          },
        ],
      },
    ],
  },
];

export async function createDigitalTextBookOffline(params: {
  title: string;
  subjectId: string;
  subjectName: string;
  classLevel: string;
  academicYear: string;
  author?: string;
  coverColor?: string;
  ownerId: string;
  chaptersInput: Array<{ title: string; content: string }>;
}): Promise<{ book: Book; chapters: Chapter[]; chunks: TextChunk[] }> {
  const {
    title,
    subjectId,
    subjectName,
    classLevel,
    academicYear,
    author,
    coverColor,
    ownerId,
    chaptersInput,
  } = params;

  const bookId = generateId('book');
  const now = Date.now();
  const pdfPages: Array<{ header: string; heading: string; body: string }> = [];
  const chapters: Chapter[] = [];
  const chunks: TextChunk[] = [];

  let currentPage = 1;
  chaptersInput.forEach((chIn, chIdx) => {
    const chTitle = chIn.title.trim() || `Chapter ${chIdx + 1}`;
    const rawBody = chIn.content.trim();
    // Split long chapters into comfortable readable pages (~1400 chars per page)
    const pageTexts = splitPageIntoChunks(rawBody || chTitle, 1400, 0);
    const startPage = currentPage;
    const endPage = currentPage + Math.max(1, pageTexts.length) - 1;
    const chId = generateId('ch');

    chapters.push({
      id: chId,
      bookId,
      ownerId,
      title: chTitle,
      chapterNumber: chIdx + 1,
      startPage,
      endPage,
      summary: rawBody.slice(0, 140),
      createdAt: now,
      updatedAt: now,
    });

    const pagesToEmit = pageTexts.length > 0 ? pageTexts : [chTitle];
    pagesToEmit.forEach((pBody, pOffset) => {
      const pNum = currentPage;
      pdfPages.push({
        header: chTitle,
        heading: pOffset === 0 ? chTitle : `${chTitle} (Continued)`,
        body: pBody,
      });

      const pieces = splitPageIntoChunks(pBody, 850, 120);
      pieces.forEach((piece, idx) => {
        chunks.push({
          id: generateId('chk'),
          bookId,
          bookTitle: title.trim(),
          subjectId,
          chapterId: chId,
          chapterTitle: chTitle,
          pageNumber: pNum,
          chunkIndex: idx,
          text: piece,
          sourceType: 'manual_text',
          keywords: extractKeywords(piece, 22),
          ownerId,
          createdAt: now,
        });
      });

      currentPage++;
    });
  });

  const pdfBuffer = buildOfflinePdfBuffer({
    bookTitle: title.trim(),
    subjectName,
    classLevel,
    pages: pdfPages,
  });

  await savePdfLocally(bookId, pdfBuffer);

  const book: Book = {
    id: bookId,
    ownerId,
    title: title.trim(),
    subjectId,
    subjectName,
    classLevel: classLevel.trim() || 'Grade 1 (कक्षा १)',
    academicYear: academicYear.trim() || String(new Date().getFullYear()),
    author: author?.trim() || 'Offline School Notes',
    coverColor: coverColor || 'blue',
    totalPages: pdfPages.length,
    fileSizeBytes: pdfBuffer.byteLength,
    fileName: `${title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_') || 'textbook'}.pdf`,
    indexStatus: 'indexed',
    indexedPages: pdfPages.length,
    ocrPages: 0,
    chunkCount: chunks.length,
    createdAt: now,
    updatedAt: now,
  };

  await dbPut('books', book);
  await dbPutMany('chapters', chapters);
  await dbPutMany('chunks', chunks);

  return { book, chapters, chunks };
}

/**
 * Seeds 5 real, multi-page offline school textbooks (with valid PDFs rendered by PDF.js,
 * chapters, indexed search chunks, and starter homework) so EVERY section of the app
 * works immediately out of the box without needing external files.
 */
export async function seedStarterSchoolPack(params: {
  ownerId: string;
  subjects: Subject[];
  classLevel: string;
  academicYear: string;
}): Promise<{ booksAdded: number; assignmentsAdded: number }> {
  const { ownerId, subjects, classLevel, academicYear } = params;
  const existingBooks = await dbGetAll<Book>('books');
  const existingBookIds = new Set(existingBooks.map((b) => b.id));
  const now = Date.now();

  let booksAdded = 0;

  for (const seed of STARTER_BOOKS) {
    if (existingBookIds.has(seed.id)) continue;

    const matchedSub =
      subjects.find((s) => s.name.toLowerCase() === seed.subjectMatch.toLowerCase()) ||
      subjects[0];
    if (!matchedSub) continue;

    const pdfPages: Array<{ header: string; heading: string; body: string }> = [];
    const chapters: Chapter[] = [];
    const chunks: TextChunk[] = [];
    let pageCounter = 1;

    seed.chapters.forEach((chSeed, chIdx) => {
      const startPage = pageCounter;
      const endPage = pageCounter + chSeed.pages.length - 1;
      const chId = `${seed.id}_ch_${chIdx + 1}`;

      chapters.push({
        id: chId,
        bookId: seed.id,
        ownerId,
        title: chSeed.title,
        chapterNumber: chIdx + 1,
        startPage,
        endPage,
        summary: chSeed.summary,
        createdAt: now,
        updatedAt: now,
      });

      chSeed.pages.forEach((pg) => {
        const pageNum = pageCounter;
        pdfPages.push({
          header: chSeed.title,
          heading: pg.heading,
          body: pg.body,
        });

        const fullPageText = `${pg.heading}\n\n${pg.body}`;
        const pieces = splitPageIntoChunks(fullPageText, 850, 120);
        pieces.forEach((piece, idx) => {
          chunks.push({
            id: `${seed.id}_p${pageNum}_c${idx}`,
            bookId: seed.id,
            bookTitle: seed.title,
            subjectId: matchedSub.id,
            chapterId: chId,
            chapterTitle: chSeed.title,
            pageNumber: pageNum,
            printedPageNumber: pageNum,
            chunkIndex: idx,
            text: piece,
            sourceType: 'pdf_text',
            keywords: extractKeywords(piece, 22),
            ownerId,
            createdAt: now,
          });
        });

        pageCounter++;
      });
    });

    const pdfBuffer = buildOfflinePdfBuffer({
      bookTitle: seed.title,
      subjectName: matchedSub.name,
      classLevel: classLevel || 'Grade 1 (कक्षा १)',
      pages: pdfPages,
    });

    await savePdfLocally(seed.id, pdfBuffer);

    const book: Book = {
      id: seed.id,
      ownerId,
      title: seed.title,
      subjectId: matchedSub.id,
      subjectName: matchedSub.name,
      classLevel: classLevel || 'Grade 1 (कक्षा १)',
      academicYear: academicYear || '2026-2027',
      author: seed.author,
      coverColor: seed.coverColor,
      totalPages: pdfPages.length,
      fileSizeBytes: pdfBuffer.byteLength,
      fileName: `${seed.id}.pdf`,
      indexStatus: 'indexed',
      indexedPages: pdfPages.length,
      ocrPages: 0,
      chunkCount: chunks.length,
      createdAt: now - booksAdded * 1000,
      updatedAt: now,
    };

    await dbPut('books', book);
    await dbPutMany('chapters', chapters);
    await dbPutMany('chunks', chunks);
    booksAdded++;
  }

  // Add starter homework assignments if none exist yet
  const existingAssignments = await dbGetAll<Assignment>('assignments');
  let assignmentsAdded = 0;

  if (existingAssignments.length === 0) {
    const tomorrow = new Date(Date.now() + 86400_000).toISOString().slice(0, 10);
    const nextWeek = new Date(Date.now() + 3 * 86400_000).toISOString().slice(0, 10);

    const sciSub = subjects.find((s) => s.name === 'Science') || subjects[0];
    const mathSub = subjects.find((s) => s.name === 'Mathematics') || subjects[0];
    const engSub = subjects.find((s) => s.name === 'English') || subjects[0];

    const starterHws: Assignment[] = [
      {
        id: 'hw_starter_science_1',
        ownerId,
        title: 'Photosynthesis & Leaf Starch Test Review',
        description:
          'Read Chapter 1 (Pages 1–2) of Integrated Science & Environment. Write the equation of photosynthesis and explain why chlorophyll and stomata are essential for plants.',
        subjectId: sciSub?.id || 'sub_science',
        subjectName: sciSub?.name || 'Science',
        bookId: 'book_starter_science',
        bookTitle: 'Integrated Science & Environment',
        chapterTitle: 'Chapter 1: Photosynthesis & Plant Nutrition',
        dueDate: tomorrow,
        status: 'assigned',
        studentSubmission: '',
        parentFeedback: '',
        grade: '',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'hw_starter_math_1',
        ownerId,
        title: 'Fractions, Decimals & Rectangle Area Practice',
        description:
          'Review Chapters 1 & 2 of Core School Mathematics. Solve: (1) Add 1/3 + 1/4, (2) Convert 3/4 into a decimal, and (3) Find the perimeter and area of a garden 12m long and 8m wide.',
        subjectId: mathSub?.id || 'sub_mathematics',
        subjectName: mathSub?.name || 'Mathematics',
        bookId: 'book_starter_math',
        bookTitle: 'Core School Mathematics',
        chapterTitle: 'Chapter 1: Fractions & Decimals',
        dueDate: nextWeek,
        status: 'assigned',
        studentSubmission: '',
        parentFeedback: '',
        grade: '',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'hw_starter_english_1',
        ownerId,
        title: 'Parts of Speech & Story Summary',
        description:
          'Read "The Mountain Library" in English Reader & Grammar (Page 3). Write a 4-sentence summary and list 3 nouns and 3 verbs from the story.',
        subjectId: engSub?.id || 'sub_english',
        subjectName: engSub?.name || 'English',
        bookId: 'book_starter_english',
        bookTitle: 'English Reader & Grammar',
        chapterTitle: 'Chapter 2: Reading Comprehension — The Mountain Library',
        dueDate: nextWeek,
        status: 'assigned',
        studentSubmission: '',
        parentFeedback: '',
        grade: '',
        createdAt: now,
        updatedAt: now,
      },
    ];

    await dbPutMany('assignments', starterHws);
    assignmentsAdded = starterHws.length;
  }

  return { booksAdded, assignmentsAdded };
}
