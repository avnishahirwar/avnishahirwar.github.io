'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('India EMI routes receive India-first currency defaults', () => {
  const source = read('assets/global-locale.js');
  const literal = source.split('const INDIA_ROUTE_RE=')[1].split(';')[0];
  const lastSlash = literal.lastIndexOf('/');
  const routePattern = new RegExp(literal.slice(1, lastSlash), literal.slice(lastSlash + 1));
  for (const route of [
    '/calculators/loan-emi-calculator.html',
    '/calculators/home-loan-emi-calculator.html',
    '/calculators/car-loan-emi-calculator.html',
    '/calculators/personal-loan-emi-calculator.html',
    '/in/'
  ]) assert.equal(routePattern.test(route), true, route);
});

test('currency preference updates rupee labels consistently with formatted results', () => {
  const locale = read('assets/global-locale.js');
  const emi = read('assets/loan-emi-calculator.js');
  assert.match(locale, /updateCurrencyLabels/);
  assert.match(locale, /replace\(\/₹\/g,symbol\)/);
  assert.match(emi, /Loan amount \(₹\)/);
  assert.match(emi, /FCLocale\.formatCurrency\(value, window\.FCLocale\.getCurrency\(\)/);
});

test('legacy partner URL forwards to the canonical partnerships page', () => {
  const alias = read('partner.html');
  assert.match(alias, /canonical" href="https:\/\/friendlycalculator\.in\/business\/partnerships\.html"/);
  assert.match(alias, /location\.replace\('\/business\/partnerships\.html'\)/);
});

test('extension page accurately states availability and links to supported integrations', () => {
  const page = read('extension.html');
  assert.match(page, /location\.replace\('\/extension\/'\)/);
  const canonical = read('extension/index.html');
  assert.match(canonical, /Friendly Calculator Firefox Extension/i);
  assert.match(canonical, /addons\.mozilla\.org\/addon\/friendly-calculator/);
  assert.match(read('_redirects'), /\/extension\.html \/extension\/ 301/);
  assert.match(read('_redirects'), /\/partner\.html \/business\/partnerships\.html 301/);
});

test('Hindi homepage and EMI edition publish Hindi hreflang alternates', () => {
  for (const file of ['hi/index.html', 'calculators/loan-emi-calculator.html']) {
    const html = read(file);
    assert.match(html, /hreflang="hi"/);
    assert.match(html, /hreflang="x-default"/);
  }
});
