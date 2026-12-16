import React from 'react';
import {
  BookOpen,
  Calculator,
  FlaskConical,
  FolderKanban,
  Globe,
  Languages,
  Sparkles,
  BookMarked,
} from 'lucide-react';
import heroStudyDesk from '../assets/images/hero_smart_school_1796716543322.jpg';
import aiTeacherAvatar from '../assets/images/ai_teacher_avatar_1796716542540.jpg';
import emptyLibrary from '../assets/images/empty_library_books_1796716542011.jpg';
import appIcon from '../assets/images/pwa_icon_source_1796716541671.jpg';
import nepaliBookCover from '../assets/images/nepali_book_cover_1796751474400.jpg';
import englishBookCover from '../assets/images/english_book_cover_1796751473409.jpg';
import mathTablesCover from '../assets/images/math_tables_cover_1796751473729.jpg';
import scienceBookCover from '../assets/images/science_book_cover_1796751473819.jpg';
import urduQuranCover from '../assets/images/urdu_quran_cover_1796751474808.jpg';
import urduQaidaCover from '../assets/images/urdu_qaida_cover_1796751474246.jpg';
import nepalSeroferoCover from '../assets/images/nepal_hamro_serofero_cover_1796804094058.jpg';
import nepalTeacherAvatar from '../assets/images/nepal_grade1_teacher_1796804094996.jpg';
import nepalMathScene from '../assets/images/nepal_grade1_math_scene_1796804093696.jpg';
import nepalChildBanner from '../assets/images/nepal_grade1_child_banner_1796804095364.jpg';

export const APP_IMAGES = {
  heroStudyDesk,
  aiTeacherAvatar,
  emptyLibrary,
  appIcon,
  nepaliBookCover,
  englishBookCover,
  mathTablesCover,
  scienceBookCover,
  urduQuranCover,
  urduQaidaCover,
  nepalSeroferoCover,
  nepalTeacherAvatar,
  nepalMathScene,
  nepalChildBanner,
  nepaliVyanjanChart: './assets/aistudio/IMG_1853_7964ff8b.png',
  bilingualAlphabetChart: './assets/aistudio/IMG_1854_6ec80cf0.png',
  englishPuzzleBoard: './assets/aistudio/IMG_1855_f0ab5016.png',
  meroNepaliPage29: './assets/aistudio/IMG_1856_ae4a7607.png',
} as const;

export function getSubjectIcon(iconKey: string, className = 'h-5 w-5'): React.ReactNode {
  switch (iconKey) {
    case 'book-open':
      return <BookOpen className={className} />;
    case 'languages':
      return <Languages className={className} />;
    case 'calculator':
      return <Calculator className={className} />;
    case 'globe':
      return <Globe className={className} />;
    case 'flask':
      return <FlaskConical className={className} />;
    case 'folder-kanban':
      return <FolderKanban className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    default:
      return <BookMarked className={className} />;
  }
}

export interface SubjectStyle {
  iconBg: string;
  iconText: string;
  coverGradient: string;
  barColor: string;
}

export function getSubjectStyle(colorKey: string): SubjectStyle {
  switch (colorKey) {
    case 'blue':
      return {
        iconBg: 'bg-blue-50 dark:bg-blue-950/60',
        iconText: 'text-blue-700 dark:text-blue-400',
        coverGradient: 'from-blue-700 to-blue-900',
        barColor: 'bg-blue-600',
      };
    case 'rose':
      return {
        iconBg: 'bg-rose-50 dark:bg-rose-950/60',
        iconText: 'text-rose-700 dark:text-rose-400',
        coverGradient: 'from-rose-600 to-rose-800',
        barColor: 'bg-rose-600',
      };
    case 'indigo':
      return {
        iconBg: 'bg-indigo-50 dark:bg-indigo-950/60',
        iconText: 'text-indigo-700 dark:text-indigo-400',
        coverGradient: 'from-indigo-600 to-indigo-900',
        barColor: 'bg-indigo-600',
      };
    case 'amber':
      return {
        iconBg: 'bg-amber-50 dark:bg-amber-950/60',
        iconText: 'text-amber-700 dark:text-amber-400',
        coverGradient: 'from-amber-600 to-amber-800',
        barColor: 'bg-amber-600',
      };
    case 'emerald':
      return {
        iconBg: 'bg-emerald-50 dark:bg-emerald-950/60',
        iconText: 'text-emerald-700 dark:text-emerald-400',
        coverGradient: 'from-emerald-600 to-teal-800',
        barColor: 'bg-emerald-600',
      };
    default:
      return {
        iconBg: 'bg-slate-100 dark:bg-slate-800',
        iconText: 'text-slate-700 dark:text-slate-300',
        coverGradient: 'from-slate-700 to-slate-900',
        barColor: 'bg-slate-600',
      };
  }
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatMinutes(mins: number): string {
  const m = Math.max(0, Math.round(mins));
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return rem > 0 ? `${h}h ${rem}m` : `${h}h`;
}
