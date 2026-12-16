import type { StudyLanguage } from '../types';
import { EXTRA_A_TO_Z_DICTIONARY } from './offlineDictionaryAtoZ';

export type WordCategory =
  | 'Daily & Greetings'
  | 'School & Study'
  | 'Science & Nature'
  | 'Mathematics'
  | 'Geography & Nepal'
  | 'Body & Health'
  | 'Grammar & Verbs'
  | 'Family, Time & Numbers';

export interface OfflineWordEntry {
  en: string;
  ne: string;
  roman: string;
  category: WordCategory;
}

export const WORD_CATEGORIES: WordCategory[] = [
  'Daily & Greetings',
  'School & Study',
  'Science & Nature',
  'Mathematics',
  'Geography & Nepal',
  'Body & Health',
  'Grammar & Verbs',
  'Family, Time & Numbers',
];

/**
 * 360+ Offline English <-> Nepali School & Everyday Words + Phrases
 * Pure Nepali (नेपाली) Devanagari + Roman pronunciation — works 100% offline.
 */
const BASE_SCHOOL_DICTIONARY: OfflineWordEntry[] = [
  // Daily & Greetings
  { en: 'Hello', ne: 'नमस्ते', roman: 'Namaste', category: 'Daily & Greetings' },
  { en: 'Good morning', ne: 'शुभ प्रभात', roman: 'Shubha Prabhat', category: 'Daily & Greetings' },
  { en: 'Good afternoon', ne: 'शुभ दिउँसो', roman: 'Shubha Diuso', category: 'Daily & Greetings' },
  { en: 'Good evening', ne: 'शुभ सन्ध्या', roman: 'Shubha Sandhya', category: 'Daily & Greetings' },
  { en: 'Good night', ne: 'शुभ रात्रि', roman: 'Shubha Ratri', category: 'Daily & Greetings' },
  { en: 'Thank you', ne: 'धन्यवाद', roman: 'Dhanyabad', category: 'Daily & Greetings' },
  { en: 'Welcome', ne: 'स्वागत छ', roman: 'Swagat chha', category: 'Daily & Greetings' },
  { en: 'Please', ne: 'कृपया', roman: 'Kripaya', category: 'Daily & Greetings' },
  { en: 'Sorry', ne: 'माफ गर्नुहोस्', roman: 'Maaf garnuhos', category: 'Daily & Greetings' },
  { en: 'Excuse me', ne: 'क्षमा गर्नुहोस्', roman: 'Kshama garnuhos', category: 'Daily & Greetings' },
  { en: 'Yes', ne: 'हो', roman: 'Ho', category: 'Daily & Greetings' },
  { en: 'No', ne: 'होइन', roman: 'Hoina', category: 'Daily & Greetings' },
  { en: 'How are you?', ne: 'तपाईंलाई कस्तो छ?', roman: 'Tapailai kasto chha?', category: 'Daily & Greetings' },
  { en: 'I am fine', ne: 'म सन्चै छु', roman: 'Ma sanchai chhu', category: 'Daily & Greetings' },
  { en: 'What is your name?', ne: 'तपाईंको नाम के हो?', roman: 'Tapainko naam ke ho?', category: 'Daily & Greetings' },
  { en: 'My name is', ne: 'मेरो नाम ... हो', roman: 'Mero naam ... ho', category: 'Daily & Greetings' },
  { en: 'Nice to meet you', ne: 'तपाईंलाई भेटेर खुसी लाग्यो', roman: 'Tapailai bhetera khusi lagyo', category: 'Daily & Greetings' },
  { en: 'See you tomorrow', ne: 'भोलि भेटौँला', roman: 'Bholi bhetaunla', category: 'Daily & Greetings' },
  { en: 'Goodbye', ne: 'बिदा', roman: 'Bida', category: 'Daily & Greetings' },
  { en: 'Help', ne: 'सहयोग', roman: 'Sahayog', category: 'Daily & Greetings' },
  { en: 'Please help me', ne: 'कृपया मलाई सहयोग गर्नुहोस्', roman: 'Kripaya malai sahayog garnuhos', category: 'Daily & Greetings' },
  { en: 'I understand', ne: 'मैले बुझेँ', roman: 'Maile bujhen', category: 'Daily & Greetings' },
  { en: 'I do not understand', ne: 'मैले बुझिनँ', roman: 'Maile bujhina', category: 'Daily & Greetings' },
  { en: 'Speak slowly', ne: 'बिस्तारै बोल्नुहोस्', roman: 'Bistarai bolnuhos', category: 'Daily & Greetings' },
  { en: 'Repeat please', ne: 'कृपया दोहोर्‍याउनुहोस्', roman: 'Kripaya dohoryaunuhos', category: 'Daily & Greetings' },
  { en: 'Very good', ne: 'धेरै राम्रो', roman: 'Dherai ramro', category: 'Daily & Greetings' },
  { en: 'Happy', ne: 'खुसी', roman: 'Khusi', category: 'Daily & Greetings' },
  { en: 'Sad', ne: 'दुःखी', roman: 'Dukhi', category: 'Daily & Greetings' },
  { en: 'Peace', ne: 'शान्ति', roman: 'Shanti', category: 'Daily & Greetings' },
  { en: 'Love', ne: 'माया', roman: 'Maya', category: 'Daily & Greetings' },
  { en: 'Truth', ne: 'सत्य', roman: 'Satya', category: 'Daily & Greetings' },
  { en: 'Honesty', ne: 'इमानदारी', roman: 'Imandari', category: 'Daily & Greetings' },
  { en: 'Respect', ne: 'सम्मान', roman: 'Samman', category: 'Daily & Greetings' },
  { en: 'Kindness', ne: 'दयालुता', roman: 'Dayaluta', category: 'Daily & Greetings' },
  { en: 'Courage', ne: 'साहस', roman: 'Sahas', category: 'Daily & Greetings' },
  { en: 'Beautiful', ne: 'सुन्दर', roman: 'Sundar', category: 'Daily & Greetings' },
  { en: 'Clean', ne: 'सफा', roman: 'Sapha', category: 'Daily & Greetings' },
  { en: 'Dirty', ne: 'फोहोर', roman: 'Phohor', category: 'Daily & Greetings' },
  { en: 'New', ne: 'नयाँ', roman: 'Naya', category: 'Daily & Greetings' },
  { en: 'Old', ne: 'पुरानो', roman: 'Purano', category: 'Daily & Greetings' },
  { en: 'Big', ne: 'ठूलो', roman: 'Thulo', category: 'Daily & Greetings' },
  { en: 'Small', ne: 'सानो', roman: 'Sano', category: 'Daily & Greetings' },
  { en: 'Fast', ne: 'छिटो', roman: 'Chhito', category: 'Daily & Greetings' },
  { en: 'Slow', ne: 'बिस्तारै', roman: 'Bistarai', category: 'Daily & Greetings' },
  { en: 'Easy', ne: 'सजिलो', roman: 'Sajilo', category: 'Daily & Greetings' },
  { en: 'Difficult', ne: 'कठिन', roman: 'Kathin', category: 'Daily & Greetings' },
  { en: 'Important', ne: 'महत्त्वपूर्ण', roman: 'Mahattwapurna', category: 'Daily & Greetings' },
  { en: 'Work', ne: 'काम', roman: 'Kaam', category: 'Daily & Greetings' },
  { en: 'Play', ne: 'खेल्नु', roman: 'Khelnu', category: 'Daily & Greetings' },
  { en: 'Home', ne: 'घर', roman: 'Ghar', category: 'Daily & Greetings' },

  // School & Study
  { en: 'School', ne: 'विद्यालय', roman: 'Bidyalaya', category: 'School & Study' },
  { en: 'Classroom', ne: 'कक्षाकोठा', roman: 'Kakshakotha', category: 'School & Study' },
  { en: 'Teacher', ne: 'शिक्षक', roman: 'Shikshak', category: 'School & Study' },
  { en: 'Student', ne: 'विद्यार्थी', roman: 'Bidyarthi', category: 'School & Study' },
  { en: 'I am a student', ne: 'म विद्यार्थी हुँ', roman: 'Ma bidyarthi hu', category: 'School & Study' },
  { en: 'I go to school every day', ne: 'म हरेक दिन विद्यालय जान्छु', roman: 'Ma harek din bidyalaya janchhu', category: 'School & Study' },
  { en: 'Principal', ne: 'प्रधानाध्यापक', roman: 'Pradhanadhyapak', category: 'School & Study' },
  { en: 'Book', ne: 'किताब', roman: 'Kitab', category: 'School & Study' },
  { en: 'Textbook', ne: 'पाठ्यपुस्तक', roman: 'Pathyapustak', category: 'School & Study' },
  { en: 'Notebook', ne: 'कापी', roman: 'Kapi', category: 'School & Study' },
  { en: 'Pen', ne: 'कलम', roman: 'Kalam', category: 'School & Study' },
  { en: 'Pencil', ne: 'सिसाकलम', roman: 'Sisakalam', category: 'School & Study' },
  { en: 'Eraser', ne: 'इरेजर', roman: 'Eraser', category: 'School & Study' },
  { en: 'Bag', ne: 'झोला', roman: 'Jhola', category: 'School & Study' },
  { en: 'Library', ne: 'पुस्तकालय', roman: 'Pustakalaya', category: 'School & Study' },
  { en: 'Chapter', ne: 'पाठ', roman: 'Paath', category: 'School & Study' },
  { en: 'Lesson', ne: 'अध्याय', roman: 'Adhyaya', category: 'School & Study' },
  { en: 'Page', ne: 'पृष्ठ', roman: 'Pristha', category: 'School & Study' },
  { en: 'Question', ne: 'प्रश्न', roman: 'Prashna', category: 'School & Study' },
  { en: 'Answer', ne: 'उत्तर', roman: 'Uttar', category: 'School & Study' },
  { en: 'Homework', ne: 'गृहकार्य', roman: 'Grihakarya', category: 'School & Study' },
  { en: 'Exam', ne: 'परीक्षा', roman: 'Pariksha', category: 'School & Study' },
  { en: 'Result', ne: 'नतिजा', roman: 'Natija', category: 'School & Study' },
  { en: 'Marks', ne: 'अङ्क', roman: 'Anka', category: 'School & Study' },
  { en: 'Study', ne: 'अध्ययन', roman: 'Adhyayan', category: 'School & Study' },
  { en: 'Education', ne: 'शिक्षा', roman: 'Shiksha', category: 'School & Study' },
  { en: 'Knowledge', ne: 'ज्ञान', roman: 'Gyan', category: 'School & Study' },
  { en: 'Practice', ne: 'अभ्यास', roman: 'Abhyas', category: 'School & Study' },
  { en: 'Summary', ne: 'सारांश', roman: 'Saransha', category: 'School & Study' },
  { en: 'Definition', ne: 'परिभाषा', roman: 'Paribhasha', category: 'School & Study' },
  { en: 'Example', ne: 'उदाहरण', roman: 'Udaharan', category: 'School & Study' },
  { en: 'Subject', ne: 'विषय', roman: 'Bishaya', category: 'School & Study' },
  { en: 'English', ne: 'अङ्ग्रेजी', roman: 'Angreji', category: 'School & Study' },
  { en: 'Nepali', ne: 'नेपाली', roman: 'Nepali', category: 'School & Study' },
  { en: 'Science', ne: 'विज्ञान', roman: 'Bigyan', category: 'School & Study' },
  { en: 'Mathematics', ne: 'गणित', roman: 'Ganit', category: 'School & Study' },
  { en: 'Social Studies', ne: 'सामाजिक अध्ययन', roman: 'Samajik Adhyayan', category: 'School & Study' },
  { en: 'Computer', ne: 'कम्प्युटर', roman: 'Computer', category: 'School & Study' },
  { en: 'Internet', ne: 'इन्टरनेट', roman: 'Internet', category: 'School & Study' },
  { en: 'Language', ne: 'भाषा', roman: 'Bhasha', category: 'School & Study' },
  { en: 'Translation', ne: 'अनुवाद', roman: 'Anubad', category: 'School & Study' },
  { en: 'Dictionary', ne: 'शब्दकोश', roman: 'Shabdakosh', category: 'School & Study' },
  { en: 'Story', ne: 'कथा', roman: 'Katha', category: 'School & Study' },
  { en: 'Poem', ne: 'कविता', roman: 'Kabita', category: 'School & Study' },
  { en: 'Essay', ne: 'निबन्ध', roman: 'Nibandha', category: 'School & Study' },
  { en: 'Letter', ne: 'चिठी', roman: 'Chithi', category: 'School & Study' },
  { en: 'Blackboard', ne: 'कालोपाटी', roman: 'Kalopati', category: 'School & Study' },
  { en: 'Desk', ne: 'डेस्क', roman: 'Desk', category: 'School & Study' },
  { en: 'Chair', ne: 'कुर्सी', roman: 'Kursi', category: 'School & Study' },
  { en: 'Uniform', ne: 'पोशाक', roman: 'Poshak', category: 'School & Study' },

  // Science & Nature
  { en: 'Photosynthesis', ne: 'प्रकाश संश्लेषण', roman: 'Prakash Sanshleshan', category: 'Science & Nature' },
  { en: 'Chlorophyll', ne: 'हरितकण', roman: 'Haritkan', category: 'Science & Nature' },
  { en: 'Sunlight', ne: 'सूर्यको प्रकाश', roman: 'Suryako Prakash', category: 'Science & Nature' },
  { en: 'Oxygen', ne: 'अक्सिजन', roman: 'Oxygen', category: 'Science & Nature' },
  { en: 'Carbon dioxide', ne: 'कार्बन डाइअक्साइड', roman: 'Carbon Dioxide', category: 'Science & Nature' },
  { en: 'Water', ne: 'पानी', roman: 'Pani', category: 'Science & Nature' },
  { en: 'Water is essential for life', ne: 'पानी जीवनको लागि अत्यावश्यक छ', roman: 'Pani jiwanko lagi atyabashyak chha', category: 'Science & Nature' },
  { en: 'Air', ne: 'हावा', roman: 'Hawa', category: 'Science & Nature' },
  { en: 'Fire', ne: 'आगो', roman: 'Aago', category: 'Science & Nature' },
  { en: 'Soil', ne: 'माटो', roman: 'Mato', category: 'Science & Nature' },
  { en: 'Plant', ne: 'बिरुवा', roman: 'Biruwa', category: 'Science & Nature' },
  { en: 'Plants make their own food', ne: 'बिरुवाहरूले आफ्नै खाना बनाउँछन्', roman: 'Biruwaharule aafnai khana banaunchhan', category: 'Science & Nature' },
  { en: 'Tree', ne: 'रूख', roman: 'Rukh', category: 'Science & Nature' },
  { en: 'Leaf', ne: 'पात', roman: 'Paat', category: 'Science & Nature' },
  { en: 'Root', ne: 'जरा', roman: 'Jara', category: 'Science & Nature' },
  { en: 'Stem', ne: 'काण्ड', roman: 'Kanda', category: 'Science & Nature' },
  { en: 'Flower', ne: 'फूल', roman: 'Phool', category: 'Science & Nature' },
  { en: 'Fruit', ne: 'फलफूल', roman: 'Phalphool', category: 'Science & Nature' },
  { en: 'Seed', ne: 'बीउ', roman: 'Biu', category: 'Science & Nature' },
  { en: 'Animal', ne: 'जनावर', roman: 'Janawar', category: 'Science & Nature' },
  { en: 'Bird', ne: 'चरा', roman: 'Chara', category: 'Science & Nature' },
  { en: 'Fish', ne: 'माछा', roman: 'Machha', category: 'Science & Nature' },
  { en: 'Insect', ne: 'कीरा', roman: 'Kira', category: 'Science & Nature' },
  { en: 'Sun', ne: 'सूर्य', roman: 'Surya', category: 'Science & Nature' },
  { en: 'Moon', ne: 'चन्द्रमा', roman: 'Chandrama', category: 'Science & Nature' },
  { en: 'Earth', ne: 'पृथ्वी', roman: 'Prithvi', category: 'Science & Nature' },
  { en: 'Earth revolves around the Sun', ne: 'पृथ्वी सूर्यको वरिपरि घुम्छ', roman: 'Prithvi suryako waripari ghumchha', category: 'Science & Nature' },
  { en: 'Star', ne: 'तारा', roman: 'Tara', category: 'Science & Nature' },
  { en: 'Planet', ne: 'ग्रह', roman: 'Graha', category: 'Science & Nature' },
  { en: 'Solar System', ne: 'सौर्यमण्डल', roman: 'Sauryamandal', category: 'Science & Nature' },
  { en: 'Sky', ne: 'आकाश', roman: 'Aakash', category: 'Science & Nature' },
  { en: 'Cloud', ne: 'बादल', roman: 'Badal', category: 'Science & Nature' },
  { en: 'Rain', ne: 'वर्षा', roman: 'Barsha', category: 'Science & Nature' },
  { en: 'Wind', ne: 'बतास', roman: 'Batas', category: 'Science & Nature' },
  { en: 'Snow', ne: 'हिउँ', roman: 'Hiu', category: 'Science & Nature' },
  { en: 'Gravity', ne: 'गुरुत्वाकर्षण', roman: 'Gurutwakarshan', category: 'Science & Nature' },
  { en: 'Energy', ne: 'ऊर्जा', roman: 'Urja', category: 'Science & Nature' },
  { en: 'Force', ne: 'बल', roman: 'Bal', category: 'Science & Nature' },
  { en: 'Light', ne: 'प्रकाश', roman: 'Prakash', category: 'Science & Nature' },
  { en: 'Heat', ne: 'ताप', roman: 'Taap', category: 'Science & Nature' },
  { en: 'Sound', ne: 'ध्वनि', roman: 'Dhwani', category: 'Science & Nature' },
  { en: 'Electricity', ne: 'बिजुली', roman: 'Bijuli', category: 'Science & Nature' },
  { en: 'Magnet', ne: 'चुम्बक', roman: 'Chumbak', category: 'Science & Nature' },
  { en: 'Matter', ne: 'पदार्थ', roman: 'Padartha', category: 'Science & Nature' },
  { en: 'Solid', ne: 'ठोस', roman: 'Thos', category: 'Science & Nature' },
  { en: 'Liquid', ne: 'तरल', roman: 'Taral', category: 'Science & Nature' },
  { en: 'Gas', ne: 'ग्यास', roman: 'Gas', category: 'Science & Nature' },
  { en: 'Environment', ne: 'वातावरण', roman: 'Batawaran', category: 'Science & Nature' },
  { en: 'Nature', ne: 'प्रकृति', roman: 'Prakriti', category: 'Science & Nature' },
  { en: 'Pollution', ne: 'प्रदूषण', roman: 'Pradushan', category: 'Science & Nature' },
  { en: 'Temperature', ne: 'तापक्रम', roman: 'Taapkram', category: 'Science & Nature' },
  { en: 'Experiment', ne: 'प्रयोग', roman: 'Prayog', category: 'Science & Nature' },

  // Mathematics
  { en: 'Number', ne: 'सङ्ख्या', roman: 'Sankhya', category: 'Mathematics' },
  { en: 'Digit', ne: 'अङ्क', roman: 'Anka', category: 'Mathematics' },
  { en: 'Addition', ne: 'जोड', roman: 'Jod', category: 'Mathematics' },
  { en: 'Subtraction', ne: 'घटाउ', roman: 'Ghatau', category: 'Mathematics' },
  { en: 'Multiplication', ne: 'गुणन', roman: 'Gunan', category: 'Mathematics' },
  { en: 'Division', ne: 'भाग', roman: 'Bhag', category: 'Mathematics' },
  { en: 'Fraction', ne: 'भिन्न', roman: 'Bhinna', category: 'Mathematics' },
  { en: 'Numerator', ne: 'अंश', roman: 'Ansha', category: 'Mathematics' },
  { en: 'Denominator', ne: 'हर', roman: 'Har', category: 'Mathematics' },
  { en: 'Decimal', ne: 'दशमलव', roman: 'Dashamalav', category: 'Mathematics' },
  { en: 'Percentage', ne: 'प्रतिशत', roman: 'Pratishat', category: 'Mathematics' },
  { en: 'Ratio', ne: 'अनुपात', roman: 'Anupat', category: 'Mathematics' },
  { en: 'Average', ne: 'औसत', roman: 'Ausat', category: 'Mathematics' },
  { en: 'Geometry', ne: 'ज्यामिति', roman: 'Jyamiti', category: 'Mathematics' },
  { en: 'Algebra', ne: 'बीजगणित', roman: 'Bijganit', category: 'Mathematics' },
  { en: 'Equation', ne: 'समीकरण', roman: 'Samikaran', category: 'Mathematics' },
  { en: 'Formula', ne: 'सूत्र', roman: 'Sutra', category: 'Mathematics' },
  { en: 'Angle', ne: 'कोण', roman: 'Kon', category: 'Mathematics' },
  { en: 'Right angle', ne: 'समकोण', roman: 'Samakon', category: 'Mathematics' },
  { en: 'Triangle', ne: 'त्रिभुज', roman: 'Tribhuj', category: 'Mathematics' },
  { en: 'Rectangle', ne: 'आयात', roman: 'Aayat', category: 'Mathematics' },
  { en: 'Square', ne: 'वर्ग', roman: 'Barga', category: 'Mathematics' },
  { en: 'Circle', ne: 'वृत्त', roman: 'Britta', category: 'Mathematics' },
  { en: 'Radius', ne: 'अर्धव्यास', roman: 'Ardhabyas', category: 'Mathematics' },
  { en: 'Diameter', ne: 'व्यास', roman: 'Byas', category: 'Mathematics' },
  { en: 'Line', ne: 'रेखा', roman: 'Rekha', category: 'Mathematics' },
  { en: 'Point', ne: 'बिन्दु', roman: 'Bindu', category: 'Mathematics' },
  { en: 'Area', ne: 'क्षेत्रफल', roman: 'Kshetraphal', category: 'Mathematics' },
  { en: 'Perimeter', ne: 'परिमिति', roman: 'Parimiti', category: 'Mathematics' },
  { en: 'Volume', ne: 'आयतन', roman: 'Aayatan', category: 'Mathematics' },
  { en: 'Length', ne: 'लम्बाइ', roman: 'Lambai', category: 'Mathematics' },
  { en: 'Breadth', ne: 'चौडाइ', roman: 'Chaudai', category: 'Mathematics' },
  { en: 'Height', ne: 'उचाइ', roman: 'Uchai', category: 'Mathematics' },
  { en: 'Weight', ne: 'तौल', roman: 'Taul', category: 'Mathematics' },
  { en: 'Equal', ne: 'बराबर', roman: 'Barabar', category: 'Mathematics' },
  { en: 'Greater', ne: 'ठूलो', roman: 'Thulo', category: 'Mathematics' },
  { en: 'Smaller', ne: 'सानो', roman: 'Sano', category: 'Mathematics' },
  { en: 'Even number', ne: 'जोड सङ्ख्या', roman: 'Jod Sankhya', category: 'Mathematics' },
  { en: 'Odd number', ne: 'बिजोड सङ्ख्या', roman: 'Bijod Sankhya', category: 'Mathematics' },
  { en: 'Prime number', ne: 'रूढ सङ्ख्या', roman: 'Rudh Sankhya', category: 'Mathematics' },

  // Geography & Nepal
  { en: 'Country', ne: 'देश', roman: 'Desh', category: 'Geography & Nepal' },
  { en: 'Nepal', ne: 'नेपाल', roman: 'Nepal', category: 'Geography & Nepal' },
  { en: 'I love my country Nepal', ne: 'म मेरो देश नेपाललाई माया गर्छु', roman: 'Ma mero desh Nepallai maya garchhu', category: 'Geography & Nepal' },
  { en: 'Kathmandu', ne: 'काठमाडौँ', roman: 'Kathmandu', category: 'Geography & Nepal' },
  { en: 'Pokhara', ne: 'पोखरा', roman: 'Pokhara', category: 'Geography & Nepal' },
  { en: 'Lumbini', ne: 'लुम्बिनी', roman: 'Lumbini', category: 'Geography & Nepal' },
  { en: 'Mount Everest', ne: 'सगरमाथा', roman: 'Sagarmatha', category: 'Geography & Nepal' },
  { en: 'Mountain', ne: 'हिमाल', roman: 'Himal', category: 'Geography & Nepal' },
  { en: 'Hill', ne: 'पहाड', roman: 'Pahad', category: 'Geography & Nepal' },
  { en: 'Plain', ne: 'तराई', roman: 'Tarai', category: 'Geography & Nepal' },
  { en: 'Valley', ne: 'उपत्यका', roman: 'Upatyaka', category: 'Geography & Nepal' },
  { en: 'River', ne: 'नदी', roman: 'Nadi', category: 'Geography & Nepal' },
  { en: 'Lake', ne: 'ताल', roman: 'Taal', category: 'Geography & Nepal' },
  { en: 'Ocean', ne: 'महासागर', roman: 'Mahasagar', category: 'Geography & Nepal' },
  { en: 'Forest', ne: 'जङ्गल', roman: 'Jangal', category: 'Geography & Nepal' },
  { en: 'Climate', ne: 'हावापानी', roman: 'Hawapani', category: 'Geography & Nepal' },
  { en: 'Weather', ne: 'मौसम', roman: 'Mausam', category: 'Geography & Nepal' },
  { en: 'Map', ne: 'नक्सा', roman: 'Naksa', category: 'Geography & Nepal' },
  { en: 'East', ne: 'पूर्व', roman: 'Purba', category: 'Geography & Nepal' },
  { en: 'West', ne: 'पश्चिम', roman: 'Pashchim', category: 'Geography & Nepal' },
  { en: 'North', ne: 'उत्तर', roman: 'Uttar', category: 'Geography & Nepal' },
  { en: 'South', ne: 'दक्षिण', roman: 'Dakshin', category: 'Geography & Nepal' },
  { en: 'Village', ne: 'गाउँ', roman: 'Gaun', category: 'Geography & Nepal' },
  { en: 'City', ne: 'सहर', roman: 'Sahar', category: 'Geography & Nepal' },
  { en: 'Capital', ne: 'राजधानी', roman: 'Rajdhani', category: 'Geography & Nepal' },
  { en: 'Democracy', ne: 'लोकतन्त्र', roman: 'Loktantra', category: 'Geography & Nepal' },
  { en: 'Government', ne: 'सरकार', roman: 'Sarkar', category: 'Geography & Nepal' },
  { en: 'Citizen', ne: 'नागरिक', roman: 'Nagarik', category: 'Geography & Nepal' },
  { en: 'Duty', ne: 'कर्तव्य', roman: 'Kartabya', category: 'Geography & Nepal' },
  { en: 'Right', ne: 'अधिकार', roman: 'Adhikar', category: 'Geography & Nepal' },
  { en: 'Culture', ne: 'संस्कृति', roman: 'Sanskriti', category: 'Geography & Nepal' },
  { en: 'History', ne: 'इतिहास', roman: 'Itihas', category: 'Geography & Nepal' },
  { en: 'Society', ne: 'समाज', roman: 'Samaj', category: 'Geography & Nepal' },
  { en: 'World', ne: 'संसार', roman: 'Sansar', category: 'Geography & Nepal' },
  { en: 'Flag', ne: 'झण्डा', roman: 'Jhanda', category: 'Geography & Nepal' },
  { en: 'Rhododendron', ne: 'लालीगुराँस', roman: 'Lali Gurans', category: 'Geography & Nepal' },

  // Body & Health
  { en: 'Body', ne: 'शरीर', roman: 'Sharir', category: 'Body & Health' },
  { en: 'Health', ne: 'स्वास्थ्य', roman: 'Swasthya', category: 'Body & Health' },
  { en: 'Head', ne: 'टाउको', roman: 'Tauko', category: 'Body & Health' },
  { en: 'Brain', ne: 'मस्तिष्क', roman: 'Mastishka', category: 'Body & Health' },
  { en: 'Eye', ne: 'आँखा', roman: 'Aankha', category: 'Body & Health' },
  { en: 'Ear', ne: 'कान', roman: 'Kaan', category: 'Body & Health' },
  { en: 'Nose', ne: 'नाक', roman: 'Naak', category: 'Body & Health' },
  { en: 'Mouth', ne: 'मुख', roman: 'Mukh', category: 'Body & Health' },
  { en: 'Tooth', ne: 'दाँत', roman: 'Daant', category: 'Body & Health' },
  { en: 'Tongue', ne: 'जिब्रो', roman: 'Jibro', category: 'Body & Health' },
  { en: 'Hand', ne: 'हात', roman: 'Haat', category: 'Body & Health' },
  { en: 'Foot', ne: 'खुट्टा', roman: 'Khutta', category: 'Body & Health' },
  { en: 'Heart', ne: 'मुटु', roman: 'Mutu', category: 'Body & Health' },
  { en: 'Blood', ne: 'रगत', roman: 'Ragat', category: 'Body & Health' },
  { en: 'Bone', ne: 'हड्डी', roman: 'Haddi', category: 'Body & Health' },
  { en: 'Skin', ne: 'छाला', roman: 'Chhala', category: 'Body & Health' },
  { en: 'Food', ne: 'खाना', roman: 'Khana', category: 'Body & Health' },
  { en: 'Balanced diet', ne: 'सन्तुलित आहार', roman: 'Santulit Aahar', category: 'Body & Health' },
  { en: 'Milk', ne: 'दूध', roman: 'Dudh', category: 'Body & Health' },
  { en: 'Rice', ne: 'चामल', roman: 'Chamal', category: 'Body & Health' },
  { en: 'Vegetable', ne: 'तरकारी', roman: 'Tarkari', category: 'Body & Health' },
  { en: 'Protein', ne: 'प्रोटिन', roman: 'Protein', category: 'Body & Health' },
  { en: 'Vitamin', ne: 'भिटामिन', roman: 'Vitamin', category: 'Body & Health' },
  { en: 'Medicine', ne: 'औषधि', roman: 'Aushadhi', category: 'Body & Health' },
  { en: 'Doctor', ne: 'डाक्टर', roman: 'Doctor', category: 'Body & Health' },
  { en: 'Hospital', ne: 'अस्पताल', roman: 'Aspatal', category: 'Body & Health' },
  { en: 'Exercise', ne: 'व्यायाम', roman: 'Byayam', category: 'Body & Health' },
  { en: 'Sleep', ne: 'निद्रा', roman: 'Nidra', category: 'Body & Health' },
  { en: 'Disease', ne: 'रोग', roman: 'Rog', category: 'Body & Health' },
  { en: 'Life', ne: 'जीवन', roman: 'Jiwan', category: 'Body & Health' },

  // Grammar & Verbs
  { en: 'Grammar', ne: 'व्याकरण', roman: 'Byakaran', category: 'Grammar & Verbs' },
  { en: 'Noun', ne: 'नाम', roman: 'Naam', category: 'Grammar & Verbs' },
  { en: 'Pronoun', ne: 'सर्वनाम', roman: 'Sarbanam', category: 'Grammar & Verbs' },
  { en: 'Verb', ne: 'क्रिया', roman: 'Kriya', category: 'Grammar & Verbs' },
  { en: 'Adjective', ne: 'विशेषण', roman: 'Bisheshan', category: 'Grammar & Verbs' },
  { en: 'Adverb', ne: 'क्रियाविशेषण', roman: 'Kriyabisheshan', category: 'Grammar & Verbs' },
  { en: 'Sentence', ne: 'वाक्य', roman: 'Bakya', category: 'Grammar & Verbs' },
  { en: 'Word', ne: 'शब्द', roman: 'Shabda', category: 'Grammar & Verbs' },
  { en: 'Meaning', ne: 'अर्थ', roman: 'Artha', category: 'Grammar & Verbs' },
  { en: 'Tense', ne: 'काल', roman: 'Kaal', category: 'Grammar & Verbs' },
  { en: 'Present', ne: 'वर्तमान', roman: 'Bartaman', category: 'Grammar & Verbs' },
  { en: 'Past', ne: 'भूत', roman: 'Bhut', category: 'Grammar & Verbs' },
  { en: 'Future', ne: 'भविष्य', roman: 'Bhabishya', category: 'Grammar & Verbs' },
  { en: 'Singular', ne: 'एकवचन', roman: 'Ekabachan', category: 'Grammar & Verbs' },
  { en: 'Plural', ne: 'बहुवचन', roman: 'Bahubachan', category: 'Grammar & Verbs' },
  { en: 'Read', ne: 'पढ्नु', roman: 'Padhnu', category: 'Grammar & Verbs' },
  { en: 'Write', ne: 'लेख्नु', roman: 'Lekhnu', category: 'Grammar & Verbs' },
  { en: 'Speak', ne: 'बोल्नु', roman: 'Bolnu', category: 'Grammar & Verbs' },
  { en: 'Listen', ne: 'सुन्नु', roman: 'Sunnu', category: 'Grammar & Verbs' },
  { en: 'Learn', ne: 'सिक्नु', roman: 'Siknu', category: 'Grammar & Verbs' },
  { en: 'Teach', ne: 'पढाउनु', roman: 'Padhaunu', category: 'Grammar & Verbs' },
  { en: 'Think', ne: 'सोच्नु', roman: 'Sochnu', category: 'Grammar & Verbs' },
  { en: 'Understand', ne: 'बुझ्नु', roman: 'Bujhnu', category: 'Grammar & Verbs' },
  { en: 'Remember', ne: 'सम्झनु', roman: 'Samjhanu', category: 'Grammar & Verbs' },
  { en: 'Go', ne: 'जानु', roman: 'Janu', category: 'Grammar & Verbs' },
  { en: 'Come', ne: 'आउनु', roman: 'Aaunu', category: 'Grammar & Verbs' },
  { en: 'Eat', ne: 'खानु', roman: 'Khanu', category: 'Grammar & Verbs' },
  { en: 'Drink', ne: 'पिउनु', roman: 'Piunu', category: 'Grammar & Verbs' },
  { en: 'Walk', ne: 'हिँड्नु', roman: 'Hindnu', category: 'Grammar & Verbs' },
  { en: 'Run', ne: 'दौडिनु', roman: 'Daudinu', category: 'Grammar & Verbs' },
  { en: 'See', ne: 'हेर्नु', roman: 'Hernu', category: 'Grammar & Verbs' },
  { en: 'Give', ne: 'दिनु', roman: 'Dinu', category: 'Grammar & Verbs' },
  { en: 'Take', ne: 'लिनु', roman: 'Linu', category: 'Grammar & Verbs' },
  { en: 'Make', ne: 'बनाउनु', roman: 'Banaunu', category: 'Grammar & Verbs' },
  { en: 'Open', ne: 'खोल्नु', roman: 'Kholnu', category: 'Grammar & Verbs' },
  { en: 'Close', ne: 'बन्द गर्नु', roman: 'Banda garnu', category: 'Grammar & Verbs' },
  { en: 'Ask', ne: 'सोध्नु', roman: 'Sodhnu', category: 'Grammar & Verbs' },
  { en: 'Voice', ne: 'आवाज', roman: 'Aawaj', category: 'Grammar & Verbs' },

  // Family, Time & Numbers
  { en: 'Family', ne: 'परिवार', roman: 'Pariwar', category: 'Family, Time & Numbers' },
  { en: 'Mother', ne: 'आमा', roman: 'Aama', category: 'Family, Time & Numbers' },
  { en: 'Father', ne: 'बुबा', roman: 'Buba', category: 'Family, Time & Numbers' },
  { en: 'Parent', ne: 'अभिभावक', roman: 'Abhibhawak', category: 'Family, Time & Numbers' },
  { en: 'Brother', ne: 'दाजु / भाइ', roman: 'Daju / Bhai', category: 'Family, Time & Numbers' },
  { en: 'Sister', ne: 'दिदी / बहिनी', roman: 'Didi / Bahini', category: 'Family, Time & Numbers' },
  { en: 'Grandfather', ne: 'हजुरबुबा', roman: 'Hajurbuba', category: 'Family, Time & Numbers' },
  { en: 'Grandmother', ne: 'हजुरआमा', roman: 'Hajuraama', category: 'Family, Time & Numbers' },
  { en: 'Friend', ne: 'साथी', roman: 'Saathi', category: 'Family, Time & Numbers' },
  { en: 'Child', ne: 'बच्चा', roman: 'Bachcha', category: 'Family, Time & Numbers' },
  { en: 'Time', ne: 'समय', roman: 'Samaya', category: 'Family, Time & Numbers' },
  { en: 'Morning', ne: 'बिहान', roman: 'Bihana', category: 'Family, Time & Numbers' },
  { en: 'Day', ne: 'दिन', roman: 'Din', category: 'Family, Time & Numbers' },
  { en: 'Evening', ne: 'साँझ', roman: 'Saanjh', category: 'Family, Time & Numbers' },
  { en: 'Night', ne: 'रात', roman: 'Raat', category: 'Family, Time & Numbers' },
  { en: 'Today', ne: 'आज', roman: 'Aaja', category: 'Family, Time & Numbers' },
  { en: 'Tomorrow', ne: 'भोलि', roman: 'Bholi', category: 'Family, Time & Numbers' },
  { en: 'Yesterday', ne: 'हिजो', roman: 'Hijo', category: 'Family, Time & Numbers' },
  { en: 'Week', ne: 'हप्ता', roman: 'Hapta', category: 'Family, Time & Numbers' },
  { en: 'Month', ne: 'महिना', roman: 'Mahina', category: 'Family, Time & Numbers' },
  { en: 'Year', ne: 'वर्ष', roman: 'Barsha', category: 'Family, Time & Numbers' },
  { en: 'Sunday', ne: 'आइतबार', roman: 'Aaitabar', category: 'Family, Time & Numbers' },
  { en: 'Monday', ne: 'सोमबार', roman: 'Sombar', category: 'Family, Time & Numbers' },
  { en: 'Tuesday', ne: 'मङ्गलबार', roman: 'Mangalbar', category: 'Family, Time & Numbers' },
  { en: 'Wednesday', ne: 'बुधबार', roman: 'Budhabar', category: 'Family, Time & Numbers' },
  { en: 'Thursday', ne: 'बिहीबार', roman: 'Bihibar', category: 'Family, Time & Numbers' },
  { en: 'Friday', ne: 'शुक्रबार', roman: 'Shukrabar', category: 'Family, Time & Numbers' },
  { en: 'Saturday', ne: 'शनिबार', roman: 'Shanibar', category: 'Family, Time & Numbers' },
  { en: 'One', ne: 'एक', roman: 'Ek', category: 'Family, Time & Numbers' },
  { en: 'Two', ne: 'दुई', roman: 'Dui', category: 'Family, Time & Numbers' },
  { en: 'Three', ne: 'तीन', roman: 'Tin', category: 'Family, Time & Numbers' },
  { en: 'Four', ne: 'चार', roman: 'Char', category: 'Family, Time & Numbers' },
  { en: 'Five', ne: 'पाँच', roman: 'Panch', category: 'Family, Time & Numbers' },
  { en: 'Six', ne: 'छ', roman: 'Chha', category: 'Family, Time & Numbers' },
  { en: 'Seven', ne: 'सात', roman: 'Saat', category: 'Family, Time & Numbers' },
  { en: 'Eight', ne: 'आठ', roman: 'Aath', category: 'Family, Time & Numbers' },
  { en: 'Nine', ne: 'नौ', roman: 'Nau', category: 'Family, Time & Numbers' },
  { en: 'Ten', ne: 'दस', roman: 'Das', category: 'Family, Time & Numbers' },
  { en: 'Hundred', ne: 'सय', roman: 'Saya', category: 'Family, Time & Numbers' },
  { en: 'Thousand', ne: 'हजार', roman: 'Hajar', category: 'Family, Time & Numbers' },
];

