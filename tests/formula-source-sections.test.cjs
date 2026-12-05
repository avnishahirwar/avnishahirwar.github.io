'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { hasFormula, hasSource } = require('../scripts/add-formula-source-sections.cjs');

const dir = path.join(__dirname, '..', 'calculators');
const pages = fs.readdirSync(dir).filter(name => name.endsWith('.html'));

test('every canonical calculator has explicit formula/method and source coverage', () => {
  assert.equal(pages.length, 4076);
  for (const name of pages) {
    const html = fs.readFileSync(path.join(dir, name), 'utf8');
    if (/<meta\b[^>]*content=["'][^"']*\bnoindex\b/i.test(html) || /<meta\b[^>]*http-equiv=["']refresh["']/i.test(html)) continue;
    assert.equal(hasFormula(html), true, name + ' formula/method heading');
    assert.equal(hasSource(html), true, name + ' source heading');
  }
});

test('formula/source enrichment does not remove calculator runtime scripts', () => {
  for (const name of pages.slice(0, 100)) {
    const html = fs.readFileSync(path.join(dir, name), 'utf8');
    assert.match(html, /<script[\s\S]*<\/script>/i, name);
  }
});
