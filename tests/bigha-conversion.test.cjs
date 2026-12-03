'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');

function calculate(file, bigha, factor) {
  const html = fs.readFileSync(path.join(root, file), 'utf8');
  const script = [...html.matchAll(/<script>([\\s\\S]*?)<\\/script>/gi)]
    .map(match => match[1])
    .find(source => source.includes("getElementById('bighaForm')"));
  assert.ok(script, file + ' must contain the Bigha conversion runtime');

  const elements = new Map();
  const form = {
    handler: null,
    addEventListener(type, handler) { if (type === 'submit') this.handler = handler; },
    dispatchEvent() { this.handler({ preventDefault() {} }); }
  };
  elements.set('bighaForm', form);
  elements.set('bigha', { value: String(bigha) });
  elements.set('factor', { value: String(factor) });
  elements.set('bighaResult', { innerHTML: '', textContent: '', style: {} });
  const document = { getElementById: id => elements.get(id) };
  class MockEvent { constructor(type) { this.type = type; } }
  vm.runInNewContext(script, { document, Event: MockEvent }, { timeout: 1000 });
  return elements.get('bighaResult').innerHTML;
}

for (const [locale, file] of [
  ['English', 'calculators/bigha-to-sq-ft-calculator.html'],
  ['Hindi', 'hi/calculators/bigha-to-sq-ft-calculator.html']
]) {
  test(locale + ' Bigha calculator converts to five units with an editable local factor', () => {
    const result = calculate(file, 1, 27225);
    assert.match(result, /27,225 sq ft/);
    assert.match(result, /3,025 sq yd/);
    assert.match(result, /2,529\\.2853 m²/);
    assert.match(result, /0\\.625 acres/);
    assert.match(result, /0\\.2529 ha/);
    const custom = calculate(file, 1, 10000);
    assert.match(custom, /10,000 sq ft/);
    assert.match(custom, /1,111\\.1111 sq yd/);
    assert.match(custom, /929\\.0304 m²/);
  });
}
