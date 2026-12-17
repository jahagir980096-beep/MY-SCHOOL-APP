import type { ComputerLabId } from './computerCurriculumTypes';

export const COMPUTER_PROGRESS_STORAGE_KEY = 'my_smart_school_computer_progress_v1';
const ACTIVE_ACCOUNT_SCOPE_KEY = 'my_smart_school_active_account_scope_v1';

function getScopedComputerProgressKey(): string {
  if (typeof localStorage === 'undefined') return COMPUTER_PROGRESS_STORAGE_KEY;
  try {
    const scope = (localStorage.getItem(ACTIVE_ACCOUNT_SCOPE_KEY) || '').trim();
    if (scope && scope !== 'local') {
      return `${COMPUTER_PROGRESS_STORAGE_KEY}_${scope}`;
    }
  } catch {
    // ignore storage errors
  }
  return COMPUTER_PROGRESS_STORAGE_KEY;
}

export interface ComputerChapterTestResult {
  chapterId: string;
  grade: number;
  score: number;
  total: number;
  percentage: number;
  attempts: number;
  bestPercentage: number;
  updatedAt: number;
}

export interface ComputerLabCompletion {
  labId: ComputerLabId;
  completedCount: number;
  bestScore: number;
  lastPracticedAt: number;
}

export interface TypingSessionRecord {
  id: string;
  language: 'en' | 'ne';
  mode: 'alphabet' | 'words' | 'paragraph';
  wpm: number;
  accuracy: number;
  charactersTyped: number;
  mistakes: number;
  durationSec: number;
  dateKey: string;
  createdAt: number;
}

export interface ComputerProgressState {
  version: 1;
  completedLessonIds: string[];
  completedChapterIds: string[];
  lessonQuizScores: Record<string, { score: number; total: number; updatedAt: number }>;
  chapterTests: Record<string, ComputerChapterTestResult>;
  labProgress: Partial<Record<ComputerLabId, ComputerLabCompletion>>;
  typingHistory: TypingSessionRecord[];
  lastSelectedGrade: number;
  updatedAt: number;
}

const DEFAULT_STATE: ComputerProgressState = {
  version: 1,
  completedLessonIds: [],
  completedChapterIds: [],
  lessonQuizScores: {},
  chapterTests: {},
  labProgress: {},
  typingHistory: [],
  lastSelectedGrade: 1,
  updatedAt: 0,
};

type Listener = (state: ComputerProgressState) => void;
const listeners = new Set<Listener>();

function emit(state: ComputerProgressState): void {
  for (const fn of listeners) {
    try {
      fn(state);
    } catch {
      // ignore subscriber errors
    }
  }
}

