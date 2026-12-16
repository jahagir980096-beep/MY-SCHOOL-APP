import React, { useState } from 'react';
import {
  ArrowRight,
  BookMarked,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  HelpCircle,
  Languages,
  Loader2,
  MessageSquareText,
  Search,
  Volume2,
  X,
} from 'lucide-react';
import { toNepaliDigits } from '../lib/nepalDateUtils';
import { translateOfflineFromDictionary } from '../lib/offlineDictionary';
import type { BookPartItem, PageStudyCompanionData } from '../lib/pageStudyCompanion';
import { speakTextHybrid } from '../lib/voiceAndAi';
import type { Book, StudyLanguage } from '../types';

interface BookStudyCompanionPanelProps {
  book: Book;
  pageNum: number;
  totalPages: number;
  parts: BookPartItem[];
  activePart: BookPartItem | null;
  companion: PageStudyCompanionData | null;
  isLoadingText: boolean;
  preferredLanguage: StudyLanguage;
  onJumpToPage: (page: number) => void;
  onOpenGrammarStudio: () => void;
  onAskTeacher: (question?: string) => void;
}

type CompanionTab = 'all' | 'qa' | 'words' | 'grammar';

export const BookStudyCompanionPanel: React.FC<BookStudyCompanionPanelProps> = ({
  book,
  pageNum,
  totalPages,
  parts,
  activePart,
  companion,
  isLoadingText,
  preferredLanguage,
  onJumpToPage,
  onOpenGrammarStudio,
  onAskTeacher,
}) => {
  const isNe = preferredLanguage === 'ne';
  const [activeTab, setActiveTab] = useState<CompanionTab>('all');
  const [wordQuery, setWordQuery] = useState('');
  const [quickMeaning, setQuickMeaning] = useState<{
    word: string;
    meaning: string;
    pronunciation: string;
    example: string;
    speakLang: StudyLanguage;
  } | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const activePartIdx = activePart
    ? parts.findIndex((p) => p.id === activePart.id)
    : -1;
  const prevPart = activePartIdx > 0 ? parts[activePartIdx - 1] : null;
  const nextPart =
    activePartIdx >= 0 && activePartIdx < parts.length - 1
      ? parts[activePartIdx + 1]
      : null;

  const handleSpeak = (id: string, text: string, lang: StudyLanguage) => {
    if (!text.trim()) return;
    setSpeakingId(id);
    void speakTextHybrid({
      text: text.trim(),
      language: lang,
      activeId: id,
    }).finally(() => {
      setSpeakingId((curr) => (curr === id ? null : curr));
    });
  };

  const handleQuickWordLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const term = wordQuery.trim();
    if (!term) return;
    const isDevanagari = /[\u0900-\u097F]/.test(term);
    const from: StudyLanguage = isDevanagari ? 'ne' : 'en';
    const to: StudyLanguage = isDevanagari ? 'en' : 'ne';
    const res = translateOfflineFromDictionary(term, from, to);
    setQuickMeaning({
      word: term,
      meaning: res.translatedText,
      pronunciation: res.pronunciation,
      example: res.exampleSentence,
      speakLang: from,
    });
  };

  const qaList = companion?.qaList || [];
  const wordMeanings = companion?.wordMeanings || [];
  const grammarPoints = companion?.grammarPoints || [];

  const showQa = activeTab === 'all' || activeTab === 'qa';
  const showWords = activeTab === 'all' || activeTab === 'words';
  const showGrammar = activeTab === 'all' || activeTab === 'grammar';

  return (
    <section
      aria-label={isNe ? 'पाठको प्रश्न–उत्तर, शब्द–अर्थ र व्याकरण' : 'Lesson Q&A, Word Meanings & Grammar'}
      className="no-print overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      {/* Top Header Strip */}
      <div className="border-b border-slate-200 bg-gradient-to-r from-indigo-50/90 via-white to-emerald-50/70 px-4 py-4 sm:px-6 dark:border-slate-800 dark:from-indigo-950/40 dark:via-slate-900 dark:to-emerald-950/30">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-2.5 py-1 text-xs font-bold text-white">
                <BookOpen className="h-3.5 w-3.5" />
                {activePart
                  ? isNe
                    ? `${activePart.labelNe} · पृष्ठ ${toNepaliDigits(pageNum)}/${toNepaliDigits(totalPages)}`
                    : `${activePart.labelEn} · Page ${pageNum}/${totalPages}`
                  : isNe
                    ? `पृष्ठ ${toNepaliDigits(pageNum)} / ${toNepaliDigits(totalPages)}`
                    : `Page ${pageNum} / ${totalPages}`}
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {isNe ? 'Offline सेभ भयो' : 'Saved Offline'}
              </span>
              {isLoadingText && (
                <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" />
                  {isNe ? 'पाठ पढिँदैछ...' : 'Reading page...'}
                </span>
              )}
            </div>

            <h2 className="mt-2 font-display text-base font-bold text-slate-900 sm:text-lg dark:text-white">
              {activePart
                ? `${activePart.title} — ${book.subjectName}`
                : `${book.title} (${book.subjectName})`}
            </h2>
            {companion?.summaryText && (
              <p className="mt-1 max-w-4xl text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
                {companion.summaryText}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() =>
              onAskTeacher(
                isNe
                  ? `${book.title} को पृष्ठ ${pageNum} (${activePart?.title || ''}) को प्रश्न–उत्तर र शब्दार्थ सरल भाषामा बुझाइदिनुहोस्।`
                  : `Explain Page ${pageNum} (${activePart?.title || ''}) of ${book.title} with simple Q&A and word meanings.`
              )
            }
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-800"
          >
            <MessageSquareText className="h-3.5 w-3.5" />
            <span>{isNe ? 'अध्यापकलाई सोध्नुहोस्' : 'Ask Teacher'}</span>
          </button>
        </div>

        {/* Clean Filter Tabs */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {(
            [
              {
                id: 'all' as const,
                labelNe: 'सबै हेर्नुहोस्',
                labelEn: 'Show All',
                count: qaList.length + wordMeanings.length + grammarPoints.length,
              },
              {
                id: 'qa' as const,
                labelNe: 'प्रश्न–उत्तर',
                labelEn: 'Q & A',
                count: qaList.length,
              },
              {
                id: 'words' as const,
                labelNe: 'शब्द र अर्थ',
                labelEn: 'Word Meanings',
                count: wordMeanings.length,
              },
              {
                id: 'grammar' as const,
                labelNe: 'पाठको व्याकरण',
                labelEn: 'Lesson Grammar',
                count: grammarPoints.length,
              },
            ]
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-indigo-600 bg-indigo-700 text-white shadow-sm'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <span>{isNe ? tab.labelNe : tab.labelEn}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 font-mono-num text-[10px] ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                  }`}
                >
                  {isNe ? toNepaliDigits(tab.count) : tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content Sections */}
      <div className="space-y-6 p-4 sm:p-6">
        {/* 1. QUESTIONS & ANSWERS (प्रश्न र उत्तर) */}
        {showQa && (
          <div>
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                  <HelpCircle className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900 sm:text-base dark:text-white">
                    {isNe ? 'प्रश्न र उत्तर (Questions & Answers)' : 'Questions & Answers (प्रश्न र उत्तर)'}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {isNe
                      ? `माथिको पृष्ठ ${toNepaliDigits(pageNum)} मा आधारित प्रश्न र सरल उत्तर`
                      : `Clear written questions and answers based on Page ${pageNum} above`}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {qaList.map((item, idx) => {
                const speakId = `qa_${item.id}`;
                const isSpeakingThis = speakingId === speakId;
                return (
                  <article
                    key={item.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4 transition-colors hover:border-blue-200 dark:border-slate-800 dark:bg-slate-950/50 dark:hover:border-blue-900/60"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 rounded-md bg-blue-100 px-2 py-0.5 text-[11px] font-bold text-blue-800 dark:bg-blue-950/70 dark:text-blue-300">
                          {isNe ? `प्रश्न ${toNepaliDigits(idx + 1)}` : `Q${idx + 1}`} ·{' '}
                          {isNe ? item.badgeNe : item.badgeEn}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleSpeak(
                              speakId,
                              `${item.question} ${item.answer}`,
                              item.speakLang
                            )
                          }
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors ${
                            isSpeakingThis
                              ? 'border-blue-600 bg-blue-700 text-white'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                          }`}
                          title={isNe ? 'प्रश्न र उत्तर सुन्नुहोस्' : 'Listen to Q&A'}
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          <span>{isNe ? 'सुन्नुहोस्' : 'Listen'}</span>
                        </button>
                      </div>

                      <p className="mt-2.5 text-sm font-bold leading-snug text-slate-900 dark:text-white">
                        {item.question}
                      </p>
                    </div>

                    <div className="mt-3 rounded-lg border border-emerald-200/80 bg-white px-3.5 py-2.5 dark:border-emerald-900/50 dark:bg-slate-900">
                      <span className="block text-[11px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                        {isNe ? 'उत्तर (Answer):' : 'Answer (उत्तर):'}
                      </span>
                      <p className="mt-1 text-xs leading-relaxed text-slate-800 sm:text-sm dark:text-slate-200">
                        {item.answer}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* 2. WORDS & MEANINGS (शब्द र अर्थ) */}
        {showWords && (
          <div className={showQa ? 'border-t border-slate-100 pt-6 dark:border-slate-800' : ''}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                  <Languages className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900 sm:text-base dark:text-white">
                    {isNe ? 'शब्द र अर्थ (Words & Meanings)' : 'Words & Meanings (शब्द र अर्थ)'}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {isNe
                      ? 'यो पृष्ठका मुख्य शब्दहरूको अर्थ तल हेर्नुहोस् वा कुनै पनि शब्द खोज्नुहोस्'
                      : 'Key words from this page with Nepali/English meanings, or look up any word instantly'}
                  </p>
                </div>
              </div>

              {/* Quick Offline Word Lookup */}
              <form
                onSubmit={handleQuickWordLookup}
                className="flex w-full items-center gap-1.5 sm:w-auto sm:min-w-[280px]"
              >
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={wordQuery}
                    onChange={(e) => setWordQuery(e.target.value)}
                    placeholder={
                      isNe ? 'कुनै शब्दको अर्थ खोज्नुहोस्...' : 'Type any word for meaning...'
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-7 text-xs text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  {wordQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setWordQuery('');
                        setQuickMeaning(null);
                      }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      aria-label="Clear search"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <button
                  type="submit"
                  className="rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                >
                  {isNe ? 'अर्थ हेर्नुहोस्' : 'Lookup'}
                </button>
              </form>
            </div>

            {quickMeaning && (
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50/90 px-4 py-3 dark:border-amber-800 dark:bg-amber-950/40">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">
                      {quickMeaning.word}
                    </span>
                    <span className="text-slate-400">→</span>
                    <span className="text-sm font-bold text-amber-800 dark:text-amber-300">
                      {quickMeaning.meaning}
                    </span>
                    {quickMeaning.pronunciation && (
                      <span className="rounded bg-white/80 px-2 py-0.5 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {quickMeaning.pronunciation}
                      </span>
                    )}
                  </div>
                  {quickMeaning.example && (
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                      {quickMeaning.example}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleSpeak(
                      `quick_${quickMeaning.word}`,
                      `${quickMeaning.word}. ${quickMeaning.meaning}`,
                      quickMeaning.speakLang
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-xs font-semibold text-amber-800 shadow-sm hover:bg-amber-100 dark:bg-slate-800 dark:text-amber-300"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>{isNe ? 'सुन्नुहोस्' : 'Listen'}</span>
                </button>
              </div>
            )}

            {wordMeanings.length > 0 ? (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {wordMeanings.map((wm, idx) => {
                  const speakId = `wm_${idx}_${wm.word}`;
                  return (
                    <div
                      key={`${wm.word}_${idx}`}
                      className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-2xs transition-colors hover:border-amber-300 dark:border-slate-800 dark:bg-slate-950/50 dark:hover:border-amber-800"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                          {wm.word}
                        </p>
                        <p className="mt-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
                          {wm.meaning}
                        </p>
                        {wm.pronunciation && (
                          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                            ({wm.pronunciation})
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSpeak(speakId, wm.word, wm.speakLang)}
                        className={`shrink-0 rounded-lg border p-1.5 transition-colors ${
                          speakingId === speakId
                            ? 'border-amber-600 bg-amber-600 text-white'
                            : 'border-slate-200 text-slate-500 hover:bg-amber-50 hover:text-amber-700 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800'
                        }`}
                        aria-label={`Listen to ${wm.word}`}
                        title={isNe ? 'उच्चारण सुन्नुहोस्' : 'Listen pronunciation'}
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400">
                {isNe
                  ? 'यो चित्रप्रधान पृष्ठ हो। माथिको किताबमा देखिएको कुनै पनि अङ्ग्रेजी वा नेपाली शब्द माथिको बक्समा लेखेर तुरुन्तै Offline अर्थ हेर्नुहोस्।'
                  : 'This is an illustrated page. Type any English or Nepali word you see above into the lookup box to hear and see its offline meaning.'}
              </div>
            )}
          </div>
        )}

        {/* 3. LESSON GRAMMAR (पाठको व्याकरण) */}
        {showGrammar && (
          <div className={showQa || showWords ? 'border-t border-slate-100 pt-6 dark:border-slate-800' : ''}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <GraduationCap className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900 sm:text-base dark:text-white">
                    {isNe ? 'पाठको व्याकरण (Lesson Grammar)' : 'Lesson Grammar (पाठको व्याकरण)'}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {isNe
                      ? 'यस पृष्ठमा प्रयोग भएका व्याकरणका नियम र उदाहरणहरू'
                      : 'Grammar patterns and rules spotted right on this page'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenGrammarStudio}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
              >
                <BookMarked className="h-3.5 w-3.5" />
                <span>{isNe ? 'पूरा ग्रामर खोल्नुहोस्' : 'Open Full Grammar Studio'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {grammarPoints.map((gp) => (
                <div
                  key={gp.id}
                  className="flex flex-col justify-between rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/20"
                >
                  <div>
                    <h4 className="font-display text-sm font-bold text-emerald-950 dark:text-emerald-200">
                      {isNe ? gp.tagNe : gp.tagEn}
                    </h4>

                    {gp.detectedWords.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {gp.detectedWords.map((w) => (
                          <span
                            key={w}
                            className="rounded-md border border-emerald-200 bg-white px-2 py-0.5 text-xs font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-300"
                          >
                            {w}
                          </span>
                        ))}
                      </div>
                    )}

                    <p className="mt-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                      {isNe ? gp.ruleNe : gp.ruleEn}
                    </p>
                  </div>

                  <div className="mt-3 rounded-lg bg-white/90 px-3 py-2 text-xs text-slate-800 dark:bg-slate-900/80 dark:text-slate-200">
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">
                      {isNe ? 'उदाहरण: ' : 'Example: '}
                    </span>
                    {gp.example}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Part 1 -> Part 2 -> Part 3 Quick Navigation Bar */}
      {(prevPart || nextPart) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/80 px-4 py-3 sm:px-6 dark:border-slate-800 dark:bg-slate-950/60">
          <div>
            {prevPart ? (
              <button
                type="button"
                onClick={() => onJumpToPage(prevPart.startPage)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>
                  {isNe
                    ? `अघिल्लो ${prevPart.labelNe}`
                    : `Previous ${prevPart.labelEn}`}
                </span>
              </button>
            ) : (
              <span className="text-xs text-slate-400">
                {isNe ? 'पहिलो पाठ' : 'First Part'}
              </span>
            )}
          </div>

          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {activePart
              ? isNe
                ? `${activePart.labelNe} (${toNepaliDigits(activePart.startPage)}–${toNepaliDigits(activePart.endPage)})`
                : `${activePart.labelEn} (Pages ${activePart.startPage}–${activePart.endPage})`
              : ''}
          </span>

          <div>
            {nextPart ? (
              <button
                type="button"
                onClick={() => onJumpToPage(nextPart.startPage)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-800"
              >
                <span>
                  {isNe
                    ? `अर्को ${nextPart.labelNe}`
                    : `Next ${nextPart.labelEn}`}
                </span>
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                {isNe ? '✓ अन्तिम पाठ' : '✓ Final Part'}
              </span>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
