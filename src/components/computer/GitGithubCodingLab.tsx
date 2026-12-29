import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Code2,
  Copy,
  GitBranch,
  HelpCircle,
  Play,
  RotateCcw,
  Search,
  Terminal,
  Trophy,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  CODING_CONCEPTS_CATALOG,
  GIT_CODING_QUIZ,
  GIT_COMMANDS_CATALOG,
  GIT_INTERVIEW_QA,
  GIT_STUDY_PAGES,
  type BiText,
  type BilingualDisplayMode,
  type GitCommandCategory,
} from '../../lib/gitGithubCodingData';
import {
  getVoiceState,
  speakTextHybrid,
  stopSpeaking,
  subscribeVoiceState,
  type VoicePlaybackState,
} from '../../lib/voiceAndAi';

type LabSection = 'pages' | 'commands' | 'coding' | 'interview' | 'quiz';

interface GitGithubCodingLabProps {
  initialLang?: 'ne' | 'en';
  onOpenCodingPlayground?: () => void;
}

interface SimEntry {
  id: string;
  cmd: string;
  output: string;
  explain: BiText;
}

const COMMAND_CATEGORIES: Array<{ id: 'all' | GitCommandCategory; label: BiText }> = [
  { id: 'all', label: { en: 'All', ne: 'सबै' } },
  { id: 'setup', label: { en: 'Setup', ne: 'सेटअप' } },
  { id: 'daily', label: { en: 'Daily Git', ne: 'दैनिक कमान्ड' } },
  { id: 'branch', label: { en: 'Branch & Merge', ne: 'ब्रान्च र मर्ज' } },
  { id: 'remote', label: { en: 'GitHub Remote', ne: 'GitHub रिमोट' } },
  { id: 'undo', label: { en: 'Undo & Safety', ne: 'गल्ती सच्याउने' } },
  { id: 'advanced', label: { en: 'Advanced', ne: 'एडभान्स' } },
  { id: 'github', label: { en: 'GitHub Tools', ne: 'GitHub सुविधा' } },
];