function buildMergedDictionary(): OfflineWordEntry[] {
  const seenEn = new Set<string>();
  const merged: OfflineWordEntry[] = [];

  for (const item of [...BASE_SCHOOL_DICTIONARY, ...EXTRA_A_TO_Z_DICTIONARY]) {
    const key = item.en.trim().toLowerCase();
    if (!key || seenEn.has(key)) continue;
    seenEn.add(key);
    merged.push(item);
  }

  return merged.sort((a, b) => a.en.localeCompare(b.en));
}

export const OFFLINE_EN_NE_DICTIONARY: OfflineWordEntry[] = buildMergedDictionary();

// Fast O(1) lookup maps for instant offline translation across 1,300+ A-Z words
const EN_MAP = new Map<string, OfflineWordEntry>();
const NE_MAP = new Map<string, OfflineWordEntry>();
const ROMAN_MAP = new Map<string, OfflineWordEntry>();

function indexEntry(
  entry: OfflineWordEntry,
  enMap: Map<string, OfflineWordEntry>,
  neMap: Map<string, OfflineWordEntry>,
  romanMap: Map<string, OfflineWordEntry>
) {
  const enKey = entry.en.toLowerCase().replace(/[?.!]+$/g, '').trim();
  if (enKey && !enMap.has(enKey)) enMap.set(enKey, entry);

  for (const part of entry.ne.split('/')) {
    const neKey = part.replace(/[?.!।]+$/g, '').trim();
    if (neKey && !neMap.has(neKey)) neMap.set(neKey, entry);
  }

  for (const rPart of entry.roman.split('/')) {
    const rKey = rPart.toLowerCase().replace(/[?.!]+$/g, '').trim();
    if (rKey && !romanMap.has(rKey)) romanMap.set(rKey, entry);
  }
}

