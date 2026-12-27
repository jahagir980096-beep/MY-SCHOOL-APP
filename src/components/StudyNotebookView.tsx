import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  BookmarkPlus,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FilePlus2,
  FileText,
  Headphones,
  HelpCircle,
  Layers,
  ListChecks,
  Loader2,
  MessageSquareText,
  Mic,
  MicOff,
  NotebookPen,
  Play,
  Plus,
  RefreshCw,
  RotateCw,
  Send,
  Sparkles,
  Square,
  StickyNote,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import { dbGetByIndex, getActiveLocalDbScope } from '../lib/localDb';
import { NEPAL_CDC_GRADE1_CHAPTERS, NEPAL_CDC_SUBJECTS } from '../lib/nepalCdcGrade1Data';
import {
  getVoiceState,
  speakTextHybrid,
  startHybridVoiceListening,
  stopHybridVoiceListening,
  stopSpeaking,
  subscribeVoiceState,
  type VoiceMicSession,
  type VoicePlaybackState,
} from '../lib/voiceAndAi';
import {
  answerNotebookLocally,
  generateNotebookStudioLocally,
} from '../lib/localNotebookEngine';
import type { Book, TextChunk } from '../types';

type NotebookLang = 'ne' | 'en' | 'ur';
type StudioMode = 'study_guide' | 'summary' | 'faq' | 'flashcards' | 'quiz' | 'podcast' | 'notes';
type MobilePane = 'sources' | 'chat' | 'studio';

interface NotebookSource {
  id: string;
  title: string;
  kind: 'note' | 'file' | 'book' | 'cdc';
  content: string;
  selected: boolean;
  createdAt: number;
}

interface CitationRef {
  sourceIndex: number;
  sourceTitle: string;
  quote: string;
}

interface NotebookMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  citations?: CitationRef[];
  followUps?: string[];
  mode?: 'online_ai' | 'local_offline';
  createdAt: number;
}

interface NotebookNote {
  id: string;
  title: string;
  content: string;
  createdAt: number;
}

interface StudyGuideResult {
  title: string;
  overview: string;
  keyPoints: string[];
  keyTerms: Array<{ term: string; definition: string }>;
  examTips: string[];
}

interface FaqResult {
  title: string;
  items: Array<{ question: string; answer: string; sourceIndex: number }>;
}

interface FlashcardsResult {
  title: string;
  cards: Array<{ front: string; back: string; sourceIndex: number }>;
}

interface QuizResult {
  title: string;
  questions: Array<{
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
    sourceIndex: number;
  }>;
}

interface PodcastResult {
  title: string;
  summary: string;
  turns: Array<{
    speaker: string;
    speakerName: string;
    text: string;
  }>;
}

interface StudioOutputs {
  study_guide?: StudyGuideResult;
  summary?: StudyGuideResult;
  faq?: FaqResult;
  flashcards?: FlashcardsResult;
  quiz?: QuizResult;
  podcast?: PodcastResult;
}

interface StudyNotebook {
  id: string;
  title: string;
  sources: NotebookSource[];
  messages: NotebookMessage[];
  notes: NotebookNote[];
  studio: StudioOutputs;
  updatedAt: number;
}

function getStorageKey(): string {
  return `mss_study_notebooks_v1_${getActiveLocalDbScope()}`;
}

function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).length;
}

