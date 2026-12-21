import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileCheck2,
  Loader2,
  Play,
  RotateCcw,
  Trash2,
  Trophy,
  XCircle,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import { generateId } from '../lib/localDb';
import { NEPAL_CDC_GRADE1_CHAPTERS } from '../lib/nepalCdcGrade1Data';
import { generateOfflineExam } from '../lib/offlineEngine';
import { retrieveRelevantChunks } from '../lib/rag';
import { useUnsavedCancelGuard } from '../hooks/useUnsavedCancelGuard';
import { useListFocusRestore } from '../hooks/useListFocusRestore';
import { CancelConfirmDialog } from './CancelConfirmDialog';
import { speakAssistantFast, subscribeVoiceAction } from '../lib/voiceAssistantEngine';
import type { CdcSubjectId, ExamAttempt, ExamDifficulty, ExamQuestion } from '../types';

export const PracticeExamView: React.FC = () => {
  const {
    user,
    effectiveRole,
    subjects,
    books,
    chaptersByBook,
    chapterStudyPacks,
    examAttempts,
    activeStudent,
    preferredLanguage,
    loadChunksForBooks,
    saveExamAttempt,
    deleteExamAttempt,
    logStudySession,
    showToast,
  } = useSchool();

  const indexedBooks = useMemo(() => {
    const indexed = books.filter((b) => b.indexStatus === 'indexed');
    return indexed.length > 0 ? indexed : books;
  }, [books]);

  const [subjectId, setSubjectId] = useState<string>(subjects[0]?.id || '');
  const [bookId, setBookId] = useState<string>('');
  const [chapterId, setChapterId] = useState<string>('all');
  const [difficulty, setDifficulty] = useState<ExamDifficulty>('medium');
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [timeLimitMinutes, setTimeLimitMinutes] = useState<number>(15);

  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [activeExam, setActiveExam] = useState<ExamAttempt | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [timerReady, setTimerReady] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState(false);
  const [focusedQuestionIdx, setFocusedQuestionIdx] = useState(0);
  const questionCardRefs = useRef<Array<HTMLDivElement | null>>([]);

  const openExamAttempt = (att: ExamAttempt) => {
    if (att.status === 'in_progress') {
      const remaining = Math.max(60, att.timeLimitMinutes * 60 - (att.timeSpentSeconds || 0));
      const restored: Record<string, number> = {};
      att.answers.forEach((a) => {
        if (a.selectedIndex >= 0) restored[a.questionId] = a.selectedIndex;
      });
      setSelectedAnswers(restored);
      setSecondsLeft(remaining);
      setTimerReady(true);
    } else {
      setTimerReady(false);
    }
    setActiveExam(att);
  };

  const subjectBooks = useMemo(() => {
    const filtered = indexedBooks.filter((b) => !subjectId || b.subjectId === subjectId);
    return filtered.length > 0 ? filtered : indexedBooks;
  }, [indexedBooks, subjectId]);

  const effectiveBook = subjectBooks.find((b) => b.id === bookId) || subjectBooks[0] || null;
  const chapters = effectiveBook ? chaptersByBook[effectiveBook.id] || [] : [];
  const selectedChapter = chapters.find((c) => c.id === chapterId) || null;

  const isExamInProgress = Boolean(activeExam && activeExam.status === 'in_progress');
  const hasAnyAnswerPicked = Object.keys(selectedAnswers).length > 0;

  const { confirmOpen, requestCancel, confirmYes, cancelNo } = useUnsavedCancelGuard({
    isDirty: isExamInProgress && hasAnyAnswerPicked,
    onDiscard: () => {
      setTimerReady(false);
      setActiveExam(null);
      setSelectedAnswers({});
    },
    active: isExamInProgress,
  });

  const { containerRef, focusedId, registerItemRef, savePosition, handleKeyDown } =
    useListFocusRestore<ExamAttempt>('exam_history_list', examAttempts, openExamAttempt);

  useEffect(() => {
    if (!isExamInProgress || !timerReady) return;
    if (secondsLeft <= 0) {
      void handleSubmitExam();
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isExamInProgress, timerReady, secondsLeft]);

  const formatTimer = (totalSec: number) => {
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleStartExam = async () => {
    if (!user || !effectiveBook) {
      setError('Please add and index a textbook first.');
      return;
    }
    setGenerating(true);
    setError(null);
    try {
      const chunks = await loadChunksForBooks([effectiveBook.id]);
      const relevant = retrieveRelevantChunks(
        chunks,
        selectedChapter ? selectedChapter.title : '',
        {
          bookId: effectiveBook.id,
          chapterId: selectedChapter?.id,
          chapterStartPage: selectedChapter?.startPage,
          chapterEndPage: selectedChapter?.endPage,
          topK: 30,
        }
      );

      // Combine chapter-specific chunks with broader book chunks if chapter text is sparse
      const selectedChunks =
        relevant.length >= 4
          ? relevant.map((r) => r.chunk)
          : chunks.length > 0
            ? chunks
            : relevant.map((r) => r.chunk);

      const approvedPacks = chapterStudyPacks.filter(
        (p) =>
          p.bookId === effectiveBook.id &&
          p.approvalStatus === 'approved' &&
          (!selectedChapter || p.chapterId === selectedChapter.id)
      );

      const combinedSubject = `${effectiveBook.subjectName} ${effectiveBook.title}`.toLowerCase();
      const matchedCdcSubject: CdcSubjectId | null = /nepali|नेपाली|व्याकरण|कखग/.test(combinedSubject)
        ? 'nepali'
        : /math|गणित|number|counting|algebra|geometry/.test(combinedSubject)
          ? 'math'
          : /serofero|सेरोफेरो|science|विज्ञान|social|सामाजिक|environment|surroundings/.test(combinedSubject)
            ? 'serofero'
            : /english|grammar|reader|alphabet/.test(combinedSubject)
              ? 'english'
              : null;

      const cdcChapters = matchedCdcSubject
        ? NEPAL_CDC_GRADE1_CHAPTERS.filter((ch) => ch.subjectId === matchedCdcSubject)
        : NEPAL_CDC_GRADE1_CHAPTERS;

      const fallbackQuestions: ExamQuestion[] = [];
      for (const ch of cdcChapters) {
        for (const q of ch.quizQuestions || []) {
          if (!q.options || q.options.length < 2) continue;
          fallbackQuestions.push({
            id: `cdc_fb_${fallbackQuestions.length + 1}`,
            question: preferredLanguage === 'ne' ? q.questionNe || q.questionEn : q.questionEn || q.questionNe,
            options: q.options,
            correctIndex: Math.max(0, Math.min(q.options.length - 1, q.correctIndex)),
            explanation: q.explanationNe || q.hintEn || q.hintNe || ch.titleEn,
            pageReference: ch.chapterNumber || 1,
            chapterTitle: `${ch.titleNe} (${ch.titleEn})`,
          });
        }
      }

      const questions = generateOfflineExam({
        difficulty,
        questionCount,
        bookTitle: effectiveBook.title,
        chunks: selectedChunks,
        approvedPacks,
        fallbackQuestions,
      });

      if (questions.length === 0) {
        setError('Not enough textbook text was extracted to build exam questions. Try selecting another book or adding page text.');
        return;
      }

      const now = Date.now();
      const attempt: ExamAttempt = {
        id: generateId('exam'),
        userId: user.uid,
        studentProfileId: activeStudent?.id ?? '',
        subjectId: effectiveBook.subjectId,
        subjectName: effectiveBook.subjectName.slice(0, 75),
        bookId: effectiveBook.id,
        bookTitle: effectiveBook.title.slice(0, 155),
        chapterId: selectedChapter?.id ?? '',
        chapterTitle: (selectedChapter?.title ?? 'Full Textbook').slice(0, 175),
        difficulty,
        questionCount: questions.length,
        timeLimitMinutes,
        timeSpentSeconds: 0,
        questions,
        answers: [],
        score: 0,
        percentage: 0,
        correctCount: 0,
        incorrectCount: 0,
        status: 'in_progress',
        ownerId: effectiveBook.ownerId,
        createdAt: now,
        updatedAt: now,
      };

      await saveExamAttempt(attempt);
      setSelectedAnswers({});
      setSecondsLeft(timeLimitMinutes * 60);
      setTimerReady(true);
      setActiveExam(attempt);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start exam.');
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmitExam = async () => {
    if (!activeExam || activeExam.status === 'submitted' || submitting) return;
    setSubmitting(true);

    const totalAllowed = activeExam.timeLimitMinutes * 60;
    const timeSpentSeconds = Math.max(1, totalAllowed - secondsLeft);

    let correctCount = 0;
    const answers = activeExam.questions.map((q) => {
      const picked = selectedAnswers[q.id] ?? -1;
      const isCorrect = picked === q.correctIndex;
      if (isCorrect) correctCount++;
      return {
        questionId: q.id,
        selectedIndex: picked,
        isCorrect,
      };
    });

    const total = Math.max(1, activeExam.questions.length);
    const incorrectCount = total - correctCount;
    const percentage = Math.round((correctCount / total) * 100);

    try {
      const finished: ExamAttempt = {
        ...activeExam,
        answers,
        timeSpentSeconds,
        score: correctCount,
        percentage,
        correctCount,
        incorrectCount,
        status: 'submitted',
        updatedAt: Date.now(),
      };
      await saveExamAttempt(finished);
      setActiveExam(finished);

      await logStudySession({
        subjectId: activeExam.subjectId,
        subjectName: activeExam.subjectName,
        bookId: activeExam.bookId,
        activityType: 'exam',
        durationMinutes: Math.max(1, Math.round(timeSpentSeconds / 60)),
        summary: `Completed ${activeExam.subjectName} exam (${percentage}%)`,
      });
      showToast(`Exam submitted! Score: ${correctCount}/${total} (${percentage}%)`);
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    setFocusedQuestionIdx(0);
    questionCardRefs.current = [];
  }, [activeExam?.id]);

  const voiceExamRef = useRef({
    activeExam,
    focusedQuestionIdx,
    handleSubmitExam,
  });
  voiceExamRef.current = { activeExam, focusedQuestionIdx, handleSubmitExam };

  useEffect(() => {
    return subscribeVoiceAction(({ command, detectedLang }) => {
      const { activeExam: exam, focusedQuestionIdx: idx, handleSubmitExam: submit } = voiceExamRef.current;
      if (!exam) return false;

      const total = exam.questions.length;
      if (command === 'next_question' && total > 0) {
        const nextIdx = Math.min(total - 1, idx + 1);
        setFocusedQuestionIdx(nextIdx);
        questionCardRefs.current[nextIdx]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return true;
      }

      if (command === 'prev_question' && total > 0) {
        const prevIdx = Math.max(0, idx - 1);
        setFocusedQuestionIdx(prevIdx);
        questionCardRefs.current[prevIdx]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return true;
      }

      if (command === 'check_answer' && exam.status !== 'submitted') {
        void submit();
        return true;
      }

      if (command === 'read_lesson' && total > 0) {
        const q = exam.questions[Math.max(0, Math.min(total - 1, idx))];
        if (!q) return false;
        const opts = q.options.map((o, i) => `${i + 1}. ${o}`).join('. ');
        return speakAssistantFast(`${idx + 1}. ${q.question}. ${opts}`, detectedLang);
      }

      return false;
    });
  }, []);

  const submittedAttempts = useMemo(
    () => examAttempts.filter((a) => a.status === 'submitted'),
    [examAttempts]
  );
  const avgScore = useMemo(() => {
    if (submittedAttempts.length === 0) return 0;
    return Math.round(
      submittedAttempts.reduce((sum, a) => sum + a.percentage, 0) / submittedAttempts.length
    );
  }, [submittedAttempts]);

  if (activeExam) {
    const isSubmitted = activeExam.status === 'submitted';
    const answeredCount = Object.keys(selectedAnswers).length;

    return (
      <>
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={isSubmitted ? () => setActiveExam(null) : requestCancel}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>
              <div>
                <h1 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  {activeExam.subjectName} Practice Exam
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {activeExam.bookTitle} · {activeExam.chapterTitle} · Difficulty:{' '}
                  <span className="capitalize">{activeExam.difficulty}</span>
                </p>
              </div>
            </div>

            {!isSubmitted ? (
              <div className="flex items-center gap-4">
                <div
                  className={`flex items-center gap-2 rounded-lg border px-3.5 py-2 font-mono-num text-sm font-bold ${
                    secondsLeft < 120
                      ? 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                      : 'border-slate-200 bg-slate-50 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white'
                  }`}
                >
                  <Clock className="h-4 w-4" />
                  {formatTimer(secondsLeft)}
                </div>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleSubmitExam()}
                  className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                >
                  {submitting ? 'Grading...' : `Submit Exam (${answeredCount}/${activeExam.questionCount})`}
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => {
                    const freshAttempt: ExamAttempt = {
                      ...activeExam,
                      id: generateId('exam'),
                      answers: [],
                      timeSpentSeconds: 0,
                      score: 0,
                      percentage: 0,
                      correctCount: 0,
                      incorrectCount: 0,
                      status: 'in_progress',
                      createdAt: Date.now(),
                      updatedAt: Date.now(),
                    };
                    void saveExamAttempt(freshAttempt);
                    setSelectedAnswers({});
                    setSecondsLeft(freshAttempt.timeLimitMinutes * 60);
                    setTimerReady(true);
                    setActiveExam(freshAttempt);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Retake
                </button>
                <div className="text-right">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Final Result</p>
                  <p className="font-mono-num text-xl font-bold text-blue-700 dark:text-blue-400">
                    {activeExam.score}/{activeExam.questionCount} ({activeExam.percentage}%)
                  </p>
                </div>
              </div>
            )}
          </div>

          {isSubmitted && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-800 dark:bg-emerald-950/30">
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  Correct Answers
                </p>
                <p className="mt-1 font-mono-num text-2xl font-bold text-emerald-800 dark:text-emerald-200">
                  {activeExam.correctCount}
                </p>
              </div>
              <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4 dark:border-rose-800 dark:bg-rose-950/30">
                <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                  Incorrect / Unanswered
                </p>
                <p className="mt-1 font-mono-num text-2xl font-bold text-rose-800 dark:text-rose-200">
                  {activeExam.incorrectCount}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Time Taken
                </p>
                <p className="mt-1 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
                  {formatTimer(activeExam.timeSpentSeconds)}
                </p>
              </div>
            </div>
          )}

          <div className="space-y-4">
            {activeExam.questions.map((q, idx) => {
              const savedAns = activeExam.answers.find((a) => a.questionId === q.id);
              const pickedIdx = isSubmitted ? savedAns?.selectedIndex ?? -1 : selectedAnswers[q.id];

              return (
                <div
                  key={q.id || idx}
                  ref={(el) => {
                    questionCardRefs.current[idx] = el;
                  }}
                  onClick={() => setFocusedQuestionIdx(idx)}
                  className={`rounded-xl border bg-white p-5 space-y-3 transition-shadow dark:bg-slate-900 ${
                    focusedQuestionIdx === idx
                      ? 'border-[#005F56] ring-2 ring-[#005F56]/25 dark:border-[#7DD6C9] dark:ring-[#7DD6C9]/25'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold whitespace-pre-wrap text-slate-900 dark:text-white">
                      {idx + 1}. {q.question}
                    </p>
                    {isSubmitted && (
                      <span className="shrink-0 font-mono-num text-xs text-slate-500">
                        Page {q.pageReference}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {q.options.map((opt, optIdx) => {
                      let styleClass =
                        'border-slate-200 text-slate-800 hover:border-blue-400 dark:border-slate-700 dark:text-slate-200';
                      if (!isSubmitted && pickedIdx === optIdx) {
                        styleClass =
                          'border-blue-600 bg-blue-50 text-blue-900 font-semibold dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-200';
                      } else if (isSubmitted) {
                        if (optIdx === q.correctIndex) {
                          styleClass =
                            'border-emerald-500 bg-emerald-50 text-emerald-900 font-semibold dark:bg-emerald-950/50 dark:text-emerald-200';
                        } else if (pickedIdx === optIdx && optIdx !== q.correctIndex) {
                          styleClass =
                            'border-rose-500 bg-rose-50 text-rose-900 dark:bg-rose-950/50 dark:text-rose-200';
                        }
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={isSubmitted}
                          onClick={() =>
                            setSelectedAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                          }
                          className={`rounded-lg border px-4 py-2.5 text-left text-sm transition-colors ${styleClass}`}
                        >
                          <span className="mr-2 font-mono-num text-xs opacity-70">
                            {String.fromCharCode(65 + optIdx)}.
                          </span>
                          {opt}
                        </button>
                      );
                    })}
                  </div>

                  {isSubmitted && (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-800/60">
                      <p className="font-semibold flex items-center gap-1.5 text-slate-900 dark:text-white">
                        {savedAns?.isCorrect ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                        )}
                        {savedAns?.isCorrect ? 'Correct' : 'Incorrect'} — Explanation (Textbook Page{' '}
                        {q.pageReference})
                      </p>
                      <p className="mt-1 text-slate-600 dark:text-slate-300">{q.explanation}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {!isSubmitted && (
            <div className="flex justify-end">
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleSubmitExam()}
                className="rounded-xl bg-blue-700 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-800"
              >
                {submitting ? 'Grading Exam...' : 'Submit & View Results'}
              </button>
            </div>
          )}
        </div>

        <CancelConfirmDialog open={confirmOpen} onConfirmYes={confirmYes} onCancelNo={cancelNo} />
      </>
    );
  }

  return (
    <div ref={containerRef} className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Practice Examination Center
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            100% Offline timed textbook exams with hidden answers until submission and automatic grading
          </p>
        </div>
        {submittedAttempts.length > 0 && (
          <div className="flex items-center gap-3 text-sm">
            <span className="text-slate-500 dark:text-slate-400">Average Score</span>
            <span className="font-mono-num text-lg font-bold text-blue-700 dark:text-blue-400">
              {avgScore}%
            </span>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
          Configure New Offline Practice Exam
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
              Subject
            </label>
            <select
              value={subjectId}
              onChange={(e) => {
                setSubjectId(e.target.value);
                setBookId('');
                setChapterId('all');
              }}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="">All Subjects</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
              Textbook
            </label>
            <select
              value={effectiveBook?.id || ''}
              onChange={(e) => {
                setBookId(e.target.value);
                setChapterId('all');
              }}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {subjectBooks.length === 0 && <option value="">No indexed textbooks yet</option>}
              {subjectBooks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
              Chapter Scope
            </label>
            <select
              value={chapterId}
              onChange={(e) => setChapterId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="all">Full Textbook</option>
              {chapters.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  Ch. {ch.chapterNumber}: {ch.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
              Difficulty Level
            </label>
            <div className="mt-1 grid grid-cols-3 gap-1.5">
              {(['easy', 'medium', 'hard'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setDifficulty(lvl)}
                  className={`rounded-lg border py-2 text-xs font-semibold capitalize ${
                    difficulty === lvl
                      ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                      : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
              Question Count
            </label>
            <select
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {[5, 10, 15, 20].map((n) => (
                <option key={n} value={n}>
                  {n} Questions
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
              Countdown Timer
            </label>
            <select
              value={timeLimitMinutes}
              onChange={(e) => setTimeLimitMinutes(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {[5, 10, 15, 20, 30, 45].map((m) => (
                <option key={m} value={m}>
                  {m} Minutes
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <p className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
            {error}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="button"
            disabled={generating || !effectiveBook}
            onClick={() => void handleStartExam()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {generating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Preparing Exam...
              </>
            ) : (
              <>
                <Play className="h-4 w-4" />
                Start Practice Exam
              </>
            )}
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Trophy className="h-4 w-4 text-blue-700 dark:text-blue-400" />
          Examination History ({examAttempts.length})
        </h2>

        {examAttempts.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            No practice exams taken yet. Configure and start your first timed exam above.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {examAttempts.map((att) => {
              const isFocused = focusedId === att.id;
              return (
                <div
                  key={att.id}
                  ref={registerItemRef(att.id)}
                  tabIndex={0}
                  onKeyDown={(e) => handleKeyDown(e, att.id)}
                  onClick={() => {
                    savePosition(att.id);
                    openExamAttempt(att);
                  }}
                  className={`flex cursor-pointer flex-wrap items-center justify-between gap-3 rounded-lg px-3 py-3.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    isFocused
                      ? 'bg-blue-50/70 dark:bg-blue-950/40'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {att.subjectName} — {att.chapterTitle || att.bookTitle}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Difficulty: <span className="capitalize">{att.difficulty}</span> ·{' '}
                      <span className="tabular-nums">{att.questionCount} questions</span> ·{' '}
                      {att.status === 'submitted' ? 'Completed' : 'In Progress'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    {att.status === 'submitted' && (
                      <span
                        className={`font-mono-num text-sm font-bold ${
                          att.percentage >= 75
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : att.percentage >= 50
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {att.score}/{att.questionCount} ({att.percentage}%)
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400">
                      <FileCheck2 className="h-3.5 w-3.5" />
                      {att.status === 'submitted' ? 'Review' : 'Resume'}
                    </span>
                    {effectiveRole === 'parent' && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void deleteExamAttempt(att.id);
                          showToast('Exam record removed.');
                        }}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                        aria-label="Delete exam attempt"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
