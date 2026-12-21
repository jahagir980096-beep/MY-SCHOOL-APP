import assert from 'node:assert/strict';
import { calculate, evaluateCalculatorExpression } from '../src/lib/calculatorEngine';

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void) {
  try {
    fn();
    passed++;
  } catch (err) {
    failed++;
    console.error(`FAIL: ${name}`);
    console.error(err);
  }
}

function approxEq(actualStr: string, expected: number, eps = 1e-12, label = '') {
  const actual = Number(actualStr);
  assert.ok(Number.isFinite(actual), `${label} expected finite number, got "${actualStr}"`);
  assert.ok(
    Math.abs(actual - expected) <= eps,
    `${label} expected ~${expected}, got "${actualStr}"`
  );
}

// 1. Required Accuracy Test Cases from Specification
test('25+35×2 = 95 (BODMAS)', () => assert.equal(calculate('25+35×2', 'DEG'), '95'));
test('(25+35)×2 = 120', () => assert.equal(calculate('(25+35)×2', 'DEG'), '120'));
test('100÷4×2 = 50 (left-to-right mul/div)', () => assert.equal(calculate('100÷4×2', 'DEG'), '50'));
test('√144 = 12', () => assert.equal(calculate('√144', 'DEG'), '12'));
test('5² = 25', () => assert.equal(calculate('5²', 'DEG'), '25'));
test('2³ = 8', () => assert.equal(calculate('2³', 'DEG'), '8'));
test('sin(30) in DEG = 0.5', () => assert.equal(calculate('sin(30)', 'DEG'), '0.5'));
test('cos(60) in DEG = 0.5', () => assert.equal(calculate('cos(60)', 'DEG'), '0.5'));
test('tan(45) in DEG = 1', () => assert.equal(calculate('tan(45)', 'DEG'), '1'));
test('log(100) = 2', () => assert.equal(calculate('log(100)', 'DEG'), '2'));
test('ln(e) = 1', () => assert.equal(calculate('ln(e)', 'DEG'), '1'));
test('5! = 120', () => assert.equal(calculate('5!', 'DEG'), '120'));
test('2π = 6.283185307179586', () => assert.equal(calculate('2π', 'DEG'), '6.283185307179586'));

// 2. Empty Input & Decimal Arbitrary Precision (64-digit BigNumber)
test('empty expression = 0', () => assert.equal(calculate('', 'DEG'), '0'));
test('whitespace expression = 0', () => assert.equal(calculate('   ', 'DEG'), '0'));
test('0.1 + 0.2 = 0.3 (exact BigNumber)', () => assert.equal(calculate('0.1+0.2', 'DEG'), '0.3'));
test('0.3 - 0.1 = 0.2 (exact BigNumber)', () => assert.equal(calculate('0.3-0.1', 'DEG'), '0.2'));
test('1.005 * 100 = 100.5', () => assert.equal(calculate('1.005*100', 'DEG'), '100.5'));
test('1e20 + 1 - 1e20 = 1 (64-digit precision)', () => assert.equal(calculate('1e20+1-1e20', 'DEG'), '1'));

// 3. Implicit Multiplication & Nested Parentheses
test('2(3+4) = 14', () => assert.equal(calculate('2(3+4)', 'DEG'), '14'));
test('(2+3)(4+5) = 45', () => assert.equal(calculate('(2+3)(4+5)', 'DEG'), '45'));
test('5√4 = 10', () => assert.equal(calculate('5√4', 'DEG'), '10'));
test('3sin(30) = 1.5', () => assert.equal(calculate('3sin(30)', 'DEG'), '1.5'));
test('2((3+2)^2-5) = 40', () => assert.equal(calculate('2((3+2)^2-5)', 'DEG'), '40'));
test('auto-close missing trailing paren sin(30', () => assert.equal(calculate('sin(30', 'DEG'), '0.5'));
test('2e = 2 * Euler number', () => approxEq(calculate('2e', 'DEG'), 2 * Math.E, 1e-12, '2e'));
test('scientific notation 1.5e-4 * 10000 = 1.5', () => assert.equal(calculate('1.5e-4*10000', 'DEG'), '1.5'));
test('scientific notation 2e+3 + 500 = 2500', () => assert.equal(calculate('2e+3+500', 'DEG'), '2500'));

