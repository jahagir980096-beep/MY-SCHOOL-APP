import type { ConstitutionPart, ConstitutionSchedule } from './nepalSambidhanTypes';

export const NEPAL_CONSTITUTION_META = {
  titleNe: 'नेपालको संविधान (२०७२)',
  titleEn: 'Constitution of Nepal (2015 / 2072 B.S.)',
  promulgatedNe: '२०७२ साल असोज ३ गते (20 September 2015)',
  totalParts: 35,
  totalArticles: 308,
  totalSchedules: 9,
  disclaimerNe:
    'यो संविधान सङ्ग्रह शैक्षिक, नागरिक सचेतना र प्रारम्भिक कानुनी खोजका लागि तयार गरिएको हो। आधिकारिक अदालती प्रयोजनका लागि नेपाल कानुन आयोग / राजपत्रको मूल पाठ हेर्नुहोस् र गम्भीर मुद्दामा दर्तावाल अधिवक्ता (वकिल) सँग परामर्श लिनुहोस्।',
  disclaimerEn:
    'This constitution reference is prepared for civic education and preliminary legal research. For official court filings, consult the Nepal Law Commission / Nepal Gazette text and a licensed advocate.',
};

export const NEPAL_PREAMBLE = {
  titleNe: 'प्रस्तावना',
  titleEn: 'Preamble',
  textNe:
    'हामी सार्वभौमसत्तासम्पन्न नेपाली जनता; नेपालको स्वतन्त्रता, सार्वभौमिकता, भौगोलिक अखण्डता, राष्ट्रिय एकता, स्वाधीनता र स्वाभिमानलाई अक्षुण्ण राखी जनताको सार्वभौम अधिकार, स्वायत्तता र स्वशासनको अधिकारलाई आत्मसात् गर्दै; राष्ट्रहित, लोकतन्त्र र अग्रगामी परिवर्तनका लागि नेपाली जनताले पटक–पटक गर्दै आएका ऐतिहासिक जनआन्दोलन, सशस्त्र संघर्ष, त्याग र बलिदानको गौरवपूर्ण इतिहासलाई स्मरण एवं सहिदहरू तथा बेपत्ता र पीडित नागरिकहरूलाई सम्मान गर्दै; सामन्ती, निरंकुश, केन्द्रीकृत र एकात्मक राज्यव्यवस्थाले सृजना गरेका सबै प्रकारका विभेद र उत्पीडनको अन्त्य गर्दै; बहुजातीय, बहुभाषिक, बहुधार्मिक, बहुसांस्कृतिक तथा भौगोलिक विविधतायुक्त विशेषतालाई आत्मसात् गरी विविधताबीचको एकता, सामाजिक सांस्कृतिक ऐक्यबद्धता, सहिष्णुता र सद्भावलाई संरक्षण एवं प्रवर्द्धन गर्दै; वर्गीय, जातीय, क्षेत्रीय, भाषिक, धार्मिक, लैङ्गिक विभेद र सबै प्रकारका जातीय छुवाछूतको अन्त्य गरी आर्थिक समानता, समृद्धि र सामाजिक न्याय सुनिश्चित गर्न समानुपातिक समावेशी र सहभागितामूलक सिद्धान्तका आधारमा समतामूलक समाजको निर्माण गर्ने संकल्प गर्दै; जनताको प्रतिस्पर्धात्मक बहुदलीय लोकतान्त्रिक शासन प्रणाली, नागरिक स्वतन्त्रता, मौलिक अधिकार, मानव अधिकार, बालिग मताधिकार, आवधिक निर्वाचन, पूर्ण प्रेस स्वतन्त्रता तथा स्वतन्त्र, निष्पक्ष र सक्षम न्यायपालिका र कानुनी राज्यको अवधारणा लगायतका लोकतान्त्रिक मूल्य र मान्यतामा आधारित समाजवादप्रति प्रतिबद्ध रही समृद्ध राष्ट्र निर्माण गर्न; संघीय लोकतान्त्रिक गणतन्त्रात्मक शासन व्यवस्थाको माध्यमद्वारा दिगो शान्ति, सुशासन, विकास र समृद्धिको आकांक्षा पूरा गर्न संविधान सभाबाट पारित गरी यो संविधान जारी गर्दछौँ।',
  textEn:
    'We, the Sovereign People of Nepal, internalizing the people’s sovereign right and right to autonomy and self-rule, while keeping intact the independence, sovereignty, geographical integrity, national unity, freedom and dignity of Nepal; remembering the glorious history of historic people’s movements, armed conflict, dedication and sacrifice; ending all forms of discrimination and oppression created by the feudalistic, autocratic, centralized and unitary state system; protecting and promoting unity in diversity, social and cultural solidarity, tolerance and harmony; resolving to build an egalitarian society founded on proportional, inclusive and participatory principles to ensure economic equality, prosperity and social justice by eliminating class, caste, regional, linguistic, religious and gender discrimination and untouchability; committed to socialism based on democratic norms including competitive multiparty democratic governance, civil liberties, fundamental rights, human rights, adult franchise, periodic elections, full press freedom, independent, impartial and competent judiciary and the rule of law; do hereby pass and promulgate this Constitution through the Constituent Assembly to fulfill the aspirations for sustainable peace, good governance, development and prosperity through the federal democratic republican system of governance.',
};

