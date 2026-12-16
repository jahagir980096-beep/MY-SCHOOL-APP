import type {
  BilingualText,
  ComputerChapter,
  ComputerDiagramId,
  ComputerGlossaryWord,
  ComputerLabId,
  ComputerLesson,
  ComputerMcqQuestion,
} from './computerCurriculumTypes';

export interface LessonSeed {
  titleNe: string;
  titleEn: string;
  focusNe: string;
  focusEn: string;
  detailNe: string;
  detailEn: string;
  exampleNe: string;
  exampleEn: string;
  stepNe: string;
  stepEn: string;
  keyTerm: string;
  termNe: string;
  termEn: string;
  mcqQNe: string;
  mcqQEn: string;
  mcqOptionsNe: [string, string, string, string];
  mcqOptionsEn: [string, string, string, string];
  mcqCorrect: number;
  mcqExpNe: string;
  mcqExpEn: string;
  tfNe: string;
  tfEn: string;
  tfAnswer: boolean;
  tfExpNe: string;
  tfExpEn: string;
  blankNe: string;
  blankEn: string;
  blankAnsNe: string;
  blankAnsEn: string;
  blankAccept: string[];
  diagramId?: ComputerDiagramId;
  labId?: ComputerLabId;
}

export interface ChapterSeed {
  grade: number;
  chapterNumber: number;
  titleNe: string;
  titleEn: string;
  summaryNe: string;
  summaryEn: string;
  diagramId: ComputerDiagramId;
  diagramCaptionNe: string;
  diagramCaptionEn: string;
  labId: ComputerLabId;
  practicalTaskNe: string;
  practicalTaskEn: string;
  pictureTestQNe: string;
  pictureTestQEn: string;
  pictureTestOptsNe: [string, string, string, string];
  pictureTestOptsEn: [string, string, string, string];
  pictureTestCorrect: number;
  pictureTestExpNe: string;
  pictureTestExpEn: string;
  practicalTestQNe: string;
  practicalTestQEn: string;
  practicalTestOptsNe: [string, string, string, string];
  practicalTestOptsEn: [string, string, string, string];
  practicalTestCorrect: number;
  practicalTestExpNe: string;
  practicalTestExpEn: string;
  extraGlossary: ComputerGlossaryWord[];
  lessons: [LessonSeed, LessonSeed, LessonSeed, LessonSeed, LessonSeed];
}

const bi = (ne: string, en: string): BilingualText => ({ ne, en });

const NEPALI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
export function toNeNum(n: number): string {
  return String(n).replace(/[0-9]/g, (d) => NEPALI_DIGITS[Number(d)] ?? d);
}

