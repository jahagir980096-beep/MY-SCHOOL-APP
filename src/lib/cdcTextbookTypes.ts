import type { CdcStickerId } from '../components/CdcStickerSvg';

export interface CdcStickerChip {
  stickerId: CdcStickerId;
  label: string;
  sublabel?: string;
}

export interface CdcKeyPoint {
  term: string;
  meaning: string;
}

export interface CdcQuizItem {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

export interface CdcBundledChapter {
  id: string;
  number: number;
  unitLabel: string;
  pageRange: string;
  titleNe: string;
  titleEn: string;
  stickers: CdcStickerChip[];
  imageUrl?: string;
  imageCaption?: string;
  bodyNe: string;
  bodyEn?: string;
  keyPoints: CdcKeyPoint[];
  exampleBox?: {
    title: string;
    content: string;
  };
  quiz: CdcQuizItem[];
}

export interface CdcBundledBook {
  id: string;
  gradeNumber: number;
  classLabelNe: string;
  subjectName: string;
  titleNe: string;
  titleEn: string;
  language: 'ne' | 'en';
  publisher: string;
  primarySticker: CdcStickerId;
  coverImageUrl?: string;
  chapters: CdcBundledChapter[];
}