function createEmptyNotebook(title: string): StudyNotebook {
  return {
    id: `nb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title,
    sources: [],
    messages: [],
    notes: [],
    studio: {},
    updatedAt: Date.now(),
  };
}

function loadNotebooks(): StudyNotebook[] {
  try {
    const raw = localStorage.getItem(getStorageKey());
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveNotebooks(list: StudyNotebook[]): void {
  try {
    localStorage.setItem(getStorageKey(), JSON.stringify(list.slice(0, 20)));
  } catch {
    // ignore storage quota errors
  }
}

function buildStarterNotebook(lang: NotebookLang): StudyNotebook {
  const sampleChapter = NEPAL_CDC_GRADE1_CHAPTERS[0];
  const sampleText = sampleChapter
    ? [
        `${sampleChapter.titleNe} (${sampleChapter.titleEn})`,
        sampleChapter.lessonTextNe,
        sampleChapter.explanationNe,
        sampleChapter.lessonTextEn,
        sampleChapter.explanationEn,
        sampleChapter.keyWords.map((k) => `${k.word}: ${k.meaningNe} (${k.meaningEn})`).join('. '),
      ]
        .filter(Boolean)
        .join('\n\n')
    : 'MY SMART SCHOOL helps students learn Nepali, English, Math, Science, Computer, and Islamic Studies with easy explanations and interactive practice.';

  return {
    id: `nb_starter_${Date.now()}`,
    title:
      lang === 'en'
        ? 'My First Study Notebook'
        : lang === 'ur'
          ? 'میری پہلی اسٹڈی نوٹ بک'
          : 'मेरो पहिलो अध्ययन नोटबुक',
    sources: [
      {
        id: `src_starter_${Date.now()}`,
        title: sampleChapter ? `${sampleChapter.titleNe} (${sampleChapter.titleEn})` : 'Starter Lesson',
        kind: 'cdc',
        content: sampleText,
        selected: true,
        createdAt: Date.now(),
      },
    ],
    messages: [],
    notes: [],
    studio: {},
    updatedAt: Date.now(),
  };
}

export const StudyNotebookView: React.FC = () => {
  const { preferredLanguage, books, showToast } = useSchool();
  const initialLang: NotebookLang =
    preferredLanguage === 'en' || preferredLanguage === 'ur' ? preferredLanguage : 'ne';

  const tr = useCallback(
    (ne: string, en: string, ur?: string) => {
      if (preferredLanguage === 'en') return en;
      if (preferredLanguage === 'ur') return ur || en;
      return ne;
    },
    [preferredLanguage]
  );

  const [initialState] = useState<{ list: StudyNotebook[]; firstId: string }>(() => {
    const existing = loadNotebooks();
    const list = existing.length > 0 ? existing : [buildStarterNotebook(initialLang)];
    return { list, firstId: list[0]?.id || '' };
  });
  const [notebooks, setNotebooks] = useState<StudyNotebook[]>(initialState.list);
  const [activeNotebookId, setActiveNotebookId] = useState<string>(initialState.firstId);
  const [outputLang, setOutputLang] = useState<NotebookLang>(initialLang);
  const [mobilePane, setMobilePane] = useState<MobilePane>('chat');

  // Keep activeNotebookId valid whenever list changes
  const activeNotebook = useMemo(() => {
    return notebooks.find((n) => n.id === activeNotebookId) || notebooks[0] || null;
  }, [notebooks, activeNotebookId]);

  useEffect(() => {
    if (activeNotebook && activeNotebook.id !== activeNotebookId) {
      setActiveNotebookId(activeNotebook.id);
    }
  }, [activeNotebook, activeNotebookId]);

  useEffect(() => {
    const timer = window.setTimeout(() => saveNotebooks(notebooks), 220);
    return () => window.clearTimeout(timer);
  }, [notebooks]);

  // Reload isolated notebooks if user account scope changes
  const lastScopeRef = useRef(getActiveLocalDbScope());
  useEffect(() => {
    const currentScope = getActiveLocalDbScope();
    if (currentScope !== lastScopeRef.current) {
      lastScopeRef.current = currentScope;
      const loaded = loadNotebooks();
      const next = loaded.length > 0 ? loaded : [buildStarterNotebook(initialLang)];
      setNotebooks(next);
      setActiveNotebookId(next[0].id);
    }
  }, [initialLang]);

  const updateActiveNotebook = useCallback(
    (updater: (nb: StudyNotebook) => StudyNotebook) => {
      setNotebooks((prev) =>
        prev.map((nb) => {
          if (nb.id !== (activeNotebook?.id || '')) return nb;
          return { ...updater(nb), updatedAt: Date.now() };
        })
      );
    },
    [activeNotebook?.id]
  );

  // Add Source Drawer / Modal state
  const [addSourceMode, setAddSourceMode] = useState<'none' | 'note' | 'library'>('none');
  const [newSourceTitle, setNewSourceTitle] = useState('');
  const [newSourceContent, setNewSourceContent] = useState('');
  const [previewSource, setPreviewSource] = useState<NotebookSource | null>(null);
  const [loadingBookId, setLoadingBookId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Notebook Title editing
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');

  // Chat state
  const [questionInput, setQuestionInput] = useState('');
  const [asking, setAsking] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [activeCitationQuote, setActiveCitationQuote] = useState<CitationRef | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  // Voice & TTS state
  const [voiceState, setVoiceState] = useState<VoicePlaybackState>(() => getVoiceState());
  const micRef = useRef<VoiceMicSession | null>(null);
  const [listening, setListening] = useState(false);

  // Podcast Audio Overview sequential playback state
  const [podcastPlaying, setPodcastPlaying] = useState(false);
  const [podcastTurnIndex, setPodcastTurnIndex] = useState<number>(-1);
  const podcastCancelRef = useRef(false);

  // Studio pane state
  const [activeStudioTab, setActiveStudioTab] = useState<StudioMode>('study_guide');
  const [studioLoadingMode, setStudioLoadingMode] = useState<StudioMode | null>(null);
  const [studioError, setStudioError] = useState<string | null>(null);

  // Flashcards interactive state
  const [cardIndex, setCardIndex] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);

  // Quiz interactive state
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  // Manual Note state
  const [manualNoteTitle, setManualNoteTitle] = useState('');
  const [manualNoteText, setManualNoteText] = useState('');

  useEffect(() => {
    const unsub = subscribeVoiceState(setVoiceState);
    return () => {
      unsub();
      podcastCancelRef.current = true;
      stopSpeaking();
      stopHybridVoiceListening();
    };
  }, []);

  const selectedSources = useMemo(() => {
    return (activeNotebook?.sources || []).filter((s) => s.selected && s.content.trim().length > 0);
  }, [activeNotebook?.sources]);

  const totalSelectedWords = useMemo(() => {
    return selectedSources.reduce((acc, s) => acc + countWords(s.content), 0);
  }, [selectedSources]);

  const apiSourcesPayload = useMemo(() => {
    return selectedSources.slice(0, 8).map((s) => ({
      title: s.title,
      content: s.content.slice(0, 2600),
    }));
  }, [selectedSources]);

  useEffect(() => {
    chatScrollRef.current?.scrollTo({
      top: chatScrollRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [activeNotebook?.messages.length, asking]);

  // Notebook management
  const handleCreateNotebook = () => {
    const title = tr(
      `नयाँ नोटबुक ${notebooks.length + 1}`,
      `Study Notebook ${notebooks.length + 1}`,
      `نئی نوٹ بک ${notebooks.length + 1}`
    );
    const created = createEmptyNotebook(title);
    setNotebooks((prev) => [created, ...prev]);
    setActiveNotebookId(created.id);
    setAddSourceMode('none');
    setActiveCitationQuote(null);
    setQuizAnswers({});
    setQuizSubmitted(false);
    setCardIndex(0);
    setCardFlipped(false);
    showToast(tr('नयाँ नोटबुक बन्यो!', 'New notebook created!', 'نئی نوٹ بک بن گئی!'));
  };

  const handleDeleteNotebook = () => {
    if (!activeNotebook) return;
    if (notebooks.length === 1) {
      const fresh = createEmptyNotebook(tr('मेरो अध्ययन नोटबुक', 'My Study Notebook', 'میری اسٹڈی نوٹ بک'));
      setNotebooks([fresh]);
      setActiveNotebookId(fresh.id);
      return;
    }
    const next = notebooks.filter((n) => n.id !== activeNotebook.id);
    setNotebooks(next);
    setActiveNotebookId(next[0].id);
  };

  // Source management
  const handleAddTextSource = (e: React.FormEvent) => {
    e.preventDefault();
    const content = newSourceContent.trim();
    if (!content) return;
    const title =
      newSourceTitle.trim() ||
      tr(
        `नोट स्रोत ${(activeNotebook?.sources.length || 0) + 1}`,
        `Note Source ${(activeNotebook?.sources.length || 0) + 1}`
      );
    const src: NotebookSource = {
      id: `src_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: title.slice(0, 140),
      kind: 'note',
      content: content.slice(0, 18000),
      selected: true,
      createdAt: Date.now(),
    };
    updateActiveNotebook((nb) => ({ ...nb, sources: [...nb.sources, src] }));
    setNewSourceTitle('');
    setNewSourceContent('');
    setAddSourceMode('none');
    showToast(tr('स्रोत थपियो!', 'Source added!', 'ماخذ شامل ہو گیا!'));
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 1_500_000) {
      showToast(tr('फाइल साइज १.५ MB भन्दा कम राख्नुहोस्।', 'Please pick a text file under 1.5 MB.'));
      return;
    }
    try {
      const text = (await file.text()).trim();
      if (!text) {
        showToast(tr('फाइल खाली छ।', 'The selected file is empty.'));
        return;
      }
      const src: NotebookSource = {
        id: `src_file_${Date.now()}`,
        title: file.name.slice(0, 140),
        kind: 'file',
        content: text.slice(0, 18000),
        selected: true,
        createdAt: Date.now(),
      };
      updateActiveNotebook((nb) => ({ ...nb, sources: [...nb.sources, src] }));
      showToast(tr(`"${file.name}" स्रोत थपियो!`, `Added "${file.name}" as source!`));
    } catch {
      showToast(tr('फाइल पढ्न सकिएन। कृपया .txt वा .md फाइल छान्नुहोस्।', 'Could not read file. Use .txt or .md files.'));
    }
  };

  const handleAddBookSource = async (book: Book) => {
    setLoadingBookId(book.id);
    try {
      const chunks = await dbGetByIndex<TextChunk>('chunks', 'by_bookId', book.id).catch(() => []);
      const combined = chunks
        .slice(0, 20)
        .map((c) => c.text)
        .join('\n\n')
        .trim();
      const content =
        combined ||
        `${book.title} — ${book.subjectName}. Total pages: ${book.totalPages}. (Open this PDF in Reader to extract more page text.)`;
      const src: NotebookSource = {
        id: `src_book_${book.id}_${Date.now()}`,
        title: `${book.title} (${book.subjectName})`.slice(0, 140),
        kind: 'book',
        content: content.slice(0, 18000),
        selected: true,
        createdAt: Date.now(),
      };
      updateActiveNotebook((nb) => ({ ...nb, sources: [...nb.sources, src] }));
      setAddSourceMode('none');
      showToast(tr('किताब स्रोत थपियो!', 'Book added as source!'));
    } finally {
      setLoadingBookId(null);
    }
  };

  const handleAddCdcChapterSource = (chapterId: string) => {
    const ch = NEPAL_CDC_GRADE1_CHAPTERS.find((c) => c.id === chapterId);
    if (!ch) return;
    const subj = NEPAL_CDC_SUBJECTS.find((s) => s.id === ch.subjectId);
    const content = [
      `${ch.titleNe} (${ch.titleEn}) — ${subj?.nameNe || ''}`,
      ch.lessonTextNe,
      ch.explanationNe,
      ch.lessonTextEn,
      ch.explanationEn,
      ch.keyWords.map((k) => `${k.word}: ${k.meaningNe} (${k.meaningEn})`).join('. '),
    ]
      .filter(Boolean)
      .join('\n\n');
    const src: NotebookSource = {
      id: `src_cdc_${ch.id}_${Date.now()}`,
      title: `${ch.titleNe} (${ch.titleEn})`.slice(0, 140),
      kind: 'cdc',
      content,
      selected: true,
      createdAt: Date.now(),
    };
    updateActiveNotebook((nb) => ({ ...nb, sources: [...nb.sources, src] }));
    setAddSourceMode('none');
    showToast(tr('पाठ स्रोत थपियो!', 'Chapter added as source!'));
  };

  // Grounded Q&A (Online fast AI with 10s timeout -> instant Offline Smart fallback)
  const handleAskQuestion = async (overrideQuestion?: string) => {
    const q = (overrideQuestion ?? questionInput).trim();
    if (!q || asking) return;
    if (selectedSources.length === 0) {
      setChatError(
        tr(
          'पहिले बायाँ तर्फबाट कम्तीमा १ स्रोत थप्नुहोस् वा छान्नुहोस्।',
          'Please add and check at least 1 source on the left first.',
          'پہلے کم از کم ایک ماخذ شامل اور منتخب کریں۔'
        )
      );
      return;
    }

    setChatError(null);
    setActiveCitationQuote(null);
    if (!overrideQuestion) setQuestionInput('');

    const userMsg: NotebookMessage = {
      id: `m_u_${Date.now()}`,
      role: 'user',
      text: q,
      createdAt: Date.now(),
    };
    const historyPayload = (activeNotebook?.messages || []).slice(-6).map((m) => ({
      role: m.role,
      text: m.text.slice(0, 400),
    }));

    updateActiveNotebook((nb) => ({ ...nb, messages: [...nb.messages, userMsg] }));
    setAsking(true);

    const runLocalFallback = () => {
      const local = answerNotebookLocally({
        question: q,
        language: outputLang,
        sources: apiSourcesPayload,
      });
      const aiMsg: NotebookMessage = {
        id: `m_a_${Date.now()}`,
        role: 'assistant',
        text: local.answer,
        citations: local.citations,
        followUps: local.followUpQuestions,
        mode: 'local_offline',
        createdAt: Date.now(),
      };
      updateActiveNotebook((nb) => ({ ...nb, messages: [...nb.messages, aiMsg] }));
    };

    try {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        runLocalFallback();
        return;
      }

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 10_000);
      try {
        const res = await fetch('/api/notebook/ask', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            question: q,
            language: outputLang,
            sources: apiSourcesPayload,
            history: historyPayload,
          }),
        });
        const contentType = res.headers.get('content-type') || '';
        const data = contentType.includes('application/json')
          ? ((await res.json().catch(() => ({}))) as {
              ok?: boolean;
              answer?: string;
              citations?: CitationRef[];
              followUpQuestions?: string[];
              error?: string;
            })
          : {};
        if (!res.ok || !data.answer) {
          runLocalFallback();
          return;
        }

        const aiMsg: NotebookMessage = {
          id: `m_a_${Date.now()}`,
          role: 'assistant',
          text: data.answer,
          citations: Array.isArray(data.citations) ? data.citations : [],
          followUps: Array.isArray(data.followUpQuestions) ? data.followUpQuestions : [],
          mode: 'online_ai',
          createdAt: Date.now(),
        };
        updateActiveNotebook((nb) => ({ ...nb, messages: [...nb.messages, aiMsg] }));
      } finally {
        window.clearTimeout(timeoutId);
      }
    } catch {
      runLocalFallback();
    } finally {
      setAsking(false);
    }
  };

  // Voice input
  const toggleMic = async () => {
    if (listening) {
      setListening(false);
      stopHybridVoiceListening();
      micRef.current = null;
      return;
    }
    setListening(true);
    try {
      micRef.current = await startHybridVoiceListening({
        language: outputLang === 'en' ? 'en' : 'ne',
        onTranscript: (text) => {
          setQuestionInput((prev) => (prev ? `${prev} ${text}` : text).trim());
        },
        onError: (msg) => {
          setChatError(msg);
          setListening(false);
        },
        onEnd: () => {
          setListening(false);
          micRef.current = null;
        },
      });
    } catch {
      setListening(false);
    }
  };

  // Studio generator (Online fast AI with 11s timeout -> instant Offline Smart fallback)
  const handleGenerateStudio = async (mode: Exclude<StudioMode, 'notes'>) => {
    if (selectedSources.length === 0) {
      setStudioError(
        tr(
          'पहिले कम्तीमा १ स्रोत छान्नुहोस्।',
          'Please select at least 1 source first.',
          'پہلے کم از کم ایک ماخذ منتخب کریں۔'
        )
      );
      setActiveStudioTab(mode);
      return;
    }

    setActiveStudioTab(mode);
    setStudioError(null);
    setStudioLoadingMode(mode);
    if (mode === 'flashcards') {
      setCardIndex(0);
      setCardFlipped(false);
    }
    if (mode === 'quiz') {
      setQuizAnswers({});
      setQuizSubmitted(false);
    }

    const applyStudioResult = (payload: unknown, isOffline: boolean) => {
      updateActiveNotebook((nb) => ({
        ...nb,
        studio: {
          ...nb.studio,
          [mode]: payload,
        },
      }));
      showToast(
        mode === 'podcast'
          ? isOffline
            ? tr('पोडकास्ट (अफलाइन स्मार्ट) तयार भयो!', 'Audio Overview ready (Offline Smart Mode)!')
            : tr('अडियो पोडकास्ट तयार भयो! प्ले थिच्नुहोस्।', 'Audio Overview ready! Press Play.')
          : isOffline
            ? tr('स्टुडियो सामग्री (अफलाइन स्मार्ट) तयार भयो!', 'Studio ready (Offline Smart Mode)!')
            : tr('स्टुडियो सामग्री तयार भयो!', 'Studio output ready!')
      );
    };

    const runLocalStudio = () => {
      const localData = generateNotebookStudioLocally({
        mode,
        language: outputLang,
        sources: apiSourcesPayload,
      });
      applyStudioResult(localData, true);
    };

    try {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        runLocalStudio();
        return;
      }

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 11_000);
      try {
        const res = await fetch('/api/notebook/studio', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            mode,
            language: outputLang,
            sources: apiSourcesPayload,
          }),
        });
        const contentType = res.headers.get('content-type') || '';
        const data = contentType.includes('application/json')
          ? ((await res.json().catch(() => ({}))) as {
              ok?: boolean;
              data?: unknown;
              error?: string;
            })
          : {};
        if (!res.ok || !data.ok || !data.data) {
          runLocalStudio();
          return;
        }
        applyStudioResult(data.data, false);
      } finally {
        window.clearTimeout(timeoutId);
      }
    } catch {
      runLocalStudio();
    } finally {
      setStudioLoadingMode(null);
    }
  };

  // Podcast sequential 2-speaker playback using existing expressive Gemini TTS
  const stopPodcastPlayback = useCallback(() => {
    podcastCancelRef.current = true;
    setPodcastPlaying(false);
    setPodcastTurnIndex(-1);
    stopSpeaking();
  }, []);

  const playPodcastTurns = async (startFrom = 0) => {
    const turns = activeNotebook?.studio.podcast?.turns || [];
    if (turns.length === 0) return;

    podcastCancelRef.current = false;
    setPodcastPlaying(true);

    for (let i = startFrom; i < turns.length; i += 1) {
      if (podcastCancelRef.current) break;
      const turn = turns[i];
      setPodcastTurnIndex(i);
      const isSpeakerB = turn.speaker.toUpperCase() === 'B';
      await speakTextHybrid({
        text: turn.text,
        language: outputLang === 'en' ? 'en' : outputLang === 'ur' ? 'ur' : 'ne',
        activeId: `nb_pod_${i}`,
        voiceName: isSpeakerB ? 'Puck' : 'Kore',
      });
      if (podcastCancelRef.current) break;
      await new Promise((r) => setTimeout(r, 180));
    }

    if (!podcastCancelRef.current) {
      setPodcastPlaying(false);
      setPodcastTurnIndex(-1);
    }
  };

  // Pin note helper
  const pinToNotes = (title: string, content: string) => {
    const note: NotebookNote = {
      id: `note_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      title: title.slice(0, 90),
      content: content.slice(0, 4000),
      createdAt: Date.now(),
    };
    updateActiveNotebook((nb) => ({ ...nb, notes: [note, ...nb.notes] }));
    setActiveStudioTab('notes');
    showToast(tr('नोटमा सेभ भयो!', 'Saved to Notes!', 'نوٹس میں محفوظ ہو گیا!'));
  };

  // Render clickable [1][2] inline citations inside assistant message
  const renderMessageWithCitations = (msg: NotebookMessage) => {
    const parts = msg.text.split(/(\[\d+\])/g);
    return (
      <div className="space-y-2.5">
        <p className="whitespace-pre-wrap text-[13.5px] leading-relaxed text-[#181C1B] dark:text-[#DFE3E1]">
          {parts.map((part, i) => {
            const match = part.match(/^\[(\d+)\]$/);
            if (!match) return <React.Fragment key={i}>{part}</React.Fragment>;
            const idx = Number(match[1]);
            const cit = msg.citations?.find((c) => c.sourceIndex === idx);
            return (
              <button
                key={i}
                type="button"
                onClick={() => {
                  if (cit) {
                    setActiveCitationQuote(cit);
                  } else {
                    const src = selectedSources[idx - 1];
                    if (src) {
                      setActiveCitationQuote({
                        sourceIndex: idx,
                        sourceTitle: src.title,
                        quote: src.content.slice(0, 220),
                      });
                    }
                  }
                }}
                title={cit ? `${cit.sourceTitle}: ${cit.quote}` : `Source ${idx}`}
                className="mx-0.5 inline-flex h-5 min-w-[20px] items-center justify-center rounded-md bg-[#005F56]/12 px-1 text-[11px] font-bold text-[#005F56] align-middle transition hover:bg-[#005F56] hover:text-white dark:bg-[#7DD6C9]/20 dark:text-[#7DD6C9] dark:hover:bg-[#7DD6C9] dark:hover:text-[#003732]"
              >
                {idx}
              </button>
            );
          })}
        </p>

        {msg.citations && msg.citations.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {Array.from(new Map(msg.citations.map((c) => [c.sourceIndex, c])).values()).map((c) => (
              <button
                key={c.sourceIndex}
                type="button"
                onClick={() => setActiveCitationQuote(c)}
                className="inline-flex max-w-full items-center gap-1 rounded-lg border border-[#BDC9C6]/80 bg-white px-2 py-0.5 text-[11px] font-medium text-[#3E4947] transition hover:border-[#005F56] hover:text-[#005F56] dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-[#BDC9C6]"
              >
                <span className="font-mono-num font-bold text-[#005F56] dark:text-[#7DD6C9]">
                  [{c.sourceIndex}]
                </span>
                <span className="truncate max-w-[160px]">{c.sourceTitle}</span>
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          {msg.mode && (
            <span
              className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                msg.mode === 'online_ai'
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                  : 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
              }`}
            >
              {msg.mode === 'online_ai'
                ? tr('अनलाइन AI', 'Online AI', 'آن لائن AI')
                : tr('अफलाइन स्मार्ट', 'Offline Smart', 'آف لائن سمارٹ')}
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              void speakTextHybrid({
                text: msg.text.replace(/\[\d+\]/g, ''),
                language: outputLang === 'en' ? 'en' : outputLang === 'ur' ? 'ur' : 'ne',
                activeId: `nb_msg_${msg.id}`,
                voiceName: 'Kore',
              });
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-[#BDC9C6]/70 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#3E4947] transition hover:border-[#005F56] hover:text-[#005F56] dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-[#BDC9C6]"
          >
            {voiceState.activeId === `nb_msg_${msg.id}` && voiceState.isSpeaking ? (
              <>
                <VolumeX className="h-3.5 w-3.5" />
                <span>{tr('रोक्नुहोस्', 'Stop')}</span>
              </>
            ) : (
              <>
                <Volume2 className="h-3.5 w-3.5" />
                <span>{tr('सुन्नुहोस्', 'Listen')}</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => pinToNotes(tr('बचत गरिएको उत्तर', 'Saved Answer'), msg.text)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#BDC9C6]/70 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#3E4947] transition hover:border-[#005F56] hover:text-[#005F56] dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-[#BDC9C6]"
          >
            <BookmarkPlus className="h-3.5 w-3.5" />
            <span>{tr('नोटमा राख्नुहोस्', 'Save to Note')}</span>
          </button>
        </div>

        {msg.followUps && msg.followUps.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {msg.followUps.map((fq, idx) => (
              <button
                key={idx}
                type="button"
                disabled={asking}
                onClick={() => void handleAskQuestion(fq)}
                className="rounded-xl border border-[#005F56]/25 bg-[#005F56]/5 px-2.5 py-1 text-left text-[11px] font-semibold text-[#005F56] transition hover:bg-[#005F56]/12 disabled:opacity-50 dark:border-[#7DD6C9]/30 dark:bg-[#005F56]/20 dark:text-[#7DD6C9]"
              >
                {fq}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  const starterChips = [
    tr('यी स्रोतहरूको सरल सारांश दिनुहोस्', 'Summarize all selected sources simply', 'منتخب ماخذ کا آسان خلاصہ دیں'),
    tr('परीक्षामा आउन सक्ने मुख्य प्रश्नहरू लेख्नुहोस्', 'List likely exam questions from these sources', 'امتحان کے اہم سوالات لکھیں'),
    tr('मुख्य शब्दहरू र अर्थ सरल भाषामा बुझाउनुहोस्', 'Explain key terms with simple examples', 'اہم الفاظ آسان مثالوں کے ساتھ سمجھائیں'),
    tr('सबैभन्दा महत्त्वपूर्ण ५ बुँदा निकाल्नुहोस्', 'Give the top 5 key takeaways', '5 سب سے اہم نکات بتائیں'),
  ];

  const studyData = activeNotebook?.studio.study_guide;
  const summaryData = activeNotebook?.studio.summary;
  const faqData = activeNotebook?.studio.faq;
  const flashcardsData = activeNotebook?.studio.flashcards;
  const quizData = activeNotebook?.studio.quiz;
  const podcastData = activeNotebook?.studio.podcast;

  return (
    <div className="mx-auto flex max-w-[1480px] flex-col gap-3 pb-4">
      {/* Top Notebook Bar */}
      <section className="rounded-2xl border border-[#BDC9C6]/80 bg-white px-4 py-3 shadow-xs dark:border-[#3E4947] dark:bg-[#181C1B]">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#005F56] text-white dark:bg-[#7DD6C9] dark:text-[#003732]">
              <NotebookPen className="h-5 w-5" />
            </div>

            {editingTitle && activeNotebook ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const clean = titleDraft.trim();
                  if (clean) updateActiveNotebook((nb) => ({ ...nb, title: clean.slice(0, 80) }));
                  setEditingTitle(false);
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  autoFocus
                  value={titleDraft}
                  onChange={(e) => setTitleDraft(e.target.value)}
                  className="min-h-[34px] rounded-lg border border-[#005F56] bg-white px-2.5 text-sm font-bold outline-none dark:bg-[#1C2120]"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#005F56] p-1.5 text-white dark:bg-[#7DD6C9] dark:text-[#003732]"
                >
                  <Check className="h-4 w-4" />
                </button>
              </form>
            ) : (
              <div className="flex items-center gap-2">
                <select
                  aria-label="Select Notebook"
                  value={activeNotebook?.id || ''}
                  onChange={(e) => {
                    stopPodcastPlayback();
                    setActiveNotebookId(e.target.value);
                    setActiveCitationQuote(null);
                  }}
                  className="min-h-[36px] max-w-[240px] rounded-xl border border-[#BDC9C6] bg-[#F6FAF8] px-2.5 text-sm font-bold text-[#181C1B] outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-white"
                >
                  {notebooks.map((nb) => (
                    <option key={nb.id} value={nb.id}>
                      {nb.title}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    setTitleDraft(activeNotebook?.title || '');
                    setEditingTitle(true);
                  }}
                  title={tr('नाम बदल्नुहोस्', 'Rename')}
                  className="rounded-lg border border-[#BDC9C6] px-2 py-1.5 text-[11px] font-semibold text-[#3E4947] hover:bg-[#EBEFED] dark:border-[#3E4947] dark:text-[#BDC9C6]"
                >
                  {tr('नाम', 'Rename')}
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <select
              aria-label="Output Language"
              value={outputLang}
              onChange={(e) => setOutputLang(e.target.value as NotebookLang)}
              className="min-h-[36px] rounded-xl border border-[#BDC9C6] bg-white px-2.5 text-xs font-semibold outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C2120]"
            >
              <option value="ne">नेपाली (Nepali)</option>
              <option value="en">English</option>
              <option value="ur">اردو (Urdu)</option>
            </select>
            <button
              type="button"
              onClick={handleCreateNotebook}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-[#005F56] px-3 text-xs font-bold text-white transition hover:bg-[#004A43] dark:bg-[#7DD6C9] dark:text-[#003732]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{tr('नयाँ', 'New')}</span>
            </button>
            <button
              type="button"
              onClick={handleDeleteNotebook}
              title={tr('नोटबुक हटाउनुहोस्', 'Delete Notebook')}
              className="inline-flex min-h-[36px] items-center rounded-xl border border-rose-200 px-2.5 text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-300 dark:hover:bg-rose-950/40"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Mobile 3-Tab Switch */}
        <div className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-[#EBEFED] p-1 lg:hidden dark:bg-[#262B2A]">
          {(
            [
              { id: 'sources' as const, label: `${tr('स्रोत', 'Sources')} (${selectedSources.length})`, icon: BookOpen },
              { id: 'chat' as const, label: tr('प्रश्नोत्तर', 'Chat'), icon: MessageSquareText },
              { id: 'studio' as const, label: tr('स्टुडियो', 'Studio'), icon: Sparkles },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = mobilePane === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setMobilePane(t.id)}
                className={`flex min-h-[36px] items-center justify-center gap-1 rounded-lg px-2 text-xs font-bold transition ${
                  active
                    ? 'bg-white text-[#005F56] shadow-xs dark:bg-[#181C1B] dark:text-[#7DD6C9]'
                    : 'text-[#45645F] dark:text-[#889390]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{t.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main 3-Pane NotebookLM Workspace */}
      <div className="grid grid-cols-1 gap-3 lg:min-h-[680px] lg:grid-cols-12">
        {/* ================================================================= */}
        {/* LEFT PANE: SOURCES                                                */}
        {/* ================================================================= */}
        <aside
          className={`${
            mobilePane === 'sources' ? 'flex' : 'hidden'
          } flex-col rounded-2xl border border-[#BDC9C6]/80 bg-white dark:border-[#3E4947] dark:bg-[#181C1B] lg:col-span-3 lg:flex lg:max-h-[calc(100dvh-180px)]`}
        >
          <div className="flex items-center justify-between border-b border-[#BDC9C6]/60 px-3.5 py-3 dark:border-[#3E4947]">
            <div>
              <h2 className="font-display text-sm font-bold text-[#181C1B] dark:text-white">
                {tr('स्रोतहरू (Sources)', 'Sources', 'ماخذ')}
              </h2>
              <p className="font-mono-num text-[11px] text-[#45645F] dark:text-[#889390]">
                {selectedSources.length}/{activeNotebook?.sources.length || 0} {tr('छानिएको', 'selected')} ·{' '}
                {totalSelectedWords} {tr('शब्द', 'words')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAddSourceMode((m) => (m === 'note' ? 'none' : 'note'))}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-xl bg-[#005F56]/10 px-2.5 text-xs font-bold text-[#005F56] hover:bg-[#005F56]/20 dark:bg-[#7DD6C9]/15 dark:text-[#7DD6C9]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{tr('थप्नुहोस्', 'Add')}</span>
            </button>
          </div>

          {/* Add Source Action Strip */}
          <div className="grid grid-cols-3 gap-1.5 border-b border-[#BDC9C6]/50 bg-[#F6FAF8] p-2 dark:border-[#3E4947] dark:bg-[#141817]">
            <button
              type="button"
              onClick={() => setAddSourceMode('note')}
              className={`flex flex-col items-center gap-1 rounded-xl border p-2 text-[10.5px] font-bold transition ${
                addSourceMode === 'note'
                  ? 'border-[#005F56] bg-white text-[#005F56] dark:border-[#7DD6C9] dark:bg-[#1C2120] dark:text-[#7DD6C9]'
                  : 'border-[#BDC9C6]/70 bg-white/70 text-[#3E4947] dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-[#BDC9C6]'
              }`}
            >
              <FilePlus2 className="h-3.5 w-3.5" />
              <span>{tr('नोट पेस्ट', 'Paste Text')}</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex flex-col items-center gap-1 rounded-xl border border-[#BDC9C6]/70 bg-white/70 p-2 text-[10.5px] font-bold text-[#3E4947] transition hover:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-[#BDC9C6]"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{tr('.TXT / .MD', 'Upload')}</span>
            </button>
            <button
              type="button"
              onClick={() => setAddSourceMode('library')}
              className={`flex flex-col items-center gap-1 rounded-xl border p-2 text-[10.5px] font-bold transition ${
                addSourceMode === 'library'
                  ? 'border-[#005F56] bg-white text-[#005F56] dark:border-[#7DD6C9] dark:bg-[#1C2120] dark:text-[#7DD6C9]'
                  : 'border-[#BDC9C6]/70 bg-white/70 text-[#3E4947] dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-[#BDC9C6]'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>{tr('किताब/पाठ', 'Library')}</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.md,text/plain,text/markdown"
              onChange={(e) => void handleFileUpload(e)}
              className="hidden"
            />
          </div>

          {/* Inline Add Source Form */}
          {addSourceMode === 'note' && (
            <form onSubmit={handleAddTextSource} className="space-y-2 border-b border-[#BDC9C6]/60 bg-[#F1F6F4] p-3 dark:border-[#3E4947] dark:bg-[#1A211F]">
              <input
                type="text"
                value={newSourceTitle}
                onChange={(e) => setNewSourceTitle(e.target.value)}
                placeholder={tr('स्रोतको शीर्षक', 'Source title')}
                className="min-h-[36px] w-full rounded-xl border border-[#BDC9C6] bg-white px-2.5 text-xs outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C2120]"
              />
              <textarea
                rows={4}
                required
                value={newSourceContent}
                onChange={(e) => setNewSourceContent(e.target.value)}
                placeholder={tr('पाठ, नोट्स वा प्रश्न यहाँ पेस्ट गर्नुहोस्...', 'Paste lesson text, notes, or syllabus here...')}
                className="w-full rounded-xl border border-[#BDC9C6] bg-white p-2.5 text-xs outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C2120]"
              />
              <div className="flex justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setAddSourceMode('none')}
                  className="rounded-lg border border-[#BDC9C6] px-2.5 py-1 text-[11px] font-semibold"
                >
                  {tr('रद्द', 'Cancel')}
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#005F56] px-3 py-1 text-[11px] font-bold text-white dark:bg-[#7DD6C9] dark:text-[#003732]"
                >
                  {tr('स्रोत सेभ', 'Add Source')}
                </button>
              </div>
            </form>
          )}

          {addSourceMode === 'library' && (
            <div className="max-h-56 overflow-y-auto border-b border-[#BDC9C6]/60 bg-[#F1F6F4] p-2.5 space-y-2 dark:border-[#3E4947] dark:bg-[#1A211F]">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold text-[#005F56] dark:text-[#7DD6C9]">
                  {tr('किताब वा पाठ छान्नुहोस्', 'Pick a Book or Lesson')}
                </p>
                <button type="button" onClick={() => setAddSourceMode('none')}>
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              {books.filter((b) => b.status !== 'archived').length > 0 && (
                <div className="space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#6E7977]">
                    {tr('तपाईंको पुस्तकालय', 'Your Library Books')}
                  </p>
                  {books
                    .filter((b) => b.status !== 'archived')
                    .slice(0, 12)
                    .map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        disabled={loadingBookId === b.id}
                        onClick={() => void handleAddBookSource(b)}
                        className="flex w-full items-center justify-between rounded-lg border border-[#BDC9C6]/70 bg-white px-2.5 py-1.5 text-left text-[11px] font-semibold hover:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C2120]"
                      >
                        <span className="truncate pr-2">{b.title}</span>
                        {loadingBookId === b.id ? (
                          <Loader2 className="h-3 w-3 shrink-0 animate-spin" />
                        ) : (
                          <Plus className="h-3 w-3 shrink-0 text-[#005F56]" />
                        )}
                      </button>
                    ))}
                </div>
              )}
              <div className="space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#6E7977]">
                  {tr('नेपाल CDC पाठहरू', 'Nepal CDC Lessons')}
                </p>
                {NEPAL_CDC_GRADE1_CHAPTERS.slice(0, 12).map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => handleAddCdcChapterSource(ch.id)}
                    className="flex w-full items-center justify-between rounded-lg border border-[#BDC9C6]/70 bg-white px-2.5 py-1.5 text-left text-[11px] font-semibold hover:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C2120]"
                  >
                    <span className="truncate pr-2">{ch.titleNe}</span>
                    <Plus className="h-3 w-3 shrink-0 text-[#005F56]" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Sources List */}
          <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
            {(activeNotebook?.sources || []).length === 0 ? (
              <p className="p-4 text-center text-xs text-[#6E7977] dark:text-[#889390]">
                {tr(
                  'अहिले कुनै स्रोत छैन। माथिका बटनबाट नोट पेस्ट गर्नुहोस्, फाइल अपलोड गर्नुहोस् वा किताब छान्नुहोस्।',
                  'No sources yet. Paste notes, upload a .txt/.md file, or pick a book above.'
                )}
              </p>
            ) : (
              (activeNotebook?.sources || []).map((src, idx) => (
                <div
                  key={src.id}
                  className={`flex items-start gap-2 rounded-xl border p-2.5 transition ${
                    src.selected
                      ? 'border-[#005F56]/55 bg-[#F2F8F6] dark:border-[#7DD6C9]/40 dark:bg-[#1B2624]'
                      : 'border-[#BDC9C6]/60 bg-white opacity-70 dark:border-[#3E4947] dark:bg-[#1C2120]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={src.selected}
                    onChange={() =>
                      updateActiveNotebook((nb) => ({
                        ...nb,
                        sources: nb.sources.map((s) =>
                          s.id === src.id ? { ...s, selected: !s.selected } : s
                        ),
                      }))
                    }
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#005F56]"
                  />
                  <button
                    type="button"
                    onClick={() => setPreviewSource(src)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="truncate text-xs font-bold text-[#181C1B] dark:text-white">
                      {src.selected ? `[${selectedSources.findIndex((x) => x.id === src.id) + 1}] ` : ''}
                      {src.title}
                    </p>
                    <p className="mt-0.5 font-mono-num text-[10.5px] text-[#6E7977] dark:text-[#889390]">
                      {src.kind.toUpperCase()} · {countWords(src.content)} {tr('शब्द', 'words')}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-[10.5px] text-[#45645F] dark:text-[#9CA8A5]">
                      {src.content}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateActiveNotebook((nb) => ({
                        ...nb,
                        sources: nb.sources.filter((s) => s.id !== src.id),
                      }))
                    }
                    className="shrink-0 rounded-lg p-1 text-[#6E7977] hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                    title={tr('स्रोत हटाउनुहोस्', 'Remove source')}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </aside>

        {/* ================================================================= */}
        {/* CENTER PANE: GROUNDED CHAT & CITATIONS                            */}
        {/* ================================================================= */}
        <section
          className={`${
            mobilePane === 'chat' ? 'flex' : 'hidden'
          } flex-col rounded-2xl border border-[#BDC9C6]/80 bg-white dark:border-[#3E4947] dark:bg-[#181C1B] lg:col-span-5 lg:flex lg:max-h-[calc(100dvh-180px)]`}
        >
          <div className="flex items-center justify-between border-b border-[#BDC9C6]/60 px-4 py-3 dark:border-[#3E4947]">
            <div>
              <h2 className="font-display text-sm font-bold text-[#181C1B] dark:text-white">
                {tr('आधारित प्रश्नोत्तर (Grounded Chat)', 'Grounded Chat', 'سوال و جواب')}
              </h2>
              <p className="text-[11px] text-[#45645F] dark:text-[#889390]">
                {tr(
                  `छानिएका ${selectedSources.length} स्रोतमा मात्र आधारित उत्तर र [1] प्रमाण`,
                  `Answers grounded strictly in ${selectedSources.length} selected source(s) with citations`
                )}
              </p>
            </div>
            {(activeNotebook?.messages.length || 0) > 0 && (
              <button
                type="button"
                onClick={() => updateActiveNotebook((nb) => ({ ...nb, messages: [] }))}
                className="rounded-lg border border-[#BDC9C6] px-2.5 py-1 text-[11px] font-semibold text-[#3E4947] hover:bg-[#EBEFED] dark:border-[#3E4947] dark:text-[#BDC9C6]"
              >
                {tr('सफा गर्नुहोस्', 'Clear')}
              </button>
            )}
          </div>

          {/* Citation Inspector Banner */}
          {activeCitationQuote && (
            <div className="mx-3 mt-2.5 flex items-start justify-between gap-2 rounded-xl border border-[#005F56]/35 bg-[#EFF7F5] px-3 py-2 text-xs dark:border-[#7DD6C9]/35 dark:bg-[#1A2624]">
              <div className="min-w-0">
                <p className="font-bold text-[#005F56] dark:text-[#7DD6C9]">
                  [{activeCitationQuote.sourceIndex}] {activeCitationQuote.sourceTitle}
                </p>
                <p className="mt-0.5 italic text-[#3E4947] dark:text-[#CFE0DC]">
                  &ldquo;{activeCitationQuote.quote}&rdquo;
                </p>
              </div>
              <button type="button" onClick={() => setActiveCitationQuote(null)} className="shrink-0">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Chat Thread */}
          <div ref={chatScrollRef} className="flex-1 space-y-3 overflow-y-auto p-4 min-h-[280px]">
            {(activeNotebook?.messages || []).length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center py-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#005F56]/10 text-[#005F56] dark:bg-[#7DD6C9]/15 dark:text-[#7DD6C9]">
                  <Sparkles className="h-6 w-6" />
                </div>
                <h3 className="mt-3 font-display text-base font-bold text-[#181C1B] dark:text-white">
                  {tr(
                    'तपाईंको स्मार्ट अध्ययन नोटबुक तयार छ!',
                    'Your Smart Study Notebook is Ready'
                  )}
                </h3>
                <p className="mt-1 max-w-sm text-xs leading-relaxed text-[#45645F] dark:text-[#889390]">
                  {tr(
                    'छानिएका किताब र नोट्सबाट जे पनि सोध्नुहोस्। AI ले स्रोतको प्रमाण [1] सहित सरल भाषामा उत्तर दिनेछ।',
                    'Ask anything about your checked sources. Every answer cites the exact source [1] it came from.'
                  )}
                </p>
                <div className="mt-4 grid w-full max-w-md grid-cols-1 gap-2 sm:grid-cols-2">
                  {starterChips.map((chip, idx) => (
                    <button
                      key={idx}
                      type="button"
                      disabled={asking || selectedSources.length === 0}
                      onClick={() => void handleAskQuestion(chip)}
                      className="rounded-xl border border-[#BDC9C6]/80 bg-[#F6FAF8] px-3 py-2 text-left text-xs font-semibold text-[#181C1B] transition hover:border-[#005F56] hover:bg-white disabled:opacity-50 dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-[#DFE3E1]"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              (activeNotebook?.messages || []).map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 ${
                      msg.role === 'user'
                        ? 'bg-[#005F56] text-xs sm:text-sm font-medium text-white dark:bg-[#7DD6C9] dark:text-[#003732]'
                        : 'border border-[#BDC9C6]/70 bg-[#F6FAF8] dark:border-[#3E4947] dark:bg-[#1C2120]'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <p className="whitespace-pre-wrap">{msg.text}</p>
                    ) : (
                      renderMessageWithCitations(msg)
                    )}
                  </div>
                </div>
              ))
            )}

            {asking && (
              <div className="flex items-center gap-2 text-xs font-semibold text-[#005F56] dark:text-[#7DD6C9]">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>{tr('स्रोतहरू विश्लेषण गरिँदैछ...', 'Reading selected sources...')}</span>
              </div>
            )}

            {chatError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
                {chatError}
              </div>
            )}
          </div>

          {/* Chat Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleAskQuestion();
            }}
            className="flex items-center gap-2 border-t border-[#BDC9C6]/60 p-3 dark:border-[#3E4947]"
          >
            <button
              type="button"
              onClick={() => void toggleMic()}
              title={tr('बोलेर सोध्नुहोस्', 'Voice Input')}
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition ${
                listening
                  ? 'border-rose-400 bg-rose-600 text-white'
                  : 'border-[#BDC9C6] bg-[#F6FAF8] text-[#3E4947] hover:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-[#BDC9C6]'
              }`}
            >
              {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>
            <input
              type="text"
              value={questionInput}
              onChange={(e) => setQuestionInput(e.target.value)}
              disabled={asking}
              placeholder={tr(
                `${selectedSources.length} स्रोतबाट प्रश्न सोध्नुहोस्...`,
                `Ask about ${selectedSources.length} selected source(s)...`
              )}
              className="min-h-[40px] flex-1 rounded-xl border border-[#BDC9C6] bg-white px-3 text-sm outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C2120]"
            />
            <button
              type="submit"
              disabled={asking || !questionInput.trim()}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#005F56] text-white transition hover:bg-[#004A43] disabled:opacity-50 dark:bg-[#7DD6C9] dark:text-[#003732]"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>

        {/* ================================================================= */}
        {/* RIGHT PANE: STUDIO (Audio Overview, Guide, Cards, Quiz, Notes)    */}
        {/* ================================================================= */}
        <aside
          className={`${
            mobilePane === 'studio' ? 'flex' : 'hidden'
          } flex-col rounded-2xl border border-[#BDC9C6]/80 bg-white dark:border-[#3E4947] dark:bg-[#181C1B] lg:col-span-4 lg:flex lg:max-h-[calc(100dvh-180px)]`}
        >
          <div className="border-b border-[#BDC9C6]/60 px-4 py-3 dark:border-[#3E4947]">
            <h2 className="font-display text-sm font-bold text-[#181C1B] dark:text-white">
              {tr('स्टुडियो (Notebook Studio)', 'Studio', 'اسٹوڈیو')}
            </h2>
            <p className="text-[11px] text-[#45645F] dark:text-[#889390]">
              {tr(
                '१ क्लिकमा पोडकास्ट, गाइड, फ्ल्यासकार्ड र क्विज बनाउनुहोस्',
                '1-click Audio Overview, Study Guide, Flashcards & Quiz'
              )}
            </p>
          </div>

          {/* Signature Audio Overview Card */}
          <div className="border-b border-[#BDC9C6]/50 p-3 dark:border-[#3E4947]">
            <div className="rounded-2xl border border-[#005F56]/30 bg-gradient-to-br from-[#005F56] to-[#004640] p-3 text-white">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#ACFFF2]">
                    <Headphones className="h-3.5 w-3.5" />
                    <span>{tr('अडियो पोडकास्ट (Audio Overview)', 'Audio Overview')}</span>
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#D2F0EA]">
                    {tr(
                      'दुई शिक्षक/साथीको रोचक छलफल बनाएर सुन्नुहोस्',
                      '2-speaker podcast discussion generated from your sources'
                    )}
                  </p>
                </div>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  disabled={studioLoadingMode === 'podcast'}
                  onClick={() => void handleGenerateStudio('podcast')}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl bg-white px-3 text-xs font-bold text-[#005F56] transition hover:bg-[#EAF6F3] disabled:opacity-60"
                >
                  {studioLoadingMode === 'podcast' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {podcastData
                      ? tr('नयाँ बनाउनुहोस्', 'Regenerate')
                      : tr('पोडकास्ट बनाउनुहोस्', 'Generate')}
                  </span>
                </button>
                {podcastData && (
                  <button
                    type="button"
                    onClick={() => {
                      if (podcastPlaying) stopPodcastPlayback();
                      else {
                        setActiveStudioTab('podcast');
                        void playPodcastTurns(0);
                      }
                    }}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-white/35 bg-white/15 px-3 text-xs font-bold text-white transition hover:bg-white/25"
                  >
                    {podcastPlaying ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    <span>{podcastPlaying ? tr('रोक्नुहोस्', 'Stop') : tr('प्ले गर्नुहोस्', 'Play')}</span>
                  </button>
                )}
              </div>
            </div>

            {/* 1-Click Studio Generator Buttons */}
            <div className="mt-2.5 grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'study_guide' as const, label: tr('गाइड', 'Guide'), icon: FileText },
                  { id: 'summary' as const, label: tr('सारांश', 'Summary'), icon: RefreshCw },
                  { id: 'faq' as const, label: 'FAQ', icon: HelpCircle },
                  { id: 'flashcards' as const, label: tr('कार्ड', 'Flashcards'), icon: Layers },
                  { id: 'quiz' as const, label: tr('क्विज', 'Quiz'), icon: ListChecks },
                  { id: 'notes' as const, label: `${tr('नोट्स', 'Notes')} (${activeNotebook?.notes.length || 0})`, icon: StickyNote },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = activeStudioTab === item.id;
                const hasData = item.id === 'notes' || Boolean(activeNotebook?.studio[item.id]);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveStudioTab(item.id);
                      if (item.id !== 'notes' && !hasData && selectedSources.length > 0) {
                        void handleGenerateStudio(item.id);
                      }
                    }}
                    className={`flex min-h-[36px] items-center justify-center gap-1 rounded-xl border px-2 text-[11px] font-bold transition ${
                      active
                        ? 'border-[#005F56] bg-[#005F56] text-white dark:border-[#7DD6C9] dark:bg-[#7DD6C9] dark:text-[#003732]'
                        : 'border-[#BDC9C6]/80 bg-[#F6FAF8] text-[#3E4947] hover:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-[#BDC9C6]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Studio Output Area */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 min-h-[260px]">
            {studioError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
                {studioError}
              </div>
            )}

            {studioLoadingMode && studioLoadingMode === activeStudioTab ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <Loader2 className="h-6 w-6 animate-spin text-[#005F56] dark:text-[#7DD6C9]" />
                <p className="mt-2 text-xs font-semibold text-[#45645F] dark:text-[#889390]">
                  {tr('तपाईंको स्रोतबाट सामग्री तयार हुँदैछ...', 'Creating from your selected sources...')}
                </p>
              </div>
            ) : (
              <>
                {/* STUDY GUIDE / SUMMARY */}
                {(activeStudioTab === 'study_guide' || activeStudioTab === 'summary') && (
                  <>
                    {(activeStudioTab === 'study_guide' ? studyData : summaryData) ? (
                      (() => {
                        const docData = (activeStudioTab === 'study_guide' ? studyData : summaryData)!;
                        return (
                          <div className="space-y-3 text-xs">
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="font-display text-sm font-bold text-[#181C1B] dark:text-white">
                                {docData.title}
                              </h3>
                              <button
                                type="button"
                                onClick={() => void handleGenerateStudio(activeStudioTab)}
                                className="shrink-0 rounded-lg border border-[#BDC9C6] p-1 text-[#3E4947] hover:border-[#005F56]"
                                title="Regenerate"
                              >
                                <RefreshCw className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <p className="leading-relaxed text-[#3E4947] dark:text-[#CFE0DC]">
                              {docData.overview}
                            </p>
                            {docData.keyPoints.length > 0 && (
                              <div>
                                <p className="font-bold text-[#005F56] dark:text-[#7DD6C9]">
                                  {tr('मुख्य बुँदाहरू', 'Key Points')}
                                </p>
                                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[#181C1B] dark:text-[#DFE3E1]">
                                  {docData.keyPoints.map((pt, i) => (
                                    <li key={i}>{pt}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                            {docData.keyTerms.length > 0 && (
                              <div className="space-y-1.5">
                                <p className="font-bold text-[#005F56] dark:text-[#7DD6C9]">
                                  {tr('महत्त्वपूर्ण शब्दहरू', 'Key Terms')}
                                </p>
                                {docData.keyTerms.map((t, i) => (
                                  <div
                                    key={i}
                                    className="rounded-xl border border-[#BDC9C6]/65 bg-[#F6FAF8] p-2 dark:border-[#3E4947] dark:bg-[#1C2120]"
                                  >
                                    <span className="font-bold text-[#181C1B] dark:text-white">{t.term}: </span>
                                    <span className="text-[#3E4947] dark:text-[#BDC9C6]">{t.definition}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                            {docData.examTips.length > 0 && (
                              <div className="rounded-xl border border-amber-200 bg-amber-50 p-2.5 dark:border-amber-900 dark:bg-amber-950/30">
                                <p className="font-bold text-amber-900 dark:text-amber-200">
                                  {tr('परीक्षा सुझाव', 'Exam Tips')}
                                </p>
                                <ul className="mt-1 list-disc space-y-0.5 pl-4 text-amber-900 dark:text-amber-100">
                                  {docData.examTips.map((tip, i) => (
                                    <li key={i}>{tip}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                pinToNotes(
                                  docData.title,
                                  `${docData.overview}\n\n${docData.keyPoints.map((p) => `• ${p}`).join('\n')}`
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-[#BDC9C6] px-2.5 py-1 text-[11px] font-bold hover:border-[#005F56]"
                            >
                              <BookmarkPlus className="h-3.5 w-3.5" />
                              <span>{tr('नोट्समा सेभ गर्नुहोस्', 'Save to Notes')}</span>
                            </button>
                          </div>
                        );
                      })()
                    ) : (
                      <div className="py-8 text-center">
                        <p className="text-xs text-[#6E7977] dark:text-[#889390]">
                          {tr('छानिएका स्रोतबाट गाइड वा सारांश तयार गर्नुहोस्।', 'Generate a Study Guide or Summary from your selected sources.')}
                        </p>
                        <button
                          type="button"
                          onClick={() => void handleGenerateStudio(activeStudioTab)}
                          className="mt-3 inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#005F56] px-4 text-xs font-bold text-white dark:bg-[#7DD6C9] dark:text-[#003732]"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          <span>{tr('अहिले बनाउनुहोस्', 'Generate Now')}</span>
                        </button>
                      </div>
                    )}
                  </>
                )}

                {/* FAQ */}
                {activeStudioTab === 'faq' && (
                  <>
                    {faqData ? (
                      <div className="space-y-2.5 text-xs">
                        <div className="flex items-center justify-between">
                          <h3 className="font-display text-sm font-bold">{faqData.title}</h3>
                          <button
                            type="button"
                            onClick={() => void handleGenerateStudio('faq')}
                            className="rounded-lg border border-[#BDC9C6] p-1"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        {faqData.items.map((item, i) => (
                          <div
                            key={i}
                            className="rounded-xl border border-[#BDC9C6]/70 bg-[#F6FAF8] p-2.5 dark:border-[#3E4947] dark:bg-[#1C2120]"
                          >
                            <p className="font-bold text-[#005F56] dark:text-[#7DD6C9]">
                              Q{i + 1}. {item.question}
                            </p>
                            <p className="mt-1 leading-relaxed text-[#181C1B] dark:text-[#DFE3E1]">
                              {item.answer}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="py-8 text-center">
                        <button
                          type="button"
                          onClick={() => void handleGenerateStudio('faq')}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#005F56] px-4 text-xs font-bold text-white dark:bg-[#7DD6C9] dark:text-[#003732]"
                        >
                          <HelpCircle className="h-3.5 w-3.5" />
                          <span>{tr('FAQ बनाउनुहोस्', 'Generate FAQ')}</span>
                        </button>
                      </div>
                    )}
                  </>
                )}

                {/* INTERACTIVE FLIP FLASHCARDS */}
                {activeStudioTab === 'flashcards' && (
                  <>
                    {flashcardsData && flashcardsData.cards.length > 0 ? (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono-num font-bold text-[#005F56] dark:text-[#7DD6C9]">
                            {cardIndex + 1} / {flashcardsData.cards.length}
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleGenerateStudio('flashcards')}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#BDC9C6] px-2 py-1 text-[11px] font-semibold"
                          >
                            <RefreshCw className="h-3 w-3" /> {tr('नयाँ', 'New')}
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => setCardFlipped((f) => !f)}
                          className={`flex min-h-[180px] w-full flex-col items-center justify-center rounded-2xl border-2 p-5 text-center transition ${
                            cardFlipped
                              ? 'border-[#005F56] bg-[#EFF7F5] dark:border-[#7DD6C9] dark:bg-[#192825]'
                              : 'border-[#BDC9C6] bg-[#F6FAF8] dark:border-[#3E4947] dark:bg-[#1C2120]'
                          }`}
                        >
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#6E7977]">
                            {cardFlipped ? tr('उत्तर (Answer)', 'Answer') : tr('प्रश्न / शब्द (Question)', 'Question')}
                          </span>
                          <p className="mt-2.5 text-sm font-bold leading-relaxed text-[#181C1B] dark:text-white">
                            {cardFlipped
                              ? flashcardsData.cards[cardIndex]?.back
                              : flashcardsData.cards[cardIndex]?.front}
                          </p>
                          <span className="mt-4 inline-flex items-center gap-1 text-[11px] font-semibold text-[#005F56] dark:text-[#7DD6C9]">
                            <RotateCw className="h-3 w-3" />
                            <span>{tr('उल्टाउन ट्याप गर्नुहोस्', 'Tap to flip')}</span>
                          </span>
                        </button>

                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            disabled={cardIndex === 0}
                            onClick={() => {
                              setCardIndex((i) => Math.max(0, i - 1));
                              setCardFlipped(false);
                            }}
                            className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-[#BDC9C6] py-2 text-xs font-bold disabled:opacity-40"
                          >
                            <ChevronLeft className="h-4 w-4" />
                            <span>{tr('अघिल्लो', 'Prev')}</span>
                          </button>
                          <button
                            type="button"
                            disabled={cardIndex >= flashcardsData.cards.length - 1}
                            onClick={() => {
                              setCardIndex((i) => Math.min(flashcardsData.cards.length - 1, i + 1));
                              setCardFlipped(false);
                            }}
                            className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#005F56] py-2 text-xs font-bold text-white disabled:opacity-40 dark:bg-[#7DD6C9] dark:text-[#003732]"
                          >
                            <span>{tr('अर्को', 'Next')}</span>
                            <ChevronRight className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="py-8 text-center">
                        <button
                          type="button"
                          onClick={() => void handleGenerateStudio('flashcards')}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#005F56] px-4 text-xs font-bold text-white dark:bg-[#7DD6C9] dark:text-[#003732]"
                        >
                          <Layers className="h-3.5 w-3.5" />
                          <span>{tr('फ्ल्यासकार्ड बनाउनुहोस्', 'Generate Flashcards')}</span>
                        </button>
                      </div>
                    )}
                  </>
                )}

                {/* INTERACTIVE QUIZ */}
                {activeStudioTab === 'quiz' && (
                  <>
                    {quizData && quizData.questions.length > 0 ? (
                      <div className="space-y-3 text-xs">
                        <div className="flex items-center justify-between">
                          <h3 className="font-display text-sm font-bold">{quizData.title}</h3>
                          <button
                            type="button"
                            onClick={() => void handleGenerateStudio('quiz')}
                            className="rounded-lg border border-[#BDC9C6] p-1"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {quizData.questions.map((q, qIdx) => {
                          const picked = quizAnswers[qIdx];
                          return (
                            <div
                              key={qIdx}
                              className="space-y-1.5 rounded-xl border border-[#BDC9C6]/70 bg-[#F6FAF8] p-2.5 dark:border-[#3E4947] dark:bg-[#1C2120]"
                            >
                              <p className="font-bold text-[#181C1B] dark:text-white">
                                {qIdx + 1}. {q.question}
                              </p>
                              <div className="space-y-1">
                                {q.options.map((opt, oIdx) => {
                                  const isPicked = picked === oIdx;
                                  const isCorrect = oIdx === q.correctIndex;
                                  let style =
                                    'border-[#BDC9C6] bg-white text-[#181C1B] dark:border-[#3E4947] dark:bg-[#141817] dark:text-[#DFE3E1]';
                                  if (quizSubmitted) {
                                    if (isCorrect) style = 'border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200';
                                    else if (isPicked && !isCorrect) style = 'border-rose-500 bg-rose-50 text-rose-900 dark:bg-rose-950/50 dark:text-rose-200';
                                  } else if (isPicked) {
                                    style = 'border-[#005F56] bg-[#005F56]/10 text-[#005F56] dark:border-[#7DD6C9] dark:text-[#7DD6C9]';
                                  }
                                  return (
                                    <button
                                      key={oIdx}
                                      type="button"
                                      disabled={quizSubmitted}
                                      onClick={() => setQuizAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                                      className={`w-full rounded-lg border px-2.5 py-1.5 text-left font-medium transition ${style}`}
                                    >
                                      {opt}
                                    </button>
                                  );
                                })}
                              </div>
                              {quizSubmitted && (
                                <p className="text-[11px] text-[#45645F] dark:text-[#9CA8A5]">
                                  {q.explanation}
                                </p>
                              )}
                            </div>
                          );
                        })}

                        {quizSubmitted ? (
                          <div className="flex items-center justify-between rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 font-bold text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
                            <span className="inline-flex items-center gap-1.5">
                              <CheckCircle2 className="h-4 w-4" />
                              {tr('अंक', 'Score')}:{' '}
                              {quizData.questions.filter((q, i) => quizAnswers[i] === q.correctIndex).length} /{' '}
                              {quizData.questions.length}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setQuizAnswers({});
                                setQuizSubmitted(false);
                              }}
                              className="rounded-lg border border-emerald-400 bg-white px-2.5 py-1 text-[11px] text-emerald-800"
                            >
                              {tr('फेरि', 'Retry')}
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setQuizSubmitted(true)}
                            className="w-full min-h-[38px] rounded-xl bg-[#005F56] font-bold text-white dark:bg-[#7DD6C9] dark:text-[#003732]"
                          >
                            {tr('उत्तर जाँच गर्नुहोस्', 'Check Answers')}
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="py-8 text-center">
                        <button
                          type="button"
                          onClick={() => void handleGenerateStudio('quiz')}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#005F56] px-4 text-xs font-bold text-white dark:bg-[#7DD6C9] dark:text-[#003732]"
                        >
                          <ListChecks className="h-3.5 w-3.5" />
                          <span>{tr('क्विज बनाउनुहोस्', 'Generate Quiz')}</span>
                        </button>
                      </div>
                    )}
                  </>
                )}

                {/* PODCAST TRANSCRIPT */}
                {activeStudioTab === 'podcast' && (
                  <>
                    {podcastData ? (
                      <div className="space-y-2.5 text-xs">
                        <h3 className="font-display text-sm font-bold">{podcastData.title}</h3>
                        <p className="text-[#45645F] dark:text-[#889390]">{podcastData.summary}</p>
                        <div className="space-y-2">
                          {podcastData.turns.map((turn, idx) => {
                            const isB = turn.speaker.toUpperCase() === 'B';
                            const isPlayingTurn = podcastPlaying && podcastTurnIndex === idx;
                            return (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => {
                                  stopPodcastPlayback();
                                  void playPodcastTurns(idx);
                                }}
                                className={`block w-full rounded-xl border p-2.5 text-left transition ${
                                  isPlayingTurn
                                    ? 'border-[#005F56] bg-[#E8F5F1] shadow-xs dark:border-[#7DD6C9] dark:bg-[#192A27]'
                                    : 'border-[#BDC9C6]/70 bg-[#F6FAF8] hover:border-[#005F56]/60 dark:border-[#3E4947] dark:bg-[#1C2120]'
                                }`}
                              >
                                <p
                                  className={`text-[10.5px] font-bold uppercase ${
                                    isB
                                      ? 'text-[#844229] dark:text-[#FFB59C]'
                                      : 'text-[#005F56] dark:text-[#7DD6C9]'
                                  }`}
                                >
                                  {turn.speakerName}
                                </p>
                                <p className="mt-0.5 leading-relaxed text-[#181C1B] dark:text-[#DFE3E1]">
                                  {turn.text}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="py-8 text-center text-xs text-[#6E7977]">
                        {tr(
                          'माथि "पोडकास्ट बनाउनुहोस्" बटन थिचेर २ जनाको अडियो छलफल तयार गर्नुहोस्।',
                          'Click Generate on Audio Overview above to create a 2-speaker podcast.'
                        )}
                      </div>
                    )}
                  </>
                )}

                {/* SAVED NOTES */}
                {activeStudioTab === 'notes' && (
                  <div className="space-y-3 text-xs">
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!manualNoteText.trim()) return;
                        pinToNotes(
                          manualNoteTitle.trim() || tr('मेरो नोट', 'My Note'),
                          manualNoteText.trim()
                        );
                        setManualNoteTitle('');
                        setManualNoteText('');
                      }}
                      className="space-y-1.5 rounded-xl border border-[#BDC9C6]/70 bg-[#F6FAF8] p-2.5 dark:border-[#3E4947] dark:bg-[#1C2120]"
                    >
                      <input
                        type="text"
                        value={manualNoteTitle}
                        onChange={(e) => setManualNoteTitle(e.target.value)}
                        placeholder={tr('नोट शीर्षक', 'Note title')}
                        className="min-h-[34px] w-full rounded-lg border border-[#BDC9C6] bg-white px-2.5 text-xs outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#141817]"
                      />
                      <textarea
                        rows={2}
                        value={manualNoteText}
                        onChange={(e) => setManualNoteText(e.target.value)}
                        placeholder={tr('नयाँ नोट लेख्नुहोस्...', 'Write a personal note...')}
                        className="w-full rounded-lg border border-[#BDC9C6] bg-white p-2 text-xs outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#141817]"
                      />
                      <div className="flex justify-end">
                        <button
                          type="submit"
                          className="rounded-lg bg-[#005F56] px-3 py-1 font-bold text-white dark:bg-[#7DD6C9] dark:text-[#003732]"
                        >
                          {tr('नोट थप्नुहोस्', 'Add Note')}
                        </button>
                      </div>
                    </form>

                    {(activeNotebook?.notes || []).length === 0 ? (
                      <p className="text-center text-[#6E7977]">
                        {tr('अहिलेसम्म कुनै नोट सेभ गरिएको छैन।', 'No saved notes yet.')}
                      </p>
                    ) : (
                      (activeNotebook?.notes || []).map((n) => (
                        <div
                          key={n.id}
                          className="rounded-xl border border-[#BDC9C6]/70 bg-white p-2.5 dark:border-[#3E4947] dark:bg-[#1C2120]"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-bold text-[#181C1B] dark:text-white">{n.title}</p>
                            <button
                              type="button"
                              onClick={() =>
                                updateActiveNotebook((nb) => ({
                                  ...nb,
                                  notes: nb.notes.filter((x) => x.id !== n.id),
                                }))
                              }
                              className="text-[#6E7977] hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <p className="mt-1 whitespace-pre-wrap leading-relaxed text-[#3E4947] dark:text-[#BDC9C6]">
                            {n.content}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </aside>
      </div>

      {/* Source Preview Modal */}
      {previewSource && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setPreviewSource(null)}
        >
          <div
            className="flex max-h-[82vh] w-full max-w-xl flex-col rounded-2xl border border-[#BDC9C6] bg-white shadow-xl dark:border-[#3E4947] dark:bg-[#181C1B]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#BDC9C6]/60 px-4 py-3 dark:border-[#3E4947]">
              <h3 className="truncate font-display text-sm font-bold text-[#181C1B] dark:text-white">
                {previewSource.title}
              </h3>
              <button type="button" onClick={() => setPreviewSource(null)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="overflow-y-auto p-4">
              <p className="whitespace-pre-wrap text-xs leading-relaxed text-[#181C1B] dark:text-[#DFE3E1]">
                {previewSource.content}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
