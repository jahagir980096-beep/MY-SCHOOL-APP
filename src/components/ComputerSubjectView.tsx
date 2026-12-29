import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Code2,
  Eye,
  FlaskConical,
  GitBranch,
  HelpCircle,
  Image as ImageIcon,
  Keyboard,
  Languages,
  Laptop,
  Lightbulb,
  ListChecks,
  Sparkles,
  WifiOff,
  Wrench,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import type {
  ComputerChapter,
  ComputerLabId,
  ComputerLang,
  ComputerLesson,
} from '../lib/computerCurriculumTypes';
import {
  COMPUTER_DIAGRAM_CATALOG,
  getComputerGradeSyllabus,
  getComputerLabMeta,
} from '../lib/computerCurriculum';
import {
  computeComputerSummary,
  loadComputerProgress,
  markComputerLessonCompleted,
  recordComputerChapterTest,
  recordComputerLessonQuiz,
  saveComputerProgress,
  subscribeComputerProgress,
  type ComputerProgressState,
} from '../lib/computerProgressStore';
import { ComputerVisualDiagram } from './computer/ComputerVisualDiagrams';
import { ComputerPracticalLab } from './computer/ComputerPracticalLab';
import { TypingMasterLab } from './computer/TypingMasterLab';
import { CodingPlaygroundLab } from './computer/CodingPlaygroundLab';
import { GitGithubCodingLab } from './computer/GitGithubCodingLab';

export type ComputerWorkspaceTab =
  | 'lessons'
  | 'coding'
  | 'github'
  | 'labs'
  | 'typing'
  | 'test'
  | 'gallery';

const GRADE_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

const NEPALI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
function toNeNum(n: number): string {
  return String(n)
    .split('')
    .map((ch) => (ch >= '0' && ch <= '9' ? NEPALI_DIGITS[Number(ch)] : ch))
    .join('');
}

interface ComputerSubjectViewProps {
  initialTab?: ComputerWorkspaceTab;
}

