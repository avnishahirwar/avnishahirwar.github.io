'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const css = fs.readFileSync(path.join(__dirname, '../assets/site-shell.css'), 'utf8');

test('shared theme defines consistent surfaces, borders, and interactive accents', () => {
  assert.match(css, /--fc-theme-radius:\s*14px/);
  assert.match(css, /--fc-surface:\s*#fff/);
  assert.match(css, /--fc-shell-border:\s*#d9e2eb/);
  assert.match(css, /--fc-theme-shadow-hover:/);
  assert.match(css, /:focus-visible/);
});

test('desktop shared navigation reserves enough room for language and currency controls', () => {
  assert.match(css, /@media\s*\(min-width:\s*1101px\)/);
  assert.match(css, /\.fc-language-control\s*\{[^}]*width:\s*300px\s*!important/s);
  assert.match(css, /\.fc-header-currency-control\s*\{[^}]*width:\s*340px\s*!important/s);
  assert.match(css, /max-width:\s*1200px/);
});

test('footer trust copy wraps on narrow screens and dark mode has its own surfaces', () => {
  assert.match(css, /\.fc-trust-note\s*\{[^}]*white-space:\s*normal\s*!important/s);
  assert.match(css, /html\[data-fc-theme=dark\]\s*\{[^}]*--fc-paper:\s*#0b1420/s);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
});
