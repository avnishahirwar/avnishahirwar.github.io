'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'calculators/atm-transaction-cost-calculator.html'), 'utf8');

test('ATM transaction cost page defines its scope, formula and consistent input periods', () => {
  assert.match(html, /average operating cost for one ATM transaction/);
  assert.match(html, /Total monthly ATM cost:/);
  assert.match(html, /Average cost per transaction:/);
  assert.match(html, /same currency/);
  assert.match(html, /Worked example/);
  assert.match(html, /Frequently asked questions/);
  assert.match(html, /customer ATM fees/);
});

test('ATM cost example reproduces total and unit costs', () => {
  const fixed = 12000, maintenance = 3000, transactions = 25000, variable = 0.08;
  const total = fixed + maintenance + transactions * variable;
  assert.equal(total, 17000);
  assert.equal(total / transactions, 0.68);
  assert.equal((fixed + maintenance) / transactions, 0.6);
});

test('ATM calculator rejects zero transaction volume and non-finite or negative inputs', () => {
  assert.match(html, /v\.transactions<=0/);
  assert.match(html, /!Number\.isFinite\(x\)/);
  assert.match(html, /v\.fixed<0/);
  assert.match(html, /v\.maintenance<0/);
  assert.match(html, /v\.variable<0/);
  assert.match(html, /transaction count greater than zero/);
});

test('ATM calculator builds result rows with DOM APIs rather than interpolating HTML', () => {
  assert.match(html, /o\.replaceChildren\(heading,list\)/);
  assert.doesNotMatch(html, /o\.innerHTML/);
  assert.match(html, /<link rel="canonical" href="https:\/\/friendlycalculator\.in\/calculators\/atm-transaction-cost-calculator\.html">/);
});
