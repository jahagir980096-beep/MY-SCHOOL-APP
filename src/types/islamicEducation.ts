// Isolated Type Definitions for MY SMART SCHOOL
// Independent ISLAMIC EDUCATION Module + Unified Direct In-App Book Download,
// Persistent Offline Storage, Storage Manager, Book Update Manager & Parent Book Management.
// Kept strictly isolated from src/types/index.ts to guarantee 100% backward compatibility
// with existing School Education types and verification audits.

export type EducationModuleId = 'school' | 'islamic';

export type BookLanguageCode = 'ar' | 'ur' | 'ne' | 'hi' | 'en';

export type BookVerificationLabel =
  | 'Officially Verified'
  | 'Publisher Verified'
  | 'Parent Approved'
  | 'Proposed'
  | 'Awaiting Verification';

export type IslamicCategoryId =
  | 'noorani-qaida'
  | 'quran-sharif'
  | 'amma-para'
  | 'urdu-reading-writing'
  | 'arabic-reading-writing'
  | 'sachcha-deen'
  | 'taleem-ul-islam'
  | 'basic-aqaid'
  | 'islamic-fiqh-masail'
  | 'namaz-wudu'
  | 'daily-masnoon-duas'
  | 'seerat-un-nabi'
  | 'islamic-history'
  | 'basic-hadith'
  | 'islamic-akhlaq'
  | 'quran-translation'
  | 'basic-tafsir'
  | 'advanced-islamic-studies';

export interface IslamicCategoryMeta {
  id: IslamicCategoryId;
  order: number;
  nameEn: string;
  nameNe: string;
  nameArUr: string;
  descriptionEn: string;
  descriptionNe: string;
  rtlPrimary: boolean;
}

export interface EducationBookChapter {
  id: string;
  number: number;
  title: string;
  titleRtl?: string;
  pageStart?: number;
  pageEnd?: number;
  summary?: string;
  content?: string;
  contentRtl?: string;
  translationNe?: string;
  quiz?: Array<{
    id: string;
    question: string;
    options: string[];
    correctIndex: number;
    explanation?: string;
  }>;
}

export type BookContentFormat = 'pdf' | 'quran-json' | 'amma-para-json' | 'qaida-json' | 'chapter-json';

export interface EducationCatalogBook {
  id: string;
  module: EducationModuleId;
  classNumber: number; // School Class 1..10 or Islamic Class 1..10
  classLabel: string;
  subjectId: string;
  subjectName: string;
  title: string;
  titleSecondary?: string;
  author: string;
  publisher: string;
  edition: string;
  language: BookLanguageCode;
  languages: BookLanguageCode[];
  rtl: boolean;
  bookOrder: number;
  coverImageUrl?: string;
  format: BookContentFormat;
  fileName: string;
  fileSizeBytes: number;
  sha256: string;
  version: string;
  published: boolean;
  hasDownloadableFile: boolean;
  verificationStatus: BookVerificationLabel;
  religiousReviewApproved: boolean;
  religiousReviewNote?: string;
  chapters: EducationBookChapter[];
  downloadCount: number;
  updatedAt: string;
  createdAt: string;
  /** Optional internal link to dedicated built-in offline reader */
  builtInView?: 'quran-nepali' | 'amma-para' | 'urdu-qaida' | 'arabi-hindi-kosh';
  /** Marks books pre-populated from official Nepal CDC / verified bundled sources */
  sourceOrigin: 'nepal-cdc' | 'verified-bundle' | 'parent-uploaded';
}

export type DownloadItemStatus =
  | 'Waiting'
  | 'Downloading'
  | 'Paused'
  | 'Resuming'
  | 'Completed'
  | 'Failed'
  | 'Verifying'
  | 'Available Offline'
  | 'Update Available';

export interface DownloadedBookRecord {
  bookId: string;
  module: EducationModuleId;
  classNumber: number;
  subjectId: string;
  subjectName: string;
  title: string;
  version: string;
  sha256: string;
  fileSizeBytes: number;
  format: BookContentFormat;
  fileName: string;
  language: BookLanguageCode;
  rtl: boolean;
  verificationStatus: BookVerificationLabel;
  downloadedAt: number;
  verifiedAt: number;
  storageTier: 'indexeddb+disk' | 'indexeddb';
  metadataSnapshot: EducationCatalogBook;
}

export interface PartialDownloadRecord {
  bookId: string;
  version: string;
  expectedSha256: string;
  totalBytes: number;
  receivedBytes: number;
  chunks: Uint8Array[];
  updatedAt: number;
}

export interface DownloadQueueTask {
  bookId: string;
  bookTitle: string;
  module: EducationModuleId;
  classNumber: number;
  subjectName: string;
  fileSizeBytes: number;
  receivedBytes: number;
  progressPercent: number;
  speedBytesPerSec: number;
  status: DownloadItemStatus;
  verificationStatus: BookVerificationLabel;
  localStorageStatus: string;
  isUpdate: boolean;
  oldVersion?: string;
  newVersion: string;
  errorMessage?: string;
  updatedAt: number;
}

export interface IslamicBookmarkItem {
  id: string;
  bookId: string;
  chapterId?: string;
  pageNumber: number;
  label: string;
  createdAt: number;
}

export interface IslamicNoteItem {
  id: string;
  bookId: string;
  chapterId?: string;
  pageNumber?: number;
  text: string;
  updatedAt: number;
}

export interface IslamicQuizResult {
  id: string;
  bookId: string;
  chapterId: string;
  score: number;
  total: number;
  completedAt: number;
}

export interface IslamicBookProgress {
  bookId: string;
  lastChapterId?: string;
  lastPage: number;
  completedChapterIds: string[];
  minutesStudied: number;
  updatedAt: number;
}

export interface IslamicLearningState {
  selectedClass: number; // 1..10
  progressByBook: Record<string, IslamicBookProgress>;
  bookmarks: IslamicBookmarkItem[];
  notes: IslamicNoteItem[];
  quizResults: IslamicQuizResult[];
  recentHistory: Array<{
    bookId: string;
    title: string;
    classNumber: number;
    openedAt: number;
  }>;
  updatedAt: number;
}
