'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');

function calculate(file, bigha, factor) {
  const html = fs.readFileSync(path.join(root, file), 'utf8');
  const start = html.indexOf('<script>');
  const end = html.indexOf('</script>', start);
  assert.ok(start >= 0 && end > start, file + ' must contain an inline conversion runtime');
  const script = html.slice(start + '<script>'.length, end);
  assert.ok(script.includes("getElementById('bighaForm')"), file + ' must contain the Bigha conversion handler');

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
    for (const expected of ['27,225 sq ft', '3,025 sq yd', '2,529.2853 m²', '0.625 acres', '0.2529 ha']) {
      assert.ok(result.includes(expected), locale + ' result must include ' + expected);
    }
    const custom = calculate(file, 1, 10000);
    for (const expected of ['10,000 sq ft', '1,111.1111 sq yd', '929.0304 m²']) {
      assert.ok(custom.includes(expected), locale + ' custom-factor result must include ' + expected);
    }
  });
}
