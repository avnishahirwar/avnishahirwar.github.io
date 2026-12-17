const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const shell = fs.readFileSync(path.join(root, 'assets/site-shell.js'), 'utf8');
const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const theme = fs.readFileSync(path.join(root, 'assets/prime-theme.css'), 'utf8');

test('shared site shell loads the Prime theme on pages without a direct theme link', () => {
  assert.match(shell, /fc-prime-theme/);
  assert.match(shell, /prime-theme\\.css\\?v=20261217-prime-ui/);
});

test('homepage loads the same cache-busted Prime theme directly', () => {
  assert.match(home, /site-shell\\.css\\?v=20261217-prime-ui/);
  assert.match(home, /prime-theme\\.css\\?v=20261217-prime-ui/);
});

test('Prime theme keeps responsive and reduced-motion support', () => {
  assert.match(theme, /@media\\s*\\(max-width:/);
  assert.match(theme, /prefers-reduced-motion/);
  assert.match(theme, /data-fc-theme=\\"dark\\"/);
});
