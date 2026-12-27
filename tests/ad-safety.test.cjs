'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('ad loaders never request bottom overlay or anchor ads', () => {
  for (const file of ['assets/site-shell.js', 'assets/adsense-domain-gate.js']) {
    assert.ok(!/data-overlays/.test(read(file)), file + ' must not set data-overlays');
  }
});

test('ad loaders load the ad-safety guard alongside the ad script', () => {
  // site-shell.js no longer loads ads; adsense-domain-gate.js is the only ad loader.
  assert.ok(read('assets/adsense-domain-gate.js').includes('/assets/ad-safety.js'), 'adsense-domain-gate.js must load ad-safety.js');
  assert.ok(!/pagead2\.googlesyndication|adsbygoogle\.js/.test(read('assets/site-shell.js')), 'site-shell.js must not load ads directly');
});

test('ad-safety guard removes fixed ads and ads near controls', () => {
  const src = read('assets/ad-safety.js');
  assert.match(src, /MIN_GAP\s*=\s*(1[5-9]\d|[2-9]\d\d)/, 'minimum gap must be at least 150px');
  for (const needle of ["'fixed'", "'sticky'", 'form', 'button', 'nav', '.remove()']) {
    assert.ok(src.includes(needle), 'guard should handle ' + needle);
  }
  assert.doesNotThrow(() => new Function(src));
});
