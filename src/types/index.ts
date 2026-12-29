export type UserRole = 'parent' | 'student';
export type StudyLanguage = 'en' | 'ne' | 'ur';
export type VoiceLanguage = 'en' | 'ne' | 'ur';
export type BookIndexStatus = 'pending' | 'extracting' | 'indexed' | 'failed';
export type QuestionType =
  | 'short'
  | 'long'
  | 'mcq'
  | 'true_false'
  | 'fill_blank'
  | 'match'
  | 'important_exam';
export type ExamDifficulty = 'easy' | 'medium' | 'hard';
export type AssignmentStatus = 'assigned' | 'submitted' | 'reviewed';

export type PermissionAction =
  | 'read_book'
  | 'study_lesson'
  | 'writing_practice'
  | 'take_quiz'
  | 'view_notes'
  | 'add_study_note'
  | 'view_progress'
  | 'use_digital_teacher'
  | 'edit_student_profile'
  | 'delete_student_data'
  | 'change_parent_settings'
  | 'change_parent_pin'
  | 'change_parent_password'
  | 'delete_pdf_book'
  | 'replace_pdf_book'
  | 'delete_study_note'
  | 'delete_records'
  | 'delete_history'
  | 'create_backup'
  | 'delete_backup'
  | 'restore_backup'
  | 'install_zip_update'
  | 'install_exe_update'
  | 'rollback_update'
  | 'change_security_settings'
  | 'manage_classrooms'
  | 'archive_class'
  | 'promote_student'
  | 'manage_subjects'
  | 'manage_books'
  | 'convert_pdf_book'
  | 'approve_generated_content';

export type SecurityAuditEventType =
  | 'parent_setup_completed'
  | 'parent_login_success'
  | 'parent_login_failed'
  | 'parent_pin_unlock_success'
  | 'parent_pin_unlock_failed'
  | 'parent_lockout_triggered'
  | 'parent_auto_locked'
  | 'parent_mode_exited'
  | 'parent_pin_changed'
  | 'parent_password_changed'
  | 'parent_recovery_success'
  | 'parent_recovery_failed'
  | 'child_login_success'
  | 'child_action_blocked'
  | 'security_settings_updated'
  | 'sensitive_delete_executed'
  | 'backup_created'
  | 'backup_restored'
  | 'update_installed'
  | 'update_rollback';

export interface SecurityAuditEvent {
  id: string;
  timestamp: number;
  type: SecurityAuditEventType;
  actorRole: UserRole | 'guest';
  action?: PermissionAction | string;
  success: boolean;
  message: string;
}

export interface SecurityLockoutState {
  id: 'security_lockout_v1';
  failedAttempts: number;
  lockedUntil: number;
  lastFailedAt: number;
}

export interface LocalAuthAccount {
  id: 'primary';
  parentName: string;
  parentPasswordHash?: string;
  parentPinHash?: string;
  studentPinHash?: string;
  studentRequiresPin?: boolean;
  recoveryQuestion?: string;
  recoveryAnswerHash?: string;
  recoveryCodeHash?: string;
  autoLockMinutes?: number;
  setupCompleted?: boolean;
  credentialVersion?: number;
  createdAt: number;
  updatedAt: number;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  role: UserRole;
  classLevel?: string;
  preferredLanguage?: StudyLanguage;
  createdAt: number;
  updatedAt: number;
}

export interface StudentProfile {
  id: string;
  ownerId: string;
  name: string;
  loginId?: string;
  gradeNumber?: number;
  classroomId?: string;
  classLevel: string;
  academicYear: string;
  schoolName?: string;
  studentEmail?: string;
  passcodeHash?: string;
  avatarColor?: string;
  dailyGoalMinutes: number;
  createdAt: number;
  updatedAt: number;
}

export type ClassroomStatus = 'active' | 'completed' | 'archived';
export type ContentLanguage = 'ne' | 'en' | 'ur' | 'bilingual';
export type RecordStatus = 'active' | 'archived';
export type SmartBookConversionStatus =
  | 'pdf_only'
  | 'preview_pending'
  | 'approved_smart_book'
  | 'ocr_needed';
export type ApprovalStatus = 'pending_approval' | 'approved' | 'rejected';

