'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');

for (const [file, key, title] of [
  ['calculators/crypto-dca-calculator.html', 'crypto-dca', 'Crypto DCA Calculator'],
  ['calculators/crypto-tax-india-calculator.html', 'crypto-tax-india', 'Crypto Tax Calculator India'],
]) {
  test(`${title} has a canonical page, method content and shared runtime binding`, () => {
    const html = fs.readFileSync(path.join(ROOT, file), 'utf8');
    assert.match(html, new RegExp(`<title>[^<]*${title.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')}[^<]*</title>`, 'i'));
    assert.match(html, /<meta name="description" content="[^"]{100,}"/i);
    assert.match(html, /<link rel="canonical" href="https:\/\/friendlycalculator\.in\/calculators\//i);
    assert.match(html, /Formula and method|Formula and methodology/i);
    assert.match(html, new RegExp(`data-calculator="${key}"`));
    assert.match(html, /keyword-calculators\.js/);
  });
}

test('finance and tax hubs link to the new canonical pages', () => {
  const finance = fs.readFileSync(path.join(ROOT, 'calculator/finance.html'), 'utf8');
  const tax = fs.readFileSync(path.join(ROOT, 'calculator/tax.html'), 'utf8');
  assert.match(finance, /href="\/calculators\/crypto-dca-calculator\.html"/);
  assert.match(tax, /href="\/calculators\/crypto-tax-india-calculator\.html"/);
});
