const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('Global home-loan and investment hub has crawlable metadata and planning tools', () => {
  const html = read('calculator/global-home-loan-investment-calculators.html');
  assert.match(html, /<title>Global Home Loan, Interest Rate & Investment Planning/);
  assert.match(html, /name="robots" content="index,follow/);
  assert.match(html, /"@type":"CollectionPage"/);
  assert.match(html, /"@type":"FAQPage"/);
  for (const slug of ['international/global-mortgage-calculator.html','mortgage-rate-calculator.html','mortgage-refinance-calculator.html','loan-prepayment-vs-investment-calculator.html','investment-calculator.html']) assert.ok(html.includes(`/` + slug), `Missing global suite link: ${slug}`);
  assert.match(html, /does not publish live mortgage rates or approve loans/i);
  assert.match(html, /currency risk/i);
});

test('Global mortgage and property-finance pages link to the new global workflow', () => {
  assert.match(read('international/global-mortgage-calculator.html'), /global-home-loan-investment-calculators\.html/);
  assert.match(read('calculator/property-finance-calculators.html'), /global-home-loan-investment-calculators\.html/);
  const index = JSON.parse(read('assets/calculator-search-index.json'));
  assert.ok(index.some(x => x.url === '/calculator/global-home-loan-investment-calculators.html'));
});
