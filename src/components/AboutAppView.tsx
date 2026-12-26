import React, { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  DatabaseBackup,
  FileQuestion,
  FileText,
  GraduationCap,
  HardDrive,
  Info,
  KeyRound,
  Lock,
  MessageSquareText,
  PenTool,
  Phone,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Trophy,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import { APP_INFO, APP_MAIN_FEATURES } from '../lib/appInfo';
import {
  applyPendingAppUpdate,
  checkForAppUpdateNow,
  getAppUpdateCheckState,
  getDesktopUpdaterBridge,
  isNewerSemver,
  runDesktopExeAutoUpdate,
  subscribeAppUpdateState,
  type AppUpdateCheckState,
} from '../lib/autoVersionUpdater';
import { PARENT_LOCK_MESSAGE_NE } from '../lib/securityEngine';
import { BrandLogo } from './BrandLogo';

interface LiveUpdateStatusResponse {
  appName?: string;
  currentVersion?: string;
  buildNumber?: string;
  packageFormats?: string[];
  backups?: Array<{ id: string; createdAt?: string; verified?: boolean }>;
  history?: Array<{
    version?: string;
    packageType?: string;
    status?: string;
    installedAt?: string;
  }>;
}

const FEATURE_ICONS: Array<React.ComponentType<{ className?: string }>> = [
  BookOpen, // 1. My Books
  FileText, // 2. PDF Library
  MessageSquareText, // 3. Digital Teacher
  PenTool, // 4. Writing Canvas
  ClipboardCheck, // 5. Study Notes
  FileQuestion, // 6. Question & Answer
  CheckCircle2, // 7. Homework Practice
  Trophy, // 8. Quiz & Test
  TrendingUp, // 9. My Progress
  Award, // 10. My Stars
  ShieldCheck, // 11. Parent Dashboard
  Calendar, // 12. Nepali Calendar
  HardDrive, // 13. Offline Learning
  DatabaseBackup, // 14. Backup & Restore
  KeyRound, // 15. Parent Password Security
  RefreshCw, // 16. Offline Updates
  GraduationCap, // 17. Dynamic Class Management
  Sparkles, // 18. PDF-to-Text Smart Books
];

export const AboutAppView: React.FC = () => {
  const {
    effectiveRole,
    classrooms,
    setActiveView,
    requestParentUnlock,
    books,
    readingProgress,
    customQaItems,
    showToast,
  } = useSchool();

  const [updateStatus, setUpdateStatus] = useState<LiveUpdateStatusResponse | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [statusReachable, setStatusReachable] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [onlineUpdate, setOnlineUpdate] = useState<AppUpdateCheckState>(() =>
    getAppUpdateCheckState()
  );
  const [exeUpdating, setExeUpdating] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState(false);
  const desktopBridge = getDesktopUpdaterBridge();

  useEffect(() => {
    return subscribeAppUpdateState(setOnlineUpdate);
  }, []);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function fetchStatus() {
      try {
        const response = await fetch('/api/update/status', { signal: controller.signal });
        if (!response.ok) {
          throw new Error('Update status unavailable');
        }
        const data = (await response.json()) as LiveUpdateStatusResponse;
        if (active) {
          setUpdateStatus(data);
          setStatusReachable(true);
        }
      } catch {
        if (active) {
          setStatusReachable(false);
        }
      } finally {
        if (active) {
          setStatusLoading(false);
        }
      }
    }

    void fetchStatus();
    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  const serverVersionIsNewer = Boolean(
    updateStatus?.currentVersion &&
      isNewerSemver(updateStatus.currentVersion, APP_INFO.version)
  );
  const liveVersion = serverVersionIsNewer
    ? updateStatus!.currentVersion!
    : APP_INFO.version;
  const liveBuildNumber = serverVersionIsNewer
    ? updateStatus?.buildNumber || APP_INFO.buildNumber
    : APP_INFO.buildNumber;
  const latestUpdateRecord = updateStatus?.history?.[0];
  const backupCount = updateStatus?.backups?.length ?? 0;

  const updateStatusLabel = statusLoading
    ? 'जाँच हुँदैछ... (Checking status)'
    : statusReachable
      ? latestUpdateRecord?.version
        ? `Updated to v${latestUpdateRecord.version}${
            latestUpdateRecord.packageType
              ? ` (${latestUpdateRecord.packageType.toUpperCase()})`
              : ''
          } · ${backupCount} Backup Ready`
        : `Up to Date (v${liveVersion}) · Offline ZIP & EXE Ready`
      : `Offline Local Mode · v${liveVersion} Active`;

  const savedNotesCount =
    readingProgress.reduce(
      (sum, rp) => sum + (rp.highlights?.length || 0) + (rp.bookmarks?.length || 0),
      0
    ) + customQaItems.length;

  const offlineSupportLabel = isOnline
    ? `Offline Ready (IndexedDB Active · ${classrooms.length} Classes, ${books.length} Books, ${savedNotesCount} Saved Notes)`
    : `Offline Mode Active · ${classrooms.length} Classes, ${books.length} Books & ${savedNotesCount} Saved Notes Available Without Internet`;

  const handleCopyPhone = async () => {
    try {
      await navigator.clipboard.writeText(APP_INFO.developerContact);
      setCopiedPhone(true);
      showToast(`Developer Contact copied: ${APP_INFO.developerContact}`);
      window.setTimeout(() => setCopiedPhone(false), 2000);
    } catch {
      showToast(`Developer Contact: ${APP_INFO.developerContact}`);
    }
  };

  const handleManualUpdateCheck = async () => {
    const res = await checkForAppUpdateNow({ autoApply: false });
    if (res.status === 'update-available') {
      showToast(`नयाँ अपडेट v${res.remoteVersion || ''} उपलब्ध छ! (New update available)`);
    } else if (res.status === 'up-to-date') {
      showToast(`एप पहिले नै अपडेटेड छ (v${res.currentVersion || liveVersion})`);
    } else if (res.status === 'offline') {
      showToast('अपडेट जाँच गर्न इन्टरनेट जडान गर्नुहोस्।');
    } else if (res.status === 'error') {
      showToast('अहिले अपडेट जाँच गर्न सकिएन।');
    }
  };

  const handleOpenParentView = (target: 'parent' | 'update-center') => {
    if (effectiveRole === 'parent') {
      setActiveView(target);
      return;
    }
    requestParentUnlock(PARENT_LOCK_MESSAGE_NE, () => setActiveView(target));
  };

  return (
    <div className="space-y-6">
      {/* Header & About the App Card */}
      <section className="rounded-2xl border border-sky-200/80 bg-white p-5 sm:p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <BrandLogo size="xl" framed />
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  About {APP_INFO.appName}
                </h1>
                <span className="inline-flex items-center rounded-md bg-blue-50 px-2 py-0.5 font-mono-num text-xs font-semibold text-blue-700 dark:bg-blue-950/70 dark:text-blue-300">
                  v{liveVersion}
                </span>
              </div>
              <p className="text-xs sm:text-sm font-medium text-blue-700 dark:text-blue-400">
                {APP_INFO.edition}
              </p>
              <p className="max-w-3xl pt-1 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {APP_INFO.aboutDescription}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={onlineUpdate.status === 'checking'}
              onClick={() => void handleManualUpdateCheck()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${onlineUpdate.status === 'checking' ? 'animate-spin' : ''}`}
              />
              {onlineUpdate.status === 'checking' ? 'Checking...' : 'Check for Updates'}
            </button>
            <button
              type="button"
              onClick={() => handleOpenParentView('parent')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {effectiveRole === 'parent' ? (
                <ShieldCheck className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" />
              ) : (
                <Lock className="h-3.5 w-3.5 text-slate-500" />
              )}
              Parent Settings
            </button>
            <button
              type="button"
              onClick={() => handleOpenParentView('update-center')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Update Center
            </button>
          </div>
        </div>
      </section>

      {/* App Information Grid */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center gap-2">
          <Info className="h-4 w-4 text-blue-700 dark:text-blue-400" />
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            App Information
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {/* App Name */}
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              App Name
            </p>
            <p className="mt-1 font-display text-sm font-bold text-slate-900 dark:text-white">
              {APP_INFO.appName}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              नेपाल पाठ्यक्रम · कक्षा १–कक्षा १० अध्ययन संस्करण
            </p>
          </div>

          {/* Developer Credit */}
          <div className="rounded-xl border border-blue-200/80 bg-blue-50/50 p-4 dark:border-blue-900/50 dark:bg-blue-950/20">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-400">
              Developer
            </p>
            <p className="mt-1 font-display text-sm font-bold text-slate-900 dark:text-white">
              {APP_INFO.developerCredit}
            </p>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              Dedicated Student Learning Platform
            </p>
          </div>

          {/* Developer Contact */}
          <div className="rounded-xl border border-blue-200/80 bg-blue-50/50 p-4 dark:border-blue-900/50 dark:bg-blue-950/20">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-400">
              Developer Contact
            </p>
            <div className="mt-1 flex items-center justify-between gap-2">
              <a
                href={APP_INFO.developerPhoneHref}
                className="inline-flex items-center gap-1.5 font-mono-num text-sm font-bold text-blue-800 hover:underline dark:text-blue-300"
              >
                <Phone className="h-3.5 w-3.5 shrink-0" />
                {APP_INFO.developerContact}
              </a>
              <button
                type="button"
                onClick={() => void handleCopyPhone()}
                className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-white px-2 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-50 dark:border-blue-800 dark:bg-slate-900 dark:text-blue-300"
              >
                {copiedPhone ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-600" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    Copy
                  </>
                )}
              </button>
            </div>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              Nepal Support Contact (+977)
            </p>
          </div>

          {/* App Version */}
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              App Version
            </p>
            <p className="mt-1 font-mono-num text-sm font-bold text-slate-900 dark:text-white">
              v{liveVersion}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Current Installed Release
            </p>
          </div>

          {/* Build Number */}
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Build Number
            </p>
            <p className="mt-1 font-mono-num text-sm font-bold text-slate-900 dark:text-white">
              Build {liveBuildNumber}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Verified Production Configuration
            </p>
          </div>

          {/* Current Update Status */}
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Current Update Status
            </p>
            <p className="mt-1 text-sm font-bold text-emerald-700 dark:text-emerald-400">
              {updateStatusLabel}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Parent Verification required for ZIP / EXE updates
            </p>
          </div>
        </div>

        {/* Live Online Auto-Update Check Bar */}
        <div
          className={`mt-4 flex flex-col gap-3 rounded-xl border px-4 py-3 sm:flex-row sm:items-center sm:justify-between ${
            onlineUpdate.status === 'update-available'
              ? 'border-amber-300 bg-amber-50/80 dark:border-amber-800 dark:bg-amber-950/40'
              : onlineUpdate.status === 'up-to-date'
                ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/50 dark:bg-emerald-950/30'
                : 'border-sky-200 bg-sky-50/70 dark:border-slate-700 dark:bg-slate-900/70'
          }`}
        >
          <div className="flex items-start gap-2.5">
            <RefreshCw
              className={`mt-0.5 h-4 w-4 shrink-0 ${
                onlineUpdate.status === 'checking'
                  ? 'animate-spin text-blue-700 dark:text-blue-400'
                  : onlineUpdate.status === 'update-available'
                    ? 'text-amber-700 dark:text-amber-400'
                    : onlineUpdate.status === 'up-to-date'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-600 dark:text-slate-300'
              }`}
            />
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                {onlineUpdate.status === 'checking'
                  ? 'Checking for Updates...'
                  : onlineUpdate.status === 'update-available'
                    ? `New Update Available (v${onlineUpdate.remoteVersion || 'latest'})`
                    : onlineUpdate.status === 'up-to-date'
                      ? `App is Up to Date (v${onlineUpdate.currentVersion || liveVersion})`
                      : onlineUpdate.status === 'offline'
                        ? 'Offline — Internet Required to Check Updates'
                        : onlineUpdate.status === 'error'
                          ? 'Unable to Check Updates Right Now'
                          : 'Online Auto-Update Ready'}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {onlineUpdate.lastCheckedAt
                  ? `Last checked: ${new Date(onlineUpdate.lastCheckedAt).toLocaleTimeString()}`
                  : 'Automatically checks online when opened & every 3 minutes (Web, APK & EXE).'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onlineUpdate.status === 'update-available' ? (
              <button
                type="button"
                onClick={() => void applyPendingAppUpdate()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Update Now
              </button>
            ) : null}
            {onlineUpdate.status === 'update-available' && desktopBridge?.installExeUpdate && onlineUpdate.exeUrl ? (
              <button
                type="button"
                disabled={exeUpdating}
                onClick={() => {
                  setExeUpdating(true);
                  void runDesktopExeAutoUpdate(onlineUpdate.exeUrl).then((res) => {
                    if (!res.ok) {
                      setExeUpdating(false);
                      showToast(res.error || 'Could not auto-update EXE right now.');
                    }
                  });
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${exeUpdating ? 'animate-spin' : ''}`} />
                {exeUpdating ? 'Updating EXE...' : 'Auto-Update EXE'}
              </button>
            ) : onlineUpdate.status === 'update-available' && onlineUpdate.apkUrl ? (
              <a
                href={onlineUpdate.apkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-800"
              >
                Download APK
              </a>
            ) : null}
            <button
              type="button"
              disabled={onlineUpdate.status === 'checking'}
              onClick={() => void handleManualUpdateCheck()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${onlineUpdate.status === 'checking' ? 'animate-spin' : ''}`}
              />
              {onlineUpdate.status === 'checking' ? 'Checking...' : 'Check Now'}
            </button>
          </div>
        </div>

        {/* Offline Support Status Bar */}
        <div className="mt-3 flex flex-col gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between dark:border-emerald-900/50 dark:bg-emerald-950/30">
          <div className="flex items-center gap-2.5">
            {isOnline ? (
              <Wifi className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
            ) : (
              <WifiOff className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
            )}
            <div>
              <p className="text-xs font-bold text-emerald-950 dark:text-emerald-200">
                Offline Support Status
              </p>
              <p className="text-xs text-emerald-800 dark:text-emerald-300">
                {offlineSupportLabel}
              </p>
            </div>
          </div>
          <span className="inline-flex w-fit items-center gap-1 rounded-lg bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 border border-emerald-200 dark:bg-slate-900 dark:border-emerald-800 dark:text-emerald-300">
            <HardDrive className="h-3 w-3" />
            Offline-First Storage
          </span>
        </div>
      </section>

      {/* Main Features (1-16) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-blue-700 dark:text-blue-400" />
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Main Features (मुख्य विशेषताहरू)
            </h2>
          </div>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {APP_MAIN_FEATURES.length} Student &amp; Parent Learning Features
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {APP_MAIN_FEATURES.map((feature, index) => {
            const IconComponent = FEATURE_ICONS[index] || BookOpen;
            return (
              <article
                key={feature.number}
                className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5 transition-colors hover:border-blue-200 hover:bg-blue-50/30 dark:border-slate-800 dark:bg-slate-950/50 dark:hover:border-blue-900/70"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-100/80 text-blue-700 dark:bg-blue-950/80 dark:text-blue-300">
                  <IconComponent className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono-num text-[11px] font-bold text-blue-700 dark:text-blue-400">
                      {feature.number}.
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {feature.title}
                    </h3>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {feature.description}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Developer Credit & Safety Note */}
      <section className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5 dark:border-slate-800 dark:bg-slate-900/70">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
              {APP_INFO.appName} — {APP_INFO.developerCredit}
            </p>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              Developer Contact:{' '}
              <a
                href={APP_INFO.developerPhoneHref}
                className="font-mono-num font-semibold text-blue-700 hover:underline dark:text-blue-400"
              >
                {APP_INFO.developerContact}
              </a>
            </p>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Version {liveVersion} · Build {liveBuildNumber} · नेपाल पाठ्यक्रम (कक्षा १–कक्षा १०)
          </p>
        </div>
      </section>
    </div>
  );
};