export interface ClassroomRecord {
  id: string;
  ownerId: string;
  name: string;
  gradeNumber: number;
  academicYear: string;
  description?: string;
  status: ClassroomStatus;
  allowStudentViewWhenArchived?: boolean;
  startedAt: number;
  completedAt?: number;
  isDefaultGrade1?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface Subject {
  id: string;
  ownerId: string;
  classroomId?: string;
  name: string;
  language?: ContentLanguage;
  iconKey: string;
  colorKey: string;
  coverColor?: string;
  description?: string;
  status?: RecordStatus;
  order: number;
  createdAt: number;
  updatedAt: number;
}

export interface Book {
  id: string;
  ownerId: string;
  classroomId?: string;
  title: string;
  subjectId: string;
  subjectName: string;
  classLevel: string;
  academicYear: string;
  author?: string;
  publisher?: string;
  language?: ContentLanguage;
  description?: string;
  version?: string;
  coverColor?: string;
  coverImageDataUrl?: string;
  status?: RecordStatus;
  conversionStatus?: SmartBookConversionStatus;
  approvedByParent?: boolean;
  hasExtractedText?: boolean;
  preferredReadingMode?: 'digital_text' | 'original_pdf';
  duplicateHash?: string;
  totalPages: number;
  fileSizeBytes: number;
  fileName: string;
  indexStatus: BookIndexStatus;
  indexError?: string;
  indexedPages?: number;
  ocrPages?: number;
  chunkCount?: number;
  createdAt: number;
  updatedAt: number;
}

export interface Chapter {
  id: string;
  bookId: string;
  classroomId?: string;
  ownerId: string;
  title: string;
  chapterNumber: number;
  startPage: number;
  endPage: number;
  summary?: string;
  digitalText?: string;
  importantWords?: Array<{ word: string; meaning: string; pageNumber?: number }>;
  createdAt: number;
  updatedAt: number;
}

export interface ChapterIllustrationAsset {
  id: string;
  bookId: string;
  classroomId?: string;
  chapterId?: string;
  pageNumber: number;
  sourceType: 'original_pdf_image' | 'generated_illustration';
  label: string;
  caption: string;
  dataUrl: string;
  enhancedDataUrl?: string;
  isEnhanced?: boolean;
  approvedByParent: boolean;
  ownerId: string;
  createdAt: number;
  updatedAt: number;
}

export interface ChapterQaEntry {
  id: string;
  question: string;
  answer: string;
  options?: string[];
  correctOptionIndex?: number;
  isTrue?: boolean;
  explanation?: string;
  pageReference: number;
  foundInTextbook: boolean;
}

export interface ChapterStudyPack {
  id: string;
  bookId: string;
  bookTitle: string;
  classroomId?: string;
  subjectId: string;
  chapterId: string;
  chapterTitle: string;
  gradeNumber: number;
  language: StudyLanguage;
  approvalStatus: ApprovalStatus;
  approvedAt?: number;
  importantWords: Array<{ word: string; meaning: string; pageReference: number }>;
  revisionSummary: string;
  mcqs: ChapterQaEntry[];
  trueFalse: ChapterQaEntry[];
  fillBlanks: ChapterQaEntry[];
  shortQuestions: ChapterQaEntry[];
  longQuestions: ChapterQaEntry[];
  homeworkQuestions: ChapterQaEntry[];
  practiceTestQuestions: ChapterQaEntry[];
  sourceEngine: 'gemini_grounded' | 'offline_extracted';
  ownerId: string;
  createdAt: number;
  updatedAt: number;
}

export interface PendingProcessingJob {
  id: string;
  jobType: 'ocr_book' | 'generate_qa' | 'generate_illustration';
  bookId: string;
  bookTitle: string;
  classroomId?: string;
  chapterId?: string;
  chapterTitle?: string;
  gradeNumber?: number;
  language?: StudyLanguage;
  promptHint?: string;
  status: 'pending_offline' | 'processing' | 'completed' | 'failed';
  error?: string;
  ownerId: string;
  createdAt: number;
  updatedAt: number;
}

export interface TextChunk {
  id: string;
  bookId: string;
  bookTitle: string;
  subjectId: string;
  chapterId?: string;
  chapterTitle?: string;
  pageNumber: number;
  printedPageNumber?: number | null;
  chunkIndex: number;
  text: string;
  sourceType: 'pdf_text' | 'ocr_tesseract' | 'manual_text';
  keywords?: string[];
  ownerId: string;
  createdAt: number;
}

export interface DetectedPageText {
  pageNumber: number;
  printedPageNumber: number | null;
  heading: string;
  text: string;
  wordCount: number;
  sourceType: 'pdf_text' | 'ocr_tesseract' | 'manual_text' | 'empty';
}

export interface CustomQaItem {
  id: string;
  bookId: string;
  bookTitle: string;
  subjectId: string;
  pageNumber: number;
  question: string;
  answer: string;
  category?: 'short' | 'long' | 'important' | 'definition' | 'textbook';
  ownerId: string;
  createdAt: number;
  updatedAt: number;
}

export interface BookmarkItem {
  page: number;
  label: string;
  createdAt: string;
}

export interface HighlightItem {
  id: string;
  page: number;
  text: string;
  color: 'yellow' | 'blue' | 'green' | 'rose';
  note?: string;
  createdAt: string;
}

export interface ReadingProgress {
  id: string;
  userId: string;
  studentProfileId?: string;
  classroomId?: string;
  bookId: string;
  bookTitle: string;
  subjectId: string;
  lastPage: number;
  totalPages: number;
  completedChapterIds: string[];
  totalReadingMinutes: number;
  bookmarks: BookmarkItem[];
  highlights: HighlightItem[];
  ownerId: string;
  createdAt: number;
  updatedAt: number;
}

export interface StudySession {
  id: string;
  userId: string;
  studentProfileId?: string;
  classroomId?: string;
  subjectId: string;
  subjectName: string;
  bookId?: string;
  activityType: 'reading' | 'ai_teacher' | 'practice_qa' | 'exam' | 'homework';
  durationMinutes: number;
  dateKey: string;
  summary: string;
  ownerId: string;
  createdAt: number;
}

export interface Citation {
  bookTitle: string;
  chapterTitle: string;
  pageNumber: number;
  quote: string;
}

export interface AiConversation {
  id: string;
  userId: string;
  studentProfileId?: string;
  bookId?: string;
  bookTitle?: string;
  subjectId?: string;
  chapterId?: string;
  chapterTitle?: string;
  language: StudyLanguage;
  mode?: string;
  question: string;
  textbookAnswer: string;
  additionalExplanation: string;
  foundInTextbook: boolean;
  citations: Citation[];
  source?: 'online_ai' | 'offline';
  ownerId: string;
  createdAt: number;
}

export interface GeneratedQuestion {
  id: string;
  prompt: string;
  options?: string[];
  correctOptionIndex?: number;
  modelAnswer: string;
  explanation: string;
  pageReference: number;
  matchPairs?: Array<{ left: string; right: string }>;
}

export interface QuestionResponse {
  questionId: string;
  studentAnswer: string;
  selectedIndex?: number;
  isCorrect: boolean;
  score: number;
  feedback: string;
  tip?: string;
}

export interface PracticeQuestionSet {
  id: string;
  userId: string;
  studentProfileId?: string;
  bookId: string;
  bookTitle: string;
  subjectId: string;
  chapterId?: string;
  chapterTitle?: string;
  questionType: QuestionType;
  questions: GeneratedQuestion[];
  responses: QuestionResponse[];
  score: number;
  totalQuestions: number;
  status: 'in_progress' | 'completed';
  ownerId: string;
  createdAt: number;
  updatedAt: number;
}

export interface ExamQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  pageReference: number;
  chapterTitle?: string;
}

