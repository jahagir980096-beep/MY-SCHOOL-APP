/**
 * Safe, Pure-TypeScript Educational Interpreters (ZERO eval / ZERO new Function)
 * 1) Spreadsheet Formula Evaluator (=SUM, =AVERAGE, =MAX, =MIN, =COUNT, arithmetic & cell refs)
 * 2) Beginner Python Subset Interpreter (variables, print, math, strings, lists, if/elif/else, for range, while, def)
 */

// ============================================================================
// 1. SAFE SPREADSHEET FORMULA ENGINE
// ============================================================================

export type SpreadsheetGrid = Record<string, string>;

const CELL_REF_REGEX = /^([A-Z]+)([0-9]+)$/;

function colLettersToIndex(letters: string): number {
  let n = 0;
  for (let i = 0; i < letters.length; i += 1) {
    n = n * 26 + (letters.charCodeAt(i) - 64);
  }
  return n - 1;
}

function indexToColLetters(idx: number): string {
  let n = idx + 1;
  let out = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

function expandRange(rangeStr: string): string[] {
  const parts = rangeStr.split(':').map((s) => s.trim().toUpperCase());
  if (parts.length !== 2) return [parts[0]];
  const m1 = CELL_REF_REGEX.exec(parts[0]);
  const m2 = CELL_REF_REGEX.exec(parts[1]);
  if (!m1 || !m2) return [];
  const c1 = colLettersToIndex(m1[1]);
  const r1 = parseInt(m1[2], 10);
  const c2 = colLettersToIndex(m2[1]);
  const r2 = parseInt(m2[2], 10);
  const minC = Math.min(c1, c2);
  const maxC = Math.max(c1, c2);
  const minR = Math.min(r1, r2);
  const maxR = Math.max(r1, r2);
  const refs: string[] = [];
  for (let r = minR; r <= maxR; r += 1) {
    for (let c = minC; c <= maxC; c += 1) {
      refs.push(`${indexToColLetters(c)}${r}`);
    }
  }
  return refs;
}

function evalSimpleArithmetic(expr: string): number {
  const tokens: string[] = [];
  let i = 0;
  const s = expr.replace(/\s+/g, '');
  while (i < s.length) {
    const ch = s[i];
    if ('+-*/()'.includes(ch)) {
      if (
        ch === '-' &&
        (tokens.length === 0 || '+-*/('.includes(tokens[tokens.length - 1]))
      ) {
        let num = '-';
        i += 1;
        while (i < s.length && /[0-9.]/.test(s[i])) {
          num += s[i];
          i += 1;
        }
        tokens.push(num);
      } else {
        tokens.push(ch);
        i += 1;
      }
    } else if (/[0-9.]/.test(ch)) {
      let num = '';
      while (i < s.length && /[0-9.]/.test(s[i])) {
        num += s[i];
        i += 1;
      }
      tokens.push(num);
    } else {
      throw new Error('Invalid character');
    }
  }

  let pos = 0;
  function parseExpr(): number {
    let left = parseTerm();
    while (pos < tokens.length && (tokens[pos] === '+' || tokens[pos] === '-')) {
      const op = tokens[pos++];
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }
  function parseTerm(): number {
    let left = parseFactor();
    while (pos < tokens.length && (tokens[pos] === '*' || tokens[pos] === '/')) {
      const op = tokens[pos++];
      const right = parseFactor();
      if (op === '/' && right === 0) throw new Error('#DIV/0!');
      left = op === '*' ? left * right : left / right;
    }
    return left;
  }
  function parseFactor(): number {
    if (tokens[pos] === '(') {
      pos += 1;
      const val = parseExpr();
      if (tokens[pos] !== ')') throw new Error('#ERR');
      pos += 1;
      return val;
    }
    const raw = tokens[pos++];
    const num = Number(raw);
    if (Number.isNaN(num)) throw new Error('#VALUE!');
    return num;
  }
  const result = parseExpr();
  if (pos !== tokens.length) throw new Error('#ERR');
  return result;
}

export function evaluateSpreadsheetCell(
  cellId: string,
  grid: SpreadsheetGrid,
  visited = new Set<string>()
): string {
  const upperId = cellId.toUpperCase();
  const raw = (grid[upperId] ?? '').trim();
  if (!raw) return '';
  if (!raw.startsWith('=')) return raw;
  if (visited.has(upperId)) return '#CYCLE!';
  visited.add(upperId);

  try {
    let body = raw.slice(1).trim().toUpperCase();

    const getNumericValue = (ref: string): number => {
      const val = evaluateSpreadsheetCell(ref, grid, new Set(visited));
      if (val === '#CYCLE!') throw new Error('#CYCLE!');
      const num = Number(val);
      return Number.isFinite(num) ? num : 0;
    };

    // Resolve functions like SUM(A1:A5), AVERAGE(B1:B4), MAX(...), MIN(...), COUNT(...)
    body = body.replace(
      /\b(SUM|AVERAGE|AVG|MAX|MIN|COUNT)\(([^()]+)\)/g,
      (_match, fnName: string, argStr: string) => {
        const items = argStr.split(',').map((a) => a.trim()).filter(Boolean);
        const nums: number[] = [];
        for (const item of items) {
          if (item.includes(':')) {
            for (const ref of expandRange(item)) {
              const rawCell = evaluateSpreadsheetCell(ref, grid, new Set(visited));
              if (rawCell !== '' && !Number.isNaN(Number(rawCell))) {
                nums.push(Number(rawCell));
              }
            }
          } else if (CELL_REF_REGEX.test(item)) {
            const rawCell = evaluateSpreadsheetCell(item, grid, new Set(visited));
            if (rawCell !== '' && !Number.isNaN(Number(rawCell))) {
              nums.push(Number(rawCell));
            }
          } else {
            const n = Number(item);
            if (!Number.isNaN(n)) nums.push(n);
          }
        }
        if (fnName === 'COUNT') return String(nums.length);
        if (nums.length === 0) return '0';
        if (fnName === 'SUM') return String(nums.reduce((a, b) => a + b, 0));
        if (fnName === 'AVERAGE' || fnName === 'AVG') {
          return String(nums.reduce((a, b) => a + b, 0) / nums.length);
        }
        if (fnName === 'MAX') return String(Math.max(...nums));
        if (fnName === 'MIN') return String(Math.min(...nums));
        return '0';
      }
    );

    // Replace standalone cell references like A1, B2
    body = body.replace(/\b([A-Z]+[0-9]+)\b/g, (_m, ref: string) => {
      return String(getNumericValue(ref));
    });

    const val = evalSimpleArithmetic(body);
    if (!Number.isFinite(val)) return '#ERR';
    const rounded = Math.round(val * 10000) / 10000;
    return String(rounded);
  } catch (err) {
    return err instanceof Error && err.message.startsWith('#') ? err.message : '#ERROR!';
  }
}

// ============================================================================
// 2. SAFE EDUCATIONAL PYTHON INTERPRETER (Classes 8–10 Practical Lab)
// ============================================================================

type PyValue = number | string | boolean | PyValue[];

interface PyFunctionDef {
  params: string[];
  bodyLines: string[];
}

interface PyRunResult {
  output: string[];
  error: string | null;
  stepsExecuted: number;
}

const MAX_STEPS = 800;

function formatPyValue(v: PyValue): string {
  if (typeof v === 'boolean') return v ? 'True' : 'False';
  if (Array.isArray(v)) {
    return `[${v.map((item) => (typeof item === 'string' ? `'${item}'` : formatPyValue(item))).join(', ')}]`;
  }
  return String(v);
}

function splitTopLevel(input: string, delimiter = ','): string[] {
  const parts: string[] = [];
  let cur = '';
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (ch === "'" && !inDouble) {
      inSingle = !inSingle;
      cur += ch;
    } else if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
      cur += ch;
    } else if (!inSingle && !inDouble) {
      if (ch === '(' || ch === '[') depth += 1;
      else if (ch === ')' || ch === ']') depth -= 1;
      if (ch === delimiter && depth === 0) {
        parts.push(cur.trim());
        cur = '';
        continue;
      }
      cur += ch;
    } else {
      cur += ch;
    }
  }
  if (cur.trim() !== '') parts.push(cur.trim());
  return parts;
}

