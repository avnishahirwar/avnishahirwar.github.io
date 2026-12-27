'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const file = path.join(__dirname, '..', 'calculators', 'adderall-dosage-calculator.html');
const html = fs.readFileSync(file, 'utf8');
const visible = html.replace(/<(script|style|noscript|template|svg)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ');

test('Adderall page is a prescribed-dose arithmetic helper, not a dosing recommender', () => {
  assert.match(html, /Adderall Tablet Count Calculator \(Not a Dosing Tool\)/);
  assert.match(visible, /does not recommend, check or adjust a dose/i);
  assert.match(visible, /not a dosing tool/i);
  assert.doesNotMatch(visible, /proper dosage|dosage calculator.*ADHD|ADHD.*narcolepsy/i);
  assert.doesNotMatch(visible, /lists 7 inputs|lookup table.*cannot evaluate|cannot return a dependable result/i);
});

test('Adderall formula section matches the three runtime equations', () => {
  assert.match(html, /tablets per dose = prescribed dose ÷ tablet strength/);
  assert.match(html, /prescribed dose = tablets per dose × tablet strength/);
  assert.match(html, /tablet strength = prescribed dose ÷ tablets per dose/);
  assert.match(html, /\\?"variables\\?":\[\\?"dose\\?",\\?"tabletStrength\\?",\\?"numberNeeded\\?"\]/);
});
