const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const visualScript = fs.readFileSync(path.join(root, 'assets/finance-result-visuals.js'), 'utf8');
const shell = fs.readFileSync(path.join(root, 'assets/site-shell.js'), 'utf8');

for (const page of [
  'compound-interest-calculator.html',
  'sip-calculator.html',
  'loan-emi-calculator.html',
  'fd-calculator.html'
]) {
  test(`${page} loads the shared site shell`, () => {
    const html = fs.readFileSync(path.join(root, 'calculators', page), 'utf8');
    assert.match(html, /site-shell\.js/);
  });
}

test('finance visual layer includes an accessible SVG pie chart and annual table', () => {
  assert.match(visualScript, /createElementNS\('http:\/\/www\.w3\.org\/2000\/svg', 'svg'\)/);
  assert.match(visualScript, /setAttribute\('role', 'img'\)/);
  assert.match(visualScript, /Year-by-year summary/);
  assert.match(visualScript, /Principal \/ contributions/);
  assert.match(visualScript, /Interest \/ gain/);
});

test('finance visual layer uses real loan amortization and bounded annual projections', () => {
  assert.match(visualScript, /const months = Math\.max\(1, Math\.min\(600/);
  assert.match(visualScript, /monthInterest = opening \* r/);
  assert.match(visualScript, /for \(let year = 1; year <= years; year\+\+\)/);
  assert.match(visualScript, /Illustrative breakdown based on the values and assumptions entered/);
});

test('site shell conditionally loads finance visuals', () => {
  assert.match(shell, /data-fc-finance-visuals/);
  assert.match(shell, /finance-result-visuals\.js\?v=20261206/);
});

test('blank finance inputs are ignored instead of being interpreted as zero', () => {
  assert.match(visualScript, /String\(value \?\? ''\)\.trim\(\) === ''\) return null/);
  assert.match(visualScript, /const parsed = Number\(value\)/);
  assert.match(visualScript, /Number\.isFinite\(parsed\) \? parsed : null/);
});
