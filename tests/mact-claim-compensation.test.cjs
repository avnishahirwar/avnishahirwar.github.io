const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const test = require('node:test');

const html = fs.readFileSync(
  new URL('../calculators/mact-claim-compensation-calculator.html', `file://${__filename}`),
  'utf8'
);
const calculatorScript = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)]
  .map(match => match[1])
  .find(script => script.includes("'use strict'"));
assert.ok(calculatorScript, 'calculator inline script is present');

function loadCalculator() {
  const values = {
    0: '35',
    1: '30000',
    2: 'salaried',
    3: '3',
    4: 'yes',
    6: '0',
  };
  const selectedHeads = ['estate', 'consortium', 'funeral'];
  const elements = new Map();
  const id = suffix => `mact-claim-compensation-calculator-${suffix}`;

  for (let index = 0; index <= 6; index += 1) {
    const element = {
      value: values[index] ?? '',
      tagName: index === 2 || index === 4 || index === 5 ? 'SELECT' : 'INPUT',
      multiple: index === 5,
      selectedOptions: [],
      listeners: {},
      addEventListener(event, callback) { this.listeners[event] = callback; },
    };
    if (index === 5) {
      Object.defineProperty(element, 'selectedOptions', {
        get: () => selectedHeads.map(value => ({ value })),
      });
    }
    elements.set(id(`i${index}`), element);
  }

  const result = { textContent: '' };
  const error = { textContent: '' };
  const button = { addEventListener(event, callback) { this.callback = callback; } };
  elements.set(id('r'), result);
  elements.set(id('e'), error);
  elements.set(id('go'), button);

  vm.runInNewContext(calculatorScript, {
    document: { getElementById: key => elements.get(key) },
    location: { pathname: '/calculators/mact-claim-compensation-calculator.html' },
    gtag() {},
  }, { timeout: 1000 });

  return { elements, result, error, button, selectedHeads };
}

test('default worked example produces a compensation result and adds selected heads', () => {
  const { result, error } = loadCalculator();
  assert.equal(error.textContent, '');
  assert.match(result.textContent, /Annual income: ₹3,60,000/);
  assert.match(result.textContent, /Loss of dependency: ₹57,60,000/);
  assert.match(result.textContent, /Estimated total .* ₹58,30,000/);
});

test('parental consortium requires a recipient count and includes its amount', () => {
  const { elements, result, error, button, selectedHeads } = loadCalculator();
  selectedHeads.push('parental');
  button.callback();
  assert.match(error.textContent, /at least 1 eligible parent/);

  elements.get('mact-claim-compensation-calculator-i6').value = '2';
  button.callback();
  assert.equal(error.textContent, '');
  assert.match(result.textContent, /Parental\/filial consortium: ₹40,000 × 2 = ₹80,000/);
  assert.match(result.textContent, /Estimated total .* ₹59,10,000/);
});

test('removing all conventional heads leaves dependency amount as the total', () => {
  const { result, error, button, selectedHeads } = loadCalculator();
  selectedHeads.splice(0, selectedHeads.length);
  button.callback();
  assert.equal(error.textContent, '');
  assert.match(result.textContent, /Estimated total .* ₹57,60,000/);
});