export const GitGithubCodingLab: React.FC<GitGithubCodingLabProps> = ({
  initialLang = 'ne',
  onOpenCodingPlayground,
}) => {
  const [displayMode, setDisplayMode] = useState<BilingualDisplayMode>('both');
  const [section, setSection] = useState<LabSection>('pages');
  const [pageIdx, setPageIdx] = useState<number>(0);
  const [zoomImage, setZoomImage] = useState<{ src: string; title: string } | null>(null);

  // Commands & simulator state
  const [cmdSearch, setCmdSearch] = useState('');
  const [cmdCategory, setCmdCategory] = useState<'all' | GitCommandCategory>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [termInput, setTermInput] = useState('');
  const [simHistory, setSimHistory] = useState<SimEntry[]>([
    {
      id: 'init-welcome',
      cmd: 'git status',
      output:
        'On branch main\nChanges not staged for commit:\n  modified:   README.md\n  new file:   src/App.tsx',
      explain: {
        en: 'Shows your current branch and which files are modified, staged, or untracked.',
        ne: 'तपाईं कुन ब्रान्चमा हुनुहुन्छ र कुन फाइल बदलियो वा नयाँ थपियो भनेर देखाउँछ।',
      },
    },
  ]);

  // Coding group filter
  const [codingGroup, setCodingGroup] = useState<'all' | 'core' | 'architecture' | 'languages'>('all');

  // Interview Q&A search
  const [qaSearch, setQaSearch] = useState('');

  // Quiz state
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  // Voice playback state
  const [voiceState, setVoiceState] = useState<VoicePlaybackState>(() => getVoiceState());
  useEffect(() => {
    const unsub = subscribeVoiceState(setVoiceState);
    return () => {
      unsub();
      stopSpeaking();
    };
  }, []);

  const showEn = displayMode === 'both' || displayMode === 'en';
  const showNe = displayMode === 'both' || displayMode === 'ne';
  const uiNe = displayMode === 'ne' || (displayMode === 'both' && initialLang === 'ne');

  const currentPage = GIT_STUDY_PAGES[pageIdx] || GIT_STUDY_PAGES[0];

  const handleCopy = (id: string, text: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(text).catch(() => undefined);
    }
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === id ? null : prev));
    }, 1500);
  };

  const handleSpeak = (activeId: string, text: BiText) => {
    if (voiceState.activeId === activeId && voiceState.isSpeaking) {
      stopSpeaking();
      return;
    }
    const lang = displayMode === 'en' ? 'en' : 'ne';
    const spokenText = displayMode === 'en' ? text.en : text.ne;
    void speakTextHybrid({
      text: spokenText,
      language: lang,
      activeId,
      voiceName: 'Kore',
    });
  };

  const filteredCommands = useMemo(() => {
    const q = cmdSearch.trim().toLowerCase();
    return GIT_COMMANDS_CATALOG.filter((item) => {
      if (cmdCategory !== 'all' && item.category !== cmdCategory) return false;
      if (!q) return true;
      return (
        item.command.toLowerCase().includes(q) ||
        item.syntax.toLowerCase().includes(q) ||
        item.whatItDoes.en.toLowerCase().includes(q) ||
        item.whatItDoes.ne.toLowerCase().includes(q) ||
        item.whenToUse.en.toLowerCase().includes(q) ||
        item.whenToUse.ne.toLowerCase().includes(q)
      );
    });
  }, [cmdSearch, cmdCategory]);

  const filteredCoding = useMemo(() => {
    if (codingGroup === 'all') return CODING_CONCEPTS_CATALOG;
    return CODING_CONCEPTS_CATALOG.filter((c) => c.group === codingGroup);
  }, [codingGroup]);

  const filteredQa = useMemo(() => {
    const q = qaSearch.trim().toLowerCase();
    if (!q) return GIT_INTERVIEW_QA;
    return GIT_INTERVIEW_QA.filter(
      (item) =>
        item.question.en.toLowerCase().includes(q) ||
        item.question.ne.toLowerCase().includes(q) ||
        item.answer.en.toLowerCase().includes(q) ||
        item.answer.ne.toLowerCase().includes(q) ||
        (item.command || '').toLowerCase().includes(q)
    );
  }, [qaSearch]);

  const runSimulatedCommand = (rawCmd: string) => {
    const cleaned = rawCmd.trim();
    if (!cleaned) return;
    const lower = cleaned.toLowerCase();
    const matched =
      GIT_COMMANDS_CATALOG.find((entry) => lower === entry.command.toLowerCase()) ||
      GIT_COMMANDS_CATALOG.find((entry) => lower.startsWith(entry.command.toLowerCase().split(' /')[0])) ||
      GIT_COMMANDS_CATALOG.find((entry) =>
        entry.command
          .toLowerCase()
          .split(/\s+/)
          .every((part) => lower.includes(part))
      );

    const entry: SimEntry = matched
      ? {
          id: `sim_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          cmd: cleaned,
          output: matched.simulatedOutput,
          explain: matched.whatItDoes,
        }
      : {
          id: `sim_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          cmd: cleaned,
          output:
            'Tip: Try git init, git status, git add ., git commit -m "msg", git branch, git switch, git merge, git push, git pull, git fetch, git stash, git revert, or git tag.',
          explain: {
            en: 'Command not in the quick simulator list. Click any command card below to try it immediately.',
            ne: 'यो कमान्ड सिम्युलेटर सूचीमा छैन। तलको कुनै पनि कमान्ड कार्डमा "Try" थिचेर चलाएर हेर्नुहोस्।',
          },
        };

    setSimHistory((prev) => [...prev.slice(-4), entry]);
    setTermInput('');
  };

  const quizScore = useMemo(() => {
    return GIT_CODING_QUIZ.reduce((acc, q) => {
      return acc + (quizAnswers[q.id] === q.correctIndex ? 1 : 0);
    }, 0);
  }, [quizAnswers]);

  const renderBi = (text: BiText, classNameEn = '', classNameNe = '') => (
    <div className="space-y-1">
      {showNe && <p className={classNameNe || 'text-sm text-slate-800 dark:text-slate-100 leading-relaxed'}>{text.ne}</p>}
      {showEn && (
        <p
          className={
            classNameEn ||
            (showNe
              ? 'text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed'
              : 'text-sm text-slate-800 dark:text-slate-100 leading-relaxed')
          }
        >
          {text.en}
        </p>
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-[#3E4947] dark:bg-[#191E1D]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#005F56] text-white dark:bg-[#7DD6C9] dark:text-[#003732]">
              <GitBranch className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
                {uiNe
                  ? 'Git, GitHub र कोडिङ पूर्ण गाइड (नेपाली + English)'
                  : 'Git, GitHub & Coding Complete Guide (English + नेपाली)'}
              </h2>
              <p className="mt-0.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                15 {uiNe ? 'हस्तलिखित नोट पेज' : 'Study Pages'} · 27 {uiNe ? 'Git/GitHub कमान्ड' : 'Commands'} ·{' '}
                {uiNe ? 'कोडिङ आधारभूत' : 'Coding Basics'} · 16 {uiNe ? 'अन्तर्वार्ता Q&A' : 'Interview Q&A'} ·{' '}
                {uiNe ? '१००% अफलाइन' : '100% Offline'}
              </p>
            </div>
          </div>

          {/* Language Display Toggle + Jump to Live Coding Playground */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-[#3E4947] dark:bg-[#232928]">
              {(
                [
                  { id: 'both', label: 'नेपाली + EN' },
                  { id: 'ne', label: 'नेपाली' },
                  { id: 'en', label: 'English' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDisplayMode(opt.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    displayMode === opt.id
                      ? 'bg-[#005F56] text-white dark:bg-[#7DD6C9] dark:text-[#003732]'
                      : 'text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {onOpenCodingPlayground && (
              <button
                type="button"
                onClick={onOpenCodingPlayground}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#005F56]/30 bg-[#005F56]/8 px-3 py-2 text-xs font-bold text-[#005F56] transition hover:bg-[#005F56] hover:text-white dark:border-[#7DD6C9]/40 dark:bg-[#7DD6C9]/10 dark:text-[#7DD6C9] dark:hover:bg-[#7DD6C9] dark:hover:text-[#003732]"
              >
                <Code2 className="h-3.5 w-3.5" />
                <span>{uiNe ? 'लाइभ कोडिङ अभ्यास' : 'Open Live Coding'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Section Tabs */}
        <div className="mt-4 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3 dark:border-[#2C3433]">
          {(
            [
              {
                id: 'pages',
                icon: BookOpen,
                label: uiNe ? '१५ पेज नोटबुक (चित्र + व्याख्या)' : '15-Page Study Book',
              },
              {
                id: 'commands',
                icon: Terminal,
                label: uiNe ? 'कमान्ड र टर्मिनल (कसको के काम?)' : 'Commands & Terminal Lab',
              },
              {
                id: 'coding',
                icon: Code2,
                label: uiNe ? 'कोडिङ र भाषाहरू (Basics)' : 'Coding & Languages',
              },
              {
                id: 'interview',
                icon: HelpCircle,
                label: uiNe ? 'अन्तर्वार्ता प्रश्न-उत्तर (१६)' : 'Interview Q&A (16)',
              },
              {
                id: 'quiz',
                icon: Trophy,
                label: uiNe ? 'क्विज अभ्यास (१०)' : 'Practice Quiz (10)',
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = section === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSection(tab.id)}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold transition ${
                  active
                    ? 'bg-[#005F56] text-white dark:bg-[#7DD6C9] dark:text-[#003732]'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#232928] dark:text-slate-200 dark:hover:bg-[#2D3534]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* =================================================================== */}
      {/* SECTION 1: 15-PAGE VISUAL STUDY BOOK + BILINGUAL EXPLANATIONS        */}
      {/* =================================================================== */}
      {section === 'pages' && (
        <div className="space-y-4">
          {/* Page Strip Selector */}
          <div className="rounded-2xl border border-slate-200 bg-white p-3 dark:border-[#3E4947] dark:bg-[#191E1D]">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-[#2C3433]">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                {uiNe
                  ? `पेज ${currentPage.pageNumber} / १५ — ${currentPage.title.ne}`
                  : `Page ${currentPage.pageNumber} of 15 — ${currentPage.title.en}`}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={pageIdx === 0}
                  onClick={() => setPageIdx((i) => Math.max(0, i - 1))}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-[#3E4947] dark:bg-[#232928] dark:text-slate-200"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>{uiNe ? 'अघिल्लो' : 'Prev'}</span>
                </button>
                <button
                  type="button"
                  disabled={pageIdx === GIT_STUDY_PAGES.length - 1}
                  onClick={() => setPageIdx((i) => Math.min(GIT_STUDY_PAGES.length - 1, i + 1))}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-[#005F56] px-2.5 py-1 text-xs font-bold text-white hover:bg-[#004A43] disabled:opacity-40 dark:bg-[#7DD6C9] dark:text-[#003732]"
                >
                  <span>{uiNe ? 'अर्को पेज' : 'Next'}</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {GIT_STUDY_PAGES.map((p, idx) => (
                <button
                  key={p.pageNumber}
                  type="button"
                  onClick={() => setPageIdx(idx)}
                  title={`${p.pageNumber}. ${p.title.en}`}
                  className={`min-h-[34px] min-w-[36px] rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                    idx === pageIdx
                      ? 'bg-[#005F56] text-white dark:bg-[#7DD6C9] dark:text-[#003732]'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#232928] dark:text-slate-300'
                  }`}
                >
                  {p.pageNumber}
                </button>
              ))}
            </div>
          </div>

          {/* Side-by-Side Original Handwritten Sheet + Complete Bilingual Guide */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-start">
            {/* Left: Handwritten Page Image */}
            <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-3 dark:border-[#3E4947] dark:bg-[#191E1D]">
              <div className="flex items-center justify-between gap-2 pb-2">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  {uiNe
                    ? `मूल अध्ययन नोटबुक · पेज ${currentPage.pageNumber}/१५`
                    : `Original Study Sheet · Page ${currentPage.pageNumber}/15`}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setZoomImage({
                      src: currentPage.imageUrl,
                      title: `Page ${currentPage.pageNumber}: ${currentPage.title.en}`,
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold text-[#005F56] hover:bg-slate-50 dark:border-[#3E4947] dark:text-[#7DD6C9]"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                  <span>{uiNe ? 'ठूलो हेर्नुहोस्' : 'Zoom'}</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() =>
                  setZoomImage({
                    src: currentPage.imageUrl,
                    title: `Page ${currentPage.pageNumber}: ${currentPage.title.en}`,
                  })
                }
                className="block w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-[#2C3433] dark:bg-[#121615]"
              >
                <img
                  src={currentPage.imageUrl}
                  alt={`Git and GitHub Page ${currentPage.pageNumber} — ${currentPage.title.en}`}
                  loading="lazy"
                  className="w-full h-auto object-contain"
                />
              </button>
            </div>

            {/* Right: Bilingual Explanation */}
            <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-5 dark:border-[#3E4947] dark:bg-[#191E1D]">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-[#2C3433]">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[#005F56] dark:text-[#7DD6C9]">
                    {uiNe ? `अध्याय ${currentPage.pageNumber}` : `Chapter ${currentPage.pageNumber}`} ·{' '}
                    {showNe ? currentPage.subtopic.ne : currentPage.subtopic.en}
                  </p>
                  <h3 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
                    {showNe && currentPage.title.ne}
                    {showNe && showEn && ' — '}
                    {showEn && currentPage.title.en}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    handleSpeak(`git_page_${currentPage.pageNumber}`, {
                      ne: `${currentPage.title.ne}। ${currentPage.summary.ne} ${currentPage.interviewTip.ne}`,
                      en: `${currentPage.title.en}. ${currentPage.summary.en} ${currentPage.interviewTip.en}`,
                    })
                  }
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-[#005F56] hover:text-[#005F56] dark:border-[#3E4947] dark:text-slate-200 dark:hover:border-[#7DD6C9] dark:hover:text-[#7DD6C9]"
                >
                  {voiceState.activeId === `git_page_${currentPage.pageNumber}` && voiceState.isSpeaking ? (
                    <>
                      <VolumeX className="h-4 w-4" />
                      <span>{uiNe ? 'रोक्नुहोस्' : 'Stop'}</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-4 w-4" />
                      <span>{uiNe ? 'आवाजमा सुन्नुहोस्' : 'Listen'}</span>
                    </>
                  )}
                </button>
              </div>

              {/* Summary */}
              <div className="rounded-xl bg-[#F4F8F7] p-3.5 dark:bg-[#202726]">
                {renderBi(
                  currentPage.summary,
                  'text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed',
                  'text-sm font-medium text-slate-900 dark:text-white leading-relaxed'
                )}
              </div>

              {/* Detailed Points */}
              <div className="space-y-4">
                {currentPage.points.map((pt, idx) => (
                  <div
                    key={idx}
                    className="space-y-2 border-b border-slate-100 pb-4 last:border-b-0 last:pb-0 dark:border-[#2C3433]"
                  >
                    <h4 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                      {showNe && pt.heading.ne}
                      {showNe && showEn && ' · '}
                      {showEn && (
                        <span className={showNe ? 'font-semibold text-[#005F56] dark:text-[#7DD6C9]' : ''}>
                          {pt.heading.en}
                        </span>
                      )}
                    </h4>
                    {renderBi(pt.explanation)}
                    {pt.command && (
                      <div className="mt-2 flex items-start justify-between gap-2 rounded-xl bg-slate-900 px-3.5 py-2.5 text-xs font-mono text-emerald-300">
                        <pre className="whitespace-pre-wrap break-words leading-relaxed">{pt.command}</pre>
                        <button
                          type="button"
                          onClick={() => handleCopy(`pt_${currentPage.pageNumber}_${idx}`, pt.command || '')}
                          className="shrink-0 rounded-lg bg-white/10 p-1.5 text-slate-200 hover:bg-white/20"
                          title="Copy command"
                        >
                          {copiedId === `pt_${currentPage.pageNumber}_${idx}` ? (
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Optional Comparison Table */}
              {currentPage.table && (
                <div className="space-y-2 pt-2">
                  <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {showNe ? currentPage.table.title.ne : currentPage.table.title.en}
                    {showNe && showEn ? ` (${currentPage.table.title.en})` : ''}
                  </h4>
                  <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-[#3E4947]">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 text-slate-800 dark:bg-[#232928] dark:text-slate-100">
                        <tr>
                          {currentPage.table.headers.map((h, i) => (
                            <th key={i} className="px-3 py-2 font-bold">
                              {showNe ? h.ne : h.en}
                              {showNe && showEn && h.ne !== h.en ? ` / ${h.en}` : ''}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-[#2C3433]">
                        {currentPage.table.rows.map((row, rIdx) => (
                          <tr key={rIdx} className="bg-white dark:bg-[#191E1D]">
                            {row.map((cell, cIdx) => (
                              <td
                                key={cIdx}
                                className={`px-3 py-2 align-top ${
                                  cIdx === 0
                                    ? 'font-bold text-slate-900 dark:text-white'
                                    : 'text-slate-700 dark:text-slate-300'
                                }`}
                              >
                                {showNe && <div>{cell.ne}</div>}
                                {showEn && (!showNe || cell.en !== cell.ne) && (
                                  <div className={showNe ? 'text-[11px] text-slate-500 dark:text-slate-400' : ''}>
                                    {cell.en}
                                  </div>
                                )}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Key Interview Tip */}
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 dark:border-amber-900/60 dark:bg-amber-950/30">
                <p className="text-xs font-extrabold text-amber-900 dark:text-amber-300 mb-1">
                  {uiNe ? 'मुख्य सम्झनुपर्ने कुरा (Interview Tip)' : 'Key Takeaway & Interview Tip'}
                </p>
                {renderBi(
                  currentPage.interviewTip,
                  'text-xs text-amber-900/90 dark:text-amber-200/90 leading-relaxed',
                  'text-xs sm:text-sm font-medium text-amber-950 dark:text-amber-100 leading-relaxed'
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* SECTION 2: COMMANDS & INTERACTIVE GIT TERMINAL SIMULATOR             */}
      {/* =================================================================== */}
      {section === 'commands' && (
        <div className="space-y-4">
          {/* Interactive Terminal Simulator */}
          <section className="rounded-2xl border border-slate-200 bg-slate-950 p-4 text-slate-100 dark:border-[#3E4947]">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Terminal className="h-4 w-4 text-emerald-400" />
                <h3 className="text-sm font-extrabold text-white">
                  {uiNe
                    ? 'अभ्यास Git टर्मिनल (कमान्ड चलाएर के हुन्छ हेर्नुहोस्)'
                    : 'Interactive Git Terminal Practice'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSimHistory([])}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-300 hover:bg-slate-700"
              >
                <RotateCcw className="h-3 w-3" />
                <span>{uiNe ? 'सफा गर्नुहोस्' : 'Clear'}</span>
              </button>
            </div>

            {/* Quick Click Commands */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {[
                'git init',
                'git status',
                'git add .',
                'git commit -m "feat: home"',
                'git branch feature/ui',
                'git switch -c feature/ui',
                'git merge feature/ui',
                'git push origin main',
                'git pull origin main',
                'git fetch origin',
                'git stash',
                'git revert a4f29c1',
                'git log --oneline',
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => runSimulatedCommand(preset)}
                  className="rounded-lg bg-slate-800 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-emerald-300 transition hover:bg-slate-700"
                >
                  $ {preset}
                </button>
              ))}
            </div>

            {/* Output History */}
            <div className="mt-3 max-h-60 space-y-2.5 overflow-y-auto rounded-xl bg-black/50 p-3 font-mono text-xs">
              {simHistory.length === 0 ? (
                <p className="text-slate-400">
                  {uiNe
                    ? 'माथिको कुनै कमान्ड थिच्नुहोस् वा तल टाइप गरी Enter थिच्नुहोस्...'
                    : 'Click any quick command above or type one below and press Enter...'}
                </p>
              ) : (
                simHistory.map((item) => (
                  <div key={item.id} className="space-y-1 border-b border-slate-800/80 pb-2 last:border-b-0 last:pb-0">
                    <div className="font-bold text-emerald-400">$ {item.cmd}</div>
                    <pre className="whitespace-pre-wrap text-slate-200 leading-relaxed">{item.output}</pre>
                    <div className="font-sans text-[11px] text-amber-300">
                      {showNe && <span>{item.explain.ne}</span>}
                      {showNe && showEn && <span> · </span>}
                      {showEn && <span className="text-sky-300">{item.explain.en}</span>}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Input Line */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runSimulatedCommand(termInput);
              }}
              className="mt-3 flex items-center gap-2"
            >
              <span className="font-mono text-sm font-bold text-emerald-400">$</span>
              <input
                type="text"
                value={termInput}
                onChange={(e) => setTermInput(e.target.value)}
                placeholder={
                  uiNe
                    ? 'जस्तै: git status, git push origin main, git stash...'
                    : 'Type a command e.g. git status, git push origin main...'
                }
                className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-xs text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 hover:bg-emerald-400"
              >
                <Play className="h-3.5 w-3.5" />
                <span>{uiNe ? 'चलाउनुहोस्' : 'Run'}</span>
              </button>
            </form>
          </section>

          {/* Search & Category Filter */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 dark:border-[#3E4947] dark:bg-[#191E1D]">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={cmdSearch}
                  onChange={(e) => setCmdSearch(e.target.value)}
                  placeholder={
                    uiNe
                      ? 'कुनै कमान्ड खोज्नुहोस् (जस्तै: push, merge, stash, revert)...'
                      : 'Search any command (e.g. push, merge, stash, revert)...'
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs sm:text-sm text-slate-900 focus:border-[#005F56] focus:bg-white focus:outline-none dark:border-[#3E4947] dark:bg-[#232928] dark:text-white"
                />
              </div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {filteredCommands.length} / {GIT_COMMANDS_CATALOG.length}{' '}
                {uiNe ? 'कमान्ड देखाइयो' : 'commands shown'}
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {COMMAND_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCmdCategory(cat.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    cmdCategory === cat.id
                      ? 'bg-[#005F56] text-white dark:bg-[#7DD6C9] dark:text-[#003732]'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#232928] dark:text-slate-300'
                  }`}
                >
                  {uiNe ? cat.label.ne : cat.label.en}
                </button>
              ))}
            </div>
          </div>

          {/* Commands Grid */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {filteredCommands.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5 dark:border-[#3E4947] dark:bg-[#191E1D]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-mono text-sm sm:text-base font-extrabold text-[#005F56] dark:text-[#7DD6C9]">
                      {item.command}
                    </h4>
                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {item.syntax} ·{' '}
                      <span
                        className={
                          item.safety === 'danger'
                            ? 'font-bold text-rose-600 dark:text-rose-400'
                            : item.safety === 'caution'
                              ? 'font-bold text-amber-700 dark:text-amber-400'
                              : 'text-emerald-700 dark:text-emerald-400'
                        }
                      >
                        {item.safety === 'danger'
                          ? uiNe
                            ? 'सावधानी (इतिहास बदल्छ)'
                            : 'Use with care'
                          : item.safety === 'caution'
                            ? uiNe
                              ? 'कोड बदल्छ'
                              : 'Modifies files'
                            : uiNe
                              ? 'सुरक्षित'
                              : 'Safe'}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => runSimulatedCommand(item.example.split('\n')[0])}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:border-[#005F56] hover:text-[#005F56] dark:border-[#3E4947] dark:text-slate-200"
                    >
                      {uiNe ? 'चलाएर हेर्नुहोस्' : 'Try'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(item.id, item.example)}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:text-[#005F56] dark:border-[#3E4947] dark:text-slate-300"
                      title="Copy example"
                    >
                      {copiedId === item.id ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {renderBi(item.whatItDoes)}

                <div className="text-xs text-slate-600 dark:text-slate-300 pt-1 border-t border-slate-100 dark:border-[#2C3433]">
                  <span className="font-bold text-slate-800 dark:text-slate-100">
                    {uiNe ? 'कहिले चलाउने: ' : 'When to use: '}
                  </span>
                  {showNe && <span>{item.whenToUse.ne}</span>}
                  {showNe && showEn && <span> · </span>}
                  {showEn && <span>{item.whenToUse.en}</span>}
                </div>

                <pre className="rounded-xl bg-slate-900 px-3 py-2 font-mono text-[11px] text-emerald-300 whitespace-pre-wrap break-words">
                  {item.example}
                </pre>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* SECTION 3: CODING BASICS & HOW EVERYTHING WORKS TOGETHER             */}
      {/* =================================================================== */}
      {section === 'coding' && (
        <div className="space-y-4">
          {/* End-to-End Flow Banner */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3 dark:border-[#3E4947] dark:bg-[#191E1D]">
            <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
              {uiNe
                ? 'कोडिङ + Git + GitHub कसरी सँगै काम गर्छ? (पूर्ण चक्र)'
                : 'How Coding + Git + GitHub Work Together'}
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-5">
              {[
                { step: '1', en: 'Write Code', ne: 'कोड लेख्ने', detail: 'HTML / TS / Python' },
                { step: '2', en: 'Stage Files', ne: 'तयार गर्ने', detail: 'git add .' },
                { step: '3', en: 'Save Snapshot', ne: 'कम्प्युटरमा सेभ', detail: 'git commit -m' },
                { step: '4', en: 'Upload to GitHub', ne: 'GitHub मा पठाउने', detail: 'git push origin main' },
                { step: '5', en: 'Auto Build & Live', ne: 'एप/वेब लाइभ', detail: 'GitHub Actions / Deploy' },
              ].map((item) => (
                <div
                  key={item.step}
                  className="rounded-xl border border-slate-200 bg-[#F4F8F7] p-3 dark:border-[#2C3433] dark:bg-[#202726]"
                >
                  <div className="text-[11px] font-bold text-[#005F56] dark:text-[#7DD6C9]">
                    {uiNe ? `चरण ${item.step}` : `Step ${item.step}`}
                  </div>
                  <div className="mt-0.5 text-sm font-extrabold text-slate-900 dark:text-white">
                    {showNe ? item.ne : item.en}
                  </div>
                  {showNe && showEn && (
                    <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">{item.en}</div>
                  )}
                  <div className="mt-1 font-mono text-[11px] text-slate-500 dark:text-slate-400">{item.detail}</div>
                </div>
              ))}
            </div>

            {/* Filter */}
            <div className="flex flex-wrap gap-1.5 pt-2">
              {(
                [
                  { id: 'all', en: 'All Topics', ne: 'सबै विषय' },
                  { id: 'core', en: 'Core Coding Concepts', ne: 'कोडिङका आधारभूत नियम' },
                  { id: 'architecture', en: 'Frontend · Backend · API · DB', ne: 'Frontend · Backend · API · DB' },
                  { id: 'languages', en: 'Programming Languages', ne: 'प्रोग्रामिङ भाषाहरू' },
                ] as const
              ).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setCodingGroup(g.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    codingGroup === g.id
                      ? 'bg-[#005F56] text-white dark:bg-[#7DD6C9] dark:text-[#003732]'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#232928] dark:text-slate-300'
                  }`}
                >
                  {uiNe ? g.ne : g.en}
                </button>
              ))}
            </div>
          </section>

          {/* Coding Concepts Cards */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {filteredCoding.map((concept) => (
              <article
                key={concept.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3 dark:border-[#3E4947] dark:bg-[#191E1D]"
              >
                <h4 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
                  {showNe && concept.title.ne}
                  {showNe && showEn && (
                    <span className="block text-xs font-semibold text-[#005F56] dark:text-[#7DD6C9] mt-0.5">
                      {concept.title.en}
                    </span>
                  )}
                  {!showNe && showEn && concept.title.en}
                </h4>

                {renderBi(concept.whatItIs)}

                <div className="rounded-xl bg-[#F4F8F7] p-3 dark:bg-[#202726]">
                  <p className="text-[11px] font-bold text-[#005F56] dark:text-[#7DD6C9] mb-1">
                    {uiNe ? 'सजिलो दैनिक उदाहरण (Real-Life Example)' : 'Easy Real-Life Analogy'}
                  </p>
                  {renderBi(
                    concept.realLifeExample,
                    'text-xs text-slate-600 dark:text-slate-300 leading-relaxed',
                    'text-xs sm:text-sm text-slate-800 dark:text-slate-100 leading-relaxed'
                  )}
                </div>

                {concept.codeSnippet && (
                  <div className="flex items-start justify-between gap-2 rounded-xl bg-slate-900 p-3 font-mono text-xs text-emerald-300">
                    <pre className="whitespace-pre-wrap break-words leading-relaxed">{concept.codeSnippet}</pre>
                    <button
                      type="button"
                      onClick={() => handleCopy(concept.id, concept.codeSnippet || '')}
                      className="shrink-0 rounded-lg bg-white/10 p-1.5 text-slate-200 hover:bg-white/20"
                      title="Copy code"
                    >
                      {copiedId === concept.id ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* SECTION 4: INTERVIEW Q&A (PAGES 13–15 BILINGUAL)                     */}
      {/* =================================================================== */}
      {section === 'interview' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-[#3E4947] dark:bg-[#191E1D]">
            <div className="relative max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={qaSearch}
                onChange={(e) => setQaSearch(e.target.value)}
                placeholder={
                  uiNe
                    ? 'कुनै प्रश्न खोज्नुहोस् (जस्तै: merge, rebase, fork, PR)...'
                    : 'Search interview questions (e.g. merge, rebase, fork, PR)...'
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs sm:text-sm text-slate-900 focus:border-[#005F56] focus:bg-white focus:outline-none dark:border-[#3E4947] dark:bg-[#232928] dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {filteredQa.map((qa) => (
              <article
                key={qa.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5 dark:border-[#3E4947] dark:bg-[#191E1D]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                      {showNe ? qa.question.ne : qa.question.en}
                    </h4>
                    {showNe && showEn && (
                      <p className="text-xs font-semibold text-[#005F56] dark:text-[#7DD6C9] mt-0.5">
                        {qa.question.en}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSpeak(qa.id, qa.answer)}
                    className="shrink-0 rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-[#005F56] hover:text-[#005F56] dark:border-[#3E4947] dark:text-slate-300"
                    title={uiNe ? 'सुन्नुहोस्' : 'Listen'}
                  >
                    {voiceState.activeId === qa.id && voiceState.isSpeaking ? (
                      <VolumeX className="h-4 w-4" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )}
                  </button>
                </div>

                {renderBi(qa.answer)}

                <div className="flex items-center justify-between pt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  <button
                    type="button"
                    onClick={() => {
                      setPageIdx(Math.max(0, qa.pageRef - 1));
                      setSection('pages');
                    }}
                    className="font-semibold text-[#005F56] hover:underline dark:text-[#7DD6C9]"
                  >
                    {uiNe ? `नोटबुक पेज ${qa.pageRef} हेर्नुहोस् →` : `View Study Page ${qa.pageRef} →`}
                  </button>
                  {qa.command && <code className="font-mono text-slate-700 dark:text-slate-200">{qa.command}</code>}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* SECTION 5: INTERACTIVE BILINGUAL QUIZ                                */}
      {/* =================================================================== */}
      {section === 'quiz' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4 dark:border-[#3E4947] dark:bg-[#191E1D]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-[#2C3433]">
              <div>
                <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                  {uiNe
                    ? 'Git, GitHub र कोडिङ अभ्यास क्विज (१० प्रश्न)'
                    : 'Git, GitHub & Coding Practice Quiz (10 Questions)'}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {uiNe
                    ? 'सबै प्रश्नको उत्तर छानेर "नतिजा जाँच्नुहोस्" थिच्नुहोस्।'
                    : 'Select an option for each question and submit to see full bilingual explanations.'}
                </p>
              </div>
              {quizSubmitted && (
                <div className="text-sm font-extrabold text-[#005F56] dark:text-[#7DD6C9]">
                  {uiNe ? `तपाईंको अङ्क: ${quizScore} / ${GIT_CODING_QUIZ.length}` : `Score: ${quizScore} / ${GIT_CODING_QUIZ.length}`}
                </div>
              )}
            </div>

            <div className="space-y-5">
              {GIT_CODING_QUIZ.map((q, qIdx) => {
                const picked = quizAnswers[q.id];
                return (
                  <div
                    key={q.id}
                    className="space-y-2.5 border-b border-slate-100 pb-4 last:border-b-0 last:pb-0 dark:border-[#2C3433]"
                  >
                    <div className="space-y-0.5">
                      <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                        {qIdx + 1}. {showNe ? q.question.ne : q.question.en}
                      </p>
                      {showNe && showEn && (
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300">{q.question.en}</p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {q.options.map((opt, optIdx) => {
                        const isSelected = picked === optIdx;
                        const isCorrect = optIdx === q.correctIndex;
                        let style =
                          'border-slate-200 bg-slate-50 text-slate-800 hover:border-[#005F56] dark:border-[#3E4947] dark:bg-[#232928] dark:text-slate-100';
                        if (quizSubmitted) {
                          if (isCorrect) {
                            style =
                              'border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-400 dark:bg-emerald-950/40 dark:text-emerald-200';
                          } else if (isSelected && !isCorrect) {
                            style =
                              'border-rose-500 bg-rose-50 text-rose-900 dark:border-rose-400 dark:bg-rose-950/40 dark:text-rose-200';
                          }
                        } else if (isSelected) {
                          style =
                            'border-[#005F56] bg-[#005F56]/10 text-[#005F56] dark:border-[#7DD6C9] dark:bg-[#7DD6C9]/15 dark:text-[#7DD6C9]';
                        }

                        return (
                          <button
                            key={optIdx}
                            type="button"
                            disabled={quizSubmitted}
                            onClick={() => setQuizAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                            className={`min-h-[42px] rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${style}`}
                          >
                            {showNe && <div>{opt.ne}</div>}
                            {showEn && (!showNe || opt.en !== opt.ne) && (
                              <div className={showNe ? 'text-[11px] opacity-80 mt-0.5' : ''}>{opt.en}</div>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {quizSubmitted && (
                      <div className="rounded-xl bg-[#F4F8F7] p-3 text-xs dark:bg-[#202726]">
                        <span className="font-bold text-[#005F56] dark:text-[#7DD6C9]">
                          {uiNe ? 'व्याख्या: ' : 'Explanation: '}
                        </span>
                        {showNe && <span className="text-slate-800 dark:text-slate-100">{q.explanation.ne}</span>}
                        {showNe && showEn && <span className="text-slate-400"> · </span>}
                        {showEn && <span className="text-slate-600 dark:text-slate-300">{q.explanation.en}</span>}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              {quizSubmitted ? (
                <>
                  <div className="inline-flex items-center gap-2 text-sm font-extrabold text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-5 w-5" />
                    <span>
                      {uiNe
                        ? `बधाई छ! तपाईंले ${GIT_CODING_QUIZ.length} मध्ये ${quizScore} सही मिलाउनुभयो।`
                        : `Great work! You scored ${quizScore} out of ${GIT_CODING_QUIZ.length}.`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setQuizAnswers({});
                      setQuizSubmitted(false);
                    }}
                    className="rounded-xl bg-[#005F56] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#004A43] dark:bg-[#7DD6C9] dark:text-[#003732]"
                  >
                    {uiNe ? 'फेरि क्विज खेल्नुहोस्' : 'Retake Quiz'}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  disabled={Object.keys(quizAnswers).length === 0}
                  onClick={() => setQuizSubmitted(true)}
                  className="rounded-xl bg-[#005F56] px-5 py-2.5 text-xs sm:text-sm font-extrabold text-white hover:bg-[#004A43] disabled:opacity-45 dark:bg-[#7DD6C9] dark:text-[#003732]"
                >
                  {uiNe ? 'नतिजा जाँच्नुहोस्' : 'Check Score & Explanations'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Image Zoom Lightbox */}
      {zoomImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6"
          onClick={() => setZoomImage(null)}
        >
          <div
            className="relative max-h-[92dvh] max-w-4xl w-full overflow-hidden rounded-2xl bg-white dark:bg-[#191E1D] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5 dark:border-[#3E4947]">
              <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                {zoomImage.title}
              </span>
              <button
                type="button"
                onClick={() => setZoomImage(null)}
                className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-[#232928]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-auto p-3 flex-1 bg-slate-100 dark:bg-[#111514]">
              <img
                src={zoomImage.src}
                alt={zoomImage.title}
                className="mx-auto max-w-full h-auto rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GitGithubCodingLab;