export const NEPAL_CONSTITUTION_PARTS: ConstitutionPart[] = [
  { part: 1, titleNe: 'प्रारम्भिक', titleEn: 'Preliminary', articleStart: 1, articleEnd: 9, summaryNe: 'मूल कानुन, सार्वभौमसत्ता, राष्ट्र, भाषा, झण्डा, राष्ट्रिय गान र राजधानीसम्बन्धी आधारभूत व्यवस्था।' },
  { part: 2, titleNe: 'नागरिकता', titleEn: 'Citizenship', articleStart: 10, articleEnd: 15, summaryNe: 'वंशज, अङ्गीकृत, गैरआवासीय नेपाली नागरिकता र पहिचान सहितको नागरिकतासम्बन्धी अधिकार।' },
  { part: 3, titleNe: 'मौलिक हक र कर्तव्य', titleEn: 'Fundamental Rights and Duties', articleStart: 16, articleEnd: 48, summaryNe: 'नागरिकका ३१ वटा मौलिक हक (धारा १६–४६), कार्यान्वयन र नागरिकका कर्तव्य (धारा ४८)।' },
  { part: 4, titleNe: 'राज्यका निर्देशक सिद्धान्त, नीति तथा दायित्व', titleEn: 'Directive Principles, Policies and Obligations of the State', articleStart: 49, articleEnd: 55, summaryNe: 'राज्यले अपनाउने सामाजिक, आर्थिक, विकास, न्याय र अन्तर्राष्ट्रिय नीतिका मार्गदर्शन।' },
  { part: 5, titleNe: 'राज्यको संरचना र राज्यशक्तिको बाँडफाँड', titleEn: 'Structure of State and Distribution of State Power', articleStart: 56, articleEnd: 60, summaryNe: 'संघ, प्रदेश र स्थानीय गरी तीन तहको संरचना तथा अधिकार र राजस्व बाँडफाँड।' },
  { part: 6, titleNe: 'राष्ट्रपति र उपराष्ट्रपति', titleEn: 'President and Vice-President', articleStart: 61, articleEnd: 73, summaryNe: 'राष्ट्रपति र उपराष्ट्रपतिको निर्वाचन, योग्यता, पदावधि, काम, कर्तव्य र अधिकार।' },
  { part: 7, titleNe: 'संघीय कार्यपालिका', titleEn: 'Federal Executive', articleStart: 74, articleEnd: 82, summaryNe: 'मन्त्रिपरिषद् गठन, प्रधानमन्त्रीको नियुक्ति, विश्वासको मत र संघीय सरकार सञ्चालन।' },
  { part: 8, titleNe: 'संघीय व्यवस्थापिका', titleEn: 'Federal Legislature', articleStart: 83, articleEnd: 114, summaryNe: 'प्रतिनिधि सभा, राष्ट्रिय सभा, कानुन निर्माण प्रक्रिया र संसदीय विशेषाधिकार।' },
  { part: 9, titleNe: 'संघीय व्यवस्थापन कार्यविधि', titleEn: 'Federal Legislative Procedures', articleStart: 115, articleEnd: 125, summaryNe: 'विधेयक दर्ता, पारित प्रक्रिया, प्रमाणीकरण, अध्यादेश र संसदको वित्तीय नियन्त्रण।' },
  { part: 10, titleNe: 'संघीय आर्थिक कार्यप्रणाली', titleEn: 'Federal Financial Procedures', articleStart: 126, articleEnd: 125, summaryNe: 'संघीय संचित कोष, कर लगाउने, बजेट, विनियोजन ऐन र आकस्मिक कोष।' },
  { part: 11, titleNe: 'न्यायपालिका', titleEn: 'Judiciary', articleStart: 126, articleEnd: 156, summaryNe: 'सर्वोच्च, उच्च र जिल्ला अदालत, रिट क्षेत्राधिकार, न्याय परिषद् र संवैधानिक इजलास।' },
  { part: 12, titleNe: 'महान्यायाधिवक्ता', titleEn: 'Attorney General', articleStart: 157, articleEnd: 161, summaryNe: 'नेपाल सरकारको मुख्य कानुनी सल्लाहकार, फौजदारी मुद्दा अभियोजन र प्रदेश मुख्य न्यायाधिवक्ता।' },
  { part: 13, titleNe: 'प्रदेश कार्यपालिका', titleEn: 'State Executive', articleStart: 162, articleEnd: 174, summaryNe: 'प्रदेश प्रमुख, मुख्यमन्त्री, प्रदेश मन्त्रिपरिषद् र प्रदेश सरकार सञ्चालन।' },
  { part: 14, titleNe: 'प्रदेश व्यवस्थापिका', titleEn: 'State Legislature', articleStart: 175, articleEnd: 196, summaryNe: 'प्रदेश सभा गठन, सदस्यता, अधिवेशन र प्रदेशस्तरीय कानुन निर्माण।' },
  { part: 15, titleNe: 'प्रदेश व्यवस्थापन कार्यविधि', titleEn: 'State Legislative Procedures', articleStart: 197, articleEnd: 202, summaryNe: 'प्रदेश विधेयक प्रस्तुत गर्ने, पारित गर्ने र प्रमाणीकरण तथा अध्यादेश व्यवस्था।' },
  { part: 16, titleNe: 'प्रदेश आर्थिक कार्यप्रणाली', titleEn: 'State Financial Procedures', articleStart: 203, articleEnd: 213, summaryNe: 'प्रदेश संचित कोष, प्रदेश बजेट, कर संकलन र आर्थिक नियन्त्रण।' },
  { part: 17, titleNe: 'स्थानीय कार्यपालिका', titleEn: 'Local Executive', articleStart: 214, articleEnd: 220, summaryNe: 'गाउँपालिका, नगरपालिका, न्यायिक समिति (धारा २१७) र जिल्ला समन्वय समिति।' },
  { part: 18, titleNe: 'स्थानीय व्यवस्थापिका', titleEn: 'Local Legislature', articleStart: 221, articleEnd: 227, summaryNe: 'गाउँ सभा, नगर सभा र स्थानीय ऐन–नियम निर्माण प्रक्रिया।' },
  { part: 19, titleNe: 'स्थानीय आर्थिक कार्यप्रणाली', titleEn: 'Local Financial Procedures', articleStart: 228, articleEnd: 230, summaryNe: 'स्थानीय कर, स्थानीय संचित कोष र वार्षिक राजस्व–व्यय अनुमान।' },
  { part: 20, titleNe: 'संघ, प्रदेश र स्थानीय तहबीच अन्तरसम्बन्ध', titleEn: 'Interrelations between Federation, State and Local Level', articleStart: 231, articleEnd: 237, summaryNe: 'सहकारिता, सहअस्तित्व र समन्वयको सिद्धान्त, अन्तरप्रदेश परिषद र विवाद समाधान।' },
  { part: 21, titleNe: 'अख्तियार दुरुपयोग अनुसन्धान आयोग', titleEn: 'Commission for the Investigation of Abuse of Authority', articleStart: 238, articleEnd: 239, summaryNe: 'भ्रष्टाचार र सार्वजनिक पदको दुरुपयोग विरुद्ध अनुसन्धान तथा मुद्दा दायर।' },
  { part: 22, titleNe: 'महालेखा परीक्षक', titleEn: 'Auditor General', articleStart: 240, articleEnd: 241, summaryNe: 'तीनवटै तहका सरकारी कार्यालय र सार्वजनिक निकायको लेखापरीक्षण।' },
  { part: 23, titleNe: 'लोक सेवा आयोग', titleEn: 'Public Service Commission', articleStart: 242, articleEnd: 244, summaryNe: 'निजामती सेवा र सरकारी पदका लागि निष्पक्ष परीक्षा र प्रदेश लोक सेवा आयोग।' },
  { part: 24, titleNe: 'निर्वाचन आयोग', titleEn: 'Election Commission', articleStart: 245, articleEnd: 247, summaryNe: 'स्वतन्त्र, निष्पक्ष निर्वाचन सञ्चालन, मतदाता नामावली र दल दर्ता।' },
  { part: 25, titleNe: 'राष्ट्रिय मानव अधिकार आयोग', titleEn: 'National Human Rights Commission', articleStart: 248, articleEnd: 249, summaryNe: 'मानव अधिकार उल्लंघनको छानबिन, संरक्षण र सरकारलाई सिफारिस।' },
  { part: 26, titleNe: 'राष्ट्रिय प्राकृतिक स्रोत तथा वित्त आयोग', titleEn: 'National Natural Resources and Fiscal Commission', articleStart: 250, articleEnd: 251, summaryNe: 'राजस्व बाँडफाँड, अनुदान सूत्र र प्राकृतिक स्रोतको समन्यायिक उपयोग।' },
  { part: 27, titleNe: 'अन्य आयोगहरू', titleEn: 'Other Commissions', articleStart: 252, articleEnd: 265, summaryNe: 'महिला, दलित, समावेशी, आदिवासी जनजाति, मधेशी, थारू र मुस्लिम आयोग।' },
  { part: 28, titleNe: 'राष्ट्रिय सुरक्षा सम्बन्धी व्यवस्था', titleEn: 'Provisions Relating to National Security', articleStart: 266, articleEnd: 268, summaryNe: 'राष्ट्रिय सुरक्षा परिषद्, नेपाली सेना, नेपाल प्रहरी र सशस्त्र प्रहरी बल।' },
  { part: 29, titleNe: 'राजनीतिक दल सम्बन्धी व्यवस्था', titleEn: 'Provisions Relating to Political Parties', articleStart: 269, articleEnd: 272, summaryNe: 'राजनीतिक दलको गठन, दर्ता, प्रतिबन्ध निषेध र आन्तरिक लोकतन्त्र।' },
  { part: 30, titleNe: 'संकटकालीन अधिकार', titleEn: 'Emergency Power', articleStart: 273, articleEnd: 273, summaryNe: 'युद्ध, आक्रमण वा गम्भीर संकटमा संकटकाल घोषणा र निलम्बन नहुने मौलिक हक।' },
  { part: 31, titleNe: 'संविधान संशोधन', titleEn: 'Amendment to the Constitution', articleStart: 274, articleEnd: 274, summaryNe: 'संविधान संशोधन गर्न सकिने र नसकिने विषय तथा दुई तिहाइ प्रक्रिया।' },
  { part: 32, titleNe: 'विविध', titleEn: 'Miscellaneous', articleStart: 275, articleEnd: 294, summaryNe: 'जनमत संग्रह, माफी, उपाधि, सन्धि अनुमोदन, बाधा अड्काउ र संवैधानिक परिषद्।' },
  { part: 33, titleNe: 'संक्रमणकालीन व्यवस्था', titleEn: 'Transitional Provisions', articleStart: 295, articleEnd: 305, summaryNe: 'सीमांकन, नामकरण, रूपान्तरित संसद र पुराना कानुनको निरन्तरता।' },
  { part: 34, titleNe: 'परिभाषा र व्याख्या', titleEn: 'Definitions and Interpretation', articleStart: 306, articleEnd: 306, summaryNe: 'संविधानमा प्रयोग भएका प्रमुख कानुनी शब्दहरूको परिभाषा।' },
  { part: 35, titleNe: 'संक्षिप्त नाम, प्रारम्भ र खारेजी', titleEn: 'Short Title, Commencement and Repeal', articleStart: 307, articleEnd: 308, summaryNe: 'संविधान लागू भएको मिति र नेपालको अन्तरिम संविधान २०६३ को खारेजी।' },
];

