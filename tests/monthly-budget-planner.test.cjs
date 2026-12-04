const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'assets/monthly-budget-planner.js'), 'utf8');
const ids = ['monthly-income', 'other-income', 'housing', 'utilities', 'groceries', 'transport', 'health', 'debt', 'education', 'insurance', 'essentials', 'flexible', 'savings', 'other'];

function harness(lang = 'en') {
  const handlers = new Map();
  const fields = ids.map(id => ({
    id, value: '', addEventListener(type, handler) { handlers.set(`${id}:${type}`, handler); },
  }));
  const output = { children: [], replaceChildren(...children) { this.children = children; } };
  const status = { textContent: '' };
  const currency = { value: 'INR', addEventListener(type, handler) { handlers.set(`currency:${type}`, handler); } };
  const calculate = { addEventListener(type, handler) { handlers.set(`calculate:${type}`, handler); } };
  const document = {
    documentElement: { lang },
    querySelectorAll() { return fields; },
    getElementById(id) { return ({ 'budget-results': output, 'budget-status': status, 'budget-currency': currency, 'calculate-budget': calculate })[id] || null; },
    createElement() { return { className: '', textContent: '', append(...nodes) { this.nodes = nodes; } }; },
  };
  vm.runInNewContext(source, { document, Intl, Number, Set });
  const rowTexts = () => output.children.map(row => row.nodes.map(node => node.textContent));
  return { fields, handlers, output, status, currency, rowTexts };
}

test('monthly budget totals income, outgoings and remaining with blanks treated as zero', () => {
  const h = harness();
  h.fields.find(field => field.id === 'monthly-income').value = '2000';
  h.fields.find(field => field.id === 'other-income').value = '500';
  h.fields.find(field => field.id === 'housing').value = '1000';
  h.fields.find(field => field.id === 'groceries').value = '400';
  h.fields.find(field => field.id === 'savings').value = '300';
  h.handlers.get('calculate:click')();
  assert.equal(h.output.children.length, 3);
  assert.equal(h.rowTexts()[0][0], 'Total monthly income');
  assert.match(h.rowTexts()[0][1], /2,500/);
  assert.match(h.rowTexts()[1][1], /1,700/);
  assert.match(h.rowTexts()[2][1], /800/);
  assert.match(h.status.textContent, /not sent or saved/);
});

test('negative, nonnumeric and overflowing totals are rejected without a result', () => {
  const h = harness();
  h.fields[2].value = '-1';
  h.handlers.get('calculate:click')();
  assert.equal(h.output.children.length, 0);
  assert.match(h.status.textContent, /valid number/);
  h.fields[2].value = '1e308';
  h.fields[3].value = '1e308';
  h.handlers.get('calculate:click')();
  assert.equal(h.output.children.length, 0);
  assert.match(h.status.textContent, /valid number/);
  h.fields[2].value = 'not a number';
  h.handlers.get('calculate:click')();
  assert.equal(h.output.children.length, 0);
});

test('Hindi calculator uses Hindi status and currency formatting', () => {
  const h = harness('hi');
  h.fields[0].value = '1234';
  h.handlers.get('calculate:click')();
  assert.match(h.status.textContent, /केवल आपके ब्राउज़र में/);
  assert.match(h.rowTexts()[0][1], /1,234/);
  assert.match(h.rowTexts()[0][0], /कुल मासिक आय/);
});

test('English and Hindi routes are localized, self-canonical, reciprocal and indexable', () => {
  const pairs = [
    ['calculator/money-management.html', 'hi/calculator/money-management.html'],
    ['calculators/monthly-budget-planner.html', 'hi/calculators/monthly-budget-planner.html'],
  ];
  for (const [enPath, hiPath] of pairs) {
    for (const [file, language, translation, canonical, alternate] of [
      [enPath, 'en', false, enPath, hiPath], [hiPath, 'hi', true, hiPath, enPath],
    ]) {
      const html = fs.readFileSync(path.join(root, file), 'utf8');
      assert.match(html, new RegExp(`<html lang="${language}"`));
      assert.match(html, new RegExp(`rel="canonical" href="https://friendlycalculator\\.in/${canonical}"`));
      assert.match(html, new RegExp(`hreflang="${language === 'en' ? 'hi' : 'en'}" href="https://friendlycalculator\\.in/${alternate}"`));
      assert.match(html, /name="robots" content="index,follow/);
      assert.match(html, translation ? /[\u0900-\u097f]{3}/ : /financial education|monthly amounts|monthly budget worksheet/i);
      assert.match(html, /Friendly Calculator/);
    }
  }
});

test('budget worksheet has no submission, persistence or network APIs', () => {
  for (const file of ['calculators/monthly-budget-planner.html', 'hi/calculators/monthly-budget-planner.html']) {
    const html = fs.readFileSync(path.join(root, file), 'utf8');
    assert.doesNotMatch(html, /<form\b|\baction\s*=|\bmethod\s*=/i);
    assert.doesNotMatch(html, /localStorage|sessionStorage|indexedDB|fetch\s*\(|XMLHttpRequest|sendBeacon/i);
    assert.match(html, /type="button" id="calculate-budget"/);
    assert.match(html, /aria-live="polite"/);
    assert.match(html, /not sent|नहीं भेजी जातीं/);
  }
  assert.doesNotMatch(source, /localStorage|sessionStorage|indexedDB|fetch\s*\(|XMLHttpRequest|sendBeacon/i);
});
