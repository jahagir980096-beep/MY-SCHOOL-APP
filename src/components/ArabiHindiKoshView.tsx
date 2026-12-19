import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Check,
  Copy,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Layers,
  Loader2,
  Minus,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Square,
  Type,
  WifiOff,
  X,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import {
  ARABI_HINDI_KOSH_DEFAULT_LEAF,
  ARABI_HINDI_KOSH_META,
  ARABI_HINDI_KOSH_QUICK_JUMPS,
  ARABI_HINDI_KOSH_TOTAL_PAGES,
  VERIFIED_STARTER_PAGES,
  type ArabiHindiKoshPage,
} from '../lib/arabiHindiKoshData';

type LangTab = 'all' | 'ar' | 'hi' | 'ne' | 'ur';
type LayoutMode = 'split' | 'text' | 'scan';

const STORAGE_PAGES_KEY = 'mss_arabi_hindi_kosh_pages_v1';
const STORAGE_LAST_LEAF_KEY = 'mss_arabi_hindi_kosh_last_leaf_v1';
const STORAGE_BOOKMARKS_KEY = 'mss_arabi_hindi_kosh_bookmarks_v1';

interface MetaResponse {
  ok?: boolean;
  totalPages?: number;
  extractedTextCount?: number;
  extractedTextLeaves?: number[];
  extractionAvailable?: boolean;
}

function loadLocalPages(): Record<number, ArabiHindiKoshPage> {
  const base: Record<number, ArabiHindiKoshPage> = { ...VERIFIED_STARTER_PAGES };
  try {
    const raw = localStorage.getItem(STORAGE_PAGES_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Record<string, ArabiHindiKoshPage>;
    for (const [k, v] of Object.entries(parsed || {})) {
      const n = Number.parseInt(k, 10);
      if (Number.isInteger(n) && n >= 0 && n < ARABI_HINDI_KOSH_TOTAL_PAGES && v && typeof v.arabic === 'string') {
        base[n] = v;
      }
    }
  } catch {
    // ignore corrupt localStorage
  }
  return base;
}

function saveLocalPages(pages: Record<number, ArabiHindiKoshPage>): void {
  try {
    const toStore: Record<string, ArabiHindiKoshPage> = {};
    for (const [k, v] of Object.entries(pages)) {
      toStore[k] = v;
    }
    localStorage.setItem(STORAGE_PAGES_KEY, JSON.stringify(toStore));
  } catch {
    // ignore quota errors gracefully
  }
}

function loadLastLeaf(): number {
  try {
    const raw = localStorage.getItem(STORAGE_LAST_LEAF_KEY);
    const n = raw ? Number.parseInt(raw, 10) : NaN;
    if (Number.isInteger(n) && n >= 0 && n < ARABI_HINDI_KOSH_TOTAL_PAGES) return n;
  } catch {
    // ignore
  }
  return ARABI_HINDI_KOSH_DEFAULT_LEAF;
}

function loadBookmarks(): number[] {
  try {
    const raw = localStorage.getItem(STORAGE_BOOKMARKS_KEY);
    if (!raw) return [19];
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      return parsed.filter((x): x is number => typeof x === 'number' && x >= 0 && x < ARABI_HINDI_KOSH_TOTAL_PAGES);
    }
  } catch {
    // ignore
  }
  return [19];
}

