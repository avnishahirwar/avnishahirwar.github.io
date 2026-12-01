'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const css = fs.readFileSync(path.join(root, 'assets/site-shell.css'), 'utf8');

test('shared header reservation remains in flow without intercepting pointer input', () => {
  assert.match(css, /\.fc-header-reservation\{[^}]*display:block/);
  assert.match(css, /\.fc-header-reservation\{[^}]*visibility:hidden;pointer-events:none/);
});
