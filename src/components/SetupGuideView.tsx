import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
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
  Terminal,
  X,
} from 'lucide-react';
import { APP_INFO } from '../lib/appInfo';
import { useSchool } from '../context/SchoolContext';
import { PARENT_LOCK_MESSAGE_NE } from '../lib/securityEngine';

interface ReleaseFileItem {
  name: string;
  type: 'exe' | 'zip';
  label: string;
  description: string;
  sizeBytes: number;
  sizeMB: string;
  sha256?: string;
  downloadUrl: string;
  downloaderUrl?: string;
  updatedAt: string;
}

interface DownloadProgressState {
  fileName: string;
  loadedBytes: number;
  totalBytes: number;
  percent: number;
}

const CHUNK_SIZE_BYTES = 8 * 1024 * 1024; // 8 MB chunks — safely under 32 MB proxy limit

export const SetupGuideView: React.FC = () => {
  const { effectiveRole, parentAuthToken, requestParentUnlock, preferredLanguage } = useSchool();
  const isNe = preferredLanguage === 'ne';
  const isElectronFileMode =
    typeof window !== 'undefined' && window.location.protocol === 'file:';
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const [releaseFiles, setReleaseFiles] = useState<ReleaseFileItem[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(!isElectronFileMode);
  const [buildingFiles, setBuildingFiles] = useState(false);
  const [buildError, setBuildError] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<DownloadProgressState | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [copiedFile, setCopiedFile] = useState<string | null>(null);
  const [pendingBuildAfterUnlock, setPendingBuildAfterUnlock] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const loadReleaseFiles = useCallback(async () => {
    if (isElectronFileMode) return;
    setLoadingFiles(true);
    try {
      const resp = await fetch('/api/release/files');
      if (resp.ok) {
        const data = (await resp.json()) as {
          files?: ReleaseFileItem[];
          building?: boolean;
          error?: string | null;
        };
        setReleaseFiles(Array.isArray(data.files) ? data.files : []);
        setBuildingFiles(Boolean(data.building));
        setBuildError(data.error ?? null);
      }
    } catch {
      // Ignore network errors when offline
    } finally {
      setLoadingFiles(false);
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
    async (token: string) => {
      setBuildError(null);
      setBuildingFiles(true);
      try {
        const resp = await fetch('/api/release/build', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (!resp.ok) {
          setBuildingFiles(false);
          if (resp.status === 401) {
            requestParentUnlock(PARENT_LOCK_MESSAGE_NE, () => {
              setPendingBuildAfterUnlock(true);
            });
            return;
          }
          const errBody = (await resp.json().catch(() => ({}))) as { error?: string };
          setBuildError(
            errBody.error ||
              'बिल्ड सुरु गर्न सकिएन। कृपया फेरि प्रयास गर्नुहोस्। (Could not start build. Please try again.)'
          );
        }
      } catch {
        setBuildingFiles(false);
        setBuildError(
          'स्थानीय सर्भरसँग जडान हुन सकेन। (Could not connect to the local server.)'
        );
      }
    },
    [requestParentUnlock]
  );

  useEffect(() => {
    if (pendingBuildAfterUnlock && effectiveRole === 'parent' && parentAuthToken) {
      setPendingBuildAfterUnlock(false);
      void triggerBuildWithToken(parentAuthToken);
    }
  }, [pendingBuildAfterUnlock, effectiveRole, parentAuthToken, triggerBuildWithToken]);

  const handleTriggerBuild = async () => {
    setBuildError(null);
    if (effectiveRole !== 'parent' || !parentAuthToken) {
      requestParentUnlock(PARENT_LOCK_MESSAGE_NE, () => {
        setPendingBuildAfterUnlock(true);
      });
      return;
    }
    await triggerBuildWithToken(parentAuthToken);
  };

  const handleChunkedDownload = async (file: ReleaseFileItem) => {
    if (downloadProgress) return;
    setDownloadError(null);
    const controller = new AbortController();
    abortRef.current = controller;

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
          throw (lastErr instanceof Error ? lastErr : new Error('Empty chunk received'));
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

      const blob = new Blob(parts, { type: 'application/octet-stream' });
      const blobUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = blobUrl;
      anchor.download = file.name;
      anchor.style.display = 'none';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        setDownloadError(
          `Download error: ${(err as Error)?.message || 'Failed'}. कृपया /downloads पेज खोलेर फेरि प्रयास गर्नुहोस्।`
        );
      }
    } finally {
      abortRef.current = null;
      setDownloadProgress(null);
    }
  };

  const handleCancelDownload = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setDownloadProgress(null);
  };

  const handleCopyLink = async (file: ReleaseFileItem) => {
    const fullUrl = `${origin}${file.downloadUrl}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedFile(file.name);
      window.setTimeout(() => setCopiedFile(null), 2500);
    } catch {
      // Fallback: ignore if clipboard blocked
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          {isNe
            ? 'Windows .EXE इन्स्टलर र अफलाइन अपडेट .ZIP डाउनलोड'
            : 'Windows .EXE Installer & Offline Update .ZIP Download'}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {isNe
            ? 'Windows डेस्कटप एप (आधिकारिक CDC किताब डाउनलोड + सुरक्षित लोकल ब्याकअप + अफलाइन मोड)।'
            : 'Windows Desktop Application (Embedded Server + Official CDC Downloads + Automatic Local Backup).'}
        </p>
      </div>

      {/* DIRECT DOWNLOAD SECTION FOR WINDOWS .EXE & .ZIP */}
      {!isElectronFileMode && (
        <div className="rounded-2xl border-2 border-blue-200 bg-blue-50/60 p-5 space-y-4 dark:border-blue-900/70 dark:bg-blue-950/30">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-700 text-white">
                <PackageCheck className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  {isNe
                    ? 'सीधा डाउनलोड — Windows .EXE र अपडेट .ZIP फाइलहरू'
                    : 'Direct Download — Windows .EXE & Update .ZIP Files'}
                </h2>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                  {isNe
                    ? 'ठूला फाइलहरू नरोकिई डाउनलोड होउन् भनी Fast Chunk Download र Direct Link दुवै दिइएका छन्।'
                    : 'Both Fast Chunk Download and Direct Link are provided so large packages download reliably.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => void loadReleaseFiles()}
                disabled={loadingFiles}
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-50 disabled:opacity-60 dark:border-blue-800 dark:bg-slate-900 dark:text-blue-300"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingFiles ? 'animate-spin' : ''}`} />
                <span>{isNe ? 'ताजा गर्नुहोस्' : 'Refresh'}</span>
              </button>
              {releaseFiles.length === 0 && !buildingFiles && (
                <button
                  type="button"
                  onClick={() => void handleTriggerBuild()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{isNe ? '.EXE र .ZIP बनाउनुहोस्' : 'Build .EXE & .ZIP'}</span>
                </button>
              )}
            </div>
          </div>

          {buildingFiles && (
            <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-amber-600" />
              <span>
                Windows .EXE र .ZIP प्याकेज तयार हुँदैछ (~१ मिनेट)... पूरा भएपछि डाउनलोड बटन स्वतः देखिनेछ।
              </span>
            </div>
          )}

          {(buildError || downloadError) && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-200">
              {downloadError || buildError}
            </div>
          )}

          {loadingFiles && releaseFiles.length === 0 ? (
            <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <Loader2 className="h-4 w-4 animate-spin text-blue-700" />
              <span>Checking built Windows .EXE and .ZIP files...</span>
            </div>
          ) : releaseFiles.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {releaseFiles.map((file) => {
                const isThisDownloading = downloadProgress?.fileName === file.name;
                const fullUrl = `${origin}${file.downloadUrl}`;
                const loadedMB = isThisDownloading
                  ? (downloadProgress.loadedBytes / (1024 * 1024)).toFixed(1)
                  : '0.0';

                return (
                  <div
                    key={file.name}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                          file.type === 'exe'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                        }`}
                      >
                        {file.type === 'exe' ? (
                          <Monitor className="h-5 w-5" />
                        ) : (
                          <FileArchive className="h-5 w-5" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                          {file.label}
                        </p>
                        <p className="mt-0.5 truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          {file.name} · {file.sizeMB}
                        </p>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                          {file.description}
                        </p>
                      </div>
                    </div>

                    {isThisDownloading && (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-semibold text-blue-700 dark:text-blue-300">
                          <span>
                            Downloading... {downloadProgress.percent}% ({loadedMB} / {file.sizeMB})
                          </span>
                          <button
                            type="button"
                            onClick={handleCancelDownload}
                            className="inline-flex items-center gap-1 text-red-600 hover:underline"
                          >
                            <X className="h-3.5 w-3.5" /> Cancel
                          </button>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                          <div
                            className="h-full bg-emerald-600 transition-all duration-200"
                            style={{ width: `${downloadProgress.percent}%` }}
                          />
                        </div>
                      </div>
                    )}

                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() => void handleChunkedDownload(file)}
                        disabled={Boolean(downloadProgress)}
                        className={`inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white transition-colors disabled:opacity-60 ${
                          file.type === 'exe'
                            ? 'bg-emerald-700 hover:bg-emerald-800'
                            : 'bg-blue-700 hover:bg-blue-800'
                        }`}
                      >
                        {isThisDownloading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Download className="h-4 w-4" />
                        )}
                        <span>
                          {isThisDownloading
                            ? `Downloading ${downloadProgress.percent}%...`
                            : `Download ${file.type.toUpperCase()} (${file.sizeMB})`}
                        </span>
                      </button>

                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          readOnly
                          value={fullUrl}
                          onFocus={(e) => e.currentTarget.select()}
                          className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-[11px] text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                        />
                        <button
                          type="button"
                          onClick={() => void handleCopyLink(file)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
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
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-300"
                          title="Open direct download link in new tab"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            !buildingFiles && (
              <p className="text-xs text-slate-600 dark:text-slate-400">
                अहिलेसम्म कुनै प्याकेज फाइल भेटिएन — माथि <strong>Build .EXE &amp; .ZIP</strong> बटन थिच्नुहोस्। (No package files yet — click <strong>Build .EXE &amp; .ZIP</strong> above.)
              </p>
            )
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <HardDrive className="h-5 w-5 text-blue-700 dark:text-blue-400" />
          <h2 className="mt-2 font-display text-sm font-bold text-slate-900 dark:text-white">
            100% Local Storage
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            All PDF textbooks, chapters, search index, reading progress, homework, and exams are saved inside your computer&apos;s local IndexedDB storage.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <Monitor className="h-5 w-5 text-blue-700 dark:text-blue-400" />
          <h2 className="mt-2 font-display text-sm font-bold text-slate-900 dark:text-white">
            Windows .EXE Ready
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            Pre-configured with Electron (`electron/main.cjs`, `electron/preload.cjs`) and `electron-builder.json` to create both an installer `.exe` and a portable `.exe`.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          <h2 className="mt-2 font-display text-sm font-bold text-slate-900 dark:text-white">
            Local Backup &amp; Restore
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            Use Parent Dashboard → Export Backup (.json) to save a complete copy of all books &amp; progress to a pen drive or folder, and restore on any offline computer.
          </p>
        </div>
      </div>

      {/* Step by step Windows EXE build instructions */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Terminal className="h-4 w-4 text-blue-700 dark:text-blue-400" />
          Windows कम्प्युटरमा Offline .EXE फाइल कसरी बनाउने (How to Build .EXE on Windows)
        </h2>

        <ol className="space-y-4 text-sm text-slate-700 dark:text-slate-300">
          <li className="flex gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-100 font-mono-num text-xs font-bold text-blue-800 dark:bg-blue-950 dark:text-blue-300">
              1
            </span>
            <div>
              <p className="font-semibold text-slate-900 dark:text-white">
                प्रोजेक्ट फोल्डरलाई आफ्नो Windows PC मा डाउनलोड / एक्सट्र्याक्ट गर्नुहोस्
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Download the project ZIP and extract it to a folder such as <code className="rounded bg-slate-100 px-1.5 py-0.5 dark:bg-slate-800">C:\MySmartSchool</code>. Ensure Node.js 20+ is installed once on the build PC.
              </p>
            </div>
          </li>

          <li className="flex gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-100 font-mono-num text-xs font-bold text-blue-800 dark:bg-blue-950 dark:text-blue-300">
              2
            </span>
            <div>
              <p className="font-semibold text-slate-900 dark:text-white">
                सबैभन्दा सजिलो तरिका: <code className="rounded bg-slate-100 px-1.5 py-0.5 dark:bg-slate-800">BUILD_OFFLINE_EXE.bat</code> मा डबल-क्लिक गर्नुहोस्
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Double-click <code className="rounded bg-slate-100 px-1.5 py-0.5 dark:bg-slate-800">BUILD_OFFLINE_EXE.bat</code> inside the project folder. It automatically runs <code className="rounded bg-slate-100 px-1.5 py-0.5 dark:bg-slate-800">npm install</code> and <code className="rounded bg-slate-100 px-1.5 py-0.5 dark:bg-slate-800">npm run build:exe</code>.
              </p>
            </div>
          </li>

          <li className="flex gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-100 font-mono-num text-xs font-bold text-blue-800 dark:bg-blue-950 dark:text-blue-300">
              3
            </span>
            <div>
              <p className="font-semibold text-slate-900 dark:text-white">
                वा Command Prompt / PowerShell मा यी २ कमान्ड चलाउनुहोस्:
              </p>
              <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-900 p-3 font-mono text-xs text-slate-100">
{`npm install
npm run build:exe`}
              </pre>
            </div>
          </li>

          <li className="flex gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 font-mono-num text-xs font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              4
            </span>
            <div>
              <p className="font-semibold text-slate-900 dark:text-white">
                तपाईंको Offline .EXE फाइल <code className="rounded bg-slate-100 px-1.5 py-0.5 dark:bg-slate-800">release/</code> फोल्डरमा तयार हुनेछ!
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Inside <code className="rounded bg-slate-100 px-1.5 py-0.5 dark:bg-slate-800">release/</code> you will get both:
                <br />• <strong>MY-SMART-SCHOOL-Setup-1.0.3.exe</strong> (Public Windows Installer — Auto-Fit Book Reader, Calculator, New Logo &amp; Clean Fresh Setup)
                <br />• <strong>MY-SMART-SCHOOL-Offline-Update-v1.0.3.zip</strong> (Update Center Offline Patch)
              </p>
            </div>
          </li>
        </ol>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200 flex items-start gap-2.5">
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
          <div>
            <p className="font-semibold">100% Offline Guarantee</p>
            <p className="mt-0.5">
              Once built into the `.exe`, MY SMART SCHOOL never connects to Firebase, Google servers, or the internet. Every PDF textbook, bookmark, highlight, Digital Teacher search, Q&amp;A session, exam, and backup runs strictly offline on the student&apos;s computer.
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 flex items-start gap-3">
        <FolderArchive className="h-5 w-5 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1">
          <p className="font-semibold text-slate-900 dark:text-white text-sm">
            Where is offline data stored on Windows?
          </p>
          <p>
            Electron automatically stores your local database and PDF textbooks safely in Windows User Data:
            <code className="ml-1 rounded bg-slate-100 px-1.5 py-0.5 dark:bg-slate-800">
              %APPDATA%\MY SMART SCHOOL\
            </code>
          </p>
        </div>
      </div>

      {/* App Information & Developer Credit */}
      <div className="rounded-2xl border border-blue-200/80 bg-blue-50/40 p-5 dark:border-blue-900/50 dark:bg-blue-950/20 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <Info className="h-5 w-5 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
          <div className="text-xs text-slate-700 dark:text-slate-300 space-y-1">
            <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
              {APP_INFO.appName} · v{APP_INFO.version} (Build {APP_INFO.buildNumber})
            </p>
            <p className="font-semibold text-slate-800 dark:text-slate-200">
              {APP_INFO.developerCredit}
            </p>
            <p className="flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" />
              <span>Developer Contact:</span>
              <a
                href={APP_INFO.developerPhoneHref}
                className="font-mono-num font-bold text-blue-700 hover:underline dark:text-blue-400"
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
