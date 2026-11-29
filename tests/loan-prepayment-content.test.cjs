'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'calculators/loan-prepayment-calculator.html'), 'utf8');
const engine = fs.readFileSync(path.join(root, 'assets/extra-calculators.js'), 'utf8');

function runProductionPrepayment(values) {
  const start = engine.indexOf("case'prepay':{");
  const end = engine.indexOf("case'emi':{", start);
  assert.ok(start >= 0 && end > start, 'Production prepayment formula block must exist');
  const body = engine.slice(start + "case'prepay':{".length, end);
  const source = [
    'const v = ' + JSON.stringify(values) + ';',
    'const rate = (v.rate || 0) / 100;',
    'let r = {};',
    'const out = {};',
    'switch ("prepay") { case "prepay": {' + body + '} }',
    'globalThis.result = r; globalThis.validationMessage = out.textContent || "";'
  ].join('\n');
  const sandbox = {};
  vm.runInNewContext(source, sandbox, { timeout: 1000 });
  return { result: sandbox.result, validationMessage: sandbox.validationMessage };
}

function closeTo(actual, expected, tolerance = 0.02) {
  assert.ok(Math.abs(actual - expected) <= tolerance, actual + ' is not within ' + tolerance + ' of ' + expected);
}

test('loan prepayment page preserves canonical, indexability and calculator wiring', () => {
  assert.ok(html.includes('<title>Loan Prepayment Calculator India | EMI &amp; Interest Savings | Friendly Calculator</title>'));
  assert.ok(html.includes('rel="canonical" href="https://friendlycalculator.in/calculators/loan-prepayment-calculator.html"'));
  assert.ok(html.includes('name="robots" content="index,follow,max-image-preview:large"'));
  assert.ok(html.includes('id="extraForm"'));
  assert.ok(html.includes('assets/extra-calculators.js'));
  assert.ok(html.includes('Reviewed: 29 November 2026'));
});

test('loan prepayment page includes formula, reproducible worked example and RBI scope', () => {
  for (const text of [
    'Monthly interest rate', 'Closing balance', '₹25,00,000', '₹18,64,147.76',
    '₹11,54,311.71', '₹7,09,836.05', '56 months',
    'Pre-payment Charges on Loans Directions, 2025',
    'sanctioned or renewed on or after 1 January 2026',
    'Fees, taxes, insurance, lender-specific minimum prepayment amounts'
  ]) assert.ok(html.includes(text), 'Missing page explanation: ' + text);
});

test('visible FAQs and FAQPage structured data contain the same six questions', () => {
  const visible = [...html.matchAll(/<summary>([\s\S]*?)<\/summary>/g)].map(m => m[1].trim());
  const scripts = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  const faq = scripts.map(m => JSON.parse(m[1])).find(x => x['@type'] === 'FAQPage');
  assert.ok(faq, 'FAQPage JSON-LD must exist');
  assert.equal(visible.length, 6);
  assert.deepEqual(visible, faq.mainEntity.map(x => x.name));
});

test('worked example values match the actual production prepayment formula', () => {
  const { result, validationMessage } = runProductionPrepayment({
    balance: 2500000, rate: 8.5, emi: 25000, oneTime: 100000, extra: 5000
  });
  assert.equal(validationMessage, '');
  assert.equal(result['Original payoff time'], '175 months');
  assert.equal(result['Revised payoff time'], '119 months');
  assert.equal(result['Time saved'], '56 months');
  closeTo(result['Interest without prepayment'], 1864147.762793754);
  closeTo(result['Interest after prepayment'], 1154311.712037801);
  closeTo(result['Estimated interest saved'], 709836.050755953);
});
