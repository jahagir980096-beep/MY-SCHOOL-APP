/**
 * MY SMART SCHOOL — Scientific Calculator Calculation Engine
 * Powered by Math.js configured with 64-digit arbitrary-precision BigNumber.
 * ZERO eval() / ZERO Function(). Strict real-domain & BODMAS accuracy.
 */
import { create, all, type BigNumber, type MathJsInstance } from 'mathjs';

export type AngleMode = 'DEG' | 'RAD';
export type CalculatorAngleMode = AngleMode;

export interface CalculatorEvalResult {
  ok: boolean;
  value?: number;
  formatted: string;
  error?: string;
}

const math: MathJsInstance = create(all, {
  number: 'BigNumber',
  precision: 64,
});

const BN = (val: string | number | BigNumber): BigNumber => math.bignumber(val);

const ZERO = BN(0);
const ONE = BN(1);
const NEG_ONE = BN(-1);
const DEG_HALF_TURN = BN(180);
const DEG_RIGHT_ANGLE = BN(90);
const ZERO_SNAP_EPSILON = BN('1e-50');
const MAX_FACTORIAL = 1000;
const MAX_EXP_ARG = BN(10000);

const MATH_FUNCTIONS = new Set([
  'asin',
  'acos',
  'atan',
  'sqrt',
  'cbrt',
  'nthroot',
  'sin',
  'cos',
  'tan',
  'log',
  'ln',
  'abs',
  'exp',
]);

// Security: block unsafe Math.js assignment/statement/indexing syntax
const UNSAFE_SYNTAX_RE = /[=;\[\]{}"'`\\$@#&|~<>:?]/;

function isBigNumberLike(v: unknown): v is BigNumber {
  return (
    typeof v === 'object' &&
    v !== null &&
    'isBigNumber' in v &&
    Boolean((v as { isBigNumber?: unknown }).isBigNumber)
  );
}

function isComplexLike(v: unknown): boolean {
  return (
    typeof v === 'object' &&
    v !== null &&
    'isComplex' in v &&
    Boolean((v as { isComplex?: unknown }).isComplex)
  );
}

function assertRealBigNumber(v: unknown): BigNumber {
  if (isComplexLike(v)) {
    throw new Error('Math Error');
  }
  if (isBigNumberLike(v)) {
    if (!v.isFinite() || v.isNaN()) {
      throw new Error('Math Error');
    }
    return v;
  }
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) {
      throw new Error('Math Error');
    }
    return BN(v);
  }
  throw new Error('Math Error');
}

function snapTinyZero(bn: BigNumber): BigNumber {
  if (bn.isZero()) return ZERO;
  if (bn.abs().lt(ZERO_SNAP_EPSILON)) return ZERO;
  return bn;
}

function getPi(): BigNumber {
  return BN(math.pi as unknown as BigNumber);
}

function getE(): BigNumber {
  return BN(math.e as unknown as BigNumber);
}

function toRadians(x: BigNumber, angleMode: AngleMode): BigNumber {
  if (angleMode === 'DEG') {
    return math.divide(math.multiply(x, getPi()), DEG_HALF_TURN) as BigNumber;
  }
  return x;
}

function fromRadians(x: BigNumber, angleMode: AngleMode): BigNumber {
  if (angleMode === 'DEG') {
    return math.divide(math.multiply(x, DEG_HALF_TURN), getPi()) as BigNumber;
  }
  return x;
}

function isOddMultipleOf90(deg: BigNumber): boolean {
  // Check whether (deg - 90) / 180 is an integer (within tiny epsilon)
  const shifted = math.divide(math.subtract(deg, DEG_RIGHT_ANGLE), DEG_HALF_TURN) as BigNumber;
  const rounded = shifted.round();
  return shifted.minus(rounded).abs().lt(ZERO_SNAP_EPSILON);
}

function isMultipleOf180(deg: BigNumber): boolean {
  const turns = math.divide(deg, DEG_HALF_TURN) as BigNumber;
  const rounded = turns.round();
  return turns.minus(rounded).abs().lt(ZERO_SNAP_EPSILON);
}

