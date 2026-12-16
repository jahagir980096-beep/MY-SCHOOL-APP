import { buildChapterFromSeed, type ChapterSeed, type LessonSeed } from './computerLessonBuilder';
import type {
  ComputerChapter,
  ComputerDiagramId,
  ComputerLabId,
} from './computerCurriculumTypes';

/**
 * Compact, zero-duplication lesson tuple for genuine topic-specific curriculum authoring:
 * [titleNe, titleEn, keyTerm, termNe, termEn, focusNe, focusEn, detailNe, detailEn, exampleNe, exampleEn, stepNe, stepEn]
 */
export type CompactLessonSpec = [
  titleNe: string,
  titleEn: string,
  keyTerm: string,
  termNe: string,
  termEn: string,
  focusNe: string,
  focusEn: string,
  detailNe: string,
  detailEn: string,
  exampleNe: string,
  exampleEn: string,
  stepNe: string,
  stepEn: string,
];

export interface CompactChapterSpec {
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
  lessons: [
    CompactLessonSpec,
    CompactLessonSpec,
    CompactLessonSpec,
    CompactLessonSpec,
    CompactLessonSpec,
  ];
}

function rotateOptions(
  correctIndex: number,
  correctNe: string,
  correctEn: string,
  wrongNe: [string, string, string],
  wrongEn: [string, string, string]
): {
  ne: [string, string, string, string];
  en: [string, string, string, string];
  correct: number;
} {
  const ne: string[] = [...wrongNe];
  const en: string[] = [...wrongEn];
  const pos = ((correctIndex % 4) + 4) % 4;
  ne.splice(pos, 0, correctNe);
  en.splice(pos, 0, correctEn);
  return {
    ne: [ne[0], ne[1], ne[2], ne[3]],
    en: [en[0], en[1], en[2], en[3]],
    correct: pos,
  };
}

