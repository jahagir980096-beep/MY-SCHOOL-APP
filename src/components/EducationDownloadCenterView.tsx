import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpCircle,
  BookOpen,
  CheckCircle2,
  CheckSquare,
  Download,
  FolderDown,
  HardDrive,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Square,
  Trash2,
  Upload,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import { formatBytesReadable } from '../lib/islamicEducationCatalog';
import {
  cancelBookDownload,
  checkForBookUpdates,
  clearIncompleteDownloads,
  computeDownloadEverythingBreakdown,
  deleteOfflineBook,
  deleteOfflineBooksByModule,
  deleteOfflineBooksSelected,
  enqueueBooksForDownload,
  getBookOfflineStatus,
  getEducationDownloadSnapshot,
  getStatusBadgeStyle,
  pauseBookDownload,
  refreshUnifiedCatalog,
  resumeBookDownload,
  retryBookDownload,
  subscribeEducationDownloadHub,
  type EducationDownloadHubSnapshot,
} from '../lib/educationDownloadManager';
import {
  exportIslamicMetadataBackup,
  importIslamicMetadataBackup,
} from '../lib/educationOfflineStore';
import { EducationOfflineReader } from './EducationOfflineReader';
import type { EducationCatalogBook, EducationModuleId } from '../types/islamicEducation';

type HubTab = 'catalog' | 'queue' | 'offline' | 'storage' | 'updates';

function formatSpeed(bps: number): string {
  if (!bps || bps <= 0) return '—';
  if (bps < 1024 * 1024) return `${(bps / 1024).toFixed(0)} KB/s`;
  return `${(bps / (1024 * 1024)).toFixed(2)} MB/s`;
}

