import React, { useState } from 'react';
import { ArrowLeft, BookOpen, Clock, Compass, Heart, Sparkles } from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import {
  FIVE_DAILY_PRAYERS,
  NAMAZ_STEP_BY_STEP,
  SPECIAL_NAMAZ_GUIDES,
  type NamazRecitationStep,
} from '../lib/namazAndKhutbahData';

type NamazTab = '5-prayers' | 'step-by-step' | 'witr' | 'janaza' | 'taraweeh' | 'jummah';

interface NamazGuideViewProps {
  onBack?: () => void;
}

export const NamazGuideView: React.FC<NamazGuideViewProps> = ({ onBack }) => {
  const { preferredLanguage } = useSchool();
  const isNe = preferredLanguage === 'ne';
  const isUr = preferredLanguage === 'ur';
  const tr = (ne: string, en: string, ur: string) => (isUr ? ur : isNe ? ne : en);

  const [tab, setTab] = useState<NamazTab>('5-prayers');
  const [showArabic, setShowArabic] = useState(true);
  const [showNepaliPron, setShowNepaliPron] = useState(true);

  const renderStepCard = (step: NamazRecitationStep) => (
    <div
      key={step.id}
      className="mss-glass-card rounded-2xl p-4 sm:p-5 space-y-3 border border-[#BDC9C6]/80 dark:border-[#3E4947]"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#005F56] text-xs font-extrabold text-white dark:bg-[#7DD6C9] dark:text-[#003732]">
            {step.stepNumber}
          </span>
          <h3 className="font-display text-sm sm:text-base font-bold text-[#181C1B] dark:text-white">
            {tr(step.postureNe, step.postureEn, step.postureUr)}
          </h3>
        </div>
        <span className="rounded-full bg-[#C87A14]/15 px-3 py-1 text-[11px] font-bold text-[#844229] dark:bg-[#F5B041]/20 dark:text-[#F5B041]">
          {isNe ? step.repeatNe : step.repeatEn}
        </span>
      </div>

      {showArabic && (
        <div
          dir="rtl"
          className="rounded-xl bg-[#005F56]/6 px-4 py-3 text-right text-xl sm:text-2xl leading-[2.1] text-[#003732] dark:bg-[#005F56]/25 dark:text-[#E6F7F4]"
          style={{ fontFamily: "'Amiri', 'Noto Naskh Arabic', serif" }}
        >
          {step.arabic}
        </div>
      )}

      {showNepaliPron && (
        <div className="rounded-xl border border-amber-300/60 bg-amber-50/90 px-3.5 py-2.5 dark:border-amber-700/50 dark:bg-amber-950/35">
          <p className="text-[11px] font-bold uppercase tracking-wide text-[#844229] dark:text-amber-300">
            नेपाली उच्चारण (पढ्ने तरिका)
          </p>
          <p className="mt-1 text-sm sm:text-base font-semibold leading-relaxed text-[#181C1B] dark:text-amber-50">
            {step.nepaliPronunciation}
          </p>
        </div>
      )}

      <div className="space-y-1.5 text-xs sm:text-sm text-[#3E4947] dark:text-[#BDC9C6]">
        <p>
          <strong className="text-[#005F56] dark:text-[#7DD6C9]">नेपाली अर्थ:</strong> {step.meaningNe}
        </p>
        <p dir="rtl" className="text-right font-medium text-[#181C1B] dark:text-[#DFE3E1]">
          <strong className="text-[#005F56] dark:text-[#7DD6C9]">اردو:</strong> {step.meaningUr}
        </p>
        <p>
          <strong className="text-[#005F56] dark:text-[#7DD6C9]">English:</strong> {step.meaningEn}
        </p>
      </div>
    </div>
  );

  const activeSpecial = SPECIAL_NAMAZ_GUIDES.find((g) => g.id === tab);

  const tabs: Array<{ id: NamazTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: '5-prayers', label: tr('५ टाइम नमाज', '5 Daily Prayers', '۵ وقت کی نماز'), icon: Clock },
    { id: 'step-by-step', label: tr('तरिका र सजदा', 'Steps & Sajda', 'طریقہ اور سجدہ'), icon: Compass },
    { id: 'witr', label: tr('वितरको नमाज', 'Witr', 'وتر'), icon: Sparkles },
    { id: 'janaza', label: tr('जनाजाको नमाज', 'Janaza', 'جنازہ'), icon: Heart },
    { id: 'taraweeh', label: tr('तरावीह', 'Taraweeh', 'تراویح'), icon: BookOpen },
    { id: 'jummah', label: tr('जुमाको खुतबा', 'Jummah Khutbah', 'خطبہ جمعہ'), icon: Sparkles },
  ];

  return (
    <div className="w-full space-y-5 animate-fade-slide">
      {/* Header */}
      <div className="rounded-3xl bg-gradient-to-br from-[#005F56] via-[#0D7A6F] to-[#003732] p-5 text-white shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-white hover:bg-white/25"
                aria-label="Back"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
            )}
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/25 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
                नेपाली उच्चारण सहित • اردو • English
              </span>
              <h1 className="mt-1 font-display text-xl sm:text-2xl font-extrabold">
                {tr('नमाज पढ्ने तरिका र जुमाको खुतबा', 'Complete Namaz Guide & Jummah Khutbah', 'نماز کا مکمل طریقہ اور خطبہ جمعہ')}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-bold">
            <button
              type="button"
              onClick={() => setShowNepaliPron((v) => !v)}
              className={`rounded-xl px-3 py-1.5 transition ${
                showNepaliPron ? 'bg-amber-300 text-[#003732]' : 'bg-white/15 text-white'
              }`}
            >
              {showNepaliPron ? '✓ नेपाली उच्चारण' : 'नेपाली उच्चारण'}
            </button>
            <button
              type="button"
              onClick={() => setShowArabic((v) => !v)}
              className={`rounded-xl px-3 py-1.5 transition ${
                showArabic ? 'bg-white text-[#005F56]' : 'bg-white/15 text-white'
              }`}
            >
              {showArabic ? '✓ Arabic' : 'Arabic'}
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mt-4 flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                tab === t.id
                  ? 'bg-white text-[#005F56]'
                  : 'bg-white/15 text-white hover:bg-white/25'
              }`}
            >
              <t.icon className="h-3.5 w-3.5" />
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 1. FIVE DAILY PRAYERS RAKAAT TABLE */}
      {tab === '5-prayers' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FIVE_DAILY_PRAYERS.map((p) => (
            <div key={p.id} className="mss-glass-card rounded-2xl p-4 space-y-3 border border-[#BDC9C6]/80 dark:border-[#3E4947]">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-extrabold text-[#005F56] dark:text-[#7DD6C9]">
                  {tr(p.nameNe, p.nameEn, p.nameUr)}
                </h2>
                <span className="rounded-full bg-[#005F56] px-2.5 py-1 text-xs font-bold text-white dark:bg-[#7DD6C9] dark:text-[#003732]">
                  {p.totalRakaat} {tr('रिकात', 'Rakaat', 'رکعت')}
                </span>
              </div>
              <p className="text-xs text-[#3E4947] dark:text-[#BDC9C6]">{isNe ? p.timeNe : p.timeEn}</p>
              <div className="grid grid-cols-2 gap-1.5 text-xs">
                <div className="rounded-lg bg-[#EBEFED] px-2.5 py-1.5 dark:bg-[#262B2A]">
                  <span className="block text-[10px] text-[#6F7977]">पहिले सुन्नत</span>
                  <strong>{p.sunnatBefore}</strong>
                </div>
                <div className="rounded-lg bg-[#005F56]/10 px-2.5 py-1.5 dark:bg-[#005F56]/30">
                  <span className="block text-[10px] text-[#005F56] dark:text-[#7DD6C9]">फर्ज (Farz)</span>
                  <strong>{p.farz}</strong>
                </div>
                <div className="rounded-lg bg-[#EBEFED] px-2.5 py-1.5 dark:bg-[#262B2A]">
                  <span className="block text-[10px] text-[#6F7977]">पछिको सुन्नत</span>
                  <strong>{p.sunnatAfter}</strong>
                </div>
                <div className="rounded-lg bg-[#EBEFED] px-2.5 py-1.5 dark:bg-[#262B2A]">
                  <span className="block text-[10px] text-[#6F7977]">नफिल / वितर</span>
                  <strong>{p.witr ? `${p.witr} · ${p.nafl}` : p.nafl}</strong>
                </div>
              </div>
              <p className="text-xs font-medium text-[#181C1B] dark:text-[#DFE3E1]">
                {tr(p.summaryNe, p.summaryEn, p.summaryUr)}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* 2. STEP-BY-STEP POSTURES & SAJDA */}
      {tab === 'step-by-step' && (
        <div className="space-y-4">
          {NAMAZ_STEP_BY_STEP.map(renderStepCard)}
        </div>
      )}

      {/* 3. SPECIAL NAMAZ & JUMMAH KHUTBAH */}
      {activeSpecial && (
        <div className="space-y-4">
          <div className="mss-glass-card rounded-2xl p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#005F56] dark:text-[#7DD6C9]">
                {tr(activeSpecial.titleNe, activeSpecial.titleEn, activeSpecial.titleUr)}
              </h2>
              <span className="rounded-full bg-[#C87A14]/15 px-3 py-1 text-xs font-bold text-[#844229] dark:bg-[#F5B041]/20 dark:text-[#F5B041]">
                {activeSpecial.rakaatBadge}
              </span>
            </div>
            <p className="text-sm text-[#181C1B] dark:text-[#DFE3E1]">{activeSpecial.introNe}</p>
            <p dir="rtl" className="text-right text-sm text-[#3E4947] dark:text-[#BDC9C6]">
              {activeSpecial.introUr}
            </p>
            <p className="text-xs text-[#3E4947] dark:text-[#BDC9C6]">{activeSpecial.introEn}</p>
          </div>
          {activeSpecial.steps.map(renderStepCard)}
        </div>
      )}
    </div>
  );
};
