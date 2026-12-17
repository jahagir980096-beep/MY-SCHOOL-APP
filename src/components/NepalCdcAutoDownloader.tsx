import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HardDrive,
  Loader2,
  RefreshCw,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import { DEFAULT_GRADE1_CLASSROOM_ID, toNepaliClassLabel } from '../lib/classroomLogic';
import {
  NEPAL_CDC_CLASS_1_TO_10_CATALOG,
  getNepalCdcBooksByGrade,
  type NepalCdcCatalogBook,
} from '../lib/nepalCdcCatalog';
import { processAndIndexBookOffline } from '../lib/pdfProcessor';
import { listCachedPdfIds, matchCatalogBook, savePdfLocally } from '../lib/offlineStorage';
import { APP_IMAGES } from '../lib/subjectIcons';
import { isValidPdfBytes, safeParseJsonResponse } from '../lib/builtInEducationCatalog';
import {
  getBundledCdcTextbook,
  installBundledCdcBookIntoLocalDb,
} from '../lib/cdcBundledTextbooks';
import { CdcStickerBadge } from './CdcStickerSvg';
import { fetchOfficialCdcBookPdf } from '../lib/cdcBookFetcher';
import { dbGetAll, dbPut } from '../lib/localDb';
import type { Book, ClassroomRecord } from '../types';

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

  const [busyId, setBusyId] = useState<string | null>(null);
  const [batchRunning, setBatchRunning] = useState(false);
  const [statusLine, setStatusLine] = useState<string | null>(null);
  const [errorLine, setErrorLine] = useState<string | null>(null);
  const [diskCachedIds, setDiskCachedIds] = useState<Set<string>>(() => new Set());
  const [showPdfTools, setShowPdfTools] = useState(false);

  // Detect any optional local PDFs already saved on disk (Electron/Express)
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
        // Offline or static host — illustrated bundled text+stickers already active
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

  const isFullPdfInstalled = (
    installed: Book | undefined,
    catalogId: string
  ): boolean => {
    if (!installed) return false;
    if (installed.preferredReadingMode !== 'digital_text' && (installed.totalPages || 0) > 10) {
      return true;
    }
    return diskCachedIds.has(catalogId) || diskCachedIds.has(installed.id);
  };

  const installedCountForGrade = useMemo(() => {
    return gradeBooks.filter((item) => {
      const existing = findInstalledBook(item.fileName, item.titleNe, item.titleEn, item.id);
      return isFullPdfInstalled(existing, item.id);
    }).length;
  }, [gradeBooks, books, diskCachedIds]);

  const totalInstalledAll = useMemo(() => {
    return NEPAL_CDC_CLASS_1_TO_10_CATALOG.filter((item) => {
      const existing = findInstalledBook(item.fileName, item.titleNe, item.titleEn, item.id);
      return isFullPdfInstalled(existing, item.id);
    }).length;
  }, [books, diskCachedIds]);

  /**
   * Ensures a grade's ClassroomRecord and Subject exist strictly isolated to `gradeNumber`
   * (never falls back to another grade's classroom!).
   */
  const resolveOrCreateSubjectStrict = async (subjectName: string, gradeNumber: number) => {
    if (!user) throw new Error('User required');
    const allClassrooms = await dbGetAll<ClassroomRecord>('classrooms');
    let matchedClassroom =
      classrooms.find((c) => c.gradeNumber === gradeNumber) ||
      allClassrooms.find((c) => c.gradeNumber === gradeNumber) ||
      (gradeNumber === 1
        ? allClassrooms.find((c) => c.id === DEFAULT_GRADE1_CLASSROOM_ID)
        : undefined);

    if (!matchedClassroom) {
      const now = Date.now();
      const newClassroom: ClassroomRecord = {
        id: gradeNumber === 1 ? DEFAULT_GRADE1_CLASSROOM_ID : `class_grade_${gradeNumber}`,
        ownerId: user.uid,
        name: toNepaliClassLabel(gradeNumber),
        gradeNumber,
        academicYear: '2083 BS (2026-2027)',
        description: `नेपाल पाठ्यक्रम ${toNepaliClassLabel(gradeNumber)} का पाठ्यपुस्तकहरू।`,
        status: 'active',
        allowStudentViewWhenArchived: false,
        startedAt: now,
        isDefaultGrade1: gradeNumber === 1 ? true : undefined,
        createdAt: now,
        updatedAt: now,
      };
      await dbPut('classrooms', newClassroom);
      matchedClassroom = newClassroom;
    }

    const classroomId = matchedClassroom.id;
    const targetLower = subjectName.trim().toLowerCase();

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
      (s) => isSameSubject(s.name, targetLower) && s.classroomId === classroomId
    );
    if (existing) {
      return { subjectId: existing.id, subjectName: existing.name, classroomId };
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
      classroomId,
    });
    return { subjectId: created.id, subjectName: created.name, classroomId };
  };

  /**
   * Downloads, saves & indexes the COMPLETE 200-300 page Official Nepal CDC PDF textbook.
   * Falls back cleanly to 0-MB Illustrated Text + Stickers ONLY if offline / unreachable.
   */
  const installFullCdcPdfForItem = async (
    item: NepalCdcCatalogBook,
    existingBooksSnapshot: Book[],
    progressPrefix = ''
  ): Promise<{ book: Book; usedFallbackSummary: boolean }> => {
    if (!user) throw new Error('User required');
    const existing = findInstalledBook(item.fileName, item.titleNe, item.titleEn, item.id);
    const { subjectId, subjectName, classroomId } = await resolveOrCreateSubjectStrict(
      item.subjectName,
      item.gradeNumber
    );

    try {
      setStatusLine(
        isNe
          ? `${progressPrefix}पूरा PDF किताब डाउनलोड हुँदैछ: ${item.titleNe}...`
          : `${progressPrefix}Downloading full official PDF: ${item.titleEn}...`
      );
      const fetched = await fetchOfficialCdcBookPdf({
        bookId: item.id,
        pdfUrl: item.pdfUrl,
        fileName: item.fileName,
      });

      const file = new File([fetched.buffer], item.fileName, { type: 'application/pdf' });
      const targetBookId = existing?.id || item.id;
      const indexed = await processAndIndexBookOffline({
        file,
        title: item.titleNe,
        subjectId,
        subjectName,
        classLevel: toNepaliClassLabel(item.gradeNumber),
        academicYear: '2083 BS (2026-2027)',
        author: item.publisher || 'Curriculum Development Centre (CDC), Nepal',
        coverColor: '#1D4ED8',
        ownerId: user.uid,
        classroomId,
        enableLocalOcr: false,
        existingBookId: targetBookId,
        onProgress: (p) => {
          setStatusLine(
            `${progressPrefix}${item.titleNe} — ${p.message} (${p.percent}%)`
          );
        },
      });

      const updatedBook: Book = {
        ...indexed.book,
        approvedByParent: true,
        preferredReadingMode: 'original_pdf',
        fileName: item.fileName,
        updatedAt: Date.now(),
      };
      await dbPut('books', updatedBook);
      await savePdfLocally(item.id, fetched.buffer.slice(0), {
        fileName: item.fileName,
        title: item.titleNe,
      }).catch(() => {});
      if (targetBookId !== item.id) {
        await savePdfLocally(targetBookId, fetched.buffer.slice(0), {
          fileName: item.fileName,
          title: item.titleNe,
        }).catch(() => {});
      }
      setDiskCachedIds((prev) => {
        const next = new Set(prev);
        next.add(item.id);
        next.add(targetBookId);
        return next;
      });
      return { book: updatedBook, usedFallbackSummary: false };
    } catch {
      // Offline / unreachable fallback: keep 0-MB illustrated summary readable
      const res = await installBundledCdcBookIntoLocalDb({
        item,
        ownerId: user.uid,
        subjectId,
        subjectName,
        classroomId,
        existingBooks: existingBooksSnapshot,
      });
      return { book: res.book, usedFallbackSummary: true };
    }
  };

  const handleInstallAndOpenTextBook = async (
    item: NepalCdcCatalogBook,
    openAfterInstall: boolean
  ) => {
    if (!user) return;
    const existing = findInstalledBook(item.fileName, item.titleNe, item.titleEn, item.id);
    if (existing && isFullPdfInstalled(existing, item.id) && openAfterInstall) {
      openBookReader(existing.id, 1);
      return;
    }

    setBusyId(item.id);
    setErrorLine(null);

    try {
      const result = await installFullCdcPdfForItem(item, books);
      await refreshAllData();
      if (onBooksInstalled) await onBooksInstalled();

      if (result.usedFallbackSummary) {
        setStatusLine(
          isNe
            ? `अफलाइन मोड: ${item.titleNe} को सारांश पाठ खोलियो (इन्टरनेट भएपछि पूरा PDF डाउनलोड हुन्छ)।`
            : `Offline mode: opened summary lessons for ${item.titleEn} (connect to download full PDF).`
        );
        showToast(
          isNe
            ? `अफलाइन सारांश तयार भयो: ${item.titleNe}`
            : `Opened offline summary: ${item.titleEn}`
        );
      } else {
        setStatusLine(
          isNe
            ? `तयार भयो: ${item.titleNe} (${result.book.totalPages} पूरा पृष्ठ अफलाइन सेभ भयो!)`
            : `Saved full textbook: ${item.titleEn} (${result.book.totalPages} pages ready offline!)`
        );
        showToast(
          isNe
            ? `पूरा किताब सेभ भयो: ${item.titleNe} (${result.book.totalPages} पेज)`
            : `Saved ${item.titleEn} (${result.book.totalPages} pages)`
        );
      }

      if (openAfterInstall) {
        openBookReader(result.book.id, 1);
      }
    } catch (err) {
      setErrorLine(
        `${item.titleNe}: ${err instanceof Error ? err.message : 'Unable to load textbook'}`
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveEntireGroupOffline = async (
    items: NepalCdcCatalogBook[],
    label: string
  ) => {
    if (batchRunning || busyId || !user) return;
    const pending = items.filter((it) => {
      const existing = findInstalledBook(it.fileName, it.titleNe, it.titleEn, it.id);
      return !isFullPdfInstalled(existing, it.id);
    });
    if (pending.length === 0) {
      showToast(
        isNe
          ? `${label} का सबै पूरा PDF किताब पहिल्यै अफलाइन सेभ भइसकेका छन्।`
          : `All full PDF textbooks for ${label} are already saved offline.`
      );
      return;
    }

    setBatchRunning(true);
    setErrorLine(null);
    let savedPdfCount = 0;
    let fallbackCount = 0;

    try {
      const currentBooks = await dbGetAll<Book>('books');
      for (let i = 0; i < pending.length; i++) {
        const item = pending[i];
        const res = await installFullCdcPdfForItem(
          item,
          currentBooks,
          `(${i + 1}/${pending.length}) `
        );
        const idx = currentBooks.findIndex((b) => b.id === res.book.id);
        if (idx >= 0) currentBooks[idx] = res.book;
        else currentBooks.push(res.book);
        if (res.usedFallbackSummary) fallbackCount += 1;
        else savedPdfCount += 1;
      }

      await refreshAllData();
      if (onBooksInstalled) await onBooksInstalled();

      setStatusLine(
        isNe
          ? `सफलता! ${savedPdfCount} पूरा PDF किताब${fallbackCount > 0 ? ` र ${fallbackCount} अफलाइन सारांश` : ''} सेभ भयो!`
          : `Saved ${savedPdfCount} full multi-page PDF(s)${fallbackCount > 0 ? ` (+${fallbackCount} offline summaries)` : ''} offline!`
      );
      showToast(
        isNe
          ? `${savedPdfCount + fallbackCount} किताब अफलाइन सेभ भयो!`
          : `${savedPdfCount + fallbackCount} books saved offline!`
      );
    } catch (err) {
      setErrorLine(err instanceof Error ? err.message : 'Batch save failed');
    } finally {
      setBatchRunning(false);
    }
  };

  /**
   * Optional: Restore a locally cached PDF on Electron/Express disk or manual file import
   * without EVER failing on static hosts.
   */
  const handleOptionalRestoreDiskPdf = async (item: NepalCdcCatalogBook) => {
    if (!user || busyId) return;
    setBusyId(item.id);
    setErrorLine(null);
    setStatusLine(`डिस्क PDF लोड हुँदैछ: ${item.titleNe}...`);
    try {
      const fetched = await fetchOfficialCdcBookPdf({
        bookId: item.id,
        pdfUrl: item.pdfUrl,
        fileName: item.fileName,
      });
      const file = new File([fetched.buffer], item.fileName, { type: 'application/pdf' });
      const { subjectId, subjectName, classroomId } = await resolveOrCreateSubjectStrict(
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
      });
      await savePdfLocally(item.id, fetched.buffer.slice(0), {
        fileName: item.fileName,
        title: item.titleNe,
      }).catch(() => {});
      await refreshAllData();
      if (onBooksInstalled) await onBooksInstalled();
      setStatusLine(`PDF डिस्कबाट सेभ भयो: ${item.titleNe}`);
    } catch (err) {
      setErrorLine(err instanceof Error ? err.message : 'PDF restore failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleImportManualPdf = async (
    item: NepalCdcCatalogBook,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !user) return;
    setBusyId(item.id);
    setErrorLine(null);
    try {
      const buf = await file.arrayBuffer();
      if (!isValidPdfBytes(buf)) {
        throw new Error('चुनिएको फाइल मान्य PDF होइन (%PDF)।');
      }
      const { subjectId, subjectName, classroomId } = await resolveOrCreateSubjectStrict(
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
      });
      await savePdfLocally(item.id, buf.slice(0), {
        fileName: item.fileName,
        title: item.titleNe,
      }).catch(() => {});
      await refreshAllData();
      if (onBooksInstalled) await onBooksInstalled();
      showToast(`PDF सेभ भयो: ${item.titleNe}`);
    } catch (err) {
      setErrorLine(err instanceof Error ? err.message : 'PDF import failed');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/80 via-sky-50/40 to-white p-3.5 sm:p-5 dark:border-emerald-900/50 dark:from-emerald-950/30 dark:via-slate-900 dark:to-slate-900">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3 min-w-0">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-xs">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              {isNe
                ? 'नेपाल सरकारी पाठ्यपुस्तक (कक्षा १ – कक्षा १० · पूरा PDF किताब)'
                : 'Official Nepal CDC Textbooks (Class 1 – Class 10 · Full Multi-Page PDF)'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
              {isNe
                ? `${NEPAL_CDC_CLASS_1_TO_10_CATALOG.length} आधिकारिक किताब (सबै २००–३०० पेज सहित) · एकपटक डाउनलोडपछि १००% अफलाइन चल्छ।`
                : `${NEPAL_CDC_CLASS_1_TO_10_CATALOG.length} official textbooks with ALL real pages (150–300 pages) saved offline once downloaded.`}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-white px-3 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-slate-800 dark:text-emerald-300 whitespace-nowrap"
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
                        ? 'bg-emerald-700 text-white shadow-xs'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-emerald-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <span>{toNepaliClassLabel(g)}</span>
                    <span className="font-mono-num text-[11px] opacity-80">({list.length})</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Action Bar for Selected Class */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-emerald-200/80 bg-white/95 px-3.5 py-2.5 dark:border-slate-700 dark:bg-slate-900/80">
            <div className="text-xs text-slate-700 dark:text-slate-200">
              <span className="font-bold text-emerald-800 dark:text-emerald-300">
                {toNepaliClassLabel(selectedGrade)}
              </span>{' '}
              · {gradeBooks.length} {isNe ? 'किताब उपलब्ध' : 'Books Ready'} ({installedCountForGrade}/
              {gradeBooks.length} {isNe ? 'लाइब्रेरीमा सेभ' : 'Saved'})
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={
                  batchRunning || Boolean(busyId) || installedCountForGrade === gradeBooks.length
                }
                onClick={() =>
                  void handleSaveEntireGroupOffline(gradeBooks, toNepaliClassLabel(selectedGrade))
                }
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 whitespace-nowrap"
              >
                {batchRunning ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <BookOpen className="h-3.5 w-3.5" />
                )}
                <span>
                  {installedCountForGrade === gradeBooks.length
                    ? `${toNepaliClassLabel(selectedGrade)} सबै पूरा PDF सेभ भइसक्यो`
                    : `${toNepaliClassLabel(selectedGrade)} सबै पूरा PDF सेभ`}
                </span>
              </button>

              {isParentView && (
                <button
                  type="button"
                  disabled={
                    batchRunning ||
                    Boolean(busyId) ||
                    totalInstalledAll === NEPAL_CDC_CLASS_1_TO_10_CATALOG.length
                  }
                  onClick={() =>
                    void handleSaveEntireGroupOffline(
                      NEPAL_CDC_CLASS_1_TO_10_CATALOG,
                      'कक्षा १–१० (सबै ४६ किताब)'
                    )
                  }
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>
                    {totalInstalledAll === NEPAL_CDC_CLASS_1_TO_10_CATALOG.length
                      ? `सबै ४६ पूरा PDF सेभ (${totalInstalledAll}/46)`
                      : `सबै कक्षा १–१० PDF सेभ (${totalInstalledAll}/46)`}
                  </span>
                </button>
              )}

              {isParentView && (
                <button
                  type="button"
                  onClick={() => setShowPdfTools((v) => !v)}
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 whitespace-nowrap"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>{isNe ? 'वैकल्पिक PDF' : 'Optional PDF'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Progress / Error Feedback */}
          {statusLine && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
              {(busyId || batchRunning) && (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-emerald-700" />
              )}
              <span className="min-w-0 truncate">{statusLine}</span>
            </div>
          )}

          {errorLine && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{errorLine}</span>
            </div>
          )}

          {/* Selected Class Books Grid — Instant Offline Text + Stickers */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {gradeBooks.map((item) => {
              const installed = findInstalledBook(
                item.fileName,
                item.titleNe,
                item.titleEn,
                item.id
              );
              const bundled = getBundledCdcTextbook(item.id);
              const isDiskPdfCached = !installed && diskCachedIds.has(item.id);
              const isBusy = busyId === item.id;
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
                        <span className="truncate text-[11px] font-bold text-slate-600 dark:text-slate-300">
                          {isNe ? item.classLabelNe : `Class ${item.gradeNumber}`} · {item.subjectName}
                        </span>
                        {isFullPdfInstalled(installed, item.id) ? (
                          <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {installed && installed.totalPages > 10
                              ? `${installed.totalPages} पेज`
                              : isNe ? 'सेभ छ' : 'PDF Ready'}
                          </span>
                        ) : installed ? (
                          <span className="shrink-0 text-[10px] font-bold text-amber-700 dark:text-amber-400">
                            {isNe ? 'सारांश मात्र (PDF डाउनलोड)' : 'Summary only · Get Full PDF'}
                          </span>
                        ) : (
                          <span className="shrink-0 text-[10px] font-bold text-blue-700 dark:text-blue-400">
                            {isNe ? 'पूरा PDF' : 'Full PDF'}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1 font-display text-sm font-bold text-slate-900 dark:text-white line-clamp-2">
                        {isNe ? item.titleNe : item.titleEn}
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {isNe ? item.titleEn : item.titleNe}
                      </p>
                    </div>
                  </div>

                  {bundled && (
                    <div className="px-3.5">
                      <CdcStickerBadge
                        stickerId={bundled.primarySticker}
                        label={bundled.chapters[0]?.stickers[0]?.label || item.subjectName}
                        sublabel={
                          isFullPdfInstalled(installed, item.id) && installed?.totalPages
                            ? `${installed.totalPages} ${isNe ? 'पूर्ण पृष्ठहरू' : 'full pages offline'}`
                            : isNe
                              ? `पूरा किताब डाउनलोड + ${bundled.chapters.length} पाठ सारांश`
                              : `Full PDF + ${bundled.chapters.length} summary lessons`
                        }
                        size="sm"
                      />
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 px-3.5 pb-3.5 pt-0.5">
                    <button
                      type="button"
                      disabled={isBusy || batchRunning}
                      onClick={() => void handleInstallAndOpenTextBook(item, true)}
                      className="flex-1 inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 whitespace-nowrap"
                    >
                      {isBusy ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          <span>{isNe ? 'डाउनलोड/खोल्दैछ...' : 'Downloading/Opening...'}</span>
                        </>
                      ) : (
                        <>
                          <BookOpen className="h-3.5 w-3.5" />
                          <span>
                            {isFullPdfInstalled(installed, item.id)
                              ? isNe ? 'पूरा किताब पढ्नुहोस्' : 'Read Full Book'
                              : isNe ? 'पूरा PDF डाउनलोड र पढ्नुहोस्' : 'Download & Read Full PDF'}
                          </span>
                        </>
                      )}
                    </button>

                    {showPdfTools && isDiskPdfCached && (
                      <button
                        type="button"
                        disabled={Boolean(busyId) || batchRunning}
                        onClick={() => void handleOptionalRestoreDiskPdf(item)}
                        className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        title="Restore local PDF from disk cache"
                      >
                        <HardDrive className="h-3.5 w-3.5" />
                        <RefreshCw className="h-3 w-3" />
                      </button>
                    )}

                    {showPdfTools && (
                      <label
                        className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        title="Attach PDF file from your computer (Optional)"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        <span>PDF</span>
                        <input
                          type="file"
                          accept=".pdf,application/pdf"
                          className="hidden"
                          onChange={(e) => void handleImportManualPdf(item, e)}
                        />
                      </label>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
