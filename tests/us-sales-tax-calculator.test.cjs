const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { calculate } = require('../assets/us-sales-tax-calculator.js');
const root = path.join(__dirname, '..');

test('US sales tax calculator computes tax and total from a combined entered rate', () => {
  const result = calculate({ amount: 100, rate: 8.25 });
  assert.equal(result.subtotal, 100);
  assert.equal(result.tax, 8.25);
  assert.equal(result.total, 108.25);
});

test('US sales tax calculator accepts zero rate and decimal purchase amounts', () => {
  const result = calculate({ amount: 19.99, rate: 0 });
  assert.equal(result.tax, 0);
  assert.equal(result.total, 19.99);
});

test('US sales tax calculator rejects negative and non-finite inputs', () => {
  assert.throws(() => calculate({ amount: -1, rate: 5 }), /purchase amount/);
  assert.throws(() => calculate({ amount: 10, rate: -1 }), /combined sales-tax rate/);
  assert.throws(() => calculate({ amount: 10, rate: 101 }), /combined sales-tax rate/);
  assert.throws(() => calculate({ amount: 'abc', rate: 5 }), /purchase amount/);
});

test('US sales tax page states jurisdiction limits and has canonical metadata', () => {
  const html = fs.readFileSync(path.join(root, 'international/us-sales-tax-calculator.html'), 'utf8');
  assert.match(html, /rel="canonical"/);
  assert.match(html, /state, county, city and special-district/);
  assert.match(html, /does not automatically detect a location/);
  assert.match(html, /us-sales-tax-calculator\.js/);
});


const { calculate: calculateGenericSalesTax } = require('../assets/sales-tax-calculator.js');
const genericSalesTaxHtml = fs.readFileSync(path.join(root, 'calculators/sales-tax-calculator.html'), 'utf8');

test('generic sales-tax calculator keeps precision and displays the 8.25% example consistently', () => {
  const result = calculateGenericSalesTax({ amount: 250, rate: 8.25 });
  assert.equal(result.subtotal, 250);
  assert.equal(result.tax, 20.625);
  assert.equal(result.total, 270.625);
  const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  assert.equal(usd.format(result.tax), '$20.63');
  assert.equal(usd.format(result.total), '$270.63');
});

test('generic sales-tax calculator can back out the pre-tax price from a tax-inclusive total', () => {
  const result = calculateGenericSalesTax({ amount: 270.63, rate: 8.25, mode: 'extract' });
  assert.equal(new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(result.subtotal), '$250.00');
  assert.equal(new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(result.tax), '$20.63');
  assert.equal(result.total, 270.63);
});

test('generic sales-tax calculator validates empty, negative, non-finite and unsupported values', () => {
  assert.throws(() => calculateGenericSalesTax({ amount: '', rate: 8.25 }), /valid amount/);
  assert.throws(() => calculateGenericSalesTax({ amount: -1, rate: 8.25 }), /valid amount/);
  assert.throws(() => calculateGenericSalesTax({ amount: 10, rate: -1 }), /sales-tax rate/);
  assert.throws(() => calculateGenericSalesTax({ amount: 10, rate: 101 }), /sales-tax rate/);
  assert.throws(() => calculateGenericSalesTax({ amount: 10, rate: 5, mode: 'other' }), /calculation method/);
});

test('generic sales-tax page has an accessible working form, accurate examples and a valid Twitter image', () => {
  assert.match(genericSalesTaxHtml, /id="sales-tax-form"/);
  assert.match(genericSalesTaxHtml, /id="sales-tax-error"[^>]*role="alert"/);
  assert.match(genericSalesTaxHtml, /id="sales-tax-result"[^>]*aria-live="polite"/);
  assert.match(genericSalesTaxHtml, /src="\/assets\/sales-tax-calculator\.js"/);
  assert.match(genericSalesTaxHtml, /name="twitter:image" content="https:\/\/friendlycalculator\.in\/og-friendly-calculator\.png"/);
  assert.doesNotMatch(genericSalesTaxHtml, /20\.62, so the total is 270\.62/);
  assert.match(genericSalesTaxHtml, /tax is 20\.63 and the total is 270\.63/);
});
