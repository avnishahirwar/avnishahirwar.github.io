const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const ext = path.join(root, 'extension');
const chrome = JSON.parse(fs.readFileSync(path.join(ext, 'manifest.json'), 'utf8'));
const firefox = JSON.parse(fs.readFileSync(path.join(ext, 'manifest.firefox.json'), 'utf8'));

test('Chrome/Edge package uses a Manifest V3 service worker only', () => {
  assert.equal(chrome.manifest_version, 3);
  assert.equal(chrome.version, '1.1.0');
  assert.equal(chrome.background.service_worker, 'background.js');
  assert.equal(chrome.background.scripts, undefined);
  assert.deepEqual(chrome.host_permissions, ['https://friendlycalculator.in/*']);
});

test('Firefox package uses background scripts and a stable add-on ID', () => {
  assert.equal(firefox.manifest_version, 3);
  assert.deepEqual(firefox.background.scripts, ['background.js']);
  assert.equal(firefox.background.service_worker, undefined);
  assert.equal(firefox.browser_specific_settings.gecko.id, 'extension@friendlycalculator.in');
  assert.deepEqual(firefox.browser_specific_settings.gecko.data_collection_permissions.required, ['none']);
  assert.equal(firefox.browser_specific_settings.gecko_android.strict_min_version, '128.0');
});

test('extension requests no unnecessary browser permissions', () => {
  for (const manifest of [chrome, firefox]) {
    assert.equal(manifest.permissions, undefined);
    assert.deepEqual(manifest.host_permissions, ['https://friendlycalculator.in/*']);
    assert.equal(manifest.action.default_popup, 'popup.html');
  }
});

test('privacy and store copy do not promise offline calculator execution or universal mobile support', () => {
  const listing = fs.readFileSync(path.join(ext, 'STORE-LISTING.md'), 'utf8').toLowerCase();
  assert.match(listing, /does not calculate offline|online calculator/);
  assert.doesNotMatch(listing, /works offline for the popular list/);
});

test('background address-bar search opens the best matching result and validates URLs', () => {
  const background = fs.readFileSync(path.join(ext, 'background.js'), 'utf8');
  assert.match(background, /function safeCalculatorUrl/);
  assert.match(background, /findMatches\(text, await loadIndex\(\)\)/);
  assert.match(background, /destination = matches\[0\] \? matches\[0\]\.url : DIRECTORY/);
});

test('popup refreshes visible search results after the index is fetched', () => {
  const popup = fs.readFileSync(path.join(ext, 'popup.js'), 'utf8');
  assert.match(popup, /render\(search\(q\.value\)\)/);
  assert.match(popup, /function safeCalculatorUrl/);
});

test('browser extension landing and privacy pages are discoverable from homepage and XML sitemap', () => {
  const homepage = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
  const generator = fs.readFileSync(path.join(root, 'scripts/generate-sitemaps.cjs'), 'utf8');
  assert.ok(homepage.includes('href="/extension/"'));
  assert.ok(sitemap.includes('https://friendlycalculator.in/extension/'));
  assert.ok(sitemap.includes('https://friendlycalculator.in/extension/privacy.html'));
  const exclusionStart = generator.indexOf('const EXCLUDED_DIRS = new Set([');
  const exclusionEnd = generator.indexOf(']);', exclusionStart);
  assert.ok(exclusionStart >= 0 && exclusionEnd > exclusionStart, 'Sitemap generator exclusion list must be present');
  assert.doesNotMatch(generator.slice(exclusionStart, exclusionEnd), /extension/);
});
