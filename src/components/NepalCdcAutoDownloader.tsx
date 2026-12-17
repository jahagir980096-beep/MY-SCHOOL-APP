import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CloudDownload,
  Download,
  Globe,
  HardDrive,
  Loader2,
  RefreshCw,
  Search,
  Square,
  WifiOff,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import { toNepaliClassLabel } from '../lib/classroomLogic';
import {
  NEPAL_CDC_CLASS_1_TO_10_CATALOG,
  getNepalCdcBooksByGrade,
  type NepalCdcCatalogBook,
} from '../lib/nepalCdcCatalog';
import { processAndIndexBookOffline } from '../lib/pdfProcessor';
import { listCachedPdfIds, matchCatalogBook, savePdfLocally } from '../lib/offlineStorage';
import { APP_IMAGES } from '../lib/subjectIcons';
import {
  isHtmlContentType,
  isValidPdfBytes,
  safeParseJsonResponse,
} from '../lib/builtInEducationCatalog';
import type { Book } from '../types';

interface RemoteSearchBook {
  id: string;
  title: string;
  pdfUrl: string;
  fileName: string;
  sourceLabel: string;
}

interface DownloadableItem {
  id: string;
  gradeNumber: number;
  titleNe: string;
  titleEn?: string;
  subjectName: string;
  pdfUrl: string;
  fileName: string;
  publisher?: string;
}

const GRADES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

function resolveCdcCoverImage(subjectName: string, title: string): string {
  const s = `${subjectName} ${title}`.toLowerCase();
  if (/math|गणित/.test(s)) return APP_IMAGES.mathTablesCover;
  if (/science|विज्ञान|serofero|सेरोफेरो|health|स्वास्थ्य/.test(s)) return APP_IMAGES.scienceBookCover;
  if (/nepali|नेपाली|social|सामाजिक/.test(s)) return APP_IMAGES.nepaliBookCover;
  return APP_IMAGES.englishBookCover;
}

