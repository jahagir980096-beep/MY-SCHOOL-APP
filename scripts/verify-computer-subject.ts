import fs from 'node:fs';
import path from 'node:path';
import {
  COMPUTER_DIAGRAM_CATALOG,
  COMPUTER_LABS_META,
  getAllComputerSyllabi,
} from '../src/lib/computerCurriculum';
import {
  evaluateSpreadsheetCell,
  runSafePythonCode,
} from '../src/lib/pythonMiniInterpreter';
import {
  computeComputerSummary,
  markComputerLessonCompleted,
  recordComputerChapterTest,
  recordComputerLabActivity,
  recordTypingSession,
} from '../src/lib/computerProgressStore';

let passed = 0;
let failed = 0;

function check(label: string, cond: boolean, detail?: string) {
  if (cond) {
    passed += 1;
    console.log(`  [PASS] ${label}`);
  } else {
    failed += 1;
    console.error(`  [FAIL] ${label}${detail ? ` -> ${detail}` : ''}`);
  }
}

console.log('=== MY SMART SCHOOL — Computer Subject (Class 1–10) Verification ===');

const syllabi = getAllComputerSyllabi();
check('Exactly 10 grade syllabi (Class 1–10)', syllabi.length === 10);

let totalChapters = 0;
let totalLessons = 0;
const seenChapterIds = new Set<string>();
const seenLessonIds = new Set<string>();
let all16SectionsValid = true;
let chapterTestsValid = true;
let gradeIsolationValid = true;

for (let idx = 0; idx < syllabi.length; idx += 1) {
  const s = syllabi[idx];
  const expectedGrade = idx + 1;
  if (s.grade !== expectedGrade || s.chapters.length !== 10) {
    gradeIsolationValid = false;
  }
  for (const ch of s.chapters) {
    totalChapters += 1;
    if (ch.grade !== expectedGrade || seenChapterIds.has(ch.id)) {
      gradeIsolationValid = false;
    }
    seenChapterIds.add(ch.id);

    const hasPicQ = ch.chapterTest.some((q) => q.questionKind === 'picture' && Boolean(q.diagramId));
    const hasPracQ = ch.chapterTest.some((q) => q.questionKind === 'practical');
    if (ch.chapterTest.length < 7 || !hasPicQ || !hasPracQ) {
      chapterTestsValid = false;
    }

    if (ch.lessons.length < 5) all16SectionsValid = false;
    for (const les of ch.lessons) {
      totalLessons += 1;
      if (les.grade !== expectedGrade || seenLessonIds.has(les.id)) {
        gradeIsolationValid = false;
      }
      seenLessonIds.add(les.id);

      const ok =
        les.title.ne.length > 3 &&
        les.title.en.length > 3 &&
        les.objectives.length >= 2 &&
        les.simpleExplanation.ne.length > 20 &&
        les.simpleExplanation.en.length > 20 &&
        les.detailedLesson.length >= 2 &&
        les.realWorldExamples.length >= 2 &&
        Boolean(les.diagramId) &&
        les.diagramCaption.ne.length > 5 &&
        les.stepByStep.length >= 3 &&
        Boolean(les.practicalActivity.labId) &&
        les.importantPoints.length >= 3 &&
        les.newWords.length >= 2 &&
        les.practiceQuestions.length >= 2 &&
        les.mcqQuiz.length >= 1 &&
        les.trueFalse.length >= 1 &&
        les.fillBlanks.length >= 1 &&
        les.homework.length >= 2;
      if (!ok) all16SectionsValid = false;
    }
  }
}

check('Total chapters across Class 1–10 === 100', totalChapters === 100, `got ${totalChapters}`);
check('Total unique lessons across Class 1–10 === 500', totalLessons === 500, `got ${totalLessons}`);
check('Strict grade isolation (no shared chapter/lesson IDs across classes)', gradeIsolationValid);
check('Every single lesson has all 16 rich sections in Nepali & English', all16SectionsValid);
check('Every chapter has 7-question test with Picture Identification & Practical Q', chapterTestsValid);
check('18 offline bilingual diagrams registered', COMPUTER_DIAGRAM_CATALOG.length === 18);
check('11 interactive practical labs registered', COMPUTER_LABS_META.length === 11);