const rawFactorial = math.factorial.bind(math);

function safeFactorial(raw: unknown): BigNumber {
  const x = assertRealBigNumber(raw);
  if (x.lt(ZERO) || !x.isInteger()) {
    throw new Error('Math Error');
  }
  if (x.gt(MAX_FACTORIAL)) {
    throw new Error('Math Error');
  }
  const res = assertRealBigNumber(rawFactorial(x));
  return res;
}

// Ensure postfix `!` operator enforces domain and overflow guards instead of bypassing scope
math.import(
  {
    factorial: safeFactorial,
  },
  { override: true }
);

function safeNthRoot(rawX: unknown, rawN: unknown): BigNumber {
  const x = assertRealBigNumber(rawX);
  const n = assertRealBigNumber(rawN);
  if (n.isZero()) {
    throw new Error('Math Error');
  }
  if (x.lt(ZERO)) {
    if (!n.isInteger() || n.mod(2).isZero()) {
      throw new Error('Math Error');
    }
  }
  return assertRealBigNumber(math.nthRoot(x, n));
}

function buildScope(angleMode: AngleMode, ansValue?: string) {
  const ansBn = (() => {
    if (!ansValue || ansValue === 'Math Error') return ZERO;
    try {
      return assertRealBigNumber(BN(ansValue));
    } catch {
      return ZERO;
    }
  })();

  return {
    sin: (raw: unknown): BigNumber => {
      const x = assertRealBigNumber(raw);
      if (angleMode === 'DEG' && isMultipleOf180(x)) return ZERO;
      if (angleMode === 'DEG') {
        const mod360 = x.mod(360).plus(360).mod(360);
        if (mod360.eq(30) || mod360.eq(150)) return BN('0.5');
        if (mod360.eq(210) || mod360.eq(330)) return BN('-0.5');
        if (mod360.eq(90)) return ONE;
        if (mod360.eq(270)) return NEG_ONE;
      }
      const res = assertRealBigNumber(math.sin(toRadians(x, angleMode)));
      return snapTinyZero(res);
    },

    cos: (raw: unknown): BigNumber => {
      const x = assertRealBigNumber(raw);
      if (angleMode === 'DEG') {
        if (isOddMultipleOf90(x)) return ZERO;
        const mod360 = x.mod(360).plus(360).mod(360);
        if (mod360.eq(60) || mod360.eq(300)) return BN('0.5');
        if (mod360.eq(120) || mod360.eq(240)) return BN('-0.5');
        if (mod360.eq(0)) return ONE;
        if (mod360.eq(180)) return NEG_ONE;
      }
      const res = assertRealBigNumber(math.cos(toRadians(x, angleMode)));
      return snapTinyZero(res);
    },

    tan: (raw: unknown): BigNumber => {
      const x = assertRealBigNumber(raw);
      if (angleMode === 'DEG') {
        if (isOddMultipleOf90(x)) {
          throw new Error('Math Error');
        }
        if (isMultipleOf180(x)) return ZERO;
        const mod180 = x.mod(180).plus(180).mod(180);
        if (mod180.eq(45)) return ONE;
        if (mod180.eq(135)) return NEG_ONE;
      } else {
        const rad = x;
        const c = assertRealBigNumber(math.cos(rad));
        if (c.abs().lt(ZERO_SNAP_EPSILON)) {
          throw new Error('Math Error');
        }
      }
      const res = assertRealBigNumber(math.tan(toRadians(x, angleMode)));
      return snapTinyZero(res);
    },

    asin: (raw: unknown): BigNumber => {
      const x = assertRealBigNumber(raw);
      if (x.lt(NEG_ONE) || x.gt(ONE)) {
        throw new Error('Math Error');
      }
      if (angleMode === 'DEG') {
        if (x.eq(BN('0.5'))) return BN(30);
        if (x.eq(BN('-0.5'))) return BN(-30);
        if (x.eq(ONE)) return BN(90);
        if (x.eq(NEG_ONE)) return BN(-90);
        if (x.isZero()) return ZERO;
      }
      return snapTinyZero(fromRadians(assertRealBigNumber(math.asin(x)), angleMode));
    },

    acos: (raw: unknown): BigNumber => {
      const x = assertRealBigNumber(raw);
      if (x.lt(NEG_ONE) || x.gt(ONE)) {
        throw new Error('Math Error');
      }
      if (angleMode === 'DEG') {
        if (x.eq(BN('0.5'))) return BN(60);
        if (x.eq(BN('-0.5'))) return BN(120);
        if (x.eq(ONE)) return ZERO;
        if (x.eq(NEG_ONE)) return BN(180);
        if (x.isZero()) return BN(90);
      }
      return snapTinyZero(fromRadians(assertRealBigNumber(math.acos(x)), angleMode));
    },

    atan: (raw: unknown): BigNumber => {
      const x = assertRealBigNumber(raw);
      if (angleMode === 'DEG') {
        if (x.eq(ONE)) return BN(45);
        if (x.eq(NEG_ONE)) return BN(-45);
        if (x.isZero()) return ZERO;
      }
      return snapTinyZero(fromRadians(assertRealBigNumber(math.atan(x)), angleMode));
    },

    log: (raw: unknown): BigNumber => {
      const x = assertRealBigNumber(raw);
      if (x.lte(ZERO)) {
        throw new Error('Math Error');
      }
      return snapTinyZero(assertRealBigNumber(math.log10(x)));
    },

    ln: (raw: unknown): BigNumber => {
      const x = assertRealBigNumber(raw);
      if (x.lte(ZERO)) {
        throw new Error('Math Error');
      }
      return snapTinyZero(assertRealBigNumber(math.log(x)));
    },

    sqrt: (raw: unknown): BigNumber => {
      const x = assertRealBigNumber(raw);
      if (x.lt(ZERO)) {
        throw new Error('Math Error');
      }
      return assertRealBigNumber(math.sqrt(x));
    },

    cbrt: (raw: unknown): BigNumber => {
      const x = assertRealBigNumber(raw);
      return assertRealBigNumber(math.cbrt(x));
    },

    nthRoot: (x: unknown, n: unknown): BigNumber => safeNthRoot(x, n),

    abs: (raw: unknown): BigNumber => {
      const x = assertRealBigNumber(raw);
      return assertRealBigNumber(math.abs(x));
    },

    exp: (raw: unknown): BigNumber => {
      const x = assertRealBigNumber(raw);
      if (x.abs().gt(MAX_EXP_ARG)) {
        throw new Error('Math Error');
      }
      return assertRealBigNumber(math.exp(x));
    },

    factorial: (raw: unknown): BigNumber => safeFactorial(raw),

    pi: getPi(),
    e: getE(),
    Ans: ansBn,
    ans: ansBn,
  };
}

