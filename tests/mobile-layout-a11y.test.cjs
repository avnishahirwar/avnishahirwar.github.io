const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const shell = fs.readFileSync(path.join(root, 'assets/site-shell.js'), 'utf8');
const shellCss = fs.readFileSync(path.join(root, 'assets/site-shell.css'), 'utf8');
const gpa = fs.readFileSync(path.join(root, 'calculators/gpa-calculator-pakistan.html'), 'utf8');
const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

test('calculator share toolbar is appended after main content without shifting the hero', () => {
  assert.match(shell, /const main=document\.querySelector\("main"\);if\(main\)\{main\.appendChild\(bar\)\}/);
  assert.doesNotMatch(shell, /h1\.parentNode\.insertBefore\(bar,h1\.nextSibling\)/);
});

test('GPA page renders the shared header in initial HTML before main content', () => {
  const header = gpa.indexOf('<header class="fc-global-header">');
  const main = gpa.indexOf('<main>');
  assert.ok(header >= 0 && main > header, 'shared header must be present before main content');
  assert.match(gpa, /id="fc-primary-navigation"/);
  assert.match(gpa, /assets\/fc-cmp\.js/);
  assert.match(gpa, /pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js/);
});

test('shared shell fixes consent dialog text contrast and homepage directory hit area', () => {
  assert.match(shellCss, /\.fc-dialog-content \.fc-faq-label[\s\S]*?color:\s*#fff\s*!important/i);
  assert.match(shellCss, /\.fc-dialog-content \.fc-vendors-list-dialog[\s\S]*?color:\s*#fff\s*!important/i);
  assert.match(shellCss, /\.home-category-directory-link\s*\{[^}]*min-height:\s*24px/i);
  assert.match(shellCss, /\.home-category-directory-link\s*\{[^}]*display:\s*inline-flex/i);
});

test('visible Friendly Calculator brand text matches its accessible name', () => {
  assert.match(home, /<a class="fc-global-brand"[^>]*aria-label="FRIENDLY CALCULATOR"/);
  assert.match(shell, /aria-label="FRIENDLY CALCULATOR"/);
  assert.doesNotMatch(home, /aria-label="FRIENDLY CALCULATOR Home"/);
});

test('mobile header reservation matches the shared header minimum height before hydration', () => {
  assert.match(shellCss, /\.fc-header-reservation\{height:141px;min-height:141px;flex-basis:141px\}/);
  assert.match(shellCss, /@media\s*\(max-width:\s*760px\)[\s\S]*?\.fc-header-reservation\{height:141px/);
  assert.match(shellCss, /@media\s*\(max-width:\s*760px\)[\s\S]*?header\.fc-global-header\{min-height:141px/);
});
