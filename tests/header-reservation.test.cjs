'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const css = fs.readFileSync(path.join(root, 'assets/site-shell.css'), 'utf8');

test('shared header reservation matches desktop and mobile rendered header heights', () => {
  assert.match(css, /\.fc-header-reservation\{display:block;height:83px;min-height:83px;flex:0 0 83px/);
  assert.match(css, /@media\s*\(max-width:\s*640px\)\s*\{\.fc-header-reservation\{height:98px;min-height:98px;flex-basis:98px\}\}/);
});

test('shared header reservation remains invisible and does not intercept pointer input', () => {
  assert.match(css, /\.fc-header-reservation\{[^}]*visibility:hidden;pointer-events:none/);
});
