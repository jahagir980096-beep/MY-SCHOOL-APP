/**
 * MY SMART SCHOOL — Safe Normal & Scientific Calculator Engine
 * Pure TypeScript tokenizer + recursive-descent math parser (ZERO eval / Function).
 * Supports Normal arithmetic (+, -, ×, ÷, %, decimals) and Scientific functions
 * (sin, cos, tan, asin, acos, atan, log, ln, sqrt, cbrt, pow, factorial, abs, exp, pi, e, brackets).
 */

export type CalculatorAngleMode = 'DEG' | 'RAD';

export interface CalculatorEvalResult {
  ok: boolean;
  value?: number;
  formatted: string;
  error?: string;
}

type TokenType = 'number' | 'op' | 'func' | 'lparen' | 'rparen' | 'const' | 'postfix';

interface Token {
  type: TokenType;
  value: string;
}

const FUNCTIONS = new Set([
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'atan',
  'log',
  'ln',
  'sqrt',
  'cbrt',
  'abs',
  'exp',
]);

function factorial(n: number): number {
  if (!Number.isFinite(n) || n < 0 || !Number.isInteger(n)) {
    throw new Error('Factorial requires a non-negative integer');
  }
  if (n > 170) {
    throw new Error('Result too large');
  }
  let res = 1;
  for (let i = 2; i <= n; i++) {
    res *= i;
  }
  return res;
}

export function formatCalculatorNumber(n: number): string {
  if (!Number.isFinite(n)) {
    throw new Error('Result is undefined');
  }
  // Eliminate floating-point dust around 0 (e.g. cos(90°) = 6.12e-17 -> 0)
  if (Math.abs(n) < 1e-12) {
    return '0';
  }
  const abs = Math.abs(n);
  if (abs >= 1e12 || (abs > 0 && abs < 1e-8)) {
    return Number(n.toPrecision(10)).toExponential().replace(/\.?0+e/, 'e');
  }
  // Clean floating-point rounding (e.g. 0.1 + 0.2 = 0.30000000000000004 -> 0.3)
  const rounded = Number(n.toPrecision(12));
  return String(rounded);
}

