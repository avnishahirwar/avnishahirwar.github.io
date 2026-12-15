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

const loanInterest = require('../assets/loan-interest-calculator.js');

test('Loan Interest Calculator returns verified reducing-balance and flat-rate examples', () => {
  const reducing = loanInterest.calculateLoanInterest({
    principal: 500000, annualRate: 10, months: 60, method: 'reducing-balance'
  });
  assert.equal(reducing.schedule.length, 60);
  assert.ok(Math.abs(reducing.monthlyInstallment - 10623.522355634166) < 1e-8);
  assert.ok(Math.abs(reducing.totalInterest - 137411.34133805) < 1e-7);
  assert.ok(Math.abs(reducing.totalPayment - 637411.34133805) < 1e-7);
  assert.ok(Math.abs(reducing.schedule[0].interest - 4166.666666666667) < 1e-8);
  assert.ok(Math.abs(reducing.schedule[0].principal - 6456.855688967499) < 1e-8);
  assert.ok(Math.abs(reducing.schedule[0].closingBalance - 493543.1443110325) < 1e-7);
  assert.equal(reducing.schedule[59].closingBalance, 0);

  const flat = loanInterest.calculateLoanInterest({
    principal: 500000, annualRate: 10, months: 60, method: 'flat-rate'
  });
  assert.equal(flat.monthlyInstallment, 12500);
  assert.equal(flat.totalInterest, 250000);
  assert.equal(flat.totalPayment, 750000);
  assert.equal(flat.schedule.length, 60);
  assert.equal(flat.schedule[59].closingBalance, 0);

  const zeroRate = loanInterest.calculateLoanInterest({
    principal: 12000, annualRate: 0, months: 12, method: 'reducing-balance'
  });
  assert.equal(zeroRate.monthlyInstallment, 1000);
  assert.equal(zeroRate.totalInterest, 0);
  assert.equal(zeroRate.totalPayment, 12000);
});

test('Loan Interest Calculator rejects missing, negative and unsupported inputs', () => {
  assert.throws(() => loanInterest.calculateLoanInterest({
    principal: '', annualRate: 10, months: 60
  }), /Loan amount is required/);
  assert.throws(() => loanInterest.calculateLoanInterest({
    principal: 500000, annualRate: -1, months: 60
  }), /cannot be negative/);
  assert.throws(() => loanInterest.calculateLoanInterest({
    principal: 500000, annualRate: 10, months: 0
  }), /1 to 600 months/);
  assert.throws(() => loanInterest.calculateLoanInterest({
    principal: 500000, annualRate: 10, months: 60, method: 'unsupported'
  }), /supported interest method/);
});

test('Loan Interest Calculator page has original method-specific guidance and no broken generic equation config', () => {
  const html = fs.readFileSync(path.join(root, 'calculators/loan-interest-calculator.html'), 'utf8');
  assert.match(html, /<form id="loan-interest-form"/);
  assert.match(html, /Reducing-balance loan/);
  assert.match(html, /Flat-rate loan/);
  assert.match(html, /Worked example: ₹5,00,000 at 10% for 5 years/);
  assert.match(html, /Frequently asked questions/);
  assert.match(html, /loan-interest-calculator\.js/);
  assert.doesNotMatch(html, /This calculator evaluates the displayed equation variants locally in your browser/);
  assert.doesNotMatch(html, /FC_EQUATION_CONFIG/);
  const main = (html.match(/<main[\s\S]*?<\/main>/i) || [''])[0];
  const visibleWords = main.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
  assert.ok(visibleWords > 300, 'The page should contain substantial, page-specific main content.');
});
