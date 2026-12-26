import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  History,
  List,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import ammaParaRaw from '../data/ammaParaJuz30.json';
import {
  buildAmmaParaBookPages,
  findPageForSurahAyah,
  getCanonicalAmmaParaSurahs,
  STANDALONE_SURAH_AL_FATIHA,
} from '../lib/ammaParaBookPages';
import { toNepaliDigits } from '../lib/classroomLogic';
import type {
  AmmaParaBookmark,
  AmmaParaDataset,
  AmmaParaProgressState,
  AmmaParaSurah,
} from '../types';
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

const AMMA_PARA_STORAGE_KEY = 'my_smart_school_amma_para_progress_v1';
const AMMA_PARA_DATA = ammaParaRaw as AmmaParaDataset;

// Canonical 30th Para (Juz Amma): strictly 37 Surahs (78 An-Naba -> 114 An-Nas) across 42 printed pages
const CANONICAL_SURAHS = getCanonicalAmmaParaSurahs(AMMA_PARA_DATA);
const CANONICAL_BOOK_PAGES = buildAmmaParaBookPages(AMMA_PARA_DATA);

const ARABIC_FONT_STACK =
  "'Traditional Arabic', 'Noto Naskh Arabic', 'Amiri', 'Scheherazade New', 'Geeza Pro', 'Arabic Typesetting', serif";
const URDU_FONT_STACK =
  "'Noto Nastaliq Urdu', 'Noto Naskh Arabic', 'Jameel Noori Nastaleeq', serif";

const DEFAULT_PROGRESS: AmmaParaProgressState = {
  lastSurahNumber: 78, // Always starts on Page 1: Surah An-Naba (78:1)
  lastAyahNumber: 1,
  lastPageNumber: 1,
  fontSizePx: 28,
  showTranslation: true,
  translationMode: 'both',
  readingMode: 'book',
  bookmarks: [],
  updatedAt: Date.now(),
};

