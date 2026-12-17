import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import {
  PARENT_LOCK_MESSAGE_EN,
  PARENT_LOCK_MESSAGE_NE,
  SECURITY_RECOVERY_QUESTIONS,
  validateStrongPassword,
} from '../lib/securityEngine';

export const ParentAuthLockModal: React.FC = () => {
  const {
    parentLockModalOpen,
    parentLockReason,
    closeParentLockModal,
    exitStudentView,
    unlockParentWithGmail,
    upgradeLegacyParentSecurity,
    openParentRecoveryOnLogin,
    needsSecurityUpgrade,
    lockoutRemainingSeconds,
    account,
  } = useSchool();

  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [gmailSubmitting, setGmailSubmitting] = useState(false);
  const [unlockedOk, setUnlockedOk] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);

  // One-time Legacy Account Upgrade state (only shown if a very old account lacks a password hash)
  const [showLegacyUpgradeForm, setShowLegacyUpgradeForm] = useState(false);
  const [upgradeParentName, setUpgradeParentName] = useState('');
  const [upgradePassword, setUpgradePassword] = useState('');
  const [upgradePasswordConfirm, setUpgradePasswordConfirm] = useState('');
  const [upgradeQuestion, setUpgradeQuestion] = useState(SECURITY_RECOVERY_QUESTIONS[0].ne);
  const [upgradeAnswer, setUpgradeAnswer] = useState('');
  const [showUpgradeSecret, setShowUpgradeSecret] = useState(false);
  const [upgradedRecoveryCode, setUpgradedRecoveryCode] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    if (parentLockModalOpen) {
      setPasswordInput('');
      setShowPassword(false);
      setSubmitting(false);
      setGmailSubmitting(false);
      setUnlockedOk(false);
      setErrorMsg(null);
      setShowLegacyUpgradeForm(false);
      setUpgradeParentName(account?.parentName || 'Parent');
      setUpgradePassword('');
      setUpgradePasswordConfirm('');
      setUpgradeQuestion(SECURITY_RECOVERY_QUESTIONS[0].ne);
      setUpgradeAnswer('');
      setShowUpgradeSecret(false);
      setUpgradedRecoveryCode(null);
      setCopiedCode(false);
    }
  }, [parentLockModalOpen, needsSecurityUpgrade, account?.parentName]);

  const upgradePassEval = useMemo(
    () => (upgradePassword ? validateStrongPassword(upgradePassword, upgradeParentName) : null),
    [upgradePassword, upgradeParentName]
  );

  if (!parentLockModalOpen) return null;

  const isLockedOut = lockoutRemainingSeconds > 0;

  const handleGmailUnlock = async () => {
    if (gmailSubmitting || submitting) return;
    setGmailSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await unlockParentWithGmail();
      if (res.ok) {
        setUnlockedOk(true);
      } else {
        setErrorMsg(res.error || 'Gmail प्रमाणिकरण असफल भयो।');
        setShakeKey((k) => k + 1);
      }
    } finally {
      setGmailSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLockedOut || submitting) return;

    const cleaned = passwordInput.trim();
    if (!cleaned) {
      setErrorMsg('कृपया अभिभावक पासवर्ड हाल्नुहोस्।');
      setShakeKey((k) => k + 1);
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await exitStudentView(cleaned);
      if (res.ok) {
        setUnlockedOk(true);
        setPasswordInput('');
      } else {
        setErrorMsg(res.error || 'अभिभावक प्रमाणिकरण असफल भयो।');
        setShakeKey((k) => k + 1);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleLegacyUpgradeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);

    if (!upgradePassEval?.valid) {
      setErrorMsg(
        upgradePassEval?.errorsNe[0] ||
          'कृपया कम्तीमा ८ अक्षर र अंक भएको बलियो पासवर्ड बनाउनुहोस् (जस्तै: School@2083)।'
      );
      setShakeKey((k) => k + 1);
      return;
    }
    if (upgradePassword !== upgradePasswordConfirm) {
      setErrorMsg('दुवै पासवर्ड मिलेनन्। कृपया एकै पासवर्ड दुवै ठाउँमा लेख्नुहोस्।');
      setShakeKey((k) => k + 1);
      return;
    }
    if (upgradeAnswer.trim().length < 2) {
      setErrorMsg('कृपया सुरक्षा प्रश्नको उत्तर लेख्नुहोस् (भविष्यमा पासवर्ड रिकभर गर्न)।');
      setShakeKey((k) => k + 1);
      return;
    }

    setSubmitting(true);
    try {
      const res = await upgradeLegacyParentSecurity({
        parentName: upgradeParentName,
        parentPassword: upgradePassword,
        recoveryQuestion: upgradeQuestion,
        recoveryAnswer: upgradeAnswer,
      });
      if (!res.ok) {
        setErrorMsg(res.error || 'सुरक्षा सेटअप पूरा हुन सकेन।');
        setShakeKey((k) => k + 1);
        return;
      }
      setUpgradedRecoveryCode(res.recoveryCode || null);
      setUnlockedOk(true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCode = async () => {
    if (!upgradedRecoveryCode) return;
    try {
      await navigator.clipboard.writeText(upgradedRecoveryCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // ignore clipboard errors on restricted contexts
    }
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-[2px] overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="parent-lock-modal-title"
    >
      <div
        key={shakeKey}
        className={`my-auto w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900 ${
          errorMsg ? 'animate-error-shake' : 'animate-fade-slide'
        }`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-700 text-white">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="parent-lock-modal-title"
                className="font-display text-base font-bold text-slate-900 dark:text-white"
              >
                {showLegacyUpgradeForm && needsSecurityUpgrade
                  ? 'अभिभावक पासवर्ड सेटअप (Parent Password Setup)'
                  : 'अभिभावक अनुमति लक (Parent Lock)'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                MY SMART SCHOOL · Parent Password Security
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeParentLockModal}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
            aria-label="Close Parent Lock Modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Success Confirmation after Legacy Upgrade */}
        {upgradedRecoveryCode ? (
          <div className="mt-4 space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/30">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <p className="text-sm font-bold text-emerald-950 dark:text-emerald-200">
                    नयाँ अभिभावक पासवर्ड सुरक्षित रूपमा सेट भयो!
                  </p>
                  <p className="mt-1 text-xs text-emerald-800 dark:text-emerald-300">
                    तपाईंको पुरानो सबै डेटा सुरक्षित छ। तलको Recovery Code सुरक्षित ठाउँमा सेभ गर्नुहोस्।
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-center dark:border-blue-900/50 dark:bg-blue-950/30">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-400">
                One-Time Parent Recovery Code
              </p>
              <p className="mt-1.5 font-mono-num text-lg font-bold tracking-wider text-slate-900 dark:text-white select-all">
                {upgradedRecoveryCode}
              </p>
              <button
                type="button"
                onClick={() => void handleCopyCode()}
                className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50 dark:border-blue-800 dark:bg-slate-900 dark:text-blue-300"
              >
                {copiedCode ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Recovery Code कपी गर्नुहोस् (Copy)
                  </>
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={closeParentLockModal}
              className="w-full rounded-xl bg-blue-700 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
            >
              Parent Dashboard मा जानुहोस् (Continue)
            </button>
          </div>
        ) : showLegacyUpgradeForm && needsSecurityUpgrade ? (
          /* One-Time Legacy Account Upgrade Form (Password-Only, Nepali + English) */
          <form onSubmit={(e) => void handleLegacyUpgradeSubmit(e)} autoComplete="off" className="mt-4 space-y-3">
            <div className="rounded-xl border border-blue-200 bg-blue-50/80 p-3.5 text-xs text-blue-950 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-200">
              <p className="font-bold">
                पुरानो खाता अपग्रेड गर्नुहोस् (One-Time Password Setup)
              </p>
              <p className="mt-1 leading-relaxed">
                तपाईंको पुरानो खातामा अभिभावक पासवर्ड सेट गरिएको थिएन। तल आफ्नो बलियो पासवर्ड सेट गर्नुहोस् — तपाईंको पुरानो सबै डेटा पूर्ण सुरक्षित रहनेछ।
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                नयाँ अभिभावक पासवर्ड (कम्तीमा ८ अक्षर + अंक, जस्तै: School@2083)
              </label>
              <div className="relative">
                <input
                  type={showUpgradeSecret ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={upgradePassword}
                  onChange={(e) => {
                    setUpgradePassword(e.target.value);
                    setErrorMsg(null);
                  }}
                  placeholder="बलियो पासवर्ड बनाउनुहोस् (8+ chars)"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 pr-10 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShowUpgradeSecret((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  {showUpgradeSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {upgradePassEval && !upgradePassEval.valid && (
                <p className="mt-1 text-[11px] text-amber-700 dark:text-amber-400">
                  {upgradePassEval.errorsNe[0]}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                पासवर्ड पुनः लेख्नुहोस् (Confirm Password)
              </label>
              <input
                type={showUpgradeSecret ? 'text' : 'password'}
                autoComplete="new-password"
                value={upgradePasswordConfirm}
                onChange={(e) => {
                  setUpgradePasswordConfirm(e.target.value);
                  setErrorMsg(null);
                }}
                placeholder="पासवर्ड पुष्टि गर्नुहोस्"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                सुरक्षा प्रश्न (Password Recovery Question)
              </label>
              <select
                value={upgradeQuestion}
                onChange={(e) => setUpgradeQuestion(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {SECURITY_RECOVERY_QUESTIONS.map((q) => (
                  <option key={q.id} value={q.ne}>
                    {q.ne}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                सुरक्षा उत्तर (Recovery Answer)
              </label>
              <input
                type="text"
                value={upgradeAnswer}
                onChange={(e) => {
                  setUpgradeAnswer(e.target.value);
                  setErrorMsg(null);
                }}
                placeholder="जस्तै: काठमाडौँ / जनकपुर"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            {errorMsg && (
              <p className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{errorMsg}</span>
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={closeParentLockModal}
                className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
              >
                रद्द गर्नुहोस् (Cancel)
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ShieldCheck className="h-4 w-4" />
                )}
                <span>सेभ र अनलॉक गर्नुहोस् (Save &amp; Unlock)</span>
              </button>
            </div>
          </form>
        ) : (
          <>
            {/* Exact Required Nepali Lock Banner */}
            <div className="mt-4 rounded-xl border border-[#844229]/25 bg-[#FFECE6]/60 p-3.5 dark:border-[#FFB59C]/25 dark:bg-[#844229]/20">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#844229] dark:text-[#FFB59C]" />
                <div>
                  <p className="text-sm font-bold text-[#181C1B] dark:text-[#DFE3E1]">
                    {PARENT_LOCK_MESSAGE_NE}
                  </p>
                  <p className="mt-0.5 text-xs text-[#3E4947] dark:text-[#BDC9C6]">
                    {parentLockReason && parentLockReason !== PARENT_LOCK_MESSAGE_NE
                      ? parentLockReason
                      : PARENT_LOCK_MESSAGE_EN}
                  </p>
                </div>
              </div>
            </div>

            {/* 1-Tap Google / Gmail Parent Verification */}
            <div className="mt-4">
              <button
                type="button"
                disabled={gmailSubmitting || submitting}
                onClick={() => void handleGmailUnlock()}
                className="flex w-full min-h-[44px] items-center justify-center gap-2.5 rounded-xl bg-[#005F56] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs transition hover:bg-[#004E47] disabled:opacity-60 dark:bg-[#7DD6C9] dark:text-[#003732] dark:hover:bg-[#64C6B8]"
              >
                {gmailSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="currentColor" d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.47-1.71 4.31-5.27 4.31-3.17 0-5.76-2.63-5.76-5.89s2.59-5.89 5.76-5.89c1.81 0 3.01.77 3.7 1.43l2.52-2.43C16.77 4.1 14.69 3.2 12.17 3.2 7.21 3.2 3.2 7.21 3.2 12.5s4.01 9.3 8.97 9.3c5.18 0 8.61-3.64 8.61-8.77 0-.59-.07-1.05-.15-1.93z" />
                  </svg>
                )}
                <span>Gmail (Google) बाट अभिभावक अनलक गर्नुहोस्</span>
              </button>
              <div className="my-3.5 flex items-center gap-3 text-[11px] font-medium text-[#6E7977] dark:text-[#889390]">
                <span className="h-px flex-1 bg-[#BDC9C6]/70 dark:bg-[#3E4947]" />
                <span>वा अफलाइन पासवर्ड (OR OFFLINE PASSWORD)</span>
                <span className="h-px flex-1 bg-[#BDC9C6]/70 dark:bg-[#3E4947]" />
              </div>
            </div>

            {/* Brute-Force Lockout Notice */}
            {isLockedOut && (
              <div className="mt-3 flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>
                  सुरक्षा लक सक्रिय छ: कृपया{' '}
                  <strong className="font-mono-num">{lockoutRemainingSeconds}s</strong> पर्खनुहोस्।
                </span>
              </div>
            )}

            {/* Password-Only Verification Form */}
            <form onSubmit={(e) => void handleSubmit(e)} autoComplete="off" className="space-y-3.5">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  अभिभावक लगइन पासवर्ड (Enter Parent Password)
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    maxLength={80}
                    autoFocus
                    disabled={isLockedOut || submitting}
                    autoComplete="new-password"
                    value={passwordInput}
                    onChange={(e) => {
                      setPasswordInput(e.target.value);
                      setErrorMsg(null);
                    }}
                    placeholder="अभिभावक पासवर्ड लेख्नुहोस्"
                    className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {errorMsg && (
                <p className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{errorMsg}</span>
                </p>
              )}

              {unlockedOk && (
                <p className="animate-success-pop flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>अभिभावक प्रमाणिकरण सफल भयो (Verified)</span>
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={closeParentLockModal}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  रद्द गर्नुहोस् (Cancel)
                </button>
                <button
                  type="submit"
                  disabled={isLockedOut || submitting || !passwordInput.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="h-4 w-4" />
                  )}
                  <span>अनलक गर्नुहोस् (Unlock)</span>
                </button>
              </div>

              {/* Helpful Forgot Password Link */}
              <div className="border-t border-slate-100 pt-3 text-center dark:border-slate-800">
                {needsSecurityUpgrade ? (
                  <button
                    type="button"
                    onClick={() => {
                      setShowLegacyUpgradeForm(true);
                      setErrorMsg(null);
                    }}
                    className="text-xs font-semibold text-blue-700 hover:underline dark:text-blue-400"
                  >
                    नयाँ अभिभावक पासवर्ड सेट गर्नुहोस् (Upgrade Account)
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void openParentRecoveryOnLogin()}
                    className="text-xs font-semibold text-blue-700 hover:underline dark:text-blue-400"
                  >
                    पासवर्ड बिर्सनुभयो? (Forgot Password? → Parent Recovery)
                  </button>
                )}
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
