'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
  const file = path.join(dir, entry.name);
  return entry.isDirectory() ? walk(file) : file.endsWith('.html') ? [file] : [];
});

const pages = walk(path.join(root, 'calculators'));
const sections = pages.flatMap(file => {
  const html = fs.readFileSync(file, 'utf8');
  const match = html.match(/<section[^>]*data-worked-example="1"[^>]*data-worked-example-batch="2026-12-14"[^>]*>([\s\S]*?)<\/section>/i);
  return match ? [{ file, html, section: match[1] }] : [];
});

test('worked examples are visible, page-specific and free of local capture artifacts', () => {
  assert.ok(sections.length >= 25, `expected at least 25 new worked-example pages, found ${sections.length}`);
  for (const { file, section } of sections) {
    assert.match(section, /<h2[^>]*>Worked example<\/h2>/i, file);
    assert.doesNotMatch(section, /127\.0\.0\.1|iframe|embed code|Enter at least one value/i, file);
    assert.ok(section.replace(/<[^>]+>/g, ' ').trim().length >= 100, `${file} example is too short`);
  }
});

test('worked-example sections are not exact duplicates', () => {
  const normalized = sections.map(({ file, section }) => ({ file, text: section.replace(/\s+/g, ' ').trim() }));
  const seen = new Map();
  for (const item of normalized) {
    const previous = seen.get(item.text);
    assert.equal(previous, undefined, `${item.file} duplicates ${previous}`);
    seen.set(item.text, item.file);
  }
});
