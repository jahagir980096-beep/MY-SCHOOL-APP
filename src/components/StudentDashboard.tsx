import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookMarked,
  BookOpen,
  BookText,
  Calculator,
  Calendar,
  ClipboardCheck,
  Download,
  MessageSquareText,
  Monitor,
  Play,
  Square,
  Trophy,
  Volume2,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import {
  canStudentAccessClassroom,
  normalizeClassLabelForUi,
  resolveItemClassroomId,
} from '../lib/classroomLogic';
import { getNepalDateSnapshot, toNepaliDigits } from '../lib/nepalDateUtils';
import { MATH_TABLES_2_TO_20 } from '../lib/mathTablesData';
import { APP_IMAGES } from '../lib/subjectIcons';
import {
  getVoiceState,
  speakSequenceHybrid,
  stopSpeaking,
  subscribeVoiceState,
  type VoicePlaybackState,
} from '../lib/voiceAndAi';
import { BrandLogo } from './BrandLogo';
import {
  computeComputerSummary,
  loadComputerProgress,
  subscribeComputerProgress,
  type ComputerProgressState,
} from '../lib/computerProgressStore';
import type { UrduQaidaTab } from './UrduQaidaView';
import type { Book, StudyLanguage } from '../types';

interface StudentDashboardProps {
  onSelectSubject?: (subjectId: string) => void;
  onOpenUrduSection?: (tab: UrduQaidaTab) => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({ onOpenUrduSection }) => {
  const {
    profile,
    effectiveRole,
    classrooms,
    activeClassroom,
    setActiveClassroom,
    activeStudent,
    books,
    readingProgress,
    assignments,
    cdcState,
    openBookReader,
    setActiveView,
    preferredLanguage,
  } = useSchool();

  const isNe = preferredLanguage === 'ne';
  const isParentView = effectiveRole === 'parent';
  const [computerProgress, setComputerProgress] = useState<ComputerProgressState>(() =>
    loadComputerProgress()
  );
  useEffect(() => subscribeComputerProgress(setComputerProgress), []);
  const computerSummary = useMemo(
    () => computeComputerSummary(computerProgress),
    [computerProgress]
  );
  const activeGradeComputer = useMemo(() => {
    const g = activeClassroom?.gradeNumber || 1;
    return computerSummary.byGrade.find((item) => item.grade === g) || computerSummary.byGrade[0];
  }, [computerSummary, activeClassroom?.gradeNumber]);

  const [voiceState, setVoiceState] = useState<VoicePlaybackState>(() => getVoiceState());
  useEffect(() => subscribeVoiceState(setVoiceState), []);

  const [mathTableOpen, setMathTableOpen] = useState(false);
  const [selectedTableBase, setSelectedTableBase] = useState<number>(2);
  const [tableLang, setTableLang] = useState<StudyLanguage>(preferredLanguage);

  useEffect(() => {
    setTableLang(preferredLanguage);
  }, [preferredLanguage]);

  const nepalDate = useMemo(() => getNepalDateSnapshot(), []);
  const displayName = activeStudent?.name || profile?.displayName || (isNe ? 'नानी / बाबु' : 'Student');
  const effectiveGrade = activeClassroom?.gradeNumber || cdcState.nepalSettings.gradeLevel || 1;
  const gradeLabel = normalizeClassLabelForUi(activeClassroom?.name, effectiveGrade);

  // Classrooms user can switch between right from Home
  const visibleClassrooms = useMemo(() => {
    const list = isParentView
      ? classrooms
      : classrooms.filter((c) => canStudentAccessClassroom(c));
    return [...list].sort((a, b) => a.gradeNumber - b.gradeNumber);
  }, [classrooms, isParentView]);

  // ONLY real loaded/downloaded PDF textbooks for the active class (zero dummy books!)
  const activeClassBooks = useMemo(() => {
    const realBooks = books.filter(
      (b) => b.status !== 'archived' && !b.id.startsWith('book_starter_')
    );
    const scoped = activeClassroom
      ? realBooks.filter((b) => resolveItemClassroomId(b.classroomId) === activeClassroom.id)
      : realBooks;

    const priorityScore = (b: Book): number => {
      const s = `${b.subjectName} ${b.title}`.toLowerCase();
      if (/nepali|नेपाली/.test(s)) return 1;
      if (/english|अङ्ग्रेजी/.test(s)) return 2;
      if (/math|गणित/.test(s)) return 3;
      if (/serofero|सेरोफेरो|science|विज्ञान/.test(s)) return 4;
      if (/social|सामाजिक/.test(s)) return 5;
      return 10;
    };

    return [...scoped].sort((a, b) => priorityScore(a) - priorityScore(b));
  }, [books, activeClassroom]);

  // Pick the most recently read book (or first book) for the 1-tap Continue Studying CTA
  const primaryBook = useMemo(() => {
    if (activeClassBooks.length === 0) return null;
    const withProgress = activeClassBooks
      .map((b) => ({
        book: b,
        prog: readingProgress.find((p) => p.bookId === b.id),
      }))
      .sort((a, b) => (b.prog?.updatedAt || 0) - (a.prog?.updatedAt || 0));
    return withProgress[0];
  }, [activeClassBooks, readingProgress]);

  const pendingHomeworkCount = useMemo(
    () => assignments.filter((a) => a.status === 'assigned').length,
    [assignments]
  );

  const activeTable = useMemo(
    () => MATH_TABLES_2_TO_20.find((t) => t.base === selectedTableBase) || MATH_TABLES_2_TO_20[0],
    [selectedTableBase]
  );

  const getBookCoverImage = (book: Book) => {
    const combined = `${book.subjectName} ${book.title}`.toLowerCase();
    if (/urdu|اردو|qaida|quran|amma/.test(combined)) return APP_IMAGES.urduQuranCover;
    if (/math|गणित|algebra|geometry/.test(combined)) return APP_IMAGES.mathTablesCover;
    if (/science|विज्ञान|serofero|सेरोफेरो|physics|biology/.test(combined)) {
      return APP_IMAGES.scienceBookCover;
    }
    if (/nepali|नेपाली/.test(combined) || /[\u0900-\u097F]/.test(book.title)) {
      return APP_IMAGES.nepaliBookCover;
    }
    return APP_IMAGES.englishBookCover;
  };

  const handleOpenBook = (book: Book) => {
    const prog = readingProgress.find((p) => p.bookId === book.id);
    openBookReader(book.id, prog?.lastPage || 1);
  };

  const handleOpenUrduCard = (tab: UrduQaidaTab) => {
    stopSpeaking();
    if (onOpenUrduSection) {
      onOpenUrduSection(tab);
    } else {
      setActiveView('urdu-qaida');
    }
  };

  return (
    <div className="space-y-6 w-full min-w-0">
      {/* ===================================================================== */}
      {/* 1. CLEAN, SIMPLE GREETING HEADER                                      */}
      {/* ===================================================================== */}
      <section className="rounded-3xl border border-sky-200 bg-white p-5 sm:p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3.5 min-w-0">
            <BrandLogo size="lg" framed />
            <div className="min-w-0">
              <p className="text-xs font-bold text-blue-700 dark:text-blue-400">
                {isNe ? `नमस्ते ${displayName}! · ${gradeLabel}` : `Namaste ${displayName}! · ${gradeLabel}`}
              </p>
              <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white truncate">
                {isNe ? 'आज कुन किताब पढ्ने?' : 'Which textbook shall we read today?'}
              </h1>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                  {nepalDate.bsFormattedNe}
                </span>
                <span>·</span>
                <span>{nepalDate.adFormatted}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {primaryBook ? (
              <button
                type="button"
                onClick={() =>
                  openBookReader(primaryBook.book.id, primaryBook.prog?.lastPage || 1)
                }
                className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-blue-700 px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-blue-800 transition-colors"
              >
                <Play className="h-4 w-4 fill-current shrink-0" />
                <span className="truncate max-w-[220px]">
                  {isNe
                    ? `पढ्न सुरु: ${primaryBook.book.subjectName}`
                    : `Read: ${primaryBook.book.subjectName}`}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveView('library')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-blue-700 px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-blue-800 transition-colors"
              >
                <Download className="h-4 w-4 shrink-0" />
                <span>{isNe ? 'PDF किताब लोड गर्नुहोस्' : 'Load PDF Textbooks'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Simple 1-tap Class Switcher if multiple classes exist */}
        {visibleClassrooms.length > 1 && (
          <div className="mt-4 flex items-center gap-1.5 overflow-x-auto border-t border-slate-100 pt-3 dark:border-slate-800">
            <span className="text-[11px] font-bold text-slate-500 shrink-0 mr-1 dark:text-slate-400">
              {isNe ? 'कक्षा:' : 'Class:'}
            </span>
            {visibleClassrooms.map((cls) => {
              const active = activeClassroom?.id === cls.id;
              return (
                <button
                  key={cls.id}
                  type="button"
                  onClick={() => setActiveClassroom(cls.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-blue-700 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {normalizeClassLabelForUi(cls.name, cls.gradeNumber)}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* ===================================================================== */}
      {/* 1B. TWO INDEPENDENT EDUCATION MODULES + DIRECT OFFLINE DOWNLOAD HUB   */}
      {/* ===================================================================== */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => setActiveView('library')}
          className="text-left rounded-2xl border border-sky-200 dark:border-sky-800 bg-gradient-to-br from-sky-50 to-blue-50 dark:from-sky-950/50 dark:to-slate-900 p-4 hover:shadow-md transition"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="px-2 py-0.5 rounded-md bg-sky-600 text-white text-[10px] font-extrabold uppercase">
              Module A
            </span>
            <BookOpen className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          </div>
          <h2 className="font-display text-base font-extrabold text-slate-900 dark:text-white mt-2">
            SCHOOL EDUCATION
          </h2>
          <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
            {isNe
              ? 'नेपाल CDC कक्षा १–१० किताब, PDF रिडर, अभ्यास, परीक्षा र प्रगति (पूर्ण रूपमा सुरक्षित)'
              : 'Nepal CDC Class 1–10 textbooks, chapters, PDF reader, exercises, exams & progress'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('islamic-education')}
          className="text-left rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/50 dark:to-slate-900 p-4 hover:shadow-md transition"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-extrabold uppercase">
              Module B · Independent
            </span>
            <BookMarked className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <h2 className="font-display text-base font-extrabold text-slate-900 dark:text-white mt-2 flex items-center justify-between gap-2">
            <span>ISLAMIC EDUCATION</span>
            <span
              dir="rtl"
              className="text-sm font-bold text-emerald-700 dark:text-emerald-300"
              style={{ fontFamily: "'Amiri', 'Noto Naskh Arabic', serif" }}
            >
              تعلیمِ اسلام
            </span>
          </h2>
          <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
            {isNe
              ? 'इस्लामिक कक्षा १–१० · १८ विषय (कुरआन, अम्मा पारा, नूरानी कायदा, उर्दू/अरबी RTL, स्वतन्त्र प्रगति)'
              : 'Islamic Class 1–10 · 18 categories (Quran, Amma Para, Noorani Qaida, Arabic/Urdu RTL)'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('download-center')}
          className="text-left rounded-2xl border border-amber-200 dark:border-amber-800 bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/40 dark:to-slate-900 p-4 hover:shadow-md transition"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="px-2 py-0.5 rounded-md bg-amber-500 text-slate-950 text-[10px] font-extrabold uppercase">
              Online + 100% Offline
            </span>
            <Download className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <h2 className="font-display text-base font-extrabold text-slate-900 dark:text-white mt-2">
            DOWNLOAD EVERYTHING
          </h2>
          <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
            {isNe
              ? 'School र Islamic सबै किताब सिधै एपभित्र डाउनलोड, Pause/Resume, Storage र Updates'
              : 'Direct in-app downloads for School & Islamic books · Resumable Queue, Storage & Updates'}
          </p>
        </button>
      </section>

      {/* ===================================================================== */}
      {/* 2. TOP MAIN SECTION: REAL LOADED PDF TEXTBOOKS FOR THIS CLASS         */}
      {/* ===================================================================== */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
              {gradeLabel} · {isNe ? 'तपाईंले लोड गरेका वास्तविक PDF किताबहरू' : 'Your Loaded PDF Textbooks'}
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
              {isNe ? `${gradeLabel} का किताबहरू` : `${gradeLabel} Textbooks`}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setActiveView('library')}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-bold text-blue-800 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{isNe ? '+ PDF किताब लोड / थप्नुहोस्' : '+ Download / Add PDF Books'}</span>
          </button>
        </div>

        {activeClassBooks.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {activeClassBooks.map((book) => {
              const prog = readingProgress.find((p) => p.bookId === book.id);
              const lastPage = prog?.lastPage || 1;
              const pct =
                book.totalPages > 0 ? Math.min(100, Math.round((lastPage / book.totalPages) * 100)) : 0;

              return (
                <button
                  key={book.id}
                  type="button"
                  onClick={() => handleOpenBook(book)}
                  className="group flex flex-col overflow-hidden rounded-3xl border-2 border-white bg-white text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-blue-500 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-500"
                >
                  <div className="relative h-36 w-full overflow-hidden bg-sky-100 dark:bg-slate-800">
                    <img
                      src={getBookCoverImage(book)}
                      alt={book.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <span className="absolute top-2.5 left-2.5 rounded-lg bg-slate-900/80 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-xs">
                      {book.subjectName}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900 dark:text-white line-clamp-2 leading-snug">
                        {book.title}
                      </h3>
                      <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                        {isNe
                          ? `${toNepaliDigits(book.totalPages)} पेज · PDF किताब`
                          : `${book.totalPages} pages · PDF Textbook`}
                      </p>
                    </div>

                    <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        <span>
                          {isNe
                            ? `पेज ${toNepaliDigits(lastPage)} / ${toNepaliDigits(book.totalPages)}`
                            : `Page ${lastPage} / ${book.totalPages}`}
                        </span>
                        <span className="font-mono-num">{pct}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full bg-blue-600 transition-all"
                          style={{ width: `${Math.max(pct, 6)}%` }}
                        />
                      </div>
                      <div className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-700 py-2 text-xs sm:text-sm font-bold text-white transition-colors group-hover:bg-blue-800">
                        <span>{isNe ? 'किताब खोल्नुहोस्' : 'Open PDF Book'}</span>
                        <ArrowRight className="h-4 w-4" />
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="rounded-3xl border-2 border-dashed border-sky-300 bg-white p-7 text-center shadow-xs dark:border-slate-700 dark:bg-slate-900">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
              <BookOpen className="h-7 w-7" />
            </div>
            <h3 className="mt-3 font-display text-lg font-extrabold text-slate-900 dark:text-white">
              {isNe
                ? `${gradeLabel} मा अहिलेसम्म PDF किताब लोड गरिएको छैन`
                : `No PDF Textbooks Loaded in ${gradeLabel} Yet`}
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              {isNe
                ? 'यहाँ तपाईंले लोड गरेका वास्तविक PDF किताबहरू (नेपाली, English, गणित, हाम्रो सेरोफेरो) मात्र देखिनेछन्। तलको बटन थिचेर नेपाल सरकारको आधिकारिक PDF किताब १ क्लिकमा लोड गर्नुहोस्।'
                : 'Only the real PDF textbooks you load (Nepali, English, Math, Science, etc.) will appear right here. Tap below to download official Nepal Government Class 1–10 PDFs or upload your own.'}
            </p>
            <button
              type="button"
              onClick={() => setActiveView('library')}
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-blue-800 transition-colors"
            >
              <Download className="h-4 w-4" />
              <span>
                {isNe ? 'कक्षा १–१० PDF किताब लोड गर्नुहोस्' : 'Download / Load Class 1–10 PDFs'}
              </span>
            </button>
          </div>
        )}
      </section>

      {/* ===================================================================== */}
      {/* 3. EASY STUDY TOOLS (SIMPLE, CLEAR, NO JARGON)                        */}
      {/* ===================================================================== */}
      <section className="space-y-3">
        <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
          {isNe ? 'अध्ययन सुविधाहरू (Easy Study Tools)' : 'Easy Study Tools'}
        </h2>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {/* Computer Subject (Class 1–10) */}
          <button
            type="button"
            onClick={() => setActiveView('computer')}
            className="col-span-2 flex flex-col justify-between rounded-2xl border-2 border-blue-300 bg-gradient-to-br from-blue-50 via-white to-indigo-50 p-4 text-left shadow-xs transition-all hover:border-blue-500 hover:shadow-md dark:border-blue-800 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/60"
          >
            <div className="flex w-full items-start justify-between gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs">
                <Monitor className="h-5 w-5" />
              </div>
              <span className="rounded-lg bg-blue-100 px-2 py-0.5 text-[11px] font-extrabold text-blue-800 dark:bg-blue-950/70 dark:text-blue-300">
                {isNe ? 'कक्षा १–१० · Offline' : 'Class 1–10 · Offline'}
              </span>
            </div>
            <div className="mt-3">
              <h3 className="font-display text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                {isNe ? 'कम्प्युटर विषय (Computer Subject)' : 'Computer Subject (Class 1–10)'}
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                {isNe
                  ? '१० अध्याय • ५० पाठ • ११ प्रयोगात्मक ल्याब • Typing Master'
                  : '10 Chapters • 50 Lessons • 11 Practical Labs • Typing Master'}
              </p>
              <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
                <span>
                  {isNe
                    ? `पाठ: ${toNepaliDigits(activeGradeComputer.completedLessons)}/${toNepaliDigits(activeGradeComputer.totalLessons)}`
                    : `Lessons: ${activeGradeComputer.completedLessons}/${activeGradeComputer.totalLessons}`}
                </span>
                <span>·</span>
                <span>
                  {isNe
                    ? `ल्याब: ${toNepaliDigits(computerSummary.completedLabsCount)}/११`
                    : `Labs: ${computerSummary.completedLabsCount}/11`}
                </span>
                {computerSummary.bestWpm > 0 && (
                  <>
                    <span>·</span>
                    <span>{computerSummary.bestWpm} WPM</span>
                  </>
                )}
              </div>
            </div>
          </button>

          {/* Nepali & English Grammar */}
          <button
            type="button"
            onClick={() => setActiveView('grammar')}
            className="flex flex-col items-start justify-between rounded-2xl border border-indigo-200 bg-white p-4 text-left shadow-xs transition-all hover:border-indigo-500 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
              <BookText className="h-5 w-5" />
            </div>
            <div className="mt-3">
              <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                {isNe ? 'नेपाली र English ग्रामर' : 'Nepali & English Grammar'}
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                {isNe ? 'व्याकरण, Tense र क्विज' : 'Lessons, Tenses & Quiz'}
              </p>
            </div>
          </button>

          {/* Complete Digital Quran with Nepali Translation */}
          <button
            type="button"
            onClick={() => setActiveView('quran-nepali')}
            className="flex flex-col items-start justify-between rounded-2xl border border-teal-300 bg-gradient-to-br from-emerald-50/90 to-white p-4 text-left shadow-xs transition-all hover:border-emerald-600 hover:shadow-sm dark:border-emerald-800 dark:from-emerald-950/40 dark:to-slate-900"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-700 text-white font-bold text-base shadow-xs">
              قرآن
            </div>
            <div className="mt-3">
              <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                {isNe ? 'पवित्र कुरआन (नेपाली अनुवाद)' : 'QURAN WITH NEPALI TRANSLATION'}
              </h3>
              <p className="mt-0.5 text-[11px] text-emerald-800 dark:text-emerald-300 font-semibold">
                {isNe ? '११४ सूरह · ६,२३६ आयत · Full Screen' : '114 Surahs · 6,236 Ayahs · Offline'}
              </p>
            </div>
          </button>

          {/* Amma Para */}
          <button
            type="button"
            onClick={() => setActiveView('amma-para')}
            className="flex flex-col items-start justify-between rounded-2xl border border-emerald-200 bg-white p-4 text-left shadow-xs transition-all hover:border-emerald-500 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 font-bold text-sm dark:bg-emerald-950/60 dark:text-emerald-300">
              عمّ
            </div>
            <div className="mt-3">
              <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                {isNe ? 'अम्मा पारा (३०औँ पारा)' : 'Amma Para (Juz 30)'}
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                {isNe ? '३७ सूरह · १००% Offline' : '37 Surahs · 100% Offline'}
              </p>
            </div>
          </button>

          {/* Digital Teacher */}
          <button
            type="button"
            onClick={() => setActiveView('ai-teacher')}
            className="flex flex-col items-start justify-between rounded-2xl border border-sky-200 bg-white p-4 text-left shadow-xs transition-all hover:border-blue-500 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
              <MessageSquareText className="h-5 w-5" />
            </div>
            <div className="mt-3">
              <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                {isNe ? 'डिजिटल शिक्षक' : 'Digital Teacher'}
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                {isNe ? 'किताबको प्रश्न सोध्नुहोस्' : 'Ask from your books'}
              </p>
            </div>
          </button>

          {/* Practice Quiz */}
          <button
            type="button"
            onClick={() => setActiveView('exams')}
            className="flex flex-col items-start justify-between rounded-2xl border border-amber-200 bg-white p-4 text-left shadow-xs transition-all hover:border-amber-500 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
              <Trophy className="h-5 w-5" />
            </div>
            <div className="mt-3">
              <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                {isNe ? 'क्विज र परीक्षा' : 'Practice & Quiz'}
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                {isNe ? 'अभ्यास प्रश्नोत्तरी' : 'Fun textbook quiz'}
              </p>
            </div>
          </button>

          {/* Homework */}
          <button
            type="button"
            onClick={() => setActiveView('homework')}
            className="flex flex-col items-start justify-between rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-xs transition-all hover:border-emerald-500 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
              <ClipboardCheck className="h-5 w-5" />
            </div>
            <div className="mt-3">
              <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                {isNe ? 'गृहकार्य' : 'Homework'}
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                {pendingHomeworkCount > 0
                  ? isNe
                    ? `${toNepaliDigits(pendingHomeworkCount)} बाँकी`
                    : `${pendingHomeworkCount} pending`
                  : isNe
                    ? 'गृहकार्य हेर्नुहोस्'
                    : 'View tasks'}
              </p>
            </div>
          </button>

          {/* Math Tables 2-20 */}
          <button
            type="button"
            onClick={() => setMathTableOpen((v) => !v)}
            className={`flex flex-col items-start justify-between rounded-2xl border p-4 text-left shadow-xs transition-all hover:border-amber-500 hover:shadow-sm ${
              mathTableOpen
                ? 'border-amber-400 bg-amber-50/70 dark:border-amber-700 dark:bg-amber-950/30'
                : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
            }`}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
              <Calculator className="h-5 w-5" />
            </div>
            <div className="mt-3">
              <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                {isNe ? 'गुणा तालिका २–२०' : 'Math Tables 2–20'}
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                {isNe ? 'आवाजसहित पहाड़ा' : 'Audio tables 2 to 20'}
              </p>
            </div>
          </button>

          {/* Dictionary */}
          <button
            type="button"
            onClick={() => setActiveView('dictionary')}
            className="flex flex-col items-start justify-between rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-xs transition-all hover:border-blue-500 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
              <BookMarked className="h-5 w-5" />
            </div>
            <div className="mt-3">
              <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                {isNe ? 'शब्दकोश' : 'Dictionary'}
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                English · नेपाली · اردو
              </p>
            </div>
          </button>

          {/* Urdu Qaida */}
          <button
            type="button"
            onClick={() => handleOpenUrduCard('alif-ba')}
            className="flex flex-col items-start justify-between rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-xs transition-all hover:border-teal-500 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-100 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
              <BookOpen className="h-5 w-5" />
            </div>
            <div className="mt-3">
              <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                {isNe ? 'उर्दू · कायदा' : 'Urdu & Qaida'}
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                {isNe ? 'अलिफ बा · नूरानी कायदा' : 'Alif Ba · Noorani Qaida'}
              </p>
            </div>
          </button>
        </div>

        {/* Inline Math Tables 2 to 20 Drawer (opens on tap) */}
        {mathTableOpen && (() => {
          const tableSeqId = `table_seq_${activeTable.base}_${tableLang}`;
          const isTablePlaying =
            (voiceState.isSpeaking || voiceState.isLoadingAudio) &&
            voiceState.sequenceId === tableSeqId;

          const startTableSequence = (startIdx: number) => {
            const items = activeTable.rows.map((r) => ({
              id: `table_row_${activeTable.base}_${r.multiplier}`,
              text: tableLang === 'ne' ? r.spokenNe : r.spokenEn,
              language: tableLang,
            }));
            void speakSequenceHybrid({
              items,
              startIndex: startIdx,
              sequenceId: tableSeqId,
              pauseBetweenMs: 260,
            });
          };

          return (
            <div className="rounded-3xl border border-amber-200 bg-amber-50/60 p-4 sm:p-5 space-y-4 dark:border-amber-900/60 dark:bg-amber-950/20">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    {tableLang === 'ne' ? activeTable.titleNe : activeTable.titleEn}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {isNe
                      ? 'कुनै पनि लाइन थिच्दा लगातार पढेर सुनाउँछ'
                      : 'Tap any line to listen continuously'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-xl bg-white p-1 border border-slate-200 dark:border-slate-700 dark:bg-slate-900">
                    <button
                      type="button"
                      onClick={() => {
                        stopSpeaking();
                        setTableLang('en');
                      }}
                      className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                        tableLang === 'en' ? 'bg-blue-700 text-white' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      English
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        stopSpeaking();
                        setTableLang('ne');
                      }}
                      className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                        tableLang === 'ne' ? 'bg-blue-700 text-white' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      नेपाली
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (isTablePlaying) stopSpeaking();
                      else startTableSequence(0);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold text-white transition-colors ${
                      isTablePlaying
                        ? 'bg-rose-600 hover:bg-rose-700'
                        : 'bg-blue-700 hover:bg-blue-800'
                    }`}
                  >
                    {isTablePlaying ? <Square className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                    <span>
                      {isTablePlaying
                        ? isNe
                          ? 'रोक्नुहोस्'
                          : 'Stop'
                        : isNe
                          ? 'पूरा पहाड़ा सुन्नुहोस्'
                          : 'Listen Full Table'}
                    </span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {MATH_TABLES_2_TO_20.map((t) => (
                  <button
                    key={t.base}
                    type="button"
                    onClick={() => {
                      stopSpeaking();
                      setSelectedTableBase(t.base);
                    }}
                    className={`h-9 min-w-[38px] rounded-xl font-mono-num text-xs font-bold ${
                      selectedTableBase === t.base
                        ? 'bg-blue-700 text-white'
                        : 'border border-slate-200 bg-white text-slate-700 hover:border-blue-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                    }`}
                  >
                    {t.base}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {activeTable.rows.map((row, rowIdx) => {
                  const rowId = `table_row_${activeTable.base}_${row.multiplier}`;
                  const isActiveRow =
                    (voiceState.isSpeaking || voiceState.isLoadingAudio) &&
                    voiceState.activeId === rowId;
                  return (
                    <button
                      key={row.multiplier}
                      type="button"
                      onClick={() => startTableSequence(rowIdx)}
                      className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                        isActiveRow
                          ? 'border-blue-600 bg-blue-600 text-white shadow-md'
                          : 'border-amber-200/70 bg-white hover:border-blue-500 dark:border-slate-700 dark:bg-slate-900'
                      }`}
                    >
                      <span
                        className={`font-mono-num text-sm font-bold ${
                          isActiveRow ? 'text-white' : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {tableLang === 'ne' ? row.eqNe : row.eqEn}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                          isActiveRow ? 'text-blue-50' : 'text-blue-700 dark:text-blue-400'
                        }`}
                      >
                        {isActiveRow && <Volume2 className="h-3.5 w-3.5 animate-pulse" />}
                        {tableLang === 'ne' ? row.spokenNe : row.spokenEn}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })()}
      </section>
    </div>
  );
};
