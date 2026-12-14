const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '..', 'calculators/friendship-calculator.html'), 'utf8');

test('Friendship Calculator has crawlable metadata and shared site navigation', () => {
  assert.ok(html.includes('<title>Friendship Calculator'));
  assert.ok(html.includes('name="robots" content="index,follow'));
  assert.ok(html.includes('rel="canonical" href="https://friendlycalculator.in/calculators/friendship-calculator.html"'));
  assert.ok(html.includes('name="description"'));
  assert.ok(html.includes('application/ld+json'));
  assert.ok(html.includes('"@type":"FAQPage"'));
  assert.ok(html.includes('/calculator/site-directory.html'));
  assert.ok(html.includes('/assets/site-shell.js'));
});

test('Friendship Calculator validates two names and presents the entertainment-only disclaimer', () => {
  assert.ok(html.includes('id="friendOne"'));
  assert.ok(html.includes('id="friendTwo"'));
  assert.ok(html.includes('maxlength="40"'));
  assert.ok(html.includes('Use thoughtfully'));
  assert.ok(html.includes('not a scientific test'));
  assert.ok(html.includes('generated from your five ratings'));
  assert.doesNotMatch(html, /generated from the names/);
});

test('Friendship score uses five transparent weighted inputs and calculates locally', () => {
  for (const id of ['trust', 'communication', 'support', 'time', 'fun']) assert.ok(html.includes(`id="${id}"`));
  assert.ok(html.includes("['trust','Trust',25]"));
  assert.ok(html.includes("['communication','Communication',20]"));
  assert.ok(html.includes("['support','Support',20]"));
  assert.ok(html.includes("['time','Meaningful time',15]"));
  assert.ok(html.includes("['fun','Shared experiences & repair',20]"));
  assert.ok(html.includes('function scoreFor(values)'));
  assert.ok(html.includes('Math.round'));
  assert.ok(html.includes('id="factorBreakdown"'));
  assert.ok(!html.includes('fetch('));
  assert.ok(!html.includes('XMLHttpRequest'));
  assert.ok(!html.includes('localStorage'));
});

test('Friendship Calculator exposes accessible result and copy feedback', () => {
  assert.ok(html.includes('aria-live="polite"'));
  assert.ok(html.includes('id="shareResult"'));
  assert.ok(html.includes('id="copyStatus"'));
  assert.ok(html.includes('role="status"'));
  assert.ok(html.includes('id="formStatus"'));
  assert.ok(html.includes('id="calculateFriendship"'));
});

test('Friendship Calculator documents the weighted formula used by its runtime', () => {
  assert.ok(html.includes('trust × 25'));
  assert.ok(html.includes('communication × 20'));
  assert.ok(html.includes('support × 20'));
  assert.ok(html.includes('meaningful time × 15'));
  assert.ok(html.includes('shared experiences/repair × 20'));
  assert.ok(!html.includes('letter-counting routine'));
});