export interface ExamAnswerRecord {
  questionId: string;
  selectedIndex: number;
  isCorrect: boolean;
}

export interface ExamAttempt {
  id: string;
  userId: string;
  studentProfileId?: string;
  classroomId?: string;
  subjectId: string;
  subjectName: string;
  bookId?: string;
  bookTitle?: string;
  chapterId?: string;
  chapterTitle?: string;
  difficulty: ExamDifficulty;
  questionCount: number;
  timeLimitMinutes: number;
  timeSpentSeconds: number;
  questions: ExamQuestion[];
  answers: ExamAnswerRecord[];
  score: number;
  percentage: number;
  correctCount: number;
  incorrectCount: number;
  status: 'in_progress' | 'submitted';
  ownerId: string;
  createdAt: number;
  updatedAt: number;
}

export interface Assignment {
  id: string;
  ownerId: string;
  classroomId?: string;
  title: string;
  description: string;
  subjectId: string;
  subjectName: string;
  bookId?: string;
  bookTitle?: string;
  chapterId?: string;
  chapterTitle?: string;
  dueDate: string;
  status: AssignmentStatus;
  studentSubmission?: string;
  parentFeedback?: string;
  grade?: string;
  createdAt: number;
  updatedAt: number;
}

export type ActiveView =
  | 'dashboard'
  | 'games'
  | 'hello-english'
  | 'all-in-one-book'
  | 'cdc-subject'
  | 'science-knowledge'
  | 'computer'
  | 'git-github'
  | 'grammar'
  | 'dictionary'
  | 'urdu-qaida'
  | 'amma-para'
  | 'arabi-hindi-kosh'
  | 'arabic-counting'
  | 'quran-nepali'
  | 'islamic-education'
  | 'namaz-guide'
  | 'download-center'
  | 'library'
  | 'pdf-loader'
  | 'reader'
  | 'ai-teacher'
  | 'study-notebook'
  | 'qa'
  | 'exams'
  | 'homework'
  | 'parent'
  | 'update-center'
  | 'setup-guide'
  | 'nepali-sign-language'
  | 'nepali-calendar'
  | 'nepal-sambidhan'
  | 'about'
  | 'super-admin'
  | 'admin-portal';

