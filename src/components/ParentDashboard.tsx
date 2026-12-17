import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  BookMarked,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  Eye,
  EyeOff,
  FileQuestion,
  FileUp,
  FolderOpen,
  GraduationCap,
  HardDrive,
  Info,
  Layers,
  Lightbulb,
  Lock,
  MessageSquareText,
  Monitor,
  PenTool,
  Phone,
  RefreshCw,
  Save,
  Settings2,
  ShieldCheck,
  Star,
  TrendingUp,
  Trophy,
  Upload,
  UserCheck,
  UserCog,
  WifiOff,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getTodayDateKey, useSchool } from '../context/SchoolContext';
import { buildOfflineBackupBlob } from '../lib/localDb';
import {
  NEPALI_CLASS_NUMBERS,
  normalizeClassLabelForUi,
  toNepaliClassLabel,
} from '../lib/classroomLogic';
import { APP_INFO } from '../lib/appInfo';
import {
  computeComputerSummary,
  loadComputerProgress,
  subscribeComputerProgress,
  type ComputerProgressState,
} from '../lib/computerProgressStore';
import { BrandLogo } from './BrandLogo';
import {
  getCdcChaptersForSubject,
  NEPAL_CDC_GRADE1_CHAPTERS,
  NEPAL_CDC_SUBJECTS,
} from '../lib/nepalCdcGrade1Data';
import { getNepalDateSnapshot, toNepaliDigits } from '../lib/nepalDateUtils';
import { SECURITY_RECOVERY_QUESTIONS, validateStrongPassword } from '../lib/securityEngine';
import { formatMinutes } from '../lib/subjectIcons';
import { useUnsavedCancelGuard } from '../hooks/useUnsavedCancelGuard';
import { CancelConfirmDialog } from './CancelConfirmDialog';
import { ParentClassroomStudio } from './ParentClassroomStudio';
import { PdfReportsPanel } from './PdfReportsPanel';
import { SmartBookStudioPanel } from './SmartBookStudioPanel';
import { ParentBookManagerView } from './ParentBookManagerView';
import { ParentChildrenManager } from './ParentChildrenManager';
import type {
  DailyLearningPlan,
  NepalSchoolSettings,
  OfflineBackupPayload,
  StudentProfile,
} from '../types';

type ParentSectionId =
  | 'my-child'
  | 'classrooms'
  | 'subjects'
  | 'books'
  | 'parent-book-manager'
  | 'pdf-conversion'
  | 'chapters'
  | 'qa-approval'
  | 'homework-control'
  | 'quiz-control'
  | 'progress'
  | 'completed-classes'
  | 'archived-books'
  | 'security'
  | 'backup'
  | 'settings';

