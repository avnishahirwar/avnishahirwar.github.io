'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('homepage exposes consistent Organization, WebSite and WebPage entities', () => {
  const open = '<script type="application/ld+json">';
  const close = '</script>';
  const start = html.indexOf(open);
  assert.notEqual(start, -1, 'homepage JSON-LD script exists');
  const end = html.indexOf(close, start);
  assert.notEqual(end, -1, 'homepage JSON-LD script closes');
  assert.equal(html.indexOf(open, start + open.length), -1, 'one consolidated JSON-LD graph');
  const graph = JSON.parse(html.slice(start + open.length, end));
  assert.equal(graph['@context'], 'https://schema.org');
  assert.ok(Array.isArray(graph['@graph']));
  const organization = graph['@graph'].find((item) => item['@type'] === 'Organization');
  const website = graph['@graph'].find((item) => item['@type'] === 'WebSite');
  const webpage = graph['@graph'].find((item) => item['@type'] === 'WebPage');
  assert.ok(organization && website && webpage, 'all three entity types exist');
  assert.equal(organization['@id'], 'https://friendlycalculator.in/#organization');
  assert.equal(organization.url, 'https://friendlycalculator.in/');
  assert.equal(website['@id'], 'https://friendlycalculator.in/#website');
  assert.equal(website.publisher['@id'], organization['@id']);
  assert.equal(webpage.isPartOf['@id'], website['@id']);
  assert.equal(webpage.about['@id'], organization['@id']);
  assert.match(JSON.stringify(organization.areaServed), /India/);
  assert.match(JSON.stringify(organization.areaServed), /Worldwide/);
});

test('homepage title and description accurately describe India and global coverage', () => {
  assert.match(html, /<title>Free Online Calculators for India &amp; Worldwide \| Friendly Calculator<\/title>/);
  assert.match(html, /2,461 free online calculators for India and worldwide/);
});
