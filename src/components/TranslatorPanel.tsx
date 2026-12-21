import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileUp,
  Globe,
  HardDrive,
  Languages,
  Loader2,
  Mic,
  MicOff,
  Plus,
  Search,
  Square,
  Volume2,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import {
  addCustomDictionaryEntry,
  getAllOfflineDictionaryEntries,
  importDictionaryFromText,
  WORD_CATEGORIES,
  type OfflineWordEntry,
  type WordCategory,
} from '../lib/offlineDictionary';
import {
  getVoiceState,
  speakTextHybrid,
  startHybridVoiceListening,
  stopHybridVoiceListening,
  stopSpeaking,
  subscribeVoiceState,
  translateEnglishNepali,
  type TranslationResult,
  type VoiceMicSession,
  type VoicePlaybackState,
} from '../lib/voiceAndAi';
import { VoiceControlBar } from './VoiceControlBar';
import type { StudyLanguage } from '../types';

const QUICK_PHRASES: Array<{ text: string; from: StudyLanguage; to: StudyLanguage }> = [
  { text: 'Good morning', from: 'en', to: 'ne' },
  { text: 'Photosynthesis', from: 'en', to: 'ne' },
  { text: 'I am a student', from: 'en', to: 'ne' },
  { text: 'I go to school every day', from: 'en', to: 'ne' },
  { text: 'नमस्ते', from: 'ne', to: 'en' },
  { text: 'तपाईंलाई कस्तो छ?', from: 'ne', to: 'en' },
];

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const PAGE_SIZE = 60;

