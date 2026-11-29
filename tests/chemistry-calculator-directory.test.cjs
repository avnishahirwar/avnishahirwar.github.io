'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {build, chemistryEntries} = require('../scripts/generate-chemistry-calculator-directory.cjs');
const {biologyEntries} = require('../scripts/generate-biology-calculator-directory.cjs');

const root = path.join(__dirname, '..');
const pagePath = path.join(root, 'calculator/chemistry-calculators.html');
const generated = build();

test('chemistry directory covers chemistry-tagged catalogue tools with unique existing destinations', () => {
  const entries = chemistryEntries();
  assert.ok(entries.length >= 100, `expected a broad chemistry directory, got ${entries.length}`);
  assert.equal(new Set(entries.map(entry => entry.url)).size, entries.length, 'directory URLs should be unique');
  for (const entry of entries) {
    assert.ok(fs.existsSync(path.join(root, entry.url.slice(1))), `missing destination: ${entry.url}`);
    assert.ok(generated.includes(`href="${entry.url}"`), `directory omitted ${entry.url}`);
  }
});

test('chemistry directory does not duplicate Biology-directory pages and rejects non-chemistry category matches', () => {
  const chemistryUrls = new Set(chemistryEntries().map(entry => entry.url));
  const biologyUrls = new Set(biologyEntries().map(entry => entry.url));
  for (const url of chemistryUrls) assert.ok(!biologyUrls.has(url), `directory overlaps Biology at ${url}`);
  for (const url of [
    '/calculators/allele-frequency-calculator.html',
    '/calculators/dna-concentration-calculator.html',
    '/calculators/cell-dilution-calculator.html',
    '/calculators/cow-gestation-calculator.html',
    '/calculators/acid-base-calculator.html',
    '/calculators/arterial-blood-ph-calculator.html',
    '/calculators/protein-molecular-weight-calculator.html'
  ]) assert.ok(!chemistryUrls.has(url), `unexpected Biology or clinical false positive ${url}`);
});

test('chemistry topic coverage includes core chemistry, process and analytical tools', () => {
  const urls = new Set(chemistryEntries().map(entry => entry.url));
  for (const url of [
    '/calculators/net-ionic-equation-calculator.html',
    '/calculators/electron-configuration-calculator.html',
    '/calculators/atom-economy-calculator.html',
    '/calculators/molarity-calculator.html',
    '/calculators/ph-calculator.html',
    '/calculators/nernst-equation-calculator.html',
    '/calculators/beer-lambert-law-calculator.html',
    '/calculators/chemical-oxygen-demand-calculator.html',
    '/calculators/water-hardness-calculator.html'
  ]) assert.ok(urls.has(url), `missing chemistry route ${url}`);
});

test('checked-in chemistry directory is reproducible and has labelled live search, subcategories and scope cautions', () => {
  assert.equal(fs.readFileSync(pagePath, 'utf8'), generated);
  assert.match(generated, /<link rel="canonical" href="https:\/\/friendlycalculator\.in\/calculator\/chemistry-calculators\.html">/);
  assert.match(generated, /<label id="chem-search-label" for="chem-search-input">Search chemistry calculators<\/label>/);
  assert.match(generated, /role="status" aria-live="polite"/);
  assert.match(generated, /Atoms, periodic trends &amp; chemical bonding/);
  assert.match(generated, /Solutions, concentration &amp; acid–base chemistry/);
  assert.match(generated, /Electrochemistry, materials &amp; crystallography/);
  assert.match(generated, /not a claim to include every chemistry calculator worldwide/);
  assert.match(generated, /No calculators match that search/);
});

test('all-calculator directory and both sitemap files link to the chemistry directory', () => {
  const siteDirectory = fs.readFileSync(path.join(root, 'calculator/site-directory.html'), 'utf8');
  assert.match(siteDirectory, /href="\/calculator\/chemistry-calculators\.html"/);
  for (const sitemapFile of ['sitemap.xml', 'sitemap-en.xml']) {
    const sitemap = fs.readFileSync(path.join(root, sitemapFile), 'utf8');
    assert.ok(sitemap.includes('https://friendlycalculator.in/calculator/chemistry-calculators.html'), `${sitemapFile} is missing the chemistry directory`);
  }
});


