'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const page = fs.readFileSync(path.join(root, 'calculators/uk-stamp-duty-calculator.html'), 'utf8');
const engineSource = fs.readFileSync(path.join(root, 'assets/country-calculators.js'), 'utf8');
const sandbox = { module: { exports: {} } };
vm.runInNewContext(engineSource, sandbox, { filename: 'assets/country-calculators.js' });
const calculateSDLT = sandbox.module.exports.calculateSDLT;

function getFaqSchema() {
  const scripts = page
    .split('<script type="application/ld+json">')
    .slice(1)
    .map((chunk) => chunk.split('</script>')[0]);
  const schemas = scripts.map((script) => JSON.parse(script));
  return schemas.find((schema) => schema['@type'] === 'FAQPage');
}

test('£450,000 standard and first-time buyer examples match the calculator engine', () => {
  assert.equal(calculateSDLT(450000).tax, 12500);
  assert.equal(calculateSDLT(450000, { firstTimeBuyer: true }).tax, 7500);
});

test('additional-property and non-resident surcharges stack by band', () => {
  assert.equal(calculateSDLT(450000, { additionalProperty: true }).tax, 35000);
  assert.equal(calculateSDLT(450000, { nonResident: true }).tax, 21500);
  assert.equal(calculateSDLT(450000, { additionalProperty: true, nonResident: true }).tax, 44000);
});

test('first-time buyer relief is not applied above £500,000', () => {
  const result = calculateSDLT(600000, { firstTimeBuyer: true });
  assert.equal(result.firstTimeReliefApplied, false);
  assert.equal(result.tax, 20000);
});

test('worked example, date and official sources are visible on the page', () => {
  assert.ok(page.includes('Worked example: £450,000 purchase'));
  assert.ok(page.includes('Estimated standard SDLT: £12,500'));
  assert.ok(page.includes('£7,500'));
  assert.ok(page.includes('Rates checked 1 December 2026'));
  assert.ok(page.includes('href="https://www.gov.uk/stamp-duty-land-tax/residential-property-rates"'));
  assert.ok(page.includes('href="https://www.gov.uk/guidance/stamp-duty-land-tax-relief-for-land-or-property-transactions"'));
  assert.ok(page.includes('href="https://www.gov.uk/guidance/rates-of-stamp-duty-land-tax-for-non-uk-residents"'));
  assert.ok(page.includes('href="https://www.gov.uk/government/publications/budget-2026-overview-of-tax-legislation-and-rates-ootlar/annex-a-rates-and-allowances"'));
});

test('visible FAQs and FAQPage structured data stay aligned', () => {
  const faq = getFaqSchema();
  assert.ok(faq);
  assert.equal(faq.mainEntity.length, 5);
  for (const item of faq.mainEntity) {
    assert.ok(page.includes(item.name));
    assert.ok(page.includes(item.acceptedAnswer.text));
  }
});


test('common purchase-price examples match the calculator engine and visible table', () => {
  const examples = [
    [250000, 2500, 0],
    [300000, 5000, 0],
    [400000, 10000, 5000],
    [450000, 12500, 7500],
    [500000, 15000, 10000]
  ];
  assert.ok(page.includes('Common purchase-price examples'));
  for (const [price, standard, firstTimeBuyer] of examples) {
    assert.equal(calculateSDLT(price).tax, standard, 'standard SDLT for £' + price);
    assert.equal(calculateSDLT(price, { firstTimeBuyer: true }).tax, firstTimeBuyer, 'first-time buyer SDLT for £' + price);
    assert.ok(page.includes('£' + price.toLocaleString('en-GB')));
    assert.ok(page.includes('£' + standard.toLocaleString('en-GB')));
    assert.ok(page.includes('£' + firstTimeBuyer.toLocaleString('en-GB')));
  }
});

test('UK SDLT search snippet states jurisdiction, purpose and review date', () => {
  assert.match(page, /<title>UK Stamp Duty Calculator: SDLT Rates &amp; Examples<\/title>/);
  assert.match(page, /Estimate residential SDLT in England and Northern Ireland/);
  assert.match(page, /Compare standard, first-time buyer and surcharge rates/);
  assert.match(page, /Rates checked 1 December 2026/);
});

test('UK SDLT social titles and descriptions match the calculator search intent', () => {
  assert.match(page, /<meta property="og:title" content="UK Stamp Duty Calculator: SDLT Rates &amp; Examples">/);
  assert.match(page, /<meta name="twitter:title" content="UK Stamp Duty Calculator: SDLT Rates &amp; Examples">/);
  assert.match(page, /<meta property="og:description" content="Estimate residential SDLT in England and Northern Ireland with progressive rates, common surcharges and worked examples.">/);
  assert.match(page, /<meta name="twitter:description" content="Estimate residential SDLT in England and Northern Ireland. Compare standard, first-time buyer and surcharge rates with worked examples.">/);
});

test('canonical and indexability signals are preserved', () => {
  assert.ok(page.includes('<link rel="canonical" href="https://friendlycalculator.in/calculators/uk-stamp-duty-calculator.html">'));
  assert.ok(page.includes('<meta name="robots" content="index,follow">'));
  assert.equal(page.split('<h1').length - 1, 1);
});
