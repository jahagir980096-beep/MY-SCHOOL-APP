import type {
  BilingualText,
  ComputerChapter,
  ComputerDiagramId,
  ComputerGradeSyllabus,
  ComputerLabId,
  ComputerLesson,
} from './computerCurriculumTypes';
import { compileCompactChapter, type CompactChapterSpec } from './computerSyllabusEngine';
import { GRADE_1_SPECS, GRADE_2_SPECS } from './computerDataG1G2';
import { GRADE_3_SPECS, GRADE_4_SPECS } from './computerDataG3G4';
import { GRADE_5_SPECS, GRADE_6_SPECS } from './computerDataG5G6';
import { GRADE_7_SPECS, GRADE_8_SPECS } from './computerDataG7G8';
import { GRADE_9_SPECS, GRADE_10_SPECS } from './computerDataG9G10';

export interface ComputerLabMeta {
  id: ComputerLabId;
  title: BilingualText;
  shortTitle: BilingualText;
  description: BilingualText;
  recommendedGrades: string;
  badgeNe: string;
  badgeEn: string;
}

export const COMPUTER_LABS_META: ComputerLabMeta[] = [
  {
    id: 'mouse',
    title: { ne: 'माउस क्लिक अभ्यास ल्याब', en: 'Mouse Click Practice Lab' },
    shortTitle: { ne: 'माउस अभ्यास', en: 'Mouse Practice' },
    description: {
      ne: 'बायाँ क्लिक (Left Click), दायाँ क्लिक (Right Click), दोहोरो क्लिक (Double Click) र Drag-Drop को रमाइलो अभ्यास।',
      en: 'Fun interactive practice for Left Click, Right Click, Double Click, and Drag-and-Drop targets.',
    },
    recommendedGrades: '1–4',
    badgeNe: 'कक्षा १–४',
    badgeEn: 'Class 1–4',
  },
  {
    id: 'keyboard',
    title: { ne: 'किबोर्ड अभ्यास ल्याब', en: 'Keyboard Practice Lab' },
    shortTitle: { ne: 'किबोर्ड अभ्यास', en: 'Keyboard Practice' },
    description: {
      ne: 'अक्षर Keys, अङ्क Keys, Spacebar, Enter, Backspace, Shift र Arrow Keys चिन्ने तथा थिच्ने अभ्यास।',
      en: 'Identify and press Letter keys, Number keys, Spacebar, Enter, Backspace, Shift, and Arrow keys.',
    },
    recommendedGrades: '1–5',
    badgeNe: 'कक्षा १–५',
    badgeEn: 'Class 1–5',
  },
  {
    id: 'typing',
    title: { ne: 'टाइपिङ मास्टर (नेपाली र English)', en: 'Typing Master (Nepali & English)' },
    shortTitle: { ne: 'Typing Master', en: 'Typing Master' },
    description: {
      ne: 'अक्षर, अङ्क, शब्द र अनुच्छेद टाइपिङ अभ्यास — प्रत्यक्ष WPM गति, शुद्धता (%) र दैनिक प्रगति सहित।',
      en: 'Alphabet, number, word, and paragraph typing practice with live WPM, accuracy %, and daily progress.',
    },
    recommendedGrades: '1–10',
    badgeNe: 'कक्षा १–१०',
    badgeEn: 'Class 1–10',
  },
  {
    id: 'paint',
    title: { ne: 'पेन्ट चित्रकला ल्याब', en: 'Paint Drawing Lab' },
    shortTitle: { ne: 'Paint चित्रकला', en: 'Paint Drawing' },
    description: {
      ne: 'ब्रस, इरेजर, रेखा, आयत, वृत्त र रङहरूको प्रयोग गरी चित्र बनाउने र PNG मा सुरक्षित गर्ने अभ्यास।',
      en: 'Draw with Brush, Eraser, Line, Rectangle, Circle, and Color Palette, and save artwork as PNG.',
    },
    recommendedGrades: '2–5',
    badgeNe: 'कक्षा २–५',
    badgeEn: 'Class 2–5',
  },
  {
    id: 'files',
    title: { ne: 'फाइल र फोल्डर सिमुलेशन ल्याब', en: 'File & Folder Simulation Lab' },
    shortTitle: { ne: 'फाइल र फोल्डर', en: 'Files & Folders' },
    description: {
      ne: 'नयाँ Folder र File बनाउने, नाम फेर्ने (Rename), Copy, Paste, Delete र Recycle Bin बाट Restore गर्ने अभ्यास।',
      en: 'Create folders and files, Rename, Copy, Paste, Delete, and Restore items from the Recycle Bin.',
    },
    recommendedGrades: '4–7',
    badgeNe: 'कक्षा ४–७',
    badgeEn: 'Class 4–7',
  },
  {
    id: 'calculator',
    title: { ne: 'कम्प्युटर क्याल्कुलेटर अभ्यास ल्याब', en: 'Calculator Practice Lab' },
    shortTitle: { ne: 'क्याल्कुलेटर अभ्यास', en: 'Calculator Lab' },
    description: {
      ne: 'जोड, घटाउ, गुणन, भाग र प्रतिशत हिसाबका अभ्यास प्रश्नहरू हल गर्ने कम्प्युटर क्याल्कुलेटर।',
      en: 'Practice addition, subtraction, multiplication, division, and percentage tasks interactively.',
    },
    recommendedGrades: '3–6',
    badgeNe: 'कक्षा ३–६',
    badgeEn: 'Class 3–6',
  },
  {
    id: 'word',
    title: { ne: 'वर्ड प्रोसेसिङ सिमुलेशन ल्याब', en: 'Word Processing Simulation Lab' },
    shortTitle: { ne: 'Word प्रोसेसिङ', en: 'Word Processor' },
    description: {
      ne: 'Bold, Italic, Underline, Font Size, Alignment, रङ र बुलेट सूची प्रयोग गरी कागजात बनाउने र Print Preview हेर्ने अभ्यास।',
      en: 'Format documents with Bold, Italic, Underline, font sizes, alignment, colors, lists, and Print Preview.',
    },
    recommendedGrades: '5–8',
    badgeNe: 'कक्षा ५–८',
    badgeEn: 'Class 5–8',
  },
  {
    id: 'spreadsheet',
    title: { ne: 'स्प्रेडसिट र सूत्र (Formula) ल्याब', en: 'Spreadsheet & Formula Lab' },
    shortTitle: { ne: 'Spreadsheet ल्याब', en: 'Spreadsheet Lab' },
    description: {
      ne: 'Rows, Columns र Cells मा डाटा राख्ने अनि =SUM, =AVERAGE, =MAX, =MIN, =COUNT जस्ता सूत्र चलाउने अभ्यास।',
      en: 'Enter data in cells and calculate live results using =SUM, =AVERAGE, =MAX, =MIN, and =COUNT formulas.',
    },
    recommendedGrades: '7–10',
    badgeNe: 'कक्षा ७–१०',
    badgeEn: 'Class 7–10',
  },
  {
    id: 'scratch',
    title: { ne: 'स्क्र्याच ब्लक कोडिङ ल्याब', en: 'Scratch Block Coding Lab' },
    shortTitle: { ne: 'Scratch कोडिङ', en: 'Scratch Coding' },
    description: {
      ne: 'Move, Turn, Repeat, Say र Change Color ब्लकहरू जोडेर स्प्राइट (Sprite) चलाउने भिजुअल कोडिङ अभ्यास।',
      en: 'Stack Move, Turn, Repeat, Say, and Color blocks to animate an interactive sprite on stage.',
    },
    recommendedGrades: '8–9',
    badgeNe: 'कक्षा ८–९',
    badgeEn: 'Class 8–9',
  },
  {
    id: 'html',
    title: { ne: 'HTML र CSS वेब कोडिङ ल्याब', en: 'HTML & CSS Live Coding Lab' },
    shortTitle: { ne: 'HTML / CSS ल्याब', en: 'HTML / CSS Lab' },
    description: {
      ne: 'HTML ट्याग र CSS स्टाइल लेख्दै तुरुन्त सुरक्षित Preview मा आफ्नै वेबपेज हेर्ने अभ्यास।',
      en: 'Write HTML tags and CSS styles and inspect your web page immediately in a safe live preview.',
    },
    recommendedGrades: '8–10',
    badgeNe: 'कक्षा ८–१०',
    badgeEn: 'Class 8–10',
  },
  {
    id: 'python',
    title: { ne: 'पाइथन (Python) कोडिङ ल्याब', en: 'Python Programming Lab' },
    shortTitle: { ne: 'Python ल्याब', en: 'Python Lab' },
    description: {
      ne: 'Variable, print(), if-else, for/while लुप, List र Function लेखेर प्रत्यक्ष Output हेर्ने सुरक्षित Python ल्याब।',
      en: 'Write and run beginner Python code with variables, print(), loops, lists, and functions safely offline.',
    },
    recommendedGrades: '9–10',
    badgeNe: 'कक्षा ९–१०',
    badgeEn: 'Class 9–10',
  },
];

