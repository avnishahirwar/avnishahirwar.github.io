'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { inspectPage, quarantineHtml, run } = require('../scripts/quarantine-unsupported-equation-pages.cjs');

const root = path.resolve(__dirname, '..');
const unsupportedPages = [
  'acft-calculator.html',
  'adjoint-matrix-calculator.html',
  'belt-size-calculator.html',
  'california-sales-tax-calculator.html',
  'car-refinance-calculator.html',
  'cholesky-decomposition-calculator.html',
  'cidr-calculator.html',
  'credit-card-minimum-payment-calculator.html',
  'debt-avalanche-calculator.html',
  'debt-consolidation-calculator.html',
  'debt-payoff-calculator.html',
  'deferred-payment-loan-calculator.html',
  'early-loan-payoff-calculator.html',
  'florida-sales-tax-calculator.html',
  'impedance-matching-calculator.html',
  'income-tax-philippines-calculator.html',
  'loan-interest-calculator.html',
  'lu-decomposition-calculator.html',
  'military-time-converter.html',
  'missouri-sales-tax-calculator.html',
  'money-counter-calculator.html',
  'pint-to-pound-conversion.html',
  'prorated-salary-calculator.html',
  'quilt-calculator.html',
  'refinance-calculator.html',
  'rotation-calculator.html',
  'trig-identities-calculator.html'
];

test('quarantines every confirmed English equation-only page with no supported expression', () => {
  for (const filename of unsupportedPages) {
    const file = path.join(root, 'calculators', filename);
    const source = fs.readFileSync(file, 'utf8');
    const status = inspectPage(source);
    assert.equal(status.quarantine, true, `${filename}: ${status.reason}`);
    const result = quarantineHtml(source).html;
    assert.match(result, /name="robots" content="noindex,follow"/i, `${filename} should be noindex`);
    assert.match(result, /data-fc-enable-auto-ads="false"/i, `${filename} should opt out of automatic ads`);
    assert.match(result, /data-fc-equation-unavailable="true"/i, `${filename} should explain the unavailable tool`);
    assert.match(result, /id="go"[^>]*disabled/i, `${filename} should disable the unusable calculate action`);
    assert.equal(quarantineHtml(result).html, result, `${filename} transform should be idempotent`);
  }
});

test('preserves the verified page-specific mortgage calculator runtime', () => {
  const file = path.join(root, 'calculators', 'mortgage-acceleration-calculator.html');
  const source = fs.readFileSync(file, 'utf8');
  assert.match(source, /data-fc-native-calculator="mortgage-tools"/i);
  assert.match(source, /data-mortgage-tool="acceleration"/i);
  assert.match(source, /assets\/mortgage-tools\.js/i);
  assert.equal(inspectPage(source).quarantine, false);
});

test('leaves supported equations and pages with page-specific runtimes untouched', () => {
  const supportedConfig = JSON.stringify(JSON.stringify({
    variables: ['x', 'y'], equations: [{ lhs: 'y', rhs: ['x'], formula: 'x * 2' }]
  }));
  const supported = `<html><head></head><body><main><h2>Enter values</h2><form id="calc"><input name="x"></form><button id="go">Calculate</button></main><script>window.FC_EQUATION_CONFIG=${supportedConfig}</script></body></html>`;
  assert.equal(inspectPage(supported).quarantine, false);
  assert.equal(quarantineHtml(supported).html, supported);

  const custom = supported.replace('x * 2', 'custom_helper(x)')
    .replace('</body>', '<script src="/assets/special-calculator.js"></script></body>');
  assert.equal(inspectPage(custom).reason, 'page-specific-runtime');
  assert.equal(quarantineHtml(custom).html, custom);
});


test('does not modify routes already noindexed, redirected, or canonicalized elsewhere', () => {
  const config = JSON.stringify(JSON.stringify({
    variables: ['x', 'y'], equations: [{ lhs: 'y', rhs: ['x'], formula: 'unsupported_helper(x)' }]
  }));
  const base = `<html><head><link rel="canonical" href="https://friendlycalculator.in/calculators/example.html"></head><body><main><h2>Enter values</h2><form id="calc"><input name="x"></form><button id="go">Calculate</button></main><script>window.FC_EQUATION_CONFIG=${config}</script></body></html>`;
  const noindex = base.replace('</head>', '<meta name="robots" content="noindex,follow"></head>');
  assert.equal(inspectPage(noindex).reason, 'already-noindex');
  assert.equal(quarantineHtml(noindex).html, noindex);

  const redirect = base.replace('</head>', '<meta http-equiv="refresh" content="0;url=/calculators/example.html"></head>');
  assert.equal(inspectPage(redirect).reason, 'refresh-redirect');
  assert.equal(quarantineHtml(redirect).html, redirect);

  const aliased = base.replace('https://friendlycalculator.in/calculators/example.html', 'https://friendlycalculator.in/calculators/other.html');
  assert.equal(inspectPage(aliased, 'https://friendlycalculator.in/calculators/example.html').reason, 'canonical-to-other');
});


test('staged runner changes only the confirmed indexable pages and leaves native/noindex routes intact', () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'friendly-calculator-quarantine-'));
  const targetDir = path.join(tempRoot, 'calculators');
  fs.mkdirSync(targetDir, { recursive: true });
  const noindexFile = 'ai-job-risk-calculator.html';
  const nativeFile = 'mortgage-acceleration-calculator.html';
  try {
    for (const filename of [...unsupportedPages, noindexFile, nativeFile]) {
      fs.copyFileSync(path.join(root, 'calculators', filename), path.join(targetDir, filename));
    }
    const beforeNoindex = fs.readFileSync(path.join(targetDir, noindexFile), 'utf8');
    const beforeNative = fs.readFileSync(path.join(targetDir, nativeFile), 'utf8');
    const report = run(tempRoot, false);
    assert.equal(report.quarantined, unsupportedPages.length);
    assert.equal(report.changed, unsupportedPages.length);
    assert.equal(fs.readFileSync(path.join(targetDir, noindexFile), 'utf8'), beforeNoindex);
    const native = fs.readFileSync(path.join(targetDir, nativeFile), 'utf8');
    assert.equal(native, beforeNative);
    assert.doesNotMatch(native, /data-fc-equation-unavailable="true"/);
    assert.match(native, /data-fc-native-calculator="mortgage-tools"/);
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});