function loadAmmaParaProgress(): AmmaParaProgressState {
  try {
    const raw = localStorage.getItem(AMMA_PARA_STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<AmmaParaProgressState>;
    const validSurah =
      typeof parsed.lastSurahNumber === 'number' &&
      parsed.lastSurahNumber >= 78 &&
      parsed.lastSurahNumber <= 114
        ? parsed.lastSurahNumber
        : 78;
    const validAyah =
      typeof parsed.lastAyahNumber === 'number' && parsed.lastAyahNumber >= 1
        ? parsed.lastAyahNumber
        : 1;
    const validFont =
      typeof parsed.fontSizePx === 'number'
        ? Math.max(14, Math.min(48, Math.round(parsed.fontSizePx)))
        : 28;
    const readingMode: AmmaParaProgressState['readingMode'] =
      parsed.readingMode === 'ayah' ? 'ayah' : 'book';
    const validPage = findPageForSurahAyah(CANONICAL_BOOK_PAGES, validSurah, validAyah);

    return {
      lastSurahNumber: validSurah,
      lastAyahNumber: validAyah,
      lastPageNumber: validPage,
      fontSizePx: validFont,
      showTranslation: typeof parsed.showTranslation === 'boolean' ? parsed.showTranslation : true,
      translationMode:
        parsed.translationMode === 'ne' ||
        parsed.translationMode === 'ur' ||
        parsed.translationMode === 'en' ||
        parsed.translationMode === 'all'
          ? parsed.translationMode
          : 'both',
      readingMode,
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

function saveAmmaParaProgress(state: AmmaParaProgressState): void {
  try {
    localStorage.setItem(AMMA_PARA_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

function toArabicDigits(num: number): string {
  return String(num).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)] || d);
}

function applyScaleVars(el: HTMLElement, scale: number): number {
  // scale in [0.55, 1.0]: gently adjusts Arabic text, line-height, banner & translations
  // while keeping a comfortable, readable floor (never shrinks to tiny glyphs on mobile).
  const s = Math.max(0.55, Math.min(1.0, scale));
  const arPx = Math.max(21, Math.round((13.4 + 14.6 * s) * 10) / 10);
  const arLh = Math.max(1.62, Math.round((1.28 + 0.64 * s) * 100) / 100);
  const bisPx = Math.max(22, Math.round((14.4 + 13.6 * s) * 10) / 10);
  const bannerArPx = Math.max(19, Math.round((14.2 + 8.8 * s) * 10) / 10);
  const trPx = Math.max(13, Math.round((10.6 + 4.4 * s) * 10) / 10);
  const trLh = Math.max(1.38, Math.round((1.24 + 0.24 * s) * 100) / 100);
  const segGap = Math.max(6, Math.round(3 + 8 * s));
  const boxPadY = Math.max(6, Math.round(3 + 7 * s));

  el.style.setProperty('--mushaf-ar-px', `${arPx}px`);
  el.style.setProperty('--mushaf-ar-lh', String(arLh));
  el.style.setProperty('--mushaf-bis-px', `${bisPx}px`);
  el.style.setProperty('--mushaf-banner-ar-px', `${bannerArPx}px`);
  el.style.setProperty('--mushaf-tr-px', `${trPx}px`);
  el.style.setProperty('--mushaf-tr-lh', String(trLh));
  el.style.setProperty('--mushaf-seg-gap', `${segGap}px`);
  el.style.setProperty('--mushaf-pad-y', `${boxPadY}px`);
  return Math.round(arPx);
}

export const AmmaParaView: React.FC = () => {
  const [activeSection, setActiveSection] = useState<'amma-para' | 'surah-fatiha'>('amma-para');
  const [progress, setProgress] = useState<AmmaParaProgressState>(() => loadAmmaParaProgress());
  // Single-Display Auto-Fit is ON by default so every page fits cleanly with readable text
  const [autoFitEnabled, setAutoFitEnabled] = useState<boolean>(true);
  const [needsOverflowScroll, setNeedsOverflowScroll] = useState<boolean>(false);
  const [fittedFontPx, setFittedFontPx] = useState<number>(26);

  const surahs = CANONICAL_SURAHS;
  const bookPages = CANONICAL_BOOK_PAGES;

  // Map each Juz 30 Surah (78..114) -> its starting printed page number (1..42)
  const surahStartPageMap = useMemo(() => {
    const map = new Map<number, number>();
    for (const page of bookPages) {
      for (const seg of page.segments) {
        if (!map.has(seg.surah.number)) {
          map.set(seg.surah.number, page.pageNumber);
        }
      }
    }
    return map;
  }, [bookPages]);

  const [currentPageNum, setCurrentPageNum] = useState<number>(() =>
    findPageForSurahAyah(bookPages, progress.lastSurahNumber || 78, progress.lastAyahNumber || 1)
  );
  const [highlightedVerseKey, setHighlightedVerseKey] = useState<string | null>(
    `${progress.lastSurahNumber || 78}:${progress.lastAyahNumber || 1}`
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [sidebarTab, setSidebarTab] = useState<'pages' | 'surahs' | 'bookmarks'>('pages');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const ayahRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const mushafViewportRef = useRef<HTMLDivElement | null>(null);
  const mushafContentRef = useRef<HTMLDivElement | null>(null);
  const [viewportTick, setViewportTick] = useState(0);

  const safePageIndex = Math.max(0, Math.min(bookPages.length - 1, currentPageNum - 1));
  const activePage = bookPages[safePageIndex] || bookPages[0];

  const lastReadSurah = useMemo(
    () => surahs.find((s) => s.number === progress.lastSurahNumber) || surahs[0],
    [surahs, progress.lastSurahNumber]
  );

  const updateProgress = (updater: (prev: AmmaParaProgressState) => AmmaParaProgressState) => {
    setProgress((prev) => {
      const next = { ...updater(prev), updatedAt: Date.now() };
      saveAmmaParaProgress(next);
      return next;
    });
  };

  const goToPage = (pageNum: number) => {
    const clamped = Math.max(1, Math.min(bookPages.length, pageNum));
    const targetPage = bookPages[clamped - 1];
    const firstSeg = targetPage?.segments[0];
    setActiveSection('amma-para');
    setCurrentPageNum(clamped);
    setDrawerOpen(false);
    if (firstSeg) {
      setHighlightedVerseKey(`${firstSeg.surah.number}:${firstSeg.startAyah}`);
      updateProgress((prev) => ({
        ...prev,
        lastSurahNumber: firstSeg.surah.number,
        lastAyahNumber: firstSeg.startAyah,
        lastPageNumber: clamped,
      }));
    }
  };

  const openSurahAndAyah = (surahNumber: number, ayahNumber = 1) => {
    if (surahNumber === 1) {
      setActiveSection('surah-fatiha');
      setDrawerOpen(false);
      return;
    }
    const targetPage = findPageForSurahAyah(bookPages, surahNumber, ayahNumber);
    const verseKey = `${surahNumber}:${ayahNumber}`;
    setActiveSection('amma-para');
    setCurrentPageNum(targetPage);
    setHighlightedVerseKey(verseKey);
    setDrawerOpen(false);
    updateProgress((prev) => ({
      ...prev,
      lastSurahNumber: surahNumber,
      lastAyahNumber: ayahNumber,
      lastPageNumber: targetPage,
    }));

    window.setTimeout(() => {
      const el = ayahRefs.current[verseKey];
      if (el && ayahNumber > 1) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 60);
  };

  const markLastRead = (surahNumber: number, ayahNumber: number) => {
    setHighlightedVerseKey(`${surahNumber}:${ayahNumber}`);
    if (surahNumber >= 78 && surahNumber <= 114) {
      updateProgress((prev) => ({
        ...prev,
        lastSurahNumber: surahNumber,
        lastAyahNumber: ayahNumber,
        lastPageNumber: activePage.pageNumber,
      }));
    }
  };

  const isBookmarked = (surahNumber: number, ayahNumber: number): boolean =>
    progress.bookmarks.some((b) => b.surahNumber === surahNumber && b.ayahNumber === ayahNumber);

  const toggleBookmark = (surah: AmmaParaSurah, ayahNumber: number, arabicText: string) => {
    const id = `${surah.number}:${ayahNumber}`;
    updateProgress((prev) => {
      const exists = prev.bookmarks.some((b) => b.id === id);
      if (exists) {
        return {
          ...prev,
          bookmarks: prev.bookmarks.filter((b) => b.id !== id),
        };
      }
      const nextBookmark: AmmaParaBookmark = {
        id,
        surahNumber: surah.number,
        ayahNumber,
        surahNameNe: surah.nepaliName,
        arabicSnippet: arabicText.slice(0, 72),
        createdAt: Date.now(),
      };
      return {
        ...prev,
        bookmarks: [nextBookmark, ...prev.bookmarks],
      };
    });
  };

  // Keyboard arrow navigation for turning the 42 pages of Amma Para quickly
  useEffect(() => {
    if (activeSection !== 'amma-para') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'Escape' && drawerOpen) {
        setDrawerOpen(false);
        return;
      }
      if (e.key === 'ArrowRight' && activePage.pageNumber < bookPages.length) {
        goToPage(activePage.pageNumber + 1);
      } else if (e.key === 'ArrowLeft' && activePage.pageNumber > 1) {
        goToPage(activePage.pageNumber - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeSection, activePage.pageNumber, bookPages.length, drawerOpen]);

  useEffect(() => {
    ayahRefs.current = {};
  }, [activePage.pageNumber]);

  // Observe Mushaf viewport resize so Auto-Fit recalculates immediately on window/calculator resize
  useEffect(() => {
    const el = mushafViewportRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      setViewportTick((t) => t + 1);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [activeSection, progress.readingMode]);

  const isBookMode = progress.readingMode !== 'ayah';
  const activeTranslationMode = progress.translationMode || 'both';
  const showNepaliTr =
    activeTranslationMode === 'both' ||
    activeTranslationMode === 'ne' ||
    activeTranslationMode === 'all';
  const showUrduTr =
    activeTranslationMode === 'both' ||
    activeTranslationMode === 'ur' ||
    activeTranslationMode === 'all';
  const showEnglishTr =
    activeTranslationMode === 'en' || activeTranslationMode === 'all';

  const [audioState, setAudioState] = useState<QuranPlaybackState>(() => getQuranPlaybackState());
  const [enTranslationsBySurah, setEnTranslationsBySurah] = useState<
    Record<number, Record<number, string>>
  >({});

  useEffect(() => {
    return subscribeQuranPlaybackState(setAudioState);
  }, []);

  const audioTargetSurah =
    activeSection === 'surah-fatiha'
      ? STANDALONE_SURAH_AL_FATIHA
      : activePage.segments[0]?.surah || CANONICAL_SURAHS[0];
  const audioTargetAyah =
    activeSection === 'surah-fatiha'
      ? 1
      : activePage.segments[0]?.startAyah || 1;

  const ammaPageVerseKeys = useMemo(() => {
    if (activeSection === 'surah-fatiha') {
      return STANDALONE_SURAH_AL_FATIHA.ayahs.map((a) => `1:${a.number}`);
    }
    const keys: string[] = [];
    for (const seg of activePage.segments) {
      for (const a of seg.ayahs) {
        keys.push(`${seg.surah.number}:${a.number}`);
      }
    }
    return keys;
  }, [activeSection, activePage]);

  useEffect(() => {
    if (!audioTargetSurah) return;
    syncQuranAudioContext({
      surahNumber: audioTargetSurah.number,
      ayahNumber: audioTargetAyah,
      surahAyahCount: audioTargetSurah.ayahCount,
      surahLabel: audioTargetSurah.nepaliName,
      pageVerseKeys: ammaPageVerseKeys,
    });
  }, [audioTargetSurah, audioTargetAyah, ammaPageVerseKeys]);

  useEffect(() => {
    setQuranAyahAdvanceListener((sNum, aNum) => {
      setHighlightedVerseKey(`${sNum}:${aNum}`);
      if (sNum >= 78 && sNum <= 114) {
        const pg = findPageForSurahAyah(bookPages, sNum, aNum);
        if (pg !== activePage.pageNumber) {
          goToPage(pg);
        }
      }
    });
    return () => setQuranAyahAdvanceListener(null);
  }, [bookPages, activePage.pageNumber]);

  const enTranslationsRef = useRef<Record<number, Record<number, string>>>(enTranslationsBySurah);
  useEffect(() => {
    enTranslationsRef.current = enTranslationsBySurah;
  }, [enTranslationsBySurah]);

  // Register translation resolver for Surah Al-Fatihah (1) & Juz Amma (78-114)
  useEffect(() => {
    setQuranTranslationResolver((sNum, aNum) => {
      const surah =
        sNum === 1
          ? STANDALONE_SURAH_AL_FATIHA
          : CANONICAL_SURAHS.find((s) => s.number === sNum) || null;
      if (!surah) return null;
      const ayah = surah.ayahs.find((it) => it.number === aNum);
      if (!ayah) return null;
      return {
        ne: ayah.nepali,
        ur: ayah.urdu,
        en: enTranslationsRef.current[sNum]?.[aNum],
      };
    });
    return () => {
      if (!getQuranPlaybackState().backgroundPlay) {
        pauseQuranAudio();
      }
    };
  }, []);

  useEffect(() => {
    if (!showEnglishTr) return;
    const surahNums =
      activeSection === 'surah-fatiha'
        ? [1]
        : Array.from(new Set(activePage.segments.map((s) => s.surah.number)));
    for (const sNum of surahNums) {
      if (enTranslationsBySurah[sNum]) continue;
      void loadSurahEnglishTranslation(sNum).then((map) => {
        setEnTranslationsBySurah((prev) => ({ ...prev, [sNum]: map }));
      });
    }
  }, [showEnglishTr, activeSection, activePage, enTranslationsBySurah]);
  const totalAyahsOnActivePage = useMemo(
    () =>
      activeSection === 'surah-fatiha'
        ? STANDALONE_SURAH_AL_FATIHA.ayahs.length
        : activePage.segments.reduce((sum, seg) => sum + seg.ayahs.length, 0),
    [activeSection, activePage]
  );
  const compactTranslationCols = Boolean(
    autoFitEnabled && progress.showTranslation && totalAyahsOnActivePage >= 5
  );

  // Single-Display Auto-Fit Engine: dynamically scales font size & spacing via binary search
  // so the ENTIRE current Mushaf page fits inside ONE viewport without clipping or vertical scroll!
  useLayoutEffect(() => {
    const viewport = mushafViewportRef.current;
    const content = mushafContentRef.current;
    if (!viewport || !content) return;

    if (!autoFitEnabled) {
      content.style.setProperty('--mushaf-ar-px', `${progress.fontSizePx}px`);
      content.style.setProperty('--mushaf-ar-lh', '2.05');
      content.style.setProperty('--mushaf-bis-px', `${Math.min(36, progress.fontSizePx + 1)}px`);
      content.style.setProperty('--mushaf-banner-ar-px', '23px');
      content.style.setProperty('--mushaf-tr-px', '15px');
      content.style.setProperty('--mushaf-tr-lh', '1.5');
      content.style.setProperty('--mushaf-seg-gap', '12px');
      content.style.setProperty('--mushaf-pad-y', '10px');
      setNeedsOverflowScroll(true);
      return;
    }

    const availH = viewport.clientHeight;
    if (availH < 120) return;

    const minReadableScale = viewport.clientWidth < 640 ? 0.62 : 0.55;
    // First test full-size scale (1.0)
    let bestScale = minReadableScale;
    applyScaleVars(content, 1.0);
    if (content.scrollHeight <= availH - 2) {
      bestScale = 1.0;
    } else {
      // Binary search down only to minReadableScale so text never becomes tiny/unreadable
      let low = minReadableScale;
      let high = 1.0;
      for (let i = 0; i < 12; i++) {
        const mid = (low + high) / 2;
        applyScaleVars(content, mid);
        if (content.scrollHeight <= availH - 2) {
          bestScale = mid;
          low = mid;
        } else {
          high = mid;
        }
      }
    }

    const computedArPx = applyScaleVars(content, bestScale);
    const stillTaller = content.scrollHeight > availH + 4;
    setNeedsOverflowScroll(stillTaller);
    setFittedFontPx((prev) => (prev === computedArPx ? prev : computedArPx));
  }, [
    autoFitEnabled,
    activeSection,
    activePage.pageNumber,
    progress.showTranslation,
    activeTranslationMode,
    progress.fontSizePx,
    isBookMode,
    viewportTick,
    compactTranslationCols,
  ]);

  // 100% offline search across all 42 pages, 37 Surahs (78–114), and 564 Ayahs
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredPages = useMemo(() => {
    if (!normalizedQuery) return bookPages;
    return bookPages.filter((pg) => {
      if (
        String(pg.pageNumber) === normalizedQuery ||
        toNepaliDigits(pg.pageNumber) === normalizedQuery ||
        pg.titleNe.toLowerCase().includes(normalizedQuery) ||
        pg.titleAr.includes(searchQuery.trim())
      ) {
        return true;
      }
      return pg.segments.some(
        (seg) =>
          String(seg.surah.number).includes(normalizedQuery) ||
          toNepaliDigits(seg.surah.number).includes(normalizedQuery) ||
          seg.surah.englishName.toLowerCase().includes(normalizedQuery) ||
          seg.surah.nepaliName.toLowerCase().includes(normalizedQuery) ||
          seg.surah.arabicName.includes(searchQuery.trim())
      );
    });
  }, [bookPages, normalizedQuery, searchQuery]);

  const filteredSurahs = useMemo(() => {
    if (!normalizedQuery) return surahs;
    return surahs.filter((s) => {
      const numStr = String(s.number);
      const neNum = toNepaliDigits(s.number);
      if (
        numStr.includes(normalizedQuery) ||
        neNum.includes(normalizedQuery) ||
        s.nepaliName.toLowerCase().includes(normalizedQuery) ||
        s.englishName.toLowerCase().includes(normalizedQuery) ||
        s.englishMeaning.toLowerCase().includes(normalizedQuery) ||
        s.arabicName.includes(searchQuery.trim()) ||
        s.arabicShortName.includes(searchQuery.trim())
      ) {
        return true;
      }
      return s.ayahs.some(
        (a) =>
          a.nepali.toLowerCase().includes(normalizedQuery) ||
          (a.urdu && a.urdu.includes(searchQuery.trim())) ||
          a.arabic.includes(searchQuery.trim())
      );
    });
  }, [surahs, normalizedQuery, searchQuery]);

  const ayahSearchHits = useMemo(() => {
    if (normalizedQuery.length < 2) return [];
    const hits: Array<{ surah: AmmaParaSurah; ayahNumber: number; arabic: string; nepali: string; urdu?: string }> = [];
    for (const s of surahs) {
      for (const a of s.ayahs) {
        if (
          a.nepali.toLowerCase().includes(normalizedQuery) ||
          (a.urdu && a.urdu.includes(searchQuery.trim())) ||
          a.arabic.includes(searchQuery.trim())
        ) {
          hits.push({
            surah: s,
            ayahNumber: a.number,
            arabic: a.arabic,
            nepali: a.nepali,
            urdu: a.urdu,
          });
          if (hits.length >= 20) return hits;
        }
      }
    }
    return hits;
  }, [surahs, normalizedQuery, searchQuery]);

  const prevPage = activePage.pageNumber > 1 ? bookPages[activePage.pageNumber - 2] : null;
  const nextPage = activePage.pageNumber < bookPages.length ? bookPages[activePage.pageNumber] : null;

  const handleManualFontChange = (delta: number) => {
    setAutoFitEnabled(false);
    updateProgress((p) => ({
      ...p,
      fontSizePx: Math.max(14, Math.min(48, (autoFitEnabled ? fittedFontPx : p.fontSizePx) + delta)),
    }));
  };

  return (
    <div className="relative flex h-[calc(100vh-104px)] min-h-[520px] flex-col gap-2 overflow-hidden">
      {/* ULTRA-COMPACT TOP HEADER & CONTROLS BAR (Fits in 1 row so Mushaf gets maximum height!) */}
      <header className="shrink-0 rounded-2xl border border-emerald-700/30 bg-gradient-to-r from-emerald-900 via-teal-800 to-emerald-900 px-3 py-2 text-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Left: Title + Section Switcher + Index Drawer Button */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-white/25"
              title="४२ पृष्ठ, ३७ सूरह र बुकमार्क सूची खोल्नुहोस्"
            >
              <List className="h-3.5 w-3.5" />
              <span>सूची (४२ पृष्ठ)</span>
            </button>

            <div className="inline-flex items-center rounded-lg bg-black/20 p-0.5">
              <button
                type="button"
                onClick={() => setActiveSection('amma-para')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-bold transition ${
                  activeSection === 'amma-para'
                    ? 'bg-white text-emerald-900 shadow-xs'
                    : 'text-emerald-100 hover:text-white'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>अम्मा पारा</span>
                <span
                  dir="rtl"
                  lang="ar"
                  style={{ fontFamily: ARABIC_FONT_STACK }}
                  className="hidden sm:inline text-sm font-normal"
                >
                  عمّ پارہ
                </span>
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('surah-fatiha')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-bold transition ${
                  activeSection === 'surah-fatiha'
                    ? 'bg-amber-300 text-slate-950 shadow-xs'
                    : 'text-amber-100 hover:text-white'
                }`}
              >
                <Sparkles className="h-3 w-3" />
                <span>अल-फातिहा</span>
              </button>
            </div>

            {activeSection === 'amma-para' && (
              <button
                type="button"
                onClick={() => openSurahAndAyah(lastReadSurah.number, progress.lastAyahNumber)}
                title={`अन्तिम पढेको: ${lastReadSurah.nepaliName} आयत ${toNepaliDigits(progress.lastAyahNumber)}`}
                className="hidden xl:inline-flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1 text-[11px] font-semibold text-amber-200 hover:bg-white/20"
              >
                <History className="h-3.5 w-3.5" />
                <span>
                  पृ.{toNepaliDigits(findPageForSurahAyah(bookPages, lastReadSurah.number, progress.lastAyahNumber))} ·{' '}
                  {lastReadSurah.nepaliName}
                </span>
              </button>
            )}
          </div>

          {/* Center/Right: Auto-Fit Toggle, Font Size, Book/Ayah Mode, Nepali Translation, Prev/Next Page */}
          <div className="flex flex-wrap items-center gap-1.5">
            {/* Single-Display Auto-Fit Toggle */}
            <button
              type="button"
              onClick={() => setAutoFitEnabled((v) => !v)}
              title="एक डिस्प्लेमा अटो-फिट अन/अफ गर्नुहोस्"
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                autoFitEnabled
                  ? 'bg-amber-300 text-slate-950 shadow-xs'
                  : 'bg-white/15 text-emerald-100 hover:bg-white/25'
              }`}
            >
              {autoFitEnabled ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              <span>एक डिस्प्ले</span>
            </button>

            {/* Font Size Control */}
            <div className="inline-flex items-center rounded-lg bg-white/15 p-0.5">
              <button
                type="button"
                aria-label="Decrease Arabic font size"
                onClick={() => handleManualFontChange(-2)}
                className="rounded-md px-1.5 py-1 text-white hover:bg-white/20"
              >
                <Minus className="h-3 w-3" />
              </button>
              <span className="px-1.5 text-[11px] font-bold tabular-nums text-emerald-50">
                {autoFitEnabled ? `Auto ${toNepaliDigits(fittedFontPx)}` : `${toNepaliDigits(progress.fontSizePx)}px`}
              </span>
              <button
                type="button"
                aria-label="Increase Arabic font size"
                onClick={() => handleManualFontChange(2)}
                className="rounded-md px-1.5 py-1 text-white hover:bg-white/20"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>

            {/* Book Page vs Ayah Mode */}
            {activeSection === 'amma-para' && (
              <div className="inline-flex items-center rounded-lg bg-black/20 p-0.5">
                <button
                  type="button"
                  onClick={() => updateProgress((p) => ({ ...p, readingMode: 'book' }))}
                  className={`rounded-md px-2 py-1 text-[11px] font-bold ${
                    isBookMode ? 'bg-white text-emerald-900' : 'text-emerald-100 hover:text-white'
                  }`}
                >
                  पृष्ठ
                </button>
                <button
                  type="button"
                  onClick={() => updateProgress((p) => ({ ...p, readingMode: 'ayah' }))}
                  className={`rounded-md px-2 py-1 text-[11px] font-bold ${
                    !isBookMode ? 'bg-white text-emerald-900' : 'text-emerald-100 hover:text-white'
                  }`}
                >
                  आयत
                </button>
              </div>
            )}

            {/* Nepali + Urdu Translation Toggle & Language Selector */}
            <div className="inline-flex items-center rounded-lg bg-black/20 p-0.5">
              <button
                type="button"
                onClick={() => updateProgress((p) => ({ ...p, showTranslation: !p.showTranslation }))}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold transition ${
                  progress.showTranslation
                    ? 'bg-emerald-500/40 text-white'
                    : 'text-emerald-100 hover:text-white'
                }`}
                title="अनुवाद चालु / बन्द"
              >
                {progress.showTranslation ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                <span>{progress.showTranslation ? 'On' : 'Off'}</span>
              </button>
              {progress.showTranslation && (
                <>
                  {(
                    [
                      { id: 'both' as const, label: 'ने+اردو' },
                      { id: 'ne' as const, label: 'नेपाली' },
                      { id: 'en' as const, label: 'EN' },
                      { id: 'ur' as const, label: 'اردو' },
                      { id: 'all' as const, label: 'All' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateProgress((p) => ({ ...p, translationMode: opt.id }))}
                      className={`rounded-md px-1.5 py-1 text-[11px] font-bold transition ${
                        activeTranslationMode === opt.id
                          ? 'bg-white text-emerald-900 shadow-2xs'
                          : 'text-emerald-100 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </>
              )}
            </div>

            {/* Prev / Next Page */}
            {activeSection === 'amma-para' && (
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  disabled={!prevPage}
                  onClick={() => prevPage && goToPage(prevPage.pageNumber)}
                  className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-white/25 disabled:opacity-35"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">अघिल्लो</span>
                </button>
                <span className="rounded-lg bg-black/25 px-2 py-1 text-xs font-bold tabular-nums text-amber-200">
                  {toNepaliDigits(activePage.pageNumber)}/{toNepaliDigits(bookPages.length)}
                </span>
                <button
                  type="button"
                  disabled={!nextPage}
                  onClick={() => nextPage && goToPage(nextPage.pageNumber)}
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-xs font-bold text-emerald-900 hover:bg-emerald-50 disabled:opacity-35"
                >
                  <span className="hidden sm:inline">अर्को</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* 100% ONLINE-ONLY QURAN STREAMING AUDIO PLAYER (No Downloads / No Offline Audio) */}
      {audioTargetSurah && (
        <div className="shrink-0 overflow-hidden rounded-xl border border-emerald-700/40 shadow-2xs">
          <QuranOnlineAudioBar
            surahNumber={audioTargetSurah.number}
            ayahNumber={audioTargetAyah}
            surahAyahCount={audioTargetSurah.ayahCount}
            surahLabel={audioTargetSurah.nepaliName}
            pageVerseKeys={ammaPageVerseKeys}
            uiLang="ne"
            onNavigateAyah={(sNum, aNum) => {
              setHighlightedVerseKey(`${sNum}:${aNum}`);
              if (sNum === 1) {
                setActiveSection('surah-fatiha');
              } else if (sNum >= 78 && sNum <= 114) {
                setActiveSection('amma-para');
                goToPage(findPageForSurahAyah(bookPages, sNum, aNum));
              }
            }}
            compact
          />
        </div>
      )}

      {/* SLIDE-OVER DRAWER FOR 42 PAGES / 37 SURAHS / BOOKMARKS / SEARCH */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-full max-w-sm flex-col border-r border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 px-3.5 py-3 dark:border-slate-800">
              <div>
                <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  अम्मा पारा सूची (७८–११४)
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {toNepaliDigits(AMMA_PARA_DATA.surahCount)} सूरह · {toNepaliDigits(AMMA_PARA_DATA.totalAyahCount)} आयत ·{' '}
                  {toNepaliDigits(bookPages.length)} पृष्ठ (100% Offline)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="border-b border-slate-200 p-3 space-y-2.5 dark:border-slate-800">
              {/* Offline Search Box */}
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="पृष्ठ (१–४२), सूरह (७८–११४) वा आयत खोज्नुहोस्..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* 3 Tabs */}
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setSidebarTab('pages')}
                  className={`rounded-lg py-1.5 text-xs font-bold transition ${
                    sidebarTab === 'pages'
                      ? 'bg-white text-emerald-800 shadow-xs dark:bg-slate-900 dark:text-emerald-300'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                  }`}
                >
                  पृष्ठ ({toNepaliDigits(filteredPages.length)})
                </button>
                <button
                  type="button"
                  onClick={() => setSidebarTab('surahs')}
                  className={`rounded-lg py-1.5 text-xs font-bold transition ${
                    sidebarTab === 'surahs'
                      ? 'bg-white text-emerald-800 shadow-xs dark:bg-slate-900 dark:text-emerald-300'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                  }`}
                >
                  सूरह ({toNepaliDigits(filteredSurahs.length)})
                </button>
                <button
                  type="button"
                  onClick={() => setSidebarTab('bookmarks')}
                  className={`rounded-lg py-1.5 text-xs font-bold transition ${
                    sidebarTab === 'bookmarks'
                      ? 'bg-white text-emerald-800 shadow-xs dark:bg-slate-900 dark:text-emerald-300'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                  }`}
                >
                  बुकमार्क ({toNepaliDigits(progress.bookmarks.length)})
                </button>
              </div>
            </div>

            {/* Search Ayah Matches */}
            {sidebarTab !== 'bookmarks' && ayahSearchHits.length > 0 && (
              <div className="border-b border-emerald-100 bg-emerald-50/50 p-2.5 space-y-1.5 max-h-40 overflow-y-auto dark:border-emerald-900/40 dark:bg-emerald-950/20">
                <p className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                  भेटिएका आयतहरू ({toNepaliDigits(ayahSearchHits.length)})
                </p>
                {ayahSearchHits.map((hit) => (
                  <button
                    key={`${hit.surah.number}:${hit.ayahNumber}`}
                    type="button"
                    onClick={() => openSurahAndAyah(hit.surah.number, hit.ayahNumber)}
                    className="block w-full rounded-lg border border-emerald-200/70 bg-white px-2.5 py-1.5 text-left hover:border-emerald-500 dark:border-emerald-900/50 dark:bg-slate-900"
                  >
                    <p className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                      {toNepaliDigits(hit.surah.number)}. {hit.surah.nepaliName} · आयत{' '}
                      {toNepaliDigits(hit.ayahNumber)}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 line-clamp-1">
                      {hit.nepali}
                    </p>
                  </button>
                ))}
              </div>
            )}

            <div className="flex-1 overflow-y-auto">
              {sidebarTab === 'pages' ? (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredPages.map((pg) => {
                    const isSelected = pg.pageNumber === activePage.pageNumber;
                    return (
                      <button
                        key={pg.pageNumber}
                        type="button"
                        onClick={() => goToPage(pg.pageNumber)}
                        className={`flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left transition-colors ${
                          isSelected
                            ? 'bg-emerald-50/90 border-l-4 border-emerald-700 dark:bg-emerald-950/50 dark:border-emerald-500'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold ${
                              isSelected
                                ? 'bg-emerald-700 text-white'
                                : 'bg-amber-50 text-amber-900 border border-amber-200/80 dark:bg-slate-800 dark:border-slate-700 dark:text-amber-300'
                            }`}
                          >
                            {toNepaliDigits(pg.pageNumber)}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {pg.titleNe}
                            </p>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                              {pg.subtitleNe}
                            </p>
                          </div>
                        </div>
                        <span
                          dir="rtl"
                          lang="ar"
                          style={{ fontFamily: ARABIC_FONT_STACK }}
                          className="shrink-0 max-w-[100px] truncate text-sm font-bold text-emerald-800 dark:text-emerald-300"
                        >
                          {pg.titleAr}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : sidebarTab === 'surahs' ? (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredSurahs.map((surah) => {
                    const isOnCurrentPage = activePage.segments.some(
                      (seg) => seg.surah.number === surah.number
                    );
                    const startPage = surahStartPageMap.get(surah.number) || 1;
                    return (
                      <button
                        key={surah.number}
                        type="button"
                        onClick={() => openSurahAndAyah(surah.number, 1)}
                        className={`flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left transition-colors ${
                          isOnCurrentPage
                            ? 'bg-emerald-50/90 border-l-4 border-emerald-700 dark:bg-emerald-950/50 dark:border-emerald-500'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                              isOnCurrentPage
                                ? 'bg-emerald-700 text-white'
                                : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            {toNepaliDigits(surah.number)}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {surah.nepaliName}
                            </p>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                              पृष्ठ {toNepaliDigits(startPage)} · {surah.revelationPlace} ·{' '}
                              {toNepaliDigits(surah.ayahCount)} आयत
                            </p>
                          </div>
                        </div>
                        <span
                          dir="rtl"
                          lang="ar"
                          style={{ fontFamily: ARABIC_FONT_STACK }}
                          className="shrink-0 text-base font-bold text-emerald-800 dark:text-emerald-300"
                        >
                          {surah.arabicShortName}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="p-3 space-y-2">
                  {progress.bookmarks.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-300 p-5 text-center text-xs text-slate-500 dark:border-slate-700">
                      अझै कुनै आयत बुकमार्क गरिएको छैन। "आयत" मोडमा गएर कुनै पनि आयत बुकमार्क गर्नुहोस्।
                    </div>
                  ) : (
                    progress.bookmarks.map((bm) => (
                      <div
                        key={bm.id}
                        className="rounded-xl border border-slate-200 p-2.5 hover:border-emerald-400 dark:border-slate-800"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => openSurahAndAyah(bm.surahNumber, bm.ayahNumber)}
                            className="text-left min-w-0 flex-1"
                          >
                            <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                              पृ. {toNepaliDigits(findPageForSurahAyah(bookPages, bm.surahNumber, bm.ayahNumber))} ·{' '}
                              {toNepaliDigits(bm.surahNumber)}. {bm.surahNameNe} · आयत{' '}
                              {toNepaliDigits(bm.ayahNumber)}
                            </p>
                            <p
                              dir="rtl"
                              lang="ar"
                              style={{ fontFamily: ARABIC_FONT_STACK }}
                              className="mt-1 text-base text-slate-800 dark:text-slate-200 truncate"
                            >
                              {bm.arabicSnippet}
                            </p>
                          </button>
                          <button
                            type="button"
                            aria-label="Remove bookmark"
                            onClick={() =>
                              updateProgress((prev) => ({
                                ...prev,
                                bookmarks: prev.bookmarks.filter((item) => item.id !== bm.id),
                              }))
                            }
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* MAIN SINGLE-DISPLAY MUSHAF VIEWPORT */}
      {activeSection === 'surah-fatiha' ? (
        <section className="flex flex-1 min-h-0 flex-col rounded-2xl border-2 border-emerald-700/70 bg-[#FFFDF5] p-1.5 shadow-sm dark:border-emerald-800 dark:bg-slate-900">
          <div
            ref={mushafViewportRef}
            className={`flex-1 min-h-0 rounded-xl border border-amber-400/70 bg-[#FFFDF7] px-3.5 py-2 sm:px-6 dark:border-emerald-900/70 dark:bg-slate-950/60 ${
              autoFitEnabled && !needsOverflowScroll ? 'overflow-hidden' : 'overflow-y-auto'
            }`}
          >
            <div
              ref={mushafContentRef}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--mushaf-seg-gap, 10px)',
                paddingTop: 'var(--mushaf-pad-y, 6px)',
                paddingBottom: 'var(--mushaf-pad-y, 6px)',
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-700/50 bg-gradient-to-r from-emerald-800 via-teal-800 to-emerald-800 px-3 py-1.5 text-white">
                <span className="text-[11px] font-semibold text-emerald-100">
                  {STANDALONE_SURAH_AL_FATIHA.revelationPlace} · {toNepaliDigits(STANDALONE_SURAH_AL_FATIHA.ayahCount)} आयत
                </span>
                <span className="font-display text-xs sm:text-sm font-bold text-amber-200">
                  {STANDALONE_SURAH_AL_FATIHA.nepaliName} (अलग खण्ड · सूरह १)
                </span>
                <span
                  dir="rtl"
                  lang="ar"
                  style={{
                    fontFamily: ARABIC_FONT_STACK,
                    fontSize: 'var(--mushaf-banner-ar-px, 20px)',
                    lineHeight: 1.25,
                  }}
                  className="font-bold text-white"
                >
                  {STANDALONE_SURAH_AL_FATIHA.arabicName}
                </span>
              </div>

              <div
                dir="rtl"
                lang="ar"
                style={{
                  fontFamily: ARABIC_FONT_STACK,
                  fontSize: 'var(--mushaf-ar-px, 28px)',
                  lineHeight: 'var(--mushaf-ar-lh, 1.95)',
                }}
                className="text-right text-slate-900 dark:text-slate-50 select-text"
              >
                {STANDALONE_SURAH_AL_FATIHA.ayahs.map((ayah) => (
                  <span key={ayah.verseKey} className="px-0.5">
                    {ayah.arabic}{' '}
                    <span className="mx-0.5 inline-flex items-center justify-center rounded-full border border-emerald-600/50 bg-emerald-50 px-1.5 py-0 text-[0.55em] font-bold text-emerald-800 align-middle dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                      ۝{toArabicDigits(ayah.number)}
                    </span>{' '}
                  </span>
                ))}
              </div>

              {progress.showTranslation && (
                <div className="rounded-xl border border-amber-200/70 bg-amber-50/50 px-3 py-2 dark:border-slate-800 dark:bg-slate-900/80">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300 mb-1">
                    {activeTranslationMode === 'ur'
                      ? 'اردو ترجمہ (سورة الفاتحة)'
                      : activeTranslationMode === 'ne'
                        ? `नेपाली अनुवाद (${STANDALONE_SURAH_AL_FATIHA.nepaliName})`
                        : `नेपाली र اردو अनुवाद (${STANDALONE_SURAH_AL_FATIHA.nepaliName})`}
                  </p>
                  <div
                    className={
                      compactTranslationCols && activeTranslationMode !== 'both'
                        ? 'grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-0.5'
                        : 'space-y-1'
                    }
                    style={{
                      fontSize: 'var(--mushaf-tr-px, 12px)',
                      lineHeight: 'var(--mushaf-tr-lh, 1.38)',
                    }}
                  >
                    {STANDALONE_SURAH_AL_FATIHA.ayahs.map((ayah) => (
                      <div key={`fatiha-tr-${ayah.verseKey}`} className="space-y-0.5">
                        {showNepaliTr && (
                          <p className="text-slate-700 dark:text-slate-300">
                            <span className="mr-1 font-bold text-emerald-700 dark:text-emerald-400">
                              {toNepaliDigits(ayah.number)}.
                            </span>
                            {ayah.nepali}
                          </p>
                        )}
                        {showUrduTr && ayah.urdu && (
                          <p
                            dir="rtl"
                            lang="ur"
                            style={{ fontFamily: URDU_FONT_STACK, lineHeight: 1.75 }}
                            className="text-right text-emerald-950 dark:text-emerald-200"
                          >
                            <span className="ml-1 font-bold text-emerald-700 dark:text-emerald-400">
                              {toArabicDigits(ayah.number)}.
                            </span>
                            {ayah.urdu}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      ) : isBookMode ? (
        /* AUTHENTIC 42-PAGE PRINTED MUSHAF — SINGLE-DISPLAY AUTO-FIT FRAME */
        <section className="flex flex-1 min-h-0 flex-col rounded-2xl border-2 border-emerald-700/70 bg-[#FFFDF5] p-1.5 shadow-sm dark:border-emerald-800 dark:bg-slate-900">
          <div
            ref={mushafViewportRef}
            className={`flex-1 min-h-0 rounded-xl border border-amber-400/70 bg-[#FFFDF7] px-3 py-2 sm:px-6 dark:border-emerald-900/70 dark:bg-slate-950/60 ${
              autoFitEnabled && !needsOverflowScroll ? 'overflow-hidden' : 'overflow-y-auto'
            }`}
          >
            <div
              ref={mushafContentRef}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--mushaf-seg-gap, 10px)',
                paddingTop: 'var(--mushaf-pad-y, 4px)',
                paddingBottom: 'var(--mushaf-pad-y, 4px)',
              }}
            >
              {/* Compact Running Page Header */}
              <div className="flex items-center justify-between gap-2 border-b border-emerald-700/30 pb-1 dark:border-emerald-800/60">
                <span className="rounded-md bg-emerald-100/90 px-2 py-0.5 text-[11px] font-bold text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
                  पृष्ठ {toNepaliDigits(activePage.pageNumber)} / {toNepaliDigits(bookPages.length)}
                </span>
                <span className="truncate text-center font-display text-xs font-bold text-slate-800 dark:text-slate-100">
                  {activePage.titleNe}
                </span>
                <span
                  dir="rtl"
                  lang="ar"
                  style={{ fontFamily: ARABIC_FONT_STACK }}
                  className="shrink-0 rounded-md bg-amber-100/80 px-2 py-0 text-xs font-bold text-amber-950 dark:bg-amber-950/50 dark:text-amber-200"
                >
                  صفحة {toArabicDigits(activePage.pageNumber)}
                </span>
              </div>

              {/* Surahs / Segments on This Page */}
              {activePage.segments.map((seg) => (
                <div
                  key={`${seg.surah.number}_${seg.startAyah}`}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 'calc(var(--mushaf-seg-gap, 8px) * 0.65)',
                  }}
                >
                  {seg.isSurahStart ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-700/60 bg-gradient-to-r from-emerald-800 via-teal-800 to-emerald-800 px-3 py-1 text-white dark:border-emerald-700">
                      <span className="text-[10px] font-semibold text-emerald-100">
                        सूरह {toNepaliDigits(seg.surah.number)} · {seg.surah.revelationPlace} ·{' '}
                        {toNepaliDigits(seg.surah.ayahCount)} आयत
                      </span>
                      <span className="font-display text-xs sm:text-sm font-bold text-amber-200">
                        {seg.surah.nepaliName}
                      </span>
                      <span
                        dir="rtl"
                        lang="ar"
                        style={{
                          fontFamily: ARABIC_FONT_STACK,
                          fontSize: 'var(--mushaf-banner-ar-px, 18px)',
                          lineHeight: 1.2,
                        }}
                        className="font-bold text-white"
                      >
                        {seg.surah.arabicName}
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between rounded-lg border border-emerald-200/80 bg-emerald-50/70 px-2.5 py-0.5 text-[11px] font-bold text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
                      <span>
                        {toNepaliDigits(seg.surah.number)}. {seg.surah.nepaliName} (जारी · आयत{' '}
                        {toNepaliDigits(seg.startAyah)}–{toNepaliDigits(seg.endAyah)})
                      </span>
                      <span
                        dir="rtl"
                        lang="ar"
                        style={{ fontFamily: ARABIC_FONT_STACK }}
                        className="text-sm"
                      >
                        {seg.surah.arabicName}
                      </span>
                    </div>
                  )}

                  {seg.isSurahStart && seg.surah.bismillahPre && (
                    <div className="text-center leading-none">
                      <p
                        dir="rtl"
                        lang="ar"
                        style={{
                          fontFamily: ARABIC_FONT_STACK,
                          fontSize: 'var(--mushaf-bis-px, 24px)',
                          lineHeight: 1.35,
                        }}
                        className="font-normal text-emerald-900 dark:text-emerald-200"
                      >
                        {AMMA_PARA_DATA.bismillahArabic}
                      </p>
                    </div>
                  )}

                  <div
                    dir="rtl"
                    lang="ar"
                    style={{
                      fontFamily: ARABIC_FONT_STACK,
                      fontSize: 'var(--mushaf-ar-px, 26px)',
                      lineHeight: 'var(--mushaf-ar-lh, 1.9)',
                    }}
                    className="text-right text-slate-900 dark:text-slate-50 select-text"
                  >
                    {seg.ayahs.map((ayah) => {
                      const isCurrentLast =
                        progress.lastSurahNumber === seg.surah.number &&
                        progress.lastAyahNumber === ayah.number;
                      return (
                        <span
                          key={ayah.verseKey}
                          onClick={() => markLastRead(seg.surah.number, ayah.number)}
                          title={`${seg.surah.nepaliName} · आयत ${toNepaliDigits(ayah.number)}`}
                          className={`cursor-pointer rounded px-0.5 transition-colors ${
                            isCurrentLast
                              ? 'bg-emerald-100/90 dark:bg-emerald-900/50'
                              : 'hover:bg-amber-100/60 dark:hover:bg-slate-800'
                          }`}
                        >
                          {ayah.arabic}{' '}
                          <span className="mx-0.5 inline-flex items-center justify-center rounded-full border border-emerald-600/50 bg-emerald-50 px-1.5 py-0 text-[0.54em] font-bold text-emerald-800 align-middle dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                            ۝{toArabicDigits(ayah.number)}
                          </span>{' '}
                        </span>
                      );
                    })}
                  </div>

                  {progress.showTranslation && (
                    <div className="rounded-lg border border-amber-200/70 bg-amber-50/50 px-2.5 py-1.5 dark:border-slate-800 dark:bg-slate-900/80">
                      <div
                        className={
                          compactTranslationCols
                            ? 'grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-0.5'
                            : 'space-y-0.5'
                        }
                        style={{
                          fontSize: 'var(--mushaf-tr-px, 11.5px)',
                          lineHeight: 'var(--mushaf-tr-lh, 1.32)',
                        }}
                      >
                        {seg.ayahs.map((ayah) => (
                          <div key={`tr-${ayah.verseKey}`} className="space-y-0.5">
                            {showNepaliTr && (
                              <p className="text-slate-700 dark:text-slate-300">
                                <span className="mr-1 font-bold text-emerald-700 dark:text-emerald-400">
                                  {toNepaliDigits(ayah.number)}.
                                </span>
                                {ayah.nepali}
                              </p>
                            )}
                            {showUrduTr && ayah.urdu && (
                              <p
                                dir="rtl"
                                lang="ur"
                                style={{ fontFamily: URDU_FONT_STACK, lineHeight: 1.68 }}
                                className="text-right text-emerald-950 dark:text-emerald-200"
                              >
                                <span className="ml-1 font-bold text-emerald-700 dark:text-emerald-400">
                                  {toArabicDigits(ayah.number)}.
                                </span>
                                {ayah.urdu}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : (
        /* AYAH-BY-AYAH MODE (Clean internal scrolling inside single-display frame) */
        <section className="flex-1 min-h-0 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-3 space-y-3 dark:border-slate-800 dark:bg-slate-900">
          {activePage.segments.map((seg) => (
            <div key={`${seg.surah.number}_${seg.startAyah}`} className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2 dark:border-emerald-900/60 dark:bg-emerald-950/30">
                <div>
                  <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                    पृष्ठ {toNepaliDigits(activePage.pageNumber)} · सूरह नं. {toNepaliDigits(seg.surah.number)} ·{' '}
                    {seg.surah.revelationPlace}
                  </p>
                  <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    {seg.surah.nepaliName}
                  </h2>
                </div>
                <span
                  dir="rtl"
                  lang="ar"
                  style={{ fontFamily: ARABIC_FONT_STACK }}
                  className="text-xl font-bold text-emerald-800 dark:text-emerald-300"
                >
                  {seg.surah.arabicName}
                </span>
              </div>

              {seg.ayahs.map((ayah) => {
                const bookmarked = isBookmarked(seg.surah.number, ayah.number);
                const isLastReadHere =
                  progress.lastSurahNumber === seg.surah.number &&
                  progress.lastAyahNumber === ayah.number;
                const isHighlighted = highlightedVerseKey === ayah.verseKey;
                return (
                  <div
                    key={ayah.verseKey}
                    ref={(el) => {
                      ayahRefs.current[ayah.verseKey] = el;
                    }}
                    className={`rounded-xl border p-3 transition-colors ${
                      isLastReadHere || isHighlighted
                        ? 'border-emerald-400 bg-emerald-50/35 dark:border-emerald-700 dark:bg-emerald-950/25'
                        : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-md bg-emerald-700 px-1.5 text-xs font-bold text-white">
                          {toNepaliDigits(ayah.number)}
                        </span>
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          {seg.surah.nepaliName} · {ayah.verseKey}
                        </span>
                        {isLastReadHere && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" />
                            अन्तिम पढेको
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setHighlightedVerseKey(ayah.verseKey);
                            void streamQuranAyah({
                              surahNumber: seg.surah.number,
                              ayahNumber: ayah.number,
                              surahAyahCount: seg.surah.ayahCount,
                              surahLabel: seg.surah.nepaliName,
                              continuousMode: true,
                            });
                          }}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-semibold transition ${
                            (audioState.status === 'playing' || audioState.status === 'loading') &&
                            audioState.surahNumber === seg.surah.number &&
                            audioState.ayahNumber === ayah.number
                              ? 'border-amber-400 bg-amber-400 text-[#063631]'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                          }`}
                          title="आयत अनलाइन सुन्नुहोस्"
                        >
                          <Volume2 className="h-3 w-3" />
                          <span>सुन्नुहोस्</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => markLastRead(seg.surah.number, ayah.number)}
                          className={`rounded-lg border px-2 py-0.5 text-[11px] font-semibold transition ${
                            isLastReadHere
                              ? 'border-emerald-300 bg-emerald-100 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                              : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                          }`}
                        >
                          यहाँसम्म पढेँ
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleBookmark(seg.surah, ayah.number, ayah.arabic)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-semibold transition ${
                            bookmarked
                              ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                              : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                          }`}
                        >
                          {bookmarked ? (
                            <BookmarkCheck className="h-3.5 w-3.5 text-amber-600" />
                          ) : (
                            <Bookmark className="h-3.5 w-3.5" />
                          )}
                          <span>{bookmarked ? 'बुकमार्क छ' : 'बुकमार्क'}</span>
                        </button>
                      </div>
                    </div>

                    <p
                      dir="rtl"
                      lang="ar"
                      style={{
                        fontFamily: ARABIC_FONT_STACK,
                        fontSize: `${progress.fontSizePx}px`,
                        lineHeight: 2.0,
                      }}
                      className="mt-2.5 text-right font-normal text-slate-900 dark:text-slate-50 select-text"
                    >
                      {ayah.arabic}{' '}
                      <span className="mr-1 inline-block text-[0.65em] font-bold text-emerald-700 dark:text-emerald-400">
                        ۝{toArabicDigits(ayah.number)}
                      </span>
                    </p>

                    {progress.showTranslation && (
                      <div className="mt-2 rounded-lg bg-slate-50 px-3 py-2 space-y-1 text-[13.5px] sm:text-[15px] leading-relaxed text-slate-700 dark:bg-slate-800/70 dark:text-slate-200">
                        {showNepaliTr && <p>{ayah.nepali}</p>}
                        {showEnglishTr && (
                          <p
                            dir="ltr"
                            lang="en"
                            className={`text-slate-600 dark:text-slate-300 ${
                              showNepaliTr ? 'pt-1 border-t border-slate-200/80 dark:border-slate-700' : ''
                            }`}
                          >
                            {enTranslationsBySurah[seg.surah.number]?.[ayah.number] ||
                              'Loading English translation online...'}
                          </p>
                        )}
                        {showUrduTr && ayah.urdu && (
                          <p
                            dir="rtl"
                            lang="ur"
                            style={{ fontFamily: URDU_FONT_STACK, lineHeight: 1.85 }}
                            className={`text-right text-emerald-950 dark:text-emerald-200 ${
                              showNepaliTr || showEnglishTr ? 'pt-1 border-t border-slate-200/80 dark:border-slate-700' : ''
                            }`}
                          >
                            {ayah.urdu}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </section>
      )}

      {/* COMPACT BOTTOM 42-PAGE QUICK STRIP */}
      {activeSection === 'amma-para' && (
        <footer className="shrink-0 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
            <FileText className="h-3.5 w-3.5" />
            <span>पृष्ठ १–{toNepaliDigits(bookPages.length)}:</span>
          </span>
          <div className="flex flex-1 items-center gap-1 overflow-x-auto py-0.5">
            {bookPages.map((pg) => {
              const isCurrent = pg.pageNumber === activePage.pageNumber;
              return (
                <button
                  key={pg.pageNumber}
                  type="button"
                  onClick={() => goToPage(pg.pageNumber)}
                  title={`पृष्ठ ${toNepaliDigits(pg.pageNumber)}: ${pg.titleNe}`}
                  className={`shrink-0 rounded-md border px-2 py-0.5 text-[11px] font-bold transition-colors whitespace-nowrap ${
                    isCurrent
                      ? 'border-emerald-700 bg-emerald-700 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-400 hover:bg-emerald-50/70 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  {toNepaliDigits(pg.pageNumber)}
                </button>
              );
            })}
          </div>
        </footer>
      )}
    </div>
  );
};
