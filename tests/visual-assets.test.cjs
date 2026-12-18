const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('integration directories include responsive visual assets with dimensions and alt text', () => {
  const english = read('integrations/index.html');
  const hindi = read('hi/integrations/index.html');
  assert.match(english, /friendly-calculator-integration-visual\.svg/);
  assert.match(hindi, /friendly-calculator-integration-visual-hi\.svg/);
  for (const html of [english, hindi]) {
    assert.match(html, /<figure class="fc-integration-visual">/);
    assert.match(html, /width="1200" height="500"/);
    assert.match(html, /alt="[^"]+"/);
    assert.match(html, /loading="eager"/);
  }
  assert.match(hindi, /ब्राउज़र टूल/);
  assert.match(hindi, /एक केंद्र/);
});

test('language directory includes an accessible visual summary', () => {
  const html = read('calculator/languages.html');
  assert.match(html, /class="fc-language-visual"/);
  assert.match(html, /friendly-calculator-brand-illustration\.svg/);
  assert.match(html, /Each published edition keeps its own language URL/);
});
