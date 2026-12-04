#!/usr/bin/env node
'use strict';
/**
 * Rebuild the searchable catalogue from the same publication policy used by
 * the human sitemap, directory, About page and public calculator counts.
 *
 * Thin pages explicitly marked data-quality-pass="thin" remain discoverable
 * in the public catalogue while staying noindex. Other noindex pages,
 * canonical aliases and missing files are excluded from search.
 *
 * Usage: node scripts/merge-search-index.cjs [--check]
 */
const fs = require('node:fs');
const path = require('node:path');
const { publishedCalculatorEntries } = require('./sync-calculator-counts.cjs');

const ROOT = path.resolve(__dirname, '..');
const INDEX = path.join(ROOT, 'assets', 'calculator-search-index.json');
const ADDITIONS = path.join(ROOT, 'assets', 'calculator-search-index-additions.json');
const CHECK = process.argv.includes('--check');

const current = JSON.parse(fs.readFileSync(INDEX, 'utf8'));
const additions = JSON.parse(fs.readFileSync(ADDITIONS, 'utf8'));

if (!Array.isArray(current) || !Array.isArray(additions)) {
  throw new Error('Expected both files to be JSON arrays');
}

const missingPages = [];
for (const entry of additions) {
  if (!entry || typeof entry.name !== 'string' || !entry.name.trim() ||
      typeof entry.url !== 'string' || !entry.url.startsWith('/calculators/') ||
      !entry.url.endsWith('.html') || entry.url.includes('?') ||
      entry.url.includes('#') || entry.url.split('/').includes('..')) {
    throw new Error('Addition must have a valid calculator name and local /calculators/*.html URL');
  }
  const page = path.resolve(ROOT, entry.url.slice(1));
  const calculatorRoot = path.join(ROOT, 'calculators') + path.sep;
  if (!page.startsWith(calculatorRoot) || !fs.existsSync(page) || !fs.statSync(page).isFile()) {
    missingPages.push(entry.url);
  }
}

// This shared policy filters non-thin noindex pages and canonical aliases,
// while retaining approved thin pages in the public search catalogue.
const published = publishedCalculatorEntries();
const publishedRoutes = new Set(published.map(entry => entry.url));
const currentRoutes = new Set(current.map(entry => entry && entry.url).filter(Boolean));
const added = [...publishedRoutes].filter(url => !currentRoutes.has(url));
const removed = [...currentRoutes].filter(url => !publishedRoutes.has(url));
const duplicateEntries = additions.filter(entry => currentRoutes.has(entry.url)).length;

console.log(
  'calculator-search-index: ' + current.length + ' -> ' + published.length +
  ' entries (added ' + added.length + ', removed unpublished/canonical aliases ' + removed.length +
  ', already indexed additions ' + duplicateEntries + ', missing addition pages ' + missingPages.length + ')'
);
if (missingPages.length) {
  console.warn('Skipped additions without an HTML page: ' + missingPages.join(', '));
}

if (CHECK) {
  if (added.length || removed.length || missingPages.length) {
    console.error('Search index differs from the published catalogue. Run node scripts/merge-search-index.cjs');
    process.exitCode = 1;
  } else {
    console.log('Search index matches the published catalogue.');
  }
} else if (added.length || removed.length) {
  fs.writeFileSync(INDEX, JSON.stringify(published, null, 2) + '\n');
}
