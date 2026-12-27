'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {
  calculateNewZealandTakeHome,
  calculateSouthAfricaIncomeTax
} = require('../assets/nz-sa-tax-calculators.js');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('New Zealand 2026–27 salary estimate applies progressive individual income tax bands', () => {
  const result = calculateNewZealandTakeHome(80000);
  assert.equal(result.taxYear, '2026-27');
  assert.equal(result.incomeTax, 16277.5);
  assert.equal(result.accEarnersLevy, 1400);
  assert.equal(result.netAnnualIncome, 62322.5);
  assert.equal(result.netMonthlyIncome, 5193.54);
});

test('New Zealand ACC earners levy is capped at 2026–27 liable earnings maximum', () => {
  const result = calculateNewZealandTakeHome(200000);
  assert.equal(result.accLiableEarnings, 156641);
  assert.equal(result.accEarnersLevy, 2741.22);
});

test('New Zealand main-income student loan option uses the NZD 24,128 threshold and 12% rate', () => {
  const noLoan = calculateNewZealandTakeHome(50000);
  const loan = calculateNewZealandTakeHome(50000, { studentLoan: true });
  assert.equal(loan.studentLoanRepayment, 3104.64);
  assert.equal(noLoan.studentLoanRepayment, 0);
  assert.equal(noLoan.netAnnualIncome - loan.netAnnualIncome, 3104.64);
});

test('New Zealand salary estimator rejects negative and non-finite values', () => {
  assert.throws(() => calculateNewZealandTakeHome(-1), RangeError);
  assert.throws(() => calculateNewZealandTakeHome('not-a-number'), RangeError);
});

test('South Africa 2027 tax year applies progressive brackets and primary rebate', () => {
  const result = calculateSouthAfricaIncomeTax(500000);
  assert.equal(result.taxYear, '2027');
  assert.equal(result.grossTax, 116237);
  assert.equal(result.rebate, 17820);
  assert.equal(result.annualTax, 98417);
  assert.equal(result.monthlyAverageTax, 8201.42);
});

test('South Africa age-based rebates include secondary and tertiary amounts', () => {
  const under65 = calculateSouthAfricaIncomeTax(500000, { ageGroup: 'under65' });
  const age65 = calculateSouthAfricaIncomeTax(500000, { ageGroup: 'age65to74' });
  const age75 = calculateSouthAfricaIncomeTax(500000, { ageGroup: 'age75plus' });
  assert.equal(under65.annualTax - age65.annualTax, 9765);
  assert.equal(age65.annualTax - age75.annualTax, 3249);
});

test('South Africa tax is floored at zero below age-specific rebate amount', () => {
  assert.equal(calculateSouthAfricaIncomeTax(50000).annualTax, 0);
  assert.equal(calculateSouthAfricaIncomeTax(50000, { ageGroup: 'age75plus' }).annualTax, 0);
});

test('South Africa tax estimator rejects negative income and unknown age groups', () => {
  assert.throws(() => calculateSouthAfricaIncomeTax(-1), RangeError);
  assert.throws(() => calculateSouthAfricaIncomeTax(100000, { ageGroup: 'unknown' }), RangeError);
});

test('New Zealand calculator page is indexable, canonical, localized and cites Inland Revenue', () => {
  const page = read('international/new-zealand-income-tax-calculator.html');
  const hub = read('international/new-zealand/index.html');
  assert.match(page, /<html lang="en-NZ">/);
  assert.match(page, /<link rel="icon" type="image\/svg\+xml" href="\/favicon\.svg">/);
  assert.match(hub, /<link rel="icon" type="image\/svg\+xml" href="\/favicon\.svg">/);
  assert.match(page, /rel="canonical" href="https:\/\/friendlycalculator\.in\/international\/new-zealand-income-tax-calculator\.html"/);
  assert.match(page, /inland-revenue\.govt\.nz/);
  assert.match(page, /<h2>Formula and method<\/h2>/);
  assert.match(page, /<h2>Worked example<\/h2>/);
  assert.match(page, /<h2>Frequently asked questions<\/h2>/);
  assert.match(page, /id="nz-tax-form"/);
  assert.match(page, /aria-live="polite"/);
  assert.ok(hub.includes('/international/new-zealand-income-tax-calculator.html'));
});

test('New Zealand and South Africa calculator pages have substantive local tax guidance', () => {
  for (const file of ['international/new-zealand-income-tax-calculator.html','international/south-africa-income-tax-calculator.html']) {
    const html = read(file);
    let visible = html.replace(/<(script|style|svg|noscript)[\\s\\S]*?<\\/\\1>/gi, ' ');
    const main = visible.match(/<main[\\s\\S]*?<\\/main>/i);
    if (main) visible = main[0];
    const text = visible.replace(/<[^>]+>/g, ' ');
    const words = text.split(/\\s+/).filter(Boolean).length;
    assert.ok(words >= 500, file + ' has only ' + words + ' main-content words');
  }
});

test('South Africa calculator page is indexable, canonical, localized and cites SARS', () => {
  const page = read('international/south-africa-income-tax-calculator.html');
  const hub = read('international/south-africa/index.html');
  assert.match(page, /<html lang="en-ZA">/);
  assert.match(page, /<link rel="icon" type="image\/svg\+xml" href="\/favicon\.svg">/);
  assert.match(hub, /<link rel="icon" type="image\/svg\+xml" href="\/favicon\.svg">/);
  assert.match(page, /rel="canonical" href="https:\/\/friendlycalculator\.in\/international\/south-africa-income-tax-calculator\.html"/);
  assert.match(page, /sars\.gov\.za/);
  assert.match(page, /<h2>Formula and method<\/h2>/);
  assert.match(page, /<h2>Worked example<\/h2>/);
  assert.match(page, /<h2>Frequently asked questions<\/h2>/);
  assert.match(page, /id="za-tax-form"/);
  assert.match(page, /aria-live="polite"/);
  assert.ok(hub.includes('/international/south-africa-income-tax-calculator.html'));
});

test('International directory links to both new country hubs without removing existing country links', () => {
  const page = read('international/index.html');
  assert.ok(page.includes('/international/new-zealand/'));
  assert.ok(page.includes('/international/south-africa/'));
  for (const route of ['/international/indonesia/','/international/brazil/','/international/bangladesh/','/international/spain/','/international/mexico/']) {
    assert.ok(page.includes(route), 'Existing country hub link was removed: ' + route);
  }
});
