import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookMarked,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Globe,
  GraduationCap,
  HardDrive,
  Info,
  Languages,
  Lightbulb,
  Loader2,
  Mic,
  MicOff,
  Send,
  Square,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import { normalizeClassLabelForUi } from '../lib/classroomLogic';
import {
  getCdcChaptersForSubject,
  NEPAL_CDC_GRADE1_CHAPTERS,
  NEPAL_CDC_SUBJECTS,
  type CdcChapter,
} from '../lib/nepalCdcGrade1Data';
import { APP_IMAGES } from '../lib/subjectIcons';
import {
  askHybridQuestion,
  getVoiceState,
  speakTextHybrid,
  startHybridVoiceListening,
  stopHybridVoiceListening,
  subscribeVoiceState,
  type VoiceMicSession,
  type VoicePlaybackState,
} from '../lib/voiceAndAi';
import type { CdcSubjectId, StudyLanguage, TextChunk } from '../types';

const QUICK_ACTIONS: Array<{ id: string; label: string; prompt: string; lang?: StudyLanguage }> = [
  {
    id: 'explain_ne',
    label: 'सरल नेपालीमा बुझाउनुहोस्',
    prompt: 'यो पाठ सरल नेपाली भाषामा रमाइलो उदाहरण दिएर बुझाइदिनुहोस्।',
    lang: 'ne',
  },
  {
    id: 'pronunciation',
    label: 'English Pronunciation सिकाउनुहोस्',
    prompt: 'Teach me the simple English pronunciation of the key words in this lesson with easy Nepali sound guide.',
    lang: 'en',
  },
  {
    id: 'math_steps',
    label: 'गणित स्टेप-बाई-स्टेप',
    prompt: 'यो गणितको कुरा स्याउ वा पेन्सिलको उदाहरण दिएर स्टेप-बाई-स्टेप सरल तरिकाले सिकाउनुहोस्।',
    lang: 'ne',
  },
  {
    id: 'hint_quiz',
    label: 'सङ्केत (Hint) दिएर १ प्रश्न सोध्नुहोस्',
    prompt: 'यो पाठबाट मलाई एउटा मात्र सजिलो प्रश्न सोध्नुहोस् र पहिले सानो सङ्केत (Hint) दिनुहोस्। उत्तर अहिले नबताउनुहोस्।',
    lang: 'ne',
  },
  {
    id: 'picture_explain',
    label: 'चित्रबाट बुझाउनुहोस्',
    prompt: 'यो पाठलाई चित्र र हाम्रो वरपरका वास्तविक वस्तुहरूसँग जोडेर बुझाइदिनुहोस्।',
    lang: 'ne',
  },
  {
    id: 'repeat_revision',
    label: 'कठिन पाठ दोहोर्‍याउनुहोस् (Revision)',
    prompt: 'यो पाठ मलाई अलि गाह्रो लाग्यो। कृपया अझै सजिलो बनाएर दोहोर्‍याएर सिकाउनुहोस् र के अभ्यास गर्ने सुझाव दिनुहोस्।',
    lang: 'ne',
  },
];

