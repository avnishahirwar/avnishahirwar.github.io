const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');

function faqData(html, label) {
  const scripts = [...html.matchAll(/<script type="application\\/ld\\+json">([\\s\\S]*?)<\\/script>/g)];
  const parsed = scripts.map(match => JSON.parse(match[1]));
  const faq = parsed.find(item => item['@type'] === 'FAQPage');
  assert.ok(faq, label + ' must publish FAQPage data for its visible FAQ section');
  return faq.mainEntity.map(item => item.name);
}

function visibleFaqs(html) {
  return [...html.matchAll(/<summary[^>]*>([\\s\\S]*?)<\\/summary>/gi)]
    .map(match => match[1].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim());
}

test('Salary Calculator gives schedule-specific gross-pay examples and accurate scope', () => {
  const html = read('calculators/salary-calculator.html');
  assert.ok(html.includes('rel="canonical" href="https://friendlycalculator.in/calculators/salary-calculator.html"'));
  assert.ok(html.includes('Last reviewed: 29 November 2026'));
  assert.ok(html.includes('href="/#calc-salary-monthly"'));
  for (const value of ['₹1,363.64','₹170.45','₹1,153.85','₹144.23','₹30,000 × 12 = ₹3,60,000']) assert.ok(html.includes(value), 'Missing salary example value: ' + value);
  assert.ok(html.includes('does not subtract income tax'));
  assert.ok(html.includes('does not reconcile those components or calculate overtime'));
  assert.ok(!html.includes('Explore all 3,994 calculators'));
  assert.deepEqual(faqData(html, 'Salary Calculator'), visibleFaqs(html));
  assert.equal(visibleFaqs(html).length, 5);
});

test('Graphing Calculator includes a reproducible quadratic table and explains its limits', () => {
  const html = read('calculators/graphing-calculator.html');
  assert.ok(html.includes('rel="canonical" href="https://friendlycalculator.in/calculators/graphing-calculator.html"'));
  assert.ok(html.includes('id="graph-form"'));
  assert.ok(html.includes('id="graph-canvas"'));
  assert.ok(html.includes('assets/graphing-calculator.js'));
  assert.ok(html.includes('Worked example: read the graph of y = x² − 4'));
  for (const value of ['(−2)² − 4','(−1)² − 4','0² − 4','1² − 4','2² − 4','(−2, 0)','(2, 0)','(0, −4)','y ≥ −4']) assert.ok(html.includes(value), 'Missing graph example detail: ' + value);
  assert.ok(html.includes('openstax.org/books/algebra-and-trigonometry-2e/pages/5-1-quadratic-functions'));
  assert.ok(html.includes('does not prove exact roots'));
  assert.deepEqual(faqData(html, 'Graphing Calculator'), visibleFaqs(html));
  assert.equal(visibleFaqs(html).length, 8);
});