interface GradeMetaConfig {
  grade: number;
  gradeLabelNe: string;
  gradeLabelEn: string;
  overview: BilingualText;
  keyTopics: BilingualText[];
  featuredLabs: ComputerLabId[];
  specs: CompactChapterSpec[];
}

const GRADE_CONFIGS: GradeMetaConfig[] = [
  {
    grade: 1,
    gradeLabelNe: 'कक्षा १',
    gradeLabelEn: 'Class 1',
    overview: {
      ne: 'कम्प्युटरको रमाइलो परिचय, Monitor, CPU, Keyboard, Mouse, Printer र कम्प्युटर कोठाका असल बानीहरू।',
      en: 'Friendly introduction to computers, Monitor, CPU, Keyboard, Mouse, Printer, and good computer habits.',
    },
    keyTopics: [
      { ne: 'कम्प्युटर परिचय', en: 'Computer Introduction' },
      { ne: 'Monitor र CPU', en: 'Monitor & CPU' },
      { ne: 'Keyboard र Mouse', en: 'Keyboard & Mouse' },
      { ne: 'Printer र हेरचाह', en: 'Printer & Care' },
    ],
    featuredLabs: ['mouse', 'keyboard', 'typing'],
    specs: GRADE_1_SPECS,
  },
  {
    grade: 2,
    gradeLabelNe: 'कक्षा २',
    gradeLabelEn: 'Class 2',
    overview: {
      ne: 'कम्प्युटर ON/OFF गर्ने सही विधि, Desktop, Icons, Mouse अभ्यास, Keyboard आधारभूत र Paint चित्रकला।',
      en: 'Safe Computer ON/OFF steps, Desktop, Icons, Mouse Practice, Keyboard Basics, and Paint drawing.',
    },
    keyTopics: [
      { ne: 'Computer ON/OFF', en: 'Computer ON/OFF' },
      { ne: 'Desktop र Icons', en: 'Desktop & Icons' },
      { ne: 'Mouse र Keyboard', en: 'Mouse & Keyboard' },
      { ne: 'Paint चित्रकला', en: 'Paint Basics' },
    ],
    featuredLabs: ['mouse', 'keyboard', 'paint', 'typing'],
    specs: GRADE_2_SPECS,
  },
  {
    grade: 3,
    gradeLabelNe: 'कक्षा ३',
    gradeLabelEn: 'Class 3',
    overview: {
      ne: 'Keyboard का मुख्य Keys, Typing अभ्यास, Mouse कौशल, Paint उपकरणहरू र Computer Calculator प्रयोग।',
      en: 'Keyboard Keys, Typing practice, Mouse skills, Paint tools, and using the Computer Calculator.',
    },
    keyTopics: [
      { ne: 'Keyboard Keys', en: 'Keyboard Keys' },
      { ne: 'Typing अभ्यास', en: 'Typing Skills' },
      { ne: 'Paint र Mouse', en: 'Paint & Mouse' },
      { ne: 'Calculator प्रयोग', en: 'Calculator Practice' },
    ],
    featuredLabs: ['keyboard', 'typing', 'paint', 'calculator'],
    specs: GRADE_3_SPECS,
  },
  {
    grade: 4,
    gradeLabelNe: 'कक्षा ४',
    gradeLabelEn: 'Class 4',
    overview: {
      ne: 'Windows र Desktop व्यवस्थापन, Files र Folders, Copy, Paste, Save, Delete र Recycle Bin को अभ्यास।',
      en: 'Windows, Desktop organization, Files & Folders, Copy, Paste, Save, Delete, and Recycle Bin.',
    },
    keyTopics: [
      { ne: 'Windows र Desktop', en: 'Windows & Desktop' },
      { ne: 'Files र Folders', en: 'Files & Folders' },
      { ne: 'Copy, Paste र Save', en: 'Copy, Paste & Save' },
      { ne: 'Delete र Restore', en: 'Delete & Restore' },
    ],
    featuredLabs: ['files', 'typing', 'paint', 'calculator'],
    specs: GRADE_4_SPECS,
  },
  {
    grade: 5,
    gradeLabelNe: 'कक्षा ५',
    gradeLabelEn: 'Class 5',
    overview: {
      ne: 'Typing गति र शुद्धता, Word Processing, Documents निर्माण, Formatting, Pictures राख्ने र Printing।',
      en: 'Touch Typing, Word Processing, Documents, Formatting, inserting Pictures, and Printing.',
    },
    keyTopics: [
      { ne: 'Typing र शुद्धता', en: 'Typing & Accuracy' },
      { ne: 'Word Processing', en: 'Word Processing' },
      { ne: 'Formatting र Pictures', en: 'Formatting & Pictures' },
      { ne: 'Printing कागजात', en: 'Printing Documents' },
    ],
    featuredLabs: ['word', 'typing', 'files', 'paint'],
    specs: GRADE_5_SPECS,
  },
  {
    grade: 6,
    gradeLabelNe: 'कक्षा ६',
    gradeLabelEn: 'Class 6',
    overview: {
      ne: 'Internet, Web Browser, Search Engine, Email पठाउने तरिका, Download, Upload र Online Safety।',
      en: 'Internet, Web Browser, Search Engine, Email etiquette, Download, Upload, and Online Safety.',
    },
    keyTopics: [
      { ne: 'Internet र Browser', en: 'Internet & Browser' },
      { ne: 'Search Engine', en: 'Search Engine' },
      { ne: 'Email, Download, Upload', en: 'Email, Download & Upload' },
      { ne: 'Online Safety', en: 'Online Safety' },
    ],
    featuredLabs: ['typing', 'word', 'files', 'calculator'],
    specs: GRADE_6_SPECS,
  },
  {
    grade: 7,
    gradeLabelNe: 'कक्षा ७',
    gradeLabelEn: 'Class 7',
    overview: {
      ne: 'Hardware, Software, Storage उपकरण, Spreadsheet र Formulas, Presentation डिजाइन र Computer Networks।',
      en: 'Hardware, Software, Storage, Spreadsheet Formulas, Presentations, and Computer Networks.',
    },
    keyTopics: [
      { ne: 'Hardware, Software, Storage', en: 'Hardware, Software & Storage' },
      { ne: 'Spreadsheet र Formulas', en: 'Spreadsheet & Formulas' },
      { ne: 'Presentation स्लाइड', en: 'Presentation Slides' },
      { ne: 'Computer Networks', en: 'Computer Networks' },
    ],
    featuredLabs: ['spreadsheet', 'word', 'files', 'typing'],
    specs: GRADE_7_SPECS,
  },
  {
    grade: 8,
    gradeLabelNe: 'कक्षा ८',
    gradeLabelEn: 'Class 8',
    overview: {
      ne: 'Programming को परिचय, Algorithm, Flowchart, Scratch ब्लक कोडिङ र HTML वेबपेज निर्माण।',
      en: 'Programming Introduction, Algorithms, Flowcharts, Scratch block coding, and HTML web design.',
    },
    keyTopics: [
      { ne: 'Programming परिचय', en: 'Programming Intro' },
      { ne: 'Algorithm र Flowchart', en: 'Algorithm & Flowchart' },
      { ne: 'Scratch ब्लक कोडिङ', en: 'Scratch Coding' },
      { ne: 'HTML वेबपेज', en: 'HTML Basics' },
    ],
    featuredLabs: ['scratch', 'html', 'spreadsheet', 'typing'],
    specs: GRADE_8_SPECS,
  },
  {
    grade: 9,
    gradeLabelNe: 'कक्षा ९',
    gradeLabelEn: 'Class 9',
    overview: {
      ne: 'Operating System, HTML र CSS स्टाइल, Programming Logic, Database आधारभूत र Cyber Security।',
      en: 'Operating Systems, HTML & CSS styling, Programming Logic, Database fundamentals, and Cyber Security.',
    },
    keyTopics: [
      { ne: 'Operating System', en: 'Operating System' },
      { ne: 'HTML र CSS', en: 'HTML & CSS' },
      { ne: 'Programming Logic र Database', en: 'Programming Logic & Database' },
      { ne: 'Cyber Security', en: 'Cyber Security' },
    ],
    featuredLabs: ['html', 'python', 'spreadsheet', 'scratch'],
    specs: GRADE_9_SPECS,
  },
  {
    grade: 10,
    gradeLabelNe: 'कक्षा १०',
    gradeLabelEn: 'Class 10',
    overview: {
      ne: 'Computer Architecture, Networking, HTML, CSS, JavaScript, Python, SQL, AI Basics र Cyber Security।',
      en: 'Computer Architecture, Networking, HTML, CSS, JavaScript, Python, SQL, AI Basics, and Cyber Security.',
    },
    keyTopics: [
      { ne: 'Architecture र Networking', en: 'Architecture & Networking' },
      { ne: 'HTML, CSS र JavaScript', en: 'HTML, CSS & JavaScript' },
      { ne: 'Python र SQL', en: 'Python & SQL' },
      { ne: 'AI Basics र Cyber Security', en: 'AI Basics & Cyber Security' },
    ],
    featuredLabs: ['python', 'html', 'spreadsheet', 'typing'],
    specs: GRADE_10_SPECS,
  },
];

