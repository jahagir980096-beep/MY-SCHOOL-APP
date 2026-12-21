import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Coins,
  HelpCircle,
  Lightbulb,
  MessageSquareText,
  Mic,
  MicOff,
  PenTool,
  RotateCcw,
  Shapes,
  Sparkles,
  Square,
  Star,
  Volume2,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import {
  ENGLISH_GRADE1_ALPHABET,
  getCdcChaptersForSubject,
  getCdcSubjectMeta,
  NEPAL_CDC_SUBJECTS,
  NEPALI_MATRA_LIST,
  NEPALI_SWAR_VARNA,
  NEPALI_VYANJAN_VARNA,
  type CdcChapter,
} from '../lib/nepalCdcGrade1Data';
import { formatNpr, toNepaliDigits } from '../lib/nepalDateUtils';
import {
  getVoiceState,
  speakSequenceHybrid,
  speakTextHybrid,
  startHybridVoiceListening,
  stopHybridVoiceListening,
  stopSpeaking,
  subscribeVoiceState,
  type VoiceMicSession,
  type VoicePlaybackState,
} from '../lib/voiceAndAi';
import { WritingCanvas } from './WritingCanvas';
import { VoiceControlBar } from './VoiceControlBar';
import { speakAssistantFast, subscribeVoiceAction } from '../lib/voiceAssistantEngine';

type LessonTab = 'lesson' | 'activity' | 'practice';

const PAGE29_CIRCLE_WORDS = [
  { word: 'ऊकार', hasUu: true },
  { word: 'ऊर्जा', hasUu: true },
  { word: 'ऊष्मा', hasUu: true },
  { word: 'ऊरु', hasUu: true },
  { word: 'ऊष्ण', hasUu: true },
  { word: 'उनिउँ', hasUu: false },
  { word: 'उत्सव', hasUu: false },
  { word: 'उदय', hasUu: false },
];

const NEPAL_SHOP_ITEMS = [
  { id: 'pencil', nameNe: 'पेन्सिल (Pencil)', price: 10, emoji: '✏️' },
  { id: 'eraser', nameNe: 'इरेजर (Eraser)', price: 5, emoji: '🧼' },
  { id: 'apple', nameNe: 'स्याउ (Apple)', price: 15, emoji: '🍎' },
  { id: 'copy', nameNe: 'कापी (Notebook)', price: 25, emoji: '📓' },
  { id: 'bottle', nameNe: 'पानी बोतल (Bottle)', price: 50, emoji: '🍼' },
];

const NEPAL_MONEY_DENOMS = [1, 2, 5, 10, 20, 50, 100];

const SEROFERO_EXPLORER_CARDS = [
  { titleNe: 'लालीगुराँस (राष्ट्रिय फूल)', descNe: 'रातो रङको सुन्दर पहाडी फूल, नेपालको राष्ट्रिय फूल।', emoji: '🌺' },
  { titleNe: 'गाई (राष्ट्रिय जनावर)', descNe: 'गाईले हामीलाई पोषिलो दूध दिन्छ। यो घरपालुवा जनावर हो।', emoji: '🐄' },
  { titleNe: 'डाँफे (राष्ट्रिय चरा)', descNe: 'हिमालमा पाइने रङ्गीचङ्गी चरा, नेपालको राष्ट्रिय चरा।', emoji: '🦚' },
  { titleNe: 'सगरमाथा (Mount Everest)', descNe: 'विश्वको सबैभन्दा अग्लो हिमाल हाम्रो देश नेपालमै छ।', emoji: '🏔️' },
  { titleNe: 'दाल, भात, तरकारी', descNe: 'ताजा नेपाली खानाले हाम्रो शरीर बलियो र स्वस्थ बनाउँछ।', emoji: '🍛' },
  { titleNe: 'साबुनपानीले हात धुने', descNe: 'खाना खानुअघि र शौचालय गएपछि साबुनपानीले हात धुनुपर्छ।', emoji: '🧼' },
  { titleNe: 'दशैं, तिहार, छठ, ल्होसार, ईद', descNe: 'नेपालमा हामी सबै चाडपर्व मिलिजुली खुसीसाथ मनाउँछौँ।', emoji: '🪔' },
  { titleNe: 'नेपालको राष्ट्रिय झण्डा', descNe: 'दुई त्रिभुज आकारको झण्डामा चन्द्रमा र सूर्य छन्।', emoji: '🇳🇵' },
];

