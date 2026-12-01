'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const reportFiles = [
  'research/plfs-labour-force-participation-2025.html',
  'research/plfs-youth-unemployment-2025.html',
  'research/plfs-employment-structure-wages-2025.html',
  'research/india-manufacturing-growth-asi-2024-25.html',
  'research/india-manufacturing-state-gva-shares-asi-2024-25.html',
  'research/india-factory-capital-size-output-asi-2024-25.html',
  'research/india-inflation-cpi-food-vs-headline-october-2026.html',
  'research/india-horticulture-production-2025-26.html',
  'research/india-school-education-indicators-udise-2024-25.html',
  'research/india-banking-deposits-credit-asset-quality-2024-25.html',
  'research/india-insurance-penetration-density-premiums-2024-25.html',
];

function read(relative) {
  return fs.readFileSync(path.join(ROOT, relative), 'utf8');
}

test('research hub links every published data report and the methodology', () => {
  const hub = read('research/index.html');
  for (const report of reportFiles) {
    const href = '/' + report;
    assert.ok(hub.includes(href), 'Missing research hub link: ' + href);
  }
  assert.match(hub, /href="\/research\/methodology\.html"/);
});

test('each report has unique canonical metadata, social preview and shared site shell', () => {
  const canonicals = new Set();
  for (const relative of reportFiles) {
    const html = read(relative);
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/i);
    assert.ok(canonical, relative + ' needs a canonical URL');
    assert.ok(!canonicals.has(canonical[1]), 'Duplicate canonical URL: ' + canonical[1]);
    canonicals.add(canonical[1]);
    assert.match(html, /<meta name="description" content="[^"]+"/i, relative + ' needs a description');
    assert.match(html, /<meta property="og:title" content="[^"]+"/i, relative + ' needs OG title');
    assert.match(html, /<meta property="og:image" content="https:\/\/friendlycalculator\.in\//i);
    assert.match(html, /<meta name="twitter:card" content="summary_large_image"/i);
    assert.match(html, /<link rel="stylesheet" href="\/assets\/site-shell\.css"/i);
    assert.match(html, /<link rel="stylesheet" href="\/research\/research\.css"/i);
    assert.match(html, /<script\b(?=[^>]*\bsrc="\/assets\/site-shell\.js(?:\?[^\"]*)?")(?=[^>]*\bdefer\b)[^>]*><\/script>/i);
    assert.match(html, /<a href="https?:\/\//i, relative + ' needs an external source citation');
    assert.doesNotMatch(html, /name="robots" content="[^"]*noindex/i);
  }
});

test('source extracts contain expected official indicators and are linked from the hub', () => {
  const hub = read('research/index.html');
  const plfs = read('research/data/plfs-2025.csv');
  const asi = read('research/data/asi-2024-25.csv');
  const cpi = read('research/data/cpi-october-2026.csv');
  const horticulture = read('research/data/horticulture-2025-26.csv');
  const udise = read('research/data/udise-2024-25.csv');
  for (const file of ['plfs-2025.csv', 'asi-2024-25.csv', 'cpi-october-2026.csv', 'horticulture-2025-26.csv', 'udise-2024-25.csv', 'banking-2024-25.csv', 'insurance-2024-25.csv']) {
    assert.ok(hub.includes('/research/data/' + file), 'Missing CSV hub link: ' + file);
  }
  assert.match(plfs, /LFPR,15 years and above,usual status ps\+ss,All India,2025,59\.3,percent/);
  assert.match(plfs, /Youth unemployment,15-29 years,usual status ps\+ss,Urban,2025,13\.6,percent/);
  assert.match(plfs, /Self-employed share,all workers,usual status ps\+ss,All India,2023,58\.2,percent/);
  assert.match(plfs, /Self-employed share,all workers,usual status ps\+ss,All India,2025,56\.2,percent/);
  assert.match(plfs, /Regular wage\/salaried share,all workers,usual status ps\+ss,All India,2025,23\.6,percent/);
  assert.match(asi, /Gross Value Added,All India,2024-25,2694\.2,thousand crore,9\.59 percent growth/);
  assert.match(asi, /GVA share,Tamil Nadu,2024-25,10\.90,percent/);
  assert.match(cpi, /CPI general inflation,Combined,October 2026,6\.09,percent,Provisional/);
  assert.match(cpi, /Consumer Food Price Index inflation,Combined,October 2026,8\.94,percent,Provisional/);
  assert.match(horticulture, /Total horticulture production,All India,2025-26,3869\.15,lakh_tonnes,third_advance_estimate/);
  assert.match(horticulture, /Potato production,All India,2025-26,655\.70,lakh_tonnes/);
  assert.match(udise, /Dropout rate,Secondary,13\.8,10\.9,8\.2,percent/);
  assert.match(udise, /Internet access,All schools,49\.7,53\.9,63\.5,percent/);
  const banking = read('research/data/banking-2024-25.csv');
  const insurance = read('research/data/insurance-2024-25.csv');
  assert.match(banking, /PSB,Total deposits,2024-25,14196270,INR_crore/);
  assert.match(banking, /PVB,Total deposits,2024-25,8502193,INR_crore/);
  assert.match(banking, /PSB,Gross NPA ratio,2024-25,2\.60,percent/);
  assert.match(insurance, /Insurance penetration,2024-25,3\.7,percent_of_GDP/);
  assert.match(insurance, /Insurance density,2024-25,97,USD_per_capita/);
  assert.match(insurance, /Public-sector insurance companies premium,2024-25,638970,INR_crore/);

});

test('published report arithmetic is shown as percentage-point comparisons', () => {
  const plfs = read('research/plfs-labour-force-participation-2025.html');
  const youth = read('research/plfs-youth-unemployment-2025.html');
  const asi = read('research/india-manufacturing-state-gva-shares-asi-2024-25.html');
  const cpi = read('research/india-inflation-cpi-food-vs-headline-october-2026.html');
  assert.match(plfs, /39\.1 percentage points/);
  assert.match(youth, /5\.3 percentage points/);
  assert.match(asi, /54\.87%/);
  assert.match(cpi, /2\.85 percentage points/);
});

test('all original research pages are included in the generated canonical sitemap', () => {
  const sitemap = read('sitemap.xml');
  const urls = [
    'https://friendlycalculator.in/research/',
    'https://friendlycalculator.in/research/methodology.html',
    ...reportFiles.map(relative => 'https://friendlycalculator.in/' + relative),
  ];
  for (const url of urls) {
    assert.ok(sitemap.includes('<loc>' + url + '</loc>'), 'Research page missing from sitemap: ' + url);
  }
});