function evalPyExpression(
  rawExpr: string,
  env: Record<string, PyValue>,
  funcs: Record<string, PyFunctionDef>,
  output: string[],
  stepCounter: { count: number }
): PyValue {
  const expr = rawExpr.trim();
  if (!expr) return '';

  // Boolean literals
  if (expr === 'True') return true;
  if (expr === 'False') return false;

  // String literals
  if (
    (expr.startsWith('"') && expr.endsWith('"') && expr.indexOf('"', 1) === expr.length - 1) ||
    (expr.startsWith("'") && expr.endsWith("'") && expr.indexOf("'", 1) === expr.length - 1)
  ) {
    return expr.slice(1, -1);
  }

  // f-string support: f"Hello {name}"
  if (
    (expr.startsWith('f"') && expr.endsWith('"')) ||
    (expr.startsWith("f'") && expr.endsWith("'"))
  ) {
    const inner = expr.slice(2, -1);
    return inner.replace(/\{([^{}]+)\}/g, (_m, innerExpr: string) =>
      formatPyValue(evalPyExpression(innerExpr, env, funcs, output, stepCounter))
    );
  }

  // List literal [1, 2, 3]
  if (expr.startsWith('[') && expr.endsWith(']')) {
    const inside = expr.slice(1, -1).trim();
    if (!inside) return [];
    return splitTopLevel(inside, ',').map((part) =>
      evalPyExpression(part, env, funcs, output, stepCounter)
    );
  }

  // Logical OR / AND
  const orIdx = findTopLevelKeyword(expr, 'or');
  if (orIdx !== -1) {
    const left = evalPyExpression(expr.slice(0, orIdx), env, funcs, output, stepCounter);
    if (isTruthy(left)) return left;
    return evalPyExpression(expr.slice(orIdx + 2), env, funcs, output, stepCounter);
  }
  const andIdx = findTopLevelKeyword(expr, 'and');
  if (andIdx !== -1) {
    const left = evalPyExpression(expr.slice(0, andIdx), env, funcs, output, stepCounter);
    if (!isTruthy(left)) return left;
    return evalPyExpression(expr.slice(andIdx + 3), env, funcs, output, stepCounter);
  }
  if (expr.startsWith('not ')) {
    return !isTruthy(evalPyExpression(expr.slice(4), env, funcs, output, stepCounter));
  }

  // Comparison operators
  for (const op of ['==', '!=', '>=', '<=', '>', '<']) {
    const idx = findTopLevelOperator(expr, op);
    if (idx !== -1) {
      const l = evalPyExpression(expr.slice(0, idx), env, funcs, output, stepCounter);
      const r = evalPyExpression(expr.slice(idx + op.length), env, funcs, output, stepCounter);
      if (op === '==') return l === r;
      if (op === '!=') return l !== r;
      if (op === '>=') return Number(l) >= Number(r);
      if (op === '<=') return Number(l) <= Number(r);
      if (op === '>') return Number(l) > Number(r);
      if (op === '<') return Number(l) < Number(r);
    }
  }

  // Addition / Subtraction (lowest math precedence, scan right-to-left)
  const addSub = findLastTopLevelAddSub(expr);
  if (addSub) {
    const l = evalPyExpression(expr.slice(0, addSub.index), env, funcs, output, stepCounter);
    const r = evalPyExpression(expr.slice(addSub.index + 1), env, funcs, output, stepCounter);
    if (addSub.op === '+') {
      if (typeof l === 'string' || typeof r === 'string') {
        return `${formatPyValue(l)}${formatPyValue(r)}`;
      }
      return Number(l) + Number(r);
    }
    return Number(l) - Number(r);
  }

  // Multiplication / Division / Modulo / Floor Div
  const mulDiv = findLastTopLevelMulDiv(expr);
  if (mulDiv) {
    const l = evalPyExpression(expr.slice(0, mulDiv.index), env, funcs, output, stepCounter);
    const r = evalPyExpression(expr.slice(mulDiv.index + mulDiv.op.length), env, funcs, output, stepCounter);
    if (mulDiv.op === '*') {
      if (typeof l === 'string' && typeof r === 'number') return l.repeat(Math.max(0, Math.min(50, Math.floor(r))));
      return Number(l) * Number(r);
    }
    if (mulDiv.op === '//') {
      if (Number(r) === 0) throw new Error('ZeroDivisionError: division by zero');
      return Math.floor(Number(l) / Number(r));
    }
    if (mulDiv.op === '/') {
      if (Number(r) === 0) throw new Error('ZeroDivisionError: division by zero');
      return Number(l) / Number(r);
    }
    if (mulDiv.op === '%') {
      if (Number(r) === 0) throw new Error('ZeroDivisionError: modulo by zero');
      return Number(l) % Number(r);
    }
  }

  // Power **
  const powIdx = findTopLevelOperator(expr, '**');
  if (powIdx !== -1) {
    const l = evalPyExpression(expr.slice(0, powIdx), env, funcs, output, stepCounter);
    const r = evalPyExpression(expr.slice(powIdx + 2), env, funcs, output, stepCounter);
    return Math.pow(Number(l), Number(r));
  }

  // Parenthesized expression
  if (expr.startsWith('(') && expr.endsWith(')') && isMatchingOuterParens(expr)) {
    return evalPyExpression(expr.slice(1, -1), env, funcs, output, stepCounter);
  }

  // Built-in & user function calls: name(arg1, arg2)
  const callMatch = /^([A-Za-z_][A-Za-z0-9_]*)\((.*)\)$/.exec(expr);
  if (callMatch) {
    const fnName = callMatch[1];
    const argStr = callMatch[2].trim();
    const args = argStr
      ? splitTopLevel(argStr, ',').map((a) => evalPyExpression(a, env, funcs, output, stepCounter))
      : [];

    if (fnName === 'len') {
      const target = args[0];
      if (typeof target === 'string' || Array.isArray(target)) return target.length;
      throw new Error('TypeError: object has no len()');
    }
    if (fnName === 'sum') {
      const target = args[0];
      if (Array.isArray(target)) return target.reduce<number>((s, x) => s + Number(x), 0);
      throw new Error('TypeError: sum() expects a list');
    }
    if (fnName === 'max') {
      const vals = Array.isArray(args[0]) ? args[0] : args;
      return Math.max(...vals.map(Number));
    }
    if (fnName === 'min') {
      const vals = Array.isArray(args[0]) ? args[0] : args;
      return Math.min(...vals.map(Number));
    }
    if (fnName === 'abs') return Math.abs(Number(args[0] ?? 0));
    if (fnName === 'int') return Math.trunc(Number(args[0] ?? 0));
    if (fnName === 'float') return Number(args[0] ?? 0);
    if (fnName === 'str') return formatPyValue(args[0] ?? '');
    if (fnName === 'range') {
      let start = 0;
      let stop = 0;
      let step = 1;
      if (args.length === 1) stop = Number(args[0]);
      else if (args.length >= 2) {
        start = Number(args[0]);
        stop = Number(args[1]);
        if (args.length >= 3) step = Number(args[2]);
      }
      if (step === 0) throw new Error('ValueError: range() step cannot be zero');
      const res: number[] = [];
      for (let k = start; step > 0 ? k < stop : k > stop; k += step) {
        res.push(k);
        if (res.length > 200) break;
      }
      return res;
    }

    const userFn = funcs[fnName];
    if (userFn) {
      const localEnv: Record<string, PyValue> = { ...env };
      userFn.params.forEach((p, idx) => {
        localEnv[p] = args[idx] ?? 0;
      });
      const ret = execPyBlock(userFn.bodyLines, localEnv, funcs, output, stepCounter);
      return ret.hasReturn ? ret.returnValue : '';
    }
    throw new Error(`NameError: function '${fnName}' is not defined`);
  }

  // Indexing: list[0]
  const idxMatch = /^([A-Za-z_][A-Za-z0-9_]*)\[(.+)\]$/.exec(expr);
  if (idxMatch) {
    const container = env[idxMatch[1]];
    const idxVal = Number(evalPyExpression(idxMatch[2], env, funcs, output, stepCounter));
    if (Array.isArray(container) || typeof container === 'string') {
      const realIdx = idxVal < 0 ? container.length + idxVal : idxVal;
      if (realIdx < 0 || realIdx >= container.length) {
        throw new Error('IndexError: index out of range');
      }
      return container[realIdx];
    }
  }

  // Numeric literal
  if (/^-?[0-9]+(\.[0-9]+)?$/.test(expr)) {
    return Number(expr);
  }

  // Variable lookup
  if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(expr)) {
    if (expr in env) return env[expr];
    throw new Error(`NameError: name '${expr}' is not defined`);
  }

  throw new Error(`SyntaxError: could not understand '${expr}'`);
}

