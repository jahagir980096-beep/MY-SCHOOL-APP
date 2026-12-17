import React, { useEffect, useRef, useState } from 'react';
import {
  Blocks,
  Code2,
  Globe,
  Play,
  RotateCcw,
  Sparkles,
  Terminal,
  Trash2,
  Undo2,
} from 'lucide-react';
import type { ComputerLang } from '../../lib/computerCurriculumTypes';

interface CodingPlaygroundLabProps {
  lang: ComputerLang;
  grade: number;
}

type StudioMode = 'blocks' | 'web' | 'python';

type TurtleBlockType = 'forward' | 'right90' | 'left90' | 'right60' | 'right144' | 'color';

interface TurtleBlock {
  id: number;
  type: TurtleBlockType;
  labelNe: string;
  labelEn: string;
  value?: number | string;
  colorCls: string;
}

const TURTLE_PALETTE = ['#005F56', '#E11D48', '#2563EB', '#D97706', '#7C3AED', '#059669'];

const BLOCK_TEMPLATES: Omit<TurtleBlock, 'id'>[] = [
  { type: 'forward', labelNe: 'अगाडि ६० कदम', labelEn: 'Move Forward 60', value: 60, colorCls: 'bg-emerald-600 text-white' },
  { type: 'right90', labelNe: 'दायाँ ९०° घुम्नुहोस्', labelEn: 'Turn Right 90°', value: 90, colorCls: 'bg-sky-600 text-white' },
  { type: 'left90', labelNe: 'बायाँ ९०° घुम्नुहोस्', labelEn: 'Turn Left 90°', value: -90, colorCls: 'bg-indigo-600 text-white' },
  { type: 'right60', labelNe: 'दायाँ ६०° घुम्नुहोस्', labelEn: 'Turn Right 60°', value: 60, colorCls: 'bg-violet-600 text-white' },
  { type: 'right144', labelNe: 'तारा कोण १४४°', labelEn: 'Star Angle 144°', value: 144, colorCls: 'bg-amber-600 text-white' },
  { type: 'color', labelNe: 'रङ बदल्नुहोस्', labelEn: 'Next Pen Color', colorCls: 'bg-rose-600 text-white' },
];

const WEB_TEMPLATES: Array<{ id: string; titleNe: string; titleEn: string; html: string }> = [
  {
    id: 'card',
    titleNe: 'मेरो स्मार्ट कार्ड',
    titleEn: 'My Student Card',
    html: `<style>
  body { font-family: sans-serif; background: #F0FAF7; padding: 20px; display: flex; justify-content: center; }
  .card { background: white; border: 2px solid #005F56; border-radius: 18px; padding: 20px; width: 290px; text-align: center; box-shadow: 0 10px 24px rgba(0,95,86,0.12); }
  .badge { display: inline-block; background: #005F56; color: white; padding: 4px 12px; border-radius: 99px; font-size: 12px; font-weight: bold; }
  h2 { color: #005F56; margin: 12px 0 6px; }
  p { color: #3E4947; font-size: 14px; margin: 4px 0; }
</style>
<div class="card">
  <span class="badge">MY SMART SCHOOL NEPAL</span>
  <h2>Namaste Coder!</h2>
  <p>I am learning HTML & CSS Coding.</p>
  <p><strong>Goal:</strong> Build Awesome Web Pages</p>
</div>`,
  },
  {
    id: 'nepal',
    titleNe: 'नेपाल ब्यानर',
    titleEn: 'Nepal Banner',
    html: `<style>
  body { font-family: sans-serif; margin: 0; padding: 20px; background: linear-gradient(135deg, #003893, #DC143C); color: white; text-align: center; min-height: 220px; }
  .box { background: rgba(255,255,255,0.14); border: 1px solid rgba(255,255,255,0.35); border-radius: 16px; padding: 18px; max-width: 340px; margin: 10px auto; }
  h1 { margin: 0; font-size: 24px; }
  p { margin: 8px 0 0; font-size: 14px; }
</style>
<div class="box">
  <h1>🏔️ Beautiful Nepal</h1>
  <p>Land of Sagarmatha, Rivers & Bright Students!</p>
</div>`,
  },
  {
    id: 'grid',
    titleNe: 'रङ्गीन विषय ग्रिड',
    titleEn: 'Color Subject Grid',
    html: `<style>
  body { font-family: sans-serif; background: #F8FAFC; padding: 16px; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .tile { padding: 16px; border-radius: 14px; color: white; font-weight: bold; text-align: center; }
</style>
<div class="grid">
  <div class="tile" style="background:#005F56">💻 Coding</div>
  <div class="tile" style="background:#2563EB">🔬 Science</div>
  <div class="tile" style="background:#D97706">📐 Math</div>
  <div class="tile" style="background:#844229">📚 Reading</div>
</div>`,
  },
];

