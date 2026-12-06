const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('Property finance suite is a crawlable, internally linked collection page', () => {
  const html = read('calculator/property-finance-calculators.html');
  assert.match(html, /<title>Property Finance Calculators: Tax, Mortgage & Amortization/);
  assert.match(html, /property-finance-calculators\.html/);
  assert.match(html, /"@type":"CollectionPage"/);
  assert.match(html, /"@type":"FAQPage"/);
  for (const slug of ['home-loan-amortization-schedule-calculator','property-tax-calculator','property-investment-calculator','rent-vs-buy-home-calculator']) assert.ok(html.includes(`/calculators/${slug}.html`), `Missing suite link: ${slug}`);
  assert.match(html, /rates, exemptions, stamp duty and insurance vary by location and date/i);
});

test('Home-loan amortization schedule is indexable and explains the payment formula', () => {
  const html = read('calculators/home-loan-amortization-schedule-calculator.html');
  assert.match(html, /name="robots" content="index,follow/);
  assert.match(html, /"@type":"FAQPage"/);
  assert.match(html, /EMI = P/);
  assert.match(html, /Monthly home loan amortization schedule/);
  assert.match(html, /Property Finance suite/);
  assert.doesNotMatch(html, /data-quality-pass="thin"/);
});

test('Real-estate hub points to the property finance workspace', () => {
  assert.match(read('calculator/real-estate-calculators.html'), /property-finance-calculators\.html/);
  const index = JSON.parse(read('assets/calculator-search-index.json'));
  assert.ok(index.some(x => x.url === '/calculator/property-finance-calculators.html'));
});