function isTruthy(v: PyValue): boolean {
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v !== 0;
  if (typeof v === 'string') return v.length > 0;
  if (Array.isArray(v)) return v.length > 0;
  return false;
}

function isMatchingOuterParens(s: string): boolean {
  let depth = 0;
  let inS = false;
  let inD = false;
  for (let i = 0; i < s.length; i += 1) {
    const c = s[i];
    if (c === "'" && !inD) inS = !inS;
    else if (c === '"' && !inS) inD = !inD;
    else if (!inS && !inD) {
      if (c === '(') depth += 1;
      else if (c === ')') depth -= 1;
      if (depth === 0 && i < s.length - 1) return false;
    }
  }
  return depth === 0;
}

function findTopLevelKeyword(expr: string, kw: string): number {
  let depth = 0;
  let inS = false;
  let inD = false;
  for (let i = 0; i <= expr.length - kw.length; i += 1) {
    const c = expr[i];
    if (c === "'" && !inD) inS = !inS;
    else if (c === '"' && !inS) inD = !inD;
    else if (!inS && !inD) {
      if (c === '(' || c === '[') depth += 1;
      else if (c === ')' || c === ']') depth -= 1;
      else if (depth === 0 && expr.slice(i, i + kw.length) === kw) {
        const prev = i > 0 ? expr[i - 1] : ' ';
        const next = i + kw.length < expr.length ? expr[i + kw.length] : ' ';
        if (/\s/.test(prev) && /\s/.test(next)) return i;
      }
    }
  }
  return -1;
}