let cachedSyllabi: ComputerGradeSyllabus[] | null = null;
let cachedLessonMap: Map<string, ComputerLesson> | null = null;

export function getAllComputerSyllabi(): ComputerGradeSyllabus[] {
  if (!cachedSyllabi) {
    cachedSyllabi = GRADE_CONFIGS.map((cfg) => ({
      grade: cfg.grade,
      gradeLabelNe: cfg.gradeLabelNe,
      gradeLabelEn: cfg.gradeLabelEn,
      overview: cfg.overview,
      keyTopics: cfg.keyTopics,
      featuredLabs: cfg.featuredLabs,
      chapters: cfg.specs.map((spec) => compileCompactChapter(spec)),
    }));
  }
  return cachedSyllabi;
}

export function getComputerGradeSyllabus(grade: number): ComputerGradeSyllabus {
  const safeGrade = Math.min(10, Math.max(1, Math.round(grade || 1)));
  const all = getAllComputerSyllabi();
  return all.find((item) => item.grade === safeGrade) || all[0];
}

export function getComputerChapter(
  grade: number,
  chapterNumber: number
): ComputerChapter | undefined {
  const syllabus = getComputerGradeSyllabus(grade);
  return syllabus.chapters.find((ch) => ch.chapterNumber === chapterNumber);
}