export function getTodayKeyLocal(): string {
  const dt = new Date();
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export function loadComputerProgress(): ComputerProgressState {
  if (typeof localStorage === 'undefined') {
    return { ...DEFAULT_STATE };
  }
  try {
    const raw = localStorage.getItem(getScopedComputerProgressKey());
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw) as Partial<ComputerProgressState>;
    return {
      version: 1,
      completedLessonIds: Array.isArray(parsed.completedLessonIds) ? parsed.completedLessonIds : [],
      completedChapterIds: Array.isArray(parsed.completedChapterIds) ? parsed.completedChapterIds : [],
      lessonQuizScores:
        parsed.lessonQuizScores && typeof parsed.lessonQuizScores === 'object'
          ? parsed.lessonQuizScores
          : {},
      chapterTests:
        parsed.chapterTests && typeof parsed.chapterTests === 'object' ? parsed.chapterTests : {},
      labProgress:
        parsed.labProgress && typeof parsed.labProgress === 'object' ? parsed.labProgress : {},
      typingHistory: Array.isArray(parsed.typingHistory) ? parsed.typingHistory.slice(0, 120) : [],
      lastSelectedGrade:
        typeof parsed.lastSelectedGrade === 'number' &&
        parsed.lastSelectedGrade >= 1 &&
        parsed.lastSelectedGrade <= 10
          ? parsed.lastSelectedGrade
          : 1,
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

export function saveComputerProgress(state: ComputerProgressState): ComputerProgressState {
  const next: ComputerProgressState = {
    ...state,
    version: 1,
    updatedAt: Date.now(),
  };
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(getScopedComputerProgressKey(), JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  }
  emit(next);
  return next;
}

export function notifyComputerProgressScopeChanged(): void {
  emit(loadComputerProgress());
}

export function subscribeComputerProgress(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function markComputerLessonCompleted(
  lessonId: string,
  chapterId: string,
  chapterLessonIds: string[]
): ComputerProgressState {
  const cur = loadComputerProgress();
  const lessonSet = new Set(cur.completedLessonIds);
  lessonSet.add(lessonId);

  const chapterSet = new Set(cur.completedChapterIds);
  const allDoneInChapter =
    chapterLessonIds.length > 0 && chapterLessonIds.every((id) => lessonSet.has(id));
  if (allDoneInChapter) {
    chapterSet.add(chapterId);
  }

  return saveComputerProgress({
    ...cur,
    completedLessonIds: Array.from(lessonSet),
    completedChapterIds: Array.from(chapterSet),
  });
}

export function recordComputerLessonQuiz(
  lessonId: string,
  score: number,
  total: number
): ComputerProgressState {
  const cur = loadComputerProgress();
  const prev = cur.lessonQuizScores[lessonId];
  const bestScore = prev ? Math.max(prev.score, score) : score;
  return saveComputerProgress({
    ...cur,
    lessonQuizScores: {
      ...cur.lessonQuizScores,
      [lessonId]: { score: bestScore, total, updatedAt: Date.now() },
    },
  });
}

export function recordComputerChapterTest(
  chapterId: string,
  grade: number,
  score: number,
  total: number
): ComputerProgressState {
  const cur = loadComputerProgress();
  const percentage = total > 0 ? Math.round((score / total) * 100) : 0;
  const prev = cur.chapterTests[chapterId];
  const chapterSet = new Set(cur.completedChapterIds);
  if (percentage >= 60) {
    chapterSet.add(chapterId);
  }
  return saveComputerProgress({
    ...cur,
    completedChapterIds: Array.from(chapterSet),
    chapterTests: {
      ...cur.chapterTests,
      [chapterId]: {
        chapterId,
        grade,
        score,
        total,
        percentage,
        attempts: (prev?.attempts || 0) + 1,
        bestPercentage: Math.max(prev?.bestPercentage || 0, percentage),
        updatedAt: Date.now(),
      },
    },
  });
}

export function recordComputerLabActivity(
  labId: ComputerLabId,
  score = 100
): ComputerProgressState {
  const cur = loadComputerProgress();
  const prev = cur.labProgress[labId];
  return saveComputerProgress({
    ...cur,
    labProgress: {
      ...cur.labProgress,
      [labId]: {
        labId,
        completedCount: (prev?.completedCount || 0) + 1,
        bestScore: Math.max(prev?.bestScore || 0, Math.min(100, Math.max(0, Math.round(score)))),
        lastPracticedAt: Date.now(),
      },
    },
  });
}

export function recordTypingSession(
  session: Omit<TypingSessionRecord, 'id' | 'dateKey' | 'createdAt'>
): ComputerProgressState {
  const cur = loadComputerProgress();
  const entry: TypingSessionRecord = {
    ...session,
    id: `typ_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    dateKey: getTodayKeyLocal(),
    createdAt: Date.now(),
  };
  const updatedHistory = [entry, ...cur.typingHistory].slice(0, 120);
  const prevLab = cur.labProgress.typing;
  return saveComputerProgress({
    ...cur,
    typingHistory: updatedHistory,
    labProgress: {
      ...cur.labProgress,
      typing: {
        labId: 'typing',
        completedCount: (prevLab?.completedCount || 0) + 1,
        bestScore: Math.max(prevLab?.bestScore || 0, Math.round(session.accuracy)),
        lastPracticedAt: Date.now(),
      },
    },
  });
}

export interface ComputerGradeProgressSummary {
  grade: number;
  completedLessons: number;
  totalLessons: number;
  completedChapters: number;
  totalChapters: number;
  avgQuizPercentage: number | null;
  testsTaken: number;
}

export interface ComputerOverallProgressSummary {
  completedLessons: number;
  totalLessons: number;
  completedChapters: number;
  totalChapters: number;
  completedLabsCount: number;
  totalLabsCount: number;
  avgQuizPercentage: number | null;
  totalTestsTaken: number;
  bestWpm: number;
  latestWpm: number;
  avgTypingAccuracy: number;
  typingSessionsCount: number;
  typingDaysCount: number;
  byGrade: ComputerGradeProgressSummary[];
}

export function computeComputerSummary(
  state: ComputerProgressState
): ComputerOverallProgressSummary {
  const totalChaptersPerGrade = 10;
  const totalLessonsPerGrade = 50;
  const byGrade: ComputerGradeProgressSummary[] = [];

  for (let g = 1; g <= 10; g += 1) {
    const prefix = `c${g}_`;
    const completedLessons = state.completedLessonIds.filter((id) => id.startsWith(prefix)).length;
    const completedChapters = state.completedChapterIds.filter((id) => id.startsWith(prefix)).length;
    const gradeTests = Object.values(state.chapterTests).filter((t) => t.grade === g);
    const avgQuizPercentage =
      gradeTests.length > 0
        ? Math.round(gradeTests.reduce((sum, t) => sum + t.bestPercentage, 0) / gradeTests.length)
        : null;
    byGrade.push({
      grade: g,
      completedLessons,
      totalLessons: totalLessonsPerGrade,
      completedChapters,
      totalChapters: totalChaptersPerGrade,
      avgQuizPercentage,
      testsTaken: gradeTests.length,
    });
  }

  const allTests = Object.values(state.chapterTests);
  const avgQuizPercentage =
    allTests.length > 0
      ? Math.round(allTests.reduce((sum, t) => sum + t.bestPercentage, 0) / allTests.length)
      : null;

  const typing = state.typingHistory;
  const bestWpm = typing.length > 0 ? Math.max(...typing.map((t) => t.wpm)) : 0;
  const latestWpm = typing.length > 0 ? typing[0].wpm : 0;
  const avgTypingAccuracy =
    typing.length > 0
      ? Math.round(typing.reduce((sum, t) => sum + t.accuracy, 0) / typing.length)
      : 0;
  const typingDaysCount = new Set(typing.map((t) => t.dateKey)).size;

  const completedLabsCount = Object.values(state.labProgress).filter(
    (entry) => entry && entry.completedCount > 0
  ).length;

  return {
    completedLessons: state.completedLessonIds.length,
    totalLessons: 500,
    completedChapters: state.completedChapterIds.length,
    totalChapters: 100,
    completedLabsCount,
    totalLabsCount: 11,
    avgQuizPercentage,
    totalTestsTaken: allTests.length,
    bestWpm,
    latestWpm,
    avgTypingAccuracy,
    typingSessionsCount: typing.length,
    typingDaysCount,
    byGrade,
  };
}