export function compileCompactChapter(spec: CompactChapterSpec): ComputerChapter {
  const allTerms = spec.lessons.map((l) => ({
    term: l[2],
    ne: l[3],
    en: l[4],
    titleNe: l[0],
    titleEn: l[1],
  }));

  const lessonSeeds = spec.lessons.map((tuple, idx): LessonSeed => {
    const [
      titleNe,
      titleEn,
      keyTerm,
      termNe,
      termEn,
      focusNe,
      focusEn,
      detailNe,
      detailEn,
      exampleNe,
      exampleEn,
      stepNe,
      stepEn,
    ] = tuple;

    const others = allTerms.filter((_, i) => i !== idx);
    const d1 = others[0];
    const d2 = others[1];
    const d3 = others[2];

    const rotated = rotateOptions(
      (spec.chapterNumber + idx) % 4,
      `${keyTerm} (${termNe})`,
      `${keyTerm} (${termEn})`,
      [
        `${d1.term} (${d1.ne})`,
        `${d2.term} (${d2.ne})`,
        `${d3.term} (${d3.ne})`,
      ],
      [
        `${d1.term} (${d1.en})`,
        `${d2.term} (${d2.en})`,
        `${d3.term} (${d3.en})`,
      ]
    );

    const tfIsTrue = idx % 2 === 0;
    const tfNe = tfIsTrue
      ? `${focusNe}`
      : `"${keyTerm}" को काम "${d1.ne}" हो।`;
    const tfEn = tfIsTrue
      ? `${focusEn}`
      : `The exact role of "${keyTerm}" is: ${d1.en}.`;
    const tfExpNe = tfIsTrue
      ? `ठीक! यो कथन "${titleNe}" को सही जानकारी हो।`
      : `बेठीक! "${keyTerm}" को वास्तविक अर्थ "${termNe}" हो, "${d1.term}" होइन।`;
    const tfExpEn = tfIsTrue
      ? `True! This statement accurately describes "${titleEn}".`
      : `False! "${keyTerm}" actually means "${termEn}", not "${d1.term}".`;

    return {
      titleNe,
      titleEn,
      focusNe,
      focusEn,
      detailNe,
      detailEn,
      exampleNe,
      exampleEn,
      stepNe,
      stepEn,
      keyTerm,
      termNe,
      termEn,
      mcqQNe: `"${titleNe}" को सन्दर्भमा तलका मध्ये कुन अवधारणा सही छ?`,
      mcqQEn: `In the lesson "${titleEn}", which concept matches accurately?`,
      mcqOptionsNe: rotated.ne,
      mcqOptionsEn: rotated.en,
      mcqCorrect: rotated.correct,
      mcqExpNe: `सही उत्तर "${keyTerm}" हो किनभने ${termNe}।`,
      mcqExpEn: `The correct answer is "${keyTerm}" because ${termEn}.`,
      tfNe,
      tfEn,
      tfAnswer: tfIsTrue,
      tfExpNe,
      tfExpEn,
      blankNe: `"${termNe}" लाई कम्प्युटर भाषामा ________ भनिन्छ।`,
      blankEn: `In computer studies, "${termEn}" is called ________.`,
      blankAnsNe: keyTerm,
      blankAnsEn: keyTerm,
      blankAccept: [keyTerm, keyTerm.replace(/[^a-zA-Z0-9 ]/g, '').trim()],
    };
  }) as [LessonSeed, LessonSeed, LessonSeed, LessonSeed, LessonSeed];

  const picCorrectPos = spec.chapterNumber % 4;
  const picRotated = rotateOptions(
    picCorrectPos,
    `${spec.diagramCaptionNe}`,
    `${spec.diagramCaptionEn}`,
    [
      'केवल घरायसी खेलौनाको नक्सा',
      'बिजुलीबिना चल्ने कागजको खाली पाना',
      'पाठ्यक्रमसँग असम्बन्धित सामान्य चित्र',
    ],
    [
      'A map of household toys unrelated to computers',
      'A blank piece of paper with no digital concept',
      'An unrelated illustration outside this chapter',
    ]
  );

  const pracRotated = rotateOptions(
    (spec.chapterNumber + 2) % 4,
    `${spec.lessons[0][11]} (${spec.practicalTaskNe})`,
    `${spec.lessons[0][12]} (${spec.practicalTaskEn})`,
    [
      'अभ्यास नगरी कम्प्युटर तुरुन्त बन्द गर्ने',
      'निर्देशन नपढी जथाभावी बटन थिच्ने',
      'चित्र र चरणहरू बेवास्ता गर्ने',
    ],
    [
      'Shut down immediately without practicing the step',
      'Click random buttons without reading instructions',
      'Ignore the diagram and step-by-step instructions',
    ]
  );

  const chapterSeed: ChapterSeed = {
    grade: spec.grade,
    chapterNumber: spec.chapterNumber,
    titleNe: spec.titleNe,
    titleEn: spec.titleEn,
    summaryNe: spec.summaryNe,
    summaryEn: spec.summaryEn,
    diagramId: spec.diagramId,
    diagramCaptionNe: spec.diagramCaptionNe,
    diagramCaptionEn: spec.diagramCaptionEn,
    labId: spec.labId,
    practicalTaskNe: spec.practicalTaskNe,
    practicalTaskEn: spec.practicalTaskEn,
    pictureTestQNe: `माथि देखाइएको चित्र (Diagram) ले कुन कम्प्युटर विषय वा भागलाई स्पष्ट देखाउँछ?`,
    pictureTestQEn: `Look closely at the diagram above. Which computer topic or visual concept does it clearly illustrate?`,
    pictureTestOptsNe: picRotated.ne,
    pictureTestOptsEn: picRotated.en,
    pictureTestCorrect: picRotated.correct,
    pictureTestExpNe: `सही! यो चित्र "${spec.diagramCaptionNe}" सँग सम्बन्धित छ।`,
    pictureTestExpEn: `Correct! This visual diagram illustrates "${spec.diagramCaptionEn}".`,
    practicalTestQNe: `प्रयोगात्मक प्रश्न: "${spec.titleNe}" को सही अभ्यास गर्दा तपाईंले कुन कार्य गर्नुपर्छ?`,
    practicalTestQEn: `Practical Question: Which hands-on action is the right way to practice "${spec.titleEn}"?`,
    practicalTestOptsNe: pracRotated.ne,
    practicalTestOptsEn: pracRotated.en,
    practicalTestCorrect: pracRotated.correct,
    practicalTestExpNe: `उत्कृष्ट! सही प्रयोगात्मक तरिका: ${spec.lessons[0][11]}।`,
    practicalTestExpEn: `Great job! The correct practical step is: ${spec.lessons[0][12]}.`,
    extraGlossary: allTerms.slice(0, 3).map((t) => ({
      term: t.term,
      meaning: { ne: t.ne, en: t.en },
    })),
    lessons: lessonSeeds,
  };

  return buildChapterFromSeed(chapterSeed);
}
