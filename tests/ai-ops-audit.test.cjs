'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  readYamlSpaceSeparatedList,
  createPublicationScope,
  hasNoindexDirective,
  isIndexablePublicHtml
} = require('../scripts/lib/published-html-scope.cjs');

test('deployment publication scope reads locale and internal-path exclusions', () => {
  const workflow = [
    'env:',
    '  EXCLUDE_LOCALES: "am ar bn hi"',
    '  INTERNAL_PATHS: "scripts tests docs package.json"'
  ].join('\n');
  const scope = createPublicationScope(workflow);
  assert.deepEqual([...scope.excludedLocales].sort(), ['am', 'ar', 'bn', 'hi']);
  assert.deepEqual([...scope.internalPaths].sort(), ['docs', 'package.json', 'scripts', 'tests']);
  assert.deepEqual([...readYamlSpaceSeparatedList('  EXCLUDE_LOCALES: "am ar"', 'EXCLUDE_LOCALES')], ['am', 'ar']);
});

test('robots and googlebot noindex directives are recognized regardless of attribute order', () => {
  assert.equal(hasNoindexDirective('<html><head><meta name="robots" content="noindex,follow"></head></html>'), true);
  assert.equal(hasNoindexDirective('<html><head><meta content="noindex" name="googlebot"></head></html>'), true);
  assert.equal(hasNoindexDirective('<html><head><meta name="robots" content="index,follow"></head></html>'), false);
  assert.equal(hasNoindexDirective('<html><head></head><body><meta name="robots" content="noindex"></body></html>'), false);
});

test('audit includes indexable public pages but skips excluded locale and internal files', () => {
  const scope = createPublicationScope([
    '  EXCLUDE_LOCALES: "am ar bn"',
    '  INTERNAL_PATHS: "scripts tests docs"'
  ].join('\n'));
  const indexable = '<html><head><title>Salary Calculator</title><meta name="robots" content="index,follow"></head><body><h1>Salary Calculator</h1></body></html>';
  const noindex = '<html><head><meta name="robots" content="noindex,follow"></head><body></body></html>';

  assert.equal(isIndexablePublicHtml('calculators/salary-calculator.html', indexable, scope), true);
  assert.equal(isIndexablePublicHtml('am/calculators/salary-calculator.html', indexable, scope), false);
  assert.equal(isIndexablePublicHtml('ar/calculators/salary-calculator.html', indexable, scope), false);
  assert.equal(isIndexablePublicHtml('calculators/legacy-alias.html', noindex, scope), false);
  assert.equal(isIndexablePublicHtml('scripts/generated-report.html', indexable, scope), false);
  assert.equal(isIndexablePublicHtml('tests/fixture.html', indexable, scope), false);
  assert.equal(isIndexablePublicHtml('readme.md', indexable, scope), false);
});