/**
 * Wraps postfix `%` operands with `(.../100)` so Math.js evaluates percentage
 * instead of modulo, preserving precedence for cases like `100/50%` => `200`,
 * `200*10%` => `20`, `(20+30)%` => `0.5`, and `50%` => `0.5`.
 */
function convertPostfixPercent(expr: string): string {
  let out = expr;
  let guard = 0;

  while (out.includes('%') && guard < 64) {
    guard++;
    const idx = out.indexOf('%');
    if (idx <= 0) {
      throw new Error('Math Error');
    }

    let start = idx - 1;
    const prev = out[start];

    if (prev === ')') {
      let depth = 0;
      while (start >= 0) {
        if (out[start] === ')') depth++;
        else if (out[start] === '(') {
          depth--;
          if (depth === 0) break;
        }
        start--;
      }
      if (start < 0) throw new Error('Math Error');
      // Include preceding function name (e.g. sin(30)%)
      while (start > 0 && /[a-zA-Z]/.test(out[start - 1])) {
        start--;
      }
    } else if (/[0-9.a-zA-Z]/.test(prev)) {
      while (start > 0 && /[0-9.a-zA-Z]/.test(out[start - 1])) {
        start--;
      }
      // Handle scientific notation like 1e-2%
      if (
        start >= 2 &&
        (out[start - 1] === '+' || out[start - 1] === '-') &&
        (out[start - 2] === 'e' || out[start - 2] === 'E') &&
        start >= 3 &&
        /[0-9.]/.test(out[start - 3])
      ) {
        start -= 3;
        while (start > 0 && /[0-9.]/.test(out[start - 1])) {
          start--;
        }
      }
    } else {
      throw new Error('Math Error');
    }

    const operand = out.slice(start, idx);
    out = `${out.slice(0, start)}((${operand})/100)${out.slice(idx + 1)}`;
  }

  if (out.includes('%')) {
    throw new Error('Math Error');
  }
  return out;
}

