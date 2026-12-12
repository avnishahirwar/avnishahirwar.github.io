'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const html = fs.readFileSync(path.join(__dirname, '..', 'calculators', 'salary-breakup-calculator.html'), 'utf8');

const requiredFields = [
  'basic', 'hra', 'special', 'other', 'variable', 'employeePf', 'employerPf',
  'gratuity', 'insurance', 'professionalTax', 'tds', 'otherDeductions'
];

function makeHarness() {
  const values = {
    basic: '30000', hra: '12000', special: '8000', other: '2000', variable: '0',
    employeePf: '12', employerPf: '12', gratuity: '4.81', insurance: '500',
    professionalTax: '200', tds: '1000', otherDeductions: '0'
  };
  const elements = new Map();
  for (const [id, value] of Object.entries(values)) elements.set(id, { value, innerHTML: '', hidden: false });
  for (const id of ['salaryResults', 'summaryCards', 'breakupTable']) {
    if (!elements.has(id)) elements.set(id, { value: '', innerHTML: '', hidden: id === 'salaryResults' });
  }
  const listeners = {};
  elements.set('salaryForm', {
    addEventListener(type, callback) { listeners[type] = callback; }
  });
  const alerts = [];
  const document = { getElementById(id) { return elements.get(id) || null; } };
  const scriptMatch = html.match(/<script>\s*(\(function\(\)\s*\{[\s\S]*?\}\)\(\);)\s*<\/script>/);
  assert.ok(scriptMatch, 'calculator initialization script should exist');
  vm.runInNewContext(scriptMatch[1], {
    document,
    Intl,
    Number,
    setTimeout(callback) { callback(); },
    alert(message) { alerts.push(message); }
  }, { timeout: 1000 });
  return { elements, listeners, alerts };
}

function containsMoney(htmlFragment, amount) {
  assert.match(htmlFragment, new RegExp(amount.replace(/,/g, ',').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), 'expected formatted amount ' + amount);
}

assert.match(html, /<title>Salary Breakup Calculator India – In-Hand Salary &amp; CTC(?: \| Friendly Calculator)?<\/title>/);
assert.match(html, /rel="canonical" href="https:\/\/friendlycalculator\.in\/calculators\/salary-breakup-calculator\.html"/);
const structuredData = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
const faqSchema = structuredData['@graph'].find(item => item['@type'] === 'FAQPage');
assert.equal(faqSchema.mainEntity.length, 7, 'FAQ schema should include all seven visible FAQs');
assert.match(html, /Gross salary vs net salary vs CTC/);
assert.ok(html.includes('href="/calculators/salary-calculator.html"'), 'salary breakup page should link to the salary conversion calculator');
const salaryConversionPage = fs.readFileSync(path.join(__dirname, '..', 'calculators', 'salary-calculator.html'), 'utf8');
assert.ok(salaryConversionPage.includes('href="/calculators/salary-breakup-calculator.html"'), 'salary conversion page should link to the salary breakup calculator');
assert.match(html, /<div id="salaryResults" aria-live="polite">/, 'default results should be present in the initial HTML to avoid a post-load layout shift');
for (const sample of ['₹52,000.00', '₹4,800.00', '₹47,200.00', '₹57,543.00', '₹6,90,516.00']) {
  assert.ok(html.includes(sample), 'initial HTML should include the default calculated sample ' + sample);
}
assert.match(html, /How to use this salary breakup calculator/);
for (const id of requiredFields) {
  assert.match(html, new RegExp('id="' + id + '"'), 'required input ' + id + ' should exist');
}
assert.equal((html.match(/id="salaryForm"/g) || []).length, 1, 'calculator form should be unique');

const app = makeHarness();
const summary = app.elements.get('summaryCards').innerHTML;
assert.equal(app.elements.get('salaryResults').hidden, false, 'initial calculation should reveal results');
containsMoney(summary, '₹52,000.00');
containsMoney(summary, '₹4,800.00');
containsMoney(summary, '₹47,200.00');
containsMoney(summary, '₹57,543.00');
containsMoney(summary, '₹6,90,516.00');
assert.match(app.elements.get('breakupTable').innerHTML, /Employer PF \(CTC component\)/);
assert.match(app.elements.get('breakupTable').innerHTML, /Gratuity provision \(CTC component\)/);

app.elements.get('basic').value = '40000';
app.listeners.submit({ preventDefault() {} });
const recalculated = app.elements.get('summaryCards').innerHTML;
containsMoney(recalculated, '₹62,000.00');
containsMoney(recalculated, '₹6,000.00');
containsMoney(recalculated, '₹56,000.00');
containsMoney(recalculated, '₹69,224.00');
containsMoney(recalculated, '₹8,30,688.00');

app.elements.get('basic').value = '-1';
app.listeners.submit({ preventDefault() {} });
assert.equal(app.elements.get('salaryResults').hidden, true, 'invalid input should hide stale results');
assert.equal(app.alerts.length, 1, 'invalid input should show a validation message');
assert.match(app.alerts[0], /non-negative amounts/i);

console.log('Salary Breakup Calculator: required fields, initial formula, recalculation and validation passed.');
