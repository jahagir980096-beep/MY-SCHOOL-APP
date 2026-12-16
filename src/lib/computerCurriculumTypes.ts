export type ComputerLang = 'ne' | 'en';

export interface BilingualText {
  ne: string;
  en: string;
}

export type ComputerDiagramId =
  | 'desktop_laptop'
  | 'computer_parts'
  | 'keyboard_layout'
  | 'mouse_buttons'
  | 'printer_scanner_speaker'
  | 'windows_desktop'
  | 'files_folders'
  | 'paint_tools'
  | 'word_processor'
  | 'spreadsheet_grid'
  | 'internet_browser'
  | 'network_diagram'
  | 'programming_flowchart'
  | 'scratch_blocks'
  | 'html_css_example'
  | 'python_code_example'
  | 'cpu_architecture'
  | 'database_sql_cyber_ai';

export type ComputerLabId =
  | 'mouse'
  | 'keyboard'
  | 'typing'
  | 'paint'
  | 'files'
  | 'calculator'
  | 'word'
  | 'spreadsheet'
  | 'scratch'
  | 'html'
  | 'python';

export interface ComputerGlossaryWord {
  term: string;
  meaning: BilingualText;
}

export interface ComputerPracticeQA {
  question: BilingualText;
  answer: BilingualText;
}

export interface ComputerMcqQuestion {
  id: string;
  question: BilingualText;
  options: BilingualText[];
  correctIndex: number;
  explanation: BilingualText;
  diagramId?: ComputerDiagramId;
  questionKind?: 'concept' | 'picture' | 'practical';
}

export interface ComputerTrueFalseQuestion {
  id: string;
  statement: BilingualText;
  isTrue: boolean;
  explanation: BilingualText;
}

export interface ComputerFillBlankQuestion {
  id: string;
  sentence: BilingualText;
  answer: BilingualText;
  acceptableAnswers: string[];
  hint: BilingualText;
}

export interface ComputerLesson {
  id: string;
  grade: number;
  chapterNumber: number;
  lessonNumber: number;
  // 1. Lesson Title
  title: BilingualText;
  // 2. Learning Objectives
  objectives: BilingualText[];
  // 3. Simple Nepali & English Explanation
  simpleExplanation: BilingualText;
  // 4. Detailed Lesson (multi-paragraph)
  detailedLesson: BilingualText[];
  // 5. Real-World Examples
  realWorldExamples: BilingualText[];
  // 6. Related Pictures & Diagrams
  diagramId: ComputerDiagramId;
  diagramCaption: BilingualText;
  // 7. Step-by-Step Instructions
  stepByStep: BilingualText[];
  // 8. Practical Activity
  practicalActivity: {
    title: BilingualText;
    instructions: BilingualText;
    labId: ComputerLabId;
  };
  // 9. Important Points
  importantPoints: BilingualText[];
  // 10. New Computer Words & Meanings
  newWords: ComputerGlossaryWord[];
  // 11. Practice Questions
  practiceQuestions: ComputerPracticeQA[];
  // 12. MCQ Quiz
  mcqQuiz: ComputerMcqQuestion[];
  // 13. True / False
  trueFalse: ComputerTrueFalseQuestion[];
  // 14. Fill in the Blanks
  fillBlanks: ComputerFillBlankQuestion[];
  // 15. Homework
  homework: BilingualText[];
}

export interface ComputerChapter {
  id: string;
  grade: number;
  chapterNumber: number;
  title: BilingualText;
  summary: BilingualText;
  diagramId: ComputerDiagramId;
  recommendedLabId: ComputerLabId;
  lessons: ComputerLesson[];
  // 16. Chapter Test (Concept + Picture Identification + Practical Questions with explanations)
  chapterTest: ComputerMcqQuestion[];
}

export interface ComputerGradeSyllabus {
  grade: number;
  gradeLabelNe: string;
  gradeLabelEn: string;
  overview: BilingualText;
  keyTopics: BilingualText[];
  featuredLabs: ComputerLabId[];
  chapters: ComputerChapter[];
}