function findTopLevelOperator(expr: string, op: string): number {
  let depth = 0;
  let inS = false;
  let inD = false;
  for (let i = 0; i <= expr.length - op.length; i += 1) {
    const c = expr[i];
    if (c === "'" && !inD) inS = !inS;
    else if (c === '"' && !inS) inD = !inD;
    else if (!inS && !inD) {
      if (c === '(' || c === '[') depth += 1;
      else if (c === ')' || c === ']') depth -= 1;
      else if (depth === 0 && expr.slice(i, i + op.length) === op) {
        // Avoid matching single = inside ==, !=, <=, >= or * inside **
        if (op === '>' && expr[i + 1] === '=') continue;
        if (op === '<' && expr[i + 1] === '=') continue;
        return i;
      }
    }
  }
  return -1;
}

function findLastTopLevelAddSub(expr: string): { index: number; op: '+' | '-' } | null {
  let depth = 0;
  let inS = false;
  let inD = false;
  let found: { index: number; op: '+' | '-' } | null = null;
  for (let i = 0; i < expr.length; i += 1) {
    const c = expr[i];
    if (c === "'" && !inD) inS = !inS;
    else if (c === '"' && !inS) inD = !inD;
    else if (!inS && !inD) {
      if (c === '(' || c === '[') depth += 1;
      else if (c === ')' || c === ']') depth -= 1;
      else if (depth === 0 && (c === '+' || c === '-') && i > 0) {
        const prevNonSpace = expr.slice(0, i).trim().slice(-1);
        if (prevNonSpace && !'+-*/%=<>!('.includes(prevNonSpace)) {
          found = { index: i, op: c };
        }
      }
    }
  }
  return found;
}

