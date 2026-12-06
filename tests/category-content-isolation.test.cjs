const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const shell = fs.readFileSync(path.join(root, 'assets/site-shell.js'), 'utf8');
const chemistry = fs.readFileSync(path.join(root, 'calculator/chemistry-calculators.html'), 'utf8');
const physics = fs.readFileSync(path.join(root, 'calculator/physics-calculators.html'), 'utf8');
const math = fs.readFileSync(path.join(root, 'calculator/math-calculators.html'), 'utf8');
const index = JSON.parse(fs.readFileSync(path.join(root, 'assets/calculator-search-index.json'), 'utf8'));

assert.match(shell, /const isCalculatorDetail = \/\\\/calculators\\\//);
assert.match(shell, /const isFinanceHub = \/\\\/calculator\\\//);
assert.match(shell, /if \(\(!isCalculatorDetail && !isFinanceHub\) \|\| !isEligiblePath\) return;/);
assert.match(shell, /category-gate-v1/);
assert.match(shell, /const MAX_SUGGESTIONS = 6/);
assert.match(shell, /const seenNames = new Set\(\)/);
assert.equal(new Set(index.map((entry) => entry.name.trim().toLocaleLowerCase())).size, index.length,
  'search index contains duplicate visible calculator names');
assert.equal(new Set(index.map((entry) => entry.url)).size, index.length,
  'search index contains duplicate calculator URLs');
assert.ok(index.every((entry) => entry.name.trim().length > 0), 'search index contains a blank calculator name');
for (const [name, html] of [['chemistry', chemistry], ['physics', physics], ['math', math]]) {
  assert.doesNotMatch(html, /Official lending benchmarks|RBI lending \/ policy benchmarks|data-fc-bank-rates/,
    `${name} directory contains finance-rate markup`);
}
console.log('category content isolation checks passed');
