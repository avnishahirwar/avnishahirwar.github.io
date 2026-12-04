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

test('AI integration guide references the same canonical publisher and website entities', () => {
  const guide = fs.readFileSync(path.join(__dirname, '..', 'calculator', 'ai-integration.html'), 'utf8');
  const open = '<script type="application/ld+json">';
  const close = '</script>';
  const start = guide.indexOf(open);
  assert.notEqual(start, -1);
  const end = guide.indexOf(close, start);
  assert.notEqual(end, -1);
  const graph = JSON.parse(guide.slice(start + open.length, end));
  const organization = graph['@graph'].find((item) => item['@type'] === 'Organization');
  const website = graph['@graph'].find((item) => item['@type'] === 'WebSite');
  const webpage = graph['@graph'].find((item) => item['@type'] === 'WebPage');
  assert.equal(organization['@id'], 'https://friendlycalculator.in/#organization');
  assert.equal(website['@id'], 'https://friendlycalculator.in/#website');
  assert.equal(website.publisher['@id'], organization['@id']);
  assert.equal(webpage.isPartOf['@id'], website['@id']);
  assert.equal(webpage.about['@id'], organization['@id']);
});


test('homepage uses curated labels rather than unsupported popularity rankings', () => {
  assert.match(html, /Featured 20 Calculators in India/);
  assert.match(html, /A curated selection of useful calculators/);
  assert.match(html, /Featured 20 Calculators Worldwide/);
  assert.match(html, /Featured calculators worldwide/);
  assert.match(html, /Quick access to frequently featured calculators/);
  assert.doesNotMatch(html, /Top 20 Calculators in India|Top 20 Calculators in the World|Indians use most|people use most often|All top 20/);
});
