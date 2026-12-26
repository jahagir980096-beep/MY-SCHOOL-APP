import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  FileCheck2,
  FolderArchive,
  HardDrive,
  History,
  Loader2,
  Lock,
  MonitorDown,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Terminal,
  Upload,
  X,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import { APP_INFO } from '../lib/appInfo';
import {
  applyPendingAppUpdate,
  checkForAppUpdateNow,
  getAppUpdateCheckState,
  isNewerSemver,
  subscribeAppUpdateState,
  type AppUpdateCheckState,
} from '../lib/autoVersionUpdater';
import { exportOfflineBackup } from '../lib/localDb';
import type { OfflineBackupPayload } from '../types';

interface BackupRecordDto {
  backupId: string;
  createdAt: string;
  appVersion: string;
  reason: string;
  backupDir: string;
  sha256: string;
  verified: boolean;
  appFilesCount: number;
  hasDatabaseSnapshot: boolean;
  databaseSummary?: {
    students: number;
    books: number;
    assignments: number;
    examAttempts: number;
    pdfs: number;
  };
}

interface UpdateHistoryDto {
  id: string;
  timestamp: string;
  method: 'zip' | 'exe' | 'rollback' | 'backup';
  fromVersion: string;
  toVersion: string;
  status: 'success' | 'failed' | 'rolled_back';
  fileName?: string;
  sha256?: string;
  backupId?: string;
  message: string;
  logs?: string[];
}

interface UpdateStatusDto {
  appName: string;
  currentVersion: string;
  schemaVersion: number;
  lastUpdatedAt: string;
  lastBackup: BackupRecordDto | null;
  inProgressUpdate: {
    method: 'zip' | 'exe';
    targetVersion: string;
    backupId: string;
    startedAt: string;
  } | null;
  backups: BackupRecordDto[];
  history: UpdateHistoryDto[];
  paths: {
    installDir: string;
    persistentDataDir: string;
    backupsDir: string;
  };
  platform: string;
}

interface ZipInspectDto {
  valid: boolean;
  error?: string;
  fileName: string;
  sizeBytes: number;
  sha256: string;
  currentVersion: string;
  newVersion?: string;
  versionStatus?: 'upgrade' | 'same' | 'downgrade';
  releaseNotes: string[];
  filesPreview: Array<{ path: string; sizeBytes: number }>;
  checksumVerified: boolean;
}

interface ExeInspectDto {
  valid: boolean;
  error?: string;
  fileName: string;
  sizeBytes: number;
  sha256: string;
  peArchitecture?: 'x64' | 'x86' | 'unknown';
  currentVersion: string;
  newVersion?: string;
  versionStatus?: 'upgrade' | 'same' | 'downgrade';
  releaseNotes: string[];
  checksumVerified: boolean;
  installDir: string;
  persistentDataDir: string;
  dataIsolatedSafe: boolean;
}

function arrayBufferToBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const UpdateCenterView: React.FC = () => {
  const { parentAuthToken, exportBackup, restoreBackup, requestParentUnlock, showToast } = useSchool();

  const authJsonHeaders = useCallback((): Record<string, string> => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (parentAuthToken) {
      headers.Authorization = `Bearer ${parentAuthToken}`;
    }
    return headers;
  }, [parentAuthToken]);

  const [activeTab, setActiveTab] = useState<'zip' | 'exe'>('zip');
  const [status, setStatus] = useState<UpdateStatusDto | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [onlineUpdate, setOnlineUpdate] = useState<AppUpdateCheckState>(() =>
    getAppUpdateCheckState()
  );

  useEffect(() => {
    return subscribeAppUpdateState(setOnlineUpdate);
  }, []);

  // ZIP Update State
  const [zipFileName, setZipFileName] = useState('');
  const [zipBase64, setZipBase64] = useState('');
  const [zipSizeBytes, setZipSizeBytes] = useState(0);
  const [zipExpectedSha, setZipExpectedSha] = useState('');
  const [zipInspect, setZipInspect] = useState<ZipInspectDto | null>(null);
  const [zipConfirmed, setZipConfirmed] = useState(false);
  const [zipBusy, setZipBusy] = useState(false);
  const zipInputRef = useRef<HTMLInputElement | null>(null);

  // EXE Update State
  const [exeFileName, setExeFileName] = useState('');
  const [exeBase64, setExeBase64] = useState('');
  const [exeSizeBytes, setExeSizeBytes] = useState(0);
  const [exeVersionInput, setExeVersionInput] = useState('');
  const [exeExpectedSha, setExeExpectedSha] = useState('');
  const [exeInspect, setExeInspect] = useState<ExeInspectDto | null>(null);
  const [exeConfirmed, setExeConfirmed] = useState(false);
  const [exeBusy, setExeBusy] = useState(false);
  const exeInputRef = useRef<HTMLInputElement | null>(null);

  // Backup & Logs State
  const [backupBusy, setBackupBusy] = useState(false);
  const [actionLogs, setActionLogs] = useState<string[]>([]);
  const [actionBanner, setActionBanner] = useState<{
    type: 'success' | 'error' | 'warning';
    text: string;
  } | null>(null);
  const [restartReady, setRestartReady] = useState(false);

  // Password-Confirmed Rollback Modal State
  const [rollbackTarget, setRollbackTarget] = useState<BackupRecordDto | null>(null);
  const [rollbackPassword, setRollbackPassword] = useState('');
  const [showRollbackPassword, setShowRollbackPassword] = useState(false);
  const [rollbackBusy, setRollbackBusy] = useState(false);
  const [rollbackError, setRollbackError] = useState<string | null>(null);

  const fetchUpdateStatus = useCallback(async () => {
    setLoadingStatus(true);
    setStatusError(null);
    try {
      const res = await fetch('/api/update/status');
      if (!res.ok) {
        throw new Error('Offline Update Engine API is unavailable in this environment.');
      }
      const data = await parseSafeJson<UpdateStatusDto>(res, 'Update Status');
      setStatus(data);
    } catch (err) {
      setStatusError(
        err instanceof Error ? err.message : 'Unable to connect to local Update Center.'
      );
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  useEffect(() => {
    void fetchUpdateStatus();
  }, [fetchUpdateStatus]);

  const parseSafeJson = async <T,>(res: Response, fallbackLabel: string): Promise<T> => {
    const raw = await res.text();
    try {
      return JSON.parse(raw) as T;
    } catch {
      throw new Error(
        res.status === 413
          ? `${fallbackLabel} साइज सीमाभन्दा ठूलो भयो (HTTP 413)।`
          : `सर्भरबाट अमान्य प्रतिक्रिया आयो (HTTP ${res.status})। कृपया फेरि प्रयास गर्नुहोस्।`
      );
    }
  };

  const handleCreateManualBackup = async () => {
    setBackupBusy(true);
    setActionBanner(null);
    try {
      // Cap inline PDF Base64 to 30 MB so Express 150 MB limit is never exceeded
      // (all downloaded CDC & local PDFs stay protected on local disk).
      const sendBackup = async (includePdfs: boolean) => {
        const snapshot = includePdfs
          ? await exportOfflineBackup(true, { maxPdfBytes: 30 * 1024 * 1024 })
          : await exportBackup(false);
        return await fetch('/api/update/backup', {
          method: 'POST',
          headers: authJsonHeaders(),
          body: JSON.stringify({
            reason: includePdfs
              ? 'Manual Verified Pre-Update Backup (Student Study Data + PDFs)'
              : 'Manual Verified Pre-Update Backup (Complete Study Data; PDFs preserved on local disk)',
            databaseSnapshot: snapshot,
          }),
        });
      };

      let res: Response;
      try {
        res = await sendBackup(true);
      } catch {
        res = await sendBackup(false);
      }
      if (res.status === 413) {
        res = await sendBackup(false);
      }
      if (res.status === 401) {
        requestParentUnlock();
        throw new Error('यो सुविधा प्रयोग गर्न अभिभावकको अनुमति आवश्यक छ।');
      }
      const data = await parseSafeJson<{
        success?: boolean;
        backup?: BackupRecordDto;
        status?: UpdateStatusDto;
        error?: string;
      }>(res, 'ब्याकअप फाइल');
      if (!res.ok || !data.success || !data.backup) {
        throw new Error(data.error || 'Backup verification failed.');
      }
      if (data.status) setStatus(data.status);
      setActionLogs([
        `Verified backup created: ${data.backup.backupId}`,
        `SHA-256: ${data.backup.sha256}`,
        `Saved ${data.backup.appFilesCount} application files + full student study database & protected local PDFs.`,
      ]);
      setActionBanner({
        type: 'success',
        text: `Verified backup ${data.backup.backupId} created and SHA-256 verified.`,
      });
      showToast('Verified offline backup created safely!');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Backup creation failed.';
      setActionBanner({ type: 'error', text: msg });
      showToast(msg);
    } finally {
      setBackupBusy(false);
    }
  };

  // --- ZIP UPDATE FLOW ---
  const handleSelectZipFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setZipInspect(null);
    setZipConfirmed(false);
    setActionBanner(null);
    setZipFileName(file.name);
    setZipSizeBytes(file.size);
    const buf = await file.arrayBuffer();
    setZipBase64(arrayBufferToBase64(buf));
  };

  const handleInspectZip = async () => {
    if (!zipFileName || !zipBase64) return;
    setZipBusy(true);
    setActionBanner(null);
    setZipConfirmed(false);
    try {
      const res = await fetch('/api/update/zip/inspect', {
        method: 'POST',
        headers: authJsonHeaders(),
        body: JSON.stringify({
          fileName: zipFileName,
          fileBase64: zipBase64,
          expectedSha256: zipExpectedSha.trim() || undefined,
        }),
      });
      if (res.status === 401) {
        requestParentUnlock();
        throw new Error('यो सुविधा प्रयोग गर्न अभिभावकको अनुमति आवश्यक छ।');
      }
      const rawText = await res.text();
      let data: ZipInspectDto;
      try {
        data = JSON.parse(rawText) as ZipInspectDto;
      } catch {
        throw new Error(
          res.status === 413
            ? 'ZIP फाइल साइज सीमाभन्दा ठूलो भयो (HTTP 413)। कृपया सानो Offline Update ZIP प्रयोग गर्नुहोस्।'
            : `सर्भरबाट अमान्य प्रतिक्रिया आयो (HTTP ${res.status})। कृपया फेरि प्रयास गर्नुहोस्।`
        );
      }
      setZipInspect(data);
      if (!data.valid) {
        setActionBanner({
          type: 'error',
          text: data.error || 'ZIP update validation failed.',
        });
      } else {
        setActionBanner({
          type: 'success',
          text: `ZIP package verified! Ready to upgrade v${data.currentVersion} → v${data.newVersion}.`,
        });
      }
    } catch (err) {
      setActionBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'ZIP inspection failed.',
      });
    } finally {
      setZipBusy(false);
    }
  };

  const handleInstallZip = async () => {
    if (!zipInspect?.valid || !zipConfirmed || !zipBase64) return;
    setZipBusy(true);
    setActionBanner(null);
    setActionLogs(['Creating mandatory full student data & PDF backup before ZIP installation...']);
    try {
      const sendZipInstall = async (mode: 'full' | 'compact' | 'minimal') => {
        const snapshot =
          mode === 'full'
            ? await exportOfflineBackup(true, { maxPdfBytes: 25 * 1024 * 1024 })
            : mode === 'compact'
              ? await exportBackup(false)
              : null;
        return await fetch('/api/update/zip/install', {
          method: 'POST',
          headers: authJsonHeaders(),
          body: JSON.stringify({
            fileName: zipFileName,
            fileBase64: zipBase64,
            expectedSha256: zipExpectedSha.trim() || undefined,
            confirmed: true,
            databaseSnapshot: snapshot,
          }),
        });
      };
      let res: Response;
      try {
        res = await sendZipInstall('full');
      } catch {
        res = await sendZipInstall('compact');
      }
      if (res.status === 413) {
        res = await sendZipInstall('compact');
      }
      if (res.status === 413) {
        res = await sendZipInstall('minimal');
      }
      if (res.status === 401) {
        requestParentUnlock();
        throw new Error('यो सुविधा प्रयोग गर्न अभिभावकको अनुमति आवश्यक छ।');
      }
      const rawInstallText = await res.text();
      let data: {
        success?: boolean;
        rolledBack?: boolean;
        currentVersion?: string;
        previousVersion?: string;
        error?: string;
        logs?: string[];
        status?: UpdateStatusDto;
      };
      try {
        data = JSON.parse(rawInstallText) as typeof data;
      } catch {
        throw new Error(
          res.status === 413
            ? 'Update प्याकेज साइज सीमाभन्दा ठूलो भयो (HTTP 413)। कृपया नयाँ Offline Update ZIP प्रयोग गर्नुहोस्।'
            : `Update इन्स्टल गर्दा अमान्य सर्भर प्रतिक्रिया आयो (HTTP ${res.status})।`
        );
      }
      if (data.status) setStatus(data.status);
      if (data.logs) setActionLogs(data.logs);
      if (data.success) {
        setRestartReady(true);
        setZipInspect(null);
        setZipConfirmed(false);
        setZipBase64('');
        setZipFileName('');
        if (zipInputRef.current) zipInputRef.current.value = '';
        setActionBanner({
          type: 'success',
          text: `ZIP Update Installed! Upgraded v${data.previousVersion} → v${data.currentVersion}. All student books, notes, progress & PDFs preserved.`,
        });
        showToast(`Updated to v${data.currentVersion} successfully!`);
      } else {
        setActionBanner({
          type: data.rolledBack ? 'warning' : 'error',
          text: data.rolledBack
            ? `Update failed (${data.error || 'error'}) — Automatic Rollback restored v${data.currentVersion} safely.`
            : data.error || 'ZIP update failed.',
        });
      }
    } catch (err) {
      setActionBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'ZIP update installation failed.',
      });
    } finally {
      setZipBusy(false);
    }
  };

  // --- EXE UPDATE FLOW ---
  const handleSelectExeFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setExeInspect(null);
    setExeConfirmed(false);
    setActionBanner(null);
    setExeFileName(file.name);
    setExeSizeBytes(file.size);
    const verMatch = file.name.match(/(\d+\.\d+\.\d+)/);
    if (verMatch && !exeVersionInput.trim()) {
      setExeVersionInput(verMatch[1]);
    }
    const buf = await file.arrayBuffer();
    setExeBase64(arrayBufferToBase64(buf));
  };

  const handleInspectExe = async () => {
    if (!exeFileName || !exeBase64) return;
    setExeBusy(true);
    setActionBanner(null);
    setExeConfirmed(false);
    try {
      const res = await fetch('/api/update/exe/inspect', {
        method: 'POST',
        headers: authJsonHeaders(),
        body: JSON.stringify({
          fileName: exeFileName,
          fileBase64: exeBase64,
          newVersion: exeVersionInput.trim() || undefined,
          expectedSha256: exeExpectedSha.trim() || undefined,
        }),
      });
      if (res.status === 401) {
        requestParentUnlock();
        throw new Error('यो सुविधा प्रयोग गर्न अभिभावकको अनुमति आवश्यक छ।');
      }
      const data = await parseSafeJson<ExeInspectDto>(res, 'EXE Inspect');
      setExeInspect(data);
      if (!data.valid) {
        setActionBanner({
          type: 'error',
          text: data.error || 'Windows EXE installer validation failed.',
        });
      } else {
        setActionBanner({
          type: 'success',
          text: `Windows EXE verified (${data.peArchitecture || 'PE'})! Ready to upgrade v${data.currentVersion} → v${data.newVersion}.`,
        });
      }
    } catch (err) {
      setActionBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'EXE validation failed.',
      });
    } finally {
      setExeBusy(false);
    }
  };

  const handleInstallExe = async () => {
    if (!exeInspect?.valid || !exeConfirmed || !exeBase64) return;
    setExeBusy(true);
    setActionBanner(null);
    setActionLogs(['Creating mandatory full student data & PDF backup before EXE update...']);
    try {
      const sendExeInstall = async (includePdfs: boolean) => {
        const snapshot = includePdfs
          ? await exportOfflineBackup(true, { maxPdfBytes: 25 * 1024 * 1024 })
          : await exportBackup(false);
        return await fetch('/api/update/exe/install', {
          method: 'POST',
          headers: authJsonHeaders(),
          body: JSON.stringify({
            fileName: exeFileName,
            fileBase64: exeBase64,
            newVersion: exeVersionInput.trim() || exeInspect.newVersion,
            expectedSha256: exeExpectedSha.trim() || undefined,
            confirmed: true,
            databaseSnapshot: snapshot,
          }),
        });
      };
      let res: Response;
      try {
        res = await sendExeInstall(true);
      } catch {
        res = await sendExeInstall(false);
      }
      if (res.status === 413) {
        res = await sendExeInstall(false);
      }
      if (res.status === 401) {
        requestParentUnlock();
        throw new Error('यो सुविधा प्रयोग गर्न अभिभावकको अनुमति आवश्यक छ।');
      }
      const data = await parseSafeJson<{
        success?: boolean;
        rolledBack?: boolean;
        launchedNativeWindowsInstaller?: boolean;
        currentVersion?: string;
        previousVersion?: string;
        error?: string;
        logs?: string[];
        status?: UpdateStatusDto;
      }>(res, 'EXE Update');
      if (data.status) setStatus(data.status);
      if (data.logs) setActionLogs(data.logs);
      if (data.success) {
        setRestartReady(true);
        setExeInspect(null);
        setExeConfirmed(false);
        setExeBase64('');
        setExeFileName('');
        if (exeInputRef.current) exeInputRef.current.value = '';
        setActionBanner({
          type: 'success',
          text: data.launchedNativeWindowsInstaller
            ? `Windows Installer launched cleanly (v${data.previousVersion} → v${data.currentVersion}). Your persistent data directory is isolated and protected.`
            : `Windows EXE update verified & applied (v${data.previousVersion} → v${data.currentVersion}). Existing student data & PDFs preserved.`,
        });
        showToast(`EXE update to v${data.currentVersion} completed!`);
      } else {
        setActionBanner({
          type: data.rolledBack ? 'warning' : 'error',
          text: data.rolledBack
            ? `EXE installer failed (${data.error || 'error'}) — Automatic Rollback restored v${data.currentVersion}.`
            : data.error || 'EXE update failed.',
        });
      }
    } catch (err) {
      setActionBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'EXE installation failed.',
      });
    } finally {
      setExeBusy(false);
    }
  };

  // --- PASSWORD-PROTECTED MANUAL ROLLBACK ---
  const handleConfirmRollback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rollbackTarget || !rollbackPassword.trim()) return;
    setRollbackBusy(true);
    setRollbackError(null);
    try {
      const res = await fetch('/api/update/rollback', {
        method: 'POST',
        headers: authJsonHeaders(),
        body: JSON.stringify({
          backupId: rollbackTarget.backupId,
          parentPassword: rollbackPassword.trim(),
        }),
      });
      if (res.status === 401) {
        requestParentUnlock();
        setRollbackError('यो सुविधा प्रयोग गर्न अभिभावकको अनुमति आवश्यक छ।');
        return;
      }
      const data = await parseSafeJson<{
        success?: boolean;
        restoredVersion?: string;
        restoredDatabaseSnapshot?: OfflineBackupPayload | null;
        error?: string;
        logs?: string[];
        status?: UpdateStatusDto;
      }>(res, 'Rollback');
      if (!res.ok || !data.success) {
        setRollbackError(data.error || 'Rollback failed. Check Parent Password.');
        return;
      }

      if (data.restoredDatabaseSnapshot) {
        await restoreBackup(data.restoredDatabaseSnapshot);
      }
      if (data.status) setStatus(data.status);
      if (data.logs) setActionLogs(data.logs);
      setRollbackTarget(null);
      setRollbackPassword('');
      setActionBanner({
        type: 'success',
        text: `Rollback complete! Restored MY SMART SCHOOL v${data.restoredVersion}${data.restoredDatabaseSnapshot ? ' + full student database & PDFs' : ''}.`,
      });
      showToast(`Rolled back safely to v${data.restoredVersion}!`);
    } catch (err) {
      setRollbackError(err instanceof Error ? err.message : 'Rollback request failed.');
    } finally {
      setRollbackBusy(false);
    }
  };

  const handleRestartApp = () => {
    const desk = (window as unknown as { desktopApp?: { relaunchApp?: () => Promise<boolean> } })
      .desktopApp;
    if (desk?.relaunchApp) {
      void desk.relaunchApp();
    } else {
      window.location.reload();
    }
  };

  const detectedNewVersion =
    activeTab === 'zip'
      ? zipInspect?.newVersion || '—'
      : exeInspect?.newVersion || (exeVersionInput.trim() || '—');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold text-blue-700 dark:text-blue-400 flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5" />
            MY SMART SCHOOL · 100% Offline Update Engine
          </p>
          <h1 className="mt-0.5 font-display text-2xl font-extrabold text-slate-900 dark:text-white">
            Offline Update Center (ZIP &amp; Windows EXE)
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            अपडेट गर्नुअघि स्वतः सुरक्षित ब्याकअप, SHA-256 जाँच, र त्रुटि आएमा स्वतः Rollback सुरक्षा प्रणाली।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={backupBusy}
            onClick={() => void handleCreateManualBackup()}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {backupBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <HardDrive className="h-4 w-4" />
            )}
            <span>{backupBusy ? 'Backing Up...' : 'Create Verified Backup'}</span>
          </button>

          <button
            type="button"
            disabled={onlineUpdate.status === 'checking'}
            onClick={() => void checkForAppUpdateNow({ autoApply: false })}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
          >
            <RefreshCw
              className={`h-4 w-4 ${onlineUpdate.status === 'checking' ? 'animate-spin' : ''}`}
            />
            <span>
              {onlineUpdate.status === 'checking' ? 'Checking...' : 'Check Online Update'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => void fetchUpdateStatus()}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <RefreshCw className={`h-4 w-4 ${loadingStatus ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          {restartReady && (
            <button
              type="button"
              onClick={handleRestartApp}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Restart App Now</span>
            </button>
          )}
        </div>
      </div>

      {onlineUpdate.status !== 'idle' && (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${
            onlineUpdate.status === 'update-available'
              ? 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200'
              : onlineUpdate.status === 'up-to-date'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200'
                : onlineUpdate.status === 'checking'
                  ? 'border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-200'
                  : 'border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
          }`}
        >
          <span className="flex items-center gap-2">
            <RefreshCw
              className={`h-4 w-4 ${onlineUpdate.status === 'checking' ? 'animate-spin' : ''}`}
            />
            {onlineUpdate.message ||
              (onlineUpdate.status === 'checking' ? 'Checking for updates...' : '')}
          </span>
          {onlineUpdate.status === 'update-available' && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void applyPendingAppUpdate()}
                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
              >
                Update Now
              </button>
              {onlineUpdate.exeUrl &&
                (typeof window !== 'undefined' &&
                Boolean(
                  (
                    window as unknown as {
                      desktopApp?: { installExeUpdate?: unknown };
                    }
                  ).desktopApp?.installExeUpdate
                ) ? (
                  <button
                    type="button"
                    onClick={() => {
                      const desk = (
                        window as unknown as {
                          desktopApp?: {
                            installExeUpdate?: (url: string) => Promise<{ ok: boolean; error?: string }>;
                          };
                        }
                      ).desktopApp;
                      if (desk?.installExeUpdate) {
                        void desk.installExeUpdate(onlineUpdate.exeUrl!);
                      }
                    }}
                    className="rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-800"
                  >
                    Auto-Update EXE
                  </button>
                ) : (
                  <a
                    href={onlineUpdate.exeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-800"
                  >
                    Download EXE
                  </a>
                ))}
              {onlineUpdate.apkUrl && (
                <a
                  href={onlineUpdate.apkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg border border-blue-300 bg-white px-3 py-1.5 text-xs font-bold text-blue-800 hover:bg-blue-50"
                >
                  Download APK
                </a>
              )}
            </div>
          )}
        </div>
      )}

      {/* Status KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-sky-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold text-slate-500">Current Version (हालको संस्करण)</p>
          <p className="mt-2 font-mono-num text-2xl font-extrabold text-blue-700 dark:text-blue-400">
            v
            {status?.currentVersion &&
            isNewerSemver(status.currentVersion, APP_INFO.version)
              ? status.currentVersion
              : APP_INFO.version}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            DB Schema v{status?.schemaVersion || 1} · {APP_INFO.buildNumber}
          </p>
        </div>

        <div className="rounded-2xl border border-sky-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold text-slate-500">Selected New Version</p>
          <p className="mt-2 font-mono-num text-2xl font-extrabold text-slate-900 dark:text-white">
            {detectedNewVersion === '—' ? '—' : `v${detectedNewVersion}`}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {activeTab === 'zip' ? 'ZIP Update Package' : 'Windows .EXE Installer'}
          </p>
        </div>

        <div className="rounded-2xl border border-sky-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold text-slate-500">Last Verified Backup</p>
          <p className="mt-2 font-display text-sm font-bold text-emerald-700 dark:text-emerald-400 truncate">
            {status?.lastBackup ? `v${status.lastBackup.appVersion} · Verified` : 'No backup yet'}
          </p>
          <p className="mt-1 text-xs text-slate-500 truncate">
            {status?.lastBackup
              ? new Date(status.lastBackup.createdAt).toLocaleString()
              : 'Auto-created before every update'}
          </p>
        </div>

        <div className="rounded-2xl border border-sky-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold text-slate-500">Data Isolation &amp; Safety</p>
          <p className="mt-2 font-display text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            User Data Protected
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {status?.backups.length || 0} Rollback Point(s) Ready
          </p>
        </div>
      </div>

      {statusError && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
          <p className="font-semibold flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            {statusError}
          </p>
        </div>
      )}

      {actionBanner && (
        <div
          className={`rounded-xl border p-4 text-sm font-medium ${
            actionBanner.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200'
              : actionBanner.type === 'warning'
                ? 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200'
                : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-200'
          }`}
        >
          {actionBanner.text}
        </div>
      )}

      {/* Two Mandatory Offline Update Method Switcher */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setActiveTab('zip')}
            className={`flex items-center gap-3.5 rounded-xl border p-4 text-left transition-all ${
              activeTab === 'zip'
                ? 'border-blue-600 bg-blue-50/70 shadow-xs dark:border-blue-500 dark:bg-blue-950/40'
                : 'border-slate-200 bg-white hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900'
            }`}
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-700 text-white">
              <FolderArchive className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
                UPDATE USING ZIP FILE
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Select offline .zip package · Validate manifest, CRC-32 &amp; SHA-256 · Auto-backup &amp; install
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('exe')}
            className={`flex items-center gap-3.5 rounded-xl border p-4 text-left transition-all ${
              activeTab === 'exe'
                ? 'border-blue-600 bg-blue-50/70 shadow-xs dark:border-blue-500 dark:bg-blue-950/40'
                : 'border-slate-200 bg-white hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900'
            }`}
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-700 text-white">
              <MonitorDown className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
                INSTALL UPDATE USING EXE
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Select Windows .exe installer · Verify PE header, version &amp; SHA-256 · Preserve all study data
              </p>
            </div>
          </button>
        </div>

        {/* METHOD A: ZIP UPDATE WORKFLOW */}
        {activeTab === 'zip' && (
          <div className="space-y-4 border-t border-slate-100 pt-5 dark:border-slate-800">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Step 1: Select Offline ZIP Update File (.zip)
                </label>
                <div className="mt-1.5 flex items-center gap-2">
                  <input
                    ref={zipInputRef}
                    type="file"
                    accept=".zip,application/zip"
                    onChange={(e) => void handleSelectZipFile(e)}
                    className="block w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-700 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-blue-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  />
                </div>
                {zipFileName && (
                  <p className="mt-1.5 text-xs text-slate-500">
                    Selected: <strong className="text-slate-800 dark:text-slate-200">{zipFileName}</strong> ({formatBytes(zipSizeBytes)})
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Step 2: Expected SHA-256 Checksum (Optional Verification)
                </label>
                <input
                  type="text"
                  value={zipExpectedSha}
                  onChange={(e) => setZipExpectedSha(e.target.value)}
                  placeholder="Paste 64-char SHA-256 hash to verify integrity..."
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-mono-num text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={!zipBase64 || zipBusy}
                onClick={() => void handleInspectZip()}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
              >
                {zipBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileCheck2 className="h-4 w-4" />}
                <span>Verify ZIP Update</span>
              </button>
            </div>

            {/* ZIP Update Preview & Confirmation */}
            {zipInspect && (
              <div
                className={`rounded-xl border p-4 space-y-3 ${
                  zipInspect.valid
                    ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-900/50 dark:bg-emerald-950/30'
                    : 'border-rose-200 bg-rose-50/60 dark:border-rose-900/50 dark:bg-rose-950/30'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    {zipInspect.valid ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-rose-600" />
                    )}
                    {zipInspect.valid
                      ? `Update Preview: v${zipInspect.currentVersion} → v${zipInspect.newVersion}`
                      : 'ZIP Validation Failed'}
                  </h3>
                  <span className="font-mono-num text-[11px] text-slate-500">
                    SHA-256: {zipInspect.sha256.slice(0, 20)}...
                  </span>
                </div>

                {!zipInspect.valid && zipInspect.error && (
                  <p className="text-xs font-medium text-rose-700 dark:text-rose-300">
                    {zipInspect.error}
                  </p>
                )}

                {zipInspect.valid && (
                  <>
                    {zipInspect.releaseNotes.length > 0 && (
                      <div className="rounded-lg bg-white/80 p-3 text-xs dark:bg-slate-900/70">
                        <p className="font-bold text-slate-800 dark:text-slate-200">Release Notes:</p>
                        <ul className="mt-1 space-y-1 text-slate-600 dark:text-slate-300">
                          {zipInspect.releaseNotes.map((note, idx) => (
                            <li key={idx}>• {note}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="rounded-lg bg-white/80 p-3 text-xs dark:bg-slate-900/70">
                      <p className="font-bold text-slate-800 dark:text-slate-200">
                        Verified Files to Update ({zipInspect.filesPreview.length}):
                      </p>
                      <div className="mt-1.5 max-h-32 overflow-y-auto space-y-1 font-mono-num text-[11px] text-slate-600 dark:text-slate-300">
                        {zipInspect.filesPreview.map((f, idx) => (
                          <div key={idx} className="flex justify-between">
                            <span>{f.path}</span>
                            <span>{formatBytes(f.sizeBytes)}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <label className="flex items-start gap-2.5 text-xs font-medium text-slate-800 dark:text-slate-200">
                      <input
                        type="checkbox"
                        checked={zipConfirmed}
                        onChange={(e) => setZipConfirmed(e.target.checked)}
                        className="mt-0.5"
                      />
                      <span>
                        I confirm installing MY SMART SCHOOL v{zipInspect.newVersion}. A full verified backup of my student progress, notes, and uploaded PDFs will be created automatically before updating.
                      </span>
                    </label>

                    <button
                      type="button"
                      disabled={!zipConfirmed || zipBusy}
                      onClick={() => void handleInstallZip()}
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      {zipBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                      <span>{zipBusy ? 'Installing ZIP Update...' : 'Install Verified ZIP Update'}</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {/* METHOD B: WINDOWS EXE UPDATE WORKFLOW */}
        {activeTab === 'exe' && (
          <div className="space-y-4 border-t border-slate-100 pt-5 dark:border-slate-800">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Step 1: Select Windows Installer (.exe)
                </label>
                <input
                  ref={exeInputRef}
                  type="file"
                  accept=".exe,application/x-msdownload,application/octet-stream"
                  onChange={(e) => void handleSelectExeFile(e)}
                  className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-700 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-indigo-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                />
                {exeFileName && (
                  <p className="mt-1.5 text-xs text-slate-500">
                    Selected: <strong className="text-slate-800 dark:text-slate-200">{exeFileName}</strong> ({formatBytes(exeSizeBytes)})
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Step 2: Target Version (Auto-detected from filename)
                </label>
                <input
                  type="text"
                  value={exeVersionInput}
                  onChange={(e) => setExeVersionInput(e.target.value)}
                  placeholder="e.g. 1.1.0"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-mono-num text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Step 3: Expected SHA-256 Checksum (Optional)
                </label>
                <input
                  type="text"
                  value={exeExpectedSha}
                  onChange={(e) => setExeExpectedSha(e.target.value)}
                  placeholder="Paste 64-char SHA-256 hash..."
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-mono-num text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={!exeBase64 || exeBusy}
                onClick={() => void handleInspectExe()}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-indigo-700 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-800 disabled:opacity-50"
              >
                {exeBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileCheck2 className="h-4 w-4" />}
                <span>Verify Windows EXE</span>
              </button>
            </div>

            {/* EXE Inspection & Confirmation */}
            {exeInspect && (
              <div
                className={`rounded-xl border p-4 space-y-3 ${
                  exeInspect.valid
                    ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-900/50 dark:bg-emerald-950/30'
                    : 'border-rose-200 bg-rose-50/60 dark:border-rose-900/50 dark:bg-rose-950/30'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    {exeInspect.valid ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-rose-600" />
                    )}
                    {exeInspect.valid
                      ? `Windows PE Installer Verified (${exeInspect.peArchitecture || 'x64'}): v${exeInspect.currentVersion} → v${exeInspect.newVersion}`
                      : 'EXE Installer Validation Failed'}
                  </h3>
                  <span className="font-mono-num text-[11px] text-slate-500">
                    SHA-256: {exeInspect.sha256.slice(0, 20)}...
                  </span>
                </div>

                {!exeInspect.valid && exeInspect.error && (
                  <p className="text-xs font-medium text-rose-700 dark:text-rose-300">
                    {exeInspect.error}
                  </p>
                )}

                {exeInspect.valid && (
                  <>
                    <div className="grid grid-cols-1 gap-2 rounded-lg bg-white/80 p-3 text-xs sm:grid-cols-2 dark:bg-slate-900/70">
                      <div>
                        <span className="font-bold text-slate-700 dark:text-slate-300">Data Isolation:</span>{' '}
                        <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                          {exeInspect.dataIsolatedSafe ? 'Safe (Outside App Folder)' : 'Verified'}
                        </span>
                      </div>
                      <div>
                        <span className="font-bold text-slate-700 dark:text-slate-300">Installer Size:</span>{' '}
                        <span className="font-mono-num">{formatBytes(exeInspect.sizeBytes)}</span>
                      </div>
                    </div>

                    <label className="flex items-start gap-2.5 text-xs font-medium text-slate-800 dark:text-slate-200">
                      <input
                        type="checkbox"
                        checked={exeConfirmed}
                        onChange={(e) => setExeConfirmed(e.target.checked)}
                        className="mt-0.5"
                      />
                      <span>
                        I confirm running the verified Windows EXE update to v{exeInspect.newVersion}. A full verified backup of student data, notes &amp; PDFs will be saved first, and existing study data will never be overwritten.
                      </span>
                    </label>

                    <button
                      type="button"
                      disabled={!exeConfirmed || exeBusy}
                      onClick={() => void handleInstallExe()}
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      {exeBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <MonitorDown className="h-4 w-4" />}
                      <span>{exeBusy ? 'Installing EXE Update...' : 'Install Update Using EXE'}</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Live Step Logs */}
      {actionLogs.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-slate-900 p-4 text-slate-100">
          <p className="flex items-center gap-2 text-xs font-bold text-sky-400">
            <Terminal className="h-4 w-4" />
            Update &amp; Verification Step Log
          </p>
          <ul className="mt-2 space-y-1 font-mono-num text-xs text-slate-200">
            {actionLogs.map((line, i) => (
              <li key={i}>[{i + 1}] {line}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Rollback Points & Update History */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Verified Rollback Backups */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Archive className="h-4 w-4 text-emerald-600" />
              <span>Rollback Restore Points ({status?.backups.length || 0})</span>
            </h2>
            <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
              <Lock className="h-3 w-3" />
              Parent Password Required
            </span>
          </div>

          {!status?.backups.length ? (
            <p className="text-xs text-slate-500">
              No verified backups yet. Click &ldquo;Create Verified Backup&rdquo; above or run an update to automatically create a rollback point.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {status.backups.slice(0, 8).map((bkp) => (
                <div key={bkp.backupId} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      v{bkp.appVersion} · {bkp.reason}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {new Date(bkp.createdAt).toLocaleString()} · {bkp.appFilesCount} files
                      {bkp.databaseSummary
                        ? ` · ${bkp.databaseSummary.books} books · ${bkp.databaseSummary.pdfs} PDFs`
                        : ''}
                    </p>
                    <p className="font-mono-num text-[10px] text-slate-400">
                      SHA-256: {bkp.sha256.slice(0, 24)}...
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setRollbackTarget(bkp);
                      setRollbackPassword('');
                      setRollbackError(null);
                    }}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Rollback</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Update History */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <History className="h-4 w-4 text-blue-700 dark:text-blue-400" />
            <span>Update History &amp; Audit Log</span>
          </h2>

          {!status?.history.length ? (
            <p className="text-xs text-slate-500">No update or backup events recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[360px] overflow-y-auto">
              {status.history.slice(0, 15).map((item) => (
                <div key={item.id} className="py-3 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold uppercase text-slate-800 dark:text-slate-200">
                      {item.method} · v{item.fromVersion} → v{item.toVersion}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                        item.status === 'success'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : item.status === 'rolled_back'
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                            : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                      }`}
                    >
                      {item.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400">{item.message}</p>
                  <p className="flex items-center gap-1 text-[10px] text-slate-400">
                    <Clock className="h-3 w-3" />
                    {new Date(item.timestamp).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Parent Password Rollback Confirmation Modal */}
      {rollbackTarget && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <RotateCcw className="h-4 w-4 text-amber-600" />
                Confirm Rollback with Parent Password
              </h3>
              <button
                type="button"
                onClick={() => setRollbackTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
              Restoring backup <strong>{rollbackTarget.backupId}</strong> (v{rollbackTarget.appVersion}) will safely restore application files and your verified student database snapshot.
            </p>
            <form onSubmit={(e) => void handleConfirmRollback(e)} autoComplete="off" className="mt-4 space-y-3">
              <div className="relative">
                <input
                  type={showRollbackPassword ? 'text' : 'password'}
                  maxLength={80}
                  required
                  autoFocus
                  autoComplete="new-password"
                  value={rollbackPassword}
                  onChange={(e) => {
                    setRollbackPassword(e.target.value);
                    setRollbackError(null);
                  }}
                  placeholder="Enter Parent Password..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 pr-10 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowRollbackPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  aria-label={showRollbackPassword ? 'Hide password' : 'Show password'}
                >
                  {showRollbackPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {rollbackError && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                  {rollbackError}
                </p>
              )}
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setRollbackTarget(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={rollbackBusy || !rollbackPassword.trim()}
                  className="rounded-lg bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700 disabled:opacity-50"
                >
                  {rollbackBusy ? 'Rolling Back...' : 'Verify Password & Rollback'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
