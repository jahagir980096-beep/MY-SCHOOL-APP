import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Building2,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FileText,
  Gavel,
  ListChecks,
  Scale,
  ScrollText,
  Search,
  ShieldAlert,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import {
  formatArticleCopyText,
  NEPAL_CONSTITUTION_ARTICLES,
  NEPAL_CONSTITUTION_META,
  NEPAL_CONSTITUTION_PARTS,
  NEPAL_CONSTITUTION_SCHEDULES,
  NEPAL_PART_MAP,
  NEPAL_PREAMBLE,
  searchConstitutionArticles,
  searchLegalProblems,
  toNepaliDigits,
} from '../lib/nepalSambidhanData';
import type { ConstitutionArticle, LegalProblemGuide } from '../lib/nepalSambidhanTypes';
import { speakTextHybrid, stopSpeaking } from '../lib/voiceAndAi';

type SambidhanTab = 'articles' | 'problems' | 'parts' | 'schedules' | 'saved';

const BOOKMARKS_KEY = 'mss_nepal_sambidhan_bookmarks_v1';

const QUICK_SEARCH_CHIPS = [
  { label: 'धारा १३३ (रिट)', query: '133' },
  { label: 'प्रहरीले पक्रियो', query: 'police pakdyo' },
  { label: 'नागरिकता', query: 'nagarikta' },
  { label: 'तलब दिएन', query: 'talab' },
  { label: 'घरेलु हिंसा', query: 'gharelu hinsa' },
  { label: 'जग्गा / अंश', query: 'jagga' },
  { label: 'छुवाछूत', query: 'chhuwachhut' },
  { label: 'सूचनाको हक', query: '27' },
  { label: 'स्वास्थ्य', query: '35' },
  { label: 'न्यायिक समिति', query: '217' },
];

