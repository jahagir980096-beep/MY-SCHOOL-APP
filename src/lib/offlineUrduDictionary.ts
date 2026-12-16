export type UrduCategory =
  | 'Daily & Greetings'
  | 'School & Education'
  | 'Family & People'
  | 'Food & Home'
  | 'Nature & Science'
  | 'Time, Numbers & Colors'
  | 'Common Verbs & Phrases';

export const URDU_CATEGORIES: UrduCategory[] = [
  'Daily & Greetings',
  'School & Education',
  'Family & People',
  'Food & Home',
  'Nature & Science',
  'Time, Numbers & Colors',
  'Common Verbs & Phrases',
];

export interface OfflineUrduEntry {
  ur: string;
  roman: string;
  en: string;
  ne: string;
  category: UrduCategory;
}

type CompactUrduRow = [string, string, string, string]; // [ur, roman, en, ne]

const URDU_GROUPS: Array<{ category: UrduCategory; rows: CompactUrduRow[] }> = [
  {
    category: 'Daily & Greetings',
    rows: [
      ['السلام علیکم', 'Assalam-o-Alaikum', 'Peace be upon you / Hello', 'नमस्ते / शान्ति होस्'],
      ['وعلیکم السلام', 'Wa-Alaikum-Assalam', 'And peace be upon you', 'नमस्ते (जवाफ)'],
      ['آداب', 'Aadaab', 'Respectful greeting', 'आदरणीय नमस्कार'],
      ['صبح بخیر', 'Subah Bakhair', 'Good morning', 'शुभ प्रभात'],
      ['شام بخیر', 'Shaam Bakhair', 'Good evening', 'शुभ सन्ध्या'],
      ['شب بخیر', 'Shab Bakhair', 'Good night', 'शुभ रात्रि'],
      ['خدا حافظ', 'Khuda Hafiz', 'Goodbye', 'बिदा / फेरि भेटौँला'],
      ['اللہ حافظ', 'Allah Hafiz', 'May God protect you / Bye', 'ईश्वरले रक्षा गरून् / बिदा'],
      ['شکریہ', 'Shukriya', 'Thank you', 'धन्यवाद'],
      ['بہت شکریہ', 'Bahut Shukriya', 'Thank you very much', 'धेरै धन्यवाद'],
      ['مہربانی', 'Meherbani', 'Kindness / Please', 'कृपया / दया'],
      ['براہ کرم', 'Barah-e-Karam', 'Please', 'कृपया'],
      ['معاف کیجیے', 'Maaf Kijiye', 'Excuse me / Sorry', 'माफ गर्नुहोस्'],
      ['خوش آمدید', 'Khush Aamdeed', 'Welcome', 'स्वागत छ'],
      ['جی ہاں', 'Jee Haan', 'Yes (polite)', 'हजुर / हो'],
      ['جی نہیں', 'Jee Nahin', 'No (polite)', 'होइन / अहँ'],
      ['ٹھیک ہے', 'Theek Hai', 'Okay / Fine', 'ठीक छ'],
      ['آپ کیسے ہیں؟', 'Aap Kaise Hain?', 'How are you?', 'तपाईंलाई कस्तो छ?'],
      ['میں ٹھیک ہوں', 'Main Theek Hoon', 'I am fine', 'म ठीक छु'],
      ['آپ کا نام کیا ہے؟', 'Aap Ka Naam Kya Hai?', 'What is your name?', 'तपाईंको नाम के हो?'],
      ['میرا نام', 'Mera Naam', 'My name is', 'मेरो नाम'],
      ['کوئی بات نہیں', 'Koi Baat Nahin', 'No problem / Never mind', 'केही फरक पर्दैन'],
      ['مبارک ہو', 'Mubarak Ho', 'Congratulations', 'बधाई छ'],
      ['خوشی', 'Khushi', 'Happiness / Joy', 'खुसी'],
      ['محبت', 'Mohabbat', 'Love / Affection', 'माया / प्रेम'],
      ['امن', 'Aman', 'Peace', 'शान्ति'],
      ['امید', 'Umeed', 'Hope', 'आशा'],
      ['سچ', 'Sach', 'Truth', 'सत्य'],
      ['جھوٹ', 'Jhooth', 'Lie / Falsehood', 'झूट'],
      ['عزت', 'Izzat', 'Respect / Honor', 'सम्मान / इज्जत'],
      ['مدد', 'Madad', 'Help', 'मद्दत'],
      ['دعا', 'Dua', 'Prayer / Blessing', 'प्रार्थना / आशीर्वाद'],
      ['صبر', 'Sabr', 'Patience', 'धैर्य'],
      ['ہمت', 'Himmat', 'Courage', 'हिम्मत / साहस'],
      ['کامیابی', 'Kamyabi', 'Success', 'सफलता'],
      ['محنت', 'Mehnat', 'Hard work', 'मिहिनेत'],
      ['آرام', 'Aaraam', 'Rest / Comfort', 'आराम'],
      ['سفر', 'Safar', 'Journey / Travel', 'यात्रा'],
      ['خواب', 'Khwaab', 'Dream', 'सपना'],
      ['یاد', 'Yaad', 'Memory', 'सम्झना'],
    ],
  },
  {
    category: 'School & Education',
    rows: [
      ['اسکول', 'School', 'School', 'विद्यालय'],
      ['مدرسہ', 'Madrasa', 'School / Academy', 'पाठशाला / विद्यालय'],
      ['کتاب', 'Kitaab', 'Book', 'किताब / पुस्तक'],
      ['کتابیں', 'Kitaabein', 'Books', 'किताबहरू'],
      ['صفحہ', 'Safha', 'Page', 'पृष्ठ / पेज'],
      ['سبق', 'Sabaq', 'Lesson / Chapter', 'पाठ'],
      ['باب', 'Baab', 'Chapter', 'अध्याय'],
      ['استاد', 'Ustaad', 'Teacher (male)', 'शिक्षक'],
      ['استانی', 'Ustaani', 'Teacher (female)', 'शिक्षिका'],
      ['طالب علم', 'Taalib-e-Ilm', 'Student', 'विद्यार्थी'],
      ['جماعت', 'Jamaat', 'Class / Grade', 'कक्षा'],
      ['کمرہ جماعت', 'Kamra-e-Jamaat', 'Classroom', 'कक्षाकोठा'],
      ['قلم', 'Qalam', 'Pen', 'कलम'],
      ['پنسل', 'Pencil', 'Pencil', 'सिसाकलम'],
      ['کاپی', 'Copy', 'Notebook', 'कापी'],
      ['بستہ', 'Basta', 'School bag', 'झोला'],
      ['تختہ سیاہ', 'Takhta-e-Siyah', 'Blackboard', 'कालोपाटी'],
      ['سوال', 'Sawaal', 'Question', 'प्रश्न'],
      ['جواب', 'Jawaab', 'Answer', 'उत्तर'],
      ['امتحان', 'Imtihaan', 'Exam / Examination', 'परीक्षा'],
      ['نتیجہ', 'Nateeja', 'Result', 'नतिजा'],
      ['نمبر', 'Number', 'Marks / Score', 'अङ्क'],
      ['علم', 'Ilm', 'Knowledge', 'ज्ञान'],
      ['تعلیم', 'Taleem', 'Education', 'शिक्षा'],
      ['پڑھائی', 'Parhai', 'Study / Reading', 'पढाइ'],
      ['لکھائی', 'Likhai', 'Writing', 'लेखाइ'],
      ['ہوم ورک', 'Homework', 'Homework', 'गृहकार्य'],
      ['لغت', 'Lughat', 'Dictionary', 'शब्दकोश'],
      ['لفظ', 'Lafz', 'Word', 'शब्द'],
      ['جملہ', 'Jumla', 'Sentence', 'वाक्य'],
      ['معنی', 'Maani', 'Meaning', 'अर्थ'],
      ['زبان', 'Zabaan', 'Language / Tongue', 'भाषा'],
      ['قواعد', 'Qawaid', 'Grammar', 'व्याकरण'],
      ['کہانی', 'Kahani', 'Story', 'कथा'],
      ['نظم', 'Nazm', 'Poem', 'कविता'],
      ['مضمون', 'Mazmoon', 'Essay / Subject', 'निबन्ध / विषय'],
      ['حساب', 'Hisaab', 'Mathematics / Account', 'गणित / हिसाब'],
      ['ریاضی', 'Riyazi', 'Mathematics', 'गणित'],
      ['سائنس', 'Science', 'Science', 'विज्ञान'],
      ['تاریخ', 'Taareekh', 'History / Date', 'इतिहास / मिति'],
      ['جغرافیہ', 'Jughrafiya', 'Geography', 'भूगोल'],
      ['نقشہ', 'Naqsha', 'Map', 'नक्सा'],
      ['کتب خانہ', 'Kutub Khana', 'Library', 'पुस्तकालय'],
      ['چھٹی', 'Chhutti', 'Holiday / Leave', 'बिदा'],
      ['حاضری', 'Haaziri', 'Attendance', 'हाजिरी'],
      ['انعام', 'Inaam', 'Prize / Award', 'पुरस्कार'],
      ['سمجھ', 'Samajh', 'Understanding', 'बुझाइ'],
      ['مشق', 'Mashq', 'Practice / Exercise', 'अभ्यास'],
      ['غلطی', 'Ghalti', 'Mistake', 'गल्ती'],
      ['درست', 'Durust', 'Correct / Right', 'सही / ठीक'],
    ],
  },
  {
    category: 'Family & People',
    rows: [
      ['خاندان', 'Khandaan', 'Family', 'परिवार'],
      ['والد', 'Waalid', 'Father', 'बुबा'],
      ['ابو', 'Abbu', 'Dad / Father', 'बुबा'],
      ['والدہ', 'Waalida', 'Mother', 'आमा'],
      ['امی', 'Ammi', 'Mom / Mother', 'आमा'],
      ['والدین', 'Waalidain', 'Parents', 'अभिभावक'],
      ['بھائی', 'Bhai', 'Brother', 'दाजु / भाइ'],
      ['بہن', 'Behen', 'Sister', 'दिदी / बहिनी'],
      ['بیٹا', 'Beta', 'Son', 'छोरा'],
      ['بیٹی', 'Beti', 'Daughter', 'छोरी'],
      ['بچہ', 'Bachcha', 'Child', 'बच्चा'],
      ['بچے', 'Bachche', 'Children', 'बालबालिका'],
      ['دادا', 'Dada', 'Grandfather (paternal)', 'हजुरबुबा'],
      ['دادی', 'Dadi', 'Grandmother (paternal)', 'हजुरआमा'],
      ['نانا', 'Nana', 'Grandfather (maternal)', 'मावली हजुरबुबा'],
      ['نانی', 'Nani', 'Grandmother (maternal)', 'मावली हजुरआमा'],
      ['چچا', 'Chacha', 'Uncle (father’s brother)', 'काका'],
      ['ماموں', 'Mamu', 'Uncle (mother’s brother)', 'मामा'],
      ['خالہ', 'Khala', 'Aunt (mother’s sister)', 'सानीमा'],
      ['دوست', 'Dost', 'Friend', 'साथी'],
      ['سہیلی', 'Saheli', 'Female friend', 'साथी (केटी)'],
      ['پڑوسی', 'Parosi', 'Neighbor', 'छिमेकी'],
      ['مہمان', 'Mehmaan', 'Guest', 'पाहुना'],
      ['انسان', 'Insaan', 'Human / Person', 'मानिस'],
      ['آدمی', 'Aadmi', 'Man', 'पुरुष'],
      ['عورت', 'Aurat', 'Woman', 'महिला'],
      ['لڑکا', 'Larka', 'Boy', 'केटा'],
      ['لڑکی', 'Larki', 'Girl', 'केटी'],
      ['ڈاکٹر', 'Doctor', 'Doctor', 'डाक्टर'],
      ['کسان', 'Kisaan', 'Farmer', 'किसान'],
      ['مزدور', 'Mazdoor', 'Worker / Laborer', 'मजदुर'],
      ['بادشاہ', 'Baadshah', 'King', 'राजा'],
      ['ملکہ', 'Malika', 'Queen', 'रानी'],
      ['قوم', 'Qaum', 'Nation', 'राष्ट्र'],
      ['ملک', 'Mulk', 'Country', 'देश'],
      ['شہر', 'Shehar', 'City', 'सहर'],
      ['گاؤں', 'Gaon', 'Village', 'गाउँ'],
      ['لوگ', 'Log', 'People', 'मानिसहरू'],
    ],
  },
  {
    category: 'Food & Home',
    rows: [
      ['گھر', 'Ghar', 'House / Home', 'घर'],
      ['کمرہ', 'Kamra', 'Room', 'कोठा'],
      ['دروازہ', 'Darwaza', 'Door', 'ढोका'],
      ['کھڑکی', 'Khirki', 'Window', 'झ्याल'],
      ['دیوار', 'Deewar', 'Wall', 'भित्ता'],
      ['چھت', 'Chhat', 'Roof / Ceiling', 'छत'],
      ['فرش', 'Farsh', 'Floor', 'भुइँ'],
      ['باورچی خانہ', 'Bawarchi Khana', 'Kitchen', 'भान्साकोठा'],
      ['بستر', 'Bistar', 'Bed', 'ओछ्यान'],
      ['کرسی', 'Kursi', 'Chair', 'कुर्सी'],
      ['میز', 'Mez', 'Table', 'टेबल'],
      ['کپڑے', 'Kapray', 'Clothes', 'लुगा'],
      ['جوتے', 'Jootay', 'Shoes', 'जुत्ता'],
      ['پانی', 'Paani', 'Water', 'पानी'],
      ['کھانا', 'Khaana', 'Food / Meal', 'खाना'],
      ['روٹی', 'Roti', 'Bread / Flatbread', 'रोटी'],
      ['چاول', 'Chaawal', 'Rice', 'चामल / भात'],
      ['دال', 'Daal', 'Lentils', 'दाल'],
      ['سبزی', 'Sabzi', 'Vegetable', 'तरकारी'],
      ['پھل', 'Phal', 'Fruit', 'फलफूल'],
      ['سیب', 'Seb', 'Apple', 'स्याउ'],
      ['آم', 'Aam', 'Mango', 'आँप'],
      ['کیلا', 'Kela', 'Banana', 'केरा'],
      ['انگور', 'Angoor', 'Grapes', 'अङ्गुर'],
      ['سنترا', 'Santra', 'Orange', 'सुन्तला'],
      ['دودھ', 'Doodh', 'Milk', 'दूध'],
      ['چائے', 'Chai', 'Tea', 'चिया'],
      ['چینی', 'Cheeni', 'Sugar', 'चिनी'],
      ['نمک', 'Namak', 'Salt', 'नुन'],
      ['شہد', 'Shehad', 'Honey', 'मह'],
      ['انڈہ', 'Anda', 'Egg', 'अण्डा'],
      ['مچھلی', 'Machhli', 'Fish', 'माछा'],
      ['گوشت', 'Gosht', 'Meat', 'मासु'],
      ['مٹھائی', 'Mithai', 'Sweets / Dessert', 'मिठाई'],
      ['ناشتہ', 'Nashta', 'Breakfast', 'बिहानको खाजा'],
      ['بازار', 'Bazaar', 'Market', 'बजार'],
      ['دکان', 'Dukaan', 'Shop', 'पसल'],
      ['پیسہ', 'Paisa', 'Money', 'पैसा'],
    ],
  },
  {
    category: 'Nature & Science',
    rows: [
      ['دنیا', 'Duniya', 'World', 'संसार'],
      ['زمین', 'Zameen', 'Earth / Land', 'पृथ्वी / जमिन'],
      ['آسمان', 'Aasmaan', 'Sky', 'आकाश'],
      ['سورج', 'Sooraj', 'Sun', 'सूर्य / घाम'],
      ['چاند', 'Chaand', 'Moon', 'चन्द्रमा'],
      ['ستارہ', 'Sitara', 'Star', 'तारा'],
      ['بادل', 'Baadal', 'Cloud', 'बादल'],
      ['بارش', 'Baarish', 'Rain', 'वर्षा / पानी'],
      ['برف', 'Barf', 'Snow / Ice', 'हिउँ'],
      ['ہوا', 'Hawa', 'Air / Wind', 'हावा'],
      ['آگ', 'Aag', 'Fire', 'आगो'],
      ['روشنی', 'Roshni', 'Light', 'उज्यालो / प्रकाश'],
      ['اندھیرا', 'Andhera', 'Darkness', 'अँध्यारो'],
      ['پہاڑ', 'Pahaar', 'Mountain', 'पहाड / हिमाल'],
      ['دریا', 'Darya', 'River', 'नदी'],
      ['سمندر', 'Samandar', 'Sea / Ocean', 'समुद्र'],
      ['جھیل', 'Jheel', 'Lake', 'ताल'],
      ['جنگل', 'Jungle', 'Forest', 'जङ्गल'],
      ['باغ', 'Baagh', 'Garden', 'बगैँचा'],
      ['درخت', 'Darakht', 'Tree', 'रूख'],
      ['پودا', 'Pauda', 'Plant', 'बिरुवा'],
      ['پتا', 'Patta', 'Leaf', 'पात'],
      ['پھول', 'Phool', 'Flower', 'फूल'],
      ['گلاب', 'Gulaab', 'Rose', 'गुलाब'],
      ['بیج', 'Beej', 'Seed', 'बीउ'],
      ['مٹی', 'Mitti', 'Soil / Clay', 'माटो'],
      ['پتھر', 'Patthar', 'Stone / Rock', 'ढुङ्गा'],
      ['جانور', 'Jaanwar', 'Animal', 'जनावर'],
      ['پرندہ', 'Parinda', 'Bird', 'चरा'],
      ['گائے', 'Gaaye', 'Cow', 'गाई'],
      ['گھوڑا', 'Ghora', 'Horse', 'घोडा'],
      ['شیر', 'Sher', 'Lion', 'सिंह'],
      ['ہاتھی', 'Haathi', 'Elephant', 'हात्ती'],
      ['بلی', 'Billi', 'Cat', 'बिरालो'],
      ['کتا', 'Kutta', 'Dog', 'कुकुर'],
      ['جسم', 'Jism', 'Body', 'शरीर'],
      ['دل', 'Dil', 'Heart', 'मुटु'],
      ['دماغ', 'Dimaagh', 'Brain / Mind', 'दिमाग'],
      ['آنکھ', 'Aankh', 'Eye', 'आँखा'],
      ['کان', 'Kaan', 'Ear', 'कान'],
      ['ناک', 'Naak', 'Nose', 'नाक'],
      ['ہاتھ', 'Haath', 'Hand', 'हात'],
      ['پاؤں', 'Paaon', 'Foot / Leg', 'खुट्टा'],
      ['صحت', 'Sehat', 'Health', 'स्वास्थ्य'],
      ['توانائی', 'Tawanai', 'Energy', 'ऊर्जा'],
      ['بجلی', 'Bijli', 'Electricity / Lightning', 'बिजुली'],
      ['قوت', 'Quwwat', 'Force / Power', 'बल / शक्ति'],
      ['موسم', 'Mausam', 'Weather / Season', 'मौसम'],
    ],
  },
  {
    category: 'Time, Numbers & Colors',
    rows: [
      ['وقت', 'Waqt', 'Time', 'समय'],
      ['آج', 'Aaj', 'Today', 'आज'],
      ['کل', 'Kal', 'Tomorrow / Yesterday', 'भोलि / हिजो'],
      ['صبح', 'Subah', 'Morning', 'बिहान'],
      ['دوپہر', 'Dopeher', 'Afternoon', 'दिउँसो'],
      ['شام', 'Shaam', 'Evening', 'साँझ'],
      ['رات', 'Raat', 'Night', 'रात'],
      ['دن', 'Din', 'Day', 'दिन'],
      ['ہفتہ', 'Hafta', 'Week / Saturday', 'हप्ता / शनिबार'],
      ['مہینہ', 'Maheena', 'Month', 'महिना'],
      ['سال', 'Saal', 'Year', 'वर्ष'],
      ['گھنٹہ', 'Ghanta', 'Hour', 'घण्टा'],
      ['منٹ', 'Minute', 'Minute', 'मिनेट'],
      ['پیر', 'Peer', 'Monday', 'सोमबार'],
      ['منگل', 'Mangal', 'Tuesday', 'मङ्गलबार'],
      ['بدھ', 'Budh', 'Wednesday', 'बुधबार'],
      ['جمعرات', 'Jumerat', 'Thursday', 'बिहीबार'],
      ['جمعہ', 'Jumma', 'Friday', 'शुक्रबार'],
      ['اتوار', 'Itwaar', 'Sunday', 'आइतबार'],
      ['ایک', 'Ek', 'One (1)', 'एक (१)'],
      ['دو', 'Do', 'Two (2)', 'दुई (२)'],
      ['تین', 'Teen', 'Three (3)', 'तीन (३)'],
      ['چار', 'Chaar', 'Four (4)', 'चार (४)'],
      ['پانچ', 'Paanch', 'Five (5)', 'पाँच (५)'],
      ['چھ', 'Chhay', 'Six (6)', 'छ (६)'],
      ['سات', 'Saat', 'Seven (7)', 'सात (७)'],
      ['آٹھ', 'Aath', 'Eight (8)', 'आठ (८)'],
      ['نو', 'Nau', 'Nine (9)', 'नौ (९)'],
      ['دس', 'Das', 'Ten (10)', 'दस (१०)'],
      ['بیس', 'Bees', 'Twenty (20)', 'बीस (२०)'],
      ['پچاس', 'Pachaas', 'Fifty (50)', 'पचास (५०)'],
      ['سو', 'Sau', 'Hundred (100)', 'सय (१००)'],
      ['ہزار', 'Hazaar', 'Thousand (1000)', 'हजार (१०००)'],
      ['رنگ', 'Rang', 'Color', 'रङ'],
      ['سفید', 'Safed', 'White', 'सेतो'],
      ['کالا', 'Kaala', 'Black', 'कालो'],
      ['لال', 'Laal', 'Red', 'रातो'],
      ['نیلا', 'Neela', 'Blue', 'निलो'],
      ['ہرا', 'Hara', 'Green', 'हरियो'],
      ['پیلا', 'Peela', 'Yellow', 'पहेँलो'],
      ['بھورا', 'Bhoora', 'Brown', 'खैरो'],
      ['گلابی', 'Gulaabi', 'Pink', 'गुलाबी'],
    ],
  },
  {
    category: 'Common Verbs & Phrases',
    rows: [
      ['پڑھنا', 'Parhna', 'To read / study', 'पढ्नु'],
      ['لکھنا', 'Likhna', 'To write', 'लेख्नु'],
      ['بولنا', 'Bolna', 'To speak', 'बोल्नु'],
      ['سننا', 'Sunna', 'To listen / hear', 'सुन्नु'],
      ['دیکھنا', 'Dekhna', 'To see / watch', 'हेर्नु'],
      ['سمجھنا', 'Samajhna', 'To understand', 'बुझ्नु'],
      ['سیکھنا', 'Seekhna', 'To learn', 'सिक्नु'],
      ['سکھانا', 'Sikhana', 'To teach', 'सिकाउनु'],
      ['جاننا', 'Jaanna', 'To know', 'जान्नु'],
      ['سوچنا', 'Sochna', 'To think', 'सोच्नु'],
      ['آنا', 'Aana', 'To come', 'आउनु'],
      ['جانا', 'Jaana', 'To go', 'जानु'],
      ['چلنا', 'Chalna', 'To walk', 'हिँड्नु'],
      ['دوڑنا', 'Daurhna', 'To run', 'दौडनु'],
      ['بیٹھنا', 'Baithna', 'To sit', 'बस्नु'],
      ['اٹھنا', 'Uthna', 'To wake up / stand', 'उठ्नु'],
      ['سونا', 'Sona', 'To sleep', 'सुत्नु'],
      ['کھانا کھانا', 'Khaana Khaana', 'To eat food', 'खाना खानु'],
      ['پینا', 'Peena', 'To drink', 'पिउनु'],
      ['کھیلنا', 'Khelna', 'To play', 'खेल्नु'],
      ['کام کرنا', 'Kaam Karna', 'To work', 'काम गर्नु'],
      ['دینا', 'Dena', 'To give', 'दिनु'],
      ['لینا', 'Lena', 'To take', 'लिनु'],
      ['خریدنا', 'Khareedna', 'To buy', 'किन्नु'],
      ['بیچنا', 'Bechna', 'To sell', 'बेच्नु'],
      ['کھولنا', 'Kholna', 'To open', 'खोल्नु'],
      ['بند کرنا', 'Band Karna', 'To close', 'बन्द गर्नु'],
      ['ہنسنا', 'Hansna', 'To laugh', 'हाँस्नु'],
      ['رونا', 'Rona', 'To cry', 'रुनु'],
      ['میں طالب علم ہوں', 'Main Taalib-e-Ilm Hoon', 'I am a student', 'म विद्यार्थी हुँ'],
      ['میں روز اسکول جاتا ہوں', 'Main Roz School Jaata Hoon', 'I go to school every day', 'म हरेक दिन विद्यालय जान्छु'],
      ['یہ میری کتاب ہے', 'Yeh Meri Kitaab Hai', 'This is my book', 'यो मेरो किताब हो'],
      ['مجھے سمجھ آ گیا', 'Mujhe Samajh Aa Gaya', 'I understood', 'मैले बुझेँ'],
      ['براہ کرم دوبارہ بتائیں', 'Barah-e-Karam Dobara Batayein', 'Please explain again', 'कृपया फेरि बुझाउनुहोस्'],
      ['پڑھنا اچھی عادت ہے', 'Parhna Achhi Aadat Hai', 'Reading is a good habit', 'पढ्नु राम्रो बानी हो'],
      ['علم بڑی دولت ہے', 'Ilm Badi Daulat Hai', 'Knowledge is great wealth', 'ज्ञान ठूलो सम्पत्ति हो'],
      ['وقت قیمتی ہے', 'Waqt Qeemti Hai', 'Time is precious', 'समय अमूल्य छ'],
      ['صاف ستھرا رہیں', 'Saaf Suthra Rahein', 'Stay clean and tidy', 'सफा र स्वच्छ रहनुहोस्'],
      ['بڑوں کا ادب کرو', 'Badon Ka Adab Karo', 'Respect your elders', 'ठूलाबडाको सम्मान गर'],
      ['سچ بولو', 'Sach Bolo', 'Speak the truth', 'सत्य बोल'],
    ],
  },
];

