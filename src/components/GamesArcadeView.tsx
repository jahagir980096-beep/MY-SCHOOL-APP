import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Brain,
  CheckCircle2,
  Compass,
  Flame,
  Gamepad2,
  Grid,
  Heart,
  HelpCircle,
  Keyboard,
  Languages,
  Lightbulb,
  MessageSquareText,
  Mic,
  Play,
  Rocket,
  RotateCcw,
  Scale,
  Sparkles,
  Star,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
  XCircle,
  Zap,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import { toNepaliDigits } from '../lib/nepalDateUtils';
import {
  MATH_WORLDS,
  TOTAL_MATH_LEVELS,
  TOTAL_MATH_PRACTICE_CHALLENGES,
  generateBubbleSumRound,
  generateCompareMath,
  generateQuestionForLevel,
  generateRandomMathChallenge,
  generateTrueFalseMath,
  getWorldForLevel,
  numberToNepaliWords,
  type BubbleSumRound,
  type CompareMathRound,
  type MathArenaQuestion,
  type MathChallengeCategory,
  type MathPracticeChallenge,
  type TrueFalseMathRound,
} from '../lib/mathArenaData';
import { HELLO_ENGLISH_TOTAL_COUNT } from '../lib/helloEnglishData';
import { speakTextHybrid, stopSpeaking } from '../lib/voiceAndAi';
import { ArabicCounting1000View } from './ArabicCounting1000View';
import { DailyEnglish1000View } from './DailyEnglish1000View';
import { UnlimitedGkAndTextGamesView } from './UnlimitedGkAndTextGamesView';
import { DAILY_ENGLISH_TOTAL_COUNT } from '../lib/dailyEnglishData';

type GameId =
  | 'hub'
  | 'unlimited-gk-text-games'
  | 'arabic-counting-1000'
  | 'daily-english-1000'
  | 'math-1000-practice'
  | 'math-levels'
  | 'math-rocket'
  | 'math-true-false'
  | 'math-compare'
  | 'math-bubble'
  | 'typing-meteor'
  | 'memory-flip'
  | 'word-sprint'
  | 'sports-quiz';
type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'GAME_OVER';

interface ArcadeStats {
  totalStars: number;
  bestScores: Record<Exclude<GameId, 'hub'>, number>;
  gamesPlayed: number;
}

const DEFAULT_STATS: ArcadeStats = {
  totalStars: 0,
  bestScores: {
    'unlimited-gk-text-games': 0,
    'arabic-counting-1000': 0,
    'daily-english-1000': 0,
    'math-1000-practice': 0,
    'math-levels': 0,
    'math-rocket': 0,
    'math-true-false': 0,
    'math-compare': 0,
    'math-bubble': 0,
    'typing-meteor': 0,
    'memory-flip': 0,
    'word-sprint': 0,
    'sports-quiz': 0,
  },
  gamesPlayed: 0,
};

interface MathPracticeProgress {
  solvedCount: number;
  attemptedCount: number;
  bestStreak: number;
}

function getMathPracticeKey(studentId?: string | null): string {
  return `mss_math_1000_practice_v1_${studentId || 'guest'}`;
}

function loadMathPracticeProgress(studentId?: string | null): MathPracticeProgress {
  try {
    const raw = localStorage.getItem(getMathPracticeKey(studentId));
    if (!raw) return { solvedCount: 0, attemptedCount: 0, bestStreak: 0 };
    const parsed = JSON.parse(raw) as Partial<MathPracticeProgress>;
    return {
      solvedCount: Number(parsed.solvedCount) || 0,
      attemptedCount: Number(parsed.attemptedCount) || 0,
      bestStreak: Number(parsed.bestStreak) || 0,
    };
  } catch {
    return { solvedCount: 0, attemptedCount: 0, bestStreak: 0 };
  }
}

function saveMathPracticeProgress(
  studentId: string | null | undefined,
  data: MathPracticeProgress
): void {
  try {
    localStorage.setItem(getMathPracticeKey(studentId), JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}

function getMathLevelStarsKey(studentId?: string | null): string {
  return `mss_math_levels_stars_v1_${studentId || 'guest'}`;
}

function loadMathLevelStars(studentId?: string | null): Record<number, number> {
  try {
    const raw = localStorage.getItem(getMathLevelStarsKey(studentId));
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const out: Record<number, number> = {};
    for (const [k, v] of Object.entries(parsed)) {
      const lv = Number(k);
      const stars = Number(v);
      if (lv >= 1 && lv <= TOTAL_MATH_LEVELS && stars > 0) {
        out[lv] = Math.min(3, Math.round(stars));
      }
    }
    return out;
  } catch {
    return {};
  }
}

function saveMathLevelStars(studentId: string | null | undefined, map: Record<number, number>): void {
  try {
    localStorage.setItem(getMathLevelStarsKey(studentId), JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

function getStatsKey(studentId?: string | null): string {
  return `mss_games_arcade_stats_v1_${studentId || 'guest'}`;
}

function loadArcadeStats(studentId?: string | null): ArcadeStats {
  try {
    const raw = localStorage.getItem(getStatsKey(studentId));
    if (!raw) return DEFAULT_STATS;
    const parsed = JSON.parse(raw) as Partial<ArcadeStats>;
    return {
      totalStars: Number(parsed.totalStars) || 0,
      gamesPlayed: Number(parsed.gamesPlayed) || 0,
      bestScores: {
        ...DEFAULT_STATS.bestScores,
        ...(parsed.bestScores || {}),
      },
    };
  } catch {
    return DEFAULT_STATS;
  }
}

function saveArcadeStats(studentId: string | null | undefined, stats: ArcadeStats): void {
  try {
    localStorage.setItem(getStatsKey(studentId), JSON.stringify(stats));
  } catch {
    // ignore storage errors
  }
}

// ============================================================================
// SYNTHESIZED WEB AUDIO API SOUND EFFECTS (100% OFFLINE, ZERO EXTERNAL MP3)
// ============================================================================
class ArcadeAudioEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playPop() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(780, ctx.currentTime + 0.08);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.09);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.09);
  }

  playCorrect() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);
      gain.gain.setValueAtTime(0.14, now + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.16);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.17);
    });
  }

  playWrong() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(140, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.2);
  }

  playVictory() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.09);
      gain.gain.setValueAtTime(0.15, now + idx * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.28);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + idx * 0.09);
      osc.stop(now + idx * 0.09 + 0.3);
    });
  }
}

const sfx = new ArcadeAudioEngine();

// ============================================================================
// GAME 1: MATH ROCKET BLASTER (Grade 1–10 Adaptive)
// ============================================================================
interface MathQuestion {
  prompt: string;
  answer: number;
  options: number[];
}

function generateMathQuestion(grade: number): MathQuestion {
  let a = 0;
  let b = 0;
  let prompt = '';
  let answer = 0;

  if (grade <= 2) {
    const isAdd = Math.random() > 0.35;
    if (isAdd) {
      a = Math.floor(Math.random() * 12) + 1;
      b = Math.floor(Math.random() * 10) + 1;
      answer = a + b;
      prompt = `${a} + ${b} = ?`;
    } else {
      a = Math.floor(Math.random() * 14) + 5;
      b = Math.floor(Math.random() * a) + 1;
      answer = a - b;
      prompt = `${a} − ${b} = ?`;
    }
  } else if (grade <= 5) {
    const op = Math.floor(Math.random() * 3);
    if (op === 0) {
      a = Math.floor(Math.random() * 45) + 12;
      b = Math.floor(Math.random() * 38) + 8;
      answer = a + b;
      prompt = `${a} + ${b} = ?`;
    } else if (op === 1) {
      a = Math.floor(Math.random() * 11) + 2;
      b = Math.floor(Math.random() * 10) + 2;
      answer = a * b;
      prompt = `${a} × ${b} = ?`;
    } else {
      b = Math.floor(Math.random() * 8) + 2;
      answer = Math.floor(Math.random() * 10) + 2;
      a = b * answer;
      prompt = `${a} ÷ ${b} = ?`;
    }
  } else {
    const op = Math.floor(Math.random() * 4);
    if (op === 0) {
      a = Math.floor(Math.random() * 14) + 4;
      answer = a * a;
      prompt = `${a}² = ?`;
    } else if (op === 1) {
      a = Math.floor(Math.random() * 18) + 6;
      b = Math.floor(Math.random() * 12) + 3;
      answer = a * b;
      prompt = `${a} × ${b} = ?`;
    } else if (op === 2) {
      const pct = [10, 20, 25, 50][Math.floor(Math.random() * 4)];
      const base = (Math.floor(Math.random() * 12) + 2) * 20;
      answer = Math.round((pct * base) / 100);
      prompt = `${pct}% of ${base} = ?`;
    } else {
      const x = Math.floor(Math.random() * 15) + 3;
      const k = Math.floor(Math.random() * 14) + 4;
      answer = x;
      prompt = `x + ${k} = ${x + k}  →  x = ?`;
    }
  }

  const opts = new Set<number>([answer]);
  while (opts.size < 4) {
    const delta = (Math.floor(Math.random() * 9) + 1) * (Math.random() > 0.5 ? 1 : -1);
    const candidate = Math.max(0, answer + delta);
    if (candidate !== answer) opts.add(candidate);
  }
  const shuffled = Array.from(opts).sort(() => Math.random() - 0.5);
  return { prompt, answer, options: shuffled };
}

// ============================================================================
// GAME 2: TYPING METEOR SPORT
// ============================================================================
const METEOR_WORD_POOLS: Record<'easy' | 'medium' | 'hard', string[]> = {
  easy: ['sun', 'cat', 'dog', 'pen', 'cup', 'red', 'sky', 'hat', 'bus', 'map', 'bat', 'run', 'top', 'ant', 'box', 'star', 'book', 'tree', 'ball', 'milk', 'moon', 'fish', 'hand', 'home'],
  medium: ['nepal', 'school', 'planet', 'cricket', 'soccer', 'typing', 'coding', 'forest', 'river', 'energy', 'rocket', 'guitar', 'pencil', 'garden', 'animal', 'friend', 'trophy', 'sprint', 'laptop', 'puzzle'],
  hard: ['himalaya', 'keyboard', 'algorithm', 'computer', 'volleyball', 'badminton', 'everest', 'champion', 'gravity', 'molecule', 'software', 'marathon', 'universe', 'practice', 'variable', 'function', 'triangle', 'momentum'],
};

interface MeteorItem {
  id: number;
  word: string;
  xPct: number;
  yPct: number;
  speed: number;
}

// ============================================================================
// GAME 3: MEMORY FLIP ARENA
// ============================================================================
interface MemoryCard {
  id: number;
  pairId: string;
  symbol: string;
  label: string;
  flipped: boolean;
  matched: boolean;
}

const MEMORY_THEMES: Record<
  'nepal' | 'sports' | 'tech' | 'science',
  { titleNe: string; titleEn: string; pairs: Array<{ id: string; symbol: string; label: string }> }
> = {
  nepal: {
    titleNe: 'नेपाल र प्रकृति',
    titleEn: 'Nepal & Nature',
    pairs: [
      { id: 'mt', symbol: '🏔️', label: 'Sagarmatha' },
      { id: 'fl', symbol: '🌺', label: 'Laliguras' },
      { id: 'tr', symbol: '🌲', label: 'Forest' },
      { id: 'sun', symbol: '☀️', label: 'Sun' },
      { id: 'rh', symbol: '🦏', label: 'Rhino' },
      { id: 'bd', symbol: '🦚', label: 'Danphe' },
      { id: 'rv', symbol: '🌊', label: 'River' },
      { id: 'bk', symbol: '📚', label: 'Book' },
    ],
  },
  sports: {
    titleNe: 'खेलकूद एरिना',
    titleEn: 'Sports Arena',
    pairs: [
      { id: 'fb', symbol: '⚽', label: 'Football' },
      { id: 'cr', symbol: '🏏', label: 'Cricket' },
      { id: 'vb', symbol: '🏐', label: 'Volleyball' },
      { id: 'bb', symbol: '🏀', label: 'Basketball' },
      { id: 'ch', symbol: '♟️', label: 'Chess' },
      { id: 'bm', symbol: '🏸', label: 'Badminton' },
      { id: 'tr', symbol: '🏆', label: 'Trophy' },
      { id: 'md', symbol: '🥇', label: 'Gold Medal' },
    ],
  },
  tech: {
    titleNe: 'कम्प्युटर र कोडिङ',
    titleEn: 'Computer & Coding',
    pairs: [
      { id: 'lp', symbol: '💻', label: 'Laptop' },
      { id: 'kb', symbol: '⌨️', label: 'Keyboard' },
      { id: 'ms', symbol: '🖱️', label: 'Mouse' },
      { id: 'rb', symbol: '🤖', label: 'Robot' },
      { id: 'rk', symbol: '🚀', label: 'Rocket' },
      { id: 'lb', symbol: '💡', label: 'Idea' },
      { id: 'cg', symbol: '⚙️', label: 'CPU' },
      { id: 'gl', symbol: '🌐', label: 'Internet' },
    ],
  },
  science: {
    titleNe: 'विज्ञान र अन्तरिक्ष',
    titleEn: 'Science & Space',
    pairs: [
      { id: 'at', symbol: '⚛️', label: 'Atom' },
      { id: 'mc', symbol: '🔬', label: 'Microscope' },
      { id: 'tl', symbol: '🔭', label: 'Telescope' },
      { id: 'dn', symbol: '🧬', label: 'DNA' },
      { id: 'pl', symbol: '🪐', label: 'Saturn' },
      { id: 'ea', symbol: '🌍', label: 'Earth' },
      { id: 'mg', symbol: '🧲', label: 'Magnet' },
      { id: 'fl', symbol: '🧪', label: 'Chemistry' },
    ],
  },
};

// ============================================================================
// GAME 4: WORD SCRAMBLE SPRINT
// ============================================================================
const WORD_SCRAMBLE_ITEMS: Array<{ word: string; hintNe: string; hintEn: string; minGrade: number }> = [
  { word: 'APPLE', hintNe: 'रातो वा हरियो मिठो फल', hintEn: 'A sweet red or green fruit', minGrade: 1 },
  { word: 'SCHOOL', hintNe: 'हामी पढ्न जाने ठाउँ', hintEn: 'The place where we study', minGrade: 1 },
  { word: 'WATER', hintNe: 'हामी पिउने जीवनदायी तरल', hintEn: 'Essential liquid we drink', minGrade: 1 },
  { word: 'NEPAL', hintNe: 'सगरमाथाको देश', hintEn: 'Land of Mount Everest', minGrade: 1 },
  { word: 'TIGER', hintNe: 'जंगलको छिटो दगुर्ने पाटे जनावर', hintEn: 'A fast striped wild cat', minGrade: 1 },
  { word: 'CRICKET', hintNe: 'ब्याट र बलले खेलिने लोकप्रिय खेल', hintEn: 'Popular bat-and-ball sport', minGrade: 2 },
  { word: 'PLANET', hintNe: 'सूर्यको परिक्रमा गर्ने खगोलीय पिण्ड', hintEn: 'A large body orbiting a star', minGrade: 3 },
  { word: 'KEYBOARD', hintNe: 'कम्प्युटरमा टाइप गर्ने यन्त्र', hintEn: 'Device used to type on a computer', minGrade: 3 },
  { word: 'FOOTBALL', hintNe: '११ खेलाडीले खुट्टाले खेल्ने खेल', hintEn: '11-a-side world famous sport', minGrade: 2 },
  { word: 'SCIENCE', hintNe: 'प्रयोग र अवलोकनबाट सिक्ने विषय', hintEn: 'Study of nature through experiments', minGrade: 3 },
  { word: 'VOLLEYBALL', hintNe: 'नेपालको राष्ट्रिय खेल', hintEn: 'National game of Nepal', minGrade: 4 },
  { word: 'GRAVITY', hintNe: 'पृथ्वीले सबै वस्तुलाई तल तान्ने बल', hintEn: 'Force that pulls objects toward Earth', minGrade: 5 },
  { word: 'PYTHON', hintNe: 'लोकप्रिय आधुनिक कोडिङ भाषा', hintEn: 'Popular modern programming language', minGrade: 5 },
  { word: 'HIMALAYA', hintNe: 'विश्वकै अग्लो हिमशृङ्खला', hintEn: 'Highest mountain range in the world', minGrade: 4 },
  { word: 'OXYGEN', hintNe: 'सास फेर्न आवश्यक ग्यास', hintEn: 'Gas we breathe to stay alive', minGrade: 5 },
];

// ============================================================================
// GAME 5: SPORTS & NEPAL GK CHAMPIONSHIP
// ============================================================================
interface QuizItem {
  qNe: string;
  qEn: string;
  optionsNe: string[];
  optionsEn: string[];
  correctIndex: number;
  category: string;
}

