'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'calculators/permutation-combination-calculator.html'), 'utf8');
const script = fs.readFileSync(path.join(root, 'assets/extended-science-astrology.js'), 'utf8');

test('permutation and combination page explains order, formulas, factorials and assumptions', () => {
  assert.match(html, /A permutation counts ordered arrangements/);
  assert.match(html, /A combination counts selections where order does not matter/);
  assert.match(html, /nPr = n! ÷ \(n − r\)!/);
  assert.match(html, /nCr = n! ÷ \(r! × \(n − r\)!\)/);
  assert.match(html, /5P2/);
  assert.match(html, /5C2/);
  assert.match(html, /without replacement/);
});

test('permutation and combination examples are numerically correct', () => {
  const fact = n => n < 2 ? 1 : n * fact(n - 1);
  const n = 5, r = 2;
  assert.equal(fact(n) / fact(n - r), 20);
  assert.equal(fact(n) / (fact(r) * fact(n - r)), 10);
});

test('shared calculator engine validates integer n and r within the supported domain', () => {
  assert.match(script, /!Number\.isInteger\(n0\)/);
  assert.match(script, /!Number\.isInteger\(r0\)/);
  assert.match(script, /r0>n0/);
  assert.match(script, /n0>170/);
  assert.match(script, /0 ≤ r ≤ n ≤ 170/);
});

test('permutation and combination route has canonical metadata and page-specific explanatory content', () => {
  assert.match(html, /<link rel="canonical" href="https:\/\/friendlycalculator\.in\/calculators\/permutation-combination-calculator\.html">/);
  assert.match(html, /<title>Permutation and Combination Calculator/);
  assert.match(html, /Frequently asked questions/);
});
