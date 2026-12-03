'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');

function calculate(file, principal, rate, months) {
  const html = fs.readFileSync(path.join(root, file), 'utf8');
  const start = html.lastIndexOf('<script>');
  const end = html.indexOf('</script>', start);
  assert.ok(start >= 0 && end > start, file + ' must contain the inline calculation runtime');
  const script = html.slice(start + '<script>'.length, end);
  const elements = new Map();
  const form = { addEventListener(type, handler) { if (type === 'submit') this.handler = handler; } };
  elements.set('perHundredForm', form);
  elements.set('principal', { value: String(principal), addEventListener() {} });
  elements.set('rate', { value: String(rate), addEventListener() {} });
  elements.set('months', { value: String(months), addEventListener() {} });
  elements.set('error', { textContent: '' });
  elements.set('result', { style: { display: 'none' } });
  for (const id of ['monthly', 'interest', 'total']) elements.set(id, { textContent: '' });
  const document = { getElementById: id => elements.get(id) };
  vm.runInNewContext(script, { document }, { timeout: 1000 });
  return { monthly: elements.get('monthly').textContent, interest: elements.get('interest').textContent, total: elements.get('total').textContent, error: elements.get('error').textContent, visible: elements.get('result').style.display === 'block' };
}

for (const [locale, file] of [
  ['English', 'calculators/per-hundred-interest-calculator.html'],
  ['Hindi', 'hi/calculators/saikda-byaj-calculator.html']
]) {
  test(locale + ' per-hundred interest uses simple monthly interest without compounding', () => {
    const standard = calculate(file, 10000, 2, 6);
    assert.ok(standard.monthly.includes('200'), locale + ' monthly interest must be ₹200');
    assert.ok(standard.interest.includes('1,200'), locale + ' six-month interest must be ₹1,200');
    assert.ok(standard.total.includes('11,200'), locale + ' total must be ₹11,200');
    assert.equal(standard.visible, true);
    const custom = calculate(file, 5000, 1.5, 3);
    assert.ok(custom.monthly.includes('75'), locale + ' custom monthly interest must be ₹75');
    assert.ok(custom.interest.includes('225'), locale + ' custom interest must be ₹225');
    assert.ok(custom.total.includes('5,225'), locale + ' custom total must be ₹5,225');
    const invalid = calculate(file, -1, 2, 6);
    assert.equal(invalid.visible, false);
    assert.ok(invalid.error.length > 0, locale + ' invalid principal must show an error');
  });
}