export const ArabiHindiKoshView: React.FC<{ onBack?: () => void }> = ({ onBack }) => {
  const { preferredLanguage, showToast } = useSchool();
  const isNe = preferredLanguage === 'ne';
  const isUr = preferredLanguage === 'ur';
  const tr = (ne: string, en: string, ur: string) => (isUr ? ur : isNe ? ne : en);

  const [pagesMap, setPagesMap] = useState<Record<number, ArabiHindiKoshPage>>(() => loadLocalPages());
  const [serverExtractedLeaves, setServerExtractedLeaves] = useState<number[]>([]);
  const [extractionAvailable, setExtractionAvailable] = useState<boolean>(true);
  const [currentLeaf, setCurrentLeaf] = useState<number>(() => loadLastLeaf());
  const [jumpInput, setJumpInput] = useState<string>(() => String(loadLastLeaf()));
  const [langTab, setLangTab] = useState<LangTab>('all');
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('split');
  const [fontScale, setFontScale] = useState<number>(16);
  const [autoExtract, setAutoExtract] = useState<boolean>(true);
  const [bookmarks, setBookmarks] = useState<number[]>(() => loadBookmarks());
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showSearchPanel, setShowSearchPanel] = useState<boolean>(false);

  const [extractingLeaf, setExtractingLeaf] = useState<number | null>(null);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [imageLoading, setImageLoading] = useState<boolean>(true);
  const [imageFailed, setImageFailed] = useState<boolean>(false);
  const [copiedLang, setCopiedLang] = useState<string | null>(null);

  const [batchRunning, setBatchRunning] = useState<boolean>(false);
  const [batchProgress, setBatchProgress] = useState<{ done: number; total: number; leaf: number } | null>(null);
  const batchStopRef = useRef<boolean>(false);

  const currentPage = pagesMap[currentLeaf] || null;
  const isBookmarked = bookmarks.includes(currentLeaf);

  // Sync server metadata on mount
  useEffect(() => {
    let alive = true;
    const loadMeta = async () => {
      try {
        const resp = await fetch('/api/archive-books/dli-0095/meta', { cache: 'no-store' });
        if (!resp.ok) return;
        const data = (await resp.json()) as MetaResponse;
        if (!alive || !data.ok) return;
        if (Array.isArray(data.extractedTextLeaves)) {
          setServerExtractedLeaves(data.extractedTextLeaves);
        }
        if (typeof data.extractionAvailable === 'boolean') {
          setExtractionAvailable(data.extractionAvailable);
        }
      } catch {
        // stay offline-friendly with local cache
      }
    };
    void loadMeta();
    return () => {
      alive = false;
    };
  }, []);

  // Persist current leaf & reset image status on page change
  useEffect(() => {
    setJumpInput(String(currentLeaf));
    setExtractError(null);
    setImageLoading(true);
    setImageFailed(false);
    try {
      localStorage.setItem(STORAGE_LAST_LEAF_KEY, String(currentLeaf));
    } catch {
      // ignore
    }
  }, [currentLeaf]);

  const mergePageIntoCache = useCallback((page: ArabiHindiKoshPage) => {
    setPagesMap((prev) => {
      const next = { ...prev, [page.leaf]: page };
      saveLocalPages(next);
      return next;
    });
    setServerExtractedLeaves((prev) =>
      prev.includes(page.leaf) ? prev : [...prev, page.leaf].sort((a, b) => a - b)
    );
  }, []);

  const fetchOrExtractPage = useCallback(
    async (leaf: number, options?: { forceRefresh?: boolean; silent?: boolean }): Promise<ArabiHindiKoshPage | null> => {
      const force = Boolean(options?.forceRefresh);
      setExtractingLeaf(leaf);
      setExtractError(null);
      try {
        // Check server cache first when not forcing refresh
        if (!force) {
          const cachedResp = await fetch(`/api/archive-books/dli-0095/text/${leaf}`, { cache: 'no-store' });
          if (cachedResp.ok) {
            const cachedJson = (await cachedResp.json()) as { ok?: boolean; page?: ArabiHindiKoshPage };
            if (cachedJson.ok && cachedJson.page) {
              mergePageIntoCache(cachedJson.page);
              return cachedJson.page;
            }
          }
        }

        const url = `/api/archive-books/dli-0095/extract/${leaf}${force ? '?refresh=1' : ''}`;
        const resp = await fetch(url, { method: 'POST' });
        const data = (await resp.json().catch(() => ({}))) as {
          ok?: boolean;
          page?: ArabiHindiKoshPage;
          error?: string;
        };
        if (!resp.ok || !data.ok || !data.page) {
          const msg = data.error || tr('पृष्ठ निकाल्न सकिएन। पुनः प्रयास गर्नुहोस्।', 'Could not extract text for this page.', 'اس صفحہ کا متن نہیں نکالا جا سکا۔');
          if (!options?.silent) setExtractError(msg);
          return null;
        }
        mergePageIntoCache(data.page);
        if (!options?.silent) {
          showToast(
            tr(
              `पृष्ठ n${leaf} चार भाषामा तयार भयो र अफलाइन सेभ गरियो`,
              `Page n${leaf} extracted in 4 languages & saved offline`,
              `صفحہ n${leaf} چاروں زبانوں میں تیار ہو کر محفوظ ہو گیا`
            )
          );
        }
        return data.page;
      } catch {
        if (!options?.silent) {
          setExtractError(
            tr(
              'इन्टर्नेट वा सर्भर जडान हुन सकेन। पहिले सेभ भएका पृष्ठहरू अफलाइन पढ्न सक्नुहुन्छ।',
              'Unable to reach the server. Previously cached pages remain readable offline.',
              'سرور سے رابطہ نہیں ہو سکا۔ محفوظ صفحات آف لائن پڑھے جا سکتے ہیں۔'
            )
          );
        }
        return null;
      } finally {
        setExtractingLeaf((cur) => (cur === leaf ? null : cur));
      }
    },
    [mergePageIntoCache, showToast, tr]
  );

  // Auto-check server cache or extract when switching to an uncached page
  useEffect(() => {
    if (pagesMap[currentLeaf]) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    if (!autoExtract) return;
    if (!extractionAvailable && !serverExtractedLeaves.includes(currentLeaf)) return;
    void fetchOrExtractPage(currentLeaf, { silent: false });
  }, [currentLeaf, autoExtract, extractionAvailable, pagesMap, serverExtractedLeaves, fetchOrExtractPage]);

  const totalCachedCount = useMemo(() => {
    const merged = new Set<number>([
      ...Object.keys(pagesMap).map((k) => Number.parseInt(k, 10)),
      ...serverExtractedLeaves,
    ]);
    return merged.size;
  }, [pagesMap, serverExtractedLeaves]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{ leaf: number; pageLabel: string; snippet: string }> = [];
    const sortedLeaves = Object.keys(pagesMap)
      .map((k) => Number.parseInt(k, 10))
      .sort((a, b) => a - b);
    for (const leaf of sortedLeaves) {
      const p = pagesMap[leaf];
      const hay = [
        p.headingArabic,
        p.headingHindi,
        p.headingNepali,
        p.headingUrdu,
        p.arabic,
        p.hindi,
        p.nepali,
        p.urdu,
        ...p.entries.map((e) => `${e.arabic} ${e.hindi} ${e.nepali} ${e.urdu}`),
      ]
        .join(' ')
        .toLowerCase();
      if (hay.includes(q)) {
        const matchEntry = p.entries.find((e) =>
          `${e.arabic} ${e.hindi} ${e.nepali} ${e.urdu}`.toLowerCase().includes(q)
        );
        const snippet = matchEntry
          ? `${matchEntry.arabic} · ${matchEntry.hindi} · ${matchEntry.nepali} · ${matchEntry.urdu}`
          : p.headingHindi || p.hindi.slice(0, 110);
        results.push({ leaf, pageLabel: p.pageLabel, snippet });
      }
    }
    return results;
  }, [pagesMap, searchQuery]);

  const goToLeaf = (leaf: number) => {
    const clamped = Math.max(0, Math.min(ARABI_HINDI_KOSH_TOTAL_PAGES - 1, Math.round(leaf)));
    setCurrentLeaf(clamped);
  };

  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number.parseInt(jumpInput.trim(), 10);
    if (Number.isInteger(parsed)) {
      goToLeaf(parsed);
    }
  };

  const toggleBookmark = () => {
    setBookmarks((prev) => {
      const next = prev.includes(currentLeaf)
        ? prev.filter((x) => x !== currentLeaf)
        : [...prev, currentLeaf].sort((a, b) => a - b);
      try {
        localStorage.setItem(STORAGE_BOOKMARKS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleCopy = async (label: string, text: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedLang(label);
      setTimeout(() => setCopiedLang(null), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleBatchExtract = async (count = 5) => {
    if (batchRunning) return;
    const targets: number[] = [];
    for (let l = currentLeaf; l < ARABI_HINDI_KOSH_TOTAL_PAGES && targets.length < count; l++) {
      if (!pagesMap[l]) targets.push(l);
    }
    if (targets.length === 0) {
      // If current page onward already cached, pick next uncached pages from currentLeaf+1
      for (let l = currentLeaf + 1; l < ARABI_HINDI_KOSH_TOTAL_PAGES && targets.length < count; l++) {
        if (!pagesMap[l]) targets.push(l);
      }
    }
    if (targets.length === 0) {
      showToast(tr('यी पृष्ठहरू पहिले नै सेभ भइसकेका छन्।', 'These pages are already cached offline.', 'یہ صفحات پہلے ہی محفوظ ہیں۔'));
      return;
    }

    batchStopRef.current = false;
    setBatchRunning(true);
    setBatchProgress({ done: 0, total: targets.length, leaf: targets[0] });
    for (let i = 0; i < targets.length; i++) {
      if (batchStopRef.current) break;
      const leaf = targets[i];
      setBatchProgress({ done: i, total: targets.length, leaf });
      setCurrentLeaf(leaf);
      await fetchOrExtractPage(leaf, { silent: true });
      setBatchProgress({ done: i + 1, total: targets.length, leaf });
      if (i < targets.length - 1 && !batchStopRef.current) {
        await new Promise((r) => setTimeout(r, 900));
      }
    }
    setBatchRunning(false);
    setBatchProgress(null);
  };

  const imageUrl = `/api/archive-books/dli-0095/page/${currentLeaf}`;
  const isCurrentVerifiedStarter = currentPage?.source === 'verified-starter';

  const renderLangCard = (
    code: 'ar' | 'hi' | 'ne' | 'ur',
    title: string,
    heading: string,
    body: string,
    rtl: boolean,
    accentClass: string,
    fontFamily: string
  ) => (
    <div className={`rounded-xl border p-4 bg-white dark:bg-slate-900 ${accentClass}`}>
      <div className="flex items-center justify-between gap-2 pb-2 mb-3 border-b border-slate-200 dark:border-slate-700">
        <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
          {title}
        </span>
        <button
          type="button"
          onClick={() => void handleCopy(code, `${heading}\n${body}`.trim())}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          {copiedLang === code ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
          {copiedLang === code ? tr('कपी भयो', 'Copied', 'کاپی ہو گیا') : tr('कपी', 'Copy', 'کاپی')}
        </button>
      </div>
      {heading && (
        <h3
          dir={rtl ? 'rtl' : 'ltr'}
          className={`font-bold text-slate-900 dark:text-white mb-2 ${rtl ? 'text-right' : 'text-left'}`}
          style={{ fontSize: `${Math.round(fontScale * 1.15)}px`, fontFamily }}
        >
          {heading}
        </h3>
      )}
      <div
        dir={rtl ? 'rtl' : 'ltr'}
        className={`whitespace-pre-wrap leading-relaxed text-slate-800 dark:text-slate-100 ${rtl ? 'text-right' : 'text-left'}`}
        style={{ fontSize: `${fontScale}px`, fontFamily }}
      >
        {body || tr('यस पृष्ठमा यो भाषाको पाठ भेटिएन।', 'No text detected for this language on this page.', 'اس صفحہ پر متن دستیاب نہیں ہے۔')}
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="rounded-2xl bg-gradient-to-br from-emerald-900 via-teal-900 to-slate-900 text-white p-4 sm:p-5 border border-emerald-700/40 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              {onBack && (
                <button
                  type="button"
                  onClick={onBack}
                  className="inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white/20 px-2.5 py-1 text-xs font-semibold"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  {tr('फिर्ता', 'Back', 'واپس')}
                </button>
              )}
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400/20 border border-amber-300/30 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
                <BookOpen className="w-3.5 h-3.5" />
                dli.language.0095 · {ARABI_HINDI_KOSH_TOTAL_PAGES} {tr('पृष्ठ', 'Pages', 'صفحات')}
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-100">
                {totalCachedCount} / {ARABI_HINDI_KOSH_TOTAL_PAGES} {tr('पृष्ठ अफलाइन सेभ', 'cached offline', 'آف لائن محفوظ')}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold flex flex-wrap items-baseline gap-2.5">
              <span>{ARABI_HINDI_KOSH_META.titleHindi}</span>
              <span
                dir="rtl"
                className="text-amber-300 font-bold"
                style={{ fontFamily: "'Amiri', 'Noto Naskh Arabic', serif" }}
              >
                {ARABI_HINDI_KOSH_META.titleArabic}
              </span>
            </h1>
            <p className="text-xs text-emerald-100/90">
              {tr(
                'अरबी · हिन्दी · नेपाली · उर्दू — चारै भाषामा मूल स्क्यान र सफा टेक्स्ट रिडर (पृष्ठ n19 बाट सुरु)।',
                'Arabic · Hindi · Nepali · Urdu — Clean 4-language text reader with original scanned pages (starts at n19 / xix).',
                'عربی · ہندی · نیپالی · اردو — اصل اسکین شدہ صفحات اور صاف متن کے ساتھ (صفحہ n19 سے شروع)۔'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={ARABI_HINDI_KOSH_META.pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 px-3 py-2 text-xs font-bold"
            >
              <Download className="w-3.5 h-3.5" />
              {tr('PDF (7 MB)', 'PDF (7 MB)', 'پی ڈی ایف')}
            </a>
            <a
              href={ARABI_HINDI_KOSH_META.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 px-3 py-2 text-xs font-bold"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Archive.org
            </a>
            <button
              type="button"
              onClick={() => setShowSearchPanel((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 px-3 py-2 text-xs font-extrabold"
            >
              <Search className="w-3.5 h-3.5" />
              {tr('खोज्नुहोस्', 'Search Cached', 'تلاش کریں')}
            </button>
          </div>
        </div>

        {/* Quick-Jump Strip */}
        <div className="mt-3 pt-3 border-t border-white/15 flex items-center gap-1.5 overflow-x-auto pb-1">
          {ARABI_HINDI_KOSH_QUICK_JUMPS.map((jump) => (
            <button
              key={jump.leaf}
              type="button"
              onClick={() => goToLeaf(jump.leaf)}
              className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                currentLeaf === jump.leaf
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              {isNe ? jump.labelNe : jump.label}
            </button>
          ))}
        </div>
      </div>

      {/* Offline Search Panel */}
      {showSearchPanel && (
        <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Search className="w-4 h-4 text-emerald-600 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={tr('सेभ भएका पृष्ठहरूमा अरबी, हिन्दी, नेपाली वा उर्दू शब्द खोज्नुहोस्...', 'Search Arabic, Hindi, Nepali or Urdu across cached pages...', 'محفوظ صفحات میں عربی، ہندی، نیپالی یا اردو تلاش کریں...')}
              className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="button"
              onClick={() => setShowSearchPanel(false)}
              className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Close search"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {searchQuery.trim() && (
            <div className="max-h-56 overflow-y-auto space-y-1.5">
              {searchResults.length === 0 ? (
                <p className="text-xs text-slate-500">
                  {tr('खोजिएको शब्द सेभ भएका पृष्ठमा भेटिएन। पहिले थप पृष्ठ निकाल्नुहोस्।', 'No match in cached pages yet. Extract more pages to expand offline search.', 'محفوظ صفحات میں کوئی نتیجہ نہیں ملا۔')}
                </p>
              ) : (
                searchResults.map((hit) => (
                  <button
                    key={hit.leaf}
                    type="button"
                    onClick={() => {
                      goToLeaf(hit.leaf);
                      setShowSearchPanel(false);
                    }}
                    className="w-full text-left rounded-xl border border-slate-200 dark:border-slate-700 p-2.5 hover:border-emerald-500 transition"
                  >
                    <div className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                      Leaf n{hit.leaf} ({hit.pageLabel})
                    </div>
                    <div className="text-xs text-slate-700 dark:text-slate-200 truncate">{hit.snippet}</div>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* Navigation & View Controls Toolbar */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Page Prev / Jump / Next */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => goToLeaf(currentLeaf - 1)}
              disabled={currentLeaf <= 0}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {tr('अघिल्लो', 'Prev', 'پچھلا')}
            </button>

            <form onSubmit={handleJumpSubmit} className="flex items-center gap-1">
              <span className="text-xs font-semibold text-slate-500 pl-1">n</span>
              <input
                type="number"
                min={0}
                max={ARABI_HINDI_KOSH_TOTAL_PAGES - 1}
                value={jumpInput}
                onChange={(e) => setJumpInput(e.target.value)}
                aria-label="Page number"
                className="w-16 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1.5 text-center text-xs font-bold"
              />
              <span className="text-xs text-slate-500 pr-1">/ {ARABI_HINDI_KOSH_TOTAL_PAGES - 1}</span>
              <button
                type="submit"
                className="rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white px-2.5 py-1.5 text-xs font-bold"
              >
                {tr('जानुहोस्', 'Go', 'جائیں')}
              </button>
            </form>

            <button
              type="button"
              onClick={() => goToLeaf(currentLeaf + 1)}
              disabled={currentLeaf >= ARABI_HINDI_KOSH_TOTAL_PAGES - 1}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
            >
              {tr('अर्को', 'Next', 'اگلا')}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={toggleBookmark}
              title={tr('बुकमार्क गर्नुहोस्', 'Bookmark page', 'بک مارک')}
              className={`rounded-xl border p-2 transition ${
                isBookmarked
                  ? 'border-amber-400 bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {isBookmarked ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
            </button>
          </div>

          {/* Layout & Font Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
              <button
                type="button"
                onClick={() => setLayoutMode('split')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                  layoutMode === 'split'
                    ? 'bg-white dark:bg-slate-700 text-emerald-800 dark:text-emerald-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                {tr('स्क्यान + टेक्स्ट', 'Scan + Text', 'اسکین + متن')}
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode('text')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                  layoutMode === 'text'
                    ? 'bg-white dark:bg-slate-700 text-emerald-800 dark:text-emerald-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Type className="w-3.5 h-3.5" />
                {tr('टेक्स्ट मात्र', 'Text Only', 'صرف متن')}
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode('scan')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                  layoutMode === 'scan'
                    ? 'bg-white dark:bg-slate-700 text-emerald-800 dark:text-emerald-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                {tr('स्क्यान मात्र', 'Scan Only', 'صرف اسکین')}
              </button>
            </div>

            <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-1.5 py-1">
              <button
                type="button"
                onClick={() => setFontScale((s) => Math.max(13, s - 1))}
                className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Decrease font size"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="text-[11px] font-bold w-8 text-center">{fontScale}px</span>
              <button
                type="button"
                onClick={() => setFontScale((s) => Math.min(28, s + 1))}
                className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Increase font size"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Language Tabs + Extraction Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: tr('सबै ४ भाषा', 'All 4 Languages', 'چاروں زبانیں') },
                { id: 'ar', label: 'العربية (Arabic)' },
                { id: 'hi', label: 'हिन्दी (Hindi)' },
                { id: 'ne', label: 'नेपाली (Nepali)' },
                { id: 'ur', label: 'اردو (Urdu)' },
              ] as Array<{ id: LangTab; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setLangTab(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  langTab === tab.id
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-slate-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={autoExtract}
                onChange={(e) => setAutoExtract(e.target.checked)}
                className="rounded border-slate-300 accent-emerald-700"
              />
              {tr('पृष्ठ खोल्दा अटो-टेक्स्ट', 'Auto-extract pages', 'خودکار متن نکالیں')}
            </label>

            <button
              type="button"
              disabled={extractingLeaf === currentLeaf || batchRunning}
              onClick={() => void fetchOrExtractPage(currentLeaf, { forceRefresh: Boolean(currentPage && !isCurrentVerifiedStarter) })}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white px-3 py-1.5 text-xs font-bold"
            >
              {extractingLeaf === currentLeaf ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              {currentPage
                ? isCurrentVerifiedStarter
                  ? tr('मूल स्क्यानबाट पूरा पाठ निकाल्नुहोस्', 'Extract Full Scan Text', 'مکمل اسکین متن نکालیں')
                  : tr('पुनः अपडेट गर्नुहोस्', 'Re-extract Page', 'دوبارہ نکالیں')
                : tr('४ भाषामा टेक्स्ट निकाल्नुहोस्', 'Extract 4-Language Text', '۴ زبانوں میں متن نکالیں')}
            </button>

            {batchRunning ? (
              <button
                type="button"
                onClick={() => {
                  batchStopRef.current = true;
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-3 py-1.5 text-xs font-bold"
              >
                <Square className="w-3 h-3 fill-current" />
                {tr('रोक्नुहोस्', 'Stop', 'روکیں')}{' '}
                {batchProgress ? `(${batchProgress.done}/${batchProgress.total})` : ''}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleBatchExtract(5)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 px-3 py-1.5 text-xs font-extrabold"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {tr('अर्को ५ पृष्ठ निकाल्नुहोस्', 'Extract Next 5 Pages', 'اگلے ۵ صفحات نکالیں')}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content Area: Original Scan + 4-Language Text */}
      <div
        className={`grid gap-4 items-stretch ${
          layoutMode === 'split' ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1'
        }`}
      >
        {/* Original Scanned Book Page */}
        {(layoutMode === 'split' || layoutMode === 'scan') && (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden flex flex-col">
            <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                {tr(`मूल स्क्यान पृष्ठ n${currentLeaf}`, `Original Scanned Page n${currentLeaf}`, `اصل اسکین شدہ صفحہ n${currentLeaf}`)}
                {currentPage?.pageLabel ? ` (${currentPage.pageLabel})` : ''}
              </span>
              <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                Archive.org · dli.language.0095
              </span>
            </div>
            <div className="relative flex-1 bg-slate-100 dark:bg-slate-950 flex items-center justify-center p-3 min-h-[420px]">
              {imageLoading && !imageFailed && (
                <div className="absolute inset-0 flex items-center justify-center bg-white/70 dark:bg-slate-950/70 z-10">
                  <div className="inline-flex items-center gap-2 rounded-xl bg-slate-900 text-white px-3 py-2 text-xs font-bold">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {tr('पृष्ठ लोड हुँदैछ...', 'Loading scan page...', 'صفحہ لوڈ ہو رہا ہے...')}
                  </div>
                </div>
              )}
              {imageFailed ? (
                <div className="text-center p-6 space-y-2 max-w-sm">
                  <WifiOff className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                    {tr('स्क्यान फोटो अहिले लोड हुन सकेन', 'Scan image unavailable right now', 'اسکین تصویر ابھی دستیاب نہیں')}
                  </p>
                  <p className="text-xs text-slate-500">
                    {tr('तपाईं सेभ भएको ४-भाषाको टेक्स्ट अफलाइन पढ्न सक्नुहुन्छ।', 'You can still read cached 4-language text offline.', 'آپ محفوظ متن آف لائن پڑھ سکتے ہیں۔')}
                  </p>
                </div>
              ) : (
                <img
                  key={imageUrl}
                  src={imageUrl}
                  alt={`Arabi-Hindi Kosh page n${currentLeaf}`}
                  onLoad={() => setImageLoading(false)}
                  onError={() => {
                    setImageLoading(false);
                    setImageFailed(true);
                  }}
                  className="w-full h-auto max-h-[820px] object-contain rounded-lg bg-white shadow-sm"
                />
              )}
            </div>
          </div>
        )}

        {/* Extracted 4-Language Text Pane */}
        {(layoutMode === 'split' || layoutMode === 'text') && (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 overflow-hidden flex flex-col">
            <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                {tr('४ भाषाको सफा टेक्स्ट', '4-Language Clean Text', '۴ زبانوں کا صاف متن')} · n{currentLeaf}
                {currentPage?.pageLabel ? ` (${currentPage.pageLabel})` : ''}
              </span>
              {currentPage && (
                <span className="text-[11px] font-bold rounded-md bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 px-2 py-0.5">
                  {currentPage.source === 'verified-starter'
                    ? tr('भेरिफाइड अफलाइन टेक्स्ट', 'Verified Offline Starter', 'مستند آف لائن متن')
                    : tr('अफलाइन सेभ छ', 'Saved Offline', 'آف لائن محفوظ')}
                </span>
              )}
            </div>

            <div className="p-4 space-y-4 flex-1 overflow-y-auto max-h-[860px]">
              {extractingLeaf === currentLeaf && !currentPage && (
                <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 p-6 text-center space-y-2">
                  <Loader2 className="w-7 h-7 animate-spin text-emerald-700 dark:text-emerald-300 mx-auto" />
                  <p className="text-sm font-bold text-emerald-900 dark:text-emerald-200">
                    {tr(
                      `पृष्ठ n${currentLeaf} लाई अरबी, हिन्दी, नेपाली र उर्दूमा निकालिँदैछ...`,
                      `Extracting page n${currentLeaf} into Arabic, Hindi, Nepali & Urdu...`,
                      `صفحہ n${currentLeaf} کو عربی، ہندی، نیپالی اور اردو میں نکالا جا رہا ہے...`
                    )}
                  </p>
                  <p className="text-xs text-emerald-700 dark:text-emerald-300">
                    {tr('एकपटक निस्किएपछि यो पृष्ठ सधैं अफलाइन खुल्नेछ।', 'Once extracted, this page stays cached offline permanently.', 'ایک بار تیار ہونے کے بعد یہ صفحہ ہمیشہ آف لائن کھلے گا۔')}
                  </p>
                </div>
              )}

              {extractError && (
                <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-3.5 text-xs text-amber-900 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2">
                  <span>{extractError}</span>
                  <button
                    type="button"
                    onClick={() => void fetchOrExtractPage(currentLeaf)}
                    className="rounded-lg bg-amber-600 hover:bg-amber-700 text-white px-3 py-1.5 text-xs font-bold"
                  >
                    {tr('पुनः प्रयास', 'Retry', 'دوبارہ کوشش')}
                  </button>
                </div>
              )}

              {!currentPage && extractingLeaf !== currentLeaf && (
                <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-3 bg-white dark:bg-slate-900">
                  <BookOpen className="w-8 h-8 text-emerald-600 mx-auto" />
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    {tr(
                      `पृष्ठ n${currentLeaf} को ४-भाषा टेक्स्ट अहिलेसम्म निकालिएको छैन।`,
                      `4-language text for page n${currentLeaf} has not been extracted yet.`,
                      `صفحہ n${currentLeaf} کا متن ابھی تک نہیں نکالا گیا۔`
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={() => void fetchOrExtractPage(currentLeaf)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 text-xs font-bold"
                  >
                    <Sparkles className="w-4 h-4" />
                    {tr('अरबी · हिन्दी · नेपाली · उर्दूमा निकाल्नुहोस्', 'Extract Arabic · Hindi · Nepali · Urdu', 'عربی · ہندی · نیپالی · اردو میں نکالیں')}
                  </button>
                </div>
              )}

              {currentPage && (
                <>
                  {/* Structured Dictionary / Pronunciation Table (when available) */}
                  {currentPage.entries.length > 0 && langTab === 'all' && (
                    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
                      <div className="px-3.5 py-2 bg-emerald-50 dark:bg-emerald-950/40 border-b border-slate-200 dark:border-slate-700 text-xs font-extrabold text-emerald-900 dark:text-emerald-200">
                        {tr('शब्द र उच्चारण तालिका', 'Structured Dictionary & Pronunciation Table', 'الفاظ اور تلفظ کا جدول')} ({currentPage.entries.length})
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                            <tr>
                              <th className="px-3 py-2 text-right font-bold">العربية</th>
                              <th className="px-3 py-2 text-left font-bold">हिन्दी</th>
                              <th className="px-3 py-2 text-left font-bold">नेपाली</th>
                              <th className="px-3 py-2 text-right font-bold">اردو</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {currentPage.entries.map((entry, idx) => (
                              <tr key={`${entry.arabic}-${idx}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                                <td
                                  dir="rtl"
                                  className="px-3 py-2 text-right font-bold text-slate-900 dark:text-white"
                                  style={{
                                    fontSize: `${Math.round(fontScale * 1.15)}px`,
                                    fontFamily: "'Amiri', 'Noto Naskh Arabic', serif",
                                  }}
                                >
                                  {entry.arabic}
                                </td>
                                <td className="px-3 py-2 text-slate-800 dark:text-slate-100">{entry.hindi}</td>
                                <td className="px-3 py-2 text-slate-800 dark:text-slate-100">{entry.nepali}</td>
                                <td
                                  dir="rtl"
                                  className="px-3 py-2 text-right text-slate-800 dark:text-slate-100"
                                  style={{ fontFamily: "'Noto Nastaliq Urdu', 'Noto Naskh Arabic', serif" }}
                                >
                                  {entry.urdu}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* Full 4-Language Text Cards */}
                  <div className="space-y-3">
                    {(langTab === 'all' || langTab === 'ar') &&
                      renderLangCard(
                        'ar',
                        'العربية · Arabic',
                        currentPage.headingArabic,
                        currentPage.arabic,
                        true,
                        'border-emerald-200 dark:border-emerald-800/70',
                        "'Amiri', 'Noto Naskh Arabic', serif"
                      )}

                    {(langTab === 'all' || langTab === 'hi') &&
                      renderLangCard(
                        'hi',
                        'हिन्दी · Hindi',
                        currentPage.headingHindi,
                        currentPage.hindi,
                        false,
                        'border-amber-200 dark:border-amber-800/70',
                        "'Noto Sans Devanagari', system-ui, sans-serif"
                      )}

                    {(langTab === 'all' || langTab === 'ne') &&
                      renderLangCard(
                        'ne',
                        'नेपाली · Nepali',
                        currentPage.headingNepali,
                        currentPage.nepali,
                        false,
                        'border-sky-200 dark:border-sky-800/70',
                        "'Noto Sans Devanagari', system-ui, sans-serif"
                      )}

                    {(langTab === 'all' || langTab === 'ur') &&
                      renderLangCard(
                        'ur',
                        'اردو · Urdu',
                        currentPage.headingUrdu,
                        currentPage.urdu,
                        true,
                        'border-violet-200 dark:border-violet-800/70',
                        "'Noto Nastaliq Urdu', 'Noto Naskh Arabic', serif"
                      )}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bookmarks Bar */}
      {bookmarks.length > 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
            <Bookmark className="w-3.5 h-3.5 text-amber-500" />
            {tr('बुकमार्क:', 'Bookmarks:', 'بک مارکس:')}
          </span>
          {bookmarks.map((bLeaf) => (
            <button
              key={bLeaf}
              type="button"
              onClick={() => goToLeaf(bLeaf)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                currentLeaf === bLeaf
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-amber-100 dark:hover:bg-amber-950/50'
              }`}
            >
              n{bLeaf}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
