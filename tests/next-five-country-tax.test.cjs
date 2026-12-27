'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {
  calculateJapanNationalIncomeTax,
  calculateFranceIncomeTax,
  calculateItalyIRPEF,
  calculateNetherlandsBox1,
  calculateIrelandPAYEAndUSC
} = require('../assets/next-five-country-tax.js');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('Japan 2026 national income tax follows NTA seven-band table and reconstruction surtax', () => {
  const result = calculateJapanNationalIncomeTax(7000000);
  assert.equal(result.taxableIncome, 7000000);
  assert.equal(result.nationalIncomeTax, 974000);
  assert.equal(result.reconstructionSurtax, 20400);
  assert.equal(result.totalNationalTax, 994400);
});

test('Japan tax rounds taxable income down to ¥1,000 and validates blank or negative input', () => {
  assert.equal(calculateJapanNationalIncomeTax(7000999).taxableIncome, 7000000);
  assert.equal(calculateJapanNationalIncomeTax(999).totalNationalTax, 0);
  assert.throws(() => calculateJapanNationalIncomeTax(''), RangeError);
  assert.throws(() => calculateJapanNationalIncomeTax(-1), RangeError);
});

test('France 2026 tax assessment applies the 2025 progressive scale and household shares', () => {
  const single = calculateFranceIncomeTax(32000);
  assert.equal(single.taxParts, 1);
  assert.equal(single.totalIncomeTax, 2704);
  const couple = calculateFranceIncomeTax(64000, { taxParts: 2 });
  assert.equal(couple.taxableIncomePerPart, 32000);
  assert.equal(couple.totalIncomeTax, 5408);
});

test('France tax-share input accepts half shares and rejects invalid share counts', () => {
  assert.equal(calculateFranceIncomeTax(30000, { taxParts: 1.5 }).taxParts, 1.5);
  assert.throws(() => calculateFranceIncomeTax(30000, { taxParts: 0 }), RangeError);
  assert.throws(() => calculateFranceIncomeTax(30000, { taxParts: 1.25 }), RangeError);
});

test('Italy 2026 IRPEF applies 23%, 33% and 43% national brackets', () => {
  const result = calculateItalyIRPEF(60000);
  assert.equal(result.nationalIRPEF, 18000);
  assert.equal(result.monthlyAverage, 1500);
});

test('Netherlands 2026 Box 1 calculator applies below-AOW progressive tax and insurance rates', () => {
  const result = calculateNetherlandsBox1(50000);
  assert.equal(result.box1TaxAndNationalInsurance, 18076.22);
  assert.equal(result.pensionAgeAssumption, 'Below AOW state pension age');
  assert.throws(() => calculateNetherlandsBox1(''), RangeError);
});

test('Ireland 2026 PAYE calculator applies single-person rate band, tax credits and USC', () => {
  const result = calculateIrelandPAYEAndUSC(50000);
  assert.equal(result.grossIncomeTax, 11200);
  assert.equal(result.personalTaxCredit, 2000);
  assert.equal(result.employeeTaxCredit, 2000);
  assert.equal(result.incomeTax, 7200);
  assert.equal(result.universalSocialCharge, 1032.82);
  assert.equal(result.totalIncomeTaxAndUSC, 8232.82);
  assert.equal(result.incomeAfterIncomeTaxAndUSC, 41767.18);
});

test('Ireland USC exemption applies at or below €13,000; above it charges USC on full income', () => {
  assert.equal(calculateIrelandPAYEAndUSC(13000).universalSocialCharge, 0);
  assert.equal(calculateIrelandPAYEAndUSC(13000.01).universalSocialCharge, 79.82);
});

const cases = [
  ['japan','japan-national-income-tax-calculator.html','en-JP','nta.go.jp','jp-tax-form','2026'],
  ['france','france-income-tax-calculator-2026.html','en-FR','impots.gouv.fr','fr-tax-form','2026'],
  ['italy','italy-irpef-calculator-2026.html','en-IT','agenziaentrate.gov.it','it-tax-form','2026'],
  ['netherlands','netherlands-box-1-tax-calculator-2026.html','en-NL','belastingdienst.nl','nl-tax-form','2026'],
  ['ireland','ireland-income-tax-usc-calculator-2026.html','en-IE','revenue.ie','ie-tax-form','2026']
];

test('five new country tax pages are self-canonical, indexable, localized and sourced', () => {
  const seen = new Set();
  for (const [slug, calculator, lang, source, formId] of cases) {
    const page = read('international/' + calculator);
    const hub = read('international/' + slug + '/index.html');
    assert.match(page, new RegExp('<html lang="' + lang + '">'));
    assert.match(page, /<meta name="robots" content="index,follow/);
    assert.match(page, /<link rel="icon" type="image\/svg\+xml" href="\/favicon\.svg">/);
    assert.match(hub, /<link rel="icon" type="image\/svg\+xml" href="\/favicon\.svg">/);
    const canonical = page.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    assert.ok(canonical, 'Missing canonical on ' + calculator);
    assert.ok(!seen.has(canonical), 'Duplicate canonical: ' + canonical);
    seen.add(canonical);
    assert.ok(page.includes(source), 'Missing official authority on ' + calculator);
    assert.ok(page.includes('id="' + formId + '"'), 'Missing calculator form on ' + calculator);
    assert.match(page, /<h2>Formula and method<\/h2>/);
    assert.match(page, /<h2>Worked example<\/h2>/);
    assert.match(page, /<h2>Official sources and review notes<\/h2>/);
    assert.match(page, /<h2>Frequently asked questions<\/h2>/);
    assert.match(page, /aria-live="polite"/);
    assert.match(page, /application\/ld\+json/);
    assert.match(hub, /<meta name="robots" content="index,follow/);
    assert.ok(hub.includes('/international/' + calculator));
  }
});

test('each Japan France Italy Netherlands and Ireland calculator has at least 500 main-content words', () => {
  for (const [, calculator] of cases) {
    const html = read('international/' + calculator);
    let visible = html.replace(/<(script|style|svg|noscript)[\\s\\S]*?<\\/\\1>/gi, ' ');
    const main = visible.match(/<main[\\s\\S]*?<\\/main>/i);
    if (main) visible = main[0];
    const text = visible.replace(/<[^>]+>/g, ' ');
    const cjk = (text.match(/[\\u3040-\\u30ff\\u3400-\\u4dbf\\u4e00-\\u9fff\\uf900-\\ufaff\\uac00-\\ud7af]/g) || []).length;
    const words = text.split(/\\s+/).filter(Boolean).length + cjk;
    assert.ok(words >= 500, calculator + ' has only ' + words + ' main-content words');
  }
});

test('International index and 195-country directory link to all five country hubs', () => {
  const international = read('international/index.html');
  const directory = read('international/countries/index.html');
  for (const [slug] of cases) {
    const route = '/international/' + slug + '/';
    assert.ok(international.includes('href="' + route + '"'), 'International index missing ' + route);
    assert.ok(directory.includes('href="' + route + '"'), 'Country directory missing ' + route);
  }
  assert.equal((directory.match(/class="country"/g) || []).length, 195);
});