export const OFFLINE_URDU_DICTIONARY: OfflineUrduEntry[] = (() => {
  const seen = new Set<string>();
  const out: OfflineUrduEntry[] = [];
  for (const group of URDU_GROUPS) {
    for (const [ur, roman, en, ne] of group.rows) {
      const key = `${ur.trim()}||${en.trim().toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({
        ur: ur.trim(),
        roman: roman.trim(),
        en: en.trim(),
        ne: ne.trim(),
        category: group.category,
      });
    }
  }
  return out;
})();

const CUSTOM_URDU_KEY = 'smart_school_custom_urdu_dict_v1';

export function loadCustomUrduEntries(): OfflineUrduEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_URDU_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (x): x is OfflineUrduEntry =>
        Boolean(x) &&
        typeof x === 'object' &&
        typeof (x as OfflineUrduEntry).ur === 'string' &&
        typeof (x as OfflineUrduEntry).en === 'string'
    );
  } catch {
    return [];
  }
}

export function addCustomUrduEntry(entry: {
  ur: string;
  roman?: string;
  en: string;
  ne?: string;
  category?: UrduCategory;
}): OfflineUrduEntry | null {
  const ur = entry.ur.trim();
  const en = entry.en.trim();
  if (!ur || !en) return null;

  const item: OfflineUrduEntry = {
    ur,
    roman: (entry.roman || en).trim(),
    en,
    ne: (entry.ne || en).trim(),
    category: entry.category || 'Daily & Greetings',
  };

  const existing = loadCustomUrduEntries();
  const deduped = [
    item,
    ...existing.filter((x) => !(x.ur === item.ur && x.en.toLowerCase() === item.en.toLowerCase())),
  ];

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CUSTOM_URDU_KEY, JSON.stringify(deduped));
    } catch {
      // ignore quota errors
    }
  }
  return item;
}

export function getAllOfflineUrduEntries(): OfflineUrduEntry[] {
  const custom = loadCustomUrduEntries();
  if (custom.length === 0) return OFFLINE_URDU_DICTIONARY;
  const seen = new Set<string>();
  const merged: OfflineUrduEntry[] = [];
  for (const item of [...custom, ...OFFLINE_URDU_DICTIONARY]) {
    const k = `${item.ur}||${item.en.toLowerCase()}`;
    if (seen.has(k)) continue;
    seen.add(k);
    merged.push(item);
  }
  return merged;
}
