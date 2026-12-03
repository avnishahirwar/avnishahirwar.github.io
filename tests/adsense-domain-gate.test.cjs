'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const gate = fs.readFileSync(path.join(__dirname, '..', 'assets', 'adsense-domain-gate.js'), 'utf8');

assert.match(gate, /window\.location\.hostname\.toLowerCase\(\)\s*!==\s*['"]friendlycalculator\.in['"]/, 'only the canonical production hostname is eligible');
assert.match(gate, /document\.documentElement\.dataset\.fcEnableAutoAds\s*!==\s*['"]true['"]/, 'auto ads remain disabled unless a page explicitly opts in');
assert.match(gate, /document\.querySelector\(selector\)/, 'duplicate publisher scripts are prevented');
assert.match(gate, /script\.src\s*=\s*['"]https:\/\/pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js\?client=ca-pub-/, 'the approved publisher script is loaded from the canonical Google endpoint');
assert.ok(gate.indexOf('window.location.hostname') < gate.indexOf("document.createElement('script')"), 'production-host guard runs before script creation');
assert.ok(gate.indexOf('fcEnableAutoAds') < gate.indexOf("document.createElement('script')"), 'page opt-in guard runs before script creation');

console.log('PASS AdSense gate is production-host-only, explicitly opt-in, and prevents duplicate scripts.');
