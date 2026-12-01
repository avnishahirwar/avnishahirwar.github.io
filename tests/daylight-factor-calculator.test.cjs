'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'calculators/daylight-factor-calculator.html'), 'utf8');

test('daylight factor page defines the indoor-to-outdoor illuminance ratio and CIE overcast context', () => {
  assert.match(html, /Daylight factor \(%\) = \(indoor illuminance ÷ unobstructed outdoor horizontal illuminance\) × 100/);
  assert.match(html, /CIE overcast sky/);
  assert.match(html, /CIBSE Application Manual AM11/);
  assert.match(html, /Frequently asked questions/);
  assert.match(html, /Does a daylight factor predict daylight all year/);
});

test('daylight factor worked example is three percent', () => {
  assert.equal(300 / 10000 * 100, 3);
  assert.equal(500 / 10000 * 100, 5);
});

test('daylight calculator rejects zero outdoor reference and negative or non-finite values', () => {
  assert.match(html, /v\.indoor<0\|\|v\.outdoor<=0/);
  assert.match(html, /Number\.isFinite\(x\)/);
  assert.match(html, /positive outdoor reference reading/);
  assert.match(html, /name="outdoor" type="number" min="0\.0000001"/);
});

test('daylight results are rendered through DOM elements, not interpolated HTML', () => {
  assert.match(html, /o\.replaceChildren\(heading,list\)/);
  assert.doesNotMatch(html, /o\.innerHTML/);
  assert.match(html, /<link rel="canonical" href="https:\/\/friendlycalculator\.in\/calculators\/daylight-factor-calculator\.html">/);
});