export const ComputerSubjectView: React.FC<ComputerSubjectViewProps> = ({ initialTab }) => {
  const { effectiveRole, activeClassroom, preferredLanguage } = useSchool();
  const isParentView = effectiveRole === 'parent';
  const [progress, setProgress] = useState<ComputerProgressState>(() => loadComputerProgress());

  const initialGrade = useMemo(() => {
    const clsGrade = activeClassroom?.gradeNumber;
    if (typeof clsGrade === 'number' && clsGrade >= 1 && clsGrade <= 10) return clsGrade;
    return progress.lastSelectedGrade || 1;
  }, [activeClassroom?.gradeNumber, progress.lastSelectedGrade]);

  const [selectedGrade, setSelectedGrade] = useState<number>(initialGrade);
  const [lang, setLang] = useState<ComputerLang>(preferredLanguage === 'en' ? 'en' : 'ne');
  const [activeTab, setActiveTab] = useState<ComputerWorkspaceTab>(initialTab || 'lessons');
  const [selectedChapterNum, setSelectedChapterNum] = useState<number>(1);
  const [selectedLessonNum, setSelectedLessonNum] = useState<number>(1);
  const [activeLabId, setActiveLabId] = useState<ComputerLabId>('mouse');

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  // Interactive Lesson Quiz State
  const [mcqChoice, setMcqChoice] = useState<Record<string, number>>({});
  const [tfChoice, setTfChoice] = useState<Record<string, boolean>>({});
  const [blankInput, setBlankInput] = useState<Record<string, string>>({});
  const [blankChecked, setBlankChecked] = useState<Record<string, boolean>>({});
  const [revealedQA, setRevealedQA] = useState<Record<number, boolean>>({});

  // Interactive Chapter Test State
  const [testAnswers, setTestAnswers] = useState<Record<string, number>>({});
  const [testSubmitted, setTestSubmitted] = useState(false);
  const lessonTopRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return subscribeComputerProgress(setProgress);
  }, []);

  useEffect(() => {
    setLang(preferredLanguage === 'en' ? 'en' : 'ne');
  }, [preferredLanguage]);

  useEffect(() => {
    const clsGrade = activeClassroom?.gradeNumber;
    if (typeof clsGrade === 'number' && clsGrade >= 1 && clsGrade <= 10) {
      setSelectedGrade(clsGrade);
    }
  }, [activeClassroom?.gradeNumber]);

  const syllabus = useMemo(() => getComputerGradeSyllabus(selectedGrade), [selectedGrade]);
  const currentChapter: ComputerChapter = useMemo(
    () =>
      syllabus.chapters.find((c) => c.chapterNumber === selectedChapterNum) || syllabus.chapters[0],
    [syllabus, selectedChapterNum]
  );
  const currentLesson: ComputerLesson = useMemo(
    () =>
      currentChapter.lessons.find((l) => l.lessonNumber === selectedLessonNum) ||
      currentChapter.lessons[0],
    [currentChapter, selectedLessonNum]
  );

  // Reset per-lesson temporary UI when switching lesson
  useEffect(() => {
    setRevealedQA({});
  }, [currentLesson.id]);

  // Reset chapter test UI when switching chapter or grade
  useEffect(() => {
    setTestAnswers({});
    setTestSubmitted(false);
  }, [currentChapter.id]);

  const summary = useMemo(() => computeComputerSummary(progress), [progress]);
  const gradeSummary = useMemo(
    () => summary.byGrade.find((g) => g.grade === selectedGrade) || summary.byGrade[0],
    [summary, selectedGrade]
  );

  const isNe = lang === 'ne';
  const txt = (b: { ne: string; en: string }) => (isNe ? b.ne : b.en);

  const handleSelectGrade = (g: number) => {
    setSelectedGrade(g);
    setSelectedChapterNum(1);
    setSelectedLessonNum(1);
    const nextSyllabus = getComputerGradeSyllabus(g);
    setActiveLabId(nextSyllabus.featuredLabs[0] || 'mouse');
    saveComputerProgress({ ...progress, lastSelectedGrade: g });
  };

  const handleOpenLabFromLesson = (labId: ComputerLabId) => {
    setActiveLabId(labId);
    setActiveTab(labId === 'typing' ? 'typing' : 'labs');
  };

  const handleCompleteLesson = () => {
    const chapterLessonIds = currentChapter.lessons.map((l) => l.id);
    markComputerLessonCompleted(currentLesson.id, currentChapter.id, chapterLessonIds);
  };

  const handleRecordLessonPracticeScore = (lesson: ComputerLesson, nextMcq: Record<string, number>, nextTf: Record<string, boolean>) => {
    let score = 0;
    const total = lesson.mcqQuiz.length + lesson.trueFalse.length;
    for (const q of lesson.mcqQuiz) {
      if (nextMcq[q.id] === q.correctIndex) score += 1;
    }
    for (const q of lesson.trueFalse) {
      if (nextTf[q.id] === q.isTrue) score += 1;
    }
    if (total > 0) {
      recordComputerLessonQuiz(lesson.id, score, total);
    }
  };

  const checkBlankMatch = (qId: string, acceptable: string[], officialAns: string) => {
    const val = (blankInput[qId] || '').trim().toLowerCase();
    if (!val) return false;
    const pool = [...acceptable, officialAns].map((a) => a.trim().toLowerCase());
    return pool.some((target) => target === val || (target.length >= 3 && val.includes(target)));
  };

  const handleSubmitChapterTest = () => {
    let score = 0;
    for (const q of currentChapter.chapterTest) {
      if (testAnswers[q.id] === q.correctIndex) score += 1;
    }
    setTestSubmitted(true);
    recordComputerChapterTest(
      currentChapter.id,
      selectedGrade,
      score,
      currentChapter.chapterTest.length
    );
  };

  const isLessonDone = progress.completedLessonIds.includes(currentLesson.id);
  const existingChapterTest = progress.chapterTests[currentChapter.id];
  const hasPrevLesson = selectedChapterNum > 1 || selectedLessonNum > 1;
  const hasNextLesson =
    selectedLessonNum < currentChapter.lessons.length ||
    selectedChapterNum < syllabus.chapters.length;

  const scrollLessonIntoView = () => {
    window.setTimeout(() => {
      lessonTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  };

  const handlePrevLesson = () => {
    if (selectedLessonNum > 1) {
      setSelectedLessonNum(selectedLessonNum - 1);
      scrollLessonIntoView();
    } else if (selectedChapterNum > 1) {
      const prevCh = syllabus.chapters.find((c) => c.chapterNumber === selectedChapterNum - 1);
      setSelectedChapterNum(selectedChapterNum - 1);
      setSelectedLessonNum(prevCh ? prevCh.lessons.length : 1);
      scrollLessonIntoView();
    }
  };

  const handleNextLesson = () => {
    if (selectedLessonNum < currentChapter.lessons.length) {
      setSelectedLessonNum(selectedLessonNum + 1);
      scrollLessonIntoView();
    } else if (selectedChapterNum < syllabus.chapters.length) {
      setSelectedChapterNum(selectedChapterNum + 1);
      setSelectedLessonNum(1);
      scrollLessonIntoView();
    }
  };

  const isTypingTab = activeTab === 'typing';

  return (
    <div
      className={`mx-auto w-full max-w-7xl min-w-0 overflow-x-clip ${
        isTypingTab ? 'space-y-2 pb-0' : 'space-y-4 pb-8'
      }`}
    >
      {/* Top Hero Header with Nepali / English Switch (hidden in Typing Master so keyboard stays fixed on 1 display) */}
      {!isTypingTab && (
      <div className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-600 via-blue-600 to-sky-600 p-4 sm:p-5 text-white shadow-md">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm border border-white/25">
              <Laptop className="h-6 w-6 text-white" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight">
                  {isNe
                    ? 'कम्प्युटर विषय — कक्षा १ देखि कक्षा १०'
                    : 'Computer Subject — Class 1 to Class 10'}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 border border-emerald-200/40 px-2.5 py-0.5 text-[11px] font-bold text-emerald-100">
                  <WifiOff className="h-3 w-3" />
                  {isNe ? '१००% अफलाइन तैयार' : '100% Offline Ready'}
                </span>
              </div>
              <p className="mt-1 text-xs sm:text-sm text-blue-100 max-w-3xl">
                {txt(syllabus.overview)}
              </p>
            </div>
          </div>

          {/* Instant Nepali / English Switch (STRICTLY Nepali & English only) */}
          <div className="flex items-center gap-1.5 rounded-xl bg-white/15 p-1 border border-white/25">
            <Languages className="h-4 w-4 text-blue-100 ml-1.5" />
            <button
              type="button"
              onClick={() => setLang('ne')}
              className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
                lang === 'ne'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-white hover:bg-white/15'
              }`}
            >
              नेपाली
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
                lang === 'en'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-white hover:bg-white/15'
              }`}
            >
              English
            </button>
          </div>
        </div>

        {/* Grade 1-10 Selector (Parent Mode ONLY — Students strictly view their assigned class) */}
        {isParentView && (
          <div className="mt-4 grid grid-cols-5 sm:grid-cols-10 gap-1.5">
            {GRADE_NUMBERS.map((g) => {
              const active = selectedGrade === g;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => handleSelectGrade(g)}
                  className={`rounded-xl px-2 py-2 text-center text-xs font-extrabold transition ${
                    active
                      ? 'bg-amber-400 text-slate-950 shadow-sm ring-2 ring-amber-200'
                      : 'bg-white/15 text-white hover:bg-white/25'
                  }`}
                >
                  {isNe ? `कक्षा ${toNeNum(g)}` : `Class ${g}`}
                </button>
              );
            })}
          </div>
        )}

        {/* Class Progress Summary Strip */}
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-5 gap-2">
          <div className="rounded-xl bg-white/15 px-3 py-2 backdrop-blur-sm">
            <div className="text-[11px] text-blue-100">
              {isNe ? `कक्षा ${toNeNum(selectedGrade)} पाठ` : `Class ${selectedGrade} Lessons`}
            </div>
            <div className="text-base font-extrabold">
              {gradeSummary.completedLessons} / {gradeSummary.totalLessons}
            </div>
          </div>
          <div className="rounded-xl bg-white/15 px-3 py-2 backdrop-blur-sm">
            <div className="text-[11px] text-blue-100">
              {isNe ? 'अध्याय पूरा' : 'Chapters Done'}
            </div>
            <div className="text-base font-extrabold">
              {gradeSummary.completedChapters} / {gradeSummary.totalChapters}
            </div>
          </div>
          <div className="rounded-xl bg-white/15 px-3 py-2 backdrop-blur-sm">
            <div className="text-[11px] text-blue-100">
              {isNe ? 'औसत परीक्षा अङ्क' : 'Avg Test Score'}
            </div>
            <div className="text-base font-extrabold">
              {gradeSummary.avgQuizPercentage !== null ? `${gradeSummary.avgQuizPercentage}%` : '—'}
            </div>
          </div>
          <div className="rounded-xl bg-white/15 px-3 py-2 backdrop-blur-sm">
            <div className="text-[11px] text-blue-100">
              {isNe ? 'प्रयोगात्मक ल्याब' : 'Practical Labs'}
            </div>
            <div className="text-base font-extrabold">
              {summary.completedLabsCount} / {summary.totalLabsCount}
            </div>
          </div>
          <div className="rounded-xl bg-white/15 px-3 py-2 backdrop-blur-sm col-span-2 sm:col-span-1">
            <div className="text-[11px] text-blue-100">
              {isNe ? 'Typing उत्कृष्ट WPM' : 'Best Typing WPM'}
            </div>
            <div className="text-base font-extrabold">
              {summary.bestWpm > 0 ? `${summary.bestWpm} WPM` : '—'}
            </div>
          </div>
        </div>
      </div>
      )}

      {/* Main 5 Workspace Navigation Tabs */}
      <div
        className={`flex items-center justify-between gap-2 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs ${
          isTypingTab ? 'px-2 py-1.5' : 'p-2'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
        {(
          [
            {
              id: 'lessons',
              ne: 'पाठ र अध्याय (१० × ५)',
              en: 'Chapters & Lessons (10 × 5)',
              icon: <BookOpen className="h-4 w-4 shrink-0" />,
            },
            {
              id: 'coding',
              ne: 'कोडिङ स्टुडियो (Blocks·Web·Python)',
              en: 'Coding Studio (Blocks·Web·Python)',
              icon: <Code2 className="h-4 w-4 shrink-0" />,
            },
            {
              id: 'github',
              ne: 'Git, GitHub र कोडिङ (EN·ने)',
              en: 'Git, GitHub & Coding (EN·ने)',
              icon: <GitBranch className="h-4 w-4 shrink-0" />,
            },
            {
              id: 'typing',
              ne: 'Typing Master',
              en: 'Typing Master',
              icon: <Keyboard className="h-4 w-4 shrink-0" />,
            },
            {
              id: 'labs',
              ne: 'प्रयोगात्मक ल्याब (११)',
              en: 'Practical Labs (11)',
              icon: <FlaskConical className="h-4 w-4 shrink-0" />,
            },
            {
              id: 'test',
              ne: 'अध्याय परीक्षा (Test)',
              en: 'Chapter Test',
              icon: <ClipboardCheck className="h-4 w-4 shrink-0" />,
            },
            {
              id: 'gallery',
              ne: 'चित्र ग्यालरी (१८)',
              en: 'Visual Gallery (18)',
              icon: <ImageIcon className="h-4 w-4 shrink-0" />,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold whitespace-nowrap transition ${
              activeTab === tab.id
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            {tab.icon}
            {isNe ? tab.ne : tab.en}
          </button>
        ))}
        </div>
        {isTypingTab && (
          <div className="flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => setLang('ne')}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition ${
                lang === 'ne' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-200'
              }`}
            >
              नेपाली
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition ${
                lang === 'en' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-200'
              }`}
            >
              English
            </button>
          </div>
        )}
      </div>

      {/* =====================================================================
          TAB 1: CHAPTERS & FULL 16-SECTION LESSON READER
          ===================================================================== */}
      {activeTab === 'lessons' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start min-w-0">
          {/* Left Column: Sticky 10 Chapters + 5 Lessons List */}
          <aside className="lg:col-span-4 min-w-0 lg:sticky lg:top-4 flex flex-col rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-2.5">
              <h2 className="text-sm font-extrabold text-slate-900 truncate">
                {isNe
                  ? `${syllabus.gradeLabelNe} — १० अध्याय`
                  : `${syllabus.gradeLabelEn} — 10 Chapters`}
              </h2>
              <span className="shrink-0 rounded-lg bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700">
                {isNe ? '५० पाठ' : '50 Lessons'}
              </span>
            </div>

            <div className="space-y-2 max-h-[360px] lg:max-h-[calc(100vh-190px)] overflow-y-auto pr-1">
              {syllabus.chapters.map((ch) => {
                const isSelectedCh = ch.chapterNumber === currentChapter.chapterNumber;
                const doneInCh = ch.lessons.filter((l) =>
                  progress.completedLessonIds.includes(l.id)
                ).length;
                const chTest = progress.chapterTests[ch.id];

                return (
                  <div
                    key={ch.id}
                    className={`rounded-xl border transition ${
                      isSelectedCh
                        ? 'border-indigo-400 bg-indigo-50/50'
                        : 'border-slate-200 bg-slate-50/60 hover:bg-white'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedChapterNum(ch.chapterNumber);
                        setSelectedLessonNum(1);
                        scrollLessonIntoView();
                      }}
                      className="w-full p-3 text-left"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-extrabold uppercase text-indigo-700">
                          {isNe
                            ? `अध्याय ${toNeNum(ch.chapterNumber)}`
                            : `Chapter ${ch.chapterNumber}`}
                        </span>
                        <span className="text-[11px] font-bold text-emerald-700">
                          {doneInCh}/{ch.lessons.length}
                          {chTest ? ` • ${chTest.bestPercentage}%` : ''}
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs sm:text-sm font-bold text-slate-900">
                        {txt(ch.title)}
                      </div>
                    </button>

                    {isSelectedCh && (
                      <div className="border-t border-indigo-200/70 px-2 py-2 space-y-1">
                        {ch.lessons.map((les) => {
                          const isSelectedLes = les.lessonNumber === currentLesson.lessonNumber;
                          const lesDone = progress.completedLessonIds.includes(les.id);
                          return (
                            <button
                              key={les.id}
                              type="button"
                              onClick={() => {
                                setSelectedLessonNum(les.lessonNumber);
                                scrollLessonIntoView();
                              }}
                              className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition ${
                                isSelectedLes
                                  ? 'bg-indigo-600 text-white shadow-xs'
                                  : 'text-slate-700 hover:bg-indigo-100/70'
                              }`}
                            >
                              <span className="truncate">
                                {isNe
                                  ? `पाठ ${toNeNum(les.lessonNumber)}: ${les.title.ne}`
                                  : `Lesson ${les.lessonNumber}: ${les.title.en}`}
                              </span>
                              {lesDone && (
                                <CheckCircle2
                                  className={`h-3.5 w-3.5 shrink-0 ${
                                    isSelectedLes ? 'text-emerald-200' : 'text-emerald-600'
                                  }`}
                                />
                              )}
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() => setActiveTab('test')}
                          className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100"
                        >
                          <ClipboardCheck className="h-3.5 w-3.5" />
                          {isNe ? 'अध्याय परीक्षा दिनुहोस्' : 'Take Chapter Test'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </aside>

          {/* Right Column: Complete 16-Section Rich Lesson Content */}
          <article ref={lessonTopRef} className="lg:col-span-8 min-w-0 space-y-4 scroll-mt-4">
            {/* 1. Lesson Title + Actions */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-3">
              {/* Top Prev / Next Quick Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                <button
                  type="button"
                  disabled={!hasPrevLesson}
                  onClick={handlePrevLesson}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  {isNe ? 'अघिल्लो पाठ' : 'Prev Lesson'}
                </button>
                <span className="text-xs font-bold text-slate-500">
                  {isNe
                    ? `अध्याय ${toNeNum(currentChapter.chapterNumber)} / १० • पाठ ${toNeNum(currentLesson.lessonNumber)} / ५`
                    : `Chapter ${currentChapter.chapterNumber} / 10 • Lesson ${currentLesson.lessonNumber} / 5`}
                </span>
                <button
                  type="button"
                  disabled={!hasNextLesson}
                  onClick={handleNextLesson}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                >
                  {isNe ? 'अर्को पाठ' : 'Next Lesson'}
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-indigo-600">
                    <span>
                      {isNe
                        ? `${syllabus.gradeLabelNe} • अध्याय ${toNeNum(currentChapter.chapterNumber)} • पाठ ${toNeNum(currentLesson.lessonNumber)}`
                        : `${syllabus.gradeLabelEn} • Chapter ${currentChapter.chapterNumber} • Lesson ${currentLesson.lessonNumber}`}
                    </span>
                    {isLessonDone && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {isNe ? 'पाठ पूरा भयो' : 'Completed'}
                      </span>
                    )}
                  </div>
                  <h2 className="mt-1 text-xl sm:text-2xl font-extrabold text-slate-900">
                    {txt(currentLesson.title)}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {isNe ? currentLesson.title.en : currentLesson.title.ne}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenLabFromLesson(currentLesson.practicalActivity.labId)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-emerald-700"
                  >
                    <Wrench className="h-3.5 w-3.5" />
                    {isNe ? 'प्रयोगात्मक ल्याब खोल्नुहोस्' : 'Open Practical Lab'}
                  </button>
                  <button
                    type="button"
                    onClick={handleCompleteLesson}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                      isLessonDone
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : 'bg-indigo-600 text-white hover:bg-indigo-700'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {isLessonDone
                      ? isNe
                        ? 'पूरा चिन्हित'
                        : 'Marked Complete'
                      : isNe
                        ? 'पाठ पूरा भयो चिन्ह लगाउनुहोस्'
                        : 'Mark Lesson Complete'}
                  </button>
                </div>
              </div>

              {/* 2. Learning Objectives */}
              <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3.5">
                <h3 className="flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-blue-900 mb-2">
                  <ListChecks className="h-4 w-4 text-blue-600" />
                  {isNe ? '२. सिकाइ उद्देश्यहरू (Learning Objectives)' : '2. Learning Objectives'}
                </h3>
                <ul className="space-y-1 text-xs sm:text-sm text-slate-800 list-disc pl-5">
                  {currentLesson.objectives.map((obj, idx) => (
                    <li key={idx}>{txt(obj)}</li>
                  ))}
                </ul>
              </div>

              {/* 3. Simple Explanation (Both Nepali & English visible clearly) */}
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 space-y-1.5">
                <h3 className="flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-emerald-900">
                  <Sparkles className="h-4 w-4 text-emerald-600" />
                  {isNe
                    ? '३. सरल नेपाली र English व्याख्या (Simple Explanation)'
                    : '3. Simple Explanation (English & Nepali)'}
                </h3>
                <p className="text-sm font-semibold text-slate-900 leading-relaxed">
                  {txt(currentLesson.simpleExplanation)}
                </p>
                <p className="text-xs text-slate-600 border-t border-emerald-200/70 pt-1.5">
                  {isNe
                    ? currentLesson.simpleExplanation.en
                    : currentLesson.simpleExplanation.ne}
                </p>
              </div>
            </div>

            {/* 4. Detailed Lesson + 5. Real-World Examples */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-4">
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 mb-2">
                  {isNe ? '४. विस्तृत पाठ (Detailed Lesson)' : '4. Detailed Lesson'}
                </h3>
                <div className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
                  {currentLesson.detailedLesson.map((para, idx) => (
                    <p key={idx}>{txt(para)}</p>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5">
                <h3 className="text-xs sm:text-sm font-extrabold text-amber-900 mb-2">
                  {isNe ? '५. वास्तविक उदाहरणहरू (Real-World Examples)' : '5. Real-World Examples'}
                </h3>
                <ul className="space-y-1.5 text-xs sm:text-sm text-slate-800 list-disc pl-5">
                  {currentLesson.realWorldExamples.map((ex, idx) => (
                    <li key={idx}>{txt(ex)}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* 6. Related Pictures & Diagrams */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-3">
              <h3 className="flex items-center gap-1.5 text-sm sm:text-base font-extrabold text-slate-900">
                <ImageIcon className="h-4 w-4 text-indigo-600" />
                {isNe ? '६. सम्बन्धित चित्र र आकृति (Visual Diagram)' : '6. Related Picture & Diagram'}
              </h3>
              <ComputerVisualDiagram
                diagramId={currentLesson.diagramId}
                lang={lang}
                caption={txt(currentLesson.diagramCaption)}
              />
            </div>

            {/* 7. Step-by-Step Instructions + 8. Practical Activity */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <h3 className="text-sm font-extrabold text-slate-900 mb-2.5">
                  {isNe ? '७. चरणबद्ध निर्देशन (Step-by-Step)' : '7. Step-by-Step Instructions'}
                </h3>
                <ol className="space-y-2 text-xs sm:text-sm text-slate-700 list-decimal pl-5">
                  {currentLesson.stepByStep.map((step, idx) => (
                    <li key={idx}>{txt(step)}</li>
                  ))}
                </ol>
              </div>

              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 shadow-xs flex flex-col justify-between gap-3">
                <div>
                  <h3 className="text-sm font-extrabold text-emerald-900 mb-1.5">
                    {isNe ? '८. प्रयोगात्मक गतिविधि (Practical Activity)' : '8. Practical Activity'}
                  </h3>
                  <div className="text-xs font-bold text-emerald-800 mb-1">
                    {txt(currentLesson.practicalActivity.title)}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                    {txt(currentLesson.practicalActivity.instructions)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleOpenLabFromLesson(currentLesson.practicalActivity.labId)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-emerald-700"
                >
                  <FlaskConical className="h-4 w-4" />
                  {isNe
                    ? `${getComputerLabMeta(currentLesson.practicalActivity.labId).shortTitle.ne} ल्याबमा अभ्यास गर्नुहोस् →`
                    : `Practice in ${getComputerLabMeta(currentLesson.practicalActivity.labId).shortTitle.en} Lab →`}
                </button>
              </div>
            </div>

            {/* 9. Important Points + 10. New Computer Words & Meanings */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4 shadow-xs">
                <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-indigo-900 mb-2">
                  <Lightbulb className="h-4 w-4 text-amber-500" />
                  {isNe ? '९. मुख्य बुँदाहरू (Important Points)' : '9. Important Points'}
                </h3>
                <ul className="space-y-1.5 text-xs sm:text-sm text-slate-800 list-disc pl-5">
                  {currentLesson.importantPoints.map((pt, idx) => (
                    <li key={idx}>{txt(pt)}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <h3 className="text-sm font-extrabold text-slate-900 mb-2">
                  {isNe
                    ? '१०. नयाँ कम्प्युटर शब्द र अर्थ (Glossary)'
                    : '10. New Computer Words & Meanings'}
                </h3>
                <div className="space-y-2">
                  {currentLesson.newWords.map((w, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-xs"
                    >
                      <span className="font-extrabold text-indigo-700">{w.term}: </span>
                      <span className="text-slate-700">{txt(w.meaning)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 11. Practice Questions */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-2.5">
              <h3 className="flex items-center gap-1.5 text-sm sm:text-base font-extrabold text-slate-900">
                <HelpCircle className="h-4 w-4 text-indigo-600" />
                {isNe ? '११. अभ्यास प्रश्नोत्तर (Practice Questions)' : '11. Practice Questions & Answers'}
              </h3>
              {currentLesson.practiceQuestions.map((qa, idx) => {
                const shown = Boolean(revealedQA[idx]);
                return (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs sm:text-sm font-bold text-slate-900">
                        {isNe ? `प्रश्न ${toNeNum(idx + 1)}: ` : `Q${idx + 1}: `}
                        {txt(qa.question)}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          setRevealedQA((prev) => ({ ...prev, [idx]: !prev[idx] }))
                        }
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-indigo-100 px-2.5 py-1 text-[11px] font-bold text-indigo-800 hover:bg-indigo-200"
                      >
                        <Eye className="h-3 w-3" />
                        {shown
                          ? isNe
                            ? 'उत्तर लुकाउनुहोस्'
                            : 'Hide'
                          : isNe
                            ? 'उत्तर हेर्नुहोस्'
                            : 'Show Answer'}
                      </button>
                    </div>
                    {shown && (
                      <p className="rounded-lg bg-white border border-emerald-200 px-3 py-2 text-xs sm:text-sm text-emerald-900">
                        <span className="font-bold">{isNe ? 'उत्तर: ' : 'Answer: '}</span>
                        {txt(qa.answer)}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {/* 12. MCQ Quiz + 13. True / False + 14. Fill in the Blanks */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-5">
              {/* 12. MCQ */}
              <div className="space-y-3">
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                  {isNe ? '१२. बहुवैकल्पिक प्रश्न (MCQ Quiz)' : '12. Multiple Choice Quiz (MCQ)'}
                </h3>
                {currentLesson.mcqQuiz.map((q) => {
                  const chosen = mcqChoice[q.id];
                  const answered = typeof chosen === 'number';
                  return (
                    <div key={q.id} className="rounded-xl border border-slate-200 p-3.5 space-y-2.5">
                      <p className="text-xs sm:text-sm font-bold text-slate-900">
                        {txt(q.question)}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.options.map((opt, idx) => {
                          const isChosen = chosen === idx;
                          const isRight = idx === q.correctIndex;
                          let cls =
                            'border-slate-200 bg-slate-50 text-slate-800 hover:bg-indigo-50';
                          if (answered) {
                            if (isRight) cls = 'border-emerald-500 bg-emerald-100 text-emerald-900 font-bold';
                            else if (isChosen) cls = 'border-rose-500 bg-rose-100 text-rose-900';
                          }
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => {
                                const nextMcq = { ...mcqChoice, [q.id]: idx };
                                setMcqChoice(nextMcq);
                                handleRecordLessonPracticeScore(currentLesson, nextMcq, tfChoice);
                              }}
                              className={`rounded-xl border px-3 py-2 text-left text-xs sm:text-sm transition ${cls}`}
                            >
                              {String.fromCharCode(65 + idx)}. {txt(opt)}
                            </button>
                          );
                        })}
                      </div>
                      {answered && (
                        <div
                          className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                            chosen === q.correctIndex
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-amber-50 text-amber-900 border border-amber-200'
                          }`}
                        >
                          {txt(q.explanation)}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* 13. True / False */}
              <div className="space-y-3 border-t border-slate-100 pt-4">
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                  {isNe ? '१३. ठीक वा बेठीक (True / False)' : '13. True / False'}
                </h3>
                {currentLesson.trueFalse.map((q) => {
                  const chosen = tfChoice[q.id];
                  const answered = typeof chosen === 'boolean';
                  return (
                    <div key={q.id} className="rounded-xl border border-slate-200 p-3.5 space-y-2">
                      <p className="text-xs sm:text-sm font-bold text-slate-900">
                        {txt(q.statement)}
                      </p>
                      <div className="flex gap-2">
                        {[true, false].map((val) => {
                          const isSelected = chosen === val;
                          const isCorrect = val === q.isTrue;
                          let cls = 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100';
                          if (answered && isCorrect) {
                            cls = 'border-emerald-500 bg-emerald-100 text-emerald-900';
                          } else if (answered && isSelected && !isCorrect) {
                            cls = 'border-rose-500 bg-rose-100 text-rose-900';
                          }
                          return (
                            <button
                              key={String(val)}
                              type="button"
                              onClick={() => {
                                const nextTf = { ...tfChoice, [q.id]: val };
                                setTfChoice(nextTf);
                                handleRecordLessonPracticeScore(currentLesson, mcqChoice, nextTf);
                              }}
                              className={`rounded-lg border px-4 py-1.5 text-xs font-extrabold transition ${cls}`}
                            >
                              {val ? (isNe ? '✓ ठीक (True)' : '✓ True') : isNe ? '✗ बेठीक (False)' : '✗ False'}
                            </button>
                          );
                        })}
                      </div>
                      {answered && (
                        <p className="text-xs font-semibold text-slate-700 bg-slate-50 rounded-lg px-3 py-1.5 border border-slate-200">
                          {txt(q.explanation)}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* 14. Fill in the Blanks */}
              <div className="space-y-3 border-t border-slate-100 pt-4">
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                  {isNe ? '१४. खाली ठाउँ भर्नुहोस् (Fill in the Blanks)' : '14. Fill in the Blanks'}
                </h3>
                {currentLesson.fillBlanks.map((q) => {
                  const checked = Boolean(blankChecked[q.id]);
                  const matched = checkBlankMatch(q.id, q.acceptableAnswers, txt(q.answer));
                  return (
                    <div key={q.id} className="rounded-xl border border-slate-200 p-3.5 space-y-2">
                      <p className="text-xs sm:text-sm font-bold text-slate-900">
                        {txt(q.sentence)}
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={blankInput[q.id] || ''}
                          onChange={(e) =>
                            setBlankInput((prev) => ({ ...prev, [q.id]: e.target.value }))
                          }
                          placeholder={isNe ? 'सही शब्द लेख्नुहोस्...' : 'Type your answer...'}
                          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs sm:text-sm focus:border-indigo-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setBlankChecked((prev) => ({ ...prev, [q.id]: true }))
                          }
                          className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700"
                        >
                          {isNe ? 'जाँच्नुहोस्' : 'Check Answer'}
                        </button>
                        <span className="text-[11px] text-slate-500">
                          {isNe ? `सङ्केत: ${q.hint.ne}` : `Hint: ${q.hint.en}`}
                        </span>
                      </div>
                      {checked && (
                        <div
                          className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                            matched
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-amber-50 text-amber-900 border border-amber-200'
                          }`}
                        >
                          {matched
                            ? isNe
                              ? `✅ सही उत्तर! (${txt(q.answer)})`
                              : `✅ Correct! (${txt(q.answer)})`
                            : isNe
                              ? `सही उत्तर: ${txt(q.answer)}`
                              : `Correct Answer: ${txt(q.answer)}`}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 15. Homework + Next Lesson / Chapter Test Footer */}
            <div className="rounded-2xl border border-purple-200 bg-purple-50/60 p-4 sm:p-5 space-y-3">
              <h3 className="text-sm sm:text-base font-extrabold text-purple-900">
                {isNe ? '१५. गृहकार्य (Homework)' : '15. Homework'}
              </h3>
              <ul className="space-y-1.5 text-xs sm:text-sm text-slate-800 list-disc pl-5">
                {currentLesson.homework.map((hw, idx) => (
                  <li key={idx}>{txt(hw)}</li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-purple-200 pt-3">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={!hasPrevLesson}
                    onClick={handlePrevLesson}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-extrabold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    {isNe ? 'अघिल्लो पाठ' : 'Previous'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('test')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400 bg-amber-100 px-3.5 py-2 text-xs font-extrabold text-amber-950 hover:bg-amber-200"
                  >
                    <ClipboardCheck className="h-4 w-4" />
                    {isNe ? '१६. अध्याय परीक्षा' : '16. Chapter Test'}
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleCompleteLesson}
                    className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-emerald-700"
                  >
                    {isNe ? '✓ पाठ पूरा भयो' : '✓ Complete Lesson'}
                  </button>
                  <button
                    type="button"
                    disabled={!hasNextLesson}
                    onClick={() => {
                      handleCompleteLesson();
                      handleNextLesson();
                    }}
                    className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-indigo-700 disabled:opacity-40"
                  >
                    {isNe ? 'अर्को पाठ' : 'Next Lesson'}
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </article>
        </div>
      )}

      {/* =====================================================================
          TAB 2: MODERN CODING STUDIO (BLOCKS + HTML/CSS + PYTHON)
          ===================================================================== */}
      {activeTab === 'coding' && (
        <CodingPlaygroundLab lang={lang} grade={selectedGrade} />
      )}

      {/* =====================================================================
          TAB 2B: GIT, GITHUB & CODING BILINGUAL MASTERY (15 SHEETS + TERMINAL)
          ===================================================================== */}
      {activeTab === 'github' && (
        <GitGithubCodingLab
          initialLang={lang}
          onOpenCodingPlayground={() => setActiveTab('coding')}
        />
      )}

      {/* =====================================================================
          TAB 3: 11 INTERACTIVE PRACTICAL LABS
          ===================================================================== */}
      {activeTab === 'labs' && (
        <ComputerPracticalLab
          lang={lang}
          activeLab={activeLabId}
          onSelectLab={setActiveLabId}
        />
      )}

      {/* =====================================================================
          TAB 4: DEDICATED TYPING MASTER
          ===================================================================== */}
      {activeTab === 'typing' && <TypingMasterLab lang={lang} />}

      {/* =====================================================================
          TAB 4: CHAPTER TEST (Concept + Picture Identification + Practical)
          ===================================================================== */}
      {activeTab === 'test' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <div className="text-xs font-bold text-indigo-600">
                {isNe
                  ? `${syllabus.gradeLabelNe} • अध्याय ${toNeNum(currentChapter.chapterNumber)} परीक्षा (Chapter Test)`
                  : `${syllabus.gradeLabelEn} • Chapter ${currentChapter.chapterNumber} Test`}
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                {txt(currentChapter.title)}
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                {isNe
                  ? 'अवधारणा प्रश्न + चित्र पहिचान (Picture Identification) + प्रयोगात्मक प्रश्न — व्याख्या र अङ्क सहित।'
                  : 'Concept MCQs + Picture Identification + Practical Question with instant explanations and score.'}
              </p>
            </div>

            <select
              value={selectedChapterNum}
              onChange={(e) => setSelectedChapterNum(Number(e.target.value))}
              className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800"
            >
              {syllabus.chapters.map((ch) => (
                <option key={ch.id} value={ch.chapterNumber}>
                  {isNe
                    ? `अध्याय ${toNeNum(ch.chapterNumber)}: ${ch.title.ne}`
                    : `Chapter ${ch.chapterNumber}: ${ch.title.en}`}
                </option>
              ))}
            </select>
          </div>

          {existingChapterTest && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-900">
              <Award className="h-4 w-4 text-emerald-600" />
              {isNe
                ? `यस अध्यायको उत्कृष्ट अङ्क: ${existingChapterTest.bestPercentage}% (प्रयास: ${existingChapterTest.attempts})`
                : `Best Score on this Chapter: ${existingChapterTest.bestPercentage}% (Attempts: ${existingChapterTest.attempts})`}
            </div>
          )}

          <div className="space-y-4">
            {currentChapter.chapterTest.map((q, qIdx) => {
              const chosen = testAnswers[q.id];
              return (
                <div
                  key={q.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-indigo-600 px-2 py-0.5 text-[11px] font-extrabold text-white">
                      {isNe ? `प्रश्न ${toNeNum(qIdx + 1)}` : `Q${qIdx + 1}`}
                    </span>
                    {q.questionKind === 'picture' && (
                      <span className="rounded-lg bg-sky-100 px-2 py-0.5 text-[11px] font-bold text-sky-800">
                        🖼️ {isNe ? 'चित्र पहिचान प्रश्न' : 'Picture Identification'}
                      </span>
                    )}
                    {q.questionKind === 'practical' && (
                      <span className="rounded-lg bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                        🛠️ {isNe ? 'प्रयोगात्मक प्रश्न' : 'Practical Question'}
                      </span>
                    )}
                  </div>

                  {q.diagramId && (
                    <div className="max-w-xl">
                      <ComputerVisualDiagram diagramId={q.diagramId} lang={lang} compact />
                    </div>
                  )}

                  <p className="text-sm font-bold text-slate-900">{txt(q.question)}</p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt, optIdx) => {
                      const isChosen = chosen === optIdx;
                      const isRight = optIdx === q.correctIndex;
                      let cls =
                        'border-slate-200 bg-white text-slate-800 hover:border-indigo-400';
                      if (testSubmitted) {
                        if (isRight) cls = 'border-emerald-500 bg-emerald-100 text-emerald-950 font-bold';
                        else if (isChosen) cls = 'border-rose-500 bg-rose-100 text-rose-900';
                      } else if (isChosen) {
                        cls = 'border-indigo-600 bg-indigo-600 text-white font-bold';
                      }
                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={testSubmitted}
                          onClick={() =>
                            setTestAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                          }
                          className={`rounded-xl border px-3 py-2 text-left text-xs sm:text-sm transition ${cls}`}
                        >
                          {String.fromCharCode(65 + optIdx)}. {txt(opt)}
                        </button>
                      );
                    })}
                  </div>

                  {testSubmitted && (
                    <div
                      className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                        chosen === q.correctIndex
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-amber-50 text-amber-900 border border-amber-200'
                      }`}
                    >
                      {txt(q.explanation)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            {testSubmitted ? (
              <>
                <div className="text-sm sm:text-base font-extrabold text-emerald-800">
                  {(() => {
                    const correct = currentChapter.chapterTest.filter(
                      (q) => testAnswers[q.id] === q.correctIndex
                    ).length;
                    const total = currentChapter.chapterTest.length;
                    const pct = Math.round((correct / total) * 100);
                    return isNe
                      ? `परीक्षा नतिजा: ${toNeNum(correct)} / ${toNeNum(total)} (${toNeNum(pct)}%) — प्रगति सुरक्षित भयो!`
                      : `Test Result: ${correct} / ${total} (${pct}%) — Score Saved!`;
                  })()}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setTestAnswers({});
                    setTestSubmitted(false);
                  }}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-indigo-700"
                >
                  {isNe ? 'फेरि परीक्षा दिनुहोस्' : 'Retake Test'}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleSubmitChapterTest}
                disabled={Object.keys(testAnswers).length === 0}
                className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-extrabold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
              >
                {isNe ? 'उत्तर पेश गर्नुहोस् र नतिजा हेर्नुहोस्' : 'Submit Test & View Explanations'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 5: 18-DIAGRAM OFFLINE VISUAL GALLERY
          ===================================================================== */}
      {activeTab === 'gallery' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
              {isNe
                ? 'कम्प्युटर चित्र र आकृति ग्यालरी (१८ सिकाइ Diagrams)'
                : 'Computer Visual Learning Gallery (18 Labeled Diagrams)'}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              {isNe
                ? 'सबै चित्रहरू १००% अफलाइन र नेपाली तथा English दुवै लेबल सहित तयार गरिएका छन्।'
                : 'Every diagram works 100% offline with instant Nepali and English labels.'}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {COMPUTER_DIAGRAM_CATALOG.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">{txt(item.title)}</h3>
                    <p className="text-xs text-slate-500">{txt(item.subtitle)}</p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700">
                    {isNe ? `कक्षा ${item.grades}` : `Class ${item.grades}`}
                  </span>
                </div>
                <ComputerVisualDiagram diagramId={item.id} lang={lang} compact />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ComputerSubjectView;