function findLastTopLevelMulDiv(expr: string): { index: number; op: string } | null {
  let depth = 0;
  let inS = false;
  let inD = false;
  let found: { index: number; op: string } | null = null;
  for (let i = 0; i < expr.length; i += 1) {
    const c = expr[i];
    if (c === "'" && !inD) inS = !inS;
    else if (c === '"' && !inS) inD = !inD;
    else if (!inS && !inD) {
      if (c === '(' || c === '[') depth += 1;
      else if (c === ')' || c === ']') depth -= 1;
      else if (depth === 0) {
        if (expr.slice(i, i + 2) === '//') {
          found = { index: i, op: '//' };
          i += 1;
        } else if (expr.slice(i, i + 2) === '**') {
          i += 1;
        } else if (c === '*' || c === '/' || c === '%') {
          found = { index: i, op: c };
        }
      }
    }
  }
  return found;
}

function getIndent(line: string): number {
  let count = 0;
  for (const ch of line) {
    if (ch === ' ') count += 1;
    else if (ch === '\t') count += 4;
    else break;
  }
  return count;
}

function collectIndentedBlock(lines: string[], startIndex: number, parentIndent: number): {
  block: string[];
  nextIndex: number;
} {
  const block: string[] = [];
  let i = startIndex;
  while (i < lines.length) {
    const raw = lines[i];
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      i += 1;
      continue;
    }
    const ind = getIndent(raw);
    if (ind <= parentIndent) break;
    block.push(raw);
    i += 1;
  }
  return { block, nextIndex: i };
}

