import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  FileUp,
  Minus,
  Plus,
  Printer,
  Search,
  Volume2,
  X,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import { ALL_IN_ONE_BOOK_PAGES, type AllInOneBookItem } from '../lib/allInOneBookData';
import { speakTextHybrid } from '../lib/voiceAndAi';

type BookLangMode = 'all' | 'en' | 'ne' | 'ur';
const BOOKMARKS_KEY = 'mss_all_in_one_bookmarks_v1';

function loadBookmarks(): number[] {
  try {
    const raw = localStorage.getItem(BOOKMARKS_KEY);
    if (!raw) return [1];
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      return parsed.filter((n): n is number => typeof n === 'number' && n >= 1 && n <= ALL_IN_ONE_BOOK_PAGES.length);
    }
  } catch {
    // ignore storage errors
  }
  return [1];
}

export const AllInOneBookView: React.FC<{ onBack?: () => void; onOpenPdfUpload?: () => void }> = ({
  onBack,
  onOpenPdfUpload,
}) => {
  const { preferredLanguage, effectiveRole } = useSchool();
  const isNe = preferredLanguage === 'ne';
  const isUr = preferredLanguage === 'ur';
  const tr = (ne: string, en: string, ur: string) => (isUr ? ur : isNe ? ne : en);

  const [currentPageNum, setCurrentPageNum] = useState<number>(1);
  const [langMode, setLangMode] = useState<BookLangMode>('all');
  const [fontScale, setFontScale] = useState<number>(15);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [bookmarks, setBookmarks] = useState<number[]>(() => loadBookmarks());
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);

  const totalPages = ALL_IN_ONE_BOOK_PAGES.length;
  const page = ALL_IN_ONE_BOOK_PAGES[currentPageNum - 1] || ALL_IN_ONE_BOOK_PAGES[0];
  const isBookmarked = bookmarks.includes(page.pageNumber);

  const toggleBookmark = () => {
    setBookmarks((prev) => {
      const next = prev.includes(page.pageNumber)
        ? prev.filter((p) => p !== page.pageNumber)
        : [...prev, page.pageNumber].sort((a, b) => a - b);
      try {
        localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      return next;
    });
  };

  const handleSpeak = async (key: string, text: string, language: 'en' | 'ne' | 'ur') => {
    setSpeakingKey(key);
    try {
      await speakTextHybrid({ text, language, rate: 0.92, activeId: key });
    } finally {
      setSpeakingKey((cur) => (cur === key ? null : cur));
    }
  };

  const searchHits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const hits: Array<{ pageNumber: number; title: string; item: AllInOneBookItem }> = [];
    for (const p of ALL_IN_ONE_BOOK_PAGES) {
      for (const item of p.items) {
        const hay = `${item.symbol || ''} ${item.en} ${item.ne} ${item.ur} ${item.phonetic || ''}`.toLowerCase();
        if (hay.includes(q)) {
          hits.push({
            pageNumber: p.pageNumber,
            title: tr(p.titleNe, p.titleEn, p.titleUr),
            item,
          });
        }
      }
    }
    return hits.slice(0, 30);
  }, [searchQuery, isNe, isUr]);

  const handlePrintPdf = () => {
    window.print();
  };

  const showEn = langMode === 'all' || langMode === 'en';
  const showNe = langMode === 'all' || langMode === 'ne';
  const showUr = langMode === 'all' || langMode === 'ur';

  return (
    <div className="space-y-4">
      {/* Top Banner */}
      <div className="rounded-2xl bg-gradient-to-br from-sky-900 via-indigo-900 to-slate-900 text-white p-4 sm:p-5 border border-sky-700/40 shadow-sm print:hidden">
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
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-400/20 border border-emerald-300/30 px-2.5 py-0.5 text-[11px] font-bold text-emerald-200">
                <BookOpen className="w-3.5 h-3.5" />
                {tr('१००% अफलाइन किताब · १४ पृष्ठ', '100% Offline Built-In Book · 14 Pages', '۱۰۰٪ آف لائن کتاب · ۱۴ صفحات')}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold">
              {tr('१. अल इन वन बुक (EN · नेपाली · اردو)', '1. All in One Book (English · Nepali · Urdu)', '1. آل ان ون بک (انگریزی · نیپالی · اردو)')}
            </h1>
            <p className="text-xs text-sky-100/90">
              {tr(
                'एपमै स्थायी रूपमा राखिएको पूर्ण किताब — बिना इन्टर्नेट पढ्नुहोस्, आवाज सुन्नुहोस् र PDF को रूपमा प्रिन्ट/सेभ गर्नुहोस्।',
                'Built directly into the app — read offline page-by-page, tap any word to listen aloud, or print/save as PDF.',
                'ایپ کے اندر مکمل محفوظ کتاب — انٹرنیٹ کے بغیر پڑھیں، تلفظ سنیں یا بطور پی ڈی ایف پرنٹ اور محفوظ کریں۔'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 px-3.5 py-2 text-xs font-extrabold"
            >
              <Printer className="w-3.5 h-3.5" />
              {tr('PDF सेभ / प्रिन्ट', 'Save as PDF / Print', 'پی ڈی ایف / پرنٹ')}
            </button>
            {effectiveRole === 'parent' && onOpenPdfUpload && (
              <button
                type="button"
                onClick={onOpenPdfUpload}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 px-3 py-2 text-xs font-bold"
              >
                <FileUp className="w-3.5 h-3.5" />
                {tr('आफ्नो PDF फाइल राख्नुहोस्', 'Upload Own PDF', 'اپنی PDF اپ لوڈ کریں')}
              </button>
            )}
          </div>
        </div>

        {/* Chapter Quick-Jump Strip */}
        <div className="mt-3 pt-3 border-t border-white/15 flex items-center gap-1.5 overflow-x-auto pb-1">
          {ALL_IN_ONE_BOOK_PAGES.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setCurrentPageNum(p.pageNumber)}
              className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                currentPageNum === p.pageNumber
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              {p.pageNumber}. {isNe ? p.titleNe.split('(')[0].trim() : isUr ? p.titleUr.split('(')[0].trim() : p.titleEn.split('(')[0].trim()}
            </button>
          ))}
        </div>
      </div>

      {/* Toolbar: Search, Prev/Next, Languages, Zoom */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 flex flex-col gap-3 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCurrentPageNum((n) => Math.max(1, n - 1))}
              disabled={currentPageNum <= 1}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {tr('अघिल्लो', 'Prev', 'پچھلا')}
            </button>
            <span className="px-2 text-xs font-extrabold text-slate-700 dark:text-slate-200">
              {tr('पृष्ठ', 'Page', 'صفحہ')} {currentPageNum} / {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setCurrentPageNum((n) => Math.min(totalPages, n + 1))}
              disabled={currentPageNum >= totalPages}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
            >
              {tr('अर्को', 'Next', 'اگلا')}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={toggleBookmark}
              title={tr('बुकमार्क', 'Bookmark', 'بک مارک')}
              className={`rounded-xl border p-2 transition ${
                isBookmarked
                  ? 'border-amber-400 bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {isBookmarked ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={tr('किताबमा खोज्नुहोस्...', 'Search book...', 'کتاب میں تلاش...')}
                className="w-44 sm:w-56 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-8 pr-7 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-1.5 py-1">
              <button
                type="button"
                onClick={() => setFontScale((s) => Math.max(12, s - 1))}
                className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Decrease font size"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="text-[11px] font-bold w-8 text-center">{fontScale}px</span>
              <button
                type="button"
                onClick={() => setFontScale((s) => Math.min(24, s + 1))}
                className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Increase font size"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Language Toggle (Strictly English, Nepali, Urdu) */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
          {(
            [
              { id: 'all', label: tr('सबै ३ भाषा', 'All 3 Languages', 'تینوں زبانیں') },
              { id: 'en', label: 'English' },
              { id: 'ne', label: 'नेपाली' },
              { id: 'ur', label: 'اردو' },
            ] as Array<{ id: BookLangMode; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setLangMode(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                langMode === tab.id
                  ? 'bg-sky-700 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-sky-50 dark:hover:bg-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search Results Dropdown */}
        {searchQuery.trim() && (
          <div className="border-t border-slate-200 dark:border-slate-800 pt-2 max-h-52 overflow-y-auto space-y-1">
            {searchHits.length === 0 ? (
              <p className="text-xs text-slate-500 py-1">
                {tr('कुनै नतिजा भेटिएन।', 'No matching word found in this book.', 'کوئی نتیجہ نہیں ملا۔')}
              </p>
            ) : (
              searchHits.map((hit, i) => (
                <button
                  key={`${hit.pageNumber}-${hit.item.en}-${i}`}
                  type="button"
                  onClick={() => {
                    setCurrentPageNum(hit.pageNumber);
                    setSearchQuery('');
                  }}
                  className="w-full text-left rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs hover:border-sky-500 flex flex-wrap items-center justify-between gap-2"
                >
                  <span className="font-bold text-slate-900 dark:text-white">
                    {hit.item.symbol ? `${hit.item.symbol} · ` : ''}{hit.item.en} — {hit.item.ne}
                  </span>
                  <span className="text-[11px] font-semibold text-sky-700 dark:text-sky-300">
                    p.{hit.pageNumber} · {hit.title}
                  </span>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {/* Interactive Book Page */}
      <article className="rounded-3xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden shadow-md">
        <div className={`bg-gradient-to-r ${page.colorClass} text-white px-5 py-4 sm:px-7 sm:py-5`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-white/85">
              {tr(`अध्याय ${page.pageNumber} / ${totalPages}`, `Page ${page.pageNumber} of ${totalPages}`, `صفحہ ${page.pageNumber} / ${totalPages}`)}
            </span>
            <span dir="rtl" className="text-sm font-bold text-white/95" style={{ fontFamily: "'Noto Nastaliq Urdu', 'Noto Naskh Arabic', serif" }}>
              {page.titleUr}
            </span>
          </div>
          <h2 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
            {showEn ? page.titleEn : showNe ? page.titleNe : page.titleUr}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-white/90">
            {tr(page.subtitleNe, page.subtitleEn, page.subtitleUr)}
          </p>
        </div>

        <div className="p-4 sm:p-6">
          <div
            className={`grid gap-3 ${
              page.layout === 'list'
                ? 'grid-cols-1 md:grid-cols-2'
                : page.layout === 'alphabet'
                  ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                  : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
            }`}
          >
            {page.items.map((item, idx) => {
              const speakKey = `${page.id}-${idx}`;
              const isSpeaking = speakingKey === speakKey;
              return (
                <div
                  key={speakKey}
                  className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 p-3.5 flex flex-col justify-between gap-2 hover:border-sky-400 transition"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {item.accent && (
                        <span
                          className="h-7 w-7 shrink-0 rounded-full border border-slate-300 dark:border-slate-600 shadow-xs"
                          style={{ backgroundColor: item.accent }}
                          aria-hidden="true"
                        />
                      )}
                      {item.symbol && (
                        <span
                          className="font-display font-black text-sky-800 dark:text-sky-300 shrink-0"
                          style={{ fontSize: `${Math.round(fontScale * (page.layout === 'alphabet' ? 1.65 : 1.25))}px` }}
                        >
                          {item.symbol}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void handleSpeak(
                          speakKey,
                          langMode === 'ne' ? item.ne : langMode === 'ur' ? item.ur : item.en,
                          langMode === 'ne' ? 'ne' : langMode === 'ur' ? 'ur' : 'en'
                        )
                      }
                      aria-label={`Listen to ${item.en}`}
                      className={`shrink-0 rounded-lg p-1.5 transition print:hidden ${
                        isSpeaking
                          ? 'bg-sky-700 text-white'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:text-sky-700'
                      }`}
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="space-y-1">
                    {showEn && (
                      <p className="font-bold text-slate-900 dark:text-white leading-snug" style={{ fontSize: `${fontScale}px` }}>
                        {item.en}
                      </p>
                    )}
                    {showNe && (
                      <p className="font-medium text-slate-700 dark:text-slate-200 leading-snug" style={{ fontSize: `${Math.max(12, fontScale - 1)}px` }}>
                        {item.ne}
                      </p>
                    )}
                    {item.phonetic && showEn && showNe && (
                      <p className="text-[11px] font-semibold text-sky-700 dark:text-sky-300">
                        {item.phonetic}
                      </p>
                    )}
                    {showUr && (
                      <p
                        dir="rtl"
                        className="text-right font-medium text-emerald-800 dark:text-emerald-300 leading-relaxed"
                        style={{
                          fontSize: `${fontScale}px`,
                          fontFamily: "'Noto Nastaliq Urdu', 'Noto Naskh Arabic', serif",
                        }}
                      >
                        {item.ur}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {(page.noteEn || page.noteNe || page.noteUr) && (
            <div className="mt-5 rounded-2xl border border-amber-300/70 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40 p-4 space-y-1 text-xs sm:text-sm text-amber-950 dark:text-amber-100">
              {showEn && page.noteEn && <p className="font-semibold">{page.noteEn}</p>}
              {showNe && page.noteNe && <p>{page.noteNe}</p>}
              {showUr && page.noteUr && (
                <p dir="rtl" className="text-right" style={{ fontFamily: "'Noto Nastaliq Urdu', 'Noto Naskh Arabic', serif" }}>
                  {page.noteUr}
                </p>
              )}
            </div>
          )}
        </div>
      </article>

      {/* Bookmarks Footer */}
      {bookmarks.length > 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 flex flex-wrap items-center gap-2 print:hidden">
          <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
            <Bookmark className="w-3.5 h-3.5 text-amber-500" />
            {tr('बुकमार्क:', 'Bookmarks:', 'بک مارکس:')}
          </span>
          {bookmarks.map((bNum) => (
            <button
              key={bNum}
              type="button"
              onClick={() => setCurrentPageNum(bNum)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                currentPageNum === bNum
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-amber-100 dark:hover:bg-amber-950/50'
              }`}
            >
              {tr('पृष्ठ', 'Page', 'صفحہ')} {bNum}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
