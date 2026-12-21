import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Eye,
  EyeOff,
  FileQuestion,
  FileText,
  FileUp,
  Globe,
  Languages,
  Loader2,
  MessageSquareText,
  Mic,
  MicOff,
  Plus,
  Search,
  Send,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import { generateId } from '../lib/localDb';
import {
  buildPageWiseQaFromChunks,
  evaluateOfflineWrittenAnswer,
  generateOfflineQuestions,
  type ExtractedPageQa,
} from '../lib/offlineEngine';
import { detectPrintedPageNumber, extractPageHeading } from '../lib/pdfProcessor';
import { retrieveRelevantChunks } from '../lib/rag';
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
import { TranslatorPanel } from './TranslatorPanel';
import type {
  GeneratedQuestion,
  PracticeQuestionSet,
  QuestionResponse,
  QuestionType,
  StudyLanguage,
  TextChunk,
} from '../types';

const QUESTION_TYPES: Array<{ id: QuestionType; label: string; desc: string }> = [
  { id: 'short', label: 'Short Q&A', desc: '2–3 line textbook answers' },
  { id: 'long', label: 'Long Q&A', desc: 'Detailed descriptive answers' },
  { id: 'mcq', label: 'Multiple Choice', desc: '4-option objective practice' },
  { id: 'true_false', label: 'True or False', desc: 'Concept verification' },
  { id: 'fill_blank', label: 'Fill in Blanks', desc: 'Key terminology recall' },
  { id: 'match', label: 'Match Pairs', desc: 'Pair terms & statements' },
  { id: 'important_exam', label: 'Important Exam', desc: 'High-priority exam prep' },
];

type HubTab = 'bank' | 'ask' | 'practice' | 'pages' | 'translate';

