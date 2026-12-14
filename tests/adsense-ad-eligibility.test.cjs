'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { visibleMainWords, isIneligible, applyAdEligibility } = require('../scripts/adsense-ad-eligibility-pass.cjs');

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
  assert.equal(isIneligible('<html data-locale-publication="fallback"><main>' + substantive + '</main></html>'), true);
  assert.equal(isIneligible('<html data-quality-pass="thin"><main>' + substantive + '</main></html>'), true);
});

test('ignores non-visible script and template text', () => {
  const html = '<main><script>' + 'hidden '.repeat(500) + '</script><template>' + 'hidden '.repeat(500) + '</template><p>' + 'visible '.repeat(20) + '</p></main>';
  assert.ok(visibleMainWords(html) < 400);
});

test('removes hard-coded ad loaders from all pages and automatic-ad opt-in from ineligible pages', () => {
  const loader = '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-test" crossorigin="anonymous"></script>';
  const noindex = '<html data-fc-enable-auto-ads="true"><head><meta name="robots" content="noindex,follow">' + loader + '</head><body>' + substantive + '</body></html>';
  const result = applyAdEligibility(noindex);
  assert.doesNotMatch(result, /adsbygoogle\.js/);
  assert.match(result, /data-fc-enable-auto-ads="false"/);
  assert.equal(applyAdEligibility(result), result, 'cleanup is idempotent');
});

test('refreshes cached CMP and AdSense gate script URLs on published pages', () => {
  const html = '<html><head><script src="/assets/fc-cmp.js?v=20261208-cmp-v1"></script><script src="/assets/site-shell.js?v=20261212-share-bar-v1"></script><script src="/assets/adsense-domain-gate.js"></script></head><body>' + substantive + '</body></html>';
  const result = applyAdEligibility(html);
  assert.match(result, /fc-cmp\\.js\\?v=20261214-cmp-ready-v1/);
  assert.match(result, /site-shell\\.js\\?v=20261214-cmp-ready-v1/);
  assert.match(result, /adsense-domain-gate\\.js\\?v=20261214-cmp-ready-v1/);
  assert.doesNotMatch(result, /20261208-cmp-v1|20261212-share-bar-v1/);
});

test('removes automatic-ad opt-in from fallback and thin-review pages', () => {
  for (const marker of ['data-locale-publication="fallback"', 'data-quality-pass="thin"']) {
    const html = `<html ${marker} data-fc-enable-auto-ads="true"><head></head><body>${substantive}</body></html>`;
    const result = applyAdEligibility(html);
    assert.match(result, /data-fc-enable-auto-ads="false"/);
    assert.doesNotMatch(result, /data-fc-enable-auto-ads="true"/);
  }
});

test('removes direct loaders from substantive pages while preserving the shared opt-in gate', () => {
  const loader = '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-test" crossorigin="anonymous"></script>';
  const indexable = '<html data-fc-enable-auto-ads="true"><head><meta name="robots" content="index,follow">' + loader + '</head><body>' + substantive + '</body></html>';
  const result = applyAdEligibility(indexable);
  assert.doesNotMatch(result, /adsbygoogle\.js/);
  assert.match(result, /data-fc-enable-auto-ads="true"/, 'eligible pages retain explicit opt-in for the shared CMP-ready loader');
