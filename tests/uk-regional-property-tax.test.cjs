'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { calculateScottishLBTT, calculateWelshLTT } = require('../assets/uk-regional-property-tax');

const root = path.resolve(__dirname, '..');
const scotlandPage = fs.readFileSync(path.join(root, 'international/scotland-lbtt-calculator.html'), 'utf8');
const walesPage = fs.readFileSync(path.join(root, 'international/wales-ltt-calculator.html'), 'utf8');
const ukHub = fs.readFileSync(path.join(root, 'uk/index.html'), 'utf8');

test('Scottish LBTT standard £400,000 worked example equals £13,350', () => {
  assert.equal(calculateScottishLBTT(400000).lbtt, 13350);
  assert.equal(calculateScottishLBTT(400000).total, 13350);
});

test('Scottish LBTT first-time buyer nil-rate band saves £600 at £400,000', () => {
  const estimate = calculateScottishLBTT(400000, { firstTimeBuyer: true });
  assert.equal(estimate.lbtt, 12750);
  assert.equal(estimate.assumptions.firstTimeBuyerNilRateBand, 175000);
});

test('Scottish ADS is 8% of the full purchase price when price is at least £40,000', () => {
  const estimate = calculateScottishLBTT(400000, { additionalDwelling: true });
  assert.equal(estimate.lbtt, 13350);
  assert.equal(estimate.ads, 32000);
  assert.equal(estimate.total, 45350);
  assert.equal(calculateScottishLBTT(39999, { additionalDwelling: true }).ads, 0);
});

test('Scottish first-time buyer relief and ADS options cannot be combined in this simplified model', () => {
  assert.throws(
    () => calculateScottishLBTT(400000, { firstTimeBuyer: true, additionalDwelling: true }),
    /cannot be combined/
  );
});

test('Welsh LTT £400,000 main-rate example equals £10,500', () => {
  assert.equal(calculateWelshLTT(400000).ltt, 10500);
  assert.equal(calculateWelshLTT(400000).total, 10500);
});

test('Welsh LTT £400,000 higher-rate example equals £29,950', () => {
  const estimate = calculateWelshLTT(400000, { additionalDwelling: true });
  assert.equal(estimate.ltt, 29950);
  assert.equal(estimate.total, 29950);
});

test('Welsh higher residential rates are not applied below the £40,000 threshold', () => {
  const estimate = calculateWelshLTT(39999, { additionalDwelling: true });
  assert.equal(estimate.higherRatesRequested, true);
  assert.equal(estimate.higherRates, false);
  assert.equal(estimate.ltt, 0);
});

test('Both regional pages expose official links, canonical URLs and country navigation', () => {
  assert.ok(scotlandPage.includes('<link rel="canonical" href="https://friendlycalculator.in/international/scotland-lbtt-calculator.html">'));
  assert.ok(scotlandPage.includes('href="https://www.gov.scot/publications/scottish-budget-2026-2027/pages/4/"'));
  assert.ok(scotlandPage.includes('href="https://revenue.scot/taxes/land-buildings-transaction-tax/additional-dwelling-supplement-ads"'));
  assert.ok(scotlandPage.includes('href="/uk/"'));
  assert.ok(walesPage.includes('<link rel="canonical" href="https://friendlycalculator.in/international/wales-ltt-calculator.html">'));
  assert.ok(walesPage.includes('href="https://www.gov.wales/land-transaction-tax-rates-and-bands"'));
  assert.ok(walesPage.includes('href="https://www.gov.wales/written-statement-draft-budget-2026-27-welsh-taxes"'));
  assert.ok(walesPage.includes('href="/uk/"'));
  assert.ok(walesPage.includes('hreflang="en-GB"'));
  assert.ok(scotlandPage.includes('hreflang="en-GB"'));
  assert.ok(scotlandPage.includes('transitional 6% cases'));
});

test('Visible worked examples match the calculation engine', () => {
  assert.ok(scotlandPage.includes('estimated LBTT £13,350'));
  assert.ok(scotlandPage.includes('estimated LBTT £12,750'));
  assert.ok(scotlandPage.includes('£13,350 LBTT + £32,000 ADS = £45,350'));
  assert.ok(walesPage.includes('estimated LTT £10,500'));
  assert.ok(walesPage.includes('£29,950 estimated LTT'));
});

test('UK hub lists both devolved property-tax calculators separately from SDLT', () => {
  assert.ok(ukHub.includes('href="/international/scotland-lbtt-calculator.html"'));
  assert.ok(ukHub.includes('href="/international/wales-ltt-calculator.html"'));
  assert.ok(ukHub.includes('Scotland LBTT'));
  assert.ok(ukHub.includes('Wales Land Transaction Tax'));
});