// Normalize Part 9 & 10 accurate article boundaries matching official Constitution of Nepal 2072
NEPAL_CONSTITUTION_PARTS[8].articleStart = 109;
NEPAL_CONSTITUTION_PARTS[8].articleEnd = 114;
NEPAL_CONSTITUTION_PARTS[9].articleStart = 115;
NEPAL_CONSTITUTION_PARTS[9].articleEnd = 125;
NEPAL_CONSTITUTION_PARTS[7].articleStart = 83;
NEPAL_CONSTITUTION_PARTS[7].articleEnd = 108;

export const NEPAL_CONSTITUTION_SCHEDULES: ConstitutionSchedule[] = [
  {
    schedule: 1,
    titleNe: 'अनुसूची–१: नेपालको राष्ट्रिय झण्डा',
    titleEn: 'Schedule 1: National Flag of Nepal',
    relatedArticles: 'धारा ८',
    summaryNe: 'नेपालको सिम्रिक रङ्गको, नीलो किनारा भएको, दुई त्रिकोणात्मक (चन्द्र र सूर्य अंकित) राष्ट्रिय झण्डा बनाउने ज्यामितीय विधि।',
    summaryEn: 'Exact geometric method of constructing the crimson, blue-bordered double-triangular national flag of Nepal bearing the moon and sun.',
    itemsNe: [
      'तल्लो भाग र माथिल्लो भागको अनुपात र किनारा नाप',
      'चन्द्रमा (आठ कोणे) माथिल्लो त्रिकोणमा',
      'सूर्य (बाह्र कोणे) तल्लो त्रिकोणमा',
      'सिम्रिक रङ्ग पृष्ठभूमि र गाढा नीलो किनारा',
    ],
  },
  {
    schedule: 2,
    titleNe: 'अनुसूची–२: नेपालको राष्ट्रिय गान',
    titleEn: 'Schedule 2: National Anthem of Nepal',
    relatedArticles: 'धारा ९',
    summaryNe: 'सयौं थुँगा फूलका हामी एउटै माला नेपाली... (रचना: प्रदीप कुमार राई/व्याकुल माइला, संगीत: अम्बर गुरुङ)।',
    summaryEn: 'Official national anthem "Sayaun Thunga Phoolka Hami..." written by Pradeep Kumar Rai (Byakul Maila).',
    itemsNe: [
      'सयौं थुँगा फूलका हामी, एउटै माला नेपाली,',
      'सार्वभौम भई फैलिएका, मेची–महाकाली।',
      'प्रकृतिका कोटी–कोटी सम्पदाको आँचला,',
      'वीरहरूका रगतले, स्वतन्त्र र अटल।',
      'ज्ञानभूमि, शान्तिभूमि तराई, पहाड, हिमाल,',
      'अखण्ड यो प्यारो हाम्रो मातृभूमि नेपाल।',
      'बहुल जाति, भाषा, धर्म, संस्कृति छन् विशाल,',
      'अग्रगामी राष्ट्र हाम्रो, जय जय नेपाल।',
    ],
  },
  {
    schedule: 3,
    titleNe: 'अनुसूची–३: नेपालको निशान छाप',
    titleEn: 'Schedule 3: Coat of Arms of Nepal',
    relatedArticles: 'धारा ९ (२०७७ संशोधन सहित)',
    summaryNe: 'सगरमाथा, हरियाली, महिला–पुरुष हात मिलाएको, नेपालको अद्यावधिक नक्सा (लिम्पियाधुरा, लिपुलेक र कालापानी सहित) र "जननी जन्मभूमिश्च स्वर्गादपि गरीयसी"।',
    summaryEn: 'Official Coat of Arms updated by the 2077 (2020) Second Constitutional Amendment incorporating the updated map of Nepal.',
    itemsNe: [
      'शीर्षमा नेपालको राष्ट्रिय झण्डा र सगरमाथा',
      '२०७७ को दोस्रो संशोधनद्वारा अद्यावधिक नेपालको नक्सा',
      'लालीगुराँसको माला र धानका बाला',
      'आदर्श वाक्य: जननी जन्मभूमिश्च स्वर्गादपि गरीयसी',
    ],
  },
  {
    schedule: 4,
    titleNe: 'अनुसूची–४: प्रदेश र सम्बन्धित प्रदेशमा रहने जिल्लाहरू',
    titleEn: 'Schedule 4: Provinces and Districts',
    relatedArticles: 'धारा ५६(३)',
    summaryNe: 'नेपालका ७ वटै प्रदेश (कोशी, मधेश, बागमती, गण्डकी, लुम्बिनी, कर्णाली र सुदूरपश्चिम) र ७७ जिल्लाको विवरण।',
    summaryEn: 'List of the 7 Provinces and 77 districts across Nepal.',
    itemsNe: [
      'कोशी प्रदेश — १४ जिल्ला',
      'मधेश प्रदेश — ८ जिल्ला',
      'बागमती प्रदेश — १३ जिल्ला',
      'गण्डकी प्रदेश — ११ जिल्ला',
      'लुम्बिनी प्रदेश — १२ जिल्ला',
      'कर्णाली प्रदेश — १० जिल्ला',
      'सुदूरपश्चिम प्रदेश — ९ जिल्ला',
    ],
  },
  {
    schedule: 5,
    titleNe: 'अनुसूची–५: संघको अधिकारको सूची',
    titleEn: 'Schedule 5: List of Federal Powers',
    relatedArticles: 'धारा ५७(१) र १०९',
    summaryNe: 'संघीय (केन्द्रीय) सरकारको एकल अधिकारका ३५ मुख्य विषयहरू।',
    summaryEn: '35 exclusive powers exercised by the Federal Government.',
    itemsNe: [
      'रक्षा, नेपाली सेना र राष्ट्रिय सुरक्षा',
      'परराष्ट्र मामिला, सन्धि र राहदानी/भिसा/अध्यागमन',
      'केन्द्रीय बैंक, मौद्रिक नीति, मुद्रा र भन्सार/मूल्य अभिवृद्धि कर',
      'दूरसञ्चार, रेलवे, राष्ट्रिय राजमार्ग र अन्तर्राष्ट्रिय विमानस्थल',
      'नागरिकता, सर्वोच्च अदालत, संघीय प्रहरी र फौजदारी/देवानी आधारभूत कानुन',
      'केन्द्रीय विश्वविद्यालय, खानी, अन्तरप्रदेश जलविद्युत र ऊर्जा',
    ],
  },
  {
    schedule: 6,
    titleNe: 'अनुसूची–६: प्रदेशको अधिकारको सूची',
    titleEn: 'Schedule 6: List of State Powers',
    relatedArticles: 'धारा ५७(२), १६२(४), १९७ र २३१',
    summaryNe: 'प्रदेश सरकारको एकल अधिकारका २१ मुख्य विषयहरू।',
    summaryEn: '21 exclusive powers exercised by Provincial Governments.',
    itemsNe: [
      'प्रदेश प्रहरी प्रशासन र शान्ति सुरक्षा',
      'घरजग्गा रजिस्ट्रेशन शुल्क, सवारी साधन कर, कृषि आय कर र मनोरञ्जन कर',
      'प्रदेश लोक सेवा आयोग र प्रदेश निजामती सेवा',
      'प्रदेशस्तरीय विद्युत, सिँचाइ, खानेपानी र प्रदेश लोकमार्ग',
      'प्रदेश विश्वविद्यालय, उच्च शिक्षा, पुस्तकालय र संग्रहालय',
      'गुठी व्यवस्थापन, भाषा–संस्कृति संरक्षण र कृषि/पशु विकास',
    ],
  },
  {
    schedule: 7,
    titleNe: 'अनुसूची–७: संघ र प्रदेशको साझा अधिकारको सूची',
    titleEn: 'Schedule 7: Concurrent Powers of Federation and State',
    relatedArticles: 'धारा ५७(३), १०९, १६२(४) र १९७',
    summaryNe: 'संघ र प्रदेश दुवैले साझा कानुन बनाएर प्रयोग गर्ने २५ विषयहरू।',
    summaryEn: '25 concurrent powers shared by the Federation and Provinces.',
    itemsNe: [
      'फौजदारी तथा देवानी कार्यविधि, प्रमाण र शपथ',
      'आवश्यक वस्तु आपूर्ति, वितरण, मूल्य नियन्त्रण र गुणस्तर',
      'स्वास्थ्य सेवा, औषधि, परिवार नियोजन र सामाजिक सुरक्षा',
      'पर्यटन, वन, जंगल, वन्यजन्तु र खनिज अन्वेषण',
      'भूमि नीति, करार, सहकारी, ट्रेड युनियन र श्रम',
      'सवारी साधन अनुमति, बीमा व्यवसाय र वैज्ञानिक अनुसन्धान',
    ],
  },
  {
    schedule: 8,
    titleNe: 'अनुसूची–८: स्थानीय तहको अधिकारको सूची',
    titleEn: 'Schedule 8: List of Local Level Powers',
    relatedArticles: 'धारा ५७(४), २१४(२), २२१(२) र २२६(१)',
    summaryNe: 'गाउँपालिका र नगरपालिकाको एकल अधिकारका २२ मुख्य विषयहरू (दैनिक नागरिक सेवासँग प्रत्यक्ष जोडिएको)।',
    summaryEn: '22 exclusive powers of Rural Municipalities and Municipalities directly tied to everyday citizen services.',
    itemsNe: [
      'नगर प्रहरी, सहकारी संस्था र एफएम सञ्चालन',
      'सम्पत्ति कर, घर बहाल कर, व्यवसाय कर र मालपोत/भूमि कर',
      'आधारभूत र माध्यमिक शिक्षा तथा आधारभूत स्वास्थ्य र सरसफाइ',
      'स्थानीय सडक, ग्रामीण सडक, कृषि सडक र सिँचाइ',
      'व्यक्तिगत घटना दर्ता (जन्म, मृत्यु, विवाह, बसाइँसराइ, सम्बन्ध विच्छेद)',
      'घरजग्गा धनीपुर्जा वितरण, स्थानीय बजार व्यवस्थापन र विपद् व्यवस्थापन',
    ],
  },
  {
    schedule: 9,
    titleNe: 'अनुसूची–९: संघ, प्रदेश र स्थानीय तहको अधिकारको साझा सूची',
    titleEn: 'Schedule 9: Concurrent Powers of Federation, State and Local Level',
    relatedArticles: 'धारा ५७(५), १०९, १६२(४), १९७, २१४(२), २२१(२) र २२६(१)',
    summaryNe: 'तीनै तहका सरकारबीच साझा समन्वयमा सञ्चालन हुने १५ विषयहरू।',
    summaryEn: '15 concurrent powers shared by all three tiers of government.',
    itemsNe: [
      'सहकारी, शिक्षा, खेलकूद र पत्रपत्रिका',
      'स्वास्थ्य, कृषि, सेवा शुल्क र दस्तुर/दण्ड जरिवाना',
      'विद्युत, खानेपानी, सिँचाइ र वन–जंगल/वन्यजन्तु/पर्यावरण',
      'खानी तथा खनिज, विपद् व्यवस्थापन र सामाजिक सुरक्षा तथा गरिबी निवारण',
      'व्यक्तिगत घटना दर्ता, पुरातत्व र सुकुम्बासी व्यवस्थापन',
      'रोयल्टी (प्राकृतिक स्रोत) र सवारी साधन अनुमति',
    ],
  },
];
