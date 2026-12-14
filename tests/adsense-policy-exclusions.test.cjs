'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const policyPages = [
  'calculator/cookies.html',
  'calculator/disclaimer.html',
  'calculator/editorial-policy.html',
  'calculator/legal-compliance.html',
  'calculator/privacy.html',
  'calculator/terms.html',
  'hi/calculator/privacy.html',
];

test('policy and consent pages do not load AdSense directly', () => {
  for (const relative of policyPages) {
    const html = fs.readFileSync(path.join(root, relative), 'utf8');
    assert.doesNotMatch(
      html,
      /pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js/i,
      `${relative} must remain free of direct ad loaders`,
    );
  }
});
