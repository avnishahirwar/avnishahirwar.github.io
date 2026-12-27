const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('public marketplace listing page has unique SEO metadata and canonical URL', () => {
  const html = read('marketplace/index.html');
  assert.match(html, /<title>Friendly Calculator — One Calm Place for Everyday Calculations<\/title>/);
  assert.match(html, /<meta name="description" content="[^"]{80,}"/);
  assert.match(html, /<link rel="canonical" href="https:\/\/friendlycalculator\.in\/marketplace\/">/);
  assert.match(html, /property="og:image" content="https:\/\/friendlycalculator\.in\/assets\/og-friendly-calculator\.png"/);
  assert.match(html, /<html lang="en">/);
});

test('public marketplace listing page exposes factual product schema and trust links', () => {
  const html = read('marketplace/index.html');
  assert.match(html, /"@type":"SoftwareApplication"/);
  assert.match(html, /"applicationCategory":"EducationalApplication"/);
  assert.match(html, /"isAccessibleForFree":true/);
  assert.match(html, /href="\/privacy-policy\.html"/);
  assert.match(html, /href="\/calculator\/disclaimer\.html"/);
  assert.match(html, /href="\/calculator\/contact\.html"/);
  assert.match(html, /href="\/calculator\/api\.html"/);
});

test('integrations directory links to the listing page', () => {
  assert.match(read('integrations/index.html'), /href="\/marketplace\/">Product listing page<\/a>/);
});

test('submission kit avoids unsupported API coverage claims', () => {
  const doc = read('docs/product-hunt-listing.md');
  assert.match(doc, /do not claim every calculator is available through the API or MCP server/i);
  assert.match(doc, /https:\/\/friendlycalculator\.in\/marketplace\//);
});
