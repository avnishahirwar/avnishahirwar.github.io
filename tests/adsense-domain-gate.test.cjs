'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'assets', 'adsense-domain-gate.js'), 'utf8');
const shellSource = fs.readFileSync(path.join(__dirname, '..', 'assets', 'site-shell.js'), 'utf8');

function runGate({hostname, optedIn = false, alreadyLoaded = false, lang = 'en'}) {
  const appended = [];
  const document = {
    documentElement: {lang, dataset: {fcEnableAutoAds: optedIn ? 'true' : 'false'}},
    querySelector: () => alreadyLoaded ? {} : null,
    createElement: tag => ({tagName: tag.toUpperCase()}),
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

test('canonical production host keeps Auto ads disabled until a page explicitly opts in', () => {
  assert.equal(runGate({hostname: 'friendlycalculator.in'}).length, 0);
  assert.equal(runGate({hostname: 'friendlycalculator.in', optedIn: false}).length, 0);
});

test('AdSense only loads for Google-supported primary content languages', () => {
  for (const lang of ['bho','pcm','arz','wuu','yue','ha','sw','jv','fa','am','yo','ne','si','uz','ps','so','my','sd','']) {
    assert.equal(runGate({hostname:'friendlycalculator.in',optedIn:true,lang}).length,0,
      'Ads must stay off for unsupported or unlabelled language: ' + lang);
  }
  for (const lang of ['en','en-GB','hi','fr-FR','ar','bn','zh','fil','gu','ta','uk','vi']) {
    assert.equal(runGate({hostname:'friendlycalculator.in',optedIn:true,lang}).length,1,
      'Ads may load only for supported language: ' + lang);
  }
});

test('shared site shell enforces the same AdSense host, language, opt-in and duplicate gates', () => {
  const readLanguages = source => {
    const match = source.match(/(?:var|const) supportedAdLanguages = new Set\(\[([\s\S]*?)\]\);/);
    assert.ok(match, 'Expected an explicit supported-language allowlist.');
    return [...match[1].matchAll(/'([^']+)'/g)].map(item => item[1]).sort();
  };
  assert.deepEqual(readLanguages(shellSource), readLanguages(source),
    'The shared shell and standalone gate must use the same Google-supported languages.');
  assert.match(shellSource, /const isProductionAdHost = String\(window\.location\.hostname \|\| ''\)\.toLowerCase\(\) === 'friendlycalculator\.in'/);
  assert.match(shellSource, /const adsOptedIn = document\.documentElement\.dataset\.fcEnableAutoAds === 'true'/);
  assert.match(shellSource, /supportedAdLanguages\.has\(adsLanguage\)/);
  assert.match(shellSource, /!document\.querySelector\('script\[src\*="adsbygoogle\.js"\]'\)/);
});

test('explicit production opt-in injects the official publisher script once', () => {
  const appended = runGate({hostname: 'friendlycalculator.in', optedIn: true});
  assert.equal(appended.length, 1);
  assert.equal(appended[0].tagName, 'SCRIPT');
  assert.equal(appended[0].async, true);
  assert.equal(appended[0].src, 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7201974268016404');
  assert.equal(appended[0].crossOrigin, 'anonymous');
  assert.equal(runGate({hostname: 'friendlycalculator.in', optedIn: true, alreadyLoaded: true}).length, 0);
});

console.log('PASS AdSense production host, explicit opt-in and duplicate-script gates.');