export const QuestionAnswerView: React.FC = () => {
  const {
    user,
    effectiveRole,
    books,
    chaptersByBook,
    practiceSets,
    aiConversations,
    customQaItems,
    activeStudent,
    preferredLanguage,
    setPreferredLanguage,
    onlineAiStatus,
    qaPrefill,
    clearQaPrefill,
    loadChunksForBooks,
    savePracticeSet,
    deletePracticeSet,
    saveAiConversation,
    deleteAiConversation,
    saveCustomQa,
    deleteCustomQa,
    logStudySession,
    openBookReader,
    setActiveView,
    showToast,
  } = useSchool();

  const indexedBooks = useMemo(() => books.filter((b) => b.indexStatus === 'indexed'), [books]);

  const [hubTab, setHubTab] = useState<HubTab>('bank');
  const [bookId, setBookId] = useState<string>(indexedBooks[0]?.id || books[0]?.id || '');
  const [pageFilter, setPageFilter] = useState<number | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [translatePrefill, setTranslatePrefill] = useState<string>('');

  // Voice playback & mic state
  const [voiceState, setVoiceState] = useState<VoicePlaybackState>(() => getVoiceState());
  const [listening, setListening] = useState(false);
  const [micStatus, setMicStatus] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const micRef = useRef<VoiceMicSession | null>(null);

  useEffect(() => {
    return subscribeVoiceState(setVoiceState);
  }, []);

  useEffect(() => {
    return () => {
      micRef.current?.stop();
    };
  }, []);

  // Loaded chunks for the selected book (real textbook pages 1, 2, 3...)
  const [bookChunks, setBookChunks] = useState<TextChunk[]>([]);
  const [loadingChunks, setLoadingChunks] = useState(false);

  // Q&A Bank UI state
  const [hideAnswers, setHideAnswers] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set());
  const [showAddCustom, setShowAddCustom] = useState(false);
  const [customPage, setCustomPage] = useState<number>(1);
  const [customQuestion, setCustomQuestion] = useState('');
  const [customAnswer, setCustomAnswer] = useState('');
  const [savingCustom, setSavingCustom] = useState(false);

  // Ask Question (Instant Textbook + Online AI Answer) state
  const [askInput, setAskInput] = useState('');
  const [askBusy, setAskBusy] = useState(false);

  // Practice Quiz state
  const [chapterId, setChapterId] = useState<string>('all');
  const [questionType, setQuestionType] = useState<QuestionType>('short');
  const [count, setCount] = useState<number>(5);
  const [generating, setGenerating] = useState(false);
  const [practiceError, setPracticeError] = useState<string | null>(null);
  const [activeSet, setActiveSet] = useState<PracticeQuestionSet | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [matchDrafts, setMatchDrafts] = useState<Record<string, Record<string, string>>>({});

  // Apply deep-link prefill when navigating from PDF Loader / Book Library / Reader
  useEffect(() => {
    if (qaPrefill) {
      if (qaPrefill.bookId) setBookId(qaPrefill.bookId);
      setPageFilter(qaPrefill.pageNumber ?? 'all');
      if (qaPrefill.tab) setHubTab(qaPrefill.tab);
      if (qaPrefill.translateText) setTranslatePrefill(qaPrefill.translateText);
      clearQaPrefill();
    }
  }, [qaPrefill, clearQaPrefill]);

  // Keep selected book valid
  useEffect(() => {
    if (!bookId && indexedBooks[0]) {
      setBookId(indexedBooks[0].id);
    } else if (bookId && !books.some((b) => b.id === bookId) && books[0]) {
      setBookId(books[0].id);
    }
  }, [bookId, books, indexedBooks]);

  const selectedBook = useMemo(
    () => books.find((b) => b.id === bookId) || indexedBooks[0] || books[0] || null,
    [books, indexedBooks, bookId]
  );

  const chapters = selectedBook ? chaptersByBook[selectedBook.id] || [] : [];
  const selectedChapter = chapters.find((c) => c.id === chapterId) || null;

  // Load real extracted chunks for selected book
  useEffect(() => {
    if (!selectedBook) {
      setBookChunks([]);
      return;
    }
    let cancelled = false;
    setLoadingChunks(true);
    void loadChunksForBooks([selectedBook.id])
      .then((chunks) => {
        if (!cancelled) setBookChunks(chunks);
      })
      .finally(() => {
        if (!cancelled) setLoadingChunks(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedBook?.id, selectedBook?.updatedAt, loadChunksForBooks]);

  // Real page-by-page text summaries (Page 1, Page 2, Page 3...)
  const detectedPages = useMemo(() => {
    if (!selectedBook) return [];
    const byPage = new Map<number, { text: string; printed: number | null; chapterTitle: string }>();
    for (const ch of bookChunks) {
      const existing = byPage.get(ch.pageNumber);
      if (!existing) {
        byPage.set(ch.pageNumber, {
          text: ch.text,
          printed: ch.printedPageNumber ?? detectPrintedPageNumber(ch.text),
          chapterTitle: ch.chapterTitle || `Page ${ch.pageNumber}`,
        });
      } else {
        existing.text = `${existing.text}\n\n${ch.text}`;
      }
    }
    const maxPage = Math.max(selectedBook.totalPages || 1, ...Array.from(byPage.keys()));
    const list: Array<{
      pageNumber: number;
      printedPageNumber: number | null;
      chapterTitle: string;
      heading: string;
      text: string;
      wordCount: number;
    }> = [];
    for (let p = 1; p <= maxPage; p++) {
      const entry = byPage.get(p);
      const text = entry?.text.trim() || '';
      list.push({
        pageNumber: p,
        printedPageNumber: entry?.printed ?? null,
        chapterTitle: entry?.chapterTitle || `Page ${p}`,
        heading: extractPageHeading(text, p),
        text,
        wordCount: text ? text.split(/\s+/).filter(Boolean).length : 0,
      });
    }
    return list;
  }, [selectedBook, bookChunks]);

  // Real auto-extracted Q&As from actual PDF text (Page 1, Page 2, Page 3...)
  const autoExtractedQas: ExtractedPageQa[] = useMemo(() => {
    if (!selectedBook || bookChunks.length === 0) return [];
    return buildPageWiseQaFromChunks(bookChunks, selectedBook.title);
  }, [selectedBook, bookChunks]);

  // Combined unified Q&A bank: Custom Saved Q&As + Auto-Extracted PDF Page Q&As
  const unifiedQaList = useMemo(() => {
    if (!selectedBook) return [];
    const customForBook = customQaItems
      .filter((c) => c.bookId === selectedBook.id)
      .map((c) => ({
        id: c.id,
        isCustom: true,
        pageNumber: c.pageNumber,
        printedPageNumber: null as number | null,
        chapterTitle: `Page ${c.pageNumber}`,
        question: c.question,
        answer: c.answer,
        category: c.category || 'short',
      }));

    const autoItems = autoExtractedQas.map((a) => ({
      id: a.id,
      isCustom: false,
      pageNumber: a.pageNumber,
      printedPageNumber: a.printedPageNumber,
      chapterTitle: a.chapterTitle,
      question: a.question,
      answer: a.answer,
      category: a.category,
    }));

    const combined = [...customForBook, ...autoItems].sort((a, b) => a.pageNumber - b.pageNumber);
    const q = searchQuery.trim().toLowerCase();

    return combined.filter((item) => {
      if (pageFilter !== 'all' && item.pageNumber !== pageFilter) return false;
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        `page ${item.pageNumber}`.includes(q) ||
        `पेज ${item.pageNumber}`.includes(q)
      );
    });
  }, [selectedBook, customQaItems, autoExtractedQas, pageFilter, searchQuery]);

  // Filtered Asked Q&A Conversations for selected book
  const bookConversations = useMemo(() => {
    if (!selectedBook) return aiConversations;
    const matched = aiConversations.filter((c) => !c.bookId || c.bookId === selectedBook.id);
    return matched;
  }, [aiConversations, selectedBook]);

  const speakItem = (text: string, activeId: string, lang: StudyLanguage = preferredLanguage) => {
    void speakTextHybrid({ text, language: lang, activeId });
  };

  const handleToggleAskMic = async () => {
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
    setMicError(null);
    setListening(true);
    const session = await startHybridVoiceListening({
      language: preferredLanguage,
      onStatus: (msg) => setMicStatus(msg),
      onInterim: (live) => setAskInput(live),
      onTranscript: (finalText) => {
        setAskInput(finalText);
        setMicStatus(null);
        void handleAskQuestion(undefined, finalText, 'answer');
      },
      onError: (msg) => {
        setMicError(msg);
        setMicStatus(null);
      },
      onEnd: () => {
        setListening(false);
        micRef.current = null;
      },
    });
    micRef.current = session;
  };

  const handleSaveCustomQa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBook || !customQuestion.trim() || !customAnswer.trim()) return;
    setSavingCustom(true);
    try {
      await saveCustomQa({
        bookId: selectedBook.id,
        bookTitle: selectedBook.title,
        subjectId: selectedBook.subjectId,
        pageNumber: Math.max(1, Math.min(selectedBook.totalPages || 999, customPage)),
        question: customQuestion.trim(),
        answer: customAnswer.trim(),
        category: 'important',
      });
      setCustomQuestion('');
      setCustomAnswer('');
      setShowAddCustom(false);
      showToast(`Q&A saved for Page ${customPage}!`);
    } finally {
      setSavingCustom(false);
    }
  };

  const handleAskQuestion = async (e?: React.FormEvent, overridePrompt?: string, mode = 'answer') => {
    e?.preventDefault();
    const qText = (overridePrompt ?? askInput).trim();
    if (!qText || askBusy) return;
    setAskBusy(true);
    try {
      const targetChunks =
        pageFilter === 'all'
          ? bookChunks
          : bookChunks.filter((c) => c.pageNumber === pageFilter);

      const response = await askHybridQuestion({
        question: qText,
        mode,
        language: preferredLanguage,
        classLevel: activeStudent?.classLevel || selectedBook?.classLevel || 'Grade 1 (कक्षा १)',
        allChunks: targetChunks.length > 0 ? targetChunks : bookChunks,
        bookId: selectedBook?.id,
        bookTitle: selectedBook?.title,
      });

      const saved = await saveAiConversation({
        bookId: selectedBook?.id || '',
        bookTitle: selectedBook?.title || 'General Study Notes',
        subjectId: selectedBook?.subjectId || 'general',
        chapterTitle: pageFilter === 'all' ? 'All Pages' : `Page ${pageFilter}`,
        language: preferredLanguage,
        mode,
        question: qText,
        textbookAnswer: response.textbookAnswer,
        additionalExplanation: response.additionalExplanation,
        foundInTextbook: response.foundInTextbook,
        citations: response.citations,
        source: response.source,
      });

      await logStudySession({
        subjectId: selectedBook?.subjectId || 'general',
        subjectName: selectedBook?.subjectName || 'Q&A Hub',
        bookId: selectedBook?.id,
        activityType: 'ai_teacher',
        durationMinutes: 2,
        summary: `Q&A: ${qText.slice(0, 70)}`,
      });

      if (!overridePrompt) setAskInput('');

      // Automatically speak the answer clearly!
      if (response.textbookAnswer) {
        void speakTextHybrid({
          text: response.textbookAnswer,
          language: preferredLanguage,
          activeId: `qa_conv_${saved.id}`,
        });
      }
    } finally {
      setAskBusy(false);
    }
  };

  // Practice Quiz Handlers
  const handleGeneratePractice = async () => {
    if (!user || !selectedBook) {
      setPracticeError('Please load or select a PDF textbook first.');
      return;
    }
    setGenerating(true);
    setPracticeError(null);
    try {
      const sourceChunks =
        pageFilter !== 'all'
          ? bookChunks.filter((c) => c.pageNumber === pageFilter)
          : bookChunks;

      const relevant = retrieveRelevantChunks(
        sourceChunks.length > 0 ? sourceChunks : bookChunks,
        selectedChapter ? selectedChapter.title : '',
        {
          bookId: selectedBook.id,
          chapterId: pageFilter === 'all' ? selectedChapter?.id : undefined,
          chapterStartPage: pageFilter === 'all' ? selectedChapter?.startPage : pageFilter,
          chapterEndPage: pageFilter === 'all' ? selectedChapter?.endPage : pageFilter,
          topK: 14,
        }
      );

      if (relevant.length === 0) {
        setPracticeError('No text found for the selected page/chapter yet.');
        return;
      }

      const generated = generateOfflineQuestions({
        questionType,
        count,
        bookTitle: selectedBook.title,
        chapterTitle:
          pageFilter !== 'all'
            ? `Page ${pageFilter}`
            : selectedChapter?.title || 'Full Textbook',
        chunks: relevant.map((r) => r.chunk),
      });

      const now = Date.now();
      const newSet: PracticeQuestionSet = {
        id: generateId('qa'),
        userId: user.uid,
        studentProfileId: activeStudent?.id ?? '',
        bookId: selectedBook.id,
        bookTitle: selectedBook.title.slice(0, 155),
        subjectId: selectedBook.subjectId,
        chapterId: selectedChapter?.id ?? '',
        chapterTitle: (
          pageFilter !== 'all' ? `Page ${pageFilter}` : selectedChapter?.title ?? 'Full Textbook'
        ).slice(0, 175),
        questionType,
        questions: generated,
        responses: [],
        score: 0,
        totalQuestions: generated.length,
        status: 'in_progress',
        ownerId: selectedBook.ownerId,
        createdAt: now,
        updatedAt: now,
      };

      await savePracticeSet(newSet);
      setActiveSet(newSet);
      setDrafts({});
      setMatchDrafts({});
      showToast(`Generated ${generated.length} practice questions from real textbook pages!`);
    } catch (err) {
      setPracticeError(err instanceof Error ? err.message : 'Failed to generate questions.');
    } finally {
      setGenerating(false);
    }
  };

  const saveResponse = async (resp: QuestionResponse) => {
    if (!activeSet) return;
    const filtered = activeSet.responses.filter((r) => r.questionId !== resp.questionId);
    const nextResponses = [...filtered, resp];
    const totalScore = nextResponses.reduce((sum, r) => sum + (r.isCorrect ? 1 : 0), 0);
    const isComplete = nextResponses.length >= activeSet.questions.length;

    const updated: PracticeQuestionSet = {
      ...activeSet,
      responses: nextResponses,
      score: totalScore,
      status: isComplete ? 'completed' : 'in_progress',
      updatedAt: Date.now(),
    };
    setActiveSet(updated);
    await savePracticeSet(updated);

    if (isComplete) {
      await logStudySession({
        subjectId: activeSet.subjectId,
        subjectName: selectedBook?.subjectName || 'Practice Q&A',
        bookId: activeSet.bookId,
        activityType: 'practice_qa',
        durationMinutes: 5,
        summary: `Completed ${activeSet.questionType} Q&A (${totalScore}/${activeSet.totalQuestions})`,
      });
    }
  };

  const handleCheckObjective = async (q: GeneratedQuestion, selectedIdx: number) => {
    const isCorrect = selectedIdx === q.correctOptionIndex;
    await saveResponse({
      questionId: q.id,
      studentAnswer: q.options?.[selectedIdx] || '',
      selectedIndex: selectedIdx,
      isCorrect,
      score: isCorrect ? 10 : 0,
      feedback: isCorrect
        ? 'Correct! Well done.'
        : `Not quite. Textbook answer: ${q.options?.[q.correctOptionIndex ?? 0] || q.modelAnswer}`,
    });
  };

  const handleCheckFillBlank = async (q: GeneratedQuestion) => {
    const ans = (drafts[q.id] || '').trim();
    if (!ans) return;
    const normAns = ans.toLowerCase().replace(/[^a-z0-9\u0900-\u097F]+/g, '');
    const normModel = q.modelAnswer.toLowerCase().replace(/[^a-z0-9\u0900-\u097F]+/g, '');
    const isCorrect = normAns === normModel || (normAns.length >= 3 && normModel.includes(normAns));
    await saveResponse({
      questionId: q.id,
      studentAnswer: ans,
      isCorrect,
      score: isCorrect ? 10 : 0,
      feedback: isCorrect
        ? 'Spot on! Exact textbook answer.'
        : `Expected textbook term: "${q.modelAnswer}".`,
    });
  };

  const handleCheckMatch = async (q: GeneratedQuestion) => {
    const pairs = q.matchPairs || [];
    const current = matchDrafts[q.id] || {};
    let correct = 0;
    pairs.forEach((p) => {
      if (current[p.left] === p.right) correct++;
    });
    const isCorrect = correct === pairs.length && pairs.length > 0;
    await saveResponse({
      questionId: q.id,
      studentAnswer: `${correct}/${pairs.length} pairs matched`,
      isCorrect,
      score: pairs.length ? Math.round((correct / pairs.length) * 10) : 0,
      feedback: isCorrect
        ? 'All pairs matched correctly!'
        : `Matched ${correct} of ${pairs.length} correctly. Review the pairs below.`,
    });
  };

  const handleCheckWritten = async (q: GeneratedQuestion) => {
    const ans = (drafts[q.id] || '').trim();
    if (!ans) return;
    const res = evaluateOfflineWrittenAnswer({
      studentAnswer: ans,
      modelAnswer: q.modelAnswer,
    });
    await saveResponse({
      questionId: q.id,
      studentAnswer: ans,
      isCorrect: res.isCorrect,
      score: res.score,
      feedback: res.feedback,
      tip: res.tip,
    });
  };

  const toggleRevealItem = (id: string) => {
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            All-in-One Question &amp; Answer Hub
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            All English &amp; नेपाली Q&amp;As (Page 1, 2, 3...), Ask ANY Question (Voice + Digital Teacher), Practice Quiz, and EN ↔ नेपाली Translator in one place.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          <button
            type="button"
            onClick={() => setActiveView('dictionary')}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:border-blue-500 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 whitespace-nowrap"
          >
            <Languages className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span>Dictionary (EN·ने·اردو)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveView('pdf-loader')}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
          >
            <FileUp className="h-4 w-4" />
            <span>Load New PDF File</span>
          </button>
        </div>
      </div>

      {/* Unified Book Selector + Page 1, 2, 3 Filter + 5 Hub Tabs */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-4">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
              Selected Textbook ({books.length} loaded)
            </label>
            <select
              value={selectedBook?.id || ''}
              onChange={(e) => {
                setBookId(e.target.value);
                setPageFilter('all');
                setChapterId('all');
              }}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {books.length === 0 && <option value="">No books loaded yet — click Load New PDF</option>}
              {books.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title} — {b.subjectName} ({b.totalPages} Pages)
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-8 flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            {(
              [
                { id: 'bank', label: `All Q&As (${unifiedQaList.length})`, icon: FileQuestion },
                { id: 'ask', label: 'Ask Any Q', icon: MessageSquareText },
                { id: 'translate', label: 'EN ↔ नेपाली', icon: Languages },
                { id: 'practice', label: 'Quiz', icon: ClipboardList },
                { id: 'pages', label: `Pages (${detectedPages.length})`, icon: FileText },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setHubTab(t.id)}
                className={`flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  hubTab === t.id
                    ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-900 dark:text-blue-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                <t.icon className="h-3.5 w-3.5 shrink-0" />
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Page 1, Page 2, Page 3... Quick Filter Strip */}
        {detectedPages.length > 0 && (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 mr-1 whitespace-nowrap">
                Filter Page:
              </span>
              <button
                type="button"
                onClick={() => setPageFilter('all')}
                className={`rounded-lg px-3 py-1 text-xs font-semibold whitespace-nowrap shrink-0 ${
                  pageFilter === 'all'
                    ? 'bg-blue-700 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                All Pages
              </button>
              {detectedPages.map((pg) => (
                <button
                  key={pg.pageNumber}
                  type="button"
                  onClick={() => setPageFilter(pg.pageNumber)}
                  className={`rounded-lg px-2.5 py-1 font-mono-num text-xs font-semibold whitespace-nowrap shrink-0 ${
                    pageFilter === pg.pageNumber
                      ? 'bg-blue-700 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  Page {pg.pageNumber}
                </button>
              ))}
            </div>

            {selectedBook && (
              <button
                type="button"
                onClick={() =>
                  openBookReader(selectedBook.id, pageFilter === 'all' ? 1 : pageFilter)
                }
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline dark:text-blue-400 whitespace-nowrap shrink-0"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Open {pageFilter === 'all' ? 'Book' : `Page ${pageFilter}`} in Reader
              </button>
            )}
          </div>
        )}
      </div>

      {!selectedBook ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <BookOpen className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-3 font-display text-lg font-bold text-slate-900 dark:text-white">
            No PDF Textbooks Loaded Yet
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Load a PDF file to automatically detect Page 1, Page 2, Page 3... and generate real Questions &amp; Answers.
          </p>
          <button
            type="button"
            onClick={() => setActiveView('pdf-loader')}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
          >
            <FileUp className="h-4 w-4" />
            Load PDF File Now
          </button>
        </div>
      ) : loadingChunks ? (
        <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 dark:border-slate-800 dark:bg-slate-900">
          <Loader2 className="h-7 w-7 animate-spin text-blue-700 dark:text-blue-400" />
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
            Loading real textbook pages and Q&amp;As...
          </p>
        </div>
      ) : (
        <>
          {/* TAB 1: ALL Q&As BY PAGE (REAL AUTO-EXTRACTED + CUSTOM SAVED) */}
          {hubTab === 'bank' && (
            <div className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1 max-w-md">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search questions, answers, or page number..."
                    className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-4 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setHideAnswers((v) => !v);
                      setRevealedIds(new Set());
                    }}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    {hideAnswers ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                    {hideAnswers ? 'Show All Answers' : 'Hide Answers (Study Mode)'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCustomPage(pageFilter === 'all' ? 1 : pageFilter);
                      setShowAddCustom((v) => !v);
                    }}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Custom Q&amp;A
                  </button>
                </div>
              </div>

              {showAddCustom && (
                <form
                  onSubmit={(e) => void handleSaveCustomQa(e)}
                  className="rounded-2xl border border-blue-200 bg-white p-5 space-y-3 dark:border-blue-900/60 dark:bg-slate-900"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      Add Custom Question &amp; Answer — {selectedBook.title}
                    </h3>
                    <div className="flex items-center gap-2 text-xs">
                      <label className="font-semibold text-slate-600 dark:text-slate-400">Page No:</label>
                      <input
                        type="number"
                        min={1}
                        max={Math.max(1, selectedBook.totalPages)}
                        value={customPage}
                        onChange={(e) => setCustomPage(Number(e.target.value) || 1)}
                        className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-center font-mono-num text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                  </div>
                  <input
                    type="text"
                    required
                    value={customQuestion}
                    onChange={(e) => setCustomQuestion(e.target.value)}
                    placeholder="Write the Question (प्रश्न लेख्नुहोस्)..."
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <textarea
                    rows={3}
                    required
                    value={customAnswer}
                    onChange={(e) => setCustomAnswer(e.target.value)}
                    placeholder="Write the complete Answer (उत्तर लेख्नुहोस्)..."
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddCustom(false)}
                      className="rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingCustom}
                      className="rounded-lg bg-blue-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                    >
                      {savingCustom ? 'Saving...' : 'Save Q&A'}
                    </button>
                  </div>
                </form>
              )}

              {unifiedQaList.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    No Q&amp;As matched this page or search filter. Try selecting &ldquo;All Pages&rdquo; or adding text in the PDF Loader.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {unifiedQaList.map((item, idx) => {
                    const showAns = !hideAnswers || revealedIds.has(item.id);
                    return (
                      <article
                        key={item.id}
                        className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2.5 dark:border-slate-800 dark:bg-slate-900"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                            <span className="font-mono-num font-bold text-blue-700 dark:text-blue-400">
                              Q{idx + 1} · Page {item.pageNumber} (पृष्ठ {item.pageNumber})
                            </span>
                            {item.printedPageNumber !== null && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono-num">Printed P.{item.printedPageNumber}</span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span>{item.isCustom ? 'Saved Custom Q&A' : item.chapterTitle}</span>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {(() => {
                              const vid = `qa_item_${item.id}`;
                              const speaking =
                                voiceState.activeId === vid &&
                                (voiceState.isSpeaking || voiceState.isLoadingAudio);
                              return (
                                <button
                                  type="button"
                                  onClick={() =>
                                    speakItem(
                                      `${item.question}. ${item.answer}`,
                                      vid,
                                      /[\u0900-\u097F]/.test(item.question + item.answer) ? 'ne' : 'en'
                                    )
                                  }
                                  title="Listen aloud"
                                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold ${
                                    speaking
                                      ? 'border-blue-700 bg-blue-700 text-white'
                                      : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                                  }`}
                                >
                                  {voiceState.activeId === vid && voiceState.isLoadingAudio ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : speaking ? (
                                    <Square className="h-3 w-3" />
                                  ) : (
                                    <Volume2 className="h-3.5 w-3.5" />
                                  )}
                                  <span>{speaking ? 'Stop' : 'Listen'}</span>
                                </button>
                              );
                            })()}
                            <button
                              type="button"
                              onClick={() => {
                                setTranslatePrefill(`${item.question}\n${item.answer}`);
                                setHubTab('translate');
                              }}
                              title="Translate EN <-> Nepali"
                              className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-50 dark:border-slate-700 dark:text-blue-400"
                            >
                              EN↔ने
                            </button>
                            <button
                              type="button"
                              onClick={() => openBookReader(selectedBook.id, item.pageNumber)}
                              className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50 dark:border-slate-700 dark:text-blue-400 dark:hover:bg-slate-800"
                            >
                              Page {item.pageNumber}
                            </button>
                            {item.isCustom && effectiveRole === 'parent' && (
                              <button
                                type="button"
                                onClick={() => void deleteCustomQa(item.id)}
                                title="Delete custom Q&A"
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                          {item.question}
                        </h3>

                        {showAns ? (
                          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-200">
                            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                              Answer:{' '}
                            </span>
                            {item.answer}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => toggleRevealItem(item.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Reveal Answer
                          </button>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: ASK ANY QUESTION -> INSTANT TEXTBOOK + ONLINE AI ANSWER */}
          {hubTab === 'ask' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <span>
                        Ask ANY Question — {selectedBook.title}
                        {pageFilter !== 'all' ? ` (Page ${pageFilter})` : ''}
                      </span>
                      {onlineAiStatus.serverAiReady && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                          <Globe className="h-3.5 w-3.5" />
                          Online Sync Active
                        </span>
                      )}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Type or click Speak Mic in English or नेपाली — answers from your PDF pages AND automatically uses Online Sync when connected!
                    </p>
                  </div>
                  <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
                    {(
                      [
                        { id: 'en', label: 'English' },
                        { id: 'ne', label: 'नेपाली' },
                      ] as const
                    ).map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => setPreferredLanguage(l.id)}
                        className={`rounded-md px-3 py-1 text-xs font-semibold ${
                          preferredLanguage === l.id
                            ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-700 dark:text-white'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {l.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* One-click Real Study Actions */}
                <div className="flex flex-wrap gap-2">
                  {[
                    {
                      label: pageFilter === 'all' ? 'Summarize Book' : `Summarize Page ${pageFilter}`,
                      mode: 'summarize',
                      prompt:
                        pageFilter === 'all'
                          ? `Summarize the key topics in ${selectedBook.title}`
                          : `Summarize Page ${pageFilter} of ${selectedBook.title}`,
                    },
                    {
                      label: 'Short Revision Notes',
                      mode: 'short_notes',
                      prompt: `Make crisp short revision notes for ${selectedBook.title}`,
                    },
                    {
                      label: 'Important Exam Questions',
                      mode: 'exam_questions',
                      prompt: `Prepare the most important exam questions from ${selectedBook.title}`,
                    },
                    {
                      label: 'Difficult Words & Meanings',
                      mode: 'difficult_words',
                      prompt: `List and explain key terms from ${selectedBook.title}`,
                    },
                  ].map((act) => (
                    <button
                      key={act.mode}
                      type="button"
                      disabled={askBusy}
                      onClick={() => void handleAskQuestion(undefined, act.prompt, act.mode)}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      {act.label}
                    </button>
                  ))}
                </div>

                <form onSubmit={(e) => void handleAskQuestion(e)} className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={askInput}
                    onChange={(e) => setAskInput(e.target.value)}
                    placeholder={
                      preferredLanguage === 'ne'
                        ? 'कुनै पनि प्रश्न नेपाली वा English मा लेख्नुहोस् वा Speak थिच्नुहोस्...'
                        : 'Ask ANY question in English or नेपाली (type or click Speak)...'
                    }
                    className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <button
                    type="button"
                    disabled={askBusy}
                    onClick={() => void handleToggleAskMic()}
                    className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold whitespace-nowrap ${
                      listening
                        ? 'bg-rose-600 text-white hover:bg-rose-700'
                        : 'border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                    }`}
                  >
                    {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                    <span>{listening ? 'Stop Mic' : 'Speak'}</span>
                  </button>
                  <button
                    type="submit"
                    disabled={askBusy || !askInput.trim()}
                    className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap"
                  >
                    {askBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    <span>Get Answer</span>
                  </button>
                </form>

                {micStatus && (
                  <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">{micStatus}</p>
                )}
                {micError && (
                  <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">{micError}</p>
                )}
              </div>

              {/* Saved Question & Answer History */}
              <div className="space-y-3">
                {bookConversations.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
                    Ask any question above by typing or clicking Speak — answers in English or नेपाली with voice playback appear here.
                  </div>
                ) : (
                  bookConversations.map((conv) => {
                    const vid = `qa_conv_${conv.id}`;
                    const speaking =
                      voiceState.activeId === vid &&
                      (voiceState.isSpeaking || voiceState.isLoadingAudio);
                    return (
                    <article
                      key={conv.id}
                      className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {conv.bookTitle || selectedBook.title} · {conv.chapterTitle || 'Study'} ·{' '}
                            {conv.language === 'ne' ? 'नेपाली' : 'English'} ·{' '}
                            {conv.source === 'online_ai'
                              ? 'Online Study Mode'
                              : conv.foundInTextbook
                                ? 'Textbook Verified'
                                : 'Offline Answer'}
                          </p>
                          <h3 className="mt-0.5 font-display text-base font-bold text-slate-900 dark:text-white">
                            {conv.question}
                          </h3>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              speakItem(
                                conv.textbookAnswer,
                                vid,
                                conv.language === 'ne' ? 'ne' : 'en'
                              )
                            }
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                              speaking
                                ? 'border-blue-700 bg-blue-700 text-white'
                                : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                            }`}
                            title="Listen aloud"
                          >
                            {voiceState.activeId === vid && voiceState.isLoadingAudio ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : speaking ? (
                              <Square className="h-3 w-3" />
                            ) : (
                              <Volume2 className="h-3.5 w-3.5" />
                            )}
                            <span>{speaking ? 'Stop' : 'Listen'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setTranslatePrefill(conv.textbookAnswer.slice(0, 1000));
                              setHubTab('translate');
                            }}
                            className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-50 dark:border-slate-700 dark:text-blue-400"
                          >
                            EN↔ने
                          </button>
                          {effectiveRole === 'parent' && (
                            <button
                              type="button"
                              onClick={() => void deleteAiConversation(conv.id)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              title="Delete Q&A"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="whitespace-pre-wrap rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-200">
                        {conv.textbookAnswer}
                      </div>

                      {conv.citations.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <span className="text-xs font-semibold text-slate-500">Sources:</span>
                          {conv.citations.map((cit, cIdx) => (
                            <button
                              key={cIdx}
                              type="button"
                              onClick={() =>
                                openBookReader(conv.bookId || selectedBook.id, cit.pageNumber)
                              }
                              className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 font-mono-num text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                            >
                              Page {cit.pageNumber}
                            </button>
                          ))}
                        </div>
                      )}
                    </article>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* TAB 2B: ENGLISH <-> NEPALI TRANSLATOR */}
          {hubTab === 'translate' && (
            <TranslatorPanel initialText={translatePrefill} />
          )}

          {/* TAB 3: INTERACTIVE PRACTICE QUIZ (7 REAL FORMATS) */}
          {hubTab === 'practice' && (
            <div className="space-y-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                      Chapter Scope
                    </label>
                    <select
                      value={chapterId}
                      onChange={(e) => setChapterId(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    >
                      <option value="all">
                        {pageFilter === 'all' ? 'Whole Textbook' : `Selected Page ${pageFilter}`}
                      </option>
                      {chapters.map((ch) => (
                        <option key={ch.id} value={ch.id}>
                          Ch. {ch.chapterNumber}: {ch.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                      Number of Questions
                    </label>
                    <select
                      value={count}
                      onChange={(e) => setCount(Number(e.target.value))}
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    >
                      {[3, 5, 8, 10].map((n) => (
                        <option key={n} value={n}>
                          {n} Questions
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                  {QUESTION_TYPES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setQuestionType(t.id)}
                      className={`rounded-xl border px-3 py-2.5 text-left transition-colors ${
                        questionType === t.id
                          ? 'border-blue-600 bg-blue-50 text-blue-800 dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-200'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      <p className="text-xs font-semibold">{t.label}</p>
                      <p className="mt-0.5 text-[11px] opacity-75 line-clamp-1">{t.desc}</p>
                    </button>
                  ))}
                </div>

                {practiceError && (
                  <p className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
                    {practiceError}
                  </p>
                )}

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={generating}
                    onClick={() => void handleGeneratePractice()}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                  >
                    {generating ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        Generate Practice Quiz
                      </>
                    )}
                  </button>
                </div>
              </div>

              {activeSet && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3.5 dark:border-slate-800 dark:bg-slate-900">
                    <div>
                      <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                        {activeSet.bookTitle} — {activeSet.chapterTitle}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {QUESTION_TYPES.find((q) => q.id === activeSet.questionType)?.label} ·
                        Answered {activeSet.responses.length}/{activeSet.totalQuestions}
                      </p>
                    </div>
                    <div className="font-mono-num text-sm font-bold text-blue-700 dark:text-blue-400">
                      Score: {activeSet.score} / {activeSet.totalQuestions}
                    </div>
                  </div>

                  {activeSet.questions.map((q, idx) => {
                    const resp = activeSet.responses.find((r) => r.questionId === q.id);
                    const shuffledRights = q.matchPairs
                      ? [...q.matchPairs.map((p) => p.right)].sort()
                      : [];

                    return (
                      <div
                        key={q.id || idx}
                        className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <p className="text-sm font-semibold text-slate-900 dark:text-white">
                            {idx + 1}. {q.prompt}
                          </p>
                          <span className="shrink-0 font-mono-num text-xs text-blue-700 dark:text-blue-400">
                            Page {q.pageReference}
                          </span>
                        </div>

                        {(activeSet.questionType === 'mcq' ||
                          activeSet.questionType === 'true_false') &&
                          q.options && (
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                              {q.options.map((opt, optIdx) => {
                                const isPicked = resp?.selectedIndex === optIdx;
                                const isCorrectOpt = resp && q.correctOptionIndex === optIdx;
                                return (
                                  <button
                                    key={optIdx}
                                    type="button"
                                    disabled={Boolean(resp)}
                                    onClick={() => void handleCheckObjective(q, optIdx)}
                                    className={`rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors ${
                                      isCorrectOpt
                                        ? 'border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200'
                                        : isPicked && !resp?.isCorrect
                                          ? 'border-rose-500 bg-rose-50 text-rose-900 dark:bg-rose-950/50 dark:text-rose-200'
                                          : 'border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 dark:border-slate-700 dark:hover:bg-slate-800'
                                    }`}
                                  >
                                    {opt}
                                  </button>
                                );
                              })}
                            </div>
                          )}

                        {activeSet.questionType === 'fill_blank' && !resp && (
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={drafts[q.id] || ''}
                              onChange={(e) => setDrafts((d) => ({ ...d, [q.id]: e.target.value }))}
                              placeholder="Type the missing word..."
                              className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                            />
                            <button
                              type="button"
                              onClick={() => void handleCheckFillBlank(q)}
                              className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                            >
                              Check
                            </button>
                          </div>
                        )}

                        {activeSet.questionType === 'match' && q.matchPairs && (
                          <div className="space-y-2">
                            {q.matchPairs.map((pair, pIdx) => (
                              <div key={pIdx} className="grid grid-cols-1 gap-2 sm:grid-cols-2 items-center">
                                <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                                  {pair.left}
                                </div>
                                <select
                                  disabled={Boolean(resp)}
                                  value={matchDrafts[q.id]?.[pair.left] || ''}
                                  onChange={(e) =>
                                    setMatchDrafts((prev) => ({
                                      ...prev,
                                      [q.id]: { ...(prev[q.id] || {}), [pair.left]: e.target.value },
                                    }))
                                  }
                                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                >
                                  <option value="">Select matching statement...</option>
                                  {shuffledRights.map((rVal, rIdx) => (
                                    <option key={rIdx} value={rVal}>
                                      {rVal}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            ))}
                            {!resp && (
                              <button
                                type="button"
                                onClick={() => void handleCheckMatch(q)}
                                className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                              >
                                Check Matches
                              </button>
                            )}
                          </div>
                        )}

                        {(activeSet.questionType === 'short' ||
                          activeSet.questionType === 'long' ||
                          activeSet.questionType === 'important_exam') &&
                          !resp && (
                            <div className="space-y-2">
                              <textarea
                                rows={activeSet.questionType === 'short' ? 2 : 4}
                                value={drafts[q.id] || ''}
                                onChange={(e) => setDrafts((d) => ({ ...d, [q.id]: e.target.value }))}
                                placeholder="Write your answer in your own words..."
                                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                              />
                              <button
                                type="button"
                                disabled={!(drafts[q.id] || '').trim()}
                                onClick={() => void handleCheckWritten(q)}
                                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                              >
                                Check My Answer
                              </button>
                            </div>
                          )}

                        {resp && (
                          <div
                            className={`rounded-lg border p-3.5 text-xs space-y-1.5 ${
                              resp.isCorrect
                                ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-100'
                                : 'border-amber-200 bg-amber-50/70 text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100'
                            }`}
                          >
                            <div className="flex items-center justify-between font-semibold">
                              <span className="flex items-center gap-1.5">
                                {resp.isCorrect ? (
                                  <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                                ) : (
                                  <XCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                                )}
                                {resp.feedback}
                              </span>
                              <span className="font-mono-num">{resp.score}/10</span>
                            </div>
                            {resp.tip && <p className="opacity-90">Tip: {resp.tip}</p>}
                            <p className="pt-1 border-t border-current/10 whitespace-pre-wrap">
                              <strong>Textbook Model Answer:</strong> {q.modelAnswer}
                            </p>
                            <p className="opacity-85">
                              <strong>Source (Page {q.pageReference}):</strong> {q.explanation}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {practiceSets.length > 0 && (
                <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                  <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    Saved Practice Sets ({practiceSets.length})
                  </h2>
                  <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                    {practiceSets.slice(0, 8).map((s) => (
                      <div key={s.id} className="flex items-center justify-between py-2.5 gap-2">
                        <button
                          type="button"
                          onClick={() => setActiveSet(s)}
                          className="min-w-0 flex-1 text-left hover:text-blue-700"
                        >
                          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {s.bookTitle} · {s.chapterTitle}
                          </p>
                          <p className="text-xs text-slate-500">
                            {QUESTION_TYPES.find((t) => t.id === s.questionType)?.label} · {s.status}
                          </p>
                        </button>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono-num text-xs font-bold text-blue-700 dark:text-blue-400">
                            {s.score}/{s.totalQuestions}
                          </span>
                          {effectiveRole === 'parent' && (
                            <button
                              type="button"
                              onClick={() => {
                                void deletePracticeSet(s.id);
                                if (activeSet?.id === s.id) setActiveSet(null);
                              }}
                              className="rounded p-1 text-slate-400 hover:text-rose-600"
                              title="Delete practice set"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: DETECTED PAGE 1, 2, 3... TEXT VIEW */}
          {hubTab === 'pages' && (
            <div className="space-y-3">
              {detectedPages
                .filter((pg) => pageFilter === 'all' || pg.pageNumber === pageFilter)
                .map((pg) => (
                  <article
                    key={pg.pageNumber}
                    className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                      <div>
                        <p className="font-mono-num text-xs font-bold text-blue-700 dark:text-blue-400">
                          Page {pg.pageNumber} (पृष्ठ {pg.pageNumber})
                          {pg.printedPageNumber !== null ? ` · Printed Page ${pg.printedPageNumber}` : ''}
                          {' · '}
                          {pg.wordCount} words
                        </p>
                        <h3 className="mt-0.5 font-display text-sm font-bold text-slate-900 dark:text-white">
                          {pg.heading}
                        </h3>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setPageFilter(pg.pageNumber);
                            setHubTab('bank');
                          }}
                          className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300"
                        >
                          View Page {pg.pageNumber} Q&amp;As
                        </button>
                        <button
                          type="button"
                          onClick={() => openBookReader(selectedBook.id, pg.pageNumber)}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          Open PDF Page
                        </button>
                      </div>
                    </div>
                    <div className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                      {pg.text || 'No embedded text found on this page yet.'}
                    </div>
                  </article>
                ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};
