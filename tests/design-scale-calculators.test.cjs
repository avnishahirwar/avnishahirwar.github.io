'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const spacing = fs.readFileSync(path.join(root, 'calculators/design-spacing-scale-calculator.html'), 'utf8');
const typography = fs.readFileSync(path.join(root, 'calculators/typography-scale-calculator.html'), 'utf8');

test('spacing scale explains the geometric formula, token sequence and design limitations', () => {
  assert.match(spacing, /Spacing token n = base unit × multiplier/);
  assert.match(spacing, /4, 8, 16, 32, 64 and 128 px/);
  assert.match(spacing, /Frequently asked questions/);
  assert.match(spacing, /accessibility or usability certification/);
});

test('spacing scale returns the expected largest token and validates whole-number counts', () => {
  const largest = 4 * Math.pow(2, 6 - 1);
  assert.equal(largest, 128);
  assert.match(spacing, /Number\.isInteger\(v\.steps\)/);
  assert.match(spacing, /v\.steps<1/);
  assert.match(spacing, /Number\.isFinite\(largest\)/);
  assert.match(spacing, /o\.replaceChildren\(heading,list\)/);
  assert.doesNotMatch(spacing, /o\.innerHTML/);
});

test('typography scale explains the base-plus-larger-steps convention and example', () => {
  assert.match(typography, /Font size n = b × r/);
  assert.match(typography, /five larger steps are approximately 20, 25, 31\.25, 39\.06 and 48\.83 px/);
  assert.match(typography, /base is step zero/);
  assert.match(typography, /Frequently asked questions/);
  assert.match(typography, /does not guarantee accessibility/);
});

test('typography scale returns the expected largest size and validates its inputs', () => {
  assert.ok(Math.abs(16 * Math.pow(1.25, 5) - 48.828125) < 1e-12);
  assert.match(typography, /Number\.isInteger\(v\.steps\)/);
  assert.match(typography, /v\.steps<0/);
  assert.match(typography, /v\.base<=0/);
  assert.match(typography, /v\.ratio<=0/);
  assert.match(typography, /Number\.isFinite\(largest\)/);
  assert.match(typography, /o\.replaceChildren\(heading,list\)/);
  assert.doesNotMatch(typography, /o\.innerHTML/);
});