const PYTHON_MISSIONS: Array<{ id: string; titleNe: string; titleEn: string; code: string }> = [
  {
    id: 'hello',
    titleNe: '१. नमस्ते र हिसाब',
    titleEn: '1. Hello & Math',
    code: `school = "My Smart School Nepal"
grade = 5
marks = 45 + 48
print("Welcome to", school)
print("Grade:", grade)
print("Total Marks:", marks)`,
  },
  {
    id: 'table',
    titleNe: '२. गुणा तालिका Loop',
    titleEn: '2. Multiplication Loop',
    code: `num = 7
print("Table of", num)
for i in range(1, 6):
    print(num, "x", i, "=", num * i)`,
  },
  {
    id: 'pattern',
    titleNe: '३. तारा पिरामिड',
    titleEn: '3. Star Pyramid',
    code: `for row in range(1, 6):
    print("*" * row)`,
  },
  {
    id: 'evenodd',
    titleNe: '४. जोडी / बिजोडी जाँच',
    titleEn: '4. Even / Odd Check',
    code: `for n in range(1, 7):
    if n % 2 == 0:
        print(n, "is EVEN")
    else:
        print(n, "is ODD")`,
  },
];

// Safe, deterministic mini-Python subset interpreter (zero eval / zero Function constructor!)
function runMiniPython(source: string): string[] {
  const output: string[] = [];
  const vars: Record<string, string | number> = {};
  const lines = source.replace(/\r\n/g, '\n').split('\n');

  const evalAtom = (raw: string): string | number => {
    const t = raw.trim();
    if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
      return t.slice(1, -1);
    }
    if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t);
    if (Object.prototype.hasOwnProperty.call(vars, t)) return vars[t];
    return t;
  };

  const evalExpr = (raw: string): string | number => {
    const t = raw.trim();
    // String repeat: "*" * row
    const strRepeat = t.match(/^["']([^"']*)["']\s*\*\s*([a-zA-Z_]\w*|\d+)$/);
    if (strRepeat) {
      const count = Math.max(0, Math.min(30, Number(evalAtom(strRepeat[2])) || 0));
      return strRepeat[1].repeat(count);
    }
    // Simple binary math: a op b
    const bin = t.match(/^([a-zA-Z_]\w*|-?\d+(?:\.\d+)?)\s*([+\-*/%])\s*([a-zA-Z_]\w*|-?\d+(?:\.\d+)?)$/);
    if (bin) {
      const left = evalAtom(bin[1]);
      const right = evalAtom(bin[3]);
      if (typeof left === 'number' && typeof right === 'number') {
        if (bin[2] === '+') return left + right;
        if (bin[2] === '-') return left - right;
        if (bin[2] === '*') return left * right;
        if (bin[2] === '/') return right === 0 ? 'DivisionByZero' : Number((left / right).toFixed(2));
        if (bin[2] === '%') return right === 0 ? 0 : left % right;
      }
      if (bin[2] === '+') return `${left}${right}`;
    }
    return evalAtom(t);
  };

  const splitArgs = (argStr: string): string[] => {
    const args: string[] = [];
    let curr = '';
    let quote: string | null = null;
    for (let i = 0; i < argStr.length; i++) {
      const ch = argStr[i];
      if ((ch === '"' || ch === "'") && !quote) {
        quote = ch;
        curr += ch;
      } else if (ch === quote) {
        quote = null;
        curr += ch;
      } else if (ch === ',' && !quote) {
        args.push(curr.trim());
        curr = '';
      } else {
        curr += ch;
      }
    }
    if (curr.trim()) args.push(curr.trim());
    return args;
  };

  const execSimpleLine = (line: string) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return;
    const printMatch = trimmed.match(/^print\((.*)\)$/);
    if (printMatch) {
      const parts = splitArgs(printMatch[1]).map((a) => String(evalExpr(a)));
      output.push(parts.join(' '));
      return;
    }
    const assignMatch = trimmed.match(/^([a-zA-Z_]\w*)\s*=\s*(.+)$/);
    if (assignMatch) {
      vars[assignMatch[1]] = evalExpr(assignMatch[2]);
    }
  };

  const evalCond = (cond: string): boolean => {
    const m = cond.trim().match(/^(.+?)\s*(==|!=|>=|<=|>|<)\s*(.+)$/);
    if (!m) return false;
    const left = evalExpr(m[1]);
    const right = evalExpr(m[3]);
    switch (m[2]) {
      case '==':
        return left == right;
      case '!=':
        return left != right;
      case '>':
        return Number(left) > Number(right);
      case '<':
        return Number(left) < Number(right);
      case '>=':
        return Number(left) >= Number(right);
      case '<=':
        return Number(left) <= Number(right);
      default:
        return false;
    }
  };

  const executeBlock = (blockLines: string[]) => {
    let i = 0;
    while (i < blockLines.length && output.length < 100) {
      const raw = blockLines[i];
      const trimmed = raw.trim();
      if (!trimmed || trimmed.startsWith('#')) {
        i++;
        continue;
      }

      const forMatch = trimmed.match(/^for\s+([a-zA-Z_]\w*)\s+in\s+range\(([^)]+)\)\s*:$/);
      if (forMatch) {
        const loopVar = forMatch[1];
        const rangeArgs = forMatch[2].split(',').map((a) => Number(evalExpr(a)));
        const start = rangeArgs.length === 1 ? 0 : rangeArgs[0] || 0;
        const end = rangeArgs.length === 1 ? rangeArgs[0] || 0 : rangeArgs[1] || 0;
        const step = rangeArgs.length >= 3 ? rangeArgs[2] || 1 : 1;
        const baseIndent = raw.search(/\S/);
        const body: string[] = [];
        i++;
        while (i < blockLines.length) {
          const next = blockLines[i];
          if (!next.trim()) {
            i++;
            continue;
          }
          const indent = next.search(/\S/);
          if (indent > baseIndent) {
            body.push(next.slice(baseIndent + 4));
            i++;
          } else {
            break;
          }
        }
        let guard = 0;
        for (let val = start; step > 0 ? val < end : val > end; val += step) {
          if (++guard > 30) break;
          vars[loopVar] = val;
          executeBlock(body);
        }
        continue;
      }

      const ifMatch = trimmed.match(/^if\s+(.+)\s*:$/);
      if (ifMatch) {
        const baseIndent = raw.search(/\S/);
        const ifBody: string[] = [];
        const elseBody: string[] = [];
        i++;
        while (i < blockLines.length) {
          const next = blockLines[i];
          if (!next.trim()) {
            i++;
            continue;
          }
          const indent = next.search(/\S/);
          if (indent > baseIndent) {
            ifBody.push(next.slice(baseIndent + 4));
            i++;
          } else {
            break;
          }
        }
        if (i < blockLines.length && blockLines[i].trim() === 'else:') {
          const elseIndent = blockLines[i].search(/\S/);
          i++;
          while (i < blockLines.length) {
            const next = blockLines[i];
            if (!next.trim()) {
              i++;
              continue;
            }
            const indent = next.search(/\S/);
            if (indent > elseIndent) {
              elseBody.push(next.slice(elseIndent + 4));
              i++;
            } else {
              break;
            }
          }
        }
        executeBlock(evalCond(ifMatch[1]) ? ifBody : elseBody);
        continue;
      }

      execSimpleLine(trimmed);
      i++;
    }
  };

  executeBlock(lines);
  return output.length > 0 ? output : ['(Program ran successfully — add print(...) to show output)'];
}

