import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FlaskConical,
  GraduationCap,
  KeyRound,
  Loader2,
  Lock,
  Monitor,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Upload,
  User,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { extractGradeFromStudent, useSchool } from '../context/SchoolContext';
import { BrandLogo } from './BrandLogo';
import {
  SECURITY_RECOVERY_QUESTIONS,
  validateStrongPassword,
} from '../lib/securityEngine';
import { APP_INFO } from '../lib/appInfo';
import { toNepaliClassLabel } from '../lib/classroomLogic';
import {
  applyPendingAppUpdate,
  checkForAppUpdateNow,
  getAppUpdateCheckState,
  getDesktopUpdaterBridge,
  runDesktopExeAutoUpdate,
  subscribeAppUpdateState,
  type AppUpdateCheckState,
} from '../lib/autoVersionUpdater';
import type { OfflineBackupPayload } from '../types';

type LoginPortalTab = 'child' | 'parent';
type RecoveryMethod = 'security_question' | 'recovery_code';
type AuthModeView = 'main' | 'offline-setup' | 'recovery';

const STRENGTH_BAR_STYLES: Record<'weak' | 'fair' | 'good' | 'strong', string> = {
  weak: 'bg-rose-500',
  fair: 'bg-amber-500',
  good: 'bg-teal-600',
  strong: 'bg-[#005F56]',
};

const STRENGTH_LABELS: Record<'weak' | 'fair' | 'good' | 'strong', string> = {
  weak: 'कमजोर (Weak)',
  fair: 'सामान्य (Fair)',
  good: 'राम्रो (Good)',
  strong: 'बलियो (Strong)',
};

const GoogleIcon: React.FC<{ className?: string }> = ({ className = 'h-5 w-5' }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
    />
    <path
      fill="#34A853"
      d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
    />
    <path
      fill="#EA4335"
      d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
    />
  </svg>
);

