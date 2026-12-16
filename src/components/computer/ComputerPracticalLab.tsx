import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calculator,
  CheckCircle2,
  Code2,
  Download,
  FileCode2,
  FileText,
  FolderPlus,
  Info,
  Keyboard,
  MousePointerClick,
  Paintbrush,
  Play,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Table2,
  Terminal,
  Trash2,
  Undo2,
  Blocks,
} from 'lucide-react';
import type { ComputerLabId, ComputerLang } from '../../lib/computerCurriculumTypes';
import { COMPUTER_LABS_META } from '../../lib/computerCurriculum';
import {
  loadComputerProgress,
  recordComputerLabActivity,
  subscribeComputerProgress,
  type ComputerProgressState,
} from '../../lib/computerProgressStore';
import {
  evaluateSpreadsheetCell,
  runSafePythonCode,
  type SpreadsheetGrid,
} from '../../lib/pythonMiniInterpreter';
import { TypingMasterLab } from './TypingMasterLab';

interface ComputerPracticalLabProps {
  lang: ComputerLang;
  activeLab: ComputerLabId;
  onSelectLab: (labId: ComputerLabId) => void;
}

const LAB_ICONS: Record<ComputerLabId, React.ReactNode> = {
  mouse: <MousePointerClick className="h-4 w-4" />,
  keyboard: <Keyboard className="h-4 w-4" />,
  typing: <Keyboard className="h-4 w-4" />,
  paint: <Paintbrush className="h-4 w-4" />,
  files: <FolderPlus className="h-4 w-4" />,
  calculator: <Calculator className="h-4 w-4" />,
  word: <FileText className="h-4 w-4" />,
  spreadsheet: <Table2 className="h-4 w-4" />,
  scratch: <Blocks className="h-4 w-4" />,
  html: <FileCode2 className="h-4 w-4" />,
  python: <Terminal className="h-4 w-4" />,
};

/* ==========================================================================
   1. MOUSE CLICK PRACTICE LAB
   ========================================================================== */
const MousePracticeSubLab: React.FC<{ lang: ComputerLang }> = ({ lang }) => {
  const isNe = lang === 'ne';
  const [leftDone, setLeftDone] = useState(0);
  const [rightDone, setRightDone] = useState(0);
  const [doubleDone, setDoubleDone] = useState(0);
  const [dragDropped, setDragDropped] = useState(false);
  const [feedback, setFeedback] = useState('');

  const totalDone =
    (leftDone >= 3 ? 1 : 0) +
    (rightDone >= 2 ? 1 : 0) +
    (doubleDone >= 2 ? 1 : 0) +
    (dragDropped ? 1 : 0);

  const markSaved = () => {
    recordComputerLabActivity('mouse', Math.max(60, totalDone * 25));
    setFeedback(
      isNe
        ? 'बधाई छ! माउस अभ्यासको प्रगति सुरक्षित गरियो।'
        : 'Well done! Mouse practice progress saved.'
    );
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 space-y-2">
          <div className="font-bold text-blue-900 text-sm">
            {isNe ? '१. बायाँ क्लिक (Left Click) — ३ पटक क्लिक गर्नुहोस्' : '1. Left Click — Click 3 times'}
          </div>
          <button
            type="button"
            onClick={() => {
              const next = leftDone + 1;
              setLeftDone(next);
              if (next === 3) recordComputerLabActivity('mouse', 75);
            }}
            className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-blue-700 active:scale-95 transition"
          >
            🖱️ {isNe ? `बायाँ क्लिक गर्नुहोस् (${leftDone}/3)` : `Left Click Here (${leftDone}/3)`}
          </button>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-2">
          <div className="font-bold text-emerald-900 text-sm">
            {isNe ? '२. दायाँ क्लिक (Right Click) — २ पटक गर्नुहोस्' : '2. Right Click — Right-click 2 times'}
          </div>
          <button
            type="button"
            onContextMenu={(e) => {
              e.preventDefault();
              const next = rightDone + 1;
              setRightDone(next);
              if (next === 2) recordComputerLabActivity('mouse', 85);
            }}
            className="w-full rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-700"
          >
            🖱️ {isNe ? `दायाँ क्लिक गर्नुहोस् (${rightDone}/2)` : `Right Click Here (${rightDone}/2)`}
          </button>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-2">
          <div className="font-bold text-amber-900 text-sm">
            {isNe ? '३. दोहोरो क्लिक (Double Click) — २ पटक गर्नुहोस्' : '3. Double Click — Double-click 2 times'}
          </div>
          <button
            type="button"
            onDoubleClick={() => {
              const next = doubleDone + 1;
              setDoubleDone(next);
              if (next === 2) recordComputerLabActivity('mouse', 95);
            }}
            className="w-full rounded-xl bg-amber-500 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-amber-600"
          >
            📁 {isNe ? `फोल्डरमा Double Click (${doubleDone}/2)` : `Double Click Folder (${doubleDone}/2)`}
          </button>
        </div>

        <div className="rounded-xl border border-purple-200 bg-purple-50/70 p-4 space-y-2">
          <div className="font-bold text-purple-900 text-sm">
            {isNe ? '४. Drag & Drop — किताबलाई बाकसमा सार्नुहोस्' : '4. Drag & Drop — Drag Book into Box'}
          </div>
          <div className="flex items-center justify-between gap-3">
            {!dragDropped ? (
              <div
                draggable
                onDragStart={(e) => e.dataTransfer.setData('text/plain', 'book')}
                className="cursor-grab rounded-xl border-2 border-purple-400 bg-white px-4 py-2.5 text-sm font-bold text-purple-900 shadow-sm active:cursor-grabbing"
              >
                📘 {isNe ? 'तान्नुहोस् (Drag)' : 'Drag Book'}
              </div>
            ) : (
              <span className="text-xs font-bold text-emerald-700">
                ✅ {isNe ? 'बाकसमा राखियो!' : 'Dropped safely!'}
              </span>
            )}
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                setDragDropped(true);
                recordComputerLabActivity('mouse', 100);
              }}
              className={`flex-1 rounded-xl border-2 border-dashed p-3 text-center text-xs font-bold ${
                dragDropped
                  ? 'border-emerald-500 bg-emerald-100 text-emerald-800'
                  : 'border-purple-400 bg-white text-purple-700'
              }`}
            >
              {dragDropped
                ? isNe
                  ? '📦 किताब भित्र राखियो!'
                  : '📦 Book Placed Here!'
                : isNe
                  ? 'यहाँ छोड्नुहोस् (Drop Zone)'
                  : 'Drop Book Here'}
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
        <div className="text-xs sm:text-sm font-bold text-slate-700">
          {isNe ? `पूरा भएका कार्य: ${totalDone} / 4` : `Tasks Completed: ${totalDone} / 4`}
          {feedback && <span className="ml-2 text-emerald-700">{feedback}</span>}
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setLeftDone(0);
              setRightDone(0);
              setDoubleDone(0);
              setDragDropped(false);
              setFeedback('');
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            {isNe ? 'रिसेट' : 'Reset'}
          </button>
          <button
            type="button"
            onClick={markSaved}
            className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700"
          >
            {isNe ? 'अभ्यास सुरक्षित गर्नुहोस्' : 'Save Practice'}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ==========================================================================
   2. KEYBOARD PRACTICE LAB
   ========================================================================== */
