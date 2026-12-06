const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { tools } = require('../scripts/generate-subtools.cjs');

const root = path.resolve(__dirname, '..');
const dir = path.join(root, 'calculators', 'sub-tools');

test('registry generates every declared sub-tool page', () => {
  assert.equal(fs.readdirSync(dir).filter(name => name.endsWith('.html')).length, tools.length);
  for (const tool of tools) {
    const file = path.join(dir, tool.slug + '.html');
    assert.ok(fs.existsSync(file), tool.slug);
    const html = fs.readFileSync(file, 'utf8');
    assert.match(html, new RegExp(`<h1>${tool.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</h1>`));
    assert.match(html, /rel="canonical"/);
    assert.match(html, /hreflang="en"/);
    assert.match(html, /hreflang="x-default"/);
    assert.match(html, /application\/ld\+json/);
    assert.match(html, /id="subtool-form"/);
  }
});

test('sub-tool directory links to every registry entry', () => {
  const html = fs.readFileSync(path.join(root, 'calculator', 'sub-tools.html'), 'utf8');
  for (const tool of tools) assert.match(html, new RegExp(`/calculators/sub-tools/${tool.slug}\.html`));
});

test('finance hub links to focused sub-tools', () => {
  const html = fs.readFileSync(path.join(root, 'calculator', 'finance-calculators.html'), 'utf8');
  assert.match(html, /href="\/calculator\/sub-tools\.html"/);
});