export const NepalCdcAutoDownloader: React.FC<{
  onBooksInstalled?: () => Promise<void> | void;
}> = ({ onBooksInstalled }) => {
  const {
    user,
    effectiveRole,
    classrooms,
    activeClassroom,
    subjects,
    books,
    addSubject,
    openBookReader,
    refreshAllData,
    preferredLanguage,
    showToast,
  } = useSchool();
  const isNe = preferredLanguage === 'ne';
  const isParentView = effectiveRole === 'parent';

  const defaultGrade = Math.min(10, Math.max(1, activeClassroom?.gradeNumber || 1));
  const [expanded, setExpanded] = useState(true);
  const [selectedGrade, setSelectedGrade] = useState<number>(defaultGrade);

  // Strictly sync grade whenever activeClassroom changes (e.g. Jahangir Class 2 vs Taimur Class 3)
  useEffect(() => {
    const nextGrade = Math.min(10, Math.max(1, activeClassroom?.gradeNumber || 1));
    setSelectedGrade(nextGrade);
  }, [activeClassroom?.gradeNumber]);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadPct, setDownloadPct] = useState<number>(0);
  const [batchRunning, setBatchRunning] = useState(false);
  const [statusLine, setStatusLine] = useState<string | null>(null);
  const [errorLine, setErrorLine] = useState<string | null>(null);
  const [lastFailedItem, setLastFailedItem] = useState<DownloadableItem | null>(null);
  const [diskCachedIds, setDiskCachedIds] = useState<Set<string>>(() => new Set());
  const cancelBatchRef = useRef(false);

  // Live E-Pustakalaya search for extra official Nepal CDC books
  const [remoteQuery, setRemoteQuery] = useState('');
  const [searchingRemote, setSearchingRemote] = useState(false);
  const [remoteResults, setRemoteResults] = useState<RemoteSearchBook[]>([]);

  const isBrowserOffline = typeof navigator !== 'undefined' && navigator.onLine === false;

  // Detect already-downloaded PDFs sitting in PersistentData/cdc-pdf-cache or PersistentData/pdfs
  // so after an app update, users NEVER have to re-download Nepali/CDC books from the internet!
  useEffect(() => {
    let alive = true;
    const loadDiskCache = async () => {
      const merged = new Set<string>();
      const localIds = await listCachedPdfIds().catch(() => [] as string[]);
      for (const id of localIds) merged.add(id);
      try {
        const res = await fetch('/api/cdc-books/cached', { cache: 'no-store' });
        const parsed = await safeParseJsonResponse<{ ok?: boolean; ids?: string[] }>(res);
        if (parsed.ok && Array.isArray(parsed.data?.ids)) {
          for (const id of parsed.data.ids) merged.add(id);
        }
      } catch {
        // ignore offline or older server
      }
      if (alive) setDiskCachedIds(merged);
    };
    void loadDiskCache();
    return () => {
      alive = false;
    };
  }, [books.length]);

  const gradeBooks = useMemo(() => getNepalCdcBooksByGrade(selectedGrade), [selectedGrade]);

  const findInstalledBook = (
    fileName: string,
    titleNe: string,
    titleEn?: string,
    catalogId?: string
  ): Book | undefined => {
    const fnLower = fileName.toLowerCase();
    const tNeLower = titleNe.toLowerCase();
    const tEnLower = (titleEn || '').toLowerCase();
    return books.find((b) => {
      if (
        b.fileName.toLowerCase() === fnLower ||
        b.title.toLowerCase() === tNeLower ||
        (tEnLower && b.title.toLowerCase() === tEnLower)
      ) {
        return true;
      }
      if (catalogId) {
        const matched = matchCatalogBook(b.id, { fileName: b.fileName, title: b.title });
        if (matched && matched.id === catalogId) return true;
      }
      return false;
    });
  };

  const installedCountForGrade = useMemo(() => {
    return gradeBooks.filter((item) =>
      Boolean(findInstalledBook(item.fileName, item.titleNe, item.titleEn, item.id))
    ).length;
  }, [gradeBooks, books]);

  const totalInstalledAll = useMemo(() => {
    return NEPAL_CDC_CLASS_1_TO_10_CATALOG.filter((item) =>
      Boolean(findInstalledBook(item.fileName, item.titleNe, item.titleEn, item.id))
    ).length;
  }, [books]);

  const restorableFromDisk = useMemo(() => {
    if (diskCachedIds.size === 0) return [] as NepalCdcCatalogBook[];
    return NEPAL_CDC_CLASS_1_TO_10_CATALOG.filter(
      (item) =>
        diskCachedIds.has(item.id) &&
        !findInstalledBook(item.fileName, item.titleNe, item.titleEn, item.id)
    );
  }, [diskCachedIds, books]);

  const resolveOrCreateSubject = async (subjectName: string, gradeNumber: number) => {
    const targetLower = subjectName.trim().toLowerCase();
    const matchedClassroom = classrooms.find((c) => c.gradeNumber === gradeNumber) || activeClassroom || null;

    const isSameSubject = (existingName: string, target: string): boolean => {
      const a = existingName.trim().toLowerCase();
      if (a === target || a.includes(target) || target.includes(a)) return true;
      const isOptA = /opt|optional|ऐच्छिक/.test(a);
      const isOptB = /opt|optional|ऐच्छिक/.test(target);
      if (isOptA !== isOptB) return false;
      const families = [
        /\bmath(?:ematics)?\b|ganit|गणित/,
        /\bnepali\b|नेपाली/,
        /\benglish\b|अंग्रेजी/,
        /\bscience\b|विज्ञान/,
        /\bsocial\b|सामाजिक/,
        /serofero|सेरोफेरो/,
      ];
      return families.some((re) => re.test(a) && re.test(target));
    };

    const existing = subjects.find(
      (s) =>
        isSameSubject(s.name, targetLower) &&
        (matchedClassroom ? s.classroomId === matchedClassroom.id : !s.classroomId)
    );

    if (existing) {
      return { subjectId: existing.id, subjectName: existing.name, classroomId: matchedClassroom?.id };
    }

    const lowerSub = subjectName.toLowerCase();
    const colorKey = lowerSub.includes('math')
      ? 'amber'
      : lowerSub.includes('science') || lowerSub.includes('serofero')
        ? 'emerald'
        : lowerSub.includes('nepali')
          ? 'rose'
          : lowerSub.includes('social')
            ? 'violet'
            : 'blue';
    const iconKey = lowerSub.includes('math')
      ? 'calculator'
      : lowerSub.includes('science') || lowerSub.includes('serofero')
        ? 'flask'
        : lowerSub.includes('social')
          ? 'globe'
          : 'book';

    const created = await addSubject({
      name: subjectName,
      iconKey,
      colorKey,
      description: `Official Nepal CDC ${toNepaliClassLabel(gradeNumber)} ${subjectName}`,
      classroomId: matchedClassroom?.id,
    });
    return { subjectId: created.id, subjectName: created.name, classroomId: matchedClassroom?.id };
  };

  const downloadAndInstallSingle = async (item: DownloadableItem): Promise<boolean> => {
    if (!user) return false;
    const isCurrentlyOffline = typeof navigator !== 'undefined' && navigator.onLine === false;

    setDownloadingId(item.id);
    setDownloadPct(8);
    setErrorLine(null);
    setLastFailedItem(null);
    setStatusLine(
      isCurrentlyOffline
        ? `लोकल क्यास जाँच हुँदैछ: ${item.titleNe}...`
        : `डाउनलोड / लोकल क्यास जाँच हुँदैछ: ${item.titleNe}...`
    );

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 120_000);

    try {
      const resp = await fetch('/api/cdc-books/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          bookId: item.id,
          pdfUrl: item.pdfUrl,
          fileName: item.fileName,
        }),
      });

      if (!resp.ok) {
        if (isCurrentlyOffline) {
          throw new Error(
            'इन्टरनेट बन्द छ (Offline) र यो किताब लोकल क्यासमा भेटिएन। अनलाइन किताब डाउनलोड गर्न इन्टरनेट जोड्नुहोस्।'
          );
        }
        const errParsed = await safeParseJsonResponse<{ error?: string }>(resp);
        throw new Error(errParsed.data?.error || errParsed.errorMessage || `Download failed (HTTP ${resp.status})`);
      }

      if (isHtmlContentType(resp.headers.get('content-type'))) {
        throw new Error(
          'सरकारी किताब डाउनलोड सेवा उपलब्ध भएन (HTML प्रतिक्रिया)। कृपया इन्टरनेट जाँचेर फेरि प्रयास गर्नुहोस्।'
        );
      }

      const wasCacheHit = resp.headers.get('X-CDC-Cache') === 'HIT';
      if (wasCacheHit) {
        setStatusLine(`लोकल डिस्क क्यासबाट पुनर्स्थापना हुँदैछ (No Internet Needed): ${item.titleNe}...`);
      }

      setDownloadPct(42);
      const rawBuf = await resp.arrayBuffer();
      if (!isValidPdfBytes(rawBuf)) {
        throw new Error('डाउनलोड भएको फाइल मान्य PDF होइन। कृपया इन्टरनेट जाँचेर Retry थिच्नुहोस्।');
      }

      const file = new File([rawBuf], item.fileName, { type: 'application/pdf' });
      setDownloadPct(55);
      setStatusLine(`लोकल कम्प्युटरमा सेभ र इन्डेक्स हुँदैछ: ${item.titleNe}...`);

      const { subjectId, subjectName, classroomId } = await resolveOrCreateSubject(
        item.subjectName,
        item.gradeNumber
      );

      await processAndIndexBookOffline({
        file,
        title: item.titleNe,
        subjectId,
        subjectName,
        classLevel: toNepaliClassLabel(item.gradeNumber),
        academicYear: '2082/2083',
        author: item.publisher || 'Curriculum Development Centre (CDC), Nepal',
        coverColor: '#1D4ED8',
        ownerId: user.uid,
        classroomId,
        enableLocalOcr: false,
        onProgress: (p) => {
          const scaled = Math.min(99, 55 + Math.round((p.percent || 0) * 0.44));
          setDownloadPct(scaled);
          setStatusLine(`${item.titleNe}: ${p.message} (${scaled}%)`);
        },
      });

      // Mirror-save under canonical CDC ID so future updates recognize this PDF immediately with 0 MB internet
      await savePdfLocally(item.id, rawBuf.slice(0), {
        fileName: item.fileName,
        title: item.titleNe,
      }).catch(() => {});

      setDownloadPct(100);
      await refreshAllData();
      if (onBooksInstalled) await onBooksInstalled();
      setStatusLine(
        isNe
          ? `सफलतापूर्वक लोकल सेभ भयो: ${item.titleNe} — अब अफलाइन र अपडेटपछि पनि सुरक्षित रहन्छ!`
          : `Saved offline: ${item.titleEn || item.titleNe} — preserved permanently across app updates!`
      );
      showToast(isNe ? `अफलाइन सेभ भयो: ${item.titleNe}` : `Saved offline: ${item.titleEn || item.titleNe}`);
      return true;
    } catch (err) {
      setLastFailedItem(item);
      const isAbort = err instanceof Error && err.name === 'AbortError';
      const rawMsg = err instanceof Error ? err.message : 'Download failed';
      const friendly = isAbort
        ? 'डाउनलोड समय सकियो (Timeout)। कृपया इन्टरनेट जाँचेर Retry थिच्नुहोस्।'
        : /failed to fetch|networkerror/i.test(rawMsg)
          ? 'सरकारी किताब सर्भरमा जोडिन सकिएन। कृपया इन्टरनेट कनेक्सन जाँचेर Retry थिच्नुहोस्।'
          : rawMsg;
      setErrorLine(`${item.titleNe}: ${friendly}`);
      return false;
    } finally {
      window.clearTimeout(timeoutId);
      setDownloadingId(null);
    }
  };

  const handleDownloadEntireClass = async (items: NepalCdcCatalogBook[], label: string) => {
    if (batchRunning || downloadingId || !user) return;
    const pending = items.filter(
      (it) => !findInstalledBook(it.fileName, it.titleNe, it.titleEn, it.id)
    );
    if (pending.length === 0) {
      showToast(
        isNe
          ? `${label} का सबै किताब पहिल्यै अफलाइन सेभ भइसकेका छन्।`
          : `All books for ${label} are already saved offline.`
      );
      return;
    }

    cancelBatchRef.current = false;
    setBatchRunning(true);
    setErrorLine(null);

    let successCount = 0;
    for (let i = 0; i < pending.length; i++) {
      if (cancelBatchRef.current) break;
      const item = pending[i];
      setStatusLine(`(${i + 1}/${pending.length}) ${item.titleNe} डाउनलोड हुँदैछ...`);
      const ok = await downloadAndInstallSingle(item);
      if (ok) successCount += 1;
    }

    setBatchRunning(false);
    setStatusLine(
      cancelBatchRef.current
        ? `रोकियो — ${successCount}/${pending.length} किताब अफलाइन सेभ भयो।`
        : `पूरा भयो — ${successCount}/${pending.length} सरकारी किताब अफलाइन सेभ भयो!`
    );
  };

  const handleSearchRemote = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = remoteQuery.trim();
    if (!q || searchingRemote) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setErrorLine('अनलाइन खोजका लागि इन्टरनेट आवश्यक छ (Offline)।');
      return;
    }
    setSearchingRemote(true);
    setErrorLine(null);
    try {
      const resp = await fetch(`/api/cdc-books/search?q=${encodeURIComponent(q)}`);
      const parsed = await safeParseJsonResponse<{ results?: RemoteSearchBook[]; error?: string }>(resp);
      if (parsed.isHtmlFallback) {
        throw new Error('अनलाइन किताब खोज सेवा हाल उपलब्ध छैन। माथिको कक्षा १–१० सूचीबाट सिधै किताब छान्नुहोस्।');
      }
      if (!resp.ok || !parsed.data) {
        throw new Error(parsed.data?.error || parsed.errorMessage || 'Search failed');
      }
      const data = parsed.data;
      setRemoteResults(data.results || []);
      if (!data.results || data.results.length === 0) {
        setErrorLine('यो नामको सरकारी PDF फेला परेन। अर्को नाम (जस्तै: Nepali Grade 8, Computer Science 10) खोज्नुहोस्।');
      }
    } catch (err) {
      setErrorLine(err instanceof Error ? err.message : 'Unable to search official library.');
    } finally {
      setSearchingRemote(false);
    }
  };

  return (
    <section className="rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50/90 via-sky-50/60 to-white p-3.5 sm:p-5 dark:border-blue-900/60 dark:from-blue-950/40 dark:via-slate-900 dark:to-slate-900">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3 min-w-0">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-700 text-white shadow-xs">
            <CloudDownload className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                {isNe
                  ? 'नेपाल सरकारी पाठ्यपुस्तक (कक्षा १ – कक्षा १० Online / Offline)'
                  : 'Official Nepal CDC Textbooks (Class 1 – Class 10)'}
              </h2>
              <span className="rounded-md bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                {NEPAL_CDC_CLASS_1_TO_10_CATALOG.length}{' '}
                {isNe ? 'सरकारी PDF किताब' : 'Official Nepal CDC PDFs'}
              </span>
              {isBrowserOffline && (
                <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                  <WifiOff className="h-3 w-3" />
                  {isNe ? 'अफलाइन' : 'Offline'}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
              {isNe
                ? 'एकपटक डाउनलोड भएका नेपाली र सबै सरकारी किताब डिस्कमा स्थायी रूपमा सुरक्षित रहन्छन् — अपडेटपछि फेरि डाउनलोड गर्नुपर्दैन।'
                : 'Downloaded Nepali & Nepal CDC textbooks are saved permanently to local disk — never re-downloaded after app updates.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3 text-xs font-semibold text-blue-800 hover:bg-blue-50 dark:border-blue-800 dark:bg-slate-800 dark:text-blue-300"
        >
          <span>
            {expanded
              ? isNe
                ? 'लुकाउनुहोस्'
                : 'Hide'
              : isNe
                ? 'किताब सूची खोल्नुहोस्'
                : 'Show Textbooks'}
          </span>
          {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
      </div>

      {/* Zero-Internet Restore Banner if Disk-Cached Books Found After Update */}
      {expanded && restorableFromDisk.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 dark:border-emerald-800 dark:bg-emerald-950/40">
          <div className="flex items-center gap-2 text-xs text-emerald-900 dark:text-emerald-200">
            <HardDrive className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
            <span className="font-semibold">
              {isNe
                ? `कम्प्युटरको डिस्कमा पहिले नै डाउनलोड भएका ${restorableFromDisk.length} किताबहरू सुरक्षित छन् (इन्टरनेट बिना तुरुन्तै पुनर्स्थापना हुन्छ)।`
                : `${restorableFromDisk.length} previously downloaded books are already saved on local disk (0 MB internet needed).`}
            </span>
          </div>
          <button
            type="button"
            disabled={batchRunning || Boolean(downloadingId)}
            onClick={() =>
              void handleDownloadEntireClass(
                restorableFromDisk,
                isNe ? 'डिस्क क्यास किताबहरू' : 'Disk-Cached Books'
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {isNe ? 'इन्टरनेट बिना सबै Restore गर्नुहोस्' : 'Restore All From Disk (0 MB)'}
          </button>
        </div>
      )}

      {expanded && (
        <div className="mt-4 space-y-4">
          {/* Class 1 to Class 10 Selector Tabs (Parent Mode ONLY — Students strictly see their assigned class!) */}
          {isParentView && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {GRADES.map((g) => {
                const list = getNepalCdcBooksByGrade(g);
                const active = selectedGrade === g;
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setSelectedGrade(g)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-blue-700 text-white shadow-xs'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <span>{toNepaliClassLabel(g)}</span>
                    <span
                      className={`rounded-md px-1.5 py-0.5 font-mono-num text-[10px] ${
                        active
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {list.length}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Action Bar for Selected Class */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-blue-200/80 bg-white/90 px-3.5 py-2.5 dark:border-slate-700 dark:bg-slate-900/80">
            <div className="text-xs text-slate-700 dark:text-slate-200">
              <span className="font-bold text-blue-800 dark:text-blue-300">
                {toNepaliClassLabel(selectedGrade)}
              </span>{' '}
              — {gradeBooks.length} सरकारी किताब उपलब्ध ({installedCountForGrade}/{gradeBooks.length} लोकल सेभ)
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {batchRunning ? (
                <button
                  type="button"
                  onClick={() => {
                    cancelBatchRef.current = true;
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-rose-600 px-3 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  <Square className="h-3.5 w-3.5" />
                  <span>रोक्नुहोस् (Stop)</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={Boolean(downloadingId) || installedCountForGrade === gradeBooks.length}
                    onClick={() =>
                      void handleDownloadEntireClass(gradeBooks, toNepaliClassLabel(selectedGrade))
                    }
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>
                      {installedCountForGrade === gradeBooks.length
                        ? `${toNepaliClassLabel(selectedGrade)} सबै सेभ भइसक्यो`
                        : `${toNepaliClassLabel(selectedGrade)} का सबै किताब डाउनलोड गर्नुहोस्`}
                    </span>
                  </button>

                  {isParentView && (
                    <button
                      type="button"
                      disabled={
                        Boolean(downloadingId) ||
                        totalInstalledAll === NEPAL_CDC_CLASS_1_TO_10_CATALOG.length
                      }
                      onClick={() =>
                        void handleDownloadEntireClass(
                          NEPAL_CDC_CLASS_1_TO_10_CATALOG,
                          'कक्षा १–१० (सबै ४६ किताब)'
                        )
                      }
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                      title="नेपाल CDC कक्षा १ देखि कक्षा १० सम्मका सबै ४६ किताब (कुल ~534 MB) एकैपटक लोकल सेभ गर्नुहोस्"
                    >
                      <CloudDownload className="h-3.5 w-3.5" />
                      <span>
                        {totalInstalledAll === NEPAL_CDC_CLASS_1_TO_10_CATALOG.length
                          ? `सबै ४६ किताब सेभ भइसक्यो (${totalInstalledAll}/${NEPAL_CDC_CLASS_1_TO_10_CATALOG.length})`
                          : `सबै कक्षा १–१० डाउनलोड (${totalInstalledAll}/${NEPAL_CDC_CLASS_1_TO_10_CATALOG.length} · ~534 MB)`}
                      </span>
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Progress / Error + Retry Feedback */}
          {statusLine && (
            <div className="space-y-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-xs font-medium text-sky-900 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-200">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  {(downloadingId || batchRunning) && (
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin text-blue-700" />
                  )}
                  <span className="min-w-0 truncate">{statusLine}</span>
                </div>
                {downloadingId && (
                  <span className="font-mono-num text-[11px] font-bold text-blue-700 dark:text-blue-300">
                    {downloadPct}%
                  </span>
                )}
              </div>
              {downloadingId && (
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-sky-200/80 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all duration-300"
                    style={{ width: `${downloadPct}%` }}
                  />
                </div>
              )}
            </div>
          )}
          {errorLine && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200">
              <div className="flex items-start gap-2 min-w-0 flex-1">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{errorLine}</span>
              </div>
              {lastFailedItem && !downloadingId && (
                <button
                  type="button"
                  onClick={() => void downloadAndInstallSingle(lastFailedItem)}
                  className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-rose-600 px-3 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>पुनः प्रयास (Retry)</span>
                </button>
              )}
            </div>
          )}

          {/* Selected Class Books Grid with Real Subject Covers */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {gradeBooks.map((item) => {
              const installed = findInstalledBook(item.fileName, item.titleNe, item.titleEn, item.id);
              const isCachedOnDisk = !installed && diskCachedIds.has(item.id);
              const isBusy = downloadingId === item.id;
              const coverSrc = resolveCdcCoverImage(item.subjectName, item.titleNe);
              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-2.5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-start gap-3 p-3.5 pb-0">
                    <img
                      src={coverSrc}
                      alt={item.titleNe}
                      className="h-16 w-12 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="truncate rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {isNe ? item.classLabelNe : `Class ${item.gradeNumber}`} · {item.subjectName}
                        </span>
                        {installed ? (
                          <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {isNe ? 'सेभ छ' : 'Saved'}
                          </span>
                        ) : isCachedOnDisk ? (
                          <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-bold text-blue-700 dark:text-blue-400">
                            <HardDrive className="h-3 w-3" />
                            {isNe ? 'डिस्कमा छ' : 'On Disk'}
                          </span>
                        ) : null}
                      </div>
                      <h3 className="mt-1.5 font-display text-sm font-bold text-slate-900 dark:text-white line-clamp-2">
                        {isNe ? item.titleNe : item.titleEn}
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {isNe ? item.titleEn : item.titleNe} · {item.sourceLabel}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 px-3.5 pb-3.5 pt-1">
                    {installed ? (
                      <button
                        type="button"
                        onClick={() => openBookReader(installed.id)}
                        className="flex-1 inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3 text-xs font-semibold text-white hover:bg-emerald-800"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>{isNe ? 'पढ्नुहोस्' : 'Open Book'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={Boolean(downloadingId) || batchRunning}
                        onClick={() => void downloadAndInstallSingle(item)}
                        className={`flex-1 inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-white disabled:opacity-50 ${
                          isCachedOnDisk
                            ? 'bg-emerald-700 hover:bg-emerald-800'
                            : 'bg-blue-700 hover:bg-blue-800'
                        }`}
                      >
                        {isBusy ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            <span>
                              {isNe ? `सेभ हुँदैछ (${downloadPct}%)...` : `Saving (${downloadPct}%)...`}
                            </span>
                          </>
                        ) : isCachedOnDisk ? (
                          <>
                            <HardDrive className="h-3.5 w-3.5" />
                            <span>
                              {isNe ? 'डिस्कबाट खोल्नुहोस् (0 MB)' : 'Restore From Disk (0 MB)'}
                            </span>
                          </>
                        ) : (
                          <>
                            <Download className="h-3.5 w-3.5" />
                            <span>{isNe ? 'डाउनलोड गर्नुहोस् (PDF)' : 'Download Online PDF'}</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Live Extra Official Nepal CDC Book Search */}
          <div className="rounded-xl border border-slate-200 bg-white/80 p-3 dark:border-slate-800 dark:bg-slate-900/70">
            <form onSubmit={(e) => void handleSearchRemote(e)} className="flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1 min-w-0">
                <Globe className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-600" />
                <input
                  type="text"
                  value={remoteQuery}
                  onChange={(e) => setRemoteQuery(e.target.value)}
                  placeholder="अरू सरकारी किताब नेटबाट खोज्नुहोस् (जस्तै: Computer Science 10, Health, Sanskrit)..."
                  className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <button
                type="submit"
                disabled={searchingRemote || !remoteQuery.trim()}
                className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3.5 text-xs font-semibold text-blue-800 hover:bg-blue-100 disabled:opacity-50 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300"
              >
                {searchingRemote ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
                <span>खोज्नुहोस् (Search CDC)</span>
              </button>
            </form>

            {remoteResults.length > 0 && (
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {remoteResults.map((res) => {
                  const installed = findInstalledBook(res.fileName, res.title);
                  const isBusy = downloadingId === res.id;
                  return (
                    <div
                      key={res.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 dark:border-slate-700 dark:bg-slate-800/70"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                          {res.title}
                        </p>
                        <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                          {toNepaliClassLabel(selectedGrade)} · {res.sourceLabel}
                        </p>
                      </div>
                      {installed ? (
                        <button
                          type="button"
                          onClick={() => openBookReader(installed.id)}
                          className="shrink-0 rounded-lg bg-emerald-700 px-2.5 py-1.5 text-[11px] font-semibold text-white"
                        >
                          Open
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={Boolean(downloadingId) || batchRunning}
                          onClick={() =>
                            void downloadAndInstallSingle({
                              id: res.id,
                              gradeNumber: selectedGrade,
                              titleNe: res.title,
                              subjectName: 'Nepal CDC Textbook',
                              pdfUrl: res.pdfUrl,
                              fileName: res.fileName,
                            })
                          }
                          className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-blue-700 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                        >
                          {isBusy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Download className="h-3 w-3" />}
                          <span>Save</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