export function getComputerLessonById(lessonId: string): ComputerLesson | undefined {
  if (!cachedLessonMap) {
    cachedLessonMap = new Map<string, ComputerLesson>();
    for (const gradeSyllabus of getAllComputerSyllabi()) {
      for (const ch of gradeSyllabus.chapters) {
        for (const lesson of ch.lessons) {
          cachedLessonMap.set(lesson.id, lesson);
        }
      }
    }
  }
  return cachedLessonMap.get(lessonId);
}

export function getComputerLabMeta(labId: ComputerLabId): ComputerLabMeta {
  return COMPUTER_LABS_META.find((m) => m.id === labId) || COMPUTER_LABS_META[0];
}

export interface ComputerDiagramCatalogItem {
  id: ComputerDiagramId;
  title: BilingualText;
  subtitle: BilingualText;
  grades: string;
}

export const COMPUTER_DIAGRAM_CATALOG: ComputerDiagramCatalogItem[] = [
  {
    id: 'desktop_laptop',
    title: { ne: 'डेस्कटप कम्प्युटर र ल्यापटप', en: 'Desktop Computer & Laptop' },
    subtitle: { ne: 'डेस्कटपका अलग भागहरू र पोर्टेबल ल्यापटपको तुलना', en: 'Comparison of Desktop components and portable Laptop' },
    grades: '1–4',
  },
  {
    id: 'computer_parts',
    title: { ne: 'कम्प्युटरका मुख्य भागहरू', en: 'Main Parts of a Computer' },
    subtitle: { ne: 'Monitor, CPU, Keyboard, Mouse र Input-Process-Output चक्र', en: 'Monitor, CPU, Keyboard, Mouse & Input-Process-Output cycle' },
    grades: '1–5',
  },
  {
    id: 'keyboard_layout',
    title: { ne: 'किबोर्डका मुख्य Keys को नक्सा', en: 'Keyboard Main Keys Layout' },
    subtitle: { ne: 'Function, Number, Alphabet, Spacebar, Enter, Shift र Arrow Keys', en: 'Function, Number, Alphabet, Spacebar, Enter, Shift & Arrow Keys' },
    grades: '1–5',
  },
  {
    id: 'mouse_buttons',
    title: { ne: 'माउसका बटन र कार्यहरू', en: 'Mouse Buttons & Actions' },
    subtitle: { ne: 'Left Button, Right Button र Scroll Wheel को स्पष्ट परिचय', en: 'Clear diagram of Left Button, Right Button & Scroll Wheel' },
    grades: '1–4',
  },
  {
    id: 'printer_scanner_speaker',
    title: { ne: 'प्रिन्टर, स्क्यानर र स्पिकर', en: 'Printer, Scanner & Speaker' },
    subtitle: { ne: 'कागजमा प्रिन्ट, फोटो स्क्यान र ध्वनि आउटपुट उपकरणहरू', en: 'Paper printing, document scanning, and sound output devices' },
    grades: '1–7',
  },
  {
    id: 'windows_desktop',
    title: { ne: 'Windows Desktop र Icons', en: 'Windows Desktop & Icons' },
    subtitle: { ne: 'Desktop Icons, Start Button, Taskbar र System Tray', en: 'Desktop Icons, Start Button, Taskbar & System Tray' },
    grades: '2–9',
  },
  {
    id: 'files_folders',
    title: { ne: 'फाइल र फोल्डर संरचना', en: 'Files & Folders Structure' },
    subtitle: { ne: 'फोल्डर भित्र सब-फोल्डर र विभिन्न प्रकारका फाइलहरूको व्यवस्थापन', en: 'Organizing sub-folders and document/image/data files' },
    grades: '4–9',
  },
  {
    id: 'paint_tools',
    title: { ne: 'Paint का चित्रकला उपकरणहरू', en: 'Paint Drawing Tools' },
    subtitle: { ne: 'Pencil, Brush, Fill, Eraser, Shapes र Color Palette', en: 'Pencil, Brush, Fill, Eraser, Shapes & Color Palette' },
    grades: '2–5',
  },
  {
    id: 'word_processor',
    title: { ne: 'Word Processing र Formatting', en: 'Word Processing & Formatting' },
    subtitle: { ne: 'Toolbar, Bold/Italic/Underline, Alignment र Document Page', en: 'Toolbar, Bold/Italic/Underline, Alignment & Document Page' },
    grades: '5–8',
  },
  {
    id: 'spreadsheet_grid',
    title: { ne: 'Spreadsheet Rows, Columns र Formulas', en: 'Spreadsheet Rows, Columns & Formulas' },
    subtitle: { ne: 'Cell Address (A1, B2) र =SUM(B2:B4) सूत्रको उदाहरण', en: 'Cell Addresses (A1, B2) and =SUM(B2:B4) formula example' },
    grades: '7–10',
  },
  {
    id: 'internet_browser',
    title: { ne: 'Internet र Web Browser', en: 'Internet & Web Browser' },
    subtitle: { ne: 'Address Bar (URL), Back/Refresh, Search र सुरक्षित HTTPS चिन्ह', en: 'Address Bar (URL), Back/Refresh, Search & safe HTTPS padlock' },
    grades: '6–10',
  },
  {
    id: 'network_diagram',
    title: { ne: 'कम्प्युटर नेटवर्क (LAN / Router / Internet)', en: 'Computer Network (LAN / Router / Internet)' },
    subtitle: { ne: 'Switch, Router, Wi-Fi र Server बीच डाटा आदानप्रदान', en: 'Data flow across Switch, Router, Wi-Fi & Cloud Server' },
    grades: '7–10',
  },
  {
    id: 'programming_flowchart',
    title: { ne: 'Programming Flowchart चिन्हहरू', en: 'Programming Flowchart Symbols' },
    subtitle: { ne: 'Start/Stop, Input/Output, Process र Decision (Yes/No) आकृति', en: 'Start/Stop, Input/Output, Process & Decision (Yes/No) shapes' },
    grades: '8–10',
  },
  {
    id: 'scratch_blocks',
    title: { ne: 'Scratch ब्लक कोडिङ उदाहरण', en: 'Scratch Block Coding Example' },
    subtitle: { ne: 'Event, Motion, Loop (Repeat) र Looks ब्लकहरूको संयोजन', en: 'Combining Event, Motion, Loop (Repeat) & Looks code blocks' },
    grades: '8–9',
  },
  {
    id: 'html_css_example',
    title: { ne: 'HTML र CSS वेबपेज संरचना', en: 'HTML & CSS Webpage Structure' },
    subtitle: { ne: 'HTML ट्याग र CSS स्टाइलबाट कसरी सुन्दर वेबपेज बन्छ', en: 'How HTML tags and CSS rules render a styled web page' },
    grades: '8–10',
  },
  {
    id: 'python_code_example',
    title: { ne: 'Python प्रोग्राम र Output', en: 'Python Program & Output' },
    subtitle: { ne: 'Variable, Loop, Condition र print() बाट आउने नतिजा', en: 'Variables, Loops, Conditions & print() console output' },
    grades: '9–10',
  },
  {
    id: 'cpu_architecture',
    title: { ne: 'CPU Architecture (ALU, CU, Memory)', en: 'CPU Architecture (ALU, CU, Memory)' },
    subtitle: { ne: 'Input Unit → CPU (CU + ALU + Registers) + Memory → Output Unit', en: 'Input Unit → CPU (CU + ALU + Registers) + Memory → Output Unit' },
    grades: '7–10',
  },
  {
    id: 'database_sql_cyber_ai',
    title: { ne: 'Database (SQL), Cyber Security र AI', en: 'Database (SQL), Cyber Security & AI' },
    subtitle: { ne: 'Table/Primary Key, सुरक्षित Firewall/Password र AI सिकाइ चक्र', en: 'Tables/Primary Key, Firewall/Password safety & AI learning loop' },
    grades: '9–10',
  },
];