export interface AmmaParaAyah {
  number: number;
  verseKey: string;
  arabic: string;
  nepali: string;
  urdu?: string;
}

export interface AmmaParaSurah {
  number: number;
  arabicName: string;
  arabicShortName: string;
  nepaliName: string;
  englishName: string;
  englishMeaning: string;
  revelationPlace: 'मक्की' | 'मदनी' | string;
  revelationPlaceEn: 'Makki' | 'Madani' | string;
  ayahCount: number;
  bismillahPre: boolean;
  ayahs: AmmaParaAyah[];
}

export interface AmmaParaDataset {
  titleNepali: string;
  titleEnglish: string;
  titleArabic: string;
  titleUrdu?: string;
  bismillahArabic: string;
  bismillahNepali: string;
  bismillahUrdu?: string;
  juzNumber: number;
  surahCount: number;
  totalAyahCount: number;
  sources: {
    arabic: string;
    nepaliTranslation: string;
    urduTranslation?: string;
    bundledOffline: boolean;
  };
  surahs: AmmaParaSurah[];
}

export interface AmmaParaBookmark {
  id: string;
  surahNumber: number;
  ayahNumber: number;
  surahNameNe: string;
  arabicSnippet: string;
  createdAt: number;
}

export interface AmmaParaProgressState {
  lastSurahNumber: number;
  lastAyahNumber: number;
  lastPageNumber?: number;
  fontSizePx: number;
  showTranslation: boolean;
  translationMode?: 'both' | 'ne' | 'ur' | 'en' | 'all';
  readingMode: 'book' | 'ayah' | 'continuous';
  bookmarks: AmmaParaBookmark[];
  updatedAt: number;
}

export type CdcSubjectId = 'nepali' | 'english' | 'math' | 'serofero';

export interface DailyLearningPlan {
  nepaliMinutes: number;
  englishMinutes: number;
  mathMinutes: number;
  seroferoMinutes: number;
  revisionMinutes: number;
}

export interface NepalSchoolSettings {
  schoolName: string;
  district: string;
  gradeLevel: number;
  academicYearBs: string;
  academicYearAd: string;
  calendarMode: 'bs' | 'ad' | 'both';
  currency: 'NPR';
  timezone: 'Asia/Kathmandu';
}

export interface WritingPracticeRecord {
  id: string;
  subjectId: CdcSubjectId;
  character: string;
  label: string;
  completedAt: number;
}

export interface CdcAssessmentRecord {
  id: string;
  subjectId: CdcSubjectId;
  chapterId: string;
  chapterTitle: string;
  assessmentType: 'mcq' | 'matching' | 'writing' | 'oral' | 'practical' | 'quick_test';
  score: number;
  total: number;
  starsEarned: number;
  weakTopic?: string;
  dateKey: string;
  createdAt: number;
}

export interface CdcLearningState {
  id: 'primary';
  completedChapterIds: string[];
  stars: number;
  readingCount: number;
  writingRecords: WritingPracticeRecord[];
  assessments: CdcAssessmentRecord[];
  dailyPlan: DailyLearningPlan;
  nepalSettings: NepalSchoolSettings;
  todayCompletedMinutes: Record<string, Record<CdcSubjectId | 'revision', number>>;
  updatedAt: number;
}

export interface OfflineBackupPayload {
  appName: 'MY SMART SCHOOL' | 'MY SMART SCHOOL AI';
  schemaVersion: 1 | 2;
  exportedAt: string;
  account: LocalAuthAccount | null;
  studentProfiles: StudentProfile[];
  classrooms?: ClassroomRecord[];
  subjects: Subject[];
  books: Book[];
  chapters: Chapter[];
  chunks: TextChunk[];
  chapterAssets?: ChapterIllustrationAsset[];
  chapterStudyPacks?: ChapterStudyPack[];
  processingQueue?: PendingProcessingJob[];
  readingProgress: ReadingProgress[];
  studySessions: StudySession[];
  aiConversations: AiConversation[];
  practiceQuestions: PracticeQuestionSet[];
  examAttempts: ExamAttempt[];
  assignments: Assignment[];
  customQa?: CustomQaItem[];
  cdcLearningState?: CdcLearningState | null;
  pdfFilesBase64?: Record<string, string>;
  backupMeta?: {
    pdfsIncluded: number;
    pdfsSkipped: number;
    totalPdfBytesIncluded: number;
    mode: 'full' | 'compact' | 'capped';
  };
  localStateSnapshot?: {
    ammaParaProgressRaw?: string | null;
    computerProgressRaw?: string | null;
    theme?: string | null;
    preferredLanguage?: string | null;
  };
}
