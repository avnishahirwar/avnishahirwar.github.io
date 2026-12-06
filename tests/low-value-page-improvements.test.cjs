'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const read = file => fs.readFileSync(path.join(__dirname, '..', 'calculators', file), 'utf8');

test('mean-median-mode page explains each statistic and gives a reproducible dataset example', () => {
  const html = read('mean-median-mode-calculator.html');
  assert.match(html, /mean, median and mode: what each value tells you/i);
  assert.match(html, /For 2, 3, 3, 7 and 10, the sum is 25 across 5 observations, so the mean is 5/i);
  assert.match(html, /The sorted middle value is 3, so the median is 3/i);
  assert.match(html, /3 occurs twice, so the mode is 3/i);
  assert.match(html, /skewed distribution/i);
});

test('quadratic page explains the discriminant and demonstrates correct roots', () => {
  const html = read('quadratic-formula-calculator.html');
  assert.match(html, /ax² \+ bx \+ c = 0/i);
  assert.match(html, /D = b² − 4ac/i);
  assert.match(html, /For x² − 5x \+ 6 = 0/i);
  assert.match(html, /roots are \(5 \+ 1\)\/2 = 3 and \(5 − 1\)\/2 = 2/i);
  assert.match(html, /If a = 0, the equation is linear/i);
});
