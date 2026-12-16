import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
  Upload,
  UserCheck,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import { BrandLogo } from './BrandLogo';
import {
  SECURITY_RECOVERY_QUESTIONS,
  validateStrongPassword,
} from '../lib/securityEngine';
import { APP_INFO } from '../lib/appInfo';
import {
  NEPALI_CLASS_NUMBERS,
  normalizeClassLabelForUi,
  toNepaliClassLabel,
} from '../lib/classroomLogic';
import type { OfflineBackupPayload } from '../types';

type LoginPortalTab = 'child' | 'parent';
type RecoveryMethod = 'security_question' | 'recovery_code';

const STRENGTH_BAR_STYLES: Record<'weak' | 'fair' | 'good' | 'strong', string> = {
  weak: 'bg-rose-500',
  fair: 'bg-amber-500',
  good: 'bg-sky-600',
  strong: 'bg-emerald-600',
};

const STRENGTH_LABELS: Record<'weak' | 'fair' | 'good' | 'strong', string> = {
  weak: 'कमजोर (Weak)',
  fair: 'सामान्य (Fair)',
  good: 'राम्रो (Good)',
  strong: 'बलियो (Strong)',
};

export const AuthScreen: React.FC = () => {
  const {
    account,
    needsInitialSetup,
    needsSecurityUpgrade,
    authScreenIntent,
    clearAuthScreenIntent,
    activeStudent,
    setupOfflineAccount,
    completePendingSetupEntry,
    upgradeLegacyParentSecurity,
    loginAsParent,
    loginAsStudent,
    recoverParentAccount,
    resetDeviceToFreshSetup,
    restoreBackup,
    lockoutRemainingSeconds,
    showToast,
  } = useSchool();

  // ---- Portal Tabs ----
  const [portalTab, setPortalTab] = useState<LoginPortalTab>(
    authScreenIntent === 'recovery' ? 'parent' : 'child'
  );
  const [showRecoveryView, setShowRecoveryView] = useState(authScreenIntent === 'recovery');
  const [showLegacyUpgradeView, setShowLegacyUpgradeView] = useState(false);

  useEffect(() => {
    if (authScreenIntent === 'recovery') {
      setPortalTab('parent');
      setShowRecoveryView(true);
      clearAuthScreenIntent();
    }
  }, [authScreenIntent, clearAuthScreenIntent]);

  // ---- Parent Login State (Password-Only, ZERO pre-filled credentials!) ----
  const [parentPassword, setParentPassword] = useState('');
  const [showParentPassword, setShowParentPassword] = useState(false);
  const [parentError, setParentError] = useState<string | null>(null);
  const [parentShakeKey, setParentShakeKey] = useState(0);
  const [parentSubmitting, setParentSubmitting] = useState(false);
  const [parentSuccess, setParentSuccess] = useState(false);

  // ---- Child Login State (1-Tap Child Learning Mode — No PIN needed) ----
  const [childSubmitting, setChildSubmitting] = useState(false);

  // ---- First-Time Parent Setup State (Password-Only) ----
  const [setupParentName, setSetupParentName] = useState('');
  const [setupStudentName, setSetupStudentName] = useState('');
  const [setupClassLevel, setSetupClassLevel] = useState('कक्षा १');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupPasswordConfirm, setSetupPasswordConfirm] = useState('');
  const [showSetupPass, setShowSetupPass] = useState(false);
  const [setupQuestion, setSetupQuestion] = useState(SECURITY_RECOVERY_QUESTIONS[0].ne);
  const [setupAnswer, setSetupAnswer] = useState('');
  const [setupAutoLock, setSetupAutoLock] = useState(10);
  const [setupError, setSetupError] = useState<string | null>(null);
  const [setupSubmitting, setSetupSubmitting] = useState(false);
  const [createdRecoveryCode, setCreatedRecoveryCode] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // ---- Secure Recovery State (Security Question & Recovery Code ONLY) ----
  const [recoveryMethod, setRecoveryMethod] = useState<RecoveryMethod>('security_question');
  const [recoveryProof, setRecoveryProof] = useState('');
  const [recoveryNewPassword, setRecoveryNewPassword] = useState('');
  const [recoveryNewPasswordConfirm, setRecoveryNewPasswordConfirm] = useState('');
  const [showRecoveryPass, setShowRecoveryPass] = useState(false);
  const [recoveryError, setRecoveryError] = useState<string | null>(null);
  const [recoverySuccessMsg, setRecoverySuccessMsg] = useState<string | null>(null);
  const [recoveryNewCodeIssued, setRecoveryNewCodeIssued] = useState<string | null>(null);
  const [recoverySubmitting, setRecoverySubmitting] = useState(false);

  // ---- Fresh Device Setup / New User Reset State (Requires Current Parent Password) ----
  const [showFreshResetBox, setShowFreshResetBox] = useState(false);
  const [freshResetPassword, setFreshResetPassword] = useState('');
  const [freshResetError, setFreshResetError] = useState<string | null>(null);
  const [freshResetSubmitting, setFreshResetSubmitting] = useState(false);

  const backupInputRef = useRef<HTMLInputElement | null>(null);

  const passwordEval = useMemo(
    () => validateStrongPassword(setupPassword, setupParentName),
    [setupPassword, setupParentName]
  );

  const recoveryPassEval = useMemo(
    () =>
      recoveryNewPassword.trim()
        ? validateStrongPassword(recoveryNewPassword, account?.parentName)
        : null,
    [recoveryNewPassword, account?.parentName]
  );

  const handleCopyRecoveryCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      showToast('रिकभरी कोड कपी गर्न म्यानुअल रूपमा सेलेक्ट गर्नुहोस्।');
    }
  };

  const handleFirstTimeSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSetupError(null);

    if (setupParentName.trim().length < 2) {
      setSetupError('कृपया अभिभावकको पूरा नाम लेख्नुहोस्।');
      return;
    }
    if (!passwordEval.valid) {
      setSetupError(passwordEval.errorsNe[0] || passwordEval.errors[0]);
      return;
    }
    if (setupPassword !== setupPasswordConfirm) {
      setSetupError('दुवै लगइन पासवर्ड मिलेनन्। कृपया पुनः जाँच गर्नुहोस्।');
      return;
    }
    if (setupAnswer.trim().length < 2) {
      setSetupError('सुरक्षा रिकभरी प्रश्नको उत्तर कम्तीमा २ अक्षरको लेख्नुहोस्।');
      return;
    }

    setSetupSubmitting(true);
    try {
      const res =
        showLegacyUpgradeView && needsSecurityUpgrade
          ? await upgradeLegacyParentSecurity({
              parentName: setupParentName.trim() || account?.parentName || 'Parent',
              parentPassword: setupPassword,
              recoveryQuestion: setupQuestion,
              recoveryAnswer: setupAnswer.trim(),
              autoLockMinutes: setupAutoLock,
            })
          : await setupOfflineAccount({
              parentName: setupParentName.trim(),
              parentPassword: setupPassword,
              studentName: setupStudentName.trim() || 'Student',
              classLevel: setupClassLevel,
              academicYear: '2083 BS (2026-2027)',
              recoveryQuestion: setupQuestion,
              recoveryAnswer: setupAnswer.trim(),
              autoLockMinutes: setupAutoLock,
              deferEnter: true,
            });
      if (!res.ok) {
        setSetupError(res.error || 'खाता सेटअप गर्न सकिएन।');
      } else {
        setShowLegacyUpgradeView(false);
        if (res.recoveryCode) {
          setCreatedRecoveryCode(res.recoveryCode);
        } else {
          completePendingSetupEntry();
        }
      }
    } finally {
      setSetupSubmitting(false);
    }
  };

  const handleParentLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lockoutRemainingSeconds > 0 || parentSubmitting) return;
    setParentError(null);

    const cleaned = parentPassword.trim();
    if (!cleaned) {
      setParentError('कृपया अभिभावक लगइन पासवर्ड लेख्नुहोस्।');
      setParentShakeKey((k) => k + 1);
      return;
    }

    setParentSubmitting(true);
    try {
      const res = await loginAsParent(cleaned);
      if (res.ok) {
        setParentSuccess(true);
        setParentPassword('');
      } else {
        setParentError(res.error || 'गलत पासवर्ड! कृपया पुनः प्रयास गर्नुहोस्।');
        setParentShakeKey((k) => k + 1);
      }
    } finally {
      setParentSubmitting(false);
    }
  };

  const handleChildLoginSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setChildSubmitting(true);
    try {
      await loginAsStudent();
    } finally {
      setChildSubmitting(false);
    }
  };

  const handleRecoverySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryError(null);
    setRecoverySuccessMsg(null);
    setRecoveryNewCodeIssued(null);

    if (!recoveryProof.trim()) {
      setRecoveryError(
        recoveryMethod === 'recovery_code'
          ? 'कृपया One-Time Recovery Code लेख्नुहोस्।'
          : 'कृपया सुरक्षा प्रश्नको उत्तर लेख्नुहोस्।'
      );
      return;
    }

    if (!recoveryNewPassword.trim()) {
      setRecoveryError('कृपया नयाँ बलियो पासवर्ड लेख्नुहोस्।');
      return;
    }
    if (recoveryPassEval && !recoveryPassEval.valid) {
      setRecoveryError(recoveryPassEval.errorsNe[0] || recoveryPassEval.errors[0]);
      return;
    }
    if (recoveryNewPassword !== recoveryNewPasswordConfirm) {
      setRecoveryError('नयाँ पासवर्ड र कन्फर्म पासवर्ड मिलेनन्। कृपया पुनः जाँच गर्नुहोस्।');
      return;
    }

    setRecoverySubmitting(true);
    try {
      const res = await recoverParentAccount({
        method: recoveryMethod,
        proof: recoveryProof.trim(),
        newPassword: recoveryNewPassword.trim(),
      });
      if (!res.ok) {
        setRecoveryError(res.error || 'रिकभरी असफल भयो।');
      } else {
        setRecoverySuccessMsg('अभिभावक पासवर्ड सुरक्षित रूपमा अपडेट भयो! अब नयाँ पासवर्डबाट लगइन गर्नुहोस्।');
        if (res.newRecoveryCode) {
          setRecoveryNewCodeIssued(res.newRecoveryCode);
        }
        setRecoveryProof('');
        setRecoveryNewPassword('');
        setRecoveryNewPasswordConfirm('');
      }
    } finally {
      setRecoverySubmitting(false);
    }
  };

  const handleRestoreBackupFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as OfflineBackupPayload;
      if (!parsed || !Array.isArray(parsed.books)) {
        throw new Error('Invalid MY SMART SCHOOL backup JSON file.');
      }
      const res = await restoreBackup(parsed);
      showToast(`ब्याकअप रिस्टोर भयो (${res.booksRestored} किताबहरू)।`);
    } catch (err) {
      setSetupError(err instanceof Error ? err.message : 'ब्याकअप फाइल रिस्टोर गर्न सकिएन।');
    } finally {
      if (backupInputRef.current) backupInputRef.current.value = '';
    }
  };

  // ============================================================================
  // VIEW 1: FIRST-TIME PARENT ACCOUNT SETUP (Password-Only, Zero Dummy Passwords)
  // ============================================================================
  if (needsInitialSetup || showLegacyUpgradeView || createdRecoveryCode) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] px-4 py-8 text-slate-900 dark:bg-[#0B1120] dark:text-slate-100">
        <div className="mx-auto max-w-4xl animate-fade-slide">
          {/* Brand Header */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <BrandLogo size="lg" framed />
              <div>
                <h1 className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                  MY SMART SCHOOL
                </h1>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  नेपाल पाठ्यक्रम · कक्षा १–कक्षा १० अध्ययन संस्करण
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                पहिलो पटक अभिभावक सेटअप
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                One-Time Parent Password Setup
              </p>
            </div>
          </div>

          {createdRecoveryCode ? (
            <div className="mx-auto max-w-lg rounded-2xl border border-emerald-200 bg-white p-7 shadow-sm dark:border-emerald-900/60 dark:bg-slate-900">
              <div className="animate-success-pop flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <h2 className="mt-4 font-display text-xl font-bold text-slate-900 dark:text-white">
                अभिभावक खाता सुरक्षित रूपमा तयार भयो!
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                कृपया यो <strong>One-Time Recovery Code</strong> सुरक्षित डायरीमा टिपेर राख्नुहोस्। भविष्यमा
                पासवर्ड बिर्सनुभयो भने यही कोडबाट पासवर्ड रिसेट गर्न सकिन्छ।
              </p>

              <div className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 dark:border-slate-700 dark:bg-slate-800">
                <code className="font-mono-num text-base font-bold tracking-wider text-blue-800 dark:text-blue-300">
                  {createdRecoveryCode}
                </code>
                <button
                  type="button"
                  onClick={() => void handleCopyRecoveryCode(createdRecoveryCode)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
                >
                  {copiedCode ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedCode ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setCreatedRecoveryCode(null);
                  completePendingSetupEntry();
                }}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800"
              >
                <span>अगाडि बढ्नुहोस् (Continue to MY SMART SCHOOL)</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Left Guidance Panel */}
              <div className="space-y-4 lg:col-span-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400">
                    <ShieldCheck className="h-5 w-5" />
                    <h2 className="font-display text-base font-bold">सुरक्षा मापदण्ड (Security)</h2>
                  </div>
                  <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>एकपटक बलियो अभिभावक पासवर्ड सेट गरेपछि सधैँका लागि सुरक्षित रहन्छ।</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>कुनै पनि कमजोर वा डिफल्ट पासवर्ड स्वीकार गरिँदैन — PIN आवश्यक पर्दैन।</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>बच्चाको पढाइ सुरक्षित राख्न Child Learning Mode एक क्लिकमै खुल्छ।</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>नेपाल CDC कक्षा १ (नेपाली, English, गणित, हाम्रो सेरोफेरो) पूर्ण तयार।</span>
                    </li>
                  </ul>
                </div>

                {/* Restore Backup Option for existing device migration */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    पुरानो ब्याकअप छ? (Restore Backup)
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    पहिलेको कम्प्युटरको सुरक्षित `.json` ब्याकअप फाइल सिधै रिस्टोर गर्न सक्नुहुन्छ।
                  </p>
                  <input
                    ref={backupInputRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={(e) => void handleRestoreBackupFile(e)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => backupInputRef.current?.click()}
                    className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>ब्याकअप फाइल लोड गर्नुहोस् (Load Backup)</span>
                  </button>
                </div>
              </div>

              {/* Right Setup Form */}
              <form
                onSubmit={(e) => void handleFirstTimeSetupSubmit(e)}
                autoComplete="off"
                className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-8 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    {showLegacyUpgradeView
                      ? 'अभिभावक पासवर्ड सेटअप (Set Parent Password)'
                      : 'अभिभावक र विद्यार्थी खाता सेटअप गर्नुहोस्'}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Create your secure Parent Login Password once. No separate PIN is required.
                  </p>
                </div>

                {/* 1. Parent & Student Names */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      अभिभावकको नाम (Parent Name) *
                    </label>
                    <input
                      type="text"
                      required
                      value={setupParentName}
                      onChange={(e) => setSetupParentName(e.target.value)}
                      placeholder="जस्तै: रमेश शर्मा"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      विद्यार्थीको नाम (Student Name) *
                    </label>
                    <input
                      type="text"
                      required
                      value={setupStudentName}
                      onChange={(e) => setSetupStudentName(e.target.value)}
                      placeholder="जस्तै: आरव शर्मा"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      कक्षा (Nepal CDC Class)
                    </label>
                    <select
                      value={setupClassLevel}
                      onChange={(e) => setSetupClassLevel(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    >
                      {NEPALI_CLASS_NUMBERS.map((num) => (
                        <option key={num} value={toNepaliClassLabel(num)}>
                          {toNepaliClassLabel(num)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Auto-Lock समय (Inactivity Parent Lock)
                    </label>
                    <select
                      value={setupAutoLock}
                      onChange={(e) => setSetupAutoLock(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    >
                      <option value={5}>5 minutes</option>
                      <option value={10}>10 minutes (Recommended)</option>
                      <option value={15}>15 minutes</option>
                      <option value={30}>30 minutes</option>
                    </select>
                  </div>
                </div>

                {/* 2. Strong Parent Login Password */}
                <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      १. अभिभावक लगइन पासवर्ड (Parent Login Password)
                    </h3>
                    {setupPassword && (
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        {STRENGTH_LABELS[passwordEval.level]}
                      </span>
                    )}
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="relative">
                      <input
                        type={showSetupPass ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        value={setupPassword}
                        onChange={(e) => setSetupPassword(e.target.value)}
                        placeholder="कम्तीमा ८ अक्षर (अक्षर + अंक)"
                        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 pr-10 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={() => setShowSetupPass((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                        aria-label="Toggle password visibility"
                      >
                        {showSetupPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    <input
                      type={showSetupPass ? 'text' : 'password'}
                      required
                      autoComplete="new-password"
                      value={setupPasswordConfirm}
                      onChange={(e) => setSetupPasswordConfirm(e.target.value)}
                      placeholder="पासवर्ड पुनः लेख्नुहोस् (Confirm Password)"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                  {setupPassword && (
                    <div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {[1, 2, 3, 4].map((seg) => (
                          <div
                            key={seg}
                            className={`h-1.5 rounded-full transition-colors ${
                              passwordEval.score >= seg
                                ? STRENGTH_BAR_STYLES[passwordEval.level]
                                : 'bg-slate-200 dark:bg-slate-700'
                            }`}
                          />
                        ))}
                      </div>
                      {passwordEval.errorsNe[0] && (
                        <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                          {passwordEval.errorsNe[0]}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* 3. Recovery Question & Answer */}
                <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    २. सुरक्षित रिकभरी प्रश्न (For Forgotten Password)
                  </h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <select
                      value={setupQuestion}
                      onChange={(e) => setSetupQuestion(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    >
                      {SECURITY_RECOVERY_QUESTIONS.map((q) => (
                        <option key={q.id} value={q.ne}>
                          {q.ne}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      required
                      value={setupAnswer}
                      onChange={(e) => setSetupAnswer(e.target.value)}
                      placeholder="तपाईंको गोप्य उत्तर लेख्नुहोस्"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                </div>

                {setupError && (
                  <div className="animate-error-shake flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{setupError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={setupSubmitting}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-60"
                >
                  {setupSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="h-4 w-4" />
                  )}
                  <span>सुरक्षित खाता सिर्जना गर्नुहोस् (Create Parent Account)</span>
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ============================================================================
  // VIEW 2: DUAL PROFESSIONAL LOGIN PORTALS (Child Learning | Parent Password)
  // ============================================================================
  const isParentLockedOut = lockoutRemainingSeconds > 0;

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#F8FAFC] px-4 py-6 text-slate-900 dark:bg-[#0B1120] dark:text-slate-100">
      {/* Top Minimal Brand Bar */}
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <div className="flex items-center gap-3">
          <BrandLogo size="md" framed />
          <div>
            <span className="block font-display text-base font-bold tracking-tight text-slate-900 dark:text-white">
              MY SMART SCHOOL
            </span>
            <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              नेपाल पाठ्यक्रम · कक्षा १–कक्षा १० अध्ययन संस्करण
            </span>
          </div>
        </div>

        {/* Clean Portal Mode Switcher */}
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => {
              setPortalTab('child');
              setShowRecoveryView(false);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              portalTab === 'child'
                ? 'bg-sky-600 text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>विद्यार्थी (Child)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setPortalTab('parent');
              setParentError(null);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              portalTab === 'parent'
                ? 'bg-blue-700 text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <Lock className="h-3.5 w-3.5" />
            <span>अभिभावक (Parent)</span>
          </button>
        </div>
      </header>

      {/* Main Centered Login Canvas */}
      <main className="mx-auto my-8 w-full max-w-4xl">
        {portalTab === 'child' ? (
          /* ============== A. CHILD LEARNING LOGIN INTERFACE ============== */
          <div className="animate-fade-slide mx-auto max-w-xl rounded-3xl border border-sky-200 bg-white p-7 shadow-sm sm:p-9 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-col items-center text-center">
              <div className="animate-soft-float flex h-20 w-20 items-center justify-center rounded-2xl bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
                <BookOpen className="h-10 w-10" />
              </div>

              <h1 className="mt-5 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                नमस्ते, {activeStudent?.name || 'विद्यार्थी'}!
              </h1>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                {normalizeClassLabelForUi(activeStudent?.classLevel, 1)} · नेपाली, English, गणित र हाम्रो सेरोफेरो
              </p>

              {/* 4 CDC Subject Quiet Preview Row */}
              <div className="mt-6 grid w-full grid-cols-2 gap-2.5 sm:grid-cols-4">
                {[
                  { title: 'नेपाली', tone: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/30 dark:text-rose-200 dark:border-rose-900/60' },
                  { title: 'English', tone: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/30 dark:text-sky-200 dark:border-sky-900/60' },
                  { title: 'गणित', tone: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/30 dark:text-amber-200 dark:border-amber-900/60' },
                  { title: 'सेरोफेरो', tone: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-200 dark:border-emerald-900/60' },
                ].map((sub) => (
                  <div
                    key={sub.title}
                    className={`rounded-xl border px-3 py-2.5 text-center font-display text-sm font-bold ${sub.tone}`}
                  >
                    {sub.title}
                  </div>
                ))}
              </div>

              <form
                onSubmit={(e) => void handleChildLoginSubmit(e)}
                autoComplete="off"
                className="mt-6 w-full space-y-4"
              >
                <button
                  type="submit"
                  disabled={childSubmitting}
                  className="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-sky-600 px-6 py-4 font-display text-lg font-bold text-white transition hover:bg-sky-700 active:scale-[0.99] disabled:opacity-60"
                >
                  {childSubmitting ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Sparkles className="h-5 w-5" />
                  )}
                  <span>पढाइ सुरु गरौँ (Start Learning)</span>
                  <ArrowRight className="h-5 w-5" />
                </button>
              </form>
            </div>
          </div>
        ) : showRecoveryView ? (
          /* ============== C. SECURE PARENT RECOVERY VIEW (Password-Only) ============== */
          <div className="animate-fade-slide mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => {
                setShowRecoveryView(false);
                setRecoveryError(null);
                setRecoverySuccessMsg(null);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-blue-700 dark:text-slate-400"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>अभिभावक लगइनमा फर्कनुहोस् (Back to Login)</span>
            </button>

            <h2 className="mt-4 font-display text-xl font-bold text-slate-900 dark:text-white">
              अभिभावक पासवर्ड रिकभरी (Password Recovery)
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              सुरक्षा प्रमाणिकरणपछि मात्र नयाँ पासवर्ड सेट गर्न सकिन्छ। पुरानो पासवर्ड कहिल्यै देखाइँदैन।
            </p>

            {/* 2 Secure Verification Methods (Security Question & Recovery Code) */}
            <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => {
                  setRecoveryMethod('security_question');
                  setRecoveryProof('');
                  setRecoveryError(null);
                }}
                className={`rounded-lg px-2 py-2 text-xs font-semibold transition ${
                  recoveryMethod === 'security_question'
                    ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-900 dark:text-blue-400'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                सुरक्षा प्रश्न (Security Question)
              </button>
              <button
                type="button"
                onClick={() => {
                  setRecoveryMethod('recovery_code');
                  setRecoveryProof('');
                  setRecoveryError(null);
                }}
                className={`rounded-lg px-2 py-2 text-xs font-semibold transition ${
                  recoveryMethod === 'recovery_code'
                    ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-900 dark:text-blue-400'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Recovery Code
              </button>
            </div>

            <form onSubmit={(e) => void handleRecoverySubmit(e)} autoComplete="off" className="mt-5 space-y-4">
              {recoveryMethod === 'security_question' && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  {account?.recoveryQuestion || 'सुरक्षा प्रश्न सेट गरिएको छैन — कृपया Recovery Code प्रयोग गर्नुहोस्।'}
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {recoveryMethod === 'recovery_code'
                    ? 'One-Time Recovery Code (जस्तै: MSS-XXXX-XXXX-XXXX)'
                    : 'सुरक्षा प्रश्नको उत्तर (Security Answer)'}
                </label>
                <input
                  type="text"
                  maxLength={120}
                  required
                  value={recoveryProof}
                  onChange={(e) => setRecoveryProof(e.target.value)}
                  placeholder={
                    recoveryMethod === 'recovery_code'
                      ? 'MSS-XXXX-XXXX-XXXX'
                      : 'आफ्नो गोप्य उत्तर लेख्नुहोस्'
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    नयाँ बलियो पासवर्ड (New Strong Password) *
                  </label>
                  {recoveryPassEval && (
                    <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      {STRENGTH_LABELS[recoveryPassEval.level]}
                    </span>
                  )}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="relative">
                    <input
                      type={showRecoveryPass ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      value={recoveryNewPassword}
                      onChange={(e) => setRecoveryNewPassword(e.target.value)}
                      placeholder="कम्तीमा ८ अक्षर (अक्षर + अंक)"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 pr-10 text-sm outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => setShowRecoveryPass((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                      aria-label="Toggle password"
                    >
                      {showRecoveryPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <input
                    type={showRecoveryPass ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={recoveryNewPasswordConfirm}
                    onChange={(e) => setRecoveryNewPasswordConfirm(e.target.value)}
                    placeholder="नयाँ पासवर्ड कन्फर्म (Confirm)"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                {recoveryPassEval && (
                  <div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[1, 2, 3, 4].map((seg) => (
                        <div
                          key={seg}
                          className={`h-1.5 rounded-full transition-colors ${
                            recoveryPassEval.score >= seg
                              ? STRENGTH_BAR_STYLES[recoveryPassEval.level]
                              : 'bg-slate-200 dark:bg-slate-700'
                          }`}
                        />
                      ))}
                    </div>
                    {!recoveryPassEval.valid && (
                      <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                        {recoveryPassEval.errorsNe[0]}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {recoveryError && (
                <p className="animate-error-shake rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
                  {recoveryError}
                </p>
              )}

              {recoverySuccessMsg && (
                <div className="animate-success-pop space-y-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200">
                  <p className="font-semibold">{recoverySuccessMsg}</p>
                  {recoveryNewCodeIssued && (
                    <div className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 font-mono-num text-xs font-bold text-blue-800 dark:bg-slate-900 dark:text-blue-300">
                      <span>नयाँ Recovery Code: {recoveryNewCodeIssued}</span>
                      <button
                        type="button"
                        onClick={() => void handleCopyRecoveryCode(recoveryNewCodeIssued)}
                        className="rounded border border-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
                      >
                        {copiedCode ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setShowRecoveryView(false);
                      setParentPassword('');
                      setParentError(null);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                  >
                    <span>अब नयाँ पासवर्डबाट लगइन गर्नुहोस् (Sign In Now)</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={recoverySubmitting || isParentLockedOut}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-60"
              >
                {recoverySubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                <span>नयाँ पासवर्ड सुरक्षित रूपमा सेट गर्नुहोस् (Reset Password)</span>
              </button>
            </form>
          </div>
        ) : (
          /* ============== B. PARENT LOGIN INTERFACE (PASSWORD ONLY) ============== */
          <div className="animate-fade-slide mx-auto grid max-w-4xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm lg:grid-cols-12 dark:border-slate-800 dark:bg-slate-900">
            {/* Left Editorial Panel */}
            <div className="flex flex-col justify-between bg-[#1E3A8A] p-7 text-white lg:col-span-5">
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
                  <ShieldCheck className="h-6 w-6 text-white" />
                </div>
                <h1 className="mt-5 font-display text-2xl font-bold leading-snug">
                  अभिभावक नियन्त्रण कक्ष
                </h1>
                <p className="mt-2 text-xs leading-relaxed text-blue-100">
                  Parent Control Mode — Manage your child&apos;s Nepal CDC textbooks, reading reports,
                  offline updates, backups, and security settings safely.
                </p>
              </div>

              <div className="mt-8 space-y-3 border-t border-white/15 pt-5 text-xs text-blue-100">
                <div className="flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-sky-300" />
                  <span>अभिभावक: {account?.parentName || 'Parent'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Lock className="h-4 w-4 text-sky-300" />
                  <span>Auto-Lock: {account?.autoLockMinutes ?? 10} min inactivity</span>
                </div>
              </div>
            </div>

            {/* Right Clean Login Form (Password Only) */}
            <div
              key={parentShakeKey}
              className={`p-7 sm:p-8 lg:col-span-7 ${parentError ? 'animate-error-shake' : ''}`}
            >
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                अभिभावक लगइन (Parent Login)
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                आफ्नो सुरक्षित अभिभावक पासवर्ड प्रयोग गरेर लगइन गर्नुहोस्।
              </p>

              {/* Legacy Account One-Time Password Upgrade Notice */}
              {needsSecurityUpgrade && (
                <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50/90 p-3.5 text-xs text-blue-950 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-200">
                  <p className="font-bold">
                    पुरानो खाता अपग्रेड आवश्यक (One-Time Parent Password Setup)
                  </p>
                  <p className="mt-1 leading-relaxed">
                    तपाईंको पुरानो खातामा अभिभावक पासवर्ड सेट गरिएको थिएन। तल क्लिक गरेर आफ्नो नयाँ पासवर्ड सेट गर्नुहोस् — तपाईंको पुरानो सबै डेटा सुरक्षित रहनेछ।
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSetupParentName(account?.parentName || 'Parent');
                      setSetupStudentName(activeStudent?.name || 'Student');
                      setShowLegacyUpgradeView(true);
                    }}
                    className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    नयाँ अभिभावक पासवर्ड सेट गर्नुहोस् (Set Password)
                  </button>
                </div>
              )}

              {isParentLockedOut && (
                <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-200">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>
                    धेरै गलत प्रयासका कारण लक गरियो — कृपया{' '}
                    <strong className="font-mono-num">{lockoutRemainingSeconds}s</strong> पर्खनुहोस्।
                  </span>
                </div>
              )}

              <form onSubmit={(e) => void handleParentLoginSubmit(e)} autoComplete="off" className="mt-5 space-y-4">
                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      अभिभावक लगइन पासवर्ड (Parent Password)
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setShowRecoveryView(true);
                        setRecoveryMethod(account?.recoveryQuestion ? 'security_question' : 'recovery_code');
                        setRecoveryError(null);
                        setRecoverySuccessMsg(null);
                      }}
                      className="text-xs font-semibold text-blue-700 hover:underline dark:text-blue-400"
                    >
                      Forgot Password?
                    </button>
                  </div>
                  <div className="relative">
                    <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type={showParentPassword ? 'text' : 'password'}
                      maxLength={80}
                      autoFocus
                      disabled={isParentLockedOut || parentSubmitting}
                      autoComplete="new-password"
                      value={parentPassword}
                      onChange={(e) => {
                        setParentPassword(e.target.value);
                        setParentError(null);
                      }}
                      placeholder="आफ्नो अभिभावक पासवर्ड लेख्नुहोस्"
                      className="w-full rounded-xl border border-slate-300 bg-white py-3 pl-10 pr-11 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => setShowParentPassword((v) => !v)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      aria-label={showParentPassword ? 'Hide password' : 'Show password'}
                    >
                      {showParentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {parentError && (
                  <p className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{parentError}</span>
                  </p>
                )}

                {parentSuccess && (
                  <p className="animate-success-pop flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>लगइन सफल भयो! Parent Control Mode खुल्दैछ...</span>
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isParentLockedOut || parentSubmitting || !parentPassword.trim()}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {parentSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="h-4 w-4" />
                  )}
                  <span>अभिभावक लगइन गर्नुहोस् (Sign In)</span>
                </button>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setShowRecoveryView(true);
                      setRecoveryMethod(account?.recoveryQuestion ? 'security_question' : 'recovery_code');
                      setRecoveryError(null);
                      setRecoverySuccessMsg(null);
                    }}
                    className="font-semibold text-blue-700 hover:underline dark:text-blue-400"
                  >
                    Forgot Password? (पासवर्ड रिकभरी)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowFreshResetBox((v) => !v);
                      setFreshResetError(null);
                      setFreshResetPassword('');
                    }}
                    className="font-medium text-slate-500 hover:text-rose-700 dark:text-slate-400 dark:hover:text-rose-400"
                  >
                    नयाँ प्रयोगकर्ता सेटअप (Fresh Setup)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPortalTab('child')}
                    className="font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400"
                  >
                    विद्यार्थी लगइन →
                  </button>
                </div>

                {showFreshResetBox && (
                  <div className="mt-3 space-y-2.5 rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 text-xs dark:border-amber-900/50 dark:bg-amber-950/30">
                    <p className="font-bold text-amber-900 dark:text-amber-200">
                      नयाँ प्रयोगकर्ताको लागि यो कम्प्युटर रिसेट गर्नुहोस् (Fresh Public Setup)
                    </p>
                    <p className="text-amber-800/90 dark:text-amber-300/90">
                      यो डिभाइसमा पुरानो खाता हटाएर सुरुदेखि नयाँ Parent Password सेटअप खोल्न वर्तमान अभिभावक पासवर्ड (वा Recovery Code) लेख्नुहोस्। तपाईंका लोकल ब्याकअप फाइलहरू सुरक्षित रहनेछन्।
                    </p>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <input
                        type="password"
                        autoComplete="new-password"
                        value={freshResetPassword}
                        onChange={(e) => {
                          setFreshResetPassword(e.target.value);
                          setFreshResetError(null);
                        }}
                        placeholder="वर्तमान अभिभावक पासवर्ड लेख्नुहोस्"
                        className="flex-1 rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                      <button
                        type="button"
                        disabled={freshResetSubmitting || !freshResetPassword.trim()}
                        onClick={async () => {
                          setFreshResetSubmitting(true);
                          setFreshResetError(null);
                          try {
                            const res = await resetDeviceToFreshSetup(freshResetPassword);
                            if (!res.ok) {
                              setFreshResetError(res.error || 'पासवर्ड मिलेन।');
                            } else {
                              setShowFreshResetBox(false);
                              setFreshResetPassword('');
                            }
                          } finally {
                            setFreshResetSubmitting(false);
                          }
                        }}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                      >
                        {freshResetSubmitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                        <span>Reset &amp; Fresh Setup</span>
                      </button>
                    </div>
                    {freshResetError && (
                      <p className="font-medium text-rose-700 dark:text-rose-400">{freshResetError}</p>
                    )}
                  </div>
                )}
              </form>
            </div>
          </div>
        )}
      </main>

      <footer className="mx-auto w-full max-w-5xl space-y-1 border-t border-slate-200/80 pt-4 text-center text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <p className="font-medium text-slate-600 dark:text-slate-300">
          {APP_INFO.appName} · {APP_INFO.edition} · Offline-First &amp; Parent Protected
        </p>
        <p>
          <span className="font-semibold text-slate-700 dark:text-slate-200">{APP_INFO.developerCredit}</span>
          {' · '}
          <span>Developer Contact: </span>
          <a
            href={APP_INFO.developerPhoneHref}
            className="font-mono-num font-semibold text-blue-700 hover:underline dark:text-blue-400"
          >
            {APP_INFO.developerContact}
          </a>
        </p>
      </footer>
    </div>
  );
};
