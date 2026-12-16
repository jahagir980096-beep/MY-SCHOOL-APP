import type {
  Assignment,
  Book,
  CdcLearningState,
  Chapter,
  ClassroomRecord,
  ExamAttempt,
  ReadingProgress,
  StudySession,
  Subject,
} from '../types';
import { generateId } from './localDb';

export const DEFAULT_GRADE1_CLASSROOM_ID = 'class_grade_1_default';
export const NEPALI_CLASS_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

export function toNepaliDigits(value: number | string): string {
  return String(value).replace(/[0-9]/g, (d) => '०१२३४५६७८९'[Number(d)] || d);
}

export function clampClassNumber(gradeNumber: number): number {
  return Math.max(1, Math.min(10, Math.round(Number(gradeNumber) || 1)));
}

export function toNepaliClassLabel(gradeNumber: number): string {
  const num = clampClassNumber(gradeNumber);
  return `कक्षा ${toNepaliDigits(num)}`;
}

export function normalizeClassLabelForUi(rawName: string | undefined, gradeNumber?: number): string {
  const trimmed = (rawName || '').trim();
  if (!trimmed) {
    return toNepaliClassLabel(gradeNumber ?? 1);
  }
  // Convert legacy "Grade X (कक्षा Y)" or "Grade X" labels cleanly to Nepali "कक्षा Y"
  const parenMatch = /^Grade\s+\d+\s*\((कक्षा\s+[०-९0-9]+)\)$/i.exec(trimmed);
  if (parenMatch) {
    return parenMatch[1];
  }
  const plainGradeMatch = /^Grade\s+(\d+)$/i.exec(trimmed);
  if (plainGradeMatch) {
    return toNepaliClassLabel(Number(plainGradeMatch[1]));
  }
  return trimmed.replace(/\bGrade\s+(\d+)\b/gi, (_m, n) => toNepaliClassLabel(Number(n)));
}

export function canStudentAccessClassroom(classroom?: ClassroomRecord | null): boolean {
  if (!classroom) return false;
  if (classroom.status === 'active') return true;
  return Boolean(classroom.allowStudentViewWhenArchived);
}

export interface ClassroomProgressSummary {
  classroom: ClassroomRecord;
  subjectsCount: number;
  activeSubjectsCount: number;
  totalBooks: number;
  completedBooks: number;
  archivedBooks: number;
  totalChapters: number;
  completedChapters: number;
  pendingChapters: number;
  quizCount: number;
  avgQuizPercentage: number;
  totalHomework: number;
  completedHomework: number;
  pendingHomework: number;
  readingMinutes: number;
  readingProgressPercent: number;
  learningStars: number;
}

export function createDefaultGrade1Classroom(
  ownerId: string,
  academicYear = '2083 BS (2026-2027)'
): ClassroomRecord {
  const now = Date.now();
  return {
    id: DEFAULT_GRADE1_CLASSROOM_ID,
    ownerId,
    name: 'कक्षा १',
    gradeNumber: 1,
    academicYear,
    description: 'नेपाल पाठ्यक्रम कक्षा १ — नेपाली, English, गणित र हाम्रो सेरोफेरो।',
    status: 'active',
    allowStudentViewWhenArchived: false,
    startedAt: now,
    isDefaultGrade1: true,
    createdAt: now,
    updatedAt: now,
  };
}

export function formatClassDisplayName(gradeNumber: number, customName?: string): string {
  const trimmed = (customName || '').trim();
  if (trimmed) return normalizeClassLabelForUi(trimmed, gradeNumber);
  return toNepaliClassLabel(gradeNumber);
}

export function resolveItemClassroomId(
  itemClassroomId: string | undefined,
  fallbackGrade1Id = DEFAULT_GRADE1_CLASSROOM_ID
): string {
  return itemClassroomId && itemClassroomId.trim() ? itemClassroomId : fallbackGrade1Id;
}

export function isDuplicateBookCandidate(
  existingBooks: Book[],
  candidate: {
    classroomId: string;
    subjectId: string;
    title: string;
    duplicateHash?: string;
    excludeBookId?: string;
  }
): Book | null {
  const normTitle = candidate.title.trim().toLowerCase();
  for (const bk of existingBooks) {
    if (candidate.excludeBookId && bk.id === candidate.excludeBookId) continue;
    if (bk.status === 'archived') continue;
    const bkClassId = resolveItemClassroomId(bk.classroomId);
    if (bkClassId !== candidate.classroomId) continue;
    if (candidate.duplicateHash && bk.duplicateHash && bk.duplicateHash === candidate.duplicateHash) {
      return bk;
    }
    if (bk.subjectId === candidate.subjectId && bk.title.trim().toLowerCase() === normTitle) {
      return bk;
    }
  }
  return null;
}

