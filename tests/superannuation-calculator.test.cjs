'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'calculators/superannuation-calculator.html'), 'utf8');

function runCalculator(values = {}) {
  const defaults = {
    earnings: '85000', rate: '12', cap: '270830', balance: '25000',
    return: '5', years: '20', fee: '300'
  };
  const makeElement = value => ({
    value, textContent: '', handler: null,
    addEventListener(type, handler) { if (type === 'click') this.handler = handler; },
    click() { if (this.handler) this.handler(); }
  });
  const elements = Object.fromEntries(Object.entries({ ...defaults, ...values }).map(([id, value]) => [id, makeElement(value)]));
  for (const id of ['calculate', 'contribution', 'future', 'detail', 'error']) {
    if (!elements[id]) elements[id] = makeElement('');
  }
  const document = { getElementById: id => elements[id] };
  const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
    .map(match => match[1].trim()).find(source => source.startsWith('(()=>'));
  assert.ok(script, 'Production calculator script should be present');
  vm.runInNewContext(script, { document, Intl, Number, Math });
  return { elements, calculate: () => elements.calculate.handler() };
}

test('Superannuation page explains the formula, 2026–27 ATO settings and payday scope', () => {
  assert.match(html, /Annual employer SG contribution/);
  assert.match(html, /annual qualifying earnings, annual maximum contribution base/);
  assert.match(html, /opening balance × \(1 \+ assumed annual return\)/);
  assert.match(html, /A\$270,830/);
  assert.match(html, /12% of qualifying earnings/);
  assert.match(html, /within 7 business days/);
  assert.match(html, /11% transitional SG rate for Norfolk Island/);
  assert.match(html, /A\$85,000/);
  assert.match(html, /A\$36,150/);
  assert.match(html, /A\$393,685\.39/);
  assert.match(html, /Updated: 29 November 2026/);
  assert.match(html, /ato\.gov\.au\/businesses-and-organisations\/super-for-employers\/paying-super-on-payday\/what-payments-are-qualifying-earnings/);
});

test('Superannuation calculator production formula returns the prefilled annual contribution and 20-year projection', () => {
  const app = runCalculator();
  app.calculate();
  assert.equal(app.elements.contribution.textContent, 'A$10,200.00');
  assert.match(app.elements.future.textContent, /A\$393,685\.39/);
  assert.match(app.elements.detail.textContent, /A\$85,000\.00/);
});

test('Superannuation calculator applies the annual maximum contribution base', () => {
  const app = runCalculator({ earnings: '350000', years: '1', balance: '0', return: '0', fee: '0' });
  app.calculate();
  assert.equal(app.elements.contribution.textContent, 'A$32,499.60');
  assert.match(app.elements.future.textContent, /A\$32,499\.60/);
});

test('Superannuation calculator clears stale results when an input becomes invalid', () => {
  const app = runCalculator();
  assert.equal(app.elements.contribution.textContent, 'A$10,200.00');
  app.elements.rate.value = '101';
  app.calculate();
  assert.match(app.elements.error.textContent, /Check all inputs/);
  assert.equal(app.elements.contribution.textContent, 'A$—');
  assert.equal(app.elements.future.textContent, '');
  assert.equal(app.elements.detail.textContent, '');
});

test('Visible superannuation FAQs match FAQPage structured data', () => {
  const scripts = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  const parsed = scripts.map(match => JSON.parse(match[1]));
  const faq = parsed.find(item => item['@type'] === 'FAQPage');
  assert.ok(faq, 'FAQPage JSON-LD must exist');
  const visible = [...html.matchAll(/<h3>([\s\S]*?)<\/h3>/g)].map(match => match[1].replace(/<[^>]+>/g, '').trim());
  assert.deepEqual(faq.mainEntity.map(item => item.name), visible);
});
