'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const hubPath = path.join(root, 'calculator/loan-calculators.html');
const financePath = path.join(root, 'calculator/finance-calculators.html');
const hub = fs.readFileSync(hubPath, 'utf8');
const finance = fs.readFileSync(financePath, 'utf8');

const requiredTools = [
  '/calculators/home-loan-eligibility-calculator.html',
  '/calculators/personal-loan-eligibility-calculator.html',
  '/calculators/car-loan-eligibility-calculator.html',
  '/calculators/credit-card-eligibility-checker.html',
  '/calculators/foir-calculator.html',
  '/calculators/home-loan-emi-calculator.html',
  '/calculators/personal-loan-emi-calculator.html',
  '/calculators/car-loan-calculator.html',
  '/calculators/credit-card-emi-calculator.html'
];

test('Finance directory links to the existing combined loan and credit hub', () => {
  assert.match(finance, /href=["']\/calculator\/loan-calculators\.html["']/);
  assert.match(hub, /<link rel=["']canonical["'] href=["']https:\/\/friendlycalculator\.in\/calculator\/loan-calculators\.html["']/);
  assert.match(hub, /<h1>Loan &amp; Credit Calculators<\/h1>/);
  assert.doesNotMatch(finance, /loan-credit-tools\.html/);
  assert.doesNotMatch(hub, /loan-credit-tools\.html/);
});

test('the hub links every requested EMI and eligibility calculator exactly once', () => {
  const links = [...hub.matchAll(/href=["'](\/calculators\/[^"']+\.html)["']/g)].map(match => match[1]);
  const unique = new Set(links);
  assert.equal(unique.size, links.length, 'root-English calculator links should not be duplicated');
  for (const route of requiredTools) {
    assert.ok(unique.has(route), 'missing loan/credit calculator route: ' + route);
    assert.ok(fs.existsSync(path.join(root, route.slice(1))), 'missing calculator file: ' + route);
  }
});

test('Car Loan EMI uses the indexable canonical calculator, not the legacy noindex alias', () => {
  assert.match(hub, /href=["']\/calculators\/car-loan-calculator\.html["'][^>]*>Car loan EMI/i);
  assert.doesNotMatch(hub, /car-loan-emi-calculator\.html/);
  const canonical = fs.readFileSync(path.join(root, 'calculators/car-loan-calculator.html'), 'utf8');
  assert.match(canonical, /name=["']robots["'][^>]*content=["']index,follow/i);
  assert.match(canonical, /<title>Car Loan Calculator(?: \| Friendly Calculator)?<\/title>/);
  assert.match(canonical, /EMI/i);
});

test('the hub makes the lender decision caveat explicit', () => {
  assert.match(hub, /Lenders make the final decision/i);
  assert.match(hub, /do not confirm lender approval|final decision/i);
});

test('credit utilization results include an accessible used-versus-available limit chart', () => {
  const script = fs.readFileSync(path.join(root, 'assets/extra-calculators.js'), 'utf8');
  const page = fs.readFileSync(path.join(root, 'calculators/credit-utilization-calculator.html'), 'utf8');
  assert.match(page, /extra-calculators\.js/);
  assert.match(script, /case'utilization':[\s\S]*?'Used credit':v\.balance/);
  assert.match(script, /kind==='utilization'[\s\S]*?Credit limit breakdown/);
  assert.match(script, /setAttribute\('role','img'\)/);
  assert.match(script, /not a credit score or a lender decision/);
});