export function computeClassroomProgressSummary(params: {
  classroom: ClassroomRecord;
  subjects: Subject[];
  books: Book[];
  chaptersByBook: Record<string, Chapter[]>;
  readingProgress: ReadingProgress[];
  examAttempts: ExamAttempt[];
  assignments: Assignment[];
  studySessions: StudySession[];
  cdcState?: CdcLearningState | null;
}): ClassroomProgressSummary {
  const {
    classroom,
    subjects,
    books,
    chaptersByBook,
    readingProgress,
    examAttempts,
    assignments,
    studySessions,
    cdcState,
  } = params;

  const classId = classroom.id;
  const isGrade1 = classroom.gradeNumber === 1 || classroom.isDefaultGrade1;

  const classSubjects = subjects.filter((s) => resolveItemClassroomId(s.classroomId) === classId);
  const activeSubjects = classSubjects.filter((s) => s.status !== 'archived');

  const classBooks = books.filter((b) => resolveItemClassroomId(b.classroomId) === classId);
  const activeBooks = classBooks.filter((b) => b.status !== 'archived');
  const archivedBooks = classBooks.filter((b) => b.status === 'archived');

  const bookIds = new Set(activeBooks.map((b) => b.id));
  const classProgress = readingProgress.filter(
    (rp) => bookIds.has(rp.bookId) || resolveItemClassroomId(rp.classroomId) === classId
  );

  let totalChapters = 0;
  let completedChapters = 0;
  let completedBooks = 0;
  let totalReadPctSum = 0;

  for (const bk of activeBooks) {
    const chaps = chaptersByBook[bk.id] || [];
    totalChapters += chaps.length;
    const prog = classProgress.find((rp) => rp.bookId === bk.id);
    const doneCount = prog
      ? chaps.filter((ch) => prog.completedChapterIds.includes(ch.id)).length
      : 0;
    completedChapters += doneCount;

    const pagePct =
      prog && bk.totalPages > 0 ? Math.min(100, Math.round((prog.lastPage / bk.totalPages) * 100)) : 0;
    const chapPct = chaps.length > 0 ? Math.round((doneCount / chaps.length) * 100) : pagePct;
    const bkPct = Math.max(pagePct, chapPct);
    totalReadPctSum += bkPct;
    if (bkPct >= 95 || (chaps.length > 0 && doneCount >= chaps.length)) {
      completedBooks++;
    }
  }

  // Include Nepal CDC Grade 1 built-in chapters only for Grade 1 classroom
  if (isGrade1 && cdcState) {
    completedChapters += cdcState.completedChapterIds.length;
    totalChapters = Math.max(totalChapters, cdcState.completedChapterIds.length);
  }

  const pendingChapters = Math.max(0, totalChapters - completedChapters);

  const classExams = examAttempts.filter(
    (e) =>
      e.status === 'submitted' &&
      (resolveItemClassroomId(e.classroomId) === classId || (e.bookId && bookIds.has(e.bookId)))
  );
  const allQuizPercentages = [
    ...classExams.map((e) => e.percentage),
    ...(isGrade1 && cdcState
      ? cdcState.assessments.map((a) => (a.total > 0 ? Math.round((a.score / a.total) * 100) : 0))
      : []),
  ];
  const avgQuizPercentage =
    allQuizPercentages.length > 0
      ? Math.round(allQuizPercentages.reduce((sum, p) => sum + p, 0) / allQuizPercentages.length)
      : 0;

  const classAssignments = assignments.filter(
    (a) => resolveItemClassroomId(a.classroomId) === classId || (a.bookId && bookIds.has(a.bookId))
  );
  const completedHomework = classAssignments.filter((a) => a.status !== 'assigned').length;
  const pendingHomework = classAssignments.filter((a) => a.status === 'assigned').length;

  const classSessions = studySessions.filter(
    (s) => resolveItemClassroomId(s.classroomId) === classId || (s.bookId && bookIds.has(s.bookId))
  );
  const readingMinutes =
    classSessions.reduce((sum, s) => sum + (s.durationMinutes || 0), 0) +
    classProgress.reduce((sum, rp) => sum + (rp.totalReadingMinutes || 0), 0);

  const readingProgressPercent =
    activeBooks.length > 0 ? Math.round(totalReadPctSum / activeBooks.length) : 0;

  const learningStars =
    (isGrade1 && cdcState ? cdcState.stars : 0) +
    completedChapters * 2 +
    completedHomework * 2 +
    classExams.filter((e) => e.percentage >= 70).length * 3;

  return {
    classroom,
    subjectsCount: classSubjects.length,
    activeSubjectsCount: activeSubjects.length,
    totalBooks: activeBooks.length,
    completedBooks,
    archivedBooks: archivedBooks.length,
    totalChapters,
    completedChapters,
    pendingChapters,
    quizCount: allQuizPercentages.length,
    avgQuizPercentage,
    totalHomework: classAssignments.length,
    completedHomework,
    pendingHomework,
    readingMinutes,
    readingProgressPercent,
    learningStars,
  };
}

export function buildNewClassroomRecord(params: {
  ownerId: string;
  gradeNumber: number;
  name?: string;
  academicYear: string;
  description?: string;
  status?: ClassroomRecord['status'];
  allowStudentViewWhenArchived?: boolean;
}): ClassroomRecord {
  const now = Date.now();
  const grade = clampClassNumber(params.gradeNumber || 1);
  const label = formatClassDisplayName(grade, params.name);
  return {
    id: generateId(`class_g${grade}`),
    ownerId: params.ownerId,
    name: label,
    gradeNumber: grade,
    academicYear: params.academicYear.trim() || '2083 BS (2026-2027)',
    description: params.description?.trim() || `${toNepaliClassLabel(grade)} को व्यक्तिगत अध्ययन कक्षा।`,
    status: params.status || 'active',
    allowStudentViewWhenArchived: Boolean(params.allowStudentViewWhenArchived),
    startedAt: now,
    createdAt: now,
    updatedAt: now,
  };
}
