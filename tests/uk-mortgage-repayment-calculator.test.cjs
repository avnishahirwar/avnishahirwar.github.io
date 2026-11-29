const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { calculateUKMortgage } = require('../assets/global-mortgage-calculators.js');

const page = fs.readFileSync(
  path.join(__dirname, '..', 'international', 'uk-mortgage-calculator.html'),
  'utf8',
);

function closeTo(actual, expected, tolerance = 0.0001) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `Expected ${actual} to be within ${tolerance} of ${expected}`,
  );
}

test('UK mortgage worked example matches the calculator formula', () => {
  const result = calculateUKMortgage({
    propertyPrice: 300000,
    deposit: 60000,
    annualInterestRate: 4.5,
    termYears: 25,
  });

  closeTo(result.principal, 240000);
  closeTo(result.monthlyPrincipalAndInterest, 1333.997947108789, 0.000001);
  closeTo(result.totalInterest, 160199.3841326367, 0.00001);
  closeTo(result.loanToValue, 80);
  assert.match(page, /about £1,334 per month/);
  assert.match(page, /about £160,199/);
});

test('published 20-, 25- and 30-year comparison examples match formula output', () => {
  const fixtures = [
    { years: 20, monthly: 1265.30, interest: 103671.70 },
    { years: 25, monthly: 1111.66, interest: 133499.49 },
    { years: 30, monthly: 1013.37, interest: 164813.42 },
  ];

  for (const fixture of fixtures) {
    const result = calculateUKMortgage({
      propertyPrice: 200000,
      deposit: 0,
      annualInterestRate: 4.5,
      termYears: fixture.years,
    });
    closeTo(Number(result.monthlyPrincipalAndInterest.toFixed(2)), fixture.monthly, 0.001);
    closeTo(Number(result.totalInterest.toFixed(2)), fixture.interest, 0.001);
    assert.ok(result.totalInterest > 0);
  }

  for (const fixture of fixtures) {
    assert.ok(page.includes(`£${fixture.monthly.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`));
    assert.ok(page.includes(`£${fixture.interest.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`));
  }
});

test('UK mortgage calculator handles a zero-interest repayment correctly', () => {
  const result = calculateUKMortgage({
    propertyPrice: 12000,
    deposit: 0,
    annualInterestRate: 0,
    termYears: 1,
  });

  assert.equal(result.months, 12);
  assert.equal(result.monthlyPrincipalAndInterest, 1000);
  assert.equal(result.totalPayments, 12000);
  assert.equal(result.totalInterest, 0);
});

test('UK mortgage calculator rejects impossible or unsupported inputs', () => {
  assert.throws(() => calculateUKMortgage({
    propertyPrice: 0, deposit: 0, annualInterestRate: 4.5, termYears: 25,
  }), /positive property price/);
  assert.throws(() => calculateUKMortgage({
    propertyPrice: 200000, deposit: 200000, annualInterestRate: 4.5, termYears: 25,
  }), /less than the positive property price/);
  assert.throws(() => calculateUKMortgage({
    propertyPrice: 200000, deposit: -1, annualInterestRate: 4.5, termYears: 25,
  }), /Deposit must be a finite non-negative number/);
  assert.throws(() => calculateUKMortgage({
    propertyPrice: 200000, deposit: 0, annualInterestRate: -0.1, termYears: 25,
  }), /Annual interest rate must be a finite non-negative number/);
  assert.throws(() => calculateUKMortgage({
    propertyPrice: 200000, deposit: 0, annualInterestRate: 100.1, termYears: 25,
  }), /must not exceed 100%/);
  assert.throws(() => calculateUKMortgage({
    propertyPrice: 200000, deposit: 0, annualInterestRate: 4.5, termYears: 0,
  }), /whole loan term from 1 to 50 years/);
  assert.throws(() => calculateUKMortgage({
    propertyPrice: 200000, deposit: 0, annualInterestRate: 4.5, termYears: 25.5,
  }), /whole loan term from 1 to 50 years/);
  assert.throws(() => calculateUKMortgage({
    propertyPrice: 200000, deposit: 0, annualInterestRate: 4.5, termYears: 51,
  }), /whole loan term from 1 to 50 years/);
});

