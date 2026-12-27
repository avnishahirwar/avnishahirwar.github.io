'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const widget = fs.readFileSync(path.join(root, 'assets', 'bank-rates-widget.js'), 'utf8');
const hindiGold = fs.readFileSync(path.join(root, 'hi', 'calculators', 'gold-loan-calculator.html'), 'utf8');
const englishGold = fs.readFileSync(path.join(root, 'calculators', 'gold-loan-calculator.html'), 'utf8');

assert.match(hindiGold, /<html lang="hi">/);
assert.match(hindiGold, /rel="canonical" href="https:\/\/friendlycalculator\.in\/hi\/calculators\/gold-loan-calculator\.html"/);
assert.match(widget, /const isHindi = locale === 'hi'/);
assert.match(widget, /आधिकारिक ऋण मानक और ब्याज दर स्रोत/);
assert.match(widget, /RBI ऋण \/ नीतिगत मानक/);
assert.match(widget, /बैंक के आधिकारिक /);
assert.match(widget, /ग्राहक दरें क्रेडिट स्कोर/);
assert.match(widget, /ये संकेतात्मक दरें आधिकारिक सार्वजनिक पेजों से ली गई हैं/);
assert.match(widget, /\/gold\/\.test\(path\) \? 'Gold Loan'/);
assert.match(widget, /भारत के अधिक बैंकों के आधिकारिक दर पेज/);
assert.match(englishGold, /bank-rates-widget\.js/,
  'English source page must retain the shared rate widget');
assert.match(widget, /Official lending benchmarks & rate sources/,
  'English widget copy must remain available for English pages');
assert.doesNotMatch(hindiGold, /Official lending benchmarks & rate sources|RBI lending \/ policy benchmarks|Data checked:/,
  'Hindi gold-loan HTML must not pre-render the English rate block');

console.log('Hindi gold-loan language-purity checks passed');
