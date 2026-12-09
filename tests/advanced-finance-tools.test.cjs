'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const cases = [
  ['mutual-fund-overlap-calculator.html', 'min(sa,sb)', 'official source'],
  ['tax-harvesting-calculator.html', 'Math.min(g,l)', 'incometax.gov.in'],
  ['insurance-surrender-value-calculator.html', 'p*f/100', 'irdai.gov.in'],
  ['floating-loan-reset-calculator.html', 'p*i/(1-Math.pow(1+i,-n))', 'rbi.org.in'],
  ['ups-pension-calculator.html', 'Math.min(y/25,1)', 'pfrda.org.in']
];
for (const [file, formula, source] of cases) {
  test(`${file} contains transparent formula, source and calculator form`, () => {
    const html = fs.readFileSync(path.join(root, 'calculators', file), 'utf8');
    assert.match(html, /<h1>[^<]+Calculator/);
    assert.match(html, /<form id="calcForm"/);
    assert.match(html, /<h2>Formula and method<\/h2>/);
    assert.match(html, new RegExp(formula.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.match(html, new RegExp(source));
    assert.match(html, /Worked example/);
    assert.match(html, /Frequently asked questions/);
    assert.match(html, /aria-live="polite"/);
    assert.match(html, /return bad\(/);
  });
}

test('new calculators are present in the search catalogue', () => {
  const index = JSON.parse(fs.readFileSync(path.join(root, 'assets/calculator-search-index.json'), 'utf8'));
  for (const [file] of cases) assert.ok(index.some(item => item.url === `/calculators/${file}`));
});
