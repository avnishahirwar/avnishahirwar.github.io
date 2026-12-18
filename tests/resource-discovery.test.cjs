const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const requiredLinks = {
  'index.html': [
    '/integrations/', '/extension/', '/calculator/api.html', '/rss.xml',
    '/calculators/mca-calculator.html'
  ],
  'hi/index.html': [
    '/hi/integrations/', '/hi/extension/', '/hi/calculator/api.html', '/rss.xml',
    '/hi/calculators/mca-calculator.html'
  ],
  'integrations/index.html': [
    '/calculators/mca-calculator.html', '/hi/calculators/mca-calculator.html',
    '/rss.xml', '/news/rss.xml', '/calculator/api.html', '/extension/'
  ],
  'hi/integrations/index.html': [
    '/hi/calculators/mca-calculator.html', '/calculators/mca-calculator.html',
    '/rss.xml', '/news/rss.xml', '/hi/calculator/api.html', '/hi/extension/'
  ]
};

test('public resource hubs expose crawlable extension, API, RSS and MCA links', () => {
  for (const [relative, links] of Object.entries(requiredLinks)) {
    const html = fs.readFileSync(path.join(root, relative), 'utf8');
    assert.doesNotMatch(html, /<meta[^>]+name=["']robots["'][^>]+content=["'][^"']*noindex/i, relative);
    for (const link of links) assert.match(html, new RegExp(link.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), `${relative} missing ${link}`);
  }
});

test('English and Hindi homepages advertise RSS discovery metadata', () => {
  for (const relative of ['index.html', 'hi/index.html']) {
    const html = fs.readFileSync(path.join(root, relative), 'utf8');
    assert.match(html, /rel=["']alternate["'][^>]+type=["']application\/rss\+xml["']/i, relative);
    assert.match(html, /fc-resource-hub/, relative);
  }
});
