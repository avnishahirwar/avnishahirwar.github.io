const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const shell = fs.readFileSync(path.join(root, 'assets', 'site-shell.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'assets', 'site-shell.css'), 'utf8');

// These checks protect the shared runtime contract exercised with the iPhone
// profile and CDP accessibility tree in the mobile smoke audit.
test('shared mobile search has a programmatic accessible name and combobox wiring', () => {
  assert.match(shell, /<input type="search"[^>]*aria-label="Search calculators"/);
  assert.match(shell, /role="combobox"/);
  assert.match(shell, /aria-controls="fc-header-search-list"/);
});

test('dynamic share controls expose stable screen-reader names', () => {
  assert.match(shell, /a\.setAttribute\('aria-label',label\+' — share this calculator'\)/);
  assert.match(shell, /copy\.setAttribute\('aria-label','Copy calculator link'\)/);
});

test('mobile keyboard and touch affordances remain visible and usable', () => {
  assert.match(shell, /\.fc-header-search input:focus-visible\{outline:3px solid/);
  assert.match(css, /main table\{[^}]*overflow-x:auto/);
  assert.match(css, /main table\{[^}]*-webkit-overflow-scrolling:touch/);
  assert.match(css, /button\[type="submit"\],button\.calc\)\{min-height:44px/);
  assert.match(css, /main input,main select,main textarea\{font-size:16px/);
});