const KEY_CHALLENGES = [
  { key: 'a', label: 'A', ne: 'अक्षर A थिच्नुहोस्', en: 'Press Letter Key A' },
  { key: 's', label: 'S', ne: 'अक्षर S थिच्नुहोस्', en: 'Press Letter Key S' },
  { key: '5', label: '5', ne: 'अङ्क 5 थिच्नुहोस्', en: 'Press Number Key 5' },
  { key: ' ', label: 'Spacebar', ne: 'Spacebar (लामो बटन) थिच्नुहोस्', en: 'Press Spacebar' },
  { key: 'Enter', label: 'Enter', ne: 'Enter Key थिच्नुहोस्', en: 'Press Enter Key' },
  { key: 'Backspace', label: 'Backspace', ne: 'Backspace Key थिच्नुहोस्', en: 'Press Backspace Key' },
  { key: 'ArrowRight', label: '→ Arrow', ne: 'दायाँ Arrow Key (→) थिच्नुहोस्', en: 'Press Right Arrow (→)' },
];

const KeyboardPracticeSubLab: React.FC<{ lang: ComputerLang }> = ({ lang }) => {
  const isNe = lang === 'ne';
  const [step, setStep] = useState(0);
  const [lastPressed, setLastPressed] = useState('');
  const [hits, setHits] = useState(0);
  const current = KEY_CHALLENGES[step % KEY_CHALLENGES.length];

  const handleKeyMatch = (pressedKey: string) => {
    setLastPressed(pressedKey === ' ' ? 'Spacebar' : pressedKey);
    if (pressedKey.toLowerCase() === current.key.toLowerCase()) {
      const nextHits = hits + 1;
      setHits(nextHits);
      setStep((s) => (s + 1) % KEY_CHALLENGES.length);
      if (nextHits >= KEY_CHALLENGES.length) {
        recordComputerLabActivity('keyboard', 100);
      }
    }
  };

  return (
    <div
      tabIndex={0}
      onKeyDown={(e) => {
        if ([' ', 'ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
          e.preventDefault();
        }
        handleKeyMatch(e.key);
      }}
      className="space-y-4 rounded-2xl border-2 border-indigo-200 bg-indigo-50/50 p-4 outline-none focus:border-indigo-500"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold uppercase tracking-wide text-indigo-600">
            {isNe ? 'किबोर्ड चुनौती (Keyboard Challenge)' : 'Interactive Keyboard Challenge'}
          </div>
          <h4 className="text-lg font-extrabold text-slate-900">
            {isNe ? current.ne : current.en}
          </h4>
        </div>
        <div className="rounded-xl bg-white px-4 py-2 text-xs font-bold text-emerald-700 border border-emerald-200">
          {isNe ? `सही Key: ${hits}` : `Correct Keys: ${hits}`}
        </div>
      </div>

      <p className="text-xs text-slate-600">
        {isNe
          ? 'आफ्नो वास्तविक किबोर्डमा Key थिच्नुहोस् वा तलको स्क्रिन किबोर्डमा क्लिक गर्नुहोस्।'
          : 'Press the matching key on your physical keyboard or click it on the virtual keyboard below.'}
      </p>

      <div className="flex flex-wrap gap-2">
        {KEY_CHALLENGES.map((item) => {
          const isTarget = item.key === current.key;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => handleKeyMatch(item.key)}
              className={`rounded-xl border-2 px-4 py-2.5 text-sm font-extrabold transition ${
                isTarget
                  ? 'border-indigo-600 bg-indigo-600 text-white shadow-md scale-105'
                  : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {lastPressed && (
        <div className="text-xs font-semibold text-slate-600">
          {isNe ? `तपाईंले भर्खर थिचेको Key: ` : `Last key pressed: `}
          <span className="rounded bg-slate-200 px-2 py-0.5 font-mono text-slate-900">
            {lastPressed}
          </span>
        </div>
      )}
    </div>
  );
};

/* ==========================================================================
   4. PAINT DRAWING LAB
   ========================================================================== */
type PaintTool = 'brush' | 'eraser' | 'line' | 'rect' | 'circle';

const PaintDrawingSubLab: React.FC<{ lang: ComputerLang }> = ({ lang }) => {
  const isNe = lang === 'ne';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const snapshotRef = useRef<ImageData | null>(null);
  const startPtRef = useRef<{ x: number; y: number } | null>(null);
  const [tool, setTool] = useState<PaintTool>('brush');
  const [color, setColor] = useState('#2563eb');
  const [brushSize, setBrushSize] = useState(5);
  const [drawing, setDrawing] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }, []);

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * canvas.width) / rect.width,
      y: ((e.clientY - rect.top) * canvas.height) / rect.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.setPointerCapture(e.pointerId);
    const pt = getPos(e);
    startPtRef.current = pt;
    snapshotRef.current = ctx.getImageData(0, 0, canvas.width, canvas.height);
    setDrawing(true);

    if (tool === 'brush' || tool === 'eraser') {
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = tool === 'eraser' ? '#ffffff' : color;
      ctx.lineWidth = tool === 'eraser' ? brushSize * 2.4 : brushSize;
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing || !canvasRef.current || !startPtRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    const pt = getPos(e);

    if (tool === 'brush' || tool === 'eraser') {
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      return;
    }

    if (snapshotRef.current) {
      ctx.putImageData(snapshotRef.current, 0, 0);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = brushSize;
    const start = startPtRef.current;
    ctx.beginPath();
    if (tool === 'line') {
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(pt.x, pt.y);
    } else if (tool === 'rect') {
      ctx.rect(start.x, start.y, pt.x - start.x, pt.y - start.y);
    } else if (tool === 'circle') {
      const r = Math.hypot(pt.x - start.x, pt.y - start.y);
      ctx.arc(start.x, start.y, r, 0, Math.PI * 2);
    }
    ctx.stroke();
  };

  const handlePointerUp = () => {
    if (!drawing) return;
    setDrawing(false);
    recordComputerLabActivity('paint', 100);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  };

  const downloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = 'my-smart-school-paint.png';
    a.click();
    recordComputerLabActivity('paint', 100);
    setSavedMsg(isNe ? 'चित्र PNG मा सुरक्षित भयो!' : 'Drawing downloaded as PNG!');
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
        {(
          [
            { id: 'brush', ne: '🖌️ ब्रस', en: '🖌️ Brush' },
            { id: 'eraser', ne: '🧽 इरेजर', en: '🧽 Eraser' },
            { id: 'line', ne: '📏 रेखा', en: '📏 Line' },
            { id: 'rect', ne: '⬜ आयत', en: '⬜ Rectangle' },
            { id: 'circle', ne: '⭕ वृत्त', en: '⭕ Circle' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTool(item.id)}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              tool === item.id
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            {isNe ? item.ne : item.en}
          </button>
        ))}

        <div className="flex items-center gap-1.5 ml-1">
          {['#111827', '#ef4444', '#f59e0b', '#10b981', '#2563eb', '#8b5cf6', '#ec4899'].map(
            (c) => (
              <button
                key={c}
                type="button"
                aria-label={c}
                onClick={() => {
                  setColor(c);
                  if (tool === 'eraser') setTool('brush');
                }}
                style={{ backgroundColor: c }}
                className={`h-6 w-6 rounded-full border-2 transition ${
                  color === c ? 'border-slate-900 scale-110' : 'border-white shadow'
                }`}
              />
            )
          )}
        </div>

        <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 ml-auto">
          {isNe ? 'आकार:' : 'Size:'}
          <input
            type="range"
            min={2}
            max={18}
            value={brushSize}
            onChange={(e) => setBrushSize(Number(e.target.value))}
            className="w-20"
          />
        </label>

        <button
          type="button"
          onClick={clearCanvas}
          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
        >
          <Trash2 className="h-3.5 w-3.5" /> {isNe ? 'सफा' : 'Clear'}
        </button>
        <button
          type="button"
          onClick={downloadPng}
          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
        >
          <Download className="h-3.5 w-3.5" /> {isNe ? 'PNG सुरक्षित' : 'Save PNG'}
        </button>
      </div>

      <canvas
        ref={canvasRef}
        width={760}
        height={320}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className="w-full touch-none rounded-2xl border-2 border-slate-300 bg-white shadow-inner cursor-crosshair"
      />
      {savedMsg && <p className="text-xs font-bold text-emerald-700">{savedMsg}</p>}
    </div>
  );
};

/* ==========================================================================
   5. FILE & FOLDER SIMULATION LAB
   ========================================================================== */
interface SimFileItem {
  id: string;
  name: string;
  type: 'folder' | 'file';
  deleted?: boolean;
}

const FileFolderSubLab: React.FC<{ lang: ComputerLang }> = ({ lang }) => {
  const isNe = lang === 'ne';
  const [items, setItems] = useState<SimFileItem[]>([
    { id: 'f1', name: 'Class_Notes', type: 'folder' },
    { id: 'f2', name: 'Homework.txt', type: 'file' },
    { id: 'f3', name: 'My_Drawing.png', type: 'file' },
  ]);
  const [selectedId, setSelectedId] = useState<string | null>('f1');
  const [clipboard, setClipboard] = useState<SimFileItem | null>(null);
  const [newName, setNewName] = useState('');
  const [status, setStatus] = useState('');

  const activeItems = items.filter((i) => !i.deleted);
  const binItems = items.filter((i) => i.deleted);

  const createItem = (type: 'folder' | 'file') => {
    const clean = newName.trim() || (type === 'folder' ? `New_Folder_${items.length + 1}` : `Note_${items.length + 1}.txt`);
    const created: SimFileItem = { id: `it_${Date.now()}`, name: clean, type };
    setItems((prev) => [...prev, created]);
    setNewName('');
    setSelectedId(created.id);
    recordComputerLabActivity('files', 100);
    setStatus(isNe ? `"${clean}" सफलतापूर्वक बनाइयो।` : `Created "${clean}" successfully.`);
  };

  const renameSelected = () => {
    if (!selectedId || !newName.trim()) return;
    setItems((prev) =>
      prev.map((i) => (i.id === selectedId ? { ...i, name: newName.trim() } : i))
    );
    setStatus(isNe ? `नाम "${newName.trim()}" मा बदलियो।` : `Renamed to "${newName.trim()}".`);
    setNewName('');
    recordComputerLabActivity('files', 100);
  };

  const copySelected = () => {
    const found = activeItems.find((i) => i.id === selectedId);
    if (!found) return;
    setClipboard(found);
    setStatus(isNe ? `"${found.name}" Copy गरियो। अब Paste थिच्नुहोस्।` : `Copied "${found.name}". Now click Paste.`);
  };

  const pasteClipboard = () => {
    if (!clipboard) return;
    const copy: SimFileItem = {
      id: `cp_${Date.now()}`,
      name: `${clipboard.name}_Copy`,
      type: clipboard.type,
    };
    setItems((prev) => [...prev, copy]);
    recordComputerLabActivity('files', 100);
    setStatus(isNe ? `"${copy.name}" Paste गरियो।` : `Pasted "${copy.name}".`);
  };

  const deleteSelected = () => {
    if (!selectedId) return;
    setItems((prev) => prev.map((i) => (i.id === selectedId ? { ...i, deleted: true } : i)));
    setSelectedId(null);
    recordComputerLabActivity('files', 100);
    setStatus(isNe ? 'Recycle Bin मा पठाइयो। Restore गर्न मिल्छ।' : 'Moved to Recycle Bin. You can Restore anytime.');
  };

  const restoreItem = (id: string) => {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, deleted: false } : i)));
    recordComputerLabActivity('files', 100);
    setStatus(isNe ? 'Recycle Bin बाट सफलतापूर्वक Restore गरियो!' : 'Restored safely from Recycle Bin!');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder={isNe ? 'नयाँ नाम लेख्नुहोस्...' : 'Type folder/file name...'}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs sm:text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
        />
        <button
          type="button"
          onClick={() => createItem('folder')}
          className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-600"
        >
          📁 {isNe ? '+ फोल्डर' : '+ Folder'}
        </button>
        <button
          type="button"
          onClick={() => createItem('file')}
          className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700"
        >
          📄 {isNe ? '+ फाइल' : '+ File'}
        </button>
        <button
          type="button"
          onClick={renameSelected}
          disabled={!selectedId || !newName.trim()}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 disabled:opacity-40"
        >
          ✏️ {isNe ? 'Rename' : 'Rename'}
        </button>
        <button
          type="button"
          onClick={copySelected}
          disabled={!selectedId}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 disabled:opacity-40"
        >
          📋 Copy
        </button>
        <button
          type="button"
          onClick={pasteClipboard}
          disabled={!clipboard}
          className="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-800 disabled:opacity-40"
        >
          📥 Paste
        </button>
        <button
          type="button"
          onClick={deleteSelected}
          disabled={!selectedId}
          className="rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700 disabled:opacity-40"
        >
          🗑️ Delete
        </button>
      </div>

      {status && (
        <div className="rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-800 border border-indigo-200">
          {status}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-2 rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-2 text-xs font-bold text-slate-500">
            {isNe ? '💻 मेरो डेस्कटप फोल्डर (Desktop Explorer)' : '💻 Desktop Folder Explorer'}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {activeItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`flex flex-col items-center gap-1 rounded-xl border-2 p-3 text-center transition ${
                  selectedId === item.id
                    ? 'border-indigo-500 bg-indigo-50 shadow-sm'
                    : 'border-slate-200 bg-slate-50 hover:bg-white'
                }`}
              >
                <span className="text-2xl">{item.type === 'folder' ? '📁' : '📄'}</span>
                <span className="text-xs font-bold text-slate-800 break-all">{item.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4">
          <div className="mb-2 text-xs font-bold text-rose-800">
            🗑️ {isNe ? `Recycle Bin (${binItems.length})` : `Recycle Bin (${binItems.length})`}
          </div>
          {binItems.length === 0 ? (
            <p className="text-xs text-slate-500">
              {isNe ? 'Recycle Bin खाली छ।' : 'Recycle Bin is empty.'}
            </p>
          ) : (
            <div className="space-y-2">
              {binItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-lg bg-white p-2 border border-rose-200"
                >
                  <span className="text-xs font-semibold text-slate-700 truncate">
                    {item.type === 'folder' ? '📁' : '📄'} {item.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => restoreItem(item.id)}
                    className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                  >
                    <Undo2 className="h-3 w-3" /> Restore
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ==========================================================================
   6. CALCULATOR PRACTICE LAB
   ========================================================================== */
const CALC_TASKS = [
  { ne: '४५ + ३८ को मान निकाल्नुहोस्', en: 'Calculate 45 + 38', expected: 83 },
  { ne: '१२० - ४५ को मान निकाल्नुहोस्', en: 'Calculate 120 - 45', expected: 75 },
  { ne: '१२ × ९ को मान निकाल्नुहोस्', en: 'Calculate 12 × 9', expected: 108 },
  { ne: '१४४ ÷ १२ को मान निकाल्नुहोस्', en: 'Calculate 144 ÷ 12', expected: 12 },
];

const CalculatorPracticeSubLab: React.FC<{ lang: ComputerLang }> = ({ lang }) => {
  const isNe = lang === 'ne';
  const [display, setDisplay] = useState('0');
  const [taskIdx, setTaskIdx] = useState(0);
  const [solved, setSolved] = useState(0);
  const [note, setNote] = useState('');

  const task = CALC_TASKS[taskIdx % CALC_TASKS.length];

  const press = (val: string) => {
    if (val === 'C') {
      setDisplay('0');
      setNote('');
      return;
    }
    if (val === '⌫') {
      setDisplay((d) => (d.length > 1 ? d.slice(0, -1) : '0'));
      return;
    }
    if (val === '=') {
      const result = evaluateSpreadsheetCell('A1', { A1: `=${display.replace(/×/g, '*').replace(/÷/g, '/')}` });
      setDisplay(result);
      if (Number(result) === task.expected) {
        const nextSolved = solved + 1;
        setSolved(nextSolved);
        recordComputerLabActivity('calculator', Math.min(100, nextSolved * 25));
        setNote(isNe ? '✅ उत्कृष्ट! सही उत्तर निकाल्नुभयो।' : '✅ Excellent! Correct answer.');
        setTaskIdx((idx) => (idx + 1) % CALC_TASKS.length);
      } else {
        setNote(isNe ? `नतिजा: ${result}` : `Result: ${result}`);
      }
      return;
    }
    setDisplay((d) => (d === '0' && !'+-×÷.'.includes(val) ? val : d + val));
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
      <div className="rounded-2xl border border-slate-200 bg-slate-900 p-4 text-white shadow-md">
        <div className="mb-3 rounded-xl bg-slate-800 px-4 py-3 text-right font-mono text-2xl font-bold text-emerald-300 overflow-x-auto">
          {display}
        </div>
        <div className="grid grid-cols-4 gap-2">
          {['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '-', '0', '.', 'C', '+', '⌫', '='].map(
            (btn) => (
              <button
                key={btn}
                type="button"
                onClick={() => press(btn)}
                className={`rounded-xl py-3 text-base font-extrabold transition active:scale-95 ${
                  btn === '='
                    ? 'col-span-3 bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                    : btn === 'C' || btn === '⌫'
                      ? 'bg-rose-600 text-white hover:bg-rose-500'
                      : '÷×-+'.includes(btn)
                        ? 'bg-indigo-600 text-white hover:bg-indigo-500'
                        : 'bg-slate-700 text-white hover:bg-slate-600'
                }`}
              >
                {btn}
              </button>
            )
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 space-y-3">
        <div className="text-xs font-bold text-indigo-700">
          {isNe ? `गणितीय अभ्यास कार्य (${solved} पूरा)` : `Practice Challenge (${solved} solved)`}
        </div>
        <h4 className="text-lg font-extrabold text-slate-900">{isNe ? task.ne : task.en}</h4>
        <p className="text-xs text-slate-600">
          {isNe
            ? 'बायाँपट्टिको क्याल्कुलेटरमा अङ्क र चिन्ह थिचेर = बटन दबाउनुहोस्।'
            : 'Use the keypad on the left and press = to check your answer.'}
        </p>
        {note && (
          <div className="rounded-xl bg-white px-3 py-2 text-xs font-bold text-emerald-700 border border-emerald-200">
            {note}
          </div>
        )}
      </div>
    </div>
  );
};

/* ==========================================================================
   7. WORD PROCESSING SIMULATION LAB
   ========================================================================== */
const WordProcessingSubLab: React.FC<{ lang: ComputerLang }> = ({ lang }) => {
  const isNe = lang === 'ne';
  const [title, setTitle] = useState(isNe ? 'मेरो विद्यालय' : 'My Smart School');
  const [body, setBody] = useState(
    isNe
      ? 'म नियमित रूपमा कम्प्युटर सिक्छु। Word Processor मा हामी निबन्ध र निवेदन सुन्दर ढंगले तयार गर्छौँ।'
      : 'I practice computer skills every day. We use a Word Processor to create formatted essays, letters, and school reports.'
  );
  const [bold, setBold] = useState(false);
  const [italic, setItalic] = useState(false);
  const [underline, setUnderline] = useState(false);
  const [align, setAlign] = useState<'left' | 'center' | 'right'>('left');
  const [fontSize, setFontSize] = useState(16);
  const [textColor, setTextColor] = useState('#1e293b');
  const [hasPicture, setHasPicture] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');

  const wordCount = useMemo(
    () => `${title} ${body}`.trim().split(/\s+/).filter(Boolean).length,
    [title, body]
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-blue-200 bg-blue-50/70 p-2.5">
        <button
          type="button"
          onClick={() => setBold((v) => !v)}
          className={`rounded-lg px-2.5 py-1 text-xs font-extrabold ${
            bold ? 'bg-blue-700 text-white' : 'bg-white text-slate-800 border border-slate-200'
          }`}
        >
          B
        </button>
        <button
          type="button"
          onClick={() => setItalic((v) => !v)}
          className={`rounded-lg px-2.5 py-1 text-xs italic font-bold ${
            italic ? 'bg-blue-700 text-white' : 'bg-white text-slate-800 border border-slate-200'
          }`}
        >
          I
        </button>
        <button
          type="button"
          onClick={() => setUnderline((v) => !v)}
          className={`rounded-lg px-2.5 py-1 text-xs underline font-bold ${
            underline ? 'bg-blue-700 text-white' : 'bg-white text-slate-800 border border-slate-200'
          }`}
        >
          U
        </button>
        <select
          value={fontSize}
          onChange={(e) => setFontSize(Number(e.target.value))}
          className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold"
        >
          {[14, 16, 18, 22].map((sz) => (
            <option key={sz} value={sz}>
              {sz}px
            </option>
          ))}
        </select>
        {(['left', 'center', 'right'] as const).map((al) => (
          <button
            key={al}
            type="button"
            onClick={() => setAlign(al)}
            className={`rounded-lg px-2 py-1 text-xs font-semibold capitalize ${
              align === al ? 'bg-blue-700 text-white' : 'bg-white text-slate-700 border border-slate-200'
            }`}
          >
            {al}
          </button>
        ))}
        {['#1e293b', '#1d4ed8', '#047857', '#b91c1c'].map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setTextColor(c)}
            style={{ backgroundColor: c }}
            className={`h-5 w-5 rounded-full border-2 ${textColor === c ? 'border-slate-900' : 'border-white'}`}
          />
        ))}
        <button
          type="button"
          onClick={() => setHasPicture((v) => !v)}
          className="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800"
        >
          🖼️ {hasPicture ? (isNe ? 'चित्र हटाउनुहोस्' : 'Remove Picture') : isNe ? 'चित्र राख्नुहोस्' : 'Insert Picture'}
        </button>
        <button
          type="button"
          onClick={() => setPreviewMode((v) => !v)}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-700"
        >
          <Printer className="h-3.5 w-3.5" />
          {previewMode ? (isNe ? 'सम्पादन' : 'Edit') : 'Print Preview'}
        </button>
        <button
          type="button"
          onClick={() => {
            recordComputerLabActivity('word', 100);
            setSavedNotice(isNe ? 'कागजात अभ्यास सुरक्षित भयो!' : 'Document practice saved!');
          }}
          className="ml-auto inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 text-xs font-bold text-white hover:bg-emerald-700"
        >
          <Save className="h-3.5 w-3.5" /> {isNe ? 'सुरक्षित' : 'Save'}
        </button>
      </div>

      {previewMode ? (
        <div className="mx-auto max-w-2xl rounded-xl border-2 border-slate-300 bg-white p-8 shadow-md">
          <div className="mb-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            A4 Print Preview
          </div>
          <h3
            style={{ color: textColor, textAlign: align }}
            className="text-xl font-extrabold mb-3"
          >
            {title}
          </h3>
          <p
            style={{
              color: textColor,
              fontSize: `${fontSize}px`,
              textAlign: align,
              fontWeight: bold ? 700 : 400,
              fontStyle: italic ? 'italic' : 'normal',
              textDecoration: underline ? 'underline' : 'none',
            }}
            className="whitespace-pre-line leading-relaxed"
          >
            {body}
          </p>
          {hasPicture && (
            <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 p-4 text-center text-sm font-bold text-blue-800">
              🏫 {isNe ? 'MY SMART SCHOOL — राखिएको चित्र' : 'MY SMART SCHOOL — Inserted Illustration'}
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-slate-300 bg-white p-4 space-y-3 shadow-inner">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            style={{ color: textColor, textAlign: align }}
            className="w-full border-b border-slate-200 pb-2 text-lg font-extrabold focus:outline-none"
          />
          <textarea
            rows={5}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            style={{
              color: textColor,
              fontSize: `${fontSize}px`,
              textAlign: align,
              fontWeight: bold ? 700 : 400,
              fontStyle: italic ? 'italic' : 'normal',
              textDecoration: underline ? 'underline' : 'none',
            }}
            className="w-full resize-none focus:outline-none leading-relaxed"
          />
          {hasPicture && (
            <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-center text-xs font-bold text-blue-800">
              🏫 {isNe ? 'राखिएको चित्र (Sample School Banner)' : 'Inserted Picture (Sample School Banner)'}
            </div>
          )}
          <div className="flex items-center justify-between text-xs text-slate-500 border-t border-slate-100 pt-2">
            <span>{isNe ? `शब्द सङ्ख्या: ${wordCount}` : `Word Count: ${wordCount}`}</span>
            {savedNotice && <span className="font-bold text-emerald-700">{savedNotice}</span>}
          </div>
        </div>
      )}
    </div>
  );
};

/* ==========================================================================
   8. SPREADSHEET & FORMULA LAB
   ========================================================================== */
const INITIAL_SHEET: SpreadsheetGrid = {
  A1: 'Subject',
  B1: 'Marks',
  C1: 'Formula',
  D1: 'Output',
  A2: 'Nepali',
  B2: '84',
  C2: 'Total',
  D2: '=SUM(B2:B5)',
  A3: 'English',
  B3: '88',
  C3: 'Average',
  D3: '=AVERAGE(B2:B5)',
  A4: 'Math',
  B4: '94',
  C4: 'Highest',
  D4: '=MAX(B2:B5)',
  A5: 'Computer',
  B5: '96',
  C5: 'Lowest',
  D5: '=MIN(B2:B5)',
  A6: 'Count',
  B6: '=COUNT(B2:B5)',
  C6: 'Bonus',
  D6: '=D2+10',
};

const SpreadsheetSubLab: React.FC<{ lang: ComputerLang }> = ({ lang }) => {
  const isNe = lang === 'ne';
  const [grid, setGrid] = useState<SpreadsheetGrid>(INITIAL_SHEET);
  const [selectedCell, setSelectedCell] = useState('D2');
  const cols = ['A', 'B', 'C', 'D'];
  const rows = [1, 2, 3, 4, 5, 6];

  const updateCell = (id: string, val: string) => {
    setGrid((prev) => ({ ...prev, [id]: val }));
    if (val.trim().startsWith('=')) {
      recordComputerLabActivity('spreadsheet', 100);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-2.5">
        <span className="rounded-lg bg-emerald-700 px-2.5 py-1 text-xs font-extrabold text-white">
          {selectedCell}
        </span>
        <span className="font-mono text-xs font-bold text-emerald-800">fx</span>
        <input
          type="text"
          value={grid[selectedCell] ?? ''}
          onChange={(e) => updateCell(selectedCell, e.target.value)}
          className="flex-1 min-w-[200px] rounded-lg border border-emerald-300 bg-white px-3 py-1 text-xs sm:text-sm font-mono text-slate-900"
          placeholder="=SUM(B2:B5)"
        />
        <button
          type="button"
          onClick={() => setGrid(INITIAL_SHEET)}
          className="rounded-lg border border-emerald-300 bg-white px-3 py-1 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
        >
          {isNe ? 'रिसेट' : 'Reset'}
        </button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="bg-slate-100 text-slate-700">
              <th className="w-10 border border-slate-200 py-1.5 text-center">#</th>
              {cols.map((c) => (
                <th key={c} className="border border-slate-200 py-1.5 text-center font-bold">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r}>
                <td className="border border-slate-200 bg-slate-50 text-center font-bold text-slate-500">
                  {r}
                </td>
                {cols.map((c) => {
                  const id = `${c}${r}`;
                  const isSel = selectedCell === id;
                  const evaluated = evaluateSpreadsheetCell(id, grid);
                  const isFormula = (grid[id] ?? '').trim().startsWith('=');
                  return (
                    <td
                      key={id}
                      onClick={() => setSelectedCell(id)}
                      className={`border border-slate-200 p-1.5 cursor-pointer ${
                        isSel ? 'ring-2 ring-inset ring-emerald-500 bg-emerald-50/70' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={`font-mono ${
                            isFormula ? 'font-bold text-emerald-700' : 'text-slate-800'
                          }`}
                        >
                          {evaluated}
                        </span>
                        {isFormula && (
                          <span className="text-[10px] text-emerald-500 font-bold">fx</span>
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-600">
        {isNe
          ? 'सुझाव: कुनै Cell (जस्तै B2) मा क्लिक गरी अङ्क बदल्नुहोस् वा सूत्र =SUM(B2:B5), =AVERAGE(B2:B5), =MAX(B2:B5) परीक्षण गर्नुहोस्।'
          : 'Tip: Click any cell (like B2) to change marks or test =SUM(B2:B5), =AVERAGE(B2:B5), =MAX(B2:B5), =MIN(B2:B5).'}
      </p>
    </div>
  );
};

/* ==========================================================================
   9. SCRATCH BLOCK CODING LAB
   ========================================================================== */
type ScratchBlockType = 'move' | 'turnRight' | 'turnLeft' | 'say' | 'color';

interface ScratchBlock {
  id: string;
  type: ScratchBlockType;
}

const ScratchSubLab: React.FC<{ lang: ComputerLang }> = ({ lang }) => {
  const isNe = lang === 'ne';
  const [blocks, setBlocks] = useState<ScratchBlock[]>([
    { id: 'b1', type: 'say' },
    { id: 'b2', type: 'move' },
    { id: 'b3', type: 'turnRight' },
    { id: 'b4', type: 'move' },
    { id: 'b5', type: 'color' },
  ]);
  const [pos, setPos] = useState({ x: 140, y: 110, angle: 0 });
  const [bubble, setBubble] = useState('');
  const [spriteBg, setSpriteBg] = useState('#f97316');
  const [trail, setTrail] = useState<Array<{ x: number; y: number }>>([{ x: 140, y: 110 }]);

  const blockLabel = (type: ScratchBlockType) => {
    switch (type) {
      case 'move':
        return isNe ? '➡️ अगाडि सर 45 steps' : '➡️ move 45 steps';
      case 'turnRight':
        return isNe ? '↻ दायाँ घुम 90°' : '↻ turn right 90°';
      case 'turnLeft':
        return isNe ? '↺ बायाँ घुम 90°' : '↺ turn left 90°';
      case 'say':
        return isNe ? '💬 भन "नमस्ते!"' : '💬 say "Namaste!"';
      case 'color':
        return isNe ? '🎨 रङ बदल' : '🎨 change color';
    }
  };

  const runBlocks = () => {
    let x = 140;
    let y = 110;
    let angle = 0;
    let nextBubble = '';
    const colors = ['#f97316', '#3b82f6', '#10b981', '#8b5cf6', '#ec4899'];
    let colorIdx = 0;
    const pts: Array<{ x: number; y: number }> = [{ x, y }];

    for (const blk of blocks) {
      if (blk.type === 'move') {
        const rad = (angle * Math.PI) / 180;
        x = Math.min(255, Math.max(25, x + Math.cos(rad) * 45));
        y = Math.min(195, Math.max(25, y + Math.sin(rad) * 45));
        pts.push({ x, y });
      } else if (blk.type === 'turnRight') {
        angle = (angle + 90) % 360;
      } else if (blk.type === 'turnLeft') {
        angle = (angle + 270) % 360;
      } else if (blk.type === 'say') {
        nextBubble = isNe ? 'नमस्ते साथी!' : 'Namaste Friend!';
      } else if (blk.type === 'color') {
        colorIdx = (colorIdx + 1) % colors.length;
      }
    }

    setPos({ x, y, angle });
    setBubble(nextBubble);
    setSpriteBg(colors[colorIdx]);
    setTrail(pts);
    recordComputerLabActivity('scratch', 100);
  };

  const resetStage = () => {
    setPos({ x: 140, y: 110, angle: 0 });
    setBubble('');
    setSpriteBg('#f97316');
    setTrail([{ x: 140, y: 110 }]);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/50 p-4">
        <div className="text-xs font-bold text-amber-900">
          {isNe ? 'ब्लक थप्नुहोस् (Add Code Blocks):' : 'Add Code Blocks:'}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(['move', 'turnRight', 'turnLeft', 'say', 'color'] as ScratchBlockType[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setBlocks((prev) => [...prev, { id: `b_${Date.now()}_${Math.random()}`, type: t }])}
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-indigo-700"
            >
              <Plus className="h-3 w-3" /> {blockLabel(t)}
            </button>
          ))}
        </div>

        <div className="space-y-1.5 pt-2">
          <div className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-extrabold text-white">
            🚩 {isNe ? 'जब Run थिचिन्छ (When Run Clicked)' : 'When Run Clicked'}
          </div>
          {blocks.map((blk, idx) => (
            <div
              key={blk.id}
              className="flex items-center justify-between rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white"
            >
              <span>
                {idx + 1}. {blockLabel(blk.type)}
              </span>
              <button
                type="button"
                onClick={() => setBlocks((prev) => prev.filter((b) => b.id !== blk.id))}
                className="text-blue-100 hover:text-white"
              >
                ×
              </button>
            </div>
          ))}
        </div>

        <div className="flex gap-2 pt-2">
          <button
            type="button"
            onClick={runBlocks}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-700"
          >
            <Play className="h-3.5 w-3.5" /> {isNe ? 'चलाउनुहोस् (Run)' : 'Run Blocks'}
          </button>
          <button
            type="button"
            onClick={resetStage}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700"
          >
            <RotateCcw className="h-3.5 w-3.5" /> {isNe ? 'रिसेट' : 'Reset'}
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-sky-200 bg-sky-50 p-4 flex flex-col items-center justify-center">
        <div className="mb-2 text-xs font-bold text-sky-900">
          {isNe ? 'स्प्राइट स्टेज (Sprite Stage)' : 'Interactive Sprite Stage'}
        </div>
        <svg viewBox="0 0 280 220" className="w-full max-w-[320px] rounded-xl bg-white border border-sky-200 shadow-inner">
          {trail.length > 1 && (
            <polyline
              fill="none"
              stroke="#3b82f6"
              strokeWidth="3"
              strokeDasharray="5 4"
              points={trail.map((p) => `${p.x},${p.y}`).join(' ')}
            />
          )}
          <g transform={`translate(${pos.x}, ${pos.y}) rotate(${pos.angle})`}>
            <circle cx="0" cy="0" r="18" fill={spriteBg} />
            <text x="0" y="6" textAnchor="middle" fontSize="18">🐱</text>
          </g>
          {bubble && (
            <g transform={`translate(${Math.min(180, Math.max(20, pos.x - 45))}, ${Math.max(10, pos.y - 46)})`}>
              <rect width="100" height="24" rx="10" fill="#fef3c7" stroke="#f59e0b" />
              <text x="50" y="16" textAnchor="middle" fontSize="10" fontWeight="700" fill="#92400e">
                {bubble}
              </text>
            </g>
          )}
        </svg>
      </div>
    </div>
  );
};

/* ==========================================================================
   10. HTML & CSS LIVE CODING LAB
   ========================================================================== */
const HTML_STARTER = `<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: sans-serif; padding: 16px; background: #f0f9ff; color: #0f172a; }
    .card { background: white; border-radius: 12px; padding: 16px; border: 2px solid #38bdf8; }
    h1 { color: #1d4ed8; margin-top: 0; }
    .badge { display: inline-block; background: #10b981; color: white; padding: 4px 10px; border-radius: 999px; font-size: 12px; }
  </style>
</head>
<body>
  <div class="card">
    <span class="badge">Class 8-10 Web Lab</span>
    <h1>Namaste Nepal!</h1>
    <p>Edit this HTML and CSS code to design your own web page.</p>
    <ul>
      <li>HTML creates structure</li>
      <li>CSS adds colors and layout</li>
    </ul>
  </div>
</body>
</html>`;

const HtmlCssSubLab: React.FC<{ lang: ComputerLang }> = ({ lang }) => {
  const isNe = lang === 'ne';
  const [code, setCode] = useState(HTML_STARTER);
  const [previewDoc, setPreviewDoc] = useState(HTML_STARTER);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
          <Code2 className="h-4 w-4 text-indigo-600" />
          {isNe ? 'HTML / CSS कोडिङ एडिटर' : 'HTML / CSS Live Editor'}
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setCode(HTML_STARTER);
              setPreviewDoc(HTML_STARTER);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700"
          >
            {isNe ? 'उदाहरण रिसेट' : 'Reset Template'}
          </button>
          <button
            type="button"
            onClick={() => {
              setPreviewDoc(code);
              recordComputerLabActivity('html', 100);
            }}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-emerald-700"
          >
            <Play className="h-3.5 w-3.5" /> {isNe ? 'Preview चलाउनुहोस्' : 'Run Preview'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <textarea
          rows={13}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          spellCheck={false}
          className="w-full rounded-xl border border-slate-700 bg-slate-900 p-3.5 font-mono text-xs text-emerald-300 focus:border-sky-400 focus:outline-none"
        />
        <div className="rounded-xl border-2 border-slate-200 bg-white overflow-hidden">
          <div className="bg-slate-100 px-3 py-1.5 text-[11px] font-bold text-slate-600 border-b border-slate-200">
            🌐 {isNe ? 'सुरक्षित Live Preview (Sandboxed)' : 'Safe Live Preview (Sandboxed)'}
          </div>
          <iframe
            title="HTML Live Preview"
            sandbox=""
            srcDoc={previewDoc}
            className="h-[260px] w-full bg-white"
          />
        </div>
      </div>
    </div>
  );
};

/* ==========================================================================
   11. PYTHON CODING LAB (Powered by Safe Pure-TS Interpreter)
   ========================================================================== */
const PYTHON_SAMPLES = [
  {
    name: 'Marks & Average',
    code: `# Student Marks Program
name = "Sita"
marks = [85, 90, 95]
total = sum(marks)
print(f"Namaste {name}!")
print("Total Marks:", total)
print("Highest Mark:", max(marks))`,
  },
  {
    name: 'Loop & Table',
    code: `# Multiplication Table of 5
n = 5
for i in range(1, 6):
    print(f"{n} x {i} = {n * i}")`,
  },
  {
    name: 'Function & If-Else',
    code: `# Pass / Distinction Checker
def check_grade(score):
    if score >= 80:
        return "Distinction"
    elif score >= 40:
        return "Pass"
    else:
        return "Practice More"

print("Score 92 ->", check_grade(92))
print("Score 55 ->", check_grade(55))`,
  },
];

const PythonSubLab: React.FC<{ lang: ComputerLang }> = ({ lang }) => {
  const isNe = lang === 'ne';
  const [code, setCode] = useState(PYTHON_SAMPLES[0].code);
  const [output, setOutput] = useState<string[]>(() => runSafePythonCode(PYTHON_SAMPLES[0].code).output);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleRun = () => {
    const res = runSafePythonCode(code);
    setOutput(res.output);
    setErrorMsg(res.error);
    if (!res.error) {
      recordComputerLabActivity('python', 100);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {PYTHON_SAMPLES.map((sample) => (
            <button
              key={sample.name}
              type="button"
              onClick={() => {
                setCode(sample.code);
                const res = runSafePythonCode(sample.code);
                setOutput(res.output);
                setErrorMsg(res.error);
              }}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              🐍 {sample.name}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={handleRun}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-extrabold text-white hover:bg-emerald-700"
        >
          <Play className="h-3.5 w-3.5" /> {isNe ? 'Python चलाउनुहोस् (Run)' : 'Run Python'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <textarea
          rows={11}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          spellCheck={false}
          className="w-full rounded-xl border border-slate-700 bg-slate-900 p-3.5 font-mono text-xs sm:text-sm text-sky-200 focus:border-emerald-400 focus:outline-none"
        />
        <div className="rounded-xl border-2 border-slate-800 bg-slate-950 p-4 font-mono text-xs sm:text-sm text-emerald-300">
          <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            ▶ {isNe ? 'Python Console Output (Offline)' : 'Python Console Output (Offline)'}
          </div>
          {output.length === 0 && !errorMsg && (
            <div className="text-slate-500">
              {isNe ? 'कुनै Output छैन। print(...) प्रयोग गर्नुहोस्।' : 'No output yet. Use print(...) to show output.'}
            </div>
          )}
          {output.map((line, i) => (
            <div key={i} className="leading-relaxed">
              {line}
            </div>
          ))}
          {errorMsg && (
            <div className="mt-2 rounded-lg bg-rose-950/80 border border-rose-500/40 px-3 py-2 text-rose-300">
              {errorMsg}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ==========================================================================
   MAIN 11-LAB CONTAINER
   ========================================================================== */
export const ComputerPracticalLab: React.FC<ComputerPracticalLabProps> = ({
  lang,
  activeLab,
  onSelectLab,
}) => {
  const isNe = lang === 'ne';
  const [progress, setProgress] = useState<ComputerProgressState>(() => loadComputerProgress());

  useEffect(() => {
    return subscribeComputerProgress(setProgress);
  }, []);

  const meta = COMPUTER_LABS_META.find((m) => m.id === activeLab) || COMPUTER_LABS_META[0];

  return (
    <div className="space-y-4">
      {/* Honest Simulation Label */}
      <div className="flex items-start gap-2.5 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-xs text-sky-900">
        <Info className="h-4 w-4 shrink-0 text-sky-600 mt-0.5" />
        <div>
          <span className="font-bold">
            {isNe
              ? 'अभ्यास सिमुलेशन ल्याब (In-App Interactive Simulation): '
              : 'In-App Interactive Simulation Lab: '}
          </span>
          {isNe
            ? 'यो सुरक्षित अफलाइन अभ्यास सिमुलेटर हो जसले विद्यार्थीलाई वास्तविक Windows वा बाह्य सफ्टवेयर बिना नै प्रयोगात्मक सीप सिकाउँछ।'
            : 'These 11 labs are safe offline in-app practice simulators built for learning — not native Windows OS software.'}
        </div>
      </div>

      {/* 11 Lab Selector Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
        {COMPUTER_LABS_META.map((lab) => {
          const isActive = lab.id === activeLab;
          const isDone = (progress.labProgress[lab.id]?.completedCount || 0) > 0;
          return (
            <button
              key={lab.id}
              type="button"
              onClick={() => onSelectLab(lab.id)}
              className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-bold transition ${
                isActive
                  ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/50'
              }`}
            >
              <span className="flex items-center gap-1.5 truncate">
                {LAB_ICONS[lab.id]}
                <span className="truncate">{isNe ? lab.shortTitle.ne : lab.shortTitle.en}</span>
              </span>
              {isDone && (
                <CheckCircle2
                  className={`h-3.5 w-3.5 shrink-0 ${isActive ? 'text-emerald-200' : 'text-emerald-600'}`}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Active Lab Workspace Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
              {isNe ? meta.title.ne : meta.title.en}
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              {isNe ? meta.description.ne : meta.description.en}
            </p>
          </div>
          <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700 border border-indigo-200">
            {isNe ? meta.badgeNe : meta.badgeEn}
          </span>
        </div>

        {activeLab === 'mouse' && <MousePracticeSubLab lang={lang} />}
        {activeLab === 'keyboard' && <KeyboardPracticeSubLab lang={lang} />}
        {activeLab === 'typing' && <TypingMasterLab lang={lang} />}
        {activeLab === 'paint' && <PaintDrawingSubLab lang={lang} />}
        {activeLab === 'files' && <FileFolderSubLab lang={lang} />}
        {activeLab === 'calculator' && <CalculatorPracticeSubLab lang={lang} />}
        {activeLab === 'word' && <WordProcessingSubLab lang={lang} />}
        {activeLab === 'spreadsheet' && <SpreadsheetSubLab lang={lang} />}
        {activeLab === 'scratch' && <ScratchSubLab lang={lang} />}
        {activeLab === 'html' && <HtmlCssSubLab lang={lang} />}
        {activeLab === 'python' && <PythonSubLab lang={lang} />}
      </div>
    </div>
  );
};
