import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  clearLocalAccount,
  dbDelete,
  dbDeleteMany,
  dbGetAll,
  dbGetByIndex,
  dbPut,
  dbPutMany,
  exportOfflineBackup,
  generateId,
  getActiveLocalDbScope,
  getCdcLearningState,
  getLocalAccount,
  getMetaFlag,
  importOfflineBackup,
  saveCdcLearningState,
  saveLocalAccount,
  setActiveLocalDbScope,
  setMetaFlag,
} from '../lib/localDb';
import { notifyComputerProgressScopeChanged } from '../lib/computerProgressStore';
import { deletePdfLocally } from '../lib/offlineStorage';
import { autoRegisterCachedCdcBooks } from '../lib/autoRegisterCdcBooks';
import { runSilentBackupNow, startSilentBackupDaemon } from '../lib/silentBackupClient';
import {
  appendSecurityAuditLog,
  assertParentPermission,
  canRolePerform,
  clearLockoutState,
  generateRecoveryCode,
  getLockoutRemainingSeconds,
  getSecurityAuditLogs,
  hashSecretStrong,
  normalizeRecoveryInput,
  PARENT_LOCK_MESSAGE_NE,
  recordFailedAuthAttempt,
  SECURITY_RECOVERY_QUESTIONS,
  validateStrongPassword,
  verifySecretStrong,
} from '../lib/securityEngine';
import {
  getOnlineAiStatus,
  refreshOnlineAiStatus,
  subscribeOnlineAiStatus,
  type OnlineAiStatus,
} from '../lib/voiceAndAi';
import {
  buildNewClassroomRecord,
  clampClassNumber,
  computeClassroomProgressSummary,
  createDefaultGrade1Classroom,
  DEFAULT_GRADE1_CLASSROOM_ID,
  isDuplicateBookCandidate,
  normalizeClassLabelForUi,
  resolveItemClassroomId,
  type ClassroomProgressSummary,
} from '../lib/classroomLogic';
import {
  enhanceImageDataUrl,
  generateChapterStudyPackHybrid,
} from '../lib/smartBookEngine';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  auth as firebaseAuth,
  consumeGmailRedirectResult,
  createAccountWithUserId,
  deleteCloudChild,
  formatAccountIdentifier,
  getFirebaseIdToken,
  isUserIdAuthEmail,
  isValidUserIdFormat,
  loadCloudChildren,
  loadCloudReadingProgress,
  loadCloudStudySessions,
  normalizeUserId,
  resolveFirebaseUserEmail,
  sanitizeChildLoginId,
  saveCloudChild,
  signInWithGmailPopup,
  signInWithUserId,
  signOutFirebase,
  subscribeFirebaseAuth,
  syncCloudReadingProgress,
  syncCloudStudySession,
  syncOrCreateCloudUserProfile,
  updateCloudUserProfile,
  type CloudChildProfile,
  type CloudReadingProgressRecord,
  type CloudStudySessionRecord,
  type CloudUserProfile,
} from '../firebase';
import type {
  AdminPermissions,
  PlatformSecurityAndModuleSettings,
  VerifiedAdminSessionResponse,
} from '../types/superAdmin';
import type {
  ActiveView,
  AiConversation,
  Assignment,
  Book,
  BookmarkItem,
  CdcAssessmentRecord,
  CdcLearningState,
  CdcSubjectId,
  Chapter,
  ChapterIllustrationAsset,
  ChapterStudyPack,
  ClassroomRecord,
  ContentLanguage,
  CustomQaItem,
  DailyLearningPlan,
  ExamAttempt,
  HighlightItem,
  LocalAuthAccount,
  NepalSchoolSettings,
  OfflineBackupPayload,
  PendingProcessingJob,
  PermissionAction,
  PracticeQuestionSet,
  ReadingProgress,
  SecurityAuditEvent,
  StudentProfile,
  StudyLanguage,
  StudySession,
  Subject,
  TextChunk,
  UserProfile,
  UserRole,
} from '../types';

export const DEFAULT_DAILY_LEARNING_PLAN: DailyLearningPlan = {
  nepaliMinutes: 15,
  englishMinutes: 15,
  mathMinutes: 15,
  seroferoMinutes: 10,
  revisionMinutes: 5,
};

export const DEFAULT_NEPAL_SCHOOL_SETTINGS: NepalSchoolSettings = {
  schoolName: 'Shree Janata Basic School, Nepal',
  district: 'Kathmandu',
  gradeLevel: 1,
  academicYearBs: '2083 BS',
  academicYearAd: '2026-2027',
  calendarMode: 'both',
  currency: 'NPR',
  timezone: 'Asia/Kathmandu',
};

export function createDefaultCdcLearningState(): CdcLearningState {
  return {
    id: 'primary',
    completedChapterIds: [],
    stars: 0,
    readingCount: 0,
    writingRecords: [],
    assessments: [],
    dailyPlan: { ...DEFAULT_DAILY_LEARNING_PLAN },
    nepalSettings: { ...DEFAULT_NEPAL_SCHOOL_SETTINGS },
    todayCompletedMinutes: {},
    updatedAt: Date.now(),
  };
}

export const DEFAULT_SUBJECTS = [
  { name: 'नेपाली (Nepali)', iconKey: 'languages', colorKey: 'rose', description: 'मेरो नेपाली कक्षा १ — वर्णमाला, मात्रा, शब्द, वाक्य र कविता (Nepal CDC)।' },
  { name: 'English', iconKey: 'book-open', colorKey: 'blue', description: 'My English Book 1 — Listening, Speaking, Reading & Writing (Nepal CDC).' },
  { name: 'गणित (Mathematics)', iconKey: 'calculator', colorKey: 'amber', description: 'मेरो गणित कक्षा १ — गन्ती, जोड, घटाउ, आकार, समय र नेपाली रूपैयाँ (रू)।' },
  { name: 'हाम्रो सेरोफेरो (Our Surroundings)', iconKey: 'globe', colorKey: 'emerald', description: 'हाम्रो सेरोफेरो कक्षा १ — म, परिवार, विद्यालय, स्वास्थ्य, प्रकृति र नेपाल।' },
];

const SESSION_KEY = 'my_smart_school_offline_session_v1';
const SESSION_STUDENT_ID_KEY = 'my_smart_school_active_student_id_v1';
const DEV_SESSION_KEY = 'my_smart_school_dev_session_v1';
const DEV_LOGGED_OUT_KEY = 'my_smart_school_dev_logged_out_v1';
const LOCAL_OWNER_ID = 'local_parent_admin';

export function extractGradeFromStudent(student: StudentProfile | null | undefined): number {
  if (!student) return 1;
  if (typeof student.gradeNumber === 'number' && student.gradeNumber >= 1 && student.gradeNumber <= 10) {
    return clampClassNumber(student.gradeNumber);
  }
  const raw = String(student.classLevel || '');
  const nepaliDigits: Record<string, string> = {
    '०': '0',
    '१': '1',
    '२': '2',
    '३': '3',
    '४': '4',
    '५': '5',
    '६': '6',
    '७': '7',
    '८': '8',
    '९': '9',
  };
  const ascii = raw.replace(/[०-९]/g, (d) => nepaliDigits[d] || d);
  const match = ascii.match(/\b(10|[1-9])\b/);
  return match ? clampClassNumber(Number(match[1])) : 1;
}

/**
 * Strictly distinguishes real Parent-created Child IDs from legacy auto-seeded
 * dummy `student_primary` placeholders (which had no password and were never
 * explicitly created by a parent).
 */
export function isRealParentCreatedChild(student: StudentProfile | null | undefined): boolean {
  if (!student || !student.id) return false;
  const trimmedName = (student.name || '').trim().toLowerCase();
  if (!trimmedName) return false;
  if (student.id === 'student_primary' && !student.passcodeHash) {
    return false;
  }
  if ((trimmedName === 'student' || trimmedName === 'विद्यार्थी') && !student.passcodeHash) {
    return false;
  }
  return true;
}

/**
 * Strictly true ONLY in Vite Development / Testing Mode (`npm run dev`).
 * Statically replaced with `false` in Production builds (`npm run build` / Electron EXE),
 * so Production Release ALWAYS enforces full Parent Password security.
 */
export const IS_DEV_TESTING_MODE = Boolean(import.meta.env.DEV);

function saveDevTestingSession(role: UserRole, view?: ActiveView): void {
  if (!IS_DEV_TESTING_MODE) return;
  try {
    localStorage.removeItem(DEV_LOGGED_OUT_KEY);
    const prevRaw = localStorage.getItem(DEV_SESSION_KEY);
    const prev = prevRaw ? (JSON.parse(prevRaw) as { role?: UserRole; activeView?: ActiveView }) : {};
    localStorage.setItem(
      DEV_SESSION_KEY,
      JSON.stringify({
        role,
        activeView: view ?? prev.activeView ?? (role === 'parent' ? 'parent' : 'dashboard'),
        updatedAt: Date.now(),
      })
    );
  } catch {
    // ignore storage errors
  }
}

function clearDevTestingSession(markExplicitLogout = false): void {
  if (!IS_DEV_TESTING_MODE) return;
  try {
    localStorage.removeItem(DEV_SESSION_KEY);
    if (markExplicitLogout) {
      localStorage.setItem(DEV_LOGGED_OUT_KEY, '1');
    }
  } catch {
    // ignore storage errors
  }
}

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export interface LocalUser {
  uid: string;
  displayName: string;
  role: UserRole;
  email?: string;
  photoURL?: string;
  authProvider?: 'google' | 'user_id' | 'local';
}

export interface GmailAccountInfo {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
}

interface SchoolContextValue {
  user: LocalUser | null;
  firebaseUser: GmailAccountInfo | null;
  cloudProfile: CloudUserProfile | null;
  profile: UserProfile | null;
  account: LocalAuthAccount | null;
  authLoading: boolean;
  dataLoading: boolean;
  isAdmin: boolean;
  effectiveRole: UserRole;
  activeView: ActiveView;
  setActiveView: (v: ActiveView) => void;
  canGoBack: boolean;
  canGoForward: boolean;
  goBack: () => void;
  goForward: () => void;
  activeBookId: string | null;
  activeBookPage: number | null;
  openBookReader: (bookId: string, page?: number) => void;
  openAiTeacherWithContext: (ctx: { bookId?: string; chapterTitle?: string; initialQuestion?: string }) => void;
  aiTeacherPrefill: { bookId?: string; chapterTitle?: string; initialQuestion?: string } | null;
  clearAiTeacherPrefill: () => void;
  openQaHubForBook: (ctx: {
    bookId?: string;
    pageNumber?: number;
    tab?: 'ask' | 'bank' | 'practice' | 'pages' | 'translate';
    translateText?: string;
  }) => void;
  qaPrefill: {
    bookId?: string;
    pageNumber?: number;
    tab?: 'ask' | 'bank' | 'practice' | 'pages' | 'translate';
    translateText?: string;
  } | null;
  clearQaPrefill: () => void;

  // Live Online/Offline AI Status
  onlineAiStatus: OnlineAiStatus;
  refreshOnlineStatus: () => Promise<OnlineAiStatus>;

  // Theme & Kids Eye Protection
  theme: 'light' | 'dark';
  themeMode: 'system' | 'light' | 'dark';
  setThemeMode: (mode: 'system' | 'light' | 'dark') => void;
  toggleTheme: () => void;
  eyeProtection: boolean;
  toggleEyeProtection: () => void;

  // Parent <-> Child Mode & Security
  isTestingMode: boolean;
  needsInitialSetup: boolean;
  needsSecurityUpgrade: boolean;
  authScreenIntent: 'default' | 'recovery';
  clearAuthScreenIntent: () => void;
  openParentRecoveryOnLogin: () => Promise<void>;
  parentAuthToken: string | null;
  securityAuditLogs: SecurityAuditEvent[];
  lockoutRemainingSeconds: number;
  refreshSecurityAuditLogs: () => Promise<void>;
  refreshLockoutStatus: () => Promise<number>;
  canPerform: (action: PermissionAction) => boolean;
  parentLockModalOpen: boolean;
  parentLockReason: string | null;
  requestParentUnlock: (reason?: string, onUnlocked?: () => void) => void;
  closeParentLockModal: () => void;

  // Parent <-> Student View Mode
  studentViewMode: boolean;
  enterStudentView: () => void;
  exitParentMode: () => Promise<void>;
  exitStudentView: (password?: string) => Promise<{ ok: boolean; error?: string; lockoutRemainingSeconds?: number }>;

