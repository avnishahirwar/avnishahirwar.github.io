const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', 'assets', f), 'utf8');

test('country hiding rules cannot match <html>, <body> or auto-tagged navigation links', () => {
  for (const file of ['fc-geo.js', 'fc-country-experience.js']) {
    const src = read(file);
    const rules = src.match(/[^'"\n]*\[data-fc-country\][^'"\n]*display:none!important/g) || [];
    for (const rule of rules) {
      if (/data-region|fc-india-only/.test(rule)) continue;
      assert.match(rule, /body \[data-fc-country\]:not\(\[data-fc-country-auto\]\)/, file + ' hides unscoped data-fc-country elements');
    }
  }
});

test('country detection does not render a banner', () => {
  const src = read('fc-country-experience.js');
  assert.doesNotMatch(src, /fc-country-edition-banner["']\)?;?\s*\n?\s*banner\.className|createElement\("div"\)[^;]*banner/);
  assert.match(src, /function renderBanner\([^)]*\) \{(\s*\/\/[^\n]*\n)*[^}]*\}/);
});
