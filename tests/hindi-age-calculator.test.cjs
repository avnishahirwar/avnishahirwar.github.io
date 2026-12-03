const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const page = fs.readFileSync(path.join(root, 'hi/calculators/age-calculator.html'), 'utf8');
const english = fs.readFileSync(path.join(root, 'calculators/age-calculator.html'), 'utf8');
const sitemap = fs.readFileSync(path.join(root, 'sitemap-hi.xml'), 'utf8');

function runCalculator(dob, asof) {
  const ids = ['dob', 'asof', 'calculate', 'today', 'error', 'years', 'months', 'days', 'summary'];
  const elements = Object.fromEntries(ids.map(id => [id, {
    value: '',
    textContent: '',
    handlers: {},
    addEventListener(type, handler) { this.handlers[type] = handler; }
  }]));
  const document = { getElementById(id) { return elements[id]; } };
  const scripts = [...page.matchAll(/<script>([\s\S]*?)<\/script>/gi)];
  const source = scripts.map(match => match[1]).find(value => value.includes('const addMonths='));
  assert.ok(source, 'Hindi age calculator script must be present');
  vm.runInNewContext(source, { document, Date });
  elements.dob.value = dob;
  elements.asof.value = asof;
  elements.calculate.handlers.click();
  return elements;
}

test('Hindi Age Calculator is indexable, localized and has reciprocal English hreflang', () => {
  assert.match(page, /<html lang="hi">/);
  assert.match(page, /name="robots" content="index,follow/);
  assert.doesNotMatch(page, /name="robots"[^>]*noindex/i);
  assert.match(page, /<title>आयु कैलकुलेटर ऑनलाइन/);
  assert.match(page, /name="description"/);
  assert.match(page, /\"@type\":\"FAQPage\"/);
  assert.match(page, /आयु की गणना को समझें/);
  assert.match(page, /जन्मतिथि व्यक्तिगत जानकारी है/);
  assert.match(page, /rel="canonical"/);
  assert.match(page, /hreflang="en"/);
  assert.match(page, /hreflang="hi"/);
  assert.match(page, /hreflang="x-default"/);
  assert.match(english, /hreflang="hi" href="https:\/\/friendlycalculator\.in\/hi\/calculators\/age-calculator\.html"/);
  assert.match(sitemap, /<loc>https:\/\/friendlycalculator\.in\/hi\/calculators\/age-calculator\.html<\/loc>/);
  assert.match(page, /जन्मतिथि/);
  assert.match(page, /लीप वर्ष/);
  assert.match(page, /सरकारी आवेदन/);
});

test('calendar age example returns 25 years, 11 months and 26 days', () => {
  const result = runCalculator('2000-06-15', '2026-06-10');
  assert.equal(String(result.years.textContent), '25');
  assert.equal(String(result.months.textContent), '11');
  assert.equal(String(result.days.textContent), '26');
  assert.equal(result.error.textContent, '');
});

test('leap-day birthdays use the calendar month boundary consistently', () => {
  const onFeb28 = runCalculator('2000-02-29', '2025-02-28');
  assert.equal(String(onFeb28.years.textContent), '25');
  assert.equal(String(onFeb28.months.textContent), '0');
  assert.equal(String(onFeb28.days.textContent), '0');
  const onMar1 = runCalculator('2000-02-29', '2025-03-01');
  assert.equal(String(onMar1.years.textContent), '25');
  assert.equal(String(onMar1.months.textContent), '0');
  assert.equal(String(onMar1.days.textContent), '1');
});

test('same-day age is zero and invalid or reversed dates show a localized error', () => {
  const same = runCalculator('2026-12-03', '2026-12-03');
  assert.equal(String(same.years.textContent), '0');
  assert.equal(String(same.months.textContent), '0');
  assert.equal(String(same.days.textContent), '0');
  const invalid = runCalculator('2026-02-30', '2026-03-01');
  assert.match(invalid.error.textContent, /वैध तारीखें/);
  const reversed = runCalculator('2026-12-04', '2026-12-03');
  assert.match(reversed.error.textContent, /पहले नहीं हो सकती/);
});
