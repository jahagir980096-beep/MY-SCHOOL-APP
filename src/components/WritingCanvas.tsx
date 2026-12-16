import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Eraser, PenTool, RotateCcw, Volume2 } from 'lucide-react';
import { speakTextHybrid } from '../lib/voiceAndAi';
import type { CdcSubjectId } from '../types';

interface WritingCanvasProps {
  subjectId: CdcSubjectId;
  characters: string[];
  language?: 'ne' | 'en';
  title?: string;
  onSavePractice?: (character: string) => void | Promise<void>;
}

const PEN_COLORS = [
  { id: 'blue', label: 'Blue', hex: '#1D4ED8' },
  { id: 'crimson', label: 'Red', hex: '#DC2626' },
  { id: 'emerald', label: 'Green', hex: '#059669' },
  { id: 'slate', label: 'Black', hex: '#0F172A' },
];

export const WritingCanvas: React.FC<WritingCanvasProps> = ({
  subjectId,
  characters,
  language = 'ne',
  title,
  onSavePractice,
}) => {
  const safeChars = characters.length > 0 ? characters : ['अ', 'क', 'A', '1'];
  const [activeChar, setActiveChar] = useState(safeChars[0]);
  const [penColor, setPenColor] = useState(PEN_COLORS[0].hex);
  const [lineWidth, setLineWidth] = useState(8);
  const [hasDrawn, setHasDrawn] = useState(false);
  const [savedCount, setSavedCount] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPosRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    setActiveChar(safeChars[0]);
  }, [characters.join(',')]);

  const drawGuideBackground = (charToDraw: string) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Clean bright writing slate
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    // Ruled Grade 1 notebook guide lines
    ctx.save();
    ctx.strokeStyle = '#DBEAFE';
    ctx.lineWidth = 2;
    const lines = [h * 0.22, h * 0.5, h * 0.78];
    lines.forEach((y, idx) => {
      ctx.beginPath();
      if (idx === 1) ctx.setLineDash([8, 8]);
      else ctx.setLineDash([]);
      ctx.moveTo(20, y);
      ctx.lineTo(w - 20, y);
      ctx.stroke();
    });
    ctx.restore();

    // Faint dotted outline / guide character for tracing (थोप्लामा रेखा तान्नुहोस्)
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fontSize = charToDraw.length > 2 ? 120 : 185;
    ctx.font = `700 ${fontSize}px "Segoe UI", "Noto Sans Devanagari", system-ui, sans-serif`;

    // Soft sky tint fill so children easily see the letter path
    ctx.fillStyle = 'rgba(59, 130, 246, 0.10)';
    ctx.fillText(charToDraw, w / 2, h / 2 + 8);

    // Dotted outline stroke
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 7]);
    ctx.strokeText(charToDraw, w / 2, h / 2 + 8);
    ctx.restore();
  };

  useEffect(() => {
    drawGuideBackground(activeChar);
    setHasDrawn(false);
  }, [activeChar]);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getPoint(e);
    lastPosRef.current = pt;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (ctx) {
      ctx.beginPath();
      ctx.fillStyle = penColor;
      ctx.arc(pt.x, pt.y, lineWidth / 2, 0, Math.PI * 2);
      ctx.fill();
      setHasDrawn(true);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !lastPosRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;

    const pt = getPoint(e);
    ctx.save();
    ctx.strokeStyle = penColor;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(lastPosRef.current.x, lastPosRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    ctx.restore();

    lastPosRef.current = pt;
    setHasDrawn(true);
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
    lastPosRef.current = null;
  };

  const handleClear = () => {
    drawGuideBackground(activeChar);
    setHasDrawn(false);
  };

  const handleSave = async () => {
    if (onSavePractice) {
      await onSavePractice(activeChar);
    }
    setSavedCount((c) => c + 1);
    const idx = safeChars.indexOf(activeChar);
    if (idx >= 0 && idx < safeChars.length - 1) {
      setActiveChar(safeChars[idx + 1]);
    } else {
      handleClear();
    }
  };

  return (
    <div className="rounded-2xl border border-sky-200 bg-sky-50/50 p-4 sm:p-5 space-y-4 dark:border-slate-700 dark:bg-slate-800/50">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <PenTool className="h-4 w-4 text-blue-700 dark:text-blue-400" />
            <span>{title || 'थोप्लामा रेखा तान्नुहोस् (Interactive Touchscreen & Mouse Writing Pad)'}</span>
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            औँला वा माउसले थोप्ला-थोप्ला माथि बिस्तारै कोर्नुहोस् · Trace gently over the dotted letter
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            void speakTextHybrid({
              text: activeChar,
              language: language === 'ne' ? 'ne' : 'en',
              activeId: `trace_${subjectId}_${activeChar}`,
            })
          }
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50 dark:border-slate-600 dark:bg-slate-900 dark:text-blue-300"
        >
          <Volume2 className="h-4 w-4" />
          <span>Listen &ldquo;{activeChar}&rdquo;</span>
        </button>
      </div>

      {/* Character Selector */}
      <div className="flex flex-wrap items-center gap-1.5">
        {safeChars.map((ch) => (
          <button
            key={ch}
            type="button"
            onClick={() => setActiveChar(ch)}
            className={`min-h-[42px] min-w-[44px] rounded-xl border px-3 text-lg font-bold transition-colors ${
              activeChar === ch
                ? 'border-blue-700 bg-blue-700 text-white shadow-xs'
                : 'border-slate-200 bg-white text-slate-800 hover:border-blue-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
            }`}
          >
            {ch}
          </button>
        ))}
      </div>

      {/* Canvas Pad */}
      <div className="overflow-hidden rounded-2xl border-2 border-blue-200 bg-white shadow-inner dark:border-slate-700">
        <canvas
          ref={canvasRef}
          width={640}
          height={280}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="block h-[220px] w-full cursor-crosshair touch-none sm:h-[260px]"
        />
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-xl bg-white p-1.5 border border-slate-200 dark:border-slate-700 dark:bg-slate-900">
            {PEN_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setPenColor(c.hex)}
                aria-label={`${c.label} pen color`}
                className={`h-7 w-7 rounded-full border-2 transition-transform ${
                  penColor === c.hex ? 'scale-110 border-slate-900 dark:border-white' : 'border-transparent'
                }`}
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-xl bg-white p-1 border border-slate-200 text-xs dark:border-slate-700 dark:bg-slate-900">
            {[
              { label: 'Thin', w: 5 },
              { label: 'Medium', w: 8 },
              { label: 'Thick', w: 13 },
            ].map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => setLineWidth(s.w)}
                className={`rounded-lg px-2.5 py-1 font-semibold ${
                  lineWidth === s.w
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Eraser className="h-4 w-4" />
            <span>मेटाउनुहोस् (Clear)</span>
          </button>

          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={!hasDrawn}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>लेखाइ सेभ गर्नुहोस् (+2 ⭐)</span>
          </button>
        </div>
      </div>

      {savedCount > 0 && (
        <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
          <RotateCcw className="h-3.5 w-3.5" />
          <span>स्याबास! यस सत्रमा {savedCount} पटक लेखाइ अभ्यास सेभ भयो।</span>
        </p>
      )}
    </div>
  );
};