// 4. DEG and RAD Trigonometry & Inverse Trigonometry
test('sin(90) DEG = 1', () => assert.equal(calculate('sin(90)', 'DEG'), '1'));
test('cos(90) DEG = 0', () => assert.equal(calculate('cos(90)', 'DEG'), '0'));
test('sin(180) DEG = 0', () => assert.equal(calculate('sin(180)', 'DEG'), '0'));
test('cos(180) DEG = -1', () => assert.equal(calculate('cos(180)', 'DEG'), '-1'));
test('sin(270) DEG = -1', () => assert.equal(calculate('sin(270)', 'DEG'), '-1'));
test('sin(pi/2) RAD = 1', () => assert.equal(calculate('sin(pi/2)', 'RAD'), '1'));
test('cos(pi) RAD = -1', () => assert.equal(calculate('cos(pi)', 'RAD'), '-1'));
test('cos(pi/2) RAD = 0', () => assert.equal(calculate('cos(pi/2)', 'RAD'), '0'));
test('tan(pi/4) RAD = 1', () => approxEq(calculate('tan(pi/4)', 'RAD'), 1, 1e-14, 'tan(pi/4)'));
test('asin(0.5) DEG = 30', () => assert.equal(calculate('asin(0.5)', 'DEG'), '30'));
test('acos(0.5) DEG = 60', () => assert.equal(calculate('acos(0.5)', 'DEG'), '60'));
test('atan(1) DEG = 45', () => assert.equal(calculate('atan(1)', 'DEG'), '45'));
test('asin(1) RAD = pi/2', () => approxEq(calculate('asin(1)', 'RAD'), Math.PI / 2, 1e-14, 'asin(1)'));
test('acos(-1) RAD = pi', () => approxEq(calculate('acos(-1)', 'RAD'), Math.PI, 1e-14, 'acos(-1)'));
test('atan(1) RAD = pi/4', () => approxEq(calculate('atan(1)', 'RAD'), Math.PI / 4, 1e-14, 'atan(1)'));

// 5. Powers, Roots, Percentage, Reciprocal, Abs, Factorial, Ans
test('2^10 = 1024', () => assert.equal(calculate('2^10', 'DEG'), '1024'));
test('cbrt(27) = 3', () => assert.equal(calculate('cbrt(27)', 'DEG'), '3'));
test('cbrt(-27) = -3', () => assert.equal(calculate('cbrt(-27)', 'DEG'), '-3'));
test('∛64 = 4', () => assert.equal(calculate('∛64', 'DEG'), '4'));
test('nthRoot(16, 4) = 2', () => assert.equal(calculate('nthRoot(16,4)', 'DEG'), '2'));
test('nthRoot(-27, 3) = -3', () => assert.equal(calculate('nthRoot(-27,3)', 'DEG'), '-3'));
test('50% = 0.5', () => assert.equal(calculate('50%', 'DEG'), '0.5'));
test('200*10% = 20', () => assert.equal(calculate('200*10%', 'DEG'), '20'));
test('100/50% = 200', () => assert.equal(calculate('100/50%', 'DEG'), '200'));
test('(20+30)% = 0.5', () => assert.equal(calculate('(20+30)%', 'DEG'), '0.5'));
test('abs(-42.5) = 42.5', () => assert.equal(calculate('abs(-42.5)', 'DEG'), '42.5'));
test('1/(4) = 0.25', () => assert.equal(calculate('1/(4)', 'DEG'), '0.25'));
test('exp(0) = 1', () => assert.equal(calculate('exp(0)', 'DEG'), '1'));
test('0! = 1', () => assert.equal(calculate('0!', 'DEG'), '1'));
test('10! = 3628800', () => assert.equal(calculate('10!', 'DEG'), '3628800'));
test('Ans support: Ans*2 with Ans=15 => 30', () => assert.equal(calculate('Ans*2', 'DEG', '15'), '30'));
test('2Ans with Ans=7.5 => 15', () => assert.equal(calculate('2Ans', 'DEG', '7.5'), '15'));
test('2^3^2 = 512 (right-associative)', () => assert.equal(calculate('2^3^2', 'DEG'), '512'));
test('-2^2 = -4', () => assert.equal(calculate('-2^2', 'DEG'), '-4'));
test('(-2)^2 = 4', () => assert.equal(calculate('(-2)^2', 'DEG'), '4'));

