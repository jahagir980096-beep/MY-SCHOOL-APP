import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Calculator,
  Delete,
  History,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import {
  evaluateCalculatorExpression,
  type CalculatorAngleMode,
} from '../lib/calculatorEngine';

export type CalculatorMode = 'normal' | 'scientific';

interface HistoryEntry {
  id: string;
  expression: string;
  result: string;
}

interface SmartCalculatorPanelProps {
  isOpen: boolean;
  mode: CalculatorMode;
  onModeChange: (mode: CalculatorMode) => void;
  onClose: () => void;
  isNe: boolean;
}

const OPERATORS = new Set(['+', '-', '×', '÷', '^']);

export const SmartCalculatorPanel: React.FC<SmartCalculatorPanelProps> = ({
  isOpen,
  mode,
  onModeChange,
  onClose,
  isNe,
}) => {
  const [expression, setExpression] = useState<string>('');
  const [lastEvaluatedExpr, setLastEvaluatedExpr] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [justEvaluated, setJustEvaluated] = useState<boolean>(false);
  const [angleMode, setAngleMode] = useState<CalculatorAngleMode>('DEG');
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [lastAns, setLastAns] = useState<string>('0');
  const [memoryValue, setMemoryValue] = useState<string>('0');
  const [hasMemory, setHasMemory] = useState<boolean>(false);
  const panelRef = useRef<HTMLElement | null>(null);

  // Live preview of valid expressions while typing
  const livePreview = useMemo(() => {
    if (!expression.trim() || justEvaluated) return '';
    // Only show preview when expression contains an operator, function, constant, or bracket
    if (!/[+\-×÷^%!(πe√∛²³a-z]/i.test(expression)) return '';
    const res = evaluateCalculatorExpression(expression, angleMode, lastAns);
    if (!res.ok || res.formatted === expression) return '';
    return res.formatted;
  }, [expression, angleMode, justEvaluated, lastAns]);

  const appendValue = useCallback(
    (val: string, isFunction = false) => {
      setErrorMsg(null);
      setExpression((prev) => {
        if (justEvaluated) {
          setJustEvaluated(false);
          // Continue calculation if user taps an operator after "="
          if (OPERATORS.has(val) || val === '%' || val === '²' || val === '³' || val === '!') {
            return (prev || '0') + val;
          }
          // Start fresh expression on digit / function / constant / '('
          return isFunction ? `${val}(` : val;
        }

        // Prevent duplicate consecutive operators (replace previous operator cleanly)
        if (OPERATORS.has(val) && prev.length > 0 && OPERATORS.has(prev[prev.length - 1])) {
          // Allow negative sign after ×, ÷, ^, (
          if (val === '-' && prev[prev.length - 1] !== '-' && prev[prev.length - 1] !== '+') {
            return prev + val;
          }
          return prev.slice(0, -1) + val;
        }

        // Prevent multiple decimal points inside the same number segment
        if (val === '.') {
          const lastSegment = prev.split(/[+\-×÷^()]/).pop() || '';
          if (lastSegment.includes('.')) return prev;
          if (!lastSegment) return `${prev}0.`;
        }

        return prev + (isFunction ? `${val}(` : val);
      });
    },
    [justEvaluated]
  );

  const handleClear = useCallback(() => {
    setExpression('');
    setLastEvaluatedExpr('');
    setErrorMsg(null);
    setJustEvaluated(false);
  }, []);

  const handleBackspace = useCallback(() => {
    setErrorMsg(null);
    setJustEvaluated(false);
    setExpression((prev) => {
      if (!prev) return '';
      // Remove whole trailing function token like "sin(", "sqrt(", "asin(", "nthRoot(" cleanly
      const fnMatch = /(nthRoot|asin|acos|atan|sqrt|cbrt|sin|cos|tan|log|abs|exp|ln)\($/.exec(prev);
      if (fnMatch) {
        return prev.slice(0, prev.length - fnMatch[0].length);
      }
      if (prev.endsWith('Ans')) {
        return prev.slice(0, -3);
      }
      return prev.slice(0, -1);
    });
  }, []);

  const handleToggleSign = useCallback(() => {
    setErrorMsg(null);
    setJustEvaluated(false);
    setExpression((prev) => {
      if (!prev) return '-';
      if (prev.startsWith('-') && !/[+×÷^]/.test(prev.slice(1))) {
        return prev.slice(1);
      }
      if (/^[0-9.]+$/.test(prev)) {
        return `-${prev}`;
      }
      return `-(${prev})`;
    });
  }, []);

  const handleReciprocal = useCallback(() => {
    setErrorMsg(null);
    setExpression((prev) => {
      const target = prev.trim() || '0';
      const evalRes = evaluateCalculatorExpression(`1/(${target})`, angleMode, lastAns);
      if (!evalRes.ok) {
        setErrorMsg('Math Error');
        return prev;
      }
      setLastEvaluatedExpr(`1/(${target})`);
      setLastAns(evalRes.formatted);
      setJustEvaluated(true);
      return evalRes.formatted;
    });
  }, [angleMode, lastAns]);

  const handleMemoryAction = useCallback(
    (action: 'MC' | 'MR' | 'M+' | 'M-') => {
      setErrorMsg(null);
      if (action === 'MC') {
        setMemoryValue('0');
        setHasMemory(false);
        return;
      }
      if (action === 'MR') {
        appendValue(memoryValue);
        return;
      }
      const currentExpr = expression.trim() || '0';
      const evalRes = evaluateCalculatorExpression(currentExpr, angleMode, lastAns);
      if (!evalRes.ok) {
        setErrorMsg('Math Error');
        return;
      }
      const op = action === 'M+' ? '+' : '-';
      const nextMem = evaluateCalculatorExpression(
        `(${memoryValue})${op}(${evalRes.formatted})`,
        angleMode,
        lastAns
      );
      if (!nextMem.ok) {
        setErrorMsg('Math Error');
        return;
      }
      setMemoryValue(nextMem.formatted);
      setHasMemory(nextMem.formatted !== '0');
    },
    [angleMode, appendValue, expression, lastAns, memoryValue]
  );

  const handleEvaluate = useCallback(() => {
    if (!expression.trim()) return;
    const res = evaluateCalculatorExpression(expression, angleMode, lastAns);
    if (!res.ok) {
      setErrorMsg('Math Error');
      return;
    }
    setErrorMsg(null);
    setLastEvaluatedExpr(expression);
    setLastAns(res.formatted);
    setExpression(res.formatted);
    setJustEvaluated(true);
    setHistory((prev) =>
      [
        {
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          expression,
          result: res.formatted,
        },
        ...prev,
      ].slice(0, 15)
    );
  }, [expression, angleMode, lastAns]);

  // Keyboard support (numbers, operators, Enter/=, Backspace, Delete, ESC to close)
  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      // Do not hijack typing if user is actively editing an input/textarea elsewhere on the dashboard
      const target = e.target as HTMLElement | null;
      const isEditableElsewhere =
        target &&
        !panelRef.current?.contains(target) &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isEditableElsewhere || e.ctrlKey || e.metaKey || e.altKey) {
        return;
      }

      const key = e.key;
      if (key >= '0' && key <= '9') {
        e.preventDefault();
        appendValue(key);
      } else if (key === '.') {
        e.preventDefault();
        appendValue('.');
      } else if (key === '+') {
        e.preventDefault();
        appendValue('+');
      } else if (key === '-') {
        e.preventDefault();
        appendValue('-');
      } else if (key === '*') {
        e.preventDefault();
        appendValue('×');
      } else if (key === '/') {
        e.preventDefault();
        appendValue('÷');
      } else if (key === '%') {
        e.preventDefault();
        appendValue('%');
      } else if (key === '(' || key === ')') {
        e.preventDefault();
        appendValue(key);
      } else if (key === '^') {
        e.preventDefault();
        appendValue('^');
      } else if (key === '!') {
        e.preventDefault();
        appendValue('!');
      } else if (key === ',') {
        e.preventDefault();
        appendValue(',');
      } else if (key === 'Enter' || key === '=') {
        e.preventDefault();
        handleEvaluate();
      } else if (key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (key === 'Delete' || key === 'c' || key === 'C') {
        e.preventDefault();
        handleClear();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, appendValue, handleEvaluate, handleBackspace, handleClear]);

  if (!isOpen) return null;

  const isScientific = mode === 'scientific';

  const btnBase =
    'flex min-h-[44px] sm:min-h-[46px] items-center justify-center rounded-xl font-semibold transition-all active:scale-[0.97] select-none touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500';
  const btnNum = `${btnBase} bg-white text-slate-900 text-base border border-slate-200/90 hover:bg-sky-50 hover:border-sky-300 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700 dark:hover:bg-slate-700`;
  const btnOp = `${btnBase} bg-blue-50 text-blue-800 text-base border border-blue-200/80 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/70 dark:hover:bg-blue-900/60`;
  const btnSci = `${btnBase} min-h-[38px] sm:min-h-[40px] bg-slate-100 text-slate-800 text-xs sm:text-[13px] border border-slate-200/80 hover:bg-indigo-50 hover:text-indigo-800 hover:border-indigo-200 dark:bg-slate-800/80 dark:text-slate-200 dark:border-slate-700 dark:hover:bg-indigo-950/60 dark:hover:text-indigo-300`;
  const btnClear = `${btnBase} bg-rose-50 text-rose-700 text-sm font-bold border border-rose-200/80 hover:bg-rose-100 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/70 dark:hover:bg-rose-900/50`;
  const btnEqual = `${btnBase} bg-blue-700 text-white text-lg font-bold shadow-xs hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500`;

  return (
    <aside
      ref={panelRef}
      aria-label={isNe ? 'क्याल्कुलेटर' : 'Smart Calculator'}
      className={`z-30 flex shrink-0 flex-col border-t border-sky-200/90 bg-slate-50/98 shadow-lg backdrop-blur transition-[width] duration-200 dark:border-slate-800 dark:bg-slate-900/98 w-full max-h-[60dvh] lg:max-h-none lg:h-full lg:border-t-0 lg:border-l pb-16 lg:pb-0 ${
        isScientific ? 'lg:w-[410px] xl:w-[430px]' : 'lg:w-[330px] xl:w-[350px]'
      }`}
    >
      {/* Top Calculator Header */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-sky-200/80 bg-white px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-700 text-white">
            <Calculator className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
              {isNe ? 'क्याल्कुलेटर' : 'Calculator'}
            </p>
            <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 truncate">
              {isScientific
                ? isNe
                  ? 'वैज्ञानिक मोड (Scientific)'
                  : 'Scientific Mode'
                : isNe
                  ? 'सामान्य मोड (Normal)'
                  : 'Normal Mode'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            title={isNe ? 'हिसाब इतिहास (History)' : 'Calculation History'}
            className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
              showHistory
                ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            <History className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            title={isNe ? 'बन्द गर्नुहोस् (ESC)' : 'Close Calculator (ESC)'}
            aria-label="Close calculator"
            className="flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-rose-950/50 dark:hover:text-rose-300"
          >
            <X className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">ESC</span>
          </button>
        </div>
      </div>

      {/* Mode Switcher: Normal vs Scientific (+ DEG/RAD toggle) */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200/80 bg-white/70 px-3.5 py-2 dark:border-slate-800 dark:bg-slate-900/60">
        <div
          className="inline-flex flex-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800"
          role="tablist"
          aria-label="Calculator mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={!isScientific}
            onClick={() => onModeChange('normal')}
            className={`flex-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors ${
              !isScientific
                ? 'bg-blue-700 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            {isNe ? 'Normal' : 'Normal'}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isScientific}
            onClick={() => onModeChange('scientific')}
            className={`flex-1 inline-flex items-center justify-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors ${
              isScientific
                ? 'bg-indigo-700 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            <Sparkles className="h-3 w-3" />
            <span>Scientific</span>
          </button>
        </div>

        {isScientific && (
          <button
            type="button"
            onClick={() => setAngleMode((m) => (m === 'DEG' ? 'RAD' : 'DEG'))}
            title="Switch Degrees / Radians"
            className="h-8 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 font-mono-num text-xs font-bold text-indigo-800 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300"
          >
            {angleMode}
          </button>
        )}
      </div>

      {/* Scrollable Body (Display + Optional History + Keypad) */}
      <div className="flex flex-1 flex-col overflow-y-auto p-3 gap-3">
        {/* LCD Display */}
        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-right shadow-inner dark:border-slate-700 dark:bg-slate-950">
          <div className="min-h-[18px] font-mono-num text-xs font-medium text-slate-400 dark:text-slate-500 truncate">
            {lastEvaluatedExpr ? `${lastEvaluatedExpr} =` : isScientific ? `${angleMode} · Keyboard Ready` : 'Keyboard & Touch Ready'}
          </div>
          <div
            data-testid="calculator-display"
            className="mt-1 min-h-[38px] overflow-x-auto whitespace-nowrap font-mono-num text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white"
          >
            {expression || '0'}
          </div>
          <div className="mt-1 min-h-[18px] font-mono-num text-xs font-semibold">
            {errorMsg ? (
              <span className="text-rose-600 dark:text-rose-400">{errorMsg}</span>
            ) : livePreview ? (
              <span className="text-emerald-700 dark:text-emerald-400">= {livePreview}</span>
            ) : (
              <span className="text-transparent select-none">.</span>
            )}
          </div>
        </div>

        {/* Optional Session History Drawer */}
        {showHistory && (
          <div className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-700 dark:bg-slate-800/70">
            <div className="flex items-center justify-between pb-1.5 border-b border-slate-100 dark:border-slate-700">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {isNe ? 'अघिल्ला हिसाबहरू' : 'Recent Calculations'}
              </span>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={() => setHistory([])}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:underline dark:text-rose-400"
                >
                  <RotateCcw className="h-3 w-3" />
                  Clear
                </button>
              )}
            </div>
            {history.length === 0 ? (
              <p className="py-2 text-center text-xs text-slate-400">
                {isNe ? 'अहिलेसम्म कुनै हिसाब छैन।' : 'No calculations yet.'}
              </p>
            ) : (
              <div className="mt-1.5 max-h-28 space-y-1 overflow-y-auto">
                {history.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setExpression(item.result);
                      setLastEvaluatedExpr(item.expression);
                      setJustEvaluated(true);
                      setErrorMsg(null);
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-2 py-1 text-left font-mono-num text-xs hover:bg-sky-50 dark:hover:bg-slate-700/70"
                  >
                    <span className="truncate text-slate-500 dark:text-slate-400">{item.expression}</span>
                    <span className="ml-2 shrink-0 font-bold text-slate-900 dark:text-white">= {item.result}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Scientific Functions Grid */}
        {isScientific && (
          <div className="grid grid-cols-5 gap-1.5">
            <button type="button" onClick={() => appendValue('sin', true)} className={btnSci}>sin</button>
            <button type="button" onClick={() => appendValue('cos', true)} className={btnSci}>cos</button>
            <button type="button" onClick={() => appendValue('tan', true)} className={btnSci}>tan</button>
            <button type="button" onClick={() => appendValue('log', true)} className={btnSci}>log</button>
            <button type="button" onClick={() => appendValue('ln', true)} className={btnSci}>ln</button>

            <button type="button" onClick={() => appendValue('asin', true)} className={btnSci}>sin⁻¹</button>
            <button type="button" onClick={() => appendValue('acos', true)} className={btnSci}>cos⁻¹</button>
            <button type="button" onClick={() => appendValue('atan', true)} className={btnSci}>tan⁻¹</button>
            <button type="button" onClick={() => appendValue('10^')} className={btnSci}>10ˣ</button>
            <button type="button" onClick={() => appendValue('exp', true)} className={btnSci}>eˣ</button>

            <button type="button" onClick={() => appendValue('²')} className={btnSci}>x²</button>
            <button type="button" onClick={() => appendValue('√', true)} className={btnSci}>√x</button>
            <button type="button" onClick={() => appendValue('^')} className={btnSci}>xʸ</button>
            <button type="button" onClick={() => appendValue('(')} className={btnSci}>(</button>
            <button type="button" onClick={() => appendValue(')')} className={btnSci}>)</button>

            <button type="button" onClick={() => appendValue('π')} className={btnSci}>π</button>
            <button type="button" onClick={() => appendValue('e')} className={btnSci}>e</button>
            <button type="button" onClick={() => appendValue('!')} className={btnSci}>n!</button>
            <button type="button" onClick={handleReciprocal} className={btnSci}>1/x</button>
            <button type="button" onClick={() => appendValue('abs', true)} className={btnSci}>|x|</button>

            <button type="button" onClick={() => appendValue('³')} className={btnSci}>x³</button>
            <button type="button" onClick={() => appendValue('nthRoot', true)} title="nthRoot(x,n)" className={btnSci}>ⁿ√x</button>
            <button type="button" onClick={() => handleMemoryAction('MC')} className={btnSci}>MC</button>
            <button type="button" onClick={() => handleMemoryAction('MR')} className={`${btnSci} ${hasMemory ? 'ring-1 ring-indigo-400' : ''}`}>MR</button>
            <button type="button" onClick={() => appendValue('Ans')} className={btnSci}>Ans</button>
            <button type="button" onClick={() => handleMemoryAction('M+')} className={btnSci}>M+</button>
            <button type="button" onClick={() => handleMemoryAction('M-')} className={btnSci}>M−</button>
            <button type="button" onClick={() => appendValue('cbrt', true)} className={btnSci}>∛x</button>
            <button type="button" onClick={() => appendValue(',')} className={btnSci}>,</button>
            <button type="button" onClick={() => appendValue('e+')} title="Scientific Notation" className={btnSci}>EE</button>
          </div>
        )}

        {/* Primary Normal Keypad */}
        <div className="grid grid-cols-4 gap-2">
          <button type="button" onClick={handleClear} className={btnClear}>C</button>
          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Backspace"
            title="Backspace"
            className={btnOp}
          >
            <Delete className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => appendValue('%')} className={btnOp}>%</button>
          <button type="button" onClick={() => appendValue('÷')} className={btnOp}>÷</button>

          <button type="button" onClick={() => appendValue('7')} className={btnNum}>7</button>
          <button type="button" onClick={() => appendValue('8')} className={btnNum}>8</button>
          <button type="button" onClick={() => appendValue('9')} className={btnNum}>9</button>
          <button type="button" onClick={() => appendValue('×')} className={btnOp}>×</button>

          <button type="button" onClick={() => appendValue('4')} className={btnNum}>4</button>
          <button type="button" onClick={() => appendValue('5')} className={btnNum}>5</button>
          <button type="button" onClick={() => appendValue('6')} className={btnNum}>6</button>
          <button type="button" onClick={() => appendValue('-')} className={btnOp}>−</button>

          <button type="button" onClick={() => appendValue('1')} className={btnNum}>1</button>
          <button type="button" onClick={() => appendValue('2')} className={btnNum}>2</button>
          <button type="button" onClick={() => appendValue('3')} className={btnNum}>3</button>
          <button type="button" onClick={() => appendValue('+')} className={btnOp}>+</button>

          <button type="button" onClick={handleToggleSign} className={btnNum}>±</button>
          <button type="button" onClick={() => appendValue('0')} className={btnNum}>0</button>
          <button type="button" onClick={() => appendValue('.')} className={btnNum}>.</button>
          <button type="button" onClick={handleEvaluate} className={btnEqual}>=</button>
        </div>
      </div>
    </aside>
  );
};
