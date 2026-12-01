'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {hasNoindex, hasIncompleteContent, applyNoindex} = require('../scripts/noindex-incomplete-calculators.cjs');

test('recognises the calculator-directory placeholder as incomplete', () => {
  const html = '<main><h1>Example calculator</h1><p>Example calculator — requested calculator in the Friendly Calculator directory.</p></main>';
  assert.equal(hasIncompleteContent(html), true);
});

test('recognises an empty main section but preserves a working form-only calculator', () => {
  assert.equal(hasIncompleteContent('<main><h1></h1></main>'), true);
  assert.equal(hasIncompleteContent('<main><form><label>Amount<input type="number"></label><button>Calculate</button></form></main>'), false);
});

test('adds noindex without deleting content and replaces an existing index directive', () => {
  const original = '<head><meta name="robots" content="index,follow"></head><main><h1>Example</h1></main>';
  const result = applyNoindex(original);
  assert.equal(hasNoindex(result), true);
  assert.match(result, /data-incomplete-audit="true"/);
  assert.match(result, /<main><h1>Example<\/h1><\/main>/);
});
