import React, { useEffect, useMemo, useState } from 'react';
import {
  Atom,
  Beaker,
  CheckCircle2,
  FlaskConical,
  Globe2,
  Leaf,
  MessageSquareText,
  Sparkles,
  Trophy,
  Volume2,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import { loadCloudScienceProgress, saveCloudScienceProgress, type CloudScienceProgress } from '../firebase';
import { speakTextHybrid } from '../lib/voiceAndAi';
import { toNepaliDigits } from '../lib/nepalDateUtils';

type ScienceBranch = 'biology' | 'physics' | 'chemistry' | 'earth_space';
type ScienceTab = 'concept' | 'experiment' | 'quiz';

interface ScienceTopic {
  id: string;
  grade: number;
  branch: ScienceBranch;
  unitLabelNe: string;
  unitLabelEn: string;
  titleNe: string;
  titleEn: string;
  summaryNe: string;
  summaryEn: string;
  keyPointNe: string;
  keyPointEn: string;
  experimentTitleNe: string;
  experimentTitleEn: string;
  materialsNe: string;
  materialsEn: string;
  stepsNe: string[];
  stepsEn: string[];
  quiz: Array<{
    questionNe: string;
    questionEn: string;
    optionsNe: string[];
    optionsEn: string[];
    correctIndex: number;
    explanationNe: string;
    explanationEn: string;
  }>;
}

const LOCAL_SCIENCE_KEY = 'mss_science_progress_v1';

const BRANCH_META: Record<
  ScienceBranch,
  {
    labelNe: string;
    labelEn: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  biology: { labelNe: 'जीवविज्ञान', labelEn: 'Biology', icon: Leaf },
  physics: { labelNe: 'भौतिकशास्त्र', labelEn: 'Physics', icon: Atom },
  chemistry: { labelNe: 'रसायनशास्त्र', labelEn: 'Chemistry', icon: Beaker },
  earth_space: { labelNe: 'पृथ्वी र अन्तरिक्ष', labelEn: 'Earth & Space', icon: Globe2 },
};

function buildGradeTopics(grade: number): Record<ScienceBranch, ScienceTopic> {
  const gradeNe = toNepaliDigits(grade);
  const catalog: Record<number, Record<ScienceBranch, Omit<ScienceTopic, 'id' | 'grade' | 'branch'>>> = {
    1: {
      biology: {
        unitLabelNe: 'एकाइ १ · कक्षा १',
        unitLabelEn: 'Unit 1 · Grade 1',
        titleNe: 'सजीव र निर्जीव वस्तु',
        titleEn: 'Living & Non-Living Things',
        summaryNe: 'सजीव वस्तुहरू (मानिस, बिरुवा, चरा) सास फेर्छन्, बढ्छन् र खाना खान्छन्। निर्जीव वस्तु (ढुङ्गा, किताब) बढ्दैनन्।',
        summaryEn: 'Living things like plants, animals, and people breathe, grow, and need food. Non-living things like stones and books do not grow.',
        keyPointNe: 'सबै सजीवलाई बाँच्नको लागि हावा, पानी र खाना चाहिन्छ।',
        keyPointEn: 'All living things need air, water, and food to stay alive.',
        experimentTitleNe: 'वरिपरिका वस्तु वर्गीकरण',
        experimentTitleEn: 'Classify Objects Around You',
        materialsNe: 'कापी, सिसाकलम र घर वरपरका ५ वस्तु',
        materialsEn: 'Notebook, pencil, and 5 objects around home',
        stepsNe: ['आफ्नो कोठा र आँगनमा ५ वस्तु छान्नुहोस्।', 'कुन सास फेर्छ र बढ्छ, सजीव तालिकामा लेख्नुहोस्।', 'नबढ्ने वस्तु निर्जीव तालिकामा लेख्नुहोस्।'],
        stepsEn: ['Choose 5 objects inside or outside your home.', 'List the ones that grow and breathe under Living.', 'List the rest under Non-Living.'],
        quiz: [
          {
            questionNe: 'तलका मध्ये कुन सजीव वस्तु हो?',
            questionEn: 'Which of the following is a living thing?',
            optionsNe: ['सपनाको किताब', 'हरियो बिरुवा', 'ढुङ्गा', 'काठको टेबुल'],
            optionsEn: ['Story book', 'Green plant', 'Stone', 'Wooden table'],
            correctIndex: 1,
            explanationNe: 'हरियो बिरुवा बढ्छ र सास फेर्छ, त्यसैले सजीव हो।',
            explanationEn: 'A green plant grows and breathes, so it is a living thing.',
          },
        ],
      },
      physics: {
        unitLabelNe: 'एकाइ २ · कक्षा १',
        unitLabelEn: 'Unit 2 · Grade 1',
        titleNe: 'प्रकाश र छाया',
        titleEn: 'Light & Shadows',
        summaryNe: 'सूर्य र बत्तीले हामीलाई प्रकाश दिन्छन्। प्रकाशको बाटोमा कुनै वस्तु आएमा छाया बन्छ।',
        summaryEn: 'The Sun and lamps give us light. When an object blocks light, it creates a shadow.',
        keyPointNe: 'सूर्य पृथ्वीको सबैभन्दा ठूलो प्राकृतिक प्रकाशको स्रोत हो।',
        keyPointEn: 'The Sun is the biggest natural source of light for Earth.',
        experimentTitleNe: 'हातको छाया बनाउने प्रयोग',
        experimentTitleEn: 'Hand Shadow Play',
        materialsNe: 'टर्च लाइट र सादा भित्ता',
        materialsEn: 'Torchlight and a plain wall',
        stepsNe: ['अँध्यारो कोठामा भित्तातिर टर्च बाल्नुहोस्।', 'टर्च र भित्ताको बीचमा हात राख्नुहोस्।', 'हात नजिक र टाढा लैजाँदा छायाको आकार कसरी बदलिन्छ हेर्नुहोस्।'],
        stepsEn: ['Shine a torch on a plain wall in a dim room.', 'Place your hand between the light and the wall.', 'Move your hand closer and farther to watch the shadow size change.'],
        quiz: [
          {
            questionNe: 'दिउँसो हामीलाई प्राकृतिक प्रकाश केले दिन्छ?',
            questionEn: 'What gives us natural light during the day?',
            optionsNe: ['चन्द्रमा', 'सूर्य', 'ढुङ्गा', 'बादल'],
            optionsEn: ['Moon', 'The Sun', 'Stone', 'Clouds'],
            correctIndex: 1,
            explanationNe: 'सूर्यले दिउँसो ताप र प्रकाश दिन्छ।',
            explanationEn: 'The Sun provides natural light and warmth during the day.',
          },
        ],
      },
      chemistry: {
        unitLabelNe: 'एकाइ ३ · कक्षा १',
        unitLabelEn: 'Unit 3 · Grade 1',
        titleNe: 'पानीका रूपहरू',
        titleEn: 'Forms of Water',
        summaryNe: 'पानी तरल रूपमा बग्छ, धेरै चिसो हुँदा बरफ बन्छ र तातो गर्दा बाफ बनेर उड्छ।',
        summaryEn: 'Water flows as a liquid, freezes into solid ice when very cold, and turns into steam when heated.',
        keyPointNe: 'सफा पानी रंगहीन, गन्धहीन र स्वादहीन हुन्छ।',
        keyPointEn: 'Clean water has no color, smell, or taste.',
        experimentTitleNe: 'बरफ पग्लने अवलोकन',
        experimentTitleEn: 'Watch Ice Melt',
        materialsNe: '१ टुक्रा बरफ र सानो कचौरा',
        materialsEn: '1 ice cube and a small bowl',
        stepsNe: ['कचौरामा बरफको टुक्रा राख्नुहोस्।', '५ मिनेट पर्खेर बरफ पग्लिएर पानी बनेको अवलोकन गर्नुहोस्।'],
        stepsEn: ['Place an ice cube in a small bowl.', 'Wait 5 minutes and observe how solid ice melts into liquid water.'],
        quiz: [
          {
            questionNe: 'बरफ पग्लिँदा के बन्छ?',
            questionEn: 'What does ice become when it melts?',
            optionsNe: ['ढुङ्गा', 'पानी', 'माटो', 'कागज'],
            optionsEn: ['Stone', 'Water', 'Soil', 'Paper'],
            correctIndex: 1,
            explanationNe: 'ताप पाएपछि ठोस बरफ तरल पानीमा बदलिन्छ।',
            explanationEn: 'When warmed, solid ice melts into liquid water.',
          },
        ],
      },
      earth_space: {
        unitLabelNe: 'एकाइ ४ · कक्षा १',
        unitLabelEn: 'Unit 4 · Grade 1',
        titleNe: 'दिन, रात र मौसम',
        titleEn: 'Day, Night & Weather',
        summaryNe: 'बिहान पूर्वबाट सूर्य उदाउँदा दिन हुन्छ र साँझ पश्चिममा अस्ताउँदा रात पर्छ।',
        summaryEn: 'Day begins when the Sun rises in the east, and night falls when it sets in the west.',
        keyPointNe: 'राती आकाशमा चन्द्रमा र ताराहरू देखिन्छन्।',
        keyPointEn: 'At night, we see the Moon and stars in the sky.',
        experimentTitleNe: 'साप्ताहिक मौसम तालिका',
        experimentTitleEn: 'Weekly Weather Chart',
        materialsNe: 'कापी र रंगीन पेन्सिल',
        materialsEn: 'Notebook and colored pencils',
        stepsNe: ['आइतबारदेखि शनिबारसम्म प्रत्येक दिनको आकाश हेर्नुहोस्।', 'घाम, बादल वा वर्षाको चित्र बनाउनुहोस्।'],
        stepsEn: ['Observe the sky each day from Sunday to Saturday.', 'Draw a Sun, cloud, or raindrop icon for each day.'],
        quiz: [
          {
            questionNe: 'सूर्य कुन दिशाबाट उदाउँछ?',
            questionEn: 'In which direction does the Sun rise?',
            optionsNe: ['पश्चिम', 'उत्तर', 'पूर्व', 'दक्षिण'],
            optionsEn: ['West', 'North', 'East', 'South'],
            correctIndex: 2,
            explanationNe: 'सूर्य सधैँ पूर्व दिशाबाट उदाउँछ।',
            explanationEn: 'The Sun always rises in the east.',
          },
        ],
      },
    },
    5: {
      biology: {
        unitLabelNe: 'एकाइ ४ · कक्षा ५',
        unitLabelEn: 'Unit 4 · Grade 5',
        titleNe: 'प्रकाश संश्लेषण र बिरुवा',
        titleEn: 'Photosynthesis & Plants',
        summaryNe: 'हरियो पातमा हरितकण (Chlorophyll) हुन्छ, जसले सूर्यको प्रकाश सोसेर पानी र कार्बन डाइअक्साइडबाट ग्लुकोज र अक्सिजन बनाउँछ।',
        summaryEn: 'Green leaves contain chlorophyll, which absorbs sunlight to combine water and carbon dioxide into glucose and oxygen.',
        keyPointNe: 'बिरुवाले दिनमा प्रकाश संश्लेषण प्रक्रियाबाट आफैँ खाना तयार गर्छ र अक्सिजन छोड्छ।',
        keyPointEn: 'Plants manufacture their own food during daylight through photosynthesis and release oxygen.',
        experimentTitleNe: 'बीउ अंकुरण प्रयोग',
        experimentTitleEn: 'Seed Germination Lab',
        materialsNe: 'सिमीको बीउ, भिजेको कपास र पारदर्शी सानो कप',
        materialsEn: 'Bean seeds, damp cotton wool, and a clear cup',
        stepsNe: ['कपमा भिजेको कपास राखेर ३–४ वटा सिमीका बीउ राख्नुहोस्।', 'घाम आउने झ्याल नजिक राखी दिनहुँ थोरै पानी छर्कनुहोस्।', '५ दिनसम्म जरा र टुसाको वृद्धि कापीमा टिपोट गर्नुहोस्।'],
        stepsEn: ['Line a clear cup with damp cotton and place 3–4 bean seeds against the side.', 'Keep near a sunlit window and keep cotton moist.', 'Record root and shoot growth daily for 5 days.'],
        quiz: [
          {
            questionNe: 'प्रकाश संश्लेषणको क्रममा बिरुवाले कुन ग्यास छोड्छ?',
            questionEn: 'Which gas do green plants release during photosynthesis?',
            optionsNe: ['अक्सिजन (Oxygen)', 'नाइट्रोजन (Nitrogen)', 'कार्बन मोनोअक्साइड', 'मिथेन'],
            optionsEn: ['Oxygen', 'Nitrogen', 'Carbon monoxide', 'Methane'],
            correctIndex: 0,
            explanationNe: 'बिरुवाले कार्बन डाइअक्साइड लिन्छ र जीवनदायी अक्सिजन छोड्छ।',
            explanationEn: 'Plants absorb carbon dioxide and release life-supporting oxygen.',
          },
        ],
      },
      physics: {
        unitLabelNe: 'एकाइ ५ · कक्षा ५',
        unitLabelEn: 'Unit 5 · Grade 5',
        titleNe: 'बल, गति र सरल यन्त्र',
        titleEn: 'Force, Motion & Simple Machines',
        summaryNe: 'बलले वस्तुलाई चलाउन, रोक्न वा दिशा बदल्न सक्छ। उत्तोलक (Lever), घिर्नी र ढल्केको सतह सरल यन्त्र हुन्।',
        summaryEn: 'Force can start, stop, or change the direction of motion. Levers, pulleys, and inclined planes make work easier.',
        keyPointNe: 'सरल यन्त्रले कम बल लगाएर छिटो र सजिलै काम गर्न मद्दत गर्छ।',
        keyPointEn: 'Simple machines multiply force or change direction to make daily work effortless.',
        experimentTitleNe: 'रुलर उत्तोलक (Lever) प्रयोग',
        experimentTitleEn: 'Ruler Lever Balance',
        materialsNe: 'प्लास्टिक रुलर, पेन्सिल र २ वटा इरेजर',
        materialsEn: 'Plastic ruler, pencil (fulcrum), and 2 erasers',
        stepsNe: ['टेबुलमा पेन्सिल राखेर त्यसमाथि रुलर सन्तुलनमा राख्नुहोस्।', 'एक छेउमा इरेजर राखी अर्को छेउबाट थिचेर सजिलै उचाल्नुहोस्।'],
        stepsEn: ['Balance a ruler across a pencil fulcrum.', 'Place an eraser on one end and press the opposite end to lift it smoothly.'],
        quiz: [
          {
            questionNe: 'कैँची कुन सरल यन्त्रको उदाहरण हो?',
            questionEn: 'Scissors are an example of which simple machine?',
            optionsNe: ['उत्तोलक (Lever)', 'घिर्नी (Pulley)', 'पेंच (Screw)', 'चुम्बक'],
            optionsEn: ['Lever', 'Pulley', 'Screw', 'Magnet'],
            correctIndex: 0,
            explanationNe: 'कैँची पहिलो वर्गको उत्तोलक (First-class Lever) हो।',
            explanationEn: 'Scissors operate as a double first-class lever.',
          },
        ],
      },
      chemistry: {
        unitLabelNe: 'एकाइ ६ · कक्षा ५',
        unitLabelEn: 'Unit 6 · Grade 5',
        titleNe: 'पदार्थका अवस्था र मिश्रण',
        titleEn: 'States of Matter & Mixtures',
        summaryNe: 'पदार्थ ठोस, तरल र ग्यास तीन अवस्थामा पाइन्छ। छान्ने (Filtration) र वाष्पीकरण (Evaporation) विधिले मिश्रण छुट्याउन सकिन्छ।',
        summaryEn: 'Matter exists as solid, liquid, and gas. Mixtures can be separated using filtration, decantation, and evaporation.',
        keyPointNe: 'तातो गर्दा ठोस तरलमा र तरल ग्यासमा परिवर्तन हुन्छ।',
        keyPointEn: 'Heating adds energy, changing solids to liquids and liquids to gases.',
        experimentTitleNe: 'नुन र बालुवा छुट्याउने प्रयोग',
        experimentTitleEn: 'Separate Salt & Sand',
        materialsNe: 'नुन, बालुवा, पानी र सफा सुती कपडा',
        materialsEn: 'Salt, sand, water, and clean cotton filter cloth',
        stepsNe: ['पानीमा नुन र बालुवा मिसाएर चलाउनुहोस्।', 'कपडाबाट छान्दा बालुवा माथि रोकिन्छ र नुनपानी तल झर्छ।'],
        stepsEn: ['Stir salt and sand in water so salt dissolves.', 'Filter through clean cloth to trap the sand while salt water passes through.'],
        quiz: [
          {
            questionNe: 'पानीमा घुलिएको नुन छुट्याउन कुन विधि प्रयोग गरिन्छ?',
            questionEn: 'Which method separates dissolved salt from water?',
            optionsNe: ['वाष्पीकरण (Evaporation)', 'चुम्बक', 'छान्ने (Sieving)', 'चिस्याउने'],
            optionsEn: ['Evaporation', 'Magnetism', 'Sieving', 'Freezing'],
            correctIndex: 0,
            explanationNe: 'पानी बाफ बनेर उडेपछि भाँडामा नुन बाँकी रहन्छ।',
            explanationEn: 'Evaporating the water leaves solid salt crystals behind.',
          },
        ],
      },
      earth_space: {
        unitLabelNe: 'एकाइ ७ · कक्षा ५',
        unitLabelEn: 'Unit 7 · Grade 5',
        titleNe: 'सौर्यमण्डल र जलचक्र',
        titleEn: 'Solar System & Water Cycle',
        summaryNe: 'सूर्यको वरपर ८ वटा ग्रह घुम्छन्। सूर्यको तापले पानी बाफ बन्छ, बादल बन्छ र वर्षा भएर पुनः पृथ्वीमा फर्किन्छ।',
        summaryEn: 'Eight planets orbit the Sun. Solar heat drives evaporation, condensation into clouds, and precipitation back to Earth.',
        keyPointNe: 'पृथ्वी सौर्यमण्डलको तेस्रो ग्रह हो जहाँ जीवन सम्भव छ।',
        keyPointEn: 'Earth is the third planet from the Sun and the only known world supporting life.',
        experimentTitleNe: 'मिनी जलचक्र (Water Cycle) मोडल',
        experimentTitleEn: 'Mini Water Cycle in a Bag',
        materialsNe: 'जिप-लक प्लास्टिक झोला, थोरै पानी र मार्कर',
        materialsEn: 'Zip-lock bag, small cup of water, and marker',
        stepsNe: ['झोलामा सूर्य र बादलको चित्र कोर्नुहोस् र थोरै पानी राख्नुहोस्।', 'घाम लाग्ने झ्यालमा टाँस्नुहोस् र भित्र पानीका थोपा जमेको हेर्नुहोस्।'],
        stepsEn: ['Draw Sun and clouds on a clear zip-lock bag and pour in a splash of water.', 'Tape to a sunny window and observe condensation droplets forming.'],
        quiz: [
          {
            questionNe: 'सौर्यमण्डलमा कतिवटा ग्रह छन्?',
            questionEn: 'How many planets are in our Solar System?',
            optionsNe: ['७', '८', '९', '१०'],
            optionsEn: ['7', '8', '9', '10'],
            correctIndex: 1,
            explanationNe: 'बुधदेखि वरुणसम्म जम्मा ८ वटा ग्रह छन्।',
            explanationEn: 'There are 8 planets from Mercury to Neptune.',
          },
        ],
      },
    },
  };

  if (catalog[grade]) {
    return {
      biology: { id: `g${grade}_biology`, grade, branch: 'biology', ...catalog[grade].biology },
      physics: { id: `g${grade}_physics`, grade, branch: 'physics', ...catalog[grade].physics },
      chemistry: { id: `g${grade}_chemistry`, grade, branch: 'chemistry', ...catalog[grade].chemistry },
      earth_space: { id: `g${grade}_earth_space`, grade, branch: 'earth_space', ...catalog[grade].earth_space },
    };
  }

  // Structured CDC-aligned curriculum generator for Grades 2–4 and 6–10
  const bioByGrade: Record<number, { ne: string; en: string; sumNe: string; sumEn: string; kpNe: string; kpEn: string; qNe: string; qEn: string; optsNe: string[]; optsEn: string[]; ans: number }> = {
    2: { ne: 'बिरुवाका भागहरू', en: 'Parts of a Plant', sumNe: 'जराले पानी सोस्छ, काण्डले अड्याउँछ, पातले खाना बनाउँछ र फूलबाट फल बन्छ।', sumEn: 'Roots absorb water, stems support the plant, leaves make food, and flowers produce seeds.', kpNe: 'जरा, काण्ड, पात, फूल र फल बिरुवाका मुख्य भाग हुन्।', kpEn: 'Roots, stem, leaf, flower, and fruit are the main plant organs.', qNe: 'माटोबाट पानी र खनिज कुन भागले सोस्छ?', qEn: 'Which part absorbs water from soil?', optsNe: ['जरा (Roots)', 'फूल', 'फल', 'बीउ'], optsEn: ['Roots', 'Flower', 'Fruit', 'Seed'], ans: 0 },
    3: { ne: 'प्राणीको बासस्थान र अनुकूलन', en: 'Animal Habitats & Adaptation', sumNe: 'माछा पानीमा गिल्सले सास फेर्छ भने चराहरू पखेटाले उड्छन्। हरेक जीव आफ्नो वातावरण अनुसार अनुकूलित हुन्छ।', sumEn: 'Fish breathe with gills underwater while birds fly with wings. Animals adapt to their natural habitats.', kpNe: 'अनुकूलनले जीवहरूलाई फरक वातावरणमा बाँच्न मद्दत गर्छ।', kpEn: 'Adaptation helps organisms survive in diverse habitats.', qNe: 'माछाले पानीभित्र केले सास फेर्छ?', qEn: 'How do fish breathe underwater?', optsNe: ['फोक्सो', 'गिल्स (Gills)', 'छाला', 'चुच्चो'], optsEn: ['Lungs', 'Gills', 'Skin', 'Beak'], ans: 1 },
    4: { ne: 'मानव पाचन प्रणाली', en: 'Human Digestive System', sumNe: 'मुखबाट सुरु भई आमाशय र आन्द्रासम्म खाना पच्ने प्रक्रियालाई पाचन प्रणाली भनिन्छ।', sumEn: 'Digestion breaks down food from the mouth through the stomach and intestines to release nutrients.', kpNe: 'सन्तुलित आहार र सफा पानीले पाचन प्रणाली स्वस्थ राख्छ।', kpEn: 'Balanced food and clean water keep digestion healthy.', qNe: 'खाना पच्ने मुख्य सुरुवात कहाँबाट हुन्छ?', qEn: 'Where does digestion begin?', optsNe: ['मुख (Mouth)', 'फोक्सो', 'मुटु', 'मृगौला'], optsEn: ['Mouth', 'Lungs', 'Heart', 'Kidney'], ans: 0 },
    6: { ne: 'कोषिका (Cell) संरचना', en: 'Cell Structure & Organelles', sumNe: 'कोषिका जीवनको आधारभूत संरचनात्मक र क्रियात्मक एकाइ हो। वनस्पति कोषिकामा कोषभित्ता र हरितकण हुन्छन्।', sumEn: 'The cell is the basic structural and functional unit of life. Plant cells have cell walls and chloroplasts.', kpNe: 'माइटोकोन्ड्रियालाई कोषिकाको ऊर्जा घर (Powerhouse) भनिन्छ।', kpEn: 'Mitochondria are known as the powerhouse of the cell.', qNe: 'कोषिकाको ऊर्जा घर कुन हो?', qEn: 'Which organelle is the powerhouse of the cell?', optsNe: ['माइटोकोन्ड्रिया', 'राइबोजोम', 'भ्याक्युल', 'कोषभित्ता'], optsEn: ['Mitochondria', 'Ribosome', 'Vacuole', 'Cell wall'], ans: 0 },
    7: { ne: 'रक्तसञ्चार प्रणाली', en: 'Human Circulatory System', sumNe: 'मुटुले रक्तनलीहरू (धमनी र शिरा) मार्फत शरीरका सबै कोषिकामा अक्सिजन र पोषक तत्व पुर्‍याउँछ।', sumEn: 'The heart pumps oxygen and nutrients through arteries and veins to every cell in the body.', kpNe: 'मानव मुटुमा ४ वटा कोठा (२ अलिन्द र २ निलय) हुन्छन्।', kpEn: 'The human heart has 4 chambers: two atria and two ventricles.', qNe: 'मानव मुटुमा कतिवटा कोठा हुन्छन्?', qEn: 'How many chambers does a human heart have?', optsNe: ['२', '३', '४', '५'], optsEn: ['2', '3', '4', '5'], ans: 2 },
    8: { ne: 'कोष विभाजन र आनुवंशिकी', en: 'Cell Division & Heredity', sumNe: 'माइटोसिसले शरीरको वृद्धि र मर्मत गर्छ भने मियोसिसले प्रजनन कोष (Gametes) बनाउँछ।', sumEn: 'Mitosis drives growth and repair, while meiosis produces reproductive gametes with half the chromosome count.', kpNe: 'क्रोमोजोममा रहेको DNA ले वंशाणुगत गुण सार्छ।', kpEn: 'DNA inside chromosomes carries hereditary traits across generations.', qNe: 'शरीरको वृद्धि र घाउ निको पार्ने कोष विभाजन कुन हो?', qEn: 'Which cell division is responsible for body growth?', optsNe: ['माइटोसिस (Mitosis)', 'मियोसिस', 'किण्वन', 'वाष्पीकरण'], optsEn: ['Mitosis', 'Meiosis', 'Fermentation', 'Evaporation'], ans: 0 },
    9: { ne: 'वर्गीकरण र जैविक विविधता', en: 'Taxonomy & Biodiversity', sumNe: 'जीवहरूलाई मोनेरा, प्रोटिस्टा, फन्जाइ, प्लाण्टे र एनिमेलिया गरी ५ जगत (Five Kingdoms) मा वर्गीकरण गरिएको छ।', sumEn: 'Living organisms are classified into five kingdoms: Monera, Protista, Fungi, Plantae, and Animalia.', kpNe: 'द्विपद नामकरण प्रणाली कारोलस लिनियसले विकास गरेका हुन्।', kpEn: 'Binomial nomenclature was developed by Carolus Linnaeus.', qNe: 'पाँच जगत प्रणाली कसले प्रस्ताव गरे?', qEn: 'Who proposed the Five Kingdom classification?', optsNe: ['आर. एच. ह्विटेकर', 'न्युटन', 'ग्यालिलियो', 'डाल्टन'], optsEn: ['R. H. Whittaker', 'Newton', 'Galileo', 'Dalton'], ans: 0 },
    10: { ne: 'स्नायु प्रणाली र हर्मोन (SEE)', en: 'Nervous System & Hormones (SEE)', sumNe: 'मस्तिष्क, सुषुम्ना र न्युरोनले शरीरका प्रतिक्रिया नियन्त्रण गर्छन् भने अन्तःस्रावी ग्रन्थिले हर्मोन स्राव गर्छन्।', sumEn: 'The brain, spinal cord, and neurons coordinate rapid responses while endocrine glands regulate metabolism via hormones.', kpNe: 'पिट्युटरी ग्रन्थिलाई मास्टर ग्रन्थि (Master Gland) भनिन्छ।', kpEn: 'The pituitary gland is called the Master Gland of the endocrine system.', qNe: 'रगतमा चिनीको मात्रा कुन हर्मोनले नियन्त्रण गर्छ?', qEn: 'Which hormone regulates blood sugar levels?', optsNe: ['इन्सुलिन (Insulin)', 'थाइरोक्सिन', 'एड्रेनालिन', 'एस्ट्रोजन'], optsEn: ['Insulin', 'Thyroxine', 'Adrenaline', 'Estrogen'], ans: 0 },
  };

  const bio = bioByGrade[grade] || bioByGrade[8];

  return {
    biology: {
      id: `g${grade}_biology`,
      grade,
      branch: 'biology',
      unitLabelNe: `एकाइ १ · कक्षा ${gradeNe}`,
      unitLabelEn: `Unit 1 · Grade ${grade}`,
      titleNe: bio.ne,
      titleEn: bio.en,
      summaryNe: bio.sumNe,
      summaryEn: bio.sumEn,
      keyPointNe: bio.kpNe,
      keyPointEn: bio.kpEn,
      experimentTitleNe: `प्रयोगात्मक अवलोकन (कक्षा ${gradeNe})`,
      experimentTitleEn: `Observation Lab (Grade ${grade})`,
      materialsNe: 'विज्ञान कापी, लेबल गरिएको चित्र र अवलोकन तालिका',
      materialsEn: 'Science notebook, labeled diagram, and observation sheet',
      stepsNe: ['पाठको मुख्य जैविक संरचनाको सफा चित्र कोर्नुहोस्।', 'प्रत्येक भागको नाम नेपाली र अंग्रेजीमा लेबल गर्नुहोस्।', 'दैनिक जीवनसँग मिल्ने २ उदाहरण लेख्नुहोस्।'],
      stepsEn: ['Sketch the core biological structure cleanly.', 'Label every component in both Nepali and English.', 'Note 2 real-world examples from your surroundings.'],
      quiz: [
        {
          questionNe: bio.qNe,
          questionEn: bio.qEn,
          optionsNe: bio.optsNe,
          optionsEn: bio.optsEn,
          correctIndex: bio.ans,
          explanationNe: bio.kpNe,
          explanationEn: bio.kpEn,
        },
      ],
    },
    physics: {
      id: `g${grade}_physics`,
      grade,
      branch: 'physics',
      unitLabelNe: `एकाइ २ · कक्षा ${gradeNe}`,
      unitLabelEn: `Unit 2 · Grade ${grade}`,
      titleNe: grade >= 8 ? 'विद्युत, चुम्बकत्व र न्युटनका नियम' : 'ऊर्जा, ताप र ध्वनि',
      titleEn: grade >= 8 ? 'Electricity, Magnetism & Laws of Motion' : 'Energy, Heat & Sound',
      summaryNe: grade >= 8
        ? 'ओमको नियम (V = IR) र न्युटनको गति नियमले दैनिक यन्त्र, सवारी साधन र विद्युत परिपथको कार्य सिद्धान्त व्याख्या गर्छन्।'
        : 'ऊर्जाले काम गर्ने क्षमता दिन्छ। ताप तातो वस्तुबाट चिसो वस्तुतिर सर्छ र कम्पनबाट ध्वनि उत्पन्न हुन्छ।',
      summaryEn: grade >= 8
        ? 'Ohm’s Law (V = IR) and Newton’s Laws of Motion explain circuits, vehicles, and forces across everyday engineering.'
        : 'Energy is the capacity to do work. Heat flows from warmer to cooler objects, and vibrations produce sound.',
      keyPointNe: grade >= 8 ? 'SI एकाइमा बलको एकाइ न्युटन (N) र विद्युत धाराको एकाइ एम्पियर (A) हो।' : 'ऊर्जा नष्ट हुँदैन, केवल एक रूपबाट अर्को रूपमा रूपान्तरण हुन्छ।',
      keyPointEn: grade >= 8 ? 'SI unit of force is Newton (N) and electric current is Ampere (A).' : 'Energy can neither be created nor destroyed, only transformed.',
      experimentTitleNe: 'ध्वनि कम्पन र सर्किट परीक्षण',
      experimentTitleEn: 'Vibration & Circuit Exploration',
      materialsNe: 'रबर ब्यान्ड, खाली बक्स वा १.५V ब्याट्री र LED',
      materialsEn: 'Rubber band & box, or a 1.5V cell with small LED',
      stepsNe: ['रबर ब्यान्डलाई बक्समा तानेर औँलाले हल्का बजाउनुहोस्।', 'कम्पनको गति र ध्वनिको स्वरबीचको सम्बन्ध अवलोकन गर्नुहोस्।'],
      stepsEn: ['Stretch a rubber band over a box and pluck gently.', 'Observe how vibration speed changes pitch and volume.'],
      quiz: [
        {
          questionNe: 'बल (Force) को SI एकाइ के हो?',
          questionEn: 'What is the SI unit of Force?',
          optionsNe: ['न्युटन (Newton)', 'वाट (Watt)', 'जुल (Joule)', 'मिटर (Meter)'],
          optionsEn: ['Newton (N)', 'Watt (W)', 'Joule (J)', 'Meter (m)'],
          correctIndex: 0,
          explanationNe: 'बलको अन्तर्राष्ट्रिय (SI) एकाइ न्युटन (N) हो।',
          explanationEn: 'Force is measured in Newtons (N) in the SI system.',
        },
      ],
    },
    chemistry: {
      id: `g${grade}_chemistry`,
      grade,
      branch: 'chemistry',
      unitLabelNe: `एकाइ ३ · कक्षा ${gradeNe}`,
      unitLabelEn: `Unit 3 · Grade ${grade}`,
      titleNe: grade >= 8 ? 'अम्ल, क्षार, लवण र रासायनिक प्रतिक्रिया' : 'तत्व, यौगिक र दैनिक रसायन',
      titleEn: grade >= 8 ? 'Acids, Bases, Salts & Chemical Reactions' : 'Elements, Compounds & Everyday Chemistry',
      summaryNe: grade >= 8
        ? 'अम्लको स्वाद अमिलो हुन्छ र निलो लिटमसलाई रातो बनाउँछ। क्षारले रातो लिटमसलाई निलो बनाउँछ र अम्लसँग मिलेर लवण र पानी बनाउँछ।'
        : 'एउटै प्रकारका परमाणुबाट तत्व बन्छ भने दुई वा बढी तत्व रासायनिक रूपमा मिलेर यौगिक (जस्तै पानी H₂O) बन्छ।',
      summaryEn: grade >= 8
        ? 'Acids taste sour and turn blue litmus red. Bases turn red litmus blue and neutralize acids to form salt and water.'
        : 'Elements consist of one type of atom, while compounds like water (H₂O) form when elements chemically bond.',
      keyPointNe: 'शुद्ध पानीको pH मान ७ (तटस्थ / Neutral) हुन्छ।',
      keyPointEn: 'Pure water has a neutral pH value of 7.',
      experimentTitleNe: 'बेसार प्राकृतिक सूचक (Natural Indicator) परीक्षण',
      experimentTitleEn: 'Turmeric Natural Indicator Test',
      materialsNe: 'बेसार पाउडर, कागतीको रस र साबुन पानी',
      materialsEn: 'Turmeric powder, lemon juice, and mild soap water',
      stepsNe: ['सेतो कागजमा बेसारको पेस्ट लगाएर सुकाउनुहोस्।', 'साबुन पानी राख्दा रातो-खैरो र कागती राख्दा पुनः पहेँलो भएको अवलोकन गर्नुहोस्।'],
      stepsEn: ['Coat a paper strip with turmeric paste and dry it.', 'Add a drop of soap water (turns reddish-brown) and lemon juice (returns to yellow).'],
      quiz: [
        {
          questionNe: 'शुद्ध पानीको रासायनिक सूत्र कुन हो?',
          questionEn: 'What is the chemical formula of water?',
          optionsNe: ['CO₂', 'H₂O', 'NaCl', 'O₂'],
          optionsEn: ['CO₂', 'H₂O', 'NaCl', 'O₂'],
          correctIndex: 1,
          explanationNe: 'पानी दुई हाइड्रोजन र एक अक्सिजन परमाणु (H₂O) बाट बनेको हुन्छ।',
          explanationEn: 'Water is composed of two hydrogen atoms and one oxygen atom (H₂O).',
        },
      ],
    },
    earth_space: {
      id: `g${grade}_earth_space`,
      grade,
      branch: 'earth_space',
      unitLabelNe: `एकाइ ४ · कक्षा ${gradeNe}`,
      unitLabelEn: `Unit 4 · Grade ${grade}`,
      titleNe: grade >= 8 ? 'जलवायु परिवर्तन, भूकम्प र ब्रह्माण्ड' : 'पृथ्वीको संरचना र वातावरण संरक्षण',
      titleEn: grade >= 8 ? 'Climate Change, Earthquakes & Universe' : 'Earth Layers & Environmental Conservation',
      summaryNe: grade >= 8
        ? 'हरितगृह ग्यासको वृद्धिले विश्वव्यापी तापक्रम बढ्दैछ। नेपालको हिमाली पर्यावरण जोगाउन नवीकरणीय ऊर्जा र वृक्षरोपण आवश्यक छ।'
        : 'पृथ्वीको भित्री भाग क्रस्ट, म्यान्टल र कोर गरी तीन तहमा विभाजित छ। स्वच्छ हावा र पानीको संरक्षण हाम्रो कर्तव्य हो।',
      summaryEn: grade >= 8
        ? 'Rising greenhouse gases accelerate global warming. Renewable energy and reforestation protect Nepal’s Himalayan ecosystems.'
        : 'Earth has three main layers: crust, mantle, and core. Protecting forests, rivers, and clean air sustains all life.',
      keyPointNe: 'हिमालयको संरक्षणले नेपाल र दक्षिण एसियाको जलस्रोत जोगाउँछ।',
      keyPointEn: 'Conserving Himalayan glaciers safeguards freshwater across Nepal and South Asia.',
      experimentTitleNe: 'पृथ्वीको तह मोडल निर्माण',
      experimentTitleEn: 'Earth Cross-Section Model',
      materialsNe: 'रंगीन कागज वा माटो र कम्पास',
      materialsEn: 'Colored paper or clay and a drawing compass',
      stepsNe: ['केन्द्रमा भित्री कोर, त्यसबाहिर बाहिरी कोर, म्यान्टल र पातलो क्रस्ट कोर्नुहोस्।', 'प्रत्येक तहको मोटाइ र तापक्रम लेख्नुहोस्।'],
      stepsEn: ['Draw concentric circles for inner core, outer core, mantle, and crust.', 'Label thickness and temperature for each layer.'],
      quiz: [
        {
          questionNe: 'पृथ्वीको सबैभन्दा बाहिरी ठोस तहलाई के भनिन्छ?',
          questionEn: 'What is the outermost solid layer of Earth called?',
          optionsNe: ['कोर (Core)', 'म्यान्टल (Mantle)', 'क्रस्ट (Crust)', 'वायुमण्डल'],
          optionsEn: ['Core', 'Mantle', 'Crust', 'Atmosphere'],
          correctIndex: 2,
          explanationNe: 'हामी बसोबास गर्ने पृथ्वीको बाहिरी पातलो तहलाई क्रस्ट (Crust) भनिन्छ।',
          explanationEn: 'We live on Earth’s outermost solid rocky layer called the Crust.',
        },
      ],
    },
  };
}

export const ScienceKnowledgeView: React.FC = () => {
  const {
    effectiveRole,
    activeClassroom,
    preferredLanguage,
    openAiTeacherWithContext,
    logStudySession,
    showToast,
  } = useSchool();

  const isNe = preferredLanguage === 'ne';
  const isParentView = effectiveRole === 'parent';
  const [selectedGrade, setSelectedGrade] = useState<number>(activeClassroom?.gradeNumber || 1);

  useEffect(() => {
    if (activeClassroom?.gradeNumber) {
      setSelectedGrade(activeClassroom.gradeNumber);
    }
  }, [activeClassroom?.gradeNumber]);
  const [branch, setBranch] = useState<ScienceBranch>('biology');
  const [activeTab, setActiveTab] = useState<ScienceTab>('concept');
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [progressMap, setProgressMap] = useState<Record<string, CloudScienceProgress>>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_SCIENCE_KEY);
      return raw ? (JSON.parse(raw) as Record<string, CloudScienceProgress>) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    void loadCloudScienceProgress()
      .then((cloud) => {
        if (Object.keys(cloud).length > 0) {
          setProgressMap((prev) => {
            const merged = { ...prev, ...cloud };
            try {
              localStorage.setItem(LOCAL_SCIENCE_KEY, JSON.stringify(merged));
            } catch {
              // ignore
            }
            return merged;
          });
        }
      })
      .catch(() => {});
  }, []);

  const topicsForGrade = useMemo(() => buildGradeTopics(selectedGrade), [selectedGrade]);
  const topic = topicsForGrade[branch];
  const quizItem = topic.quiz[0];
  const savedTopicProgress = progressMap[topic.id];

  useEffect(() => {
    setSelectedOption(null);
  }, [topic.id]);

  const persistProgress = async (next: CloudScienceProgress) => {
    setProgressMap((prev) => {
      const updated = { ...prev, [topic.id]: next };
      try {
        localStorage.setItem(LOCAL_SCIENCE_KEY, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
    await saveCloudScienceProgress(topic.id, {
      grade: next.grade,
      branch: next.branch,
      topicTitle: next.topicTitle,
      experimentDone: next.experimentDone,
      quizScore: next.quizScore,
      quizTotal: next.quizTotal,
    }).catch(() => {});
  };

  const handleMarkExperiment = async () => {
    const next: CloudScienceProgress = {
      ownerId: 'local',
      grade: selectedGrade,
      branch,
      topicTitle: isNe ? topic.titleNe : topic.titleEn,
      experimentDone: true,
      quizScore: savedTopicProgress?.quizScore || 0,
      quizTotal: Math.max(savedTopicProgress?.quizTotal || 0, topic.quiz.length),
    };
    await persistProgress(next);
    await logStudySession({
      subjectId: 'science',
      subjectName: isNe ? 'विज्ञान र प्रविधि' : 'Science & Technology',
      activityType: 'reading',
      durationMinutes: 10,
      summary: `${isNe ? topic.experimentTitleNe : topic.experimentTitleEn} (Grade ${selectedGrade})`,
    });
    showToast(isNe ? 'प्रयोग पूरा भएको रेकर्ड सुरक्षित भयो!' : 'Science experiment completed & saved!');
  };

  const handleSelectQuizAnswer = async (idx: number) => {
    setSelectedOption(idx);
    const isRight = idx === quizItem.correctIndex;
    const next: CloudScienceProgress = {
      ownerId: 'local',
      grade: selectedGrade,
      branch,
      topicTitle: isNe ? topic.titleNe : topic.titleEn,
      experimentDone: savedTopicProgress?.experimentDone || false,
      quizScore: isRight ? 1 : savedTopicProgress?.quizScore || 0,
      quizTotal: 1,
    };
    await persistProgress(next);
    if (isRight) {
      showToast(isNe ? 'सही उत्तर! उत्कृष्ट विज्ञान ज्ञान।' : 'Correct answer! Great scientific reasoning.');
    }
  };

  const completedTopicsCount = useMemo(
    () => Object.values(progressMap).filter((p) => p.experimentDone || p.quizScore > 0).length,
    [progressMap]
  );

  const BranchIcon = BRANCH_META[branch].icon;

  return (
    <div className="space-y-6 w-full min-w-0 animate-fade-slide">
      {/* Header Hero Banner */}
      <section className="mss-emerald-hero rounded-3xl p-5 sm:p-7 text-white shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-[#ACFFF2] backdrop-blur-xs">
              <FlaskConical className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-medium text-[#ACFFF2]">
                {isNe ? 'नेपाल CDC अनुरूप · कक्षा १–१०' : 'Nepal CDC Aligned · Grades 1–10'}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                {isNe ? 'विज्ञान केन्द्र (Science Knowledge)' : 'Science Knowledge Center'}
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-[#D9F3EE]">
                {isNe
                  ? 'जीवविज्ञान, भौतिकशास्त्र, रसायनशास्त्र र पृथ्वी–अन्तरिक्ष — अवधारणा, प्रयोगात्मक ल्याब र क्विज।'
                  : 'Biology, Physics, Chemistry & Earth-Space — concepts, hands-on experiments & interactive quizzes.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl bg-white/10 px-4 py-3 backdrop-blur-xs shrink-0">
            <div>
              <p className="text-[11px] text-[#C7EAE3]">{isNe ? 'पूरा विषय' : 'Completed'}</p>
              <p className="font-mono-num text-xl font-bold text-white">{completedTopicsCount}</p>
            </div>
            <span className="h-8 w-px bg-white/20" aria-hidden="true" />
            <div>
              <p className="text-[11px] text-[#C7EAE3]">{isNe ? 'छानिएको कक्षा' : 'Active Grade'}</p>
              <p className="font-mono-num text-xl font-bold text-[#ACFFF2]">
                {isNe ? `कक्षा ${toNepaliDigits(selectedGrade)}` : `Grade ${selectedGrade}`}
              </p>
            </div>
          </div>
        </div>

        {/* Grade 1-10 Selector Row (Parent Mode ONLY — Students focus on their assigned class) */}
        {isParentView && (
          <div className="mt-5 flex items-center gap-1.5 overflow-x-auto pb-1">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((g) => {
              const active = selectedGrade === g;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => setSelectedGrade(g)}
                  className={`min-h-[38px] shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                    active
                      ? 'bg-white text-[#005F56] shadow-xs'
                      : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  {isNe ? `कक्षा ${toNepaliDigits(g)}` : `Grade ${g}`}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* 4 Scientific Branches Segmented Grid */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {(Object.keys(BRANCH_META) as ScienceBranch[]).map((bKey) => {
          const meta = BRANCH_META[bKey];
          const Icon = meta.icon;
          const active = branch === bKey;
          return (
            <button
              key={bKey}
              type="button"
              onClick={() => setBranch(bKey)}
              className={`flex min-h-[60px] items-center gap-3 rounded-2xl border p-3.5 text-left transition ${
                active
                  ? 'border-[#005F56] bg-[#005F56] text-white shadow-xs dark:border-[#7DD6C9] dark:bg-[#7DD6C9] dark:text-[#003732]'
                  : 'mss-glass-card text-[#181C1B] hover:border-[#005F56]/50 dark:text-[#DFE3E1]'
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span className="font-display text-sm sm:text-base font-semibold truncate">
                {isNe ? meta.labelNe : meta.labelEn}
              </span>
            </button>
          );
        })}
      </section>

      {/* Main Content Card with Concept / Experiment / Quiz Tabs */}
      <section className="mss-glass-card rounded-3xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#BDC9C6]/60 pb-4 dark:border-[#3E4947]">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#C7EAE3] text-[#005F56] dark:bg-[#2F4F4A] dark:text-[#7DD6C9]">
              <BranchIcon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-[#45645F] dark:text-[#ABCDC7]">
                {isNe ? topic.unitLabelNe : topic.unitLabelEn} · {isNe ? BRANCH_META[branch].labelNe : BRANCH_META[branch].labelEn}
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#181C1B] dark:text-white">
                {isNe ? topic.titleNe : topic.titleEn}
              </h2>
            </div>
          </div>

          <div className="inline-flex rounded-xl bg-[#EBEFED] p-1 dark:bg-[#262B2A]">
            {(
              [
                { id: 'concept', ne: 'अवधारणा', en: 'Concept' },
                { id: 'experiment', ne: 'प्रयोग', en: 'Lab' },
                { id: 'quiz', ne: 'क्विज', en: 'Quiz' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`min-h-[36px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                  activeTab === t.id
                    ? 'bg-white text-[#005F56] shadow-xs dark:bg-[#181C1B] dark:text-[#7DD6C9]'
                    : 'text-[#3E4947] dark:text-[#BDC9C6]'
                }`}
              >
                {isNe ? t.ne : t.en}
              </button>
            ))}
          </div>
        </div>

        {activeTab === 'concept' && (
          <div className="space-y-5">
            <p className="max-w-3xl text-base leading-relaxed text-[#181C1B] dark:text-[#DFE3E1]">
              {isNe ? topic.summaryNe : topic.summaryEn}
            </p>

            <div className="rounded-2xl border border-[#BDC9C6]/70 bg-[#F1F4F2] p-4 dark:border-[#3E4947] dark:bg-[#1C201F]">
              <p className="text-xs font-semibold text-[#005F56] dark:text-[#7DD6C9]">
                {isNe ? 'मुख्य बुँदा (Key Takeaway)' : 'Key Takeaway'}
              </p>
              <p className="mt-1 text-sm font-medium text-[#181C1B] dark:text-[#DFE3E1]">
                {isNe ? topic.keyPointNe : topic.keyPointEn}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() =>
                  void speakTextHybrid({
                    activeId: `sci_audio_${topic.id}`,
                    text: isNe ? `${topic.titleNe}। ${topic.summaryNe}` : `${topic.titleEn}. ${topic.summaryEn}`,
                    language: isNe ? 'ne' : 'en',
                  })
                }
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#BDC9C6] bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-[#181C1B] hover:bg-[#F1F4F2] dark:border-[#3E4947] dark:bg-[#262B2A] dark:text-white"
              >
                <Volume2 className="h-4 w-4 text-[#005F56] dark:text-[#7DD6C9]" />
                <span>{isNe ? 'आवाजमा सुन्नुहोस्' : 'Listen Aloud'}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  openAiTeacherWithContext({
                    chapterTitle: isNe ? topic.titleNe : topic.titleEn,
                    initialQuestion: isNe
                      ? `कक्षा ${selectedGrade} विज्ञान: ${topic.titleNe} सरल उदाहरण सहित बुझाइदिनुहोस्।`
                      : `Grade ${selectedGrade} Science: Please explain ${topic.titleEn} with simple examples.`,
                  })
                }
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#005F56] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#004E47] dark:bg-[#7DD6C9] dark:text-[#003732]"
              >
                <MessageSquareText className="h-4 w-4" />
                <span>{isNe ? 'डिजिटल शिक्षकलाई सोध्नुहोस्' : 'Ask Digital Teacher'}</span>
              </button>
            </div>
          </div>
        )}

        {activeTab === 'experiment' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-lg font-bold text-[#181C1B] dark:text-white">
                {isNe ? topic.experimentTitleNe : topic.experimentTitleEn}
              </h3>
              {savedTopicProgress?.experimentDone && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D] dark:text-[#7DD6C9]">
                  <CheckCircle2 className="h-4 w-4" />
                  {isNe ? 'प्रयोग पूरा भयो' : 'Experiment Completed'}
                </span>
              )}
            </div>

            <p className="text-sm text-[#3E4947] dark:text-[#BDC9C6]">
              <strong>{isNe ? 'आवश्यक सामग्री:' : 'Materials Needed:'}</strong>{' '}
              {isNe ? topic.materialsNe : topic.materialsEn}
            </p>

            <ol className="space-y-2.5 text-sm text-[#181C1B] dark:text-[#DFE3E1]">
              {(isNe ? topic.stepsNe : topic.stepsEn).map((step, i) => (
                <li
                  key={step}
                  className="flex items-start gap-3 rounded-xl border border-[#BDC9C6]/60 bg-[#F1F4F2] p-3.5 dark:border-[#3E4947] dark:bg-[#1C201F]"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#005F56] font-mono-num text-xs font-bold text-white dark:bg-[#7DD6C9] dark:text-[#003732]">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>

            <button
              type="button"
              onClick={() => void handleMarkExperiment()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#005F56] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#004E47] dark:bg-[#7DD6C9] dark:text-[#003732]"
            >
              <Sparkles className="h-4 w-4" />
              <span>{isNe ? 'प्रयोग पूरा भयो भनी सेभ गर्नुहोस्' : 'Mark Experiment Complete'}</span>
            </button>
          </div>
        )}

        {activeTab === 'quiz' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-[#45645F] dark:text-[#ABCDC7]">
                {isNe ? 'द्रुत विज्ञान ज्ञान परीक्षण' : 'Quick Science Check'}
              </p>
              {savedTopicProgress && savedTopicProgress.quizTotal > 0 && (
                <span className="inline-flex items-center gap-1.5 font-mono-num text-xs font-bold text-[#844229] dark:text-[#FFB59C]">
                  <Trophy className="h-3.5 w-3.5" />
                  {savedTopicProgress.quizScore}/{savedTopicProgress.quizTotal}
                </span>
              )}
            </div>

            <h3 className="font-display text-lg font-bold text-[#181C1B] dark:text-white">
              {isNe ? quizItem.questionNe : quizItem.questionEn}
            </h3>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {(isNe ? quizItem.optionsNe : quizItem.optionsEn).map((opt, idx) => {
                const picked = selectedOption === idx;
                const isCorrect = idx === quizItem.correctIndex;
                let style =
                  'border-[#BDC9C6] bg-white text-[#181C1B] hover:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C201F] dark:text-[#DFE3E1]';
                if (selectedOption !== null) {
                  if (isCorrect) {
                    style = 'border-[#15803D] bg-emerald-50 text-emerald-900 dark:border-[#7DD6C9] dark:bg-emerald-950/40 dark:text-[#ACFFF2]';
                  } else if (picked) {
                    style = 'border-rose-500 bg-rose-50 text-rose-900 dark:border-rose-500 dark:bg-rose-950/40 dark:text-rose-200';
                  }
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => void handleSelectQuizAnswer(idx)}
                    className={`flex min-h-[48px] items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-semibold transition ${style}`}
                  >
                    <span>{opt}</span>
                    {selectedOption !== null && isCorrect && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D] dark:text-[#7DD6C9]" />
                    )}
                  </button>
                );
              })}
            </div>

            {selectedOption !== null && (
              <div className="rounded-2xl border border-[#BDC9C6]/70 bg-[#F1F4F2] p-4 text-sm text-[#181C1B] dark:border-[#3E4947] dark:bg-[#1C201F] dark:text-[#DFE3E1]">
                <strong>{isNe ? 'व्याख्या:' : 'Explanation:'}</strong>{' '}
                {isNe ? quizItem.explanationNe : quizItem.explanationEn}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
