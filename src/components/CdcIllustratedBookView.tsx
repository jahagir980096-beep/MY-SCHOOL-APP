import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  HelpCircle,
  Maximize2,
  MessageSquareText,
  Minimize2,
  RotateCcw,
  Square,
  Volume2,
  X,
  XCircle,
  ZoomIn,
} from 'lucide-react';
import type { CdcBundledBook } from '../lib/cdcTextbookTypes';
import { CdcStickerBadge } from './CdcStickerSvg';
import { speakTextHybrid, stopSpeaking, subscribeVoiceState } from '../lib/voiceAndAi';
import { useSchool } from '../context/SchoolContext';
import type { Book } from '../types';

export interface CdcIllustratedBookViewProps {
  bookId: string;
  textbook: CdcBundledBook;
  activeBook?: Book | null;
  initialPage?: number;
  hasLocalPdf?: boolean;
  onSwitchToPdf?: () => void;
  onBack?: () => void;
  onPageChange?: (pageNumber: number, chapterTitle: string) => void;
  onAskTeacher?: (chapterTitle: string, prompt: string) => void;
}

export const CdcIllustratedBookView: React.FC<CdcIllustratedBookViewProps> = ({
  textbook,
  activeBook,
  initialPage = 1,
  hasLocalPdf = false,
  onSwitchToPdf,
  onBack,
  onPageChange,
  onAskTeacher,
}) => {
  const { preferredLanguage } = useSchool();
  const isNe = preferredLanguage === 'ne';

  const totalChapters = Math.max(1, textbook.chapters.length);
  const clampPage = (p: number) => Math.max(1, Math.min(totalChapters, p));

  const [chapterIndex, setChapterIndex] = useState<number>(() => clampPage(initialPage) - 1);
  const [fontSize, setFontSize] = useState<number>(17);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [zoomedImage, setZoomedImage] = useState<{ src: string; caption: string } | null>(null);
  const [quizSelections, setQuizSelections] = useState<Record<string, number>>({});
  const [quizChecked, setQuizChecked] = useState(false);

  const activeChapter = textbook.chapters[chapterIndex] || textbook.chapters[0];
  const currentPage = chapterIndex + 1;

  useEffect(() => {
    setChapterIndex(clampPage(initialPage) - 1);
    setQuizSelections({});
    setQuizChecked(false);
  }, [textbook.id, initialPage]);

  useEffect(() => {
    if (!activeChapter) return;
    onPageChange?.(currentPage, isNe ? activeChapter.titleNe : activeChapter.titleEn);
  }, [currentPage, activeChapter?.id]);

  useEffect(() => {
    const unsub = subscribeVoiceState((st) => {
      setIsSpeaking(st.isSpeaking || st.isLoadingAudio);
    });
    return () => {
      unsub();
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return;
      }
      if (e.key === 'Escape' && zoomedImage) {
        setZoomedImage(null);
        return;
      }
      if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
        return;
      }
      if (e.key === 'ArrowRight') {
        setChapterIndex((idx) => Math.min(totalChapters - 1, idx + 1));
        setQuizSelections({});
        setQuizChecked(false);
      } else if (e.key === 'ArrowLeft') {
        setChapterIndex((idx) => Math.max(0, idx - 1));
        setQuizSelections({});
        setQuizChecked(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [totalChapters, zoomedImage, isFullscreen]);

  const selectChapter = (nextIdx: number) => {
    stopSpeaking();
    setChapterIndex(Math.max(0, Math.min(totalChapters - 1, nextIdx)));
    setQuizSelections({});
    setQuizChecked(false);
  };

  const handleToggleSpeech = () => {
    if (!activeChapter) return;
    if (isSpeaking) {
      stopSpeaking();
      return;
    }
    const speechText = [
      activeChapter.titleNe,
      activeChapter.titleEn !== activeChapter.titleNe ? activeChapter.titleEn : '',
      activeChapter.bodyNe,
      activeChapter.bodyEn && activeChapter.bodyEn !== activeChapter.bodyNe
        ? activeChapter.bodyEn
        : '',
    ]
      .filter(Boolean)
      .join('. ');

    void speakTextHybrid({
      text: speechText,
      language: textbook.language === 'ne' ? 'ne' : 'en',
      activeId: `cdc_illustrated_${activeChapter.id}`,
    });
  };

  const quizScore = useMemo(() => {
    if (!activeChapter?.quiz?.length || !quizChecked) return null;
    let correct = 0;
    for (const q of activeChapter.quiz) {
      if (quizSelections[q.id] === q.correctIndex) correct += 1;
    }
    return { correct, total: activeChapter.quiz.length };
  }, [activeChapter, quizSelections, quizChecked]);

  if (!activeChapter) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
        {isNe ? 'किताबको पाठ फेला परेन।' : 'No textbook lessons available.'}
      </div>
    );
  }

  return (
    <div
      className={`flex w-full max-w-full flex-col gap-3 bg-slate-50 dark:bg-slate-950 ${
        isFullscreen ? 'fixed inset-0 z-50 overflow-y-auto p-3 sm:p-5' : ''
      }`}
    >
      {/* Top Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5 min-w-0">
          {onBack && (
            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                onBack();
              }}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{isNe ? 'पछाडि' : 'Back'}</span>
            </button>
          )}
          {textbook.coverImageUrl && (
            <img
              src={textbook.coverImageUrl}
              alt={textbook.titleNe}
              className="hidden sm:block h-10 w-8 shrink-0 rounded-md border border-slate-200 object-cover dark:border-slate-700"
            />
          )}
          <div className="min-w-0">
            <h1 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
              {isNe ? textbook.titleNe : textbook.titleEn}
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {textbook.classLabelNe} · {textbook.subjectName} · {isNe ? 'अफलाइन टेक्स्ट र स्टीकर' : 'Offline Illustrated Text + Stickers'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <select
            value={chapterIndex}
            onChange={(e) => selectChapter(Number(e.target.value))}
            aria-label={isNe ? 'पाठ छान्नुहोस्' : 'Select chapter'}
            className="h-9 max-w-[210px] rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-800 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            {textbook.chapters.map((ch, idx) => (
              <option key={ch.id} value={idx}>
                {ch.unitLabel}: {isNe ? ch.titleNe : ch.titleEn}
              </option>
            ))}
          </select>

          <div className="inline-flex h-9 items-center rounded-lg border border-slate-200 bg-slate-50 px-1 dark:border-slate-700 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setFontSize((s) => Math.max(14, s - 1))}
              className="px-2 py-1 text-xs font-bold text-slate-700 hover:text-emerald-700 dark:text-slate-200"
              title="Smaller text"
            >
              A-
            </button>
            <span className="px-1 font-mono-num text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {fontSize}
            </span>
            <button
              type="button"
              onClick={() => setFontSize((s) => Math.min(24, s + 1))}
              className="px-2 py-1 text-xs font-bold text-slate-700 hover:text-emerald-700 dark:text-slate-200"
              title="Larger text"
            >
              A+
            </button>
          </div>

          <button
            type="button"
            onClick={handleToggleSpeech}
            className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
              isSpeaking
                ? 'bg-rose-600 text-white hover:bg-rose-700'
                : 'border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
            }`}
          >
            {isSpeaking ? <Square className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            <span>{isSpeaking ? (isNe ? 'रोक्नुहोस्' : 'Stop') : isNe ? 'सुन्नुहोस्' : 'Listen'}</span>
          </button>

          {hasLocalPdf && onSwitchToPdf && (
            <button
              type="button"
              onClick={onSwitchToPdf}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 whitespace-nowrap"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>PDF</span>
            </button>
          )}

          {onAskTeacher && (
            <button
              type="button"
              onClick={() =>
                onAskTeacher(
                  isNe ? activeChapter.titleNe : activeChapter.titleEn,
                  `Explain "${activeChapter.titleNe} (${activeChapter.titleEn})" from ${textbook.titleEn} with simple examples.`
                )
              }
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-blue-700 px-3 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
            >
              <MessageSquareText className="h-3.5 w-3.5" />
              <span>{isNe ? 'शिक्षक सोध्नुहोस्' : 'Ask Teacher'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsFullscreen((f) => !f)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            title={isFullscreen ? 'Exit full screen' : 'Full screen'}
            aria-label="Toggle full screen"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Quick Lesson Pills Strip */}
      <div className="no-print flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {textbook.chapters.map((ch, idx) => {
          const active = idx === chapterIndex;
          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => selectChapter(idx)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-emerald-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5 opacity-80" />
              <span>
                {ch.unitLabel}: {isNe ? ch.titleNe : ch.titleEn}
              </span>
            </button>
          );
        })}
      </div>

      {/* Printed-Book Style Page Frame with Small Illustrated Stickers */}
      <article className="mx-auto w-full max-w-4xl rounded-2xl border-2 border-emerald-800/25 bg-[#FFFDF6] p-1.5 shadow-sm dark:border-emerald-800/60 dark:bg-slate-900">
        <div className="space-y-5 rounded-xl border border-amber-300/60 bg-[#FFFDF9] px-4 py-4 sm:px-7 sm:py-6 dark:border-emerald-900/60 dark:bg-slate-950/75">
          {/* Chapter Running Header */}
          <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-emerald-800/15 pb-3.5 dark:border-emerald-800/40">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                <span className="rounded-md bg-emerald-800 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-100">
                  {activeChapter.unitLabel}
                </span>
                <span>{activeChapter.pageRange}</span>
                {activeBook?.approvedByParent && (
                  <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {isNe ? 'अफलाइन तैयार' : 'Offline Ready'}
                  </span>
                )}
              </div>
              <h2 className="mt-1.5 font-display text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white leading-snug">
                {activeChapter.titleNe}
              </h2>
              {activeChapter.titleEn && activeChapter.titleEn !== activeChapter.titleNe && (
                <p className="mt-0.5 text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300">
                  {activeChapter.titleEn}
                </p>
              )}
            </div>
          </div>

          {/* Small Illustrated Sticker Cards + Optional Bundled Photo */}
          {(activeChapter.stickers.length > 0 || activeChapter.imageUrl) && (
            <div className="flex flex-wrap items-center gap-3">
              {activeChapter.stickers.map((stk, i) => (
                <CdcStickerBadge
                  key={`${stk.stickerId}_${i}`}
                  stickerId={stk.stickerId}
                  label={stk.label}
                  sublabel={stk.sublabel}
                  size="md"
                />
              ))}

              {activeChapter.imageUrl && (
                <button
                  type="button"
                  onClick={() =>
                    setZoomedImage({
                      src: activeChapter.imageUrl!,
                      caption: activeChapter.imageCaption || activeChapter.titleNe,
                    })
                  }
                  className="group inline-flex items-center gap-2.5 rounded-xl border-2 border-white bg-white p-2 text-left shadow-sm ring-1 ring-slate-200 transition hover:ring-emerald-400 dark:border-slate-700 dark:bg-slate-800 dark:ring-slate-700"
                >
                  <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700">
                    <img
                      src={activeChapter.imageUrl}
                      alt={activeChapter.imageCaption || activeChapter.titleNe}
                      className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                    />
                    <span className="absolute bottom-1 right-1 flex h-5 w-5 items-center justify-center rounded-md bg-slate-900/75 text-white">
                      <ZoomIn className="h-3 w-3" />
                    </span>
                  </div>
                  {activeChapter.imageCaption && (
                    <div className="max-w-[160px] pr-1">
                      <p className="text-[11px] font-bold text-slate-900 dark:text-white line-clamp-2">
                        {activeChapter.imageCaption}
                      </p>
                      <p className="mt-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
                        {isNe ? 'ठूलो हेर्न छुनुहोस्' : 'Tap to zoom'}
                      </p>
                    </div>
                  )}
                </button>
              )}
            </div>
          )}

          {/* Main Printed Textbook Reading Body */}
          <div
            className="whitespace-pre-line font-medium text-slate-800 dark:text-slate-100 leading-relaxed"
            style={{ fontSize: `${fontSize}px`, lineHeight: 1.8 }}
          >
            {activeChapter.bodyNe}
          </div>

          {activeChapter.bodyEn && activeChapter.bodyEn !== activeChapter.bodyNe && (
            <div className="rounded-xl border border-sky-200/80 bg-sky-50/70 px-4 py-3 dark:border-sky-900/60 dark:bg-sky-950/30">
              <p className="mb-1 text-[11px] font-extrabold uppercase tracking-wider text-sky-800 dark:text-sky-300">
                {isNe ? 'सरल अङ्ग्रेजी सारांश (English Summary)' : 'English Explanation'}
              </p>
              <p
                className="whitespace-pre-line text-slate-800 dark:text-slate-200"
                style={{ fontSize: `${Math.max(14, fontSize - 2)}px`, lineHeight: 1.7 }}
              >
                {activeChapter.bodyEn}
              </p>
            </div>
          )}

          {/* Solved Worked Example Box */}
          {activeChapter.exampleBox && (
            <div className="rounded-xl border border-amber-300/80 bg-amber-50/75 px-4 py-3.5 dark:border-amber-800/60 dark:bg-amber-950/30">
              <p className="text-xs font-extrabold text-amber-900 dark:text-amber-300">
                {activeChapter.exampleBox.title}
              </p>
              <pre className="mt-1.5 whitespace-pre-wrap font-mono-num text-xs sm:text-sm font-medium text-slate-800 dark:text-amber-100">
                {activeChapter.exampleBox.content}
              </pre>
            </div>
          )}

          {/* Key Terms & Formulas Grid */}
          {activeChapter.keyPoints.length > 0 && (
            <div className="space-y-2.5 pt-1">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-900 dark:text-emerald-300">
                {isNe ? 'मुख्य बुँदा र शब्दार्थ (Key Points)' : 'Key Points & Formulas'}
              </h3>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {activeChapter.keyPoints.map((kp, i) => (
                  <div
                    key={`${kp.term}_${i}`}
                    className="rounded-xl border border-emerald-200/80 bg-emerald-50/45 px-3.5 py-2.5 dark:border-emerald-900/50 dark:bg-slate-900/70"
                  >
                    <p className="text-xs font-extrabold text-emerald-950 dark:text-emerald-200">
                      {kp.term}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                      {kp.meaning}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Interactive Practice Quiz */}
          {activeChapter.quiz.length > 0 && (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/90">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                  <HelpCircle className="h-4 w-4 text-emerald-600" />
                  <span>{isNe ? 'अभ्यास प्रश्नोत्तर (Quick Check)' : 'Quick Practice Check'}</span>
                </h3>
                {quizScore && (
                  <span className="font-mono-num text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
                    Score: {quizScore.correct}/{quizScore.total}
                  </span>
                )}
              </div>

              {activeChapter.quiz.map((q, qi) => (
                <div
                  key={q.id}
                  className="space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-slate-700 dark:bg-slate-800/60"
                >
                  <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                    {qi + 1}. {q.question}
                  </p>
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                    {q.options.map((opt, oi) => {
                      const picked = quizSelections[q.id] === oi;
                      const isCorrectOpt = quizChecked && oi === q.correctIndex;
                      const isWrongPicked = quizChecked && picked && oi !== q.correctIndex;
                      return (
                        <button
                          key={oi}
                          type="button"
                          onClick={() => {
                            if (quizChecked) return;
                            setQuizSelections((prev) => ({ ...prev, [q.id]: oi }));
                          }}
                          className={`flex items-center justify-between gap-1.5 rounded-lg border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                            isCorrectOpt
                              ? 'border-emerald-500 bg-emerald-100 text-emerald-950 dark:bg-emerald-950/60 dark:text-emerald-100'
                              : isWrongPicked
                                ? 'border-rose-500 bg-rose-100 text-rose-950 dark:bg-rose-950/60 dark:text-rose-100'
                                : picked
                                  ? 'border-blue-600 bg-blue-50 text-blue-950 dark:bg-blue-950/60 dark:text-blue-100'
                                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                          }`}
                        >
                          <span>{opt}</span>
                          {isCorrectOpt && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-700" />}
                          {isWrongPicked && <XCircle className="h-3.5 w-3.5 shrink-0 text-rose-700" />}
                        </button>
                      );
                    })}
                  </div>
                  {quizChecked && q.explanation && (
                    <p className="text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
                      {q.explanation}
                    </p>
                  )}
                </div>
              ))}

              <div className="flex flex-wrap items-center gap-2">
                {!quizChecked ? (
                  <button
                    type="button"
                    onClick={() => setQuizChecked(true)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 text-xs font-bold text-white hover:bg-emerald-800"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{isNe ? 'उत्तर जाँच्नुहोस्' : 'Check Answers'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setQuizSelections({});
                      setQuizChecked(false);
                    }}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>{isNe ? 'फेरि अभ्यास' : 'Try Again'}</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Printed Book Footer Page Turning */}
          <div className="flex items-center justify-between gap-2 border-t border-amber-300/60 pt-3.5 dark:border-slate-800">
            <button
              type="button"
              disabled={chapterIndex <= 0}
              onClick={() => selectChapter(chapterIndex - 1)}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-emerald-700/30 bg-white px-3.5 text-xs font-bold text-emerald-900 hover:bg-emerald-50 disabled:opacity-35 dark:border-slate-700 dark:bg-slate-800 dark:text-emerald-200"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>{isNe ? 'अघिल्लो पाठ' : 'Prev Lesson'}</span>
            </button>

            <span className="font-mono-num text-xs font-extrabold text-amber-900/80 dark:text-amber-300">
              {currentPage} / {totalChapters}
            </span>

            <button
              type="button"
              disabled={chapterIndex >= totalChapters - 1}
              onClick={() => selectChapter(chapterIndex + 1)}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-35"
            >
              <span>{isNe ? 'अर्को पाठ' : 'Next Lesson'}</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </article>

      {/* Lightbox Modal for Photo Zoom */}
      {zoomedImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
          onClick={() => setZoomedImage(null)}
        >
          <div
            className="relative max-h-[90vh] max-w-2xl overflow-hidden rounded-2xl border border-slate-700 bg-white p-3 shadow-2xl dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-slate-900 dark:text-white">{zoomedImage.caption}</p>
              <button
                type="button"
                onClick={() => setZoomedImage(null)}
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                aria-label="Close image preview"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <img
              src={zoomedImage.src}
              alt={zoomedImage.caption}
              className="max-h-[75vh] w-full rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
};
