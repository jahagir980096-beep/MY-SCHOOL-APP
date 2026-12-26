import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Compass,
  Globe,
  History,
  LayoutGrid,
  List,
  Loader2,
  Maximize2,
  Minimize2,
  Minus,
  Moon,
  Play,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sun,
  Trash2,
  Volume2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  buildDynamicQuranPages,
  clampNumber,
  DEFAULT_QURAN_DISPLAY_SETTINGS,
  groupQuranPageSegments,
  loadQuranDisplaySettings,
  loadQuranReadingProgress,
  normalizeDigitsToLatin,
  saveQuranDisplaySettings,
  saveQuranReadingProgress,
  searchCompleteQuran,
  toArabicIndicDigits,
  type CompleteQuranDataset,
  type QuranDisplaySettings,
  type QuranReadingProgress,
} from '../lib/quranBookPaginator';
import { getQuranParaInfo, QURAN_30_PARAS } from '../lib/quranParaCatalog';
import { useSchool } from '../context/SchoolContext';
import { toNepaliDigits } from '../lib/classroomLogic';
import {
  getQuranPlaybackState,
  loadSurahEnglishTranslation,
  pauseQuranAudio,
  setQuranAyahAdvanceListener,
  setQuranTranslationResolver,
  streamQuranAyah,
  subscribeQuranPlaybackState,
  syncQuranAudioContext,
  type QuranPlaybackState,
} from '../lib/quranAudioEngine';
import { QuranOnlineAudioBar } from './QuranOnlineAudioBar';
import { arabicToNepaliPronunciation } from '../lib/arabicToNepali';

const QURAN_ARABIC_FONT =
  "'Amiri', 'Noto Naskh Arabic', 'Traditional Arabic', 'Scheherazade New', 'Geeza Pro', 'Arabic Typesetting', serif";
const QURAN_URDU_FONT =
  "'Noto Nastaliq Urdu', 'Noto Naskh Arabic', 'Jameel Noori Nastaleeq', serif";

interface QuranNepaliBookViewProps {
  onExitReader: () => void;
}

