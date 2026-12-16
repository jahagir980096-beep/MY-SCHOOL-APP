import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Languages,
  Lightbulb,
  RotateCcw,
  Search,
  Sparkles,
  Square,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import {
  ENGLISH_NEPALI_GRAMMAR_TOPICS,
  GRAMMAR_QUIZ_QUESTIONS,
  NEPALI_GRAMMAR_TOPICS,
  type GrammarLevel,
  type GrammarTopic,
  type GrammarTrack,
} from '../lib/grammarData';
import {
  getVoiceState,
  speakTextHybrid,
  stopSpeaking,
  subscribeVoiceState,
  type VoicePlaybackState,
} from '../lib/voiceAndAi';

type GrammarTab = 'nepali' | 'english-nepali' | 'quiz';

export const GrammarStudioView: React.FC = () => {
  const { preferredLanguage } = useSchool();
  const isNe = preferredLanguage === 'ne';

  const [activeTab, setActiveTab] = useState<GrammarTab>('nepali');
  const [levelFilter, setLevelFilter] = useState<'all' | GrammarLevel>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTopicId, setSelectedTopicId] = useState<string>(NEPALI_GRAMMAR_TOPICS[0].id);

  // Quiz state
  const [quizTrackFilter, setQuizTrackFilter] = useState<'all' | GrammarTrack>('all');
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});

  // Voice playback state
  const [voiceState, setVoiceState] = useState<VoicePlaybackState>(() => getVoiceState());
  useEffect(() => subscribeVoiceState(setVoiceState), []);
  useEffect(() => () => stopSpeaking(), []);

  const rawTopics = useMemo<GrammarTopic[]>(() => {
    if (activeTab === 'nepali') return NEPALI_GRAMMAR_TOPICS;
    if (activeTab === 'english-nepali') return ENGLISH_NEPALI_GRAMMAR_TOPICS;
    return [];
  }, [activeTab]);

  const filteredTopics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rawTopics.filter((topic) => {
      if (levelFilter !== 'all' && topic.level !== levelFilter) return false;
      if (!q) return true;
      return (
        topic.titleNe.toLowerCase().includes(q) ||
        topic.titleEn.toLowerCase().includes(q) ||
        topic.summaryNe.toLowerCase().includes(q) ||
        topic.summaryEn.toLowerCase().includes(q) ||
        topic.rules.some(
          (r) =>
            r.headingNe.toLowerCase().includes(q) ||
            r.headingEn.toLowerCase().includes(q) ||
            r.detailNe.toLowerCase().includes(q) ||
            r.detailEn.toLowerCase().includes(q)
        )
      );
    });
  }, [rawTopics, levelFilter, searchQuery]);

  // Keep selectedTopicId valid when tab/filter changes
  useEffect(() => {
    if (activeTab === 'quiz') return;
    if (filteredTopics.length === 0) return;
    if (!filteredTopics.some((t) => t.id === selectedTopicId)) {
      setSelectedTopicId(filteredTopics[0].id);
    }
  }, [activeTab, filteredTopics, selectedTopicId]);

  const selectedTopic = useMemo(
    () => filteredTopics.find((t) => t.id === selectedTopicId) || filteredTopics[0] || null,
    [filteredTopics, selectedTopicId]
  );

  const selectedIndex = selectedTopic
    ? filteredTopics.findIndex((t) => t.id === selectedTopic.id)
    : -1;

  const filteredQuiz = useMemo(() => {
    return GRAMMAR_QUIZ_QUESTIONS.filter((q) => {
      if (quizTrackFilter !== 'all' && q.track !== quizTrackFilter) return false;
      if (levelFilter !== 'all' && q.level !== levelFilter) return false;
      return true;
    });
  }, [quizTrackFilter, levelFilter]);

  const quizStats = useMemo(() => {
    let answered = 0;
    let correct = 0;
    for (const q of filteredQuiz) {
      if (quizAnswers[q.id] !== undefined) {
        answered += 1;
        if (quizAnswers[q.id] === q.correctIndex) correct += 1;
      }
    }
    return { answered, correct, total: filteredQuiz.length };
  }, [filteredQuiz, quizAnswers]);

  const handleSpeak = (text: string, lang: 'ne' | 'en', activeId: string) => {
    const isThisActive =
      voiceState.activeId === activeId && (voiceState.isSpeaking || voiceState.isLoadingAudio);
    if (isThisActive) {
      stopSpeaking();
      return;
    }
    void speakTextHybrid({ text, language: lang, activeId });
  };

  return (
    <div className="space-y-5 w-full min-w-0">
      {/* Header Banner */}
      <section className="rounded-3xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50 via-sky-50 to-white p-5 sm:p-6 shadow-xs dark:border-indigo-900/50 dark:from-indigo-950/40 dark:via-slate-900 dark:to-slate-900">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-700 text-white shadow-xs">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                  {isNe
                    ? 'नेपाली व्याकरण र English–नेपाली ग्रामर'
                    : 'Nepali Grammar & English–Nepali Grammar'}
                </h1>
                <span className="rounded-lg bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                  {isNe ? '१००% Offline · कक्षा १–१०' : '100% Offline · Class 1–10'}
                </span>
              </div>
              <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                {isNe
                  ? 'नेपाली व्याकरण (वर्ण, नाम, सर्वनाम, विशेषण, क्रिया, काल, कारक, समास) र अङ्ग्रेजी–नेपाली ग्रामर (Parts of Speech, Articles, १२ वटै Tense, Voice) उदाहरण, आवाज र क्विजसहित।'
                  : 'Complete Nepali Vyakaran & Bilingual English–Nepali Grammar (Parts of Speech, Articles, All 12 Tenses, Prepositions, Voice & Narration) with audio read-aloud and quiz.'}
              </p>
            </div>
          </div>

          {/* Track Switcher Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-white/90 p-1.5 border border-indigo-100 dark:bg-slate-800/80 dark:border-slate-700 shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveTab('nepali');
                setSearchQuery('');
              }}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
                activeTab === 'nepali'
                  ? 'bg-indigo-700 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-indigo-50 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Languages className="h-3.5 w-3.5" />
              <span>{isNe ? 'नेपाली व्याकरण (१०)' : 'Nepali Grammar (10)'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('english-nepali');
                setSearchQuery('');
              }}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
                activeTab === 'english-nepali'
                  ? 'bg-blue-700 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-blue-50 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>{isNe ? 'English–नेपाली (१०)' : 'English–Nepali (10)'}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('quiz')}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
                activeTab === 'quiz'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-amber-50 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Trophy className="h-3.5 w-3.5" />
              <span>{isNe ? 'अभ्यास क्विज (२०)' : 'Practice Quiz (20)'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'basic', 'intermediate'] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setLevelFilter(lvl)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
                levelFilter === lvl
                  ? 'bg-slate-900 text-white dark:bg-blue-600'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {lvl === 'all'
                ? isNe
                  ? 'सबै कक्षा (१–१०)'
                  : 'All Classes (1–10)'
                : lvl === 'basic'
                  ? isNe
                    ? 'कक्षा १–५ (आधारभूत)'
                    : 'Class 1–5 (Basic)'
                  : isNe
                    ? 'कक्षा ६–१० (माध्यमिक)'
                    : 'Class 6–10 (Secondary)'}
            </button>
          ))}
        </div>

        {activeTab !== 'quiz' ? (
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isNe ? 'व्याकरण पाठ खोज्नुहोस् (जस्तै: काल, Tense)...' : 'Search grammar topic (e.g. Tense, Noun)...'}
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'nepali', 'english-nepali'] as const).map((trk) => (
              <button
                key={trk}
                type="button"
                onClick={() => setQuizTrackFilter(trk)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
                  quizTrackFilter === trk
                    ? 'bg-amber-600 text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                {trk === 'all'
                  ? isNe
                    ? 'सबै प्रश्न'
                    : 'All Quiz'
                  : trk === 'nepali'
                    ? isNe
                      ? 'नेपाली व्याकरण'
                      : 'Nepali Grammar'
                    : isNe
                      ? 'English–नेपाली'
                      : 'English–Nepali'}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ================================================================= */}
      {/* LESSONS VIEW (NEPALI GRAMMAR OR ENGLISH-NEPALI GRAMMAR)           */}
      {/* ================================================================= */}
      {activeTab !== 'quiz' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Topic Selector List */}
          <div className="lg:col-span-4 space-y-2">
            <p className="px-1 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {activeTab === 'nepali'
                ? isNe
                  ? `नेपाली व्याकरण पाठहरू (${filteredTopics.length})`
                  : `Nepali Grammar Lessons (${filteredTopics.length})`
                : isNe
                  ? `English–नेपाली ग्रामर पाठहरू (${filteredTopics.length})`
                  : `English–Nepali Lessons (${filteredTopics.length})`}
            </p>

            {filteredTopics.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
                {isNe ? 'खोजिएको पाठ भेटिएन। अर्को शब्द खोज्नुहोस्।' : 'No matching grammar topic found.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
                {filteredTopics.map((topic) => {
                  const active = selectedTopic?.id === topic.id;
                  return (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => {
                        stopSpeaking();
                        setSelectedTopicId(topic.id);
                      }}
                      className={`w-full rounded-2xl border p-3.5 text-left transition-all ${
                        active
                          ? 'border-indigo-600 bg-indigo-50/80 shadow-xs dark:border-indigo-500 dark:bg-indigo-950/50'
                          : 'border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-display text-sm font-bold text-slate-900 dark:text-white leading-snug">
                          {isNe ? topic.titleNe : topic.titleEn}
                        </p>
                        <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {isNe ? topic.classRangeNe : topic.classRangeEn}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                        {isNe ? topic.titleEn : topic.titleNe}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Selected Lesson Detail Reader */}
          <div className="lg:col-span-8 min-w-0">
            {selectedTopic && (
              <article className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-5 dark:border-slate-800 dark:bg-slate-900">
                {/* Lesson Title & Listen Button */}
                <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-start sm:justify-between dark:border-slate-800">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
                        {isNe ? selectedTopic.classRangeNe : selectedTopic.classRangeEn}
                      </span>
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        {selectedTopic.track === 'nepali'
                          ? isNe
                            ? 'नेपाली व्याकरण'
                            : 'Nepali Grammar'
                          : isNe
                            ? 'English–नेपाली ग्रामर'
                            : 'English–Nepali Grammar'}
                      </span>
                    </div>
                    <h2 className="mt-2 font-display text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                      {isNe ? selectedTopic.titleNe : selectedTopic.titleEn}
                    </h2>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {isNe ? selectedTopic.titleEn : selectedTopic.titleNe}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      handleSpeak(
                        isNe
                          ? `${selectedTopic.titleNe}। ${selectedTopic.summaryNe}`
                          : `${selectedTopic.titleEn}. ${selectedTopic.summaryEn}`,
                        isNe ? 'ne' : 'en',
                        `grammar_summary_${selectedTopic.id}`
                      )
                    }
                    className={`inline-flex min-h-[40px] shrink-0 items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                      voiceState.activeId === `grammar_summary_${selectedTopic.id}` &&
                      (voiceState.isSpeaking || voiceState.isLoadingAudio)
                        ? 'bg-rose-600 text-white'
                        : 'bg-indigo-700 text-white hover:bg-indigo-800'
                    }`}
                  >
                    {voiceState.activeId === `grammar_summary_${selectedTopic.id}` &&
                    (voiceState.isSpeaking || voiceState.isLoadingAudio) ? (
                      <>
                        <Square className="h-3.5 w-3.5" />
                        <span>{isNe ? 'रोक्नुहोस्' : 'Stop'}</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-4 w-4" />
                        <span>{isNe ? 'पाठ सुन्नुहोस्' : 'Listen Lesson'}</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Bilingual Summary */}
                <div className="rounded-2xl bg-sky-50/70 p-4 border border-sky-100 space-y-1.5 dark:border-slate-800 dark:bg-slate-800/60">
                  <p className="text-sm font-medium leading-relaxed text-slate-800 dark:text-slate-100">
                    {isNe ? selectedTopic.summaryNe : selectedTopic.summaryEn}
                  </p>
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {isNe ? selectedTopic.summaryEn : selectedTopic.summaryNe}
                  </p>
                </div>

                {/* Rules & Formulas */}
                <div className="space-y-3">
                  <h3 className="flex items-center gap-2 font-display text-base font-extrabold text-slate-900 dark:text-white">
                    <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                    <span>{isNe ? 'मुख्य नियम र सूत्रहरू (Key Rules & Formulas)' : 'Key Rules & Formulas'}</span>
                  </h3>
                  <div className="grid grid-cols-1 gap-3">
                    {selectedTopic.rules.map((rule, idx) => (
                      <div
                        key={idx}
                        className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/40"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                            {isNe ? rule.headingNe : rule.headingEn}
                          </h4>
                          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            {isNe ? rule.headingEn : rule.headingNe}
                          </span>
                        </div>
                        {rule.formula && (
                          <div className="mt-2 rounded-xl bg-indigo-50 px-3 py-2 font-mono text-xs font-bold text-indigo-900 border border-indigo-200/70 dark:bg-indigo-950/50 dark:text-indigo-200 dark:border-indigo-900">
                            {rule.formula}
                          </div>
                        )}
                        <p className="mt-2 text-xs sm:text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                          {isNe ? rule.detailNe : rule.detailEn}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                          {isNe ? rule.detailEn : rule.detailNe}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Bilingual Examples with Voice Read-Aloud */}
                <div className="space-y-3">
                  <h3 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
                    {isNe ? 'उदाहरणहरू (Examples — सुन्नुहोस् र अभ्यास गर्नुहोस्)' : 'Examples (Tap to Listen)'}
                  </h3>
                  <div className="space-y-2.5">
                    {selectedTopic.examples.map((ex, i) => {
                      const voiceId = `grammar_ex_${selectedTopic.id}_${i}`;
                      const isPlaying =
                        voiceState.activeId === voiceId &&
                        (voiceState.isSpeaking || voiceState.isLoadingAudio);
                      return (
                        <div
                          key={i}
                          className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-950/40"
                        >
                          <div className="min-w-0 space-y-1">
                            <p className="text-sm font-bold text-slate-900 dark:text-white break-words">
                              {ex.primary}
                            </p>
                            <p className="text-xs sm:text-sm font-medium text-blue-700 dark:text-blue-300 break-words">
                              {ex.secondary}
                            </p>
                            {(ex.noteNe || ex.noteEn) && (
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                {isNe ? ex.noteNe || ex.noteEn : ex.noteEn || ex.noteNe}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleSpeak(ex.primary, ex.speakLang, voiceId)}
                            title={isNe ? 'उच्चारण सुन्नुहोस्' : 'Listen pronunciation'}
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                              isPlaying
                                ? 'border-rose-500 bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-300'
                                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                            }`}
                          >
                            {isPlaying ? <Square className="h-3.5 w-3.5" /> : <Volume2 className="h-4 w-4" />}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Smart Study Tip */}
                <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 dark:border-amber-900/50 dark:bg-amber-950/30">
                  <Lightbulb className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
                  <div className="space-y-0.5">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                      {isNe ? 'सजिलो सम्झने तरिका (Smart Tip)' : 'Smart Memory Tip'}
                    </p>
                    <p className="text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200">
                      {isNe ? selectedTopic.tipNe : selectedTopic.tipEn}
                    </p>
                  </div>
                </div>

                {/* Previous / Next Lesson Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    disabled={selectedIndex <= 0}
                    onClick={() => {
                      if (selectedIndex > 0) {
                        stopSpeaking();
                        setSelectedTopicId(filteredTopics[selectedIndex - 1].id);
                      }
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>{isNe ? 'अघिल्लो पाठ' : 'Previous Lesson'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('quiz')}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-amber-100 px-3.5 py-2 text-xs font-bold text-amber-900 hover:bg-amber-200 dark:bg-amber-950/60 dark:text-amber-200"
                  >
                    <Trophy className="h-4 w-4" />
                    <span>{isNe ? 'अभ्यास क्विज खेल्नुहोस्' : 'Take Practice Quiz'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={selectedIndex < 0 || selectedIndex >= filteredTopics.length - 1}
                    onClick={() => {
                      if (selectedIndex >= 0 && selectedIndex < filteredTopics.length - 1) {
                        stopSpeaking();
                        setSelectedTopicId(filteredTopics[selectedIndex + 1].id);
                      }
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-indigo-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-800 disabled:opacity-40"
                  >
                    <span>{isNe ? 'अर्को पाठ' : 'Next Lesson'}</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </article>
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* INTERACTIVE GRAMMAR PRACTICE QUIZ                                 */}
      {/* ================================================================= */}
      {activeTab === 'quiz' && (
        <div className="space-y-4">
          {/* Scoreboard Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900/50 dark:bg-amber-950/30">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-white">
                <Trophy className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                  {isNe
                    ? `तपाईंको स्कोर: ${quizStats.correct} / ${quizStats.total} सही`
                    : `Your Score: ${quizStats.correct} / ${quizStats.total} Correct`}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {isNe
                    ? `${quizStats.answered} प्रश्नको उत्तर दिइयो`
                    : `${quizStats.answered} of ${quizStats.total} questions answered`}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setQuizAnswers({})}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3.5 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100 dark:border-amber-800 dark:bg-slate-900 dark:text-amber-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{isNe ? 'फेरि अभ्यास गर्नुहोस्' : 'Reset Quiz'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredQuiz.map((q, idx) => {
              const picked = quizAnswers[q.id];
              const hasAnswered = picked !== undefined;
              const isCorrect = picked === q.correctIndex;

              return (
                <div
                  key={q.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-3 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      #{idx + 1} ·{' '}
                      {q.track === 'nepali'
                        ? isNe
                          ? 'नेपाली व्याकरण'
                          : 'Nepali Grammar'
                        : 'English–नेपाली'}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500">
                      {q.level === 'basic'
                        ? isNe
                          ? 'कक्षा १–५'
                          : 'Class 1–5'
                        : isNe
                          ? 'कक्षा ६–१०'
                          : 'Class 6–10'}
                    </span>
                  </div>

                  <p className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug">
                    {isNe ? q.questionNe : q.questionEn}
                  </p>

                  <div className="grid grid-cols-1 gap-2">
                    {q.options.map((opt, optIdx) => {
                      let btnStyle =
                        'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-blue-400 hover:bg-blue-50/50 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200';
                      if (hasAnswered) {
                        if (optIdx === q.correctIndex) {
                          btnStyle =
                            'border-emerald-500 bg-emerald-50 text-emerald-900 font-bold dark:border-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-200';
                        } else if (optIdx === picked) {
                          btnStyle =
                            'border-rose-500 bg-rose-50 text-rose-900 font-bold dark:border-rose-600 dark:bg-rose-950/50 dark:text-rose-200';
                        } else {
                          btnStyle =
                            'border-slate-200 bg-white opacity-60 text-slate-500 dark:border-slate-800 dark:bg-slate-900';
                        }
                      }
                      return (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() =>
                            setQuizAnswers((prev) => ({
                              ...prev,
                              [q.id]: optIdx,
                            }))
                          }
                          className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs sm:text-sm transition-colors ${btnStyle}`}
                        >
                          <span>{opt}</span>
                          {hasAnswered && optIdx === q.correctIndex && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          )}
                          {hasAnswered && optIdx === picked && optIdx !== q.correctIndex && (
                            <XCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {hasAnswered && (
                    <div
                      className={`rounded-xl p-3 text-xs leading-relaxed ${
                        isCorrect
                          ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200'
                          : 'bg-rose-50 text-rose-900 dark:bg-rose-950/40 dark:text-rose-200'
                      }`}
                    >
                      <span className="font-bold">
                        {isCorrect
                          ? isNe
                            ? 'स्याबास! सही उत्तर: '
                            : 'Great job! '
                          : isNe
                            ? 'सही व्याख्या: '
                            : 'Explanation: '}
                      </span>
                      {isNe ? q.explanationNe : q.explanationEn}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
