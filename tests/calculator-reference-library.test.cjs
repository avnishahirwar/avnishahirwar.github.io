'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const HUB = path.join(ROOT, 'calculator-library', 'index.html');
const CSS = path.join(ROOT, 'assets', 'calculator-reference-library.css');

const pages = [
  ['calculators/bmi-calculator.html', ['www.cdc.gov/bmi/adult-calculator', 'www.cdc.gov/growth-chart-training', 'www.nhs.uk/health-assessment-tools']],
  ['calculators/compound-interest-calculator.html', ['www.investor.gov/financial-tools-calculators', 'openstax.org/higher-education']],
  ['calculators/compound-interest-rate-calculator.html', ['www.investor.gov/financial-tools-calculators', 'openstax.org/higher-education']],
  ['calculators/cagr-calculator.html', ['www.investor.gov/financial-tools-calculators', 'openstax.org/higher-education']],
  ['calculators/percentage-calculator.html', ['openstax.org/books/contemporary-mathematics/pages/6-1-understanding-percent']],
  ['calculators/average-calculator.html', ['openstax.org/books/introductory-statistics-2e/pages/2-5-measures-of-the-center']],
  ['calculators/mean-calculator.html', ['openstax.org/books/introductory-statistics-2e/pages/2-5-measures-of-the-center']],
  ['calculators/descriptive-statistics-calculator.html', ['openstax.org/books/introductory-statistics-2e/pages/2-5-measures-of-the-center', 'www.itl.nist.gov/div898/handbook']],
  ['calculators/standard-deviation-calculator.html', ['openstax.org/books/introductory-statistics-2e/pages/2-7-measures-of-the-spread', 'www.itl.nist.gov/div898/handbook']],
  ['calculators/area-converter.html', ['www.bipm.org/en/si-brochure-9', 'www.nist.gov/pml/owm/metric-si/unit-conversion']],
  ['calculators/weight-converter.html', ['www.bipm.org/en/si-brochure-9', 'www.nist.gov/pml/owm/metric-si/unit-conversion']],
  ['calculators/electricity-bill-calculator.html', ['www.eia.gov/energyexplained/electricity/measuring-electricity.php', 'www.nist.gov/pml/owm/metric-si/unit-conversion']],
  ['calculators/income-tax-calculator.html', ['www.incometax.gov.in/iec/foportal/income-tax-calculator', 'friendlycalculator.in/international/government-calculators.html']],
  ['calculators/gst-calculator.html', ['cbic-gst.gov.in/hindi/gst-goods-services-rates.html', 'www.gst.gov.in']],
  ['calculators/area-of-a-circle-calculator.html', ['openstax.org/books/contemporary-mathematics/pages/10-6-area', 'www.bipm.org/en/si-brochure-9']],
  ['calculators/cylinder-volume-calculator.html', ['openstax.org/books/college-physics-2e', 'www.bipm.org/en/si-brochure-9']],
  ['calculators/density-calculator.html', ['openstax.org/books/college-physics-2e/pages/11-2-density', 'www.nist.gov/pml/owm/metric-si/unit-conversion']],
  ['calculators/acceleration-using-force-and-mass-calculator.html', ['openstax.org/books/college-physics-2e/pages/4-3-newtons-second-law-of-motion-concept-of-a-system']],
  ['calculators/correlation-coefficient-calculator.html', ['openstax.org/books/introductory-statistics-2e/pages/12-3-the-regression-equation']],
  ['calculators/combination-calculator.html', ['openstax.org/books/algebra-and-trigonometry-2e/pages/13-5-counting-principles']],
  ['calculators/conditional-probability-calculator.html', ['openstax.org/books/introductory-statistics-2e/pages/3-1-terminology', 'openstax.org/books/introductory-statistics-2e/pages/3-3-two-basic-rules-of-probability']]
];

test('global calculator reference hub is canonical, indexable and grouped by subject', () => {
  const html = fs.readFileSync(HUB, 'utf8');
  assert.match(html, /<title>Calculator Knowledge Library/);
  assert.match(html, /<link rel="canonical" href="https:\/\/friendlycalculator\.in\/calculator-library\/">/);
  assert.match(html, /name="robots" content="index,follow/);
  for (const section of ['measurement-units', 'mathematics-statistics', 'finance-interest', 'tax-government', 'health-methods', 'energy-engineering', 'geometry-mensuration', 'physics-engineering', 'probability-combinatorics']) {
    assert.match(html, new RegExp('id="' + section + '"'));
  }
  for (const label of ['BIPM', 'NIST', 'OpenStax', 'Income Tax Department', 'CBIC', 'CDC', 'EIA']) {
    assert.ok(html.includes(label), 'Reference hub should include ' + label);
  }
  assert.match(html, /not a claim to contain every library or publication in the world/i);
  assert.match(html, /do not copy entire books, articles, databases/i);
});

test('shared reference-library stylesheet exists and defines a responsive section', () => {
  const css = fs.readFileSync(CSS, 'utf8');
  assert.match(css, /\.fc-reference-library/);
  assert.match(css, /@media/);
});

test('relevant calculator pages contain one source panel and link to the global library', () => {
  for (const [relative, expected] of pages) {
    const html = fs.readFileSync(path.join(ROOT, relative), 'utf8');
    const matches = html.match(/id="fc-reference-library"/g) || [];
    assert.equal(matches.length, 1, relative + ' should contain exactly one source panel');
    assert.match(html, /href="\/assets\/calculator-reference-library\.css"/, relative + ' should load reference styles');
    assert.match(html, /href="\/calculator-library\/"[^>]*>Explore the Calculator Knowledge Library<\/a>/, relative + ' should link to the global reference hub');
    for (const source of expected) assert.ok(html.includes(source), relative + ' missing source ' + source);
  }
});

test('reference panel outbound links use safe new-tab attributes', () => {
  for (const [relative] of pages) {
    const html = fs.readFileSync(path.join(ROOT, relative), 'utf8');
    const panel = html.match(/<section id="fc-reference-library"[\s\S]*?<\/section>/)?.[0] || '';
    assert.ok(panel, relative + ' source panel should exist');
    const links = [...panel.matchAll(/<a\b([^>]*)>/g)];
    assert.ok(links.length >= 2, relative + ' should have source links');
    const externalLinks = links.filter(([, attrs]) => /href="https:\/\//.test(attrs));
    assert.ok(externalLinks.length >= 1, relative + ' should include HTTPS references');
    for (const [, attrs] of externalLinks) {
      assert.match(attrs, /target="_blank"/, relative + ' source links should open separately');
      assert.match(attrs, /rel="noopener noreferrer"/, relative + ' source links must be safe');
    }
  }
});

test('reference hub is discoverable in the generated canonical sitemap', () => {
  const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
  assert.ok(sitemap.includes('<loc>https://friendlycalculator.in/calculator-library/</loc>'));
});