export const CodingPlaygroundLab: React.FC<CodingPlaygroundLabProps> = ({ lang, grade }) => {
  const isNe = lang === 'ne';
  const [mode, setMode] = useState<StudioMode>(grade <= 4 ? 'blocks' : 'web');

  // ---------------- BLOCK TURTLE STUDIO STATE ----------------
  const [blocks, setBlocks] = useState<TurtleBlock[]>([
    { id: 1, ...BLOCK_TEMPLATES[0] },
    { id: 2, ...BLOCK_TEMPLATES[1] },
    { id: 3, ...BLOCK_TEMPLATES[5] },
  ]);
  const [repeatCount, setRepeatCount] = useState<number>(4);
  const blockIdRef = useRef(10);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const drawTurtleCanvas = (blockList: TurtleBlock[], repeats: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Light grid background
    ctx.fillStyle = '#F6FAF8';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#DCE8E4';
    ctx.lineWidth = 1;
    for (let x = 0; x <= w; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    let x = w / 2;
    let y = h / 2;
    let angleDeg = -90;
    let colorIdx = 0;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 4;

    for (let r = 0; r < repeats; r++) {
      for (const b of blockList) {
        if (b.type === 'color') {
          colorIdx = (colorIdx + 1) % TURTLE_PALETTE.length;
        } else if (b.type === 'forward') {
          const dist = Number(b.value) || 60;
          const rad = (angleDeg * Math.PI) / 180;
          const nx = x + Math.cos(rad) * dist;
          const ny = y + Math.sin(rad) * dist;
          ctx.strokeStyle = TURTLE_PALETTE[colorIdx];
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(nx, ny);
          ctx.stroke();
          x = nx;
          y = ny;
        } else {
          angleDeg += Number(b.value) || 90;
        }
      }
    }

    // Draw Turtle Marker
    const rad = (angleDeg * Math.PI) / 180;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rad);
    ctx.fillStyle = '#005F56';
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-8, -7);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-8, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  useEffect(() => {
    if (mode === 'blocks') {
      drawTurtleCanvas(blocks, repeatCount);
    }
  }, [mode, blocks, repeatCount]);

  const addBlock = (tpl: Omit<TurtleBlock, 'id'>) => {
    setBlocks((prev) => [...prev, { ...tpl, id: blockIdRef.current++ }]);
  };

  const applyBlockPreset = (preset: 'square' | 'star' | 'hexagon') => {
    if (preset === 'square') {
      setRepeatCount(4);
      setBlocks([
        { id: blockIdRef.current++, ...BLOCK_TEMPLATES[0] },
        { id: blockIdRef.current++, ...BLOCK_TEMPLATES[1] },
        { id: blockIdRef.current++, ...BLOCK_TEMPLATES[5] },
      ]);
    } else if (preset === 'star') {
      setRepeatCount(5);
      setBlocks([
        { id: blockIdRef.current++, ...BLOCK_TEMPLATES[0], value: 95, labelNe: 'अगाडि ९५ कदम', labelEn: 'Move Forward 95' },
        { id: blockIdRef.current++, ...BLOCK_TEMPLATES[4] },
        { id: blockIdRef.current++, ...BLOCK_TEMPLATES[5] },
      ]);
    } else {
      setRepeatCount(6);
      setBlocks([
        { id: blockIdRef.current++, ...BLOCK_TEMPLATES[0], value: 55, labelNe: 'अगाडि ५५ कदम', labelEn: 'Move Forward 55' },
        { id: blockIdRef.current++, ...BLOCK_TEMPLATES[3] },
        { id: blockIdRef.current++, ...BLOCK_TEMPLATES[5] },
      ]);
    }
  };

  // ---------------- LIVE HTML/CSS DESIGNER STATE ----------------
  const [webCode, setWebCode] = useState<string>(WEB_TEMPLATES[0].html);

  // ---------------- PYTHON RUNNER STATE ----------------
  const [pyCode, setPyCode] = useState<string>(PYTHON_MISSIONS[0].code);
  const [pyOutput, setPyOutput] = useState<string[]>(() => runMiniPython(PYTHON_MISSIONS[0].code));

  return (
    <div className="space-y-4 w-full min-w-0">
      {/* Studio Mode Switcher Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-xs dark:border-slate-700 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMode('blocks')}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs sm:text-sm font-bold transition ${
              mode === 'blocks'
                ? 'bg-[#005F56] text-white shadow-xs dark:bg-[#7DD6C9] dark:text-[#003732]'
                : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            <Blocks className="h-4 w-4" />
            <span>{isNe ? 'ब्लक कोडिङ र टर्टल आर्ट' : 'Visual Block Coding'}</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('web')}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs sm:text-sm font-bold transition ${
              mode === 'web'
                ? 'bg-[#005F56] text-white shadow-xs dark:bg-[#7DD6C9] dark:text-[#003732]'
                : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            <Globe className="h-4 w-4" />
            <span>{isNe ? 'HTML / CSS वेब स्टुडियो' : 'HTML & CSS Web Studio'}</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('python')}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs sm:text-sm font-bold transition ${
              mode === 'python'
                ? 'bg-[#005F56] text-white shadow-xs dark:bg-[#7DD6C9] dark:text-[#003732]'
                : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            <Terminal className="h-4 w-4" />
            <span>{isNe ? 'Python कोडिङ ल्याब' : 'Python Coding Lab'}</span>
          </button>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#005F56] dark:text-[#7DD6C9] px-2">
          <Sparkles className="h-3.5 w-3.5" />
          {isNe ? '१००% अफलाइन कोडिङ स्टुडियो' : '100% Offline Coding Studio'}
        </span>
      </div>

      {/* MODE 1: VISUAL BLOCK CODING & TURTLE CANVAS */}
      {mode === 'blocks' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-start">
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-4 dark:border-slate-700 dark:bg-slate-900">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                {isNe ? '१. कोडिङ ब्लक थिचेर थप्नुहोस्' : '1. Click Code Blocks to Add'}
              </h3>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                {BLOCK_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.type}
                    type="button"
                    onClick={() => addBlock(tpl)}
                    className={`rounded-xl px-3 py-2 text-left text-xs font-bold shadow-xs transition active:scale-95 ${tpl.colorCls}`}
                  >
                    + {isNe ? tpl.labelNe : tpl.labelEn}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                {isNe ? 'दोहोर्‍याउनुहोस् (Repeat Loop):' : 'Repeat Loop:'}
              </label>
              <div className="flex items-center gap-1">
                {[1, 4, 5, 6, 8].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRepeatCount(n)}
                    className={`h-8 w-8 rounded-lg font-mono-num text-xs font-bold ${
                      repeatCount === n
                        ? 'bg-[#005F56] text-white'
                        : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {n}x
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-3 space-y-2 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                  {isNe ? `तपाईंको प्रोग्राम (${blocks.length} ब्लक)` : `Your Program (${blocks.length} blocks)`}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setBlocks((prev) => prev.slice(0, -1))}
                    disabled={blocks.length === 0}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-bold text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
                  >
                    <Undo2 className="h-3 w-3" />
                    {isNe ? 'हटाउ' : 'Undo'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setBlocks([])}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-bold text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300"
                  >
                    <Trash2 className="h-3 w-3" />
                    {isNe ? 'सफा' : 'Clear'}
                  </button>
                </div>
              </div>
              <div className="max-h-40 space-y-1.5 overflow-y-auto pr-1">
                {blocks.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-300 p-3 text-center text-xs text-slate-500">
                    {isNe ? 'माथिबाट ब्लक थिचेर आकृति बनाउनुहोस्' : 'Click blocks above to build your drawing program'}
                  </p>
                ) : (
                  blocks.map((b, idx) => (
                    <div
                      key={b.id}
                      className={`flex items-center justify-between rounded-xl px-3 py-1.5 text-xs font-bold ${b.colorCls}`}
                    >
                      <span>
                        {idx + 1}. {isNe ? b.labelNe : b.labelEn}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3 dark:border-slate-700 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                {isNe ? '२. टर्टल ड्रइङ क्यानभास (Live Output)' : '2. Turtle Drawing Canvas (Live Output)'}
              </h3>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => applyBlockPreset('square')}
                  className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100"
                >
                  {isNe ? 'वर्ग (Square)' : 'Square'}
                </button>
                <button
                  type="button"
                  onClick={() => applyBlockPreset('star')}
                  className="rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900 hover:bg-amber-200 dark:bg-amber-900/40 dark:text-amber-200"
                >
                  {isNe ? 'तारा (Star)' : 'Star'}
                </button>
                <button
                  type="button"
                  onClick={() => applyBlockPreset('hexagon')}
                  className="rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-900 hover:bg-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-200"
                >
                  {isNe ? 'षट्कोण (Hexagon)' : 'Hexagon'}
                </button>
              </div>
            </div>

            <div className="flex justify-center overflow-hidden rounded-2xl border border-slate-200 bg-[#F6FAF8]">
              <canvas
                ref={canvasRef}
                width={520}
                height={340}
                className="w-full max-w-[520px] h-auto"
              />
            </div>
          </div>
        </div>
      )}

      {/* MODE 2: LIVE HTML / CSS WEB DESIGNER (SANDBOXED IFRAME) */}
      {mode === 'web' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col gap-3 dark:border-slate-700 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-slate-900 dark:text-white">
                <Code2 className="h-4 w-4 text-[#005F56]" />
                {isNe ? 'HTML + CSS कोड एडिटर' : 'HTML + CSS Code Editor'}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {WEB_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setWebCode(tpl.html)}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:border-[#005F56] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    {isNe ? tpl.titleNe : tpl.titleEn}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              value={webCode}
              onChange={(e) => setWebCode(e.target.value)}
              spellCheck={false}
              rows={13}
              className="w-full flex-1 rounded-xl border border-slate-300 bg-slate-950 p-3.5 font-mono-num text-xs leading-relaxed text-emerald-300 outline-none focus:border-[#005F56]"
            />
          </div>

          <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col gap-3 dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                {isNe ? 'लाइभ वेब प्रिभ्यू (Live Preview)' : 'Live Sandboxed Preview'}
              </span>
              <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                {isNe ? 'तुरुन्त अपडेट हुन्छ' : 'Updates Instantly'}
              </span>
            </div>
            <iframe
              title="HTML CSS Live Preview"
              sandbox=""
              srcDoc={webCode}
              className="min-h-[300px] w-full flex-1 rounded-xl border border-slate-200 bg-white"
            />
          </div>
        </div>
      )}

      {/* MODE 3: INTERACTIVE PYTHON RUNNER LAB */}
      {mode === 'python' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col gap-3 dark:border-slate-700 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-slate-900 dark:text-white">
                <Terminal className="h-4 w-4 text-[#005F56]" />
                {isNe ? 'Python कोड लेख्नुहोस् र चलाउनुहोस्' : 'Write & Run Python Code'}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {PYTHON_MISSIONS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setPyCode(m.code);
                      setPyOutput(runMiniPython(m.code));
                    }}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:border-[#005F56] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    {isNe ? m.titleNe : m.titleEn}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              value={pyCode}
              onChange={(e) => setPyCode(e.target.value)}
              spellCheck={false}
              rows={10}
              className="w-full flex-1 rounded-xl border border-slate-300 bg-slate-950 p-3.5 font-mono-num text-xs sm:text-sm leading-relaxed text-sky-300 outline-none focus:border-[#005F56]"
            />

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setPyCode(PYTHON_MISSIONS[0].code);
                  setPyOutput(runMiniPython(PYTHON_MISSIONS[0].code));
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 text-xs font-bold text-slate-700 dark:border-slate-700 dark:text-slate-200"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {isNe ? 'रिसेट' : 'Reset'}
              </button>
              <button
                type="button"
                onClick={() => setPyOutput(runMiniPython(pyCode))}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#005F56] px-5 text-xs sm:text-sm font-bold text-white hover:bg-[#004A43] dark:bg-[#7DD6C9] dark:text-[#003732]"
              >
                <Play className="h-4 w-4 fill-current" />
                {isNe ? 'कोड चलाउनुहोस् (Run)' : 'Run Python Code'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-[#0B1215] p-4 text-emerald-300 shadow-xs flex flex-col gap-2">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2 text-xs font-bold text-slate-300">
              <span>{isNe ? 'नतिजा कन्सोल (Output Console)' : 'Output Console'}</span>
              <span className="font-mono-num text-[11px] text-emerald-400">Python 3 Sandbox</span>
            </div>
            <pre className="flex-1 whitespace-pre-wrap break-words font-mono-num text-xs sm:text-sm leading-relaxed">
              {pyOutput.join('\n')}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
