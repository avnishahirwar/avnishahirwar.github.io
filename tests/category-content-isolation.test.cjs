const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const shell = fs.readFileSync(path.join(root, 'assets/site-shell.js'), 'utf8');
const chemistry = fs.readFileSync(path.join(root, 'calculator/chemistry-calculators.html'), 'utf8');
const physics = fs.readFileSync(path.join(root, 'calculator/physics-calculators.html'), 'utf8');
const math = fs.readFileSync(path.join(root, 'calculator/math-calculators.html'), 'utf8');

assert.match(shell, /const isCalculatorDetail = \/\\\/calculators\\\//);
assert.match(shell, /const isFinanceHub = \/\\\/calculator\\\//);
assert.match(shell, /if \(\(!isCalculatorDetail && !isFinanceHub\) \|\| !isEligiblePath\) return;/);
assert.match(shell, /category-gate-v1/);
for (const [name, html] of [['chemistry', chemistry], ['physics', physics], ['math', math]]) {
  assert.doesNotMatch(html, /Official lending benchmarks|RBI lending \/ policy benchmarks|data-fc-bank-rates/,
    `${name} directory contains finance-rate markup`);
}
console.log('category content isolation checks passed');
