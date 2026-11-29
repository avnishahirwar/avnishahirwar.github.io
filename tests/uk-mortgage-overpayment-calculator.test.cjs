const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { amortize, compare } = require('../assets/uk-mortgage-overpayment-calculator.js');
const root = path.join(__dirname, '..');

test('UK mortgage overpayments reduce interest and shorten the repayment term', () => {
  const result = compare({ principal: 200000, annualRate: 4.5, termYears: 20, extraMonthly: 150 });
  assert.ok(result.interestSaved > 0);
  assert.ok(result.monthsSaved > 0);
  assert.ok(result.monthsWithOverpayment < result.monthsWithoutOverpayment);
});

test('UK mortgage overpayment calculation handles a zero interest rate', () => {
  const result = amortize(12000, 0, 1, 100);
  assert.equal(result.scheduledMonthlyPayment, 1000);
  assert.equal(result.months, 11);
  assert.equal(result.interestTotal, 0);
});

test('UK mortgage overpayment calculation rejects invalid values', () => {
  assert.throws(() => amortize(0, 4, 20, 100), /balance greater than zero/);
  assert.throws(() => amortize(100000, -1, 20, 100), /interest rate/);
  assert.throws(() => amortize(100000, 4, 60, 100), /term between/);
  assert.throws(() => amortize(100000, 4, 20, -1), /overpayment/);
});

test('UK mortgage overpayment page explains its term-reduction assumption', () => {
  const html = fs.readFileSync(path.join(root, 'international/uk-mortgage-overpayment-calculator.html'), 'utf8');
  assert.match(html, /rel="canonical"/);
  assert.match(html, /reduce the term rather than recalculate the regular payment/);
  assert.match(html, /early repayment charge/);
  assert.match(html, /uk-mortgage-overpayment-calculator\.js/);
});

test('UK mortgage one-off and monthly overpayments combine in one amortisation schedule', () => {
  const result = compare({ principal: 200000, annualRate: 4.5, termYears: 20, extraMonthly: 150, oneTime: 5000 });
  assert.equal(result.monthsWithoutOverpayment, 240);
  assert.equal(result.monthsWithOverpayment, 195);
  assert.equal(result.monthsSaved, 45);
  assert.ok(Math.abs(result.interestWithOverpayment - 79919.1173) < 0.02);
  assert.ok(Math.abs(result.interestSaved - 23752.5833) < 0.02);
  assert.equal(result.oneTimeOverpayment, 5000);
  assert.equal(result.extraMonthlyOverpayment, 150);
});

test('UK mortgage one-off overpayment is applied before monthly interest and cannot exceed the balance', () => {
  const paidOff = amortize(12000, 0, 1, 0, 12000);
  assert.equal(paidOff.months, 0);
  assert.equal(paidOff.interestTotal, 0);
  assert.throws(() => amortize(12000, 4, 1, 0, -1), /one-off overpayment/i);
  assert.throws(() => amortize(12000, 4, 1, 0, 12001), /one-off overpayment/i);
});

test('UK mortgage overpayment page exposes the lump-sum input and matching worked example', () => {
  const html = fs.readFileSync(path.join(root, 'international/uk-mortgage-overpayment-calculator.html'), 'utf8');
  assert.match(html, /id="uk-overpayment-lump-sum"/);
  assert.match(html, /One-off overpayment now/);
  assert.match(html, /£5,000 one-off payment/);
  assert.match(html, /£79,919\.12/);
  assert.match(html, /£23,752\.58/);
  assert.match(html, /When is the one-off overpayment applied/);
});

test('UK mortgage overpayment page clearly limits its model to capital-and-interest repayment mortgages', () => {
  const html = fs.readFileSync(path.join(root, 'international/uk-mortgage-overpayment-calculator.html'), 'utf8');
  assert.match(html, /capital-and-interest repayment mortgage/i);
  assert.match(html, /does not model an interest-only repayment plan/i);
  assert.match(html, /ways-of-repaying-an-interest-only-mortgage/);
  assert.match(html, /extra monthly payments or a one-off lump sum/i);
});

test('visible UK mortgage overpayment FAQs exactly match FAQPage structured data', () => {
  const html = fs.readFileSync(path.join(root, 'international/uk-mortgage-overpayment-calculator.html'), 'utf8');
  const block = html.match(/<script type="application\\/ld\\+json">([\\s\\S]*?)<\\/script>/i);
  assert.ok(block, 'JSON-LD block should exist');
  const data = JSON.parse(block[1]);
  const schema = data.find(item => item['@type'] === 'FAQPage');
  assert.ok(schema, 'FAQPage schema should exist');
  const visible = [...html.matchAll(/<details><summary>([\\s\\S]*?)<\\/summary>/gi)]
    .map(match => match[1].replace(/<[^>]+>/g, '').trim());
  assert.deepEqual(schema.mainEntity.map(item => item.name), visible);
  assert.ok(visible.includes('Can I use this calculator for an interest-only mortgage?'));
  assert.ok(visible.includes('When is the one-off overpayment applied?'));
});
