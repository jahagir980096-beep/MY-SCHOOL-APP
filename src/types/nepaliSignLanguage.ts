export type NslLocale = 'ne' | 'hi' | 'en';

export type NslLevel = 'beginner' | 'intermediate' | 'advanced';

export type NslSectionId =
  | 'nepali-alphabet'
  | 'english-alphabet'
  | 'hindi-alphabet'
  | 'numbers'
  | 'nature-food'
  | 'colors-family'
  | 'daily-conversation'
  | 'greetings-common'
  | 'sentences-stories';

export type NslVideoProvider = 'ole-mp4' | 'youtube';

export interface NslLocalizedText {
  ne: string;
  hi: string;
  en: string;
}

export interface NslVideoReference {
  provider: NslVideoProvider;
  /** Direct verified MP4 URL (e.g. nsl.olenepal.org CC-BY-NC-SA) or verified YouTube watch URL */
  url: string;
  /** Verified YouTube 11-character video ID when provider === 'youtube' */
  youtubeId?: string;
  /** Human-readable official source label */
  sourceName: string;
  /** Official attribution webpage URL */
  sourcePageUrl: string;
  /** License note */
  license: string;
}

export interface NslSignItem {
  id: string;
  sectionId: NslSectionId;
  subGroup: string;
  level: NslLevel;
  /** Main display symbol/number/word (e.g. 'क', 'A', '१५', 'स्याउ') */
  glyph: string;
  title: NslLocalizedText;
  meaning: NslLocalizedText;
  /** Clear kid-friendly visual/practice note without inventing fake hand drawings */
  practiceTip: NslLocalizedText;
  /** Primary verified sign language video */
  video: NslVideoReference;
  /** Optional secondary verified reference video */
  alternateVideo?: NslVideoReference;
  /** Visual semantic color accent hex */
  accentHex?: string;
}

export interface NslSectionMeta {
  id: NslSectionId;
  order: number;
  title: NslLocalizedText;
  subtitle: NslLocalizedText;
  iconName: string;
  colorClass: string;
  bgTintClass: string;
  officialUrl: string;
}

export interface NslQuizQuestion {
  id: string;
  sectionId: NslSectionId;
  level: NslLevel;
  prompt: NslLocalizedText;
  targetSign: NslSignItem;
  options: Array<{
    id: string;
    label: NslLocalizedText;
    glyph: string;
  }>;
  correctOptionId: string;
}

export interface NslQuizAttempt {
  id: string;
  sectionId: NslSectionId;
  level: NslLevel;
  score: number;
  total: number;
  starsEarned: number;
  timestamp: number;
}

export interface NslProgressState {
  completedSignIds: string[];
  favoriteSignIds: string[];
  downloadedSectionIds: NslSectionId[];
  stars: number;
  streakDays: number;
  lastActiveDate: string;
  earnedBadgeIds: string[];
  quizHistory: NslQuizAttempt[];
}

export interface NslDownloadedPack {
  sectionId: NslSectionId;
  savedAt: number;
  itemCount: number;
  items: NslSignItem[];
}