export const EducationDownloadCenterView: React.FC = () => {
  const { setActiveView, preferredLanguage } = useSchool();
  const isNe = preferredLanguage === 'ne';
  const [hub, setHub] = useState<EducationDownloadHubSnapshot>(() => getEducationDownloadSnapshot());
  const [activeTab, setActiveTab] = useState<HubTab>('catalog');
  const [moduleFilter, setModuleFilter] = useState<'all' | EducationModuleId>('all');
  const [classFilter, setClassFilter] = useState<number | 'all'>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBookIds, setSelectedBookIds] = useState<Set<string>>(new Set());
  const [selectedStorageDeleteIds, setSelectedStorageDeleteIds] = useState<Set<string>>(new Set());
  const [activeReaderBook, setActiveReaderBook] = useState<EducationCatalogBook | null>(null);
  const [toast, setToast] = useState<{ type: 'ok' | 'info' | 'err'; text: string } | null>(null);
  const [checkingUpdates, setCheckingUpdates] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    detail: string;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const backupFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return subscribeEducationDownloadHub(() => {
      setHub(getEducationDownloadSnapshot());
    });
  }, []);

  const showToast = (type: 'ok' | 'info' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  };

  const breakdown = useMemo(() => computeDownloadEverythingBreakdown(), [hub]);

  const downloadableBooks = useMemo(
    () =>
      hub.catalog.filter(
        (b) => b.published && b.hasDownloadableFile && (b.fileSizeBytes > 0 || b.sourceOrigin === 'nepal-cdc')
      ),
    [hub.catalog]
  );

  const uniqueSubjects = useMemo(() => {
    const map = new Map<string, string>();
    for (const b of downloadableBooks) {
      if (moduleFilter !== 'all' && b.module !== moduleFilter) continue;
      if (classFilter !== 'all' && b.classNumber !== classFilter) continue;
      map.set(b.subjectId, b.subjectName);
    }
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  }, [downloadableBooks, moduleFilter, classFilter]);

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return downloadableBooks.filter((b) => {
      if (moduleFilter !== 'all' && b.module !== moduleFilter) return false;
      if (classFilter !== 'all' && b.classNumber !== classFilter) return false;
      if (subjectFilter !== 'all' && b.subjectId !== subjectFilter) return false;
      if (q) {
        const hay = `${b.title} ${b.titleSecondary || ''} ${b.subjectName} ${b.classLabel} ${b.author}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [downloadableBooks, moduleFilter, classFilter, subjectFilter, searchQuery]);

  const queueList = useMemo(() => {
    return Object.values(hub.queueById).sort((a, b) => b.updatedAt - a.updatedAt);
  }, [hub.queueById]);

  const activeQueueCount = useMemo(
    () =>
      queueList.filter((t) =>
        ['Waiting', 'Downloading', 'Resuming', 'Verifying'].includes(t.status)
      ).length,
    [queueList]
  );

  const updatesList = useMemo(() => Object.values(hub.updatesById), [hub.updatesById]);

  const schoolOfflineBooks = useMemo(
    () =>
      Object.values(hub.downloadedById)
        .filter((d) => d.module === 'school')
        .sort((a, b) => a.classNumber - b.classNumber || a.title.localeCompare(b.title)),
    [hub.downloadedById]
  );

  const islamicOfflineBooks = useMemo(
    () =>
      Object.values(hub.downloadedById)
        .filter((d) => d.module === 'islamic')
        .sort((a, b) => a.classNumber - b.classNumber || a.title.localeCompare(b.title)),
    [hub.downloadedById]
  );

  const storageStats = useMemo(() => {
    const schoolBytes = schoolOfflineBooks.reduce((s, d) => s + d.fileSizeBytes, 0);
    const islamicBytes = islamicOfflineBooks.reduce((s, d) => s + d.fileSizeBytes, 0);
    const partialList = Object.values(hub.partialsById);
    const partialBytes = partialList.reduce((s, p) => s + p.receivedBytes, 0);
    const failedCount = queueList.filter((q) => q.status === 'Failed').length;
    const pendingCount = queueList.filter((q) =>
      ['Waiting', 'Downloading', 'Resuming', 'Paused', 'Verifying'].includes(q.status)
    ).length;
    return {
      totalBooks: schoolOfflineBooks.length + islamicOfflineBooks.length,
      schoolCount: schoolOfflineBooks.length,
      islamicCount: islamicOfflineBooks.length,
      schoolBytes,
      islamicBytes,
      totalBytes: schoolBytes + islamicBytes,
      partialCount: partialList.length,
      partialBytes,
      failedCount,
      pendingCount,
    };
  }, [schoolOfflineBooks, islamicOfflineBooks, hub.partialsById, queueList]);

  const triggerBatchDownload = (books: EducationCatalogBook[], label: string) => {
    if (books.length === 0) {
      showToast('info', `No downloadable books found for ${label}.`);
      return;
    }
    const res = enqueueBooksForDownload(books);
    if (res.queuedCount === 0 && res.skippedAlreadyOfflineCount > 0) {
      showToast('ok', `All ${res.skippedAlreadyOfflineCount} books in ${label} are already verified offline!`);
    } else {
      showToast(
        'ok',
        `Queued ${res.queuedCount} book(s) for ${label} (${res.skippedAlreadyOfflineCount} already offline skipped).`
      );
      setActiveTab('queue');
    }
  };

  const handleCheckUpdates = async () => {
    setCheckingUpdates(true);
    const res = await checkForBookUpdates();
    setCheckingUpdates(false);
    if (!res.ok) {
      showToast('err', res.error || 'Unable to check updates right now.');
    } else if (res.updates.length === 0) {
      showToast('ok', 'All downloaded books are up to date (SHA-256 verified).');
    } else {
      showToast('info', `${res.updates.length} book update(s) available!`);
      setActiveTab('updates');
    }
  };

  const handleExportMetadataBackup = async () => {
    const payload = await exportIslamicMetadataBackup();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MY-SMART-SCHOOL-Islamic-Offline-Metadata-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('ok', 'Exported Islamic Education progress & offline metadata backup (without duplicating PDFs).');
  };

  const handleImportMetadataBackup = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await importIslamicMetadataBackup(parsed);
      showToast(res.ok ? 'ok' : 'err', res.message);
    } catch {
      showToast('err', 'Failed to read backup file. Please choose a valid JSON backup.');
    }
  };

  const openBookById = (bookId: string) => {
    const found =
      hub.catalog.find((b) => b.id === bookId) || hub.downloadedById[bookId]?.metadataSnapshot;
    if (found) {
      setActiveReaderBook(found);
    }
  };

  if (activeReaderBook) {
    return (
      <EducationOfflineReader
        book={activeReaderBook}
        isOfflineAvailable={Boolean(hub.downloadedById[activeReaderBook.id])}
        onClose={() => setActiveReaderBook(null)}
        onOpenBuiltInView={(view) => {
          setActiveReaderBook(null);
          setActiveView(view);
        }}
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`px-4 py-3 rounded-xl text-xs font-bold flex items-center justify-between gap-2 border ${
            toast.type === 'ok'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : toast.type === 'err'
                ? 'bg-rose-50 border-rose-300 text-rose-900'
                : 'bg-sky-50 border-sky-300 text-sky-900'
          }`}
        >
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Confirmation Dialog Modal */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-rose-500 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  {confirmAction.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                  {confirmAction.detail}
                </p>
                <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 mt-2">
                  Protected: Student accounts, exam results, bookmarks, notes, and the other education module will NOT be deleted.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const fn = confirmAction.onConfirm;
                  setConfirmAction(null);
                  await fn();
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PROMINENT "DOWNLOAD EVERYTHING" HERO SECTION (PART 4) */}
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-sky-950 to-emerald-950 text-white p-5 sm:p-6 shadow-md border border-sky-700/40 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 text-[11px] font-bold text-sky-200">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                {isNe
                  ? 'प्रत्यक्ष इन-एप डाउनलोड · SHA-256 प्रमाणित'
                  : 'Direct In-App Downloads · Zero Third-Party Redirects · SHA-256 Verified'}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 text-[11px] font-bold">
                {hub.isOnline ? (
                  <>
                    <Wifi className="w-3.5 h-3.5 text-emerald-400" />{' '}
                    {isNe ? 'अनलाइन तयार' : 'Online Ready'}
                  </>
                ) : (
                  <>
                    <WifiOff className="w-3.5 h-3.5 text-amber-400" />{' '}
                    {isNe ? 'अफलाइन मोड' : 'Offline Mode'}
                  </>
                )}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {isNe
                ? 'अफलाइन किताब डाउनलोड र स्टोरेज सेन्टर'
                : 'DOWNLOAD EVERYTHING & OFFLINE BOOK CENTER'}
            </h1>
            <p className="text-xs sm:text-sm text-sky-100/90 max-w-3xl">
              {isNe ? (
                <>
                  <strong>विद्यालय शिक्षा (नेपाल CDC कक्षा १–१०)</strong> र{' '}
                  <strong>इस्लामिक शिक्षा (कक्षा १–१०)</strong> का सबै प्रमाणित पाठ्यपुस्तकहरू स्थायी रूपमा कम्प्युटरमा सेभ गर्नुहोस्।
                </>
              ) : (
                <>
                  Download authorized textbooks, chapters, exercises, fonts, quizzes, and metadata for both{' '}
                  <strong>SCHOOL EDUCATION (Nepal CDC Class 1–10)</strong> and{' '}
                  <strong>ISLAMIC EDUCATION (Class 1–10)</strong> permanently inside MY SMART SCHOOL with resumable Range downloads.
                </>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => triggerBatchDownload(breakdown.allBooks, 'BOTH EDUCATION SYSTEMS')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-extrabold shadow-lg transition"
            >
              <FolderDown className="w-4 h-4" />
              {isNe
                ? `सबै किताब डाउनलोड (${breakdown.allBooks.length} किताब · ${formatBytesReadable(breakdown.remainingCombinedBytes)} बाँकी)`
                : `DOWNLOAD EVERYTHING (${breakdown.allBooks.length} Books · ${formatBytesReadable(breakdown.remainingCombinedBytes)} left)`}
            </button>
          </div>
        </div>

        {/* Clear Breakdown Before Starting Download */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          <div className="rounded-xl bg-white/10 p-3.5 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-sky-200">
                {isNe ? 'विद्यालय शिक्षा' : 'SCHOOL EDUCATION'}
              </span>
              <span className="text-[11px] font-extrabold text-emerald-300">
                {breakdown.alreadyDownloadedSchoolCount}/{breakdown.schoolBooks.length}{' '}
                {isNe ? 'अफलाइन' : 'Offline'}
              </span>
            </div>
            <p className="text-base font-extrabold">
              {breakdown.schoolBooks.length} Textbooks · {formatBytesReadable(breakdown.schoolTotalBytes)}
            </p>
            <p className="text-[11px] text-sky-100/80">
              {breakdown.schoolClassesCount} Classes · {breakdown.schoolSubjectsCount} Subjects · Nepal CDC PDFs
            </p>
            <button
              type="button"
              onClick={() => triggerBatchDownload(breakdown.schoolBooks, 'Complete School Education')}
              className="mt-1 w-full py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-white text-[11px] font-extrabold"
            >
              Download School Only ({formatBytesReadable(breakdown.remainingSchoolBytes)})
            </button>
          </div>

          <div className="rounded-xl bg-white/10 p-3.5 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-emerald-200">ISLAMIC EDUCATION</span>
              <span className="text-[11px] font-extrabold text-emerald-300">
                {breakdown.alreadyDownloadedIslamicCount}/{breakdown.islamicBooks.length} Offline
              </span>
            </div>
            <p className="text-base font-extrabold">
              {breakdown.islamicBooks.length} Verified Books · {formatBytesReadable(breakdown.islamicTotalBytes)}
            </p>
            <p className="text-[11px] text-emerald-100/80">
              Quran, Amma Para, Qaida &amp; Parent-approved Islamic books
            </p>
            <button
              type="button"
              onClick={() => triggerBatchDownload(breakdown.islamicBooks, 'Complete Islamic Education')}
              className="mt-1 w-full py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-white text-[11px] font-extrabold"
            >
              Download Islamic Only ({formatBytesReadable(breakdown.remainingIslamicBytes)})
            </button>
          </div>

          <div className="rounded-xl bg-white/10 p-3.5 space-y-1.5">
            <span className="text-[11px] font-bold text-amber-200">AVAILABLE DEVICE STORAGE</span>
            <p className="text-base font-extrabold">
              {hub.deviceStorage.availableBytes !== null
                ? formatBytesReadable(hub.deviceStorage.availableBytes)
                : hub.serverDiskFreeBytes !== null
                  ? formatBytesReadable(hub.serverDiskFreeBytes)
                  : 'Ready'}
            </p>
            <p className="text-[11px] text-slate-200/80">
              Combined catalog: {formatBytesReadable(breakdown.combinedTotalBytes)} · Excluded unavailable:{' '}
              {breakdown.unavailableExcludedCount}
            </p>
            <p className="text-[10px] text-emerald-300 font-semibold">
              {hub.deviceStorage.persisted ? 'Persistent Offline Storage Granted' : 'IndexedDB + Local Disk Protected'}
            </p>
          </div>

          <div className="rounded-xl bg-white/10 p-3.5 space-y-1.5">
            <span className="text-[11px] font-bold text-violet-200">BOOK UPDATES &amp; QUEUE</span>
            <p className="text-base font-extrabold">
              {updatesList.length} Update(s) · {activeQueueCount} Active
            </p>
            <p className="text-[11px] text-slate-200/80">
              Safe SHA-256 verified replacement; never interrupts reading
            </p>
            <button
              type="button"
              onClick={() => void handleCheckUpdates()}
              disabled={checkingUpdates}
              className="mt-1 w-full py-1.5 rounded-lg bg-violet-500 hover:bg-violet-400 disabled:opacity-50 text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1"
            >
              <RefreshCw className={`w-3 h-3 ${checkingUpdates ? 'animate-spin' : ''}`} />
              Check for Book Updates
            </button>
          </div>
        </div>
      </div>

      {/* 5 Main Navigation Tabs */}
      <div className="flex flex-wrap gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-2">
        {(
          [
            { id: 'catalog', label: `All Books & Batch Download (${downloadableBooks.length})` },
            { id: 'queue', label: `Download Manager (${queueList.length})` },
            { id: 'offline', label: `Available Offline (${storageStats.totalBooks})` },
            { id: 'storage', label: `Storage Management (${formatBytesReadable(storageStats.totalBytes)})` },
            { id: 'updates', label: `Book Updates (${updatesList.length})` },
          ] as Array<{ id: HubTab; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition ${
              activeTab === tab.id
                ? 'bg-sky-600 text-white shadow-sm'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: CATALOG & ALL 8 DOWNLOAD SCOPES */}
      {activeTab === 'catalog' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-4">
          <div className="flex flex-wrap items-center gap-2 justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={moduleFilter}
                onChange={(e) => {
                  setModuleFilter(e.target.value as 'all' | EducationModuleId);
                  setSubjectFilter('all');
                }}
                className="text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2"
              >
                <option value="all">Both Modules (School + Islamic)</option>
                <option value="school">School Education Only</option>
                <option value="islamic">Islamic Education Only</option>
              </select>

              <select
                value={classFilter}
                onChange={(e) =>
                  setClassFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
                }
                className="text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2"
              >
                <option value="all">All Classes (1–10)</option>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((c) => (
                  <option key={c} value={c}>
                    Class {c}
                  </option>
                ))}
              </select>

              <select
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                className="text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2"
              >
                <option value="all">All Subjects ({uniqueSubjects.length})</option>
                {uniqueSubjects.map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search books..."
                  className="pl-8 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {classFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => triggerBatchDownload(filteredCatalog, `All Class ${classFilter} Books`)}
                  className="px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold"
                >
                  Download Class {classFilter} ({filteredCatalog.length})
                </button>
              )}
              {subjectFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => triggerBatchDownload(filteredCatalog, `Subject (${filteredCatalog.length})`)}
                  className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                >
                  Download Entire Subject ({filteredCatalog.length})
                </button>
              )}
              {selectedBookIds.size > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const selected = downloadableBooks.filter((b) => selectedBookIds.has(b.id));
                    triggerBatchDownload(selected, `${selected.length} Selected Books`);
                    setSelectedBookIds(new Set());
                  }}
                  className="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold"
                >
                  Download Selected ({selectedBookIds.size})
                </button>
              )}
              <button
                type="button"
                onClick={() => void refreshUnifiedCatalog()}
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                title="Refresh catalog"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 text-[11px] uppercase text-slate-500">
                  <th className="py-2 pr-2 w-8">Sel</th>
                  <th className="py-2 px-2">Book</th>
                  <th className="py-2 px-2">Module / Class / Subject</th>
                  <th className="py-2 px-2">Size</th>
                  <th className="py-2 px-2">Status</th>
                  <th className="py-2 pl-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredCatalog.map((book) => {
                  const st = getBookOfflineStatus(book);
                  const checked = selectedBookIds.has(book.id);
                  return (
                    <tr key={book.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 pr-2">
                        <button
                          type="button"
                          onClick={() => {
                            const next = new Set(selectedBookIds);
                            if (checked) next.delete(book.id);
                            else next.add(book.id);
                            setSelectedBookIds(next);
                          }}
                          className="text-slate-500 hover:text-sky-600"
                        >
                          {checked ? (
                            <CheckSquare className="w-4 h-4 text-sky-600" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>
                      </td>
                      <td className="py-2.5 px-2">
                        <p className="font-bold text-slate-900 dark:text-white">{book.title}</p>
                        <p className="text-[10px] text-slate-500">
                          {book.verificationStatus} · v{book.version} · {book.format.toUpperCase()}
                        </p>
                      </td>
                      <td className="py-2.5 px-2">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-extrabold mr-1.5 ${
                            book.module === 'islamic'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-sky-100 text-sky-800'
                          }`}
                        >
                          {book.module === 'islamic' ? 'ISLAMIC' : 'SCHOOL'}
                        </span>
                        <span className="font-semibold">Class {book.classNumber}</span> · {book.subjectName}
                      </td>
                      <td className="py-2.5 px-2 font-mono text-[11px]">
                        {formatBytesReadable(book.fileSizeBytes)}
                      </td>
                      <td className="py-2.5 px-2">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-extrabold border ${
                            st.state === 'Available Offline'
                              ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                              : st.state === 'Update Available'
                                ? 'bg-violet-100 text-violet-800 border-violet-200'
                                : st.state === 'Partially Downloaded'
                                  ? 'bg-amber-100 text-amber-800 border-amber-200'
                                  : st.state === 'Downloading'
                                    ? 'bg-sky-100 text-sky-800 border-sky-200'
                                    : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {st.state}
                          {st.queueTask && st.state === 'Downloading' ? ` ${st.queueTask.progressPercent}%` : ''}
                        </span>
                      </td>
                      <td className="py-2.5 pl-2 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {st.state === 'Available Offline' ? (
                            <button
                              type="button"
                              onClick={() => setActiveReaderBook(book)}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold"
                            >
                              Open Offline
                            </button>
                          ) : st.state === 'Downloading' ? (
                            <button
                              type="button"
                              onClick={() => pauseBookDownload(book.id)}
                              className="px-2.5 py-1.5 rounded-lg bg-amber-500 text-white text-[11px] font-bold"
                            >
                              Pause
                            </button>
                          ) : st.state === 'Partially Downloaded' ? (
                            <button
                              type="button"
                              onClick={() => resumeBookDownload(book.id)}
                              className="px-2.5 py-1.5 rounded-lg bg-sky-600 text-white text-[11px] font-bold"
                            >
                              Resume
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => triggerBatchDownload([book], book.title)}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-700 text-white text-[11px] font-bold inline-flex items-center gap-1"
                            >
                              <Download className="w-3 h-3" />
                              {st.state === 'Update Available' ? 'Update' : 'Download'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: LIVE DOWNLOAD MANAGER (PART 6) */}
      {activeTab === 'queue' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Direct In-App Download Manager (Max 2 Concurrent · Resumable Range Chunks)
              </h2>
              <p className="text-[11px] text-slate-500">
                Every completed download is verified with SHA-256 and exact byte length before being marked Available Offline.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void clearIncompleteDownloads()}
              className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-xs font-bold"
            >
              Clear Paused / Failed
            </button>
          </div>

          {queueList.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
              No active or recent downloads in queue. Start a single book, class, subject, or <strong>DOWNLOAD EVERYTHING</strong> from the Catalog tab.
            </div>
          ) : (
            <div className="space-y-2.5">
              {queueList.map((task) => (
                <div
                  key={task.bookId}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 space-y-2"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                            task.module === 'islamic'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-sky-100 text-sky-800'
                          }`}
                        >
                          {task.module === 'islamic' ? 'ISLAMIC' : 'SCHOOL'}
                        </span>
                        <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                          Class {task.classNumber} · {task.subjectName}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                          {task.verificationStatus}
                        </span>
                      </div>
                      <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                        {task.bookTitle}
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        {formatBytesReadable(task.receivedBytes)} / {formatBytesReadable(task.fileSizeBytes)} · Speed:{' '}
                        <strong>{formatSpeed(task.speedBytesPerSec)}</strong> · {task.localStorageStatus}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border ${getStatusBadgeStyle(task.status)}`}
                      >
                        {task.status} ({task.progressPercent}%)
                      </span>

                      {['Waiting', 'Downloading', 'Resuming'].includes(task.status) && (
                        <button
                          type="button"
                          onClick={() => pauseBookDownload(task.bookId)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500 text-white text-[11px] font-bold"
                        >
                          <Pause className="w-3 h-3" /> Pause
                        </button>
                      )}
                      {task.status === 'Paused' && (
                        <button
                          type="button"
                          onClick={() => resumeBookDownload(task.bookId)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-600 text-white text-[11px] font-bold"
                        >
                          <Play className="w-3 h-3" /> Resume
                        </button>
                      )}
                      {task.status === 'Failed' && (
                        <button
                          type="button"
                          onClick={() => retryBookDownload(task.bookId)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold"
                        >
                          <RotateCcw className="w-3 h-3" /> Retry
                        </button>
                      )}
                      {task.status === 'Available Offline' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => openBookById(task.bookId)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold"
                          >
                            <BookOpen className="w-3 h-3" /> Open
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmAction({
                                title: 'Delete Downloaded Book?',
                                detail: `Remove "${task.bookTitle}" from offline storage? You can re-download it anytime when online.`,
                                onConfirm: async () => {
                                  await deleteOfflineBook(task.bookId);
                                  showToast('ok', `Deleted offline copy of "${task.bookTitle}".`);
                                },
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-100 text-rose-800 text-[11px] font-bold"
                          >
                            <Trash2 className="w-3 h-3" /> Delete
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void cancelBookDownload(task.bookId)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-[11px] font-bold"
                        >
                          <X className="w-3 h-3" /> Cancel
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        task.status === 'Failed'
                          ? 'bg-rose-500'
                          : task.status === 'Available Offline'
                            ? 'bg-emerald-500'
                            : 'bg-sky-500'
                      }`}
                      style={{ width: `${task.progressPercent}%` }}
                    />
                  </div>
                  {task.errorMessage && (
                    <p className="text-[11px] font-bold text-rose-600">{task.errorMessage}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: AVAILABLE OFFLINE — CLEARLY SEPARATED SCHOOL vs ISLAMIC (PART 8) */}
      {activeTab === 'offline' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* SCHOOL EDUCATION - AVAILABLE OFFLINE */}
          <div className="bg-white dark:bg-slate-900 border border-sky-200 dark:border-sky-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <div>
                <h2 className="text-sm font-extrabold text-sky-900 dark:text-sky-200 flex items-center gap-2">
                  <WifiOff className="w-4 h-4 text-sky-600" />
                  SCHOOL EDUCATION - AVAILABLE OFFLINE
                </h2>
                <p className="text-[11px] text-slate-500">
                  {schoolOfflineBooks.length} verified book(s) · {formatBytesReadable(storageStats.schoolBytes)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveView('library')}
                className="text-xs font-bold text-sky-600 hover:underline"
              >
                Open School Library
              </button>
            </div>

            {schoolOfflineBooks.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                No School Education books saved inside the Download Hub yet. Click <strong>Download School Only</strong> above to store them permanently offline.
              </p>
            ) : (
              <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
                {schoolOfflineBooks.map((rec) => {
                  const hasUpdate = Boolean(hub.updatesById[rec.bookId]);
                  return (
                    <div
                      key={rec.bookId}
                      className="p-3 rounded-xl bg-sky-50/60 dark:bg-slate-800/70 border border-sky-200/70 dark:border-slate-700 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                          {rec.title}
                        </p>
                        <p className="text-[10px] text-slate-500">
                          Class {rec.classNumber} · {rec.subjectName} · {formatBytesReadable(rec.fileSizeBytes)} · v{rec.version}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {hasUpdate && (
                          <span className="px-2 py-0.5 rounded bg-violet-600 text-white text-[10px] font-bold">
                            Update
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => openBookById(rec.bookId)}
                          className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-bold"
                        >
                          Read Offline
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* ISLAMIC EDUCATION - AVAILABLE OFFLINE */}
          <div className="bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <div>
                <h2 className="text-sm font-extrabold text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
                  <WifiOff className="w-4 h-4 text-emerald-600" />
                  ISLAMIC EDUCATION - AVAILABLE OFFLINE
                </h2>
                <p className="text-[11px] text-slate-500">
                  {islamicOfflineBooks.length} verified book(s) · {formatBytesReadable(storageStats.islamicBytes)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveView('islamic-education')}
                className="text-xs font-bold text-emerald-600 hover:underline"
              >
                Open Islamic Module
              </button>
            </div>

            {islamicOfflineBooks.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                No Islamic Education books downloaded yet. Click <strong>Download Islamic Only</strong> above to store verified Quran, Amma Para, Qaida &amp; Islamic books permanently offline.
              </p>
            ) : (
              <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
                {islamicOfflineBooks.map((rec) => {
                  const hasUpdate = Boolean(hub.updatesById[rec.bookId]);
                  return (
                    <div
                      key={rec.bookId}
                      className="p-3 rounded-xl bg-emerald-50/60 dark:bg-slate-800/70 border border-emerald-200/70 dark:border-slate-700 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                          {rec.title}
                        </p>
                        <p className="text-[10px] text-slate-500">
                          Islamic Class {rec.classNumber} · {rec.subjectName} · {formatBytesReadable(rec.fileSizeBytes)} · v{rec.version}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {hasUpdate && (
                          <span className="px-2 py-0.5 rounded bg-violet-600 text-white text-[10px] font-bold">
                            Update
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => openBookById(rec.bookId)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold"
                        >
                          Read Offline
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: STORAGE MANAGEMENT SCREEN (PART 9) */}
      {activeTab === 'storage' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-3">
              <p className="text-[10px] font-bold text-slate-500 uppercase">Total Downloaded</p>
              <p className="text-lg font-extrabold">{storageStats.totalBooks} Books</p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-sky-200 dark:border-sky-800 rounded-xl p-3">
              <p className="text-[10px] font-bold text-sky-600 uppercase">School Storage</p>
              <p className="text-lg font-extrabold">{formatBytesReadable(storageStats.schoolBytes)}</p>
              <p className="text-[10px] text-slate-500">{storageStats.schoolCount} books</p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 rounded-xl p-3">
              <p className="text-[10px] font-bold text-emerald-600 uppercase">Islamic Storage</p>
              <p className="text-lg font-extrabold">{formatBytesReadable(storageStats.islamicBytes)}</p>
              <p className="text-[10px] text-slate-500">{storageStats.islamicCount} books</p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-3">
              <p className="text-[10px] font-bold text-slate-500 uppercase">Total Download Size</p>
              <p className="text-lg font-extrabold">{formatBytesReadable(storageStats.totalBytes)}</p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 rounded-xl p-3">
              <p className="text-[10px] font-bold text-amber-600 uppercase">Pending / Failed</p>
              <p className="text-lg font-extrabold">
                {storageStats.pendingCount} / {storageStats.failedCount}
              </p>
              <p className="text-[10px] text-slate-500">
                {storageStats.partialCount} partial ({formatBytesReadable(storageStats.partialBytes)})
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-3">
              <p className="text-[10px] font-bold text-slate-500 uppercase">Available Storage</p>
              <p className="text-lg font-extrabold">
                {hub.deviceStorage.availableBytes !== null
                  ? formatBytesReadable(hub.deviceStorage.availableBytes)
                  : 'Plenty'}
              </p>
            </div>
          </div>

          {/* Safe Bulk Cleanup Actions */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-3">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-sky-600" />
              Safe Storage Actions (All Require Confirmation)
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Deleting downloaded files frees local space safely and NEVER deletes student accounts, exam results, bookmarks, learning history, or the other education module.
            </p>
            <div className="flex flex-wrap gap-2">
              {selectedStorageDeleteIds.size > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setConfirmAction({
                      title: `Delete ${selectedStorageDeleteIds.size} Selected Downloaded Book(s)?`,
                      detail: 'Only the selected offline book files will be removed from local device storage.',
                      onConfirm: async () => {
                        const n = await deleteOfflineBooksSelected(Array.from(selectedStorageDeleteIds));
                        setSelectedStorageDeleteIds(new Set());
                        showToast('ok', `Deleted ${n} selected offline book(s).`);
                      },
                    })
                  }
                  className="px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold"
                >
                  Delete Selected ({selectedStorageDeleteIds.size})
                </button>
              )}

              <button
                type="button"
                disabled={storageStats.schoolCount === 0}
                onClick={() =>
                  setConfirmAction({
                    title: 'Delete All School Education Downloads?',
                    detail: `This removes ${storageStats.schoolCount} School Education book file(s) (${formatBytesReadable(storageStats.schoolBytes)}) from Download Hub storage. Islamic Education downloads stay 100% untouched.`,
                    onConfirm: async () => {
                      const n = await deleteOfflineBooksByModule('school');
                      showToast('ok', `Deleted ${n} School Education download(s).`);
                    },
                  })
                }
                className="px-3.5 py-2 rounded-xl bg-sky-100 hover:bg-sky-200 disabled:opacity-40 text-sky-900 text-xs font-bold"
              >
                Delete All School Downloads ({storageStats.schoolCount})
              </button>

              <button
                type="button"
                disabled={storageStats.islamicCount === 0}
                onClick={() =>
                  setConfirmAction({
                    title: 'Delete All Islamic Education Downloads?',
                    detail: `This removes ${storageStats.islamicCount} Islamic Education book file(s) (${formatBytesReadable(storageStats.islamicBytes)}). School Education downloads, Islamic bookmarks, notes & progress remain safe.`,
                    onConfirm: async () => {
                      const n = await deleteOfflineBooksByModule('islamic');
                      showToast('ok', `Deleted ${n} Islamic Education download(s).`);
                    },
                  })
                }
                className="px-3.5 py-2 rounded-xl bg-emerald-100 hover:bg-emerald-200 disabled:opacity-40 text-emerald-900 text-xs font-bold"
              >
                Delete All Islamic Downloads ({storageStats.islamicCount})
              </button>

              <button
                type="button"
                disabled={storageStats.partialCount === 0}
                onClick={() =>
                  setConfirmAction({
                    title: 'Delete Incomplete / Partial Downloads?',
                    detail: `Clear ${storageStats.partialCount} partial download(s) (${formatBytesReadable(storageStats.partialBytes)}). Completed offline books are not affected.`,
                    onConfirm: async () => {
                      const n = await clearIncompleteDownloads();
                      showToast('ok', `Cleared ${n} incomplete download(s).`);
                    },
                  })
                }
                className="px-3.5 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 disabled:opacity-40 text-amber-900 text-xs font-bold"
              >
                Delete Incomplete Downloads ({storageStats.partialCount})
              </button>
            </div>

            {/* Optional Lightweight Metadata Backup/Restore (Separate from heavy PDFs) */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                  Optional Offline Metadata &amp; Islamic Progress Backup
                </p>
                <p className="text-[11px] text-slate-500">
                  Backs up Islamic reading progress, bookmarks, notes, quiz scores &amp; downloaded book list (kept lean without duplicating PDF binaries).
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleExportMetadataBackup()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-xs font-bold"
                >
                  <Download className="w-3.5 h-3.5" /> Export Backup
                </button>
                <button
                  type="button"
                  onClick={() => backupFileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-xs font-bold"
                >
                  <Upload className="w-3.5 h-3.5" /> Restore Backup
                </button>
                <input
                  ref={backupFileInputRef}
                  type="file"
                  accept="application/json"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleImportMetadataBackup(f);
                    e.target.value = '';
                  }}
                />
              </div>
            </div>
          </div>

          {/* Downloaded Book List with Individual & Multi-Select Delete */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-2">
            <h3 className="text-xs font-extrabold uppercase text-slate-500">
              Stored Offline Books ({storageStats.totalBooks})
            </h3>
            {storageStats.totalBooks === 0 ? (
              <p className="text-xs text-slate-500 py-4">No books currently stored offline.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {[...islamicOfflineBooks, ...schoolOfflineBooks].map((rec) => {
                  const checked = selectedStorageDeleteIds.has(rec.bookId);
                  return (
                    <div key={rec.bookId} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <button
                          type="button"
                          onClick={() => {
                            const next = new Set(selectedStorageDeleteIds);
                            if (checked) next.delete(rec.bookId);
                            else next.add(rec.bookId);
                            setSelectedStorageDeleteIds(next);
                          }}
                        >
                          {checked ? (
                            <CheckSquare className="w-4 h-4 text-rose-600" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-400" />
                          )}
                        </button>
                        <div className="min-w-0">
                          <p className="font-bold truncate">{rec.title}</p>
                          <p className="text-[10px] text-slate-500">
                            {rec.module.toUpperCase()} · Class {rec.classNumber} · {formatBytesReadable(rec.fileSizeBytes)} · SHA-256: {rec.sha256.slice(0, 12)}...
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmAction({
                            title: 'Delete Offline Book?',
                            detail: `Remove "${rec.title}" (${formatBytesReadable(rec.fileSizeBytes)}) from local offline storage?`,
                            onConfirm: async () => {
                              await deleteOfflineBook(rec.bookId);
                              showToast('ok', `Removed "${rec.title}" from offline storage.`);
                            },
                          })
                        }
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                        title="Delete offline file"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: INDEPENDENT BOOK UPDATE MANAGER (PART 10) */}
      {activeTab === 'updates' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <ArrowUpCircle className="w-4 h-4 text-violet-600" />
                Independent Book Update Manager
              </h2>
              <p className="text-xs text-slate-500">
                Compares installed version &amp; SHA-256 against MY SMART SCHOOL server. Verifies new files before replacing old copies and preserves reading progress &amp; bookmarks.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCheckUpdates()}
                disabled={checkingUpdates}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-xs font-bold"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${checkingUpdates ? 'animate-spin' : ''}`} />
                Check Updates Now
              </button>
              {updatesList.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const booksToUpdate = updatesList
                      .map((u) => hub.catalog.find((b) => b.id === u.bookId))
                      .filter((b): b is EducationCatalogBook => Boolean(b));
                    const res = enqueueBooksForDownload(booksToUpdate, { forceRedownload: true });
                    showToast('ok', `Started updating ${res.queuedCount} book(s) safely.`);
                    setActiveTab('queue');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold"
                >
                  Update All ({updatesList.length})
                </button>
              )}
            </div>
          </div>

          {updatesList.length === 0 ? (
            <div className="p-8 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 text-center space-y-1.5">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
              <p className="text-sm font-extrabold text-emerald-900 dark:text-emerald-200">
                All Downloaded Books Are Up to Date!
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {hub.lastUpdateCheckAt
                  ? `Last checked: ${new Date(hub.lastUpdateCheckAt).toLocaleString()}`
                  : 'Click "Check Updates Now" when online to compare installed versions and checksums.'}
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {updatesList.map((u) => {
                const catBook = hub.catalog.find((b) => b.id === u.bookId);
                return (
                  <div
                    key={u.bookId}
                    className="p-3.5 rounded-xl border border-violet-200 dark:border-violet-800 bg-violet-50/50 dark:bg-violet-950/20 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                        {u.title}
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300">
                        {u.module.toUpperCase()} · Class {u.classNumber} · {u.subjectName} ·{' '}
                        <span className="font-mono">v{u.oldVersion} → v{u.newVersion}</span> ·{' '}
                        {formatBytesReadable(u.fileSizeBytes)}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!catBook}
                      onClick={() => {
                        if (!catBook) return;
                        enqueueBooksForDownload([catBook], { forceRedownload: true });
                        setActiveTab('queue');
                      }}
                      className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold"
                    >
                      Update Book Safely
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
