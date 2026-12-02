#!/usr/bin/env node
'use strict';
/**
 * Merge pending additions into assets/calculator-search-index.json.
 * The committed additions file is retained as source history; this script is
 * deterministic and idempotent, and only indexes calculator pages that exist.
 * Usage: node scripts/merge-search-index.cjs [--check]
 */
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const INDEX = path.join(ROOT, 'assets', 'calculator-search-index.json');
const ADDITIONS = path.join(ROOT, 'assets', 'calculator-search-index-additions.json');
const CHECK = process.argv.includes('--check');

// Rural quality-review pages, the Investment Calculator and the noindex Atom
// Calculator are deliberately excluded from on-site search until their content
// review is complete. Other approved chemistry pages remain searchable while
// noindex; sitemap and curated-directory policy is handled separately.
const SEARCH_EXCLUDED_URLS = new Set([
  '/calculators/crop-cost-profit-calculator.html',
  '/calculators/kcc-interest-calculator.html',
  '/calculators/livestock-cost-profit-calculator.html',
  '/calculators/crop-yield-sale-value-calculator.html',
  '/calculators/pm-kisan-eligibility-checker.html',
  '/calculators/ayushman-bharat-eligibility-checker.html',
  '/calculators/apy-eligibility-pension-planner.html',
  '/calculators/pmay-eligibility-checker.html',
  '/calculators/mudra-loan-category-emi-calculator.html',
  '/calculators/mp-ladli-behna-eligibility-checker.html',
  '/calculators/job-change-take-home-salary-calculator.html',
  '/calculators/first-job-salary-calculator.html',
  '/calculators/investment-calculator.html',
  '/calculators/atom-calculator.html'
]);

const index = JSON.parse(fs.readFileSync(INDEX, 'utf8'));
const additions = JSON.parse(fs.readFileSync(ADDITIONS, 'utf8'));

if (!Array.isArray(index) || !Array.isArray(additions)) {
  throw new Error('Expected both files to be JSON arrays');
}

const initialIndexCount = index.length;
const retainedIndex = index.filter(entry => !SEARCH_EXCLUDED_URLS.has(entry && entry.url));
const removed = initialIndexCount - retainedIndex.length;
index.splice(0, index.length, ...retainedIndex);
const existing = new Set(index.map((entry) => entry && entry.url).filter(Boolean));
const missingPages = [];
let added = 0;
let duplicateEntries = 0;
let skippedExcluded = 0;

for (const entry of additions) {
  if (entry && SEARCH_EXCLUDED_URLS.has(entry.url)) {
    skippedExcluded += 1;
    continue;
  }
  if (!entry || typeof entry.name !== 'string' || !entry.name.trim() ||
      typeof entry.url !== 'string' || !entry.url.startsWith('/calculators/') ||
      !entry.url.endsWith('.html') || entry.url.includes('?') ||
      entry.url.includes('#') || entry.url.split('/').includes('..')) {
    throw new Error('Addition must have a valid calculator name and local /calculators/*.html URL');
  }

  if (existing.has(entry.url)) {
    duplicateEntries += 1;
    continue;
  }

  const page = path.resolve(ROOT, entry.url.slice(1));
  const calculatorRoot = path.join(ROOT, 'calculators') + path.sep;
  if (!page.startsWith(calculatorRoot) || !fs.existsSync(page) || !fs.statSync(page).isFile()) {
    missingPages.push(entry.url);
    continue;
  }

  index.push({
    name: entry.name.trim(),
    url: entry.url,
    category: entry.category || 'Everyday Life',
    keywords: entry.keywords || entry.name.toLowerCase(),
    description: entry.description || ''
  });
  existing.add(entry.url);
  added += 1;
}

if (missingPages.length) {
  console.warn('Skipped ' + missingPages.length + ' addition(s) without a published HTML page: ' + missingPages.join(', '));
}

console.log(
  'calculator-search-index: ' + initialIndexCount + ' -> ' + index.length +
  ' entries (added ' + added + ', removed excluded pages ' + removed +
  ', already indexed ' + duplicateEntries + ', skipped excluded additions ' + skippedExcluded +
  ', missing page ' + missingPages.length + ')'
);

if (CHECK) {
  if (added === 0 && missingPages.length === 0) {
    console.log('Search index is already up to date.');
  }
  process.exit(0);
}

if (added > 0 || removed > 0) {
  fs.writeFileSync(INDEX, JSON.stringify(index, null, 2) + '\n');
}
