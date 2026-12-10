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

console.log('Positive scope-copy tests loaded.');
