const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');

test('tax guide describes the fields and limitations of the salary estimator', () => {
  const page = read('calculators/income-tax-calculator.html');
  const script = read('assets/income-tax-calculator.js');
  assert.match(script, /Annual gross salary/);
  assert.match(script, /Standard deduction/);
  assert.match(page, /form does not accept other deductions/i);
  assert.match(page, /Tax Year 2026-27 under the selected regime/);
  assert.doesNotMatch(page, /2026-27 assessment year under both/);
  assert.doesNotMatch(page, /add deductions honestly/i);
});

test('EMI guide matches tenure input and avoids exact lender-match claims', () => {
  const page = read('calculators/loan-emi-calculator.html');
  const script = read('assets/loan-emi-calculator.js');
  assert.match(script, /Tenure \(years\)/);
  assert.match(page, /loan-emi-calculator\\.js\\?v=20261208-inr-display-v1/, 'version the production calculator asset to avoid stale USD-rendering JavaScript');
  assert.match(script, /Loan amount \\(₹\\)/, 'India-first EMI form must label the principal in INR');
  assert.match(page, /annual rate quoted by your lender and the tenure in years/i);
  assert.match(page, /Lender schedules can differ because of fees/);
  assert.doesNotMatch(page, /matches your loan sanction letter to the rupee/i);
  assert.doesNotMatch(page, /enter the amount you plan to borrow, the rate quoted by your lender and the tenure in months/i);
});
