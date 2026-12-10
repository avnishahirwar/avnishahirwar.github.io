'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { catalogueStats } = require('../scripts/sync-calculator-counts.cjs');

const root = path.resolve(__dirname, '..');
const target = path.join(root, 'calculator', 'what-we-do.html');
const html = fs.readFileSync(target, 'utf8');
const {total, entries} = catalogueStats();

assert.match(html, /<link rel="canonical" href="https:\/\/friendlycalculator\.in\/calculator\/what-we-do\.html">/);
assert.match(html, /<meta name="robots" content="index,follow,max-image-preview:large">/);
assert.match(html, /What can you do with Friendly Calculator\?/);
assert.match(html, new RegExp(total.toLocaleString('en-US') + ' published calculator pages'));
assert.equal((html.match(/class="tool-card"/g) || []).length, entries.length,
  'The generated page lists every published catalogue entry exactly once.');

for (const entry of entries) {
  assert.ok(html.includes('href="' + entry.url + '"'),
    'Missing catalogue link: ' + entry.url);
}

const schemaMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
assert.ok(schemaMatch, 'CollectionPage and ItemList structured data are present.');
const schema = JSON.parse(schemaMatch[1]);
const itemList = schema['@graph'].find(item => item['@type'] === 'ItemList');
assert.ok(itemList, 'ItemList schema is present.');
assert.equal(itemList.numberOfItems, total);
assert.ok(itemList.itemListElement.length > 0 && itemList.itemListElement.length <= 100,
  'ItemList includes a bounded sample while the full catalogue remains linked in HTML.');

const cards = [...html.matchAll(/<a class="tool-card" href="([^"]+)"/g)].map(match => match[1]);
assert.ok(cards.every(url => url.startsWith('/') && !url.startsWith('//')),
  'Calculator cards use internal canonical routes.');
assert.match(html, /\/custom-calculator\//);
assert.match(html, /\/calculator\/business\.html/);
assert.match(html, /\/developers\//);
assert.match(html, /\/embed\//);

console.log('What We Do page test passed: ' + total.toLocaleString('en-US') +
  ' published calculator links, canonical metadata, internal routes and ItemList schema.');