export const ParentDashboard: React.FC = () => {
  const {
    account,
    classrooms,
    activeClassroom,
    subjects,
    books,
    chaptersByBook,
    chapterStudyPacks,
    processingQueue,
    activeStudent,
    readingProgress,
    studySessions,
    aiConversations,
    examAttempts,
    assignments,
    cdcState,
    openCdcSubject,
    getClassroomProgressSummary,
    updateDailyPlan,
    updateNepalSettings,
    enterStudentView,
    setActiveView,
    saveStudentProfile,
    updateParentPassword,
    updateSecuritySettings,
    securityAuditLogs,
    exportBackup,
    restoreBackup,
    showToast,
    preferredLanguage,
    firebaseUser,
  } = useSchool();
  const isNe = preferredLanguage === 'ne';

  const [activeSection, setActiveSection] = useState<ParentSectionId>('my-child');
  const [computerProgress, setComputerProgress] = useState<ComputerProgressState>(() =>
    loadComputerProgress()
  );
  useEffect(() => subscribeComputerProgress(setComputerProgress), []);
  const computerSummary = useMemo(
    () => computeComputerSummary(computerProgress),
    [computerProgress]
  );
  const [pdfPreset, setPdfPreset] = useState<{
    classroomId?: string;
    subjectId?: string;
    replaceBookId?: string;
  }>({});
  const [chapterPresetBookId, setChapterPresetBookId] = useState<string | undefined>(undefined);

  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [openCreateChildTrigger, setOpenCreateChildTrigger] = useState(false);
  const [securityModalOpen, setSecurityModalOpen] = useState(false);
  const [securityInitialTab, setSecurityInitialTab] = useState<'password' | 'autolock'>('password');
  const [backupBusy, setBackupBusy] = useState(false);
  const [pendingRestorePayload, setPendingRestorePayload] = useState<OfflineBackupPayload | null>(null);
  const [reportRange, setReportRange] = useState<'weekly' | 'monthly'>('weekly');
  const [planDraft, setPlanDraft] = useState<DailyLearningPlan>(cdcState.dailyPlan);
  const [nepalDraft, setNepalDraft] = useState<NepalSchoolSettings>(cdcState.nepalSettings);
  const restoreInputRef = useRef<HTMLInputElement | null>(null);

  const pendingApprovalsCount = useMemo(
    () => chapterStudyPacks.filter((p) => p.approvalStatus === 'pending_approval').length,
    [chapterStudyPacks]
  );
  const pendingQueueCount = useMemo(
    () => processingQueue.filter((j) => j.status === 'pending_offline' || j.status === 'processing').length,
    [processingQueue]
  );
  const archivedBooksCount = useMemo(
    () => books.filter((b) => b.status === 'archived').length,
    [books]
  );
  const completedClassesCount = useMemo(
    () => classrooms.filter((c) => c.status === 'completed' || c.status === 'archived').length,
    [classrooms]
  );

  const classwiseProgressList = useMemo(
    () =>
      classrooms
        .map((cls) => ({
          classroom: cls,
          summary: getClassroomProgressSummary(cls.id),
        }))
        .filter((row): row is { classroom: typeof row.classroom; summary: NonNullable<typeof row.summary> } => row.summary !== null),
    [classrooms, getClassroomProgressSummary]
  );

  useEffect(() => {
    setPlanDraft(cdcState.dailyPlan);
  }, [cdcState.dailyPlan]);

  useEffect(() => {
    setNepalDraft(cdcState.nepalSettings);
  }, [cdcState.nepalSettings]);

  const nepalDate = useMemo(() => getNepalDateSnapshot(), []);
  const todayKey = getTodayDateKey();
  const todaySlots = cdcState.todayCompletedMinutes[todayKey] || {};

  const todayStudyMinutes = useMemo(() => {
    const fromSlots =
      (todaySlots.nepali || 0) +
      (todaySlots.english || 0) +
      (todaySlots.math || 0) +
      (todaySlots.serofero || 0) +
      (todaySlots.revision || 0);
    const fromSessions = studySessions
      .filter((s) => s.dateKey === todayKey)
      .reduce((sum, s) => sum + (s.durationMinutes || 0), 0);
    return Math.max(fromSlots, fromSessions);
  }, [todaySlots, studySessions, todayKey]);

  const totalStudyMinutes = useMemo(
    () => studySessions.reduce((s, item) => s + (item.durationMinutes || 0), 0),
    [studySessions]
  );

  const submittedExams = useMemo(
    () => examAttempts.filter((a) => a.status === 'submitted'),
    [examAttempts]
  );

  const getAssessmentPct = (a: { score: number; total: number }) =>
    a.total > 0 ? Math.round((a.score / a.total) * 100) : 0;

  const avgTestScore = useMemo(() => {
    const allScores = [
      ...submittedExams.map((e) => e.percentage),
      ...cdcState.assessments.map((a) => getAssessmentPct(a)),
    ];
    if (allScores.length === 0) return 0;
    return Math.round(allScores.reduce((sum, p) => sum + p, 0) / allScores.length);
  }, [submittedExams, cdcState.assessments]);

  const pendingHomework = useMemo(
    () => assignments.filter((a) => a.status === 'assigned'),
    [assignments]
  );

  const homeworkRate = useMemo(() => {
    if (assignments.length === 0) return 100;
    const done = assignments.filter((a) => a.status !== 'assigned').length;
    return Math.round((done / assignments.length) * 100);
  }, [assignments]);

  // Weekly (7 days) vs Monthly (4 weeks) Chart Data
  const chartActivity = useMemo(() => {
    if (reportRange === 'weekly') {
      const out: Array<{ label: string; minutes: number }> = [];
      for (let i = 6; i >= 0; i--) {
        const dt = new Date(Date.now() - i * 86400_000);
        const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
        const minutes = studySessions
          .filter((s) => s.dateKey === key)
          .reduce((sum, s) => sum + (s.durationMinutes || 0), 0);
        out.push({
          label: dt.toLocaleDateString(undefined, { weekday: 'short' }),
          minutes,
        });
      }
      return out;
    }

    // Monthly: 4 rolling 7-day buckets (Week 1 .. Week 4)
    const weeks: Array<{ label: string; minutes: number }> = [];
    for (let w = 3; w >= 0; w--) {
      const endMs = Date.now() - w * 7 * 86400_000;
      const startMs = endMs - 6 * 86400_000;
      const startDate = new Date(startMs);
      const endDate = new Date(endMs);
      const startKey = `${startDate.getFullYear()}-${String(startDate.getMonth() + 1).padStart(2, '0')}-${String(startDate.getDate()).padStart(2, '0')}`;
      const endKey = `${endDate.getFullYear()}-${String(endDate.getMonth() + 1).padStart(2, '0')}-${String(endDate.getDate()).padStart(2, '0')}`;
      const minutes = studySessions
        .filter((s) => s.dateKey >= startKey && s.dateKey <= endKey)
        .reduce((sum, s) => sum + (s.durationMinutes || 0), 0);
      weeks.push({
        label: `हप्ता ${toNepaliDigits(4 - w)}`,
        minutes,
      });
    }
    return weeks;
  }, [studySessions, reportRange]);

  // 4-Subject Official Nepal CDC Progress Report
  const cdcSubjectProgress = useMemo(() => {
    return NEPAL_CDC_SUBJECTS.map((sub) => {
      const chapters = getCdcChaptersForSubject(sub.id);
      const completed = chapters.filter((ch) => cdcState.completedChapterIds.includes(ch.id));
      const assessments = cdcState.assessments.filter((a) => a.subjectId === sub.id);
      const avgScore =
        assessments.length > 0
          ? Math.round(
              assessments.reduce((sum, a) => sum + getAssessmentPct(a), 0) / assessments.length
            )
          : null;
      const writingCount = cdcState.writingRecords.filter((w) => w.subjectId === sub.id).length;
      const todayMin = todaySlots[sub.id] || 0;
      const goalMin =
        sub.id === 'nepali'
          ? cdcState.dailyPlan.nepaliMinutes
          : sub.id === 'english'
            ? cdcState.dailyPlan.englishMinutes
            : sub.id === 'math'
              ? cdcState.dailyPlan.mathMinutes
              : cdcState.dailyPlan.seroferoMinutes;
      const needsAttention =
        (avgScore !== null && avgScore < 65) || completed.length === 0;

      return {
        meta: sub,
        totalChapters: chapters.length,
        completedCount: completed.length,
        pct: chapters.length > 0 ? Math.round((completed.length / chapters.length) * 100) : 0,
        avgScore,
        assessmentCount: assessments.length,
        writingCount,
        todayMin,
        goalMin,
        needsAttention,
        nextChapter: chapters.find((ch) => !cdcState.completedChapterIds.includes(ch.id)) || chapters[0],
      };
    });
  }, [cdcState, todaySlots]);

  // Weak topics across CDC quizzes & pending subjects
  const weakTopics = useMemo(() => {
    const lowAssessments = cdcState.assessments
      .filter((a) => getAssessmentPct(a) < 70)
      .slice(0, 4)
      .map((a) => ({
        title: a.chapterTitle,
        reason: `परीक्षण अङ्क: ${getAssessmentPct(a)}% (${a.score}/${a.total})`,
        subjectId: a.subjectId,
      }));
    const untouchedSubjects = cdcSubjectProgress
      .filter((s) => s.completedCount === 0)
      .map((s) => ({
        title: `${s.meta.nameNe} — ${s.nextChapter.titleNe}`,
        reason: 'अहिलेसम्म पाठ सुरु भएको छैन',
        subjectId: s.meta.id,
      }));
    return [...lowAssessments, ...untouchedSubjects].slice(0, 5);
  }, [cdcState.assessments, cdcSubjectProgress]);

  // Automatic Parent Recommendations in Simple Nepali
  const nepaliRecommendations = useMemo(() => {
    const recs: string[] = [];
    if (todayStudyMinutes < 15) {
      recs.push(
        `आज बालबालिकाले जम्मा ${toNepaliDigits(todayStudyMinutes)} मिनेट मात्र पढेका छन्। बेलुका रमाइलोसँग कम्तीमा १५ मिनेट 'आजको पढाइ' बाट सुरु गराउनुहोस्।`
      );
    } else {
      recs.push(
        `धेरै राम्रो! आज ${toNepaliDigits(todayStudyMinutes)} मिनेट पढाइ भइसकेको छ। बालबालिकालाई हौसला दिनुहोस्।`
      );
    }
    if (cdcState.writingRecords.length < 3) {
      recs.push(
        `अक्षर लेखाइ अभ्यास (Writing Canvas) बढाउनुहोस्—नेपाली वर्णमाला (अ, आ, ऊ, क) र English (A–Z) को थोप्लामा औँलाले कोर्ने अभ्यास दैनिक ५ मिनेट गराउनुहोस्।`
      );
    }
    if (weakTopics.length > 0) {
      recs.push(
        `पुनरावलोकन सुझाव: "${weakTopics[0].title}" मा अलि बढी ध्यान दिनुपर्छ। डिजिटल शिक्षकसँग सरल नेपालीमा यो पाठ दोहोर्‍याएर सुन्न लगाउनुहोस्।`
      );
    }
    if (pendingHomework.length > 0) {
      recs.push(
        `अहिले ${toNepaliDigits(pendingHomework.length)} वटा गृहकार्य बाँकी छन्। खेलकुदपछि सँगै बसेर पूरा गराउनुहोस्।`
      );
    }
    if (recs.length < 3) {
      recs.push(
        `दैनिक ६० मिनेटको सन्तुलित समय-तालिका (नेपाली १५ मि., English १५ मि., गणित १५ मि., हाम्रो सेरोफेरो १० मि., पुनरावलोकन ५ मि.) नै कक्षा १ को लागि उत्तम हुन्छ।`
      );
    }
    return recs;
  }, [todayStudyMinutes, cdcState.writingRecords.length, weakTopics, pendingHomework.length]);

  const subjectAnalytics = useMemo(() => {
    return subjects.map((sub) => {
      const subBooks = books.filter((b) => b.subjectId === sub.id);
      const subChapters = subBooks.reduce((sum, b) => sum + (chaptersByBook[b.id]?.length || 0), 0);
      const doneChapters = readingProgress
        .filter((p) => p.subjectId === sub.id)
        .reduce((sum, p) => sum + (p.completedChapterIds?.length || 0), 0);
      const subExams = submittedExams.filter((e) => e.subjectId === sub.id);
      const avgScore =
        subExams.length > 0
          ? Math.round(subExams.reduce((s, e) => s + e.percentage, 0) / subExams.length)
          : null;
      const mins = studySessions
        .filter((s) => s.subjectId === sub.id)
        .reduce((sum, s) => sum + (s.durationMinutes || 0), 0);
      const needsAttention =
        (avgScore !== null && avgScore < 65) || (subBooks.length > 0 && mins === 0);

      return {
        subject: sub,
        bookCount: subBooks.length,
        subChapters,
        doneChapters,
        avgScore,
        examCount: subExams.length,
        mins,
        needsAttention,
      };
    });
  }, [subjects, books, chaptersByBook, readingProgress, submittedExams, studySessions]);

  const handleSaveDailyPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateDailyPlan(planDraft);
  };

  const handleSaveNepalSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateNepalSettings(nepalDraft);
  };

  const handleExportBackup = async (includePdfs = true) => {
    setBackupBusy(true);
    try {
      let exported: Awaited<ReturnType<typeof buildOfflineBackupBlob>>;
      let usedCompactFallback = false;
      try {
        exported = await buildOfflineBackupBlob(includePdfs);
      } catch {
        exported = await buildOfflineBackupBlob(false);
        usedCompactFallback = true;
      }
      const url = URL.createObjectURL(exported.blob);
      const a = document.createElement('a');
      a.href = url;
      const suffix = !includePdfs || usedCompactFallback ? 'quick-data' : 'full';
      a.download = `my-smart-school-nepal-backup-${suffix}-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      if (usedCompactFallback) {
        showToast(
          `ब्याकअप डाउनलोड भयो (${exported.booksCount} किताब डाटा)। ठूला PDF फाइलहरू लोकल डिस्कमा सुरक्षित छन्।`
        );
      } else if (!includePdfs) {
        showToast(
          `Quick Data Backup डाउनलोड भयो (${exported.booksCount} किताब, नोट्स र प्रगति सुरक्षित)!`
        );
      } else {
        showToast(
          `Full Backup डाउनलोड भयो (${exported.booksCount} किताब र ${exported.pdfsIncluded} PDF फाइल)!`
        );
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Backup export failed.');
    } finally {
      setBackupBusy(false);
    }
  };

  const handleRestoreBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as OfflineBackupPayload;
      if (!parsed || !Array.isArray(parsed.books)) {
        throw new Error('Invalid MY SMART SCHOOL backup file.');
      }
      // Require explicit double-confirmation before restoring backup data
      setPendingRestorePayload(parsed);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Invalid backup file.');
    } finally {
      if (restoreInputRef.current) restoreInputRef.current.value = '';
    }
  };

  const handleConfirmRestoreBackup = async () => {
    if (!pendingRestorePayload) return;
    setBackupBusy(true);
    try {
      const res = await restoreBackup(pendingRestorePayload);
      setPendingRestorePayload(null);
      showToast(`Backup restored! ${res.booksRestored} books & ${res.pdfsRestored} PDFs recovered.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Backup restore failed.');
    } finally {
      setBackupBusy(false);
    }
  };

  const navSections: Array<{
    id: ParentSectionId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'my-child', label: isNe ? 'मेरो बच्चा' : 'My Child', icon: UserCheck },
    { id: 'classrooms', label: isNe ? 'मेरो कक्षाहरू' : 'My Classrooms', icon: GraduationCap, badge: classrooms.length },
    { id: 'subjects', label: isNe ? 'विषय व्यवस्थापन' : 'Subjects Management', icon: FolderOpen },
    { id: 'books', label: isNe ? 'किताब पुस्तकालय' : 'Books Library', icon: BookMarked },
    { id: 'parent-book-manager', label: isNe ? 'अभिभावक किताब व्यवस्थापन' : 'Parent Book Management', icon: Layers },
    { id: 'pdf-conversion', label: isNe ? 'PDF अपलोड र रूपान्तरण' : 'PDF Upload & Conversion', icon: FileUp, badge: pendingQueueCount || undefined },
    { id: 'chapters', label: isNe ? 'अध्याय व्यवस्थापन' : 'Chapters Management', icon: Layers },
    { id: 'qa-approval', label: isNe ? 'प्रश्न र उत्तर' : 'Questions & Answers', icon: FileQuestion, badge: pendingApprovalsCount || undefined },
    { id: 'homework-control', label: isNe ? 'गृहकार्य व्यवस्थापन' : 'Homework Management', icon: ClipboardCheck, badge: pendingHomework.length || undefined },
    { id: 'quiz-control', label: isNe ? 'क्विज र परीक्षा' : 'Quiz & Tests', icon: Trophy },
    { id: 'progress', label: isNe ? 'बच्चाको प्रगति' : "My Child's Progress", icon: TrendingUp },
    { id: 'completed-classes', label: isNe ? 'पूरा भएका कक्षा' : 'Completed Classes', icon: CheckCircle2, badge: completedClassesCount || undefined },
    { id: 'archived-books', label: isNe ? 'अभिलेख किताब' : 'Archived Books', icon: Archive, badge: archivedBooksCount || undefined },
    { id: 'security', label: isNe ? 'अभिभावक सुरक्षा' : 'Parent Security', icon: ShieldCheck },
    { id: 'backup', label: isNe ? 'ब्याकअप र रिस्टोर' : 'Backup & Restore', icon: HardDrive },
    { id: 'settings', label: isNe ? 'एप सेटिङ' : 'App Settings', icon: Settings2 },
  ];

  return (
    <div className="space-y-5">
      {/* Header — Stitch Liquid Glass Parent Control Banner */}
      <div className="mss-glass-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3.5 min-w-0">
            <BrandLogo size="lg" framed />
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#005F56] dark:text-[#7DD6C9] flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{nepalDate.bsFormattedNe} · {nepalDate.adFormatted} · {cdcState.nepalSettings.schoolName}</span>
              </p>
              <h1 className="mt-0.5 font-display text-xl sm:text-2xl font-extrabold text-[#171D1C] dark:text-[#F0F5F3]">
                {isNe ? 'अभिभावक कन्ट्रोल ड्यासबोर्ड' : 'Parent Control Center'}
              </h1>
              <p className="mt-1 text-sm text-[#45645F] dark:text-[#ABCDC7]">
                {isNe ? (
                  <>
                    चालू कक्षा: <strong className="text-[#171D1C] dark:text-white">{normalizeClassLabelForUi(activeClassroom?.name, activeClassroom?.gradeNumber || cdcState.nepalSettings.gradeLevel)}</strong> ·{' '}
                    {activeStudent?.name || 'बच्चा ID बनाइएको छैन'}
                    {firebaseUser?.email ? ` · Gmail: ${firebaseUser.email}` : ' · 100% Offline Local Mode'}
                  </>
                ) : (
                  <>
                    Active Class: <strong className="text-[#171D1C] dark:text-white">{normalizeClassLabelForUi(activeClassroom?.name, activeClassroom?.gradeNumber || cdcState.nepalSettings.gradeLevel)}</strong> ·{' '}
                    {activeStudent?.name || 'No Child ID Yet'}
                    {firebaseUser?.email ? ` · Gmail: ${firebaseUser.email}` : ' · 100% Offline Local Mode'}
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveSection('pdf-conversion')}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#005F56] px-4 py-2 text-sm font-semibold text-white hover:bg-[#004A43] dark:bg-[#7DD6C9] dark:text-[#003732] whitespace-nowrap"
            >
              <Upload className="h-4 w-4" />
              <span>{isNe ? 'स्मार्ट PDF अपलोड' : 'Smart PDF Upload'}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('update-center')}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#844229]/30 bg-[#844229]/10 px-4 py-2 text-sm font-semibold text-[#844229] hover:bg-[#844229]/15 dark:border-[#FFB59C]/35 dark:bg-[#FFB59C]/15 dark:text-[#FFB59C] whitespace-nowrap"
            >
              <RefreshCw className="h-4 w-4" />
              <span>{isNe ? 'अपडेट सेन्टर' : 'Update Center'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveSection('my-child');
                setOpenCreateChildTrigger(true);
              }}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#BDC9C6]/80 bg-white/80 px-4 py-2 text-sm font-medium text-[#171D1C] hover:bg-[#EBEFED] dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-[#F0F5F3] dark:hover:bg-[#262B2A] whitespace-nowrap"
            >
              <UserCog className="h-4 w-4" />
              <span>{isNe ? '+ बच्चा ID बनाउनुहोस्' : '+ Child IDs'}</span>
            </button>
            <button
              type="button"
              onClick={enterStudentView}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#005F56]/30 bg-[#005F56]/10 px-4 py-2 text-sm font-semibold text-[#005F56] hover:bg-[#005F56]/15 dark:border-[#7DD6C9]/35 dark:bg-[#005F56]/25 dark:text-[#7DD6C9] whitespace-nowrap"
            >
              <UserCheck className="h-4 w-4" />
              <span>{isNe ? 'विद्यार्थी दृश्य' : 'Child View'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* 16-Section Parent Control Navigation */}
      <div className="mss-glass-card rounded-2xl p-3">
        <div className="flex flex-wrap gap-1.5">
          {navSections.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                  active
                    ? 'bg-[#005F56] text-white shadow-xs dark:bg-[#7DD6C9] dark:text-[#003732]'
                    : 'bg-[#F0F4F2] text-[#3E4947] hover:bg-[#005F56]/10 hover:text-[#005F56] dark:bg-[#1C2120] dark:text-[#BDC9C6] dark:hover:bg-[#262B2A] dark:hover:text-[#7DD6C9]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{item.label}</span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 font-mono-num text-[10px] font-bold ${
                      active
                        ? 'bg-white/20 text-white dark:bg-[#003732]/20 dark:text-[#003732]'
                        : item.id === 'qa-approval' || item.id === 'pdf-conversion'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300'
                          : 'bg-[#E1E7E4] text-[#3E4947] dark:bg-[#2E3634] dark:text-[#BDC9C6]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Offline Pending Queue Banner when tasks are waiting */}
      {pendingQueueCount > 0 && activeSection !== 'pdf-conversion' && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
          <span className="inline-flex items-center gap-2 font-semibold">
            <WifiOff className="h-4 w-4" />
            {pendingQueueCount} online conversion/Q&amp;A task(s) are marked Pending for when internet is available.
          </span>
          <button
            type="button"
            onClick={() => setActiveSection('pdf-conversion')}
            className="rounded-lg bg-amber-600 px-3 py-1 font-bold text-white hover:bg-amber-700"
          >
            Open Queue
          </button>
        </div>
      )}

      {/* Dynamic Classroom / Subject / Book / Completed / Archived Studio */}
      {(activeSection === 'classrooms' ||
        activeSection === 'subjects' ||
        activeSection === 'books' ||
        activeSection === 'completed-classes' ||
        activeSection === 'archived-books') && (
        <ParentClassroomStudio
          section={activeSection}
          onJumpToPdfUpload={(opts) => {
            setPdfPreset(opts || {});
            setActiveSection('pdf-conversion');
          }}
          onJumpToChapters={(bookId) => {
            setChapterPresetBookId(bookId);
            setActiveSection('chapters');
          }}
        />
      )}

      {/* Smart PDF Conversion / Chapters / Q&A Approval / Homework / Quiz Studio */}
      {(activeSection === 'pdf-conversion' ||
        activeSection === 'chapters' ||
        activeSection === 'qa-approval' ||
        activeSection === 'homework-control' ||
        activeSection === 'quiz-control') && (
        <SmartBookStudioPanel
          section={activeSection}
          presetClassroomId={pdfPreset.classroomId}
          presetSubjectId={pdfPreset.subjectId}
          presetReplaceBookId={pdfPreset.replaceBookId}
          presetBookId={chapterPresetBookId}
        />
      )}

      {/* Parent Book Management (School & Islamic Book Studio, Publishing, Versions, Review & Stats) */}
      {activeSection === 'parent-book-manager' && (
        <ParentBookManagerView
          onNavigateParentSection={(section) => setActiveSection(section)}
        />
      )}

      {/* SECTION 1: MY CHILD — Multi-Child IDs Manager, Overview KPIs & Nepali Recommendations */}
      {activeSection === 'my-child' && (
        <div className="space-y-6">
          {/* Multi-Child IDs, Classes & Individual Passwords Manager */}
          <ParentChildrenManager
            externalOpenCreate={openCreateChildTrigger}
            onExternalCreateHandled={() => setOpenCreateChildTrigger(false)}
          />

          {/* Active Class Quick Summary Banner */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-200 bg-blue-50/70 p-4 dark:border-blue-900/50 dark:bg-blue-950/30">
            <div className="space-y-0.5">
              <p className="text-xs font-bold text-blue-700 dark:text-blue-300">
                सक्रिय कक्षा र विद्यार्थी (Active Student &amp; Class)
              </p>
              <p className="font-display text-base font-extrabold text-slate-900 dark:text-white">
                {activeStudent
                  ? `${activeStudent.name} · ${normalizeClassLabelForUi(activeClassroom?.name, activeClassroom?.gradeNumber || 1)}`
                  : isNe
                    ? `अहिलेसम्म बच्चाको ID बनाइएको छैन · ${normalizeClassLabelForUi(activeClassroom?.name, activeClassroom?.gradeNumber || 1)}`
                    : `No Child ID created yet · ${normalizeClassLabelForUi(activeClassroom?.name, activeClassroom?.gradeNumber || 1)}`}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Academic Year: {activeClassroom?.academicYear || cdcState.nepalSettings.academicYearBs} · Total Classes: {classrooms.length} · Pending Q&amp;A Approvals: {pendingApprovalsCount}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActiveSection('classrooms')}
                className="rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800"
              >
                Manage / Promote Class
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('qa-approval')}
                className="rounded-xl border border-blue-200 bg-white px-3.5 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-50 dark:border-blue-800 dark:bg-slate-900 dark:text-blue-300"
              >
                Approve Q&amp;A ({pendingApprovalsCount})
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('progress')}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                Class-wise Progress
              </button>
            </div>
          </div>

      {/* KPI Strip: Today's Study, CDC Completed Lessons, Test Score, Reading & Writing, Pending Homework */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="rounded-2xl border border-sky-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>आजको पढाइ</span>
            <Clock className="h-4 w-4 text-blue-700 dark:text-blue-400" />
          </div>
          <p className="mt-2 font-mono-num text-2xl font-extrabold text-slate-900 dark:text-white">
            {toNepaliDigits(todayStudyMinutes)} मि.
          </p>
          <p className="mt-1 text-xs text-slate-500">कुल: {formatMinutes(totalStudyMinutes)}</p>
        </div>

        <div className="rounded-2xl border border-sky-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>पूरा भएका पाठ (CDC)</span>
            <BookOpen className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-2 font-mono-num text-2xl font-extrabold text-slate-900 dark:text-white">
            {toNepaliDigits(cdcState.completedChapterIds.length)}/{toNepaliDigits(NEPAL_CDC_GRADE1_CHAPTERS.length)}
          </p>
          <p className="mt-1 text-xs text-slate-500">⭐ {toNepaliDigits(cdcState.stars)} ताराहरू</p>
        </div>

        <div className="rounded-2xl border border-sky-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>पढाइ र लेखाइ प्रगति</span>
            <PenTool className="h-4 w-4 text-rose-600 dark:text-rose-400" />
          </div>
          <p className="mt-2 font-mono-num text-2xl font-extrabold text-slate-900 dark:text-white">
            {toNepaliDigits(cdcState.readingCount)} / {toNepaliDigits(cdcState.writingRecords.length)}
          </p>
          <p className="mt-1 text-xs text-slate-500">पढाइ · अक्षर लेखाइ</p>
        </div>

        <div className="rounded-2xl border border-sky-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>परीक्षण औसत अङ्क</span>
            <Trophy className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="mt-2 font-mono-num text-2xl font-extrabold text-slate-900 dark:text-white">
            {avgTestScore}%
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {toNepaliDigits(cdcState.assessments.length + submittedExams.length)} परीक्षण पूरा
          </p>
        </div>

        <div className="rounded-2xl border border-sky-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>गृहकार्य स्थिति</span>
            <CheckCircle2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <p className="mt-2 font-mono-num text-2xl font-extrabold text-slate-900 dark:text-white">
            {homeworkRate}%
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {toNepaliDigits(pendingHomework.length)} बाँकी गृहकार्य
          </p>
        </div>
      </div>

      {/* Automatic Recommendations in Simple Nepali + Weak Topics */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-2xl border border-emerald-200 bg-white p-5 dark:border-emerald-900/60 dark:bg-slate-900">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Lightbulb className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            अभिभावकका लागि सरल नेपाली सुझाव (Parent Recommendations)
          </h2>
          <ul className="mt-3 space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
            {nepaliRecommendations.map((rec, i) => (
              <li
                key={i}
                className="flex items-start gap-2.5 rounded-xl bg-emerald-50/70 px-3.5 py-2.5 dark:bg-emerald-950/30"
              >
                <Star className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>{rec}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-amber-200 bg-white p-5 dark:border-amber-900/60 dark:bg-slate-900">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            ध्यान दिनुपर्ने पाठहरू (Weak / Pending Topics)
          </h2>
          {weakTopics.length === 0 ? (
            <p className="mt-3 text-sm text-emerald-700 dark:text-emerald-400">
              सबै पाठहरूमा उत्कृष्ट प्रगति भइरहेको छ!
            </p>
          ) : (
            <div className="mt-3 space-y-2">
              {weakTopics.map((wt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => openCdcSubject(wt.subjectId)}
                  className="flex w-full items-center justify-between rounded-xl border border-amber-200/80 bg-amber-50/60 px-3.5 py-2.5 text-left text-xs hover:border-amber-400 dark:border-amber-900/60 dark:bg-amber-950/30"
                >
                  <div className="min-w-0 pr-2">
                    <p className="font-bold text-slate-900 dark:text-white truncate">{wt.title}</p>
                    <p className="text-amber-800 dark:text-amber-300">{wt.reason}</p>
                  </div>
                  <span className="shrink-0 font-bold text-blue-700 dark:text-blue-400">
                    पढाउनुहोस् →
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      </div>
      )}

      {/* SECTION 10: MY CHILD'S PROGRESS — Class-wise Progress & History + Nepal CDC + Charts + Reports */}
      {activeSection === 'progress' && (
      <div className="space-y-6">
        {/* Class-wise Separate Progress & Archive History Table */}
        <div className="rounded-2xl border border-blue-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-blue-700 dark:text-blue-400" />
                कक्षा-वार प्रगति र इतिहास (कक्षा १ देखि कक्षा १० सम्म)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                प्रत्येक कक्षाको किताब, अध्याय, गृहकार्य, क्विज र प्रगतिको इतिहास छुट्टै र सुरक्षित रूपमा देखिन्छ।
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('classrooms')}
              className="text-xs font-semibold text-blue-700 hover:underline dark:text-blue-400"
            >
              Manage Classrooms →
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="pb-2.5 pr-3">Class</th>
                  <th className="pb-2.5 px-2">Status</th>
                  <th className="pb-2.5 px-2">Start / End</th>
                  <th className="pb-2.5 px-2 text-right">Subjects</th>
                  <th className="pb-2.5 px-2 text-right">Books</th>
                  <th className="pb-2.5 px-2 text-right">Chapters</th>
                  <th className="pb-2.5 px-2 text-right">Quiz Avg</th>
                  <th className="pb-2.5 px-2 text-right">Homework</th>
                  <th className="pb-2.5 pl-2 text-right">Reading</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {classwiseProgressList.map(({ classroom, summary }) => (
                  <tr key={classroom.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 pr-3 font-bold text-slate-900 dark:text-white">
                      {classroom.name}
                      <span className="block text-[10px] font-normal text-slate-500">
                        {classroom.academicYear}
                      </span>
                    </td>
                    <td className="py-3 px-2">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                          classroom.status === 'active'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {classroom.status}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-slate-600 dark:text-slate-300">
                      {classroom.startedAt ? new Date(classroom.startedAt).toISOString().slice(0, 10) : '—'}
                      {classroom.completedAt ? ` → ${new Date(classroom.completedAt).toISOString().slice(0, 10)}` : ''}
                    </td>
                    <td className="py-3 px-2 text-right font-mono-num">{summary.subjectsCount}</td>
                    <td className="py-3 px-2 text-right font-mono-num">{summary.totalBooks}</td>
                    <td className="py-3 px-2 text-right font-mono-num">
                      {summary.completedChapters}/{summary.totalChapters} ({summary.readingProgressPercent}%)
                    </td>
                    <td className="py-3 px-2 text-right font-mono-num font-bold text-blue-700 dark:text-blue-400">
                      {summary.quizCount > 0 ? `${summary.avgQuizPercentage}%` : '—'}
                    </td>
                    <td className="py-3 px-2 text-right font-mono-num">
                      {summary.completedHomework}/{summary.totalHomework}
                    </td>
                    <td className="py-3 pl-2 text-right font-mono-num">
                      {formatMinutes(summary.readingMinutes)} · ⭐ {summary.learningStars}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      {/* 4 Official CDC Subjects Progress + Recent Traced Characters */}
      <div className="rounded-2xl border border-sky-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              कक्षा १ विषयगत प्रगति विवरण (Nepal CDC 4 Subjects Progress)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              मेरो नेपाली १ · My English Book 1 · मेरो गणित १ · हाम्रो सेरोफेरो १
            </p>
          </div>
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            पढाइ संख्या: {toNepaliDigits(cdcState.readingCount)} · लेखाइ अभ्यास:{' '}
            {toNepaliDigits(cdcState.writingRecords.length)}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cdcSubjectProgress.map((item) => (
            <div
              key={item.meta.id}
              className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/40"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    {item.meta.nameNe}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {item.meta.officialTextbook}
                  </p>
                </div>
                <span className="font-mono-num text-xs font-bold text-blue-700 dark:text-blue-400">
                  {item.pct}%
                </span>
              </div>
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                <div
                  className="h-full rounded-full bg-blue-600"
                  style={{ width: `${Math.max(item.pct, item.completedCount > 0 ? 12 : 0)}%` }}
                />
              </div>
              <div className="mt-3 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                <p>
                  पाठ पूरा: <strong>{toNepaliDigits(item.completedCount)}/{toNepaliDigits(item.totalChapters)}</strong>
                </p>
                <p>
                  आजको समय: <strong>{toNepaliDigits(item.todayMin)}/{toNepaliDigits(item.goalMin)} मि.</strong>
                </p>
                <p>
                  परीक्षण औसत: <strong>{item.avgScore !== null ? `${item.avgScore}%` : '—'}</strong> · लेखाइ:{' '}
                  <strong>{toNepaliDigits(item.writingCount)}</strong>
                </p>
              </div>
            </div>
          ))}
        </div>

        {cdcState.writingRecords.length > 0 && (
          <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              भर्खर अभ्यास गरिएका अक्षरहरू (Recent Writing Canvas Practice):
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {cdcState.writingRecords.slice(0, 14).map((w) => (
                <span
                  key={w.id}
                  className="rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 font-display text-sm font-bold text-blue-800 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-300"
                >
                  {w.character}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Computer Subject Progress (Class 1–10) */}
      <div className="rounded-3xl border border-indigo-200/80 bg-white p-5 shadow-xs space-y-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Monitor className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                कम्प्युटर विषय प्रगति विवरण (Computer Subject Progress · कक्षा १–१०)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                पूरा पाठ, अध्याय परीक्षा अङ्क, ११ प्रयोगात्मक ल्याब र Typing Master गति
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveView('computer')}
            className="rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-indigo-700"
          >
            कम्प्युटर विषय खोल्नुहोस् →
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
            <p className="text-xs text-slate-500 dark:text-slate-400">पूरा पाठ (Lessons)</p>
            <p className="mt-1 font-display text-xl font-extrabold text-indigo-700 dark:text-indigo-300">
              {toNepaliDigits(computerSummary.completedLessons)} / {toNepaliDigits(computerSummary.totalLessons)}
            </p>
            <p className="text-[11px] text-slate-500">
              अध्याय पूरा: {toNepaliDigits(computerSummary.completedChapters)}/{toNepaliDigits(computerSummary.totalChapters)}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
            <p className="text-xs text-slate-500 dark:text-slate-400">अध्याय परीक्षा औसत (Quiz Avg)</p>
            <p className="mt-1 font-display text-xl font-extrabold text-emerald-700 dark:text-emerald-300">
              {computerSummary.avgQuizPercentage !== null ? `${computerSummary.avgQuizPercentage}%` : '—'}
            </p>
            <p className="text-[11px] text-slate-500">
              दिइएको परीक्षा: {toNepaliDigits(computerSummary.totalTestsTaken)}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
            <p className="text-xs text-slate-500 dark:text-slate-400">प्रयोगात्मक ल्याब (Practical Labs)</p>
            <p className="mt-1 font-display text-xl font-extrabold text-blue-700 dark:text-blue-300">
              {toNepaliDigits(computerSummary.completedLabsCount)} / ११
            </p>
            <p className="text-[11px] text-slate-500">Mouse, Paint, Word, Excel, HTML, Python</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
            <p className="text-xs text-slate-500 dark:text-slate-400">Typing Master गति</p>
            <p className="mt-1 font-display text-xl font-extrabold text-amber-700 dark:text-amber-300">
              {computerSummary.bestWpm > 0 ? `${computerSummary.bestWpm} WPM` : '—'}
            </p>
            <p className="text-[11px] text-slate-500">
              शुद्धता: {computerSummary.avgTypingAccuracy}% · अभ्यास: {toNepaliDigits(computerSummary.typingSessionsCount)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {computerSummary.byGrade.map((g) => (
            <div
              key={g.grade}
              className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-800/40"
            >
              <div className="flex items-center justify-between font-bold text-slate-800 dark:text-slate-200">
                <span>कक्षा {toNepaliDigits(g.grade)}</span>
                <span className="text-indigo-700 dark:text-indigo-300">
                  {g.avgQuizPercentage !== null ? `${g.avgQuizPercentage}%` : '—'}
                </span>
              </div>
              <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                पाठ: {toNepaliDigits(g.completedLessons)}/{toNepaliDigits(g.totalLessons)} · अध्याय:{' '}
                {toNepaliDigits(g.completedChapters)}/{toNepaliDigits(g.totalChapters)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Weekly vs Monthly Report Chart + Nepal School Settings & Daily Plan */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Weekly / Monthly Report */}
        <div className="lg:col-span-7 rounded-2xl border border-sky-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {reportRange === 'weekly'
                  ? 'साप्ताहिक पढाइ रिपोर्ट (Weekly Report — 7 Days)'
                  : 'मासिक पढाइ रिपोर्ट (Monthly Report — 4 Weeks)'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                बालबालिकाले पढेको समय (मिनेटमा)
              </p>
            </div>
            <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setReportRange('weekly')}
                className={`rounded-lg px-3 py-1 text-xs font-bold ${
                  reportRange === 'weekly'
                    ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Weekly (साप्ताहिक)
              </button>
              <button
                type="button"
                onClick={() => setReportRange('monthly')}
                className={`rounded-lg px-3 py-1 text-xs font-bold ${
                  reportRange === 'monthly'
                    ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Monthly (मासिक)
              </button>
            </div>
          </div>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartActivity} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(v: unknown) => [`${String(v)} min`, 'पढाइ समय']}
                  contentStyle={{ borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '12px' }}
                />
                <Bar dataKey="minutes" fill="#1D4ED8" radius={[8, 8, 0, 0]} maxBarSize={42} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      </div>
      )}

      {/* SECTION 15: APP SETTINGS — Daily Learning Plan, Nepal School Settings & Developer Credit */}
      {activeSection === 'settings' && (
      <div className="space-y-6">
        {/* Adjustable Daily Learning Plan (Section 10) */}
        <form
          onSubmit={(e) => void handleSaveDailyPlan(e)}
          className="lg:col-span-5 rounded-2xl border border-sky-200 bg-white p-5 space-y-3.5 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Clock className="h-4 w-4 text-blue-700 dark:text-blue-400" />
              दैनिक सिकाइ तालिका (Daily Learning Plan)
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            बालबालिकालाई लामो समय थकाइ नलाग्ने गरी ५–३० मिनेटभित्र समय सेट गर्नुहोस्।
          </p>

          <div className="space-y-2.5">
            {(
              [
                { key: 'nepaliMinutes', label: 'नेपाली (Nepali)' },
                { key: 'englishMinutes', label: 'English' },
                { key: 'mathMinutes', label: 'गणित (Mathematics)' },
                { key: 'seroferoMinutes', label: 'हाम्रो सेरोफेरो (Our Surroundings)' },
                { key: 'revisionMinutes', label: 'पुनरावलोकन (Revision)' },
              ] as const
            ).map((row) => (
              <div key={row.key} className="flex items-center justify-between gap-3 text-sm">
                <label className="font-medium text-slate-700 dark:text-slate-300">{row.label}</label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={5}
                    max={30}
                    step={5}
                    value={planDraft[row.key]}
                    onChange={(e) =>
                      setPlanDraft((prev) => ({
                        ...prev,
                        [row.key]: Math.max(5, Math.min(30, Number(e.target.value) || 5)),
                      }))
                    }
                    className="w-20 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-right font-mono-num text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <span className="text-xs text-slate-500">min</span>
                </div>
              </div>
            ))}
          </div>

          <button
            type="submit"
            className="inline-flex w-full min-h-[42px] items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-sm font-bold text-white hover:bg-blue-800"
          >
            <Save className="h-4 w-4" />
            <span>दैनिक तालिका सेभ गर्नुहोस्</span>
          </button>
        </form>

      {/* Nepal-Specific School & Calendar Settings (Section 13 + Scalable Grade 1/2/3) */}
      <form
        onSubmit={(e) => void handleSaveNepalSettings(e)}
        className="rounded-2xl border border-sky-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Settings2 className="h-4 w-4 text-blue-700 dark:text-blue-400" />
              नेपाल विद्यालय र शैक्षिक सत्र सेटिङ (Nepal-Specific Settings)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              विक्रम संवत् (BS) &amp; AD · Asia/Kathmandu (NPT) · NPR (रू) · कक्षा १ देखि कक्षा १० सम्म
            </p>
          </div>
          <button
            type="submit"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800"
          >
            <Save className="h-3.5 w-3.5" />
            <span>सेटिङ सेभ गर्नुहोस् (Save Nepal Settings)</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
              विद्यालयको नाम (Nepal School Name)
            </label>
            <input
              type="text"
              value={nepalDraft.schoolName}
              onChange={(e) => setNepalDraft((p) => ({ ...p, schoolName: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
              जिल्ला (District)
            </label>
            <input
              type="text"
              value={nepalDraft.district}
              onChange={(e) => setNepalDraft((p) => ({ ...p, district: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
              कक्षा छान्नुहोस् (कक्षा १ – कक्षा १०)
            </label>
            <select
              value={nepalDraft.gradeLevel}
              onChange={(e) =>
                setNepalDraft((p) => ({ ...p, gradeLevel: Number(e.target.value) }))
              }
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {NEPALI_CLASS_NUMBERS.map((num) => (
                <option key={num} value={num}>
                  {toNepaliClassLabel(num)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
              शैक्षिक सत्र (Academic Year BS)
            </label>
            <input
              type="text"
              value={nepalDraft.academicYearBs}
              onChange={(e) => setNepalDraft((p) => ({ ...p, academicYearBs: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
              Gregorian Academic Year (AD)
            </label>
            <input
              type="text"
              value={nepalDraft.academicYearAd}
              onChange={(e) => setNepalDraft((p) => ({ ...p, academicYearAd: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
              पात्रो प्रदर्शन (Calendar Display)
            </label>
            <select
              value={nepalDraft.calendarMode}
              onChange={(e) =>
                setNepalDraft((p) => ({
                  ...p,
                  calendarMode: e.target.value as 'bs' | 'ad' | 'both',
                }))
              }
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="both">दुवै — विक्रम संवत् (BS) र ई.सं. (AD)</option>
              <option value="bs">विक्रम संवत् मात्र (BS Only)</option>
              <option value="ad">Gregorian Only (AD)</option>
            </select>
          </div>
        </div>
      </form>

      {/* App Information & Developer Credit Section inside Settings */}
      <div className="rounded-2xl border border-sky-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Info className="h-4 w-4 text-blue-700 dark:text-blue-400" />
              App Information &amp; Developer Credit
            </h2>
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              {APP_INFO.appName} · Version {APP_INFO.version} (Build {APP_INFO.buildNumber})
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-slate-600 dark:text-slate-300">
              <span className="font-semibold text-blue-800 dark:text-blue-300">
                {APP_INFO.developerCredit}
              </span>
              <a
                href={APP_INFO.developerPhoneHref}
                className="inline-flex items-center gap-1.5 font-mono-num font-semibold text-slate-700 hover:text-blue-700 dark:text-slate-200 dark:hover:text-blue-400"
              >
                <Phone className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" />
                <span>Developer Contact: {APP_INFO.developerContact}</span>
              </a>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveView('about')}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300"
          >
            <Info className="h-3.5 w-3.5" />
            <span>About MY SMART SCHOOL</span>
          </button>
        </div>
      </div>
      </div>
      )}

      {/* SECTION 13 & 14: PARENT SECURITY & BACKUP/RESTORE */}
      {(activeSection === 'security' || activeSection === 'backup') && (
      <div className="space-y-6">
      {/* Offline Local Backup & Security Settings Panel (Preserved 100%) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <HardDrive className="h-4 w-4 text-blue-700 dark:text-blue-400" />
              Security Settings, Change Password &amp; Offline Backup
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Parent Password, Recovery Settings, and local device backups are protected by Parent Password Verification.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setSecurityInitialTab('password');
                setSecurityModalOpen(true);
              }}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300"
            >
              <Lock className="h-3.5 w-3.5" />
              Change Password
            </button>
            <button
              type="button"
              disabled={backupBusy}
              onClick={() => void handleExportBackup(true)}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              {backupBusy ? 'Working...' : 'Export Backup (.json)'}
            </button>
            <button
              type="button"
              disabled={backupBusy}
              onClick={() => void handleExportBackup(false)}
              title="Fast lightweight backup of student profiles, progress, notes, Amma Para & Computer lessons (PDFs stay safely on local disk)"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
            >
              <Download className="h-3.5 w-3.5" />
              Quick Data Backup
            </button>
            <input
              ref={restoreInputRef}
              type="file"
              accept=".json,application/json"
              onChange={(e) => void handleRestoreBackup(e)}
              className="hidden"
            />
            <button
              type="button"
              disabled={backupBusy}
              onClick={() => restoreInputRef.current?.click()}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-100 disabled:opacity-50 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300"
            >
              <Upload className="h-3.5 w-3.5" />
              Restore Backup
            </button>
          </div>
        </div>
      </div>
      </div>
      )}

      {/* Uploaded Textbook Subject-Wise Table & Recent History inside Progress */}
      {activeSection === 'progress' && (
      <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Uploaded Textbooks &amp; Library Report
          </h2>
          <button
            type="button"
            onClick={() => setActiveView('library')}
            className="text-xs font-semibold text-blue-700 hover:underline dark:text-blue-400"
          >
            Manage Books
          </button>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="pb-2.5 pr-4">Subject</th>
                <th className="pb-2.5 px-3 text-right">PDF Books</th>
                <th className="pb-2.5 px-3 text-right">Chapters Done</th>
                <th className="pb-2.5 px-3 text-right">Study Time</th>
                <th className="pb-2.5 px-3 text-right">Exam Avg</th>
                <th className="pb-2.5 pl-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {subjectAnalytics.map((row) => (
                <tr key={row.subject.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-white">
                    {row.subject.name}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num text-slate-600 dark:text-slate-300">
                    {row.bookCount}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num text-slate-600 dark:text-slate-300">
                    {row.doneChapters}/{row.subChapters}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num text-slate-600 dark:text-slate-300">
                    {formatMinutes(row.mins)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num font-semibold text-slate-900 dark:text-white">
                    {row.avgScore !== null ? `${row.avgScore}%` : '—'}
                  </td>
                  <td className="py-3 pl-3 text-right text-xs font-semibold">
                    {row.needsAttention ? (
                      <span className="text-amber-700 dark:text-amber-400">Needs Attention</span>
                    ) : (
                      <span className="text-emerald-700 dark:text-emerald-400">On Track</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Digital Teacher Questions & CDC Assessments History */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <MessageSquareText className="h-4 w-4 text-blue-700 dark:text-blue-400" />
            Recent Digital Teacher Questions
          </h2>
          {aiConversations.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">No Digital Teacher questions asked yet.</p>
          ) : (
            <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
              {aiConversations.slice(0, 6).map((c) => (
                <div key={c.id} className="py-3 text-xs space-y-1">
                  <p className="font-semibold text-slate-900 dark:text-slate-100">{c.question}</p>
                  <p className="text-slate-500 dark:text-slate-400">
                    {c.bookTitle || 'Nepal CDC'} ·{' '}
                    {c.foundInTextbook ? 'Textbook Grounded' : 'Digital Teacher Guidance'} ·{' '}
                    {c.language.toUpperCase()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Recent Assessments &amp; Reading History
          </h2>
          {cdcState.assessments.length === 0 && readingProgress.length === 0 && submittedExams.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">
              Assessments, oral checks, and reading progress will appear here automatically.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
              {cdcState.assessments.slice(0, 5).map((asmt) => (
                <div key={asmt.id} className="flex items-center justify-between py-2.5 text-xs">
                  <div className="min-w-0 pr-3">
                    <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {asmt.chapterTitle}
                    </p>
                    <p className="text-slate-500 capitalize">
                      {asmt.assessmentType.replace('_', ' ')} · {asmt.dateKey}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono-num font-bold text-emerald-700 dark:text-emerald-400">
                    {asmt.score}/{asmt.total} ({getAssessmentPct(asmt)}%)
                  </span>
                </div>
              ))}
              {readingProgress.slice(0, 3).map((rp) => (
                <div key={rp.id} className="flex items-center justify-between py-2.5 text-xs">
                  <div className="min-w-0 pr-3">
                    <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {rp.bookTitle}
                    </p>
                    <p className="text-slate-500">
                      Page {rp.lastPage}/{rp.totalPages}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono-num text-blue-700 dark:text-blue-400">
                    {formatMinutes(rp.totalReadingMinutes)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Student Study PDF Reports Studio (10 Nepal CDC Study Reports) */}
      <PdfReportsPanel />
      </div>
      )}

      {/* Security Audit Log Summary Card (shown in Parent Security) */}
      {activeSection === 'security' && (
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              सुरक्षा गतिविधि लग (Parent Security &amp; Audit Log)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Auto-Lock: {account?.autoLockMinutes ?? 10} min · Recent Parent logins, password checks &amp; blocked Child actions
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSecurityInitialTab('autolock');
              setSecurityModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Password &amp; Recovery Settings</span>
          </button>
        </div>
        {securityAuditLogs.length === 0 ? (
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            No security events recorded yet.
          </p>
        ) : (
          <div className="mt-3 max-h-48 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
            {securityAuditLogs.slice(0, 12).map((ev) => (
              <div key={ev.id} className="flex items-center justify-between gap-3 py-2 text-xs">
                <div className="min-w-0">
                  <p className="font-medium text-slate-800 dark:text-slate-200 truncate">{ev.message}</p>
                  <p className="text-[11px] text-slate-500">
                    {new Date(ev.timestamp).toLocaleString()} · {ev.actorRole.toUpperCase()}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold ${
                    ev.success
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                      : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                  }`}
                >
                  {ev.success ? 'OK' : 'BLOCKED'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
      )}

      {pendingRestorePayload && (
        <div className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-2xl border border-amber-200 bg-white p-6 shadow-xl dark:border-amber-900/60 dark:bg-slate-900">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              ब्याकअप रिस्टोर कन्फर्म गर्नुहोस् (Double Confirmation)
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              यो ब्याकअप फाइलमा <strong>{pendingRestorePayload.books.length}</strong> किताबहरू छन्। रिस्टोर गर्दा
              अहिलेको लोकल डाटा ब्याकअप फाइलअनुसार अपडेट हुनेछ। के तपाईं निश्चित हुनुहुन्छ?
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingRestorePayload(null)}
                disabled={backupBusy}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300"
              >
                रद्द गर्नुहोस् (Cancel)
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmRestoreBackup()}
                disabled={backupBusy}
                className="rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
              >
                {backupBusy ? 'Restoring...' : 'हो, रिस्टोर गर्नुहोस् (Confirm Restore)'}
              </button>
            </div>
          </div>
        </div>
      )}

      {studentModalOpen && (
        <ManageStudentModal
          existing={activeStudent}
          onSaveProfile={saveStudentProfile}
          onClose={() => setStudentModalOpen(false)}
          onSaved={() => {
            setStudentModalOpen(false);
            showToast('Student profile saved locally.');
          }}
        />
      )}

      {securityModalOpen && (
        <ParentSecurityModal
          initialTab={securityInitialTab}
          currentAutoLockMinutes={account?.autoLockMinutes ?? 10}
          currentRecoveryQuestion={account?.recoveryQuestion}
          parentName={account?.parentName}
          onUpdatePassword={updateParentPassword}
          onUpdateSecurity={updateSecuritySettings}
          onClose={() => setSecurityModalOpen(false)}
        />
      )}
    </div>
  );
};

const ManageStudentModal: React.FC<{
  existing: StudentProfile | null;
  onSaveProfile: (data: { name: string; classLevel: string; academicYear: string; schoolName?: string; dailyGoalMinutes: number }) => Promise<StudentProfile>;
  onClose: () => void;
  onSaved: () => void;
}> = ({ existing, onSaveProfile, onClose, onSaved }) => {
  const [name, setName] = useState(existing?.name || '');
  const [classLevel, setClassLevel] = useState(normalizeClassLabelForUi(existing?.classLevel, 1));
  const [academicYear, setAcademicYear] = useState(existing?.academicYear || '2083 BS (2026-2027)');
  const [schoolName, setSchoolName] = useState(existing?.schoolName || '');
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState(existing?.dailyGoalMinutes || 60);
  const [saving, setSaving] = useState(false);

  const isDirty =
    name !== (existing?.name || '') ||
    classLevel !== normalizeClassLabelForUi(existing?.classLevel, 1) ||
    academicYear !== (existing?.academicYear || '2083 BS (2026-2027)') ||
    schoolName !== (existing?.schoolName || '') ||
    dailyGoalMinutes !== (existing?.dailyGoalMinutes || 60);

  const { confirmOpen, requestCancel, confirmYes, cancelNo } = useUnsavedCancelGuard({
    isDirty,
    onDiscard: onClose,
    active: !saving,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await onSaveProfile({
        name,
        classLevel,
        academicYear,
        schoolName,
        dailyGoalMinutes,
      });
      onSaved();
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]">
        <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Manage Student Profile (विद्यार्थी प्रोफाइल)
            </h2>
            <button
              type="button"
              onClick={requestCancel}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Student Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Class / Grade
                </label>
                <input
                  type="text"
                  required
                  value={classLevel}
                  onChange={(e) => setClassLevel(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Academic Year (BS / AD)
                </label>
                <input
                  type="text"
                  required
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  School Name (Optional)
                </label>
                <input
                  type="text"
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Daily Study Goal (Minutes)
                </label>
                <input
                  type="number"
                  min={15}
                  max={180}
                  value={dailyGoalMinutes}
                  onChange={(e) => setDailyGoalMinutes(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={requestCancel}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800"
              >
                {saving ? 'Saving...' : 'Save Student Profile'}
              </button>
            </div>
          </form>
        </div>
      </div>
      <CancelConfirmDialog open={confirmOpen} onConfirmYes={confirmYes} onCancelNo={cancelNo} />
    </>
  );
};

const ParentSecurityModal: React.FC<{
  initialTab: 'password' | 'autolock';
  currentAutoLockMinutes: number;
  currentRecoveryQuestion?: string;
  parentName?: string;
  onUpdatePassword: (currentSecret: string, newPassword: string) => Promise<{ ok: boolean; error?: string }>;
  onUpdateSecurity: (params: {
    currentPassword: string;
    autoLockMinutes?: number;
    rotateRecoveryCode?: boolean;
    recoveryQuestion?: string;
    recoveryAnswer?: string;
  }) => Promise<{ ok: boolean; error?: string; newRecoveryCode?: string }>;
  onClose: () => void;
}> = ({
  initialTab,
  currentAutoLockMinutes,
  currentRecoveryQuestion,
  parentName,
  onUpdatePassword,
  onUpdateSecurity,
  onClose,
}) => {
  const [secTab, setSecTab] = useState<'password' | 'autolock'>(initialTab);
  const [currentSecret, setCurrentSecret] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [autoLockMinutes, setAutoLockMinutes] = useState(currentAutoLockMinutes);
  const [rotateCode, setRotateCode] = useState(false);
  const [recoveryQuestion, setRecoveryQuestion] = useState(
    currentRecoveryQuestion || SECURITY_RECOVERY_QUESTIONS[0].ne
  );
  const [recoveryAnswer, setRecoveryAnswer] = useState('');
  const [issuedRecoveryCode, setIssuedRecoveryCode] = useState<string | null>(null);
  const [showSecrets, setShowSecrets] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const newPassEval = useMemo(
    () => (newPassword.trim() ? validateStrongPassword(newPassword, parentName) : null),
    [newPassword, parentName]
  );

  const isDirty = Boolean(
    currentSecret || newPassword || confirmPassword || recoveryAnswer
  );
  const { confirmOpen, requestCancel, confirmYes, cancelNo } = useUnsavedCancelGuard({
    isDirty,
    onDiscard: onClose,
    active: !saving,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIssuedRecoveryCode(null);

    if (!currentSecret.trim()) {
      setError('कृपया हालको अभिभावक पासवर्ड लेख्नुहोस्।');
      return;
    }

    setSaving(true);
    try {
      if (secTab === 'password') {
        if (newPassEval && !newPassEval.valid) {
          setError(newPassEval.errorsNe[0] || newPassEval.errors[0]);
          return;
        }
        if (newPassword.trim() !== confirmPassword.trim()) {
          setError('नयाँ पासवर्ड र Confirm पासवर्ड मिलेनन्।');
          return;
        }
        const res = await onUpdatePassword(currentSecret.trim(), newPassword.trim());
        if (!res.ok) {
          setError(res.error || 'पासवर्ड अपडेट गर्न सकिएन।');
        } else {
          onClose();
        }
      } else {
        const res = await onUpdateSecurity({
          currentPassword: currentSecret.trim(),
          autoLockMinutes,
          rotateRecoveryCode: rotateCode,
          recoveryQuestion: recoveryAnswer.trim() ? recoveryQuestion : undefined,
          recoveryAnswer: recoveryAnswer.trim() || undefined,
        });
        if (!res.ok) {
          setError(res.error || 'सुरक्षा सेटिङ अपडेट गर्न सकिएन।');
        } else if (res.newRecoveryCode) {
          setIssuedRecoveryCode(res.newRecoveryCode);
          setRotateCode(false);
          setRecoveryAnswer('');
        } else {
          onClose();
        }
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]">
        <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Parent Security Settings
            </h2>
            <button
              type="button"
              onClick={requestCancel}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            {[
              { id: 'password' as const, label: 'Change Password' },
              { id: 'autolock' as const, label: 'Recovery & Auto-Lock' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setSecTab(tab.id);
                  setError(null);
                }}
                className={`rounded-lg px-2 py-2 text-xs font-semibold transition ${
                  secTab === tab.id
                    ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-900 dark:text-blue-400'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} autoComplete="off" className="mt-4 space-y-3.5">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowSecrets((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline dark:text-blue-400"
              >
                {showSecrets ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {showSecrets ? 'Hide' : 'Show'}
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Current Parent Password *
              </label>
              <input
                type={showSecrets ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={currentSecret}
                onChange={(e) => setCurrentSecret(e.target.value)}
                placeholder="हालको अभिभावक पासवर्ड"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            {secTab === 'password' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    New Strong Parent Password (min 8 chars, letters + numbers)
                  </label>
                  <input
                    type={showSecrets ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="नयाँ बलियो पासवर्ड"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  {newPassEval && (
                    <div className="mt-2">
                      <div className="grid grid-cols-4 gap-1">
                        {[1, 2, 3, 4].map((seg) => (
                          <div
                            key={seg}
                            className={`h-1.5 rounded-full ${
                              newPassEval.score >= seg
                                ? newPassEval.level === 'strong'
                                  ? 'bg-emerald-600'
                                  : newPassEval.level === 'good'
                                    ? 'bg-sky-600'
                                    : newPassEval.level === 'fair'
                                      ? 'bg-amber-500'
                                      : 'bg-rose-500'
                                : 'bg-slate-200 dark:bg-slate-700'
                            }`}
                          />
                        ))}
                      </div>
                      {!newPassEval.valid && (
                        <p className="mt-1 text-[11px] text-rose-600 dark:text-rose-400">
                          {newPassEval.errorsNe[0]}
                        </p>
                      )}
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Confirm New Password
                  </label>
                  <input
                    type={showSecrets ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="नयाँ पासवर्ड पुनः लेख्नुहोस्"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </>
            )}

            {secTab === 'autolock' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Automatic Inactivity Parent Lock
                  </label>
                  <select
                    value={autoLockMinutes}
                    onChange={(e) => setAutoLockMinutes(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value={5}>5 minutes</option>
                    <option value={10}>10 minutes (Recommended)</option>
                    <option value={15}>15 minutes</option>
                    <option value={30}>30 minutes</option>
                  </select>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5 dark:border-slate-800 dark:bg-slate-800/40">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Update Security Recovery Question (Optional)
                  </p>
                  <select
                    value={recoveryQuestion}
                    onChange={(e) => setRecoveryQuestion(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {SECURITY_RECOVERY_QUESTIONS.map((q) => (
                      <option key={q.id} value={q.ne}>
                        {q.ne}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={recoveryAnswer}
                    onChange={(e) => setRecoveryAnswer(e.target.value)}
                    placeholder="नयाँ गोप्य उत्तर लेख्नुहोस् (परिवर्तन गर्न मात्र)"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={rotateCode}
                    onChange={(e) => setRotateCode(e.target.checked)}
                  />
                  Generate a brand-new One-Time Recovery Code
                </label>
              </div>
            )}

            {issuedRecoveryCode && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
                <p className="font-semibold">नयाँ Recovery Code सुरक्षित रूपमा टिप्नुहोस्:</p>
                <p className="mt-1 font-mono-num text-sm font-bold">{issuedRecoveryCode}</p>
              </div>
            )}

            {error && (
              <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={requestCancel}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Security Settings'}
              </button>
            </div>
          </form>
        </div>
      </div>
      <CancelConfirmDialog open={confirmOpen} onConfirmYes={confirmYes} onCancelNo={cancelNo} />
    </>
  );
};
