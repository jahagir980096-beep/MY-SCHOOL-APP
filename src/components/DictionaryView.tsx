import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileUp,
  Languages,
  Loader2,
  Plus,
  Search,
  Square,
  SquareStack,
  Volume2,
  X,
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
  addCustomUrduEntry,
  getAllOfflineUrduEntries,
  URDU_CATEGORIES,
  type OfflineUrduEntry,
  type UrduCategory,
} from '../lib/offlineUrduDictionary';
import {
  getVoiceState,
  speakTextHybrid,
  stopSpeaking,
  subscribeVoiceState,
  translateEnglishNepali,
  type TranslationResult,
  type VoicePlaybackState,
} from '../lib/voiceAndAi';
import { VoiceControlBar } from './VoiceControlBar';
import type { StudyLanguage } from '../types';

type DictSection = 'english' | 'nepali' | 'urdu' | 'translate';
type DisplayMode = 'book' | 'single';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

const NEPALI_INDEX_CHARS: Array<{ label: string; chars: string }> = [
  { label: 'अ–औ', chars: 'अआइईउऊऋएऐओऔ' },
  { label: 'क', chars: 'कखगघङ' },
  { label: 'च', chars: 'चछजझञ' },
  { label: 'ट', chars: 'टठडढण' },
  { label: 'त', chars: 'तथदधन' },
  { label: 'प', chars: 'पफबभम' },
  { label: 'य', chars: 'यरलव' },
  { label: 'श–ह', chars: 'शषसहक्षत्रज्ञ' },
];

const URDU_INDEX_CHARS = ['ا', 'ب', 'ت', 'ج', 'ح', 'خ', 'د', 'ر', 'س', 'ش', 'ص', 'ع', 'ف', 'ق', 'ک', 'گ', 'ل', 'م', 'ن', 'و', 'ہ', 'ی'];

// 27 words per printed book page (3 columns × 9 rows — locked cleanly to 1 full screen without scrolling)
const BOOK_PAGE_SIZE = 27;