const SPORTS_NEPAL_QUIZ: QuizItem[] = [
  {
    qNe: 'नेपालको राष्ट्रिय खेल कुन हो?',
    qEn: 'Which is the national game of Nepal?',
    optionsNe: ['भलिबल (Volleyball)', 'फुटबल', 'क्रिकेट', 'टेनिस'],
    optionsEn: ['Volleyball', 'Football', 'Cricket', 'Tennis'],
    correctIndex: 0,
    category: 'Sports',
  },
  {
    qNe: 'क्रिकेटको एक टोलीमा कति जना खेलाडी हुन्छन्?',
    qEn: 'How many players are in one Cricket team?',
    optionsNe: ['९ जना', '१० जना', '११ जना', '१२ जना'],
    optionsEn: ['9 players', '10 players', '11 players', '12 players'],
    correctIndex: 2,
    category: 'Sports',
  },
  {
    qNe: 'विश्वको सबैभन्दा अग्लो हिमाल सगरमाथाको उचाइ कति मिटर छ?',
    qEn: 'What is the height of Mount Everest (Sagarmatha)?',
    optionsNe: ['८,८४८.८६ मिटर', '८,५८६ मिटर', '८,१६७ मिटर', '७,८०० मिटर'],
    optionsEn: ['8,848.86 meters', '8,586 meters', '8,167 meters', '7,800 meters'],
    correctIndex: 0,
    category: 'Nepal GK',
  },
  {
    qNe: 'बुद्धिचाल (Chess) को बोर्डमा जम्मा कति वटा कोठा हुन्छन्?',
    qEn: 'How many squares are there on a Chess board?',
    optionsNe: ['३२', '४८', '६४', '१००'],
    optionsEn: ['32', '48', '64', '100'],
    correctIndex: 2,
    category: 'Sports',
  },
  {
    qNe: 'ओलम्पिक झण्डामा कति वटा रङ्गीन घेरा (Rings) हुन्छन्?',
    qEn: 'How many interlocking rings are on the Olympic flag?',
    optionsNe: ['३ वटा', '४ वटा', '५ वटा', '६ वटा'],
    optionsEn: ['3 rings', '4 rings', '5 rings', '6 rings'],
    correctIndex: 2,
    category: 'Sports',
  },
  {
    qNe: 'कम्प्युटरको मस्तिष्क (Brain of Computer) कसलाई भनिन्छ?',
    qEn: 'Which component is called the Brain of a Computer?',
    optionsNe: ['Monitor', 'CPU', 'Keyboard', 'Printer'],
    optionsEn: ['Monitor', 'CPU', 'Keyboard', 'Printer'],
    correctIndex: 1,
    category: 'Tech',
  },
  {
    qNe: 'नेपालको राष्ट्रिय फूल कुन हो?',
    qEn: 'What is the national flower of Nepal?',
    optionsNe: ['गुलाफ', 'कमल', 'लालीगुराँस', 'सयपत्री'],
    optionsEn: ['Rose', 'Lotus', 'Rhododendron (Laliguras)', 'Marigold'],
    correctIndex: 2,
    category: 'Nepal GK',
  },
  {
    qNe: 'फुटबल खेलमा गोलकिपर बाहेक अरू खेलाडीले बल मुख्यतः केले खेल्छन्?',
    qEn: 'In Football, outfield players mainly play the ball with their:',
    optionsNe: ['हातले', 'खुट्टाले', 'ब्याटले', 'र्‍याकेटले'],
    optionsEn: ['Hands', 'Feet', 'Bat', 'Racket'],
    correctIndex: 1,
    category: 'Sports',
  },
  {
    qNe: 'ब्याडमिन्टन खेलमा प्रहार गरिने वस्तुलाई के भनिन्छ?',
    qEn: 'What object is hit across the net in Badminton?',
    optionsNe: ['शटलकक (Shuttlecock)', 'पुक', 'बास्केटबल', 'डार्ट'],
    optionsEn: ['Shuttlecock', 'Puck', 'Basketball', 'Dart'],
    correctIndex: 0,
    category: 'Sports',
  },
  {
    qNe: 'सूर्यको सबैभन्दा नजिकको ग्रह कुन हो?',
    qEn: 'Which planet is closest to the Sun?',
    optionsNe: ['पृथ्वी', 'मंगल', 'बुध (Mercury)', 'शनि'],
    optionsEn: ['Earth', 'Mars', 'Mercury', 'Saturn'],
    correctIndex: 2,
    category: 'Science',
  },
  {
    qNe: 'बास्केटबलको एउटा टोलीमा कोर्टभित्र एकपटकमा कति खेलाडी खेल्छन्?',
    qEn: 'How many players per team play on a Basketball court at once?',
    optionsNe: ['५ जना', '७ जना', '९ जना', '११ जना'],
    optionsEn: ['5 players', '7 players', '9 players', '11 players'],
    correctIndex: 0,
    category: 'Sports',
  },
  {
    qNe: 'पृथ्वीलाई हरियाली र अक्सिजन दिने मुख्य स्रोत के हो?',
    qEn: 'What is the main natural source of oxygen on Earth?',
    optionsNe: ['बोटबिरुवा र जङ्गल', 'ढुङ्गा', 'प्लास्टिक', 'फलाम'],
    optionsEn: ['Plants & Trees', 'Rocks', 'Plastic', 'Iron'],
    correctIndex: 0,
    category: 'Science',
  },
];

