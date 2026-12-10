const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const engine = require('../assets/generated-equation-calculator.js');

function config(file) {
  const html = fs.readFileSync(`calculators/${file}`, 'utf8');
  const raw = html.match(/window\.FC_EQUATION_CONFIG\s*=\s*("(?:[^"\\]|\\.)*")/);
  assert.ok(raw, `${file} must expose an equation configuration`);
  return JSON.parse(JSON.parse(raw[1]));
}

test('fourth and fifth root pages compile and calculate principal roots', () => {
  for (const [file, n, expected] of [
    ['calculators/fourth-root-calculator.html', 4, 3],
    ['calculators/fifth-root-calculator.html', 5, 2],
  ]) {
    const cfg = config(file.replace(/^calculators\//, ''));
    const eqs = engine.prepare(cfg);
    assert.equal(eqs.length, 1);
    assert.equal(eqs[0].unsupported, undefined);
    assert.equal(eqs[0].fn(expected === 3 ? 81 : 32, n), expected);
  }
});

test('fraction-to-decimal rounding formula compiles and rounds to requested places', () => {
  const cfg = config('fraction-to-decimal-converter.html');
  const eqs = engine.prepare(cfg);
  assert.equal(eqs.length, 1);
  assert.equal(eqs[0].unsupported, undefined);
  assert.equal(eqs[0].fn(1, 3, 2, 0), 0.7);
});

test('safe generic equation helpers have deterministic mathematical semantics', () => {
  assert.equal(engine.MATH.copy_function(7), 7);
  assert.equal(engine.MATH.takeRoot(32, 1 / 5), 2);
  assert.equal(engine.MATH.moreThanZeroCondition(1, 8, 3), 8);
  assert.equal(engine.MATH.moreThanZeroCondition(0, 8, 3), 3);
  assert.equal(engine.MATH.get_rounded_number(1 / 3, 2), 0.33);
  assert.equal(engine.MATH.get_combinations(10, 3), 120);
  assert.equal(engine.MATH.numberPerm(10, 3), 720);
  assert.ok(Math.abs(engine.MATH.sec(Math.PI / 3) - 2) < 1e-12);
  assert.ok(Math.abs(engine.MATH.csc(Math.PI / 6) - 2) < 1e-12);
  assert.ok(Math.abs(engine.MATH.asec(2) - Math.PI / 3) < 1e-12);
  assert.ok(Math.abs(engine.MATH.acsc(2) - Math.PI / 6) < 1e-12);
  assert.ok(Math.abs(engine.MATH.coth(1) - 1 / Math.tanh(1)) < 1e-12);
  assert.ok(Math.abs(engine.MATH.sech(1) - 1 / Math.cosh(1)) < 1e-12);
  assert.ok(Math.abs(engine.MATH.csch(1) - 1 / Math.sinh(1)) < 1e-12);
  assert.equal(engine.MATH.mean(4, 10), 7);
});