export const DictionaryView: React.FC = () => {
  const { onlineAiStatus, preferredLanguage, showToast } = useSchool();
  const isNe = preferredLanguage === 'ne';

  const [section, setSection] = useState<DictSection>('english');
  const [displayMode, setDisplayMode] = useState<DisplayMode>('book');

  const [enNeWords, setEnNeWords] = useState<OfflineWordEntry[]>(() =>
    getAllOfflineDictionaryEntries()
  );
  const [urduWords, setUrduWords] = useState<OfflineUrduEntry[]>(() =>
    getAllOfflineUrduEntries()
  );

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEnNeCategory, setSelectedEnNeCategory] = useState<WordCategory | 'All'>('All');
  const [selectedUrduCategory, setSelectedUrduCategory] = useState<UrduCategory | 'All'>('All');

  // Book pagination & 1-by-1 index
  const [bookPage, setBookPage] = useState(1);
  const [singleIdx, setSingleIdx] = useState(0);
  const [pageJumpInput, setPageJumpInput] = useState('');

  // Add / Import Drawer
  const [showAddDrawer, setShowAddDrawer] = useState(false);
  const [newEn, setNewEn] = useState('');
  const [newNe, setNewNe] = useState('');
  const [newRoman, setNewRoman] = useState('');
  const [newUrduScript, setNewUrduScript] = useState('');
  const [newUrduRoman, setNewUrduRoman] = useState('');
  const [newUrduEn, setNewUrduEn] = useState('');
  const [newUrduNe, setNewUrduNe] = useState('');
  const [bulkImportText, setBulkImportText] = useState('');
  const importFileRef = useRef<HTMLInputElement | null>(null);

  // Quick Translator state
  const [fromLang, setFromLang] = useState<StudyLanguage>('en');
  const [toLang, setToLang] = useState<StudyLanguage>('ne');
  const [trInput, setTrInput] = useState('');
  const [trResult, setTrResult] = useState<TranslationResult | null>(null);
  const [trBusy, setTrBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  // Voice playback state
  const [voiceState, setVoiceState] = useState<VoicePlaybackState>(() => getVoiceState());
  useEffect(() => subscribeVoiceState(setVoiceState), []);

  // Reset to page 1 when section/search/category changes
  useEffect(() => {
    setBookPage(1);
    setSingleIdx(0);
  }, [section, searchQuery, selectedEnNeCategory, selectedUrduCategory]);

  // Continuous A–Z sorted English book entries
  const filteredEnglish = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enNeWords
      .filter((w) => {
        if (selectedEnNeCategory !== 'All' && w.category !== selectedEnNeCategory) return false;
        if (!q) return true;
        return (
          w.en.toLowerCase().includes(q) ||
          w.ne.includes(q) ||
          w.roman.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.en.localeCompare(b.en, 'en', { sensitivity: 'base' }));
  }, [enNeWords, searchQuery, selectedEnNeCategory]);

  // Continuous क–ह sorted Nepali book entries
  const filteredNepali = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enNeWords
      .filter((w) => {
        if (selectedEnNeCategory !== 'All' && w.category !== selectedEnNeCategory) return false;
        if (!q) return true;
        return (
          w.ne.includes(q) ||
          w.roman.toLowerCase().includes(q) ||
          w.en.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.ne.localeCompare(b.ne, 'ne'));
  }, [enNeWords, searchQuery, selectedEnNeCategory]);

  // Continuous ا–ی sorted Urdu book entries
  const filteredUrdu = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return urduWords
      .filter((w) => {
        if (selectedUrduCategory !== 'All' && w.category !== selectedUrduCategory) return false;
        if (!q) return true;
        return (
          w.ur.includes(q) ||
          w.roman.toLowerCase().includes(q) ||
          w.en.toLowerCase().includes(q) ||
          w.ne.includes(q)
        );
      })
      .sort((a, b) => a.ur.localeCompare(b.ur, 'ur'));
  }, [urduWords, searchQuery, selectedUrduCategory]);

  const activeCount =
    section === 'english'
      ? filteredEnglish.length
      : section === 'nepali'
        ? filteredNepali.length
        : section === 'urdu'
          ? filteredUrdu.length
          : 0;

  const totalBookPages = Math.max(1, Math.ceil(activeCount / BOOK_PAGE_SIZE));
  const safeBookPage = Math.min(Math.max(1, bookPage), totalBookPages);
  const safeSingleIdx = activeCount > 0 ? Math.min(singleIdx, activeCount - 1) : 0;

  const pageStartIdx = (safeBookPage - 1) * BOOK_PAGE_SIZE;

  const visibleEnglishPage = useMemo(
    () => filteredEnglish.slice(pageStartIdx, pageStartIdx + BOOK_PAGE_SIZE),
    [filteredEnglish, pageStartIdx]
  );

  const visibleNepaliPage = useMemo(
    () => filteredNepali.slice(pageStartIdx, pageStartIdx + BOOK_PAGE_SIZE),
    [filteredNepali, pageStartIdx]
  );

  const visibleUrduPage = useMemo(
    () => filteredUrdu.slice(pageStartIdx, pageStartIdx + BOOK_PAGE_SIZE),
    [filteredUrdu, pageStartIdx]
  );

  // Compute exact starting page for each English letter A–Z so clicking "B" flips straight to B's page!
  const englishLetterStartPage = useMemo(() => {
    const map: Record<string, number> = {};
    filteredEnglish.forEach((w, idx) => {
      const ch = w.en.trim().charAt(0).toUpperCase();
      if (ch && map[ch] === undefined) {
        map[ch] = Math.floor(idx / BOOK_PAGE_SIZE) + 1;
      }
    });
    return map;
  }, [filteredEnglish]);

  const nepaliGroupStartPage = useMemo(() => {
    const map: Record<string, number> = {};
    for (const grp of NEPALI_INDEX_CHARS) {
      const idx = filteredNepali.findIndex((w) => grp.chars.includes(w.ne.trim().charAt(0)));
      if (idx >= 0) {
        map[grp.label] = Math.floor(idx / BOOK_PAGE_SIZE) + 1;
      }
    }
    return map;
  }, [filteredNepali]);

  const urduLetterStartPage = useMemo(() => {
    const map: Record<string, number> = {};
    for (const ch of URDU_INDEX_CHARS) {
      const idx = filteredUrdu.findIndex((w) => w.ur.trim().startsWith(ch));
      if (idx >= 0) {
        map[ch] = Math.floor(idx / BOOK_PAGE_SIZE) + 1;
      }
    }
    return map;
  }, [filteredUrdu]);

  // Active letter shown on current page (for highlighting thumb index & running book header)
  const currentPageGuide = useMemo(() => {
    if (section === 'english' && visibleEnglishPage.length > 0) {
      const first = visibleEnglishPage[0].en;
      const last = visibleEnglishPage[visibleEnglishPage.length - 1].en;
      const letters = Array.from(
        new Set(visibleEnglishPage.map((w) => w.en.trim().charAt(0).toUpperCase()).filter(Boolean))
      );
      return {
        first,
        last,
        lettersLabel: letters.length > 1 ? `${letters[0]}–${letters[letters.length - 1]}` : letters[0] || '',
        activeLetters: new Set(letters),
      };
    }
    if (section === 'nepali' && visibleNepaliPage.length > 0) {
      const first = visibleNepaliPage[0].ne;
      const last = visibleNepaliPage[visibleNepaliPage.length - 1].ne;
      const firstCh = first.trim().charAt(0);
      const lastCh = last.trim().charAt(0);
      return {
        first,
        last,
        lettersLabel: firstCh === lastCh ? firstCh : `${firstCh}–${lastCh}`,
        activeLetters: new Set([firstCh, lastCh]),
      };
    }
    if (section === 'urdu' && visibleUrduPage.length > 0) {
      const first = visibleUrduPage[0].ur;
      const last = visibleUrduPage[visibleUrduPage.length - 1].ur;
      const firstCh = first.trim().charAt(0);
      const lastCh = last.trim().charAt(0);
      return {
        first,
        last,
        lettersLabel: firstCh === lastCh ? firstCh : `${firstCh}–${lastCh}`,
        activeLetters: new Set([firstCh, lastCh]),
      };
    }
    return { first: '', last: '', lettersLabel: '', activeLetters: new Set<string>() };
  }, [section, visibleEnglishPage, visibleNepaliPage, visibleUrduPage]);

  // Keyboard navigation (← / → arrows flip Book pages or 1-by-1 cards!)
  useEffect(() => {
    if (section === 'translate' || showAddDrawer) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        if (displayMode === 'book') {
          setBookPage((p) => Math.min(totalBookPages, p + 1));
        } else {
          setSingleIdx((i) => Math.min(Math.max(0, activeCount - 1), i + 1));
        }
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        if (displayMode === 'book') {
          setBookPage((p) => Math.max(1, p - 1));
        } else {
          setSingleIdx((i) => Math.max(0, i - 1));
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [section, showAddDrawer, displayMode, totalBookPages, activeCount]);

  const handleJumpToEnglishLetter = (letter: string) => {
    const targetPage = englishLetterStartPage[letter];
    if (targetPage) {
      setBookPage(targetPage);
      const firstIdx = filteredEnglish.findIndex((w) => w.en.toUpperCase().startsWith(letter));
      if (firstIdx >= 0) setSingleIdx(firstIdx);
    }
  };

  const handleJumpToNepaliGroup = (label: string, chars: string) => {
    const targetPage = nepaliGroupStartPage[label];
    if (targetPage) {
      setBookPage(targetPage);
      const firstIdx = filteredNepali.findIndex((w) => chars.includes(w.ne.trim().charAt(0)));
      if (firstIdx >= 0) setSingleIdx(firstIdx);
    }
  };

  const handleJumpToUrduLetter = (letter: string) => {
    const targetPage = urduLetterStartPage[letter];
    if (targetPage) {
      setBookPage(targetPage);
      const firstIdx = filteredUrdu.findIndex((w) => w.ur.trim().startsWith(letter));
      if (firstIdx >= 0) setSingleIdx(firstIdx);
    }
  };

  const handleAddEnNeWord = (e: React.FormEvent) => {
    e.preventDefault();
    const added = addCustomDictionaryEntry({
      en: newEn,
      ne: newNe,
      roman: newRoman,
      category: selectedEnNeCategory === 'All' ? 'Daily & Greetings' : selectedEnNeCategory,
    });
    if (added) {
      setEnNeWords(getAllOfflineDictionaryEntries());
      setNewEn('');
      setNewNe('');
      setNewRoman('');
      showToast(
        isNe
          ? `"${added.en} = ${added.ne}" शब्दकोशमा थपियो!`
          : `Added "${added.en} = ${added.ne}" to Dictionary!`
      );
    }
  };

  const handleAddUrduWord = (e: React.FormEvent) => {
    e.preventDefault();
    const added = addCustomUrduEntry({
      ur: newUrduScript,
      roman: newUrduRoman,
      en: newUrduEn,
      ne: newUrduNe,
      category: selectedUrduCategory === 'All' ? 'Daily & Greetings' : selectedUrduCategory,
    });
    if (added) {
      setUrduWords(getAllOfflineUrduEntries());
      setNewUrduScript('');
      setNewUrduRoman('');
      setNewUrduEn('');
      setNewUrduNe('');
      showToast(
        isNe
          ? `"${added.ur} (${added.en})" उर्दू शब्दकोशमा थपियो!`
          : `Added "${added.ur} (${added.en})" to Urdu Dictionary!`
      );
    }
  };

  const handleImportBulk = () => {
    if (!bulkImportText.trim()) return;
    const { addedCount } = importDictionaryFromText(bulkImportText);
    setEnNeWords(getAllOfflineDictionaryEntries());
    setBulkImportText('');
    showToast(
      addedCount > 0
        ? isNe
          ? `${addedCount} नयाँ शब्दहरू अफलाइन थपिए!`
          : `Imported ${addedCount} new words offline!`
        : isNe
          ? 'ढाँचा: English - नेपाली (प्रति लाइन एक जोडी)'
          : 'Use format: English - नेपाली (one pair per line).'
    );
  };

  const handleImportFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const { addedCount } = importDictionaryFromText(text);
      setEnNeWords(getAllOfflineDictionaryEntries());
      showToast(
        addedCount > 0
          ? isNe
            ? `"${file.name}" बाट ${addedCount} शब्दहरू थपिए!`
            : `Imported ${addedCount} words from "${file.name}"!`
          : isNe
            ? 'फाइलमा मान्य शब्द जोडी फेला परेन।'
            : 'No valid word pairs found in file.'
      );
    } catch {
      showToast(isNe ? 'फाइल पढ्न सकिएन।' : 'Could not read file.');
    }
  };

  const handleTranslate = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = trInput.trim();
    if (!trimmed) return;
    setTrBusy(true);
    try {
      const res = await translateEnglishNepali({ text: trimmed, from: fromLang, to: toLang });
      setTrResult(res);
    } finally {
      setTrBusy(false);
    }
  };

  const handleSwapLang = () => {
    setFromLang(toLang);
    setToLang(fromLang);
    if (trResult?.translatedText) {
      setTrInput(trResult.translatedText);
      setTrResult(null);
    }
  };

  const handleCopyResult = async () => {
    if (!trResult?.translatedText) return;
    try {
      await navigator.clipboard.writeText(trResult.translatedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const speakWord = (id: string, text: string, language: 'en' | 'ne' | 'ur', romanFallback?: string) => {
    if (voiceState.isSpeaking && voiceState.activeId === id) {
      stopSpeaking();
      return;
    }
    void speakTextHybrid({ text, language, activeId: id, romanFallback });
  };

  const renderSpeakChip = (
    id: string,
    text: string,
    language: 'en' | 'ne' | 'ur',
    label: string,
    romanFallback?: string
  ) => {
    const isActive =
      (voiceState.isSpeaking || voiceState.isLoadingAudio) && voiceState.activeId === id;
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          speakWord(id, text, language, romanFallback);
        }}
        title={isNe ? `${label} उच्चारण सुन्नुहोस्` : `Listen (${label})`}
        className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-bold transition-colors shrink-0 ${
          isActive
            ? 'bg-rose-600 text-white'
            : language === 'en'
              ? 'bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300'
              : language === 'ne'
                ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300'
                : 'bg-amber-50 text-amber-800 hover:bg-amber-100 dark:bg-amber-950/60 dark:text-amber-200'
        }`}
      >
        {isActive ? <Square className="h-2.5 w-2.5" /> : <Volume2 className="h-2.5 w-2.5" />}
        <span>{label}</span>
      </button>
    );
  };

  const handlePageJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number.parseInt(pageJumpInput, 10);
    if (Number.isFinite(num) && num >= 1 && num <= totalBookPages) {
      setBookPage(num);
      setPageJumpInput('');
    }
  };

  // ============================================================================
  // BOOK PAGE VIEW (FIXED FULL-VIEWPORT PRINTED DICTIONARY BOOK)
  // ============================================================================
  const isFixedBookLayout = section !== 'translate' && displayMode === 'book';

  return (
    <div
      className={
        isFixedBookLayout
          ? 'flex flex-col h-[calc(100vh-118px)] min-h-[540px] max-h-[920px] overflow-hidden gap-2'
          : 'space-y-3'
      }
    >
      {/* Compact Top Control Bar */}
      <div className="shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Section Tabs */}
          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                {
                  id: 'english',
                  label: isNe ? 'English किताब' : 'English Book',
                  count: enNeWords.length,
                },
                {
                  id: 'nepali',
                  label: isNe ? 'नेपाली किताब' : 'Nepali Book',
                  count: enNeWords.length,
                },
                {
                  id: 'urdu',
                  label: isNe ? 'उर्दू शब्दकोश (اردو)' : 'Urdu Book (اردو)',
                  count: urduWords.length,
                },
                {
                  id: 'translate',
                  label: isNe ? 'अनुवादक' : 'Translator',
                  count: 0,
                },
              ] as Array<{ id: DictSection; label: string; count: number }>
            ).map((tab) => {
              const active = section === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSection(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors ${
                    active
                      ? 'bg-blue-700 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {tab.id === 'translate' ? (
                    <Languages className="h-3.5 w-3.5" />
                  ) : (
                    <BookOpen className="h-3.5 w-3.5" />
                  )}
                  <span>{tab.label}</span>
                  {tab.count > 0 && (
                    <span
                      className={`font-mono-num text-[10px] px-1 rounded ${
                        active ? 'bg-blue-800 text-blue-100' : 'bg-white/80 text-slate-500 dark:bg-slate-900 dark:text-slate-400'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Search + Category + Mode + Add */}
          {section !== 'translate' && (
            <div className="flex flex-wrap items-center gap-1.5">
              <div className="relative w-44 sm:w-56">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={isNe ? 'शब्द खोज्नुहोस्...' : 'Search any word...'}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-7 text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    aria-label="Clear search"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {section !== 'urdu' ? (
                <select
                  value={selectedEnNeCategory}
                  onChange={(e) => setSelectedEnNeCategory(e.target.value as WordCategory | 'All')}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 max-w-[140px]"
                  aria-label="Word Category"
                >
                  <option value="All">{isNe ? 'सबै विषय' : 'All Topics'}</option>
                  {WORD_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              ) : (
                <select
                  value={selectedUrduCategory}
                  onChange={(e) => setSelectedUrduCategory(e.target.value as UrduCategory | 'All')}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 max-w-[140px]"
                  aria-label="Urdu Category"
                >
                  <option value="All">{isNe ? 'सबै विषय' : 'All Topics'}</option>
                  {URDU_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              )}

              {/* Book Page vs 1-by-1 Switch */}
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setDisplayMode('book')}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold transition-colors ${
                    displayMode === 'book'
                      ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-900 dark:text-blue-400'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                  }`}
                >
                  <BookOpen className="h-3 w-3" />
                  {isNe ? 'किताब पेज' : 'Book Page'}
                </button>
                <button
                  type="button"
                  onClick={() => setDisplayMode('single')}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold transition-colors ${
                    displayMode === 'single'
                      ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-900 dark:text-blue-400'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                  }`}
                >
                  <SquareStack className="h-3 w-3" />
                  {isNe ? '१-१ कार्ड' : '1-by-1'}
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowAddDrawer((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1.5 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
              >
                <Plus className="h-3.5 w-3.5" />
                {isNe ? 'थप्नुहोस्' : 'Add'}
              </button>
            </div>
          )}
        </div>

        {/* Book Thumb-Index Strip (Jump straight to A, B, C... or क–ह or اردو page!) */}
        {section !== 'translate' && (
          <div className="mt-2 flex items-center gap-1 overflow-x-auto border-t border-slate-100 pt-1.5 dark:border-slate-800">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 shrink-0 mr-1">
              {isNe ? 'अक्षर जानुहोस्:' : 'Jump:'}
            </span>
            {section === 'english' &&
              ALPHABET.map((letter) => {
                const startPage = englishLetterStartPage[letter];
                const isOnCurrentPage = currentPageGuide.activeLetters.has(letter);
                return (
                  <button
                    key={letter}
                    type="button"
                    disabled={!startPage}
                    onClick={() => handleJumpToEnglishLetter(letter)}
                    title={
                      startPage
                        ? isNe
                          ? `${letter} शब्दहरू (पेज ${startPage})`
                          : `Jump to ${letter} words (Page ${startPage})`
                        : ''
                    }
                    className={`h-6 min-w-[24px] rounded px-1.5 text-[11px] font-bold transition-colors shrink-0 ${
                      isOnCurrentPage
                        ? 'bg-amber-600 text-white shadow-xs'
                        : startPage
                          ? 'bg-slate-100 text-slate-700 hover:bg-blue-100 hover:text-blue-800 dark:bg-slate-800 dark:text-slate-200'
                          : 'bg-slate-50 text-slate-300 cursor-not-allowed dark:bg-slate-900 dark:text-slate-700'
                    }`}
                  >
                    {letter}
                  </button>
                );
              })}

            {section === 'nepali' &&
              NEPALI_INDEX_CHARS.map((grp) => {
                const startPage = nepaliGroupStartPage[grp.label];
                const active = Array.from(currentPageGuide.activeLetters).some((c) =>
                  grp.chars.includes(c)
                );
                return (
                  <button
                    key={grp.label}
                    type="button"
                    disabled={!startPage}
                    onClick={() => handleJumpToNepaliGroup(grp.label, grp.chars)}
                    className={`h-6 rounded px-2 text-xs font-bold transition-colors shrink-0 ${
                      active
                        ? 'bg-amber-600 text-white shadow-xs'
                        : startPage
                          ? 'bg-slate-100 text-slate-700 hover:bg-emerald-100 hover:text-emerald-800 dark:bg-slate-800 dark:text-slate-200'
                          : 'bg-slate-50 text-slate-300 cursor-not-allowed dark:bg-slate-900 dark:text-slate-700'
                    }`}
                  >
                    {grp.label}
                  </button>
                );
              })}

            {section === 'urdu' &&
              URDU_INDEX_CHARS.map((ch) => {
                const startPage = urduLetterStartPage[ch];
                const active = currentPageGuide.activeLetters.has(ch);
                return (
                  <button
                    key={ch}
                    type="button"
                    disabled={!startPage}
                    onClick={() => handleJumpToUrduLetter(ch)}
                    dir="rtl"
                    className={`h-6 min-w-[26px] rounded px-1.5 text-sm font-bold transition-colors shrink-0 ${
                      active
                        ? 'bg-amber-600 text-white shadow-xs'
                        : startPage
                          ? 'bg-slate-100 text-slate-700 hover:bg-amber-100 hover:text-amber-900 dark:bg-slate-800 dark:text-slate-200'
                          : 'bg-slate-50 text-slate-300 cursor-not-allowed dark:bg-slate-900 dark:text-slate-700'
                    }`}
                  >
                    {ch}
                  </button>
                );
              })}
          </div>
        )}
      </div>

      {/* Add / Bulk Import Modal Overlay (keeps Book Page fixed underneath) */}
      {showAddDrawer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {isNe ? 'नयाँ शब्द थप्नुहोस् वा फाइल Import गर्नुहोस्' : 'Add Custom Words or Bulk Import'}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddDrawer(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {section === 'urdu' ? (
              <form onSubmit={handleAddUrduWord} className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  dir="rtl"
                  value={newUrduScript}
                  onChange={(e) => setNewUrduScript(e.target.value)}
                  placeholder="اردو لفظ (उदा. کتاب)"
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
                <input
                  type="text"
                  value={newUrduRoman}
                  onChange={(e) => setNewUrduRoman(e.target.value)}
                  placeholder="Roman (e.g. Kitaab)"
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
                <input
                  type="text"
                  required
                  value={newUrduEn}
                  onChange={(e) => setNewUrduEn(e.target.value)}
                  placeholder="English meaning"
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
                <input
                  type="text"
                  required
                  value={newUrduNe}
                  onChange={(e) => setNewUrduNe(e.target.value)}
                  placeholder="नेपाली अर्थ"
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
                <button
                  type="submit"
                  className="sm:col-span-2 rounded-lg bg-emerald-700 py-2 text-sm font-bold text-white hover:bg-emerald-800"
                >
                  {isNe ? 'उर्दू शब्द सेभ गर्नुहोस्' : 'Save Urdu Word'}
                </button>
              </form>
            ) : (
              <div className="mt-4 space-y-4">
                <form onSubmit={handleAddEnNeWord} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    required
                    value={newEn}
                    onChange={(e) => setNewEn(e.target.value)}
                    placeholder="English word"
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                  <input
                    type="text"
                    required
                    value={newNe}
                    onChange={(e) => setNewNe(e.target.value)}
                    placeholder="नेपाली अर्थ"
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                  <input
                    type="text"
                    value={newRoman}
                    onChange={(e) => setNewRoman(e.target.value)}
                    placeholder="Roman pronunciation"
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                  <button
                    type="submit"
                    className="sm:col-span-3 rounded-lg bg-blue-700 py-2 text-sm font-bold text-white hover:bg-blue-800"
                  >
                    {isNe ? 'शब्दकोशमा सेभ गर्नुहोस्' : 'Save to Offline Dictionary'}
                  </button>
                </form>

                <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      {isNe ? 'एकैपटक धेरै शब्द Import (English - नेपाली)' : 'Bulk Import (English - नेपाली)'}
                    </span>
                    <button
                      type="button"
                      onClick={() => importFileRef.current?.click()}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
                    >
                      <FileUp className="h-3.5 w-3.5" />
                      .TXT / .CSV
                    </button>
                    <input
                      ref={importFileRef}
                      type="file"
                      accept=".txt,.csv"
                      className="hidden"
                      onChange={(e) => void handleImportFile(e.target.files?.[0])}
                    />
                  </div>
                  <textarea
                    rows={3}
                    value={bulkImportText}
                    onChange={(e) => setBulkImportText(e.target.value)}
                    placeholder={'Apple - स्याउ\nBook - किताब'}
                    className="w-full rounded-lg border border-slate-300 p-2.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                  <button
                    type="button"
                    onClick={handleImportBulk}
                    className="mt-2 rounded-lg bg-emerald-700 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
                  >
                    {isNe ? 'Import गर्नुहोस्' : 'Import Words'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* PRINTED BOOK PAGE VIEW (FIXED FULL-SCREEN, MULTI-COLUMN, PAGE FLIP)   */}
      {/* ===================================================================== */}
      {section !== 'translate' && displayMode === 'book' && (
        <div className="flex-1 min-h-0 flex flex-col rounded-2xl border-2 border-amber-200/90 bg-[#fffdf7] shadow-sm overflow-hidden dark:border-slate-700 dark:bg-slate-900">
          {/* Running Book Guide-Word Header */}
          <div className="shrink-0 flex items-center justify-between gap-2 border-b border-amber-200/80 bg-amber-50/90 px-4 py-1.5 dark:border-slate-700 dark:bg-slate-800/90">
            <div className="flex items-center gap-2 min-w-0">
              {currentPageGuide.lettersLabel && (
                <span className="inline-flex h-6 min-w-[28px] items-center justify-center rounded-md bg-amber-700 px-1.5 font-display text-xs font-extrabold text-white">
                  {currentPageGuide.lettersLabel}
                </span>
              )}
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                {currentPageGuide.first || (isNe ? 'शब्दकोश' : 'Dictionary')}
              </span>
              {currentPageGuide.last && currentPageGuide.last !== currentPageGuide.first && (
                <>
                  <span className="text-slate-400">—</span>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                    {currentPageGuide.last}
                  </span>
                </>
              )}
            </div>
            <div className="flex items-center gap-3 shrink-0 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              <span className="hidden sm:inline">
                {isNe
                  ? `जम्मा ${activeCount.toLocaleString()} शब्द`
                  : `${activeCount.toLocaleString()} words`}
              </span>
              <span className="rounded bg-white px-2 py-0.5 font-mono-num font-bold text-amber-900 border border-amber-200 dark:bg-slate-900 dark:text-amber-300 dark:border-slate-700">
                {isNe
                  ? `पेज ${safeBookPage} / ${totalBookPages}`
                  : `Page ${safeBookPage} / ${totalBookPages}`}
              </span>
            </div>
          </div>

          {/* 3-Column Fixed Dictionary Book Page Body */}
          <div className="flex-1 min-h-0 overflow-y-auto xl:overflow-hidden px-3 py-2">
            {activeCount === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center p-6">
                <BookOpen className="h-10 w-10 text-slate-300 mb-2" />
                <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                  {isNe ? 'कुनै शब्द फेला परेन।' : 'No matching words found.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedEnNeCategory('All');
                    setSelectedUrduCategory('All');
                  }}
                  className="mt-2 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-bold text-white"
                >
                  {isNe ? 'फिल्टर हटाउनुहोस्' : 'Reset Filter'}
                </button>
              </div>
            ) : section === 'english' ? (
              <div className="grid h-full grid-cols-1 md:grid-cols-2 xl:grid-cols-3 xl:grid-rows-9 gap-x-3 gap-y-1">
                {visibleEnglishPage.map((w, idx) => {
                  const currLetter = w.en.trim().charAt(0).toUpperCase();
                  const prevLetter =
                    idx > 0 ? visibleEnglishPage[idx - 1].en.trim().charAt(0).toUpperCase() : '';
                  const isNewGroup = idx === 0 || currLetter !== prevLetter;
                  const wordKey = `en_${w.en}_${pageStartIdx + idx}`;
                  return (
                    <div
                      key={wordKey}
                      className="flex items-center justify-between gap-2 rounded-lg border border-amber-100/90 bg-white/90 px-2.5 py-1 hover:border-blue-300 hover:bg-blue-50/40 transition-colors dark:border-slate-800 dark:bg-slate-900/90 dark:hover:border-blue-700"
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        {isNewGroup ? (
                          <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded bg-amber-600 text-[11px] font-extrabold text-white">
                            {currLetter}
                          </span>
                        ) : (
                          <span className="w-5 shrink-0 text-center font-mono-num text-[10px] text-slate-300 dark:text-slate-600">
                            {pageStartIdx + idx + 1}
                          </span>
                        )}
                        <div className="min-w-0 flex-1 leading-tight">
                          <div className="flex items-baseline gap-1.5 min-w-0">
                            <span className="font-display text-[13px] font-bold text-slate-900 dark:text-white truncate">
                              {w.en}
                            </span>
                            {w.roman && (
                              <span className="text-[10px] text-slate-400 truncate hidden sm:inline">
                                ({w.roman})
                              </span>
                            )}
                          </div>
                          <p className="text-[12px] font-semibold text-emerald-800 dark:text-emerald-300 truncate">
                            {w.ne}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {renderSpeakChip(`en_${wordKey}`, w.en, 'en', 'EN')}
                        {renderSpeakChip(`ne_${wordKey}`, w.ne, 'ne', 'ने')}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : section === 'nepali' ? (
              <div className="grid h-full grid-cols-1 md:grid-cols-2 xl:grid-cols-3 xl:grid-rows-9 gap-x-3 gap-y-1">
                {visibleNepaliPage.map((w, idx) => {
                  const currChar = w.ne.trim().charAt(0);
                  const prevChar = idx > 0 ? visibleNepaliPage[idx - 1].ne.trim().charAt(0) : '';
                  const isNewGroup = idx === 0 || currChar !== prevChar;
                  const wordKey = `ne_${w.ne}_${pageStartIdx + idx}`;
                  return (
                    <div
                      key={wordKey}
                      className="flex items-center justify-between gap-2 rounded-lg border border-amber-100/90 bg-white/90 px-2.5 py-1 hover:border-emerald-300 hover:bg-emerald-50/40 transition-colors dark:border-slate-800 dark:bg-slate-900/90"
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        {isNewGroup ? (
                          <span className="inline-flex h-5 min-w-[22px] px-1 shrink-0 items-center justify-center rounded bg-emerald-700 text-[11px] font-extrabold text-white">
                            {currChar}
                          </span>
                        ) : (
                          <span className="w-5 shrink-0 text-center font-mono-num text-[10px] text-slate-300 dark:text-slate-600">
                            {pageStartIdx + idx + 1}
                          </span>
                        )}
                        <div className="min-w-0 flex-1 leading-tight">
                          <div className="flex items-baseline gap-1.5 min-w-0">
                            <span className="text-[13px] font-bold text-slate-900 dark:text-white truncate">
                              {w.ne}
                            </span>
                            {w.roman && (
                              <span className="text-[10px] text-slate-400 truncate hidden sm:inline">
                                ({w.roman})
                              </span>
                            )}
                          </div>
                          <p className="text-[12px] font-semibold text-blue-800 dark:text-blue-300 truncate">
                            {w.en}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {renderSpeakChip(`nep_${wordKey}`, w.ne, 'ne', 'ने')}
                        {renderSpeakChip(`eng_${wordKey}`, w.en, 'en', 'EN')}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="grid h-full grid-cols-1 md:grid-cols-2 xl:grid-cols-3 xl:grid-rows-9 gap-x-3 gap-y-1">
                {visibleUrduPage.map((w, idx) => {
                  const currChar = w.ur.trim().charAt(0);
                  const prevChar = idx > 0 ? visibleUrduPage[idx - 1].ur.trim().charAt(0) : '';
                  const isNewGroup = idx === 0 || currChar !== prevChar;
                  const wordKey = `ur_${w.ur}_${pageStartIdx + idx}`;
                  return (
                    <div
                      key={wordKey}
                      className="flex items-center justify-between gap-2 rounded-lg border border-amber-100/90 bg-white/90 px-2.5 py-1 hover:border-amber-400 hover:bg-amber-50/40 transition-colors dark:border-slate-800 dark:bg-slate-900/90"
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        {isNewGroup ? (
                          <span
                            dir="rtl"
                            className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded bg-amber-700 text-xs font-extrabold text-white"
                          >
                            {currChar}
                          </span>
                        ) : (
                          <span className="w-5 shrink-0 text-center font-mono-num text-[10px] text-slate-300 dark:text-slate-600">
                            {pageStartIdx + idx + 1}
                          </span>
                        )}
                        <div className="min-w-0 flex-1 leading-tight">
                          <div className="flex items-baseline gap-1.5 min-w-0">
                            <span
                              dir="rtl"
                              className="text-base font-bold text-slate-900 dark:text-white truncate"
                            >
                              {w.ur}
                            </span>
                            <span className="text-[10px] text-slate-400 truncate">({w.roman})</span>
                          </div>
                          <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 truncate">
                            {w.en} · <span className="text-emerald-700 dark:text-emerald-300">{w.ne}</span>
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {renderSpeakChip(`ur_${wordKey}`, w.ur, 'ur', 'اردو', w.roman)}
                        {renderSpeakChip(`uren_${wordKey}`, w.en, 'en', 'EN')}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Fixed Bottom Book Page-Turn Footer */}
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-t border-amber-200/80 bg-amber-50/90 px-4 py-2 dark:border-slate-700 dark:bg-slate-800/90">
            <button
              type="button"
              disabled={safeBookPage <= 1}
              onClick={() => setBookPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-amber-300 px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-amber-100 disabled:opacity-40 dark:bg-slate-900 dark:border-slate-600 dark:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
              {isNe ? 'अघिल्लो पेज' : 'Previous Page'}
            </button>

            <div className="flex items-center gap-2">
              <form onSubmit={handlePageJumpSubmit} className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {isNe ? 'पेज:' : 'Page:'}
                </span>
                <input
                  type="number"
                  min={1}
                  max={totalBookPages}
                  value={pageJumpInput}
                  onChange={(e) => setPageJumpInput(e.target.value)}
                  placeholder={String(safeBookPage)}
                  className="w-14 rounded-md border border-amber-300 bg-white px-2 py-1 text-center font-mono-num text-xs font-bold text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                  aria-label="Go to page number"
                />
                <span className="font-mono-num text-xs font-bold text-slate-600 dark:text-slate-300">
                  / {totalBookPages}
                </span>
              </form>
              <span className="hidden md:inline text-[11px] text-slate-500 dark:text-slate-400">
                {isNe ? '(← / → किबोर्डबाट पेज पल्टाउनुहोस्)' : '(Use ← / → keys to turn page)'}
              </span>
            </div>

            <button
              type="button"
              disabled={safeBookPage >= totalBookPages}
              onClick={() => setBookPage((p) => Math.min(totalBookPages, p + 1))}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-40"
            >
              {isNe ? 'अर्को पेज' : 'Next Page'}
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* OPTIONAL 1-BY-1 STUDY CARD MODE                                       */}
      {/* ===================================================================== */}
      {section !== 'translate' && displayMode === 'single' && (
        <div className="space-y-3">
          <VoiceControlBar variant="inline" />

          {activeCount === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                {isNe ? 'कुनै शब्द फेला परेन।' : 'No matching words found.'}
              </p>
            </div>
          ) : section === 'urdu' ? (
            (() => {
              const w = filteredUrdu[safeSingleIdx];
              if (!w) return null;
              return (
                <div className="rounded-2xl border border-amber-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900">
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-4">
                    <span className="font-semibold">{w.category}</span>
                    <span className="font-mono-num font-bold">
                      {safeSingleIdx + 1} / {activeCount}
                    </span>
                  </div>
                  <div className="text-center space-y-2 py-4">
                    <p dir="rtl" className="text-5xl font-bold text-slate-900 dark:text-white">
                      {w.ur}
                    </p>
                    <p className="text-sm font-semibold text-amber-700 dark:text-amber-300">
                      {w.roman}
                    </p>
                    <p className="text-2xl font-bold text-blue-800 dark:text-blue-300">{w.en}</p>
                    <p className="text-xl font-bold text-emerald-700 dark:text-emerald-300">{w.ne}</p>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                    {renderSpeakChip(`s_ur_${w.ur}_${safeSingleIdx}`, w.ur, 'ur', 'اردو', w.roman)}
                    {renderSpeakChip(`s_uren_${w.en}_${safeSingleIdx}`, w.en, 'en', 'English')}
                    {renderSpeakChip(`s_urne_${w.ne}_${safeSingleIdx}`, w.ne, 'ne', 'नेपाली')}
                  </div>
                  <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
                    <button
                      type="button"
                      disabled={safeSingleIdx <= 0}
                      onClick={() => setSingleIdx((i) => Math.max(0, i - 1))}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-4 py-2 text-xs font-bold disabled:opacity-40 dark:border-slate-700"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      {isNe ? 'अघिल्लो' : 'Previous'}
                    </button>
                    <button
                      type="button"
                      disabled={safeSingleIdx >= activeCount - 1}
                      onClick={() => setSingleIdx((i) => Math.min(activeCount - 1, i + 1))}
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-40"
                    >
                      {isNe ? 'अर्को शब्द' : 'Next Word'}
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })()
          ) : (
            (() => {
              const list = section === 'english' ? filteredEnglish : filteredNepali;
              const w = list[safeSingleIdx];
              if (!w) return null;
              return (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900">
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-4">
                    <span className="font-semibold">{w.category}</span>
                    <span className="font-mono-num font-bold">
                      {safeSingleIdx + 1} / {activeCount}
                    </span>
                  </div>
                  <div className="text-center space-y-2 py-4">
                    <p className="font-display text-4xl font-extrabold text-slate-900 dark:text-white">
                      {section === 'english' ? w.en : w.ne}
                    </p>
                    {w.roman && (
                      <p className="text-sm font-semibold text-slate-500">({w.roman})</p>
                    )}
                    <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">
                      {section === 'english' ? w.ne : w.en}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-center gap-2">
                    {renderSpeakChip(`s_en_${w.en}_${safeSingleIdx}`, w.en, 'en', 'English')}
                    {renderSpeakChip(`s_ne_${w.ne}_${safeSingleIdx}`, w.ne, 'ne', 'नेपाली')}
                  </div>
                  <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
                    <button
                      type="button"
                      disabled={safeSingleIdx <= 0}
                      onClick={() => setSingleIdx((i) => Math.max(0, i - 1))}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-4 py-2 text-xs font-bold disabled:opacity-40 dark:border-slate-700"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      {isNe ? 'अघिल्लो' : 'Previous'}
                    </button>
                    <button
                      type="button"
                      disabled={safeSingleIdx >= activeCount - 1}
                      onClick={() => setSingleIdx((i) => Math.min(activeCount - 1, i + 1))}
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-40"
                    >
                      {isNe ? 'अर्को शब्द' : 'Next Word'}
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })()
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* QUICK TRANSLATOR TAB                                                  */}
      {/* ===================================================================== */}
      {section === 'translate' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {isNe ? 'अंग्रेजी ↔ नेपाली अनुवादक' : 'English ↔ Nepali Translator'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {onlineAiStatus.serverAiReady
                  ? isNe
                    ? 'अफलाइन शब्दकोश + अनलाइन वाक्य अनुवाद तयार छ।'
                    : 'Offline dictionary + online sentence translation ready.'
                  : isNe
                    ? '१००% अफलाइन शब्दकोश अनुवाद सक्रिय छ।'
                    : '100% offline dictionary translation active.'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleSwapLang}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <span>{fromLang === 'en' ? 'English' : 'नेपाली'}</span>
              <ArrowLeftRight className="h-3.5 w-3.5 text-blue-600" />
              <span>{toLang === 'en' ? 'English' : 'नेपाली'}</span>
            </button>
          </div>

          <form onSubmit={handleTranslate} className="space-y-3">
            <textarea
              rows={3}
              value={trInput}
              onChange={(e) => setTrInput(e.target.value)}
              placeholder={
                fromLang === 'en'
                  ? isNe
                    ? 'अंग्रेजी शब्द वा वाक्य लेख्नुहोस्...'
                    : 'Type English word or sentence...'
                  : isNe
                    ? 'नेपाली शब्द वा वाक्य लेख्नुहोस्...'
                    : 'Type Nepali word or sentence...'
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <button
              type="submit"
              disabled={trBusy || !trInput.trim()}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-50"
            >
              {trBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Languages className="h-4 w-4" />}
              {isNe ? 'अनुवाद गर्नुहोस्' : 'Translate'}
            </button>
          </form>

          {trResult && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/30 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <p className="text-lg font-bold text-slate-900 dark:text-white">
                  {trResult.translatedText}
                </p>
                <div className="flex items-center gap-1.5 shrink-0">
                  {renderSpeakChip(
                    'tr_res',
                    trResult.translatedText,
                    toLang === 'ne' ? 'ne' : 'en',
                    toLang === 'ne' ? 'नेपाली' : 'EN'
                  )}
                  <button
                    type="button"
                    onClick={() => void handleCopyResult()}
                    className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    {copied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                    {copied ? (isNe ? 'कपी भयो' : 'Copied') : isNe ? 'कपी' : 'Copy'}
                  </button>
                </div>
              </div>
              {trResult.pronunciation && (
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {isNe ? 'उच्चारण:' : 'Pronunciation:'} {trResult.pronunciation}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