export const NepalSambidhanView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<SambidhanTab>('articles');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPart, setSelectedPart] = useState<number>(0); // 0 = all (default Part 3 or search)
  const [expandedArticle, setExpandedArticle] = useState<number | null>(16);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [showAllArticles, setShowAllArticles] = useState(false);

  const copyTimerRef = useRef<number | null>(null);
  const speakTimerRef = useRef<number | null>(null);

  const [bookmarks, setBookmarks] = useState<number[]>(() => {
    try {
      const raw = localStorage.getItem(BOOKMARKS_KEY);
      if (!raw) return [16, 18, 20, 46, 133, 144];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed.filter((n): n is number => typeof n === 'number' && n >= 1 && n <= 308)
        : [];
    } catch {
      return [];
    }
  });

  const bookmarkSet = useMemo(() => new Set(bookmarks), [bookmarks]);

  useEffect(() => {
    return () => {
      stopSpeaking();
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      if (speakTimerRef.current !== null) window.clearTimeout(speakTimerRef.current);
    };
  }, []);

  const toggleBookmark = useCallback((articleNo: number) => {
    setBookmarks((prev) => {
      const next = prev.includes(articleNo)
        ? prev.filter((x) => x !== articleNo)
        : [...prev, articleNo].sort((a, b) => a - b);
      try {
        localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, []);

  const copyText = useCallback(async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  }, []);

  const speakArticle = useCallback((art: ConstitutionArticle, lang: 'ne' | 'en') => {
    const key = `art_${art.article}_${lang}`;
    if (speakingId === key) {
      stopSpeaking();
      if (speakTimerRef.current !== null) window.clearTimeout(speakTimerRef.current);
      setSpeakingId(null);
      return;
    }
    const text =
      lang === 'ne'
        ? `धारा ${toNepaliDigits(art.article)} ${art.titleNe}। ${art.textNe}`
        : `Article ${art.article}. ${art.titleEn}. ${art.textEn}`;
    setSpeakingId(key);
    if (speakTimerRef.current !== null) window.clearTimeout(speakTimerRef.current);
    const estMs = Math.max(2000, Math.min(18000, text.length * 75));
    speakTimerRef.current = window.setTimeout(() => {
      setSpeakingId((cur) => (cur === key ? null : cur));
    }, estMs);
    void speakTextHybrid({
      text,
      language: lang,
      rate: 0.94,
      activeId: key,
    }).catch(() => {
      setSpeakingId((cur) => (cur === key ? null : cur));
    });
  }, [speakingId]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) return null;
    return searchConstitutionArticles(q);
  }, [searchQuery]);

  const matchedProblems = useMemo(() => {
    return searchLegalProblems(searchQuery);
  }, [searchQuery]);

  const visibleArticles = useMemo(() => {
    if (searchResults !== null) {
      const list = selectedPart > 0
        ? searchResults.filter((r) => r.article.part === selectedPart)
        : searchResults;
      return {
        items: list.map((r) => ({ article: r.article, reason: r.matchReason })),
        total: list.length,
        isSearch: true,
      };
    }
    const base =
      selectedPart > 0
        ? NEPAL_CONSTITUTION_ARTICLES.filter((a) => a.part === selectedPart)
        : NEPAL_CONSTITUTION_ARTICLES;
    const limit = selectedPart > 0 || showAllArticles ? base.length : 50;
    return {
      items: base.slice(0, limit).map((a) => ({ article: a, reason: '' })),
      total: base.length,
      isSearch: false,
    };
  }, [searchResults, selectedPart, showAllArticles]);

  const savedArticles = useMemo(
    () => NEPAL_CONSTITUTION_ARTICLES.filter((a) => bookmarkSet.has(a.article)),
    [bookmarkSet]
  );

  const jumpToArticle = useCallback((articleNo: number) => {
    const target = NEPAL_CONSTITUTION_ARTICLES.find((a) => a.article === articleNo);
    if (!target) return;
    setActiveTab('articles');
    setSearchQuery('');
    setSelectedPart(target.part);
    setExpandedArticle(articleNo);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const renderArticleCard = (art: ConstitutionArticle, matchReason?: string) => {
    const isExpanded = expandedArticle === art.article;
    const isSaved = bookmarkSet.has(art.article);
    const part = NEPAL_PART_MAP.get(art.part);
    const copyId = `art_${art.article}`;
    const speakingNe = speakingId === `art_${art.article}_ne`;
    const speakingEn = speakingId === `art_${art.article}_en`;

    return (
      <article
        key={art.article}
        className={`overflow-hidden rounded-2xl border transition ${
          isExpanded
            ? 'border-[#005F56]/55 bg-white shadow-md dark:border-[#7DD6C9]/45 dark:bg-slate-900'
            : 'border-slate-200/90 bg-white/95 hover:border-[#005F56]/40 dark:border-slate-800 dark:bg-slate-900/85'
        }`}
      >
        <div
          role="button"
          tabIndex={0}
          onClick={() => setExpandedArticle(isExpanded ? null : art.article)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setExpandedArticle(isExpanded ? null : art.article);
            }
          }}
          className="flex w-full cursor-pointer items-start justify-between gap-3 p-3.5 text-left sm:p-4"
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-lg bg-[#005F56] px-2.5 py-0.5 text-xs font-extrabold text-white dark:bg-[#0D7B70]">
                धारा {toNepaliDigits(art.article)}
              </span>
              <span className="font-mono text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Art. {art.article}
              </span>
              {part && (
                <span className="text-[11px] font-medium text-teal-800 dark:text-teal-300">
                  भाग {toNepaliDigits(part.part)} · {part.titleNe}
                </span>
              )}
              {matchReason && (
                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">
                  {matchReason}
                </span>
              )}
            </div>
            <h3 className="mt-1.5 select-text font-display text-[15px] font-bold leading-snug text-slate-900 sm:text-base dark:text-white">
              {art.titleNe}
            </h3>
            <p className="select-text text-xs font-medium text-slate-600 dark:text-slate-300">
              {art.titleEn}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1 pt-0.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleBookmark(art.article);
              }}
              aria-label={isSaved ? 'Remove bookmark' : 'Save article'}
              className={`rounded-lg p-1.5 transition ${
                isSaved
                  ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
                  : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {isSaved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
            </button>
            <span className="p-1 text-slate-400">
              {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </span>
          </div>
        </div>

        {isExpanded && (
          <div className="space-y-3 border-t border-slate-100 px-3.5 pb-4 pt-3 sm:px-4 dark:border-slate-800">
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
              <div className="mb-1 text-[11px] font-bold text-[#005F56] dark:text-[#7DD6C9]">
                नेपाली पाठ (Selectable Text)
              </div>
              <p className="select-text whitespace-pre-line text-sm leading-relaxed text-slate-900 dark:text-slate-100">
                {art.textNe}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50/75 p-3 dark:bg-slate-800/45">
              <div className="mb-1 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                English Text / Summary
              </div>
              <p className="select-text text-[13px] leading-relaxed text-slate-700 dark:text-slate-200">
                {art.textEn}
              </p>
            </div>

            {/* Lawyer Guide Block */}
            <div className="grid gap-2.5 sm:grid-cols-2">
              <div className="rounded-xl border border-teal-200/90 bg-teal-50/70 p-3 dark:border-teal-800/60 dark:bg-teal-950/40">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#005F56] dark:text-[#7DD6C9]">
                  <Gavel className="h-3.5 w-3.5 shrink-0" />
                  <span>वकिलले कसरी प्रयोग गर्छन्?</span>
                </div>
                <p className="mt-1 select-text text-xs leading-relaxed text-slate-800 dark:text-slate-200">
                  {art.lawyerUseNe}
                </p>
              </div>

              <div className="rounded-xl border border-sky-200/90 bg-sky-50/70 p-3 dark:border-sky-800/60 dark:bg-sky-950/40">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-sky-800 dark:text-sky-300">
                  <Building2 className="h-3.5 w-3.5 shrink-0" />
                  <span>कहाँ जाने / कुन निकाय?</span>
                </div>
                <p className="mt-1 select-text text-xs leading-relaxed text-slate-800 dark:text-slate-200">
                  {art.whereToGoNe}
                </p>
                {art.remedyNe && (
                  <p className="mt-1.5 select-text border-t border-sky-200/70 pt-1.5 text-[11px] font-bold text-sky-900 dark:border-sky-800/60 dark:text-sky-200">
                    उपाय / रिट: {art.remedyNe}
                  </p>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => speakArticle(art, 'ne')}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                  speakingNe
                    ? 'border-[#005F56] bg-[#005F56] text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-[#005F56] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                {speakingNe ? <Square className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                <span>{speakingNe ? 'रोक्नुहोस्' : 'नेपाली सुन्नुहोस्'}</span>
              </button>

              <button
                type="button"
                onClick={() => speakArticle(art, 'en')}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                  speakingEn
                    ? 'border-sky-700 bg-sky-700 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-sky-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                {speakingEn ? <Square className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                <span>{speakingEn ? 'Stop' : 'Listen EN'}</span>
              </button>

              <button
                type="button"
                onClick={() => void copyText(formatArticleCopyText(art), copyId)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-[#005F56] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {copiedId === copyId ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    <span className="text-emerald-700 dark:text-emerald-400">कपी भयो</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>धारा कपी गर्नुहोस्</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </article>
    );
  };

  const renderProblemCard = (guide: LegalProblemGuide) => {
    const urgencyStyle =
      guide.urgency === 'high'
        ? 'border-rose-200 bg-rose-50/65 text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/35 dark:text-rose-200'
        : guide.urgency === 'medium'
          ? 'border-amber-200 bg-amber-50/65 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/35 dark:text-amber-200'
          : 'border-teal-200 bg-teal-50/65 text-teal-800 dark:border-teal-900/50 dark:bg-teal-950/35 dark:text-teal-200';
    const urgencyLabel =
      guide.urgency === 'high' ? 'तत्काल कदम' : guide.urgency === 'medium' ? 'महत्वपूर्ण' : 'सामान्य प्रक्रिया';

    return (
      <section
        key={guide.id}
        className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-[#005F56] dark:text-[#7DD6C9]">
            {guide.category}
          </span>
          <span className={`rounded-md border px-2 py-0.5 text-[10px] font-extrabold ${urgencyStyle}`}>
            {urgencyLabel}
          </span>
        </div>

        <h3 className="mt-1.5 select-text font-display text-base font-bold text-slate-900 dark:text-white">
          {guide.problemNe}
        </h3>
        <p className="select-text text-xs text-slate-600 dark:text-slate-400">{guide.problemEn}</p>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">लाग्ने धाराहरू:</span>
          {guide.primaryArticles.map((artNo) => (
            <button
              key={artNo}
              type="button"
              onClick={() => jumpToArticle(artNo)}
              className="rounded-lg bg-[#005F56]/10 px-2 py-0.5 text-xs font-extrabold text-[#005F56] transition hover:bg-[#005F56] hover:text-white dark:bg-[#7DD6C9]/15 dark:text-[#7DD6C9] dark:hover:bg-[#7DD6C9] dark:hover:text-slate-900"
            >
              धारा {toNepaliDigits(artNo)}
            </button>
          ))}
        </div>

        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 p-2.5 text-xs dark:bg-slate-800/70">
            <div className="font-bold text-slate-700 dark:text-slate-200">सम्बन्धित कानुन (ऐन)</div>
            <p className="mt-0.5 select-text text-slate-600 dark:text-slate-300">{guide.relatedLawsNe}</p>
          </div>
          <div className="rounded-xl bg-sky-50/75 p-2.5 text-xs dark:bg-sky-950/35">
            <div className="font-bold text-sky-900 dark:text-sky-200">रिट / कारबाही र कहाँ जाने?</div>
            <p className="mt-0.5 select-text font-semibold text-sky-800 dark:text-sky-300">
              {guide.writOrActionNe}
            </p>
            <p className="mt-0.5 select-text text-slate-700 dark:text-slate-300">{guide.whereToGoNe}</p>
          </div>
        </div>

        <div className="mt-3 rounded-xl border border-teal-100 bg-teal-50/40 p-3 dark:border-teal-900/40 dark:bg-teal-950/25">
          <div className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold text-[#005F56] dark:text-[#7DD6C9]">
            <ListChecks className="h-3.5 w-3.5" />
            <span>वकिलले अपनाउने कदमहरू (Step-by-step)</span>
          </div>
          <ol className="list-decimal space-y-1 pl-4 text-xs leading-relaxed text-slate-800 dark:text-slate-200">
            {guide.stepsNe.map((st, idx) => (
              <li key={idx} className="select-text">
                {st}
              </li>
            ))}
          </ol>
        </div>
      </section>
    );
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 pb-10">
      {/* Header Banner */}
      <header className="mss-glass-card rounded-2xl border border-[#005F56]/25 bg-gradient-to-br from-[#005F56] via-[#064E47] to-[#0B3B36] p-4 text-white shadow-md sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25">
              <Scale className="h-6 w-6 text-[#ACFFF2]" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-xl font-extrabold leading-tight sm:text-2xl">
                {NEPAL_CONSTITUTION_META.titleNe}
              </h1>
              <p className="text-xs font-medium text-teal-100 sm:text-sm">
                {NEPAL_CONSTITUTION_META.titleEn} · {NEPAL_CONSTITUTION_META.promulgatedNe}
              </p>
              <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs font-bold text-[#ACFFF2]">
                <span>३५ भाग (35 Parts)</span>
                <span>·</span>
                <span>३०८ धारा (All 308 Articles)</span>
                <span>·</span>
                <span>९ अनुसूची (9 Schedules)</span>
                <span>·</span>
                <span>१००% टेक्स्ट · अफलाइन</span>
              </div>
            </div>
          </div>
        </div>

        {/* Smart Search Bar */}
        <div className="mt-4">
          <label htmlFor="sambidhan-search" className="sr-only">
            धारा नम्बर वा समस्या खोज्नुहोस्
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="sambidhan-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="धारा नम्बर (जस्तै: 18, धारा 133) वा समस्या लेख्नुहोस् (police pakdyo, nagarikta, talab, jagga)..."
              className="w-full rounded-xl border border-white/20 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#7DD6C9] focus:outline-none focus:ring-2 focus:ring-[#7DD6C9]/40"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {QUICK_SEARCH_CHIPS.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => {
                  setSearchQuery(chip.query);
                  setActiveTab('articles');
                }}
                className="rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-white/25"
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Main Navigation Tabs */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {(
          [
            { id: 'articles', label: 'सबै धारा (३०८)', icon: FileText },
            { id: 'problems', label: 'मलाई यो समस्या भयो', icon: ShieldAlert },
            { id: 'parts', label: '३५ भाग र प्रस्तावना', icon: BookOpen },
            { id: 'schedules', label: '९ अनुसूची', icon: ScrollText },
            { id: 'saved', label: `सेभ (${toNepaliDigits(bookmarks.length)})`, icon: BookmarkCheck },
          ] as Array<{ id: SambidhanTab; label: string; icon: React.ComponentType<{ className?: string }> }>
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                active
                  ? 'border-[#005F56] bg-[#005F56] text-white shadow-sm dark:border-[#7DD6C9] dark:bg-[#0D7B70]'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-[#005F56]/50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Matching Problem Banner when searching in Articles tab */}
      {activeTab === 'articles' && searchQuery.trim() && matchedProblems.length > 0 && (
        <div className="rounded-2xl border border-amber-300/80 bg-amber-50/90 p-3.5 dark:border-amber-800/60 dark:bg-amber-950/35">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-extrabold text-amber-900 dark:text-amber-200">
              <Gavel className="h-4 w-4 shrink-0" />
              <span>
                "{searchQuery}" सँग मिल्ने {toNepaliDigits(matchedProblems.length)} वटा वकिल समस्या–गाइड फेला परे:
              </span>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('problems')}
              className="rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-amber-700"
            >
              सबै गाइड हेर्नुहोस्
            </button>
          </div>
          <div className="mt-2 space-y-1">
            {matchedProblems.slice(0, 2).map((p) => (
              <div key={p.id} className="text-xs text-amber-950 dark:text-amber-100">
                • <strong>{p.problemNe}</strong> →{' '}
                <span className="font-semibold">{p.writOrActionNe}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 1: ALL 308 ARTICLES */}
      {activeTab === 'articles' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="part-filter" className="text-xs font-bold text-slate-700 dark:text-slate-300">
                भाग छान्नुहोस्:
              </label>
              <select
                id="part-filter"
                value={selectedPart}
                onChange={(e) => {
                  setSelectedPart(Number(e.target.value));
                  setShowAllArticles(false);
                }}
                className="max-w-[260px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-[#005F56] focus:outline-none sm:max-w-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value={0}>सबै ३५ भाग (धारा १–३०८)</option>
                {NEPAL_CONSTITUTION_PARTS.map((p) => (
                  <option key={p.part} value={p.part}>
                    भाग {toNepaliDigits(p.part)}: {p.titleNe} ({toNepaliDigits(p.articleStart)}–{toNepaliDigits(p.articleEnd)})
                  </option>
                ))}
              </select>
            </div>

            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {visibleArticles.isSearch
                ? `खोज नतिजा: ${toNepaliDigits(visibleArticles.total)} धारा`
                : `जम्मा: ${toNepaliDigits(visibleArticles.total)} धारा`}
            </div>
          </div>

          {visibleArticles.items.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                "{searchQuery}" सँग मिल्ने धारा फेला परेन।
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                धारा नम्बर (जस्तै: 16, 18, 20, 133) वा सरल शब्द (जस्तै: police, nagarikta, talab, jagga) लेखेर खोज्नुहोस्।
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {visibleArticles.items.map(({ article, reason }) => renderArticleCard(article, reason))}
            </div>
          )}

          {!visibleArticles.isSearch && selectedPart === 0 && !showAllArticles && (
            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => setShowAllArticles(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-[#005F56] bg-white px-5 py-2.5 text-sm font-bold text-[#005F56] transition hover:bg-[#005F56] hover:text-white dark:border-[#7DD6C9] dark:bg-slate-900 dark:text-[#7DD6C9] dark:hover:bg-[#7DD6C9] dark:hover:text-slate-900"
              >
                <span>बाँकी सबै ३०८ धाराहरू देखाउनुहोस् (धारा ५१–३०८)</span>
                <ChevronDown className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: LAWYER PROBLEM FINDER */}
      {activeTab === 'problems' && (
        <div className="space-y-3">
          <div className="rounded-xl border border-teal-200 bg-teal-50/75 p-3.5 text-xs text-teal-950 dark:border-teal-800/60 dark:bg-teal-950/35 dark:text-teal-100">
            <strong>मलाई यो समस्या भयो → कुन धारा लाग्छ?</strong> तल आफ्नो अवस्था छान्नुहोस् वा माथि खोज्नुहोस्।
            हरेक कार्डमा <strong>लाग्ने संविधानका धारा, सम्बन्धित ऐन, रिट/कारबाही, कहाँ जाने र वकिलले अपनाउने कदम</strong> दिइएको छ।
          </div>

          <div className="grid gap-3">
            {matchedProblems.length > 0 ? (
              matchedProblems.map(renderProblemCard)
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                कुनै समस्या गाइड भेटिएन — खोज बाकस खाली गरेर सबै १६ गाइड हेर्नुहोस्।
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: PREAMBLE & 35 PARTS */}
      {activeTab === 'parts' && (
        <div className="space-y-4">
          <section className="rounded-2xl border border-[#005F56]/30 bg-white p-4 shadow-sm sm:p-5 dark:border-[#7DD6C9]/25 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-extrabold text-[#005F56] dark:text-[#7DD6C9]">
                  {NEPAL_PREAMBLE.titleNe} ({NEPAL_PREAMBLE.titleEn})
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  नेपालको संविधान २०७२ को मूल संकल्प
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  void copyText(`${NEPAL_PREAMBLE.titleNe}\n\n${NEPAL_PREAMBLE.textNe}\n\n${NEPAL_PREAMBLE.textEn}`, 'preamble')
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#005F56] dark:border-slate-700 dark:text-slate-200"
              >
                {copiedId === 'preamble' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedId === 'preamble' ? 'कपी भयो' : 'कपी'}</span>
              </button>
            </div>
            <p className="mt-3 select-text text-sm leading-relaxed text-slate-900 dark:text-slate-100">
              {NEPAL_PREAMBLE.textNe}
            </p>
            <p className="mt-3 select-text border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-300">
              {NEPAL_PREAMBLE.textEn}
            </p>
          </section>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {NEPAL_CONSTITUTION_PARTS.map((p) => (
              <button
                key={p.part}
                type="button"
                onClick={() => {
                  setSelectedPart(p.part);
                  setSearchQuery('');
                  setExpandedArticle(p.articleStart);
                  setActiveTab('articles');
                }}
                className="group rounded-xl border border-slate-200 bg-white p-3.5 text-left transition hover:-translate-y-0.5 hover:border-[#005F56] hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-[#7DD6C9]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded bg-[#005F56]/10 px-2 py-0.5 text-[11px] font-extrabold text-[#005F56] dark:bg-[#7DD6C9]/15 dark:text-[#7DD6C9]">
                    भाग {toNepaliDigits(p.part)}
                  </span>
                  <span className="font-mono text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    धारा {toNepaliDigits(p.articleStart)}–{toNepaliDigits(p.articleEnd)}
                  </span>
                </div>
                <h3 className="mt-2 font-display text-sm font-bold text-slate-900 group-hover:text-[#005F56] dark:text-white dark:group-hover:text-[#7DD6C9]">
                  {p.titleNe}
                </h3>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{p.titleEn}</p>
                <p className="mt-1.5 text-xs leading-snug text-slate-600 dark:text-slate-300">{p.summaryNe}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: 9 SCHEDULES */}
      {activeTab === 'schedules' && (
        <div className="grid gap-3 sm:grid-cols-2">
          {NEPAL_CONSTITUTION_SCHEDULES.map((sch) => (
            <section
              key={sch.schedule}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-lg bg-[#005F56] px-2.5 py-0.5 text-xs font-extrabold text-white dark:bg-[#0D7B70]">
                  अनुसूची {toNepaliDigits(sch.schedule)}
                </span>
                <span className="text-[11px] font-semibold text-teal-800 dark:text-teal-300">
                  सम्बन्धित: {sch.relatedArticles}
                </span>
              </div>
              <h3 className="mt-2 select-text font-display text-base font-bold text-slate-900 dark:text-white">
                {sch.titleNe}
              </h3>
              <p className="select-text text-xs font-medium text-slate-500 dark:text-slate-400">
                {sch.titleEn}
              </p>
              <p className="mt-2 select-text text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                {sch.summaryNe}
              </p>
              <ul className="mt-2.5 space-y-1 border-t border-slate-100 pt-2.5 text-xs text-slate-700 dark:border-slate-800 dark:text-slate-300">
                {sch.itemsNe.map((item, idx) => (
                  <li key={idx} className="select-text flex items-start gap-2">
                    <span className="mt-0.5 font-bold text-[#005F56] dark:text-[#7DD6C9]">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {/* TAB 5: BOOKMARKS */}
      {activeTab === 'saved' && (
        <div className="space-y-3">
          {savedArticles.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                अहिलेसम्म कुनै धारा सेभ गरिएको छैन।
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                आवश्यक धाराको बुकमार्क आइकनमा थिचेर यहाँ तुरुन्त खोल्न सेभ गर्नुहोस्।
              </p>
            </div>
          ) : (
            savedArticles.map((art) => renderArticleCard(art))
          )}
        </div>
      )}

      {/* Legal Disclaimer Footer */}
      <footer className="flex items-start gap-2.5 rounded-xl border border-amber-200/80 bg-amber-50/70 p-3 text-xs text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-100">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
        <div className="space-y-0.5 leading-relaxed">
          <p className="font-semibold">{NEPAL_CONSTITUTION_META.disclaimerNe}</p>
          <p className="text-[11px] opacity-85">{NEPAL_CONSTITUTION_META.disclaimerEn}</p>
        </div>
      </footer>
    </div>
  );
};
