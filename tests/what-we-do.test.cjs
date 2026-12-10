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
const pageTitle = html.match(/<title>(.*?)<\\/title>/)?.[1] || '';
const metaDescription = html.match(/<meta name=\"description\" content=\"([^\"]+)\"/)?.[1] || '';
assert.match(pageTitle, /Friendly Calculator: .* Free Online Calculators/);
assert.ok(metaDescription.length >= 120 && metaDescription.length <= 160, 'Search description stays within a concise snippet length.');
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
const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
assert.ok(sitemap.includes('https://friendlycalculator.in/calculator/what-we-do.html'));
assert.ok(!sitemap.includes('https://friendlycalculator.in/calculator/saved-calculations.html'), 'Private saved-calculations page stays out of the sitemap.');
assert.match(html, /\/embed\//);

const conversionScript = fs.readFileSync(path.join(root, 'assets/fc-conversion-events.js'), 'utf8');
const contactHtml = fs.readFileSync(path.join(root, 'calculator/contact.html'), 'utf8');
assert.match(conversionScript, /hs-form-event:on-submission:success/);
assert.match(conversionScript, /generate_lead/);
assert.match(conversionScript, /business_enquiry_click/);
assert.match(conversionScript, /custom_calculator_click/);
assert.doesNotMatch(conversionScript, /getFieldValue|email_address|phone_number/,
  'Conversion events must not send form PII to analytics.');
assert.ok(contactHtml.indexOf('fc-conversion-events.js') < contactHtml.indexOf('hsforms.net/forms/embed'),
  'The HubSpot success listener loads before the embedded form script.');


const whyPage = fs.readFileSync(path.join(root, 'calculator/why-friendly-calculator.html'), 'utf8');
assert.match(whyPage, /<title>Why Choose Friendly Calculator\? \| Free Online Tools<\/title>/);
assert.match(whyPage, /<link rel="canonical" href="https:\/\/friendlycalculator\.in\/calculator\/why-friendly-calculator\.html">/);
assert.match(whyPage, /"@type":"FAQPage"/);
assert.match(whyPage, /Capability comparison: what users need and what we provide/);
assert.match(whyPage, /How we aim to stay ahead/);
assert.doesNotMatch(whyPage, /world'?s #1|world-class|top calculator website|most popular calculator website|trusted by \d+/i,
  'The page must not make unsupported ranking or trust claims.');
const whyLinks = [...whyPage.matchAll(/<a\b[^>]*href="([^"]+)"/g)].map(match => match[1]);
assert.ok(whyLinks.every(url => url.startsWith('/') || url.startsWith('#')),
  'The Why Friendly Calculator page keeps calculator discovery and next steps on-site.');
assert.ok(whyLinks.includes('/calculator/what-we-do.html'));
assert.ok(whyLinks.includes('/custom-calculator/'));
assert.ok(whyLinks.includes('/calculator/business.html'));
assert.ok(html.includes('/calculator/saved-calculations.html'), 'What We Do includes the saved calculations feature.');

console.log('What We Do page and conversion tracking tests passed: ' + total.toLocaleString('en-US') +
  ' published calculator links, canonical metadata, internal routes, ItemList schema and privacy-safe lead events.');
