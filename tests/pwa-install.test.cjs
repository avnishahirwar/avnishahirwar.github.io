'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const pwa = fs.readFileSync(path.join(root, 'assets/pwa-install.js'), 'utf8');
const manifest = fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8');
const shell = fs.readFileSync(path.join(root, 'assets/site-shell.js'), 'utf8');
const home = fs.readFileSync(path.join(root, 'assets/homepage-shell.js'), 'utf8');
const freeTools = fs.readFileSync(path.join(root, 'free-tools/index.html'), 'utf8');
const events = fs.readFileSync(path.join(root, 'assets/fc-conversion-events.js'), 'utf8');

test('PWA install experience has a manifest, high-resolution icon and service worker', () => {
  assert.match(manifest, /friendly-calculator-gemini-icon-512\.png/);
  assert.match(manifest, /"sizes": "512x512"/);
  assert.match(pwa, /rel='manifest'|rel='manifest'/);
  assert.match(pwa, /navigator\.serviceWorker\.register/);
});

test('PWA prompt is respectful, user-initiated and dismissible', () => {
  assert.match(pwa, /beforeinstallprompt/);
  assert.match(pwa, /promptEvent\.prompt\(\)/);
  assert.match(pwa, /promptEvent\.userChoice/);
  assert.match(pwa, /appinstalled/);
  assert.match(pwa, /fc_pwa_install_dismissed_at/);
  assert.match(pwa, /Not now/);
});

test('PWA install code is loaded by homepage, shared shell and Free Tools', () => {
  assert.match(shell, /assets\/pwa-install\.js/);
  assert.match(home, /assets\/pwa-install\.js/);
  assert.match(freeTools, /assets\/pwa-install\.js/);
  for (const eventName of ['pwa_install_prompt_shown','pwa_install_accepted','pwa_install_dismissed','pwa_installed']) {
    assert.ok(events.includes("track('" + eventName + "'"), 'Missing PWA analytics event: ' + eventName);
  }
});
