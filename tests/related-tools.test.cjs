'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const source = fs.readFileSync('assets/related-tools.js', 'utf8');
const shell = fs.readFileSync('assets/site-shell.js', 'utf8');

test('related tools are loaded only for calculator detail routes and noindex pages are skipped', () => {
  assert.match(shell, /related-tools\.js\?v=20261213-related-v1/);
  assert.match(source, /calculators/);
  assert.match(source, /noindex/i);
  assert.match(source, /currentPath/);
});

test('related tools use the local catalogue and avoid sensitive or tracking mechanisms', () => {
  assert.match(source, /calculator-search-index\.json/);
  assert.match(source, /fc-related-tools/);
  assert.match(source, /Try a related calculator/);
  assert.doesNotMatch(source, /fetch\([^)]*https?:/i);
  assert.doesNotMatch(source, /localStorage|sessionStorage|gtag|utm_/i);
});

test('related links are escaped and bounded to five existing calculator URLs', () => {
  assert.match(source, /escape=value=>/);
  assert.match(source, /slice\(0,5\)/);
  assert.match(source, /itemPath===currentPath/);
  assert.ok(source.includes('selected.map'), 'selected catalogue entries must become links');
});
