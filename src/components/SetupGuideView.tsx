import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileArchive,
  FolderArchive,
  HardDrive,
  Info,
  Loader2,
  Monitor,
  PackageCheck,
  Phone,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Terminal,
  X,
} from 'lucide-react';
import { APP_INFO } from '../lib/appInfo';
import { useSchool } from '../context/SchoolContext';
import { PARENT_LOCK_MESSAGE_NE } from '../lib/securityEngine';

interface ReleaseFileItem {
  name: string;
  type: 'apk' | 'exe' | 'zip';
  label: string;
  description: string;
  sizeBytes: number;
  sizeMB: string;
  sha256?: string;
  downloadUrl: string;
  downloaderUrl?: string;
  requiresChunkedDownload?: boolean;
  updatedAt: string;
}

interface BuildCapabilities {
  apk: boolean;
  exe: boolean;
  zip: boolean;
  apkReason?: string | null;
  exeReason?: string | null;
}

interface DownloadProgressState {
  fileName: string;
  loadedBytes: number;
  totalBytes: number;
  percent: number;
}

const CHUNK_SIZE_BYTES = 8 * 1024 * 1024; // 8 MB chunks — safely under 32 MB proxy limit

function parseVersionFromFilename(name: string): string {
  const match = /v?(\d+\.\d+\.\d+)/i.exec(name);
  return match ? `v${match[1]}` : `v${APP_INFO.version}`;
}

function formatReleaseDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-CA', { year: 'numeric', month: 'short', day: 'numeric' });
}