function tokenize(rawInput: string): Token[] {
  const normalized = rawInput
    .replace(/\s+/g, '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/π/g, 'pi')
    .replace(/√/g, 'sqrt')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3');

  const rawTokens: Token[] = [];
  let i = 0;

  while (i < normalized.length) {
    const ch = normalized[i];

    // Numbers (including scientific notation like 1.5e-4)
    if ((ch >= '0' && ch <= '9') || ch === '.') {
      let numStr = '';
      let dotCount = 0;
      while (i < normalized.length && ((normalized[i] >= '0' && normalized[i] <= '9') || normalized[i] === '.')) {
        if (normalized[i] === '.') {
          dotCount++;
          if (dotCount > 1) throw new Error('Invalid decimal number');
        }
        numStr += normalized[i];
        i++;
      }
      // Scientific notation exponent e.g. 1e+5 or 2.3e-4
      if (
        i < normalized.length &&
        (normalized[i] === 'e' || normalized[i] === 'E') &&
        (i + 1 < normalized.length) &&
        ((normalized[i + 1] >= '0' && normalized[i + 1] <= '9') ||
          ((normalized[i + 1] === '+' || normalized[i + 1] === '-') &&
            i + 2 < normalized.length &&
            normalized[i + 2] >= '0' &&
            normalized[i + 2] <= '9'))
      ) {
        numStr += normalized[i];
        i++;
        if (normalized[i] === '+' || normalized[i] === '-') {
          numStr += normalized[i];
          i++;
        }
        while (i < normalized.length && normalized[i] >= '0' && normalized[i] <= '9') {
          numStr += normalized[i];
          i++;
        }
      }
      if (numStr === '.') throw new Error('Invalid number');
      rawTokens.push({ type: 'number', value: numStr });
      continue;
    }

    // Identifiers (functions or constants: pi, e)
    if ((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z')) {
      let word = '';
      while (i < normalized.length && ((normalized[i] >= 'a' && normalized[i] <= 'z') || (normalized[i] >= 'A' && normalized[i] <= 'Z'))) {
        word += normalized[i].toLowerCase();
        i++;
      }
      if (word === 'pi' || word === 'e') {
        rawTokens.push({ type: 'const', value: word });
      } else if (FUNCTIONS.has(word)) {
        rawTokens.push({ type: 'func', value: word });
      } else {
        throw new Error(`Unknown function: ${word}`);
      }
      continue;
    }

    if (ch === '(') {
      rawTokens.push({ type: 'lparen', value: '(' });
      i++;
      continue;
    }
    if (ch === ')') {
      rawTokens.push({ type: 'rparen', value: ')' });
      i++;
      continue;
    }
    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      rawTokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    if (ch === '%' || ch === '!') {
      rawTokens.push({ type: 'postfix', value: ch });
      i++;
      continue;
    }

    throw new Error(`Unexpected symbol: ${ch}`);
  }

  // Auto-balance missing closing parentheses at the end for smooth UX (e.g. "sin(30" -> "sin(30)")
  let openCount = 0;
  for (const t of rawTokens) {
    if (t.type === 'lparen') openCount++;
    else if (t.type === 'rparen') openCount--;
  }
  while (openCount > 0) {
    rawTokens.push({ type: 'rparen', value: ')' });
    openCount--;
  }

  // Insert implicit multiplication where appropriate:
  // e.g. 2pi -> 2*pi, 2(3+4) -> 2*(3+4), (2)(3) -> (2)*(3), 3sin(30) -> 3*sin(30), pi(2) -> pi*(2)
  const tokens: Token[] = [];
  for (let idx = 0; idx < rawTokens.length; idx++) {
    const curr = rawTokens[idx];
    const prev = tokens[tokens.length - 1];
    if (prev) {
      const prevEndsValue =
        prev.type === 'number' ||
        prev.type === 'const' ||
        prev.type === 'rparen' ||
        prev.type === 'postfix';
      const currStartsValue =
        curr.type === 'lparen' ||
        curr.type === 'func' ||
        curr.type === 'const' ||
        curr.type === 'number';
      if (prevEndsValue && currStartsValue) {
        tokens.push({ type: 'op', value: '*' });
      }
    }
    tokens.push(curr);
  }

  return tokens;
}

export function evaluateCalculatorExpression(
  expression: string,
  angleMode: CalculatorAngleMode = 'DEG'
): CalculatorEvalResult {
  const trimmed = (expression || '').trim();
  if (!trimmed) {
    return { ok: true, value: 0, formatted: '0' };
  }

  try {
    const tokens = tokenize(trimmed);
    if (tokens.length === 0) {
      return { ok: true, value: 0, formatted: '0' };
    }

    let pos = 0;
    const peek = (): Token | undefined => tokens[pos];
    const consume = (): Token => tokens[pos++];

    const toRad = (v: number) => (angleMode === 'DEG' ? (v * Math.PI) / 180 : v);
    const fromRad = (v: number) => (angleMode === 'DEG' ? (v * 180) / Math.PI : v);

    // Grammar:
    // Expr     -> AddSub
    // AddSub   -> MulDiv ( ('+' | '-') MulDiv )*   [with smart % handling: A + B% = A + (A * B/100)]
    // MulDiv   -> Unary ( ('*' | '/') Unary )*
    // Unary    -> ('+' | '-') Unary | Power
    // Power    -> Postfix ( '^' Unary )?
    // Postfix  -> Primary ( '%' | '!' )*
    // Primary  -> NUMBER | CONST | FUNC '(' Expr ')' | FUNC Unary | '(' Expr ')'

    const parseAddSub = (): number => {
      let left = parseMulDiv();
      while (peek()?.type === 'op' && (peek()!.value === '+' || peek()!.value === '-')) {
        const op = consume().value;
        // Detect smart calculator percentage: e.g. 200 + 10% => 200 + 20 = 220
        const startPos = pos;
        let hasTrailingPercent = false;
        let tempRight = 0;

        // Check if next term is a simple number/paren immediately followed by '%'
        if (
          peek()?.type === 'number' &&
          tokens[pos + 1]?.type === 'postfix' &&
          tokens[pos + 1]?.value === '%' &&
          (!tokens[pos + 2] ||
            (tokens[pos + 2].type === 'op' && (tokens[pos + 2].value === '+' || tokens[pos + 2].value === '-')) ||
            tokens[pos + 2].type === 'rparen')
        ) {
          const pctNum = Number(consume().value);
          consume(); // consume '%'
          tempRight = left * (pctNum / 100);
          hasTrailingPercent = true;
        } else {
          pos = startPos;
          tempRight = parseMulDiv();
        }

        if (op === '+') {
          left = left + tempRight;
        } else {
          left = left - tempRight;
        }
        void hasTrailingPercent;
      }
      return left;
    };

    const parseMulDiv = (): number => {
      let left = parseUnary();
      while (peek()?.type === 'op' && (peek()!.value === '*' || peek()!.value === '/')) {
        const op = consume().value;
        const right = parseUnary();
        if (op === '*') {
          left = left * right;
        } else {
          if (right === 0) throw new Error('Cannot divide by zero');
          left = left / right;
        }
      }
      return left;
    };

    const parseUnary = (): number => {
      if (peek()?.type === 'op' && (peek()!.value === '+' || peek()!.value === '-')) {
        const op = consume().value;
        const val = parseUnary();
        return op === '-' ? -val : val;
      }
      return parsePower();
    };

    const parsePower = (): number => {
      const base = parsePostfix();
      if (peek()?.type === 'op' && peek()!.value === '^') {
        consume();
        const exponent = parseUnary();
        const result = Math.pow(base, exponent);
        if (!Number.isFinite(result)) {
          throw new Error('Math error (invalid power)');
        }
        return result;
      }
      return base;
    };

    const parsePostfix = (): number => {
      let val = parsePrimary();
      while (peek()?.type === 'postfix') {
        const op = consume().value;
        if (op === '%') {
          val = val / 100;
        } else if (op === '!') {
          val = factorial(val);
        }
      }
      return val;
    };

    const applyFunction = (fnName: string, arg: number): number => {
      switch (fnName) {
        case 'sin':
          return Math.sin(toRad(arg));
        case 'cos':
          return Math.cos(toRad(arg));
        case 'tan': {
          if (angleMode === 'DEG' && Math.abs(((arg - 90) % 180 + 180) % 180) < 1e-12) {
            throw new Error('tan(90°) is undefined');
          }
          const res = Math.tan(toRad(arg));
          if (!Number.isFinite(res) || Math.abs(res) > 1e14) {
            throw new Error('Undefined tangent value');
          }
          return res;
        }
        case 'asin':
          if (arg < -1 || arg > 1) throw new Error('asin domain is [-1, 1]');
          return fromRad(Math.asin(arg));
        case 'acos':
          if (arg < -1 || arg > 1) throw new Error('acos domain is [-1, 1]');
          return fromRad(Math.acos(arg));
        case 'atan':
          return fromRad(Math.atan(arg));
        case 'log':
          if (arg <= 0) throw new Error('log requires positive number');
          return Math.log10(arg);
        case 'ln':
          if (arg <= 0) throw new Error('ln requires positive number');
          return Math.log(arg);
        case 'sqrt':
          if (arg < 0) throw new Error('Square root of negative number');
          return Math.sqrt(arg);
        case 'cbrt':
          return Math.cbrt(arg);
        case 'abs':
          return Math.abs(arg);
        case 'exp':
          return Math.exp(arg);
        default:
          throw new Error(`Unsupported function: ${fnName}`);
      }
    };

    const parsePrimary = (): number => {
      const tok = peek();
      if (!tok) {
        throw new Error('Incomplete expression');
      }

      if (tok.type === 'number') {
        consume();
        const n = Number(tok.value);
        if (!Number.isFinite(n)) throw new Error('Invalid number');
        return n;
      }

      if (tok.type === 'const') {
        consume();
        return tok.value === 'pi' ? Math.PI : Math.E;
      }

      if (tok.type === 'func') {
        const fnName = consume().value;
        let arg: number;
        if (peek()?.type === 'lparen') {
          consume();
          arg = parseAddSub();
          if (peek()?.type !== 'rparen') {
            throw new Error('Missing closing bracket');
          }
          consume();
        } else {
          arg = parseUnary();
        }
        const res = applyFunction(fnName, arg);
        if (!Number.isFinite(res)) throw new Error('Math error');
        return res;
      }

      if (tok.type === 'lparen') {
        consume();
        const inner = parseAddSub();
        if (peek()?.type !== 'rparen') {
          throw new Error('Missing closing bracket');
        }
        consume();
        return inner;
      }

      throw new Error('Invalid expression');
    };

    const value = parseAddSub();
    if (pos < tokens.length) {
      throw new Error('Unexpected trailing input');
    }

    const formatted = formatCalculatorNumber(value);
    return { ok: true, value, formatted };
  } catch (err) {
    return {
      ok: false,
      formatted: '',
      error: err instanceof Error ? err.message : 'Math Error',
    };
  }
}