test('UK mortgage page cites the correct national property transaction tax authorities', () => {
  assert.match(page, /id="uk-property-tax"/);
  assert.match(page, /https:\/\/www\.gov\.uk\/stamp-duty-land-tax/);
  assert.match(page, /https:\/\/revenue\.scot\/taxes\/land-buildings-transaction-tax/);
  assert.match(page, /https:\/\/www\.gov\.wales\/land-transaction-tax-rates-and-bands/);
  assert.match(page, /England and Northern Ireland/);
  assert.match(page, /Land and Buildings Transaction Tax \(LBTT\) applies in Scotland/);
  assert.match(page, /Land Transaction Tax \(LTT\) applies in Wales/);
  assert.match(page, /href="#uk-property-tax"/);
  assert.match(page, /rel="canonical" href="https:\/\/friendlycalculator\.in\/international\/uk-mortgage-calculator\.html"/);
  assert.doesNotMatch(page, /\\n/);
});

test('published interest-rate sensitivity examples match the UK mortgage formula', () => {
  const fixtures = [
    { rate: 3.5, monthly: 1001.25, interest: 100374.14 },
    { rate: 4.5, monthly: 1111.66, interest: 133499.49 },
    { rate: 5.5, monthly: 1228.17, interest: 168452.50 },
  ];

  for (const fixture of fixtures) {
    const result = calculateUKMortgage({
      propertyPrice: 200000,
      deposit: 0,
      annualInterestRate: fixture.rate,
      termYears: 25,
    });
    closeTo(Number(result.monthlyPrincipalAndInterest.toFixed(2)), fixture.monthly, 0.001);
    closeTo(Number(result.totalInterest.toFixed(2)), fixture.interest, 0.001);
    assert.ok(page.includes(`<td>${fixture.rate.toFixed(1)}%</td>`));
    assert.ok(page.includes(`£${fixture.monthly.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>`));
    assert.ok(page.includes(`£${fixture.interest.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>`));
  }

  assert.match(page, /This page does not fetch live rates/);
  assert.match(page, /MoneyHelper’s mortgage repayment calculator/);
});

test('UK mortgage annual schedule reconciles principal, interest and final balance', () => {
  const result = calculateUKMortgage({
    propertyPrice: 300000,
    deposit: 60000,
    annualInterestRate: 4.5,
    termYears: 25,
  });
  assert.equal(result.annualSchedule.length, 25);
  assert.equal(result.annualSchedule[0].year, 1);
  closeTo(result.annualSchedule[0].totalPayments, 16007.9753653, 0.00001);
  closeTo(result.annualSchedule[0].principalRepaid, 5316.7439355, 0.00001);
  closeTo(result.annualSchedule[0].interestPaid, 10691.2314298, 0.00001);
  closeTo(result.annualSchedule[0].closingBalance, 234683.2560645, 0.00001);
  closeTo(result.annualSchedule.reduce((sum, row) => sum + row.principalRepaid, 0), result.principal, 0.00001);
  closeTo(result.annualSchedule.reduce((sum, row) => sum + row.interestPaid, 0), result.totalInterest, 0.00001);
  assert.equal(result.annualSchedule.at(-1).closingBalance, 0);
});

test('UK mortgage result renders an accessible annual schedule only on the UK calculator', () => {
  const engine = fs.readFileSync(path.join(__dirname, '..', 'assets/global-mortgage-calculators.js'), 'utf8');
  assert.match(page, /id="uk-mortgage-result"/);
  assert.match(page, /year-by-year summary/i);
  assert.match(engine, /heading\.textContent='Annual repayment schedule'/);
  assert.match(engine, /className='schedule-table-wrap'/);
  assert.match(engine, /formId==='uk-mortgage-form'&&result\.annualSchedule/);
  assert.match(engine, /annualSchedule/);
});
