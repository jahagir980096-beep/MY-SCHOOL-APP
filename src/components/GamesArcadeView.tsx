import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Brain,
  CheckCircle2,
  Flame,
  Gamepad2,
  Heart,
  Keyboard,
  Lightbulb,
  Play,
  Rocket,
  RotateCcw,
  Sparkles,
  Star,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import { toNepaliDigits } from '../lib/nepalDateUtils';

type GameId = 'hub' | 'math-rocket' | 'typing-meteor' | 'memory-flip' | 'word-sprint' | 'sports-quiz';
type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'GAME_OVER';

interface ArcadeStats {
  totalStars: number;
  bestScores: Record<Exclude<GameId, 'hub'>, number>;
  gamesPlayed: number;
}

const DEFAULT_STATS: ArcadeStats = {
  totalStars: 0,
  bestScores: {
    'math-rocket': 0,
    'typing-meteor': 0,
    'memory-flip': 0,
    'word-sprint': 0,
    'sports-quiz': 0,
  },
  gamesPlayed: 0,
};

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
  const { activeClassroom, activeStudent, preferredLanguage } = useSchool();
  const isNe = preferredLanguage === 'ne';
  const isUr = preferredLanguage === 'ur';
  const tr = (ne: string, en: string, ur: string) => (isUr ? ur : isNe ? ne : en);

  const grade = activeClassroom?.gradeNumber || 1;
  const [activeGame, setActiveGame] = useState<GameId>('hub');
  const [muted, setMuted] = useState(false);
  const [stats, setStats] = useState<ArcadeStats>(() => loadArcadeStats(activeStudent?.id));

  useEffect(() => {
    setStats(loadArcadeStats(activeStudent?.id));
  }, [activeStudent?.id]);

  const toggleMute = () => {
    setMuted((prev) => {
      const next = !prev;
      sfx.muted = next;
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

  const gameCards: Array<{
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

  return (
    <div className="mx-auto w-full max-w-6xl min-w-0 space-y-5 animate-fade-slide">
      {/* Top Compact Arcade Header */}
      <div className="mss-emerald-hero rounded-3xl p-4 sm:p-5 text-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {activeGame !== 'hub' ? (
              <button
                type="button"
                onClick={() => setActiveGame('hub')}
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
                {tr('खेलकूद र स्मार्ट एरिना', 'Kids Games & Sports Arena', 'کھیل کود اور سمارٹ ارینا')}
              </h1>
              <p className="text-xs text-[#C7EAE3] truncate">
                {tr(
                  `कक्षा ${toNepaliDigits(grade)} अनुसार ५ अफलाइन खेल · आवाज र स्कोर सहित`,
                  `5 offline interactive games calibrated for Class ${grade} · Web Audio FX & Stars`,
                  `کلاس ${grade} کے لیے ۵ آف لائن تعلیمی اور اسپورٹس گیمز`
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

      {/* HUB VIEW: 5 GAMES GRID */}
      {activeGame === 'hub' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {gameCards.map((g) => (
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
                <h2 className="mt-4 font-display text-lg font-bold text-[#181C1B] dark:text-white">
                  {tr(g.titleNe, g.titleEn, g.titleUr)}
                </h2>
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