// Zero Hindi audit across all Computer Subject files
const hindiForbiddenPatterns = [
  /हिन्दी|हिंदी/,
  /कीजिए|करिए|बताइए|समझाइए|लिखिए|सीखेंगे|पढ़ेंगे/,
  /क्योंकि|इसलिए|इसके बाद|आपके|तुम्हारे|अपनी|होता है|होती है|कहते हैं|जाता है|सकता है|सकते हैं/,
];
const filesToAudit = [
  'src/lib/computerCurriculumTypes.ts',
  'src/lib/computerLessonBuilder.ts',
  'src/lib/computerSyllabusEngine.ts',
  'src/lib/computerDataG1G2.ts',
  'src/lib/computerDataG3G4.ts',
  'src/lib/computerDataG5G6.ts',
  'src/lib/computerDataG7G8.ts',
  'src/lib/computerDataG9G10.ts',
  'src/lib/computerCurriculum.ts',
  'src/lib/computerProgressStore.ts',
  'src/components/computer/ComputerVisualDiagrams.tsx',
  'src/components/computer/TypingMasterLab.tsx',
  'src/components/computer/ComputerPracticalLab.tsx',
  'src/components/ComputerSubjectView.tsx',
];
const hindiHits: string[] = [];
for (const rel of filesToAudit) {
  const full = path.resolve(process.cwd(), rel);
  const content = fs.readFileSync(full, 'utf8');
  for (const re of hindiForbiddenPatterns) {
    const m = content.match(re);
    if (m) {
      hindiHits.push(`${rel}: "${m[0]}"`);
    }
  }
}
check('Zero Hindi words anywhere in Computer Subject files (Nepali & English ONLY)', hindiHits.length === 0, hindiHits.join('; '));

// Spreadsheet Formula Evaluator Tests
const testGrid = {
  A1: '10',
  A2: '20',
  A3: '30',
  B1: '=SUM(A1:A3)',
  B2: '=AVERAGE(A1:A3)',
  B3: '=MAX(A1:A3)',
  B4: '=MIN(A1:A3)',
  B5: '=COUNT(A1:A3)',
  C1: '=B1+5',
  D1: '=D2',
  D2: '=D1',
};
check('Spreadsheet =SUM(A1:A3) === 60', evaluateSpreadsheetCell('B1', testGrid) === '60');
check('Spreadsheet =AVERAGE(A1:A3) === 20', evaluateSpreadsheetCell('B2', testGrid) === '20');
check('Spreadsheet =MAX & =MIN & =COUNT', evaluateSpreadsheetCell('B3', testGrid) === '30' && evaluateSpreadsheetCell('B4', testGrid) === '10' && evaluateSpreadsheetCell('B5', testGrid) === '3');
check('Spreadsheet chained formula =B1+5 === 65', evaluateSpreadsheetCell('C1', testGrid) === '65');
check('Spreadsheet cycle protection returns #CYCLE!', evaluateSpreadsheetCell('D1', testGrid) === '#CYCLE!');

// Safe Python Interpreter Tests
const pyRes1 = runSafePythonCode(`
marks = [80, 90, 100]
def double(x):
    return x * 2
print("SUM", sum(marks))
print("DBL", double(12))
for i in range(1, 4):
    print(f"Row {i}")
`);
check(
  'Safe Python interpreter runs lists, functions, loops & f-strings',
  pyRes1.error === null &&
    pyRes1.output.join('|') === 'SUM 270|DBL 24|Row 1|Row 2|Row 3',
  pyRes1.error || pyRes1.output.join('|')
);

const pyLoopGuard = runSafePythonCode(`
x = 1
while x > 0:
    x += 1
`);
check('Safe Python interpreter stops infinite loops safely', Boolean(pyLoopGuard.error));

// Progress Store Tests (with in-memory localStorage polyfill for Node)
const memStore = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => memStore.get(k) ?? null,
  setItem: (k: string, v: string) => {
    memStore.set(k, v);
  },
  removeItem: (k: string) => {
    memStore.delete(k);
  },
  clear: () => memStore.clear(),
  key: (i: number) => Array.from(memStore.keys())[i] ?? null,
  get length() {
    return memStore.size;
  },
};

markComputerLessonCompleted('c1_ch1_l1', 'c1_ch1', ['c1_ch1_l1']);
recordComputerChapterTest('c1_ch1', 1, 6, 7);
recordComputerLabActivity('python', 100);
const finalState = recordTypingSession({
  language: 'en',
  mode: 'words',
  wpm: 38,
  accuracy: 96,
  charactersTyped: 120,
  mistakes: 5,
  durationSec: 38,
});
const sum = computeComputerSummary(finalState);
check(
  'Progress store records lessons, chapter tests, labs, and typing WPM',
  sum.completedLessons === 1 &&
    sum.completedChapters === 1 &&
    sum.completedLabsCount === 2 &&
    sum.bestWpm === 38 &&
    sum.avgQuizPercentage === 86
);

console.log(`\nSummary: ${passed} passed, ${failed} failed.`);
if (failed > 0) {
  process.exit(1);
}
