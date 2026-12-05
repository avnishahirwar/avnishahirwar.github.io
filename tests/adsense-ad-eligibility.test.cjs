'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { visibleMainWords, isIneligible } = require('../scripts/adsense-ad-eligibility-pass.cjs');

const substantive = '<main><h1>Calculator</h1>' + '<p>Useful page-specific method example assumptions and limitations. '.repeat(70) + '</main>';

test('counts visible main words and keeps substantive indexable pages eligible', () => {
  assert.ok(visibleMainWords(substantive) >= 400);
  assert.equal(isIneligible('<meta name="robots" content="index,follow">' + substantive), false);
});

test('suppresses ads on thin, noindex, redirect-only, and missing-main pages', () => {
  assert.equal(isIneligible('<main><h1>Short</h1><p>Too little content.</p></main>'), true);
  assert.equal(isIneligible('<meta name="robots" content="noindex,follow">' + substantive), true);
  assert.equal(isIneligible('<meta http-equiv="refresh" content="0;url=/new.html">' + substantive), true);
  assert.equal(isIneligible('<p>Utility response without a main landmark.</p>'), true);
});

test('ignores non-visible script and template text', () => {
  const html = '<main><script>' + 'hidden '.repeat(500) + '</script><template>' + 'hidden '.repeat(500) + '</template><p>' + 'visible '.repeat(20) + '</p></main>';
  assert.ok(visibleMainWords(html) < 400);
});
