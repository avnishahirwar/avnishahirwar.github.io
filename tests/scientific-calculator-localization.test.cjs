const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'assets/scientific-calculator.js'), 'utf8');

function createHarness(lang) {
  const handlers = {};
  const input = {
    value: 'sin(30)+sqrt(16)',
    addEventListener(type, handler) { handlers.input = handler; },
    focus() {},
  };
  const steps = {
    items: [],
    replaceChildren() { this.items = []; },
    appendChild(item) { this.items.push(item); },
  };
  const ctx = {
    clearRect() {}, fillRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {},
  };
  const nodes = {
    expression: input,
    result: { textContent: '' },
    status: { textContent: '' },
    angleMode: { value: 'deg' },
    keys: { addEventListener(type, handler) { handlers.keys = handler; } },
    workedSteps: steps,
    functionGraph: { clientWidth: 320, width: 800, height: 260, getContext() { return ctx; } },
    graphStatus: { textContent: '' },
    calculate: { addEventListener(type, handler) { handlers.calculate = handler; } },
    clear: { addEventListener(type, handler) { handlers.clear = handler; } },
  };
  let ready;
  const document = {
    documentElement: { lang },
    addEventListener(type, handler) { if (type === 'DOMContentLoaded') ready = handler; },
    getElementById(id) { return nodes[id] || null; },
    createElement() { return { textContent: '' }; },
  };
  const window = {};
  vm.runInNewContext(source, {
    window, document, Intl, Number, Math, Error,
    location: { pathname: lang === 'hi' ? '/hi/calculators/scientific-calculator.html' : '/calculators/scientific-calculator.html' },
    devicePixelRatio: 1,
  });
  ready();
  return { handlers, nodes };
}

test('Hindi scientific calculator localizes status, worked steps, graph and parser errors', () => {
  const { handlers, nodes } = createHarness('hi');
  assert.match(nodes.status.textContent, /डिग्री मोड/);
  assert.ok(nodes.workedSteps.items.some(item => item.textContent.startsWith('जोड़')));
  assert.match(nodes.graphStatus.textContent, /ग्राफ़/);

  nodes.expression.value = '@';
  handlers.calculate();
  assert.equal(nodes.status.textContent, 'असमर्थित चिह्न: @');

  for (const [display, expected] of [['×', '*'], ['÷', '/'], ['−', '-']]) {
    nodes.expression.value = '2';
    handlers.keys({ target: { closest: () => ({ dataset: { key: display } }) } });
    assert.equal(nodes.expression.value, '2' + expected, `${display} must insert parser-supported syntax`);
  }

  handlers.clear();
  assert.equal(nodes.status.textContent, 'गणितीय व्यंजक दर्ज करें।');
  assert.match(nodes.graphStatus.textContent, /ग्राफ़ बनाने के लिए/);
});

test('non-Hindi scientific calculator keeps the existing English interface', () => {
  const { handlers, nodes } = createHarness('en');
  assert.equal(nodes.status.textContent, 'Evaluated in degree mode.');
  assert.ok(nodes.workedSteps.items.some(item => item.textContent.startsWith('Add')));

  nodes.expression.value = '@';
  handlers.calculate();
  assert.equal(nodes.status.textContent, 'Unsupported character: @');
});
