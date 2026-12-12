const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const homepage = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const shell = fs.readFileSync(path.join(root, 'assets', 'site-shell.js'), 'utf8');
const homepageShell = fs.readFileSync(path.join(root, 'assets', 'homepage-shell.js'), 'utf8');

function htmlFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    if (entry.name === '.git' || entry.name === 'node_modules') return [];
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) return htmlFiles(absolute);
    return entry.isFile() && entry.name.endsWith('.html') ? [absolute] : [];
  });
}

test('homepage category directory link meets the minimum touch target height', () => {
  assert.match(homepage, /\.home-category-directory-link\{[^}]*display:inline-flex[^}]*min-height:24px/);
});

test('homepage brand accessible name matches its visible brand text', () => {
  assert.match(homepage, /class="fc-global-brand"[^>]*aria-label="Friendly Calculator"/);
});

test('Google consent dialog controls keep readable foreground and light backgrounds', () => {
  const shellCss = fs.readFileSync(path.join(root, 'assets', 'site-shell.css'), 'utf8');
  assert.match(shellCss, /\.fc-dialog-content \.fc-faq-header\{[^}]*background-color:#f1f3f4!important[^}]*color:#202124!important/);
  assert.match(shellCss, /\.fc-dialog-content \.fc-vendors-list-dialog\{[^}]*background-color:#f1f3f4!important[^}]*color:#202124!important/);
});

test('homepage keeps the primary calculator intent ahead of business integrations', () => {
  assert.doesNotMatch(homepage, /fc-workflows-title|home-partnership-cta/);
  assert.doesNotMatch(homepage, /href="\/calculator\/api\.html"/);
  assert.doesNotMatch(homepage, /href="\/developers\/"/);
  assert.doesNotMatch(homepage, /href="\/business\/partnerships\.html"/);
  assert.match(homepage, /<h1>Free Online Calculators for India and Worldwide<\/h1>/);
});

test('browser-only personal tools explain their storage boundary', () => {
  assert.match(homepage, /Saved only on this device/);
  assert.match(homepage, /not sent to our servers/);
});

test('business destinations remain discoverable outside the homepage content', () => {
  for (const href of ['/business/partnerships.html', '/developers/', '/partners/']) {
    assert.match(shell, new RegExp(href.replaceAll('/', '\\/')));
  }
});

test('language changes persist as a first-party preference', () => {
  assert.match(shell, /fc-language-preference/);
  assert.match(shell, /Max-Age=31536000/);
  assert.match(shell, /SameSite=Lax/);
});

test('homepage fallback analytics loader is restricted to production hosts', () => {
  assert.match(homepageShell, /friendlycalculator\.in/);
  assert.match(homepageShell, /fcAnalyticsHost&&/);
});

test('HTML routes do not bypass the production-host analytics gate', () => {
  const offenders = htmlFiles(root).filter(file => {
    const html = fs.readFileSync(file, 'utf8');
    return /G-QVWQSEDRGL|googletagmanager\.com\/gtag\/js/.test(html);
  });
  assert.deepEqual(offenders, [], `Legacy direct GA4 loaders found in: ${offenders.join(', ')}`);
});