function buildChunksFromCdcChapter(ch: CdcChapter): TextChunk[] {
  const firstPageMatch = ch.pageRange.match(/\d+/);
  const pageNumber = firstPageMatch ? Number(firstPageMatch[0]) : 1;
  const keywordsSummary = ch.keyWords
    .map((kw) => `${kw.word}: ${kw.meaningNe} (${kw.meaningEn})`)
    .join('; ');

  return [
    {
      id: `cdc_chunk_${ch.id}_1`,
      ownerId: 'cdc',
      bookId: `cdc_${ch.subjectId}`,
      bookTitle: `${ch.officialTextbookName} (Nepal CDC Grade 1)`,
      subjectId: ch.subjectId,
      chapterId: ch.id,
      chapterTitle: `पाठ ${ch.chapterNumber}: ${ch.titleNe} (${ch.titleEn})`,
      pageNumber,
      chunkIndex: 0,
      text: [
        `आधिकारिक पाठ्यपुस्तक: ${ch.officialTextbookName}, पेज ${ch.pageRange}.`,
        `पाठ: ${ch.titleNe} (${ch.titleEn}).`,
        `सिकाइ उद्देश्य: ${ch.learningObjectivesNe.join(' ')}`,
        `पाठको मुख्य सामग्री: ${ch.lessonTextNe}`,
        `English Reference: ${ch.lessonTextEn}`,
      ].join('\n'),
      keywords: ch.keyWords.map((k) => k.word.toLowerCase()),
      sourceType: 'manual_text',
      createdAt: Date.now(),
    },
    {
      id: `cdc_chunk_${ch.id}_2`,
      ownerId: 'cdc',
      bookId: `cdc_${ch.subjectId}`,
      bookTitle: `${ch.officialTextbookName} (Nepal CDC Grade 1)`,
      subjectId: ch.subjectId,
      chapterId: ch.id,
      chapterTitle: `पाठ ${ch.chapterNumber}: ${ch.titleNe} (${ch.titleEn})`,
      pageNumber,
      chunkIndex: 1,
      text: [
        `सरल व्याख्या: ${ch.explanationNe}`,
        `Explanation: ${ch.explanationEn}`,
        `मुख्य शब्दहरू: ${keywordsSummary}`,
        `पुनरावलोकन बुँदा: ${ch.revisionPointsNe.join(' ')}`,
      ].join('\n'),
      keywords: ch.keyWords.map((k) => k.word.toLowerCase()),
      sourceType: 'manual_text',
      createdAt: Date.now(),
    },
  ];
}

