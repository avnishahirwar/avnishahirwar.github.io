'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {test} = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '..', 'assets', 'adsense-domain-gate.js'), 'utf8');

function runGate({hostname, optedIn = false, alreadyLoaded = false}) {
  const appended = [];
  const document = {
    documentElement: {dataset: {fcEnableAutoAds: optedIn ? 'true' : 'false'}},
    querySelector: () => alreadyLoaded ? {} : null,
    createElement: tag => ({tagName: tag}),
    head: {appendChild: script => appended.push(script)}
  };
  vm.runInNewContext(source, {
    window: {location: {hostname}},
    document
  });
  return appended;
}

test('AdSense is never injected on preview, localhost or other non-production hosts', () => {
  for (const hostname of ['localhost', '127.0.0.1', 'preview.friendlycalculator.in', 'example.com']) {
    assert.equal(runGate({hostname, optedIn: true}).length, 0, hostname + ' must not load AdSense');
  }
});

test('canonical production host still requires an explicit page-level opt-in', () => {
  assert.equal(runGate({hostname: 'friendlycalculator.in'}).length, 0, 'auto ads stay off by default');
  assert.equal(runGate({hostname: 'friendlycalculator.in', optedIn: false}).length, 0, 'missing opt-in must not load AdSense');
});

test('explicit production opt-in injects the official publisher script once', () => {
  const appended = runGate({hostname: 'friendlycalculator.in', optedIn: true});
  assert.equal(appended.length, 1);
  assert.equal(appended[0].tagName, 'script');
  assert.equal(appended[0].async, true);
  assert.equal(appended[0].src, 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7201974268016404');
  assert.equal(appended[0].crossOrigin, 'anonymous');
  assert.equal(runGate({hostname: 'friendlycalculator.in', optedIn: true, alreadyLoaded: true}).length, 0, 'existing script must not be duplicated');
});

console.log('PASS production host, explicit opt-in and duplicate-script AdSense gates.');
