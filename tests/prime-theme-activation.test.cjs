const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const shellCss = fs.readFileSync(path.join(root, 'assets/site-shell.css'), 'utf8');
const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const theme = fs.readFileSync(path.join(root, 'assets/prime-theme.css'), 'utf8');

test('shared site stylesheet imports the Prime design system before other rules', () => {
  assert.ok(shellCss.startsWith('@import url("/assets/prime-theme.css?v=20261217-prime-ui");'));
});

test('homepage uses a cache-busted shared stylesheet after Prime activation', () => {
  assert.ok(home.includes('site-shell.css?v=20261217-prime-ui'));
});

test('Prime design system retains responsive, reduced-motion and dark-mode support', () => {
  assert.ok(theme.includes('@media(max-width:'));
  assert.ok(theme.includes('prefers-reduced-motion'));
  assert.ok(theme.includes('data-fc-theme="dark"'));
});
