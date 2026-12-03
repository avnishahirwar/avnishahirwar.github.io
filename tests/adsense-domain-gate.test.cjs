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

assert.ok(block.includes("String(window.location.hostname || '').toLowerCase() === 'friendlycalculator.in'"), 'only the canonical production hostname is eligible');
assert.ok(block.includes("document.documentElement.dataset.fcEnableAutoAds === 'true'"), 'automatic ads require an explicit page-level opt-in');
assert.ok(block.includes('if (isProductionAdHost && adsOptedIn && !document.querySelector(\'script[src*="adsbygoogle.js"]\'))'), 'loader requires both the production hostname and opt-in');
assert.ok(block.indexOf('isProductionAdHost') < block.indexOf("document.createElement('script')"), 'hostname guard runs before script creation');
assert.ok(block.includes("a.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7201974268016404'"), 'canonical publisher script URL is retained for production');
console.log('PASS AdSense script is restricted to friendlycalculator.in and requires explicit opt-in.');