export const AuthScreen: React.FC = () => {
  const {
    account,
    needsInitialSetup,
    authScreenIntent,
    clearAuthScreenIntent,
    studentProfiles,
    activeStudent,
    setupOfflineAccount,
    completePendingSetupEntry,
    loginAsParent,
    loginAsStudent,
    loginWithGmail,
    registerWithUserId,
    loginWithUserId,
    switchFamilyOnDevice,
    recoverParentAccount,
    restoreBackup,
    lockoutRemainingSeconds,
    preferredLanguage,
    setPreferredLanguage,
    openAdminPortalLogin,
    showToast,
  } = useSchool();

  const isNe = preferredLanguage === 'ne';
  const isUr = preferredLanguage === 'ur';
  const tr = (ne: string, en: string, ur: string) => (isUr ? ur : isNe ? ne : en);

  const [portalTab, setPortalTab] = useState<LoginPortalTab>(() => {
    if (authScreenIntent === 'recovery') return 'parent';
    return studentProfiles.length > 0 ? 'child' : 'parent';
  });
  const [authView, setAuthView] = useState<AuthModeView>(
    authScreenIntent === 'recovery' ? 'recovery' : 'main'
  );

  // Invisible 5-tap secret trigger for App Owner (zero visible UI hints for students/parents)
  const secretTapRef = useRef<{ count: number; lastTapAt: number }>({ count: 0, lastTapAt: 0 });
  const handleSecretOwnerTap = () => {
    const now = Date.now();
    if (now - secretTapRef.current.lastTapAt > 2500) {
      secretTapRef.current.count = 1;
    } else {
      secretTapRef.current.count += 1;
    }
    secretTapRef.current.lastTapAt = now;
    if (secretTapRef.current.count >= 5) {
      secretTapRef.current.count = 0;
      openAdminPortalLogin('super_admin');
    }
  };

  // Selected child & individual child password state
  const [selectedChildId, setSelectedChildId] = useState<string>(activeStudent?.id || '');
  const [childPassword, setChildPassword] = useState('');
  const [showChildPassword, setShowChildPassword] = useState(false);
  const [childError, setChildError] = useState<string | null>(null);
  const [childShakeKey, setChildShakeKey] = useState(0);

  // Sync default selected child when real parent-created studentProfiles load
  useEffect(() => {
    if (studentProfiles.length > 0) {
      setSelectedChildId((prev) => {
        if (prev && studentProfiles.some((s) => s.id === prev)) return prev;
        return activeStudent?.id || studentProfiles[0].id;
      });
    } else {
      setSelectedChildId('');
    }
  }, [studentProfiles, activeStudent?.id]);

  useEffect(() => {
    if (authScreenIntent === 'recovery') {
      setPortalTab('parent');
      setAuthView('recovery');
      clearAuthScreenIntent();
    }
  }, [authScreenIntent, clearAuthScreenIntent]);

  // Google / Gmail Sign-In state (Parent ONLY)
  const [gmailLoading, setGmailLoading] = useState(false);
  const [gmailError, setGmailError] = useState<string | null>(null);

  // User ID + Password Account Login / Create Account (NO Gmail required)
  const [accountMode, setAccountMode] = useState<'login' | 'signup'>('login');
  const [loginUserId, setLoginUserId] = useState('');
  const [loginUserPassword, setLoginUserPassword] = useState('');
  const [showLoginUserPass, setShowLoginUserPass] = useState(false);
  const [signupFullName, setSignupFullName] = useState('');
  const [signupUserId, setSignupUserId] = useState('');
  const [signupAccountType, setSignupAccountType] = useState<'parent' | 'student' | 'general'>('general');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupConfirmPassword, setSignupConfirmPassword] = useState('');
  const [showSignupPass, setShowSignupPass] = useState(false);
  const [accountSubmitting, setAccountSubmitting] = useState(false);
  const [accountError, setAccountError] = useState<string | null>(null);

  // Offline Parent Password state
  const [showOfflinePasswordBox, setShowOfflinePasswordBox] = useState(false);
  const [parentPassword, setParentPassword] = useState('');
  const [showParentPassword, setShowParentPassword] = useState(false);
  const [parentError, setParentError] = useState<string | null>(null);
  const [parentShakeKey, setParentShakeKey] = useState(0);
  const [parentSubmitting, setParentSubmitting] = useState(false);
  const [childSubmitting, setChildSubmitting] = useState(false);

  // Offline First-Time Setup state (optional if user has no internet)
  const [setupParentName, setSetupParentName] = useState('');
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

  // Recovery state
  const [recoveryMethod, setRecoveryMethod] = useState<RecoveryMethod>('security_question');
  const [recoveryProof, setRecoveryProof] = useState('');
  const [recoveryNewPassword, setRecoveryNewPassword] = useState('');
  const [recoveryNewPasswordConfirm, setRecoveryNewPasswordConfirm] = useState('');
  const [showRecoveryPass, setShowRecoveryPass] = useState(false);
  const [recoveryError, setRecoveryError] = useState<string | null>(null);
  const [recoverySuccessMsg, setRecoverySuccessMsg] = useState<string | null>(null);
  const [recoveryNewCodeIssued, setRecoveryNewCodeIssued] = useState<string | null>(null);
  const [recoverySubmitting, setRecoverySubmitting] = useState(false);

  const backupInputRef = useRef<HTMLInputElement | null>(null);

  // Login-page App Update state (supports Windows EXE, Android APK, and Web)
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [updateState, setUpdateState] = useState<AppUpdateCheckState>(() =>
    getAppUpdateCheckState()
  );
  const [installingExeUpdate, setInstallingExeUpdate] = useState(false);
  const [applyingWebUpdate, setApplyingWebUpdate] = useState(false);
  const [updateActionError, setUpdateActionError] = useState<string | null>(null);

  const desktopBridge = useMemo(() => getDesktopUpdaterBridge(), []);
  const isDesktopElectron = Boolean(desktopBridge?.isElectron);
  const isAndroidRuntime = useMemo(() => {
    if (typeof navigator === 'undefined') return false;
    return /android/i.test(navigator.userAgent || '');
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeAppUpdateState((next) => {
      setUpdateState(next);
    });
    // Quietly check once in background when online (never reloads automatically on login page)
    if (typeof navigator === 'undefined' || navigator.onLine !== false) {
      void checkForAppUpdateNow({ autoApply: false, respectReloadGuard: true });
    }
    return unsubscribe;
  }, []);

  const handleOpenUpdateModal = () => {
    setUpdateActionError(null);
    setUpdateModalOpen(true);
    if (updateState.status !== 'checking') {
      void checkForAppUpdateNow({ autoApply: false, respectReloadGuard: false });
    }
  };

  const handleManualUpdateCheck = async () => {
    setUpdateActionError(null);
    await checkForAppUpdateNow({ autoApply: false, respectReloadGuard: false });
  };

  const handleRunExeUpdate = async () => {
    if (installingExeUpdate) return;
    setUpdateActionError(null);
    setInstallingExeUpdate(true);
    try {
      const res = await runDesktopExeAutoUpdate(updateState.exeUrl);
      if (!res.ok) {
        setUpdateActionError(
          res.error ||
            tr(
              'EXE अपडेट इन्स्टल गर्न सकिएन।',
              'Could not install EXE update.',
              'EXE اپ ڈیٹ انسٹال نہیں ہو سکا۔'
            )
        );
      }
    } catch (err) {
      setUpdateActionError(
        err instanceof Error
          ? err.message
          : tr('EXE अपडेट त्रुटि भयो।', 'EXE update error.', 'EXE اپ ڈیٹ میں خرابی۔')
      );
    } finally {
      setInstallingExeUpdate(false);
    }
  };

  const handleRunWebUpdate = async () => {
    if (applyingWebUpdate) return;
    setUpdateActionError(null);
    setApplyingWebUpdate(true);
    try {
      await applyPendingAppUpdate();
    } catch {
      setApplyingWebUpdate(false);
      setUpdateActionError(
        tr(
          'वेब अपडेट गर्न सकिएन। कृपया पेज रिफ्रेस गर्नुहोस्।',
          'Could not apply web update. Please refresh the page.',
          'ویب اپ ڈیٹ نہیں ہو سکا۔ براہ کرم صفحہ ریفریش کریں۔'
        )
      );
    }
  };

  const handleOpenExternalUpdateLink = async (url?: string) => {
    if (!url) return;
    if (desktopBridge?.openExternalSafe) {
      await desktopBridge.openExternalSafe(url);
      return;
    }
    window.location.assign(url);
  };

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

  const handleParentGmailSignIn = async () => {
    if (gmailLoading) return;
    setGmailError(null);
    setParentError(null);
    setGmailLoading(true);
    let redirecting = false;
    try {
      const res = await loginWithGmail();
      if (res.redirecting) {
        redirecting = true;
        return;
      }
      if (!res.ok) {
        setGmailError(res.error || tr('Gmail लगइन असफल भयो।', 'Google Sign-In failed.', 'گوگل لاگ ان ناکام رہا۔'));
      }
    } finally {
      if (!redirecting) {
        setGmailLoading(false);
      }
    }
  };

  const handleUserIdLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (accountSubmitting) return;
    setAccountError(null);
    setGmailError(null);

    const cleanedId = loginUserId.trim().toLowerCase().replace(/^@+/, '').replace(/\s+/g, '');
    if (!cleanedId) {
      setAccountError(tr('कृपया आफ्नो User ID लेख्नुहोस्।', 'Please enter your User ID.', 'براہ کرم اپنا یوزر آئی ڈی لکھیں۔'));
      return;
    }
    if (!loginUserPassword) {
      setAccountError(tr('कृपया पासवर्ड लेख्नुहोस्।', 'Please enter your password.', 'براہ کرم اپنا پاس ورڈ لکھیں۔'));
      return;
    }

    setAccountSubmitting(true);
    try {
      const res = await loginWithUserId({
        userId: cleanedId,
        password: loginUserPassword,
      });
      if (res.ok) {
        setLoginUserPassword('');
      } else {
        setAccountError(res.error || tr('लगइन असफल भयो।', 'Sign-in failed.', 'لاگ ان ناکام رہا۔'));
      }
    } finally {
      setAccountSubmitting(false);
    }
  };

  const handleUserIdSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (accountSubmitting) return;
    setAccountError(null);
    setGmailError(null);

    const cleanedName = signupFullName.trim();
    const cleanedId = signupUserId.trim().toLowerCase().replace(/^@+/, '').replace(/\s+/g, '');
    if (cleanedName.length < 2) {
      setAccountError(tr('कृपया पूरा नाम लेख्नुहोस्।', 'Please enter your full name.', 'براہ کرم اپنا پورا نام لکھیں۔'));
      return;
    }
    if (!/^[a-z0-9][a-z0-9._-]{2,39}$/.test(cleanedId)) {
      setAccountError(
        tr(
          'User ID मा सानो अङ्ग्रेजी अक्षर (a-z), अंक (0-9), ., _, - मात्र राख्नुहोस् (३–४० अक्षर)।',
          'User ID must be 3–40 characters using lowercase letters (a-z), numbers (0-9), ., _, or -.',
          'یوزر آئی ڈی 3 سے 40 حروف (a-z، 0-9، .، _، -) کا ہونا چاہیے۔'
        )
      );
      return;
    }
    if (signupPassword.length < 6) {
      setAccountError(
        tr(
          'पासवर्ड कम्तीमा ६ अक्षर वा अंकको हुनुपर्छ।',
          'Password must be at least 6 characters.',
          'پاس ورڈ کم از کم 6 حروف یا ہندسوں کا ہونا چاہیے۔'
        )
      );
      return;
    }
    if (signupPassword !== signupConfirmPassword) {
      setAccountError(
        tr(
          'दुवै पासवर्ड मिल्दैनन्। कृपया पुनः जाँच गर्नुहोस्।',
          'Passwords do not match.',
          'دونوں پاس ورڈ ایک جیسے نہیں ہیں۔'
        )
      );
      return;
    }

    setAccountSubmitting(true);
    try {
      const res = await registerWithUserId({
        fullName: cleanedName,
        userId: cleanedId,
        password: signupPassword,
        accountType: signupAccountType,
      });
      if (res.ok) {
        setSignupPassword('');
        setSignupConfirmPassword('');
      } else {
        setAccountError(res.error || tr('खाता बन्न सकेन।', 'Could not create account.', 'اکاؤنٹ نہیں بن سکا۔'));
      }
    } finally {
      setAccountSubmitting(false);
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
        setParentPassword('');
      } else {
        setParentError(res.error || 'गलत पासवर्ड! कृपया पुनः प्रयास गर्नुहोस्।');
        setParentShakeKey((k) => k + 1);
      }
    } finally {
      setParentSubmitting(false);
    }
  };

  const selectedChild = useMemo(
    () => studentProfiles.find((s) => s.id === selectedChildId) || null,
    [studentProfiles, selectedChildId]
  );

  const handleChildLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (childSubmitting) return;
    setChildError(null);

    if (studentProfiles.length === 0) {
      setChildError('पहिले अभिभावकले Gmail बाट लगइन गरी बच्चाको ID बनाउनुहोस्।');
      return;
    }

    const cleanedPass = childPassword.trim();
    // If child has a password, require it; also allow direct unique-password login if no card is selected
    if (selectedChild?.passcodeHash && !cleanedPass) {
      setChildError(`कृपया "${selectedChild.name}" को पासवर्ड लेख्नुहोस्।`);
      setChildShakeKey((k) => k + 1);
      return;
    }

    setChildSubmitting(true);
    try {
      const res = await loginAsStudent({
        studentId: selectedChild?.id || undefined,
        password: cleanedPass || undefined,
      });
      if (res.ok) {
        setChildPassword('');
      } else {
        setChildError(res.error || 'पासवर्ड मिलेन! कृपया सही पासवर्ड हाल्नुहोस्।');
        setChildShakeKey((k) => k + 1);
      }
    } finally {
      setChildSubmitting(false);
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
      const res = await setupOfflineAccount({
        parentName: setupParentName.trim(),
        parentPassword: setupPassword,
        studentName: '',
        classLevel: 'कक्षा १',
        academicYear: '2083 BS (2026-2027)',
        recoveryQuestion: setupQuestion,
        recoveryAnswer: setupAnswer.trim(),
        autoLockMinutes: setupAutoLock,
        deferEnter: true,
      });
      if (!res.ok) {
        setSetupError(res.error || 'खाता सेटअप गर्न सकिएन।');
      } else if (res.recoveryCode) {
        setCreatedRecoveryCode(res.recoveryCode);
      } else {
        completePendingSetupEntry();
      }
    } finally {
      setSetupSubmitting(false);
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
    if (!recoveryNewPassword.trim() || (recoveryPassEval && !recoveryPassEval.valid)) {
      setRecoveryError(recoveryPassEval?.errorsNe[0] || 'कृपया बलियो नयाँ पासवर्ड लेख्नुहोस्।');
      return;
    }
    if (recoveryNewPassword !== recoveryNewPasswordConfirm) {
      setRecoveryError('नयाँ पासवर्ड र कन्फर्म पासवर्ड मिलेनन्।');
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
        setRecoverySuccessMsg('अभिभावक पासवर्ड सुरक्षित रूपमा अपडेट भयो!');
        if (res.newRecoveryCode) setRecoveryNewCodeIssued(res.newRecoveryCode);
        setRecoveryProof('');
        setRecoveryNewPassword('');
        setRecoveryNewPasswordConfirm('');
      }
    } finally {
      setRecoverySubmitting(false);
    }
  };

  const handleCopyRecoveryCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      showToast('रिकभरी कोड कपी गर्न सेलेक्ट गर्नुहोस्।');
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
      setGmailError(err instanceof Error ? err.message : 'ब्याकअप फाइल रिस्टोर गर्न सकिएन।');
    } finally {
      if (backupInputRef.current) backupInputRef.current.value = '';
    }
  };

  // ============================================================================
  // RECOVERY CODE DISPLAY AFTER OFFLINE SETUP
  // ============================================================================
  if (createdRecoveryCode) {
    return (
      <div className="flex h-dvh overflow-y-auto overscroll-y-contain items-center justify-center bg-[#F6FAF8] px-4 py-8 text-[#181C1B] dark:bg-[#101413] dark:text-[#DFE3E1]">
        <div className="mss-glass-card w-full max-w-lg rounded-3xl p-7 animate-fade-slide">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#C7EAE3] text-[#005F56] dark:bg-[#2F4F4A] dark:text-[#7DD6C9]">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h2 className="mt-4 font-display text-2xl font-bold">
            अभिभावक खाता तयार भयो
          </h2>
          <p className="mt-1.5 text-sm text-[#3E4947] dark:text-[#BDC9C6]">
            कृपया यो <strong>One-Time Recovery Code</strong> सुरक्षित राख्नुहोस्।
          </p>
          <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-[#BDC9C6] bg-[#F1F4F2] px-4 py-3.5 dark:border-[#3E4947] dark:bg-[#1C201F]">
            <code className="font-mono-num text-base font-bold tracking-wider text-[#005F56] dark:text-[#7DD6C9]">
              {createdRecoveryCode}
            </code>
            <button
              type="button"
              onClick={() => void handleCopyRecoveryCode(createdRecoveryCode)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-[#181C1B] shadow-xs dark:bg-[#262B2A] dark:text-[#DFE3E1]"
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
            className="mt-6 flex w-full min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-[#005F56] px-5 py-3 text-sm font-semibold text-white hover:bg-[#004E47] dark:bg-[#7DD6C9] dark:text-[#003732]"
          >
            <span>अगाडि बढ्नुहोस् (Continue)</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  // ============================================================================
  // OFFLINE SETUP VIEW (Optional fallback when user wants local password without internet)
  // ============================================================================
  if (authView === 'offline-setup') {
    return (
      <div className="h-dvh overflow-y-auto overscroll-y-contain bg-[#F6FAF8] px-4 py-8 text-[#181C1B] dark:bg-[#101413] dark:text-[#DFE3E1]">
        <div className="mx-auto max-w-2xl animate-fade-slide">
          <button
            type="button"
            onClick={() => setAuthView('main')}
            className="mb-4 inline-flex items-center gap-2 text-xs font-semibold text-[#005F56] hover:underline dark:text-[#7DD6C9]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{tr('Gmail लगइनमा फर्कनुहोस्', 'Back to Google Sign-In', 'گوگل لاگ ان پر واپس جائیں')}</span>
          </button>

          <form
            onSubmit={(e) => void handleFirstTimeSetupSubmit(e)}
            autoComplete="off"
            className="mss-glass-card space-y-5 rounded-3xl p-6 sm:p-8"
          >
            <div className="flex items-center gap-3">
              <BrandLogo size="md" framed />
              <div>
                <h1 className="font-display text-2xl font-bold">
                  {tr('अफलाइन अभिभावक सेटअप', 'Offline Parent Account Setup', 'آف لائن والدین اکاؤنٹ سیٹ اپ')}
                </h1>
                <p className="text-xs text-[#3E4947] dark:text-[#BDC9C6]">
                  {tr('इन्टरनेट बिना पासवर्डबाट चलाउनका लागि एकपटक सेटअप गर्नुहोस्', 'Set up local parent password for 100% offline use', 'بغیر انٹرنیٹ استعمال کے لیے مقامی پاس ورڈ بنائیں')}
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold">अभिभावकको नाम (Parent Name) *</label>
                <input
                  type="text"
                  required
                  value={setupParentName}
                  onChange={(e) => setSetupParentName(e.target.value)}
                  placeholder="अभिभावकको पूरा नाम लेख्नुहोस्"
                  className="w-full rounded-xl border border-[#BDC9C6] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C201F]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Auto-Lock समय</label>
                <select
                  value={setupAutoLock}
                  onChange={(e) => setSetupAutoLock(Number(e.target.value))}
                  className="w-full rounded-xl border border-[#BDC9C6] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C201F]"
                >
                  <option value={5}>5 minutes</option>
                  <option value={10}>10 minutes</option>
                  <option value={15}>15 minutes</option>
                  <option value={30}>30 minutes</option>
                </select>
              </div>
            </div>

            <div className="space-y-2.5 border-t border-[#BDC9C6]/60 pt-4 dark:border-[#3E4947]">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>अभिभावक पासवर्ड (8+ chars, letters + numbers) *</span>
                {setupPassword && <span>{STRENGTH_LABELS[passwordEval.level]}</span>}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="relative">
                  <input
                    type={showSetupPass ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    value={setupPassword}
                    onChange={(e) => setSetupPassword(e.target.value)}
                    placeholder="School@2083"
                    className="w-full rounded-xl border border-[#BDC9C6] bg-white px-3.5 py-2.5 pr-10 text-sm outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C201F]"
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setShowSetupPass((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6E7977]"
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
                  placeholder="Confirm Password"
                  className="w-full rounded-xl border border-[#BDC9C6] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C201F]"
                />
              </div>
              {setupPassword && (
                <div className="grid grid-cols-4 gap-1.5">
                  {[1, 2, 3, 4].map((seg) => (
                    <div
                      key={seg}
                      className={`h-1.5 rounded-full ${
                        passwordEval.score >= seg ? STRENGTH_BAR_STYLES[passwordEval.level] : 'bg-[#DFE3E1] dark:bg-[#313635]'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="grid gap-3 border-t border-[#BDC9C6]/60 pt-4 sm:grid-cols-2 dark:border-[#3E4947]">
              <select
                value={setupQuestion}
                onChange={(e) => setSetupQuestion(e.target.value)}
                className="w-full rounded-xl border border-[#BDC9C6] bg-white px-3.5 py-2.5 text-xs outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C201F]"
              >
                {SECURITY_RECOVERY_QUESTIONS.map((q) => (
                  <option key={q.id} value={q.ne}>{q.ne}</option>
                ))}
              </select>
              <input
                type="text"
                required
                value={setupAnswer}
                onChange={(e) => setSetupAnswer(e.target.value)}
                placeholder="सुरक्षा प्रश्नको गोप्य उत्तर"
                className="w-full rounded-xl border border-[#BDC9C6] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C201F]"
              />
            </div>

            {setupError && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{setupError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={setupSubmitting}
              className="flex w-full min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-[#005F56] px-5 py-3 text-sm font-semibold text-white hover:bg-[#004E47] disabled:opacity-60 dark:bg-[#7DD6C9] dark:text-[#003732]"
            >
              {setupSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
              <span>सुरक्षित अफलाइन खाता बनाउनुहोस्</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ============================================================================
  // RECOVERY VIEW
  // ============================================================================
  if (authView === 'recovery') {
    return (
      <div className="flex h-dvh overflow-y-auto overscroll-y-contain items-center justify-center bg-[#F6FAF8] px-4 py-8 text-[#181C1B] dark:bg-[#101413] dark:text-[#DFE3E1]">
        <div className="mss-glass-card w-full max-w-lg rounded-3xl p-6 sm:p-8 animate-fade-slide">
          <button
            type="button"
            onClick={() => setAuthView('main')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#005F56] hover:underline dark:text-[#7DD6C9]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>लगइनमा फर्कनुहोस् (Back to Sign In)</span>
          </button>

          <h2 className="mt-4 font-display text-2xl font-bold">
            अभिभावक पासवर्ड रिकभरी
          </h2>
          <p className="mt-1 text-xs text-[#3E4947] dark:text-[#BDC9C6]">
            तपाईं सिधै Gmail (Google) बाट पनि लगइन गर्न सक्नुहुन्छ वा तल अफलाइन पासवर्ड रिसेट गर्नुहोस्।
          </p>

          <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl bg-[#EBEFED] p-1 dark:bg-[#262B2A]">
            <button
              type="button"
              onClick={() => setRecoveryMethod('security_question')}
              className={`rounded-lg px-2 py-2 text-xs font-semibold transition ${
                recoveryMethod === 'security_question'
                  ? 'bg-white text-[#005F56] shadow-xs dark:bg-[#181C1B] dark:text-[#7DD6C9]'
                  : 'text-[#3E4947] dark:text-[#BDC9C6]'
              }`}
            >
              सुरक्षा प्रश्न
            </button>
            <button
              type="button"
              onClick={() => setRecoveryMethod('recovery_code')}
              className={`rounded-lg px-2 py-2 text-xs font-semibold transition ${
                recoveryMethod === 'recovery_code'
                  ? 'bg-white text-[#005F56] shadow-xs dark:bg-[#181C1B] dark:text-[#7DD6C9]'
                  : 'text-[#3E4947] dark:text-[#BDC9C6]'
              }`}
            >
              Recovery Code
            </button>
          </div>

          <form onSubmit={(e) => void handleRecoverySubmit(e)} autoComplete="off" className="mt-5 space-y-4">
            {recoveryMethod === 'security_question' && (
              <div className="rounded-xl border border-[#BDC9C6] bg-[#F1F4F2] px-3.5 py-2.5 text-xs font-medium dark:border-[#3E4947] dark:bg-[#1C201F]">
                {account?.recoveryQuestion || 'सुरक्षा प्रश्न सेट गरिएको छैन — कृपया Gmail वा Recovery Code प्रयोग गर्नुहोस्।'}
              </div>
            )}

            <input
              type="text"
              required
              value={recoveryProof}
              onChange={(e) => setRecoveryProof(e.target.value)}
              placeholder={recoveryMethod === 'recovery_code' ? 'MSS-XXXX-XXXX-XXXX' : 'सुरक्षा प्रश्नको उत्तर'}
              className="w-full rounded-xl border border-[#BDC9C6] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C201F]"
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="relative">
                <input
                  type={showRecoveryPass ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={recoveryNewPassword}
                  onChange={(e) => setRecoveryNewPassword(e.target.value)}
                  placeholder="नयाँ बलियो पासवर्ड"
                  className="w-full rounded-xl border border-[#BDC9C6] bg-white px-3.5 py-2.5 pr-10 text-sm outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C201F]"
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShowRecoveryPass((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6E7977]"
                >
                  {showRecoveryPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <input
                type={showRecoveryPass ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={recoveryNewPasswordConfirm}
                onChange={(e) => setRecoveryNewPasswordConfirm(e.target.value)}
                placeholder="पासवर्ड पुष्टि गर्नुहोस्"
                className="w-full rounded-xl border border-[#BDC9C6] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C201F]"
              />
            </div>

            {recoveryError && (
              <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
                {recoveryError}
              </p>
            )}
            {recoverySuccessMsg && (
              <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-xs font-medium text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200">
                <p>{recoverySuccessMsg}</p>
                {recoveryNewCodeIssued && (
                  <p className="font-mono-num font-bold">New Code: {recoveryNewCodeIssued}</p>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={recoverySubmitting}
              className="flex w-full min-h-[46px] items-center justify-center gap-2 rounded-2xl bg-[#005F56] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#004E47] disabled:opacity-60 dark:bg-[#7DD6C9] dark:text-[#003732]"
            >
              {recoverySubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
              <span>नयाँ पासवर्ड सेभ गर्नुहोस्</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ============================================================================
  // MAIN STITCH LIQUID GLASS HIMALAYAN EMERALD LOGIN SCREEN (GMAIL FIRST)
  // ============================================================================
  const isParentLockedOut = lockoutRemainingSeconds > 0;

  return (
    <div className="safe-top-bar relative flex h-dvh max-h-dvh flex-col justify-between overflow-y-auto overflow-x-clip overscroll-y-contain lg:overflow-hidden bg-[#F6FAF8] text-[#181C1B] dark:bg-[#101413] dark:text-[#DFE3E1]">
      {/* Subtle Ambient Himalayan Mint & Marigold Atmosphere (zero GPU blur cost) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
        style={{
          backgroundImage:
            'radial-gradient(circle at 8% 8%, rgba(0, 95, 86, 0.11) 0%, transparent 42%), radial-gradient(circle at 92% 92%, rgba(132, 66, 41, 0.10) 0%, transparent 42%)',
        }}
      />

      {/* Top Clean Navigation Bar (Stitch 3-Zone) */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl shrink-0 items-center justify-between gap-2 sm:gap-4 px-3 py-2 sm:px-6 lg:py-2.5">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          <BrandLogo size="sm" framed className="sm:hidden" />
          <BrandLogo size="md" framed className="hidden sm:block" />
          <span className="font-display text-sm sm:text-lg font-bold tracking-tight text-[#005F56] dark:text-[#7DD6C9] whitespace-nowrap truncate">
            {tr('माई स्मार्ट स्कुल नेपाल', 'My Smart School Nepal', 'مائی سمارٹ اسکول نیپال')}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Compact App Update Button (available before login on PC, Android & Web) */}
          <button
            type="button"
            onClick={handleOpenUpdateModal}
            title={tr('एप अपडेट जाँच गर्नुहोस्', 'Check for App Updates', 'ایپ اپ ڈیٹ چیک کریں')}
            className={`relative inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-2.5 sm:px-3 text-xs font-semibold transition whitespace-nowrap ${
              updateState.status === 'update-available'
                ? 'border-[#005F56] bg-[#005F56] text-white shadow-xs hover:bg-[#004E47] dark:border-[#7DD6C9] dark:bg-[#7DD6C9] dark:text-[#003732]'
                : 'border-[#BDC9C6] bg-white/90 text-[#005F56] hover:bg-[#EBEFED] dark:border-[#3E4947] dark:bg-[#1C201F] dark:text-[#7DD6C9] dark:hover:bg-[#262B2A]'
            }`}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 shrink-0 ${
                updateState.status === 'checking' ? 'animate-spin' : ''
              }`}
            />
            <span>
              {updateState.status === 'update-available'
                ? tr(
                    `अपडेट v${updateState.remoteVersion || ''}`,
                    `Update v${updateState.remoteVersion || ''}`,
                    `اپ ڈیٹ v${updateState.remoteVersion || ''}`
                  )
                : tr('अपडेट', 'Update', 'اپ ڈیٹ')}
            </span>
            {updateState.status === 'update-available' && (
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full bg-amber-300 dark:bg-[#003732]"
              />
            )}
          </button>

          {/* Language Segmented Selector */}
          <div className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#EBEFED] p-1 dark:bg-[#1C201F]">
            {(
              [
                { code: 'ne', label: 'नेपाली' },
                { code: 'en', label: 'English' },
                { code: 'ur', label: 'اردو' },
              ] as const
            ).map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => setPreferredLanguage(lang.code)}
                className={`min-h-[34px] rounded-lg px-2.5 sm:px-3 text-xs font-semibold transition whitespace-nowrap ${
                  preferredLanguage === lang.code
                    ? 'bg-white text-[#005F56] shadow-xs dark:bg-[#2F4F4A] dark:text-[#ACFFF2]'
                    : 'text-[#3E4947] hover:text-[#181C1B] dark:text-[#BDC9C6] dark:hover:text-white'
                }`}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Main Split Desktop / Centered Mobile Canvas */}
      <main className="relative z-10 mx-auto my-auto grid w-full max-w-6xl items-center gap-4 px-3 py-2 sm:px-6 sm:py-3 lg:flex-1 lg:min-h-0 lg:overflow-hidden lg:grid-cols-12 lg:items-stretch lg:gap-6 lg:py-2">
        {/* Left Editorial Brand Hero (Desktop Showcase) */}
        <section className="hidden lg:col-span-6 lg:flex lg:min-h-0 lg:max-h-full lg:flex-col lg:justify-between lg:overflow-hidden rounded-3xl mss-emerald-hero p-6 xl:p-7 text-white shadow-lg">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div onClick={handleSecretOwnerTap} className="select-none">
                <BrandLogo size="md" framed className="ring-white/30" />
              </div>
              <div>
                <p className="text-[11px] font-medium text-[#ACFFF2]">
                  {tr('नेपाल CDC कक्षा १–१० · एकीकृत स्मार्ट विद्यालय', 'Nepal CDC Grades 1–10 · Unified Smart Learning', 'نیپال سی ڈی سی کلاس ۱–۱۰')}
                </p>
                <h1 className="font-display text-2xl xl:text-3xl font-bold leading-tight tracking-tight text-white">
                  {tr('माई स्मार्ट स्कुल नेपाल', 'My Smart School Nepal', 'مائی سمارٹ اسکول نیپال')}
                </h1>
              </div>
            </div>

            <p className="max-w-lg text-sm leading-relaxed text-[#E6F7F4]">
              {tr(
                'कक्षा १ देखि १० सम्मका आधिकारिक पाठ्यपुस्तक, पवित्र कुरआन र इस्लामिक शिक्षा, विज्ञान प्रयोगशाला, कम्प्युटर एकेडेमी र डिजिटल शिक्षक — अब एउटै Gmail खाताबाट अनलाइन र १००% अफलाइन।',
                'Official Nepal CDC Grades 1–10 textbooks, Holy Quran & Islamic studies, Science Knowledge lab, Computer Academy, and Digital Teacher — synced with Gmail and ready 100% offline.',
                'کلاس ۱ تا ۱۰ کی کتابیں، قرآن مجید و اسلامی تعلیم، سائنس لیب، کمپیوٹر اکیڈمی اور ڈیجیٹل استاد — جی میل لاگ ان اور مکمل آف لائن سپورٹ کے ساتھ۔'
              )}
            </p>

            {/* Clean Feature Highlights Grid (Unboxed / Single-Elevation Glass Tiles) */}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              {[
                {
                  icon: BookOpen,
                  title: tr('स्कुल किताब (कक्षा १–१०)', 'CDC Textbooks (1–10)', 'اسکول کتابیں (۱–۱۰)'),
                  sub: tr('४४ आधिकारिक PDF तयार', '44 Official PDFs Ready', '۴۴ آف لائن کتابیں'),
                },
                {
                  icon: Sparkles,
                  title: tr('कुरआन र इस्लामिक शिक्षा', 'Quran & Islamic Hub', 'قرآن اور اسلامی تعلیم'),
                  sub: tr('११४ सूरह · २६ किताबहरू', '114 Surahs · 26 Books', '۱۱۴ سورتیں · ۲۶ کتابیں'),
                },
                {
                  icon: FlaskConical,
                  title: tr('विज्ञान केन्द्र (कक्षा १–१०)', 'Science Lab (1–10)', 'سائنس لیب (۱–۱۰)'),
                  sub: tr('अवधारणा · प्रयोग · क्विज', 'Concepts · Labs · Quiz', 'تصورات · تجربات · کوئز'),
                },
                {
                  icon: Monitor,
                  title: tr('कम्प्युटर एकेडेमी', 'Computer Academy', 'کمپیوٹر اکیڈمی'),
                  sub: tr('कोडिङ · अफिस · टाइपिङ', 'Coding · Office · Typing', 'کوڈنگ · آفس · ٹائپنگ'),
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-white/15 bg-white/12 p-3"
                >
                  <item.icon className="h-4.5 w-4.5 text-[#ACFFF2]" />
                  <p className="mt-1.5 font-display text-sm font-semibold text-white">{item.title}</p>
                  <p className="mt-0.5 text-[11px] text-[#C7EAE3]">{item.sub}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-white/15 pt-3 text-xs text-[#C7EAE3]">
            <span>{APP_INFO.developerCredit}</span>
            <span className="font-mono-num">v{APP_INFO.version}</span>
          </div>
        </section>

        {/* Right Primary Liquid Glass Login Card */}
        <section className="flex flex-col justify-center lg:col-span-6 lg:min-h-0 lg:max-h-full">
          <div className="mss-glass-card mss-scroll-area mx-auto w-full max-w-md rounded-3xl p-4 sm:p-5 lg:max-h-full lg:overflow-y-auto animate-fade-slide">
            {/* Mobile Brand Mark */}
            <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
              <div onClick={handleSecretOwnerTap} className="lg:hidden mb-2 select-none">
                <BrandLogo size="lg" framed />
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#181C1B] dark:text-white">
                {tr('नमस्ते! स्वागत छ', 'Namaste! Welcome back', 'خوش آمدید! لاگ ان کریں')}
              </h2>
              <p className="mt-0.5 text-xs leading-snug text-[#3E4947] dark:text-[#BDC9C6]">
                {portalTab === 'parent'
                  ? tr(
                      'अभिभावक, विद्यार्थी वा अन्य जो कोही व्यक्ति आफ्नो User ID वा Gmail बाट खाता बनाई एप चलाउन सक्नुहुन्छ',
                      'Parents, students, or any individual user can sign in or create an account with User ID or Gmail',
                      'والدین، طلباء یا کوئی بھی شخص یوزر آئی ڈی یا جی میل سے اکاؤنٹ بنا کر ایپ استعمال کر سکتا ہے'
                    )
                  : tr(
                      'अभिभावकले बनाएको बच्चा ID छान्नुहोस् र आफ्नो अलग पासवर्ड लेख्नुहोस्',
                      'Select your parent-created Child ID and enter your password to start studying',
                      'والدین کی بنائی ہوئی آئی ڈی منتخب کریں اور اپنا پاس ورڈ درج کریں'
                    )}
              </p>
            </div>

            {/* Role Selector: Child/Student vs Account / Parent (also for General Users) */}
            <div className="mt-3.5 grid grid-cols-2 gap-1.5 rounded-2xl bg-[#EBEFED] p-1 dark:bg-[#262B2A]">
              <button
                type="button"
                onClick={() => {
                  setPortalTab('child');
                  setGmailError(null);
                  setParentError(null);
                  setChildError(null);
                }}
                className={`flex min-h-[42px] items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold transition whitespace-nowrap ${
                  portalTab === 'child'
                    ? 'bg-[#005F56] text-white shadow-xs dark:bg-[#7DD6C9] dark:text-[#003732]'
                    : 'text-[#3E4947] hover:text-[#181C1B] dark:text-[#BDC9C6]'
                }`}
              >
                <GraduationCap className="h-4 w-4 shrink-0" />
                <span>{tr('विद्यार्थी (Child ID)', 'Child ID', 'طالب علم')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPortalTab('parent');
                  setGmailError(null);
                  setParentError(null);
                  setChildError(null);
                }}
                className={`flex min-h-[42px] items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold transition whitespace-nowrap ${
                  portalTab === 'parent'
                    ? 'bg-[#844229] text-white shadow-xs dark:bg-[#FFB59C] dark:text-[#561F09]'
                    : 'text-[#3E4947] hover:text-[#181C1B] dark:text-[#BDC9C6]'
                }`}
              >
                <User className="h-4 w-4 shrink-0" />
                <span>{tr('अभिभावक / अन्य', 'Parent / User', 'والدین / صارف')}</span>
              </button>
            </div>

            {/* ============================================================== */}
            {/* STUDENT PORTAL TAB — CHILD IDs + INDIVIDUAL PASSWORD (NO GMAIL) */}
            {/* ============================================================== */}
            {portalTab === 'child' ? (
              <div className="mt-3.5 space-y-3">
                {studentProfiles.length === 0 ? (
                  <div className="rounded-2xl border border-[#BDC9C6]/80 bg-[#F1F4F2] p-5 text-center dark:border-[#3E4947] dark:bg-[#1C201F]">
                    <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[#C7EAE3] text-[#005F56] dark:bg-[#2F4F4A] dark:text-[#7DD6C9]">
                      <Users className="h-5 w-5" />
                    </div>
                    <h3 className="mt-3 font-display text-base font-bold text-[#181C1B] dark:text-white">
                      {tr(
                        'अहिलेसम्म बच्चाको ID बनाइएको छैन',
                        'No Child IDs Created Yet',
                        'ابھی تک کسی بچے کی آئی ڈی نہیں بنی'
                      )}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#3E4947] dark:text-[#BDC9C6]">
                      {tr(
                        'पहिले अभिभावकले Gmail बाट लगइन गरी बच्चाहरूको नाम, कक्षा (१–१०) र अलग-अलग पासवर्ड सहित ID बनाउनुहोस्। त्यसपछि बच्चा सिधै आफ्नो ID र पासवर्डबाट लगइन गर्न सक्नेछन्।',
                        'First, a Parent must sign in with Gmail and create Child IDs with each child’s class (1–10) and individual password.',
                        'پہلے والدین جی میل سے لاگ ان کریں اور بچوں کی آئی ڈی، کلاس اور الگ الگ پاس ورڈ بنائیں۔'
                      )}
                    </p>
                    <button
                      type="button"
                      onClick={() => setPortalTab('parent')}
                      className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#844229] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white transition hover:bg-[#6E3621] dark:bg-[#FFB59C] dark:text-[#561F09]"
                    >
                      <Lock className="h-4 w-4" />
                      <span>
                        {tr(
                          'अभिभावक Gmail लगइनमा जानुहोस्',
                          'Go to Parent Gmail Login',
                          'والدین جی میل لاگ ان پر جائیں'
                        )}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <form
                    key={childShakeKey}
                    onSubmit={(e) => void handleChildLoginSubmit(e)}
                    autoComplete="off"
                    className="space-y-4"
                  >
                    <div>
                      <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[#3E4947] dark:text-[#BDC9C6]">
                        <span>
                          {tr('बच्चाको ID छान्नुहोस्', 'Select Child Profile', 'بچے کی آئی ڈی منتخب کریں')}
                        </span>
                        <span className="font-mono-num text-[11px] text-[#005F56] dark:text-[#7DD6C9]">
                          {studentProfiles.length}{' '}
                          {studentProfiles.length === 1 ? 'ID' : 'IDs'}
                        </span>
                      </div>

                      <div className="grid max-h-48 grid-cols-1 gap-2 overflow-y-auto pr-0.5 sm:grid-cols-2">
                        {studentProfiles.map((child) => {
                          const isSelected = selectedChildId === child.id;
                          const gradeNum = extractGradeFromStudent(child);
                          return (
                            <button
                              key={child.id}
                              type="button"
                              onClick={() => {
                                setSelectedChildId(child.id);
                                setChildError(null);
                              }}
                              className={`flex items-center gap-2.5 rounded-2xl border p-3 text-left transition ${
                                isSelected
                                  ? 'border-[#005F56] bg-[#C7EAE3]/55 shadow-xs dark:border-[#7DD6C9] dark:bg-[#2F4F4A]/65'
                                  : 'border-[#BDC9C6]/80 bg-white/80 hover:border-[#005F56]/50 dark:border-[#3E4947] dark:bg-[#1C201F]'
                              }`}
                            >
                              <div
                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${
                                  isSelected
                                    ? 'bg-[#005F56] text-white dark:bg-[#7DD6C9] dark:text-[#003732]'
                                    : 'bg-[#EBEFED] text-[#181C1B] dark:bg-[#262B2A] dark:text-[#DFE3E1]'
                                }`}
                              >
                                {child.name.trim().charAt(0).toUpperCase()}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-bold text-[#181C1B] dark:text-white">
                                  {child.name}
                                </p>
                                <p className="truncate text-[11px] font-medium text-[#005F56] dark:text-[#7DD6C9]">
                                  {toNepaliClassLabel(gradeNum)}
                                  {child.loginId ? ` · @${child.loginId}` : ''}
                                </p>
                              </div>
                              {isSelected && (
                                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#005F56] dark:text-[#7DD6C9]" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Individual Child Password Input */}
                    {selectedChild && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs font-semibold text-[#3E4947] dark:text-[#BDC9C6]">
                          <label htmlFor="child-login-password">
                            {selectedChild.passcodeHash
                              ? tr(
                                  `${selectedChild.name} को पासवर्ड`,
                                  `${selectedChild.name}'s Password`,
                                  `${selectedChild.name} کا پاس ورڈ`
                                )
                              : tr(
                                  'पासवर्ड (वैकल्पिक — सेट गरिएको छैन)',
                                  'Password (not set for legacy profile)',
                                  'پاس ورڈ'
                                )}
                          </label>
                          <span className="text-[11px] font-medium text-[#005F56] dark:text-[#7DD6C9]">
                            {toNepaliClassLabel(extractGradeFromStudent(selectedChild))}
                          </span>
                        </div>

                        {selectedChild.passcodeHash && (
                          <div className="relative">
                            <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E7977]" />
                            <input
                              id="child-login-password"
                              type={showChildPassword ? 'text' : 'password'}
                              autoComplete="current-password"
                              value={childPassword}
                              onChange={(e) => {
                                setChildPassword(e.target.value);
                                setChildError(null);
                              }}
                              placeholder={tr(
                                'आफ्नो पासवर्ड लेख्नुहोस्',
                                'Enter your child password',
                                'اپنا پاس ورڈ درج کریں'
                              )}
                              className="w-full min-h-[46px] rounded-xl border border-[#BDC9C6] bg-white py-2.5 pl-10 pr-10 text-sm outline-none transition focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C201F] dark:text-white"
                            />
                            <button
                              type="button"
                              tabIndex={-1}
                              onClick={() => setShowChildPassword((v) => !v)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6E7977]"
                            >
                              {showChildPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {childError && (
                      <div className="animate-error-shake flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>{childError}</span>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={childSubmitting || !selectedChild}
                      className="flex w-full min-h-[50px] items-center justify-center gap-2 rounded-2xl bg-[#005F56] px-5 py-3 text-sm sm:text-base font-bold text-white shadow-sm transition hover:bg-[#004E47] active:scale-[0.99] disabled:opacity-60 dark:bg-[#7DD6C9] dark:text-[#003732]"
                    >
                      {childSubmitting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <UserCheck className="h-4 w-4" />
                      )}
                      <span>
                        {selectedChild
                          ? tr(
                              `${selectedChild.name} को पढाइ सुरु गर्नुहोस्`,
                              `Sign in as ${selectedChild.name}`,
                              `${selectedChild.name} لاگ ان کریں`
                            )
                          : tr('पढाइ सुरु गर्नुहोस्', 'Start Studying', 'مطالعہ شروع کریں')}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </button>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[#6E7977] dark:text-[#889390]">
                      <span>
                        {tr(
                          'अर्को परिवारको खाता खोल्न चाहनुहुन्छ?',
                          'Different user on this device?',
                          'دوسرے اکاؤنٹ سے لاگ ان کرنا ہے؟'
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          void switchFamilyOnDevice();
                          setPortalTab('parent');
                        }}
                        className="font-semibold text-[#844229] hover:underline dark:text-[#FFB59C]"
                      >
                        {tr('अर्को Gmail खाता बदल्नुहोस्', 'Switch Gmail Account', 'دوسرا جی میل اکاؤنٹ')}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            ) : (
              /* ============================================================== */
              /* PARENT / ACCOUNT PORTAL — USER ID LOGIN, CREATE ACCOUNT, GMAIL */
              /* ============================================================== */
              <div className="mt-3.5 space-y-2.5">
                {/* 2-Tab Switch: User ID Login / Create Account (No Gmail Required) */}
                <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#BDC9C6]/80 bg-[#F1F4F2] p-1 dark:border-[#3E4947] dark:bg-[#1C201F]">
                  <button
                    type="button"
                    onClick={() => {
                      setAccountMode('login');
                      setAccountError(null);
                    }}
                    className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                      accountMode === 'login'
                        ? 'bg-white text-[#005F56] shadow-sm dark:bg-[#2B3331] dark:text-[#7DD6C9]'
                        : 'text-[#45645F] hover:text-[#181C1B] dark:text-[#889390] dark:hover:text-white'
                    }`}
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    <span>{tr('User ID लगइन', 'User ID Login', 'یوزر آئی ڈی لاگ ان')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAccountMode('signup');
                      setAccountError(null);
                    }}
                    className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                      accountMode === 'signup'
                        ? 'bg-white text-[#005F56] shadow-sm dark:bg-[#2B3331] dark:text-[#7DD6C9]'
                        : 'text-[#45645F] hover:text-[#181C1B] dark:text-[#889390] dark:hover:text-white'
                    }`}
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    <span>{tr('नयाँ खाता बनाउनुहोस्', 'Create Account', 'نیا اکاؤنٹ بنائیں')}</span>
                  </button>
                </div>

                {accountMode === 'login' ? (
                  <form onSubmit={(e) => void handleUserIdLoginSubmit(e)} autoComplete="on" className="space-y-2.5">
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E7977]" />
                      <input
                        type="text"
                        autoCapitalize="none"
                        autoCorrect="off"
                        autoComplete="username"
                        disabled={accountSubmitting}
                        value={loginUserId}
                        onChange={(e) => {
                          setLoginUserId(e.target.value);
                          setAccountError(null);
                        }}
                        placeholder={tr('User ID लेख्नुहोस् (जस्तै: rahul01)', 'Enter User ID (e.g. rahul01)', 'یوزر آئی ڈی لکھیں (مثلاً: rahul01)')}
                        className="w-full min-h-[46px] rounded-xl border border-[#BDC9C6] bg-white py-2.5 pl-10 pr-3.5 text-sm outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C201F]"
                      />
                    </div>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E7977]" />
                      <input
                        type={showLoginUserPass ? 'text' : 'password'}
                        autoComplete="current-password"
                        disabled={accountSubmitting}
                        value={loginUserPassword}
                        onChange={(e) => {
                          setLoginUserPassword(e.target.value);
                          setAccountError(null);
                        }}
                        placeholder={tr('पासवर्ड लेख्नुहोस्', 'Enter password', 'پاس ورڈ لکھیں')}
                        className="w-full min-h-[46px] rounded-xl border border-[#BDC9C6] bg-white py-2.5 pl-10 pr-10 text-sm outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C201F]"
                      />
                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={() => setShowLoginUserPass((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6E7977]"
                      >
                        {showLoginUserPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {accountError && (
                      <div className="animate-error-shake flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>{accountError}</span>
                      </div>
                    )}
                    <button
                      type="submit"
                      disabled={accountSubmitting}
                      className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-2xl bg-[#005F56] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#004E47] active:scale-[0.99] disabled:opacity-60 dark:bg-[#7DD6C9] dark:text-[#003732]"
                    >
                      {accountSubmitting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <ArrowRight className="h-4 w-4" />
                      )}
                      <span>{tr('User ID बाट लगइन गर्नुहोस्', 'Sign in with User ID', 'یوزر آئی ڈی سے لاگ ان کریں')}</span>
                    </button>
                  </form>
                ) : (
                  <form onSubmit={(e) => void handleUserIdSignupSubmit(e)} autoComplete="off" className="space-y-3">
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E7977]" />
                      <input
                        type="text"
                        disabled={accountSubmitting}
                        value={signupFullName}
                        onChange={(e) => {
                          setSignupFullName(e.target.value);
                          setAccountError(null);
                        }}
                        placeholder={tr('पूरा नाम (Full Name)', 'Full Name', 'پورا نام')}
                        className="w-full min-h-[44px] rounded-xl border border-[#BDC9C6] bg-white py-2.5 pl-10 pr-3.5 text-sm outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C201F]"
                      />
                    </div>
                    <div>
                      <div className="relative">
                        <UserCheck className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E7977]" />
                        <input
                          type="text"
                          autoCapitalize="none"
                          autoCorrect="off"
                          disabled={accountSubmitting}
                          value={signupUserId}
                          onChange={(e) => {
                            setSignupUserId(e.target.value.toLowerCase().replace(/\s+/g, ''));
                            setAccountError(null);
                          }}
                          placeholder={tr('आफ्नो User ID बनाउनुहोस् (जस्तै: rahul01)', 'Choose a User ID (e.g. rahul01)', 'اپنا یوزر آئی ڈی بنائیں (مثلاً: rahul01)')}
                          className="w-full min-h-[44px] rounded-xl border border-[#BDC9C6] bg-white py-2.5 pl-10 pr-3.5 text-sm outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C201F]"
                        />
                      </div>
                      <p className="mt-1 px-1 text-[11px] text-[#6E7977] dark:text-[#889390]">
                        {tr('सानो अक्षर (a-z), अंक (0-9), . _ - मात्र · Gmail बिना नै चल्छ।', 'Use lowercase a-z, 0-9, . _ - · No Gmail required.', 'چھوٹے حروف a-z، 0-9، . _ - · جی میل کی ضرورت نہیں۔')}
                      </p>
                    </div>
                    <div className="space-y-1.5">
                      <p className="px-1 text-[11px] font-semibold text-[#45645F] dark:text-[#BDC9C6]">
                        {tr('खाताको प्रकार छान्नुहोस्:', 'Select Account Type:', 'اکاؤنٹ کی قسم منتخب کریں:')}
                      </p>
                      <div className="grid grid-cols-3 gap-1.5">
                        {([
                          { key: 'parent' as const, icon: Users, ne: 'अभिभावक', en: 'Parent', ur: 'والدین' },
                          { key: 'student' as const, icon: GraduationCap, ne: 'विद्यार्थी', en: 'Student', ur: 'طالب علم' },
                          { key: 'general' as const, icon: User, ne: 'व्यक्तिगत / अन्य', en: 'Personal / Other', ur: 'ذاتی / دیگر' },
                        ]).map((opt) => {
                          const Icon = opt.icon;
                          const selected = signupAccountType === opt.key;
                          return (
                            <button
                              key={opt.key}
                              type="button"
                              onClick={() => setSignupAccountType(opt.key)}
                              className={`flex min-h-[40px] flex-col items-center justify-center gap-0.5 rounded-xl border px-1.5 py-1.5 text-[11px] font-bold leading-tight transition ${
                                selected
                                  ? 'border-[#005F56] bg-[#005F56]/10 text-[#005F56] dark:border-[#7DD6C9] dark:bg-[#005F56]/25 dark:text-[#7DD6C9]'
                                  : 'border-[#BDC9C6] bg-white text-[#45645F] dark:border-[#3E4947] dark:bg-[#1C201F] dark:text-[#889390]'
                              }`}
                            >
                              <Icon className="h-3.5 w-3.5 shrink-0" />
                              <span className="text-center">{tr(opt.ne, opt.en, opt.ur)}</span>
                            </button>
                          );
                        })}
                      </div>
                      <p className="px-1 text-[10px] leading-snug text-[#6E7977] dark:text-[#889390]">
                        {signupAccountType === 'parent'
                          ? tr('अभिभावकले बच्चाहरूको अलग ID, कक्षा र पढाइ व्यवस्थापन गर्न सक्नुहुन्छ।', 'Manage Child IDs, classes, and study progress.', 'بچوں کی آئی ڈی، کلاس اور پڑھائی کا انتظام کریں۔')
                          : signupAccountType === 'student'
                            ? tr('विद्यार्थीको लागि सिधै किताब, अभ्यास, विज्ञान र कम्प्युटर सिकाइ।', 'Direct access to books, labs, quizzes, and study tools.', 'کتابوں، مشقوں اور سیکھنے تک براہِ راست رسائی۔')
                            : tr('अभिभावक वा विद्यार्थी बाहेक शिक्षक, युवा वा अन्य जो कोहीको लागि व्यक्तिगत खाता।', 'For anyone else — teachers, adults, or self-learners using the full app.', 'اساتذہ یا کسی بھی عام صارف کے لیے ذاتی اکاؤنٹ۔')}
                      </p>
                    </div>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E7977]" />
                      <input
                        type={showSignupPass ? 'text' : 'password'}
                        autoComplete="new-password"
                        disabled={accountSubmitting}
                        value={signupPassword}
                        onChange={(e) => {
                          setSignupPassword(e.target.value);
                          setAccountError(null);
                        }}
                        placeholder={tr('पासवर्ड (कम्तीमा ६ अक्षर)', 'Password (min 6 characters)', 'پاس ورڈ (کم از کم 6 حروف)')}
                        className="w-full min-h-[44px] rounded-xl border border-[#BDC9C6] bg-white py-2.5 pl-10 pr-10 text-sm outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C201F]"
                      />
                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={() => setShowSignupPass((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6E7977]"
                      >
                        {showSignupPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    <div className="relative">
                      <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E7977]" />
                      <input
                        type={showSignupPass ? 'text' : 'password'}
                        autoComplete="new-password"
                        disabled={accountSubmitting}
                        value={signupConfirmPassword}
                        onChange={(e) => {
                          setSignupConfirmPassword(e.target.value);
                          setAccountError(null);
                        }}
                        placeholder={tr('पासवर्ड दोहोर्याउनुहोस्', 'Confirm Password', 'پاس ورڈ دوبارہ لکھیں')}
                        className="w-full min-h-[44px] rounded-xl border border-[#BDC9C6] bg-white py-2.5 pl-10 pr-3.5 text-sm outline-none focus:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C201F]"
                      />
                    </div>
                    {accountError && (
                      <div className="animate-error-shake flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>{accountError}</span>
                      </div>
                    )}
                    <button
                      type="submit"
                      disabled={accountSubmitting}
                      className="flex w-full min-h-[50px] items-center justify-center gap-2 rounded-2xl bg-[#005F56] px-5 py-3 text-sm sm:text-base font-bold text-white shadow-sm transition hover:bg-[#004E47] active:scale-[0.99] disabled:opacity-60 dark:bg-[#7DD6C9] dark:text-[#003732]"
                    >
                      {accountSubmitting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <UserPlus className="h-4 w-4" />
                      )}
                      <span>{tr('खाता बनाउनुहोस् र लगइन गर्नुहोस्', 'Create Account & Sign In', 'اکاؤنٹ بنائیں اور لاگ ان کریں')}</span>
                    </button>
                  </form>
                )}

                <div className="flex items-center gap-3 text-[11px] font-medium text-[#6E7977] dark:text-[#889390]">
                  <span className="h-px flex-1 bg-[#BDC9C6]/70 dark:bg-[#3E4947]" />
                  <span>{tr('वा Gmail बाट लगइन', 'or continue with Google', 'یا جی میل سے لاگ ان')}</span>
                  <span className="h-px flex-1 bg-[#BDC9C6]/70 dark:bg-[#3E4947]" />
                </div>

                <button
                  type="button"
                  disabled={gmailLoading}
                  onClick={() => void handleParentGmailSignIn()}
                  className="flex w-full min-h-[42px] items-center justify-center gap-2.5 rounded-2xl border border-[#BDC9C6] bg-white px-4 py-2 text-xs sm:text-sm font-bold text-[#181C1B] shadow-sm transition hover:border-[#844229] hover:bg-[#F1F4F2] active:scale-[0.99] disabled:opacity-60 dark:border-[#3E4947] dark:bg-[#262B2A] dark:text-white dark:hover:border-[#FFB59C]"
                >
                  {gmailLoading ? (
                    <Loader2 className="h-5 w-5 animate-spin text-[#844229] dark:text-[#FFB59C]" />
                  ) : (
                    <GoogleIcon className="h-5 w-5 shrink-0" />
                  )}
                  <span>
                    {tr(
                      'Gmail बाट लगइन (Google)',
                      'Continue with Google (Gmail)',
                      'گوگل (جی میل) سے لاگ ان'
                    )}
                  </span>
                </button>

                {gmailError && (
                  <div className="animate-error-shake flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{gmailError}</span>
                  </div>
                )}

                <p className="rounded-xl border border-[#005F56]/20 bg-[#005F56]/5 px-3 py-1.5 text-[10.5px] leading-snug text-[#3E4947] dark:border-[#7DD6C9]/20 dark:bg-[#005F56]/15 dark:text-[#BDC9C6]">
                  {tr(
                    'हरेक प्रयोगकर्ताले आफ्नो अलग User ID वा Gmail बाट खाता बनाउन सक्छन् — सबैको बच्चा ID, कक्षा र पढाइ डाटा १००% अलग र सुरक्षित रहन्छ।',
                    'Every user can sign in with their own User ID or Gmail — each account’s Child IDs, classes, and study data stay 100% private and separate.',
                    'ہر صارف اپنے الگ یوزر آئی ڈی یا جی میل سے اکاؤنٹ بنا سکتا ہے — ہر صارف کا ڈیٹا ۱۰۰٪ الگ اور محفوظ رہتا ہے۔'
                  )}
                </p>

                <div className="flex items-center gap-3 text-[11px] font-medium text-[#6E7977] dark:text-[#889390]">
                  <span className="h-px flex-1 bg-[#BDC9C6]/70 dark:bg-[#3E4947]" />
                  <span>{tr('अफलाइन अभिभावक पहुँच', 'Offline Parent Access', 'آف لائن والدین رسائی')}</span>
                  <span className="h-px flex-1 bg-[#BDC9C6]/70 dark:bg-[#3E4947]" />
                </div>

                {!needsInitialSetup && account?.parentPasswordHash ? (
                  <>
                    {!showOfflinePasswordBox ? (
                      <button
                        type="button"
                        onClick={() => setShowOfflinePasswordBox(true)}
                        className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-2xl border border-[#BDC9C6] bg-[#F1F4F2] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#181C1B] transition hover:bg-[#E5E9E7] dark:border-[#3E4947] dark:bg-[#1C201F] dark:text-[#DFE3E1]"
                      >
                        <KeyRound className="h-4 w-4 text-[#844229] dark:text-[#FFB59C]" />
                        <span>
                          {tr(
                            'अफलाइन अभिभावक पासवर्डबाट लगइन',
                            'Sign in with Offline Parent Password',
                            'آف لائن والدین پاس ورڈ سے لاگ ان'
                          )}
                        </span>
                      </button>
                    ) : (
                      <form
                        key={parentShakeKey}
                        onSubmit={(e) => void handleParentLoginSubmit(e)}
                        autoComplete="off"
                        className="space-y-3"
                      >
                        {isParentLockedOut && (
                          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
                            सुरक्षा लक: {lockoutRemainingSeconds}s पर्खनुहोस्।
                          </p>
                        )}
                        <div className="relative">
                          <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E7977]" />
                          <input
                            type={showParentPassword ? 'text' : 'password'}
                            disabled={isParentLockedOut || parentSubmitting}
                            autoComplete="current-password"
                            value={parentPassword}
                            onChange={(e) => {
                              setParentPassword(e.target.value);
                              setParentError(null);
                            }}
                            placeholder={tr(
                              'अभिभावक पासवर्ड लेख्नुहोस्',
                              'Enter Parent Password',
                              'والدین کا پاس ورڈ لکھیں'
                            )}
                            className="w-full min-h-[44px] rounded-xl border border-[#BDC9C6] bg-white py-2.5 pl-10 pr-10 text-sm outline-none focus:border-[#844229] dark:border-[#3E4947] dark:bg-[#1C201F]"
                          />
                          <button
                            type="button"
                            tabIndex={-1}
                            onClick={() => setShowParentPassword((v) => !v)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6E7977]"
                          >
                            {showParentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                        {parentError && (
                          <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{parentError}</p>
                        )}
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setAuthView('recovery')}
                            className="text-xs font-semibold text-[#005F56] hover:underline dark:text-[#7DD6C9]"
                          >
                            {tr('पासवर्ड बिर्सनुभयो?', 'Forgot Password?', 'پاس ورڈ بھول گئے؟')}
                          </button>
                          <button
                            type="submit"
                            disabled={isParentLockedOut || parentSubmitting}
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#844229] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6E3621] disabled:opacity-60 dark:bg-[#FFB59C] dark:text-[#561F09]"
                          >
                            {parentSubmitting ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Lock className="h-3.5 w-3.5" />
                            )}
                            <span>{tr('अनलक गर्नुहोस्', 'Unlock', 'ان لاک')}</span>
                          </button>
                        </div>
                      </form>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setAuthView('offline-setup')}
                    className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-2xl border border-[#BDC9C6] bg-[#F1F4F2] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#181C1B] transition hover:bg-[#E5E9E7] dark:border-[#3E4947] dark:bg-[#1C201F] dark:text-[#DFE3E1]"
                  >
                    <ShieldCheck className="h-4 w-4 text-[#844229] dark:text-[#FFB59C]" />
                    <span>
                      {tr(
                        'अफलाइन अभिभावक खाता दर्ता गर्नुहोस्',
                        'Register Offline Parent Account',
                        'آف لائن والدین اکاؤنٹ بنائیں'
                      )}
                    </span>
                  </button>
                )}
              </div>
            )}

            {/* Restore Backup Footer Utility */}
            <div className="mt-3 flex items-center justify-between border-t border-[#BDC9C6]/50 pt-2.5 text-[11px] text-[#3E4947] dark:border-[#3E4947] dark:text-[#BDC9C6]">
              <span>
                {studentProfiles.length > 0
                  ? `${studentProfiles.length} Child ID${studentProfiles.length > 1 ? 's' : ''} · Offline Ready`
                  : 'Nepal CDC 1–10 · Offline Ready'}
              </span>
              <div>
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
                  className="inline-flex items-center gap-1 font-semibold text-[#005F56] hover:underline dark:text-[#7DD6C9]"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>{tr('ब्याकअप रिस्टोर', 'Restore Backup', 'بیک اپ بحال کریں')}</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer (Super Admin & Admin Portal completely hidden from public view) */}
      <footer className="relative z-10 shrink-0 px-3 py-2 text-center text-[11px] text-[#6E7977] dark:text-[#889390]">
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 leading-tight">
          <span>{APP_INFO.appName}</span>
          <span aria-hidden="true">·</span>
          <span>{APP_INFO.developerCredit}</span>
          <span aria-hidden="true">·</span>
          <span
            onClick={handleSecretOwnerTap}
            className="font-mono-num select-none"
          >
            v{APP_INFO.version}
          </span>
        </div>
      </footer>

      {/* Login-Screen App Update Modal */}
      {updateModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={tr('एप अपडेट', 'App Update', 'ایپ اپ ڈیٹ')}
        >
          <div className="w-full max-w-md rounded-3xl border border-[#BDC9C6] bg-white p-5 shadow-2xl dark:border-[#3E4947] dark:bg-[#181C1B]">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#C7EAE3] text-[#005F56] dark:bg-[#2F4F4A] dark:text-[#7DD6C9]">
                  <Download className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-lg font-bold text-[#181C1B] dark:text-white">
                    {tr('एप अपडेट केन्द्र', 'App Update', 'ایپ اپ ڈیٹ')}
                  </h3>
                  <p className="text-xs text-[#3E4947] dark:text-[#BDC9C6]">
                    {tr(
                      'लगइन नगरीकनै नयाँ संस्करण जाँच र अपडेट गर्नुहोस्',
                      'Check and install the latest version right from login',
                      'لاگ ان کیے بغیر تازہ ترین ورژن چیک اور اپ ڈیٹ کریں'
                    )}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setUpdateModalOpen(false)}
                className="rounded-xl p-1.5 text-[#3E4947] hover:bg-[#EBEFED] dark:text-[#BDC9C6] dark:hover:bg-[#262B2A]"
                aria-label={tr('बन्द गर्नुहोस्', 'Close', 'بند کریں')}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Version Summary Grid */}
            <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-2xl border border-[#BDC9C6]/60 bg-[#F6FAF8] p-3 text-xs dark:border-[#3E4947] dark:bg-[#101413]">
              <div>
                <p className="text-[11px] text-[#6E7977] dark:text-[#889390]">
                  {tr('अहिलेको संस्करण', 'Current Version', 'موجودہ ورژن')}
                </p>
                <p className="mt-0.5 font-mono-num text-sm font-bold text-[#181C1B] dark:text-white">
                  v{updateState.currentVersion || APP_INFO.version}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#6E7977] dark:text-[#889390]">
                  {tr('नयाँ संस्करण', 'Latest Version', 'تازہ ترین ورژن')}
                </p>
                <p className="mt-0.5 font-mono-num text-sm font-bold text-[#005F56] dark:text-[#7DD6C9]">
                  {updateState.status === 'checking'
                    ? tr('जाँच हुँदैछ...', 'Checking...', 'چیک ہو رہا ہے...')
                    : updateState.remoteVersion
                      ? `v${updateState.remoteVersion}`
                      : '—'}
                </p>
              </div>
            </div>

            {/* Status Message */}
            <div className="mt-3">
              {updateState.status === 'checking' && (
                <div className="flex items-center gap-2 rounded-2xl border border-[#BDC9C6]/60 bg-[#F1F4F2] px-3.5 py-2.5 text-xs font-medium text-[#181C1B] dark:border-[#3E4947] dark:bg-[#1C201F] dark:text-[#DFE3E1]">
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#005F56] dark:text-[#7DD6C9]" />
                  <span>
                    {tr(
                      'नयाँ अपडेट उपलब्ध छ कि छैन जाँच गरिँदैछ...',
                      'Checking GitHub Releases & server for updates...',
                      'تازہ ترین اپ ڈیٹ چیک کیا جا رہا ہے...'
                    )}
                  </span>
                </div>
              )}

              {updateState.status === 'up-to-date' && (
                <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>
                    {tr(
                      `तपाईंको एप पूर्ण रूपमा अपडेट छ (v${updateState.currentVersion || APP_INFO.version})।`,
                      `Your app is already up to date (v${updateState.currentVersion || APP_INFO.version}).`,
                      `آپ کی ایپ بالکل اپ ڈیٹ ہے (v${updateState.currentVersion || APP_INFO.version})۔`
                    )}
                  </span>
                </div>
              )}

              {updateState.status === 'update-available' && (
                <div className="space-y-2.5 rounded-2xl border border-[#005F56]/30 bg-[#E6F7F4] p-3.5 dark:border-[#7DD6C9]/30 dark:bg-[#003732]/40">
                  <p className="text-xs font-bold text-[#005F56] dark:text-[#ACFFF2]">
                    {tr(
                      `नयाँ संस्करण v${updateState.remoteVersion || ''} उपलब्ध छ! तपाईंको डेटा सुरक्षित रहनेछ।`,
                      `New version v${updateState.remoteVersion || ''} is ready! Your saved data stays safe.`,
                      `نیا ورژن v${updateState.remoteVersion || ''} دستیاب ہے! آپ کا ڈیٹا محفوظ رہے گا۔`
                    )}
                  </p>

                  {/* Windows Desktop EXE Auto-Install */}
                  {isDesktopElectron && updateState.exeUrl && (
                    <button
                      type="button"
                      disabled={installingExeUpdate}
                      onClick={() => void handleRunExeUpdate()}
                      className="flex w-full min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#005F56] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#004E47] disabled:opacity-60 dark:bg-[#7DD6C9] dark:text-[#003732]"
                    >
                      {installingExeUpdate ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Download className="h-4 w-4" />
                      )}
                      <span>
                        {installingExeUpdate
                          ? tr('EXE डाउनलोड र इन्स्टल हुँदैछ...', 'Downloading & installing EXE...', 'EXE ڈاؤن لوڈ اور انسٹال ہو رہا ہے...')
                          : tr('अहिले नै EXE अपडेट गर्नुहोस्', 'Download & Install EXE Update', 'ابھی EXE اپ ڈیٹ انسٹال کریں')}
                      </span>
                    </button>
                  )}

                  {/* Android APK Download */}
                  {!isDesktopElectron && isAndroidRuntime && updateState.apkUrl && (
                    <a
                      href={updateState.apkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex w-full min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#005F56] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#004E47] dark:bg-[#7DD6C9] dark:text-[#003732]"
                    >
                      <Download className="h-4 w-4" />
                      <span>
                        {tr('नयाँ Android APK डाउनलोड गर्नुहोस्', 'Download Latest Android APK', 'تازہ ترین Android APK ڈاؤن لوڈ کریں')}
                      </span>
                    </a>
                  )}

                  {/* Web App One-Click Update */}
                  {!isDesktopElectron && !isAndroidRuntime && (
                    <button
                      type="button"
                      disabled={applyingWebUpdate}
                      onClick={() => void handleRunWebUpdate()}
                      className="flex w-full min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#005F56] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#004E47] disabled:opacity-60 dark:bg-[#7DD6C9] dark:text-[#003732]"
                    >
                      {applyingWebUpdate ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <RefreshCw className="h-4 w-4" />
                      )}
                      <span>
                        {tr('अहिले नै वेब एप अपडेट गर्नुहोस्', 'Update Web App Now', 'ابھی ویب ایپ اپ ڈیٹ کریں')}
                      </span>
                    </button>
                  )}

                  {/* Direct Installer Links (APK / EXE / Release Page) */}
                  <div className="flex flex-wrap gap-2 pt-0.5">
                    {updateState.exeUrl && !isDesktopElectron && (
                      <a
                        href={updateState.exeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-xl border border-[#005F56]/30 bg-white px-3 py-1.5 text-[11px] font-semibold text-[#005F56] hover:bg-[#F6FAF8] dark:border-[#7DD6C9]/30 dark:bg-[#181C1B] dark:text-[#7DD6C9]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Windows EXE</span>
                      </a>
                    )}
                    {updateState.apkUrl && !isAndroidRuntime && (
                      <a
                        href={updateState.apkUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-xl border border-[#005F56]/30 bg-white px-3 py-1.5 text-[11px] font-semibold text-[#005F56] hover:bg-[#F6FAF8] dark:border-[#7DD6C9]/30 dark:bg-[#181C1B] dark:text-[#7DD6C9]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Android APK</span>
                      </a>
                    )}
                    {updateState.releaseUrl && (
                      <button
                        type="button"
                        onClick={() => void handleOpenExternalUpdateLink(updateState.releaseUrl)}
                        className="inline-flex items-center gap-1 rounded-xl border border-[#BDC9C6] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#3E4947] hover:bg-[#F1F4F2] dark:border-[#3E4947] dark:bg-[#181C1B] dark:text-[#BDC9C6]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>{tr('Release पेज', 'Release Page', 'ریلیز صفحہ')}</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {updateState.status === 'offline' && (
                <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    {tr(
                      'तपाईं अहिले अफलाइन हुनुहुन्छ। अपडेट जाँच गर्न इन्टरनेट जडान गर्नुहोस्।',
                      'You are offline. Connect to the internet to check for updates.',
                      'آپ اس وقت آف لائن ہیں۔ اپ ڈیٹ چیک کرنے کے لیے انٹرنیٹ سے جڑیں۔'
                    )}
                  </span>
                </div>
              )}

              {updateState.status === 'error' && (
                <div className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    {tr(
                      'अहिले अपडेट सर्भरमा जडान हुन सकेन। कृपया इन्टरनेट जाँच गरी पुनः प्रयास गर्नुहोस्।',
                      updateState.message || 'Could not reach the update server right now.',
                      'اس وقت اپ ڈیٹ سرور سے رابطہ نہیں ہو سکا۔ براہ کرم دوبارہ کوشش کریں۔'
                    )}
                  </span>
                </div>
              )}

              {updateActionError && (
                <p className="mt-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
                  {updateActionError}
                </p>
              )}
            </div>

            {/* Footer Controls */}
            <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#BDC9C6]/50 pt-3 dark:border-[#3E4947]">
              <button
                type="button"
                disabled={updateState.status === 'checking'}
                onClick={() => void handleManualUpdateCheck()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#BDC9C6] bg-[#F1F4F2] px-3.5 py-1.5 text-xs font-semibold text-[#181C1B] hover:bg-[#E5E9E7] disabled:opacity-60 dark:border-[#3E4947] dark:bg-[#262B2A] dark:text-[#DFE3E1]"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${
                    updateState.status === 'checking' ? 'animate-spin' : ''
                  }`}
                />
                <span>{tr('फेरि जाँच गर्नुहोस्', 'Check Again', 'دوبارہ چیک کریں')}</span>
              </button>
              <button
                type="button"
                onClick={() => setUpdateModalOpen(false)}
                className="inline-flex min-h-[38px] items-center rounded-xl bg-[#005F56] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#004E47] dark:bg-[#7DD6C9] dark:text-[#003732]"
              >
                {tr('बन्द गर्नुहोस्', 'Close', 'بند کریں')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
