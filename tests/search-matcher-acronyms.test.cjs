'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { normalize, getCalculatorMatch } = require('../assets/calculator-search-matcher.js');

test('short acronyms match exact calculator tokens without emission false positives', () => {
  const emission = {
    name: 'CO₂ Breathing Emission Calculator',
    category: 'Biology & Chemistry',
    keywords: 'carbon dioxide breathing emission estimate',
    description: 'Estimate carbon dioxide from breathing.'
  };
  const emi = {
    name: 'Loan EMI Calculator',
    category: 'Loans, EMI & Credit',
    keywords: 'emi loan installment monthly payment',
    description: 'Estimate a loan instalment.'
  };
  assert.equal(getCalculatorMatch(emission, ['emi'], 'emi', emission.category), null);
  assert.notEqual(getCalculatorMatch(emi, ['emi'], 'emi', emi.category), null);
});

test('GST, SIP and VAT acronyms remain searchable', () => {
  for (const [name, term] of [
    ['GST Calculator', 'gst'],
    ['SIP Calculator', 'sip'],
    ['VAT Calculator', 'vat']
  ]) {
    assert.notEqual(
      getCalculatorMatch({ name, category: 'Finance', keywords: '', description: '' }, [term], term, 'Finance'),
      null,
      name + ' should match ' + term
    );
  }
});

test('longer partial words still match their intended calculator names', () => {
  const item = {
    name: 'Percentage Increase Calculator',
    category: 'Mathematics',
    keywords: '',
    description: ''
  };
  assert.notEqual(getCalculatorMatch(item, ['percent'], 'percent', 'Mathematics'), null);
});


test('normalized item fields and display categories are cached across repeated searches', () => {
  const item = {
    name: 'General Purpose Tool',
    category: 'Other',
    keywords: 'general utility',
    description: ''
  };
  const normalizedQuery = normalize('general');
  const originalNormalize = String.prototype.normalize;
  let normalizeCalls = 0;
  String.prototype.normalize = function (...args) {
    normalizeCalls += 1;
    return originalNormalize.apply(this, args);
  };

  try {
    const first = getCalculatorMatch(item, ['general'], 'general', 'Science', normalizedQuery);
    assert.notEqual(first, null);
    assert.equal(normalizeCalls, 3, 'name, keywords and category should be normalized once');

    const repeated = getCalculatorMatch(item, ['general'], 'general', 'Science', normalizedQuery);
    assert.equal(repeated, first);
    assert.equal(normalizeCalls, 3, 'repeated query should reuse cached fields and category tokens');

    const alternateCategory = getCalculatorMatch(item, ['mathematics'], 'mathematics', 'Mathematics', normalize('mathematics'));
    assert.notEqual(alternateCategory, null);
    assert.equal(normalizeCalls, 5, 'only the new category and pre-normalized query should be normalized');
  } finally {
    String.prototype.normalize = originalNormalize;
  }
});

test('cached category tokens remain isolated for different display categories', () => {
  const item = {
    name: 'General Purpose Tool',
    category: 'Other',
    keywords: '',
    description: ''
  };
  assert.notEqual(getCalculatorMatch(item, ['science'], 'science', 'Science'), null);
  assert.equal(getCalculatorMatch(item, ['science'], 'science', 'Mathematics'), null);
});
