'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '..', 'assets', 'site-shell.js'), 'utf8');
const start = source.indexOf('/* ---------- A. AdSense is explicit opt-in, never an automatic overlay ---------- */');
assert.notEqual(start, -1, 'production-only AdSense gate exists');
const end = source.indexOf('/* ---------- B. Indexability is handled by adsense-curate.js. ---------- */', start);
assert.notEqual(end, -1, 'AdSense block ends before indexability section');
const block = source.slice(start, end);

assert.match(block, /hostname[^\\n]*===\\s*['"]friendlycalculator\\.in['"]/, 'only the canonical production hostname is eligible');
assert.match(block, /document\\.documentElement\\.dataset\\.fcEnableAutoAds\\s*===\\s*['"]true['"]/, 'automatic ads require an explicit page-level opt-in');
assert.match(block, /if\\s*\\(isProductionAdHost\\s*&&\\s*adsOptedIn\\s*&&\\s*!document\\.querySelector/, 'loader requires both the production hostname and opt-in');
assert.ok(block.indexOf('isProductionAdHost') < block.indexOf("document.createElement('script')"), 'hostname guard runs before script creation');
assert.match(block, /pagead2?\\.googlesyndication\\.com\\/pagead\\/js\\/adsbygoogle\\.js/, 'canonical publisher script URL is retained for production');
console.log('PASS AdSense script is restricted to friendlycalculator.in and requires explicit opt-in.');