export const CdcSubjectWorkspace: React.FC = () => {
  const {
    activeClassroom,
    books,
    openBookReader,
    activeCdcSubject,
    activeCdcChapterId,
    openCdcSubject,
    setActiveView,
    cdcState,
    markCdcChapterComplete,
    recordWritingPractice,
    recordCdcAssessment,
    openAiTeacherWithContext,
    preferredLanguage,
    showToast,
  } = useSchool();

  const activeGradeNumber = activeClassroom?.gradeNumber ?? 1;
  const classMathPdfBook = useMemo(() => {
    if (!activeClassroom) return null;
    const gradeNe = toNepaliDigits(activeGradeNumber);
    const isMathBook = (b: (typeof books)[number]) =>
      /math|ganit|गणित/i.test(`${b.subjectName} ${b.title}`);
    return (
      books.find(
        (b) =>
          b.status !== 'archived' &&
          b.classroomId === activeClassroom.id &&
          isMathBook(b)
      ) ||
      books.find(
        (b) =>
          b.status !== 'archived' &&
          isMathBook(b) &&
          (b.classLevel.includes(gradeNe) ||
            new RegExp(`\\b${activeGradeNumber}\\b`).test(b.classLevel) ||
            b.title.includes(`कक्षा ${gradeNe}`))
      ) ||
      null
    );
  }, [books, activeClassroom, activeGradeNumber]);

  const subjectMeta = useMemo(() => getCdcSubjectMeta(activeCdcSubject), [activeCdcSubject]);
  const chapters = useMemo(() => getCdcChaptersForSubject(activeCdcSubject), [activeCdcSubject]);

  const [selectedChapterId, setSelectedChapterId] = useState<string>(
    activeCdcChapterId || chapters[0]?.id || ''
  );
  const [activeTab, setActiveTab] = useState<LessonTab>('lesson');
  const [voiceState, setVoiceState] = useState<VoicePlaybackState>(() => getVoiceState());

  // Interactive Lab states
  const [varnamalaMode, setVarnamalaMode] = useState<'swar' | 'vyanjan'>('vyanjan');
  const [matraBaseChar, setMatraBaseChar] = useState('क');
  const [selectedUuWords, setSelectedUuWords] = useState<string[]>([]);
  const [dictationIdx, setDictationIdx] = useState(0);
  const [dictationInput, setDictationInput] = useState('');
  const [dictationFeedback, setDictationFeedback] = useState<string | null>(null);

  // Math Lab states
  const [mathOp, setMathOp] = useState<'+' | '-'>('+');
  const [mathA, setMathA] = useState(4);
  const [mathB, setMathB] = useState(3);
  const [comparePair, setComparePair] = useState<{ a: number; b: number }>({ a: 7, b: 4 });
  const [compareResult, setCompareResult] = useState<string | null>(null);
  const [clockHour, setClockHour] = useState(10);
  const [shopItemIdx, setShopItemIdx] = useState(0);
  const [paidRupees, setPaidRupees] = useState(0);

  // Practice / Matching / Oral / Quiz states
  const [selectedLeftMatch, setSelectedLeftMatch] = useState<string | null>(null);
  const [matchedLefts, setMatchedLefts] = useState<string[]>([]);
  const [matchWrongMsg, setMatchWrongMsg] = useState<string | null>(null);

  const [listeningOral, setListeningOral] = useState(false);
  const [oralTranscript, setOralTranscript] = useState('');
  const [oralFeedback, setOralFeedback] = useState<string | null>(null);
  const oralMicRef = useRef<VoiceMicSession | null>(null);

  const [practicalDone, setPracticalDone] = useState(false);
  const [homeworkDone, setHomeworkDone] = useState(false);

  // One-question-at-a-time Quiz with Hints before Answer
  const [quizIdx, setQuizIdx] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [selectedQuizOpt, setSelectedQuizOpt] = useState<number | null>(null);
  const [quizCorrectCount, setQuizCorrectCount] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  useEffect(() => {
    return subscribeVoiceState(setVoiceState);
  }, []);

  useEffect(() => {
    const valid = chapters.find((c) => c.id === activeCdcChapterId);
    setSelectedChapterId(valid ? valid.id : chapters[0]?.id || '');
    setActiveTab('lesson');
  }, [activeCdcSubject, activeCdcChapterId, chapters]);

  const chapter: CdcChapter = useMemo(() => {
    return chapters.find((c) => c.id === selectedChapterId) || chapters[0];
  }, [chapters, selectedChapterId]);

  // Reset per-chapter interactive states cleanly when chapter changes
  useEffect(() => {
    setSelectedUuWords([]);
    setSelectedLeftMatch(null);
    setMatchedLefts([]);
    setMatchWrongMsg(null);
    setOralTranscript('');
    setOralFeedback(null);
    setPracticalDone(false);
    setHomeworkDone(false);
    setQuizIdx(0);
    setShowHint(false);
    setSelectedQuizOpt(null);
    setQuizCorrectCount(0);
    setQuizFinished(false);
    setDictationInput('');
    setDictationFeedback(null);
    oralMicRef.current?.stop();
    setListeningOral(false);
  }, [chapter?.id]);

  const voiceStateRef = useRef({
    chapters,
    chapter,
    activeTab,
    quizIdx,
  });
  voiceStateRef.current = { chapters, chapter, activeTab, quizIdx };

  useEffect(() => {
    return subscribeVoiceAction(({ command, detectedLang }) => {
      const { chapters: list, chapter: current, activeTab: tab, quizIdx: qIdx } = voiceStateRef.current;
      if (!current) return false;

      if (command === 'next_question') {
        if (tab === 'practice' && current.quizQuestions.length > 0 && qIdx < current.quizQuestions.length - 1) {
          setQuizIdx((prev) => Math.min(current.quizQuestions.length - 1, prev + 1));
          setShowHint(false);
          setSelectedQuizOpt(null);
          return true;
        }
        const curIdx = list.findIndex((c) => c.id === current.id);
        if (curIdx >= 0 && curIdx < list.length - 1) {
          setSelectedChapterId(list[curIdx + 1].id);
          return true;
        }
        return false;
      }

      if (command === 'prev_question') {
        if (tab === 'practice' && current.quizQuestions.length > 0 && qIdx > 0) {
          setQuizIdx((prev) => Math.max(0, prev - 1));
          setShowHint(false);
          setSelectedQuizOpt(null);
          return true;
        }
        const curIdx = list.findIndex((c) => c.id === current.id);
        if (curIdx > 0) {
          setSelectedChapterId(list[curIdx - 1].id);
          return true;
        }
        return false;
      }

      if (command === 'read_lesson') {
        const script =
          detectedLang === 'en'
            ? `${current.titleEn}. ${current.audioScriptEn || current.audioScriptNe}`
            : `${current.titleNe}. ${current.audioScriptNe || current.audioScriptEn}`;
        return speakAssistantFast(script, detectedLang);
      }

      return false;
    });
  }, []);

  const shuffledRightMatches = useMemo(() => {
    if (!chapter) return [];
    const list = chapter.matchingPairs.map((p) => p.right);
    // Deterministic gentle reorder so it's a real matching puzzle
    return list.length >= 2 ? [...list.slice(1), list[0]] : list;
  }, [chapter]);

  const isCompleted = chapter ? cdcState.completedChapterIds.includes(chapter.id) : false;

  const handleSpeakLesson = (lang: 'ne' | 'en') => {
    if (!chapter) return;
    const id = `cdc_lesson_${chapter.id}_${lang}`;
    if (voiceState.isSpeaking && voiceState.activeId === id) {
      stopSpeaking();
      return;
    }
    void speakTextHybrid({
      text: lang === 'ne' ? chapter.audioScriptNe : chapter.audioScriptEn,
      language: lang,
      activeId: id,
    });
  };

  const handleToggleOralMic = async () => {
    if (!chapter) return;
    if (listeningOral) {
      if (oralMicRef.current) {
        oralMicRef.current.stop();
      } else {
        stopHybridVoiceListening();
      }
      setListeningOral(false);
      return;
    }
    setOralFeedback(null);
    setListeningOral(true);
    const session = await startHybridVoiceListening({
      language: chapter.oralPrompt.lang,
      onInterim: (txt) => setOralTranscript(txt),
      onTranscript: (finalText) => {
        setOralTranscript(finalText);
        setOralFeedback('स्याबास! तपाईंले धेरै राम्रोसँग उच्चारण गर्नुभयो (+2 ⭐)');
        void recordCdcAssessment({
          subjectId: chapter.subjectId,
          chapterId: chapter.id,
          chapterTitle: chapter.titleNe,
          assessmentType: 'oral',
          score: 1,
          total: 1,
          starsEarned: 2,
        });
      },
      onError: (msg) => setOralFeedback(msg),
      onEnd: () => {
        setListeningOral(false);
        oralMicRef.current = null;
      },
    });
    oralMicRef.current = session;
  };

  const handleMatchRightClick = (rightVal: string) => {
    if (!selectedLeftMatch || !chapter) return;
    const pair = chapter.matchingPairs.find((p) => p.left === selectedLeftMatch);
    if (pair && pair.right === rightVal) {
      const next = [...matchedLefts, selectedLeftMatch];
      setMatchedLefts(next);
      setSelectedLeftMatch(null);
      setMatchWrongMsg(null);
      if (next.length === chapter.matchingPairs.length) {
        showToast('स्याबास! सबै जोडा सही मिल्यो (+3 ⭐)');
        void recordCdcAssessment({
          subjectId: chapter.subjectId,
          chapterId: chapter.id,
          chapterTitle: chapter.titleNe,
          assessmentType: 'matching',
          score: chapter.matchingPairs.length,
          total: chapter.matchingPairs.length,
          starsEarned: 3,
        });
      }
    } else {
      setMatchWrongMsg('फेरि प्रयास गर्नुहोस् नानीबाबु! सही जोडा अर्कोमा छ।');
    }
  };

  const handleQuizAnswer = (optIdx: number) => {
    if (!chapter || selectedQuizOpt !== null) return;
    const q = chapter.quizQuestions[quizIdx];
    if (!q) return;
    setSelectedQuizOpt(optIdx);
    const correct = optIdx === q.correctIndex;
    const nextScore = correct ? quizCorrectCount + 1 : quizCorrectCount;
    setQuizCorrectCount(nextScore);

    void speakTextHybrid({
      text: correct
        ? q.explanationNe
        : `कुनै चिन्ता छैन, फेरि सिकौँ! ${q.explanationNe}`,
      language: 'ne',
      activeId: `quiz_fb_${q.id}`,
    });

    if (quizIdx === chapter.quizQuestions.length - 1) {
      setQuizFinished(true);
      const total = chapter.quizQuestions.length;
      const weakTopic = nextScore < total ? chapter.titleNe : undefined;
      void recordCdcAssessment({
        subjectId: chapter.subjectId,
        chapterId: chapter.id,
        chapterTitle: chapter.titleNe,
        assessmentType: 'quick_test',
        score: nextScore,
        total,
        starsEarned: Math.max(1, nextScore * 2),
        weakTopic,
      });
    }
  };

  if (!chapter) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center space-y-3">
        <p className="text-sm font-bold text-amber-900">
          यस विषयको पाठ उपलब्ध छैन। कृपया किताब पुस्तकालयबाट CDC PDF किताब खोल्नुहोस्।
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={() => setActiveView('library')}
            className="rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800"
          >
            किताब पुस्तकालय (Book Library)
          </button>
          <button
            type="button"
            onClick={() => setActiveView('dashboard')}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            मुख्य पेज (Home)
          </button>
        </div>
      </div>
    );
  }

  const dictationWords = ['कमल', 'घर', 'हिमाल', 'फूल', 'विद्यालय'];
  const currentDictationWord = dictationWords[dictationIdx % dictationWords.length];
  const currentShopItem = NEPAL_SHOP_ITEMS[shopItemIdx % NEPAL_SHOP_ITEMS.length];

  return (
    <div className="space-y-6">
      {activeGradeNumber > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50/90 px-4 py-3 text-blue-950">
          <div className="text-xs sm:text-sm font-semibold">
            {activeCdcSubject === 'math'
              ? `तपाईं हाल कक्षा ${toNepaliDigits(activeGradeNumber)} मा हुनुहुन्छ। तल कक्षा १ को आधारभूत गणित अभ्यास देखाइएको छ — कक्षा ${toNepaliDigits(activeGradeNumber)} को वास्तविक CDC गणित किताब PDF बाट पढ्नुहोस्।`
              : `तपाईं हाल कक्षा ${toNepaliDigits(activeGradeNumber)} मा हुनुहुन्छ। तल कक्षा १ को आधारभूत CDC पाठ देखाइएको छ — कक्षा ${toNepaliDigits(activeGradeNumber)} को किताब पुस्तकालयबाट खोल्नुहोस्।`}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {classMathPdfBook ? (
              <button
                type="button"
                onClick={() => openBookReader(classMathPdfBook.id, 1)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-blue-800"
              >
                <BookOpen className="h-3.5 w-3.5" />
                कक्षा {toNepaliDigits(activeGradeNumber)} गणित PDF खोल्नुहोस्
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveView('library')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-blue-800"
              >
                <BookOpen className="h-3.5 w-3.5" />
                कक्षा {toNepaliDigits(activeGradeNumber)} किताब पुस्तकालय खोल्नुहोस्
              </button>
            )}
            {activeCdcSubject === 'math' && (
              <button
                type="button"
                onClick={() => setActiveView('pdf-loader')}
                className="rounded-xl border border-blue-300 bg-white px-3 py-2 text-xs font-bold text-blue-800 hover:bg-blue-100"
              >
                नयाँ गणित PDF अपलोड
              </button>
            )}
          </div>
        </div>
      )}
      {/* Top Back & 4 Official Subject Switcher */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={() => setActiveView('dashboard')}
          className="inline-flex min-h-[40px] items-center gap-2 self-start rounded-xl border border-blue-200 bg-white px-4 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-900 dark:text-blue-300"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>मुख्य पेज (Child Home)</span>
        </button>

        <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-blue-100 bg-white p-1.5 dark:border-slate-800 dark:bg-slate-900">
          {NEPAL_CDC_SUBJECTS.map((sub) => (
            <button
              key={sub.id}
              type="button"
              onClick={() => openCdcSubject(sub.id)}
              className={`min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                activeCdcSubject === sub.id
                  ? 'bg-blue-700 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-sky-50 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {sub.nameNe}
            </button>
          ))}
        </div>
      </div>

      {/* Subject Hero Header */}
      <div className="overflow-hidden rounded-3xl border border-blue-100 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="p-5 sm:p-6 lg:col-span-8 flex flex-col justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                नेपाल CDC कक्षा {toNepaliDigits(cdcState.nepalSettings.gradeLevel)} · {subjectMeta.officialTextbook}
              </p>
              <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
                {subjectMeta.nameNe} ({subjectMeta.nameEn})
              </h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {preferredLanguage === 'ne' ? subjectMeta.shortDescNe : subjectMeta.shortDescEn} ·{' '}
                {subjectMeta.publisherNote}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-700 dark:text-slate-300">
              <span>
                पूरा पाठ:{' '}
                <strong className="font-mono-num text-emerald-700 dark:text-emerald-400">
                  {chapters.filter((c) => cdcState.completedChapterIds.includes(c.id)).length}/{chapters.length}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                My Stars: <strong className="font-mono-num">{cdcState.stars}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>दैनिक लक्ष्य: {subjectMeta.defaultDailyMinutes} मिनेट</span>
            </div>
          </div>

          <div className="h-44 lg:h-auto lg:col-span-4 bg-sky-100 dark:bg-slate-800">
            <img
              src={subjectMeta.coverImage}
              alt={subjectMeta.officialTextbook}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </div>

      <VoiceControlBar variant="inline" />

      {/* Main Two-Column Lesson Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Chapter Sidebar */}
        <aside className="lg:col-span-4 space-y-2.5">
          <h2 className="px-1 font-display text-sm font-bold text-slate-800 dark:text-slate-200">
            पाठ्यपुस्तक पाठहरू ({subjectMeta.officialTextbook})
          </h2>
          {chapters.map((ch) => {
            const active = ch.id === chapter.id;
            const done = cdcState.completedChapterIds.includes(ch.id);
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => {
                  setSelectedChapterId(ch.id);
                  setActiveTab('lesson');
                }}
                className={`w-full rounded-2xl border p-4 text-left transition-all ${
                  active
                    ? 'border-blue-600 bg-blue-700 text-white shadow-sm'
                    : 'border-blue-100 bg-white text-slate-800 hover:border-blue-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p
                      className={`text-[11px] font-semibold ${
                        active ? 'text-blue-100' : 'text-blue-700 dark:text-blue-400'
                      }`}
                    >
                      {ch.officialTextbookName} · {ch.pageRange}
                      {ch.skillTag && ch.skillTag !== 'Core' ? ` · ${ch.skillTag}` : ''}
                    </p>
                    <p className="mt-1 font-display text-sm font-bold leading-snug">
                      {ch.titleNe}
                    </p>
                    <p
                      className={`mt-0.5 text-xs ${
                        active ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {ch.titleEn}
                    </p>
                  </div>
                  {done && (
                    <CheckCircle2
                      className={`h-5 w-5 shrink-0 ${active ? 'text-emerald-300' : 'text-emerald-600'}`}
                    />
                  )}
                </div>
              </button>
            );
          })}

          <div className="rounded-2xl border border-blue-100 bg-white p-4 text-xs text-slate-600 space-y-2 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <p className="font-bold text-slate-900 dark:text-white">
              आधिकारिक पाठ्यपुस्तक PDF अपलोड गर्नुहुन्छ?
            </p>
            <p>
              अभिभावक वा विद्यालयले नयाँ आधिकारिक CDC PDF किताब यहाँबाट थप्न सक्नुहुन्छ।
            </p>
            <button
              type="button"
              onClick={() => setActiveView('pdf-loader')}
              className="inline-flex items-center gap-1.5 font-semibold text-blue-700 hover:underline dark:text-blue-400"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Upload Official Textbook PDF →</span>
            </button>
          </div>
        </aside>

        {/* Right Active Lesson Stage */}
        <div className="lg:col-span-8 space-y-5">
          {/* Segmented Lesson Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-100 bg-white p-2 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'lesson', label: '१. पाठ र आवाज (Lesson)', icon: BookOpen },
                  { id: 'activity', label: '२. गतिविधि र लेखाइ (Activity)', icon: PenTool },
                  { id: 'practice', label: '३. अभ्यास, गृहकार्य र परीक्षा (Quiz)', icon: ClipboardCheck },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'bg-blue-700 text-white'
                      : 'text-slate-700 hover:bg-sky-50 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <tab.icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                openAiTeacherWithContext({
                  chapterTitle: `${chapter.officialTextbookName} — ${chapter.titleNe} (${chapter.pageRange})`,
                  initialQuestion: `कक्षा १ को "${chapter.officialTextbookName}" (${chapter.pageRange}) बाट "${chapter.titleNe}" सरल नेपालीमा चित्र र उदाहरणसहित बुझाइदिनुहोस् र मलाई १ सजिलो प्रश्न सोध्नुहोस्।`,
                })
              }
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 whitespace-nowrap"
            >
              <MessageSquareText className="h-3.5 w-3.5" />
              <span>डिजिटल शिक्षकसँग सिक्नुहोस्</span>
            </button>
          </div>

          {/* TAB 1: LESSON & AUDIO */}
          {activeTab === 'lesson' && (
            <div className="rounded-3xl border border-blue-100 bg-white p-5 sm:p-6 space-y-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                    Official CDC Textbook Content · {chapter.officialTextbookName} · {chapter.pageRange}
                  </p>
                  <h2 className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white">
                    {chapter.titleNe}
                  </h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400">{chapter.titleEn}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSpeakLesson('ne')}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-800"
                  >
                    {voiceState.isSpeaking && voiceState.activeId === `cdc_lesson_${chapter.id}_ne` ? (
                      <Square className="h-3.5 w-3.5" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )}
                    <span>नेपालीमा सुन्नुहोस्</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSpeakLesson('en')}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-blue-200 bg-sky-50 px-3.5 py-2 text-xs font-bold text-blue-800 hover:bg-sky-100 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-300"
                  >
                    <Volume2 className="h-4 w-4" />
                    <span>Listen English</span>
                  </button>
                </div>
              </div>

              {/* Lesson Picture */}
              {chapter.imageUrl && (
                <figure className="overflow-hidden rounded-2xl border border-sky-100 bg-sky-50/50 dark:border-slate-800 dark:bg-slate-800/40">
                  <img
                    src={chapter.imageUrl}
                    alt={chapter.imageCaptionNe}
                    referrerPolicy="no-referrer"
                    className="mx-auto max-h-[380px] w-full object-contain bg-white"
                  />
                  <figcaption className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                    {chapter.imageCaptionNe}
                  </figcaption>
                </figure>
              )}

              {/* Learning Objectives */}
              <div className="rounded-2xl bg-sky-50/70 p-4 dark:bg-slate-800/60">
                <p className="text-xs font-bold text-blue-800 dark:text-blue-300">
                  सिकाइ उद्देश्य (Learning Objectives)
                </p>
                <ul className="mt-2 space-y-1 text-sm text-slate-700 dark:text-slate-200">
                  {chapter.learningObjectivesNe.map((obj, idx) => (
                    <li key={idx}>• {obj}</li>
                  ))}
                </ul>
              </div>

              {/* Official Lesson Text */}
              <div className="space-y-3">
                <p className="whitespace-pre-wrap text-base leading-relaxed text-slate-900 dark:text-slate-100">
                  {chapter.lessonTextNe}
                </p>
                {chapter.subjectId !== 'english' && (
                  <p className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
                    <strong>English Summary:</strong> {chapter.lessonTextEn}
                  </p>
                )}
              </div>

              {/* Simple Explanation */}
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/30">
                <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  सरल व्याख्या (Simple Explanation)
                </p>
                <p className="mt-1 text-sm text-slate-800 dark:text-slate-200">
                  {chapter.explanationNe}
                </p>
              </div>

              {/* Key Words Tap-to-Listen (Continuous Sequential Reading) */}
              <div>
                <p className="text-xs font-bold text-slate-600 dark:text-slate-400">
                  मुख्य शब्दहरू (थिच्दा त्यहाँबाट तलसम्म क्रमशः पढेर सुनाउँछ · Tap to Listen Sequentially)
                </p>
                <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {chapter.keyWords.map((kw, kwIdx) => {
                    const kwId = `kw_${chapter.id}_${kw.word}`;
                    const isKwActive =
                      (voiceState.isSpeaking || voiceState.isLoadingAudio) &&
                      voiceState.activeId === kwId;
                    return (
                      <button
                        key={kw.word}
                        type="button"
                        onClick={() =>
                          void speakSequenceHybrid({
                            items: chapter.keyWords.map((w) => ({
                              id: `kw_${chapter.id}_${w.word}`,
                              text: w.word,
                              language: chapter.subjectId === 'english' ? 'en' : 'ne',
                            })),
                            startIndex: kwIdx,
                            sequenceId: `kw_seq_${chapter.id}`,
                            pauseBetweenMs: 280,
                          })
                        }
                        className={`flex items-center justify-between gap-2 rounded-2xl border p-3 text-left transition-all ${
                          isKwActive
                            ? 'border-blue-600 bg-blue-600 text-white shadow-md ring-2 ring-blue-300'
                            : 'border-blue-100 bg-sky-50/40 hover:border-blue-400 dark:border-slate-700 dark:bg-slate-800/50'
                        }`}
                      >
                        <div>
                          <p
                            className={`font-display text-base font-bold ${
                              isKwActive ? 'text-white' : 'text-slate-900 dark:text-white'
                            }`}
                          >
                            {kw.word}
                          </p>
                          <p
                            className={`text-xs ${
                              isKwActive ? 'text-blue-100' : 'text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {kw.meaningNe} · {kw.meaningEn}
                          </p>
                        </div>
                        <Volume2
                          className={`h-4 w-4 shrink-0 ${
                            isKwActive ? 'text-white animate-pulse' : 'text-blue-700 dark:text-blue-400'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Footer Mark Complete & Next Tab */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => void markCdcChapterComplete(chapter.id, chapter.subjectId, 5)}
                  className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
                    isCompleted
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-emerald-600 text-white hover:bg-emerald-700'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{isCompleted ? 'पाठ पूरा भयो ✓ (+1 ⭐ दोहोर्‍याउन)' : 'पाठ पूरा भयो भनी सेभ गर्नुहोस् (+5 ⭐)'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('activity')}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>अर्को: रमाइलो गतिविधि र लेखाइ →</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: INTERACTIVE ACTIVITY & TOUCHSCREEN WRITING */}
          {activeTab === 'activity' && (
            <div className="rounded-3xl border border-blue-100 bg-white p-5 sm:p-6 space-y-6 dark:border-slate-800 dark:bg-slate-900">
              <div>
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  Interactive Practice Activity · {chapter.officialTextbookName}
                </p>
                <h2 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white">
                  रमाइलो गतिविधि (Interactive Learning Lab)
                </h2>
              </div>

              {/* 1. Nepali Varnamala Interactive Sound Grid (Continuous Sequential Reading) */}
              {chapter.interactiveLab === 'nepali_varnamala' && (() => {
                const list = varnamalaMode === 'swar' ? NEPALI_SWAR_VARNA : NEPALI_VYANJAN_VARNA;
                const varnaSeqId = `ne_varna_seq_${varnamalaMode}`;
                const isVarnaPlaying =
                  (voiceState.isSpeaking || voiceState.isLoadingAudio) &&
                  voiceState.sequenceId === varnaSeqId;
                const startVarnaSequence = (startIdx: number) => {
                  void speakSequenceHybrid({
                    items: list.map((it) => ({
                      id: `ne_char_${it.char}`,
                      text: `${it.char} बाट ${it.word}`,
                      language: 'ne' as const,
                    })),
                    startIndex: startIdx,
                    sequenceId: varnaSeqId,
                    pauseBetweenMs: 280,
                  });
                };

                return (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            stopSpeaking();
                            setVarnamalaMode('swar');
                          }}
                          className={`rounded-xl px-4 py-2 text-xs font-bold ${
                            varnamalaMode === 'swar'
                              ? 'bg-rose-600 text-white'
                              : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          स्वरवर्ण (अ–अः)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            stopSpeaking();
                            setVarnamalaMode('vyanjan');
                          }}
                          className={`rounded-xl px-4 py-2 text-xs font-bold ${
                            varnamalaMode === 'vyanjan'
                              ? 'bg-rose-600 text-white'
                              : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          व्यञ्जनवर्ण (क–ज्ञ)
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => (isVarnaPlaying ? stopSpeaking() : startVarnaSequence(0))}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white ${
                          isVarnaPlaying ? 'bg-slate-900 hover:bg-slate-800' : 'bg-rose-600 hover:bg-rose-700'
                        }`}
                      >
                        {isVarnaPlaying ? <Square className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                        <span>{isVarnaPlaying ? 'रोक्नुहोस् (Stop)' : 'सबै क्रमशः सुन्नुहोस्'}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-6">
                      {list.map((item, idx) => {
                        const cid = `ne_char_${item.char}`;
                        const active =
                          (voiceState.isSpeaking || voiceState.isLoadingAudio) &&
                          voiceState.activeId === cid;
                        return (
                          <button
                            key={item.char}
                            type="button"
                            onClick={() => startVarnaSequence(idx)}
                            className={`rounded-2xl border p-3 text-center transition-all ${
                              active
                                ? 'border-rose-600 bg-rose-600 text-white shadow-md ring-2 ring-rose-300 scale-[1.03]'
                                : 'border-rose-100 bg-rose-50/40 hover:-translate-y-0.5 hover:border-rose-400 dark:border-slate-700 dark:bg-slate-800'
                            }`}
                          >
                            <span className="block text-2xl">{item.emoji}</span>
                            <span
                              className={`mt-1 block font-display text-2xl font-bold ${
                                active ? 'text-white' : 'text-rose-700 dark:text-rose-300'
                              }`}
                            >
                              {item.char}
                            </span>
                            <span
                              className={`block text-xs font-bold ${
                                active ? 'text-white' : 'text-slate-800 dark:text-slate-100'
                              }`}
                            >
                              {item.word}
                            </span>
                            <span
                              className={`block text-[10px] ${
                                active ? 'text-rose-100' : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {item.meaningEn}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* 2. Official Page 29 Activity: ऊ वर्णमा गोलो (O) घेरा लगाउनुहोस् */}
              {chapter.interactiveLab === 'nepali_circle_uu' && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 space-y-4 dark:border-slate-700 dark:bg-slate-800/50">
                  <div>
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                      सुन्नुहोस् र &ldquo;ऊ&rdquo; वर्णमा गोलो (O) घेरा लगाउनुहोस् (मेरो नेपाली पेज २९)
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      जुन शब्दमा दीर्घ <strong>ऊ</strong> छ, त्यसमा थिच्नुहोस्!
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {PAGE29_CIRCLE_WORDS.map((item) => {
                      const picked = selectedUuWords.includes(item.word);
                      return (
                        <button
                          key={item.word}
                          type="button"
                          onClick={() => {
                            void speakTextHybrid({
                              text: item.word,
                              language: 'ne',
                              activeId: `uu_${item.word}`,
                            });
                            if (!picked) {
                              const next = [...selectedUuWords, item.word];
                              setSelectedUuWords(next);
                              if (item.hasUu) {
                                showToast(`स्याबास! "${item.word}" मा ऊ वर्ण छ! ⭕`);
                              } else {
                                showToast(`"${item.word}" मा सानो "उ" छ, "ऊ" होइन। अर्को हेरौँ!`);
                              }
                            }
                          }}
                          className={`rounded-2xl border-2 p-4 text-center font-display text-xl font-bold transition-all ${
                            picked && item.hasUu
                              ? 'border-emerald-600 bg-emerald-50 text-emerald-800 ring-4 ring-emerald-200'
                              : picked && !item.hasUu
                                ? 'border-rose-400 bg-rose-50 text-rose-700'
                                : 'border-slate-200 bg-white text-slate-900 hover:border-blue-400 dark:border-slate-700 dark:bg-slate-900 dark:text-white'
                          }`}
                        >
                          {picked && item.hasUu ? `⭕ ${item.word}` : item.word}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 3. Nepali Matra Builder */}
              {chapter.interactiveLab === 'nepali_matra' && (
                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-bold text-slate-600 dark:text-slate-400">
                      अक्षर छान्नुहोस् (Choose Consonant):
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {['क', 'ख', 'ग', 'च', 'त', 'न', 'प', 'फ', 'म', 'र', 'ल', 'स'].map((ch) => (
                        <button
                          key={ch}
                          type="button"
                          onClick={() => setMatraBaseChar(ch)}
                          className={`h-11 w-11 rounded-xl border text-lg font-bold ${
                            matraBaseChar === ch
                              ? 'border-blue-700 bg-blue-700 text-white'
                              : 'border-slate-200 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white'
                          }`}
                        >
                          {ch}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                    {NEPALI_MATRA_LIST.map((m, idx) => {
                      const combined = `${matraBaseChar}${m.symbol}`;
                      const mid = `matra_${combined}`;
                      const active =
                        (voiceState.isSpeaking || voiceState.isLoadingAudio) &&
                        voiceState.activeId === mid;
                      return (
                        <button
                          key={m.name}
                          type="button"
                          onClick={() =>
                            void speakSequenceHybrid({
                              items: NEPALI_MATRA_LIST.map((item) => {
                                const c = `${matraBaseChar}${item.symbol}`;
                                return {
                                  id: `matra_${c}`,
                                  text: `${c}। उदाहरण: ${item.word}`,
                                  language: 'ne' as const,
                                };
                              }),
                              startIndex: idx,
                              sequenceId: `matra_seq_${matraBaseChar}`,
                              pauseBetweenMs: 280,
                            })
                          }
                          className={`rounded-2xl border p-3 text-center transition-all ${
                            active
                              ? 'border-blue-600 bg-blue-600 text-white shadow-md ring-2 ring-blue-300'
                              : 'border-blue-100 bg-sky-50/60 hover:border-blue-500 dark:border-slate-700 dark:bg-slate-800'
                          }`}
                        >
                          <p
                            className={`font-display text-2xl font-bold ${
                              active ? 'text-white' : 'text-blue-700 dark:text-blue-300'
                            }`}
                          >
                            {combined}
                          </p>
                          <p
                            className={`mt-0.5 text-[11px] font-semibold ${
                              active ? 'text-blue-100' : 'text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {m.name}
                          </p>
                          <p className={`text-[10px] ${active ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'}`}>
                            {m.word}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 4. Nepali Dictation (सुनेर लेख्ने अभ्यास) */}
              {chapter.interactiveLab === 'nepali_dictation' && (
                <div className="rounded-2xl border border-blue-200 bg-sky-50/50 p-4 space-y-3 dark:border-slate-700 dark:bg-slate-800/50">
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    सुनेर लेख्ने अभ्यास (Listen &amp; Write Nepali Dictation)
                  </h3>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        void speakTextHybrid({
                          text: currentDictationWord,
                          language: 'ne',
                          activeId: `dict_${currentDictationWord}`,
                        })
                      }
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white"
                    >
                      <Volume2 className="h-4 w-4" />
                      <span>शब्द सुन्नुहोस् (Word {dictationIdx + 1}/5)</span>
                    </button>
                    <input
                      type="text"
                      value={dictationInput}
                      onChange={(e) => setDictationInput(e.target.value)}
                      placeholder="सुनेको शब्द यहाँ लेख्नुहोस्..."
                      className="min-h-[40px] flex-1 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (dictationInput.trim() === currentDictationWord) {
                          setDictationFeedback(`स्याबास! "${currentDictationWord}" एकदम शुद्ध लेख्नुभयो! ⭐`);
                          setDictationInput('');
                          setDictationIdx((i) => (i + 1) % dictationWords.length);
                        } else {
                          setDictationFeedback(`अलि नजिक पुग्नुभयो! सही शब्द: "${currentDictationWord}" — फेरि प्रयास गर्नुहोस्।`);
                        }
                      }}
                      className="min-h-[40px] rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white"
                    >
                      जाँच्नुहोस्
                    </button>
                  </div>
                  {dictationFeedback && (
                    <p className="text-xs font-semibold text-blue-800 dark:text-blue-300">
                      {dictationFeedback}
                    </p>
                  )}
                </div>
              )}

              {/* 5. English A-Z Picture Board + Phonics (Continuous Sequential Reading) */}
              {(chapter.interactiveLab === 'english_alphabet_board' ||
                chapter.interactiveLab === 'english_phonics') && (() => {
                const azSeqId = 'en_az_seq';
                const isAzPlaying =
                  (voiceState.isSpeaking || voiceState.isLoadingAudio) &&
                  voiceState.sequenceId === azSeqId;
                const startAzSequence = (startIdx: number) => {
                  void speakSequenceHybrid({
                    items: ENGLISH_GRADE1_ALPHABET.map((it) => ({
                      id: `en_az_${it.upper}`,
                      text: `${it.upper} for ${it.word}`,
                      language: 'en' as const,
                    })),
                    startIndex: startIdx,
                    sequenceId: azSeqId,
                    pauseBetweenMs: 260,
                  });
                };

                return (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        Tap any letter to listen continuously (A → B → C → ... → Z)
                      </p>
                      <button
                        type="button"
                        onClick={() => (isAzPlaying ? stopSpeaking() : startAzSequence(0))}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white ${
                          isAzPlaying ? 'bg-rose-600 hover:bg-rose-700' : 'bg-blue-700 hover:bg-blue-800'
                        }`}
                      >
                        {isAzPlaying ? <Square className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                        <span>{isAzPlaying ? 'Stop A–Z' : 'Play All A → Z'}</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-6">
                      {ENGLISH_GRADE1_ALPHABET.map((item, idx) => {
                        const aid = `en_az_${item.upper}`;
                        const active =
                          (voiceState.isSpeaking || voiceState.isLoadingAudio) &&
                          voiceState.activeId === aid;
                        return (
                          <button
                            key={item.upper}
                            type="button"
                            onClick={() => startAzSequence(idx)}
                            className={`rounded-2xl border p-3 text-center transition-all ${
                              active
                                ? 'border-blue-600 bg-blue-600 text-white shadow-md ring-2 ring-blue-300 scale-[1.03]'
                                : 'border-sky-100 bg-sky-50/50 hover:-translate-y-0.5 hover:border-blue-500 dark:border-slate-700 dark:bg-slate-800'
                            }`}
                          >
                            <span className="block text-2xl">{item.emoji}</span>
                            <span
                              className={`mt-1 block font-display text-xl font-bold ${
                                active ? 'text-white' : 'text-blue-700 dark:text-blue-300'
                              }`}
                            >
                              {item.upper} {item.lower}
                            </span>
                            <span
                              className={`block text-xs font-bold ${
                                active ? 'text-white' : 'text-slate-900 dark:text-white'
                              }`}
                            >
                              {item.word}
                            </span>
                            <span
                              className={`block text-[11px] ${
                                active ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {item.meaningNe} · {item.phonetic}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* 6. English Speaking & Classroom Instructions (Continuous Sequential Reading) */}
              {chapter.interactiveLab === 'english_speaking_mic' && (() => {
                const phrases = [
                  { en: 'Good morning, Teacher!', ne: 'शुभ प्रभात गुरुआमा!' },
                  { en: 'My name is Aarav. I read in Grade 1.', ne: 'मेरो नाम आरव हो। म कक्षा १ मा पढ्छु।' },
                  { en: 'May I drink water, please?', ne: 'के म पानी पिउन सक्छु?' },
                  { en: 'Thank you very much!', ne: 'धेरै धेरै धन्यवाद!' },
                ];
                return (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {phrases.map((phrase, idx) => {
                      const pid = `en_sp_${phrase.en}`;
                      const active =
                        (voiceState.isSpeaking || voiceState.isLoadingAudio) &&
                        voiceState.activeId === pid;
                      return (
                        <button
                          key={phrase.en}
                          type="button"
                          onClick={() =>
                            void speakSequenceHybrid({
                              items: phrases.map((p) => ({
                                id: `en_sp_${p.en}`,
                                text: p.en,
                                language: 'en' as const,
                              })),
                              startIndex: idx,
                              sequenceId: 'en_speaking_seq',
                              pauseBetweenMs: 320,
                            })
                          }
                          className={`flex items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-all ${
                            active
                              ? 'border-blue-600 bg-blue-600 text-white shadow-md ring-2 ring-blue-300'
                              : 'border-sky-200 bg-sky-50/50 hover:border-blue-500 dark:border-slate-700 dark:bg-slate-800'
                          }`}
                        >
                          <div>
                            <p
                              className={`font-display text-base font-bold ${
                                active ? 'text-white' : 'text-slate-900 dark:text-white'
                              }`}
                            >
                              {phrase.en}
                            </p>
                            <p
                              className={`mt-0.5 text-xs ${
                                active ? 'text-blue-100' : 'text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              {phrase.ne}
                            </p>
                          </div>
                          <Volume2
                            className={`h-5 w-5 shrink-0 ${
                              active ? 'text-white animate-pulse' : 'text-blue-700 dark:text-blue-400'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                );
              })()}

              {/* 7. Math Visual Addition & Subtraction Lab */}
              {chapter.interactiveLab === 'math_counting_ops' && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-5 space-y-4 dark:border-slate-700 dark:bg-slate-800/50">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                      स्याउ गनेर जोड (+) र घटाउ (−) प्रयोगशाला (Visual Math Lab)
                    </h3>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setMathOp('+')}
                        className={`rounded-xl px-3.5 py-1.5 text-xs font-bold ${
                          mathOp === '+' ? 'bg-amber-600 text-white' : 'bg-white text-slate-700 dark:bg-slate-900 dark:text-slate-200'
                        }`}
                      >
                        जोड (+) Addition
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMathOp('-');
                          if (mathB > mathA) setMathB(mathA);
                        }}
                        className={`rounded-xl px-3.5 py-1.5 text-xs font-bold ${
                          mathOp === '-' ? 'bg-amber-600 text-white' : 'bg-white text-slate-700 dark:bg-slate-900 dark:text-slate-200'
                        }`}
                      >
                        घटाउ (−) Subtraction
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-center">
                    <div className="rounded-2xl bg-white p-4 border border-amber-100 dark:border-slate-700 dark:bg-slate-900">
                      <p className="text-xs font-semibold text-slate-500">पहिलो समूह ({toNepaliDigits(mathA)})</p>
                      <p className="mt-2 text-2xl tracking-wider min-h-[44px]">
                        {'🍎'.repeat(mathA)}
                      </p>
                      <div className="mt-2 flex justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const next = Math.max(1, mathA - 1);
                            setMathA(next);
                            if (mathOp === '-' && mathB > next) setMathB(next);
                          }}
                          className="h-9 w-9 rounded-lg bg-slate-100 font-bold dark:bg-slate-800"
                        >
                          −
                        </button>
                        <button
                          type="button"
                          onClick={() => setMathA((v) => Math.min(10, v + 1))}
                          className="h-9 w-9 rounded-lg bg-blue-700 font-bold text-white"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <div className="rounded-2xl bg-white p-4 border border-amber-100 dark:border-slate-700 dark:bg-slate-900">
                      <p className="text-xs font-semibold text-slate-500">
                        {mathOp === '+' ? `थप्ने (${toNepaliDigits(mathB)})` : `झिक्ने (${toNepaliDigits(mathB)})`}
                      </p>
                      <p className="mt-2 text-2xl tracking-wider min-h-[44px]">
                        {mathOp === '+' ? '🍏'.repeat(mathB) : '❌'.repeat(mathB)}
                      </p>
                      <div className="mt-2 flex justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => setMathB((v) => Math.max(0, v - 1))}
                          className="h-9 w-9 rounded-lg bg-slate-100 font-bold dark:bg-slate-800"
                        >
                          −
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setMathB((v) => Math.min(mathOp === '-' ? mathA : 10, v + 1))
                          }
                          className="h-9 w-9 rounded-lg bg-blue-700 font-bold text-white"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <div className="rounded-2xl bg-emerald-50 p-4 border border-emerald-200 dark:border-emerald-900/60 dark:bg-emerald-950/30">
                      <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                        उत्तर (Answer)
                      </p>
                      <p className="mt-1 font-display text-3xl font-bold text-emerald-800 dark:text-emerald-200 font-mono-num">
                        {mathA} {mathOp} {mathB} = {mathOp === '+' ? mathA + mathB : mathA - mathB}
                      </p>
                      <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
                        नेपाली: {toNepaliDigits(mathA)} {mathOp} {toNepaliDigits(mathB)} ={' '}
                        {toNepaliDigits(mathOp === '+' ? mathA + mathB : mathA - mathB)}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          const ans = mathOp === '+' ? mathA + mathB : mathA - mathB;
                          void speakTextHybrid({
                            text: `${mathA} ${mathOp === '+' ? 'जोड' : 'घटाउ'} ${mathB} बराबर ${ans} हुन्छ।`,
                            language: 'ne',
                            activeId: 'math_lab_speak',
                          });
                        }}
                        className="mt-2 inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 text-xs font-bold text-white"
                      >
                        <Volume2 className="h-3.5 w-3.5" /> सुन्नुहोस्
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* 8. Math Number Comparison */}
              {chapter.interactiveLab === 'math_compare' && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-5 space-y-4 dark:border-slate-700 dark:bg-slate-800/50">
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    ठूलो (&gt;), सानो (&lt;), वा बराबर (=) छान्नुहोस्
                  </h3>
                  <div className="flex flex-wrap items-center justify-center gap-4">
                    <div className="rounded-2xl bg-white px-6 py-4 text-center border border-amber-100 dark:border-slate-700 dark:bg-slate-900">
                      <p className="font-display text-3xl font-bold font-mono-num text-blue-700 dark:text-blue-300">
                        {comparePair.a} ({toNepaliDigits(comparePair.a)})
                      </p>
                      <p className="mt-1 text-lg">{'⭐'.repeat(comparePair.a)}</p>
                    </div>

                    <div className="flex items-center gap-2">
                      {(['>', '<', '='] as const).map((sym) => (
                        <button
                          key={sym}
                          type="button"
                          onClick={() => {
                            const right =
                              (sym === '>' && comparePair.a > comparePair.b) ||
                              (sym === '<' && comparePair.a < comparePair.b) ||
                              (sym === '=' && comparePair.a === comparePair.b);
                            if (right) {
                              setCompareResult(`स्याबास! ${comparePair.a} ${sym} ${comparePair.b} एकदम सही छ ⭐`);
                              setComparePair({
                                a: Math.floor(Math.random() * 9) + 1,
                                b: Math.floor(Math.random() * 9) + 1,
                              });
                            } else {
                              setCompareResult('फेरि तारा गनेर हेर्नुहोस्! ठूलो सङ्ख्यातिर खुला मुख हुन्छ।');
                            }
                          }}
                          className="h-12 w-12 rounded-xl bg-blue-700 text-xl font-bold text-white hover:bg-blue-800"
                        >
                          {sym}
                        </button>
                      ))}
                    </div>

                    <div className="rounded-2xl bg-white px-6 py-4 text-center border border-amber-100 dark:border-slate-700 dark:bg-slate-900">
                      <p className="font-display text-3xl font-bold font-mono-num text-blue-700 dark:text-blue-300">
                        {comparePair.b} ({toNepaliDigits(comparePair.b)})
                      </p>
                      <p className="mt-1 text-lg">{'⭐'.repeat(comparePair.b)}</p>
                    </div>
                  </div>
                  {compareResult && (
                    <p className="text-center text-sm font-bold text-emerald-700 dark:text-emerald-400">
                      {compareResult}
                    </p>
                  )}
                </div>
              )}

              {/* 9. Math Shapes & Interactive Clock */}
              {chapter.interactiveLab === 'math_shapes_patterns' && (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4 space-y-3 dark:border-slate-700 dark:bg-slate-800/50">
                    <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Shapes className="h-4 w-4 text-amber-600" />
                      आकार चिन्नुहोस् (Tap Shapes)
                    </h3>
                    {(() => {
                      const shapes = [
                        { name: 'गोलाकार (Circle)', ex: 'सिक्का / रोटी', svg: <circle cx="32" cy="32" r="24" fill="#EF4444" /> },
                        { name: 'त्रिभुज (Triangle)', ex: 'नेपालको झण्डा', svg: <polygon points="32,8 56,54 8,54" fill="#2563EB" /> },
                        { name: 'वर्ग (Square)', ex: 'चेस कोठा', svg: <rect x="10" y="10" width="44" height="44" fill="#EAB308" /> },
                        { name: 'आयत (Rectangle)', ex: 'किताब / ढोका', svg: <rect x="6" y="16" width="52" height="32" fill="#10B981" /> },
                      ];
                      return (
                        <div className="grid grid-cols-2 gap-2.5">
                          {shapes.map((sh, idx) => {
                            const sid = `sh_${sh.name}`;
                            const active =
                              (voiceState.isSpeaking || voiceState.isLoadingAudio) &&
                              voiceState.activeId === sid;
                            return (
                              <button
                                key={sh.name}
                                type="button"
                                onClick={() =>
                                  void speakSequenceHybrid({
                                    items: shapes.map((item) => ({
                                      id: `sh_${item.name}`,
                                      text: `${item.name}। उदाहरण: ${item.ex}`,
                                      language: 'ne' as const,
                                    })),
                                    startIndex: idx,
                                    sequenceId: 'math_shapes_seq',
                                    pauseBetweenMs: 300,
                                  })
                                }
                                className={`rounded-xl p-3 text-center border transition-all ${
                                  active
                                    ? 'border-blue-600 bg-blue-50 ring-2 ring-blue-300 dark:bg-blue-950/40'
                                    : 'bg-white border-slate-200 hover:border-blue-500 dark:border-slate-700 dark:bg-slate-900'
                                }`}
                              >
                                <svg viewBox="0 0 64 64" className="mx-auto h-14 w-14">
                                  {sh.svg}
                                </svg>
                                <p className="mt-1 text-xs font-bold text-slate-900 dark:text-white">{sh.name}</p>
                                <p className="text-[11px] text-slate-500">{sh.ex}</p>
                              </button>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>

                  <div className="rounded-2xl border border-sky-200 bg-sky-50/40 p-4 space-y-3 text-center dark:border-slate-700 dark:bg-slate-800/50">
                    <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white flex items-center justify-center gap-1.5">
                      <Clock className="h-4 w-4 text-blue-700" />
                      घडी पढ्ने अभ्यास (Interactive Clock)
                    </h3>
                    <svg viewBox="0 0 120 120" className="mx-auto h-36 w-36">
                      <circle cx="60" cy="60" r="54" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="4" />
                      {[12, 3, 6, 9].map((num, idx) => {
                        const pos = [
                          { x: 60, y: 20 },
                          { x: 100, y: 64 },
                          { x: 60, y: 106 },
                          { x: 20, y: 64 },
                        ][idx];
                        return (
                          <text key={num} x={pos.x} y={pos.y} textAnchor="middle" fontSize="11" fontWeight="bold" fill="#0F172A">
                            {num}
                          </text>
                        );
                      })}
                      {/* Minute hand fixed at 12 */}
                      <line x1="60" y1="60" x2="60" y2="24" stroke="#64748B" strokeWidth="3" strokeLinecap="round" />
                      {/* Hour hand */}
                      <line
                        x1="60"
                        y1="60"
                        x2={60 + 26 * Math.sin((clockHour * 30 * Math.PI) / 180)}
                        y2={60 - 26 * Math.cos((clockHour * 30 * Math.PI) / 180)}
                        stroke="#DC2626"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                      />
                      <circle cx="60" cy="60" r="4" fill="#1D4ED8" />
                    </svg>
                    <p className="font-display text-lg font-bold text-blue-800 dark:text-blue-300 font-mono-num">
                      {clockHour}:00 ({toNepaliDigits(clockHour)} बज्यो)
                    </p>
                    <div className="flex flex-wrap justify-center gap-1.5">
                      {[7, 8, 9, 10, 12, 4].map((hr) => (
                        <button
                          key={hr}
                          type="button"
                          onClick={() => {
                            setClockHour(hr);
                            void speakTextHybrid({
                              text: `अहिले ${hr} बज्यो। It is ${hr} o'clock.`,
                              language: 'ne',
                              activeId: `clk_${hr}`,
                            });
                          }}
                          className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                            clockHour === hr ? 'bg-blue-700 text-white' : 'bg-white text-slate-700 border border-slate-200 dark:bg-slate-900 dark:text-slate-200'
                          }`}
                        >
                          {hr}:00
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* 10. Nepali Rupees (रू / NPR) Shop */}
              {chapter.interactiveLab === 'math_nepal_money' && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5 space-y-4 dark:border-slate-700 dark:bg-slate-800/50">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <Coins className="h-4 w-4 text-emerald-700" />
                      नेपाली रूपैयाँ (रू / NPR) पसल अभ्यास
                    </h3>
                    <button
                      type="button"
                      onClick={() => setPaidRupees(0)}
                      className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 border border-slate-200 dark:bg-slate-900 dark:text-slate-200"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Reset
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {NEPAL_SHOP_ITEMS.map((item, idx) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setShopItemIdx(idx);
                          setPaidRupees(0);
                        }}
                        className={`rounded-xl border px-3.5 py-2 text-xs font-bold ${
                          shopItemIdx === idx
                            ? 'border-emerald-700 bg-emerald-700 text-white'
                            : 'border-slate-200 bg-white text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                        }`}
                      >
                        {item.emoji} {item.nameNe} — {formatNpr(item.price, 'ne')}
                      </button>
                    ))}
                  </div>

                  <div className="rounded-2xl bg-white p-4 border border-emerald-100 flex flex-wrap items-center justify-between gap-3 dark:border-slate-700 dark:bg-slate-900">
                    <div>
                      <p className="text-xs text-slate-500">किन्ने सामान (Target Price)</p>
                      <p className="font-display text-lg font-bold text-slate-900 dark:text-white">
                        {currentShopItem.emoji} {currentShopItem.nameNe}:{' '}
                        <span className="text-emerald-700 dark:text-emerald-400">
                          {formatNpr(currentShopItem.price, 'ne')} ({formatNpr(currentShopItem.price, 'en')})
                        </span>
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-500">तपाईंले दिएको पैसा</p>
                      <p
                        className={`font-display text-2xl font-bold font-mono-num ${
                          paidRupees === currentShopItem.price
                            ? 'text-emerald-600'
                            : paidRupees > currentShopItem.price
                              ? 'text-rose-600'
                              : 'text-blue-700 dark:text-blue-300'
                        }`}
                      >
                        {formatNpr(paidRupees, 'ne')}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {NEPAL_MONEY_DENOMS.map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => {
                          const next = paidRupees + val;
                          setPaidRupees(next);
                          if (next === currentShopItem.price) {
                            showToast(`स्याबास! ठीक ${formatNpr(val, 'ne')} पुग्यो — सामान किनियो! ⭐`);
                            void recordCdcAssessment({
                              subjectId: 'math',
                              chapterId: chapter.id,
                              chapterTitle: chapter.titleNe,
                              assessmentType: 'practical',
                              score: 1,
                              total: 1,
                              starsEarned: 2,
                            });
                          }
                        }}
                        className="min-h-[44px] rounded-xl border-2 border-amber-300 bg-amber-100/80 px-4 py-2 font-display text-sm font-bold text-amber-950 hover:bg-amber-200"
                      >
                        + {formatNpr(val, 'ne')}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 11. Hamro Serofero Visual Explorer (Continuous Sequential Reading) */}
              {chapter.interactiveLab === 'serofero_explorer' && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {SEROFERO_EXPLORER_CARDS.map((card, idx) => {
                    const cid = `hs_card_${card.titleNe}`;
                    const active =
                      (voiceState.isSpeaking || voiceState.isLoadingAudio) &&
                      voiceState.activeId === cid;
                    return (
                      <button
                        key={card.titleNe}
                        type="button"
                        onClick={() =>
                          void speakSequenceHybrid({
                            items: SEROFERO_EXPLORER_CARDS.map((c) => ({
                              id: `hs_card_${c.titleNe}`,
                              text: `${c.titleNe}। ${c.descNe}`,
                              language: 'ne' as const,
                            })),
                            startIndex: idx,
                            sequenceId: 'hs_explorer_seq',
                            pauseBetweenMs: 320,
                          })
                        }
                        className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition-all ${
                          active
                            ? 'border-emerald-600 bg-emerald-600 text-white shadow-md ring-2 ring-emerald-300'
                            : 'border-emerald-100 bg-emerald-50/40 hover:border-emerald-500 dark:border-slate-700 dark:bg-slate-800'
                        }`}
                      >
                        <span className="text-3xl">{card.emoji}</span>
                        <div className="min-w-0 flex-1">
                          <p
                            className={`font-display text-sm font-bold ${
                              active ? 'text-white' : 'text-slate-900 dark:text-white'
                            }`}
                          >
                            {card.titleNe}
                          </p>
                          <p
                            className={`mt-0.5 text-xs ${
                              active ? 'text-emerald-50' : 'text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {card.descNe}
                          </p>
                        </div>
                        <Volume2
                          className={`h-4 w-4 shrink-0 ${
                            active ? 'text-white animate-pulse' : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Interactive Touchscreen Writing Canvas (shown whenever chapter has tracing characters) */}
              {chapter.tracingChars && chapter.tracingChars.length > 0 && (
                <WritingCanvas
                  subjectId={chapter.subjectId}
                  characters={chapter.tracingChars}
                  language={chapter.subjectId === 'english' ? 'en' : 'ne'}
                  onSavePractice={(char) =>
                    recordWritingPractice({
                      subjectId: chapter.subjectId,
                      character: char,
                      label: chapter.titleNe,
                    })
                  }
                />
              )}
            </div>
          )}

          {/* TAB 3: MIXED PRACTICE, ORAL, MATCHING, HOMEWORK & QUIZ */}
          {activeTab === 'practice' && (
            <div className="space-y-5">
              {/* 1. Matching Activity */}
              <div className="rounded-3xl border border-blue-100 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
                <div>
                  <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                    Activity 1 · जोडा मिलाउनुहोस् (Matching Practice)
                  </p>
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    बायाँ र दायाँको सही जोडा मिलाउनुहोस् ({matchedLefts.length}/{chapter.matchingPairs.length})
                  </h3>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-2">
                    {chapter.matchingPairs.map((pair) => {
                      const done = matchedLefts.includes(pair.left);
                      const selected = selectedLeftMatch === pair.left;
                      return (
                        <button
                          key={pair.left}
                          type="button"
                          disabled={done}
                          onClick={() => {
                            setSelectedLeftMatch(pair.left);
                            setMatchWrongMsg(null);
                          }}
                          className={`w-full min-h-[44px] rounded-xl border px-3.5 py-2 text-left text-sm font-semibold transition-colors ${
                            done
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 line-through dark:bg-emerald-950/40 dark:text-emerald-300'
                              : selected
                                ? 'border-blue-700 bg-blue-700 text-white'
                                : 'border-slate-200 bg-sky-50/40 text-slate-900 hover:border-blue-400 dark:border-slate-700 dark:bg-slate-800 dark:text-white'
                          }`}
                        >
                          {pair.left}
                        </button>
                      );
                    })}
                  </div>

                  <div className="space-y-2">
                    {shuffledRightMatches.map((rightText) => {
                      const owner = chapter.matchingPairs.find((p) => p.right === rightText);
                      const done = owner ? matchedLefts.includes(owner.left) : false;
                      return (
                        <button
                          key={rightText}
                          type="button"
                          disabled={done || !selectedLeftMatch}
                          onClick={() => handleMatchRightClick(rightText)}
                          className={`w-full min-h-[44px] rounded-xl border px-3.5 py-2 text-left text-sm font-semibold transition-colors ${
                            done
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                              : 'border-slate-200 bg-white text-slate-800 hover:border-emerald-500 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {done ? `✓ ${rightText}` : rightText}
                        </button>
                      );
                    })}
                  </div>
                </div>
                {matchWrongMsg && (
                  <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                    {matchWrongMsg}
                  </p>
                )}
              </div>

              {/* 2. Oral Speaking Practice */}
              <div className="rounded-3xl border border-blue-100 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                  Activity 2 · मौखिक अभ्यास (Oral Speaking Practice)
                </p>
                <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  {chapter.oralPrompt.promptNe}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void speakTextHybrid({
                        text: chapter.oralPrompt.targetSpeech,
                        language: chapter.oralPrompt.lang,
                        activeId: `oral_ex_${chapter.id}`,
                      })
                    }
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-blue-200 bg-sky-50 px-3.5 py-2 text-xs font-bold text-blue-800 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-300"
                  >
                    <Volume2 className="h-4 w-4" />
                    <span>नमुना सुन्नुहोस्</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleToggleOralMic()}
                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white ${
                      listeningOral ? 'bg-rose-600' : 'bg-blue-700 hover:bg-blue-800'
                    }`}
                  >
                    {listeningOral ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                    <span>{listeningOral ? 'सुन्दैछ... रोक्नुहोस्' : 'माइक थिचेर बोल्नुहोस्'}</span>
                  </button>
                </div>
                {oralTranscript && (
                  <p className="rounded-xl bg-sky-50 px-3 py-2 text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    तपाईंले बोल्नुभएको: <strong>&ldquo;{oralTranscript}&rdquo;</strong>
                  </p>
                )}
                {oralFeedback && (
                  <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    {oralFeedback}
                  </p>
                )}
              </div>

              {/* 3. One-Question-at-a-Time Quiz with Hints Before Answer */}
              <div className="rounded-3xl border border-blue-100 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                      Activity 3 · पाठ परीक्षा (Quick Chapter Test — 1 Question at a Time)
                    </p>
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                      प्रश्न {quizIdx + 1} / {chapter.quizQuestions.length}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowHint((h) => !h)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300"
                  >
                    <Lightbulb className="h-3.5 w-3.5" />
                    <span>सङ्केत (Hint)</span>
                  </button>
                </div>

                {chapter.quizQuestions[quizIdx] && (
                  <div className="space-y-3">
                    <p className="font-display text-base font-bold text-slate-900 dark:text-white">
                      {chapter.quizQuestions[quizIdx].questionNe}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {chapter.quizQuestions[quizIdx].questionEn}
                    </p>

                    {showHint && (
                      <div className="rounded-xl bg-amber-50 p-3 text-xs font-medium text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                        <HelpCircle className="mr-1 inline h-3.5 w-3.5" />
                        सङ्केत: {chapter.quizQuestions[quizIdx].hintNe} ({chapter.quizQuestions[quizIdx].hintEn})
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {chapter.quizQuestions[quizIdx].options.map((opt, idx) => {
                        const isSelected = selectedQuizOpt === idx;
                        const isRight = idx === chapter.quizQuestions[quizIdx].correctIndex;
                        const revealed = selectedQuizOpt !== null;
                        return (
                          <button
                            key={opt}
                            type="button"
                            disabled={revealed}
                            onClick={() => handleQuizAnswer(idx)}
                            className={`min-h-[46px] rounded-xl border px-4 py-2.5 text-left text-sm font-semibold transition-colors ${
                              revealed && isRight
                                ? 'border-emerald-600 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200'
                                : revealed && isSelected && !isRight
                                  ? 'border-amber-500 bg-amber-50 text-amber-900'
                                  : 'border-slate-200 bg-sky-50/40 text-slate-900 hover:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>

                    {selectedQuizOpt !== null && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-50 p-3.5 text-xs font-semibold text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                        <span>{chapter.quizQuestions[quizIdx].explanationNe}</span>
                        {!quizFinished ? (
                          <button
                            type="button"
                            onClick={() => {
                              setQuizIdx((i) => i + 1);
                              setSelectedQuizOpt(null);
                              setShowHint(false);
                            }}
                            className="rounded-lg bg-blue-700 px-3 py-1.5 text-white"
                          >
                            अर्को प्रश्न →
                          </button>
                        ) : (
                          <span className="font-mono-num">
                            स्कोर: {quizCorrectCount}/{chapter.quizQuestions.length} ⭐
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* 4. Practical Task, Homework & Revision */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-3xl border border-blue-100 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    व्यावहारिक काम र गृहकार्य (Practical &amp; Homework)
                  </p>
                  <label className="flex items-start gap-2.5 text-sm text-slate-800 dark:text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={practicalDone}
                      onChange={(e) => {
                        setPracticalDone(e.target.checked);
                        if (e.target.checked) {
                          void recordCdcAssessment({
                            subjectId: chapter.subjectId,
                            chapterId: chapter.id,
                            chapterTitle: chapter.titleNe,
                            assessmentType: 'practical',
                            score: 1,
                            total: 1,
                            starsEarned: 2,
                          });
                          showToast('व्यावहारिक काम पूरा भयो (+2 ⭐)');
                        }
                      }}
                      className="mt-1 h-4 w-4 rounded"
                    />
                    <span>
                      <strong>व्यावहारिक काम:</strong> {chapter.practicalTaskNe}
                    </span>
                  </label>
                  <label className="flex items-start gap-2.5 text-sm text-slate-800 dark:text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={homeworkDone}
                      onChange={(e) => {
                        setHomeworkDone(e.target.checked);
                        if (e.target.checked) {
                          showToast('गृहकार्य पूरा भएको चिह्न लगाइयो ⭐');
                        }
                      }}
                      className="mt-1 h-4 w-4 rounded"
                    />
                    <span>
                      <strong>गृहकार्य:</strong> {chapter.homeworkNe}
                    </span>
                  </label>
                </div>

                <div className="rounded-3xl border border-blue-100 bg-white p-5 space-y-2 dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-xs font-bold text-blue-700 dark:text-blue-400">
                    दोहोर्‍याइ बुँदाहरू (Revision Summary)
                  </p>
                  <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                    {chapter.revisionPointsNe.map((pt, idx) => (
                      <li key={idx}>• {pt}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
