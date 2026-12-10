'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {applyPositiveCopy} = require('../scripts/refresh-positive-scope-copy.cjs');

test('GST wording explains selected inputs and visible calculation method', () => {
  const old = 'Confirm the current rate, HSN/SAC classification and place of supply from official GST notifications before invoicing. This page performs arithmetic only.';
  const updated = applyPositiveCopy('gst-calculator/index.html', '<p>' + old + '</p>');
  assert.match(updated, /The calculator applies the rate you select/);
  assert.doesNotMatch(updated, /performs arithmetic only/);
});

test('generic financial boilerplate becomes task-specific calculator guidance', () => {
  const old = '<h2>Important limitations</h2><p>This calculator provides a general mathematical estimate. It does not verify documents, contractual terms, tax treatment, fees or external market data. Results are not financial advice or a guaranteed outcome.</p>';
  const updated = applyPositiveCopy('calculators/roi-calculator.html', old);
  assert.match(updated, /How to interpret ROI/);
  assert.match(updated, /cash-flow timing/);
  assert.doesNotMatch(updated, /not financial advice|Important limitations/);
});

test('health and construction scope stays clear without generic negative disclaimers', () => {
  const old = '<p>' + 'Review the result and use it as an estimate, not a substitute for professional advice.' +
    '</p><p>No. This is a rough quantity estimator only. Structural concrete requires a specified mix design and engineering review.</p>';
  const updated = applyPositiveCopy('calculators/concrete-calculator.html', old);
  assert.match(updated, /specified mix design, site conditions and structural requirements/);
  assert.match(updated, /Structural concrete specifications and mix design should follow/);
  assert.doesNotMatch(updated, /not a substitute for professional advice/);
});

test('trust block uses accurate ownership and positive scope language', () => {
  const old = '<aside data-fc-trust="1"><p>Maintained by the Friendly Calculator editorial team under founder Avnish Ahirwar. Page last changed: 3 December 2026. Results are estimates for planning and learning, not professional advice.</p></aside>';
  const updated = applyPositiveCopy('calculators/example.html', old);
  assert.match(updated, /Maintained by Friendly Calculator\. Founded by Avnish Ahirwar\./);
  assert.match(updated, /Last updated: 3 December 2026/);
  assert.match(updated, /Each result follows the inputs and method shown on this page/);
  assert.doesNotMatch(updated, /editorial team|not professional advice/);
  assert.equal(applyPositiveCopy('calculators/example.html', updated), updated);
});

test('homepage FAQ describes the calculation role without a blanket advice denial', () => {
  const old = '<h3>Does Friendly Calculator provide tax, legal or financial advice?</h3><p>No. Friendly Calculator provides calculation tools and general information, not professional advice. Verify tax rules and important decisions with the relevant official source or a qualified professional.</p>';
  const updated = applyPositiveCopy('index.html', old);
  assert.match(updated, /How should I use Friendly Calculator/);
  assert.match(updated, /current official rules/);
  assert.doesNotMatch(updated, /not professional advice/);
});


test('currency converter explains reference rates and provider margins positively', () => {
  const old = 'These are reference rates, not rates you can trade at; banks and card networks add a margin. Not financial advice.';
  const updated = applyPositiveCopy('calculators/currency-converter-calculator.html', '<p>' + old + '</p>');
  assert.match(updated, /reference rates, not transaction quotes/);
  assert.match(updated, /final rate and charges shown by your provider/);
  assert.doesNotMatch(updated, /not financial advice/);
});


test('English production-source pages contain positive task scope instead of generic trust-reducing boilerplate', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const root = path.resolve(__dirname, '..');
  const checks = [
    ['index.html', /not professional advice/i],
    ['calculator/portal.html', /not professional advice/i],
    ['calculator/methodology.html', /Important disclaimer|Calculator assumptions and limitations|not professional advice/i],
    ['embed/index.html', /not a substitute for professional/i],
    ['gst-calculator/index.html', /This page performs arithmetic only|not professional advice/i],
    ['calculators/salary-calculator.html', /not professional advice|not a statutory payroll or take-home/i],
    ['calculators/ratio-calculator.html', /not financial advice|Important limitations/i],
    ['calculators/roi-calculator.html', /not financial advice|Important limitations/i],
    ['calculators/average-calculator.html', /not financial advice|Important limitations/i],
    ['calculators/square-root-calculator.html', /not financial advice|Important limitations/i],
    ['calculators/simple-interest-calculator.html', /not financial advice|Important limitations/i],
    ['calculators/rd-calculator.html', /not financial advice|Important limitations|not a bank maturity quotation/i],
    ['calculators/compound-interest-calculator.html', /not financial advice|Important limitations/i],
    ['calculators/roas-calculator.html', /not financial advice|Important limitations|replace professional advice/i],
    ['calculators/grade-calculator.html', /not a substitute for professional advice/i],
    ['calculators/subnet-calculator.html', /not a substitute for professional advice/i],
    ['calculators/pregnancy-calculator.html', /not a substitute for professional advice|not a medical diagnosis/i],
    ['calculators/concrete-calculator.html', /not a substitute for professional advice|rough quantity estimator only/i],
    ['calculators/random-number-generator.html', /not a substitute for professional advice/i],
    ['calculators/interest-rate-calculator.html', /not a substitute for professional advice/i],
    ['calculators/currency-converter-calculator.html', /not financial advice/i]
  ];
  for (const [relative, forbidden] of checks) {
    const html = fs.readFileSync(path.join(root, relative), 'utf8');
    assert.doesNotMatch(html, forbidden, relative + ' should use positive, task-specific scope copy.');
  }
});

console.log('Positive scope-copy tests loaded.');