function execPyBlock(
  lines: string[],
  env: Record<string, PyValue>,
  funcs: Record<string, PyFunctionDef>,
  output: string[],
  stepCounter: { count: number }
): { hasReturn: boolean; returnValue: PyValue } {
  let i = 0;
  while (i < lines.length) {
    stepCounter.count += 1;
    if (stepCounter.count > MAX_STEPS) {
      throw new Error('RuntimeError: loop limit exceeded (infinite loop protection)');
    }

    const raw = lines[i];
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      i += 1;
      continue;
    }
    const indent = getIndent(raw);

    // Function definition: def greet(name):
    const defMatch = /^def\s+([A-Za-z_][A-Za-z0-9_]*)\(([^)]*)\):$/.exec(trimmed);
    if (defMatch) {
      const fnName = defMatch[1];
      const params = defMatch[2]
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean);
      const { block, nextIndex } = collectIndentedBlock(lines, i + 1, indent);
      funcs[fnName] = { params, bodyLines: block };
      i = nextIndex;
      continue;
    }

    // return statement
    if (trimmed === 'return' || trimmed.startsWith('return ')) {
      const retExpr = trimmed.slice(6).trim();
      const val = retExpr ? evalPyExpression(retExpr, env, funcs, output, stepCounter) : '';
      return { hasReturn: true, returnValue: val };
    }

    // if / elif / else chain
    if (trimmed.startsWith('if ') && trimmed.endsWith(':')) {
      const branches: Array<{ cond: string | null; block: string[] }> = [];
      const firstCond = trimmed.slice(3, -1).trim();
      const firstCollect = collectIndentedBlock(lines, i + 1, indent);
      branches.push({ cond: firstCond, block: firstCollect.block });
      let cursor = firstCollect.nextIndex;

      while (cursor < lines.length) {
        const nextRaw = lines[cursor];
        const nextTrim = nextRaw.trim();
        const nextInd = getIndent(nextRaw);
        if (nextInd !== indent) break;
        if (nextTrim.startsWith('elif ') && nextTrim.endsWith(':')) {
          const c = collectIndentedBlock(lines, cursor + 1, indent);
          branches.push({ cond: nextTrim.slice(5, -1).trim(), block: c.block });
          cursor = c.nextIndex;
        } else if (nextTrim === 'else:') {
          const c = collectIndentedBlock(lines, cursor + 1, indent);
          branches.push({ cond: null, block: c.block });
          cursor = c.nextIndex;
          break;
        } else {
          break;
        }
      }

      for (const b of branches) {
        if (
          b.cond === null ||
          isTruthy(evalPyExpression(b.cond, env, funcs, output, stepCounter))
        ) {
          const res = execPyBlock(b.block, env, funcs, output, stepCounter);
          if (res.hasReturn) return res;
          break;
        }
      }
      i = cursor;
      continue;
    }

    // for x in iterable:
    const forMatch = /^for\s+([A-Za-z_][A-Za-z0-9_]*)\s+in\s+(.+):$/.exec(trimmed);
    if (forMatch) {
      const varName = forMatch[1];
      const iterVal = evalPyExpression(forMatch[2], env, funcs, output, stepCounter);
      const { block, nextIndex } = collectIndentedBlock(lines, i + 1, indent);
      const items: PyValue[] = Array.isArray(iterVal)
        ? iterVal
        : typeof iterVal === 'string'
          ? iterVal.split('')
          : [];
      for (const item of items) {
        env[varName] = item;
        const res = execPyBlock(block, env, funcs, output, stepCounter);
        if (res.hasReturn) return res;
      }
      i = nextIndex;
      continue;
    }

    // while cond:
    if (trimmed.startsWith('while ') && trimmed.endsWith(':')) {
      const condExpr = trimmed.slice(6, -1).trim();
      const { block, nextIndex } = collectIndentedBlock(lines, i + 1, indent);
      while (isTruthy(evalPyExpression(condExpr, env, funcs, output, stepCounter))) {
        stepCounter.count += 1;
        if (stepCounter.count > MAX_STEPS) {
          throw new Error('RuntimeError: while loop limit exceeded');
        }
        const res = execPyBlock(block, env, funcs, output, stepCounter);
        if (res.hasReturn) return res;
      }
      i = nextIndex;
      continue;
    }

    // print(...)
    const printMatch = /^print\((.*)\)$/.exec(trimmed);
    if (printMatch) {
      const argStr = printMatch[1].trim();
      if (!argStr) {
        output.push('');
      } else {
        const parts = splitTopLevel(argStr, ',').map((a) =>
          formatPyValue(evalPyExpression(a, env, funcs, output, stepCounter))
        );
        output.push(parts.join(' '));
      }
      i += 1;
      continue;
    }

    // Compound assignment: x += 1, x -= 1, x *= 2
    const compMatch = /^([A-Za-z_][A-Za-z0-9_]*)\s*(\+=|-=|\*=)\s*(.+)$/.exec(trimmed);
    if (compMatch) {
      const name = compMatch[1];
      const op = compMatch[2];
      const rhs = evalPyExpression(compMatch[3], env, funcs, output, stepCounter);
      const lhs = env[name] ?? 0;
      if (op === '+=') {
        env[name] =
          typeof lhs === 'string' || typeof rhs === 'string'
            ? `${formatPyValue(lhs)}${formatPyValue(rhs)}`
            : Number(lhs) + Number(rhs);
      } else if (op === '-=') {
        env[name] = Number(lhs) - Number(rhs);
      } else if (op === '*=') {
        env[name] = Number(lhs) * Number(rhs);
      }
      i += 1;
      continue;
    }

    // Variable assignment: x = expr
    const assignMatch = /^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.+)$/.exec(trimmed);
    if (assignMatch && !trimmed.includes('==')) {
      env[assignMatch[1]] = evalPyExpression(assignMatch[2], env, funcs, output, stepCounter);
      i += 1;
      continue;
    }

    // Standalone expression / function call
    evalPyExpression(trimmed, env, funcs, output, stepCounter);
    i += 1;
  }
  return { hasReturn: false, returnValue: '' };
}

export function runSafePythonCode(code: string): PyRunResult {
  const output: string[] = [];
  const env: Record<string, PyValue> = {};
  const funcs: Record<string, PyFunctionDef> = {};
  const stepCounter = { count: 0 };
  const lines = code.replace(/\r\n/g, '\n').split('\n');

  try {
    execPyBlock(lines, env, funcs, output, stepCounter);
    return { output, error: null, stepsExecuted: stepCounter.count };
  } catch (err) {
    return {
      output,
      error: err instanceof Error ? err.message : 'Python execution error',
      stepsExecuted: stepCounter.count,
    };
  }
}
