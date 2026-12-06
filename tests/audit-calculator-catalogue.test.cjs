'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');

test('catalogue quality audit recognises localized formula and worked-example cues', () => {
  const audit = fs.readFileSync(path.join(root, 'scripts/audit-calculator-catalogue.cjs'), 'utf8');
  for (const cue of ['fórmula', 'formule', 'الصيغة', 'rumus', 'সূত্র', 'சூத்திரம்', 'formel']) {
    assert.ok(audit.includes(cue), 'audit recognises formula cue: ' + cue);
  }
  for (const cue of ['ejemplo', 'exemple', 'مثال', 'contoh', 'উদাহরণ', 'எடுத்துக்காட்டு', 'rechenbeispiel']) {
    assert.ok(audit.includes(cue), 'audit recognises worked-example cue: ' + cue);
  }
  assert.match(audit, /languageCatalogue\.locales\.map\(locale => locale\.code\)/);
  assert.match(audit, /\[a-z\]\{2,3\}/);
  const languageCatalogue = JSON.parse(fs.readFileSync(path.join(root, 'config/language-catalogue.json'), 'utf8'));
  assert.ok(languageCatalogue.locales.some(locale => locale.code === 'pcm'), 'three-letter locale codes are present');
  assert.ok(languageCatalogue.locales.some(locale => locale.code === 'zh'), 'two-letter locale codes are present');
  assert.match(audit, /indexing:noindex\?'noindex':'indexable'/);
});

test('GST calculator links directly to official rate and HSN/SAC references', () => {
  const gst = fs.readFileSync(path.join(root, 'calculators/gst-calculator.html'), 'utf8');
  assert.match(gst, /https:\/\/cbic-gst\.gov\.in\/gst-goods-services-rates\.html/);
  assert.match(gst, /https:\/\/tutorial\.gst\.gov\.in\/userguide\/taxpayersdashboard\/Search_HSN_SAC_Tax_Rates_manual\.htm/);
});