export const SetupGuideView: React.FC = () => {
  const { effectiveRole, parentAuthToken, requestParentUnlock, preferredLanguage } = useSchool();
  const tr = (ne: string, en: string, ur: string) =>
    preferredLanguage === 'ur' ? ur : preferredLanguage === 'en' ? en : ne;

  const isElectronFileMode =
    typeof window !== 'undefined' && window.location.protocol === 'file:';
  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  const [releaseFiles, setReleaseFiles] = useState<ReleaseFileItem[]>([]);
  const [capabilities, setCapabilities] = useState<BuildCapabilities>({
    apk: false,
    exe: false,
    zip: false,
  });
  const [loadingFiles, setLoadingFiles] = useState(!isElectronFileMode);
  const [buildingFiles, setBuildingFiles] = useState(false);
  const [buildError, setBuildError] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<DownloadProgressState | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [copiedFile, setCopiedFile] = useState<string | null>(null);
  const [pendingBuildAfterUnlock, setPendingBuildAfterUnlock] = useState<'apk' | 'zip' | null>(null);

  const downloadAbortRef = useRef<AbortController | null>(null);
  const fetchAbortRef = useRef<AbortController | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const revokeTimersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      downloadAbortRef.current?.abort();
      fetchAbortRef.current?.abort();
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      revokeTimersRef.current.forEach((id) => window.clearTimeout(id));
      revokeTimersRef.current = [];
    };
  }, []);

  const loadReleaseFiles = useCallback(async () => {
    if (isElectronFileMode) return;
    fetchAbortRef.current?.abort();
    const controller = new AbortController();
    fetchAbortRef.current = controller;

    setLoadingFiles(true);
    try {
      const resp = await fetch('/api/release/files', {
        signal: controller.signal,
        cache: 'no-store',
      });
      if (!resp.ok) return;
      const data = (await resp.json()) as {
        files?: ReleaseFileItem[];
        building?: boolean;
        error?: string | null;
        capabilities?: BuildCapabilities;
      };
      if (controller.signal.aborted) return;
      setReleaseFiles(Array.isArray(data.files) ? data.files : []);
      setBuildingFiles(Boolean(data.building));
      setBuildError(data.error ?? null);
      if (data.capabilities) {
        setCapabilities(data.capabilities);
      }
    } catch {
      // Ignore network errors when offline or aborted
    } finally {
      if (!controller.signal.aborted) {
        setLoadingFiles(false);
      }
    }
  }, [isElectronFileMode]);

  useEffect(() => {
    void loadReleaseFiles();
  }, [loadReleaseFiles]);

  useEffect(() => {
    if (!buildingFiles || isElectronFileMode) return;
    const timer = window.setInterval(() => {
      void loadReleaseFiles();
    }, 4000);
    return () => window.clearInterval(timer);
  }, [buildingFiles, isElectronFileMode, loadReleaseFiles]);

  const triggerBuildWithToken = useCallback(
    async (token: string, target: 'apk' | 'zip') => {
      setBuildError(null);
      setBuildingFiles(true);
      try {
        const resp = await fetch(`/api/release/build?target=${target}`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (!resp.ok) {
          setBuildingFiles(false);
          if (resp.status === 401) {
            requestParentUnlock(PARENT_LOCK_MESSAGE_NE, () => {
              setPendingBuildAfterUnlock(target);
            });
            return;
          }
          const errBody = (await resp.json().catch(() => ({}))) as { error?: string };
          setBuildError(
            errBody.error ||
              tr(
                target === 'apk'
                  ? '.APK बिल्ड सुरु गर्न सकिएन। कृपया फेरि प्रयास गर्नुहोस्।'
                  : 'अफलाइन .ZIP बिल्ड सुरु गर्न सकिएन। कृपया फेरि प्रयास गर्नुहोस्।',
                target === 'apk'
                  ? 'Could not start Android .APK build. Please try again.'
                  : 'Could not start Offline .ZIP build. Please try again.',
                target === 'apk'
                  ? 'اینڈرائیڈ .APK بلڈ شروع نہیں ہو سکا۔'
                  : 'آف لائن زپ بلڈ شروع نہیں ہو سکا۔ دوبارہ کوشش کریں۔'
              )
          );
        }
      } catch {
        setBuildingFiles(false);
        setBuildError(
          tr(
            'स्थानीय सर्भरसँग जडान हुन सकेन।',
            'Could not connect to the local server.',
            'مقامی سرور سے رابطہ نہیں ہو سکا۔'
          )
        );
      }
    },
    [requestParentUnlock, preferredLanguage]
  );

  useEffect(() => {
    if (pendingBuildAfterUnlock && effectiveRole === 'parent' && parentAuthToken) {
      const target = pendingBuildAfterUnlock;
      setPendingBuildAfterUnlock(null);
      void triggerBuildWithToken(parentAuthToken, target);
    }
  }, [pendingBuildAfterUnlock, effectiveRole, parentAuthToken, triggerBuildWithToken]);

  const handleBuildPackage = async (target: 'apk' | 'zip') => {
    setBuildError(null);
    if (effectiveRole !== 'parent' || !parentAuthToken) {
      requestParentUnlock(PARENT_LOCK_MESSAGE_NE, () => {
        setPendingBuildAfterUnlock(target);
      });
      return;
    }
    await triggerBuildWithToken(parentAuthToken, target);
  };

  const handleChunkedDownload = async (file: ReleaseFileItem) => {
    if (downloadProgress) return;
    setDownloadError(null);
    const controller = new AbortController();
    downloadAbortRef.current = controller;

    const total = file.sizeBytes;
    const parts: BlobPart[] = [];
    let offset = 0;

    setDownloadProgress({
      fileName: file.name,
      loadedBytes: 0,
      totalBytes: total,
      percent: 0,
    });

    try {
      while (offset < total) {
        const end = Math.min(total - 1, offset + CHUNK_SIZE_BYTES - 1);
        const url = `/api/release/chunk/${encodeURIComponent(file.name)}?start=${offset}&end=${end}`;
        let buf: ArrayBuffer | null = null;
        let lastErr: unknown = null;
        for (let attempt = 1; attempt <= 3; attempt++) {
          try {
            const resp = await fetch(url, { signal: controller.signal, cache: 'no-store' });
            if (!resp.ok) {
              throw new Error(`Chunk download failed (HTTP ${resp.status})`);
            }
            buf = await resp.arrayBuffer();
            break;
          } catch (err) {
            if ((err as Error)?.name === 'AbortError') throw err;
            lastErr = err;
            if (attempt < 3) {
              await new Promise((r) => window.setTimeout(r, attempt * 1000));
            }
          }
        }
        if (!buf || buf.byteLength === 0) {
          throw lastErr instanceof Error ? lastErr : new Error('Empty chunk received');
        }
        parts.push(buf);
        offset += buf.byteLength;
        setDownloadProgress({
          fileName: file.name,
          loadedBytes: offset,
          totalBytes: total,
          percent: Math.min(100, Math.round((offset / total) * 100)),
        });
      }

      if (offset !== total) {
        throw new Error(`Incomplete download (${offset} / ${total} bytes). Please retry.`);
      }

      const blobType =
        file.type === 'apk'
          ? 'application/vnd.android.package-archive'
          : 'application/octet-stream';
      const blob = new Blob(parts, { type: blobType });
      const blobUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = blobUrl;
      anchor.download = file.name;
      anchor.style.display = 'none';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      const revokeId = window.setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
      revokeTimersRef.current.push(revokeId);
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        setDownloadError(
          `Download error: ${(err as Error)?.message || 'Failed'}.`
        );
      }
    } finally {
      downloadAbortRef.current = null;
      setDownloadProgress(null);
    }
  };

  const handleCancelDownload = () => {
    downloadAbortRef.current?.abort();
    downloadAbortRef.current = null;
    setDownloadProgress(null);
  };

  const handleCopyLink = async (file: ReleaseFileItem) => {
    const fullUrl = `${origin}${file.downloadUrl}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedFile(file.name);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiedFile(null), 2500);
    } catch {
      // Ignore if clipboard blocked
    }
  };

  const apkFile = useMemo(() => releaseFiles.find((f) => f.type === 'apk') || null, [releaseFiles]);
  const exeFile = useMemo(() => releaseFiles.find((f) => f.type === 'exe') || null, [releaseFiles]);
  const zipFile = useMemo(
    () =>
      releaseFiles.find((f) => f.type === 'zip' && f.name.toLowerCase().includes('offline-update')) ||
      null,
    [releaseFiles]
  );
  const sourceZipFile = useMemo(
    () =>
      releaseFiles.find((f) => f.type === 'zip' && f.name.toLowerCase().includes('source')) ||
      null,
    [releaseFiles]
  );

  const cards = [
    {
      id: 'apk' as const,
      letter: 'A',
      title: tr('Android APK डाउनलोड', 'Android APK Download', 'اینڈرائیڈ APK ڈاؤن لوڈ'),
      formatLabel: '.APK (Android 6–15)',
      icon: Smartphone,
      accentBg: 'bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300',
      btnClass: 'bg-[#005F56] hover:bg-[#004E47]',
      file: apkFile,
      unavailableReason:
        capabilities.apkReason ||
        tr(
          'यस Linux सर्भरमा Java JDK 21 र Android SDK 35 उपलब्ध नभएकाले वास्तविक .APK यहाँ बन्न सक्दैन। कुनै नक्कली फाइल दिइएको छैन।',
          'Real .APK cannot be compiled on this Linux server because Java JDK 21 and Android SDK 35 are not installed. No placeholder file is shown.',
          'اس سرور پر Java JDK 21 اور Android SDK 35 موجود نہ ہونے کی وجہ سے اصل .APK یہاں نہیں بن سکتا۔'
        ),
      archNote: 'arm64-v8a / Universal · Min Android 6.0 (API 23)',
    },
    {
      id: 'exe' as const,
      letter: 'B',
      title: tr('Windows EXE इन्स्टलर', 'Windows EXE Installer', 'ونڈوز EXE انسٹالر'),
      formatLabel: '.EXE (Windows x64 NSIS)',
      icon: Monitor,
      accentBg: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
      btnClass: 'bg-emerald-700 hover:bg-emerald-800',
      file: exeFile,
      unavailableReason:
        capabilities.exeReason ||
        tr(
          'यस Linux सर्भरमा Windows NSIS / Wine उपलब्ध नभएकाले वास्तविक .EXE यहाँ बन्न सक्दैन। तलको निर्देशन अनुसार Windows PC मा बनाउनुहोस्।',
          'Real Windows .EXE cannot be compiled on this Linux server because Windows NSIS / Wine is not installed. Build locally on Windows using the steps below.',
          'اس لینکس سرور پر Windows NSIS / Wine موجود نہ ہونے کی وجہ سے اصل .EXE یہاں نہیں بن سکتا۔'
        ),
      archNote: 'Windows 10 / 11 (64-bit x64)',
    },
    {
      id: 'zip' as const,
      letter: 'C',
      title: tr('Offline ZIP प्याकेज', 'Offline ZIP Package', 'آف لائن ZIP پیکج'),
      formatLabel: '.ZIP (Production Build + Manifest)',
      icon: FileArchive,
      accentBg: 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300',
      btnClass: 'bg-blue-700 hover:bg-blue-800',
      file: zipFile,
      unavailableReason: tr(
        'अहिले वास्तविक अफलाइन .ZIP प्याकेज तयार छैन। तलको बटन थिचेर वास्तविक Production .ZIP बनाउनुहोस्।',
        'No verified Offline .ZIP package is built yet. Click the button below to build a real verified package.',
        'ابھی کوئی تصدیق شدہ آف لائن .ZIP پیکج تیار نہیں ہے۔'
      ),
      archNote: 'Verified Deflate ZIP + update-manifest.json + SHA-256',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            {tr(
              'डाउनलोड केन्द्र — Android .APK, Windows .EXE र Offline .ZIP',
              'Download Center — Android .APK, Windows .EXE & Offline .ZIP',
              'ڈاؤن لوڈ مرکز — اینڈرائیڈ، ونڈوز اور آف لائن ZIP'
            )}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            {tr(
              `MY SMART SCHOOL v${APP_INFO.version} — केवल वास्तविक र SHA-256 प्रमाणित फाइलहरूको लागि मात्र डाउनलोड बटन देखिन्छ।`,
              `MY SMART SCHOOL v${APP_INFO.version} — Download buttons appear ONLY when a real, verified file exists.`,
              `MY SMART SCHOOL v${APP_INFO.version} — صرف حقیقی اور تصدیق شدہ فائلوں کے لیے ڈاؤن لوڈ بٹن دکھایا جاتا ہے۔`
            )}
          </p>
        </div>

        {!isElectronFileMode && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void loadReleaseFiles()}
              disabled={loadingFiles}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingFiles ? 'animate-spin' : ''}`} />
              <span>{tr('ताजा गर्नुहोस्', 'Refresh', 'ریفریش')}</span>
            </button>
            {capabilities.apk && !buildingFiles && (
              <button
                type="button"
                onClick={() => void handleBuildPackage('apk')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800"
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span>{tr('Android .APK बनाउनुहोस्', 'Build Verified .APK', 'APK بنائیں')}</span>
              </button>
            )}
            {capabilities.zip && !buildingFiles && (
              <button
                type="button"
                onClick={() => void handleBuildPackage('zip')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#005F56] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#004E47]"
              >
                <PackageCheck className="h-3.5 w-3.5" />
                <span>{tr('Offline .ZIP बनाउनुहोस्', 'Build Verified .ZIP', 'آف لائن ZIP بنائیں')}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {buildingFiles && (
        <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-amber-600" />
          <span>
            {tr(
              'वास्तविक Offline .ZIP प्याकेज तयार र SHA-256 जाँच हुँदैछ...',
              'Building and verifying real Offline .ZIP package (with SHA-256 integrity check)...',
              'آف لائن .ZIP پیکج تیار اور تصدیق کیا جا رہا ہے...'
            )}
          </span>
        </div>
      )}

      {(buildError || downloadError) && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-200">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{downloadError || buildError}</span>
        </div>
      )}

      {/* 3-Card Verified Download Section: A. Android APK | B. Windows EXE | C. Offline ZIP */}
      {!isElectronFileMode && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {cards.map((card) => {
            const Icon = card.icon;
            const file = card.file;
            const isVerified = Boolean(file && file.sizeBytes > 0);
            const isThisDownloading = Boolean(file && downloadProgress?.fileName === file.name);
            const fullUrl = file ? `${origin}${file.downloadUrl}` : '';
            const loadedMB = isThisDownloading && downloadProgress
              ? (downloadProgress.loadedBytes / (1024 * 1024)).toFixed(2)
              : '0.00';

            return (
              <div
                key={card.id}
                className={`flex flex-col justify-between gap-4 rounded-2xl border p-4 sm:p-5 ${
                  isVerified
                    ? 'border-emerald-300 bg-white shadow-xs dark:border-emerald-800/80 dark:bg-slate-900'
                    : 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/60'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${card.accentBg}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {card.letter}. {card.formatLabel}
                      </p>
                      <h2 className="font-display text-base font-bold text-slate-900 dark:text-white leading-snug">
                        {card.title}
                      </h2>
                    </div>
                  </div>

                  {/* Metadata Grid: Version, Format, Actual Size, Release Date, Status */}
                  <dl className="grid grid-cols-2 gap-x-3 gap-y-2 rounded-xl border border-slate-200/80 bg-white/80 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/50">
                    <div>
                      <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {tr('संस्करण', 'Version', 'ورژن')}
                      </dt>
                      <dd className="mt-0.5 font-mono-num font-bold text-slate-900 dark:text-slate-100">
                        {file ? parseVersionFromFilename(file.name) : `v${APP_INFO.version}`}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {tr('फाइल साइज', 'File Size', 'فائل سائز')}
                      </dt>
                      <dd className="mt-0.5 font-mono-num font-bold text-slate-900 dark:text-slate-100">
                        {file ? file.sizeMB : '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {tr('जारी मिति', 'Release Date', 'تاریخ اجراء')}
                      </dt>
                      <dd className="mt-0.5 font-medium text-slate-800 dark:text-slate-200">
                        {file ? formatReleaseDate(file.updatedAt) : '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {tr('स्थिति', 'Status', 'حالت')}
                      </dt>
                      <dd
                        className={`mt-0.5 font-bold ${
                          loadingFiles && !file
                            ? 'text-slate-500'
                            : isVerified
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {loadingFiles && !file
                          ? tr('जाँच हुँदै...', 'Checking...', 'چیک ہو رہا...')
                          : isVerified
                            ? tr('प्रमाणित र तयार', 'Verified & Ready', 'تصدیق شدہ')
                            : tr('यहाँ उपलब्ध छैन', 'Unavailable', 'دستیاب نہیں')}
                      </dd>
                    </div>
                  </dl>

                  <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    {card.archNote}
                  </p>

                  {isVerified && file ? (
                    <div className="space-y-1.5">
                      <p className="truncate font-mono text-[11px] text-slate-600 dark:text-slate-300" title={file.name}>
                        {file.name}
                      </p>
                      {file.sha256 && (
                        <p className="break-all rounded-lg bg-slate-100 px-2.5 py-1.5 font-mono text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          SHA-256: {file.sha256}
                        </p>
                      )}
                    </div>
                  ) : (
                    !loadingFiles && (
                      <div className="rounded-xl border border-amber-200/80 bg-amber-50/80 p-3 text-xs leading-relaxed text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                        {card.unavailableReason}
                      </div>
                    )
                  )}
                </div>

                {/* Action Area: Render Download button ONLY when a real verified file exists */}
                {isVerified && file ? (
                  <div className="space-y-2 pt-1">
                    {isThisDownloading && downloadProgress && (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-semibold text-blue-700 dark:text-blue-300">
                          <span>
                            {downloadProgress.percent}% ({loadedMB} / {file.sizeMB})
                          </span>
                          <button
                            type="button"
                            onClick={handleCancelDownload}
                            className="inline-flex items-center gap-0.5 text-red-600 hover:underline"
                          >
                            <X className="h-3.5 w-3.5" /> Cancel
                          </button>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                          <div
                            className="h-full bg-emerald-600 transition-all duration-150"
                            style={{ width: `${downloadProgress.percent}%` }}
                          />
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => void handleChunkedDownload(file)}
                      disabled={Boolean(downloadProgress)}
                      className={`inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-white transition-colors disabled:opacity-60 ${card.btnClass}`}
                    >
                      {isThisDownloading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Download className="h-4 w-4" />
                      )}
                      <span>
                        {isThisDownloading
                          ? `Downloading ${downloadProgress?.percent ?? 0}%...`
                          : `Download Verified .${file.type.toUpperCase()} (${file.sizeMB})`}
                      </span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleCopyLink(file)}
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        {copiedFile === file.name ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>Copy Link</span>
                          </>
                        )}
                      </button>
                      <a
                        href={fullUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-300"
                        title="Open direct download link"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>Direct</span>
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-300 px-3 py-2.5 text-center text-[11px] font-semibold text-slate-500 dark:border-slate-700 dark:text-slate-400">
                    {tr(
                      'डाउनलोड बटन लुकाइएको छ (वास्तविक फाइल छैन)',
                      'Download disabled — no verified binary on server',
                      'ڈاؤن لوڈ بند — سرور پر تصدیق شدہ فائل نہیں'
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Verified Complete Clean Source Code (.ZIP) Download */}
      {!isElectronFileMode && sourceZipFile && (
        <div className="rounded-2xl border-2 border-indigo-200 bg-indigo-50/60 p-4 sm:p-5 dark:border-indigo-900/70 dark:bg-indigo-950/30">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-700 text-white">
                <FolderArchive className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                  {tr('पूर्ण सोर्स कोड (.ZIP)', 'Complete Clean Source Code (.ZIP)', 'مکمل سورس کوڈ (.ZIP)')}
                </p>
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white break-all">
                  {sourceZipFile.name} · {sourceZipFile.sizeMB}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {tr(
                    `संस्करण: ${parseVersionFromFilename(sourceZipFile.name)} · मिति: ${formatReleaseDate(sourceZipFile.updatedAt)} · React, TypeScript, Express, Electron र Android मोबाइल सोर्स फाइलहरू (कुनै गोप्य कि छैन)।`,
                    `Version: ${parseVersionFromFilename(sourceZipFile.name)} · Released: ${formatReleaseDate(sourceZipFile.updatedAt)} · React, TypeScript, Express, Electron & Android mobile source files (zero secrets).`,
                    `ورژن: ${parseVersionFromFilename(sourceZipFile.name)} · تاریخ: ${formatReleaseDate(sourceZipFile.updatedAt)}`
                  )}
                </p>
                {sourceZipFile.sha256 && (
                  <p className="break-all font-mono text-[10px] text-slate-500 dark:text-slate-400">
                    SHA-256: {sourceZipFile.sha256}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center shrink-0">
              <button
                type="button"
                onClick={() => void handleChunkedDownload(sourceZipFile)}
                disabled={Boolean(downloadProgress)}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-indigo-700 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-800 disabled:opacity-60"
              >
                {downloadProgress?.fileName === sourceZipFile.name ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                <span>
                  {downloadProgress?.fileName === sourceZipFile.name
                    ? `Downloading ${downloadProgress.percent}%...`
                    : `Download Source .ZIP (${sourceZipFile.sizeMB})`}
                </span>
              </button>
              <a
                href={`/downloads?auto=${encodeURIComponent(sourceZipFile.name)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-indigo-300 bg-white px-3.5 py-2 text-xs font-semibold text-indigo-800 hover:bg-indigo-50 dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-200"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>{tr('डाउनलोड पेज', 'Downloader Page', 'ڈاؤن لوڈ صفحہ')}</span>
              </a>
            </div>
          </div>

          {downloadProgress?.fileName === sourceZipFile.name && (
            <div className="mt-3 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-semibold text-indigo-800 dark:text-indigo-300">
                <span>
                  {downloadProgress.percent}% ({(downloadProgress.loadedBytes / (1024 * 1024)).toFixed(2)} / {sourceZipFile.sizeMB})
                </span>
                <button
                  type="button"
                  onClick={handleCancelDownload}
                  className="inline-flex items-center gap-0.5 text-red-600 hover:underline"
                >
                  <X className="h-3.5 w-3.5" /> Cancel
                </button>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-indigo-200/70 dark:bg-slate-800">
                <div
                  className="h-full bg-indigo-700 transition-all duration-150"
                  style={{ width: `${downloadProgress.percent}%` }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <HardDrive className="h-5 w-5 text-[#005F56] dark:text-[#7DD6C9]" />
          <h2 className="mt-2 font-display text-sm font-bold text-slate-900 dark:text-white">
            100% Local Storage
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            All PDF textbooks, chapters, search index, reading progress, homework, and exams are saved inside your device&apos;s local IndexedDB storage.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <Monitor className="h-5 w-5 text-[#005F56] dark:text-[#7DD6C9]" />
          <h2 className="mt-2 font-display text-sm font-bold text-slate-900 dark:text-white">
            Android &amp; Windows Ready
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            Pre-configured with Capacitor Android (<code className="text-[11px]">android/</code>) and Electron (<code className="text-[11px]">electron-builder.json</code>) for native mobile and Windows x64 builds.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          <h2 className="mt-2 font-display text-sm font-bold text-slate-900 dark:text-white">
            Local Backup &amp; Restore
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            Use Parent Dashboard → Export Backup (.json) to save a complete copy of all books &amp; progress to a pen drive or folder, and restore on any device.
          </p>
        </div>
      </div>

      {/* Build Instructions for Windows .EXE and Android .APK */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 space-y-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Terminal className="h-4 w-4 text-[#005F56] dark:text-[#7DD6C9]" />
          {tr(
            'आफ्नै PC मा वास्तविक .EXE र .APK कसरी बनाउने',
            'How to Build Real Windows .EXE & Android .APK on Your PC',
            'اپنے کمپیوٹر پر اصل .EXE اور .APK کیسے بنائیں'
          )}
        </h2>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 dark:border-slate-800 dark:bg-slate-950/60">
            <p className="text-xs font-bold text-slate-900 dark:text-white">
              Windows 10/11 (x64) .EXE Installer
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Requires Node.js 20+ on Windows (or double-click <code>BUILD_OFFLINE_EXE.bat</code>):
            </p>
            <pre className="overflow-x-auto rounded-lg bg-slate-900 p-3 font-mono text-[11px] text-slate-100">
{`npm install
npm run build:exe`}
            </pre>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Output: <code>release/MY-SMART-SCHOOL-Setup-{APP_INFO.version}.exe</code>
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 dark:border-slate-800 dark:bg-slate-950/60">
            <p className="text-xs font-bold text-slate-900 dark:text-white">
              Android .APK (Android Studio / Gradle)
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Requires JDK 21 &amp; Android SDK 35:
            </p>
            <pre className="overflow-x-auto rounded-lg bg-slate-900 p-3 font-mono text-[11px] text-slate-100">
{`npm run build
npx cap sync android
npx cap open android`}
            </pre>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Then click <strong>Build → Build Bundle(s) / APK(s) → Build APK(s)</strong>.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200 flex items-start gap-2.5">
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
          <div>
            <p className="font-semibold">Zero Dummy Files Guarantee</p>
            <p className="mt-0.5">
              This app never creates fake, empty, or placeholder APK/EXE/ZIP files. The Offline .ZIP package in <code>release/</code> contains the real verified production build, <code>update-manifest.json</code>, <code>INSTALL_AND_UPDATE.txt</code>, and SHA-256 hashes.
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 flex items-start gap-3">
        <FolderArchive className="h-5 w-5 text-[#005F56] dark:text-[#7DD6C9] shrink-0 mt-0.5" />
        <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1">
          <p className="font-semibold text-slate-900 dark:text-white text-sm">
            Where is offline data stored on Windows?
          </p>
          <p>
            Electron stores your local database and PDF textbooks safely in:
            <code className="ml-1 rounded bg-slate-100 px-1.5 py-0.5 dark:bg-slate-800">
              %APPDATA%\MY SMART SCHOOL\
            </code>
          </p>
        </div>
      </div>

      {/* App Information & Developer Credit */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5 dark:border-slate-800 dark:bg-slate-900/70 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <Info className="h-5 w-5 text-[#005F56] dark:text-[#7DD6C9] shrink-0 mt-0.5" />
          <div className="text-xs text-slate-700 dark:text-slate-300 space-y-1">
            <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
              {APP_INFO.appName} · v{APP_INFO.version} (Build {APP_INFO.buildNumber})
            </p>
            <p className="font-semibold text-slate-800 dark:text-slate-200">
              {APP_INFO.developerCredit}
            </p>
            <p className="flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-[#005F56] dark:text-[#7DD6C9]" />
              <span>Developer Contact:</span>
              <a
                href={APP_INFO.developerPhoneHref}
                className="font-mono-num font-bold text-[#005F56] hover:underline dark:text-[#7DD6C9]"
              >
                {APP_INFO.developerContact}
              </a>
            </p>
          </div>
        </div>
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          {APP_INFO.edition}
        </span>
      </div>
    </div>
  );
};