for (const entry of OFFLINE_EN_NE_DICTIONARY) {
  indexEntry(entry, EN_MAP, NE_MAP, ROMAN_MAP);
}

// ============================================================================
// CUSTOM OFFLINE DICTIONARY STORAGE (Add Words or Import .txt/.csv Offline)
// ============================================================================

const CUSTOM_DICT_KEY = 'smart_school_custom_en_ne_dict_v1';

export function getCustomDictionaryEntries(): OfflineWordEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_DICT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (x): x is OfflineWordEntry =>
        Boolean(x && typeof x.en === 'string' && typeof x.ne === 'string')
    );
  } catch {
    return [];
  }
}

function saveCustomDictionaryEntries(entries: OfflineWordEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CUSTOM_DICT_KEY, JSON.stringify(entries));
  } catch {
    // ignore quota error
  }
}

export function getAllOfflineDictionaryEntries(): OfflineWordEntry[] {
  const custom = getCustomDictionaryEntries();
  if (custom.length === 0) return OFFLINE_EN_NE_DICTIONARY;
  const seen = new Set<string>();
  const combined: OfflineWordEntry[] = [];
  for (const item of [...custom, ...OFFLINE_EN_NE_DICTIONARY]) {
    const key = `${item.en.trim().toLowerCase()}::${item.ne.trim()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    combined.push(item);
  }
  return combined.sort((a, b) => a.en.localeCompare(b.en));
}

export function addCustomDictionaryEntry(input: {
  en: string;
  ne: string;
  roman?: string;
  category?: WordCategory;
}): OfflineWordEntry | null {
  const en = input.en.trim();
  const ne = input.ne.trim();
  if (!en || !ne) return null;
  const entry: OfflineWordEntry = {
    en,
    ne,
    roman: (input.roman || '').trim() || nepaliToPhoneticRoman(ne),
    category: input.category || 'Daily & Greetings',
  };
  const existing = getCustomDictionaryEntries();
  const filtered = existing.filter(
    (x) => !(x.en.toLowerCase() === en.toLowerCase() && x.ne === ne)
  );
  saveCustomDictionaryEntries([entry, ...filtered]);
  return entry;
}

export function importDictionaryFromText(rawText: string): {
  addedCount: number;
  totalCustom: number;
} {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length >= 3);

  const existing = getCustomDictionaryEntries();
  const seen = new Set<string>(
    existing.map((x) => `${x.en.toLowerCase()}::${x.ne}`)
  );
  const newEntries: OfflineWordEntry[] = [];

  for (const line of lines) {
    // Support separators: tab, pipe, equals, colon, comma, dash/en-dash/em-dash
    const parts = line
      .split(/\t|\||=|:(?!\/\/)|\s+[–—-]\s+|,/)
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length < 2) continue;

    const first = parts[0];
    const second = parts[1];
    const third = parts[2] || '';

    const firstHasDev = /[\u0900-\u097F]/.test(first);
    const secondHasDev = /[\u0900-\u097F]/.test(second);

    let en = '';
    let ne = '';
    let roman = '';

    if (firstHasDev && !secondHasDev) {
      ne = first;
      en = second;
      roman = third || nepaliToPhoneticRoman(ne);
    } else if (!firstHasDev && secondHasDev) {
      en = first;
      ne = second;
      roman = third || nepaliToPhoneticRoman(ne);
    } else {
      // Both Latin (e.g. Roman Nepali - English from Nepali-English lists)
      en = second;
      ne = first;
      roman = third || first;
    }

    if (!en || !ne || en.length > 120 || ne.length > 120) continue;
    const key = `${en.toLowerCase()}::${ne}`;
    if (seen.has(key)) continue;
    seen.add(key);

    newEntries.push({
      en,
      ne,
      roman,
      category: 'Daily & Greetings',
    });
  }

  if (newEntries.length > 0) {
    saveCustomDictionaryEntries([...newEntries, ...existing]);
  }

  return {
    addedCount: newEntries.length,
    totalCustom: existing.length + newEntries.length,
  };
}

export function clearCustomDictionaryEntries(): void {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(CUSTOM_DICT_KEY);
  }
}

/**
 * Offline Devanagari (Nepali) -> Phonetic Roman Nepali Transliterator.
 * Used as a guaranteed zero-silence speech fallback on computers that do NOT
 * have a Nepali or Devanagari OS voice installed, so Nepali STILL speaks aloud!
 */
const CONSONANTS: Record<string, string> = {
  क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'ng',
  च: 'ch', छ: 'chh', ज: 'j', झ: 'jh', ञ: 'ny',
  ट: 't', ठ: 'th', ड: 'd', ढ: 'dh', ण: 'n',
  त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n',
  प: 'p', फ: 'ph', ब: 'b', भ: 'bh', म: 'm',
  य: 'y', र: 'r', ल: 'l', व: 'w',
  श: 'sh', ष: 'sh', स: 's', ह: 'h',
};

const VOWELS: Record<string, string> = {
  अ: 'a', आ: 'aa', इ: 'i', ई: 'ee', उ: 'u', ऊ: 'oo',
  ऋ: 'ri', ए: 'e', ऐ: 'ai', ओ: 'o', औ: 'au',
};

const MATRAS: Record<string, string> = {
  'ा': 'aa', 'ि': 'i', 'ी': 'ee', 'ु': 'u', 'ू': 'oo',
  'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au',
};

const DIGITS_NE: Record<string, string> = {
  '०': '0', '१': '1', '२': '2', '३': '3', '४': '4',
  '५': '5', '६': '6', '७': '7', '८': '8', '९': '9',
};

export function nepaliToPhoneticRoman(text: string): string {
  let out = '';
  const chars = Array.from(text);

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const next = chars[i + 1];

    if (DIGITS_NE[ch] !== undefined) {
      out += DIGITS_NE[ch];
      continue;
    }
    if (ch === '।') {
      out += '. ';
      continue;
    }
    if (ch === 'ं' || ch === 'ँ') {
      out += 'n';
      continue;
    }
    if (ch === 'ः') {
      out += 'h';
      continue;
    }
    if (VOWELS[ch]) {
      out += VOWELS[ch];
      continue;
    }
    if (CONSONANTS[ch]) {
      const base = CONSONANTS[ch];
      if (next === '्') {
        out += base;
        i++; // skip halanta
      } else if (next && MATRAS[next]) {
        out += base + MATRAS[next];
        i++; // skip matra
      } else {
        // Schwa deletion at word end for natural Nepali pronunciation
        const isWordEnd = !next || /[\s.,!?;:()\-।]/.test(next);
        out += isWordEnd && out.length > 0 && !/[\s]/.test(out[out.length - 1]) ? base : base + 'a';
      }
      continue;
    }
    if (MATRAS[ch]) {
      out += MATRAS[ch];
      continue;
    }
    if (ch === '्') continue;
    out += ch;
  }

  return out.replace(/\s+/g, ' ').trim();
}

export function translateOfflineFromDictionary(
  text: string,
  from: StudyLanguage,
  to: StudyLanguage
): {
  translatedText: string;
  pronunciation: string;
  exampleSentence: string;
  matched: boolean;
} {
  const trimmed = text.trim();
  const lower = trimmed.toLowerCase().replace(/[?.!।]+$/g, '').trim();
  const cleanNe = trimmed.replace(/[?.!।]+$/g, '').trim();

  // Check custom entries first (fast array scan, usually small)
  const custom = getCustomDictionaryEntries();
  let customEnMap: Map<string, OfflineWordEntry> | null = null;
  let customNeMap: Map<string, OfflineWordEntry> | null = null;
  let customRomanMap: Map<string, OfflineWordEntry> | null = null;
  if (custom.length > 0) {
    customEnMap = new Map();
    customNeMap = new Map();
    customRomanMap = new Map();
    for (const c of custom) {
      indexEntry(c, customEnMap, customNeMap, customRomanMap);
    }
  }

  const findByEn = (k: string): OfflineWordEntry | undefined =>
    customEnMap?.get(k) || EN_MAP.get(k);
  const findByNeOrRoman = (neKey: string, romanKey: string): OfflineWordEntry | undefined =>
    customNeMap?.get(neKey) ||
    NE_MAP.get(neKey) ||
    customRomanMap?.get(romanKey) ||
    ROMAN_MAP.get(romanKey);

  // 1. Exact word / phrase match (O(1) instant!)
  if (from === 'en' && to === 'ne') {
    const hit = findByEn(lower);
    if (hit) {
      return {
        translatedText: hit.ne,
        pronunciation: hit.roman,
        exampleSentence: `"${hit.en}" = "${hit.ne}" (${hit.roman})`,
        matched: true,
      };
    }
  } else if (from === 'ne' && to === 'en') {
    const hit = findByNeOrRoman(cleanNe, lower);
    if (hit) {
      return {
        translatedText: hit.en,
        pronunciation: hit.en,
        exampleSentence: `"${hit.ne}" means "${hit.en}" in English.`,
        matched: true,
      };
    }
  }

  // 2. Multi-word phrase / word-by-word offline translation
  if (from === 'en' && to === 'ne') {
    const words = trimmed.split(/\s+/);
    let hits = 0;
    const translated = words.map((raw) => {
      const clean = raw.toLowerCase().replace(/[^a-z'-]/g, '');
      const hit = findByEn(clean) || (clean.endsWith('s') ? findByEn(clean.slice(0, -1)) : undefined);
      if (hit) {
        hits++;
        return hit.ne.split('/')[0].trim();
      }
      return raw;
    });
    if (hits > 0) {
      const joined = translated.join(' ');
      return {
        translatedText: joined,
        pronunciation: nepaliToPhoneticRoman(joined),
        exampleSentence: 'Offline dictionary translation (connect internet for full sentence translation).',
        matched: true,
      };
    }
  } else if (from === 'ne' && to === 'en') {
    const words = trimmed.split(/\s+/);
    let hits = 0;
    const translated = words.map((raw) => {
      const clean = raw.replace(/[।?!,]/g, '').trim();
      const hit = findByNeOrRoman(clean, clean.toLowerCase());
      if (hit) {
        hits++;
        return hit.en.toLowerCase();
      }
      return raw;
    });
    if (hits > 0) {
      const joined = translated.join(' ');
      return {
        translatedText: joined.charAt(0).toUpperCase() + joined.slice(1),
        pronunciation: joined,
        exampleSentence: 'Offline dictionary translation (connect internet for full sentence translation).',
        matched: true,
      };
    }
  }

  return {
    translatedText:
      to === 'ne'
        ? `"${trimmed}" — अफलाइन शब्दकोशमा सीधा भेटिएन। इन्टरनेट जोड्नुहोस् वा तलको A–Z Offline Dictionary मा खोज्नुहोस्।`
        : `"${trimmed}" — Not found in offline dictionary. Connect internet for online translation or browse the A–Z Offline Dictionary below.`,
    pronunciation: to === 'en' ? nepaliToPhoneticRoman(trimmed) : '',
    exampleSentence: '',
    matched: false,
  };
}