test('actual yield page explains stoichiometric basis, same-unit formula, worked example and source', () => {
  const html = fs.readFileSync(path.join(root, 'calculators/actual-yield-calculator.html'), 'utf8');
  assert.match(html, /Percent yield \(%\) = \(actual yield ÷ theoretical yield\) × 100/);
  assert.match(html, /theoretical yield = 10\.0 g; actual yield = 8\.0 g/);
  assert.match(html, /percent yield = 80%/);
  assert.match(html, /balanced chemical equation and the limiting reactant/);
  assert.match(html, /grams \\(g\\) only/);
  assert.match(html, /https:\/\/openstax\.org\/books\/chemistry-2e\/pages\/4-4-reaction-yields/);
  assert.match(html, /href="\/calculators\/molar-mass-calculator\.html"/);
  assert.match(html, /href="\/calculators\/empirical-formula-calculator\.html"/);
  assert.match(html, /id="actual" name="actual" type="number" step="any" value="8"/);
});


test('Arrhenius calculator explains parameter units, temperature assumptions and a reproducible example', () => {
  const html = fs.readFileSync(path.join(root, 'calculators/arrhenius-equation-calculator.html'), 'utf8');
  assert.match(html, /k = A × exp\[−Ea \/ \(R × T\)\]/);
  assert.match(html, /A = 1\.00 × 10⁶ s⁻¹, Ea = 50\.0 kJ\/mol and T = 300\.0 K/);
  assert.match(html, /k ≈ 1\.97 × 10⁻³ s⁻¹/);
  assert.match(html, /same units as A/);
  assert.match(html, /https:\/\/openstax\.org\/books\/chemistry-2e\/pages\/12-5-collision-theory/);
  assert.match(html, /non-Arrhenius behaviour/);
});


test('Boiling Point Calculator explains Antoine units, water coefficient range and worked example', () => {
  const html = fs.readFileSync(path.join(root, 'calculators/boiling-point-calculator.html'), 'utf8');
  assert.ok(html.includes('log₁₀(P<sub>sat</sub>) = A − B / (T + C)'));
  assert.ok(html.includes('T = B / (A − log₁₀(P)) − C'));
  assert.ok(html.includes('Absolute external pressure P (mmHg)'));
  assert.ok(html.includes('Antoine coefficient B (°C)'));
  assert.ok(html.includes('Antoine coefficient C (°C)'));
  assert.ok(html.includes('A = 8.07131, B = 1730.63, C = 233.426 and P = 760 mmHg'));
  assert.ok(html.includes('T ≈ 99.997 °C, or about 100.0 °C'));
  assert.ok(html.includes('1–100 °C'));
  assert.ok(html.includes('pure liquid in vapour–liquid equilibrium'));
  assert.ok(html.includes('absolute pressure'));
  assert.ok(html.includes('DECHEMA Chemistry Data Series'));
  assert.ok(html.includes('https://www.docenti.unina.it/webdocenti-be/allegati/materiale-didattico/66546'));
  assert.ok(html.includes('Updated: 29 November 2026'));
  const schemaDescription = '"description":"Estimate a pure liquid\'s boiling temperature at an absolute pressure using the Antoine equation. Includes water coefficients, a worked example and model limits."';
  assert.equal(html.split(schemaDescription).length - 1, 2);
  const waterAtStandardPressure = 1730.63 / (8.07131 - Math.log10(760)) - 233.426;
  assert.ok(Math.abs(waterAtStandardPressure - 100) < 0.01);
});


test('generated calculator directory surfaces the specific boiling-point model description', () => {
  const directory = fs.readFileSync(path.join(root, 'calculator/site-directory.html'), 'utf8');
  const cardStart = directory.indexOf('<a class="card" href="/calculators/boiling-point-calculator.html"');
  assert.notEqual(cardStart, -1, 'Boiling Point Calculator must remain in the generated directory');
  const cardEnd = directory.indexOf('</a>', cardStart);
  assert.notEqual(cardEnd, -1, 'Boiling Point Calculator directory card must close');
  const card = directory.slice(cardStart, cardEnd + 4);
  assert.match(card, /antoine equation/i);
  assert.match(card, /absolute pressure/i);
  assert.match(card, /water coefficients/i);
  assert.match(card, /worked example/i);
  assert.match(card, /model limits/i);
});
