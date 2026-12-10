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
