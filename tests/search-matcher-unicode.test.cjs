'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { normalize, getCalculatorMatch } = require('../assets/calculator-search-matcher.js');
for (const [query, normalized, name] of [
  ['जीएसटी', 'gst', 'GST Calculator'],
  ['ईएमआई', 'emi', 'Loan EMI Calculator'],
  ['एसआईपी', 'sip', 'SIP Calculator'],
  ['बीएमआई', 'bmi', 'BMI Calculator'],
  ['जीएसटी कैलकुलेटर', 'gst calculator', 'GST Calculator']
]) {
  test('Hindi query ' + query + ' finds ' + name, () => {
    assert.equal(normalize(query), normalized);
    assert.notEqual(getCalculatorMatch({ name, category: 'Finance', keywords: '' },
      normalize(query).split(' '), query, 'Finance'), null);
  });
}
for (const word of ['प्रतिशत', 'حاسبة', '计算器', 'คำนวณ']) {
  test('non-Latin query retains letters and vowel marks: ' + word, () => {
    const normalized = normalize(word);
    assert.notEqual(normalized, '');
    assert.equal(normalized, word.normalize('NFKD'));
    assert.notEqual(getCalculatorMatch({ name: word, category: 'Other', keywords: '' },
      normalized.split(' '), word, 'Other'), null);
  });
}
test('Hindi EMI alias still rejects emission false positives', () => {
  const query = normalize('ईएमआई');
  assert.equal(getCalculatorMatch({ name: 'Emission Calculator', keywords: '', category: 'Science' },
    [query], query, 'Science'), null);
});
