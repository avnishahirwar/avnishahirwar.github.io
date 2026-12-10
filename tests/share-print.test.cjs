'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const share = fs.readFileSync(path.join(root, 'assets/share-print.js'), 'utf8');
const shell = fs.readFileSync(path.join(root, 'assets/site-shell.js'), 'utf8');
const events = fs.readFileSync(path.join(root, 'assets/fc-conversion-events.js'), 'utf8');
const savedPage = fs.readFileSync(path.join(root, 'calculator/saved-calculations.html'), 'utf8');
const savedScript = fs.readFileSync(path.join(root, 'assets/saved-calculations.js'), 'utf8');

test('calculator pages receive save, restore, share and print actions', () => {
  assert.match(share, /Save calculation/);
  assert.match(share, /Restore saved/);
  assert.match(share, /Print \/ Save PDF/);
  assert.match(share, /navigator\.share/);
  assert.match(share, /https:\/\/wa\.me/);
  assert.match(share, /mailto:/);
  assert.match(share, /fc_saved_calculations_v1/);
  assert.match(share, /window\.localStorage\.setItem/);
  assert.match(share, /window\.localStorage\.getItem/);
  assert.match(share, /fc_calculation_saved/);
  assert.match(share, /fc_calculation_restored/);
  assert.match(share, /fc_calculation_shared/);
  assert.match(share, /fc_calculation_printed/);
});

test('saved calculations remain local and contact fields are excluded from shared inputs', () => {
  assert.match(share, /'email','tel'/);
  assert.match(share, /contact|account number|customer name|full name|address/);
  assert.match(share, /window\.location\.origin \+ window\.location\.pathname/);
  assert.doesNotMatch(share, /fetch\(|XMLHttpRequest|sendBeacon/);
});

test('shared site shell loads calculator save and share controls once', () => {
  assert.match(shell, /assets\/share-print\.js/);
  assert.match(shell, /script\[src="\/assets\/share-print\.js"\]/);
  assert.match(savedPage, /<meta name="robots" content="noindex,follow">/);
  assert.match(savedPage, /Your saved calculator inputs stay in this browser/);
  assert.match(savedScript, /fc_saved_calculations_v1/);
  assert.match(savedScript, /Open calculator/);
  assert.match(savedScript, /Clear all saved/);
  for (const eventName of ['save_calculation','restore_calculation','share_calculation','print_calculation']) {
    assert.ok(events.includes("track('" + eventName + "'"), 'Missing analytics event: ' + eventName);
  }
});