// ============================================================================
// MAIN COMPONENT: GAMES & SPORTS ARCADE
// ============================================================================
export const GamesArcadeView: React.FC = () => {
  const { activeClassroom, activeStudent, preferredLanguage, setActiveView } = useSchool();
  const isNe = preferredLanguage === 'ne';
  const isUr = preferredLanguage === 'ur';
  const tr = (ne: string, en: string, ur: string) => (isUr ? ur : isNe ? ne : en);

  const grade = activeClassroom?.gradeNumber || 1;
  const [gkLaunchMode, setGkLaunchMode] = useState<'gk' | 'text-games' | 'gk-facts'>(() => {
    try {
      const m = sessionStorage.getItem('mss_games_launch_mode');
      if (m === 'gk' || m === 'text-games' || m === 'gk-facts') return m;
    } catch {
      // ignore
    }
    return 'gk';
  });
  const [activeGame, setActiveGame] = useState<GameId>(() => {
    try {
      const m = sessionStorage.getItem('mss_games_launch_mode');
      if (m === 'gk' || m === 'text-games' || m === 'gk-facts') {
        sessionStorage.removeItem('mss_games_launch_mode');
        return 'unlimited-gk-text-games';
      }
    } catch {
      // ignore
    }
    return 'hub';
  });
  const [muted, setMuted] = useState(false);
  const [stats, setStats] = useState<ArcadeStats>(() => loadArcadeStats(activeStudent?.id));
  const [levelStars, setLevelStars] = useState<Record<number, number>>(() =>
    loadMathLevelStars(activeStudent?.id)
  );
  const [practiceProgress, setPracticeProgress] = useState<MathPracticeProgress>(() =>
    loadMathPracticeProgress(activeStudent?.id)
  );
  const [nepaliAutoSpeak, setNepaliAutoSpeak] = useState<boolean>(true);

  useEffect(() => {
    setStats(loadArcadeStats(activeStudent?.id));
    setLevelStars(loadMathLevelStars(activeStudent?.id));
    setPracticeProgress(loadMathPracticeProgress(activeStudent?.id));
  }, [activeStudent?.id]);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const speakNepali = useCallback(
    (textNe: string, activeId?: string, force = false, rate = 1.0) => {
      if (!textNe.trim()) return;
      if (muted && !force) return;
      void speakTextHybrid({
        text: textNe,
        language: 'ne',
        rate,
        activeId,
      });
    },
    [muted]
  );

  const toggleMute = () => {
    setMuted((prev) => {
      const next = !prev;
      sfx.muted = next;
      if (next) stopSpeaking();
      return next;
    });
  };

  const recordGameFinish = useCallback(
    (gameId: Exclude<GameId, 'hub'>, score: number, earnedStars: number) => {
      setStats((prev) => {
        const next: ArcadeStats = {
          totalStars: prev.totalStars + earnedStars,
          gamesPlayed: prev.gamesPlayed + 1,
          bestScores: {
            ...prev.bestScores,
            [gameId]: Math.max(prev.bestScores[gameId] || 0, score),
          },
        };
        saveArcadeStats(activeStudent?.id, next);
        return next;
      });
    },
    [activeStudent?.id]
  );

  // ---------------- GAME 1: MATH ROCKET STATE ----------------
  const [mathPhase, setMathPhase] = useState<GamePhase>('TITLE_MENU');
  const [mathQ, setMathQ] = useState<MathQuestion>(() => generateMathQuestion(grade));
  const [mathScore, setMathScore] = useState(0);
  const [mathStreak, setMathStreak] = useState(0);
  const [mathTime, setMathTime] = useState(45);
  const [mathFeedback, setMathFeedback] = useState<'ok' | 'bad' | null>(null);

  const startMathRocket = () => {
    sfx.playPop();
    setMathScore(0);
    setMathStreak(0);
    setMathTime(45);
    setMathFeedback(null);
    setMathQ(generateMathQuestion(grade));
    setMathPhase('PLAYING');
  };

  useEffect(() => {
    if (activeGame !== 'math-rocket' || mathPhase !== 'PLAYING') return;
    if (mathTime <= 0) {
      setMathPhase('GAME_OVER');
      const stars = mathScore >= 120 ? 3 : mathScore >= 60 ? 2 : mathScore > 0 ? 1 : 0;
      if (stars > 0) sfx.playVictory();
      recordGameFinish('math-rocket', mathScore, stars);
      return;
    }
    const id = window.setTimeout(() => setMathTime((t) => t - 1), 1000);
    return () => window.clearTimeout(id);
  }, [activeGame, mathPhase, mathTime, mathScore, recordGameFinish]);

  const answerMath = (val: number) => {
    if (mathPhase !== 'PLAYING') return;
    if (val === mathQ.answer) {
      sfx.playCorrect();
      const nextStreak = mathStreak + 1;
      const pts = 10 + Math.min(nextStreak, 5) * 2;
      setMathScore((s) => s + pts);
      setMathStreak(nextStreak);
      setMathFeedback('ok');
      setMathQ(generateMathQuestion(grade));
    } else {
      sfx.playWrong();
      setMathStreak(0);
      setMathFeedback('bad');
      setMathQ(generateMathQuestion(grade));
    }
    window.setTimeout(() => setMathFeedback(null), 260);
  };

  // ---------------- GAME 1A: 1,200+ RANDOMIZED ARITHMETIC & WORD PROBLEM STUDIO ----------------
  const [pracCategory, setPracCategory] = useState<MathChallengeCategory>('all');
  const [pracGrade, setPracGrade] = useState<number>(grade);
  const [pracCurrent, setPracCurrent] = useState<MathPracticeChallenge>(() =>
    generateRandomMathChallenge(grade, 'all')
  );
  const [pracChosen, setPracChosen] = useState<number | null>(null);
  const [pracSessionScore, setPracSessionScore] = useState(0);
  const [pracStreak, setPracStreak] = useState(0);
  const [pracShowHint, setPracShowHint] = useState(false);

  const loadNextPracticeChallenge = useCallback(
    (nextCategory = pracCategory, nextGrade = pracGrade, autoPlayVoice = true) => {
      const nextQ = generateRandomMathChallenge(nextGrade, nextCategory);
      setPracCurrent(nextQ);
      setPracChosen(null);
      setPracShowHint(false);
      if (autoPlayVoice && nepaliAutoSpeak) {
        speakNepali(nextQ.speakTextNe, `prac_${nextQ.id}`);
      }
    },
    [pracCategory, pracGrade, nepaliAutoSpeak, speakNepali]
  );

  const answerPracticeChallenge = (optVal: number) => {
    if (pracChosen !== null) return;
    setPracChosen(optVal);
    const isRight = optVal === pracCurrent.answer;
    const nextStreak = isRight ? pracStreak + 1 : 0;
    setPracStreak(nextStreak);

    if (isRight) {
      sfx.playCorrect();
      const pts = pracShowHint ? 12 : 20 + Math.min(nextStreak, 5) * 2;
      setPracSessionScore((s) => s + pts);
      if (nepaliAutoSpeak) {
        speakNepali(
          `सही उत्तर! ${numberToNepaliWords(pracCurrent.answer)} हुन्छ।`,
          `prac_ans_${pracCurrent.id}`
        );
      }
      if ((practiceProgress.solvedCount + 1) % 5 === 0) {
        recordGameFinish('math-1000-practice', pracSessionScore + pts, 1);
      }
    } else {
      sfx.playWrong();
      if (nepaliAutoSpeak) {
        speakNepali(
          `सही उत्तर ${numberToNepaliWords(pracCurrent.answer)} हो।`,
          `prac_ans_${pracCurrent.id}`
        );
      }
    }

    setPracticeProgress((prev) => {
      const next: MathPracticeProgress = {
        solvedCount: prev.solvedCount + (isRight ? 1 : 0),
        attemptedCount: prev.attemptedCount + 1,
        bestStreak: Math.max(prev.bestStreak, nextStreak),
      };
      saveMathPracticeProgress(activeStudent?.id, next);
      return next;
    });
  };

  // ---------------- GAME 1B: 150-LEVEL MATH WORLD QUEST (1,200 CHALLENGES) ----------------
  const [selectedWorldNum, setSelectedWorldNum] = useState<number>(1);
  const [lvPhase, setLvPhase] = useState<GamePhase>('TITLE_MENU');
  const [lvNumber, setLvNumber] = useState<number>(1);
  const [lvQIdx, setLvQIdx] = useState<number>(0);
  const [lvQuestion, setLvQuestion] = useState<MathArenaQuestion>(() =>
    generateQuestionForLevel(1, 0)
  );
  const [lvScore, setLvScore] = useState<number>(0);
  const [lvCorrectCount, setLvCorrectCount] = useState<number>(0);
  const [lvChosen, setLvChosen] = useState<number | null>(null);
  const [lvShowHint, setLvShowHint] = useState<boolean>(false);
  const LV_TOTAL_QS = 8;

  const startMathLevel = (levelNum: number) => {
    const clamped = Math.max(1, Math.min(TOTAL_MATH_LEVELS, levelNum));
    sfx.playPop();
    const q0 = generateQuestionForLevel(clamped, 0);
    setLvNumber(clamped);
    setSelectedWorldNum(getWorldForLevel(clamped).worldNumber);
    setLvQIdx(0);
    setLvScore(0);
    setLvCorrectCount(0);
    setLvChosen(null);
    setLvShowHint(false);
    setLvQuestion(q0);
    setLvPhase('PLAYING');
    if (nepaliAutoSpeak) {
      speakNepali(q0.speakTextNe, `lv_${clamped}_0`);
    }
  };

  const answerMathLevel = (optVal: number) => {
    if (lvPhase !== 'PLAYING' || lvChosen !== null) return;
    setLvChosen(optVal);
    const isRight = optVal === lvQuestion.answer;
    const nextCorrect = isRight ? lvCorrectCount + 1 : lvCorrectCount;
    const nextScore = isRight ? lvScore + (lvShowHint ? 12 : 20) : lvScore;
    if (isRight) {
      sfx.playCorrect();
      setLvCorrectCount(nextCorrect);
      setLvScore(nextScore);
    } else {
      sfx.playWrong();
    }

    window.setTimeout(() => {
      if (lvQIdx + 1 >= LV_TOTAL_QS) {
        const earnedStars = nextCorrect >= 7 ? 3 : nextCorrect >= 5 ? 2 : nextCorrect >= 3 ? 1 : 0;
        if (earnedStars > 0) sfx.playVictory();
        setLvPhase('GAME_OVER');
        if (earnedStars > 0) {
          setLevelStars((prev) => {
            const updated = { ...prev, [lvNumber]: Math.max(prev[lvNumber] || 0, earnedStars) };
            saveMathLevelStars(activeStudent?.id, updated);
            return updated;
          });
        }
        recordGameFinish('math-levels', nextScore, earnedStars);
      } else {
        const nextIdx = lvQIdx + 1;
        const nextQ = generateQuestionForLevel(lvNumber, nextIdx);
        setLvQIdx(nextIdx);
        setLvQuestion(nextQ);
        setLvChosen(null);
        setLvShowHint(false);
        if (nepaliAutoSpeak) {
          speakNepali(nextQ.speakTextNe, `lv_${lvNumber}_${nextIdx}`);
        }
      }
    }, 620);
  };

  // ---------------- GAME 1C: TRUE / FALSE LIGHTNING MATH ----------------
  const [tfPhase, setTfPhase] = useState<GamePhase>('TITLE_MENU');
  const [tfRound, setTfRound] = useState<TrueFalseMathRound>(() => generateTrueFalseMath(grade));
  const [tfScore, setTfScore] = useState(0);
  const [tfStreak, setTfStreak] = useState(0);
  const [tfTime, setTfTime] = useState(45);
  const [tfFlash, setTfFlash] = useState<'ok' | 'bad' | null>(null);

  const startTrueFalseMath = () => {
    sfx.playPop();
    setTfScore(0);
    setTfStreak(0);
    setTfTime(45);
    setTfFlash(null);
    setTfRound(generateTrueFalseMath(grade));
    setTfPhase('PLAYING');
  };

  useEffect(() => {
    if (activeGame !== 'math-true-false' || tfPhase !== 'PLAYING') return;
    if (tfTime <= 0) {
      setTfPhase('GAME_OVER');
      const stars = tfScore >= 140 ? 3 : tfScore >= 70 ? 2 : tfScore > 0 ? 1 : 0;
      if (stars > 0) sfx.playVictory();
      recordGameFinish('math-true-false', tfScore, stars);
      return;
    }
    const id = window.setTimeout(() => setTfTime((t) => t - 1), 1000);
    return () => window.clearTimeout(id);
  }, [activeGame, tfPhase, tfTime, tfScore, recordGameFinish]);

  const answerTrueFalse = (choice: boolean) => {
    if (tfPhase !== 'PLAYING') return;
    if (choice === tfRound.isTrue) {
      sfx.playCorrect();
      const ns = tfStreak + 1;
      setTfStreak(ns);
      setTfScore((s) => s + 10 + Math.min(ns, 5) * 2);
      setTfFlash('ok');
    } else {
      sfx.playWrong();
      setTfStreak(0);
      setTfFlash('bad');
    }
    setTfRound(generateTrueFalseMath(grade));
    window.setTimeout(() => setTfFlash(null), 260);
  };

  // ---------------- GAME 1D: COMPARE DUEL (< = >) ----------------
  const [cmpPhase, setCmpPhase] = useState<GamePhase>('TITLE_MENU');
  const [cmpRound, setCmpRound] = useState<CompareMathRound>(() => generateCompareMath(grade));
  const [cmpScore, setCmpScore] = useState(0);
  const [cmpStreak, setCmpStreak] = useState(0);
  const [cmpTime, setCmpTime] = useState(45);
  const [cmpFlash, setCmpFlash] = useState<'ok' | 'bad' | null>(null);

  const startCompareDuel = () => {
    sfx.playPop();
    setCmpScore(0);
    setCmpStreak(0);
    setCmpTime(45);
    setCmpFlash(null);
    setCmpRound(generateCompareMath(grade));
    setCmpPhase('PLAYING');
  };

  useEffect(() => {
    if (activeGame !== 'math-compare' || cmpPhase !== 'PLAYING') return;
    if (cmpTime <= 0) {
      setCmpPhase('GAME_OVER');
      const stars = cmpScore >= 140 ? 3 : cmpScore >= 70 ? 2 : cmpScore > 0 ? 1 : 0;
      if (stars > 0) sfx.playVictory();
      recordGameFinish('math-compare', cmpScore, stars);
      return;
    }
    const id = window.setTimeout(() => setCmpTime((t) => t - 1), 1000);
    return () => window.clearTimeout(id);
  }, [activeGame, cmpPhase, cmpTime, cmpScore, recordGameFinish]);

  const answerCompare = (sym: '<' | '=' | '>') => {
    if (cmpPhase !== 'PLAYING') return;
    if (sym === cmpRound.correctSymbol) {
      sfx.playCorrect();
      const ns = cmpStreak + 1;
      setCmpStreak(ns);
      setCmpScore((s) => s + 12 + Math.min(ns, 5) * 2);
      setCmpFlash('ok');
    } else {
      sfx.playWrong();
      setCmpStreak(0);
      setCmpFlash('bad');
    }
    setCmpRound(generateCompareMath(grade));
    window.setTimeout(() => setCmpFlash(null), 260);
  };

  // ---------------- GAME 1E: BUBBLE TARGET SUM / MULTIPLY ----------------
  const [bubPhase, setBubPhase] = useState<GamePhase>('TITLE_MENU');
  const [bubRound, setBubRound] = useState<BubbleSumRound>(() => generateBubbleSumRound(grade));
  const [bubPicked, setBubPicked] = useState<number[]>([]);
  const [bubScore, setBubScore] = useState(0);
  const [bubSolved, setBubSolved] = useState(0);
  const [bubTime, setBubTime] = useState(60);
  const [bubFlash, setBubFlash] = useState<'ok' | 'bad' | null>(null);

  const startBubbleGrid = () => {
    sfx.playPop();
    setBubScore(0);
    setBubSolved(0);
    setBubTime(60);
    setBubPicked([]);
    setBubFlash(null);
    setBubRound(generateBubbleSumRound(grade));
    setBubPhase('PLAYING');
  };

  useEffect(() => {
    if (activeGame !== 'math-bubble' || bubPhase !== 'PLAYING') return;
    if (bubTime <= 0) {
      setBubPhase('GAME_OVER');
      const stars = bubScore >= 120 ? 3 : bubScore >= 60 ? 2 : bubScore > 0 ? 1 : 0;
      if (stars > 0) sfx.playVictory();
      recordGameFinish('math-bubble', bubScore, stars);
      return;
    }
    const id = window.setTimeout(() => setBubTime((t) => t - 1), 1000);
    return () => window.clearTimeout(id);
  }, [activeGame, bubPhase, bubTime, bubScore, recordGameFinish]);

  const pickBubbleTile = (tileIdx: number) => {
    if (bubPhase !== 'PLAYING') return;
    if (bubPicked.includes(tileIdx)) {
      setBubPicked((prev) => prev.filter((i) => i !== tileIdx));
      return;
    }
    sfx.playPop();
    const next = [...bubPicked, tileIdx];
    if (next.length < 2) {
      setBubPicked(next);
      return;
    }
    const v1 = bubRound.tiles[next[0]];
    const v2 = bubRound.tiles[next[1]];
    const val = bubRound.op === '×' ? v1 * v2 : v1 + v2;
    if (val === bubRound.target) {
      sfx.playCorrect();
      setBubScore((s) => s + 20);
      setBubSolved((n) => n + 1);
      setBubFlash('ok');
      setBubPicked([]);
      window.setTimeout(() => {
        setBubFlash(null);
        setBubRound(generateBubbleSumRound(grade));
      }, 280);
    } else {
      sfx.playWrong();
      setBubFlash('bad');
      setBubPicked(next);
      window.setTimeout(() => {
        setBubFlash(null);
        setBubPicked([]);
      }, 360);
    }
  };

  // ---------------- GAME 2: TYPING METEOR SPORT STATE ----------------
  const [meteorPhase, setMeteorPhase] = useState<GamePhase>('TITLE_MENU');
  const [meteors, setMeteors] = useState<MeteorItem[]>([]);
  const [meteorInput, setMeteorInput] = useState('');
  const [meteorScore, setMeteorScore] = useState(0);
  const [meteorLives, setMeteorLives] = useState(3);
  const [meteorZapped, setMeteorZapped] = useState(0);
  const [meteorStartMs, setMeteorStartMs] = useState<number>(0);
  const meteorNextId = useRef(1);
  const meteorInputRef = useRef<HTMLInputElement | null>(null);

  const meteorPool = useMemo(
    () => (grade <= 2 ? METEOR_WORD_POOLS.easy : grade <= 6 ? METEOR_WORD_POOLS.medium : METEOR_WORD_POOLS.hard),
    [grade]
  );

  const spawnMeteor = useCallback((): MeteorItem => {
    const word = meteorPool[Math.floor(Math.random() * meteorPool.length)];
    return {
      id: meteorNextId.current++,
      word,
      xPct: 12 + Math.floor(Math.random() * 72),
      yPct: 4,
      speed: 0.45 + Math.random() * 0.35 + Math.min(grade, 8) * 0.03,
    };
  }, [meteorPool, grade]);

  const startMeteorGame = () => {
    sfx.playPop();
    meteorNextId.current = 1;
    setMeteorScore(0);
    setMeteorLives(3);
    setMeteorZapped(0);
    setMeteorInput('');
    setMeteorStartMs(Date.now());
    setMeteors([spawnMeteor()]);
    setMeteorPhase('PLAYING');
    window.setTimeout(() => meteorInputRef.current?.focus(), 60);
  };

  useEffect(() => {
    if (activeGame !== 'typing-meteor' || meteorPhase !== 'PLAYING') return;
    const tick = window.setInterval(() => {
      setMeteors((prev) => {
        let lost = 0;
        const moved = prev
          .map((m) => ({ ...m, yPct: m.yPct + m.speed }))
          .filter((m) => {
            if (m.yPct >= 88) {
              lost += 1;
              return false;
            }
            return true;
          });
        if (lost > 0) {
          sfx.playWrong();
          setMeteorLives((l) => {
            const nextL = Math.max(0, l - lost);
            if (nextL <= 0) {
              setMeteorPhase('GAME_OVER');
            }
            return nextL;
          });
        }
        return moved;
      });
    }, 90);

    const spawner = window.setInterval(() => {
      setMeteors((prev) => (prev.length < 4 ? [...prev, spawnMeteor()] : prev));
    }, 2400);

    return () => {
      window.clearInterval(tick);
      window.clearInterval(spawner);
    };
  }, [activeGame, meteorPhase, spawnMeteor]);

  useEffect(() => {
    if (activeGame === 'typing-meteor' && meteorPhase === 'GAME_OVER' && meteorStartMs > 0) {
      const stars = meteorScore >= 180 ? 3 : meteorScore >= 90 ? 2 : meteorScore > 0 ? 1 : 0;
      if (stars > 0) sfx.playVictory();
      recordGameFinish('typing-meteor', meteorScore, stars);
    }
  }, [activeGame, meteorPhase, meteorScore, meteorStartMs, recordGameFinish]);

  const handleMeteorType = (val: string) => {
    const clean = val.toLowerCase().trimStart();
    setMeteorInput(clean);
    const hit = meteors.find((m) => m.word.toLowerCase() === clean.trim());
    if (hit) {
      sfx.playCorrect();
      setMeteors((prev) => {
        const remaining = prev.filter((m) => m.id !== hit.id);
        return remaining.length === 0 ? [spawnMeteor()] : remaining;
      });
      setMeteorScore((s) => s + hit.word.length * 5);
      setMeteorZapped((z) => z + 1);
      setMeteorInput('');
    }
  };

  // ---------------- GAME 3: MEMORY FLIP ARENA STATE ----------------
  const [memTheme, setMemTheme] = useState<'nepal' | 'sports' | 'tech' | 'science'>('sports');
  const [memPhase, setMemPhase] = useState<GamePhase>('TITLE_MENU');
  const [memCards, setMemCards] = useState<MemoryCard[]>([]);
  const [memSelected, setMemSelected] = useState<number[]>([]);
  const [memMoves, setMemMoves] = useState(0);
  const [memSec, setMemSec] = useState(0);
  const memBusyRef = useRef(false);

  const startMemoryGame = (themeKey: 'nepal' | 'sports' | 'tech' | 'science' = memTheme) => {
    sfx.playPop();
    setMemTheme(themeKey);
    const pairCount = grade <= 3 ? 6 : 8;
    const picked = MEMORY_THEMES[themeKey].pairs.slice(0, pairCount);
    const deck: MemoryCard[] = [...picked, ...picked]
      .sort(() => Math.random() - 0.5)
      .map((item, idx) => ({
        id: idx,
        pairId: item.id,
        symbol: item.symbol,
        label: item.label,
        flipped: false,
        matched: false,
      }));
    setMemCards(deck);
    setMemSelected([]);
    setMemMoves(0);
    setMemSec(0);
    memBusyRef.current = false;
    setMemPhase('PLAYING');
  };

  useEffect(() => {
    if (activeGame !== 'memory-flip' || memPhase !== 'PLAYING') return;
    const id = window.setInterval(() => setMemSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [activeGame, memPhase]);

  const flipMemoryCard = (idx: number) => {
    if (memPhase !== 'PLAYING' || memBusyRef.current) return;
    const target = memCards[idx];
    if (!target || target.flipped || target.matched) return;

    sfx.playPop();
    const nextCards = memCards.map((c, i) => (i === idx ? { ...c, flipped: true } : c));
    const nextSel = [...memSelected, idx];
    setMemCards(nextCards);
    setMemSelected(nextSel);

    if (nextSel.length === 2) {
      memBusyRef.current = true;
      setMemMoves((m) => m + 1);
      const [firstIdx, secondIdx] = nextSel;
      const first = nextCards[firstIdx];
      const second = nextCards[secondIdx];

      if (first.pairId === second.pairId) {
        sfx.playCorrect();
        const matchedDeck = nextCards.map((c, i) =>
          i === firstIdx || i === secondIdx ? { ...c, matched: true } : c
        );
        setMemCards(matchedDeck);
        setMemSelected([]);
        memBusyRef.current = false;

        if (matchedDeck.every((c) => c.matched)) {
          const finalScore = Math.max(50, 300 - (memMoves + 1) * 8 - memSec * 2);
          const stars = memMoves + 1 <= matchedDeck.length / 2 + 4 ? 3 : 2;
          sfx.playVictory();
          setMemPhase('GAME_OVER');
          recordGameFinish('memory-flip', finalScore, stars);
        }
      } else {
        window.setTimeout(() => {
          setMemCards((curr) =>
            curr.map((c, i) =>
              i === firstIdx || i === secondIdx ? { ...c, flipped: false } : c
            )
          );
          setMemSelected([]);
          memBusyRef.current = false;
        }, 620);
      }
    }
  };

  // ---------------- GAME 4: WORD SCRAMBLE SPRINT STATE ----------------
  const [wordPhase, setWordPhase] = useState<GamePhase>('TITLE_MENU');
  const [wordList, setWordList] = useState<typeof WORD_SCRAMBLE_ITEMS>([]);
  const [wordIdx, setWordIdx] = useState(0);
  const [wordPoolTiles, setWordPoolTiles] = useState<Array<{ id: number; ch: string; used: boolean }>>([]);
  const [wordBuilt, setWordBuilt] = useState<Array<{ id: number; ch: string }>>([]);
  const [wordScore, setWordScore] = useState(0);
  const [wordShowHint, setWordShowHint] = useState(false);

  const loadScrambleItem = (item: (typeof WORD_SCRAMBLE_ITEMS)[number]) => {
    let chars = item.word.split('');
    for (let tries = 0; tries < 6; tries++) {
      chars = [...item.word.split('')].sort(() => Math.random() - 0.5);
      if (chars.join('') !== item.word) break;
    }
    setWordPoolTiles(chars.map((ch, i) => ({ id: i, ch, used: false })));
    setWordBuilt([]);
    setWordShowHint(false);
  };

  const startWordSprint = () => {
    sfx.playPop();
    const eligible = WORD_SCRAMBLE_ITEMS.filter((w) => w.minGrade <= Math.max(grade, 3));
    const picked = [...eligible].sort(() => Math.random() - 0.5).slice(0, 6);
    setWordList(picked);
    setWordIdx(0);
    setWordScore(0);
    loadScrambleItem(picked[0]);
    setWordPhase('PLAYING');
  };

  const pickScrambleTile = (tileId: number) => {
    if (wordPhase !== 'PLAYING') return;
    const tile = wordPoolTiles.find((t) => t.id === tileId);
    if (!tile || tile.used) return;
    sfx.playPop();
    const nextBuilt = [...wordBuilt, { id: tile.id, ch: tile.ch }];
    const nextPool = wordPoolTiles.map((t) => (t.id === tileId ? { ...t, used: true } : t));
    setWordPoolTiles(nextPool);
    setWordBuilt(nextBuilt);

    const currentItem = wordList[wordIdx];
    if (currentItem && nextBuilt.length === currentItem.word.length) {
      const candidate = nextBuilt.map((b) => b.ch).join('');
      if (candidate === currentItem.word) {
        sfx.playCorrect();
        const earned = wordShowHint ? 20 : 30;
        const nextTotal = wordScore + earned;
        setWordScore(nextTotal);
        if (wordIdx + 1 >= wordList.length) {
          sfx.playVictory();
          setWordPhase('GAME_OVER');
          const stars = nextTotal >= 150 ? 3 : nextTotal >= 90 ? 2 : 1;
          recordGameFinish('word-sprint', nextTotal, stars);
        } else {
          const nextIdx = wordIdx + 1;
          setWordIdx(nextIdx);
          window.setTimeout(() => loadScrambleItem(wordList[nextIdx]), 320);
        }
      } else {
        sfx.playWrong();
        window.setTimeout(() => {
          setWordPoolTiles((curr) => curr.map((t) => ({ ...t, used: false })));
          setWordBuilt([]);
        }, 380);
      }
    }
  };

  const removeLastScrambleTile = () => {
    if (wordBuilt.length === 0) return;
    const last = wordBuilt[wordBuilt.length - 1];
    setWordBuilt((prev) => prev.slice(0, -1));
    setWordPoolTiles((prev) => prev.map((t) => (t.id === last.id ? { ...t, used: false } : t)));
  };

  // ---------------- GAME 5: SPORTS & NEPAL GK QUIZ STATE ----------------
  const [quizPhase, setQuizPhase] = useState<GamePhase>('TITLE_MENU');
  const [quizQuestions, setQuizQuestions] = useState<QuizItem[]>([]);
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [quizLives, setQuizLives] = useState(3);
  const [quizChosen, setQuizChosen] = useState<number | null>(null);
  const [quizSecLeft, setQuizSecLeft] = useState(15);

  const startSportsQuiz = () => {
    sfx.playPop();
    const shuffled = [...SPORTS_NEPAL_QUIZ].sort(() => Math.random() - 0.5).slice(0, 8);
    setQuizQuestions(shuffled);
    setQuizIdx(0);
    setQuizScore(0);
    setQuizLives(3);
    setQuizChosen(null);
    setQuizSecLeft(15);
    setQuizPhase('PLAYING');
  };

  const advanceQuiz = useCallback(
    (nextLives: number, nextScore: number) => {
      if (nextLives <= 0 || quizIdx + 1 >= quizQuestions.length) {
        setQuizPhase('GAME_OVER');
        const stars = nextScore >= 160 ? 3 : nextScore >= 80 ? 2 : nextScore > 0 ? 1 : 0;
        if (stars > 0) sfx.playVictory();
        recordGameFinish('sports-quiz', nextScore, stars);
      } else {
        setQuizIdx((i) => i + 1);
        setQuizChosen(null);
        setQuizSecLeft(15);
      }
    },
    [quizIdx, quizQuestions.length, recordGameFinish]
  );

  useEffect(() => {
    if (activeGame !== 'sports-quiz' || quizPhase !== 'PLAYING' || quizChosen !== null) return;
    if (quizSecLeft <= 0) {
      sfx.playWrong();
      const nextLives = Math.max(0, quizLives - 1);
      setQuizLives(nextLives);
      advanceQuiz(nextLives, quizScore);
      return;
    }
    const id = window.setTimeout(() => setQuizSecLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
  }, [activeGame, quizPhase, quizChosen, quizSecLeft, quizLives, quizScore, advanceQuiz]);

  const answerSportsQuiz = (optIdx: number) => {
    if (quizChosen !== null || quizPhase !== 'PLAYING') return;
    const current = quizQuestions[quizIdx];
    if (!current) return;
    setQuizChosen(optIdx);
    const isRight = optIdx === current.correctIndex;
    let nextScore = quizScore;
    let nextLives = quizLives;
    if (isRight) {
      sfx.playCorrect();
      nextScore = quizScore + 20 + quizSecLeft;
      setQuizScore(nextScore);
    } else {
      sfx.playWrong();
      nextLives = Math.max(0, quizLives - 1);
      setQuizLives(nextLives);
    }
    window.setTimeout(() => advanceQuiz(nextLives, nextScore), 750);
  };

  const completedLevelCount = useMemo(
    () => Object.values(levelStars).filter((s) => s > 0).length,
    [levelStars]
  );

  const mathGameCards: Array<{
    id: Exclude<GameId, 'hub'>;
    titleNe: string;
    titleEn: string;
    titleUr: string;
    descNe: string;
    descEn: string;
    descUr: string;
    tag: string;
    icon: React.ComponentType<{ className?: string }>;
    accentBg: string;
    accentText: string;
  }> = [
    {
      id: 'arabic-counting-1000',
      titleNe: 'अरबी गन्ती सिकाइ (१–१००० · AR·NE·EN·UR)',
      titleEn: 'Arabic Counting 1–1000 (AR · NE · EN · UR)',
      titleUr: 'عربی گنتی (۱–۱۰۰۰ · AR·NE·EN·UR)',
      descNe: '१ देखि १००० सम्म प्रत्येक सङ्ख्या: अरबी शब्द (RTL), नेपाली उच्चारण, नेपाली, अङ्ग्रेजी र उर्दू अर्थ, आवाज, सर्च र क्विज!',
      descEn: 'Complete 1–1000 Arabic counting with Devanagari pronunciation, Nepali, English & Urdu meanings, audio, lessons & quiz.',
      descUr: '۱ تا ۱۰۰۰ مکمل عربی گنتی مع نیپالی تلفظ، نیپالی، انگلش اور اردو ترجمہ، آواز، تلاش اور کوئز!',
      tag: '1–1000 · Audio + Quiz',
      icon: Languages,
      accentBg: 'bg-amber-100 dark:bg-amber-950/55',
      accentText: 'text-amber-800 dark:text-amber-300',
    },
    {
      id: 'math-1000-practice',
      titleNe: '१,२००+ गणित र शब्द समस्या (नेपाली आवाज)',
      titleEn: '1,200+ Random Math & Word Problems',
      titleUr: '۱,۲۰۰+ ریاضی اور کہانی کے سوالات (نیپالی آواز)',
      descNe: 'असीमित अंकगणित र दैनिक शब्द समस्या — प्रत्येक प्रश्नको तुरुन्त नेपाली आवाज र हिन्ट सहित!',
      descEn: 'Over 1,200 randomized arithmetic & real-life word problems with instant Nepali audio pronunciation.',
      descUr: '۱,۲۰۰ سے زیادہ حسابی اور روزمرہ الفاظ کے مسائل نیپالی آواز کے ساتھ۔',
      tag: `${practiceProgress.solvedCount}/${TOTAL_MATH_PRACTICE_CHALLENGES}+ Solved`,
      icon: Volume2,
      accentBg: 'bg-teal-100 dark:bg-teal-950/55',
      accentText: 'text-teal-800 dark:text-teal-300',
    },
    {
      id: 'math-levels',
      titleNe: '१५० लेभल गणित संसार (१२ वर्ल्ड)',
      titleEn: '150-Level Math World Quest',
      titleUr: '۱۵۰ لیول میتھ ورلڈ کوئسٹ',
      descNe: '१२ वर्ल्डका १,२०० लेभल प्रश्नहरू: जोड, घटाउ, गुणन, BODMAS, प्रतिशत, ज्यामिति र शब्द समस्या!',
      descEn: '150 progressive levels (1,200 challenges) across 12 Worlds including Word Problems & Nepali audio.',
      descUr: '۱۲ ورلڈز کے ۱۵۰ لیولز اور ۱,۲۰۰ سوالات نیپالی آواز کے ساتھ!',
      tag: `${completedLevelCount}/${TOTAL_MATH_LEVELS} Cleared`,
      icon: Compass,
      accentBg: 'bg-emerald-100 dark:bg-emerald-950/50',
      accentText: 'text-emerald-800 dark:text-emerald-300',
    },
    {
      id: 'math-rocket',
      titleNe: 'गणित रकेट दौड',
      titleEn: 'Math Rocket Blaster',
      titleUr: 'ریاضی راکٹ گیم',
      descNe: `कक्षा ${toNepaliDigits(grade)} अनुसार ४५ सेकेन्डको छिटो हिसाब र रकेट उडान`,
      descEn: `45-second Grade ${grade} speed math sprint with rocket altitude & streaks`,
      descUr: `کلاس ${grade} کے لیے ۴۵ سیکنڈ ریاضی راکٹ چیلنج`,
      tag: '45s Speed',
      icon: Rocket,
      accentBg: 'bg-[#C7EAE3] dark:bg-[#2F4F4A]',
      accentText: 'text-[#005F56] dark:text-[#7DD6C9]',
    },
    {
      id: 'math-true-false',
      titleNe: 'सही / गलत गणित दौड',
      titleEn: 'True / False Lightning Math',
      titleUr: 'صحیح / غلط تیز ریاضی',
      descNe: 'समीकरण सही हो कि गलत? ४५ सेकेन्डमा छिटो पत्ता लगाउनुहोस्!',
      descEn: 'Is the equation TRUE or FALSE? React fast in 45 seconds to build huge streaks.',
      descUr: 'کیا یہ حساب صحیح ہے یا غلط؟ ۴۵ سیکنڈ میں فوری جواب دیں۔',
      tag: 'Rapid Reaction',
      icon: Zap,
      accentBg: 'bg-violet-100 dark:bg-violet-950/45',
      accentText: 'text-violet-800 dark:text-violet-300',
    },
    {
      id: 'math-compare',
      titleNe: 'तुलना द्वन्द्व (< = >)',
      titleEn: 'Compare Duel (< = >)',
      titleUr: 'موازنہ مقابلہ (< = >)',
      descNe: 'दुई पक्षको मान तुलना गरी सानो (<), बराबर (=) वा ठूलो (>) चिन्ह छान्नुहोस्',
      descEn: 'Compare left & right math expressions quickly using <, =, or > buttons.',
      descUr: 'دونوں اطراف کا موازنہ کر کے صحیح علامت (< = >) منتخب کریں۔',
      tag: 'Mental Compare',
      icon: Scale,
      accentBg: 'bg-cyan-100 dark:bg-cyan-950/45',
      accentText: 'text-cyan-800 dark:text-cyan-300',
    },
    {
      id: 'math-bubble',
      titleNe: 'लक्ष्य बबल ग्रिड (+ / ×)',
      titleEn: 'Bubble Target Sum & Multiply',
      titleUr: 'ٹارگٹ ببل گرڈ گیم',
      descNe: '३×३ ग्रिडबाट लक्ष्य सङ्ख्या बन्ने सही दुईवटा बबल थिच्नुहोस्!',
      descEn: 'Spot & tap the 2 number tiles in the 3×3 grid that add or multiply to the Target.',
      descUr: 'گرڈ میں سے وہ دو نمبر دبائیں جن کا حاصل ہدف کے برابر ہو۔',
      tag: '60s Puzzle',
      icon: Grid,
      accentBg: 'bg-rose-100 dark:bg-rose-950/45',
      accentText: 'text-rose-800 dark:text-rose-300',
    },
  ];

  const arcadeCards: Array<{
    id: Exclude<GameId, 'hub'>;
    titleNe: string;
    titleEn: string;
    titleUr: string;
    descNe: string;
    descEn: string;
    descUr: string;
    tag: string;
    icon: React.ComponentType<{ className?: string }>;
    accentBg: string;
    accentText: string;
  }> = [
    {
      id: 'unlimited-gk-text-games',
      titleNe: '४२०+ टेक्स्ट गेम र अनलिमिटेड सामान्य ज्ञान (GK)',
      titleEn: '420+ Text Games & Unlimited GK Quiz',
      titleUr: '۴۲۰+ ٹیکسٹ گیمز اور لا محدود عمومی علم',
      descNe: 'अक्षर मिलाउनुहोस्, छुटेको अक्षर, पहेली, सही/गलत, पर्याय/विपरित, फरक शब्द, कथा गणित र असिमित नेपाल/विश्व/विज्ञान GK क्विज!',
      descEn: 'Unscramble words, missing letters, riddles, true/false, synonyms, odd one out, story math & infinite GK quiz!',
      descUr: 'الفاظ، پہیلیاں، صحیح/غلط، مترادف/متضاد، کہانی ریاضی اور لا محدود عمومی علم کوئز!',
      tag: '420+ Games • ∞ GK',
      icon: Brain,
      accentBg: 'bg-[#005F56]/15 dark:bg-[#7DD6C9]/20',
      accentText: 'text-[#005F56] dark:text-[#7DD6C9]',
    },
    {
      id: 'daily-english-1000',
      titleNe: `दैनिक अंग्रेजी वाक्य (${DAILY_ENGLISH_TOTAL_COUNT}+ टेक्स्ट + आवाज)`,
      titleEn: `Daily Use English Sentences (${DAILY_ENGLISH_TOTAL_COUNT}+ Text)`,
      titleUr: `روزمرہ انگریزی جملے (${DAILY_ENGLISH_TOTAL_COUNT}+ متن)`,
      descNe: 'तपाईंको २९ वाक्य चार्ट सहित १,२४५ वास्तविक वाक्य: नेपाली — English — (नेपाली उच्चारण), उर्दू अर्थ, सर्च, कपी, अडियो र क्विज!',
      descEn: 'All 29 chart sentences + 1,216 everyday phrases in selectable text with Devanagari pronunciation, Urdu, audio & quiz.',
      descUr: 'آپ کے ۲۹ جملوں سمیت ۱,۲۴۵ روزمرہ جملے نیپالی، انگریزی تلفظ، اردو ترجمہ، آواز اور کوئز کے ساتھ۔',
      tag: `${DAILY_ENGLISH_TOTAL_COUNT}+ Sentences`,
      icon: MessageSquareText,
      accentBg: 'bg-amber-100 dark:bg-amber-950/50',
      accentText: 'text-amber-800 dark:text-amber-300',
    },
    {
      id: 'typing-meteor',
      titleNe: 'टाइपिङ उल्का खेल',
      titleEn: 'Typing Meteor Sport',
      titleUr: 'ٹائپنگ میٹیور گیم',
      descNe: 'आकाशबाट झर्ने शब्द टाइप गरी लेजरले फोड्नुहोस् — स्पीड र WPM बढाउनुहोस्',
      descEn: 'Type falling words to blast meteors before landing — boosts real typing WPM',
      descUr: 'گرتے الفاظ ٹائپ کر کے اسکور اور ٹائپنگ اسپیڈ بڑھائیں',
      tag: 'Typing + WPM',
      icon: Keyboard,
      accentBg: 'bg-[#FFECE6] dark:bg-[#844229]/35',
      accentText: 'text-[#844229] dark:text-[#FFB59C]',
    },
    {
      id: 'memory-flip',
      titleNe: 'स्मरण कार्ड खेल',
      titleEn: 'Memory Flip Arena',
      titleUr: 'میموری کارڈ گیم',
      descNe: 'खेलकूद, नेपाल, कम्प्युटर र विज्ञानका जोडी कार्ड मिलाएर दिमाग तेज बनाउनुहोस्',
      descEn: 'Match pairs across Sports, Nepal, Computer & Science boards with star ratings',
      descUr: 'کھیل، نیپال اور سائنس کے کارڈز ملا کر یادداشت تیز کریں',
      tag: 'Brain Sport',
      icon: Brain,
      accentBg: 'bg-amber-100 dark:bg-amber-900/35',
      accentText: 'text-amber-800 dark:text-amber-300',
    },
    {
      id: 'word-sprint',
      titleNe: 'शब्द मिलान खेल',
      titleEn: 'Word Scramble Sprint',
      titleUr: 'الفاظ پزل گیم',
      descNe: 'अक्षरहरू मिलाएर सही शब्द बनाउनुहोस् — हिज्जे र शब्दभण्डार अभ्यास',
      descEn: 'Tap letter tiles to unscramble Sports, Science & School vocabulary words',
      descUr: 'حروف جوڑ کر درست الفاظ بنائیں اور ہجے بہتر کریں',
      tag: 'Spelling',
      icon: Sparkles,
      accentBg: 'bg-sky-100 dark:bg-sky-900/35',
      accentText: 'text-sky-800 dark:text-sky-300',
    },
    {
      id: 'sports-quiz',
      titleNe: 'खेलकूद र नेपाल क्विज',
      titleEn: 'Sports & Nepal GK Arena',
      titleUr: 'کھیل کود اور نیپال کوئز',
      descNe: 'फुटबल, क्रिकेट, भलिबल, चेस र नेपालको सामान्य ज्ञान च्याम्पियनसिप',
      descEn: 'Rapid-fire championship on Football, Cricket, Volleyball, Chess & Nepal GK',
      descUr: 'فٹبال، کرکٹ، والی بال، شطرنج اور جنرل نالج مقابلہ',
      tag: '3 Lives',
      icon: Trophy,
      accentBg: 'bg-emerald-100 dark:bg-emerald-900/35',
      accentText: 'text-emerald-800 dark:text-emerald-300',
    },
  ];

  const selectedWorldMeta =
    MATH_WORLDS.find((w) => w.worldNumber === selectedWorldNum) || MATH_WORLDS[0];

  return (
    <div className="mx-auto w-full max-w-6xl min-w-0 space-y-5 animate-fade-slide">
      {/* Top Compact Arcade Header */}
      <div className="mss-emerald-hero rounded-3xl p-4 sm:p-5 text-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {activeGame !== 'hub' ? (
              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  setActiveGame('hub');
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-white/15 px-3 text-xs font-bold text-white hover:bg-white/25 transition shrink-0"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>{tr('खेल सूची', 'All Games', 'تمام گیمز')}</span>
              </button>
            ) : (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15">
                <Gamepad2 className="h-6 w-6 text-[#ACFFF2]" />
              </div>
            )}
            <div className="min-w-0">
              <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight truncate">
                {tr('१,२००+ गणित र स्मार्ट खेल एरिना', '1,200+ Math Challenges & Smart Games Arena', '۱,۲۰۰+ ریاضی اور سمارٹ گیمز ایرینا')}
              </h1>
              <p className="text-xs text-[#C7EAE3] truncate font-mono-num">
                {tr(
                  `कक्षा ${toNepaliDigits(grade)} · १,२००+ अंकगणित र शब्द समस्या · तुरुन्त नेपाली आवाज उच्चारण`,
                  `Class ${grade} · 1,200+ Arithmetic & Word Problems · Instant Nepali Pronunciation`,
                  `کلاس ${grade} · ۱,۲۰۰+ حسابی اور کہانی کے سوالات · فوری نیپالی تلفظ`
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-3 rounded-2xl bg-white/15 px-3.5 py-2 text-xs font-bold">
              <span className="inline-flex items-center gap-1 text-amber-300 font-mono-num">
                <Star className="h-4 w-4 fill-current" />
                {stats.totalStars}
              </span>
              <span className="opacity-40">|</span>
              <span className="inline-flex items-center gap-1 text-[#ACFFF2] font-mono-num">
                <Trophy className="h-4 w-4" />
                {stats.gamesPlayed} {tr('खेल', 'Played', 'کھیلے')}
              </span>
            </div>

            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Unmute game sound' : 'Mute game sound'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-white hover:bg-white/25 transition"
              title={muted ? 'Sound OFF' : 'Sound ON'}
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* HUB VIEW: HELLO ENGLISH BANNER + 125+ MATH ARENA + ARCADE GAMES */}
      {activeGame === 'hub' && (
        <div className="space-y-6">
          {/* Hello English Speaking & 1,140+ Games Spotlight Card */}
          <div className="mss-glass-card flex flex-wrap items-center justify-between gap-4 rounded-3xl border-[#005F56]/35 p-5 dark:border-[#7DD6C9]/35">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#C7EAE3] text-[#005F56] dark:bg-[#2F4F4A] dark:text-[#ACFFF2]">
                <Mic className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-lg font-bold text-[#181C1B] dark:text-white">
                  {tr(
                    `Hello English · ${HELLO_ENGLISH_TOTAL_COUNT.toLocaleString()}+ बोल्ने र अभ्यास खेल`,
                    `Hello English · ${HELLO_ENGLISH_TOTAL_COUNT.toLocaleString()}+ Speaking & Practice Challenges`,
                    `ہیلو انگلش · ${HELLO_ENGLISH_TOTAL_COUNT.toLocaleString()}+ بولنے اور سیکھنے کی مشقیں`
                  )}
                </h2>
                <p className="mt-0.5 text-xs text-[#3E4947] dark:text-[#BDC9C6]">
                  {tr(
                    'अङ्ग्रेजी सुन्नुहोस्, माइक थिचेर बोल्नुहोस्, र १२ युनिटका १,१४०+ वाक्य/शब्द खेल खेल्नुहोस्!',
                    'Listen to English pronunciation, speak into your mic for instant scoring, build sentences & play 12 units.',
                    'انگلش سنیں، مائیک میں بول کر تلفظ چیک کریں، جملے بنائیں اور ۱۲ یونٹس مکمل کریں!'
                  )}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                sfx.playPop();
                setActiveView('hello-english');
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#005F56] px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-[#004A43] dark:bg-[#7DD6C9] dark:text-[#003732] whitespace-nowrap shrink-0"
            >
              <Mic className="h-4 w-4" />
              <span>{tr('Hello English खोल्नुहोस् →', 'Open Hello English Studio →', 'ہیلو انگلش کھولیں →')}</span>
            </button>
          </div>

          {/* Section 1: 1,200+ Math Games Championship */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#181C1B] dark:text-white">
                {tr('गणित च्याम्पियनसिप (१,२००+ प्रश्न र १५० लेभल)', 'Math Championship (1,200+ Challenges & 150 Levels)', 'ریاضی چیمپئن شپ (۱,۲۰۰+ سوالات اور ۱۵۰ لیولز)')}
              </h2>
              <span className="font-mono-num text-xs font-bold text-[#005F56] dark:text-[#7DD6C9]">
                1,200+ Math Challenges · नेपाली आवाज
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {mathGameCards.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    sfx.playPop();
                    setActiveGame(g.id);
                    if (g.id === 'math-1000-practice' && nepaliAutoSpeak) {
                      speakNepali(pracCurrent.speakTextNe, `prac_${pracCurrent.id}`);
                    }
                  }}
                  className="mss-glass-card group flex flex-col justify-between rounded-3xl p-5 text-left transition hover:-translate-y-0.5 hover:border-[#005F56] dark:hover:border-[#7DD6C9]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${g.accentBg} ${g.accentText}`}>
                        <g.icon className="h-6 w-6" />
                      </div>
                      <div className="text-right">
                        <span className="block text-[11px] font-semibold text-[#45645F] dark:text-[#ABCDC7]">
                          {g.tag}
                        </span>
                        <span className="font-mono-num text-xs font-bold text-[#005F56] dark:text-[#7DD6C9]">
                          {tr('उत्कृष्ट', 'Best', 'بہترین')}: {stats.bestScores[g.id] || 0}
                        </span>
                      </div>
                    </div>
                    <h3 className="mt-4 font-display text-lg font-bold text-[#181C1B] dark:text-white">
                      {tr(g.titleNe, g.titleEn, g.titleUr)}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#3E4947] dark:text-[#BDC9C6]">
                      {tr(g.descNe, g.descEn, g.descUr)}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[#BDC9C6]/50 pt-3 text-xs font-bold text-[#005F56] dark:border-[#3E4947] dark:text-[#7DD6C9]">
                    <span className="inline-flex items-center gap-1.5">
                      <Play className="h-3.5 w-3.5 fill-current" />
                      {tr('अहिले खेल्नुहोस्', 'Play Now', 'ابھی کھیلیں')}
                    </span>
                    <Zap className="h-4 w-4 transition group-hover:translate-x-0.5" />
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Section 2: Typing, Memory, Word Scramble & Sports GK */}
          <div className="space-y-3">
            <h2 className="font-display text-lg font-bold text-[#181C1B] dark:text-white">
              {tr('टाइपिङ, स्मरण, शब्द र खेलकूद क्विज', 'Typing, Memory, Spelling & Sports GK', 'ٹائپنگ، میموری، الفاظ اور اسپورٹس کوئز')}
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {arcadeCards.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    sfx.playPop();
                    setActiveGame(g.id);
                  }}
                  className="mss-glass-card group flex flex-col justify-between rounded-3xl p-5 text-left transition hover:-translate-y-0.5 hover:border-[#005F56] dark:hover:border-[#7DD6C9]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${g.accentBg} ${g.accentText}`}>
                        <g.icon className="h-5 w-5" />
                      </div>
                      <div className="text-right">
                        <span className="block text-[11px] font-semibold text-[#45645F] dark:text-[#ABCDC7]">
                          {g.tag}
                        </span>
                        <span className="font-mono-num text-xs font-bold text-[#005F56] dark:text-[#7DD6C9]">
                          {tr('उत्कृष्ट', 'Best', 'بہترین')}: {stats.bestScores[g.id] || 0}
                        </span>
                      </div>
                    </div>
                    <h3 className="mt-3.5 font-display text-base font-bold text-[#181C1B] dark:text-white">
                      {tr(g.titleNe, g.titleEn, g.titleUr)}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#3E4947] dark:text-[#BDC9C6]">
                      {tr(g.descNe, g.descEn, g.descUr)}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[#BDC9C6]/50 pt-3 text-xs font-bold text-[#005F56] dark:border-[#3E4947] dark:text-[#7DD6C9]">
                    <span className="inline-flex items-center gap-1.5">
                      <Play className="h-3.5 w-3.5 fill-current" />
                      {tr('खेल्नुहोस्', 'Play', 'کھیلیں')}
                    </span>
                    <Zap className="h-4 w-4 transition group-hover:translate-x-0.5" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* ARABIC COUNTING 1–1000 LEARNING SYSTEM                                */}
      {/* ===================================================================== */}
      {activeGame === 'arabic-counting-1000' && (
        <ArabicCounting1000View onBack={() => setActiveGame('hub')} />
      )}

      {/* ===================================================================== */}
      {/* DAILY USE ENGLISH SENTENCES 1,245+ (TEXT + AUDIO + QUIZ)              */}
      {/* ===================================================================== */}
      {activeGame === 'unlimited-gk-text-games' && (
        <UnlimitedGkAndTextGamesView
          initialMode={gkLaunchMode}
          onBack={() => setActiveGame('hub')}
        />
      )}

      {activeGame === 'daily-english-1000' && (
        <DailyEnglish1000View onBack={() => setActiveGame('hub')} />
      )}

      {/* ===================================================================== */}
      {/* GAME 1A STAGE: 1,200+ RANDOMIZED ARITHMETIC & WORD PROBLEM ARENA      */}
      {/* ===================================================================== */}
      {activeGame === 'math-1000-practice' && (
        <div className="mss-glass-card rounded-3xl p-5 sm:p-6 space-y-5">
          {/* Controls & Stats Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#F1F4F2] p-3.5 dark:bg-[#1C201F]">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'all', label: tr('सबै (१,२००+)', 'All Mixed (1,200+)', 'تمام (۱,۲۰۰+)') },
                  { id: 'arithmetic', label: tr('अंकगणित', 'Arithmetic', 'حساب') },
                  { id: 'word_problem', label: tr('शब्द समस्या', 'Word Problems', 'کہانی کے سوالات') },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setPracCategory(cat.id);
                    loadNextPracticeChallenge(cat.id, pracGrade, true);
                  }}
                  className={`min-h-[38px] rounded-xl border px-3 text-xs font-bold whitespace-nowrap transition ${
                    pracCategory === cat.id
                      ? 'border-[#005F56] bg-[#005F56] text-white dark:border-[#7DD6C9] dark:bg-[#7DD6C9] dark:text-[#003732]'
                      : 'border-[#BDC9C6] bg-white text-[#181C1B] dark:border-[#3E4947] dark:bg-[#171D1C] dark:text-white'
                  }`}
                >
                  {cat.label}
                </button>
              ))}

              <select
                value={pracGrade}
                onChange={(e) => {
                  const ng = Number(e.target.value) || 1;
                  setPracGrade(ng);
                  loadNextPracticeChallenge(pracCategory, ng, true);
                }}
                aria-label="Practice Grade Level"
                className="min-h-[38px] rounded-xl border border-[#BDC9C6] bg-white px-2.5 text-xs font-bold text-[#181C1B] dark:border-[#3E4947] dark:bg-[#171D1C] dark:text-white"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((gNum) => (
                  <option key={gNum} value={gNum}>
                    Class {gNum}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-xs font-bold font-mono-num">
              <span className="text-[#005F56] dark:text-[#7DD6C9]">
                {tr('हल:', 'Solved:', 'حل:')} {practiceProgress.solvedCount}/{TOTAL_MATH_PRACTICE_CHALLENGES}+
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-[#844229] dark:text-[#FFB59C]">
                {pracStreak}x {tr('स्ट्रिक', 'Streak', 'سلسلہ')}
              </span>
              <button
                type="button"
                onClick={() => setNepaliAutoSpeak((v) => !v)}
                className={`inline-flex min-h-[36px] items-center gap-1 rounded-xl border px-2.5 text-xs font-bold whitespace-nowrap ${
                  nepaliAutoSpeak
                    ? 'border-[#005F56] bg-[#C7EAE3]/50 text-[#005F56] dark:border-[#7DD6C9] dark:bg-[#2F4F4A] dark:text-[#ACFFF2]'
                    : 'border-[#BDC9C6] bg-white text-[#45645F] dark:border-[#3E4947] dark:bg-[#171D1C] dark:text-[#ABCDC7]'
                }`}
              >
                {nepaliAutoSpeak ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                <span>{nepaliAutoSpeak ? tr('Auto नेपाली आवाज ON', 'Auto Nepali Voice ON', 'نیپالی آواز ON') : tr('Auto आवाज OFF', 'Auto Voice OFF', 'آواز OFF')}</span>
              </button>
            </div>
          </div>

          {/* Active Challenge Card */}
          <div className="mx-auto max-w-2xl rounded-3xl border border-[#BDC9C6]/70 bg-white p-5 sm:p-7 dark:border-[#3E4947] dark:bg-[#171D1C] space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#45645F] dark:text-[#ABCDC7]">
              <span>
                {pracCurrent.category === 'word_problem' ? '📖' : '🔢'}{' '}
                {isNe ? pracCurrent.topicLabelNe : pracCurrent.topicLabelEn} · Class {pracGrade}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => speakNepali(pracCurrent.speakTextNe, `prac_${pracCurrent.id}`, true, 1.0)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#005F56] px-3 text-xs font-bold text-white hover:bg-[#004A43] dark:bg-[#7DD6C9] dark:text-[#003732] whitespace-nowrap"
                >
                  <Volume2 className="h-4 w-4" />
                  <span>{tr('नेपालीमा सुन्नुहोस्', 'Listen in Nepali', 'نیپالی میں سنیں')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => speakNepali(pracCurrent.speakTextNe, `prac_slow_${pracCurrent.id}`, true, 0.75)}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#BDC9C6] px-2.5 text-xs font-bold text-[#181C1B] dark:border-[#3E4947] dark:text-white whitespace-nowrap"
                >
                  <span>0.75x Slow</span>
                </button>
              </div>
            </div>

            {/* Bilingual Nepali + English Prompt */}
            <div className="space-y-2 text-center">
              <p className="font-display text-xl sm:text-2xl font-extrabold leading-relaxed text-[#181C1B] dark:text-white">
                {pracCurrent.promptNe}
              </p>
              {pracCurrent.prompt !== pracCurrent.promptNe && (
                <p className="font-mono-num text-sm sm:text-base font-semibold text-[#45645F] dark:text-[#ABCDC7]">
                  {pracCurrent.prompt}
                </p>
              )}
            </div>

            {/* 4 Options */}
            <div className="grid grid-cols-2 gap-3">
              {pracCurrent.options.map((opt, idx) => {
                const answered = pracChosen !== null;
                const isRight = opt === pracCurrent.answer;
                const isPicked = opt === pracChosen;
                let cls =
                  'border-[#BDC9C6] bg-[#F6FAF8] text-[#005F56] hover:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-[#7DD6C9]';
                if (answered) {
                  if (isRight) {
                    cls =
                      'border-emerald-500 bg-emerald-100 text-emerald-950 dark:bg-emerald-900/50 dark:text-emerald-100';
                  } else if (isPicked) {
                    cls =
                      'border-rose-500 bg-rose-100 text-rose-950 dark:bg-rose-900/45 dark:text-rose-200';
                  }
                }
                return (
                  <button
                    key={`${opt}-${idx}`}
                    type="button"
                    disabled={answered}
                    onClick={() => answerPracticeChallenge(opt)}
                    className={`flex min-h-[58px] items-center justify-center gap-2 rounded-2xl border font-mono-num text-xl sm:text-2xl font-bold transition ${cls}`}
                  >
                    <span>{isNe ? toNepaliDigits(opt) : opt}</span>
                    {answered && isRight && <CheckCircle2 className="h-5 w-5 text-emerald-600" />}
                    {answered && isPicked && !isRight && <XCircle className="h-5 w-5 text-rose-600" />}
                  </button>
                );
              })}
            </div>

            {/* Feedback + Hint + Next Button */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#BDC9C6]/45 pt-4 dark:border-[#3E4947]">
              <button
                type="button"
                onClick={() => {
                  setPracShowHint(true);
                  speakNepali(pracCurrent.hintNe, `prac_hint_${pracCurrent.id}`, true);
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-bold text-amber-800 hover:underline dark:text-amber-300"
              >
                <HelpCircle className="h-4 w-4" />
                <span>
                  {pracShowHint
                    ? isNe
                      ? pracCurrent.hintNe
                      : pracCurrent.hintEn
                    : tr('नेपाली सङ्केत सुन्नुहोस् (Hint)', 'Show & Hear Hint', 'اشارہ دیکھیں')}
                </span>
              </button>

              <button
                type="button"
                onClick={() => loadNextPracticeChallenge(pracCategory, pracGrade, true)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#005F56] px-5 text-xs sm:text-sm font-bold text-white hover:bg-[#004A43] dark:bg-[#7DD6C9] dark:text-[#003732] whitespace-nowrap"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>
                  {pracChosen !== null
                    ? tr('अर्को नयाँ प्रश्न →', 'Next Random Challenge →', 'اگلا سوال →')
                    : tr('अर्को प्रश्न बदल्नुहोस्', 'New Random Question', 'نیا سوال')}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* GAME 1B STAGE: 150-LEVEL MATH WORLD QUEST (1,200 CHALLENGES)          */}
      {/* ===================================================================== */}
      {activeGame === 'math-levels' && (
        <div className="mss-glass-card rounded-3xl p-5 sm:p-6 space-y-5">
          {lvPhase === 'TITLE_MENU' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#181C1B] dark:text-white">
                    {tr('१५० लेभल गणित संसार — १२ वर्ल्ड र शब्द समस्या', '150-Level Math World Quest — 12 Worlds & Word Problems', '۱۵۰ لیول میتھ ورلڈ — کوئی بھی لیول منتخب کریں')}
                  </h2>
                  <p className="text-xs text-[#45645F] dark:text-[#ABCDC7]">
                    {tr('१,२०० प्रश्न · प्रत्येक प्रश्नको नेपाली आवाज उच्चारण र ३ तारा सहित!', 'Pick any of the 150 levels across 12 Worlds (1,200 challenges) with instant Nepali audio!', 'ہر لیول میں ۸ سوالات حل کریں اور ۳ ستارے جیتیں۔')}
                  </p>
                </div>
                <span className="font-mono-num text-xs font-extrabold text-[#005F56] dark:text-[#7DD6C9]">
                  {completedLevelCount} / {TOTAL_MATH_LEVELS} {tr('लेभल पूरा', 'Levels Cleared', 'مکمل')}
                </span>
              </div>

              {/* 12 Worlds Selector */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
                {MATH_WORLDS.map((w) => {
                  const active = w.worldNumber === selectedWorldNum;
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => setSelectedWorldNum(w.worldNumber)}
                      className={`rounded-2xl border p-3 text-left transition ${
                        active
                          ? 'border-[#005F56] bg-[#005F56] text-white dark:border-[#7DD6C9] dark:bg-[#7DD6C9] dark:text-[#003732]'
                          : 'border-[#BDC9C6] bg-white text-[#181C1B] hover:border-[#005F56] dark:border-[#3E4947] dark:bg-[#171D1C] dark:text-white'
                      }`}
                    >
                      <span className="font-mono-num text-[11px] font-bold opacity-85">
                        W{w.worldNumber} · Lv {w.startLevel}–{w.endLevel}
                      </span>
                      <span className="mt-0.5 block font-display text-xs sm:text-sm font-bold line-clamp-1">
                        {isNe ? w.titleNe : isUr ? w.titleUr : w.titleEn}
                      </span>
                      <span className="block text-[10px] opacity-80">{w.gradeRange}</span>
                    </button>
                  );
                })}
              </div>

              {/* 12 Levels inside Selected World */}
              <div className="rounded-2xl border border-[#BDC9C6]/60 bg-white p-4 sm:p-5 dark:border-[#3E4947] dark:bg-[#171D1C] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base sm:text-lg font-bold text-[#181C1B] dark:text-white">
                      World {selectedWorldMeta.worldNumber}: {isNe ? selectedWorldMeta.titleNe : isUr ? selectedWorldMeta.titleUr : selectedWorldMeta.titleEn}
                    </h3>
                    <p className="text-xs text-[#45645F] dark:text-[#ABCDC7]">
                      {selectedWorldMeta.topicLabel} · {selectedWorldMeta.gradeRange}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-6">
                  {Array.from(
                    { length: selectedWorldMeta.endLevel - selectedWorldMeta.startLevel + 1 },
                    (_, i) => selectedWorldMeta.startLevel + i
                  ).map((lv) => {
                    const earned = levelStars[lv] || 0;
                    return (
                      <button
                        key={lv}
                        type="button"
                        onClick={() => startMathLevel(lv)}
                        className={`flex min-h-[68px] flex-col items-center justify-center rounded-2xl border p-2.5 transition hover:border-[#005F56] dark:hover:border-[#7DD6C9] ${
                          earned > 0
                            ? 'border-emerald-400 bg-emerald-50/70 dark:border-emerald-700 dark:bg-emerald-950/30'
                            : 'border-[#BDC9C6] bg-[#F6FAF8] dark:border-[#3E4947] dark:bg-[#1C2120]'
                        }`}
                      >
                        <span className="font-mono-num text-sm font-extrabold text-[#181C1B] dark:text-white">
                          Lv {lv}
                        </span>
                        <span className="mt-1 flex items-center gap-0.5">
                          {[1, 2, 3].map((s) => (
                            <Star
                              key={s}
                              className={`h-3.5 w-3.5 ${
                                s <= earned
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-slate-300 dark:text-slate-600'
                              }`}
                            />
                          ))}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {lvPhase === 'PLAYING' && (
            <div className="mx-auto max-w-xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#F1F4F2] px-4 py-2.5 text-xs sm:text-sm font-bold dark:bg-[#1C201F]">
                <span className="font-mono-num text-[#005F56] dark:text-[#7DD6C9]">
                  Level {lvNumber} · Q {lvQIdx + 1}/{LV_TOTAL_QS}
                </span>
                <span className="font-mono-num text-[#844229] dark:text-[#FFB59C]">
                  {lvScore} pts · ✓ {lvCorrectCount}
                </span>
                <button
                  type="button"
                  onClick={() => setLvPhase('TITLE_MENU')}
                  className="text-xs font-bold text-[#45645F] hover:underline dark:text-[#ABCDC7]"
                >
                  {tr('लेभल नक्सा', 'Level Map', 'لیول نقشہ')}
                </button>
              </div>

              <div className="rounded-3xl border border-[#BDC9C6]/70 bg-white p-6 text-center dark:border-[#3E4947] dark:bg-[#171D1C]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#45645F] dark:text-[#ABCDC7]">
                    World {getWorldForLevel(lvNumber).worldNumber} · {getWorldForLevel(lvNumber).topicLabel}
                  </p>
                  <button
                    type="button"
                    onClick={() => speakNepali(lvQuestion.speakTextNe, `lv_btn_${lvNumber}_${lvQIdx}`, true)}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl bg-[#005F56]/10 px-3 text-xs font-bold text-[#005F56] hover:bg-[#005F56]/20 dark:bg-[#7DD6C9]/15 dark:text-[#7DD6C9]"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>{tr('नेपालीमा सुन्नुहोस्', 'Nepali Audio', 'نیپالی آواز')}</span>
                  </button>
                </div>
                <p className="mt-3 font-mono-num text-xl sm:text-3xl font-extrabold text-[#181C1B] dark:text-white leading-snug">
                  {isNe ? lvQuestion.promptNe : lvQuestion.prompt}
                </p>
                {isNe && lvQuestion.prompt !== lvQuestion.promptNe && (
                  <p className="mt-1 font-mono-num text-xs text-[#45645F] dark:text-[#ABCDC7]">
                    {lvQuestion.prompt}
                  </p>
                )}

                <div className="mt-6 grid grid-cols-2 gap-3">
                  {lvQuestion.options.map((opt) => {
                    const answered = lvChosen !== null;
                    const isRight = opt === lvQuestion.answer;
                    const isPicked = opt === lvChosen;
                    let cls =
                      'border-[#BDC9C6] bg-[#F6FAF8] text-[#005F56] hover:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-[#7DD6C9]';
                    if (answered) {
                      if (isRight) {
                        cls =
                          'border-emerald-500 bg-emerald-100 text-emerald-950 dark:bg-emerald-900/50 dark:text-emerald-100';
                      } else if (isPicked) {
                        cls =
                          'border-rose-500 bg-rose-100 text-rose-950 dark:bg-rose-900/45 dark:text-rose-200';
                      }
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={answered}
                        onClick={() => answerMathLevel(opt)}
                        className={`min-h-[56px] rounded-2xl border font-mono-num text-xl sm:text-2xl font-bold transition ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4">
                  <button
                    type="button"
                    onClick={() => setLvShowHint(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 hover:underline dark:text-amber-300"
                  >
                    <HelpCircle className="h-3.5 w-3.5" />
                    <span>
                      {lvShowHint
                        ? isNe
                          ? lvQuestion.hintNe
                          : lvQuestion.hintEn
                        : tr('सङ्केत हेर्नुहोस् (Hint)', 'Show Hint', 'اشارہ دیکھیں')}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {lvPhase === 'GAME_OVER' && (
            <div className="mx-auto max-w-md py-6 text-center space-y-4">
              <div className="flex items-center justify-center gap-2">
                {[1, 2, 3].map((s) => {
                  const earned = lvCorrectCount >= 7 ? 3 : lvCorrectCount >= 5 ? 2 : lvCorrectCount >= 3 ? 1 : 0;
                  return (
                    <Star
                      key={s}
                      className={`h-9 w-9 ${
                        s <= earned
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-slate-300 dark:text-slate-600'
                      }`}
                    />
                  );
                })}
              </div>
              <h2 className="font-display text-2xl font-bold text-[#181C1B] dark:text-white">
                Level {lvNumber} {tr('समाप्त!', 'Complete!', 'مکمل!')}
              </h2>
              <p className="font-mono-num text-lg font-extrabold text-[#005F56] dark:text-[#7DD6C9]">
                {lvCorrectCount}/{LV_TOTAL_QS} {tr('सही', 'Correct', 'درست')} · {lvScore} pts
              </p>
              <div className="flex flex-wrap justify-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => startMathLevel(lvNumber)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#BDC9C6] px-4 text-sm font-bold text-[#181C1B] dark:border-[#3E4947] dark:text-white"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>{tr('फेरि खेल्नुहोस्', 'Replay', 'دوبارہ')}</span>
                </button>
                {lvNumber < TOTAL_MATH_LEVELS && (
                  <button
                    type="button"
                    onClick={() => startMathLevel(lvNumber + 1)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#005F56] px-5 text-sm font-bold text-white dark:bg-[#7DD6C9] dark:text-[#003732]"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>Level {lvNumber + 1} →</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setLvPhase('TITLE_MENU')}
                  className="min-h-[44px] rounded-xl border border-[#BDC9C6] px-4 text-sm font-semibold text-[#3E4947] dark:border-[#3E4947] dark:text-[#BDC9C6]"
                >
                  {tr('१५० लेभल सूची', 'All 150 Levels', 'تمام ۱۵۰ لیولز')}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* GAME 1C STAGE: TRUE / FALSE LIGHTNING MATH                            */}
      {/* ===================================================================== */}
      {activeGame === 'math-true-false' && (
        <div className="mss-glass-card rounded-3xl p-5 sm:p-6">
          {tfPhase === 'TITLE_MENU' && (
            <div className="mx-auto max-w-md py-6 text-center space-y-4">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-violet-100 text-violet-700 dark:bg-violet-950/45 dark:text-violet-300">
                <Zap className="h-8 w-8" />
              </div>
              <h2 className="font-display text-2xl font-bold text-[#181C1B] dark:text-white">
                {tr('सही / गलत गणित दौड', 'True / False Lightning Math', 'صحیح / غلط تیز ریاضی')}
              </h2>
              <p className="text-sm text-[#3E4947] dark:text-[#BDC9C6]">
                {tr(
                  '४५ सेकेन्डमा गणित समीकरण सही हो कि गलत छिटो छान्नुहोस्!',
                  'Decide whether each Grade-calibrated equation is TRUE or FALSE in 45 seconds.',
                  '۴۵ سیکنڈ میں فیصلہ کریں کہ دیا گیا حساب صحیح ہے یا غلط!'
                )}
              </p>
              <button
                type="button"
                onClick={startTrueFalseMath}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-[#005F56] px-7 py-3 text-sm font-bold text-white dark:bg-[#7DD6C9] dark:text-[#003732]"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>{tr('खेल सुरु गर्नुहोस्', 'Start 45s Sprint', 'شروع کریں')}</span>
              </button>
            </div>
          )}

          {tfPhase === 'PLAYING' && (
            <div className="mx-auto max-w-xl space-y-5">
              <div className="flex items-center justify-between rounded-2xl bg-[#F1F4F2] px-4 py-3 text-sm font-bold dark:bg-[#1C201F]">
                <span className="font-mono-num text-[#005F56] dark:text-[#7DD6C9]">{tfScore} pts</span>
                <span className="font-mono-num text-[#844229] dark:text-[#FFB59C]">{tfStreak}x Streak</span>
                <span className={`font-mono-num ${tfTime <= 10 ? 'text-rose-600' : 'text-[#181C1B] dark:text-white'}`}>
                  {tfTime}s
                </span>
              </div>

              <div
                className={`rounded-3xl border-2 p-6 text-center transition ${
                  tfFlash === 'ok'
                    ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30'
                    : tfFlash === 'bad'
                      ? 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/30'
                      : 'border-[#BDC9C6]/70 bg-white dark:border-[#3E4947] dark:bg-[#171D1C]'
                }`}
              >
                <div className="mb-3 flex justify-end">
                  <button
                    type="button"
                    onClick={() => speakNepali(tfRound.speakTextNe, 'tf_nepali', true)}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl bg-[#005F56]/10 px-3 text-xs font-bold text-[#005F56] dark:bg-[#7DD6C9]/15 dark:text-[#7DD6C9]"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>{tr('नेपालीमा सुन्नुहोस्', 'Nepali Audio', 'نیپالی آواز')}</span>
                  </button>
                </div>
                <p className="font-mono-num text-3xl sm:text-5xl font-extrabold text-[#181C1B] dark:text-white">
                  {tfRound.expression}
                </p>
                <div className="mt-6 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => answerTrueFalse(true)}
                    className="inline-flex min-h-[60px] items-center justify-center gap-2 rounded-2xl border-2 border-emerald-500 bg-emerald-50 text-lg font-extrabold text-emerald-800 hover:bg-emerald-500 hover:text-white dark:bg-emerald-950/40 dark:text-emerald-200"
                  >
                    <CheckCircle2 className="h-5 w-5" />
                    <span>{tr('सही (TRUE)', 'TRUE', 'صحیح')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => answerTrueFalse(false)}
                    className="inline-flex min-h-[60px] items-center justify-center gap-2 rounded-2xl border-2 border-rose-500 bg-rose-50 text-lg font-extrabold text-rose-800 hover:bg-rose-500 hover:text-white dark:bg-rose-950/40 dark:text-rose-200"
                  >
                    <XCircle className="h-5 w-5" />
                    <span>{tr('गलत (FALSE)', 'FALSE', 'غلط')}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {tfPhase === 'GAME_OVER' && (
            <div className="mx-auto max-w-md py-6 text-center space-y-4">
              <Trophy className="mx-auto h-12 w-12 text-amber-500" />
              <h2 className="font-display text-2xl font-bold text-[#181C1B] dark:text-white">
                {tr('राउन्ड सकियो!', 'Time Up!', 'وقت ختم!')}
              </h2>
              <p className="font-mono-num text-4xl font-extrabold text-[#005F56] dark:text-[#7DD6C9]">
                {tfScore} {tr('अङ्क', 'Points', 'پوائنٹس')}
              </p>
              <button
                type="button"
                onClick={startTrueFalseMath}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#005F56] px-5 py-2.5 text-sm font-bold text-white dark:bg-[#7DD6C9] dark:text-[#003732]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{tr('फेरि खेल्नुहोस्', 'Play Again', 'دوبارہ کھیلیں')}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* GAME 1D STAGE: COMPARE DUEL (< = >)                                   */}
      {/* ===================================================================== */}
      {activeGame === 'math-compare' && (
        <div className="mss-glass-card rounded-3xl p-5 sm:p-6">
          {cmpPhase === 'TITLE_MENU' && (
            <div className="mx-auto max-w-md py-6 text-center space-y-4">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-cyan-100 text-cyan-700 dark:bg-cyan-950/45 dark:text-cyan-300">
                <Scale className="h-8 w-8" />
              </div>
              <h2 className="font-display text-2xl font-bold text-[#181C1B] dark:text-white">
                {tr('तुलना द्वन्द्व (< = >)', 'Compare Duel (< = >)', 'موازنہ مقابلہ (< = >)')}
              </h2>
              <p className="text-sm text-[#3E4947] dark:text-[#BDC9C6]">
                {tr(
                  'बायाँ र दायाँ हिसाब तुलना गरेर <, = वा > छिटो थिच्नुहोस्।',
                  'Compare left and right math values and tap <, =, or > quickly!',
                  'بائیں اور دائیں حساب کا موازنہ کر کے <, = یا > دبائیں۔'
                )}
              </p>
              <button
                type="button"
                onClick={startCompareDuel}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-[#005F56] px-7 py-3 text-sm font-bold text-white dark:bg-[#7DD6C9] dark:text-[#003732]"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>{tr('खेल सुरु गर्नुहोस्', 'Start Compare Duel', 'شروع کریں')}</span>
              </button>
            </div>
          )}

          {cmpPhase === 'PLAYING' && (
            <div className="mx-auto max-w-xl space-y-5">
              <div className="flex items-center justify-between rounded-2xl bg-[#F1F4F2] px-4 py-3 text-sm font-bold dark:bg-[#1C201F]">
                <span className="font-mono-num text-[#005F56] dark:text-[#7DD6C9]">{cmpScore} pts</span>
                <span className="font-mono-num text-[#844229] dark:text-[#FFB59C]">{cmpStreak}x Streak</span>
                <span className={`font-mono-num ${cmpTime <= 10 ? 'text-rose-600' : 'text-[#181C1B] dark:text-white'}`}>
                  {cmpTime}s
                </span>
              </div>

              <div
                className={`rounded-3xl border-2 p-6 text-center transition ${
                  cmpFlash === 'ok'
                    ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30'
                    : cmpFlash === 'bad'
                      ? 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/30'
                      : 'border-[#BDC9C6]/70 bg-white dark:border-[#3E4947] dark:bg-[#171D1C]'
                }`}
              >
                <div className="mb-3 flex justify-end">
                  <button
                    type="button"
                    onClick={() => speakNepali(cmpRound.speakTextNe, 'cmp_nepali', true)}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl bg-[#005F56]/10 px-3 text-xs font-bold text-[#005F56] dark:bg-[#7DD6C9]/15 dark:text-[#7DD6C9]"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>{tr('नेपालीमा सुन्नुहोस्', 'Nepali Audio', 'نیپالی آواز')}</span>
                  </button>
                </div>
                <div className="flex items-center justify-center gap-4 font-mono-num text-2xl sm:text-4xl font-extrabold text-[#181C1B] dark:text-white">
                  <span>{cmpRound.leftExpr}</span>
                  <span className="rounded-xl border-2 border-dashed border-[#005F56] px-4 py-1 text-[#005F56] dark:border-[#7DD6C9] dark:text-[#7DD6C9]">
                    ?
                  </span>
                  <span>{cmpRound.rightExpr}</span>
                </div>

                <div className="mt-6 grid grid-cols-3 gap-3">
                  {(['<', '=', '>'] as const).map((sym) => (
                    <button
                      key={sym}
                      type="button"
                      onClick={() => answerCompare(sym)}
                      className="min-h-[60px] rounded-2xl border border-[#BDC9C6] bg-[#F6FAF8] font-mono-num text-3xl font-extrabold text-[#005F56] hover:border-[#005F56] hover:bg-[#C7EAE3]/50 dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-[#7DD6C9]"
                    >
                      {sym}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {cmpPhase === 'GAME_OVER' && (
            <div className="mx-auto max-w-md py-6 text-center space-y-4">
              <Trophy className="mx-auto h-12 w-12 text-amber-500" />
              <h2 className="font-display text-2xl font-bold text-[#181C1B] dark:text-white">
                {tr('द्वन्द्व समाप्त!', 'Duel Complete!', 'مقابلہ مکمل!')}
              </h2>
              <p className="font-mono-num text-4xl font-extrabold text-[#005F56] dark:text-[#7DD6C9]">
                {cmpScore} {tr('अङ्क', 'Points', 'پوائنٹس')}
              </p>
              <button
                type="button"
                onClick={startCompareDuel}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#005F56] px-5 py-2.5 text-sm font-bold text-white dark:bg-[#7DD6C9] dark:text-[#003732]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{tr('फेरि खेल्नुहोस्', 'Play Again', 'دوبارہ کھیلیں')}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* GAME 1E STAGE: BUBBLE TARGET SUM / MULTIPLY GRID                      */}
      {/* ===================================================================== */}
      {activeGame === 'math-bubble' && (
        <div className="mss-glass-card rounded-3xl p-5 sm:p-6">
          {bubPhase === 'TITLE_MENU' && (
            <div className="mx-auto max-w-md py-6 text-center space-y-4">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-rose-100 text-rose-700 dark:bg-rose-950/45 dark:text-rose-300">
                <Grid className="h-8 w-8" />
              </div>
              <h2 className="font-display text-2xl font-bold text-[#181C1B] dark:text-white">
                {tr('लक्ष्य बबल ग्रिड (+ / ×)', 'Bubble Target Sum & Multiply', 'ٹارگٹ ببل گرڈ گیم')}
              </h2>
              <p className="text-sm text-[#3E4947] dark:text-[#BDC9C6]">
                {tr(
                  'ग्रिडबाट मिल्ने २ वटा नम्बर थिचेर लक्ष्य सङ्ख्या बनाउनुहोस्!',
                  'Tap 2 tiles in the 3×3 grid whose sum or product equals the Target number!',
                  'گرڈ میں سے وہ دو نمبر چنیں جو ہدف بناتے ہوں!'
                )}
              </p>
              <button
                type="button"
                onClick={startBubbleGrid}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-[#005F56] px-7 py-3 text-sm font-bold text-white dark:bg-[#7DD6C9] dark:text-[#003732]"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>{tr('खेल सुरु गर्नुहोस्', 'Start Bubble Grid', 'شروع کریں')}</span>
              </button>
            </div>
          )}

          {bubPhase === 'PLAYING' && (
            <div className="mx-auto max-w-md space-y-4 text-center">
              <div className="flex items-center justify-between rounded-2xl bg-[#F1F4F2] px-4 py-3 text-sm font-bold dark:bg-[#1C201F]">
                <span className="font-mono-num text-[#005F56] dark:text-[#7DD6C9]">
                  {bubScore} pts · ✓ {bubSolved}
                </span>
                <span className={`font-mono-num ${bubTime <= 10 ? 'text-rose-600' : 'text-[#181C1B] dark:text-white'}`}>
                  {bubTime}s
                </span>
              </div>

              <div
                className={`rounded-3xl border-2 p-5 transition ${
                  bubFlash === 'ok'
                    ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30'
                    : bubFlash === 'bad'
                      ? 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/30'
                      : 'border-[#BDC9C6]/70 bg-white dark:border-[#3E4947] dark:bg-[#171D1C]'
                }`}
              >
                <div className="mb-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => speakNepali(bubRound.speakTextNe, 'bub_nepali', true)}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl bg-[#005F56]/10 px-3 text-xs font-bold text-[#005F56] dark:bg-[#7DD6C9]/15 dark:text-[#7DD6C9]"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>{tr('नेपालीमा सुन्नुहोस्', 'Nepali Audio', 'نیپالی آواز')}</span>
                  </button>
                </div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#45645F] dark:text-[#ABCDC7]">
                  {bubRound.op === '×'
                    ? tr('२ बबल गुणन (×) गरी बनाउनुहोस्', 'Pick 2 Bubbles to MULTIPLY (×)', '۲ نمبر ضرب کر کے بنائیں')
                    : tr('२ बबल जोडेर (+) बनाउनुहोस्', 'Pick 2 Bubbles to ADD (+)', '۲ نمبر جمع کر کے بنائیں')}
                </p>
                <p className="mt-1 font-mono-num text-4xl font-extrabold text-[#005F56] dark:text-[#7DD6C9]">
                  Target = {bubRound.target}
                </p>

                <div className="mt-5 grid grid-cols-3 gap-2.5">
                  {bubRound.tiles.map((num, idx) => {
                    const selected = bubPicked.includes(idx);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => pickBubbleTile(idx)}
                        className={`min-h-[60px] rounded-2xl border-2 font-mono-num text-2xl font-extrabold transition ${
                          selected
                            ? 'border-[#005F56] bg-[#005F56] text-white dark:border-[#7DD6C9] dark:bg-[#7DD6C9] dark:text-[#003732]'
                            : 'border-[#BDC9C6] bg-[#F6FAF8] text-[#181C1B] hover:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-white'
                        }`}
                      >
                        {num}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {bubPhase === 'GAME_OVER' && (
            <div className="mx-auto max-w-md py-6 text-center space-y-4">
              <Trophy className="mx-auto h-12 w-12 text-amber-500" />
              <h2 className="font-display text-2xl font-bold text-[#181C1B] dark:text-white">
                {tr('ग्रिड च्याम्पियन!', 'Bubble Round Complete!', 'راؤنڈ مکمل!')}
              </h2>
              <p className="font-mono-num text-4xl font-extrabold text-[#005F56] dark:text-[#7DD6C9]">
                {bubScore} {tr('अङ्क', 'Points', 'پوائنٹس')} · {bubSolved} {tr('सही', 'Solved', 'حل')}
              </p>
              <button
                type="button"
                onClick={startBubbleGrid}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#005F56] px-5 py-2.5 text-sm font-bold text-white dark:bg-[#7DD6C9] dark:text-[#003732]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{tr('फेरि खेल्नुहोस्', 'Play Again', 'دوبارہ کھیلیں')}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* GAME 1 STAGE: MATH ROCKET BLASTER                                     */}
      {/* ===================================================================== */}
      {activeGame === 'math-rocket' && (
        <div className="mss-glass-card rounded-3xl p-5 sm:p-6">
          {mathPhase === 'TITLE_MENU' && (
            <div className="mx-auto max-w-md py-6 text-center space-y-4">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-[#C7EAE3] text-[#005F56] dark:bg-[#2F4F4A] dark:text-[#7DD6C9]">
                <Rocket className="h-8 w-8" />
              </div>
              <h2 className="font-display text-2xl font-bold text-[#181C1B] dark:text-white">
                {tr('गणित रकेट दौड', 'Math Rocket Blaster', 'ریاضی راکٹ گیم')}
              </h2>
              <p className="text-sm text-[#3E4947] dark:text-[#BDC9C6]">
                {tr(
                  `कक्षा ${toNepaliDigits(grade)} का प्रश्नहरू ४५ सेकेन्डमा सही मिलाएर रकेटलाई अन्तरिक्षमा पुर्‍याउनुहोस्!`,
                  `Solve Grade ${grade} math challenges in 45 seconds to launch your rocket into space!`,
                  `۴۵ سیکنڈ میں درست جواب دیں اور راکٹ کو اوپر لے جائیں!`
                )}
              </p>
              <button
                type="button"
                onClick={startMathRocket}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-[#005F56] px-7 py-3 text-sm font-bold text-white hover:bg-[#004A43] dark:bg-[#7DD6C9] dark:text-[#003732]"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>{tr('खेल सुरु गर्नुहोस्', 'Launch Mission', 'شروع کریں')}</span>
              </button>
            </div>
          )}

          {mathPhase === 'PLAYING' && (
            <div className="space-y-5">
              {/* HUD Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#F1F4F2] px-4 py-3 dark:bg-[#1C201F]">
                <span className="inline-flex items-center gap-1.5 font-mono-num text-sm font-bold text-[#005F56] dark:text-[#7DD6C9]">
                  <Trophy className="h-4 w-4" />
                  {mathScore}
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono-num text-sm font-bold text-[#844229] dark:text-[#FFB59C]">
                  <Flame className="h-4 w-4" />
                  {mathStreak}x {tr('स्ट्रिक', 'Streak', 'سلسلہ')}
                </span>
                <span className={`inline-flex items-center gap-1.5 font-mono-num text-sm font-bold ${mathTime <= 10 ? 'text-rose-600' : 'text-[#181C1B] dark:text-white'}`}>
                  <Timer className="h-4 w-4" />
                  {mathTime}s
                </span>
              </div>

              {/* Rocket Altitude Progress */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold text-[#45645F] dark:text-[#ABCDC7]">
                  <span>{tr('रकेट उचाइ', 'Rocket Altitude', 'راکٹ کی بلندی')}</span>
                  <span className="font-mono-num">{Math.min(100, Math.round((mathScore / 150) * 100))}%</span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-[#EBEFED] dark:bg-[#262B2A]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#005F56] via-emerald-500 to-amber-400 transition-all duration-300"
                    style={{ width: `${Math.min(100, Math.max(6, Math.round((mathScore / 150) * 100)))}%` }}
                  />
                </div>
              </div>

              {/* Question Stage */}
              <div
                className={`rounded-3xl border-2 p-6 text-center transition ${
                  mathFeedback === 'ok'
                    ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30'
                    : mathFeedback === 'bad'
                      ? 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/30'
                      : 'border-[#BDC9C6]/70 bg-white dark:border-[#3E4947] dark:bg-[#171D1C]'
                }`}
              >
                <p className="font-mono-num text-3xl sm:text-5xl font-extrabold text-[#181C1B] dark:text-white">
                  {mathQ.prompt}
                </p>
                <div className="mt-6 grid grid-cols-2 gap-3 max-w-lg mx-auto">
                  {mathQ.options.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => answerMath(opt)}
                      className="min-h-[58px] rounded-2xl border border-[#BDC9C6] bg-[#F6FAF8] font-mono-num text-2xl font-bold text-[#005F56] transition hover:border-[#005F56] hover:bg-[#C7EAE3]/50 active:scale-[0.98] dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-[#7DD6C9]"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {mathPhase === 'GAME_OVER' && (
            <div className="mx-auto max-w-md py-6 text-center space-y-4">
              <Trophy className="mx-auto h-12 w-12 text-amber-500" />
              <h2 className="font-display text-2xl font-bold text-[#181C1B] dark:text-white">
                {tr('मिसन पूरा भयो!', 'Mission Complete!', 'مشن مکمل!')}
              </h2>
              <p className="font-mono-num text-4xl font-extrabold text-[#005F56] dark:text-[#7DD6C9]">
                {mathScore} {tr('अङ्क', 'Points', 'پوائنٹس')}
              </p>
              <div className="flex justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={startMathRocket}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#005F56] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#004A43] dark:bg-[#7DD6C9] dark:text-[#003732]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>{tr('फेरि खेल्नुहोस्', 'Play Again', 'دوبارہ کھیلیں')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveGame('hub')}
                  className="min-h-[44px] rounded-xl border border-[#BDC9C6] px-4 py-2.5 text-sm font-semibold text-[#3E4947] dark:border-[#3E4947] dark:text-[#BDC9C6]"
                >
                  {tr('अर्को खेल', 'More Games', 'دیگر گیمز')}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* GAME 2 STAGE: TYPING METEOR SPORT                                     */}
      {/* ===================================================================== */}
      {activeGame === 'typing-meteor' && (
        <div className="mss-glass-card rounded-3xl p-5 sm:p-6">
          {meteorPhase === 'TITLE_MENU' && (
            <div className="mx-auto max-w-md py-6 text-center space-y-4">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-[#FFECE6] text-[#844229] dark:bg-[#844229]/30 dark:text-[#FFB59C]">
                <Keyboard className="h-8 w-8" />
              </div>
              <h2 className="font-display text-2xl font-bold text-[#181C1B] dark:text-white">
                {tr('टाइपिङ उल्का खेल', 'Typing Meteor Sport', 'ٹائپنگ میٹیور گیم')}
              </h2>
              <p className="text-sm text-[#3E4947] dark:text-[#BDC9C6]">
                {tr(
                  'आकाशबाट झर्दै गरेका शब्दहरू छिटो टाइप गरेर उल्का फोड्नुहोस् र आफ्नो टाइपिङ स्पीड बढाउनुहोस्!',
                  'Type falling words fast to shatter meteors before they reach the base — great for real typing speed!',
                  'گرتے الفاظ تیزی سے ٹائپ کریں اور اپنی ٹائپنگ اسپیڈ بہتر بنائیں!'
                )}
              </p>
              <button
                type="button"
                onClick={startMeteorGame}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-[#844229] px-7 py-3 text-sm font-bold text-white hover:bg-[#6E3621] dark:bg-[#FFB59C] dark:text-[#4D1F0D]"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>{tr('खेल सुरु गर्नुहोस्', 'Start Typing Sport', 'شروع کریں')}</span>
              </button>
            </div>
          )}

          {meteorPhase === 'PLAYING' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#F1F4F2] px-4 py-2.5 dark:bg-[#1C201F]">
                <span className="font-mono-num text-sm font-bold text-[#005F56] dark:text-[#7DD6C9]">
                  Score: {meteorScore} · Words: {meteorZapped}
                </span>
                <span className="inline-flex items-center gap-1 text-rose-600">
                  {[0, 1, 2].map((i) => (
                    <Heart
                      key={i}
                      className={`h-4 w-4 ${i < meteorLives ? 'fill-rose-500 text-rose-500' : 'text-slate-300 dark:text-slate-600'}`}
                    />
                  ))}
                </span>
              </div>

              {/* Animated Night Sky Arena */}
              <div className="relative h-[300px] sm:h-[340px] w-full overflow-hidden rounded-2xl border border-[#005F56]/30 bg-gradient-to-b from-[#09181A] via-[#0F2A2E] to-[#143D39]">
                {meteors.map((m) => {
                  const isPrefixMatch =
                    meteorInput.trim().length > 0 &&
                    m.word.toLowerCase().startsWith(meteorInput.trim().toLowerCase());
                  return (
                    <div
                      key={m.id}
                      style={{ left: `${m.xPct}%`, top: `${m.yPct}%` }}
                      className={`absolute -translate-x-1/2 rounded-xl border px-3 py-1.5 font-mono-num text-sm sm:text-base font-extrabold shadow-lg transition-colors ${
                        isPrefixMatch
                          ? 'border-amber-300 bg-amber-400 text-slate-950 scale-105'
                          : 'border-[#7DD6C9]/60 bg-[#005F56]/90 text-white'
                      }`}
                    >
                      {m.word}
                    </div>
                  );
                })}
                <div className="absolute inset-x-0 bottom-0 h-2 bg-gradient-to-r from-emerald-400 via-[#7DD6C9] to-amber-400" />
              </div>

              <div className="flex items-center gap-2">
                <input
                  ref={meteorInputRef}
                  type="text"
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={meteorInput}
                  onChange={(e) => handleMeteorType(e.target.value)}
                  placeholder={tr('झरेको शब्द यहाँ टाइप गर्नुहोस्...', 'Type any falling word here...', 'لفظ یہاں ٹائپ کریں...')}
                  className="w-full min-h-[48px] rounded-2xl border-2 border-[#005F56] bg-white px-4 py-2.5 font-mono-num text-base font-bold text-[#181C1B] outline-none dark:border-[#7DD6C9] dark:bg-[#1C2120] dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setMeteorPhase('GAME_OVER')}
                  className="min-h-[48px] shrink-0 rounded-2xl border border-[#BDC9C6] px-4 text-xs font-bold text-[#3E4947] dark:border-[#3E4947] dark:text-[#BDC9C6]"
                >
                  {tr('रोक्नुहोस्', 'Stop', 'روکیں')}
                </button>
              </div>
            </div>
          )}

          {meteorPhase === 'GAME_OVER' && (
            <div className="mx-auto max-w-md py-6 text-center space-y-4">
              <Trophy className="mx-auto h-12 w-12 text-amber-500" />
              <h2 className="font-display text-2xl font-bold text-[#181C1B] dark:text-white">
                {tr('उल्का खेल सकियो!', 'Meteor Round Finished!', 'راؤنڈ مکمل!')}
              </h2>
              <p className="font-mono-num text-3xl font-extrabold text-[#005F56] dark:text-[#7DD6C9]">
                {meteorScore} pts · {meteorZapped} {tr('शब्द', 'Words', 'الفاظ')}
              </p>
              <div className="flex justify-center gap-3">
                <button
                  type="button"
                  onClick={startMeteorGame}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#005F56] px-5 py-2.5 text-sm font-bold text-white dark:bg-[#7DD6C9] dark:text-[#003732]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>{tr('फेरि खेल्नुहोस्', 'Play Again', 'دوبارہ کھیلیں')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveGame('hub')}
                  className="min-h-[44px] rounded-xl border border-[#BDC9C6] px-4 py-2.5 text-sm font-semibold text-[#3E4947] dark:border-[#3E4947] dark:text-[#BDC9C6]"
                >
                  {tr('अर्को खेल', 'More Games', 'دیگر گیمز')}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* GAME 3 STAGE: MEMORY FLIP ARENA                                       */}
      {/* ===================================================================== */}
      {activeGame === 'memory-flip' && (
        <div className="mss-glass-card rounded-3xl p-5 sm:p-6 space-y-4">
          {memPhase === 'TITLE_MENU' && (
            <div className="mx-auto max-w-lg py-4 text-center space-y-4">
              <h2 className="font-display text-2xl font-bold text-[#181C1B] dark:text-white">
                {tr('स्मरण कार्ड खेल — विषय छान्नुहोस्', 'Memory Flip Arena — Pick a Board', 'میموری کارڈ — موضوع منتخب کریں')}
              </h2>
              <div className="grid grid-cols-2 gap-3">
                {(Object.keys(MEMORY_THEMES) as Array<keyof typeof MEMORY_THEMES>).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => startMemoryGame(key)}
                    className="rounded-2xl border border-[#BDC9C6] bg-[#F6FAF8] p-4 text-center font-bold text-[#181C1B] transition hover:border-[#005F56] hover:bg-[#C7EAE3]/40 dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-white"
                  >
                    <span className="block text-2xl">{MEMORY_THEMES[key].pairs[0].symbol}</span>
                    <span className="mt-1.5 block text-sm">
                      {isNe ? MEMORY_THEMES[key].titleNe : MEMORY_THEMES[key].titleEn}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {memPhase === 'PLAYING' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-2xl bg-[#F1F4F2] px-4 py-2.5 text-xs sm:text-sm font-bold dark:bg-[#1C201F]">
                <span className="font-mono-num text-[#005F56] dark:text-[#7DD6C9]">
                  {tr('चाल', 'Moves', 'چالیں')}: {memMoves}
                </span>
                <span className="font-mono-num text-[#844229] dark:text-[#FFB59C]">
                  {memSec}s
                </span>
                <button
                  type="button"
                  onClick={() => startMemoryGame(memTheme)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#005F56] hover:underline dark:text-[#7DD6C9]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {tr('रिसेट', 'Reset', 'ری سیٹ')}
                </button>
              </div>

              <div className="mx-auto grid max-w-xl grid-cols-4 gap-2.5 sm:gap-3">
                {memCards.map((card, idx) => {
                  const open = card.flipped || card.matched;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => flipMemoryCard(idx)}
                      className={`flex aspect-square flex-col items-center justify-center rounded-2xl border-2 p-2 transition-all duration-200 ${
                        card.matched
                          ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40'
                          : open
                            ? 'border-[#005F56] bg-white dark:border-[#7DD6C9] dark:bg-[#1C2120]'
                            : 'border-[#005F56]/30 bg-[#005F56] text-white hover:bg-[#0D7A6F] dark:bg-[#2F4F4A]'
                      }`}
                    >
                      {open ? (
                        <>
                          <span className="text-2xl sm:text-3xl">{card.symbol}</span>
                          <span className="mt-1 truncate max-w-full text-[10px] font-bold text-[#3E4947] dark:text-[#BDC9C6]">
                            {card.label}
                          </span>
                        </>
                      ) : (
                        <Sparkles className="h-6 w-6 text-[#ACFFF2]/80" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {memPhase === 'GAME_OVER' && (
            <div className="mx-auto max-w-md py-6 text-center space-y-4">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
              <h2 className="font-display text-2xl font-bold text-[#181C1B] dark:text-white">
                {tr('सबै जोडी मिल्यो!', 'All Pairs Matched!', 'تمام جوڑے مل گئے!')}
              </h2>
              <p className="font-mono-num text-sm font-bold text-[#3E4947] dark:text-[#BDC9C6]">
                {memMoves} {tr('चाल', 'Moves', 'چالیں')} · {memSec}s
              </p>
              <div className="flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => startMemoryGame(memTheme)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#005F56] px-5 py-2.5 text-sm font-bold text-white dark:bg-[#7DD6C9] dark:text-[#003732]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>{tr('फेरि खेल्नुहोस्', 'Play Again', 'دوبارہ کھیلیں')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMemPhase('TITLE_MENU')}
                  className="min-h-[44px] rounded-xl border border-[#BDC9C6] px-4 py-2.5 text-sm font-semibold text-[#3E4947] dark:border-[#3E4947] dark:text-[#BDC9C6]"
                >
                  {tr('विषय बदल्नुहोस्', 'Switch Board', 'موضوع بدلیں')}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* GAME 4 STAGE: WORD SCRAMBLE SPRINT                                    */}
      {/* ===================================================================== */}
      {activeGame === 'word-sprint' && (
        <div className="mss-glass-card rounded-3xl p-5 sm:p-6">
          {wordPhase === 'TITLE_MENU' && (
            <div className="mx-auto max-w-md py-6 text-center space-y-4">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-sky-100 text-sky-700 dark:bg-sky-900/35 dark:text-sky-300">
                <Sparkles className="h-8 w-8" />
              </div>
              <h2 className="font-display text-2xl font-bold text-[#181C1B] dark:text-white">
                {tr('शब्द मिलान खेल', 'Word Scramble Sprint', 'الفاظ پزل گیم')}
              </h2>
              <p className="text-sm text-[#3E4947] dark:text-[#BDC9C6]">
                {tr(
                  'छरिएका अक्षरहरू क्रममा थिचेर ६ वटा सही अङ्ग्रेजी शब्द बनाउनुहोस्।',
                  'Tap shuffled letter tiles in the right order to build 6 School, Sports & Science words.',
                  'بکھرے ہوئے حروف کو درست ترتیب دے کر ۶ الفاظ بنائیں۔'
                )}
              </p>
              <button
                type="button"
                onClick={startWordSprint}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-[#005F56] px-7 py-3 text-sm font-bold text-white dark:bg-[#7DD6C9] dark:text-[#003732]"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>{tr('खेल सुरु गर्नुहोस्', 'Start Word Sprint', 'شروع کریں')}</span>
              </button>
            </div>
          )}

          {wordPhase === 'PLAYING' && wordList[wordIdx] && (
            <div className="mx-auto max-w-xl space-y-5 text-center">
              <div className="flex items-center justify-between rounded-2xl bg-[#F1F4F2] px-4 py-2.5 text-xs sm:text-sm font-bold dark:bg-[#1C201F]">
                <span className="font-mono-num text-[#005F56] dark:text-[#7DD6C9]">
                  Word {wordIdx + 1} / {wordList.length}
                </span>
                <span className="font-mono-num text-[#844229] dark:text-[#FFB59C]">
                  Score: {wordScore}
                </span>
              </div>

              <div className="rounded-2xl border border-[#BDC9C6]/70 bg-white p-5 dark:border-[#3E4947] dark:bg-[#171D1C]">
                <p className="text-xs font-semibold text-[#45645F] dark:text-[#ABCDC7]">
                  {isNe ? wordList[wordIdx].hintNe : wordList[wordIdx].hintEn}
                </p>

                {/* Answer Slots */}
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  {wordList[wordIdx].word.split('').map((_, slotIdx) => {
                    const filled = wordBuilt[slotIdx];
                    return (
                      <div
                        key={slotIdx}
                        className={`flex h-12 w-11 sm:h-14 sm:w-12 items-center justify-center rounded-xl border-2 font-mono-num text-xl sm:text-2xl font-extrabold ${
                          filled
                            ? 'border-[#005F56] bg-[#C7EAE3]/45 text-[#005F56] dark:border-[#7DD6C9] dark:bg-[#2F4F4A] dark:text-[#ACFFF2]'
                            : 'border-dashed border-[#BDC9C6] bg-[#F6FAF8] text-transparent dark:border-[#3E4947] dark:bg-[#1C2120]'
                        }`}
                      >
                        {filled ? filled.ch : '_'}
                      </div>
                    );
                  })}
                </div>

                {/* Shuffled Tiles */}
                <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                  {wordPoolTiles.map((tile) => (
                    <button
                      key={tile.id}
                      type="button"
                      disabled={tile.used}
                      onClick={() => pickScrambleTile(tile.id)}
                      className={`h-12 min-w-[44px] rounded-xl border px-3 font-mono-num text-lg font-extrabold transition ${
                        tile.used
                          ? 'border-transparent bg-slate-200/60 text-slate-400 opacity-40 dark:bg-slate-800'
                          : 'border-[#005F56]/40 bg-white text-[#181C1B] shadow-xs hover:bg-[#005F56] hover:text-white dark:border-[#7DD6C9]/40 dark:bg-[#262B2A] dark:text-white'
                      }`}
                    >
                      {tile.ch}
                    </button>
                  ))}
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={removeLastScrambleTile}
                    disabled={wordBuilt.length === 0}
                    className="min-h-[38px] rounded-xl border border-[#BDC9C6] px-3.5 text-xs font-bold text-[#3E4947] disabled:opacity-40 dark:border-[#3E4947] dark:text-[#BDC9C6]"
                  >
                    ← {tr('मेटाउनुहोस्', 'Undo', 'واپس')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setWordShowHint(true)}
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-3.5 text-xs font-bold text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300"
                  >
                    <Lightbulb className="h-3.5 w-3.5" />
                    <span>
                      {wordShowHint
                        ? `${tr('पहिलो अक्षर', 'Starts with', 'پہلا حرف')}: ${wordList[wordIdx].word[0]}`
                        : tr('सङ्केत (Hint)', 'Hint', 'اشارہ')}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {wordPhase === 'GAME_OVER' && (
            <div className="mx-auto max-w-md py-6 text-center space-y-4">
              <Trophy className="mx-auto h-12 w-12 text-amber-500" />
              <h2 className="font-display text-2xl font-bold text-[#181C1B] dark:text-white">
                {tr('शब्द च्याम्पियन!', 'Word Champion!', 'الفاظ چیمپئن!')}
              </h2>
              <p className="font-mono-num text-3xl font-extrabold text-[#005F56] dark:text-[#7DD6C9]">
                {wordScore} {tr('अङ्क', 'Points', 'پوائنٹس')}
              </p>
              <button
                type="button"
                onClick={startWordSprint}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#005F56] px-5 py-2.5 text-sm font-bold text-white dark:bg-[#7DD6C9] dark:text-[#003732]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{tr('फेरि खेल्नुहोस्', 'Play Again', 'دوبارہ کھیلیں')}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* GAME 5 STAGE: SPORTS & NEPAL GK ARENA                                 */}
      {/* ===================================================================== */}
      {activeGame === 'sports-quiz' && (
        <div className="mss-glass-card rounded-3xl p-5 sm:p-6">
          {quizPhase === 'TITLE_MENU' && (
            <div className="mx-auto max-w-md py-6 text-center space-y-4">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-100 text-emerald-700 dark:bg-emerald-900/35 dark:text-emerald-300">
                <Trophy className="h-8 w-8" />
              </div>
              <h2 className="font-display text-2xl font-bold text-[#181C1B] dark:text-white">
                {tr('खेलकूद र नेपाल क्विज च्याम्पियनसिप', 'Sports & Nepal GK Championship', 'کھیل کود اور نیپال کوئز')}
              </h2>
              <p className="text-sm text-[#3E4947] dark:text-[#BDC9C6]">
                {tr(
                  '८ प्रश्न · ३ जीवन · हरेक प्रश्नमा १५ सेकेन्ड — छिटो सही उत्तर दिएर सुनौलो ट्रफी जित्नुहोस्!',
                  '8 rapid-fire questions · 3 lives · 15 seconds each — answer fast for bonus points!',
                  '۸ سوالات · ۳ مواقع · ہر سوال کے لیے ۱۵ سیکنڈ!'
                )}
              </p>
              <button
                type="button"
                onClick={startSportsQuiz}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-[#005F56] px-7 py-3 text-sm font-bold text-white dark:bg-[#7DD6C9] dark:text-[#003732]"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>{tr('क्विज सुरु गर्नुहोस्', 'Start Championship', 'شروع کریں')}</span>
              </button>
            </div>
          )}

          {quizPhase === 'PLAYING' && quizQuestions[quizIdx] && (
            <div className="mx-auto max-w-2xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#F1F4F2] px-4 py-2.5 text-xs sm:text-sm font-bold dark:bg-[#1C201F]">
                <span className="font-mono-num text-[#005F56] dark:text-[#7DD6C9]">
                  Q {quizIdx + 1} / {quizQuestions.length} · {quizQuestions[quizIdx].category}
                </span>
                <span className="font-mono-num text-[#844229] dark:text-[#FFB59C]">
                  {quizScore} pts · {quizSecLeft}s
                </span>
                <span className="inline-flex items-center gap-1">
                  {[0, 1, 2].map((i) => (
                    <Heart
                      key={i}
                      className={`h-4 w-4 ${i < quizLives ? 'fill-rose-500 text-rose-500' : 'text-slate-300 dark:text-slate-600'}`}
                    />
                  ))}
                </span>
              </div>

              <div className="rounded-2xl border border-[#BDC9C6]/70 bg-white p-5 dark:border-[#3E4947] dark:bg-[#171D1C]">
                <h3 className="font-display text-lg sm:text-xl font-bold text-[#181C1B] dark:text-white">
                  {isNe ? quizQuestions[quizIdx].qNe : quizQuestions[quizIdx].qEn}
                </h3>
                <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {(isNe ? quizQuestions[quizIdx].optionsNe : quizQuestions[quizIdx].optionsEn).map(
                    (opt, idx) => {
                      const answered = quizChosen !== null;
                      const isCorrect = idx === quizQuestions[quizIdx].correctIndex;
                      const isPicked = idx === quizChosen;
                      let cls =
                        'border-[#BDC9C6] bg-[#F6FAF8] text-[#181C1B] hover:border-[#005F56] dark:border-[#3E4947] dark:bg-[#1C2120] dark:text-white';
                      if (answered) {
                        if (isCorrect) {
                          cls = 'border-emerald-500 bg-emerald-100 text-emerald-950 font-bold dark:bg-emerald-900/50 dark:text-emerald-100';
                        } else if (isPicked) {
                          cls = 'border-rose-500 bg-rose-100 text-rose-950 dark:bg-rose-900/40 dark:text-rose-200';
                        }
                      }
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={answered}
                          onClick={() => answerSportsQuiz(idx)}
                          className={`min-h-[48px] rounded-2xl border px-4 py-3 text-left text-sm font-semibold transition ${cls}`}
                        >
                          {String.fromCharCode(65 + idx)}. {opt}
                        </button>
                      );
                    }
                  )}
                </div>
              </div>
            </div>
          )}

          {quizPhase === 'GAME_OVER' && (
            <div className="mx-auto max-w-md py-6 text-center space-y-4">
              <Trophy className="mx-auto h-12 w-12 text-amber-500" />
              <h2 className="font-display text-2xl font-bold text-[#181C1B] dark:text-white">
                {tr('क्विज नतिजा!', 'Championship Result!', 'کوئز نتیجہ!')}
              </h2>
              <p className="font-mono-num text-3xl font-extrabold text-[#005F56] dark:text-[#7DD6C9]">
                {quizScore} {tr('अङ्क', 'Points', 'پوائنٹس')}
              </p>
              <button
                type="button"
                onClick={startSportsQuiz}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#005F56] px-5 py-2.5 text-sm font-bold text-white dark:bg-[#7DD6C9] dark:text-[#003732]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{tr('फेरि खेल्नुहोस्', 'Play Again', 'دوبارہ کھیلیں')}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
