'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');

test('banking research shows correct scope, official citations and key observations', () => {
  const page = read('research/india-banking-deposits-credit-asset-quality-2024-25.html');
  assert.match(page, /2020–21 to 2024–25/);
  assert.match(page, /PSB deposits/);
  assert.match(page, /PVB deposits/);
  assert.match(page, /gross NPA ratio/i);
  assert.match(page, /nominal amounts, not adjusted for inflation/i);
  assert.match(page, /financialservices\.gov\.in/);
  assert.match(page, /RBI/);
  assert.match(page, /name="robots" content="index,follow/);
  assert.match(page, /og:image:alt/);
  assert.match(page, /twitter:image:alt/);
});

test('insurance research separates penetration, density and public-sector premiums', () => {
  const page = read('research/india-insurance-penetration-density-premiums-2024-25.html');
  assert.match(page, /3\.7%/);
  assert.match(page, /US\$97/);
  assert.match(page, /₹6,38,970 cr/);
  assert.match(page, /not the total premium for the entire Indian insurance market/i);
  assert.match(page, //Department of Financial Services Data Snapshot marks FY 2024–25 penetration and density cells as “NA”//);
  assert.match(page, /rbi\.org\.in/);
  assert.match(page, /financialservices\.gov\.in/);
});

test('banking relative changes and asset-quality percentage-point changes are reproducible', () => {
  const psbDeposits = (14196270 - 9900766) / 9900766 * 100;
  const pvbDeposits = (8502193 - 4819469) / 4819469 * 100;
  const psbAdvances = (10977762 - 6770363) / 6770363 * 100;
  const pvbAdvances = (7574750 - 4097040) / 4097040 * 100;
  assert.ok(Math.abs(psbDeposits - 43.39) < 0.02);
  assert.ok(Math.abs(pvbDeposits - 76.41) < 0.02);
  assert.ok(Math.abs(psbAdvances - 62.14) < 0.02);
  assert.ok(Math.abs(pvbAdvances - 84.88) < 0.02);
  assert.equal(2.6 - 9.1, -6.5);
  assert.equal(0.52 - 3.1, -2.58);
});

test('insurance change calculations are reproducible from source values', () => {
  const premiumChange = (638970 - 537565) / 537565 * 100;
  const densityChange = (97 - 78) / 78 * 100;
  assert.ok(Math.abs(premiumChange - 18.86) < 0.02);
  assert.ok(Math.abs(densityChange - 24.36) < 0.02);
  assert.equal(3.7 - 4.2, -0.5);
});

test('banking and insurance CSV datasets contain cited, scoped source observations', () => {
  const bank = read('research/data/banking-2024-25.csv');
  const insurance = read('research/data/insurance-2024-25.csv');
  assert.match(bank, /PSB,Total deposits,2024-25,14196270,INR_crore/);
  assert.match(bank, /PVB,Gross loans and advances,2024-25,7574750,INR_crore/);
  assert.match(bank, /PSB,Gross NPA ratio,2024-25,2\.60,percent/);
  assert.match(insurance, /Insurance penetration,2024-25,3\.7,percent_of_GDP/);
  assert.match(insurance, /Insurance density,2024-25,97,USD_per_capita/);
  assert.match(insurance, /Public-sector insurance companies premium,2024-25,638970,INR_crore/);
  assert.match(insurance, /NA/);
});