export const TranslatorPanel: React.FC<{ initialText?: string }> = ({ initialText }) => {
  const { onlineAiStatus, showToast } = useSchool();

  const [fromLang, setFromLang] = useState<StudyLanguage>('en');
  const [toLang, setToLang] = useState<StudyLanguage>('ne');
  const [inputText, setInputText] = useState(initialText || '');
  const [result, setResult] = useState<TranslationResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  // Full A-Z Offline Dictionary state (built-in 1,300+ words + user custom words)
  const [allWords, setAllWords] = useState<OfflineWordEntry[]>(() =>
    getAllOfflineDictionaryEntries()
  );
  const [wordSearch, setWordSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<WordCategory | 'All'>('All');
  const [selectedLetter, setSelectedLetter] = useState<string>('All');
  const [dictPage, setDictPage] = useState<number>(1);

  // Add Word / Import Dictionary drawer state
  const [showAddImport, setShowAddImport] = useState(false);
  const [newEn, setNewEn] = useState('');
  const [newNe, setNewNe] = useState('');
  const [newRoman, setNewRoman] = useState('');
  const [bulkImportText, setBulkImportText] = useState('');
  const importFileRef = useRef<HTMLInputElement | null>(null);

  // Voice Speaking state
  const [voiceState, setVoiceState] = useState<VoicePlaybackState>(() => getVoiceState());
  // Voice Listening (Mic) state
  const [listening, setListening] = useState(false);
  const [micStatus, setMicStatus] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const micSessionRef = useRef<VoiceMicSession | null>(null);

  useEffect(() => {
    return subscribeVoiceState(setVoiceState);
  }, []);

  useEffect(() => {
    return () => {
      micSessionRef.current?.stop();
    };
  }, []);

  useEffect(() => {
    if (initialText && initialText.trim()) {
      const hasDev = /[\u0900-\u097F]/.test(initialText);
      const nextFrom: StudyLanguage = hasDev ? 'ne' : 'en';
      const nextTo: StudyLanguage = hasDev ? 'en' : 'ne';
      setFromLang(nextFrom);
      setToLang(nextTo);
      setInputText(initialText);
      void runTranslate(initialText, nextFrom, nextTo);
    }
  }, [initialText]);

  // Reset pagination whenever filters change
  useEffect(() => {
    setDictPage(1);
  }, [wordSearch, selectedCategory, selectedLetter]);

  const runTranslate = async (
    textOverride?: string,
    fromOverride?: StudyLanguage,
    toOverride?: StudyLanguage
  ) => {
    const txt = (textOverride ?? inputText).trim();
    if (!txt) return;
    const f = fromOverride ?? fromLang;
    const t = toOverride ?? toLang;
    setBusy(true);
    try {
      const res = await translateEnglishNepali({ text: txt, from: f, to: t });
      setResult(res);
    } finally {
      setBusy(false);
    }
  };

  const handleSwap = () => {
    const nextFrom = toLang;
    const nextTo = fromLang;
    setFromLang(nextFrom);
    setToLang(nextTo);
    if (result?.translatedText) {
      setInputText(result.translatedText);
      void runTranslate(result.translatedText, nextFrom, nextTo);
    } else {
      setResult(null);
    }
  };

  const handleToggleMic = async () => {
    if (listening) {
      if (micSessionRef.current) {
        micSessionRef.current.stop();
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
      language: fromLang,
      onStatus: (msg) => setMicStatus(msg),
      onInterim: (live) => setInputText(live),
      onTranscript: (finalText) => {
        setInputText(finalText);
        setMicStatus(null);
        void runTranslate(finalText, fromLang, toLang);
      },
      onError: (msg) => {
        setMicError(msg);
        setMicStatus(null);
      },
      onEnd: () => {
        setListening(false);
        micSessionRef.current = null;
      },
    });
    micSessionRef.current = session;
  };

  const handleCopy = async () => {
    if (!result?.translatedText) return;
    try {
      await navigator.clipboard.writeText(result.translatedText);
      setCopied(true);
      showToast('Translation copied!');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleAddSingleWord = (e: React.FormEvent) => {
    e.preventDefault();
    const added = addCustomDictionaryEntry({
      en: newEn,
      ne: newNe,
      roman: newRoman,
      category: selectedCategory === 'All' ? 'Daily & Greetings' : selectedCategory,
    });
    if (added) {
      setAllWords(getAllOfflineDictionaryEntries());
      setNewEn('');
      setNewNe('');
      setNewRoman('');
      showToast(`Added "${added.en} = ${added.ne}" to Offline Dictionary!`);
    }
  };

  const handleImportBulkText = () => {
    if (!bulkImportText.trim()) return;
    const { addedCount } = importDictionaryFromText(bulkImportText);
    setAllWords(getAllOfflineDictionaryEntries());
    setBulkImportText('');
    showToast(
      addedCount > 0
        ? `Imported ${addedCount} new words into Offline Dictionary!`
        : 'No new valid word pairs found. Use format: English - नेपाली'
    );
  };

  const handleImportFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const { addedCount } = importDictionaryFromText(text);
      setAllWords(getAllOfflineDictionaryEntries());
      showToast(
        addedCount > 0
          ? `Imported ${addedCount} words from "${file.name}" into Offline Dictionary!`
          : 'No valid word pairs found in file. Use "English - नेपाली" or CSV rows.'
      );
    } catch {
      showToast('Could not read dictionary file.');
    }
  };

  const filteredWords = useMemo(() => {
    const q = wordSearch.trim().toLowerCase();
    return allWords.filter((entry) => {
      if (selectedCategory !== 'All' && entry.category !== selectedCategory) return false;
      if (selectedLetter !== 'All' && !entry.en.toUpperCase().startsWith(selectedLetter)) {
        return false;
      }
      if (!q) return true;
      return (
        entry.en.toLowerCase().includes(q) ||
        entry.ne.includes(q) ||
        entry.roman.toLowerCase().includes(q)
      );
    });
  }, [allWords, wordSearch, selectedCategory, selectedLetter]);

  const totalDictPages = Math.max(1, Math.ceil(filteredWords.length / PAGE_SIZE));
  const safeDictPage = Math.min(dictPage, totalDictPages);
  const visibleWords = useMemo(() => {
    const start = (safeDictPage - 1) * PAGE_SIZE;
    return filteredWords.slice(start, start + PAGE_SIZE);
  }, [filteredWords, safeDictPage]);

  const isSourceSpeaking =
    voiceState.activeId === 'tr_src' && (voiceState.isSpeaking || voiceState.isLoadingAudio);
  const isOutSpeaking =
    voiceState.activeId === 'tr_out' && (voiceState.isSpeaking || voiceState.isLoadingAudio);

  return (
    <div className="space-y-5">
      {/* Main Translator Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
        {/* Top Direction Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Languages className="h-4 w-4 text-blue-700 dark:text-blue-400" />
              <span>English ↔ नेपाली Translator &amp; Offline Voice</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Voice speaking works 100% OFFLINE instantly (Slow / Normal / Fast).{' '}
              {onlineAiStatus.serverAiReady
                ? 'Online translation sync is connected for full sentences.'
                : `${allWords.length.toLocaleString()} A–Z English & Nepali words work completely offline.`}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
              {onlineAiStatus.serverAiReady ? (
                <>
                  <Globe className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-emerald-700 dark:text-emerald-400">Online Sync Active</span>
                </>
              ) : (
                <>
                  <HardDrive className="h-3.5 w-3.5 text-slate-500" />
                  <span>Offline Mode</span>
                </>
              )}
            </span>
          </div>
        </div>

        {/* Inline Offline Voice Speed & Quality Bar */}
        <VoiceControlBar variant="inline" />

        {/* Language Swap Controls */}
        <div className="flex items-center gap-2">
          <div className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-center text-sm font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white">
            {fromLang === 'en' ? 'English' : 'नेपाली (Nepali)'}
          </div>
          <button
            type="button"
            onClick={handleSwap}
            title="Swap English and Nepali"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
          >
            <ArrowLeftRight className="h-4 w-4" />
          </button>
          <div className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-center text-sm font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white">
            {toLang === 'ne' ? 'नेपाली (Nepali)' : 'English'}
          </div>
        </div>

        {/* Input & Output Side-by-Side */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Source Box */}
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3 dark:border-slate-700 dark:bg-slate-800/50">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {fromLang === 'en' ? 'Type or Speak English' : 'नेपालीमा लेख्नुहोस् वा बोल्नुहोस्'}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleToggleMic()}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                    listening
                      ? 'bg-rose-600 text-white hover:bg-rose-700'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-blue-50 hover:text-blue-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                  <span>{listening ? 'Stop Mic' : 'Speak'}</span>
                </button>
                <button
                  type="button"
                  disabled={!inputText.trim()}
                  onClick={() =>
                    void speakTextHybrid({
                      text: inputText,
                      language: fromLang,
                      activeId: 'tr_src',
                    })
                  }
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold disabled:opacity-40 ${
                    isSourceSpeaking
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-200'
                  }`}
                >
                  {voiceState.activeId === 'tr_src' && voiceState.isLoadingAudio ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : isSourceSpeaking ? (
                    <Square className="h-3 w-3" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5" />
                  )}
                  <span>{isSourceSpeaking ? 'Stop' : 'Listen'}</span>
                </button>
              </div>
            </div>

            <textarea
              rows={4}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={
                fromLang === 'en'
                  ? 'Write any English word, sentence, or textbook paragraph...'
                  : 'कुनै पनि नेपाली शब्द वा वाक्य यहाँ लेख्नुहोस्...'
              }
              className="w-full resize-none rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />

            {micStatus && (
              <p className="text-xs font-medium text-blue-700 dark:text-blue-400">{micStatus}</p>
            )}
            {micError && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{micError}</p>
            )}

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setInputText('');
                  setResult(null);
                  stopSpeaking();
                }}
                className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400"
              >
                Clear
              </button>
              <button
                type="button"
                disabled={busy || !inputText.trim()}
                onClick={() => void runTranslate()}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-xl bg-blue-700 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
              >
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Languages className="h-3.5 w-3.5" />}
                <span>Translate ({fromLang === 'en' ? 'EN → नेपाली' : 'नेपाली → EN'})</span>
              </button>
            </div>
          </div>

          {/* Translated Output Box */}
          <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-3.5 space-y-3 dark:border-blue-900/60 dark:bg-blue-950/20">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-blue-800 dark:text-blue-300">
                {toLang === 'ne' ? 'नेपाली अनुवाद (Nepali Translation)' : 'English Translation'}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={!result?.translatedText}
                  onClick={() =>
                    result?.translatedText &&
                    void speakTextHybrid({
                      text: result.translatedText,
                      language: toLang,
                      activeId: 'tr_out',
                    })
                  }
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold disabled:opacity-40 ${
                    isOutSpeaking
                      ? 'bg-blue-700 text-white'
                      : 'border border-blue-300 bg-white text-blue-700 hover:bg-blue-50 dark:border-blue-800 dark:bg-slate-900 dark:text-blue-300'
                  }`}
                >
                  {voiceState.activeId === 'tr_out' && voiceState.isLoadingAudio ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : isOutSpeaking ? (
                    <Square className="h-3 w-3" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5" />
                  )}
                  <span>{isOutSpeaking ? 'Stop Voice' : 'Listen Voice'}</span>
                </button>
                <button
                  type="button"
                  disabled={!result?.translatedText}
                  onClick={() => void handleCopy()}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>

            <div className="min-h-[112px] rounded-lg border border-blue-100 bg-white p-3.5 text-sm leading-relaxed text-slate-900 dark:border-blue-900/50 dark:bg-slate-900 dark:text-slate-100">
              {busy ? (
                <div className="flex items-center gap-2 text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin text-blue-700" />
                  <span>Translating...</span>
                </div>
              ) : result?.translatedText ? (
                <div className="space-y-2.5">
                  <p className="text-base font-semibold text-slate-900 dark:text-white whitespace-pre-wrap">
                    {result.translatedText}
                  </p>
                  {result.pronunciation && (
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      <span className="font-semibold">Pronunciation:</span> {result.pronunciation}
                    </p>
                  )}
                  {result.exampleSentence && (
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      <span className="font-semibold">Example:</span> {result.exampleSentence}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-400 dark:text-slate-500">
                  Translation appears here. Click &ldquo;Listen Voice&rdquo; for instant offline English or Nepali pronunciation.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Quick 1-click School Phrases */}
        <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Quick Offline English ↔ नेपाली Phrases:
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {QUICK_PHRASES.map((p) => (
              <button
                key={p.text}
                type="button"
                onClick={() => {
                  setFromLang(p.from);
                  setToLang(p.to);
                  setInputText(p.text);
                  void runTranslate(p.text, p.from, p.to);
                }}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {p.text}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Full Offline A–Z English & Nepali Dictionary (1,300+ Words + Custom Import) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span>
                Complete A–Z Offline English &amp; नेपाली Dictionary ({allWords.length.toLocaleString()} Words)
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              100% Offline A–Z Dictionary — search in English, नेपाली, or Roman spelling and listen offline immediately.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-60">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={wordSearch}
                onChange={(e) => setWordSearch(e.target.value)}
                placeholder="Search English, नेपाली or roman..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <button
              type="button"
              onClick={() => setShowAddImport((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              Add / Import Words
            </button>
          </div>
        </div>

        {/* Optional Add Single Word / Import .txt/.csv Dictionary Panel */}
        {showAddImport && (
          <div className="grid grid-cols-1 gap-4 rounded-xl border border-blue-200 bg-blue-50/40 p-4 lg:grid-cols-2 dark:border-blue-900/60 dark:bg-blue-950/20">
            <form onSubmit={handleAddSingleWord} className="space-y-2.5">
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                Add New Word (Saves Offline)
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <input
                  type="text"
                  required
                  value={newEn}
                  onChange={(e) => setNewEn(e.target.value)}
                  placeholder="English word"
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  required
                  value={newNe}
                  onChange={(e) => setNewNe(e.target.value)}
                  placeholder="नेपाली शब्द"
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  value={newRoman}
                  onChange={(e) => setNewRoman(e.target.value)}
                  placeholder="Roman (optional)"
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
              >
                <Plus className="h-3.5 w-3.5" />
                Save Word Offline
              </button>
            </form>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  Bulk Import Any Dictionary (.txt / .csv or Paste)
                </p>
                <input
                  ref={importFileRef}
                  type="file"
                  accept=".txt,.csv,text/plain,text/csv"
                  onChange={(e) => void handleImportFile(e.target.files?.[0])}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => importFileRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
                >
                  <FileUp className="h-3 w-3" />
                  Upload .txt / .csv
                </button>
              </div>
              <textarea
                rows={2}
                value={bulkImportText}
                onChange={(e) => setBulkImportText(e.target.value)}
                placeholder={'Paste word pairs (1 per line):\nApple - स्याउ\nपानी - Water'}
                className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              <button
                type="button"
                disabled={!bulkImportText.trim()}
                onClick={handleImportBulkText}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-40"
              >
                Import Pasted List
              </button>
            </div>
          </div>
        )}

        {/* A–Z Alphabet Index Bar */}
        <div className="flex flex-wrap items-center gap-1 border-b border-slate-100 pb-3 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setSelectedLetter('All')}
            className={`rounded-md px-2.5 py-1 text-xs font-bold transition-colors ${
              selectedLetter === 'All'
                ? 'bg-blue-700 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            A–Z
          </button>
          {ALPHABET.map((letter) => (
            <button
              key={letter}
              type="button"
              onClick={() => setSelectedLetter(letter)}
              className={`h-7 w-7 rounded-md font-mono-num text-xs font-bold transition-colors ${
                selectedLetter === letter
                  ? 'bg-blue-700 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-blue-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {letter}
            </button>
          ))}
        </div>

        {/* Category Filter Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('All')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              selectedCategory === 'All'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            All Categories ({filteredWords.length.toLocaleString()})
          </button>
          {WORD_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                selectedCategory === cat
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Paginated Word Grid */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 max-h-[480px] overflow-y-auto pr-1">
          {visibleWords.map((item, idx) => {
            const enId = `wb_en_${safeDictPage}_${idx}`;
            const neId = `wb_ne_${safeDictPage}_${idx}`;
            const speakingEn = voiceState.activeId === enId && voiceState.isSpeaking;
            const speakingNe = voiceState.activeId === neId && voiceState.isSpeaking;

            return (
              <div
                key={`${item.en}_${item.ne}`}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3 hover:border-blue-300 hover:bg-white transition-colors dark:border-slate-700 dark:bg-slate-800/50 dark:hover:border-blue-700"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {item.en}
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-blue-700 dark:text-blue-400">
                    {item.ne}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {item.roman} · {item.category}
                  </p>
                </div>

                <div className="mt-2.5 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      void speakTextHybrid({
                        text: item.en,
                        language: 'en',
                        activeId: enId,
                      })
                    }
                    className={`flex-1 inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors ${
                      speakingEn
                        ? 'bg-blue-700 text-white'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-blue-50 hover:text-blue-700 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200'
                    }`}
                  >
                    {speakingEn ? <Square className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
                    <span>EN</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void speakTextHybrid({
                        text: item.ne,
                        language: 'ne',
                        activeId: neId,
                      })
                    }
                    className={`flex-1 inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors ${
                      speakingNe
                        ? 'bg-emerald-600 text-white'
                        : 'border border-emerald-200 bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                    }`}
                  >
                    {speakingNe ? <Square className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
                    <span>नेपाली</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFromLang('en');
                      setToLang('ne');
                      setInputText(item.en);
                      void runTranslate(item.en, 'en', 'ne');
                    }}
                    title="Load into Translator"
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-300"
                  >
                    Use
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Pagination Bar */}
        {filteredWords.length > PAGE_SIZE && (
          <div className="flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
            <button
              type="button"
              disabled={safeDictPage <= 1}
              onClick={() => setDictPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Previous
            </button>
            <span className="font-mono-num text-xs font-semibold text-slate-600 dark:text-slate-400">
              Page {safeDictPage} of {totalDictPages} ({filteredWords.length.toLocaleString()} words)
            </span>
            <button
              type="button"
              disabled={safeDictPage >= totalDictPages}
              onClick={() => setDictPage((p) => Math.min(totalDictPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-40"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {filteredWords.length === 0 && (
          <p className="py-6 text-center text-xs text-slate-500">
            No offline word matched &ldquo;{wordSearch}&rdquo;. Try typing it in the Translator above or add it with &ldquo;+ Add / Import Words&rdquo;!
          </p>
        )}
      </div>
    </div>
  );
};