export const AiTeacherView: React.FC = () => {
  const {
    user,
    effectiveRole,
    books,
    chaptersByBook,
    aiConversations,
    activeStudent,
    activeCdcSubject,
    activeCdcChapterId,
    cdcState,
    aiTeacherPrefill,
    clearAiTeacherPrefill,
    loadChunksForBooks,
    saveAiConversation,
    deleteAiConversation,
    openBookReader,
    openQaHubForBook,
    logStudySession,
    preferredLanguage,
    setPreferredLanguage,
    onlineAiStatus,
    showToast,
  } = useSchool();

  const [scopeType, setScopeType] = useState<'cdc' | 'uploaded'>('cdc');
  const [selectedCdcSubject, setSelectedCdcSubject] = useState<CdcSubjectId>(activeCdcSubject);
  const [selectedCdcChapterId, setSelectedCdcChapterId] = useState<string>(
    activeCdcChapterId || getCdcChaptersForSubject(activeCdcSubject)[0]?.id || NEPAL_CDC_GRADE1_CHAPTERS[0].id
  );
  const [selectedBookId, setSelectedBookId] = useState<string>('all');
  const [selectedChapterId, setSelectedChapterId] = useState<string>('all');
  const [language, setLanguage] = useState<StudyLanguage>(preferredLanguage);
  const [mode, setMode] = useState<string>('explain_ne');
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [chunkCache, setChunkCache] = useState<Record<string, TextChunk[]>>({});

  // Voice Speaking & Auto-Speak state
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [voiceState, setVoiceState] = useState<VoicePlaybackState>(() => getVoiceState());

  // Voice Listening (Mic) state
  const [listening, setListening] = useState(false);
  const [micStatus, setMicStatus] = useState<string | null>(null);
  const micRef = useRef<VoiceMicSession | null>(null);

  useEffect(() => {
    setLanguage(preferredLanguage);
  }, [preferredLanguage]);

  useEffect(() => {
    return subscribeVoiceState(setVoiceState);
  }, []);

  useEffect(() => {
    return () => {
      micRef.current?.stop();
    };
  }, []);

  useEffect(() => {
    if (aiTeacherPrefill) {
      if (aiTeacherPrefill.bookId && books.some((b) => b.id === aiTeacherPrefill.bookId)) {
        setScopeType('uploaded');
        setSelectedBookId(aiTeacherPrefill.bookId);
      } else if (aiTeacherPrefill.chapterTitle) {
        const matchedCdc = NEPAL_CDC_GRADE1_CHAPTERS.find(
          (ch) =>
            aiTeacherPrefill.chapterTitle?.includes(ch.titleNe) ||
            aiTeacherPrefill.chapterTitle?.includes(ch.titleEn)
        );
        if (matchedCdc) {
          setScopeType('cdc');
          setSelectedCdcSubject(matchedCdc.subjectId);
          setSelectedCdcChapterId(matchedCdc.id);
        }
      }
      if (aiTeacherPrefill.initialQuestion) setQuestion(aiTeacherPrefill.initialQuestion);
      clearAiTeacherPrefill();
    }
  }, [aiTeacherPrefill, clearAiTeacherPrefill, books]);

  const cdcChaptersForSelected = useMemo(
    () => getCdcChaptersForSubject(selectedCdcSubject),
    [selectedCdcSubject]
  );

  const selectedCdcChapter = useMemo(
    () =>
      cdcChaptersForSelected.find((ch) => ch.id === selectedCdcChapterId) ||
      cdcChaptersForSelected[0] ||
      NEPAL_CDC_GRADE1_CHAPTERS[0],
    [cdcChaptersForSelected, selectedCdcChapterId]
  );

  const indexedBooks = useMemo(() => books.filter((b) => b.indexStatus === 'indexed'), [books]);
  const selectedBook = books.find((b) => b.id === selectedBookId) || null;
  const chapters = selectedBook ? chaptersByBook[selectedBook.id] || [] : [];
  const selectedChapter = chapters.find((c) => c.id === selectedChapterId) || null;

  const ensureChunksLoaded = async (targetBookIds: string[]): Promise<TextChunk[]> => {
    const missing = targetBookIds.filter((id) => !chunkCache[id]);
    const updatedCache = { ...chunkCache };
    if (missing.length > 0) {
      const fetched = await loadChunksForBooks(missing);
      for (const bid of missing) {
        updatedCache[bid] = fetched.filter((c) => c.bookId === bid);
      }
      setChunkCache(updatedCache);
    }
    return targetBookIds.flatMap((id) => updatedCache[id] || []);
  };

  const handleToggleMic = async () => {
    if (listening) {
      if (micRef.current) {
        micRef.current.stop();
      } else {
        stopHybridVoiceListening();
        setListening(false);
        setMicStatus(null);
      }
      return;
    }
    setError(null);
    setListening(true);
    const session = await startHybridVoiceListening({
      language,
      onStatus: (msg) => setMicStatus(msg),
      onInterim: (live) => setQuestion(live),
      onTranscript: (finalText) => {
        setQuestion(finalText);
        setMicStatus(null);
        const autoLang: StudyLanguage = /[\u0900-\u097F]/.test(finalText) ? 'ne' : language;
        void handleAsk(finalText, 'answer', autoLang);
      },
      onError: (msg) => {
        setError(msg);
        setMicStatus(null);
      },
      onEnd: () => {
        setListening(false);
        micRef.current = null;
      },
    });
    micRef.current = session;
  };

  const handleAsk = async (
    customQuestion?: string,
    customMode?: string,
    customLang?: StudyLanguage
  ) => {
    const qText = (customQuestion ?? question).trim();
    if (!qText || !user || loading) return;

    const activeLang = customLang ?? language;
    const activeMode = customMode ?? mode;

    setLoading(true);
    setError(null);

    try {
      let pool: TextChunk[] = [];
      let activeBookIdForQuery: string | undefined;
      let activeBookTitleForQuery: string | undefined;
      let activeChapterIdForQuery: string | undefined;
      let activeChapterTitleForSave = '';
      let activeSubjectIdForSave = 'general';

      if (scopeType === 'cdc' && selectedCdcChapter) {
        pool = buildChunksFromCdcChapter(selectedCdcChapter);
        activeBookIdForQuery = `cdc_${selectedCdcChapter.subjectId}`;
        activeBookTitleForQuery = `${selectedCdcChapter.officialTextbookName} (Nepal CDC)`;
        activeChapterIdForQuery = selectedCdcChapter.id;
        activeChapterTitleForSave = `पाठ ${selectedCdcChapter.chapterNumber}: ${selectedCdcChapter.titleNe} (पेज ${selectedCdcChapter.pageRange})`;
        activeSubjectIdForSave = selectedCdcChapter.subjectId;
      } else {
        const targetBookIds =
          selectedBookId === 'all' ? indexedBooks.map((b) => b.id) : [selectedBookId];
        pool = await ensureChunksLoaded(targetBookIds);
        activeBookIdForQuery = selectedBookId === 'all' ? undefined : selectedBookId;
        activeBookTitleForQuery = selectedBook?.title;
        activeChapterIdForQuery = selectedChapter?.id;
        activeChapterTitleForSave = selectedChapter?.title || '';
        activeSubjectIdForSave = selectedBook?.subjectId || 'general';
      }

      const response = await askHybridQuestion({
        question: qText,
        mode: activeMode,
        language: activeLang,
        classLevel: `Grade ${cdcState.nepalSettings.gradeLevel} (कक्षा ${cdcState.nepalSettings.gradeLevel} · Nepal CDC)`,
        allChunks: pool,
        bookId: activeBookIdForQuery,
        bookTitle: activeBookTitleForQuery,
        chapterId: activeChapterIdForQuery,
        chapterStartPage: scopeType === 'uploaded' ? selectedChapter?.startPage : undefined,
        chapterEndPage: scopeType === 'uploaded' ? selectedChapter?.endPage : undefined,
      });

      const saved = await saveAiConversation({
        bookId: scopeType === 'uploaded' ? selectedBook?.id ?? '' : activeBookIdForQuery || '',
        bookTitle: (activeBookTitleForQuery ?? 'Nepal CDC Class 1 Teacher').slice(0, 155),
        subjectId: activeSubjectIdForSave,
        chapterId: activeChapterIdForQuery ?? '',
        chapterTitle: activeChapterTitleForSave.slice(0, 175),
        language: activeLang,
        mode: activeMode,
        question: qText.slice(0, 990),
        textbookAnswer: response.textbookAnswer,
        additionalExplanation: response.additionalExplanation,
        foundInTextbook: response.foundInTextbook,
        citations: response.citations,
        source: response.source,
      });

      await logStudySession({
        subjectId: activeSubjectIdForSave,
        subjectName: activeBookTitleForQuery || 'Class 1 Teacher (Nepal CDC)',
        bookId: scopeType === 'uploaded' ? selectedBook?.id : undefined,
        activityType: 'ai_teacher',
        durationMinutes: 2,
        summary: `Asked Class 1 Teacher: ${qText.slice(0, 140)}`,
      });

      setQuestion('');

      if (autoSpeak && response.textbookAnswer) {
        void speakTextHybrid({
          text: response.textbookAnswer,
          language: activeLang,
          activeId: `conv_${saved.id}`,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to answer question right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header with Friendly Cartoon Nepali Teacher */}
      <div className="mss-glass-card flex flex-col gap-4 rounded-3xl p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          {!avatarFailed ? (
            <img
              src={APP_IMAGES.nepalTeacherAvatar}
              alt="Nepal CDC Class 1 Teacher"
              onError={() => setAvatarFailed(true)}
              className="h-16 w-16 rounded-2xl border-2 border-[#005F56]/30 object-cover dark:border-[#7DD6C9]/40"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#005F56] text-white dark:bg-[#7DD6C9] dark:text-[#003732]">
              <GraduationCap className="h-7 w-7" />
            </div>
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-xl font-extrabold text-[#171D1C] dark:text-[#F0F5F3]">
                मेरो डिजिटल शिक्षक · Digital Teacher (कक्षा {cdcState.nepalSettings.gradeLevel})
              </h1>
              <span className="inline-flex items-center gap-1 text-xs font-semibold">
                {onlineAiStatus.serverAiReady ? (
                  <>
                    <Globe className="h-3.5 w-3.5 text-[#005F56] dark:text-[#7DD6C9]" />
                    <span className="text-[#005F56] dark:text-[#7DD6C9]">Online Sync Ready</span>
                  </>
                ) : (
                  <>
                    <HardDrive className="h-3.5 w-3.5 text-[#45645F]" />
                    <span className="text-[#45645F] dark:text-[#ABCDC7]">Offline Textbook Mode</span>
                  </>
                )}
              </span>
            </div>
            <p className="text-sm text-[#45645F] dark:text-[#ABCDC7]">
              सरल नेपालीमा सिकाउने · English उच्चारण · गणित स्टेप-बाई-स्टेप · सङ्केत (Hint) सहित प्रोत्साहन ·{' '}
              {normalizeClassLabelForUi(activeStudent?.classLevel || 'कक्षा १')}
            </p>
          </div>
        </div>

        {/* Language & Auto-Voice Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoSpeak((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
              autoSpeak
                ? 'border-[#005F56]/35 bg-[#005F56]/10 text-[#005F56] dark:border-[#7DD6C9]/40 dark:bg-[#005F56]/25 dark:text-[#7DD6C9]'
                : 'border-[#BDC9C6] bg-white text-[#45645F] dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-[#ABCDC7]'
            }`}
          >
            {autoSpeak ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            <span>{autoSpeak ? 'आवाज स्वतः: ON' : 'आवाज: OFF'}</span>
          </button>

          <div className="flex items-center gap-1 rounded-xl bg-[#EBEFED] p-1 dark:bg-[#1C2120]">
            {(
              [
                { id: 'ne', label: 'नेपाली' },
                { id: 'en', label: 'English' },
              ] as const
            ).map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => {
                  setLanguage(l.id);
                  setPreferredLanguage(l.id);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  language === l.id
                    ? 'bg-white text-[#005F56] shadow-xs dark:bg-[#262B2A] dark:text-[#7DD6C9]'
                    : 'text-[#45645F] dark:text-[#ABCDC7]'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Scope Bar & Question Composer */}
      <div className="mss-glass-card rounded-3xl p-5 space-y-4">
        {/* Official Nepal CDC vs Uploaded PDF toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-xl bg-[#EBEFED] p-1 border border-[#BDC9C6]/65 dark:border-[#3E4947] dark:bg-[#1C2120]">
            <button
              type="button"
              onClick={() => setScopeType('cdc')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                scopeType === 'cdc'
                  ? 'bg-[#005F56] text-white dark:bg-[#7DD6C9] dark:text-[#003732]'
                  : 'text-[#3E4947] dark:text-[#BDC9C6]'
              }`}
            >
              आधिकारिक कक्षा १ CDC पाठ (Official Textbooks)
            </button>
            <button
              type="button"
              onClick={() => setScopeType('uploaded')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                scopeType === 'uploaded'
                  ? 'bg-[#005F56] text-white dark:bg-[#7DD6C9] dark:text-[#003732]'
                  : 'text-[#3E4947] dark:text-[#BDC9C6]'
              }`}
            >
              Uploaded PDF Books ({books.length})
            </button>
          </div>
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            डिजिटल शिक्षकले छानिएको आधिकारिक पाठलाई आधार बनाएर मात्र सिकाउँछ।
          </p>
        </div>

        {scopeType === 'cdc' ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                आधिकारिक विषय (नेपाल CDC कक्षा १ विषय)
              </label>
              <select
                value={selectedCdcSubject}
                onChange={(e) => {
                  const nextSub = e.target.value as CdcSubjectId;
                  setSelectedCdcSubject(nextSub);
                  const firstCh = getCdcChaptersForSubject(nextSub)[0];
                  if (firstCh) setSelectedCdcChapterId(firstCh.id);
                }}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {NEPAL_CDC_SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nameNe} — {s.officialTextbook}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                पाठ छान्नुहोस् (Official Textbook Chapter)
              </label>
              <select
                value={selectedCdcChapter.id}
                onChange={(e) => setSelectedCdcChapterId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {cdcChaptersForSelected.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    पाठ {ch.chapterNumber}: {ch.titleNe} (पेज {ch.pageRange})
                  </option>
                ))}
              </select>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                Uploaded PDF Textbook Scope
              </label>
              <select
                value={selectedBookId}
                onChange={(e) => {
                  setSelectedBookId(e.target.value);
                  setSelectedChapterId('all');
                }}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="all">All Indexed Textbooks ({indexedBooks.length})</option>
                {books.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title} ({b.subjectName})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                Chapter Filter (Optional)
              </label>
              <select
                value={selectedChapterId}
                disabled={selectedBookId === 'all' || chapters.length === 0}
                onChange={(e) => setSelectedChapterId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="all">All Chapters</option>
                {chapters.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    Ch. {ch.chapterNumber}: {ch.title} (P.{ch.startPage}–{ch.endPage})
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Quick Nepal CDC Grade 1 Teaching Buttons */}
        <div>
          <p className="text-xs font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
            छिटो सिक्ने बटनहरू (एक-क्लिक डिजिटल शिक्षक कार्य)
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {QUICK_ACTIONS.map((act) => (
              <button
                key={act.id}
                type="button"
                disabled={loading}
                onClick={() => {
                  setMode(act.id);
                  if (act.lang) {
                    setLanguage(act.lang);
                    setPreferredLanguage(act.lang);
                  }
                  void handleAsk(act.prompt, act.id, act.lang ?? language);
                }}
                className="rounded-xl border border-[#005F56]/25 bg-[#005F56]/8 px-3 py-2 text-xs font-semibold text-[#005F56] transition-colors hover:border-[#005F56] hover:bg-[#005F56]/15 disabled:opacity-50 dark:border-[#7DD6C9]/30 dark:bg-[#005F56]/20 dark:text-[#7DD6C9] dark:hover:border-[#7DD6C9]"
              >
                {act.label}
              </button>
            ))}
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleAsk();
          }}
          className="flex flex-col gap-2.5 sm:flex-row"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            maxLength={990}
            placeholder={
              language === 'ne'
                ? 'शिक्षकलाई प्रश्न नेपाली वा English मा लेख्नुहोस् वा माइक थिचेर बोल्नुहोस्...'
                : 'Ask your Digital Teacher a question (type or click Speak Mic)...'
            }
            className="flex-1 rounded-2xl border border-[#BDC9C6]/80 bg-white px-4 py-3 text-sm text-[#171D1C] placeholder:text-[#6F7977] focus:border-[#005F56] focus:outline-none focus:ring-2 focus:ring-[#005F56]/20 dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-[#F0F5F3]"
          />
          <button
            type="button"
            disabled={loading}
            onClick={() => void handleToggleMic()}
            className={`inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold whitespace-nowrap transition-colors ${
              listening
                ? 'bg-rose-600 text-white hover:bg-rose-700'
                : 'border border-[#005F56]/30 bg-[#005F56]/10 text-[#005F56] hover:bg-[#005F56]/15 dark:border-[#7DD6C9]/35 dark:bg-[#005F56]/25 dark:text-[#7DD6C9]'
            }`}
          >
            {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            <span>{listening ? 'रोक्नुहोस्' : 'बोल्नुहोस्'}</span>
          </button>
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl bg-[#005F56] px-6 py-3 text-sm font-bold text-white hover:bg-[#004A43] dark:bg-[#7DD6C9] dark:text-[#003732] disabled:opacity-50 whitespace-nowrap"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {onlineAiStatus.serverAiReady ? 'सोच्दैछु...' : 'खोज्दैछु...'}
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                सोध्नुहोस्
              </>
            )}
          </button>
        </form>

        {micStatus && (
          <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">{micStatus}</p>
        )}

        <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
          <span className="font-semibold text-slate-500 dark:text-slate-400">नमुना प्रश्नहरू:</span>
          {[
            'पेज २९ को चौतारीमा उत्सव पाठ र ऊ अक्षर बुझाइदिनुहोस्',
            'Teach me Apple, Ball and Cat pronunciation for Grade 1',
            '५ वटा स्याउमा ३ वटा थप्दा कति हुन्छ? स्टेप-बाई-स्टेप भन्नुहोस्',
            'नेपालको राष्ट्रिय फूल, चरा र जनावर के-के हुन्?',
          ].map((sample) => (
            <button
              key={sample}
              type="button"
              disabled={loading}
              onClick={() =>
                void handleAsk(sample, 'answer', /[\u0900-\u097F]/.test(sample) ? 'ne' : 'en')
              }
              className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-700 hover:bg-sky-50 hover:text-blue-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:text-blue-300"
            >
              {sample}
            </button>
          ))}
        </div>

        {error && (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
            {error}
          </p>
        )}
      </div>

      {/* Conversation History */}
      <div className="space-y-4">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
          शिक्षकसँगको कुराकानी इतिहास ({aiConversations.length})
        </h2>

        {aiConversations.length === 0 ? (
          <div className="rounded-2xl border border-sky-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
            <BookOpen className="mx-auto h-9 w-9 text-blue-500" />
            <p className="mt-3 text-sm font-bold text-slate-800 dark:text-slate-200">
              नमस्ते! माथि पाठ छानेर कुनै पनि प्रश्न सोध्नुहोस् वा बोल्नुहोस्।
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              आधिकारिक कक्षा १ CDC पाठ (मेरो नेपाली १, My English Book 1, मेरो गणित १, हाम्रो सेरोफेरो १) र अपलोड गरिएका PDF किताब दुवैबाट उत्तर दिन्छ।
            </p>
          </div>
        ) : (
          aiConversations.map((conv) => {
            const matchedBook = books.find((b) => b.id === conv.bookId);
            const activeVoiceId = `conv_${conv.id}`;
            const isSpeakingThis =
              voiceState.activeId === activeVoiceId &&
              (voiceState.isSpeaking || voiceState.isLoadingAudio);

            return (
              <article
                key={conv.id}
                className="rounded-3xl border border-sky-200 bg-white p-5 space-y-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {conv.bookTitle || 'नेपाल CDC कक्षा १'}
                      {conv.chapterTitle ? ` · ${conv.chapterTitle}` : ''} ·{' '}
                      {conv.language === 'ne' ? 'नेपाली' : 'English'} ·{' '}
                      {conv.source === 'online_ai' ? 'Online Study Mode' : 'Offline Textbook Engine'}
                    </p>
                    <h3 className="mt-1 font-display text-base font-bold text-slate-900 dark:text-white">
                      {conv.question}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        void speakTextHybrid({
                          text: `${conv.textbookAnswer}. ${conv.additionalExplanation || ''}`,
                          language: conv.language === 'ne' ? 'ne' : 'en',
                          activeId: activeVoiceId,
                        })
                      }
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        isSpeakingThis
                          ? 'border-blue-700 bg-blue-700 text-white'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      {voiceState.activeId === activeVoiceId && voiceState.isLoadingAudio ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : isSpeakingThis ? (
                        <Square className="h-3 w-3" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5" />
                      )}
                      <span>{isSpeakingThis ? 'रोक्नुहोस्' : 'सुन्नुहोस्'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        openQaHubForBook({
                          bookId: conv.bookId || undefined,
                          tab: 'translate',
                          translateText: conv.textbookAnswer.slice(0, 800),
                        })
                      }
                      title="Translate English <-> Nepali"
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 dark:border-slate-700 dark:text-blue-300 dark:hover:bg-slate-800"
                    >
                      <Languages className="h-3.5 w-3.5" />
                      <span>EN↔ने</span>
                    </button>

                    {effectiveRole === 'parent' && (
                      <button
                        type="button"
                        onClick={() => void deleteAiConversation(conv.id)}
                        className="rounded-xl border border-slate-200 p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:hover:bg-rose-950/40"
                        title="Delete question"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Section 1: Main Answer */}
                <div className="rounded-2xl border border-sky-200 bg-sky-50/60 p-4 dark:border-blue-900/70 dark:bg-blue-950/30">
                  <div className="flex items-center gap-2 text-xs font-bold text-blue-800 dark:text-blue-300">
                    {conv.foundInTextbook ? (
                      <>
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        <span>आधिकारिक पाठमा आधारित उत्तर (Textbook-Grounded Answer)</span>
                      </>
                    ) : conv.source === 'online_ai' ? (
                      <>
                        <Globe className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        <span>डिजिटल शिक्षकको सहायक व्याख्या (Digital Teacher Guidance)</span>
                      </>
                    ) : (
                      <>
                        <Info className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                        <span>अफलाइन सिकाइ उत्तर (Offline Study Answer)</span>
                      </>
                    )}
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                    {conv.textbookAnswer}
                  </p>

                  {conv.citations && conv.citations.length > 0 && (
                    <div className="mt-3 border-t border-sky-200/80 pt-3 dark:border-blue-900/60">
                      <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                        सन्दर्भ पाठ्यपुस्तक (Official Textbook References)
                      </p>
                      <div className="mt-2 space-y-1.5">
                        {conv.citations.map((cit, idx) => {
                          const targetBook =
                            books.find(
                              (b) => b.title.toLowerCase() === cit.bookTitle.toLowerCase()
                            ) || matchedBook;
                          return (
                            <div
                              key={idx}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/90 px-3 py-2 text-xs dark:bg-slate-900/70"
                            >
                              <div className="min-w-0 flex-1">
                                <span className="font-semibold text-slate-900 dark:text-slate-100">
                                  <BookMarked className="mr-1 inline h-3.5 w-3.5 text-blue-700 dark:text-blue-400" />
                                  {cit.bookTitle}
                                </span>
                                <span className="text-slate-500 dark:text-slate-400">
                                  {' '}
                                  · {cit.chapterTitle} · पेज{' '}
                                  <strong className="font-mono-num">{cit.pageNumber}</strong>
                                </span>
                                {cit.quote && (
                                  <p className="mt-0.5 italic text-slate-600 dark:text-slate-400 line-clamp-2">
                                    &ldquo;{cit.quote}&rdquo;
                                  </p>
                                )}
                              </div>
                              {targetBook && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    openBookReader(targetBook.id, cit.pageNumber);
                                    showToast(`Opened Page ${cit.pageNumber} of ${targetBook.title}`);
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg border border-blue-200 px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50 dark:border-blue-800 dark:text-blue-300"
                                >
                                  Open P.{cit.pageNumber}
                                  <ExternalLink className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Section 2: Hint, Encouragement & Practice Follow-up */}
                {conv.additionalExplanation && (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                    <p className="text-xs font-bold text-slate-600 dark:text-slate-400">
                      सङ्केत, अभ्यास र प्रोत्साहन (Hint &amp; Practice Tip)
                    </p>
                    <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                      {conv.additionalExplanation}
                    </p>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>
    </div>
  );
};
