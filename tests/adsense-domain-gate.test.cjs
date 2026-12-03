'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '..', 'assets', 'site-shell.js'), 'utf8');
const start = source.indexOf('/* ---------- A. AdSense is explicit opt-in, never an automatic overlay ---------- */');
assert.notEqual(start, -1, 'explicit opt-in AdSense gate exists');
const end = source.indexOf('/* ---------- B. Indexability', start);
assert.notEqual(end, -1, 'AdSense block ends before indexability section');
const block = source.slice(start, end);

assert.match(block, /hostname[^\\n]*===\\s*['"]friendlycalculator\\.in['"]/, 'only the canonical production hostname is eligible');
assert.match(block, /document\\.documentElement\\.dataset\\.fcEnableAutoAds\\s*===\\s*['"]true['"]/, 'pages must explicitly opt in to automatic ads');
assert.match(block, /if\\s*\\(isProductionAdHost\\s*&&\\s*adsOptedIn\\s*&&\\s*!document\\.querySelector/, 'AdSense loader requires production hostname and explicit opt-in');
assert.ok(block.indexOf('isProductionAdHost') < block.indexOf("document.createElement('script')"), 'hostname guard runs before script creation');
assert.ok(block.indexOf('adsOptedIn') < block.indexOf("document.createElement('script')"), 'page opt-in runs before script creation');
assert.match(block, /pagead2?\\.googlesyndication\\.com\\/pagead\\/js\\/adsbygoogle\\.js/, 'canonical publisher script URL is retained for opted-in production pages');
console.log('PASS AdSense requires friendlycalculator.in and explicit page opt-in; default pages and preview hosts remain ad-free.');
