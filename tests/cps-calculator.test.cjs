'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'calculators/cps-calculator.html'), 'utf8');
const engine = require('../assets/generated-equation-calculator.js');

const configMatch = html.match(/window\.FC_EQUATION_CONFIG="((?:\\.|[^"\\])*)";/);
assert.ok(configMatch, 'CPS frequency conversion configuration should exist');
const configJson = JSON.parse('"' + configMatch[1] + '"');
const config = JSON.parse(configJson);
const equations = engine.prepare(config);
const solve = known => engine.solve(equations, known).derived;

test('CPS frequency converter has dimensionally correct forward conversions', () => {
  const result = solve({ cps: 1000 });
  assert.equal(result.hz, 1000);
  assert.equal(result.khz, 1);
  assert.equal(result.mhz, 0.001);
  assert.equal(result.ghz, 0.000001);
  assert.equal(result.cpm, 60000);
  assert.equal(result.rps, 1000);
  assert.equal(result.rpm, 60000);
  assert.equal(result.dps, 360000);
});

test('CPS frequency converter supports inverse conversions', () => {
  assert.equal(solve({ khz: 1 }).cps, 1000);
  assert.equal(solve({ mhz: 1 }).cps, 1000000);
  assert.equal(solve({ ghz: 1 }).cps, 1000000000);
  assert.equal(solve({ cpm: 60 }).cps, 1);
  assert.equal(solve({ rpm: 60 }).cps, 1);
  assert.equal(solve({ dps: 360 }).cps, 1);
});

test('CPS frequency converter handles zero and decimal values', () => {
  const zero = solve({ cps: 0 });
  assert.equal(zero.hz, 0);
  assert.equal(zero.khz, 0);
  assert.equal(zero.rpm, 0);
  const decimal = solve({ cps: 0.25 });
  assert.equal(decimal.khz, 0.00025);
  assert.equal(decimal.cpm, 15);
  assert.equal(decimal.dps, 90);
});

test('CPS frequency converter rejects non-finite values and blocks negative UI input', () => {
  assert.deepEqual(solve({ cps: NaN }), {});
  assert.deepEqual(solve({ cps: Infinity }), {});
  assert.equal((html.match(/<input name="[^"]+"[^>]*min="0"/g) || []).length, 9);
  assert.match(html, /Number\(input\.value\) < 0/);
  assert.match(html, /Frequency values must be finite numbers greater than or equal to zero/);
});

test('frequency assumptions and mouse-click meaning remain explicit', () => {
  assert.match(html, /one cycle is one revolution/i);
  assert.match(html, /one cycle is one full 360° turn/i);
  assert.match(html, /Separate mouse test: clicks per second/);
  assert.match(html, /not the same as cycles per second or hertz/i);
});