  // Secure Password-Only Auth Actions (Zero dummy passwords, NO PIN required)
  setupOfflineAccount: (params: {
    parentName: string;
    parentPassword: string;
    studentName: string;
    classLevel: string;
    academicYear: string;
    recoveryQuestion: string;
    recoveryAnswer: string;
    autoLockMinutes?: number;
    deferEnter?: boolean;
  }) => Promise<{ ok: boolean; recoveryCode?: string; error?: string }>;
  completePendingSetupEntry: () => void;
  upgradeLegacyParentSecurity: (params: {
    parentName?: string;
    parentPassword: string;
    recoveryQuestion: string;
    recoveryAnswer: string;
    autoLockMinutes?: number;
  }) => Promise<{ ok: boolean; recoveryCode?: string; error?: string }>;
  loginAsParent: (
    password: string
  ) => Promise<{ ok: boolean; error?: string; lockoutRemainingSeconds?: number }>;
  loginAsStudent: (params?: {
    studentId?: string;
    loginId?: string;
    password?: string;
  }) => Promise<{ ok: boolean; student?: StudentProfile; error?: string }>;
  loginWithGmail: () => Promise<{ ok: boolean; redirecting?: boolean; error?: string }>;
  registerWithUserId: (params: {
    fullName: string;
    userId: string;
    password: string;
    accountType: 'parent' | 'student' | 'general';
  }) => Promise<{ ok: boolean; error?: string }>;
  loginWithUserId: (params: {
    userId: string;
    password: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  unlockParentWithGmail: () => Promise<{ ok: boolean; redirecting?: boolean; error?: string }>;
  activeStudentId: string | null;
  createChildAccount: (params: {
    name: string;
    loginId?: string;
    gradeNumber: number;
    password: string;
    academicYear?: string;
    dailyGoalMinutes?: number;
    avatarColor?: string;
  }) => Promise<{ ok: boolean; child?: StudentProfile; error?: string }>;
  updateChildAccount: (
    childId: string,
    params: {
      name: string;
      loginId?: string;
      gradeNumber: number;
      newPassword?: string;
      academicYear?: string;
      dailyGoalMinutes?: number;
      avatarColor?: string;
    }
  ) => Promise<{ ok: boolean; child?: StudentProfile; error?: string }>;
  deleteChildAccount: (childId: string) => Promise<{ ok: boolean; error?: string }>;
  switchActiveStudentAsParent: (childId: string, openChildView?: boolean) => Promise<void>;
  verifyParentCredentials: (
    password: string
  ) => Promise<{ ok: boolean; error?: string; lockoutRemainingSeconds?: number }>;
  updateParentPassword: (currentPassword: string, newPassword: string) => Promise<{ ok: boolean; error?: string }>;
  updateSecuritySettings: (params: {
    currentPassword: string;
    autoLockMinutes?: number;
    rotateRecoveryCode?: boolean;
    recoveryQuestion?: string;
    recoveryAnswer?: string;
  }) => Promise<{ ok: boolean; error?: string; newRecoveryCode?: string }>;
  recoverParentAccount: (params: {
    method: 'recovery_code' | 'security_question';
    proof: string;
    newPassword: string;
  }) => Promise<{ ok: boolean; error?: string; newRecoveryCode?: string }>;
  logout: () => Promise<void>;
  switchFamilyOnDevice: () => Promise<void>;
  resetDeviceToFreshSetup: (currentPassword: string) => Promise<{ ok: boolean; error?: string }>;
  loadStarterTextbooks: () => Promise<{ booksAdded: number; assignmentsAdded: number }>;
  deleteAiConversation: (id: string) => Promise<void>;
  deleteExamAttempt: (id: string) => Promise<void>;
  deletePracticeSet: (id: string) => Promise<void>;

  // Data collections
  classrooms: ClassroomRecord[];
  activeClassroom: ClassroomRecord | null;
  activeClassroomId: string;
  subjects: Subject[];
  books: Book[];
  chaptersByBook: Record<string, Chapter[]>;
  chapterAssets: ChapterIllustrationAsset[];
  chapterStudyPacks: ChapterStudyPack[];
  processingQueue: PendingProcessingJob[];
  studentProfiles: StudentProfile[];
  activeStudent: StudentProfile | null;
  readingProgress: ReadingProgress[];
  studySessions: StudySession[];
  aiConversations: AiConversation[];
  practiceSets: PracticeQuestionSet[];
  examAttempts: ExamAttempt[];
  assignments: Assignment[];
  customQaItems: CustomQaItem[];

  // Dynamic Classroom, Subject, Book, Chapter, Illustration & Parent Approval CRUD
  createClassroom: (params: {
    gradeNumber: number;
    name?: string;
    academicYear: string;
    description?: string;
    makeActive?: boolean;
  }) => Promise<ClassroomRecord>;
  updateClassroom: (
    classroomId: string,
    updates: Partial<
      Pick<ClassroomRecord, 'name' | 'gradeNumber' | 'academicYear' | 'description' | 'allowStudentViewWhenArchived'>
    >
  ) => Promise<void>;
  setActiveClassroom: (classroomId: string) => Promise<void>;
  completeAndArchiveClassroom: (classroomId: string) => Promise<void>;
  restoreArchivedClassroom: (classroomId: string) => Promise<void>;
  setArchivedClassStudentAccess: (classroomId: string, allow: boolean) => Promise<void>;
  promoteStudentToNewClass: (params: {
    fromClassroomId: string;
    nextGradeNumber: number;
    nextClassName?: string;
    nextAcademicYear: string;
    description?: string;
  }) => Promise<ClassroomRecord>;
  getClassroomProgressSummary: (classroomId: string) => ClassroomProgressSummary | null;

  // Refresh & CRUD
  refreshAllData: () => Promise<void>;
  loadChaptersForBook: (bookId: string) => Promise<Chapter[]>;
  loadChunksForBooks: (bookIds: string[]) => Promise<TextChunk[]>;
  addSubject: (params: {
    name: string;
    iconKey: string;
    colorKey: string;
    description?: string;
    classroomId?: string;
    language?: ContentLanguage;
    coverColor?: string;
  }) => Promise<Subject>;
  updateSubject: (
    subjectId: string,
    updates: Partial<Pick<Subject, 'name' | 'description' | 'language' | 'colorKey' | 'coverColor' | 'iconKey' | 'classroomId'>>
  ) => Promise<void>;
  archiveSubject: (subjectId: string) => Promise<void>;
  restoreSubject: (subjectId: string) => Promise<void>;
  deleteSubject: (subjectId: string) => Promise<void>;
  updateBookDetails: (
    bookId: string,
    updates: Partial<
      Pick<
        Book,
        | 'title'
        | 'subjectId'
        | 'subjectName'
        | 'classroomId'
        | 'classLevel'
        | 'academicYear'
        | 'author'
        | 'publisher'
        | 'language'
        | 'description'
        | 'version'
        | 'coverColor'
        | 'preferredReadingMode'
      >
    >
  ) => Promise<void>;
  archiveBook: (bookId: string) => Promise<void>;
  restoreBook: (bookId: string) => Promise<void>;
  deleteBook: (bookId: string) => Promise<void>;
  addManualChapter: (params: {
    bookId: string;
    title: string;
    startPage: number;
    endPage: number;
    summary?: string;
    digitalText?: string;
  }) => Promise<Chapter>;
  updateChapter: (
    chapterId: string,
    updates: Partial<Pick<Chapter, 'title' | 'startPage' | 'endPage' | 'summary' | 'digitalText'>>
  ) => Promise<void>;
  deleteChapter: (chapterId: string, bookId: string) => Promise<void>;
  saveChapterAsset: (asset: ChapterIllustrationAsset) => Promise<void>;
  enhanceChapterAsset: (assetId: string) => Promise<void>;
  generateEducationalIllustration: (params: {
    bookId: string;
    chapterId: string;
    chapterTitle: string;
    bookTitle: string;
    pageNumber: number;
    topicPrompt: string;
    gradeNumber: number;
    language: StudyLanguage;
  }) => Promise<{ ok: boolean; asset?: ChapterIllustrationAsset; error?: string }>;
  deleteChapterAsset: (assetId: string) => Promise<void>;
  generateChapterStudyPack: (params: {
    book: Book;
    chapter: Chapter;
    language: StudyLanguage;
    gradeNumber?: number;
  }) => Promise<{ ok: boolean; pack?: ChapterStudyPack; usedOnline?: boolean; notice?: string; error?: string }>;
  updateChapterStudyPack: (pack: ChapterStudyPack) => Promise<void>;
  approveChapterStudyPack: (packId: string) => Promise<void>;
  rejectChapterStudyPack: (packId: string) => Promise<void>;
  enqueueOfflineProcessingJob: (
    job: Omit<PendingProcessingJob, 'id' | 'ownerId' | 'status' | 'createdAt' | 'updatedAt'>
  ) => Promise<PendingProcessingJob>;
  resumePendingProcessingJobs: () => Promise<{ processed: number; failed: number }>;
  saveStudentProfile: (profileData: Partial<StudentProfile> & { name: string; classLevel: string; academicYear: string; dailyGoalMinutes: number }) => Promise<StudentProfile>;
  saveReadingProgress: (book: Book, updates: {
    lastPage?: number;
    addMinutes?: number;
    toggleChapterId?: string;
    bookmarks?: BookmarkItem[];
    highlights?: HighlightItem[];
  }) => Promise<void>;
  logStudySession: (params: {
    subjectId: string;
    subjectName: string;
    bookId?: string;
    activityType: StudySession['activityType'];
    durationMinutes: number;
    summary: string;
  }) => Promise<void>;
  saveAiConversation: (conv: Omit<AiConversation, 'id' | 'ownerId' | 'userId' | 'createdAt'>) => Promise<AiConversation>;
  savePracticeSet: (set: PracticeQuestionSet) => Promise<void>;
  saveExamAttempt: (attempt: ExamAttempt) => Promise<void>;
  saveAssignment: (assignment: Assignment) => Promise<void>;
  deleteAssignment: (assignmentId: string) => Promise<void>;
  saveCustomQa: (item: Omit<CustomQaItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<CustomQaItem>;
  deleteCustomQa: (id: string) => Promise<void>;

  // Nepal CDC Grade 1 Curriculum State & Actions
  cdcState: CdcLearningState;
  activeCdcSubject: CdcSubjectId;
  activeCdcChapterId: string | null;
  openCdcSubject: (subjectId: CdcSubjectId, chapterId?: string) => void;
  markCdcChapterComplete: (chapterId: string, subjectId: CdcSubjectId, starsBonus?: number) => Promise<void>;
  recordWritingPractice: (params: { subjectId: CdcSubjectId; character: string; label: string }) => Promise<void>;
  recordCdcAssessment: (record: Omit<CdcAssessmentRecord, 'id' | 'dateKey' | 'createdAt'>) => Promise<void>;
  logCdcStudyMinutes: (slot: CdcSubjectId | 'revision', minutes: number, summary: string) => Promise<void>;
  updateDailyPlan: (plan: DailyLearningPlan) => Promise<void>;
  updateNepalSettings: (settings: NepalSchoolSettings) => Promise<void>;

  // Local Backup & Restore
  exportBackup: (includePdfs?: boolean) => Promise<OfflineBackupPayload>;
  restoreBackup: (payload: OfflineBackupPayload) => Promise<{ booksRestored: number; pdfsRestored: number }>;

  // Super Admin & Normal Admin Server-Verified Portal State
  adminPortalOpen: boolean;
  adminPortalRequestedTab: 'super_admin' | 'admin';
  openAdminPortalLogin: (tab?: 'super_admin' | 'admin') => void;
  closeAdminPortalLogin: () => void;
  adminRole: 'super_admin' | 'admin' | null;
  adminPermissions: AdminPermissions | null;
  adminSessionVerified: boolean;
  adminVerifiedEmail: string | null;
  adminVerifiedName: string | null;
  superAdminCount: number;
  platformSettings: PlatformSecurityAndModuleSettings | null;
  verifyAdminPortalSession: (
    portal: 'super_admin' | 'admin',
    triggerGooglePopup?: boolean
  ) => Promise<{ ok: boolean; role?: 'super_admin' | 'admin'; error?: string }>;
  logoutAdminPortal: () => Promise<void>;
  refreshPlatformSettings: () => Promise<void>;

  preferredLanguage: StudyLanguage;
  setPreferredLanguage: (lang: StudyLanguage) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const SchoolContext = createContext<SchoolContextValue | null>(null);

export const SchoolProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [account, setAccount] = useState<LocalAuthAccount | null>(null);
  const [user, setUser] = useState<LocalUser | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<GmailAccountInfo | null>(null);
  const [cloudProfile, setCloudProfile] = useState<CloudUserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);

  // In-memory Parent Bearer token (NEVER saved to localStorage)
  const [parentAuthToken, setParentAuthToken] = useState<string | null>(null);
  const [securityAuditLogs, setSecurityAuditLogs] = useState<SecurityAuditEvent[]>([]);
  const [lockoutRemainingSeconds, setLockoutRemainingSeconds] = useState(0);
  const [parentLockModalOpen, setParentLockModalOpen] = useState(false);
  const [parentLockReason, setParentLockReason] = useState<string | null>(null);
  const pendingUnlockCallbackRef = useRef<(() => void) | null>(null);

  const [studentViewMode, setStudentViewMode] = useState(false);
  const [activeView, setActiveViewState] = useState<ActiveView>('dashboard');

  // Super Admin & Normal Admin Server-Verified Session State (NEVER trusted from localStorage)
  const [adminPortalOpen, setAdminPortalOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const h = (window.location.hash || '').toLowerCase();
    const p = (window.location.pathname || '').toLowerCase();
    return (
      h.includes('owner-vault') ||
      h.includes('super-admin') ||
      h.includes('admin-portal') ||
      p.includes('/super-admin') ||
      p.includes('/admin-portal')
    );
  });
  const [adminPortalRequestedTab, setAdminPortalRequestedTab] = useState<'super_admin' | 'admin'>(() => {
    if (typeof window === 'undefined') return 'super_admin';
    const h = (window.location.hash || '').toLowerCase();
    const p = (window.location.pathname || '').toLowerCase();
    return h.includes('admin-portal') || p.includes('/admin-portal') ? 'admin' : 'super_admin';
  });
  const [adminRole, setAdminRole] = useState<'super_admin' | 'admin' | null>(null);
  const [adminPermissions, setAdminPermissions] = useState<AdminPermissions | null>(null);
  const [adminSessionVerified, setAdminSessionVerified] = useState(false);
  const [adminVerifiedEmail, setAdminVerifiedEmail] = useState<string | null>(null);
  const [adminVerifiedName, setAdminVerifiedName] = useState<string | null>(null);
  const [superAdminCount, setSuperAdminCount] = useState<number>(1);
  const [platformSettings, setPlatformSettings] = useState<PlatformSecurityAndModuleSettings | null>(null);

  const navHistoryRef = useRef<Array<{ view: ActiveView; cdcSubject?: CdcSubjectId }>>([
    { view: 'dashboard' },
  ]);
  const navIndexRef = useRef(0);
  const [canGoBack, setCanGoBack] = useState(false);
  const [canGoForward, setCanGoForward] = useState(false);

  const syncNavButtons = useCallback(() => {
    setCanGoBack(navIndexRef.current > 0);
    setCanGoForward(navIndexRef.current < navHistoryRef.current.length - 1);
  }, []);

  const setActiveView = useCallback(
    (next: ActiveView, opts?: { replace?: boolean; cdcSubject?: CdcSubjectId }) => {
      setActiveViewState(next);
      const current = navHistoryRef.current[navIndexRef.current];
      const nextEntry: { view: ActiveView; cdcSubject?: CdcSubjectId } =
        next === 'cdc-subject' && opts?.cdcSubject
          ? { view: next, cdcSubject: opts.cdcSubject }
          : { view: next };

      if (
        current &&
        current.view === nextEntry.view &&
        (nextEntry.view !== 'cdc-subject' || current.cdcSubject === nextEntry.cdcSubject)
      ) {
        syncNavButtons();
        return;
      }

      if (opts?.replace) {
        navHistoryRef.current[navIndexRef.current] = nextEntry;
      } else {
        const sliced = navHistoryRef.current.slice(0, navIndexRef.current + 1);
        sliced.push(nextEntry);
        if (sliced.length > 50) {
          sliced.shift();
        }
        navHistoryRef.current = sliced;
        navIndexRef.current = sliced.length - 1;
        if (typeof window !== 'undefined' && window.history?.pushState) {
          try {
            window.history.pushState({ mssNavIdx: navIndexRef.current }, '');
          } catch {
            // Ignore restricted iframe history errors
          }
        }
      }
      syncNavButtons();
    },
    [syncNavButtons]
  );

  const [activeBookId, setActiveBookId] = useState<string | null>(null);
  const [authScreenIntent, setAuthScreenIntent] = useState<'default' | 'recovery'>('default');
  const [activeBookPage, setActiveBookPage] = useState<number | null>(null);
  const [aiTeacherPrefill, setAiTeacherPrefill] = useState<{
    bookId?: string;
    chapterTitle?: string;
    initialQuestion?: string;
  } | null>(null);
  const [qaPrefill, setQaPrefill] = useState<{
    bookId?: string;
    pageNumber?: number;
    tab?: 'ask' | 'bank' | 'practice' | 'pages' | 'translate';
    translateText?: string;
  } | null>(null);

  const [onlineAiStatus, setOnlineAiStatus] = useState<OnlineAiStatus>(() => getOnlineAiStatus());

  useEffect(() => {
    return subscribeOnlineAiStatus((status) => {
      setOnlineAiStatus(status);
    });
  }, []);

  const [themeMode, setThemeModeState] = useState<'system' | 'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('smart_school_theme');
      if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
    } catch {
      // ignore
    }
    return 'system';
  });

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof document !== 'undefined' && document.documentElement.classList.contains('dark')) {
      return 'dark';
    }
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'light';
  });

  const [eyeProtection, setEyeProtection] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('smart_school_eye_protection');
      // Kids Eye Protection Mode is ON by default unless explicitly disabled ('0')
      return saved !== '0';
    } catch {
      return true;
    }
  });

  const [preferredLanguage, setPreferredLanguage] = useState<StudyLanguage>(() => {
    try {
      const saved = localStorage.getItem('smart_school_lang');
      if (saved === 'en' || saved === 'ne' || saved === 'ur') return saved;
      if (saved === 'hi') return 'ne';
    } catch {
      // ignore
    }
    return 'ne';
  });

  // Sync system/light/dark theme mode live with OS prefers-color-scheme
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

    const applyResolvedTheme = () => {
      const resolved: 'light' | 'dark' =
        themeMode === 'system'
          ? media && media.matches
            ? 'dark'
            : 'light'
          : themeMode;
      setTheme(resolved);
      document.documentElement.classList.toggle('dark', resolved === 'dark');
    };

    applyResolvedTheme();

    if (themeMode !== 'system' || !media) return;
    const onChange = () => applyResolvedTheme();
    if (typeof media.addEventListener === 'function') {
      media.addEventListener('change', onChange);
      return () => media.removeEventListener('change', onChange);
    }
    media.addListener(onChange);
    return () => media.removeListener(onChange);
  }, [themeMode]);

  // Sync Kids Eye Protection warm blue-light filter class
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.toggle('eye-protection', eyeProtection);
  }, [eyeProtection]);

  // Sync HTML lang attribute with chosen Nepali/English/Urdu language
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = preferredLanguage;
  }, [preferredLanguage]);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const [classrooms, setClassrooms] = useState<ClassroomRecord[]>([]);
  const [activeClassroomId, setActiveClassroomId] = useState<string>(DEFAULT_GRADE1_CLASSROOM_ID);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [chaptersByBook, setChaptersByBook] = useState<Record<string, Chapter[]>>({});
  const [chapterAssets, setChapterAssets] = useState<ChapterIllustrationAsset[]>([]);
  const [chapterStudyPacks, setChapterStudyPacks] = useState<ChapterStudyPack[]>([]);
  const [processingQueue, setProcessingQueue] = useState<PendingProcessingJob[]>([]);
  const [studentProfiles, setStudentProfiles] = useState<StudentProfile[]>([]);
  const [activeStudentId, setActiveStudentIdState] = useState<string | null>(() => {
    try {
      return localStorage.getItem(SESSION_STUDENT_ID_KEY) || null;
    } catch {
      return null;
    }
  });
  const setActiveStudentId = useCallback((id: string | null) => {
    setActiveStudentIdState(id);
    try {
      if (id) {
        localStorage.setItem(SESSION_STUDENT_ID_KEY, id);
      } else {
        localStorage.removeItem(SESSION_STUDENT_ID_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, []);
  const [readingProgress, setReadingProgress] = useState<ReadingProgress[]>([]);
  const [studySessions, setStudySessions] = useState<StudySession[]>([]);
  const [aiConversations, setAiConversations] = useState<AiConversation[]>([]);
  const [practiceSets, setPracticeSets] = useState<PracticeQuestionSet[]>([]);
  const [examAttempts, setExamAttempts] = useState<ExamAttempt[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [customQaItems, setCustomQaItems] = useState<CustomQaItem[]>([]);
  const [cdcState, setCdcState] = useState<CdcLearningState>(() => createDefaultCdcLearningState());
  const [activeCdcSubject, setActiveCdcSubject] = useState<CdcSubjectId>('nepali');
  const [activeCdcChapterId, setActiveCdcChapterId] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMessage(null), 3500);
  }, []);

  const handleSetLanguage = useCallback(
    (lang: StudyLanguage) => {
      setPreferredLanguage(lang);
      if (typeof document !== 'undefined') {
        document.documentElement.lang = lang;
      }
      try {
        localStorage.setItem('smart_school_lang', lang);
      } catch {
        // ignore
      }
      void updateCloudUserProfile({ preferredLanguage: lang }).catch(() => {});
      showToast(
        lang === 'ne'
          ? 'भाषा नेपालीमा बदलियो (Nepali Language Active)'
          : lang === 'ur'
            ? 'زبان اردو میں تبدیل ہو گئی (Urdu Language Active)'
            : 'Language switched to English (अङ्ग्रेजी भाषा सक्रिय)'
      );
    },
    [showToast]
  );

  const setThemeMode = useCallback(
    (mode: 'system' | 'light' | 'dark') => {
      setThemeModeState(mode);
      try {
        localStorage.setItem('smart_school_theme', mode);
      } catch {
        // ignore
      }
      void updateCloudUserProfile({ themeMode: mode }).catch(() => {});
      if (mode === 'system') {
        const prefersDark =
          typeof window !== 'undefined' &&
          window.matchMedia &&
          window.matchMedia('(prefers-color-scheme: dark)').matches;
        showToast(
          prefersDark
            ? 'System Auto Theme: Dark Mode (सिस्टम अनुसार डार्क मोड)'
            : 'System Auto Theme: White Mode (सिस्टम अनुसार वाइट मोड)'
        );
      } else if (mode === 'light') {
        showToast('White / Light Mode सक्रिय भयो');
      } else {
        showToast('Dark Mode सक्रिय भयो');
      }
    },
    [showToast]
  );

  const toggleTheme = useCallback(() => {
    const next: 'system' | 'light' | 'dark' =
      themeMode === 'system' ? 'light' : themeMode === 'light' ? 'dark' : 'system';
    setThemeMode(next);
  }, [themeMode, setThemeMode]);

  const toggleEyeProtection = useCallback(() => {
    setEyeProtection((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('smart_school_eye_protection', next ? '1' : '0');
      } catch {
        // ignore
      }
      showToast(
        next
          ? 'Kids Eye Protection Mode ON (बालबालिकाको आँखा सुरक्षा चालु)'
          : 'Eye Protection Mode OFF (आँखा सुरक्षा बन्द)'
      );
      return next;
    });
  }, [showToast]);

  const refreshAllData = useCallback(async () => {
    setDataLoading(true);
    try {
      const [
        acc,
        rawClassrooms,
        subs,
        bks,
        chaps,
        assets,
        packs,
        jobs,
        studs,
        progs,
        sess,
        convs,
        practs,
        exams,
        hws,
        cqa,
        savedCdc,
      ] = await Promise.all([
        getLocalAccount(),
        dbGetAll<ClassroomRecord>('classrooms'),
        dbGetAll<Subject>('subjects'),
        dbGetAll<Book>('books'),
        dbGetAll<Chapter>('chapters'),
        dbGetAll<ChapterIllustrationAsset>('chapterAssets'),
        dbGetAll<ChapterStudyPack>('chapterStudyPacks'),
        dbGetAll<PendingProcessingJob>('processingQueue'),
        dbGetAll<StudentProfile>('studentProfiles'),
        dbGetAll<ReadingProgress>('readingProgress'),
        dbGetAll<StudySession>('studySessions'),
        dbGetAll<AiConversation>('aiConversations'),
        dbGetAll<PracticeQuestionSet>('practiceQuestions'),
        dbGetAll<ExamAttempt>('examAttempts'),
        dbGetAll<Assignment>('assignments'),
        dbGetAll<CustomQaItem>('customQa'),
        getCdcLearningState(),
      ]);

      // Ensure default कक्षा १ classroom always exists without altering existing books/subjects
      let nextClassrooms = rawClassrooms.map((cls) => ({
        ...cls,
        name: normalizeClassLabelForUi(cls.name, cls.gradeNumber),
        gradeNumber: clampClassNumber(cls.gradeNumber || 1),
      }));
      if (nextClassrooms.length === 0) {
        const defaultG1 = createDefaultGrade1Classroom(
          LOCAL_OWNER_ID,
          studs[0]?.academicYear || '2083 BS (2026-2027)'
        );
        await dbPut('classrooms', defaultG1);
        nextClassrooms = [defaultG1];
      }
      nextClassrooms.sort((a, b) => a.gradeNumber - b.gradeNumber || a.createdAt - b.createdAt);

      const savedActiveClass = nextClassrooms.find((c) => c.status === 'active') || nextClassrooms[0];

      setAccount(acc);
      setClassrooms(nextClassrooms);
      if (savedActiveClass) {
        setActiveClassroomId((prev) =>
          nextClassrooms.some((c) => c.id === prev) ? prev : savedActiveClass.id
        );
      }
      setSubjects(subs.sort((a, b) => a.order - b.order));
      setBooks(bks.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));

      const grouped: Record<string, Chapter[]> = {};
      for (const ch of chaps) {
        if (!grouped[ch.bookId]) grouped[ch.bookId] = [];
        grouped[ch.bookId].push(ch);
      }
      for (const bid of Object.keys(grouped)) {
        grouped[bid].sort((a, b) => a.chapterNumber - b.chapterNumber);
      }
      setChaptersByBook(grouped);
      setChapterAssets(assets.sort((a, b) => a.pageNumber - b.pageNumber || (b.createdAt || 0) - (a.createdAt || 0)));
      setChapterStudyPacks(packs.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)));
      setProcessingQueue(jobs.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));

      // Purge any legacy auto-seeded dummy student_primary profiles so zero fake IDs ever show
      const dummyStuds = studs.filter((s) => !isRealParentCreatedChild(s));
      const realStuds = studs.filter((s) => isRealParentCreatedChild(s));
      if (dummyStuds.length > 0) {
        await Promise.all(dummyStuds.map((s) => dbDelete('studentProfiles', s.id).catch(() => {})));
      }
      setStudentProfiles(realStuds);
      setReadingProgress(progs.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)));
      setStudySessions(sess.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
      setAiConversations(convs.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
      setPracticeSets(practs.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
      setExamAttempts(exams.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
      setAssignments(hws.sort((a, b) => a.dueDate.localeCompare(b.dueDate)));
      setCustomQaItems(cqa.sort((a, b) => a.pageNumber - b.pageNumber || (b.createdAt || 0) - (a.createdAt || 0)));
      if (savedCdc) {
        setCdcState({
          ...createDefaultCdcLearningState(),
          ...savedCdc,
          dailyPlan: {
            ...DEFAULT_DAILY_LEARNING_PLAN,
            ...(savedCdc.dailyPlan || {}),
          },
          nepalSettings: {
            ...DEFAULT_NEPAL_SCHOOL_SETTINGS,
            ...(savedCdc.nepalSettings || {}),
          },
        });
      }
    } finally {
      setDataLoading(false);
    }
  }, []);

  const refreshSecurityAuditLogs = useCallback(async () => {
    const logs = await getSecurityAuditLogs();
    setSecurityAuditLogs(logs);
  }, []);

  const refreshLockoutStatus = useCallback(async (): Promise<number> => {
    const secs = await getLockoutRemainingSeconds();
    setLockoutRemainingSeconds(secs);
    return secs;
  }, []);

  // Single-PC server disk auth/backup routes are strictly restricted to Electron Desktop or localhost.
  // Public multi-user web visitors NEVER share server disk auth or backup files.
  const canReachLocalServer = () => {
    if (typeof window === 'undefined') return false;
    const desk = (window as unknown as { desktopApp?: unknown }).desktopApp;
    if (desk) return true;
    const isHttp = window.location.protocol === 'http:' || window.location.protocol === 'https:';
    const host = (window.location.hostname || '').toLowerCase();
    return isHttp && (host === 'localhost' || host === '127.0.0.1' || host === '::1');
  };

  // Countdown tick when brute-force lockout is active
  useEffect(() => {
    if (lockoutRemainingSeconds <= 0) return;
    const id = window.setInterval(() => {
      setLockoutRemainingSeconds((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [lockoutRemainingSeconds]);

  // Bootstrap offline account WITHOUT ever seeding any dummy password (syncs cleanly with server status to prevent repeated setup loops)
  useEffect(() => {
    const init = async () => {
      try {
        let acc = await getLocalAccount();

        // Check server auth status so we NEVER ask the user to re-create a password if already configured on server
        if (canReachLocalServer()) {
          try {
            const statusResp = await fetch('/api/auth/status');
            if (statusResp.ok) {
              const serverStatus = (await statusResp.json()) as {
                configured?: boolean;
                parentName?: string | null;
                recoveryQuestion?: string | null;
                autoLockMinutes?: number;
                lockoutRemainingSeconds?: number;
              };
              if (serverStatus.configured && !acc) {
                const now = Date.now();
                const hydrated: LocalAuthAccount = {
                  id: 'primary',
                  parentName: serverStatus.parentName || 'Parent',
                  // Marker indicates server holds authoritative hash until first password login caches local PBKDF2 hash
                  parentPasswordHash: 'server_managed',
                  studentRequiresPin: false,
                  recoveryQuestion: serverStatus.recoveryQuestion || undefined,
                  autoLockMinutes: serverStatus.autoLockMinutes || 10,
                  setupCompleted: true,
                  credentialVersion: 3,
                  createdAt: now,
                  updatedAt: now,
                };
                await saveLocalAccount(hydrated);
                acc = hydrated;
              }
            }
          } catch {
            // 100% offline mode — continue with local account
          }
        }

        if (acc) {
          // Ensure existing pre-upgrade Parent Setup is mirrored to durable disk once so setup is never asked again
          void saveLocalAccount(acc).catch(() => {});
        }

        setAccount(acc);

        const [remSec, logs] = await Promise.all([
          getLockoutRemainingSeconds(),
          getSecurityAuditLogs(),
        ]);
        setLockoutRemainingSeconds(remSec);
        setSecurityAuditLogs(logs);

        if (acc) {
          // One-time safe cleanup: remove legacy auto-seeded dummy starter books (book_starter_*)
          // and dummy starter assignments (hw_starter_*). NEVER touches user-uploaded or CDC-downloaded PDFs.
          let [existingBooks, existingChapters, existingChunks, existingProgress, existingHws] =
            await Promise.all([
              dbGetAll<Book>('books'),
              dbGetAll<Chapter>('chapters'),
              dbGetAll<TextChunk>('chunks'),
              dbGetAll<ReadingProgress>('readingProgress'),
              dbGetAll<Assignment>('assignments'),
            ]);

          // Post-update safeguard: if IndexedDB books were cleared (e.g. after random port change on older v1.0.3 EXE),
          // automatically restore verified books, PDFs & preferences from durable local Silent Backup with zero internet.
          if (existingBooks.length === 0 && typeof window !== 'undefined') {
            try {
              let restoredPayload: Parameters<typeof importOfflineBackup>[0] | null = null;
              const desk = (
                window as unknown as {
                  desktopApp?: {
                    loadLatestVerifiedBackup?: () => Promise<{
                      ok: boolean;
                      payload?: { books?: Book[] };
                    }>;
                  };
                }
              ).desktopApp;
              if (desk?.loadLatestVerifiedBackup) {
                const backupRes = await desk.loadLatestVerifiedBackup();
                if (
                  backupRes?.ok &&
                  backupRes.payload &&
                  Array.isArray(backupRes.payload.books) &&
                  backupRes.payload.books.length > 0
                ) {
                  restoredPayload = backupRes.payload as Parameters<typeof importOfflineBackup>[0];
                }
              }
              if (!restoredPayload && canReachLocalServer()) {
                const resp = await fetch('/api/silent-backup/latest', { cache: 'no-store' });
                const ct = (resp.headers.get('content-type') || '').toLowerCase();
                if (resp.ok && ct.includes('json')) {
                  const json = (await resp.json()) as {
                    ok?: boolean;
                    payload?: { books?: Book[] };
                  };
                  if (
                    json?.ok &&
                    json.payload &&
                    Array.isArray(json.payload.books) &&
                    json.payload.books.length > 0
                  ) {
                    restoredPayload = json.payload as Parameters<typeof importOfflineBackup>[0];
                  }
                }
              }
              if (restoredPayload) {
                await importOfflineBackup(restoredPayload);
                const restoredLang = localStorage.getItem('smart_school_lang');
                if (restoredLang === 'en' || restoredLang === 'ne' || restoredLang === 'ur') {
                  setPreferredLanguage(restoredLang);
                  document.documentElement.setAttribute('lang', restoredLang);
                }
                const restoredTheme = localStorage.getItem('smart_school_theme');
                if (
                  restoredTheme === 'system' ||
                  restoredTheme === 'light' ||
                  restoredTheme === 'dark'
                ) {
                  setThemeModeState(restoredTheme);
                }
                [existingBooks, existingChapters, existingChunks, existingProgress, existingHws] =
                  await Promise.all([
                    dbGetAll<Book>('books'),
                    dbGetAll<Chapter>('chapters'),
                    dbGetAll<TextChunk>('chunks'),
                    dbGetAll<ReadingProgress>('readingProgress'),
                    dbGetAll<Assignment>('assignments'),
                  ]);
              }
            } catch {
              // Non-fatal: continue normally if no backup exists yet
            }
          }

          const dummyBookIds = new Set(
            existingBooks.filter((b) => b.id.startsWith('book_starter_')).map((b) => b.id)
          );
          const dummyHwIds = existingHws
            .filter((h) => h.id.startsWith('hw_starter_'))
            .map((h) => h.id);

          if (dummyBookIds.size > 0 || dummyHwIds.length > 0) {
            await Promise.all([
              dummyBookIds.size > 0
                ? dbDeleteMany('books', Array.from(dummyBookIds))
                : Promise.resolve(),
              dummyBookIds.size > 0
                ? dbDeleteMany(
                    'chapters',
                    existingChapters.filter((c) => dummyBookIds.has(c.bookId)).map((c) => c.id)
                  )
                : Promise.resolve(),
              dummyBookIds.size > 0
                ? dbDeleteMany(
                    'chunks',
                    existingChunks.filter((c) => dummyBookIds.has(c.bookId)).map((c) => c.id)
                  )
                : Promise.resolve(),
              dummyBookIds.size > 0
                ? dbDeleteMany(
                    'readingProgress',
                    existingProgress.filter((p) => dummyBookIds.has(p.bookId)).map((p) => p.id)
                  )
                : Promise.resolve(),
              ...Array.from(dummyBookIds).map((id) => deletePdfLocally(id).catch(() => {})),
              dummyHwIds.length > 0 ? dbDeleteMany('assignments', dummyHwIds) : Promise.resolve(),
            ]);
          }
          await setMetaFlag('starter_pack_seeded', true);

          // Automatically register any pre-bundled (Android APK) or disk-cached Nepal CDC books
          // so students never have to re-download Nepali/Math/English/Science books.
          await autoRegisterCachedCdcBooks(LOCAL_OWNER_ID).catch(() => 0);

          await refreshAllData();

          // Strict Parent Security: Parent Mode NEVER auto-unlocks offline without real Parent Password.
          // Last logged-in Child automatically resumes into their assigned class until logged out / switched.
          clearDevTestingSession(false);
          const savedRole = localStorage.getItem(SESSION_KEY) as UserRole | null;
          if (savedRole === 'student' && localStorage.getItem(DEV_LOGGED_OUT_KEY) !== '1') {
            const [rawStuds, clsList] = await Promise.all([
              dbGetAll<StudentProfile>('studentProfiles'),
              dbGetAll<ClassroomRecord>('classrooms'),
            ]);
            const studs = rawStuds.filter((s) => isRealParentCreatedChild(s));
            const savedStudentId = localStorage.getItem(SESSION_STUDENT_ID_KEY);
            const matchedChild =
              (savedStudentId ? studs.find((s) => s.id === savedStudentId) : null) || studs[0] || null;
            if (matchedChild) {
              const childGrade = extractGradeFromStudent(matchedChild);
              const canonicalId =
                childGrade === 1 ? DEFAULT_GRADE1_CLASSROOM_ID : `class_grade_${childGrade}`;
              let targetCls =
                clsList.find((c) => c.id === matchedChild.classroomId && c.gradeNumber === childGrade) ||
                clsList.find((c) => c.id === canonicalId) ||
                clsList.find((c) => c.gradeNumber === childGrade);
              if (!targetCls) {
                targetCls = buildNewClassroomRecord({
                  ownerId: LOCAL_OWNER_ID,
                  gradeNumber: childGrade,
                  academicYear: matchedChild.academicYear || '2083 BS (2026-2027)',
                  status: 'active',
                });
                targetCls.id = canonicalId;
                await dbPut('classrooms', targetCls);
                setClassrooms((prev) =>
                  [...prev.filter((c) => c.id !== targetCls!.id), targetCls!].sort(
                    (a, b) => a.gradeNumber - b.gradeNumber || a.createdAt - b.createdAt
                  )
                );
              }
              setActiveStudentId(matchedChild.id);
              setActiveClassroomId(targetCls.id);
              setUser({
                uid: matchedChild.id,
                displayName: matchedChild.name,
                role: 'student',
              });
            } else {
              localStorage.removeItem(SESSION_KEY);
            }
          } else if (savedRole !== 'parent') {
            localStorage.removeItem(SESSION_KEY);
          }
        } else {
          // Google-only users (without separate offline password) may still have a saved
          // persistent Google or Child session. Do NOT wipe SESSION_KEY here or updates/reloads
          // will log them out before onAuthStateChanged finishes restoring their session.
          clearDevTestingSession(false);
          const savedRole = localStorage.getItem(SESSION_KEY) as UserRole | null;
          const explicitOut = localStorage.getItem(DEV_LOGGED_OUT_KEY) === '1';
          if (!explicitOut && savedRole === 'student') {
            const [rawStuds, clsList] = await Promise.all([
              dbGetAll<StudentProfile>('studentProfiles'),
              dbGetAll<ClassroomRecord>('classrooms'),
            ]);
            const studs = rawStuds.filter((s) => isRealParentCreatedChild(s));
            const savedStudentId = localStorage.getItem(SESSION_STUDENT_ID_KEY);
            const matchedChild =
              (savedStudentId ? studs.find((s) => s.id === savedStudentId) : null) || studs[0] || null;
            if (matchedChild) {
              const childGrade = extractGradeFromStudent(matchedChild);
              const canonicalId =
                childGrade === 1 ? DEFAULT_GRADE1_CLASSROOM_ID : `class_grade_${childGrade}`;
              const targetCls =
                clsList.find((c) => c.id === matchedChild.classroomId && c.gradeNumber === childGrade) ||
                clsList.find((c) => c.id === canonicalId) ||
                clsList.find((c) => c.gradeNumber === childGrade);
              setActiveStudentId(matchedChild.id);
              if (targetCls) setActiveClassroomId(targetCls.id);
              setUser({
                uid: matchedChild.id,
                displayName: matchedChild.name,
                role: 'student',
              });
            }
          } else if (!savedRole) {
            localStorage.removeItem(SESSION_KEY);
          }
        }
      } catch (err) {
        console.error('Offline startup error:', err);
      } finally {
        const savedRole = (() => {
          try {
            return localStorage.getItem(SESSION_KEY);
          } catch {
            return null;
          }
        })();
        const explicitOut = (() => {
          try {
            return localStorage.getItem(DEV_LOGGED_OUT_KEY) === '1';
          } catch {
            return false;
          }
        })();
        // If a Parent session is saved and not explicitly logged out, allow the persistent
        // Google auth listener a brief moment to restore the session so there is no login flash.
        if (savedRole === 'parent' && !explicitOut && !authListenerResolvedRef.current) {
          window.setTimeout(() => {
            setAuthLoading(false);
          }, 1800);
        } else {
          setAuthLoading(false);
        }
      }
    };
    void init();
  }, [refreshAllData]);

  // Automatic Silent Background, Periodic (Power-Failure Safe) & Shutdown Backup Daemon
  useEffect(() => {
    if (!account) return;
    return startSilentBackupDaemon();
  }, [account]);

  // Refs so onAuthStateChanged subscribes once on mount without re-running on theme/language/stars changes
  const latestCloudDefaultsRef = useRef({
    preferredLanguage,
    themeMode,
    stars: cdcState.stars || 0,
  });
  latestCloudDefaultsRef.current = {
    preferredLanguage,
    themeMode,
    stars: cdcState.stars || 0,
  };
  const gmailLoginInProgressRef = useRef(false);
  const authListenerResolvedRef = useRef(false);
  const completeParentGoogleSignInRef = useRef<
    ((fbUser: FirebaseUser, preferredEmail?: string | null) => Promise<void>) | null
  >(null);

  // Firebase Google / Gmail Auth Readiness Listener (strictly isolated per fbUser.uid!)
  useEffect(() => {
    let cancelled = false;

    void consumeGmailRedirectResult().then((redirectOutcome) => {
      if (cancelled) return;
      if (redirectOutcome.user) {
        void completeParentGoogleSignInRef.current?.(redirectOutcome.user, redirectOutcome.email);
      } else if (redirectOutcome.fromRedirect && redirectOutcome.error) {
        const err = redirectOutcome.error;
        const code =
          typeof err === 'object' && err !== null && 'code' in err
            ? String((err as { code?: unknown }).code || '')
            : '';
        console.warn('Google redirect sign-in returned error:', err);
        showToast(
          code === 'auth/unauthorized-domain'
            ? `यो डोमेन (${window.location.hostname}) Google लगइनमा अनुमति प्राप्त छैन। अफलाइन पासवर्ड प्रयोग गर्नुहोस्।`
            : `Gmail लगइन पूरा हुन सकेन (${code || 'redirect'})। कृपया पुनः प्रयास गर्नुहोस्।`
        );
      }
    });

    const unsubscribe = subscribeFirebaseAuth((fbUser) => {
      authListenerResolvedRef.current = true;
      if (!fbUser) {
        setFirebaseUser(null);
        setCloudProfile(null);
        setAuthLoading(false);
        return;
      }
      const resolvedEmail = resolveFirebaseUserEmail(fbUser);
      const isGoogleProvider = fbUser.providerData?.some((p) => p?.providerId === 'google.com');
      if (!resolvedEmail && !isGoogleProvider) {
        setFirebaseUser(null);
        setCloudProfile(null);
        setAuthLoading(false);
        return;
      }
      const safeEmail = resolvedEmail || `${fbUser.uid.slice(0, 10)}@google.local`;
      const isUserIdAcc = isUserIdAuthEmail(safeEmail);
      const displayLabel = formatAccountIdentifier(safeEmail);
      const gmailInfo: GmailAccountInfo = {
        uid: fbUser.uid,
        email: safeEmail,
        displayName:
          fbUser.displayName || (isUserIdAcc ? displayLabel : resolvedEmail ? resolvedEmail.split('@')[0] : 'Google Parent'),
        photoURL: fbUser.photoURL || undefined,
      };
      setFirebaseUser(gmailInfo);

      // Skip background sync while loginWithGmail is explicitly syncing the profile
      if (gmailLoginInProgressRef.current) {
        return;
      }

      // Isolate IndexedDB & local progress strictly to this fbUser.uid before reading/writing anything
      void (async () => {
        try {
          const targetScope = `u_${fbUser.uid}`;
          const switchedAccount = getActiveLocalDbScope() !== targetScope;
          await setActiveLocalDbScope(targetScope);
          notifyComputerProgressScopeChanged();

          if (switchedAccount) {
            setStudentProfiles([]);
            setActiveStudentId(null);
            setReadingProgress([]);
            setStudySessions([]);
            setAiConversations([]);
            setPracticeSets([]);
            setExamAttempts([]);
            setAssignments([]);
            setCustomQaItems([]);
            setCdcState(createDefaultCdcLearningState());
            try {
              localStorage.removeItem(SESSION_STUDENT_ID_KEY);
            } catch {
              // ignore
            }
          }

          const [localStuds, cloudChildren, cloudProgress, cloudSessions] = await Promise.all([
            dbGetAll<StudentProfile>('studentProfiles'),
            loadCloudChildren().catch(() => [] as CloudChildProfile[]),
            loadCloudReadingProgress().catch(() => [] as CloudReadingProgressRecord[]),
            loadCloudStudySessions().catch(() => [] as CloudStudySessionRecord[]),
          ]);

          // Strictly isolate to ONLY children belonging to this exact Gmail UID
          const ownedLocalStuds = localStuds.filter(
            (s) => isRealParentCreatedChild(s) && s.ownerId === fbUser.uid
          );
          const strayStuds = localStuds.filter(
            (s) => !isRealParentCreatedChild(s) || s.ownerId !== fbUser.uid
          );
          if (strayStuds.length > 0) {
            await Promise.all(
              strayStuds.map((s) => dbDelete('studentProfiles', s.id).catch(() => {}))
            );
          }

          const mergedById = new Map<string, StudentProfile>();
          for (const ls of ownedLocalStuds) mergedById.set(ls.id, ls);
          const nowTs = Date.now();
          for (const cc of cloudChildren) {
            if (cc.ownerId !== fbUser.uid) continue;
            const gradeNum = clampClassNumber(cc.gradeNumber || 1);
            const canonicalClsId = gradeNum === 1 ? DEFAULT_GRADE1_CLASSROOM_ID : `class_grade_${gradeNum}`;
            const existing = mergedById.get(cc.id);
            const nextRec: StudentProfile = {
              id: cc.id,
              ownerId: fbUser.uid,
              name: cc.name,
              loginId: cc.loginId,
              gradeNumber: gradeNum,
              classroomId: existing?.classroomId || canonicalClsId,
              classLevel: normalizeClassLabelForUi(undefined, gradeNum),
              academicYear: cc.academicYear || existing?.academicYear || '2083 BS (2026-2027)',
              dailyGoalMinutes: cc.dailyGoalMinutes || existing?.dailyGoalMinutes || 45,
              passcodeHash: cc.passcodeHash || existing?.passcodeHash,
              avatarColor: cc.avatarColor || existing?.avatarColor || 'emerald',
              schoolName: existing?.schoolName || '',
              createdAt: existing?.createdAt || nowTs,
              updatedAt: nowTs,
            };
            if (!isRealParentCreatedChild(nextRec)) continue;
            await dbPut('studentProfiles', nextRec);
            mergedById.set(cc.id, nextRec);
          }

          // Hydrate this user's own cloud reading progress & study sessions into their isolated IndexedDB
          if (cloudProgress.length > 0) {
            const existingProgs = await dbGetAll<ReadingProgress>('readingProgress');
            const progMap = new Map(existingProgs.map((p) => [p.bookId, p]));
            for (const cp of cloudProgress) {
              const cur = progMap.get(cp.bookId);
              if (!cur || cp.lastPage > cur.lastPage) {
                const mergedProg: ReadingProgress = {
                  id: cur?.id || `prog_${cp.bookId}`,
                  userId: fbUser.uid,
                  ownerId: fbUser.uid,
                  bookId: cp.bookId,
                  bookTitle: cur?.bookTitle || cp.bookTitle || cp.bookId,
                  subjectId: cur?.subjectId || 'cloud',
                  lastPage: cp.lastPage,
                  totalPages: Math.max(cp.totalPages || 1, cp.lastPage),
                  completedChapterIds: cur?.completedChapterIds || [],
                  bookmarks: cur?.bookmarks || [],
                  highlights: cur?.highlights || [],
                  totalReadingMinutes: Math.max(cur?.totalReadingMinutes || 0, cp.totalReadingMinutes || 0),
                  createdAt: cur?.createdAt || nowTs,
                  updatedAt: nowTs,
                };
                await dbPut('readingProgress', mergedProg);
              }
            }
          }

          if (cloudSessions.length > 0) {
            const existingSess = await dbGetAll<StudySession>('studySessions');
            const sessIds = new Set(existingSess.map((s) => s.id));
            for (const cs of cloudSessions) {
              if (!sessIds.has(cs.id)) {
                const activityType: StudySession['activityType'] =
                  cs.activityType === 'reading' ||
                  cs.activityType === 'ai_teacher' ||
                  cs.activityType === 'practice_qa' ||
                  cs.activityType === 'exam' ||
                  cs.activityType === 'homework'
                    ? cs.activityType
                    : 'reading';
                const hydratedSession: StudySession = {
                  id: cs.id,
                  userId: fbUser.uid,
                  ownerId: fbUser.uid,
                  subjectId: 'cloud',
                  subjectName: cs.subjectName,
                  activityType,
                  durationMinutes: cs.durationMinutes,
                  dateKey: cs.dateKey,
                  summary: cs.summary,
                  createdAt: nowTs,
                };
                await dbPut('studySessions', hydratedSession);
              }
            }
          }

          const finalChildren = Array.from(mergedById.values());
          setStudentProfiles(finalChildren);

          const latest = latestCloudDefaultsRef.current;
          const cloud = await syncOrCreateCloudUserProfile(fbUser, {
            studentName: finalChildren[0]?.name || gmailInfo.displayName,
            activeGrade: finalChildren[0] ? extractGradeFromStudent(finalChildren[0]) : 1,
            preferredLanguage: latest.preferredLanguage,
            themeMode: latest.themeMode,
            dailyGoalMinutes: finalChildren[0]?.dailyGoalMinutes || 45,
            stars: latest.stars,
            streakDays: 1,
            accountType: 'parent',
          }).catch((syncErr) => {
            console.warn('Non-fatal Firestore cloud profile sync error:', syncErr);
            return null;
          });
          if (cloud) {
            setCloudProfile(cloud);
          }

          if (switchedAccount) {
            await autoRegisterCachedCdcBooks(fbUser.uid).catch(() => 0);
            await refreshAllData();
          }

          // Auto-resume connected Google Parent session across updates/reloads
          // unless the user explicitly logged out or is currently in Child Mode.
          const explicitOut = localStorage.getItem(DEV_LOGGED_OUT_KEY) === '1';
          const savedRole = localStorage.getItem(SESSION_KEY) as UserRole | null;
          if (!explicitOut && savedRole !== 'student') {
            try {
              localStorage.setItem(SESSION_KEY, 'parent');
            } catch {
              // ignore
            }
            const resolvedProvider: 'google' | 'user_id' = isUserIdAuthEmail(gmailInfo.email)
              ? 'user_id'
              : 'google';
            setUser((prev) => {
              if (prev && prev.role === 'student') return prev;
              return prev
                ? {
                    ...prev,
                    uid: fbUser.uid,
                    displayName: gmailInfo.displayName,
                    email: gmailInfo.email,
                    photoURL: gmailInfo.photoURL,
                    authProvider: resolvedProvider,
                  }
                : {
                    uid: fbUser.uid,
                    displayName: gmailInfo.displayName,
                    role: 'parent',
                    email: gmailInfo.email,
                    photoURL: gmailInfo.photoURL,
                    authProvider: resolvedProvider,
                  };
            });
          }
        } catch (err) {
          console.error('Account sync error:', err);
        } finally {
          setAuthLoading(false);
        }
      })();
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [refreshAllData, setActiveStudentId]);

  const setupOfflineAccount = useCallback(
    async (params: {
      parentName: string;
      parentPassword: string;
      studentName: string;
      classLevel: string;
      academicYear: string;
      recoveryQuestion: string;
      recoveryAnswer: string;
      autoLockMinutes?: number;
      deferEnter?: boolean;
    }): Promise<{ ok: boolean; recoveryCode?: string; error?: string }> => {
      const existingAcc = await getLocalAccount();
      if (existingAcc) {
        return {
          ok: false,
          error: 'अभिभावक खाता पहिले नै तयार छ। कृपया आफ्नो पासवर्डबाट लगइन गर्नुहोस्।',
        };
      }

      const parentName = params.parentName.trim();
      if (parentName.length < 2) {
        return { ok: false, error: 'कृपया अभिभावकको नाम (कम्तीमा २ अक्षर) लेख्नुहोस्।' };
      }

      const passCheck = validateStrongPassword(params.parentPassword, parentName);
      if (!passCheck.valid) {
        return { ok: false, error: passCheck.errorsNe[0] || passCheck.errors[0] };
      }

      const recoveryQuestion = params.recoveryQuestion.trim();
      const recoveryAnswer = normalizeRecoveryInput(params.recoveryAnswer);
      if (!recoveryQuestion || recoveryAnswer.length < 2) {
        return { ok: false, error: 'सुरक्षा रिकभरी प्रश्न र उत्तर अनिवार्य छ।' };
      }

      const now = Date.now();
      const recoveryCode = generateRecoveryCode();
      const autoLockMinutes = Math.max(5, Math.min(60, params.autoLockMinutes || 10));

      const [parentPasswordHash, recoveryAnswerHash, recoveryCodeHash] = await Promise.all([
        hashSecretStrong(params.parentPassword),
        hashSecretStrong(recoveryAnswer),
        hashSecretStrong(recoveryCode.toLowerCase()),
      ]);

      // Sync with local server auth engine when available (gracefully continues in 100% offline Electron)
      let issuedToken: string | null = null;
      if (canReachLocalServer()) {
        try {
          const res = await fetch('/api/auth/setup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              parentName,
              password: params.parentPassword,
              recoveryQuestion,
              recoveryAnswer: params.recoveryAnswer,
              recoveryCode,
              autoLockMinutes,
            }),
          });
          if (res.ok) {
            const data = (await res.json()) as { token?: string };
            if (data.token) issuedToken = data.token;
          }
        } catch {
          // Offline mode — continue safely with local PBKDF2 account
        }
      }

      const newAccount: LocalAuthAccount = {
        id: 'primary',
        parentName,
        parentPasswordHash,
        studentRequiresPin: false,
        recoveryQuestion,
        recoveryAnswerHash,
        recoveryCodeHash,
        autoLockMinutes,
        setupCompleted: true,
        credentialVersion: 3,
        createdAt: now,
        updatedAt: now,
      };
      await saveLocalAccount(newAccount);
      await clearLockoutState();
      setLockoutRemainingSeconds(0);

      // Never auto-create a dummy student_primary profile here;
      // Parents explicitly create real Child IDs (with name, class & individual password) inside Parent Dashboard.

      // Seed the 4 Nepal CDC Grade 1 subjects once
      let allSubjects = await dbGetAll<Subject>('subjects');
      if (allSubjects.length === 0) {
        const seeded: Subject[] = DEFAULT_SUBJECTS.map((s, idx) => ({
          id: `sub_${s.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
          ownerId: LOCAL_OWNER_ID,
          name: s.name,
          iconKey: s.iconKey,
          colorKey: s.colorKey,
          description: s.description,
          order: idx,
          createdAt: now,
          updatedAt: now,
        }));
        await dbPutMany('subjects', seeded);
        allSubjects = seeded;
      }

      // Never auto-seed dummy starter books — only real pre-bundled / cached Nepal CDC PDFs belong in library
      await setMetaFlag('starter_pack_seeded', true);
      await autoRegisterCachedCdcBooks(LOCAL_OWNER_ID).catch(() => 0);

      await appendSecurityAuditLog({
        type: 'parent_setup_completed',
        actorRole: 'parent',
        success: true,
        message: `First-time Parent Account created securely (Password-Only) for ${parentName}.`,
      });
      await refreshSecurityAuditLogs();

      setAccount(newAccount);
      setParentAuthToken(issuedToken);
      await refreshAllData();
      // Immediately create first verified silent backup on durable disk (zero popup)
      void runSilentBackupNow('data_change', { skipIfUnchanged: false });

      if (!params.deferEnter) {
        setUser({ uid: LOCAL_OWNER_ID, displayName: newAccount.parentName, role: 'parent' });
        setStudentViewMode(false);
        setActiveView('dashboard');
        saveDevTestingSession('parent', 'dashboard');
      }
      showToast('अभिभावक खाता सुरक्षित रूपमा तयार भयो! (Parent Account Created)');
      return { ok: true, recoveryCode };
    },
    [refreshAllData, refreshSecurityAuditLogs, showToast]
  );

  const completePendingSetupEntry = useCallback(() => {
    if (!account) return;
    setUser({ uid: LOCAL_OWNER_ID, displayName: account.parentName, role: 'parent' });
    setStudentViewMode(false);
    setActiveView('dashboard');
    saveDevTestingSession('parent', 'dashboard');
  }, [account]);

  // One-time upgrade ONLY for very old pre-password accounts that never had a parentPasswordHash.
  const upgradeLegacyParentSecurity = useCallback(
    async (params: {
      parentName?: string;
      parentPassword: string;
      recoveryQuestion: string;
      recoveryAnswer: string;
      autoLockMinutes?: number;
    }): Promise<{ ok: boolean; recoveryCode?: string; error?: string }> => {
      const existing = await getLocalAccount();
      if (!existing) {
        return { ok: false, error: 'Parent account not found. Please complete first-time setup.' };
      }
      const isLegacy = !existing.parentPasswordHash;
      if (!isLegacy) {
        return {
          ok: false,
          error:
            'तपाईंको खाता पहिले नै सुरक्षित छ। पासवर्ड बिर्सनुभएको छ भने Forgot Password प्रयोग गर्नुहोस्।',
        };
      }

      const parentName = (params.parentName || existing.parentName || 'Parent').trim().slice(0, 80);
      if (parentName.length < 2) {
        return { ok: false, error: 'अभिभावकको नाम कम्तीमा २ अक्षरको हुनुपर्छ।' };
      }

      const passCheck = validateStrongPassword(params.parentPassword, parentName);
      if (!passCheck.valid) {
        return { ok: false, error: passCheck.errorsNe[0] || passCheck.errors[0] };
      }

      const recoveryQuestion = params.recoveryQuestion.trim();
      const recoveryAnswer = normalizeRecoveryInput(params.recoveryAnswer);
      if (!recoveryQuestion || recoveryAnswer.length < 2) {
        return { ok: false, error: 'सुरक्षा रिकभरी प्रश्न र उत्तर अनिवार्य छ।' };
      }

      const now = Date.now();
      const recoveryCode = generateRecoveryCode();
      const autoLockMinutes = Math.max(
        5,
        Math.min(60, params.autoLockMinutes || existing.autoLockMinutes || 10)
      );

      const [parentPasswordHash, recoveryAnswerHash, recoveryCodeHash] = await Promise.all([
        hashSecretStrong(params.parentPassword),
        hashSecretStrong(recoveryAnswer),
        hashSecretStrong(recoveryCode.toLowerCase()),
      ]);

      let issuedToken: string | null = null;
      if (canReachLocalServer()) {
        try {
          const res = await fetch('/api/auth/setup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              parentName,
              password: params.parentPassword,
              recoveryQuestion,
              recoveryAnswer: params.recoveryAnswer,
              recoveryCode,
              autoLockMinutes,
            }),
          });
          if (res.ok) {
            const data = (await res.json()) as { token?: string };
            if (data.token) issuedToken = data.token;
          }
        } catch {
          // Offline mode — continue safely with upgraded local credentials
        }
      }

      const upgradedAccount: LocalAuthAccount = {
        ...existing,
        parentName,
        parentPasswordHash,
        studentRequiresPin: false,
        recoveryQuestion,
        recoveryAnswerHash,
        recoveryCodeHash,
        autoLockMinutes,
        setupCompleted: true,
        credentialVersion: 3,
        updatedAt: now,
      };
      await saveLocalAccount(upgradedAccount);
      await clearLockoutState();
      setLockoutRemainingSeconds(0);
      setAccount(upgradedAccount);
      if (issuedToken) {
        setParentAuthToken(issuedToken);
      }

      await appendSecurityAuditLog({
        type: 'parent_setup_completed',
        actorRole: 'parent',
        success: true,
        message: `Legacy Parent account upgraded to Password-Only security for ${parentName}.`,
      });
      await refreshSecurityAuditLogs();

      setUser({ uid: LOCAL_OWNER_ID, displayName: parentName, role: 'parent' });
      setStudentViewMode(false);
      try {
        localStorage.removeItem(SESSION_KEY);
      } catch {
        // ignore
      }

      const cb = pendingUnlockCallbackRef.current;
      pendingUnlockCallbackRef.current = null;
      setParentLockReason(null);
      if (cb) {
        cb();
      } else {
        setActiveView('parent');
      }

      showToast('नयाँ अभिभावक पासवर्ड सुरक्षित रूपमा सेट भयो! (Password Saved)');
      return { ok: true, recoveryCode };
    },
    [refreshSecurityAuditLogs, showToast]
  );

  const clearAuthScreenIntent = useCallback(() => {
    setAuthScreenIntent('default');
  }, []);

  const openParentRecoveryOnLogin = useCallback(async () => {
    pendingUnlockCallbackRef.current = null;
    setParentLockModalOpen(false);
    setParentLockReason(null);
    setAuthScreenIntent('recovery');
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
    setParentAuthToken(null);
    setStudentViewMode(false);
    setUser(null);
  }, []);

  const verifyParentCredentials = useCallback(
    async (
      password: string
    ): Promise<{ ok: boolean; error?: string; lockoutRemainingSeconds?: number }> => {
      const acc = await getLocalAccount();
      if (!acc) {
        return { ok: false, error: 'Parent account is not set up yet.' };
      }

      const lockedSec = await getLockoutRemainingSeconds();
      if (lockedSec > 0) {
        setLockoutRemainingSeconds(lockedSec);
        return {
          ok: false,
          error: `धेरै गलत प्रयास भयो। कृपया ${lockedSec} सेकेन्ड पर्खनुहोस्।`,
          lockoutRemainingSeconds: lockedSec,
        };
      }

      const cleaned = password.trim();
      if (!cleaned) {
        return {
          ok: false,
          error: 'कृपया अभिभावक पासवर्ड लेख्नुहोस्।',
        };
      }

      const isServerManagedShell = acc.parentPasswordHash === 'server_managed';
      let verifiedOk = false;

      if (!isServerManagedShell) {
        const targetHash = acc.parentPasswordHash || acc.parentPinHash;
        verifiedOk = await verifySecretStrong(cleaned, targetHash);
      }

      // Server authentication & two-way hydration (so server & local stay in sync without ever re-prompting setup)
      if (canReachLocalServer()) {
        try {
          const res = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password: cleaned }),
          });
          if (res.ok) {
            const data = (await res.json()) as {
              token?: string;
              parentName?: string;
              recoveryQuestion?: string;
              autoLockMinutes?: number;
            };
            verifiedOk = true;
            if (data.token) {
              setParentAuthToken(data.token);
            }
            if (isServerManagedShell) {
              // Cache salted local PBKDF2 hash after server verified password so offline login also works
              const cachedHash = await hashSecretStrong(cleaned);
              const syncedAccount: LocalAuthAccount = {
                ...acc,
                parentName: data.parentName || acc.parentName,
                parentPasswordHash: cachedHash,
                recoveryQuestion: data.recoveryQuestion || acc.recoveryQuestion,
                autoLockMinutes: data.autoLockMinutes || acc.autoLockMinutes || 10,
                credentialVersion: 3,
                updatedAt: Date.now(),
              };
              await saveLocalAccount(syncedAccount);
              setAccount(syncedAccount);
            }
          } else if (res.status === 404 && verifiedOk) {
            // Server container restarted fresh while browser kept valid local account — hydrate server silently once
            const setupResp = await fetch('/api/auth/setup', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                parentName: acc.parentName || 'Parent',
                password: cleaned,
                recoveryQuestion: acc.recoveryQuestion || SECURITY_RECOVERY_QUESTIONS[0].ne,
                recoveryAnswer: 'nepal-synced',
                autoLockMinutes: acc.autoLockMinutes || 10,
              }),
            });
            if (setupResp.ok) {
              const sData = (await setupResp.json()) as { token?: string };
              if (sData.token) setParentAuthToken(sData.token);
            }
          } else if (res.status === 429) {
            const errData = (await res.json()) as { lockoutRemainingSeconds?: number; error?: string };
            if (errData.lockoutRemainingSeconds) {
              setLockoutRemainingSeconds(errData.lockoutRemainingSeconds);
            }
            return {
              ok: false,
              error: errData.error || 'धेरै गलत प्रयास भयो। कृपया केही समयपछि प्रयास गर्नुहोस्।',
              lockoutRemainingSeconds: errData.lockoutRemainingSeconds,
            };
          }
        } catch {
          // Offline mode — rely on local PBKDF2 verification
        }
      }

      if (!verifiedOk) {
        const fail = await recordFailedAuthAttempt(
          user?.role ?? 'guest',
          'Failed Parent Password attempt'
        );
        setLockoutRemainingSeconds(fail.remainingSeconds);
        await appendSecurityAuditLog({
          type: 'parent_login_failed',
          actorRole: user?.role ?? 'guest',
          success: false,
          message: `Invalid Parent Password entered (${fail.failedAttempts} attempt${fail.failedAttempts === 1 ? '' : 's'}).`,
        });
        await refreshSecurityAuditLogs();
        return {
          ok: false,
          error:
            fail.remainingSeconds > 0
              ? `धेरै गलत प्रयास! सुरक्षाका लागि ${fail.remainingSeconds} सेकेन्ड लक गरियो।`
              : 'गलत अभिभावक पासवर्ड! कृपया सही पासवर्ड हाल्नुहोस्।',
          lockoutRemainingSeconds: fail.remainingSeconds,
        };
      }

      await clearLockoutState();
      setLockoutRemainingSeconds(0);
      return { ok: true };
    },
    [user?.role, refreshSecurityAuditLogs]
  );

  const loginAsParent = useCallback(
    async (
      password: string
    ): Promise<{ ok: boolean; error?: string; lockoutRemainingSeconds?: number }> => {
      const acc = await getLocalAccount();
      if (!acc) return { ok: false, error: 'Parent account is not set up.' };

      const check = await verifyParentCredentials(password);
      if (!check.ok) return check;

      await appendSecurityAuditLog({
        type: 'parent_login_success',
        actorRole: 'parent',
        success: true,
        message: `Parent "${acc.parentName}" logged into Parent Control Mode via Password.`,
      });
      await refreshSecurityAuditLogs();

      setUser({ uid: LOCAL_OWNER_ID, displayName: acc.parentName, role: 'parent' });
      setStudentViewMode(false);
      setActiveView('parent');
      try {
        localStorage.removeItem(SESSION_KEY);
      } catch {
        // ignore
      }
      saveDevTestingSession('parent', 'parent');
      await refreshAllData();
      return { ok: true };
    },
    [verifyParentCredentials, refreshSecurityAuditLogs, refreshAllData]
  );

  const ensureClassroomForGrade = useCallback(
    async (gradeNumber: number, academicYear = '2083 BS (2026-2027)'): Promise<ClassroomRecord> => {
      const safeGrade = clampClassNumber(gradeNumber);
      const canonicalId = safeGrade === 1 ? DEFAULT_GRADE1_CLASSROOM_ID : `class_grade_${safeGrade}`;
      const existingList = await dbGetAll<ClassroomRecord>('classrooms');
      const found =
        existingList.find((c) => c.id === canonicalId) ||
        existingList.find((c) => c.gradeNumber === safeGrade);
      if (found) {
        return found;
      }
      const created = buildNewClassroomRecord({
        ownerId: LOCAL_OWNER_ID,
        gradeNumber: safeGrade,
        academicYear,
        status: 'active',
      });
      created.id = canonicalId;
      await dbPut('classrooms', created);
      setClassrooms((prev) =>
        [...prev.filter((c) => c.id !== created.id), created].sort(
          (a, b) => a.gradeNumber - b.gradeNumber || a.createdAt - b.createdAt
        )
      );
      return created;
    },
    []
  );

  const loginAsStudent = useCallback(
    async (params?: {
      studentId?: string;
      loginId?: string;
      password?: string;
    }): Promise<{ ok: boolean; student?: StudentProfile; error?: string }> => {
      const rawStuds = await dbGetAll<StudentProfile>('studentProfiles');
      const studs = rawStuds.filter((s) => isRealParentCreatedChild(s));
      if (studs.length === 0) {
        return {
          ok: false,
          error:
            'अभी तक किसी बच्चे की ID नहीं बनी है। कृपया अभिभावक (Parent) पहले Gmail से लॉगिन करके बच्चे की ID बनाएं।',
        };
      }

      const cleanedPass = (params?.password || '').trim();
      const cleanedLogin = (params?.loginId || '').trim().toLowerCase();
      let matchedChild: StudentProfile | null = null;

      if (params?.studentId || cleanedLogin) {
        const target =
          (params?.studentId ? studs.find((s) => s.id === params.studentId) : null) ||
          (cleanedLogin
            ? studs.find(
                (s) =>
                  (s.loginId || '').toLowerCase() === cleanedLogin ||
                  s.name.trim().toLowerCase() === cleanedLogin
              )
            : null);

        if (!target) {
          return {
            ok: false,
            error: 'यह बच्चा ID नहीं मिली। कृपया सही ID चुनें या अभिभावक से जांच करवाएं।',
          };
        }

        if (target.passcodeHash) {
          if (!cleanedPass) {
            return {
              ok: false,
              error: `कृपया "${target.name}" का पासवर्ड लिखें।`,
            };
          }
          const ok = await verifySecretStrong(cleanedPass, target.passcodeHash);
          if (!ok) {
            // Also check if this password uniquely belongs to another sibling Child ID
            const siblingMatches: StudentProfile[] = [];
            for (const s of studs) {
              if (s.id !== target.id && s.passcodeHash) {
                const sibOk = await verifySecretStrong(cleanedPass, s.passcodeHash);
                if (sibOk) siblingMatches.push(s);
              }
            }
            if (siblingMatches.length === 1) {
              matchedChild = siblingMatches[0];
            } else {
              await appendSecurityAuditLog({
                type: 'parent_login_failed',
                actorRole: 'student',
                success: false,
                message: `Incorrect child password attempt for "${target.name}".`,
              });
              await refreshSecurityAuditLogs();
              return {
                ok: false,
                error: `"${target.name}" का पासवर्ड गलत है! कृपया सही पासवर्ड डालें।`,
              };
            }
          } else {
            matchedChild = target;
          }
        } else {
          matchedChild = target;
        }
      } else if (cleanedPass) {
        // Direct password-only login: match against every child who has a password
        const matches: StudentProfile[] = [];
        for (const s of studs) {
          if (s.passcodeHash) {
            const ok = await verifySecretStrong(cleanedPass, s.passcodeHash);
            if (ok) matches.push(s);
          }
        }
        if (matches.length === 1) {
          matchedChild = matches[0];
        } else if (matches.length > 1) {
          return {
            ok: false,
            error: 'यह पासवर्ड एक से अधिक बच्चों के पास है। कृपया पहले अपनी ID (नाम) चुनें।',
          };
        } else {
          return {
            ok: false,
            error: 'पासवर्ड नहीं मिला! कृपया अपनी सही ID और पासवर्ड डालें।',
          };
        }
      } else {
        // Legacy fallback ONLY when a single legacy child exists with no password set
        const legacyOnly = studs.length === 1 && !studs[0].passcodeHash ? studs[0] : null;
        if (!legacyOnly) {
          return {
            ok: false,
            error: 'कृपया अपनी ID चुनें और अपना पासवर्ड डालें।',
          };
        }
        matchedChild = legacyOnly;
      }

      const childGrade = extractGradeFromStudent(matchedChild);
      const cls = await ensureClassroomForGrade(childGrade, matchedChild.academicYear);

      // Ensure child record carries canonical gradeNumber & classroomId
      if (matchedChild.gradeNumber !== childGrade || matchedChild.classroomId !== cls.id) {
        matchedChild = {
          ...matchedChild,
          gradeNumber: childGrade,
          classroomId: cls.id,
          classLevel: normalizeClassLabelForUi(undefined, childGrade),
          updatedAt: Date.now(),
        };
        await dbPut('studentProfiles', matchedChild);
      }

      // Ensure cached CDC books are registered cleanly per class
      await autoRegisterCachedCdcBooks(LOCAL_OWNER_ID).catch(() => 0);

      setParentAuthToken(null);
      setActiveStudentId(matchedChild.id);
      setActiveClassroomId(cls.id);
      setUser({
        uid: matchedChild.id,
        displayName: matchedChild.name,
        role: 'student',
      });
      setStudentViewMode(false);
      setActiveView('dashboard');
      try {
        localStorage.removeItem(DEV_LOGGED_OUT_KEY);
        localStorage.setItem(SESSION_KEY, 'student');
        localStorage.setItem(SESSION_STUDENT_ID_KEY, matchedChild.id);
      } catch {
        // ignore
      }
      saveDevTestingSession('student', 'dashboard');
      await appendSecurityAuditLog({
        type: 'child_login_success',
        actorRole: 'student',
        success: true,
        message: `Student "${matchedChild.name}" (Class ${childGrade}) logged into Child Learning Mode.`,
      });
      await refreshSecurityAuditLogs();
      await refreshAllData();
      setActiveClassroomId(cls.id);
      showToast(
        preferredLanguage === 'en'
          ? `Welcome ${matchedChild.name} · Class ${childGrade}`
          : `स्वागत छ ${matchedChild.name} · कक्षा ${childGrade}`
      );
      return { ok: true, student: matchedChild };
    },
    [
      ensureClassroomForGrade,
      preferredLanguage,
      refreshAllData,
      refreshSecurityAuditLogs,
      setActiveStudentId,
      setActiveView,
      showToast,
    ]
  );

  // STRICTLY PARENT-OR-USER-ID Cloud Sign-In — 100% Isolated Per-Account Workspace (Public Multi-User Ready)
  const completeParentGoogleSignIn = useCallback(
    async (
      fbUser: FirebaseUser,
      preferredEmail?: string | null,
      options?: {
        accountTypeOverride?: 'parent' | 'student' | 'general';
        authProvider?: 'google' | 'user_id';
        displayNameOverride?: string;
        preferCloudProfileName?: boolean;
      }
    ): Promise<void> => {
      const alreadyLocked = gmailLoginInProgressRef.current;
      gmailLoginInProgressRef.current = true;
      try {
        const now = Date.now();
        const resolvedEmail = resolveFirebaseUserEmail(fbUser, preferredEmail);
        const safeEmail = resolvedEmail || `${fbUser.uid.slice(0, 10)}@google.local`;
        const isUserIdAcc = options?.authProvider === 'user_id' || isUserIdAuthEmail(safeEmail);
        const displayLabel = formatAccountIdentifier(safeEmail);
        const displayName =
          options?.displayNameOverride?.trim() ||
          fbUser.displayName ||
          (isUserIdAcc ? displayLabel : resolvedEmail ? resolvedEmail.split('@')[0] : 'Google Parent');
        const resolvedProvider: 'google' | 'user_id' = isUserIdAcc ? 'user_id' : 'google';
        const resolvedAccountType: 'parent' | 'student' | 'general' =
          options?.accountTypeOverride || 'parent';

        // 1. Switch IndexedDB & scoped localStorage IMMEDIATELY to THIS Gmail user's private database!
        const targetScope = `u_${fbUser.uid}`;
        const switchedAccount = getActiveLocalDbScope() !== targetScope;
        await setActiveLocalDbScope(targetScope);
        notifyComputerProgressScopeChanged();

        if (switchedAccount) {
          // Immediately wipe in-memory state from any previous user on this browser
          setStudentProfiles([]);
          setActiveStudentId(null);
          setReadingProgress([]);
          setStudySessions([]);
          setAiConversations([]);
          setPracticeSets([]);
          setExamAttempts([]);
          setAssignments([]);
          setCustomQaItems([]);
          setCdcState(createDefaultCdcLearningState());
          setCloudProfile(null);
          try {
            localStorage.removeItem(SESSION_STUDENT_ID_KEY);
          } catch {
            // ignore
          }
        }

        // 2. Ensure THIS user's isolated local account record exists inside their own IndexedDB
        let acc = await getLocalAccount();
        if (!acc || acc.parentName !== displayName) {
          const newAcc: LocalAuthAccount = {
            ...(acc || {
              id: 'primary',
              studentRequiresPin: false,
              autoLockMinutes: 15,
              setupCompleted: true,
              credentialVersion: 3,
              createdAt: now,
            }),
            id: 'primary',
            parentName: displayName,
            setupCompleted: true,
            updatedAt: now,
          };
          await saveLocalAccount(newAcc);
          acc = newAcc;
          setAccount(newAcc);
        }

        // 3. Load ONLY THIS user's cloud & local data (NEVER copy another user's children!)
        const [localStudents, cloudChildren, cloudProgress, cloudSessions] = await Promise.all([
          dbGetAll<StudentProfile>('studentProfiles'),
          loadCloudChildren().catch(() => [] as CloudChildProfile[]),
          loadCloudReadingProgress().catch(() => [] as CloudReadingProgressRecord[]),
          loadCloudStudySessions().catch(() => [] as CloudStudySessionRecord[]),
        ]);

        const mergedById = new Map<string, StudentProfile>();
        for (const ls of localStudents) {
          if (isRealParentCreatedChild(ls) && ls.ownerId === fbUser.uid) {
            mergedById.set(ls.id, ls);
          } else {
            await dbDelete('studentProfiles', ls.id).catch(() => {});
          }
        }

        for (const cc of cloudChildren) {
          if (cc.ownerId !== fbUser.uid) continue;
          const gradeNum = clampClassNumber(cc.gradeNumber || 1);
          const cls = await ensureClassroomForGrade(gradeNum, cc.academicYear);
          const existing = mergedById.get(cc.id);
          const syncedChild: StudentProfile = {
            id: cc.id,
            ownerId: fbUser.uid,
            name: cc.name,
            loginId: cc.loginId,
            gradeNumber: gradeNum,
            classroomId: cls.id,
            classLevel: normalizeClassLabelForUi(undefined, gradeNum),
            academicYear: cc.academicYear || existing?.academicYear || '2083 BS (2026-2027)',
            dailyGoalMinutes: cc.dailyGoalMinutes || existing?.dailyGoalMinutes || 45,
            passcodeHash: cc.passcodeHash || existing?.passcodeHash,
            avatarColor: cc.avatarColor || existing?.avatarColor || 'emerald',
            schoolName: existing?.schoolName || '',
            createdAt: existing?.createdAt || now,
            updatedAt: now,
          };
          if (!isRealParentCreatedChild(syncedChild)) continue;
          await dbPut('studentProfiles', syncedChild);
          mergedById.set(cc.id, syncedChild);
        }

        // Hydrate THIS user's own cloud reading progress & study sessions into their isolated IndexedDB
        if (cloudProgress.length > 0) {
          const existingProgs = await dbGetAll<ReadingProgress>('readingProgress');
          const progMap = new Map(existingProgs.map((p) => [p.bookId, p]));
          for (const cp of cloudProgress) {
            const cur = progMap.get(cp.bookId);
            if (!cur || cp.lastPage > cur.lastPage) {
              await dbPut('readingProgress', {
                id: cur?.id || `prog_${cp.bookId}`,
                ownerId: fbUser.uid,
                bookId: cp.bookId,
                lastPage: cp.lastPage,
                totalPages: Math.max(cp.totalPages || 1, cp.lastPage),
                completedChapterIds: cur?.completedChapterIds || [],
                bookmarks: cur?.bookmarks || [],
                highlights: cur?.highlights || [],
                totalReadingMinutes: Math.max(
                  cur?.totalReadingMinutes || 0,
                  cp.totalReadingMinutes || 0
                ),
                updatedAt: now,
              });
            }
          }
        }

        if (cloudSessions.length > 0) {
          const existingSess = await dbGetAll<StudySession>('studySessions');
          const sessIds = new Set(existingSess.map((s) => s.id));
          for (const cs of cloudSessions) {
            if (!sessIds.has(cs.id)) {
              const activityType: StudySession['activityType'] =
                cs.activityType === 'reading' ||
                cs.activityType === 'ai_teacher' ||
                cs.activityType === 'practice_qa' ||
                cs.activityType === 'exam' ||
                cs.activityType === 'homework'
                  ? cs.activityType
                  : 'reading';
              await dbPut('studySessions', {
                id: cs.id,
                ownerId: fbUser.uid,
                subjectId: 'cloud',
                subjectName: cs.subjectName,
                activityType,
                durationMinutes: cs.durationMinutes,
                dateKey: cs.dateKey,
                summary: cs.summary,
                createdAt: now,
              } as StudySession);
            }
          }
        }

        // Ensure classrooms exist for THIS user's children + Grade 1, and register all CDC books per class
        const existingClasses = await dbGetAll<ClassroomRecord>('classrooms');
        if (existingClasses.length === 0) {
          const defaultG1 = createDefaultGrade1Classroom(fbUser.uid, '2083 BS (2026-2027)');
          await dbPut('classrooms', defaultG1);
        }
        for (const child of mergedById.values()) {
          const gradeNum = extractGradeFromStudent(child);
          await ensureClassroomForGrade(gradeNum, child.academicYear);
          // Mirror ONLY this user's own locally-created children to cloud if not synced yet
          if (
            child.ownerId === fbUser.uid &&
            child.passcodeHash &&
            !cloudChildren.some((c) => c.id === child.id)
          ) {
            void saveCloudChild(child.id, {
              name: child.name,
              loginId: child.loginId || sanitizeChildLoginId(child.name, 'child'),
              gradeNumber: gradeNum,
              academicYear: child.academicYear || '2083 BS (2026-2027)',
              dailyGoalMinutes: child.dailyGoalMinutes || 45,
              passcodeHash: child.passcodeHash,
              avatarColor: child.avatarColor || 'emerald',
            }).catch(() => {});
          }
        }
        await autoRegisterCachedCdcBooks(fbUser.uid).catch(() => 0);

        // Atomically sync or create Firestore profile strictly at /users/{fbUser.uid}.
        // Retry once with a refreshed token so newly created User ID accounts never silently miss their Firestore doc.
        const firstChild = Array.from(mergedById.values())[0];
        const profileDefaults = {
          displayName,
          studentName: firstChild?.name || displayName,
          activeGrade: firstChild ? extractGradeFromStudent(firstChild) : 1,
          preferredLanguage,
          themeMode,
          dailyGoalMinutes: firstChild?.dailyGoalMinutes || 45,
          stars: switchedAccount ? 0 : cdcState.stars || 0,
          streakDays: 1,
          accountType: resolvedAccountType,
        };
        let cloud: CloudUserProfile | null = null;
        let lastSyncErr: unknown = null;
        for (let attempt = 0; attempt < 2; attempt += 1) {
          try {
            cloud = await syncOrCreateCloudUserProfile(fbUser, profileDefaults);
            if (cloud || (typeof navigator !== 'undefined' && !navigator.onLine)) {
              lastSyncErr = null;
              break;
            }
          } catch (syncErr) {
            lastSyncErr = syncErr;
          }
          if (attempt === 0) {
            await fbUser.getIdToken(true).catch(() => {});
            await new Promise((r) => setTimeout(r, 350));
          }
        }
        if (lastSyncErr) {
          console.warn('Firestore profile sync error after retry:', lastSyncErr);
        }
        if (cloud) {
          setCloudProfile(cloud);
        }

        const effectiveDisplayName =
          options?.preferCloudProfileName && cloud?.displayName ? cloud.displayName : displayName;

        const gmailInfo: GmailAccountInfo = {
          uid: fbUser.uid,
          email: safeEmail,
          displayName: effectiveDisplayName,
          photoURL: fbUser.photoURL || undefined,
        };
        setFirebaseUser(gmailInfo);
        setUser({
          uid: fbUser.uid,
          displayName: effectiveDisplayName,
          role: 'parent',
          email: safeEmail,
          photoURL: fbUser.photoURL || undefined,
          authProvider: resolvedProvider,
        });
        setStudentViewMode(false);
        const effectiveAccountType = options?.accountTypeOverride || cloud?.accountType || 'parent';
        setActiveView(effectiveAccountType === 'parent' ? 'parent' : 'dashboard');

        try {
          localStorage.removeItem(DEV_LOGGED_OUT_KEY);
          localStorage.setItem(SESSION_KEY, 'parent');
        } catch {
          // ignore
        }

        await appendSecurityAuditLog({
          type: 'parent_login_success',
          actorRole: 'parent',
          success: true,
          message: isUserIdAcc
            ? `Account signed in via User ID (${displayLabel}).`
            : `Parent signed in via Google (${safeEmail}).`,
        });
        await refreshSecurityAuditLogs();
        await refreshAllData();
        const toastLabel = isUserIdAcc ? displayLabel : resolvedEmail || effectiveDisplayName;
        showToast(
          isUserIdAcc
            ? preferredLanguage === 'en'
              ? `Signed in as ${toastLabel}`
              : `${toastLabel} खातामा लगइन भयो`
            : preferredLanguage === 'en'
              ? `Signed in with Google (${toastLabel})`
              : `Gmail बाट अलग खाता लगइन भयो (${toastLabel})`
        );
      } finally {
        if (!alreadyLocked) {
          gmailLoginInProgressRef.current = false;
        }
      }
    },
    [
      cdcState.stars,
      ensureClassroomForGrade,
      preferredLanguage,
      refreshAllData,
      refreshSecurityAuditLogs,
      setActiveStudentId,
      setActiveView,
      showToast,
      themeMode,
    ]
  );

  completeParentGoogleSignInRef.current = completeParentGoogleSignIn;

  const loginWithGmail = useCallback(async (): Promise<{
    ok: boolean;
    redirecting?: boolean;
    error?: string;
  }> => {
    try {
      const outcome = await signInWithGmailPopup();
      if (outcome.redirected) {
        return { ok: true, redirecting: true };
      }
      const fbUser = outcome.user;
      if (!fbUser || !fbUser.uid) {
        return { ok: false, error: 'Gmail खाता प्रमाणित हुन सकेन। कृपया पुनः प्रयास गर्नुहोस्।' };
      }
      await completeParentGoogleSignIn(fbUser, outcome.email);
      return { ok: true };
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';
      const msg = err instanceof Error ? err.message : String(err);

      if (
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request' ||
        msg.includes('popup-closed-by-user') ||
        msg.includes('cancelled-popup-request')
      ) {
        return { ok: false, error: 'Google लगइन पपअप बन्द भयो। कृपया पुनः प्रयास गर्नुहोस्।' };
      }
      if (code === 'auth/popup-blocked' || msg.includes('popup-blocked')) {
        return {
          ok: false,
          error:
            'ब्राउजरले Google लगइन पपअप रोक्यो। कृपया पपअप अनुमति दिनुहोस् वा तलको अफलाइन अभिभावक पासवर्ड प्रयोग गर्नुहोस्।',
        };
      }
      if (code === 'auth/unauthorized-domain' || msg.includes('unauthorized-domain')) {
        const host = typeof window !== 'undefined' ? window.location.hostname : '';
        return {
          ok: false,
          error: `यो डोमेन (${host || 'current domain'}) Firebase Authorized domains मा थपिएको छैन। Firebase Console → Authentication → Settings → Authorized domains मा "${host || 'school.erpshop.workers.dev'}" थप्नुहोस् (वा तलको अभिभावक पासवर्ड प्रयोग गर्नुहोस्)।`,
        };
      }
      if (
        code === 'auth/network-request-failed' ||
        msg.toLowerCase().includes('network')
      ) {
        return {
          ok: false,
          error: 'इन्टरनेट जडान छैन वा कमजोर छ। कृपया तलको अफलाइन अभिभावक पासवर्डबाट लगइन गर्नुहोस्।',
        };
      }
      return {
        ok: false,
        error: `Gmail लगइन असफल भयो (${code || msg.slice(0, 90)})। कृपया पुनः प्रयास गर्नुहोस्।`,
      };
    }
  }, [completeParentGoogleSignIn]);

  const mapUserIdAuthError = useCallback((err: unknown): string => {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code || '')
        : '';
    const msg = err instanceof Error ? err.message : String(err);
    const isEn = preferredLanguage === 'en';

    if (msg === 'INVALID_USER_ID' || code === 'auth/invalid-email') {
      return isEn
        ? 'Use 3–40 characters: lowercase letters (a-z), numbers (0-9), dot (.), underscore (_), or dash (-).'
        : 'User ID मा सानो अङ्ग्रेजी अक्षर (a-z), अंक (0-9), डट (.), अन्डरस्कोर (_) वा ड्यास (-) मात्र राख्नुहोस् (३–४० अक्षर)।';
    }
    if (code === 'auth/operation-not-allowed') {
      return isEn
        ? 'Email/Password login is disabled in Firebase Console. Enable it under Authentication → Sign-in method.'
        : 'Firebase मा Email/Password लगइन चालू छैन। Firebase Console → Authentication → Sign-in method → Email/Password → Enable गर्नुहोस्।';
    }
    if (code === 'auth/email-already-in-use') {
      return isEn
        ? 'This User ID already exists. Please choose another ID or switch to the "User ID Login" tab.'
        : 'यो User ID पहिले नै बनिसकेको छ। कृपया अर्को User ID छान्नुहोस् वा "User ID लगइन" ट्याबबाट लगइन गर्नुहोस्।';
    }
    if (code === 'auth/weak-password') {
      return isEn
        ? 'Password must be at least 6 characters.'
        : 'पासवर्ड कम्तीमा ६ अक्षर वा अंकको हुनुपर्छ।';
    }
    if (
      code === 'auth/invalid-credential' ||
      code === 'auth/wrong-password' ||
      code === 'auth/user-not-found'
    ) {
      return isEn
        ? 'Incorrect User ID or password. Please check and try again.'
        : 'User ID वा पासवर्ड मिलेन। कृपया User ID र पासवर्ड पुनः जाँच गर्नुहोस्।';
    }
    if (code === 'auth/user-disabled') {
      return isEn
        ? 'This account has been disabled by the administrator.'
        : 'यो खाता एडमिनद्वारा बन्द गरिएको छ।';
    }
    if (code === 'auth/too-many-requests') {
      return isEn
        ? 'Too many failed attempts. Please wait a few minutes and try again.'
        : 'धेरै पटक गलत प्रयास भयो। कृपया केही मिनेटपछि फेरि प्रयास गर्नुहोस्।';
    }
    if (code === 'auth/network-request-failed' || msg.toLowerCase().includes('network')) {
      return isEn
        ? 'No internet connection. Please connect to the internet and try again.'
        : 'इन्टरनेट जडान छैन। कृपया इन्टरनेट चालू गरेर पुनः प्रयास गर्नुहोस्।';
    }
    return isEn
      ? `Sign-in / account action failed (${code || msg.slice(0, 80)}).`
      : `लगइन / खाता प्रक्रिया पूरा हुन सकेन (${code || msg.slice(0, 80)})।`;
  }, [preferredLanguage]);

  const registerWithUserId = useCallback(
    async (params: {
      fullName: string;
      userId: string;
      password: string;
      accountType: 'parent' | 'student' | 'general';
    }): Promise<{ ok: boolean; error?: string }> => {
      const cleanName = params.fullName.trim();
      const cleanUserId = normalizeUserId(params.userId);
      if (cleanName.length < 2) {
        return {
          ok: false,
          error:
            preferredLanguage === 'en'
              ? 'Please enter your full name (at least 2 characters).'
              : 'कृपया पूरा नाम लेख्नुहोस् (कम्तीमा २ अक्षर)।',
        };
      }
      if (!isValidUserIdFormat(cleanUserId)) {
        return {
          ok: false,
          error:
            preferredLanguage === 'en'
              ? 'Use lowercase letters (a-z), numbers (0-9), ., _, - (3–40 chars).'
              : 'User ID मा सानो अङ्ग्रेजी अक्षर (a-z), अंक (0-9), ., _, - मात्र राख्नुहोस् (३–४० अक्षर)।',
        };
      }
      if (!params.password || params.password.length < 6) {
        return {
          ok: false,
          error:
            preferredLanguage === 'en'
              ? 'Password must be at least 6 characters.'
              : 'पासवर्ड कम्तीमा ६ अक्षर वा अंकको हुनुपर्छ।',
        };
      }
      gmailLoginInProgressRef.current = true;
      try {
        const outcome = await createAccountWithUserId({
          fullName: cleanName,
          userId: cleanUserId,
          password: params.password,
        });
        await completeParentGoogleSignIn(outcome.user, outcome.email, {
          accountTypeOverride: params.accountType,
          authProvider: 'user_id',
          displayNameOverride: outcome.displayName,
        });
        return { ok: true };
      } catch (err) {
        return { ok: false, error: mapUserIdAuthError(err) };
      } finally {
        gmailLoginInProgressRef.current = false;
      }
    },
    [completeParentGoogleSignIn, mapUserIdAuthError, preferredLanguage]
  );

  const loginWithUserId = useCallback(
    async (params: {
      userId: string;
      password: string;
    }): Promise<{ ok: boolean; error?: string }> => {
      const strippedRaw = (params.userId || '')
        .trim()
        .toLowerCase()
        .replace(/@accounts\.mysmartschool\.app$/i, '');
      const cleanUserId = normalizeUserId(strippedRaw);
      if (!cleanUserId) {
        return {
          ok: false,
          error:
            preferredLanguage === 'en'
              ? 'Please enter your User ID.'
              : 'कृपया सही User ID लेख्नुहोस्।',
        };
      }
      if (!params.password) {
        return {
          ok: false,
          error:
            preferredLanguage === 'en'
              ? 'Please enter your password.'
              : 'कृपया पासवर्ड लेख्नुहोस्।',
        };
      }
      gmailLoginInProgressRef.current = true;
      try {
        if (!isValidUserIdFormat(cleanUserId)) {
          // Check if it is a shorter local Child ID created by a parent
          const localStuds = await dbGetAll<StudentProfile>('studentProfiles');
          const matchedChild = localStuds.find(
            (s) =>
              isRealParentCreatedChild(s) &&
              ((s.loginId || '').trim().toLowerCase() === cleanUserId ||
                s.name.trim().toLowerCase() === cleanUserId)
          );
          if (matchedChild) {
            const childRes = await loginAsStudent({
              studentId: matchedChild.id,
              password: params.password,
            });
            return childRes.ok ? { ok: true } : { ok: false, error: childRes.error };
          }
          return {
            ok: false,
            error:
              preferredLanguage === 'en'
                ? 'Please enter a valid User ID (3–40 chars).'
                : 'कृपया सही User ID लेख्नुहोस् (३–४० अक्षर)।',
          };
        }

        const outcome = await signInWithUserId({
          userId: cleanUserId,
          password: params.password,
        });
        await completeParentGoogleSignIn(outcome.user, outcome.email, {
          authProvider: 'user_id',
          displayNameOverride: outcome.displayName,
          preferCloudProfileName: true,
        });
        return { ok: true };
      } catch (err) {
        const code =
          typeof err === 'object' && err !== null && 'code' in err
            ? String((err as { code?: unknown }).code || '')
            : '';
        // If Firebase User ID wasn't found/matched, also check if user entered a parent-created Child ID
        if (
          code === 'auth/invalid-credential' ||
          code === 'auth/wrong-password' ||
          code === 'auth/user-not-found'
        ) {
          try {
            const localStuds = await dbGetAll<StudentProfile>('studentProfiles');
            const matchedChild = localStuds.find(
              (s) =>
                isRealParentCreatedChild(s) &&
                ((s.loginId || '').trim().toLowerCase() === cleanUserId ||
                  s.name.trim().toLowerCase() === cleanUserId)
            );
            if (matchedChild) {
              const childRes = await loginAsStudent({
                studentId: matchedChild.id,
                password: params.password,
              });
              if (childRes.ok) return { ok: true };
              return { ok: false, error: childRes.error };
            }
          } catch {
            // fall through to standard User ID error message
          }
        }
        return { ok: false, error: mapUserIdAuthError(err) };
      } finally {
        gmailLoginInProgressRef.current = false;
      }
    },
    [completeParentGoogleSignIn, loginAsStudent, mapUserIdAuthError, preferredLanguage]
  );

  const unlockParentWithGmail = useCallback(async (): Promise<{
    ok: boolean;
    redirecting?: boolean;
    error?: string;
  }> => {
    const res = await loginWithGmail();
    if (!res.ok) return res;
    if (res.redirecting) return res;
    const cb = pendingUnlockCallbackRef.current;
    pendingUnlockCallbackRef.current = null;
    setParentLockModalOpen(false);
    setParentLockReason(null);
    if (cb) {
      cb();
    }
    return { ok: true };
  }, [loginWithGmail]);

  const activeStudent = useMemo(() => {
    if (studentProfiles.length === 0) return null;
    if (activeStudentId) {
      const found = studentProfiles.find((s) => s.id === activeStudentId);
      if (found) return found;
    }
    return studentProfiles[0] ?? null;
  }, [studentProfiles, activeStudentId]);

  const isAdmin = user?.role === 'parent';
  const effectiveRole: UserRole = isAdmin && !studentViewMode ? 'parent' : 'student';

  const guardParentAction = useCallback(
    (action: PermissionAction, detail?: string) => {
      if (!canRolePerform(effectiveRole, action)) {
        void appendSecurityAuditLog({
          type: 'child_action_blocked',
          actorRole: effectiveRole,
          action,
          success: false,
          message: detail || `Blocked restricted action "${action}" in Child Learning Mode.`,
        }).then(() => refreshSecurityAuditLogs());
        showToast(PARENT_LOCK_MESSAGE_NE);
        assertParentPermission(effectiveRole, action);
      }
    },
    [effectiveRole, refreshSecurityAuditLogs, showToast]
  );

  const updateParentPassword = useCallback(
    async (currentPassword: string, newPassword: string): Promise<{ ok: boolean; error?: string }> => {
      guardParentAction('change_parent_password', 'Attempted to change Parent Password without Parent Mode.');
      const acc = await getLocalAccount();
      if (!acc) return { ok: false, error: 'Parent account not found.' };

      const targetHash = acc.parentPasswordHash || acc.parentPinHash;
      const verified =
        acc.parentPasswordHash === 'server_managed'
          ? true
          : await verifySecretStrong(currentPassword, targetHash);
      if (!verified) {
        return { ok: false, error: 'हालको अभिभावक पासवर्ड मिलेन।' };
      }

      const passCheck = validateStrongPassword(newPassword, acc.parentName);
      if (!passCheck.valid) {
        return { ok: false, error: passCheck.errorsNe[0] || passCheck.errors[0] };
      }

      if (canReachLocalServer() && parentAuthToken) {
        try {
          const resp = await fetch('/api/auth/change-credentials', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${parentAuthToken}`,
            },
            body: JSON.stringify({ currentPassword, newPassword }),
          });
          if (!resp.ok && acc.parentPasswordHash === 'server_managed') {
            const d = (await resp.json().catch(() => ({}))) as { error?: string };
            return { ok: false, error: d.error || 'हालको अभिभावक पासवर्ड मिलेन।' };
          }
        } catch {
          // ignore in offline mode
        }
      }

      const nextHash = await hashSecretStrong(newPassword);
      const updated: LocalAuthAccount = {
        ...acc,
        parentPasswordHash: nextHash,
        credentialVersion: 3,
        updatedAt: Date.now(),
      };
      await saveLocalAccount(updated);
      setAccount(updated);
      await appendSecurityAuditLog({
        type: 'parent_password_changed',
        actorRole: 'parent',
        action: 'change_parent_password',
        success: true,
        message: 'Parent Login Password updated securely.',
      });
      await refreshSecurityAuditLogs();
      showToast('नयाँ अभिभावक पासवर्ड सुरक्षित रूपमा सेभ भयो।');
      return { ok: true };
    },
    [guardParentAction, parentAuthToken, refreshSecurityAuditLogs, showToast]
  );

  const updateSecuritySettings = useCallback(
    async (params: {
      currentPassword: string;
      autoLockMinutes?: number;
      rotateRecoveryCode?: boolean;
      recoveryQuestion?: string;
      recoveryAnswer?: string;
    }): Promise<{ ok: boolean; error?: string; newRecoveryCode?: string }> => {
      guardParentAction('change_security_settings', 'Attempted to update security settings without Parent Mode.');
      const acc = await getLocalAccount();
      if (!acc) return { ok: false, error: 'Parent account not found.' };

      const targetHash = acc.parentPasswordHash || acc.parentPinHash;
      const verified =
        acc.parentPasswordHash === 'server_managed'
          ? true
          : await verifySecretStrong(params.currentPassword, targetHash);
      if (!verified) {
        return { ok: false, error: 'हालको अभिभावक पासवर्ड मिलेन।' };
      }

      let nextRecoveryQuestion = acc.recoveryQuestion;
      let nextRecoveryAnswerHash = acc.recoveryAnswerHash;
      if (params.recoveryQuestion && params.recoveryAnswer) {
        const cleanQ = params.recoveryQuestion.trim().slice(0, 180);
        const cleanA = normalizeRecoveryInput(params.recoveryAnswer);
        if (cleanQ.length < 4 || cleanA.length < 2) {
          return { ok: false, error: 'कृपया मान्य सुरक्षा प्रश्न र कम्तीमा २ अक्षरको उत्तर लेख्नुहोस्।' };
        }
        nextRecoveryQuestion = cleanQ;
        nextRecoveryAnswerHash = await hashSecretStrong(cleanA);
      }

      const autoLockMinutes =
        typeof params.autoLockMinutes === 'number'
          ? Math.max(5, Math.min(60, Math.round(params.autoLockMinutes)))
          : acc.autoLockMinutes ?? 10;

      let newRecoveryCode: string | undefined;
      if (canReachLocalServer() && parentAuthToken) {
        try {
          const res = await fetch('/api/auth/change-credentials', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${parentAuthToken}`,
            },
            body: JSON.stringify({
              currentPassword: params.currentPassword,
              autoLockMinutes,
              rotateRecoveryCode: params.rotateRecoveryCode,
              recoveryQuestion: params.recoveryQuestion,
              recoveryAnswer: params.recoveryAnswer,
            }),
          });
          if (res.ok) {
            const data = (await res.json()) as { newRecoveryCode?: string };
            if (data.newRecoveryCode) {
              newRecoveryCode = data.newRecoveryCode;
            }
          } else if (acc.parentPasswordHash === 'server_managed') {
            return { ok: false, error: 'हालको अभिभावक पासवर्ड मिलेन।' };
          }
        } catch {
          // ignore offline
        }
      }

      let recoveryCodeHash = acc.recoveryCodeHash;
      if (params.rotateRecoveryCode) {
        if (!newRecoveryCode) {
          newRecoveryCode = generateRecoveryCode();
        }
        recoveryCodeHash = await hashSecretStrong(newRecoveryCode.toLowerCase());
      }

      const updated: LocalAuthAccount = {
        ...acc,
        autoLockMinutes,
        recoveryQuestion: nextRecoveryQuestion,
        recoveryAnswerHash: nextRecoveryAnswerHash,
        recoveryCodeHash,
        updatedAt: Date.now(),
      };
      await saveLocalAccount(updated);
      setAccount(updated);
      await appendSecurityAuditLog({
        type: 'security_settings_updated',
        actorRole: 'parent',
        action: 'change_security_settings',
        success: true,
        message: `Security settings updated (Auto-lock: ${autoLockMinutes} min${newRecoveryCode ? ', Recovery code rotated' : ''}${params.recoveryQuestion ? ', Recovery question updated' : ''}).`,
      });
      await refreshSecurityAuditLogs();
      showToast('सुरक्षा सेटिङहरू सुरक्षित रूपमा अपडेट भयो।');
      return { ok: true, newRecoveryCode };
    },
    [guardParentAction, parentAuthToken, refreshSecurityAuditLogs, showToast]
  );

  const recoverParentAccount = useCallback(
    async (params: {
      method: 'recovery_code' | 'security_question';
      proof: string;
      newPassword: string;
    }): Promise<{ ok: boolean; error?: string; newRecoveryCode?: string }> => {
      if (user && effectiveRole !== 'parent') {
        guardParentAction('change_parent_password', 'Blocked Child Learning Mode attempt to run Parent Password Recovery.');
      }

      const acc = await getLocalAccount();
      if (!acc) return { ok: false, error: 'Parent account not found.' };

      const lockedSec = await getLockoutRemainingSeconds();
      if (lockedSec > 0) {
        setLockoutRemainingSeconds(lockedSec);
        return { ok: false, error: `खाता अस्थायी रूपमा लक छ। कृपया ${lockedSec} सेकेन्ड पर्खनुहोस्।` };
      }

      const normalizedProof = normalizeRecoveryInput(params.proof);
      if (!normalizedProof) {
        return { ok: false, error: 'कृपया रिकभरी कोड वा सुरक्षा प्रश्नको उत्तर लेख्नुहोस्।' };
      }

      if (!params.newPassword) {
        return { ok: false, error: 'कृपया नयाँ बलियो पासवर्ड लेख्नुहोस्।' };
      }

      const passCheck = validateStrongPassword(params.newPassword, acc.parentName);
      if (!passCheck.valid) {
        return { ok: false, error: passCheck.errorsNe[0] || passCheck.errors[0] };
      }

      let proofOk = false;
      if (acc.parentPasswordHash !== 'server_managed') {
        proofOk =
          params.method === 'recovery_code'
            ? await verifySecretStrong(normalizedProof, acc.recoveryCodeHash)
            : await verifySecretStrong(normalizedProof, acc.recoveryAnswerHash);
      }

      let newRecoveryCode: string | undefined;
      if (canReachLocalServer()) {
        try {
          const res = await fetch('/api/auth/recover', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(params),
          });
          if (res.ok) {
            const data = (await res.json()) as { newRecoveryCode?: string };
            proofOk = true;
            if (data.newRecoveryCode) {
              newRecoveryCode = data.newRecoveryCode;
            }
          }
        } catch {
          // ignore offline
        }
      }

      if (!proofOk) {
        const fail = await recordFailedAuthAttempt('guest', `Failed recovery attempt (${params.method})`);
        setLockoutRemainingSeconds(fail.remainingSeconds);
        await appendSecurityAuditLog({
          type: 'parent_recovery_failed',
          actorRole: 'guest',
          success: false,
          message: `Parent recovery verification failed (${params.method}).`,
        });
        await refreshSecurityAuditLogs();
        return {
          ok: false,
          error: 'रिकभरी प्रमाण मिलेन। कृपया सही रिकभरी कोड वा सुरक्षा उत्तर लेख्नुहोस्।',
        };
      }

      let nextRecoveryCodeHash = acc.recoveryCodeHash;
      if (params.method === 'recovery_code') {
        if (!newRecoveryCode) {
          newRecoveryCode = generateRecoveryCode();
        }
        nextRecoveryCodeHash = await hashSecretStrong(newRecoveryCode.toLowerCase());
      }

      const updated: LocalAuthAccount = {
        ...acc,
        parentPasswordHash: await hashSecretStrong(params.newPassword),
        recoveryCodeHash: nextRecoveryCodeHash,
        credentialVersion: 3,
        updatedAt: Date.now(),
      };

      await saveLocalAccount(updated);
      await clearLockoutState();
      setLockoutRemainingSeconds(0);
      setAccount(updated);
      await appendSecurityAuditLog({
        type: 'parent_recovery_success',
        actorRole: 'parent',
        success: true,
        message: `Parent Password safely recovered via ${params.method}.`,
      });
      await refreshSecurityAuditLogs();
      showToast('नयाँ अभिभावक पासवर्ड सुरक्षित रूपमा अपडेट भयो! अब नयाँ पासवर्डबाट लगइन गर्नुहोस्।');
      return { ok: true, newRecoveryCode };
    },
    [user, effectiveRole, guardParentAction, refreshSecurityAuditLogs, showToast]
  );

  const revokeServerSession = useCallback(async (token: string | null) => {
    if (!token || !canReachLocalServer()) return;
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      // ignore offline
    }
  }, []);

  const exitParentMode = useCallback(async () => {
    const prevToken = parentAuthToken;
    setParentAuthToken(null);
    await revokeServerSession(prevToken);
    const studs = await dbGetAll<StudentProfile>('studentProfiles');
    const chosen =
      (activeStudentId ? studs.find((s) => s.id === activeStudentId) : null) || studs[0] || null;
    if (!chosen) {
      // No child ID created yet — send back to login screen safely
      setStudentViewMode(false);
      setUser(null);
      try {
        localStorage.removeItem(SESSION_KEY);
      } catch {
        // ignore
      }
      showToast('पहिले कम्तीमा एक बच्चाको ID बनाउनुहोस्।');
      return;
    }
    const childGrade = extractGradeFromStudent(chosen);
    const cls = await ensureClassroomForGrade(childGrade, chosen.academicYear);
    setActiveStudentId(chosen.id);
    setActiveClassroomId(cls.id);
    setUser({
      uid: chosen.id,
      displayName: chosen.name,
      role: 'student',
    });
    setStudentViewMode(false);
    setActiveView('dashboard');
    try {
      localStorage.setItem(SESSION_KEY, 'student');
      localStorage.setItem(SESSION_STUDENT_ID_KEY, chosen.id);
      localStorage.removeItem(DEV_LOGGED_OUT_KEY);
    } catch {
      // ignore
    }
    clearDevTestingSession(false);
    await appendSecurityAuditLog({
      type: 'parent_mode_exited',
      actorRole: 'parent',
      success: true,
      message: `Parent exited Parent Control Mode — switched to Child "${chosen.name}" (Class ${childGrade}).`,
    });
    await refreshSecurityAuditLogs();
    showToast(`Parent Mode बन्द भयो — अब ${chosen.name} (कक्षा ${childGrade}) को पढाइ सक्रिय छ।`);
  }, [
    activeStudentId,
    ensureClassroomForGrade,
    parentAuthToken,
    refreshSecurityAuditLogs,
    revokeServerSession,
    setActiveStudentId,
    setActiveView,
    showToast,
  ]);

  const logout = useCallback(async () => {
    const prevToken = parentAuthToken;
    setParentAuthToken(null);
    await revokeServerSession(prevToken);
    if (firebaseAuth.currentUser) {
      await signOutFirebase().catch(() => {});
    }
    setFirebaseUser(null);
    setCloudProfile(null);
    setStudentViewMode(false);
    setActiveView('dashboard');
    setActiveBookId(null);
    setParentLockModalOpen(false);
    setParentLockReason(null);
    pendingUnlockCallbackRef.current = null;
    setUser(null);
    try {
      localStorage.removeItem(SESSION_KEY);
      localStorage.setItem(DEV_LOGGED_OUT_KEY, '1');
    } catch {
      // ignore
    }
    clearDevTestingSession(true);
  }, [parentAuthToken, revokeServerSession, setActiveView]);

  // Switch Family / Clear active Gmail account link on a shared browser or computer
  // (NEVER deletes any cloud data in Firestore — just detaches this browser so another person can sign in cleanly)
  const switchFamilyOnDevice = useCallback(async () => {
    await logout();
    await setActiveLocalDbScope('local');
    notifyComputerProgressScopeChanged();
    setActiveStudentId(null);
    setStudentProfiles([]);
    setReadingProgress([]);
    setStudySessions([]);
    setAiConversations([]);
    setPracticeSets([]);
    setExamAttempts([]);
    setAssignments([]);
    setCustomQaItems([]);
    setCdcState(createDefaultCdcLearningState());
    try {
      localStorage.removeItem(SESSION_STUDENT_ID_KEY);
    } catch {
      // ignore
    }
    await refreshAllData();
    showToast(
      preferredLanguage === 'en'
        ? 'Switched to a fresh login screen. Sign in with any User ID or Gmail account.'
        : 'नयाँ खाताका लागि लगइन स्क्रिन खाली गरियो। अब अर्को User ID वा Gmail बाट लगइन गर्नुहोस्।'
    );
  }, [logout, preferredLanguage, refreshAllData, setActiveStudentId, showToast]);

  const resetDeviceToFreshSetup = useCallback(
    async (currentPassword: string): Promise<{ ok: boolean; error?: string }> => {
      const cleaned = (currentPassword || '').trim();
      if (!cleaned) {
        return { ok: false, error: 'कृपया वर्तमान अभिभावक पासवर्ड लेख्नुहोस्।' };
      }

      // Verify against server first (clears parent-security.json + parent-setup-state.json)
      let serverResetDone = false;
      try {
        const resp = await fetch('/api/auth/reset-device', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ currentPassword: cleaned }),
        });
        if (resp.ok) {
          serverResetDone = true;
        } else if (resp.status === 401 || resp.status === 429) {
          const data = (await resp.json().catch(() => ({}))) as { error?: string };
          return {
            ok: false,
            error: data.error || 'वर्तमान अभिभावक पासवर्ड मिलेन।',
          };
        }
      } catch {
        // Fallback to local verification when server is unreachable
      }

      if (!serverResetDone && account) {
        const localPassOk = account.parentPasswordHash
          ? await verifySecretStrong(cleaned, account.parentPasswordHash)
          : false;
        const localCodeOk = account.recoveryCodeHash
          ? await verifySecretStrong(normalizeRecoveryInput(cleaned), account.recoveryCodeHash)
          : false;
        if (!localPassOk && !localCodeOk) {
          return { ok: false, error: 'वर्तमान अभिभावक पासवर्ड मिलेन।' };
        }
      }

      await clearLocalAccount();
      setParentAuthToken(null);
      setAccount(null);
      setUser(null);
      setStudentViewMode(false);
      setActiveView('dashboard');
      setActiveBookId(null);
      setParentLockModalOpen(false);
      setParentLockReason(null);
      clearLockoutState();
      try {
        localStorage.removeItem(SESSION_KEY);
      } catch {
        // ignore
      }
      clearDevTestingSession(true);
      showToast('नयाँ प्रयोगकर्ता सेटअपका लागि डिभाइस रिसेट भयो। अब नयाँ खाता बनाउनुहोस्।');
      return { ok: true };
    },
    [account, showToast]
  );

  // Automatic Inactivity Parent Lock (locks Parent Control Mode back to Child Learning Mode after timeout)
  const lastActivityRef = useRef<number>(Date.now());
  useEffect(() => {
    if (effectiveRole !== 'parent' || !user) return;
    lastActivityRef.current = Date.now();

    const bump = () => {
      lastActivityRef.current = Date.now();
    };
    const events: Array<keyof WindowEventMap> = ['mousemove', 'keydown', 'touchstart', 'pointerdown', 'click'];
    events.forEach((ev) => window.addEventListener(ev, bump, { passive: true }));

    const timeoutMinutes = Math.max(5, Math.min(60, account?.autoLockMinutes ?? 10));
    const timeoutMs = timeoutMinutes * 60 * 1000;

    const timer = window.setInterval(() => {
      if (Date.now() - lastActivityRef.current >= timeoutMs) {
        const prevToken = parentAuthToken;
        setParentAuthToken(null);
        void revokeServerSession(prevToken);
        setStudentViewMode(false);
        setUser((curr) =>
          curr
            ? {
                uid: 'local_student',
                displayName: activeStudent?.name || 'Student',
                role: 'student',
              }
            : null
        );
        setActiveView('dashboard');
        try {
          localStorage.setItem(SESSION_KEY, 'student');
        } catch {
          // ignore
        }
        void appendSecurityAuditLog({
          type: 'parent_auto_locked',
          actorRole: 'parent',
          success: true,
          message: `Parent Control Mode auto-locked after ${timeoutMinutes} minutes of inactivity.`,
        }).then(() => refreshSecurityAuditLogs());
        showToast(`निष्क्रियताका कारण (${timeoutMinutes} मिनेट) Parent Mode स्वतः लक भयो — Child Learning Mode सक्रिय छ।`);
      }
    }, 15_000);

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, bump));
      window.clearInterval(timer);
    };
  }, [effectiveRole, user, account?.autoLockMinutes, parentAuthToken, revokeServerSession, activeStudent?.name, refreshSecurityAuditLogs, showToast]);

  const requestParentUnlock = useCallback(
    (reason?: string, onUnlocked?: () => void) => {
      // STRICT SECURITY: ALWAYS require real Parent Password via ParentAuthLockModal
      // when switching from Child Mode -> Parent Mode or opening protected Parent actions.
      setParentLockReason(reason || PARENT_LOCK_MESSAGE_NE);
      pendingUnlockCallbackRef.current = onUnlocked ?? null;
      setParentLockModalOpen(true);
    },
    []
  );

  const closeParentLockModal = useCallback(() => {
    setParentLockModalOpen(false);
    setParentLockReason(null);
    pendingUnlockCallbackRef.current = null;
  }, []);

  const canPerform = useCallback(
    (action: PermissionAction) => canRolePerform(effectiveRole, action),
    [effectiveRole]
  );

  const activeClassroom = useMemo(() => {
    if (effectiveRole === 'student' && activeStudent) {
      const assignedGrade = extractGradeFromStudent(activeStudent);
      const canonicalId = assignedGrade === 1 ? DEFAULT_GRADE1_CLASSROOM_ID : `class_grade_${assignedGrade}`;
      const matched =
        classrooms.find((c) => c.id === activeStudent.classroomId && c.gradeNumber === assignedGrade) ||
        classrooms.find((c) => c.id === canonicalId) ||
        classrooms.find((c) => c.gradeNumber === assignedGrade);
      if (matched) return matched;
    }
    return (
      classrooms.find((c) => c.id === activeClassroomId) ||
      classrooms.find((c) => c.status === 'active') ||
      classrooms[0] ||
      null
    );
  }, [classrooms, activeClassroomId, effectiveRole, activeStudent]);

  // Strict enforcement: whenever a Student is active, ensure their assigned grade classroom exists & is selected
  useEffect(() => {
    if (effectiveRole !== 'student' || !activeStudent) return;
    const assignedGrade = extractGradeFromStudent(activeStudent);
    const canonicalId = assignedGrade === 1 ? DEFAULT_GRADE1_CLASSROOM_ID : `class_grade_${assignedGrade}`;
    const found =
      classrooms.find((c) => c.id === activeStudent.classroomId && c.gradeNumber === assignedGrade) ||
      classrooms.find((c) => c.id === canonicalId) ||
      classrooms.find((c) => c.gradeNumber === assignedGrade);
    if (found) {
      if (activeClassroomId !== found.id) {
        setActiveClassroomId(found.id);
      }
    } else {
      void ensureClassroomForGrade(assignedGrade, activeStudent.academicYear).then((cls) => {
        setActiveClassroomId(cls.id);
      });
    }
  }, [effectiveRole, activeStudent, classrooms, activeClassroomId, ensureClassroomForGrade]);

  const profile: UserProfile | null = useMemo(() => {
    if (!user) return null;
    return {
      uid: user.uid,
      displayName: user.role === 'student' && activeStudent ? activeStudent.name : user.displayName,
      email: 'Offline Desktop Mode',
      role: effectiveRole,
      classLevel: normalizeClassLabelForUi(activeStudent?.classLevel, activeClassroom?.gradeNumber || 1),
      preferredLanguage,
      createdAt: account?.createdAt || Date.now(),
      updatedAt: account?.updatedAt || Date.now(),
    };
  }, [user, activeStudent, activeClassroom?.gradeNumber, effectiveRole, preferredLanguage, account]);

  const loadChaptersForBook = useCallback(async (bookId: string): Promise<Chapter[]> => {
    const filtered = (await dbGetByIndex<Chapter>('chapters', 'by_bookId', bookId)).sort(
      (a, b) => a.chapterNumber - b.chapterNumber
    );
    setChaptersByBook((prev) => ({ ...prev, [bookId]: filtered }));
    return filtered;
  }, []);

  const loadChunksForBooks = useCallback(async (bookIds: string[]): Promise<TextChunk[]> => {
    if (bookIds.length === 0) return [];
    const results = await Promise.all(
      Array.from(new Set(bookIds)).map((id) => dbGetByIndex<TextChunk>('chunks', 'by_bookId', id))
    );
    return results
      .flat()
      .sort((a, b) => a.pageNumber - b.pageNumber || a.chunkIndex - b.chunkIndex);
  }, []);

  const createClassroom = useCallback(
    async (params: {
      gradeNumber: number;
      name?: string;
      academicYear: string;
      description?: string;
      makeActive?: boolean;
    }): Promise<ClassroomRecord> => {
      guardParentAction('manage_classrooms', 'Attempted to create a classroom in Child Mode.');
      const newClass = buildNewClassroomRecord({
        ownerId: LOCAL_OWNER_ID,
        gradeNumber: params.gradeNumber,
        name: params.name,
        academicYear: params.academicYear,
        description: params.description,
        status: 'active',
      });
      await dbPut('classrooms', newClass);
      setClassrooms((prev) =>
        [...prev, newClass].sort((a, b) => a.gradeNumber - b.gradeNumber || a.createdAt - b.createdAt)
      );
      if (params.makeActive !== false) {
        setActiveClassroomId(newClass.id);
        if (activeStudent) {
          const updatedStud: StudentProfile = {
            ...activeStudent,
            classLevel: newClass.name,
            academicYear: newClass.academicYear,
            updatedAt: Date.now(),
          };
          await dbPut('studentProfiles', updatedStud);
          setStudentProfiles((prev) => prev.map((s) => (s.id === updatedStud.id ? updatedStud : s)));
        }
      }
      showToast(`नयाँ कक्षा "${newClass.name}" तयार भयो!`);
      return newClass;
    },
    [guardParentAction, activeStudent, showToast]
  );

  const updateClassroom = useCallback(
    async (
      classroomId: string,
      updates: Partial<
        Pick<ClassroomRecord, 'name' | 'gradeNumber' | 'academicYear' | 'description' | 'allowStudentViewWhenArchived'>
      >
    ) => {
      guardParentAction('manage_classrooms', 'Attempted to edit a classroom in Child Mode.');
      const existing = classrooms.find((c) => c.id === classroomId);
      if (!existing) return;
      const nextGrade =
        typeof updates.gradeNumber === 'number' ? clampClassNumber(updates.gradeNumber) : existing.gradeNumber;
      const updated: ClassroomRecord = {
        ...existing,
        ...updates,
        gradeNumber: nextGrade,
        name: updates.name ? normalizeClassLabelForUi(updates.name, nextGrade) : existing.name,
        updatedAt: Date.now(),
      };
      await dbPut('classrooms', updated);
      setClassrooms((prev) => prev.map((c) => (c.id === classroomId ? updated : c)));
      showToast(`"${updated.name}" अपडेट भयो।`);
    },
    [guardParentAction, classrooms, showToast]
  );

  const setActiveClassroom = useCallback(
    async (classroomId: string) => {
      guardParentAction('manage_classrooms', 'Attempted to switch active classroom in Child Mode.');
      const target = classrooms.find((c) => c.id === classroomId);
      if (!target) return;
      setActiveClassroomId(target.id);
      showToast(`चालू कक्षा बदलियो: ${normalizeClassLabelForUi(target.name, target.gradeNumber)}`);
    },
    [guardParentAction, classrooms, showToast]
  );

  const completeAndArchiveClassroom = useCallback(
    async (classroomId: string) => {
      guardParentAction('archive_class', 'Attempted to complete/archive a classroom in Child Mode.');
      const existing = classrooms.find((c) => c.id === classroomId);
      if (!existing) return;
      const now = Date.now();
      const archived: ClassroomRecord = {
        ...existing,
        status: 'completed',
        allowStudentViewWhenArchived: false,
        completedAt: now,
        updatedAt: now,
      };
      await dbPut('classrooms', archived);
      const nextList = classrooms.map((c) => (c.id === classroomId ? archived : c));
      setClassrooms(nextList);
      if (activeClassroomId === classroomId) {
        const anotherActive = nextList.find((c) => c.status === 'active');
        if (anotherActive) {
          setActiveClassroomId(anotherActive.id);
        }
      }
      showToast(
        `"${normalizeClassLabelForUi(archived.name, archived.gradeNumber)}" बन्द र सुरक्षित Archive गरियो (कुनै डेटा डिलिट भएन)।`
      );
    },
    [guardParentAction, classrooms, activeClassroomId, showToast]
  );

  const restoreArchivedClassroom = useCallback(
    async (classroomId: string) => {
      guardParentAction('manage_classrooms', 'Attempted to restore an archived classroom in Child Mode.');
      const existing = classrooms.find((c) => c.id === classroomId);
      if (!existing) return;
      const restored: ClassroomRecord = {
        ...existing,
        status: 'active',
        updatedAt: Date.now(),
      };
      await dbPut('classrooms', restored);
      setClassrooms((prev) => prev.map((c) => (c.id === classroomId ? restored : c)));
      setActiveClassroomId(restored.id);
      showToast(`"${normalizeClassLabelForUi(restored.name, restored.gradeNumber)}" पुनः खोलियो।`);
    },
    [guardParentAction, classrooms, showToast]
  );

  const setArchivedClassStudentAccess = useCallback(
    async (classroomId: string, allow: boolean) => {
      guardParentAction('manage_classrooms', 'Attempted to change archived class student access in Child Mode.');
      const existing = classrooms.find((c) => c.id === classroomId);
      if (!existing) return;
      const updated: ClassroomRecord = {
        ...existing,
        allowStudentViewWhenArchived: allow,
        updatedAt: Date.now(),
      };
      await dbPut('classrooms', updated);
      setClassrooms((prev) => prev.map((c) => (c.id === classroomId ? updated : c)));
      const label = normalizeClassLabelForUi(updated.name, updated.gradeNumber);
      showToast(
        allow
          ? `"${label}" (Archive) अब विद्यार्थीले हेर्न सक्नेछन्।`
          : `"${label}" (Archive) मा विद्यार्थी पहुँच बन्द गरियो।`
      );
    },
    [guardParentAction, classrooms, showToast]
  );

  const promoteStudentToNewClass = useCallback(
    async (params: {
      fromClassroomId: string;
      nextGradeNumber: number;
      nextClassName?: string;
      nextAcademicYear: string;
      description?: string;
    }): Promise<ClassroomRecord> => {
      guardParentAction('promote_student', 'Attempted to promote student in Child Mode.');
      const now = Date.now();
      const targetGrade = clampClassNumber(params.nextGradeNumber);
      const prevClass = classrooms.find((c) => c.id === params.fromClassroomId);
      if (prevClass && prevClass.status === 'active') {
        const completedPrev: ClassroomRecord = {
          ...prevClass,
          status: 'completed',
          allowStudentViewWhenArchived: false,
          completedAt: now,
          updatedAt: now,
        };
        await dbPut('classrooms', completedPrev);
      }

      const nextClass = buildNewClassroomRecord({
        ownerId: LOCAL_OWNER_ID,
        gradeNumber: targetGrade,
        name: params.nextClassName,
        academicYear: params.nextAcademicYear,
        description: params.description,
        status: 'active',
        allowStudentViewWhenArchived: false,
      });
      await dbPut('classrooms', nextClass);

      setClassrooms((prev) =>
        [
          ...prev.map((c) =>
            c.id === params.fromClassroomId
              ? {
                  ...c,
                  status: 'completed' as const,
                  allowStudentViewWhenArchived: false,
                  completedAt: now,
                  updatedAt: now,
                }
              : c
          ),
          nextClass,
        ].sort((a, b) => a.gradeNumber - b.gradeNumber || a.createdAt - b.createdAt)
      );
      setActiveClassroomId(nextClass.id);

      // Update existing student profile in-place — NEVER create a duplicate student account!
      if (activeStudent) {
        const updatedStud: StudentProfile = {
          ...activeStudent,
          classLevel: nextClass.name,
          academicYear: nextClass.academicYear,
          updatedAt: now,
        };
        await dbPut('studentProfiles', updatedStud);
        setStudentProfiles((prev) => prev.map((s) => (s.id === updatedStud.id ? updatedStud : s)));
      }

      showToast(
        `बधाई छ! ${normalizeClassLabelForUi(prevClass?.name, prevClass?.gradeNumber)} सुरक्षित Archive गरियो र नयाँ चालू कक्षा "${nextClass.name}" सुरु भयो।`
      );
      return nextClass;
    },
    [guardParentAction, classrooms, activeStudent, showToast]
  );

  const getClassroomProgressSummary = useCallback(
    (classroomId: string): ClassroomProgressSummary | null => {
      const cls = classrooms.find((c) => c.id === classroomId);
      if (!cls) return null;
      return computeClassroomProgressSummary({
        classroom: cls,
        subjects,
        books,
        chaptersByBook,
        readingProgress,
        examAttempts,
        assignments,
        studySessions,
        cdcState,
      });
    },
    [classrooms, subjects, books, chaptersByBook, readingProgress, examAttempts, assignments, studySessions, cdcState]
  );

  const addSubject = useCallback(
    async (params: {
      name: string;
      iconKey: string;
      colorKey: string;
      description?: string;
      classroomId?: string;
      language?: ContentLanguage;
      coverColor?: string;
    }): Promise<Subject> => {
      guardParentAction('manage_subjects', 'Attempted to add a subject in Child Mode.');
      const now = Date.now();
      const targetClassId = params.classroomId || activeClassroom?.id || DEFAULT_GRADE1_CLASSROOM_ID;
      const item: Subject = {
        id: generateId('sub'),
        ownerId: LOCAL_OWNER_ID,
        classroomId: targetClassId,
        name: params.name.trim(),
        language: params.language || 'bilingual',
        iconKey: params.iconKey || 'book-open',
        colorKey: params.colorKey || 'blue',
        coverColor: params.coverColor || params.colorKey || 'blue',
        description: params.description?.trim() || '',
        status: 'active',
        order: subjects.length,
        createdAt: now,
        updatedAt: now,
      };
      await dbPut('subjects', item);
      setSubjects((prev) => [...prev, item]);
      return item;
    },
    [guardParentAction, activeClassroom?.id, subjects.length]
  );

  const updateSubject = useCallback(
    async (
      subjectId: string,
      updates: Partial<
        Pick<Subject, 'name' | 'description' | 'language' | 'colorKey' | 'coverColor' | 'iconKey' | 'classroomId'>
      >
    ) => {
      guardParentAction('manage_subjects', 'Attempted to edit a subject in Child Mode.');
      const existing = subjects.find((s) => s.id === subjectId);
      if (!existing) return;
      const updated: Subject = { ...existing, ...updates, updatedAt: Date.now() };
      await dbPut('subjects', updated);
      setSubjects((prev) => prev.map((s) => (s.id === subjectId ? updated : s)));
      showToast(`विषय "${updated.name}" अपडेट भयो।`);
    },
    [guardParentAction, subjects, showToast]
  );

  const archiveSubject = useCallback(
    async (subjectId: string) => {
      guardParentAction('manage_subjects', 'Attempted to archive a subject in Child Mode.');
      const existing = subjects.find((s) => s.id === subjectId);
      if (!existing) return;
      const updated: Subject = { ...existing, status: 'archived', updatedAt: Date.now() };
      await dbPut('subjects', updated);
      setSubjects((prev) => prev.map((s) => (s.id === subjectId ? updated : s)));
      showToast(`विषय "${updated.name}" Archive गरियो।`);
    },
    [guardParentAction, subjects, showToast]
  );

  const restoreSubject = useCallback(
    async (subjectId: string) => {
      guardParentAction('manage_subjects', 'Attempted to restore a subject in Child Mode.');
      const existing = subjects.find((s) => s.id === subjectId);
      if (!existing) return;
      const updated: Subject = { ...existing, status: 'active', updatedAt: Date.now() };
      await dbPut('subjects', updated);
      setSubjects((prev) => prev.map((s) => (s.id === subjectId ? updated : s)));
      showToast(`विषय "${updated.name}" पुनः सक्रिय गरियो।`);
    },
    [guardParentAction, subjects, showToast]
  );

  const updateBookDetails = useCallback(
    async (
      bookId: string,
      updates: Partial<
        Pick<
          Book,
          | 'title'
          | 'subjectId'
          | 'subjectName'
          | 'classroomId'
          | 'classLevel'
          | 'academicYear'
          | 'author'
          | 'publisher'
          | 'language'
          | 'description'
          | 'version'
          | 'coverColor'
          | 'preferredReadingMode'
        >
      >
    ) => {
      guardParentAction('manage_books', 'Attempted to edit book details in Child Mode.');
      const existing = books.find((b) => b.id === bookId);
      if (!existing) return;
      const nextClassId = updates.classroomId || resolveItemClassroomId(existing.classroomId);
      const nextSubjectId = updates.subjectId || existing.subjectId;
      const nextTitle = (updates.title ?? existing.title).trim();
      const dup = isDuplicateBookCandidate(books, {
        classroomId: nextClassId,
        subjectId: nextSubjectId,
        title: nextTitle,
        excludeBookId: bookId,
      });
      if (dup) {
        throw new Error(`यो कक्षा र विषयमा "${dup.title}" नामक किताब पहिले नै अवस्थित छ।`);
      }
      const updated: Book = {
        ...existing,
        ...updates,
        title: nextTitle,
        classroomId: nextClassId,
        updatedAt: Date.now(),
      };
      await dbPut('books', updated);
      setBooks((prev) => prev.map((b) => (b.id === bookId ? updated : b)));
      showToast(`किताब "${updated.title}" अपडेट भयो।`);
    },
    [guardParentAction, books, showToast]
  );

  const archiveBook = useCallback(
    async (bookId: string) => {
      guardParentAction('manage_books', 'Attempted to archive a book in Child Mode.');
      const existing = books.find((b) => b.id === bookId);
      if (!existing) return;
      const updated: Book = { ...existing, status: 'archived', updatedAt: Date.now() };
      await dbPut('books', updated);
      setBooks((prev) => prev.map((b) => (b.id === bookId ? updated : b)));
      showToast(`किताब "${updated.title}" Archive गरियो (सुरक्षित छ)।`);
    },
    [guardParentAction, books, showToast]
  );

  const restoreBook = useCallback(
    async (bookId: string) => {
      guardParentAction('manage_books', 'Attempted to restore an archived book in Child Mode.');
      const existing = books.find((b) => b.id === bookId);
      if (!existing) return;
      const updated: Book = { ...existing, status: 'active', updatedAt: Date.now() };
      await dbPut('books', updated);
      setBooks((prev) => prev.map((b) => (b.id === bookId ? updated : b)));
      showToast(`किताब "${updated.title}" Library मा पुनः सक्रिय गरियो।`);
    },
    [guardParentAction, books, showToast]
  );

  const updateChapter = useCallback(
    async (
      chapterId: string,
      updates: Partial<Pick<Chapter, 'title' | 'startPage' | 'endPage' | 'summary' | 'digitalText'>>
    ) => {
      guardParentAction('manage_books', 'Attempted to edit a chapter in Child Mode.');
      const allChapters = await dbGetAll<Chapter>('chapters');
      const existing = allChapters.find((c) => c.id === chapterId);
      if (!existing) return;
      const updated: Chapter = { ...existing, ...updates, updatedAt: Date.now() };
      await dbPut('chapters', updated);
      setChaptersByBook((prev) => ({
        ...prev,
        [existing.bookId]: (prev[existing.bookId] || []).map((c) => (c.id === chapterId ? updated : c)),
      }));
      showToast(`अध्याय "${updated.title}" सेभ भयो।`);
    },
    [guardParentAction, showToast]
  );

  const saveChapterAsset = useCallback(
    async (asset: ChapterIllustrationAsset) => {
      guardParentAction('manage_books', 'Attempted to save chapter illustration in Child Mode.');
      await dbPut('chapterAssets', asset);
      setChapterAssets((prev) => {
        const exists = prev.some((a) => a.id === asset.id);
        return exists ? prev.map((a) => (a.id === asset.id ? asset : a)) : [asset, ...prev];
      });
    },
    [guardParentAction]
  );

  const enhanceChapterAsset = useCallback(
    async (assetId: string) => {
      guardParentAction('manage_books', 'Attempted to enhance chapter image in Child Mode.');
      const target = chapterAssets.find((a) => a.id === assetId);
      if (!target) return;
      const enhancedDataUrl = await enhanceImageDataUrl(target.dataUrl);
      const updated: ChapterIllustrationAsset = {
        ...target,
        enhancedDataUrl,
        isEnhanced: true,
        updatedAt: Date.now(),
      };
      await dbPut('chapterAssets', updated);
      setChapterAssets((prev) => prev.map((a) => (a.id === assetId ? updated : a)));
      showToast('मूल चित्रको स्पष्टता सुधार गरियो (Original Image Enhanced)।');
    },
    [guardParentAction, chapterAssets, showToast]
  );

  const generateEducationalIllustration = useCallback(
    async (params: {
      bookId: string;
      chapterId: string;
      chapterTitle: string;
      bookTitle: string;
      pageNumber: number;
      topicPrompt: string;
      gradeNumber: number;
      language: StudyLanguage;
    }): Promise<{ ok: boolean; asset?: ChapterIllustrationAsset; error?: string }> => {
      guardParentAction('manage_books', 'Attempted to generate educational illustration in Child Mode.');
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        return {
          ok: false,
          error: 'इन्टरनेट उपलब्ध छैन। अनलाइन आएपछि Educational Illustration तयार गर्न सकिनेछ।',
        };
      }
      if (!parentAuthToken) {
        return {
          ok: false,
          error: 'अभिभावक सत्र प्रमाणित गर्नुहोस् — कृपया Parent Password बाट पुनः लगइन गर्नुहोस्।',
        };
      }
      try {
        const res = await fetch('/api/smart-book/generate-illustration', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${parentAuthToken}`,
          },
          body: JSON.stringify({
            bookTitle: params.bookTitle,
            chapterTitle: params.chapterTitle,
            topicPrompt: params.topicPrompt,
            gradeNumber: params.gradeNumber,
            language: params.language,
          }),
        });
        const data = (await res.json()) as {
          label?: string;
          caption?: string;
          dataUrl?: string;
          error?: string;
        };
        if (!res.ok || !data.dataUrl) {
          return { ok: false, error: data.error || 'Illustration सेवा उपलब्ध छैन।' };
        }
        const now = Date.now();
        const asset: ChapterIllustrationAsset = {
          id: generateId('illus'),
          bookId: params.bookId,
          classroomId: activeClassroom?.id || DEFAULT_GRADE1_CLASSROOM_ID,
          chapterId: params.chapterId,
          pageNumber: Math.max(1, params.pageNumber),
          sourceType: 'generated_illustration',
          label: data.label || `Generated Educational Illustration (${params.chapterTitle})`,
          caption: data.caption || params.topicPrompt,
          dataUrl: data.dataUrl,
          isEnhanced: false,
          approvedByParent: true,
          ownerId: LOCAL_OWNER_ID,
          createdAt: now,
          updatedAt: now,
        };
        await dbPut('chapterAssets', asset);
        setChapterAssets((prev) => [asset, ...prev]);
        showToast('नयाँ Educational Illustration तयार भयो (स्पष्ट रूपमा Generated चिन्हित)।');
        return { ok: true, asset };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Illustration बनाउन सकिएन।',
        };
      }
    },
    [guardParentAction, parentAuthToken, activeClassroom?.id, showToast]
  );

  const deleteChapterAsset = useCallback(
    async (assetId: string) => {
      guardParentAction('delete_records', 'Attempted to delete chapter image in Child Mode.');
      await dbDelete('chapterAssets', assetId);
      setChapterAssets((prev) => prev.filter((a) => a.id !== assetId));
    },
    [guardParentAction]
  );

  const generateChapterStudyPack = useCallback(
    async (params: {
      book: Book;
      chapter: Chapter;
      language: StudyLanguage;
      gradeNumber?: number;
    }): Promise<{
      ok: boolean;
      pack?: ChapterStudyPack;
      usedOnline?: boolean;
      notice?: string;
      error?: string;
    }> => {
      guardParentAction('approve_generated_content', 'Attempted to generate Chapter Q&A in Child Mode.');
      const bookChunks = await loadChunksForBooks([params.book.id]);
      const chChunks = bookChunks.filter(
        (c) =>
          c.chapterId === params.chapter.id ||
          (c.pageNumber >= params.chapter.startPage && c.pageNumber <= params.chapter.endPage)
      );
      const chapterText =
        params.chapter.digitalText?.trim() ||
        chChunks.map((c) => `[Page ${c.pageNumber}] ${c.text}`).join('\n\n').trim();

      if (chapterText.length < 20) {
        return {
          ok: false,
          error:
            'यस पाठमा पर्याप्त Digital Text उपलब्ध छैन। पहिले PDF बाट टेक्स्ट निकाल्नुहोस् वा पाठ टेक्स्ट थप्नुहोस्।',
        };
      }

      const cls = classrooms.find((c) => c.id === resolveItemClassroomId(params.book.classroomId));
      const gradeNumber = params.gradeNumber || cls?.gradeNumber || 1;

      const result = await generateChapterStudyPackHybrid({
        bookId: params.book.id,
        bookTitle: params.book.title,
        classroomId: resolveItemClassroomId(params.book.classroomId),
        subjectId: params.book.subjectId,
        chapterId: params.chapter.id,
        chapterTitle: params.chapter.title,
        chapterText,
        startPage: params.chapter.startPage,
        gradeNumber,
        language: params.language,
        ownerId: LOCAL_OWNER_ID,
        parentAuthToken,
      });

      await dbPut('chapterStudyPacks', result.pack);
      setChapterStudyPacks((prev) => [
        result.pack,
        ...prev.filter((p) => p.id !== result.pack.id),
      ]);
      showToast(
        'पाठका प्रश्न-उत्तर Draft को रूपमा तयार भए। Parent Approval पछि मात्र विद्यार्थीलाई देखिनेछन्।'
      );
      return {
        ok: true,
        pack: result.pack,
        usedOnline: result.usedOnline,
        notice: result.offlineNotice,
      };
    },
    [guardParentAction, loadChunksForBooks, classrooms, parentAuthToken, showToast]
  );

  const updateChapterStudyPack = useCallback(
    async (pack: ChapterStudyPack) => {
      guardParentAction('approve_generated_content', 'Attempted to edit Chapter Study Pack in Child Mode.');
      const updated = { ...pack, updatedAt: Date.now() };
      await dbPut('chapterStudyPacks', updated);
      setChapterStudyPacks((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      showToast('Chapter Q&A बदलाव सेभ भयो।');
    },
    [guardParentAction, showToast]
  );

  const approveChapterStudyPack = useCallback(
    async (packId: string) => {
      guardParentAction('approve_generated_content', 'Attempted to approve Q&A in Child Mode.');
      const target = chapterStudyPacks.find((p) => p.id === packId);
      if (!target) return;
      const now = Date.now();
      const approved: ChapterStudyPack = {
        ...target,
        approvalStatus: 'approved',
        approvedAt: now,
        updatedAt: now,
      };
      await dbPut('chapterStudyPacks', approved);
      setChapterStudyPacks((prev) => prev.map((p) => (p.id === packId ? approved : p)));
      showToast(`"${approved.chapterTitle}" को प्रश्न-उत्तर Approved भयो — अब बच्चाको Study View मा उपलब्ध छ!`);
    },
    [guardParentAction, chapterStudyPacks, showToast]
  );

  const rejectChapterStudyPack = useCallback(
    async (packId: string) => {
      guardParentAction('approve_generated_content', 'Attempted to reject Q&A in Child Mode.');
      const target = chapterStudyPacks.find((p) => p.id === packId);
      if (!target) return;
      const rejected: ChapterStudyPack = {
        ...target,
        approvalStatus: 'rejected',
        updatedAt: Date.now(),
      };
      await dbPut('chapterStudyPacks', rejected);
      setChapterStudyPacks((prev) => prev.map((p) => (p.id === packId ? rejected : p)));
      showToast('Draft Reject गरियो — बच्चाको लागि प्रकाशित गरिएको छैन।');
    },
    [guardParentAction, chapterStudyPacks, showToast]
  );

  const enqueueOfflineProcessingJob = useCallback(
    async (
      job: Omit<PendingProcessingJob, 'id' | 'ownerId' | 'status' | 'createdAt' | 'updatedAt'>
    ): Promise<PendingProcessingJob> => {
      guardParentAction('convert_pdf_book', 'Attempted to queue processing job in Child Mode.');
      const now = Date.now();
      const record: PendingProcessingJob = {
        ...job,
        id: generateId('job'),
        ownerId: LOCAL_OWNER_ID,
        status: 'pending_offline',
        createdAt: now,
        updatedAt: now,
      };
      await dbPut('processingQueue', record);
      setProcessingQueue((prev) => [record, ...prev]);
      showToast('इंटरनेट नभएकोले कार्य Pending Queue मा सुरक्षित गरियो — अनलाइन आएपछि Resume गर्न सकिनेछ।');
      return record;
    },
    [guardParentAction, showToast]
  );

  const resumePendingProcessingJobs = useCallback(async (): Promise<{
    processed: number;
    failed: number;
  }> => {
    if (effectiveRole !== 'parent') return { processed: 0, failed: 0 };
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      showToast('अहिले अफलाइन मोड छ — इन्टरनेट आएपछि पुनः प्रयास गर्नुहोस्।');
      return { processed: 0, failed: 0 };
    }
    const pending = processingQueue.filter((j) => j.status === 'pending_offline' || j.status === 'failed');
    let processed = 0;
    let failed = 0;

    for (const job of pending) {
      const activeJob: PendingProcessingJob = { ...job, status: 'processing', updatedAt: Date.now() };
      await dbPut('processingQueue', activeJob);
      setProcessingQueue((prev) => prev.map((j) => (j.id === job.id ? activeJob : j)));
      try {
        if (job.jobType === 'generate_qa' && job.chapterId) {
          const bk = books.find((b) => b.id === job.bookId);
          const ch = (chaptersByBook[job.bookId] || []).find((c) => c.id === job.chapterId);
          if (bk && ch) {
            const res = await generateChapterStudyPack({
              book: bk,
              chapter: ch,
              language: job.language || 'ne',
              gradeNumber: job.gradeNumber,
            });
            if (!res.ok) throw new Error(res.error || 'Q&A generation failed');
          }
        }
        const doneJob: PendingProcessingJob = { ...job, status: 'completed', error: undefined, updatedAt: Date.now() };
        await dbPut('processingQueue', doneJob);
        setProcessingQueue((prev) => prev.map((j) => (j.id === job.id ? doneJob : j)));
        processed++;
      } catch (err) {
        const failJob: PendingProcessingJob = {
          ...job,
          status: 'failed',
          error: err instanceof Error ? err.message : 'Processing failed',
          updatedAt: Date.now(),
        };
        await dbPut('processingQueue', failJob);
        setProcessingQueue((prev) => prev.map((j) => (j.id === job.id ? failJob : j)));
        failed++;
      }
    }
    if (processed > 0) {
      showToast(`${processed} Pending कार्य सफलतापूर्वक पूरा भयो!`);
    }
    return { processed, failed };
  }, [effectiveRole, processingQueue, books, chaptersByBook, generateChapterStudyPack, showToast]);

  // Auto-resume pending offline jobs safely when internet reconnects in Parent Mode
  useEffect(() => {
    const onOnline = () => {
      if (effectiveRole === 'parent' && processingQueue.some((j) => j.status === 'pending_offline')) {
        void resumePendingProcessingJobs();
      }
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [effectiveRole, processingQueue, resumePendingProcessingJobs]);

  const deleteSubject = useCallback(
    async (subjectId: string) => {
      guardParentAction('delete_records', 'Attempted to delete a subject in Child Mode.');
      await dbDelete('subjects', subjectId);
      setSubjects((prev) => prev.filter((s) => s.id !== subjectId));
      await appendSecurityAuditLog({
        type: 'sensitive_delete_executed',
        actorRole: 'parent',
        action: 'delete_records',
        success: true,
        message: `Subject deleted (${subjectId}).`,
      });
      await refreshSecurityAuditLogs();
    },
    [guardParentAction, refreshSecurityAuditLogs]
  );

  const deleteBook = useCallback(
    async (bookId: string) => {
      guardParentAction('delete_pdf_book', 'Attempted to delete a PDF textbook in Child Mode.');
      const [allChapters, allChunks, allProgress] = await Promise.all([
        dbGetAll<Chapter>('chapters'),
        dbGetAll<TextChunk>('chunks'),
        dbGetAll<ReadingProgress>('readingProgress'),
      ]);

      await Promise.all([
        dbDelete('books', bookId),
        dbDeleteMany('chapters', allChapters.filter((c) => c.bookId === bookId).map((c) => c.id)),
        dbDeleteMany('chunks', allChunks.filter((c) => c.bookId === bookId).map((c) => c.id)),
        dbDeleteMany('readingProgress', allProgress.filter((p) => p.bookId === bookId).map((p) => p.id)),
        deletePdfLocally(bookId),
      ]);

      setBooks((prev) => prev.filter((b) => b.id !== bookId));
      setChaptersByBook((prev) => {
        const copy = { ...prev };
        delete copy[bookId];
        return copy;
      });
      setReadingProgress((prev) => prev.filter((p) => p.bookId !== bookId));
      if (activeBookId === bookId) {
        setActiveBookId(null);
      }
      await appendSecurityAuditLog({
        type: 'sensitive_delete_executed',
        actorRole: 'parent',
        action: 'delete_pdf_book',
        success: true,
        message: `PDF Book deleted (${bookId}).`,
      });
      await refreshSecurityAuditLogs();
    },
    [activeBookId, guardParentAction, refreshSecurityAuditLogs]
  );

  const addManualChapter = useCallback(
    async (params: { bookId: string; title: string; startPage: number; endPage: number; summary?: string }): Promise<Chapter> => {
      const existing = chaptersByBook[params.bookId] || [];
      const now = Date.now();
      const ch: Chapter = {
        id: generateId('ch'),
        bookId: params.bookId,
        ownerId: LOCAL_OWNER_ID,
        title: params.title.trim(),
        chapterNumber: existing.length + 1,
        startPage: Math.max(1, params.startPage),
        endPage: Math.max(params.startPage, params.endPage),
        summary: params.summary?.trim() || '',
        createdAt: now,
        updatedAt: now,
      };
      await dbPut('chapters', ch);
      setChaptersByBook((prev) => ({
        ...prev,
        [params.bookId]: [...(prev[params.bookId] || []), ch].sort((a, b) => a.chapterNumber - b.chapterNumber),
      }));
      return ch;
    },
    [chaptersByBook]
  );

  const deleteChapter = useCallback(
    async (chapterId: string, bookId: string) => {
      guardParentAction('delete_records', 'Attempted to delete a chapter in Child Mode.');
      await dbDelete('chapters', chapterId);
      setChaptersByBook((prev) => ({
        ...prev,
        [bookId]: (prev[bookId] || []).filter((c) => c.id !== chapterId),
      }));
    },
    [guardParentAction]
  );

  const saveStudentProfile = useCallback(
    async (
      profileData: Partial<StudentProfile> & {
        name: string;
        classLevel: string;
        academicYear: string;
        dailyGoalMinutes: number;
      }
    ): Promise<StudentProfile> => {
      guardParentAction('edit_student_profile', 'Attempted to edit student profile in Child Mode.');
      const now = Date.now();
      const existing = activeStudent;
      const gradeNum =
        typeof profileData.gradeNumber === 'number'
          ? clampClassNumber(profileData.gradeNumber)
          : extractGradeFromStudent({
              ...existing,
              classLevel: profileData.classLevel,
            } as StudentProfile);
      const cls = await ensureClassroomForGrade(gradeNum, profileData.academicYear.trim());
      const item: StudentProfile = {
        ...existing,
        id: profileData.id || existing?.id || generateId('child'),
        ownerId: firebaseUser?.uid || LOCAL_OWNER_ID,
        name: profileData.name.trim(),
        loginId:
          profileData.loginId?.trim() ||
          existing?.loginId ||
          sanitizeChildLoginId(profileData.name, 'child'),
        gradeNumber: gradeNum,
        classroomId: cls.id,
        classLevel: normalizeClassLabelForUi(profileData.classLevel.trim(), gradeNum),
        academicYear: profileData.academicYear.trim(),
        schoolName: profileData.schoolName?.trim() || existing?.schoolName || '',
        dailyGoalMinutes: Math.max(10, Math.min(360, profileData.dailyGoalMinutes || 45)),
        passcodeHash: profileData.passcodeHash || existing?.passcodeHash,
        avatarColor: profileData.avatarColor || existing?.avatarColor || 'emerald',
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      };
      await dbPut('studentProfiles', item);
      setStudentProfiles((prev) => {
        const exists = prev.some((s) => s.id === item.id);
        return exists ? prev.map((s) => (s.id === item.id ? item : s)) : [...prev, item];
      });
      if (!activeStudentId) {
        setActiveStudentId(item.id);
      }
      if (item.passcodeHash) {
        void saveCloudChild(item.id, {
          name: item.name,
          loginId: item.loginId || sanitizeChildLoginId(item.name, 'child'),
          gradeNumber: gradeNum,
          academicYear: item.academicYear,
          dailyGoalMinutes: item.dailyGoalMinutes,
          passcodeHash: item.passcodeHash,
          avatarColor: item.avatarColor || 'emerald',
        }).catch(() => {});
      }
      return item;
    },
    [activeStudent, activeStudentId, ensureClassroomForGrade, firebaseUser?.uid, guardParentAction, setActiveStudentId]
  );

  const createChildAccount = useCallback(
    async (params: {
      name: string;
      loginId?: string;
      gradeNumber: number;
      password: string;
      academicYear?: string;
      dailyGoalMinutes?: number;
      avatarColor?: string;
    }): Promise<{ ok: boolean; child?: StudentProfile; error?: string }> => {
      guardParentAction('edit_student_profile', 'Attempted to create child ID in Child Mode.');
      const cleanName = (params.name || '').trim().slice(0, 80);
      if (cleanName.length < 2) {
        return { ok: false, error: 'कृपया बच्चाको पूरा नाम (कम्तीमा २ अक्षर) लेख्नुहोस्।' };
      }
      const cleanPass = (params.password || '').trim();
      if (cleanPass.length < 4) {
        return { ok: false, error: 'कृपया बच्चाको लागि कम्तीमा ४ अक्षर वा अङ्कको पासवर्ड राख्नुहोस्।' };
      }

      const existing = await dbGetAll<StudentProfile>('studentProfiles');
      let cleanLoginId = sanitizeChildLoginId(params.loginId || cleanName, 'child');
      const duplicateLogin = existing.find(
        (s) => (s.loginId || '').toLowerCase() === cleanLoginId.toLowerCase()
      );
      if (duplicateLogin) {
        if (params.loginId && params.loginId.trim()) {
          return {
            ok: false,
            error: `ID "${cleanLoginId}" पहिले नै "${duplicateLogin.name}" को लागि प्रयोगमा छ। कृपया अर्को ID लेख्नुहोस्।`,
          };
        }
        cleanLoginId = `${cleanLoginId}_${existing.length + 1}`;
      }

      const safeGrade = clampClassNumber(params.gradeNumber || 1);
      const academicYear = (params.academicYear || '2083 BS (2026-2027)').trim();
      const cls = await ensureClassroomForGrade(safeGrade, academicYear);
      const passcodeHash = await hashSecretStrong(cleanPass);
      const now = Date.now();
      const palette = ['emerald', 'teal', 'amber', 'sky', 'rose', 'indigo'];
      const avatarColor = params.avatarColor || palette[existing.length % palette.length];

      const newChild: StudentProfile = {
        id: generateId('child'),
        ownerId: firebaseUser?.uid || LOCAL_OWNER_ID,
        name: cleanName,
        loginId: cleanLoginId,
        gradeNumber: safeGrade,
        classroomId: cls.id,
        classLevel: normalizeClassLabelForUi(undefined, safeGrade),
        academicYear,
        dailyGoalMinutes: Math.max(10, Math.min(360, params.dailyGoalMinutes || 45)),
        passcodeHash,
        avatarColor,
        createdAt: now,
        updatedAt: now,
      };

      await dbPut('studentProfiles', newChild);
      setStudentProfiles((prev) => [...prev.filter((s) => s.id !== newChild.id), newChild]);
      if (!activeStudentId) {
        setActiveStudentId(newChild.id);
      }

      // Sync to Firestore & ensure class textbooks are registered
      void saveCloudChild(newChild.id, {
        name: newChild.name,
        loginId: cleanLoginId,
        gradeNumber: safeGrade,
        academicYear,
        dailyGoalMinutes: newChild.dailyGoalMinutes,
        passcodeHash,
        avatarColor,
      }).catch(() => {});
      void autoRegisterCachedCdcBooks(LOCAL_OWNER_ID).then(() => refreshAllData()).catch(() => {});
      void runSilentBackupNow('data_change', { skipIfUnchanged: false });

      await appendSecurityAuditLog({
        type: 'security_settings_updated',
        actorRole: 'parent',
        action: 'edit_student_profile',
        success: true,
        message: `Parent created Child ID "${cleanName}" (@${cleanLoginId}) for Class ${safeGrade}.`,
      });
      await refreshSecurityAuditLogs();
      showToast(`"${cleanName}" (कक्षा ${safeGrade}) को नयाँ ID तयार भयो!`);
      return { ok: true, child: newChild };
    },
    [
      activeStudentId,
      ensureClassroomForGrade,
      firebaseUser?.uid,
      guardParentAction,
      refreshAllData,
      refreshSecurityAuditLogs,
      setActiveStudentId,
      showToast,
    ]
  );

  const updateChildAccount = useCallback(
    async (
      childId: string,
      params: {
        name: string;
        loginId?: string;
        gradeNumber: number;
        newPassword?: string;
        academicYear?: string;
        dailyGoalMinutes?: number;
        avatarColor?: string;
      }
    ): Promise<{ ok: boolean; child?: StudentProfile; error?: string }> => {
      guardParentAction('edit_student_profile', 'Attempted to update child ID in Child Mode.');
      const existingList = await dbGetAll<StudentProfile>('studentProfiles');
      const target = existingList.find((s) => s.id === childId);
      if (!target) {
        return { ok: false, error: 'बच्चाको प्रोफाइल भेटिएन।' };
      }

      const cleanName = (params.name || '').trim().slice(0, 80);
      if (cleanName.length < 2) {
        return { ok: false, error: 'कृपया बच्चाको नाम (कम्तीमा २ अक्षर) लेख्नुहोस्।' };
      }
      const cleanLoginId = sanitizeChildLoginId(params.loginId || target.loginId || cleanName, 'child');
      const dup = existingList.find(
        (s) => s.id !== childId && (s.loginId || '').toLowerCase() === cleanLoginId.toLowerCase()
      );
      if (dup) {
        return {
          ok: false,
          error: `ID "${cleanLoginId}" पहिले नै "${dup.name}" को लागि प्रयोगमा छ।`,
        };
      }

      let passcodeHash = target.passcodeHash;
      if (params.newPassword && params.newPassword.trim()) {
        const cleanPass = params.newPassword.trim();
        if (cleanPass.length < 4) {
          return { ok: false, error: 'नयाँ पासवर्ड कम्तीमा ४ अक्षर वा अङ्कको हुनुपर्छ।' };
        }
        passcodeHash = await hashSecretStrong(cleanPass);
      }

      const safeGrade = clampClassNumber(params.gradeNumber || extractGradeFromStudent(target));
      const academicYear = (params.academicYear || target.academicYear || '2083 BS (2026-2027)').trim();
      const cls = await ensureClassroomForGrade(safeGrade, academicYear);

      const updated: StudentProfile = {
        ...target,
        name: cleanName,
        loginId: cleanLoginId,
        gradeNumber: safeGrade,
        classroomId: cls.id,
        classLevel: normalizeClassLabelForUi(undefined, safeGrade),
        academicYear,
        dailyGoalMinutes: Math.max(10, Math.min(360, params.dailyGoalMinutes || target.dailyGoalMinutes || 45)),
        passcodeHash,
        avatarColor: params.avatarColor || target.avatarColor || 'emerald',
        updatedAt: Date.now(),
      };

      await dbPut('studentProfiles', updated);
      setStudentProfiles((prev) => prev.map((s) => (s.id === childId ? updated : s)));

      if (updated.passcodeHash) {
        void saveCloudChild(updated.id, {
          name: updated.name,
          loginId: cleanLoginId,
          gradeNumber: safeGrade,
          academicYear,
          dailyGoalMinutes: updated.dailyGoalMinutes,
          passcodeHash: updated.passcodeHash,
          avatarColor: updated.avatarColor || 'emerald',
        }).catch(() => {});
      }
      void autoRegisterCachedCdcBooks(LOCAL_OWNER_ID).then(() => refreshAllData()).catch(() => {});
      void runSilentBackupNow('data_change', { skipIfUnchanged: false });
      showToast(`"${updated.name}" (कक्षा ${safeGrade}) अपडेट भयो!`);
      return { ok: true, child: updated };
    },
    [ensureClassroomForGrade, guardParentAction, refreshAllData, showToast]
  );

  const deleteChildAccount = useCallback(
    async (childId: string): Promise<{ ok: boolean; error?: string }> => {
      guardParentAction('delete_records', 'Attempted to delete child ID in Child Mode.');
      const existingList = await dbGetAll<StudentProfile>('studentProfiles');
      const target = existingList.find((s) => s.id === childId);
      if (!target) return { ok: false, error: 'बच्चाको ID भेटिएन।' };

      await dbDelete('studentProfiles', childId);
      const remaining = existingList.filter((s) => s.id !== childId);
      setStudentProfiles(remaining);
      if (activeStudentId === childId) {
        setActiveStudentId(remaining[0]?.id ?? null);
      }
      void deleteCloudChild(childId).catch(() => {});
      void runSilentBackupNow('data_change', { skipIfUnchanged: false });
      await appendSecurityAuditLog({
        type: 'security_settings_updated',
        actorRole: 'parent',
        action: 'delete_records',
        success: true,
        message: `Parent removed Child ID "${target.name}".`,
      });
      await refreshSecurityAuditLogs();
      showToast(`"${target.name}" को ID हटाइयो।`);
      return { ok: true };
    },
    [activeStudentId, guardParentAction, refreshSecurityAuditLogs, setActiveStudentId, showToast]
  );

  const switchActiveStudentAsParent = useCallback(
    async (childId: string, openChildView = false) => {
      guardParentAction('edit_student_profile', 'Attempted to switch active child profile in Child Mode.');
      const list = await dbGetAll<StudentProfile>('studentProfiles');
      const target = list.find((s) => s.id === childId);
      if (!target) return;

      const safeGrade = extractGradeFromStudent(target);
      const cls = await ensureClassroomForGrade(safeGrade, target.academicYear);
      setActiveStudentId(target.id);
      setActiveClassroomId(cls.id);

      if (openChildView) {
        const prevToken = parentAuthToken;
        setParentAuthToken(null);
        await revokeServerSession(prevToken);
        setUser({
          uid: target.id,
          displayName: target.name,
          role: 'student',
        });
        setStudentViewMode(false);
        setActiveView('dashboard');
        try {
          localStorage.removeItem(DEV_LOGGED_OUT_KEY);
          localStorage.setItem(SESSION_KEY, 'student');
          localStorage.setItem(SESSION_STUDENT_ID_KEY, target.id);
        } catch {
          // ignore
        }
        showToast(`${target.name} (कक्षा ${safeGrade}) को पढाइ सुरु भयो!`);
      } else {
        showToast(`सक्रिय विद्यार्थी छानियो: ${target.name} (कक्षा ${safeGrade})`);
      }
    },
    [
      ensureClassroomForGrade,
      guardParentAction,
      parentAuthToken,
      revokeServerSession,
      setActiveStudentId,
      setActiveView,
      showToast,
    ]
  );

  const saveReadingProgress = useCallback(
    async (
      book: Book,
      updates: {
        lastPage?: number;
        addMinutes?: number;
        toggleChapterId?: string;
        bookmarks?: BookmarkItem[];
        highlights?: HighlightItem[];
      }
    ) => {
      const progressId = `prog_${book.id}`;
      const existing = readingProgress.find((p) => p.id === progressId);
      const now = Date.now();

      const currentChapters = existing?.completedChapterIds ?? [];
      let nextChapters = currentChapters;
      if (updates.toggleChapterId) {
        nextChapters = currentChapters.includes(updates.toggleChapterId)
          ? currentChapters.filter((id) => id !== updates.toggleChapterId)
          : [...currentChapters, updates.toggleChapterId].slice(0, 100);
      }

      const next: ReadingProgress = {
        id: progressId,
        userId: user?.uid || 'local_student',
        studentProfileId: activeStudent?.id || 'student_primary',
        bookId: book.id,
        bookTitle: book.title,
        subjectId: book.subjectId,
        lastPage:
          typeof updates.lastPage === 'number'
            ? Math.max(1, updates.lastPage)
            : existing?.lastPage ?? 1,
        totalPages: book.totalPages,
        completedChapterIds: nextChapters,
        totalReadingMinutes:
          (existing?.totalReadingMinutes ?? 0) +
          (typeof updates.addMinutes === 'number' && updates.addMinutes > 0 ? updates.addMinutes : 0),
        bookmarks: (updates.bookmarks ?? existing?.bookmarks ?? []).slice(0, 150),
        highlights: (updates.highlights ?? existing?.highlights ?? []).slice(0, 300),
        ownerId: LOCAL_OWNER_ID,
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      };

      await dbPut('readingProgress', next);
      setReadingProgress((prev) => {
        const filtered = prev.filter((p) => p.id !== progressId);
        return [next, ...filtered];
      });
      void syncCloudReadingProgress({
        bookId: book.id,
        bookTitle: book.title,
        subjectName: book.subjectName,
        lastPage: next.lastPage,
        totalPages: Math.max(1, next.totalPages || 1),
        totalReadingMinutes: next.totalReadingMinutes,
        bookmarksCount: next.bookmarks.length,
      }).catch(() => {});
    },
    [readingProgress, user, activeStudent]
  );

  const logStudySession = useCallback(
    async (params: {
      subjectId: string;
      subjectName: string;
      bookId?: string;
      activityType: StudySession['activityType'];
      durationMinutes: number;
      summary: string;
    }) => {
      const item: StudySession = {
        id: generateId('sess'),
        userId: user?.uid || 'local_student',
        studentProfileId: activeStudent?.id || 'student_primary',
        subjectId: params.subjectId || 'general',
        subjectName: params.subjectName.slice(0, 80),
        bookId: params.bookId || '',
        activityType: params.activityType,
        durationMinutes: Math.max(0, Math.min(600, Math.round(params.durationMinutes))),
        dateKey: getTodayDateKey(),
        summary: params.summary.slice(0, 240),
        ownerId: LOCAL_OWNER_ID,
        createdAt: Date.now(),
      };
      await dbPut('studySessions', item);
      setStudySessions((prev) => [item, ...prev]);
      if (item.durationMinutes >= 1) {
        void syncCloudStudySession({
          sessionId: item.id,
          subjectName: item.subjectName,
          activityType: item.activityType,
          durationMinutes: item.durationMinutes,
          dateKey: item.dateKey,
          summary: item.summary,
        }).catch(() => {});
      }
    },
    [user, activeStudent]
  );

  const saveAiConversation = useCallback(
    async (conv: Omit<AiConversation, 'id' | 'ownerId' | 'userId' | 'createdAt'>): Promise<AiConversation> => {
      const item: AiConversation = {
        ...conv,
        id: generateId('ai'),
        userId: user?.uid || 'local_student',
        studentProfileId: activeStudent?.id || 'student_primary',
        ownerId: LOCAL_OWNER_ID,
        createdAt: Date.now(),
      };
      await dbPut('aiConversations', item);
      setAiConversations((prev) => [item, ...prev]);
      return item;
    },
    [user, activeStudent]
  );

  const savePracticeSet = useCallback(async (set: PracticeQuestionSet) => {
    await dbPut('practiceQuestions', set);
    setPracticeSets((prev) => {
      const rest = prev.filter((p) => p.id !== set.id);
      return [set, ...rest];
    });
  }, []);

  const saveExamAttempt = useCallback(async (attempt: ExamAttempt) => {
    await dbPut('examAttempts', attempt);
    setExamAttempts((prev) => {
      const rest = prev.filter((e) => e.id !== attempt.id);
      return [attempt, ...rest];
    });
  }, []);

  const saveAssignment = useCallback(async (assignment: Assignment) => {
    await dbPut('assignments', assignment);
    setAssignments((prev) => {
      const rest = prev.filter((a) => a.id !== assignment.id);
      return [...rest, assignment].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    });
  }, []);

  const deleteAssignment = useCallback(
    async (assignmentId: string) => {
      guardParentAction('delete_records', 'Attempted to delete homework assignment in Child Mode.');
      await dbDelete('assignments', assignmentId);
      setAssignments((prev) => prev.filter((a) => a.id !== assignmentId));
    },
    [guardParentAction]
  );

  const saveCustomQa = useCallback(
    async (
      item: Omit<CustomQaItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> & { id?: string }
    ): Promise<CustomQaItem> => {
      const now = Date.now();
      const record: CustomQaItem = {
        ...item,
        id: item.id || generateId('cqa'),
        ownerId: LOCAL_OWNER_ID,
        createdAt: now,
        updatedAt: now,
      };
      await dbPut('customQa', record);
      setCustomQaItems((prev) => {
        const rest = prev.filter((q) => q.id !== record.id);
        return [record, ...rest].sort(
          (a, b) => a.pageNumber - b.pageNumber || (b.createdAt || 0) - (a.createdAt || 0)
        );
      });
      return record;
    },
    []
  );

  const deleteCustomQa = useCallback(
    async (id: string) => {
      guardParentAction('delete_study_note', 'Attempted to delete study note/Q&A in Child Mode.');
      await dbDelete('customQa', id);
      setCustomQaItems((prev) => prev.filter((q) => q.id !== id));
    },
    [guardParentAction]
  );

  const deletePracticeSet = useCallback(
    async (id: string) => {
      guardParentAction('delete_records', 'Attempted to delete practice set in Child Mode.');
      await dbDelete('practiceQuestions', id);
      setPracticeSets((prev) => prev.filter((p) => p.id !== id));
    },
    [guardParentAction]
  );

  const exportBackup = useCallback(
    async (includePdfs = true) => {
      guardParentAction('create_backup', 'Attempted to export backup in Child Mode.');
      const payload = await exportOfflineBackup(includePdfs);
      await appendSecurityAuditLog({
        type: 'backup_created',
        actorRole: 'parent',
        action: 'create_backup',
        success: true,
        message: `Local backup exported (${payload.books.length} books).`,
      });
      await refreshSecurityAuditLogs();
      return payload;
    },
    [guardParentAction, refreshSecurityAuditLogs]
  );

  const restoreBackup = useCallback(
    async (payload: OfflineBackupPayload) => {
      // Allow backup restore during initial setup (when !account) OR in authenticated Parent Mode
      if (account) {
        guardParentAction('restore_backup', 'Attempted to restore backup in Child Mode.');
      }
      const res = await importOfflineBackup(payload);
      const restoredAcc = await getLocalAccount();
      if (restoredAcc) {
        setAccount(restoredAcc);
      }
      await refreshAllData();
      await appendSecurityAuditLog({
        type: 'backup_restored',
        actorRole: 'parent',
        action: 'restore_backup',
        success: true,
        message: `Backup restored (${res.booksRestored} books, ${res.pdfsRestored} PDFs).`,
      });
      await refreshSecurityAuditLogs();
      void runSilentBackupNow('data_change', { skipIfUnchanged: false });
      return res;
    },
    [account, guardParentAction, refreshAllData, refreshSecurityAuditLogs]
  );

  const openBookReader = useCallback((bookId: string, page?: number) => {
    setActiveBookId(bookId);
    setActiveBookPage(page ?? null);
    setActiveView('reader');
  }, []);

  const openAiTeacherWithContext = useCallback(
    (ctx: { bookId?: string; chapterTitle?: string; initialQuestion?: string }) => {
      setAiTeacherPrefill(ctx);
      setActiveView('ai-teacher');
    },
    []
  );

  const clearAiTeacherPrefill = useCallback(() => setAiTeacherPrefill(null), []);

  const openQaHubForBook = useCallback(
    (ctx: {
      bookId?: string;
      pageNumber?: number;
      tab?: 'ask' | 'bank' | 'practice' | 'pages' | 'translate';
      translateText?: string;
    }) => {
      setQaPrefill(ctx);
      setActiveView('qa');
    },
    []
  );

  const clearQaPrefill = useCallback(() => setQaPrefill(null), []);

  const enterStudentView = useCallback(() => {
    void exitParentMode();
  }, [exitParentMode]);

  const deleteAiConversation = useCallback(
    async (id: string) => {
      guardParentAction('delete_history', 'Attempted to delete study chat history in Child Mode.');
      await dbDelete('aiConversations', id);
      setAiConversations((prev) => prev.filter((c) => c.id !== id));
    },
    [guardParentAction]
  );

  const deleteExamAttempt = useCallback(
    async (id: string) => {
      guardParentAction('delete_records', 'Attempted to delete exam attempt history in Child Mode.');
      await dbDelete('examAttempts', id);
      setExamAttempts((prev) => prev.filter((e) => e.id !== id));
    },
    [guardParentAction]
  );

  const loadStarterTextbooks = useCallback(async () => {
    // Dummy starter books are disabled per user request; keep signature safe.
    await setMetaFlag('starter_pack_seeded', true);
    return { booksAdded: 0, assignmentsAdded: 0 };
  }, []);

  const persistCdcState = useCallback(async (updater: (prev: CdcLearningState) => CdcLearningState) => {
    let updatedRef: CdcLearningState | null = null;
    setCdcState((prev) => {
      updatedRef = { ...updater(prev), updatedAt: Date.now() };
      return updatedRef;
    });
    if (updatedRef) {
      await saveCdcLearningState(updatedRef);
    }
  }, []);

  const openCdcSubject = useCallback(
    (subjectId: CdcSubjectId, chapterId?: string) => {
      setActiveCdcSubject(subjectId);
      setActiveCdcChapterId(chapterId ?? null);
      setActiveView('cdc-subject', { cdcSubject: subjectId });
    },
    [setActiveView]
  );

  const isParentOnlyView = (view: ActiveView): boolean =>
    view === 'parent' || view === 'pdf-loader' || view === 'update-center';

  const applyHistoryEntry = useCallback(
    (idx: number) => {
      const entry = navHistoryRef.current[idx];
      if (!entry) return;
      navIndexRef.current = idx;
      if (isParentOnlyView(entry.view) && effectiveRole !== 'parent') {
        setActiveViewState('dashboard');
      } else {
        if (entry.view === 'cdc-subject' && entry.cdcSubject) {
          setActiveCdcSubject(entry.cdcSubject);
        }
        setActiveViewState(entry.view);
      }
      syncNavButtons();
    },
    [effectiveRole, syncNavButtons]
  );

  const goBack = useCallback(() => {
    if (navIndexRef.current <= 0) {
      if (activeView !== 'dashboard') {
        setActiveView('dashboard');
      }
      return;
    }
    let targetIdx = navIndexRef.current - 1;
    while (
      targetIdx > 0 &&
      isParentOnlyView(navHistoryRef.current[targetIdx].view) &&
      effectiveRole !== 'parent'
    ) {
      targetIdx -= 1;
    }
    applyHistoryEntry(targetIdx);
  }, [activeView, applyHistoryEntry, effectiveRole, setActiveView]);

  const goForward = useCallback(() => {
    if (navIndexRef.current >= navHistoryRef.current.length - 1) return;
    let targetIdx = navIndexRef.current + 1;
    while (
      targetIdx < navHistoryRef.current.length - 1 &&
      isParentOnlyView(navHistoryRef.current[targetIdx].view) &&
      effectiveRole !== 'parent'
    ) {
      targetIdx += 1;
    }
    if (isParentOnlyView(navHistoryRef.current[targetIdx].view) && effectiveRole !== 'parent') {
      return;
    }
    applyHistoryEntry(targetIdx);
  }, [applyHistoryEntry, effectiveRole]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopState = (e: PopStateEvent) => {
      const stateIdx = typeof e.state?.mssNavIdx === 'number' ? e.state.mssNavIdx : null;
      if (stateIdx !== null && stateIdx >= 0 && stateIdx < navHistoryRef.current.length) {
        applyHistoryEntry(stateIdx);
      } else if (navIndexRef.current > 0) {
        goBack();
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [applyHistoryEntry, goBack]);

  const markCdcChapterComplete = useCallback(
    async (chapterId: string, subjectId: CdcSubjectId, starsBonus = 5) => {
      const todayKey = getTodayDateKey();
      const subjectLabelMap: Record<CdcSubjectId, string> = {
        nepali: 'नेपाली (मेरो नेपाली कक्षा १)',
        english: 'English (My English Book 1)',
        math: 'गणित (मेरो गणित कक्षा १)',
        serofero: 'हाम्रो सेरोफेरो कक्षा १',
      };
      await persistCdcState((prev) => {
        const already = prev.completedChapterIds.includes(chapterId);
        const existingDay = prev.todayCompletedMinutes[todayKey];
        const dayMap: Record<CdcSubjectId | 'revision', number> = {
          nepali: existingDay?.nepali ?? 0,
          english: existingDay?.english ?? 0,
          math: existingDay?.math ?? 0,
          serofero: existingDay?.serofero ?? 0,
          revision: existingDay?.revision ?? 0,
        };
        dayMap[subjectId] = (dayMap[subjectId] || 0) + 5;
        return {
          ...prev,
          completedChapterIds: already ? prev.completedChapterIds : [...prev.completedChapterIds, chapterId],
          stars: prev.stars + (already ? 1 : starsBonus),
          readingCount: prev.readingCount + 1,
          todayCompletedMinutes: {
            ...prev.todayCompletedMinutes,
            [todayKey]: dayMap,
          },
        };
      });
      await logStudySession({
        subjectId: `cdc_${subjectId}`,
        subjectName: subjectLabelMap[subjectId],
        activityType: 'reading',
        durationMinutes: 5,
        summary: `Completed Grade 1 CDC lesson (${chapterId})`,
      });
      showToast('स्याबास! पाठ पूरा भयो र स्टार थपियो ⭐');
    },
    [persistCdcState, logStudySession, showToast]
  );

  const recordWritingPractice = useCallback(
    async (params: { subjectId: CdcSubjectId; character: string; label: string }) => {
      const todayKey = getTodayDateKey();
      await persistCdcState((prev) => {
        const existingDay = prev.todayCompletedMinutes[todayKey];
        const dayMap: Record<CdcSubjectId | 'revision', number> = {
          nepali: existingDay?.nepali ?? 0,
          english: existingDay?.english ?? 0,
          math: existingDay?.math ?? 0,
          serofero: existingDay?.serofero ?? 0,
          revision: existingDay?.revision ?? 0,
        };
        dayMap[params.subjectId] = (dayMap[params.subjectId] || 0) + 3;
        return {
          ...prev,
          stars: prev.stars + 2,
          writingRecords: [
            {
              id: generateId('wr'),
              subjectId: params.subjectId,
              character: params.character,
              label: params.label,
              completedAt: Date.now(),
            },
            ...prev.writingRecords,
          ].slice(0, 200),
          todayCompletedMinutes: {
            ...prev.todayCompletedMinutes,
            [todayKey]: dayMap,
          },
        };
      });
      await logStudySession({
        subjectId: `cdc_${params.subjectId}`,
        subjectName: `${params.subjectId.toUpperCase()} Writing Practice`,
        activityType: 'practice_qa',
        durationMinutes: 3,
        summary: `Traced & wrote "${params.character}" (${params.label})`,
      });
      showToast(`धेरै राम्रो लेखाइ! "${params.character}" सेभ भयो (+2 ⭐)`);
    },
    [persistCdcState, logStudySession, showToast]
  );

  const recordCdcAssessment = useCallback(
    async (record: Omit<CdcAssessmentRecord, 'id' | 'dateKey' | 'createdAt'>) => {
      const todayKey = getTodayDateKey();
      const fullRec: CdcAssessmentRecord = {
        ...record,
        id: generateId('asmt'),
        dateKey: todayKey,
        createdAt: Date.now(),
      };
      await persistCdcState((prev) => {
        const existingDay = prev.todayCompletedMinutes[todayKey];
        const dayMap: Record<CdcSubjectId | 'revision', number> = {
          nepali: existingDay?.nepali ?? 0,
          english: existingDay?.english ?? 0,
          math: existingDay?.math ?? 0,
          serofero: existingDay?.serofero ?? 0,
          revision: existingDay?.revision ?? 0,
        };
        dayMap[record.subjectId] = (dayMap[record.subjectId] || 0) + 4;
        return {
          ...prev,
          stars: prev.stars + Math.max(1, record.starsEarned),
          assessments: [fullRec, ...prev.assessments].slice(0, 300),
          todayCompletedMinutes: {
            ...prev.todayCompletedMinutes,
            [todayKey]: dayMap,
          },
        };
      });
      await logStudySession({
        subjectId: `cdc_${record.subjectId}`,
        subjectName: record.chapterTitle,
        activityType: 'exam',
        durationMinutes: 4,
        summary: `${record.assessmentType.toUpperCase()} score ${record.score}/${record.total} on ${record.chapterTitle}`,
      });
    },
    [persistCdcState, logStudySession]
  );

  const logCdcStudyMinutes = useCallback(
    async (slot: CdcSubjectId | 'revision', minutes: number, summary: string) => {
      const todayKey = getTodayDateKey();
      await persistCdcState((prev) => {
        const existingDay = prev.todayCompletedMinutes[todayKey];
        const dayMap: Record<CdcSubjectId | 'revision', number> = {
          nepali: existingDay?.nepali ?? 0,
          english: existingDay?.english ?? 0,
          math: existingDay?.math ?? 0,
          serofero: existingDay?.serofero ?? 0,
          revision: existingDay?.revision ?? 0,
        };
        dayMap[slot] = (dayMap[slot] || 0) + Math.max(1, Math.round(minutes));
        return {
          ...prev,
          stars: prev.stars + 1,
          todayCompletedMinutes: {
            ...prev.todayCompletedMinutes,
            [todayKey]: dayMap,
          },
        };
      });
      await logStudySession({
        subjectId: `cdc_${slot}`,
        subjectName: slot === 'revision' ? 'Daily Revision (दोहोर्‍याइ)' : `CDC ${slot}`,
        activityType: 'reading',
        durationMinutes: minutes,
        summary,
      });
    },
    [persistCdcState, logStudySession]
  );

  const updateDailyPlan = useCallback(
    async (plan: DailyLearningPlan) => {
      guardParentAction('change_parent_settings', 'Attempted to change Daily Learning Plan in Child Mode.');
      await persistCdcState((prev) => ({ ...prev, dailyPlan: plan }));
      showToast('दैनिक पढाइ तालिका (Daily Learning Plan) सेभ भयो!');
    },
    [guardParentAction, persistCdcState, showToast]
  );

  const updateNepalSettings = useCallback(
    async (settings: NepalSchoolSettings) => {
      guardParentAction('change_parent_settings', 'Attempted to change School Settings in Child Mode.');
      await persistCdcState((prev) => ({ ...prev, nepalSettings: settings }));
      showToast('Nepal School & Calendar Settings saved!');
    },
    [guardParentAction, persistCdcState, showToast]
  );

  const exitStudentView = useCallback(
    async (
      password?: string
    ): Promise<{ ok: boolean; error?: string; lockoutRemainingSeconds?: number }> => {
      const acc = await getLocalAccount();
      if (!acc) return { ok: false, error: 'Parent account not found.' };
      if (!password || !password.trim()) {
        return { ok: false, error: 'कृपया अभिभावक पासवर्ड हाल्नुहोस्।' };
      }

      const check = await verifyParentCredentials(password);
      if (!check.ok) return check;

      await appendSecurityAuditLog({
        type: 'parent_login_success',
        actorRole: 'parent',
        success: true,
        message: 'Parent Control Mode unlocked via Parent Password.',
      });
      await refreshSecurityAuditLogs();

      setUser({ uid: LOCAL_OWNER_ID, displayName: acc.parentName, role: 'parent' });
      setStudentViewMode(false);
      try {
        localStorage.removeItem(SESSION_KEY);
      } catch {
        // ignore
      }

      const cb = pendingUnlockCallbackRef.current;
      pendingUnlockCallbackRef.current = null;
      setParentLockModalOpen(false);
      setParentLockReason(null);

      if (cb) {
        cb();
      } else {
        setActiveView('parent');
      }
      showToast('अभिभावक मोड (Parent Control Mode) सक्रिय भयो।');
      return { ok: true };
    },
    [verifyParentCredentials, refreshSecurityAuditLogs, showToast]
  );

  const openAdminPortalLogin = useCallback((tab: 'super_admin' | 'admin' = 'super_admin') => {
    setAdminPortalRequestedTab(tab);
    setAdminPortalOpen(true);
  }, []);

  const closeAdminPortalLogin = useCallback(() => {
    setAdminPortalOpen(false);
    if (typeof window !== 'undefined' && window.location.hash) {
      const h = window.location.hash.toLowerCase();
      if (h.includes('owner-vault') || h.includes('super-admin') || h.includes('admin-portal')) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    }
    if (activeView === 'super-admin' || activeView === 'admin-portal') {
      setActiveView('dashboard');
    }
  }, [activeView, setActiveView]);

  const refreshPlatformSettings = useCallback(async () => {
    try {
      const res = await fetch('/api/super-admin/settings', { method: 'GET' });
      if (!res.ok) return;
      const data = (await res.json()) as { ok?: boolean; settings?: PlatformSecurityAndModuleSettings };
      if (data.ok && data.settings) {
        setPlatformSettings(data.settings);
      }
    } catch {
      // offline mode: keep cached/default settings
    }
  }, []);

  const verifyAdminPortalSession = useCallback(
    async (
      portal: 'super_admin' | 'admin',
      triggerGooglePopup = true
    ): Promise<{ ok: boolean; role?: 'super_admin' | 'admin'; error?: string }> => {
      try {
        if (triggerGooglePopup) {
          const outcome = await signInWithGmailPopup();
          if (outcome.redirected) {
            return { ok: false, error: 'Google sign-in redirected. Please complete login.' };
          }
          if (!outcome.user) {
            return { ok: false, error: 'Google sign-in was cancelled.' };
          }
        }

        const idToken = await getFirebaseIdToken(true);
        if (!idToken) {
          return { ok: false, error: 'Verified Google account sign-in is required.' };
        }

        const res = await fetch('/api/super-admin/verify-session', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({ portal }),
        });

        const payload = (await res.json().catch(() => ({}))) as Partial<VerifiedAdminSessionResponse>;
        if (!res.ok || !payload.ok || (payload.role !== 'super_admin' && payload.role !== 'admin')) {
          setAdminSessionVerified(false);
          setAdminRole(null);
          setAdminPermissions(null);
          return {
            ok: false,
            error: payload.error || 'Access Denied: Verified administrative authorization required.',
          };
        }

        setAdminRole(payload.role);
        setAdminPermissions(payload.permissions || null);
        setAdminSessionVerified(true);
        setAdminVerifiedEmail(payload.email || null);
        setAdminVerifiedName(payload.name || null);
        setSuperAdminCount(typeof payload.superAdminCount === 'number' ? payload.superAdminCount : 1);
        setAdminPortalOpen(false);
        setActiveView(payload.role === 'super_admin' ? 'super-admin' : 'admin-portal');
        showToast(
          payload.role === 'super_admin'
            ? 'Super Admin (App Owner) verified securely.'
            : 'Admin Portal verified securely.'
        );
        return { ok: true, role: payload.role };
      } catch (err) {
        const msg =
          err instanceof Error && err.message.includes('popup-closed-by-user')
            ? 'Google sign-in popup was closed before finishing.'
            : 'Unable to verify Google account on server. Please try again.';
        return { ok: false, error: msg };
      }
    },
    [setActiveView, showToast]
  );

  const logoutAdminPortal = useCallback(async () => {
    setAdminSessionVerified(false);
    setAdminRole(null);
    setAdminPermissions(null);
    setAdminVerifiedEmail(null);
    setAdminVerifiedName(null);
    setAdminPortalOpen(false);
    if (typeof window !== 'undefined' && window.location.hash) {
      const h = window.location.hash.toLowerCase();
      if (h.includes('owner-vault') || h.includes('super-admin') || h.includes('admin-portal')) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    }
    setActiveView('dashboard');
    await signOutFirebase().catch(() => {});
  }, [setActiveView]);

  // Fetch global platform settings & listen for secret Owner shortcut (Alt+Shift+S) or hash
  useEffect(() => {
    void refreshPlatformSettings();
    const onHashChange = () => {
      const h = (window.location.hash || '').toLowerCase();
      if (h.includes('owner-vault') || h.includes('super-admin')) {
        setAdminPortalRequestedTab('super_admin');
        setAdminPortalOpen(true);
      } else if (h.includes('admin-portal')) {
        setAdminPortalRequestedTab('admin');
        setAdminPortalOpen(true);
      }
    };
    const onSecretShortcut = (e: KeyboardEvent) => {
      if (e.altKey && e.shiftKey && (e.key === 'S' || e.key === 's')) {
        e.preventDefault();
        setAdminPortalRequestedTab('super_admin');
        setAdminPortalOpen(true);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    window.addEventListener('keydown', onSecretShortcut);
    return () => {
      window.removeEventListener('hashchange', onHashChange);
      window.removeEventListener('keydown', onSecretShortcut);
    };
  }, [refreshPlatformSettings]);

  // Live online presence heartbeat & silent server role check when signed into Firebase
  useEffect(() => {
    if (!firebaseUser?.uid) {
      setAdminSessionVerified(false);
      setAdminRole(null);
      setAdminPermissions(null);
      return;
    }

    let cancelled = false;
    const sendHeartbeat = async () => {
      if (cancelled || typeof navigator !== 'undefined' && !navigator.onLine) return;
      try {
        const idToken = await getFirebaseIdToken(false);
        if (!idToken || cancelled) return;
        const res = await fetch('/api/super-admin/heartbeat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            activeView,
            clientRole: effectiveRole,
          }),
        });
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { blocked?: boolean };
          if (data.blocked && !cancelled) {
            setAdminSessionVerified(false);
            setAdminRole(null);
            setAdminPermissions(null);
            showToast('Your account has been suspended by the App Owner.');
            await signOutFirebase().catch(() => {});
          }
          return;
        }
        const data = (await res.json()) as {
          ok?: boolean;
          isSuperAdmin?: boolean;
          isAdmin?: boolean;
          role?: string;
          permissions?: AdminPermissions | null;
          settings?: PlatformSecurityAndModuleSettings;
        };
        if (cancelled || !data.ok) return;
        if (data.settings) setPlatformSettings(data.settings);
        if (data.isSuperAdmin) {
          setAdminRole('super_admin');
          setAdminPermissions(data.permissions || null);
          setAdminVerifiedEmail(firebaseUser.email);
          setAdminVerifiedName(firebaseUser.displayName);
        } else if (data.isAdmin) {
          setAdminRole('admin');
          setAdminPermissions(data.permissions || null);
          setAdminVerifiedEmail(firebaseUser.email);
          setAdminVerifiedName(firebaseUser.displayName);
        } else {
          setAdminRole(null);
          setAdminPermissions(null);
          setAdminSessionVerified(false);
        }
      } catch {
        // ignore network hiccups in offline-first mode
      }
    };

    void sendHeartbeat();
    const timer = window.setInterval(() => void sendHeartbeat(), 60_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [activeView, effectiveRole, firebaseUser, showToast]);

  const value: SchoolContextValue = {
    user,
    firebaseUser,
    cloudProfile,
    profile,
    account,
    authLoading,
    dataLoading,
    isAdmin,
    effectiveRole,
    isTestingMode: IS_DEV_TESTING_MODE,
    needsInitialSetup: !account,
    needsSecurityUpgrade: Boolean(account && !account.parentPasswordHash),
    authScreenIntent,
    clearAuthScreenIntent,
    openParentRecoveryOnLogin,
    parentAuthToken,
    securityAuditLogs,
    lockoutRemainingSeconds,
    refreshSecurityAuditLogs,
    refreshLockoutStatus,
    canPerform,
    parentLockModalOpen,
    parentLockReason,
    requestParentUnlock,
    closeParentLockModal,
    activeView,
    setActiveView,
    canGoBack: canGoBack || activeView !== 'dashboard',
    canGoForward,
    goBack,
    goForward,
    activeBookId,
    activeBookPage,
    openBookReader,
    openAiTeacherWithContext,
    aiTeacherPrefill,
    clearAiTeacherPrefill,
    openQaHubForBook,
    qaPrefill,
    clearQaPrefill,
    onlineAiStatus,
    refreshOnlineStatus: refreshOnlineAiStatus,
    theme,
    themeMode,
    setThemeMode,
    toggleTheme,
    eyeProtection,
    toggleEyeProtection,
    studentViewMode,
    enterStudentView,
    exitParentMode,
    exitStudentView,
    setupOfflineAccount,
    completePendingSetupEntry,
    upgradeLegacyParentSecurity,
    loginAsParent,
    loginAsStudent,
    loginWithGmail,
    registerWithUserId,
    loginWithUserId,
    unlockParentWithGmail,
    activeStudentId,
    createChildAccount,
    updateChildAccount,
    deleteChildAccount,
    switchActiveStudentAsParent,
    verifyParentCredentials,
    updateParentPassword,
    updateSecuritySettings,
    recoverParentAccount,
    logout,
    switchFamilyOnDevice,
    resetDeviceToFreshSetup,
    loadStarterTextbooks,
    deleteAiConversation,
    deleteExamAttempt,
    deletePracticeSet,
    classrooms,
    activeClassroom,
    activeClassroomId,
    subjects,
    books,
    chaptersByBook,
    chapterAssets,
    chapterStudyPacks,
    processingQueue,
    studentProfiles,
    activeStudent,
    readingProgress,
    studySessions,
    aiConversations,
    practiceSets,
    examAttempts,
    assignments,
    customQaItems,
    createClassroom,
    updateClassroom,
    setActiveClassroom,
    completeAndArchiveClassroom,
    restoreArchivedClassroom,
    setArchivedClassStudentAccess,
    promoteStudentToNewClass,
    getClassroomProgressSummary,
    refreshAllData,
    loadChaptersForBook,
    loadChunksForBooks,
    addSubject,
    updateSubject,
    archiveSubject,
    restoreSubject,
    deleteSubject,
    updateBookDetails,
    archiveBook,
    restoreBook,
    deleteBook,
    addManualChapter,
    updateChapter,
    deleteChapter,
    saveChapterAsset,
    enhanceChapterAsset,
    generateEducationalIllustration,
    deleteChapterAsset,
    generateChapterStudyPack,
    updateChapterStudyPack,
    approveChapterStudyPack,
    rejectChapterStudyPack,
    enqueueOfflineProcessingJob,
    resumePendingProcessingJobs,
    saveStudentProfile,
    saveReadingProgress,
    logStudySession,
    saveAiConversation,
    savePracticeSet,
    saveExamAttempt,
    saveAssignment,
    deleteAssignment,
    saveCustomQa,
    deleteCustomQa,
    exportBackup,
    restoreBackup,
    cdcState,
    activeCdcSubject,
    activeCdcChapterId,
    openCdcSubject,
    markCdcChapterComplete,
    recordWritingPractice,
    recordCdcAssessment,
    logCdcStudyMinutes,
    updateDailyPlan,
    updateNepalSettings,
    adminPortalOpen,
    adminPortalRequestedTab,
    openAdminPortalLogin,
    closeAdminPortalLogin,
    adminRole,
    adminPermissions,
    adminSessionVerified,
    adminVerifiedEmail,
    adminVerifiedName,
    superAdminCount,
    platformSettings,
    verifyAdminPortalSession,
    logoutAdminPortal,
    refreshPlatformSettings,
    preferredLanguage,
    setPreferredLanguage: handleSetLanguage,
    toastMessage,
    showToast,
  };

  return <SchoolContext.Provider value={value}>{children}</SchoolContext.Provider>;
};

export function useSchool() {
  const ctx = useContext(SchoolContext);
  if (!ctx) throw new Error('useSchool must be used within SchoolProvider');
  return ctx;
}