export const QuranNepaliBookView: React.FC<QuranNepaliBookViewProps> = ({ onExitReader }) => {
  const { preferredLanguage } = useSchool();
  const [dataset, setDataset] = useState<CompleteQuranDataset | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [displaySettings, setDisplaySettings] = useState<QuranDisplaySettings>(() => ({
    ...loadQuranDisplaySettings(),
    uiLang: preferredLanguage,
  }));
  const [progress, setProgress] = useState<QuranReadingProgress>(() => loadQuranReadingProgress());

  // 30-Para Mushaf Hub first -> 1-click opens Full-Viewport Auto-Fit Mushaf Reader
  const [viewMode, setViewMode] = useState<'para-hub' | 'reader'>('para-hub');
  const [hubTab, setHubTab] = useState<'paras' | 'surahs'>('paras');
  const [hubFilter, setHubFilter] = useState('');

  // Always opens in Full Screen Book Reading Mode (fixed full viewport)
  const [isFullViewportMode, setIsFullViewportMode] = useState<boolean>(true);
  const [isBrowserFullscreen, setIsBrowserFullscreen] = useState<boolean>(false);

  // Active anchor verse key so resizing/zoom/font changes keep the exact Ayah in view!
  const [anchorVerseKey, setAnchorVerseKey] = useState<string>(
    () => loadQuranReadingProgress().lastVerseKey || '1:1'
  );
  const [highlightedVerseKey, setHighlightedVerseKey] = useState<string | null>(null);
  const [currentPageNum, setCurrentPageNum] = useState<number>(1);
  const [goToPageInput, setGoToPageInput] = useState<string>('');

  // Drawers & Popovers
  const [activeDrawer, setActiveDrawer] = useState<'none' | 'surahs' | 'search' | 'bookmarks'>('none');
  const [surahTab, setSurahTab] = useState<'surahs' | 'juz'>('juz');
  const [surahFilter, setSurahFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Live viewport dimensions for exact dynamic pagination
  const stageViewportRef = useRef<HTMLDivElement | null>(null);
  const pageContentRef = useRef<HTMLDivElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);

  const [stageSize, setStageSize] = useState<{ width: number; height: number }>(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1024,
    height: typeof window !== 'undefined' ? Math.max(360, window.innerHeight - 130) : 640,
  }));

  // Live DOM fit scale safety guard (guarantees ZERO cut/clipped Ayahs on any screen)
  const [liveFitScale, setLiveFitScale] = useState<number>(1);
  const [allowEmergencyScroll, setAllowEmergencyScroll] = useState<boolean>(false);

  const isNe = displaySettings.uiLang === 'ne';
  const isUr = displaySettings.uiLang === 'ur';
  const showNepaliTr =
    displaySettings.translationMode === 'both' ||
    displaySettings.translationMode === 'ne' ||
    displaySettings.translationMode === 'all';
  const showUrduTr =
    displaySettings.translationMode === 'both' ||
    displaySettings.translationMode === 'ur' ||
    displaySettings.translationMode === 'all';
  const showEnglishTr =
    displaySettings.translationMode === 'en' ||
    displaySettings.translationMode === 'all';
  const [showNepaliPron, setShowNepaliPron] = useState<boolean>(() => {
    try {
      return localStorage.getItem('mss_quran_show_ne_pron') !== '0';
    } catch {
      return true;
    }
  });
  const toggleNepaliPron = () => {
    setShowNepaliPron((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('mss_quran_show_ne_pron', next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const [audioState, setAudioState] = useState<QuranPlaybackState>(() => getQuranPlaybackState());
  const [enTranslationsBySurah, setEnTranslationsBySurah] = useState<
    Record<number, Record<number, string>>
  >({});
  const [enLoadingSurahs, setEnLoadingSurahs] = useState<Record<number, boolean>>({});

  useEffect(() => {
    return subscribeQuranPlaybackState(setAudioState);
  }, []);

  // Keep Quran reader UI language in sync if app language switches
  useEffect(() => {
    setDisplaySettings((prev) =>
      prev.uiLang === preferredLanguage ? prev : { ...prev, uiLang: preferredLanguage }
    );
  }, [preferredLanguage]);

  // Lazy-load the bundled offline Complete Quran JSON (all 114 Surahs · 6,236 Ayahs)
  useEffect(() => {
    let cancelled = false;
    import('../data/completeQuranNepali.json')
      .then((mod) => {
        if (cancelled) return;
        const loaded = (mod.default || mod) as CompleteQuranDataset;
        setDataset(loaded);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err instanceof Error ? err.message : 'Failed to load offline Quran book data.');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Track browser Fullscreen state cleanly
  useEffect(() => {
    const onFsChange = () => {
      setIsBrowserFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Measure reading stage responsively on resize, orientation change & Fullscreen ON/OFF
  useEffect(() => {
    const el = stageViewportRef.current;
    if (!el) return;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      const w = Math.max(260, Math.round(rect.width));
      const h = Math.max(240, Math.round(rect.height));
      setStageSize((prev) =>
        Math.abs(prev.width - w) > 8 || Math.abs(prev.height - h) > 8 ? { width: w, height: h } : prev
      );
    };

    measure();
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measure);
      ro.observe(el);
    }
    window.addEventListener('resize', measure);
    window.addEventListener('orientationchange', measure);
    document.addEventListener('fullscreenchange', measure);

    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('orientationchange', measure);
      document.removeEventListener('fullscreenchange', measure);
    };
  }, [dataset, isFullViewportMode, viewMode]);

  const updateDisplay = useCallback((patch: Partial<QuranDisplaySettings>) => {
    setDisplaySettings((prev) => {
      const next: QuranDisplaySettings = {
        ...prev,
        ...patch,
        arabicFontPx: clampNumber(
          patch.arabicFontPx ?? prev.arabicFontPx,
          18,
          40,
          prev.arabicFontPx
        ),
        nepaliFontPx: clampNumber(
          patch.nepaliFontPx ?? prev.nepaliFontPx,
          12,
          24,
          prev.nepaliFontPx
        ),
        zoomPercent: clampNumber(
          patch.zoomPercent ?? prev.zoomPercent,
          70,
          140,
          prev.zoomPercent
        ),
      };
      saveQuranDisplaySettings(next);
      return next;
    });
  }, []);

  const updateProgressState = useCallback(
    (updater: (prev: QuranReadingProgress) => QuranReadingProgress) => {
      setProgress((prev) => {
        const next = { ...updater(prev), updatedAt: Date.now() };
        saveQuranReadingProgress(next);
        return next;
      });
    },
    []
  );

  // Build exact dynamic page layout whenever screen size, zoom, font sizes, or translation mode change
  const pagination = useMemo(() => {
    if (!dataset) return null;
    return buildDynamicQuranPages(dataset, {
      stageWidth: stageSize.width,
      stageHeight: stageSize.height,
      arabicFontPx: displaySettings.arabicFontPx,
      nepaliFontPx: displaySettings.nepaliFontPx,
      zoomPercent: displaySettings.zoomPercent,
      translationMode: displaySettings.translationMode,
    });
  }, [
    dataset,
    stageSize.width,
    stageSize.height,
    displaySettings.arabicFontPx,
    displaySettings.nepaliFontPx,
    displaySettings.zoomPercent,
    displaySettings.translationMode,
  ]);

  const totalPages = pagination?.pages.length || 0;

  // Keep user anchored to the exact same Ayah whenever pages dynamically reflow!
  useEffect(() => {
    if (!pagination || pagination.pages.length === 0) return;
    const mappedPage = pagination.verseKeyToPage.get(anchorVerseKey) || 1;
    const clamped = Math.max(1, Math.min(pagination.pages.length, mappedPage));
    setCurrentPageNum(clamped);
  }, [pagination, anchorVerseKey]);

  const activePage = useMemo(() => {
    if (!pagination || pagination.pages.length === 0) return null;
    const idx = Math.max(0, Math.min(pagination.pages.length - 1, currentPageNum - 1));
    return pagination.pages[idx];
  }, [pagination, currentPageNum]);

  const activeSegments = useMemo(
    () => (activePage ? groupQuranPageSegments(activePage.items) : []),
    [activePage]
  );

  // Always render the consistent per-Ayah card layout (Arabic + नेपाली उच्चारण + Nepali/English/Urdu)
  // across ALL 604 pages so pages with 11+ ayahs (e.g., Page 3 onwards) never collapse into bare Arabic text.
  const useMushafFlowMode = false;

  // Reset scroll to top on every page turn and run fast binary-search Auto-Fit so the ENTIRE
  // current Mushaf page fits cleanly inside ONE screen from first line to last word!
  useLayoutEffect(() => {
    const viewport = stageViewportRef.current;
    const content = pageContentRef.current;
    if (viewport) viewport.scrollTop = 0;
    if (!viewport || !content || !activePage) return;

    const applyFitVars = (s: number) => {
      content.style.setProperty('--q-fit', s.toFixed(3));
      content.style.setProperty('--q-pad-y', `${Math.max(2, Math.round(7 * s))}px`);
      content.style.setProperty('--q-gap', `${Math.max(2, Math.round(6 * s))}px`);
      content.style.setProperty('--q-ar-lh', (1.28 + 0.37 * s).toFixed(2));
      content.style.setProperty('--q-tr-lh', (1.16 + 0.24 * s).toFixed(2));
    };

    const availableH = viewport.clientHeight - 10;
    if (availableH <= 120) {
      applyFitVars(1);
      setLiveFitScale(1);
      setAllowEmergencyScroll(true);
      return;
    }

    // Temporarily release min-height so we measure natural content height accurately
    const prevMinH = content.style.minHeight;
    content.style.minHeight = '0px';

    const minReadableScale = stageSize.width < 640 ? 0.84 : 0.78;
    let bestScale = 1.0;
    applyFitVars(1.0);
    if (content.scrollHeight > availableH) {
      let low = minReadableScale;
      let high = 1.0;
      bestScale = low;
      for (let i = 0; i < 10; i++) {
        const mid = (low + high) / 2;
        applyFitVars(mid);
        if (content.scrollHeight <= availableH) {
          bestScale = mid;
          low = mid;
        } else {
          high = mid;
        }
      }
      applyFitVars(bestScale);
    }

    const stillTaller = content.scrollHeight > availableH + 4;
    content.style.minHeight = prevMinH;
    setLiveFitScale(Number(bestScale.toFixed(3)));
    setAllowEmergencyScroll(stillTaller);
  }, [
    activePage,
    useMushafFlowMode,
    stageSize.width,
    stageSize.height,
    displaySettings.arabicFontPx,
    displaySettings.nepaliFontPx,
    displaySettings.zoomPercent,
    displaySettings.translationMode,
    showNepaliPron,
    viewMode,
  ]);

  const navigateToPage = useCallback(
    (targetPage: number, focusVerseKey?: string) => {
      if (!pagination || pagination.pages.length === 0) return;
      const clamped = Math.max(1, Math.min(pagination.pages.length, Math.round(targetPage)));
      const pageObj = pagination.pages[clamped - 1];
      const firstItem = pageObj?.items[0];
      const nextKey = focusVerseKey || firstItem?.ayah.k || '1:1';

      setCurrentPageNum(clamped);
      setAnchorVerseKey(nextKey);
      setHighlightedVerseKey(focusVerseKey || null);
      if (stageViewportRef.current) {
        stageViewportRef.current.scrollTop = 0;
      }

      if (firstItem) {
        const [sStr, aStr] = nextKey.split(':');
        const sNum = Number(sStr) || firstItem.surahNumber;
        const aNum = Number(aStr) || firstItem.ayah.n;
        updateProgressState((prev) => ({
          ...prev,
          lastSurahNumber: sNum,
          lastAyahNumber: aNum,
          lastVerseKey: nextKey,
          lastPageNumber: clamped,
          surahsVisited: prev.surahsVisited.includes(sNum)
            ? prev.surahsVisited
            : [...prev.surahsVisited, sNum],
        }));
      }
    },
    [pagination, updateProgressState]
  );

  const jumpToSurah = useCallback(
    (surahNumber: number, ayahNumber = 1) => {
      if (!pagination) return;
      const key = `${surahNumber}:${ayahNumber}`;
      const page =
        pagination.verseKeyToPage.get(key) || pagination.surahToStartPage.get(surahNumber) || 1;
      navigateToPage(page, key);
      setViewMode('reader');
      setActiveDrawer('none');
    },
    [pagination, navigateToPage]
  );

  const jumpToJuz = useCallback(
    (juzNumber: number) => {
      if (!pagination) return;
      const paraMeta = getQuranParaInfo(juzNumber);
      const page =
        pagination.verseKeyToPage.get(paraMeta.startVerseKey) ||
        pagination.juzToStartPage.get(juzNumber) ||
        1;
      navigateToPage(page, paraMeta.startVerseKey);
      setViewMode('reader');
      setActiveDrawer('none');
    },
    [pagination, navigateToPage]
  );

  // Keyboard navigation: Left/Right arrows, PageUp/PageDown, Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        navigateToPage(currentPageNum + 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        navigateToPage(currentPageNum - 1);
      } else if (e.key === 'Escape') {
        if (settingsOpen) {
          setSettingsOpen(false);
        } else if (activeDrawer !== 'none') {
          setActiveDrawer('none');
        } else if (document.fullscreenElement) {
          void document.exitFullscreen().catch(() => {});
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentPageNum, navigateToPage, settingsOpen, activeDrawer]);

  // Mobile Swipe Left / Right page turn
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY, time: Date.now() };
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || e.changedTouches.length !== 1) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    const dt = Date.now() - start.time;
    // Clear intentional horizontal swipe (width > 48px, mostly horizontal, < 700ms)
    if (dt < 700 && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) {
        navigateToPage(currentPageNum + 1);
      } else {
        navigateToPage(currentPageNum - 1);
      }
    }
  };

  const toggleFullScreenMode = async () => {
    try {
      if (!document.fullscreenElement) {
        setIsFullViewportMode(true);
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // In embedded iframes where Fullscreen API is blocked, toggle Full-Viewport Book Mode cleanly
      setIsFullViewportMode((prev) => !prev);
    }
  };

  const toggleBookmark = (surahNumber: number, ayahNumber: number, verseKey: string, surahNameNe: string, surahNameEn: string) => {
    updateProgressState((prev) => {
      const exists = prev.bookmarks.some((b) => b.verseKey === verseKey);
      return {
        ...prev,
        bookmarks: exists
          ? prev.bookmarks.filter((b) => b.verseKey !== verseKey)
          : [
              {
                verseKey,
                surahNumber,
                ayahNumber,
                surahNameNe,
                surahNameEn,
                savedAt: Date.now(),
              },
              ...prev.bookmarks,
            ],
      };
    });
  };

  const filteredSurahs = useMemo(() => {
    if (!dataset) return [];
    const q = normalizeDigitsToLatin(surahFilter.trim()).toLowerCase();
    if (!q) return dataset.surahs;
    return dataset.surahs.filter((s) =>
      `${s.number} ${s.nepaliName} ${s.englishName} ${s.englishMeaning} ${s.arabicName} ${s.arabicShortName}`
        .toLowerCase()
        .includes(q)
    );
  }, [dataset, surahFilter]);

  const searchResults = useMemo(() => {
    if (!dataset || !searchQuery.trim()) return [];
    return searchCompleteQuran(dataset, searchQuery, 60);
  }, [dataset, searchQuery]);

  const handleGoToPageSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeDigitsToLatin(goToPageInput.trim());
    const num = Number(cleaned);
    if (Number.isFinite(num) && num >= 1 && num <= totalPages) {
      navigateToPage(num);
      setGoToPageInput('');
    }
  };

  // Visual theme tokens
  const themeStyles = useMemo(() => {
    if (displaySettings.readingTheme === 'night') {
      return {
        shell: 'bg-[#0B1320] text-slate-100',
        topBar: 'bg-[#0F1B2D] border-slate-800 text-slate-100',
        paper: 'bg-[#111D30] border-emerald-900/60 shadow-2xl',
        ayahCard: 'bg-[#16253C]/85 border-slate-700/70',
        ayahCardHighlight: 'bg-emerald-950/60 border-emerald-500 ring-2 ring-emerald-500/40',
        arabicText: 'text-[#F8F3E6]',
        nepaliText: 'text-slate-200',
        mutedText: 'text-slate-400',
        divider: 'border-slate-700/70',
        surahBanner: 'bg-gradient-to-r from-emerald-950 via-[#122D2B] to-emerald-950 border-emerald-700/70 text-emerald-100',
        bismillahBox: 'bg-emerald-950/50 border-emerald-800/60 text-emerald-100',
        bottomBar: 'bg-[#0F1B2D] border-slate-800 text-slate-100',
      };
    }
    if (displaySettings.readingTheme === 'sepia') {
      return {
        shell: 'bg-[#EFE6D2] text-[#2C2115]',
        topBar: 'bg-[#F7F0DF] border-[#DAC9A6] text-[#2C2115]',
        paper: 'bg-[#FAF4E6] border-[#D6C39A] shadow-xl',
        ayahCard: 'bg-[#FFFBF0] border-[#E3D3B1]',
        ayahCardHighlight: 'bg-amber-50 border-emerald-600 ring-2 ring-emerald-500/30',
        arabicText: 'text-[#1B140C]',
        nepaliText: 'text-[#3A2D1E]',
        mutedText: 'text-[#735D43]',
        divider: 'border-[#E6D7B7]',
        surahBanner: 'bg-gradient-to-r from-[#134E4A] via-[#0F5C4E] to-[#134E4A] border-[#B8974B] text-amber-50',
        bismillahBox: 'bg-[#F4EBD3] border-[#D9C598] text-[#2B2012]',
        bottomBar: 'bg-[#F7F0DF] border-[#DAC9A6] text-[#2C2115]',
      };
    }
    return {
      shell: 'bg-[#EEF4F2] text-slate-900',
      topBar: 'bg-white border-emerald-100 text-slate-900',
      paper: 'bg-[#FFFDF8] border-emerald-200/80 shadow-xl',
      ayahCard: 'bg-white border-emerald-100/90',
      ayahCardHighlight: 'bg-emerald-50/70 border-emerald-500 ring-2 ring-emerald-400/40',
      arabicText: 'text-[#0F172A]',
      nepaliText: 'text-slate-800',
      mutedText: 'text-slate-500',
      divider: 'border-emerald-100',
      surahBanner: 'bg-gradient-to-r from-emerald-900 via-teal-800 to-emerald-900 border-amber-400/70 text-white',
      bismillahBox: 'bg-emerald-50/80 border-emerald-200 text-emerald-950',
      bottomBar: 'bg-white border-emerald-100 text-slate-900',
    };
  }, [displaySettings.readingTheme]);

  const zoomFactor = displaySettings.zoomPercent / 100;
  const effectiveArabicPx = displaySettings.arabicFontPx * zoomFactor;
  const effectiveNepaliPx = displaySettings.nepaliFontPx * zoomFactor;

  const activeSurah = useMemo(() => {
    if (!dataset || !activePage) return null;
    return dataset.surahs[activePage.firstSurahNumber - 1] || null;
  }, [dataset, activePage]);

  const activeParaInfo = useMemo(
    () => getQuranParaInfo(activePage?.juzNumber || 1),
    [activePage?.juzNumber]
  );

  const activePageVerseKeys = useMemo(() => {
    if (!activePage) return [];
    return activePage.items.map((it) => `${it.surahNumber}:${it.ayah.n}`);
  }, [activePage]);

  // Sync audio target when browsing pages (including resetting paused audio from another page)
  useEffect(() => {
    if (!activePage || !dataset || viewMode !== 'reader') return;
    const first = activePage.items[0];
    if (!first) return;
    syncQuranAudioContext({
      surahNumber: first.surahNumber,
      ayahNumber: first.ayah.n,
      surahAyahCount: first.surah.ayahCount,
      surahLabel: isNe ? first.surah.nepaliName : first.surah.englishName,
      pageVerseKeys: activePageVerseKeys,
    });
  }, [activePage, activePageVerseKeys, dataset, isNe, viewMode]);

  // Auto-advance highlight & page when online audio progresses to the next Ayah
  useEffect(() => {
    setQuranAyahAdvanceListener((surahNum, ayahNum) => {
      const key = `${surahNum}:${ayahNum}`;
      setHighlightedVerseKey(key);
      if (pagination) {
        const targetPage = pagination.verseKeyToPage.get(key);
        if (targetPage && targetPage !== currentPageNum) {
          navigateToPage(targetPage, key);
        }
      }
    });
    return () => setQuranAyahAdvanceListener(null);
  }, [pagination, currentPageNum, navigateToPage]);

  // Keep English translations in a ref so the global audio translation resolver stays fresh
  const enTranslationsRef = useRef<Record<number, Record<number, string>>>(enTranslationsBySurah);
  useEffect(() => {
    enTranslationsRef.current = enTranslationsBySurah;
  }, [enTranslationsBySurah]);

  // Register global Quran translation resolver (intentionally kept active if user navigates away while playing)
  useEffect(() => {
    if (!dataset) return;
    setQuranTranslationResolver((sNum, aNum) => {
      const surah = dataset.surahs[sNum - 1];
      if (!surah) return null;
      const ayah = surah.ayahs.find((it) => it.n === aNum);
      if (!ayah) return null;
      return {
        ne: ayah.t,
        ur: ayah.u,
        en: enTranslationsRef.current[sNum]?.[aNum],
      };
    });
    return () => {
      if (!getQuranPlaybackState().backgroundPlay) {
        pauseQuranAudio();
      }
    };
  }, [dataset]);

  // Online-only English translation fetch (stored in React memory only, never persisted offline)
  useEffect(() => {
    if (!showEnglishTr || !activePage) return;
    const surahNums = Array.from(new Set(activePage.items.map((it) => it.surahNumber)));
    for (const sNum of surahNums) {
      if (enTranslationsBySurah[sNum] || enLoadingSurahs[sNum]) continue;
      setEnLoadingSurahs((prev) => ({ ...prev, [sNum]: true }));
      void loadSurahEnglishTranslation(sNum).then((map) => {
        setEnTranslationsBySurah((prev) => ({ ...prev, [sNum]: map }));
        setEnLoadingSurahs((prev) => {
          const next = { ...prev };
          delete next[sNum];
          return next;
        });
      });
    }
  }, [showEnglishTr, activePage, enTranslationsBySurah, enLoadingSurahs]);

  const handlePlayAyahOnline = useCallback(
    (surahNum: number, ayahNum: number, ayahCount: number, surahLabel: string) => {
      setHighlightedVerseKey(`${surahNum}:${ayahNum}`);
      void streamQuranAyah({
        surahNumber: surahNum,
        ayahNumber: ayahNum,
        surahAyahCount: ayahCount,
        surahLabel,
        continuousMode: true,
      });
    },
    []
  );

  const filteredParas = useMemo(() => {
    const q = normalizeDigitsToLatin(hubFilter.trim()).toLowerCase();
    if (!q) return QURAN_30_PARAS;
    return QURAN_30_PARAS.filter((p) =>
      `${p.para} ${p.nepaliName} ${p.englishName} ${p.arabicName} ${p.urduName} ${p.rangeLabelNe} ${p.rangeLabelEn}`
        .toLowerCase()
        .includes(q)
    );
  }, [hubFilter]);

  const filteredHubSurahs = useMemo(() => {
    if (!dataset) return [];
    const q = normalizeDigitsToLatin(hubFilter.trim()).toLowerCase();
    if (!q) return dataset.surahs;
    return dataset.surahs.filter((s) =>
      `${s.number} ${s.nepaliName} ${s.englishName} ${s.englishMeaning} ${s.arabicName} ${s.arabicShortName}`
        .toLowerCase()
        .includes(q)
    );
  }, [dataset, hubFilter]);

  // =========================================================================
  // 30-PARA MUSHAF HUB VIEW (Ornate Emerald & Gold Para-Wise Landing)
  // =========================================================================
  if (viewMode === 'para-hub') {
    const lastReadPara = getQuranParaInfo(
      dataset?.surahs[progress.lastSurahNumber - 1]?.ayahs[progress.lastAyahNumber - 1]?.j || 1
    );
    const lastReadSurah = dataset?.surahs[progress.lastSurahNumber - 1];

    return (
      <div className="mx-auto w-full max-w-6xl min-w-0 space-y-5 animate-fade-slide">
        {/* Ornate Emerald & Gold Mushaf Hero Banner */}
        <section className="relative overflow-hidden rounded-3xl border border-amber-400/40 bg-gradient-to-br from-[#064E46] via-[#0A5F55] to-[#083B35] p-5 sm:p-7 text-white shadow-md">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-amber-200">
                <BookOpen className="h-4 w-4 shrink-0" />
                <span>
                  {isUr
                    ? 'قرآن مجید · ۳۰ پارے · ۱۱۴ سورتیں · آن لائن تلاوت'
                    : isNe
                      ? 'पवित्र कुरआन शरीफ · ३० पारा · ११४ सूरह · अनलाइन तिलावत मात्र'
                      : 'HOLY QURAN · 30 Paras · 114 Surahs · Online-Only Recitation'}
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                {isUr
                  ? 'قرآن مجید — پارہ وار مطالعہ'
                  : isNe
                    ? 'पवित्र कुरआन — ३० पारा (पारा अनुसार पढाइ)'
                    : 'Holy Quran — Read by 30 Paras (Juz 1–30)'}
              </h1>
              <p className="text-xs sm:text-sm text-[#C7EAE3] max-w-2xl">
                {isUr
                  ? 'کسی بھی پارہ یا سورہ پر کلک کریں اور عربی متن کے ساتھ نیپالی اور اردو ترجمہ ایک ہی اسکرین میں پڑھیں۔'
                  : isNe
                    ? 'कुनै पनि पारा (१–३०) वा सूरह छान्नुहोस् र अरबी पाठसँगै नेपाली तथा उर्दू अनुवाद एउटै सफा मुसहफ स्क्रिनमा पढ्नुहोस्।'
                    : 'Choose any Para (1–30) or Surah to open the auto-fitting Mushaf reader with Arabic script, Nepali & Urdu translations.'}
              </p>
            </div>

            <div className="flex flex-col items-end gap-2 shrink-0">
              <p
                dir="rtl"
                lang="ar"
                style={{ fontFamily: QURAN_ARABIC_FONT }}
                className="text-2xl sm:text-3xl font-bold text-amber-300"
              >
                بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
              </p>
              <button
                type="button"
                disabled={!dataset}
                onClick={() => jumpToSurah(progress.lastSurahNumber, progress.lastAyahNumber)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-amber-400 px-4 py-2 text-xs sm:text-sm font-extrabold text-[#063631] shadow-sm transition hover:bg-amber-300 disabled:opacity-60"
              >
                <Play className="h-4 w-4 fill-current shrink-0" />
                <span>
                  {isUr
                    ? `جاری رکھیں: پارہ ${toArabicIndicDigits(lastReadPara.para)} · ${progress.lastVerseKey}`
                    : isNe
                      ? `अन्तिम पढाइ: पारा ${toNepaliDigits(lastReadPara.para)}${lastReadSurah ? ` (${lastReadSurah.nepaliName})` : ''} · ${progress.lastVerseKey}`
                      : `Continue Para ${lastReadPara.para}${lastReadSurah ? ` · ${lastReadSurah.englishName}` : ''} (${progress.lastVerseKey})`}
                </span>
              </button>
            </div>
          </div>
        </section>

        {/* Controls Bar: 30 Paras vs 114 Surahs + Instant Search + Translation Mode */}
        <section className="mss-glass-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3 sm:p-4">
          <div className="inline-flex rounded-xl bg-[#EBEFED] p-1 dark:bg-[#262B2A]">
            <button
              type="button"
              onClick={() => setHubTab('paras')}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-bold transition ${
                hubTab === 'paras'
                  ? 'bg-[#005F56] text-white shadow-xs dark:bg-[#7DD6C9] dark:text-[#003732]'
                  : 'text-[#3E4947] dark:text-[#BDC9C6]'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
              <span>{isUr ? '۳۰ پارے (Para)' : isNe ? '३० पारा (Para 1–30)' : '30 Paras (Juz 1–30)'}</span>
            </button>
            <button
              type="button"
              onClick={() => setHubTab('surahs')}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-bold transition ${
                hubTab === 'surahs'
                  ? 'bg-[#005F56] text-white shadow-xs dark:bg-[#7DD6C9] dark:text-[#003732]'
                  : 'text-[#3E4947] dark:text-[#BDC9C6]'
              }`}
            >
              <List className="h-4 w-4" />
              <span>{isUr ? '۱۱۴ سورتیں' : isNe ? '११४ सूरह (Surah)' : '114 Surahs'}</span>
            </button>
          </div>

          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E7977]" />
            <input
              type="text"
              value={hubFilter}
              onChange={(e) => setHubFilter(e.target.value)}
              placeholder={
                hubTab === 'paras'
                  ? isNe
                    ? 'पारा नम्बर वा नाम खोज्नुहोस् (उदा. १, ३०, अम्मा)...'
                    : 'Search Para number or name (e.g. 1, 30, Amma)...'
                  : isNe
                    ? 'सूरह नाम वा नम्बर खोज्नुहोस् (उदा. यासीन, ३६)...'
                    : 'Search Surah name or number (e.g. Yasin, 36)...'
              }
              className="w-full min-h-[40px] rounded-xl border border-[#BDC9C6] bg-white pl-9 pr-3 text-xs sm:text-sm outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-white"
            />
          </div>

          <div className="inline-flex flex-wrap items-center rounded-xl border border-[#BDC9C6]/80 bg-[#F1F4F2] p-1 dark:border-[#3E4947] dark:bg-[#1C2120]">
            {(
              [
                { id: 'both' as const, label: 'ने + اردو' },
                { id: 'ne' as const, label: 'नेपाली' },
                { id: 'en' as const, label: 'English' },
                { id: 'ur' as const, label: 'اردو' },
                { id: 'all' as const, label: 'All' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => updateDisplay({ translationMode: opt.id })}
                className={`h-8 rounded-lg px-2.5 text-xs font-bold transition ${
                  displaySettings.translationMode === opt.id
                    ? 'bg-[#005F56] text-white dark:bg-[#7DD6C9] dark:text-[#003732]'
                    : 'text-[#3E4947] dark:text-[#BDC9C6]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </section>

        {/* 30-PARA MUSHAF GRID OR 114-SURAH GRID */}
        {!dataset ? (
          <div className="mss-glass-card flex min-h-[260px] flex-col items-center justify-center gap-3 rounded-3xl p-8 text-[#005F56] dark:text-[#7DD6C9]">
            <Loader2 className="h-8 w-8 animate-spin" />
            <p className="text-sm font-bold">
              {isNe ? 'पूर्ण पवित्र कुरआन (३० पारा · ११४ सूरह) लोड हुँदैछ...' : 'Loading Complete Holy Quran (30 Paras · 114 Surahs)...'}
            </p>
          </div>
        ) : hubTab === 'paras' ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
            {filteredParas.map((p) => {
              const isLastRead = lastReadPara.para === p.para;
              return (
                <button
                  key={p.para}
                  type="button"
                  onClick={() => jumpToJuz(p.para)}
                  className={`group relative flex flex-col justify-between rounded-2xl border p-4 text-left transition hover:-translate-y-0.5 ${
                    isLastRead
                      ? 'border-amber-500 bg-gradient-to-b from-[#FFFBF0] to-[#F3FAF7] shadow-sm dark:border-amber-400 dark:from-[#1A2A27] dark:to-[#13201E]'
                      : 'border-[#BDC9C6]/80 bg-white/95 hover:border-[#005F56] dark:border-[#3E4947] dark:bg-[#181C1B] dark:hover:border-[#7DD6C9]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-500/40 bg-[#005F56] font-mono-num text-sm font-extrabold text-amber-200 shadow-2xs dark:bg-[#0D7A6F]">
                      {isUr ? toArabicIndicDigits(p.para) : isNe ? toNepaliDigits(p.para) : p.para}
                    </div>
                    <span
                      dir="rtl"
                      lang="ar"
                      style={{ fontFamily: QURAN_ARABIC_FONT }}
                      className="text-xl font-bold leading-snug text-[#005F56] dark:text-[#7DD6C9] text-right"
                    >
                      {p.arabicName}
                    </span>
                  </div>

                  <div className="mt-3">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-[#844229] dark:text-amber-300">
                      {isUr
                        ? `پارہ ${toArabicIndicDigits(p.para)}`
                        : isNe
                          ? `पारा ${toNepaliDigits(p.para)}`
                          : `Para ${p.para}`}
                      {isLastRead ? (isNe ? ' · अन्तिम पढाइ' : ' · Last Read') : ''}
                    </p>
                    <h2 className="mt-0.5 font-display text-base font-bold text-[#181C1B] dark:text-white truncate">
                      {isUr ? p.urduName : isNe ? p.nepaliName : p.englishName}
                    </h2>
                    <p className="mt-1 text-[11px] text-[#45645F] dark:text-[#ABCDC7] line-clamp-1">
                      {isNe ? p.rangeLabelNe : p.rangeLabelEn}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredHubSurahs.map((s) => (
              <button
                key={s.number}
                type="button"
                onClick={() => jumpToSurah(s.number, 1)}
                className="mss-glass-card flex items-center justify-between gap-3 rounded-2xl p-3.5 text-left transition hover:-translate-y-0.5 hover:border-[#005F56] dark:hover:border-[#7DD6C9]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#005F56] font-mono-num text-xs font-extrabold text-white dark:bg-[#7DD6C9] dark:text-[#003732]">
                    {isNe ? toNepaliDigits(s.number) : s.number}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-bold text-[#181C1B] dark:text-white">
                      {s.nepaliName} · {s.englishName}
                    </p>
                    <p className="truncate text-[11px] text-[#45645F] dark:text-[#ABCDC7]">
                      {isNe
                        ? `पारा ${toNepaliDigits(s.startJuz)} · ${toNepaliDigits(s.ayahCount)} आयत · ${s.revelationPlace}`
                        : `Para ${s.startJuz} · ${s.ayahCount} Ayahs · ${s.revelationPlaceEn}`}
                    </p>
                  </div>
                </div>
                <span
                  dir="rtl"
                  lang="ar"
                  style={{ fontFamily: QURAN_ARABIC_FONT }}
                  className="shrink-0 text-xl font-bold text-[#005F56] dark:text-[#7DD6C9]"
                >
                  {s.arabicShortName}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  const shellClass = isFullViewportMode
    ? `fixed inset-0 z-40 flex flex-col overflow-hidden ${themeStyles.shell}`
    : `relative flex h-[calc(100dvh-5.5rem)] min-h-[540px] flex-col overflow-hidden rounded-2xl border border-emerald-200/80 ${themeStyles.shell}`;

  return (
    <div className={shellClass}>
      {/* TOP COMPACT READING BAR */}
      <header
        className={`shrink-0 border-b px-2.5 py-2 sm:px-4 flex flex-wrap items-center justify-between gap-2 ${themeStyles.topBar}`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setViewMode('para-hub')}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-amber-400/70 bg-amber-50 px-2.5 text-xs font-extrabold text-amber-950 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200 shrink-0"
            title={isNe ? '३० पारा सूचीमा फर्कनुहोस्' : 'Back to 30 Paras Grid'}
          >
            <LayoutGrid className="h-4 w-4" />
            <span className="hidden sm:inline">{isUr ? '۳۰ پارے' : isNe ? '३० पारा' : '30 Paras'}</span>
          </button>

          <button
            type="button"
            onClick={onExitReader}
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-emerald-200/80 bg-emerald-50 px-2.5 text-xs font-bold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200 shrink-0"
            title={isNe ? 'ड्यासबोर्डमा फर्कनुहोस्' : 'Back to Dashboard'}
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <BookOpen className="h-4 w-4 text-emerald-600 shrink-0" />
              <h1 className="font-display text-xs sm:text-sm font-extrabold truncate">
                {isUr
                  ? `پارہ ${toArabicIndicDigits(activeParaInfo.para)} (${activeParaInfo.arabicName})`
                  : isNe
                    ? `पारा ${toNepaliDigits(activeParaInfo.para)} · ${activeParaInfo.nepaliName}`
                    : `Para ${activeParaInfo.para} · ${activeParaInfo.englishName}`}
              </h1>
              <span
                dir="rtl"
                lang="ar"
                style={{ fontFamily: QURAN_ARABIC_FONT }}
                className="hidden md:inline text-sm font-bold text-emerald-700 dark:text-emerald-300 shrink-0"
              >
                {activeParaInfo.arabicName}
              </span>
            </div>
            {activeSurah && activePage && (
              <p className={`text-[11px] truncate ${themeStyles.mutedText}`}>
                {isNe
                  ? `${activeSurah.nepaliName} (${toNepaliDigits(activeSurah.number)}) · आयत ${activePage.firstVerseKey}–${activePage.lastVerseKey}`
                  : `${activeSurah.englishName} (${activeSurah.number}) · Ayah ${activePage.firstVerseKey}–${activePage.lastVerseKey}`}
              </p>
            )}
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
          {/* Direct 1-Tap Translation Language Toggle: Both | Nepali | English | Urdu | All */}
          <div
            className="inline-flex flex-wrap items-center rounded-xl border border-emerald-200/80 bg-emerald-50/80 p-0.5 dark:border-slate-700 dark:bg-slate-800"
            role="group"
            aria-label="Translation language"
          >
            {(
              [
                { id: 'both' as const, label: 'ने + اردو' },
                { id: 'ne' as const, label: 'नेपाली' },
                { id: 'en' as const, label: 'EN' },
                { id: 'ur' as const, label: 'اردو' },
                { id: 'all' as const, label: 'All' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => updateDisplay({ translationMode: opt.id })}
                className={`h-8 rounded-lg px-2 text-[11px] font-bold transition-colors whitespace-nowrap ${
                  displaySettings.translationMode === opt.id
                    ? 'bg-emerald-700 text-white shadow-2xs'
                    : 'text-emerald-900 hover:bg-emerald-100/80 dark:text-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          {/* Go To Surah / Juz */}
          <button
            type="button"
            onClick={() => {
              setSettingsOpen(false);
              setActiveDrawer((d) => (d === 'surahs' ? 'none' : 'surahs'));
            }}
            className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold transition-colors ${
              activeDrawer === 'surahs'
                ? 'border-emerald-700 bg-emerald-700 text-white'
                : 'border-slate-200/80 bg-white/90 text-slate-800 hover:bg-emerald-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{isNe ? 'सूरह / पारा' : 'Surah / Juz'}</span>
          </button>

          {/* Search */}
          <button
            type="button"
            onClick={() => {
              setSettingsOpen(false);
              setActiveDrawer((d) => (d === 'search' ? 'none' : 'search'));
            }}
            className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold transition-colors ${
              activeDrawer === 'search'
                ? 'border-emerald-700 bg-emerald-700 text-white'
                : 'border-slate-200/80 bg-white/90 text-slate-800 hover:bg-emerald-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
            }`}
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden md:inline">{isNe ? 'खोज्नुहोस्' : 'Search'}</span>
          </button>

          {/* Bookmarks */}
          <button
            type="button"
            onClick={() => {
              setSettingsOpen(false);
              setActiveDrawer((d) => (d === 'bookmarks' ? 'none' : 'bookmarks'));
            }}
            className={`inline-flex h-9 items-center gap-1 rounded-xl border px-2.5 text-xs font-bold transition-colors ${
              activeDrawer === 'bookmarks'
                ? 'border-amber-600 bg-amber-600 text-white'
                : 'border-slate-200/80 bg-white/90 text-slate-800 hover:bg-amber-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
            }`}
            title={isNe ? 'बुकमार्क र अन्तिम पढाइ' : 'Bookmarks & Last Read'}
          >
            <Bookmark className="h-3.5 w-3.5" />
            {progress.bookmarks.length > 0 && (
              <span className="font-mono-num text-[11px]">{progress.bookmarks.length}</span>
            )}
          </button>

          {/* Quick Zoom Out / In */}
          <div className="hidden lg:flex items-center rounded-xl border border-slate-200/80 bg-white/90 dark:border-slate-700 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => updateDisplay({ zoomPercent: displaySettings.zoomPercent - 10 })}
              disabled={displaySettings.zoomPercent <= 80}
              className="h-9 px-2 text-slate-700 hover:text-emerald-700 disabled:opacity-40 dark:text-slate-200"
              title={isNe ? 'जुम घटाउनुहोस्' : 'Zoom Out'}
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="px-1 font-mono-num text-[11px] font-bold text-slate-700 dark:text-slate-200">
              {displaySettings.zoomPercent}%
            </span>
            <button
              type="button"
              onClick={() => updateDisplay({ zoomPercent: displaySettings.zoomPercent + 10 })}
              disabled={displaySettings.zoomPercent >= 150}
              className="h-9 px-2 text-slate-700 hover:text-emerald-700 disabled:opacity-40 dark:text-slate-200"
              title={isNe ? 'जुम बढाउनुहोस्' : 'Zoom In'}
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Font & Display Settings */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setActiveDrawer('none');
                setSettingsOpen((o) => !o);
              }}
              className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold transition-colors ${
                settingsOpen
                  ? 'border-blue-700 bg-blue-700 text-white'
                  : 'border-slate-200/80 bg-white/90 text-slate-800 hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
              }`}
              title={isNe ? 'अक्षर साइज र डिस्प्ले सेटिङ' : 'Font & Display Settings'}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{isNe ? 'अक्षर / जुम' : 'Display'}</span>
            </button>

            {settingsOpen && (
              <div className="fixed inset-x-3 top-14 z-50 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80 rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 shadow-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                  <span className="font-display text-xs font-extrabold">
                    {isNe ? 'पढाइ डिस्प्ले सेटिङ' : 'Reading Display Settings'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(false)}
                    className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* UI Language: Nepali / English / Urdu */}
                <div className="mt-3">
                  <span className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1.5">
                    <Globe className="inline h-3 w-3 mr-1" />
                    {isUr ? 'انٹرفیس زبان' : isNe ? 'इन्टरफेस भाषा' : 'Interface Language'}
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateDisplay({ uiLang: 'ne' })}
                      className={`rounded-lg py-1.5 text-xs font-bold ${
                        displaySettings.uiLang === 'ne'
                          ? 'bg-emerald-700 text-white'
                          : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      नेपाली
                    </button>
                    <button
                      type="button"
                      onClick={() => updateDisplay({ uiLang: 'en' })}
                      className={`rounded-lg py-1.5 text-xs font-bold ${
                        displaySettings.uiLang === 'en'
                          ? 'bg-emerald-700 text-white'
                          : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      English
                    </button>
                    <button
                      type="button"
                      onClick={() => updateDisplay({ uiLang: 'ur' })}
                      className={`rounded-lg py-1.5 text-xs font-bold ${
                        displaySettings.uiLang === 'ur'
                          ? 'bg-emerald-700 text-white'
                          : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      اردو
                    </button>
                  </div>
                </div>

                {/* Paper Theme */}
                <div className="mt-3">
                  <span className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1.5">
                    {isNe ? 'किताब पेज रङ' : 'Book Page Theme'}
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'paper', labelNe: 'सफा सेतो', labelEn: 'Paper', icon: Sun },
                        { id: 'sepia', labelNe: 'मुसहफ', labelEn: 'Sepia', icon: BookOpen },
                        { id: 'night', labelNe: 'रात्रि', labelEn: 'Night', icon: Moon },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => updateDisplay({ readingTheme: t.id })}
                        className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-bold ${
                          displaySettings.readingTheme === t.id
                            ? 'bg-emerald-700 text-white'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        <t.icon className="h-3 w-3" />
                        {isNe ? t.labelNe : t.labelEn}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Zoom Control */}
                <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold">{isNe ? 'पेज जुम (Zoom)' : 'Page Zoom'}</span>
                    <span className="font-mono-num font-bold text-emerald-700 dark:text-emerald-400">
                      {displaySettings.zoomPercent}%
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateDisplay({ zoomPercent: displaySettings.zoomPercent - 10 })}
                      className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <input
                      type="range"
                      min={70}
                      max={140}
                      step={5}
                      value={displaySettings.zoomPercent}
                      onChange={(e) => updateDisplay({ zoomPercent: Number(e.target.value) })}
                      className="flex-1 accent-emerald-700"
                    />
                    <button
                      type="button"
                      onClick={() => updateDisplay({ zoomPercent: displaySettings.zoomPercent + 10 })}
                      className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Independent Arabic Font Size */}
                <div className="mt-3">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold">{isNe ? 'अरबी अक्षर साइज' : 'Arabic Font Size'}</span>
                    <span className="font-mono-num font-bold text-emerald-700 dark:text-emerald-400">
                      {displaySettings.arabicFontPx}px
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateDisplay({ arabicFontPx: displaySettings.arabicFontPx - 2 })}
                      className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <input
                      type="range"
                      min={14}
                      max={40}
                      step={1}
                      value={displaySettings.arabicFontPx}
                      onChange={(e) => updateDisplay({ arabicFontPx: Number(e.target.value) })}
                      className="flex-1 accent-emerald-700"
                    />
                    <button
                      type="button"
                      onClick={() => updateDisplay({ arabicFontPx: displaySettings.arabicFontPx + 2 })}
                      className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Independent Nepali Font Size */}
                <div className="mt-3">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold">{isNe ? 'नेपाली अनुवाद साइज' : 'Nepali Font Size'}</span>
                    <span className="font-mono-num font-bold text-emerald-700 dark:text-emerald-400">
                      {displaySettings.nepaliFontPx}px
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateDisplay({ nepaliFontPx: displaySettings.nepaliFontPx - 1 })}
                      className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <input
                      type="range"
                      min={10}
                      max={24}
                      step={1}
                      value={displaySettings.nepaliFontPx}
                      onChange={(e) => updateDisplay({ nepaliFontPx: Number(e.target.value) })}
                      className="flex-1 accent-emerald-700"
                    />
                    <button
                      type="button"
                      onClick={() => updateDisplay({ nepaliFontPx: displaySettings.nepaliFontPx + 1 })}
                      className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => updateDisplay(DEFAULT_QURAN_DISPLAY_SETTINGS)}
                  className="mt-3.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {isNe ? 'डिफल्ट रिसेट गर्नुहोस्' : 'Reset to Default'}
                </button>
              </div>
            )}
          </div>

          {/* Full Screen ON/OFF Toggle */}
          <button
            type="button"
            onClick={() => void toggleFullScreenMode()}
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-emerald-600 bg-emerald-700 px-2.5 text-xs font-bold text-white hover:bg-emerald-800"
            title={
              isBrowserFullscreen
                ? isNe
                  ? 'फुल स्क्रिन बन्द गर्नुहोस्'
                  : 'Exit Full Screen'
                : isNe
                  ? 'फुल स्क्रिन खोल्नुहोस्'
                  : 'Enter Full Screen'
            }
          >
            {isBrowserFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">
              {isBrowserFullscreen
                ? isNe
                  ? 'सामान्य'
                  : 'Exit Full'
                : isNe
                  ? 'फुल स्क्रिन'
                  : 'Full Screen'}
            </span>
          </button>
          <button
            type="button"
            onClick={toggleNepaliPron}
            title={isNe ? 'अरबीलाई नेपालीमा पढ्नुहोस् (उच्चारण)' : 'Show Arabic in Nepali pronunciation'}
            className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-lg px-2.5 text-[11px] font-bold transition ${
              showNepaliPron
                ? 'bg-amber-300 text-[#063631]'
                : 'border border-emerald-200/60 bg-white/10 text-emerald-50 hover:bg-white/20'
            }`}
          >
            <span>{showNepaliPron ? '✓ नेपाली उच्चारण' : 'नेपाली उच्चारण'}</span>
          </button>
        </div>
      </header>

      {/* 100% ONLINE-ONLY QURAN STREAMING AUDIO BAR (No Offline / No Downloads) */}
      {activePage && activeSurah && (
        <QuranOnlineAudioBar
          surahNumber={activePage.items[0]?.surahNumber || activeSurah.number}
          ayahNumber={activePage.items[0]?.ayah.n || 1}
          surahAyahCount={activePage.items[0]?.surah.ayahCount || activeSurah.ayahCount}
          surahLabel={
            isNe
              ? activePage.items[0]?.surah.nepaliName || activeSurah.nepaliName
              : activePage.items[0]?.surah.englishName || activeSurah.englishName
          }
          pageVerseKeys={activePageVerseKeys}
          uiLang={displaySettings.uiLang}
          onNavigateAyah={(sNum, aNum) => jumpToSurah(sNum, aNum)}
          compact
        />
      )}

      {/* MAIN SINGLE-PAGE BOOK STAGE (NO CONTINUOUS SCROLLING!) */}
      <div className="relative flex-1 min-h-0 flex items-stretch overflow-hidden">
        {/* Left Navigation Quick Click Zone on Desktop */}
        <button
          type="button"
          onClick={() => navigateToPage(currentPageNum - 1)}
          disabled={currentPageNum <= 1}
          aria-label={isNe ? 'अघिल्लो पेज' : 'Previous Page'}
          className="hidden xl:flex w-12 shrink-0 items-center justify-center text-slate-400 hover:bg-black/5 hover:text-emerald-700 disabled:opacity-20 transition-colors"
        >
          <ChevronLeft className="h-7 w-7" />
        </button>

        {/* Center Measured Reading Viewport */}
        <div
          ref={stageViewportRef}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className={`flex-1 min-w-0 min-h-0 flex flex-col items-center justify-start px-2 py-2 sm:px-4 sm:py-3 ${
            allowEmergencyScroll ? 'overflow-y-auto' : 'overflow-hidden'
          }`}
        >
          {loadError ? (
            <div className="my-auto max-w-md rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-rose-900">
              <p className="font-bold text-sm">{loadError}</p>
            </div>
          ) : !dataset || !activePage ? (
            <div className="my-auto flex flex-col items-center gap-3 text-emerald-700">
              <Loader2 className="h-8 w-8 animate-spin" />
              <p className="text-sm font-bold">
                {isNe
                  ? 'पूर्ण पवित्र कुरआन (११४ सूरह · ६,२३६ आयत) लोड हुँदैछ...'
                  : 'Loading Complete Quran (114 Surahs · 6,236 Ayahs)...'}
              </p>
            </div>
          ) : (
            <article
              ref={pageContentRef}
              style={
                {
                  '--q-fit': String(liveFitScale),
                  '--q-pad-y': `${Math.max(2, Math.round(7 * liveFitScale))}px`,
                  '--q-gap': `${Math.max(2, Math.round(6 * liveFitScale))}px`,
                  '--q-ar-lh': (1.28 + 0.37 * liveFitScale).toFixed(2),
                  '--q-tr-lh': (1.16 + 0.24 * liveFitScale).toFixed(2),
                } as React.CSSProperties
              }
              className={`w-full max-w-[1080px] min-h-full flex flex-col justify-between rounded-2xl border px-2.5 py-2 sm:px-4 sm:py-2.5 transition-colors ${themeStyles.paper}`}
            >
              {useMushafFlowMode ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--q-gap, 6px)' }}>
                  {activeSegments.map((seg) => (
                    <div
                      key={`seg_${seg.surahNumber}_${seg.items[0]?.ayah.k}`}
                      style={{ display: 'flex', flexDirection: 'column', gap: 'var(--q-gap, 5px)' }}
                    >
                      {seg.showSurahHeader && (
                        <div
                          className={`rounded-xl border px-3 py-1 text-center shadow-xs ${themeStyles.surahBanner}`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="rounded-md bg-white/15 px-2 py-0.5 text-[10px] font-bold">
                              {isNe
                                ? `सूरह ${toNepaliDigits(seg.surah.number)}`
                                : `Surah ${seg.surah.number}`}
                            </span>
                            <div className="flex items-center gap-2">
                              <span
                                dir="rtl"
                                lang="ar"
                                style={{
                                  fontFamily: QURAN_ARABIC_FONT,
                                  fontSize: `calc(${Math.round(effectiveArabicPx * 0.92)}px * var(--q-fit, 1))`,
                                  lineHeight: 1.3,
                                }}
                                className="font-bold tracking-wide"
                              >
                                {seg.surah.arabicName}
                              </span>
                              <span className="text-[11px] font-extrabold opacity-95">
                                {seg.surah.nepaliName} · {seg.surah.englishName}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  handlePlayAyahOnline(
                                    seg.surah.number,
                                    1,
                                    seg.surah.ayahCount,
                                    isNe ? seg.surah.nepaliName : seg.surah.englishName
                                  )
                                }
                                title={isNe ? 'पूरा सूरह अनलाइन सुन्नुहोस्' : 'Stream full Surah online'}
                                className="inline-flex items-center gap-1 rounded-md bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold text-[#063631] hover:bg-amber-300"
                              >
                                <Play className="h-2.5 w-2.5 fill-current" />
                                <span>{isNe ? 'सुन्नुहोस्' : 'Play'}</span>
                              </button>
                              <span className="rounded-md bg-white/15 px-2 py-0.5 text-[10px] font-bold">
                                {isNe
                                  ? `${seg.surah.revelationPlace} · ${toNepaliDigits(seg.surah.ayahCount)} आयत`
                                  : `${seg.surah.revelationPlaceEn} · ${seg.surah.ayahCount} Ayahs`}
                              </span>
                            </div>
                          </div>
                        </div>
                      )}

                      {seg.showBismillah && (
                        <div
                          className={`rounded-lg border px-2.5 py-0.5 text-center ${themeStyles.bismillahBox}`}
                        >
                          <p
                            dir="rtl"
                            lang="ar"
                            style={{
                              fontFamily: QURAN_ARABIC_FONT,
                              fontSize: `calc(${Math.round(effectiveArabicPx * 0.88)}px * var(--q-fit, 1))`,
                              lineHeight: 1.45,
                            }}
                            className="font-bold"
                          >
                            {dataset.bismillahArabic}
                          </p>
                        </div>
                      )}

                      {/* Continuous Authentic Mushaf Arabic Page Flow */}
                      <div
                        dir="rtl"
                        lang="ar"
                        style={{
                          fontFamily: QURAN_ARABIC_FONT,
                          fontSize: `calc(${effectiveArabicPx.toFixed(1)}px * var(--q-fit, 1))`,
                          lineHeight: 'var(--q-ar-lh, 1.58)',
                          paddingTop: 'var(--q-pad-y, 6px)',
                          paddingBottom: 'var(--q-pad-y, 6px)',
                        }}
                        className={`rounded-xl border px-3 text-justify select-text ${themeStyles.ayahCard} ${themeStyles.arabicText}`}
                      >
                        {seg.items.map((item) => {
                          const isBookmarked = progress.bookmarks.some(
                            (b) => b.verseKey === item.ayah.k
                          );
                          const isHighlighted = highlightedVerseKey === item.ayah.k;
                          return (
                            <span
                              key={item.ayah.k}
                              onClick={() => setHighlightedVerseKey(item.ayah.k)}
                              className={`cursor-pointer rounded px-0.5 transition-colors ${
                                isHighlighted ? 'bg-emerald-500/20' : ''
                              }`}
                            >
                              {item.ayah.a}{' '}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleBookmark(
                                    item.surahNumber,
                                    item.ayah.n,
                                    item.ayah.k,
                                    item.surah.nepaliName,
                                    item.surah.englishName
                                  );
                                }}
                                title={
                                  isNe
                                    ? `आयत ${item.ayah.k} बुकमार्क गर्नुहोस्`
                                    : `Bookmark Ayah ${item.ayah.k}`
                                }
                                className={`mx-0.5 inline-flex items-center justify-center rounded-full px-1 text-[0.72em] font-bold align-middle transition-colors ${
                                  isBookmarked
                                    ? 'bg-amber-500/25 text-amber-600'
                                    : 'text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/15'
                                }`}
                              >
                                ﴿{toArabicIndicDigits(item.ayah.n)}﴾
                              </button>{' '}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  ))}

                  {/* Compact Paired Translations Below Mushaf Arabic */}
                  {(showNepaliTr || showUrduTr || showEnglishTr) && (
                    <div
                      style={{
                        paddingTop: 'var(--q-pad-y, 6px)',
                        paddingBottom: 'var(--q-pad-y, 6px)',
                      }}
                      className={`rounded-xl border px-3 ${themeStyles.ayahCard}`}
                    >
                      <div
                        className={
                          activePage.items.length >= 12
                            ? 'grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-0.5'
                            : 'space-y-0.5'
                        }
                      >
                        {activePage.items.map((item) => {
                          const isPlayingHere =
                            (audioState.status === 'playing' || audioState.status === 'loading') &&
                            audioState.surahNumber === item.surahNumber &&
                            audioState.ayahNumber === item.ayah.n;
                          const enText = enTranslationsBySurah[item.surahNumber]?.[item.ayah.n];
                          return (
                          <div
                            key={`tr_${item.ayah.k}`}
                            className={`py-0.5 border-b last:border-b-0 ${
                              isPlayingHere ? 'bg-amber-400/15 rounded px-1 -mx-1' : ''
                            } ${themeStyles.divider}`}
                          >
                            {showNepaliTr && (
                              <p
                                lang="ne"
                                dir="ltr"
                                style={{
                                  fontSize: `calc(${effectiveNepaliPx.toFixed(1)}px * var(--q-fit, 1))`,
                                  lineHeight: 'var(--q-tr-lh, 1.32)',
                                }}
                                className={`text-left font-medium break-words ${themeStyles.nepaliText}`}
                              >
                                <button
                                  type="button"
                                  onClick={() =>
                                    handlePlayAyahOnline(
                                      item.surahNumber,
                                      item.ayah.n,
                                      item.surah.ayahCount,
                                      isNe ? item.surah.nepaliName : item.surah.englishName
                                    )
                                  }
                                  title={isNe ? `आयत ${item.ayah.k} अनलाइन सुन्नुहोस्` : `Play Ayah ${item.ayah.k} online`}
                                  className="mr-1 inline-flex items-center gap-0.5 font-bold text-emerald-700 hover:underline dark:text-emerald-400"
                                >
                                  <Volume2 className="h-3 w-3 inline" />
                                  ({toNepaliDigits(item.surahNumber)}:{toNepaliDigits(item.ayah.n)})
                                </button>
                                {item.ayah.t}
                              </p>
                            )}
                            {showEnglishTr && (
                              <p
                                lang="en"
                                dir="ltr"
                                style={{
                                  fontSize: `calc(${Math.max(10, effectiveNepaliPx - 0.5).toFixed(1)}px * var(--q-fit, 1))`,
                                  lineHeight: 'var(--q-tr-lh, 1.32)',
                                }}
                                className={`text-left font-normal break-words ${themeStyles.mutedText}`}
                              >
                                {!showNepaliTr && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handlePlayAyahOnline(
                                        item.surahNumber,
                                        item.ayah.n,
                                        item.surah.ayahCount,
                                        item.surah.englishName
                                      )
                                    }
                                    className="mr-1 inline-flex items-center gap-0.5 font-bold text-emerald-700 hover:underline dark:text-emerald-400"
                                  >
                                    <Volume2 className="h-3 w-3 inline" />({item.ayah.k})
                                  </button>
                                )}
                                {enText || (enLoadingSurahs[item.surahNumber] ? 'Loading English translation online...' : 'English translation requires internet.')}
                              </p>
                            )}
                            {showUrduTr && item.ayah.u && (
                              <p
                                lang="ur"
                                dir="rtl"
                                style={{
                                  fontFamily: QURAN_URDU_FONT,
                                  fontSize: `calc(${(effectiveNepaliPx + 1.5).toFixed(1)}px * var(--q-fit, 1))`,
                                  lineHeight: 'var(--q-ar-lh, 1.55)',
                                }}
                                className={`text-right font-normal break-words ${themeStyles.nepaliText}`}
                              >
                                <span className="ml-1 font-bold text-emerald-700 dark:text-emerald-400">
                                  ({toArabicIndicDigits(item.ayah.n)})
                                </span>
                                {item.ayah.u}
                              </p>
                            )}
                          </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--q-gap, 6px)' }}>
                  {activePage.items.map((item) => {
                    const isBookmarked = progress.bookmarks.some(
                      (b) => b.verseKey === item.ayah.k
                    );
                    const isHighlighted = highlightedVerseKey === item.ayah.k;

                    return (
                      <React.Fragment key={item.ayah.k}>
                        {/* Compact Surah Opening Banner */}
                        {item.showSurahHeader && (
                          <div
                            className={`rounded-xl border px-3 py-1.5 text-center shadow-xs ${themeStyles.surahBanner}`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="rounded-md bg-white/15 px-2 py-0.5 text-[10px] font-bold">
                                {isNe
                                  ? `सूरह ${toNepaliDigits(item.surah.number)}`
                                  : `Surah ${item.surah.number}`}
                              </span>
                              <div className="flex items-center gap-2">
                                <span
                                  dir="rtl"
                                  lang="ar"
                                  style={{
                                    fontFamily: QURAN_ARABIC_FONT,
                                    fontSize: `calc(${Math.round(effectiveArabicPx * 0.95)}px * var(--q-fit, 1))`,
                                    lineHeight: 1.35,
                                  }}
                                  className="font-bold tracking-wide"
                                >
                                  {item.surah.arabicName}
                                </span>
                                <span className="text-[11px] font-extrabold opacity-95">
                                  {item.surah.nepaliName} · {item.surah.englishName}
                                </span>
                              </div>
                              <span className="rounded-md bg-white/15 px-2 py-0.5 text-[10px] font-bold">
                                {isNe
                                  ? `${item.surah.revelationPlace} · ${toNepaliDigits(item.surah.ayahCount)} आयत`
                                  : `${item.surah.revelationPlaceEn} · ${item.surah.ayahCount} Ayahs`}
                              </span>
                            </div>
                          </div>
                        )}

                        {/* Compact Authentic Bismillah Banner */}
                        {item.showBismillah && (
                          <div
                            className={`rounded-lg border px-2.5 py-1 text-center ${themeStyles.bismillahBox}`}
                          >
                            <p
                              dir="rtl"
                              lang="ar"
                              style={{
                                fontFamily: QURAN_ARABIC_FONT,
                                fontSize: `calc(${Math.round(effectiveArabicPx * 0.92)}px * var(--q-fit, 1))`,
                                lineHeight: 1.5,
                              }}
                              className="font-bold"
                            >
                              {dataset.bismillahArabic}
                            </p>
                            {showNepaliTr && (
                              <p
                                lang="ne"
                                style={{
                                  fontSize: `calc(${Math.max(10, Math.round(effectiveNepaliPx * 0.9))}px * var(--q-fit, 1))`,
                                }}
                                className="font-medium opacity-85 leading-snug"
                              >
                                {dataset.bismillahNepali}
                              </p>
                            )}
                            {showUrduTr && dataset.bismillahUrdu && (
                              <p
                                dir="rtl"
                                lang="ur"
                                style={{
                                  fontFamily: QURAN_URDU_FONT,
                                  fontSize: `calc(${Math.max(11, Math.round((effectiveNepaliPx + 2) * 0.92))}px * var(--q-fit, 1))`,
                                  lineHeight: 1.65,
                                }}
                                className="font-medium opacity-90"
                              >
                                {dataset.bismillahUrdu}
                              </p>
                            )}
                          </div>
                        )}

                        {/* COMPACT ATOMIC AYAH ROW: Original Arabic TOP + Exact Nepali Translation BELOW */}
                        <section
                          style={{
                            paddingTop: 'var(--q-pad-y, 6px)',
                            paddingBottom: 'var(--q-pad-y, 6px)',
                          }}
                          className={`rounded-lg border px-2.5 sm:px-3 transition-all ${
                            isHighlighted ? themeStyles.ayahCardHighlight : themeStyles.ayahCard
                          }`}
                        >
                          {/* TOP: Compact inline Verse Badge + Bookmark on Left, Uthmani Arabic RTL on Right */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex shrink-0 items-center gap-1 pt-0.5">
                              <span className="inline-flex items-center rounded bg-emerald-700 px-1.5 py-0.5 text-[10px] font-bold text-white font-mono-num">
                                {isNe
                                  ? `${toNepaliDigits(item.surahNumber)}:${toNepaliDigits(item.ayah.n)}`
                                  : item.ayah.k}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  handlePlayAyahOnline(
                                    item.surahNumber,
                                    item.ayah.n,
                                    item.surah.ayahCount,
                                    isNe ? item.surah.nepaliName : item.surah.englishName
                                  )
                                }
                                className={`rounded p-0.5 transition-colors ${
                                  (audioState.status === 'playing' || audioState.status === 'loading') &&
                                  audioState.surahNumber === item.surahNumber &&
                                  audioState.ayahNumber === item.ayah.n
                                    ? 'bg-amber-400 text-[#063631]'
                                    : 'text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400'
                                }`}
                                title={isNe ? 'आयत अनलाइन सुन्नुहोस्' : 'Play Ayah online'}
                              >
                                <Volume2 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  toggleBookmark(
                                    item.surahNumber,
                                    item.ayah.n,
                                    item.ayah.k,
                                    item.surah.nepaliName,
                                    item.surah.englishName
                                  )
                                }
                                className={`rounded p-0.5 transition-colors ${
                                  isBookmarked
                                    ? 'text-amber-600 bg-amber-50'
                                    : `${themeStyles.mutedText} hover:text-emerald-700`
                                }`}
                                title={isNe ? 'बुकमार्क सेभ गर्नुहोस्' : 'Bookmark Ayah'}
                              >
                                {isBookmarked ? (
                                  <BookmarkCheck className="h-3.5 w-3.5" />
                                ) : (
                                  <Bookmark className="h-3.5 w-3.5" />
                                )}
                              </button>
                            </div>

                            <p
                              dir="rtl"
                              lang="ar"
                              style={{
                                fontFamily: QURAN_ARABIC_FONT,
                                fontSize: `calc(${effectiveArabicPx.toFixed(1)}px * var(--q-fit, 1))`,
                                lineHeight: 'var(--q-ar-lh, 1.62)',
                              }}
                              className={`flex-1 text-right font-normal break-words ${themeStyles.arabicText}`}
                            >
                              {item.ayah.a}{' '}
                              <span
                                className="inline-block px-0.5 text-emerald-700 dark:text-emerald-400 font-bold select-none"
                                aria-label={`Ayah ${item.ayah.n}`}
                              >
                                ﴿{toArabicIndicDigits(item.ayah.n)}﴾
                              </span>
                            </p>
                          </div>

                          {showNepaliPron && (
                            <p
                              lang="ne"
                              dir="ltr"
                              style={{
                                fontSize: `calc(${effectiveNepaliPx.toFixed(1)}px * var(--q-fit, 1))`,
                                lineHeight: 'var(--q-tr-lh, 1.4)',
                              }}
                              className="mt-1.5 w-full rounded-lg border border-amber-300/60 bg-amber-50/90 px-2.5 py-1.5 text-left font-semibold text-[#5C2D0C] break-words dark:border-amber-700/50 dark:bg-amber-950/35 dark:text-amber-100"
                            >
                              <span className="mr-1 text-[10px] font-bold uppercase text-[#844229] dark:text-amber-300">
                                उच्चारण:
                              </span>
                              {arabicToNepaliPronunciation(item.ayah.a)}
                            </p>
                          )}

                          {/* BOTTOM: Paired Nepali + English + Urdu Translations */}
                          {(showNepaliTr || showEnglishTr || (showUrduTr && item.ayah.u)) && (
                            <div className={`mt-1 pt-1 border-t space-y-0.5 ${themeStyles.divider}`}>
                              {showNepaliTr && (
                                <p
                                  lang="ne"
                                  dir="ltr"
                                  style={{
                                    fontSize: `calc(${effectiveNepaliPx.toFixed(1)}px * var(--q-fit, 1))`,
                                    lineHeight: 'var(--q-tr-lh, 1.36)',
                                  }}
                                  className={`text-left font-medium break-words ${themeStyles.nepaliText}`}
                                >
                                  <span className="mr-1 font-bold text-emerald-700 dark:text-emerald-400">
                                    {toNepaliDigits(item.ayah.n)}.
                                  </span>
                                  {item.ayah.t}
                                </p>
                              )}
                              {showEnglishTr && (
                                <p
                                  lang="en"
                                  dir="ltr"
                                  style={{
                                    fontSize: `calc(${Math.max(10, effectiveNepaliPx - 0.5).toFixed(1)}px * var(--q-fit, 1))`,
                                    lineHeight: 'var(--q-tr-lh, 1.34)',
                                  }}
                                  className={`text-left font-normal break-words ${
                                    showNepaliTr ? `pt-0.5 border-t border-dashed ${themeStyles.divider}` : ''
                                  } ${themeStyles.mutedText}`}
                                >
                                  <span className="mr-1 font-bold text-emerald-700 dark:text-emerald-400">
                                    {item.ayah.n}.
                                  </span>
                                  {enTranslationsBySurah[item.surahNumber]?.[item.ayah.n] ||
                                    (enLoadingSurahs[item.surahNumber]
                                      ? 'Loading English translation online...'
                                      : 'English translation requires an internet connection.')}
                                </p>
                              )}
                              {showUrduTr && item.ayah.u && (
                                <p
                                  lang="ur"
                                  dir="rtl"
                                  style={{
                                    fontFamily: QURAN_URDU_FONT,
                                    fontSize: `calc(${(effectiveNepaliPx + 2).toFixed(1)}px * var(--q-fit, 1))`,
                                    lineHeight: 'var(--q-ar-lh, 1.68)',
                                  }}
                                  className={`text-right font-normal break-words ${
                                    showNepaliTr || showEnglishTr ? `pt-0.5 border-t border-dashed ${themeStyles.divider}` : ''
                                  } ${themeStyles.nepaliText}`}
                                >
                                  <span className="ml-1 font-bold text-emerald-700 dark:text-emerald-400">
                                    {toArabicIndicDigits(item.ayah.n)}.
                                  </span>
                                  {item.ayah.u}
                                </p>
                              )}
                            </div>
                          )}
                        </section>
                      </React.Fragment>
                    );
                  })}
                </div>
              )}

              {/* Subtle Authentic Medina Mushaf Page Footer Inside Paper Frame */}
              <div
                className={`mt-2 pt-1.5 border-t flex items-center justify-between text-[11px] font-bold ${themeStyles.divider} ${themeStyles.mutedText}`}
              >
                <span>
                  {isUr
                    ? `پارہ ${toArabicIndicDigits(activeParaInfo.para)} · صفحہ ${toArabicIndicDigits(activePage.pageNumber)}`
                    : isNe
                      ? `मुसहफ पृष्ठ ${toNepaliDigits(activePage.pageNumber)} / ${toNepaliDigits(totalPages)} · पारा ${toNepaliDigits(activeParaInfo.para)}`
                      : `Mushaf Page ${activePage.pageNumber} / ${totalPages} · Juz ${activeParaInfo.para}`}
                </span>
                <span>
                  {isNe
                    ? `आयत ${activePage.firstVerseKey} – ${activePage.lastVerseKey}`
                    : `Ayah ${activePage.firstVerseKey} – ${activePage.lastVerseKey}`}
                </span>
              </div>
            </article>
          )}
        </div>

        {/* Right Navigation Quick Click Zone on Desktop */}
        <button
          type="button"
          onClick={() => navigateToPage(currentPageNum + 1)}
          disabled={currentPageNum >= totalPages}
          aria-label={isNe ? 'अर्को पेज' : 'Next Page'}
          className="hidden xl:flex w-12 shrink-0 items-center justify-center text-slate-400 hover:bg-black/5 hover:text-emerald-700 disabled:opacity-20 transition-colors"
        >
          <ChevronRight className="h-7 w-7" />
        </button>

        {/* SLIDE-OVER DRAWERS: SURAH/JUZ INDEX · SEARCH · BOOKMARKS */}
        {activeDrawer !== 'none' && dataset && (
          <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px]">
            <div
              className="flex-1"
              onClick={() => setActiveDrawer('none')}
              aria-hidden="true"
            />
            <aside className="flex h-full w-full max-w-md flex-col bg-white text-slate-900 shadow-2xl dark:bg-slate-900 dark:text-slate-100">
              {/* Drawer Header */}
              <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
                <h2 className="font-display text-sm font-extrabold flex items-center gap-2">
                  {activeDrawer === 'surahs' && (
                    <>
                      <List className="h-4 w-4 text-emerald-700" />
                      {isNe ? 'सूरह (१–११४) र पारा (१–३०)' : 'All 114 Surahs & 30 Juz'}
                    </>
                  )}
                  {activeDrawer === 'search' && (
                    <>
                      <Search className="h-4 w-4 text-emerald-700" />
                      {isNe ? 'सूरह, आयत वा नेपाली शब्द खोज्नुहोस्' : 'Search Surah, Ayah or Nepali'}
                    </>
                  )}
                  {activeDrawer === 'bookmarks' && (
                    <>
                      <Bookmark className="h-4 w-4 text-amber-600" />
                      {isNe ? 'अन्तिम पढाइ र बुकमार्कहरू' : 'Last Read & Bookmarks'}
                    </>
                  )}
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveDrawer('none')}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Drawer Body */}
              {activeDrawer === 'surahs' && (
                <div className="flex flex-1 min-h-0 flex-col">
                  <div className="p-3 border-b border-slate-100 dark:border-slate-800 space-y-2">
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSurahTab('surahs')}
                        className={`rounded-lg py-1.5 text-xs font-bold ${
                          surahTab === 'surahs'
                            ? 'bg-emerald-700 text-white'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {isNe ? '११४ सूरह सूची' : '114 Surahs'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSurahTab('juz')}
                        className={`rounded-lg py-1.5 text-xs font-bold ${
                          surahTab === 'juz'
                            ? 'bg-emerald-700 text-white'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {isNe ? '३० पारा (Juz)' : '30 Juz / Para'}
                      </button>
                    </div>
                    {surahTab === 'surahs' && (
                      <input
                        type="text"
                        value={surahFilter}
                        onChange={(e) => setSurahFilter(e.target.value)}
                        placeholder={
                          isNe
                            ? 'सूरह नाम वा नम्बर लेख्नुहोस् (उदा. या-सीन, ३६)...'
                            : 'Filter by Surah name or number (e.g. Yasin, 36)...'
                        }
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-emerald-600 dark:border-slate-700 dark:bg-slate-800"
                      />
                    )}
                  </div>

                  <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
                    {surahTab === 'surahs' ? (
                      filteredSurahs.map((s) => {
                        const startPg = pagination?.surahToStartPage.get(s.number) || 1;
                        const isCurrent = activeSurah?.number === s.number;
                        return (
                          <button
                            key={s.number}
                            type="button"
                            onClick={() => jumpToSurah(s.number, 1)}
                            className={`w-full flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                              isCurrent
                                ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40'
                                : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-700 text-xs font-extrabold text-white">
                                {isNe ? toNepaliDigits(s.number) : s.number}
                              </span>
                              <div className="min-w-0">
                                <p className="text-xs font-extrabold truncate">
                                  {s.nepaliName}
                                </p>
                                <p className="text-[11px] text-slate-500 truncate">
                                  {s.englishName} · {isNe ? `${toNepaliDigits(s.ayahCount)} आयत` : `${s.ayahCount} Ayahs`} ·{' '}
                                  {isNe ? `पेज ${toNepaliDigits(startPg)}` : `Pg ${startPg}`}
                                </p>
                              </div>
                            </div>
                            <span
                              dir="rtl"
                              lang="ar"
                              style={{ fontFamily: QURAN_ARABIC_FONT }}
                              className="text-lg font-bold text-emerald-800 dark:text-emerald-300 shrink-0"
                            >
                              {s.arabicShortName}
                            </span>
                          </button>
                        );
                      })
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        {QURAN_30_PARAS.map((paraObj) => {
                          const isCurrentPara = activeParaInfo.para === paraObj.para;
                          return (
                            <button
                              key={paraObj.para}
                              type="button"
                              onClick={() => jumpToJuz(paraObj.para)}
                              className={`rounded-xl border p-2.5 text-left transition ${
                                isCurrentPara
                                  ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/30'
                                  : 'border-slate-200 bg-slate-50 hover:border-emerald-600 hover:bg-emerald-50 dark:border-slate-800 dark:bg-slate-800/60'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-[11px] font-extrabold text-emerald-800 dark:text-emerald-300">
                                  {isNe ? `पारा ${toNepaliDigits(paraObj.para)}` : `Para ${paraObj.para}`}
                                </span>
                                <span
                                  dir="rtl"
                                  lang="ar"
                                  style={{ fontFamily: QURAN_ARABIC_FONT }}
                                  className="text-sm font-bold text-emerald-900 dark:text-emerald-200"
                                >
                                  {paraObj.arabicName}
                                </span>
                              </div>
                              <p className="mt-0.5 truncate text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                                {isNe ? paraObj.nepaliName : paraObj.englishName}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeDrawer === 'search' && (
                <div className="flex flex-1 min-h-0 flex-col">
                  <div className="p-3 border-b border-slate-100 dark:border-slate-800">
                    <input
                      type="text"
                      autoFocus
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={
                        isNe
                          ? 'उदा. 2:255, या-सीन, दयालु, नमाज, धैर्य...'
                          : 'e.g. 2:255, Yasin, दयालु, नमाज...'
                      }
                      className="w-full rounded-xl border border-emerald-300 bg-slate-50 px-3 py-2.5 text-xs outline-none focus:border-emerald-600 dark:border-slate-700 dark:bg-slate-800"
                    />
                    <p className="mt-1.5 text-[11px] text-slate-500">
                      {isNe
                        ? 'सूरह नाम, आयत नम्बर (जस्तै २:२५५) वा नेपाली अनुवादको शब्दबाट तुरुन्त खोज्नुहोस्।'
                        : 'Instant offline search by Surah name, Ayah number (e.g. 2:255), or Nepali keywords.'}
                    </p>
                  </div>

                  <div className="flex-1 overflow-y-auto p-3 space-y-2">
                    {!searchQuery.trim() ? (
                      <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500 dark:border-slate-800">
                        <Compass className="mx-auto h-6 w-6 text-emerald-600 mb-2" />
                        {isNe
                          ? 'खोज्नको लागि माथि शब्द वा आयत नम्बर लेख्नुहोस्'
                          : 'Type a Surah name, Ayah key, or Nepali word above'}
                      </div>
                    ) : searchResults.length === 0 ? (
                      <div className="rounded-xl border border-slate-200 p-6 text-center text-xs text-slate-500 dark:border-slate-800">
                        {isNe ? 'कुनै नतिजा भेटिएन।' : 'No matching Surah or Ayah found.'}
                      </div>
                    ) : (
                      searchResults.map((hit) => (
                        <button
                          key={`${hit.type}_${hit.verseKey}`}
                          type="button"
                          onClick={() => jumpToSurah(hit.surahNumber, hit.ayahNumber)}
                          className="w-full rounded-xl border border-slate-200 p-3 text-left hover:border-emerald-600 hover:bg-emerald-50/50 dark:border-slate-800 dark:hover:bg-slate-800/60"
                        >
                          <div className="flex items-center justify-between text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                            <span>
                              {hit.surahNameNe} ({hit.verseKey})
                            </span>
                            <span>{isNe ? `पारा ${toNepaliDigits(hit.juzNumber)}` : `Juz ${hit.juzNumber}`}</span>
                          </div>
                          <p
                            dir="rtl"
                            lang="ar"
                            style={{ fontFamily: QURAN_ARABIC_FONT }}
                            className="mt-1 text-right text-base line-clamp-2"
                          >
                            {hit.arabicSnippet}
                          </p>
                          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                            {hit.nepaliSnippet}
                          </p>
                          {hit.urduSnippet && (
                            <p
                              dir="rtl"
                              lang="ur"
                              style={{ fontFamily: QURAN_URDU_FONT }}
                              className="mt-0.5 text-right text-xs text-emerald-800 dark:text-emerald-300 line-clamp-2"
                            >
                              {hit.urduSnippet}
                            </p>
                          )}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}

              {activeDrawer === 'bookmarks' && (
                <div className="flex-1 overflow-y-auto p-3 space-y-3">
                  {/* Last Read Card */}
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-800 dark:bg-emerald-950/40">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-900 dark:text-emerald-200">
                        <History className="h-4 w-4" />
                        {isNe ? 'अन्तिम पढिएको स्थान' : 'Last Read Position'}
                      </span>
                      <span className="text-[11px] font-mono-num font-bold text-emerald-700 dark:text-emerald-300">
                        {progress.lastVerseKey}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        jumpToSurah(progress.lastSurahNumber, progress.lastAyahNumber)
                      }
                      className="mt-2 w-full rounded-lg bg-emerald-700 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                    >
                      {isNe
                        ? `सूरह ${toNepaliDigits(progress.lastSurahNumber)}, आयत ${toNepaliDigits(progress.lastAyahNumber)} बाट निरन्तर पढ्नुहोस्`
                        : `Continue from Surah ${progress.lastSurahNumber}, Ayah ${progress.lastAyahNumber}`}
                    </button>
                  </div>

                  {/* Saved Bookmarks */}
                  <div>
                    <h3 className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">
                      {isNe
                        ? `सेभ गरिएका बुकमार्कहरू (${toNepaliDigits(progress.bookmarks.length)})`
                        : `Saved Bookmarks (${progress.bookmarks.length})`}
                    </h3>
                    {progress.bookmarks.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500 dark:border-slate-800">
                        {isNe
                          ? 'कुनै पनि आयतको माथि बुकमार्क आइकन थिचेर सेभ गर्नुहोस्।'
                          : 'Tap the bookmark icon on any Ayah to save it here.'}
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {progress.bookmarks.map((bm) => (
                          <div
                            key={bm.verseKey}
                            className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-800"
                          >
                            <button
                              type="button"
                              onClick={() => jumpToSurah(bm.surahNumber, bm.ayahNumber)}
                              className="flex-1 text-left"
                            >
                              <p className="text-xs font-bold">{bm.surahNameNe}</p>
                              <p className="text-[11px] text-slate-500">
                                {bm.surahNameEn} · Ayah {bm.verseKey}
                              </p>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                toggleBookmark(
                                  bm.surahNumber,
                                  bm.ayahNumber,
                                  bm.verseKey,
                                  bm.surahNameNe,
                                  bm.surahNameEn
                                )
                              }
                              className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                              title={isNe ? 'हटाउनुहोस्' : 'Remove bookmark'}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </aside>
          </div>
        )}
      </div>

      {/* BOTTOM BOOK PAGE-BY-PAGE FOOTER BAR */}
      <footer
        className={`shrink-0 border-t px-2.5 py-2 sm:px-5 flex flex-wrap items-center justify-between gap-2 ${themeStyles.bottomBar}`}
      >
        <button
          type="button"
          onClick={() => navigateToPage(currentPageNum - 1)}
          disabled={currentPageNum <= 1}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 text-xs font-extrabold text-white hover:bg-emerald-800 disabled:opacity-35"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>{isNe ? 'अघिल्लो पेज' : 'Previous'}</span>
        </button>

        {/* Page Counter + Go To Page Input */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="text-xs font-extrabold font-mono-num">
            {isNe
              ? `पेज ${toNepaliDigits(currentPageNum)} / ${toNepaliDigits(totalPages)}`
              : `Page ${currentPageNum} / ${totalPages}`}
          </span>

          <form onSubmit={handleGoToPageSubmit} className="flex items-center gap-1">
            <input
              type="text"
              inputMode="numeric"
              value={goToPageInput}
              onChange={(e) => setGoToPageInput(e.target.value)}
              placeholder={isNe ? 'पेज नं...' : 'Go to...'}
              className="w-20 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 outline-none focus:border-emerald-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            <button
              type="submit"
              className="rounded-lg border border-emerald-600 px-2 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300"
            >
              {isNe ? 'जानुहोस्' : 'Go'}
            </button>
          </form>

          <span className={`hidden md:inline text-[11px] ${themeStyles.mutedText}`}>
            {isNe
              ? 'स्वाइप (← / →) वा Arrow Key प्रयोग गर्नुहोस्'
              : 'Swipe (← / →) or use Arrow Keys'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => navigateToPage(currentPageNum + 1)}
          disabled={currentPageNum >= totalPages}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 text-xs font-extrabold text-white hover:bg-emerald-800 disabled:opacity-35"
        >
          <span>{isNe ? 'अर्को पेज' : 'Next'}</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      </footer>
    </div>
  );
};
