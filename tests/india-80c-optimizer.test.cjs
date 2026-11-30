'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {calculate, LIMIT} = require('../assets/india-80c-optimizer.js');

const html = fs.readFileSync(path.join(__dirname, '..', 'calculators/deduction-optimizer-inr.html'), 'utf8');

test('old-regime qualifying payments are summed and capped at ₹1.5 lakh', () => {
  const result = calculate({
    epf: 90000, insurance: 25000, ppf: 20000, elss: 0, tuition: 20000, other: 0
  }, 'old');
  assert.equal(result.totalEligible, 155000);
  assert.equal(result.allowedDeduction, LIMIT);
  assert.equal(result.remainingLimit, 0);
  assert.equal(result.aboveLimit, 5000);
});

test('old-regime calculation shows unused allowance below the limit', () => {
  const result = calculate({epf: 90000, insurance: 25000}, 'old');
  assert.equal(result.totalEligible, 115000);
  assert.equal(result.allowedDeduction, 115000);
  assert.equal(result.remainingLimit, 35000);
  assert.equal(result.aboveLimit, 0);
});

test('new-regime Section 123 deduction is zero', () => {
  const result = calculate({epf: 90000, insurance: 25000, ppf: 20000}, 'new');
  assert.equal(result.totalEligible, 135000);
  assert.equal(result.allowedDeduction, 0);
  assert.equal(result.remainingLimit, null);
});

test('empty or omitted inputs are treated as zero', () => {
  const result = calculate({epf: '25000', insurance: '', ppf: undefined}, 'old');
  assert.equal(result.totalEligible, 25000);
  assert.equal(result.allowedDeduction, 25000);
  assert.equal(result.remainingLimit, 125000);
});

test('negative, non-finite and invalid regime inputs are rejected', () => {
  assert.throws(() => calculate({epf: -1}, 'old'), /non-negative/);
  assert.throws(() => calculate({epf: 'NaN'}, 'old'), /non-negative/);
  assert.throws(() => calculate({epf: Number.MAX_VALUE, ppf: Number.MAX_VALUE}, 'old'), /too large/);
  assert.throws(() => calculate({epf: 1}, 'other'), /tax regime/);
});

test('the 80C page is indexable, canonical and includes the reviewed tax-year rules', () => {
  assert.match(html, /<meta name="robots" content="index,follow/);
  assert.doesNotMatch(html, /name="robots" content="[^"]*noindex/i);
  assert.match(html, /rel="canonical" href="https:\/\/friendlycalculator\.in\/calculators\/deduction-optimizer-inr\.html"/);
  assert.match(html, /Tax Year 2026–27/);
  assert.match(html, /Section 123/);
  assert.match(html, /Schedule XV/);
  assert.match(html, /Section 202/);
  assert.match(html, /incometax\.gov\.in/);
});

test('visible form covers all calculation inputs and FAQ schema describes visible answers', () => {
  for (const id of ['fc-80c-epf', 'fc-80c-insurance', 'fc-80c-ppf', 'fc-80c-elss', 'fc-80c-tuition', 'fc-80c-other']) {
    assert.ok(html.includes('id="' + id + '"'), 'Missing form input ' + id);
  }
  for (const question of [
    'Is the ₹1.5 lakh limit still available for Tax Year 2026–27?',
    'Can I claim this deduction under the new tax regime?',
    'Does this calculator estimate my tax saved?'
  ]) {
    assert.ok(html.includes(question), 'Missing visible FAQ ' + question);
  }
  assert.match(html, /"@type":"FAQPage"/);
});
