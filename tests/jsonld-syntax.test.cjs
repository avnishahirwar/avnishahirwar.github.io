'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const pages = [
  'calculator/analysis-probability-finance-tools.html',
  'calculator/global-home-loan-investment-calculators.html',
  'calculator/knowledge-engine.html',
  'calculator/property-finance-calculators.html'
];

test('all repaired collection and knowledge pages contain parseable JSON-LD graphs', () => {
  for (const relativePath of pages) {
    const html = fs.readFileSync(path.join(root, relativePath), 'utf8');
    const scripts = [...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
    assert.ok(scripts.length > 0, `${relativePath} should retain JSON-LD`);
    for (const [, source] of scripts) {
      const schema = JSON.parse(source.trim());
      assert.ok(schema && typeof schema === 'object', `${relativePath} JSON-LD should be an object`);
      assert.ok(Array.isArray(schema['@graph']), `${relativePath} should expose its schema graph`);
    }
  }
});

test('homepage primary navigation and language selector have distinct accurate accessible names', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.match(html, /<nav id="fc-primary-navigation"[^>]*aria-label="Main navigation"/);
  assert.match(html, /<select id="fc-language-select" aria-label="Choose website language"/);
});
