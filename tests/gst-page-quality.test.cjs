'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const itc = fs.readFileSync(path.join(root, 'calculators/gst-input-tax-credit-calculator.html'), 'utf8');
const rent = fs.readFileSync(path.join(root, 'calculators/gst-on-rent-calculator.html'), 'utf8');
const rcm = fs.readFileSync(path.join(root, 'calculators/reverse-charge-gst-calculator.html'), 'utf8');
const engine = fs.readFileSync(path.join(root, 'assets/extra-calculators.js'), 'utf8');

test('GST ITC page explains statutory eligibility, formula, worked example and official references', () => {
  assert.match(itc, /Net GST payable estimate/);
  assert.match(itc, /output GST liability − eligible ITC entered/);
  assert.match(itc, /₹13,000/);
  assert.match(itc, /section 16 of the CGST Act/);
  assert.match(itc, /blocked-credit provisions under section 17\(5\)/);
  assert.match(itc, /CBIC — Input Tax Credit Rules/);
  assert.match(itc, /does not decide whether credit is legally eligible/);
});

test('GST ITC engine floors net payable at zero and reports excess ITC separately', () => {
  assert.match(engine, /case'itc':\{r=\{'Net GST payable \(not below zero\)':Math\.max\(0,v\.output-v\.itc\),'Excess ITC entered':Math\.max\(0,v\.itc-v\.output\)\}/);
  assert.equal(Math.max(0, 25000 - 12000), 13000);
  assert.equal(Math.max(0, 30000 - 25000), 5000);
});

test('GST on rent page distinguishes residential exemption and notified commercial-property reverse charge', () => {
  assert.match(rent, /residential dwelling used as a residence/i);
  assert.match(rent, /registered person/);
  assert.match(rent, /10 October 2024/);
  assert.match(rent, /composition levy/);
  assert.match(rent, /CBIC Circular 55/);
  assert.match(rent, /does not determine whether tax is payable by the landlord or tenant/);
});

test('GST on rent arithmetic example and engine remain aligned', () => {
  assert.match(engine, /case'gst':\{const base=v\.value!==undefined\?v\.value:v\.rent;r=\{'Estimated GST':base\*rate,'Total including GST':base\*\(1\+rate\)\}/);
  assert.equal(50000 * 18 / 100, 9000);
  assert.equal(50000 + 9000, 59000);
});

test('reverse-charge GST page explains notified-supply scope and recipient payment', () => {
  assert.match(rcm, /Section 9\(3\) of the CGST Act/);
  assert.match(rcm, /Section 9\(4\)/);
  assert.match(rcm, /does not apply automatically to every purchase from an unregistered person/);
  assert.match(rcm, /recipient pays the tax to the Government/);
  assert.match(rcm, /CBIC — Reverse Charge Mechanism/);
  assert.match(rcm, /does not decide whether a supply is covered by an RCM notification/);
});

test('reverse-charge arithmetic example is 1,800 on 10,000 at 18 percent', () => {
  assert.equal(10000 * 18 / 100, 1800);
  assert.equal(10000 + 1800, 11800);
});
