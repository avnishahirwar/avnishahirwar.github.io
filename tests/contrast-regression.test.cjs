const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

function contrastRatio(hexA, hexB) {
  const channels = (hex) => hex.match(/[0-9a-f]{2}/gi).map((v) => parseInt(v, 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const lum = (hex) => { const [r, g, b] = channels(hex); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const [a, b] = [lum(hexA), lum(hexB)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
}

test('shared stylesheet provides an opt-in dark-surface contrast guard', () => {
  const css = read('assets/site-shell.css');
  assert.match(css, /\.fc-dark-surface\{color:#fff!important\}/);
  assert.match(css, /\.fc-dark-surface[^}]*:where\(h1,h2,h3,h4,h5,h6,p,li,small,strong,span\)/);
  assert.match(css, /\.fc-dark-surface[^}]*:where\(a\)/);
});

test('English and Hindi integrations dark heroes explicitly protect heading contrast', () => {
  for (const file of ['integrations/index.html', 'hi/integrations/index.html']) {
    const html = read(file);
    assert.match(html, /class="hero fc-dark-surface"/);
    assert.match(html, /\.hero h1,\.hero h2,\.hero h3\{color:#fff!important\}/);
    assert.match(html, /\.hero p\{[^}]*color:#e2e9f0/);
  }
});

test('integration hero foreground colors meet WCAG AA against the dark navy surface', () => {
  assert.ok(contrastRatio('#ffffff', '#101c2c') >= 4.5);
  assert.ok(contrastRatio('#e2e9f0', '#101c2c') >= 4.5);
  assert.ok(contrastRatio('#dbeeff', '#101c2c') >= 4.5);
});

test('every published HTML page receives the breadcrumb contrast stylesheet at deploy time', () => {
  const css = read('assets/contrast-fixes.css');
  const injector = read('scripts/inject-contrast-stylesheet.py');
  const workflow = read('.github/workflows/deploy-pages.yml');
  assert.match(css, /nav\[aria-label="Breadcrumb"\] a\s*\{[\s\S]*color:\s*#34495b\s*!important/);
  assert.match(injector, /contrast-fixes\.css\?v=20261218-contrast/);
  assert.match(workflow, /python3 scripts\/inject-contrast-stylesheet\.py _site/);
});