export function buildChapterFromSeed(seed: ChapterSeed): ComputerChapter {
  const chapterId = `c${seed.grade}_ch${seed.chapterNumber}`;

  const lessons: ComputerLesson[] = seed.lessons.map((ls, idx) => {
    const lessonNumber = idx + 1;
    const lessonId = `${chapterId}_l${lessonNumber}`;
    const diagramId = ls.diagramId ?? seed.diagramId;
    const labId = ls.labId ?? seed.labId;

    const prevLesson = idx > 0 ? seed.lessons[idx - 1] : seed.lessons[seed.lessons.length - 1];
    const nextLesson = idx < seed.lessons.length - 1 ? seed.lessons[idx + 1] : seed.lessons[0];

    const glossaryWords: ComputerGlossaryWord[] = [
      { term: ls.keyTerm, meaning: bi(ls.termNe, ls.termEn) },
      ...seed.extraGlossary.slice(0, 2),
      {
        term: prevLesson.keyTerm,
        meaning: bi(prevLesson.termNe, prevLesson.termEn),
      },
    ].filter(
      (item, pos, arr) =>
        arr.findIndex((x) => x.term.toLowerCase() === item.term.toLowerCase()) === pos
    );

    const secondaryMcq: ComputerMcqQuestion = {
      id: `${lessonId}_mcq_2`,
      question: bi(
        `"${ls.keyTerm}" को सही अर्थ कुन हो?`,
        `Which statement correctly describes "${ls.keyTerm}"?`
      ),
      options: [
        bi(ls.termNe, ls.termEn),
        bi(
          'यसको कम्प्युटरमा कुनै उपयोग हुँदैन।',
          'It has no role or use inside a computer system.'
        ),
        bi(
          'यो केवल कागजको किताबमा मात्र चल्ने वस्तु हो।',
          'It only works on printed paper notebooks.'
        ),
        bi(
          'यसले कम्प्युटरको बिजुली सधैँ बन्द गरिदिन्छ।',
          'It permanently turns off the computer power supply.'
        ),
      ],
      correctIndex: 0,
      explanation: bi(
        `"${ls.keyTerm}" भन्नाले ${ls.termNe} हो।`,
        `"${ls.keyTerm}" means: ${ls.termEn}.`
      ),
      questionKind: 'concept',
    };

    return {
      id: lessonId,
      grade: seed.grade,
      chapterNumber: seed.chapterNumber,
      lessonNumber,
      title: bi(ls.titleNe, ls.titleEn),
      objectives: [
        bi(
          `"${ls.titleNe}" को मुख्य अवधारणा र उपयोगिता बुझ्न।`,
          `Understand the core concept and everyday purpose of "${ls.titleEn}".`
        ),
        bi(
          `"${ls.keyTerm}" शब्दको अर्थ जानेर वास्तविक उदाहरण दिन।`,
          `Define "${ls.keyTerm}" accurately and connect it to real-life computer usage.`
        ),
        bi(
          `चरणबद्ध निर्देशन अनुसार प्रयोगात्मक अभ्यास (${seed.titleNe}) पूरा गर्न।`,
          `Complete the hands-on guided practice activity for ${seed.titleEn} step by step.`
        ),
      ],
      simpleExplanation: bi(ls.focusNe, ls.focusEn),
      detailedLesson: [
        bi(
          `कक्षा ${toNeNum(seed.grade)} को अध्याय ${toNeNum(seed.chapterNumber)} (${seed.titleNe}) अन्तर्गतको यो पाठ "${ls.titleNe}" ले विद्यार्थीलाई आधारभूत ज्ञानदेखि व्यावहारिक प्रयोगसम्म स्पष्ट बनाउँछ। ${ls.focusNe}`,
          `In Class ${seed.grade}, Chapter ${seed.chapterNumber} (${seed.titleEn}), this lesson on "${ls.titleEn}" builds clear foundational understanding and practical confidence. ${ls.focusEn}`
        ),
        bi(ls.detailNe, ls.detailEn),
        bi(
          `जब हामी "${ls.keyTerm}" (${ls.termNe}) लाई राम्ररी बुझ्छौँ, तब कम्प्युटरमा काम गर्न सजिलो, छिटो र सुरक्षित हुन्छ। यसको सम्बन्ध "${nextLesson.titleNe}" सँग पनि जोडिएको हुन्छ। दैनिक जीवनमा ${ls.exampleNe}`,
          `When students clearly understand "${ls.keyTerm}" (${ls.termEn}), working on a computer becomes faster, cleaner, and safer. This topic also connects directly to "${nextLesson.titleEn}". In daily life, ${ls.exampleEn}`
        ),
      ],
      realWorldExamples: [
        bi(ls.exampleNe, ls.exampleEn),
        bi(
          `विद्यालयको कम्प्युटर ल्याब र घरको अध्ययन कोठामा विद्यार्थीहरूले "${ls.titleNe}" प्रयोग गरी गृहकार्य, चित्र वा परियोजना तयार गर्छन्।`,
          `In school computer labs and at home, students apply "${ls.titleEn}" to finish classwork, drawings, documents, and projects accurately.`
        ),
        bi(
          `नेपालका विद्यालय, बैंक, अस्पताल र कार्यालयहरूमा दैनिक डिजिटल काम व्यवस्थित गर्न "${ls.keyTerm}" सम्बन्धी सीप उपयोगी हुन्छ।`,
          `In schools, banks, hospitals, and offices across Nepal, skills related to "${ls.keyTerm}" help organize digital work reliably.`
        ),
      ],
      diagramId,
      diagramCaption: bi(
        `${seed.diagramCaptionNe} — पाठ: ${ls.titleNe}`,
        `${seed.diagramCaptionEn} — Lesson: ${ls.titleEn}`
      ),
      stepByStep: [
        bi(
          `चरण १: तल दिइएको चित्र ध्यानपूर्वक हेर्नुहोस् र "${ls.keyTerm}" को भाग वा कार्य पहिचान गर्नुहोस्।`,
          `Step 1: Observe the labeled diagram carefully and locate the concept or part for "${ls.keyTerm}".`
        ),
        bi(`चरण २: ${ls.stepNe}`, `Step 2: ${ls.stepEn}`),
        bi(
          `चरण ३: प्रयोगात्मक ल्याब खोलेर "${seed.practicalTaskNe}" मा कम्तीमा २ मिनेट अभ्यास गर्नुहोस्।`,
          `Step 3: Open the interactive Practical Lab and spend at least 2 minutes practicing "${seed.practicalTaskEn}".`
        ),
        bi(
          `चरण ४: पाठको अन्त्यमा रहेका MCQ, ठीक/बेठीक र खाली ठाउँ भर्ने अभ्यास पूरा गरी आफ्नो उत्तर जाँच्नुहोस्।`,
          `Step 4: Complete the MCQ Quiz, True/False, and Fill in the Blanks at the end of this lesson and review the explanations.`
        ),
      ],
      practicalActivity: {
        title: bi(`प्रयोगात्मक अभ्यास: ${ls.titleNe}`, `Practical Activity: ${ls.titleEn}`),
        instructions: bi(
          `${ls.stepNe} यसपछि तलको "प्रयोगात्मक ल्याब खोल्नुहोस्" बटन थिचेर ${seed.practicalTaskNe} अभ्यास गर्नुहोस्।`,
          `${ls.stepEn} Next, tap "Open Practical Lab" below to practice ${seed.practicalTaskEn}.`
        ),
        labId,
      },
      importantPoints: [
        bi(ls.focusNe, ls.focusEn),
        bi(`मुख्य शब्द "${ls.keyTerm}": ${ls.termNe}`, `Key Term "${ls.keyTerm}": ${ls.termEn}`),
        bi(`अभ्यास टिप: ${ls.stepNe}`, `Practice Tip: ${ls.stepEn}`),
        bi(
          `नियमित अभ्यास र सुरक्षित प्रयोगले कम्प्युटर सीप बलियो बनाउँछ।`,
          `Regular practice and safe computer habits build strong digital skills.`
        ),
      ],
      newWords: glossaryWords,
      practiceQuestions: [
        {
          question: bi(
            `१. "${ls.titleNe}" भनेको के हो? सरल भाषामा लेख्नुहोस्।`,
            `1. What is "${ls.titleEn}"? Explain in simple words.`
          ),
          answer: bi(ls.focusNe, ls.focusEn),
        },
        {
          question: bi(
            `२. "${ls.keyTerm}" को अर्थ के हो र यसको एउटा उदाहरण दिनुहोस्।`,
            `2. What does "${ls.keyTerm}" mean? Give one real-world example.`
          ),
          answer: bi(
            `"${ls.keyTerm}" भन्नाले ${ls.termNe} हो। उदाहरण: ${ls.exampleNe}`,
            `"${ls.keyTerm}" means ${ls.termEn}. Example: ${ls.exampleEn}`
          ),
        },
        {
          question: bi(
            `३. "${ls.titleNe}" को अभ्यास गर्दा अपनाउनुपर्ने मुख्य चरण के हो?`,
            `3. What is the key step to follow when practicing "${ls.titleEn}"?`
          ),
          answer: bi(ls.stepNe, ls.stepEn),
        },
      ],
      mcqQuiz: [
        {
          id: `${lessonId}_mcq_1`,
          question: bi(ls.mcqQNe, ls.mcqQEn),
          options: ls.mcqOptionsNe.map((optNe, oIdx) => bi(optNe, ls.mcqOptionsEn[oIdx])),
          correctIndex: ls.mcqCorrect,
          explanation: bi(ls.mcqExpNe, ls.mcqExpEn),
          questionKind: 'concept',
        },
        secondaryMcq,
      ],
      trueFalse: [
        {
          id: `${lessonId}_tf_1`,
          statement: bi(ls.tfNe, ls.tfEn),
          isTrue: ls.tfAnswer,
          explanation: bi(ls.tfExpNe, ls.tfExpEn),
        },
        {
          id: `${lessonId}_tf_2`,
          statement: bi(
            `"${ls.keyTerm}" को अर्थ: ${ls.termNe}`,
            `"${ls.keyTerm}" means: ${ls.termEn}`
          ),
          isTrue: true,
          explanation: bi(
            `ठीक! "${ls.keyTerm}" को परिभाषा यही हो।`,
            `True! That is the exact definition of "${ls.keyTerm}".`
          ),
        },
      ],
      fillBlanks: [
        {
          id: `${lessonId}_fb_1`,
          sentence: bi(ls.blankNe, ls.blankEn),
          answer: bi(ls.blankAnsNe, ls.blankAnsEn),
          acceptableAnswers: [
            ls.blankAnsEn.toLowerCase(),
            ls.blankAnsNe.toLowerCase(),
            ...ls.blankAccept.map((a) => a.toLowerCase()),
          ],
          hint: bi(
            `सङ्केत: "${ls.keyTerm}" वा पाठको मुख्य शब्द सम्झनुहोस्।`,
            `Hint: Remember the key term "${ls.keyTerm}" from this lesson.`
          ),
        },
      ],
      homework: [
        bi(
          `कापीमा "${ls.titleNe}" शीर्षक लेखेर यसका ३ वटा मुख्य बुँदाहरू सफा अक्षरमा सार्नुहोस्।`,
          `Write the heading "${ls.titleEn}" in your notebook and list 3 important points neatly.`
        ),
        bi(
          `"${ls.keyTerm}" र अन्य नयाँ शब्दहरूको अर्थ नेपाली र English दुवैमा लेखेर सम्झनुहोस्।`,
          `Write the meaning of "${ls.keyTerm}" and the new computer words in both Nepali and English.`
        ),
        bi(`प्रयोगात्मक गृहकार्य: ${ls.stepNe}`, `Practical Homework: ${ls.stepEn}`),
      ],
    };
  });

  const chapterTest: ComputerMcqQuestion[] = [
    ...seed.lessons.map((ls, idx) => ({
      id: `${chapterId}_test_l${idx + 1}`,
      question: bi(ls.mcqQNe, ls.mcqQEn),
      options: ls.mcqOptionsNe.map((oNe, oIdx) => bi(oNe, ls.mcqOptionsEn[oIdx])),
      correctIndex: ls.mcqCorrect,
      explanation: bi(ls.mcqExpNe, ls.mcqExpEn),
      questionKind: 'concept' as const,
    })),
    {
      id: `${chapterId}_test_pic`,
      question: bi(seed.pictureTestQNe, seed.pictureTestQEn),
      options: seed.pictureTestOptsNe.map((oNe, oIdx) => bi(oNe, seed.pictureTestOptsEn[oIdx])),
      correctIndex: seed.pictureTestCorrect,
      explanation: bi(seed.pictureTestExpNe, seed.pictureTestExpEn),
      diagramId: seed.diagramId,
      questionKind: 'picture',
    },
    {
      id: `${chapterId}_test_prac`,
      question: bi(seed.practicalTestQNe, seed.practicalTestQEn),
      options: seed.practicalTestOptsNe.map((oNe, oIdx) => bi(oNe, seed.practicalTestOptsEn[oIdx])),
      correctIndex: seed.practicalTestCorrect,
      explanation: bi(seed.practicalTestExpNe, seed.practicalTestExpEn),
      questionKind: 'practical',
    },
  ];

  return {
    id: chapterId,
    grade: seed.grade,
    chapterNumber: seed.chapterNumber,
    title: bi(seed.titleNe, seed.titleEn),
    summary: bi(seed.summaryNe, seed.summaryEn),
    diagramId: seed.diagramId,
    recommendedLabId: seed.labId,
    lessons,
    chapterTest,
  };
}