/**
 * Normalizes calculator display syntax into safe Math.js expression syntax.
 * Handles Unicode operators, superscripts, roots without parens, %, and implicit multiplication.
 */
function normalizeExpression(raw: string): string {
  let expr = raw
    .trim()
    .replace(/\s+/g, '')
    .replace(/×/g, '*')
    .replace(/·/g, '*')
    .replace(/÷/g, '/')
    .replace(/[−–—]/g, '-')
    .replace(/π/g, 'pi')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3');

  if (!expr) return '';

  if (UNSAFE_SYNTAX_RE.test(expr)) {
    throw new Error('Math Error');
  }

  // Convert Unicode roots cleanly with implicit multiplication and bare-argument wrapping:
  // e.g. 5√4 -> 5*sqrt(4), √144 -> sqrt(144), √(9+16) -> sqrt(9+16), ∛27 -> cbrt(27)
  expr = expr
    .replace(/([0-9.)!])([√∛])/g, '$1*$2')
    .replace(/(\bpi|\bAns|\bans)([√∛])/g, '$1*$2')
    .replace(/√([0-9]+(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?|pi\b|Ans\b|ans\b|e\b)/g, 'sqrt($1)')
    .replace(/∛([0-9]+(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?|pi\b|Ans\b|ans\b|e\b)/g, 'cbrt($1)')
    .replace(/√/g, 'sqrt')
    .replace(/∛/g, 'cbrt');

  // Convert bare function calls without parens (e.g. sqrt144 -> sqrt(144), sin30 -> sin(30), 5sqrt4 -> 5*sqrt(4))
  expr = expr.replace(
    /(^|[^a-zA-Z])(asin|acos|atan|sqrt|cbrt|sin|cos|tan|log|ln|abs|exp)(?!\()([0-9]+(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?|pi|Ans|ans|e)(?![a-zA-Z])/g,
    '$1$2($3)'
  );

  // Convert postfix % into exact division by 100 before implicit multiplication
  expr = convertPostfixPercent(expr);

  // Implicit multiplication rules (carefully preserves scientific notation like 1.5e-4):
  expr = expr
    // 2(3+4) -> 2*(3+4), (2)(3) -> (2)*(3), 5!(2) -> 5!*(2)
    .replace(/(\d|\)|!)(\()/g, '$1*$2')
    // (2)3 -> (2)*3, (2)pi -> (2)*pi, (2)sin(30) -> (2)*sin(30)
    .replace(/(\))(\d|pi\b|Ans\b|ans\b|e\b|asin\b|acos\b|atan\b|sqrt\b|cbrt\b|nthRoot\b|nthroot\b|sin\b|cos\b|tan\b|log\b|ln\b|abs\b|exp\b)/g, '$1*$2')
    // 5!2 -> 5!*2, 5!pi -> 5!*pi
    .replace(/(!)(\d|pi\b|Ans\b|ans\b|e\b|asin\b|acos\b|atan\b|sqrt\b|cbrt\b|nthRoot\b|nthroot\b|sin\b|cos\b|tan\b|log\b|ln\b|abs\b|exp\b)/g, '$1*$2')
    // 2pi -> 2*pi, 5sqrt(4) -> 5*sqrt(4), 3sin(30) -> 3*sin(30), 2Ans -> 2*Ans
    .replace(/(\d)(pi\b|Ans\b|ans\b|asin\b|acos\b|atan\b|sqrt\b|cbrt\b|nthRoot\b|nthroot\b|sin\b|cos\b|tan\b|log\b|ln\b|abs\b|exp\b)/g, '$1*$2')
    // 2e -> 2*e ONLY when `e` is NOT followed by digits or +/-digit (i.e. NOT scientific notation 1e5 / 1e-4)
    .replace(/(\d)(e)(?![0-9+-])/g, '$1*$2')
    // pi followed by (, digit, pi, e, Ans, or function
    .replace(/\b(pi)(\(|[0-9]|pi\b|e\b|Ans\b|ans\b|asin\b|acos\b|atan\b|sqrt\b|cbrt\b|nthRoot\b|nthroot\b|sin\b|cos\b|tan\b|log\b|ln\b|abs\b|exp\b)/g, '$1*$2')
    // Ans followed by (, digit, pi, e, or function
    .replace(/\b(Ans|ans)(\(|[0-9]|pi\b|e\b|asin\b|acos\b|atan\b|sqrt\b|cbrt\b|nthRoot\b|nthroot\b|sin\b|cos\b|tan\b|log\b|ln\b|abs\b|exp\b)/g, '$1*$2')
    // standalone e followed by (, pi, Ans, or function (avoid scientific notation 2e3)
    .replace(/(?<![a-zA-Z0-9.])(e)(\(|pi\b|Ans\b|ans\b|asin\b|acos\b|atan\b|sqrt\b|cbrt\b|nthRoot\b|nthroot\b|sin\b|cos\b|tan\b|log\b|ln\b|abs\b|exp\b)/g, '$1*$2')
    // Normalize nthroot -> nthRoot
    .replace(/\bnthroot\b/gi, 'nthRoot');

  // Auto-balance trailing missing closing parentheses for smooth calculator UX (e.g. "sin(30" -> "sin(30)")
  let openCount = 0;
  for (let i = 0; i < expr.length; i++) {
    if (expr[i] === '(') openCount++;
    else if (expr[i] === ')') {
      openCount--;
      if (openCount < 0) throw new Error('Math Error');
    }
  }
  while (openCount > 0) {
    expr += ')';
    openCount--;
  }

  return expr;
}

function formatBigNumber(bn: BigNumber): string {
  const clean = snapTinyZero(bn);
  if (clean.isZero()) return '0';

  const formatted = math.format(clean, {
    precision: 16,
    notation: 'auto',
    lowerExp: -9,
    upperExp: 15,
  });

  if (formatted === 'NaN' || formatted === 'Infinity' || formatted === '-Infinity') {
    throw new Error('Math Error');
  }
  return formatted;
}

/**
 * Primary Math.js BigNumber calculation function.
 * Returns formatted string result or "Math Error" for invalid expressions/domains.
 */
export function calculate(
  expression: string,
  angleMode: AngleMode = 'DEG',
  ansValue?: string
): string {
  try {
    if (!expression || !expression.trim()) return '0';

    const normalized = normalizeExpression(expression);
    if (!normalized) return '0';

    const scope = buildScope(angleMode, ansValue);
    const rawResult = math.evaluate(normalized, scope);

    if (typeof rawResult === 'function') {
      return 'Math Error';
    }

    const bn = assertRealBigNumber(rawResult);
    return formatBigNumber(bn);
  } catch {
    return 'Math Error';
  }
}

/**
 * Structured evaluator used by SmartCalculatorPanel.
 * Preserves existing interface while delegating 100% of math to Math.js BigNumber engine.
 */
export function evaluateCalculatorExpression(
  expression: string,
  angleMode: CalculatorAngleMode = 'DEG',
  ansValue?: string
): CalculatorEvalResult {
  const trimmed = (expression || '').trim();
  if (!trimmed) {
    return { ok: true, value: 0, formatted: '0' };
  }

  const formatted = calculate(trimmed, angleMode, ansValue);
  if (formatted === 'Math Error') {
    return {
      ok: false,
      formatted: 'Math Error',
      error: 'Math Error',
    };
  }

  const numeric = Number(formatted);
  return {
    ok: true,
    value: Number.isFinite(numeric) ? numeric : undefined,
    formatted,
  };
}

export { MATH_FUNCTIONS };
