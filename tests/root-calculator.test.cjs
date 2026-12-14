'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'calculators/root-calculator.html'), 'utf8');
const converter = fs.readFileSync(path.join(root, 'calculators/all-in-one-converter.html'), 'utf8');

function calculate(value, degree) {
  const listeners = {};
  const elements = {
    out: { textContent: '' },
    status: { textContent: '' },
    go: { addEventListener: (name, callback) => { listeners['go:' + name] = callback; } },
    v0: { type: 'number', value: String(value), addEventListener: (name, callback) => { listeners['v0:' + name] = callback; } },
    v1: { type: 'number', value: String(degree), addEventListener: (name, callback) => { listeners['v1:' + name] = callback; } }
  };
  const document = {
    getElementById: id => elements[id],
    querySelectorAll: selector => selector === 'input' ? [elements.v0, elements.v1] : []
  };
  const inline = [...html.matchAll(/<script>([\\s\\S]*?)<\\/script>/g)]
    .map(match => match[1]).find(source => source.includes('Math.sign(a)*Math.abs(a)**(1/b)'));
  assert.ok(inline, 'root calculator inline calculation script must exist');
  vm.runInNewContext(inline, { document, Intl, Math, Number, Array, Error });
  return { value: elements.out.textContent, status: elements.status.textContent };
}

test('Root Calculator labels identify the radicand and root index', () => {
  assert.match(html, /Radicand \\(value under the root, x\\)/);
  assert.match(html, /Root index \\(non-zero integer, n\\)/);
  assert.match(converter, /Amount or measurement to convert/);
});

test('Root Calculator computes square, cube and negative odd roots', () => {
  assert.equal(calculate(81, 2).value, '9');
  assert.equal(calculate(27, 3).value, '3');
  assert.equal(calculate(-8, 3).value, '-2');
});

test('Root Calculator supports negative integer indices as reciprocals', () => {
  assert.equal(calculate(27, -3).value, '0.33333333');
});

test('Root Calculator rejects zero, fractional indices and even roots of negative values', () => {
  for (const [value, degree] of [[27, 0], [27, 2.5], [-16, 2]]) {
    const result = calculate(value, degree);
    assert.equal(result.value, '—');
    assert.match(result.status, /nonzero degree and a valid real root/);
  }
});