// 6. Error Handling & Security (Zero eval / strict real domain)
test('10/0 => Math Error', () => assert.equal(calculate('10/0', 'DEG'), 'Math Error'));
test('0/0 => Math Error', () => assert.equal(calculate('0/0', 'DEG'), 'Math Error'));
test('1/(5-5) => Math Error', () => assert.equal(calculate('1/(5-5)', 'DEG'), 'Math Error'));
test('tan(90) DEG => Math Error', () => assert.equal(calculate('tan(90)', 'DEG'), 'Math Error'));
test('tan(270) DEG => Math Error', () => assert.equal(calculate('tan(270)', 'DEG'), 'Math Error'));
test('tan(pi/2) RAD => Math Error', () => assert.equal(calculate('tan(pi/2)', 'RAD'), 'Math Error'));
test('asin(2) => Math Error', () => assert.equal(calculate('asin(2)', 'DEG'), 'Math Error'));
test('acos(-1.5) => Math Error', () => assert.equal(calculate('acos(-1.5)', 'DEG'), 'Math Error'));
test('sqrt(-9) => Math Error', () => assert.equal(calculate('sqrt(-9)', 'DEG'), 'Math Error'));
test('(-4)^0.5 => Math Error', () => assert.equal(calculate('(-4)^0.5', 'DEG'), 'Math Error'));
test('log(0) => Math Error', () => assert.equal(calculate('log(0)', 'DEG'), 'Math Error'));
test('log(-10) => Math Error', () => assert.equal(calculate('log(-10)', 'DEG'), 'Math Error'));
test('ln(0) => Math Error', () => assert.equal(calculate('ln(0)', 'DEG'), 'Math Error'));
test('(-5)! => Math Error', () => assert.equal(calculate('(-5)!', 'DEG'), 'Math Error'));
test('(2.5)! => Math Error', () => assert.equal(calculate('(2.5)!', 'DEG'), 'Math Error'));
test('1001! => Math Error (overflow guard)', () => assert.equal(calculate('1001!', 'DEG'), 'Math Error'));
test('exp(20000) => Math Error (overflow guard)', () => assert.equal(calculate('exp(20000)', 'DEG'), 'Math Error'));
test('nthRoot(-16, 4) => Math Error', () => assert.equal(calculate('nthRoot(-16,4)', 'DEG'), 'Math Error'));
test('nthRoot(16, 0) => Math Error', () => assert.equal(calculate('nthRoot(16,0)', 'DEG'), 'Math Error'));
test('invalid expression 5++ => Math Error', () => assert.equal(calculate('5++', 'DEG'), 'Math Error'));
test('extra closing paren 2+3) => Math Error', () => assert.equal(calculate('2+3)', 'DEG'), 'Math Error'));
test('unknown function foo(5) => Math Error', () => assert.equal(calculate('foo(5)', 'DEG'), 'Math Error'));
test('unsafe assignment x=5 => Math Error', () => assert.equal(calculate('x=5', 'DEG'), 'Math Error'));
test('unsafe semicolon 1;2 => Math Error', () => assert.equal(calculate('1;2', 'DEG'), 'Math Error'));

// 7. evaluateCalculatorExpression wrapper contract
test('wrapper ok=true for valid', () => {
  const res = evaluateCalculatorExpression('25+35×2', 'DEG');
  assert.equal(res.ok, true);
  assert.equal(res.formatted, '95');
  assert.equal(res.value, 95);
});
test('wrapper ok=false with Math Error for invalid', () => {
  const res = evaluateCalculatorExpression('5÷0', 'DEG');
  assert.equal(res.ok, false);
  assert.equal(res.formatted, 'Math Error');
  assert.equal(res.error, 'Math Error');
});

console.log(`\nCalculator Engine Tests: ${passed} passed, ${failed} failed (Total: ${passed + failed})`);
if (failed > 0) process.exit(1);
