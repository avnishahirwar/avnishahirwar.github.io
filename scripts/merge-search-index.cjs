#!/usr/bin/env node
'use strict';

/**
 * Build the browser's internal search index from the approved 3,129-route
 * curated catalogue. A page-level noindex directive controls external search
 * engines; it does not remove an otherwise curated tool from site navigation.
 * Incomplete shells are separately noindexed by noindex-incomplete-calculators.cjs.
 * Usage: node scripts/merge-search-index.cjs [--check]
 */
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const INDEX = path.join(ROOT, 'assets', 'calculator-search-index.json');
const CHECK = process.argv.includes('--check');
const {publishedCalculatorEntries} = require('./sync-calculator-counts.cjs');

const current = JSON.parse(fs.readFileSync(INDEX, 'utf8'));
const additionsPath = path.join(ROOT, 'assets', 'calculator-search-index-additions.json');
const additions = fs.existsSync(additionsPath) ? JSON.parse(fs.readFileSync(additionsPath, 'utf8')) : [];
if (!Array.isArray(current) || !Array.isArray(additions)) throw new Error('Expected calculator search-index files to be JSON arrays');

const entries = publishedCalculatorEntries();
const urls = entries.map(item => item.url);
if (entries.length !== 3129 || new Set(urls).size !== 3129) {
  throw new Error('Expected exactly 3,129 unique curated calculator routes; found ' + entries.length);
}
const curated = entries.map(item => ({
  name: item.name,
  url: item.url,
  category: item.category || 'Everyday Life',
  keywords: item.keywords || item.name.toLowerCase(),
  description: item.description || item.name + ' calculator'
}));
const internationalPaths = [
  '/international/vat-calculator.html',
  '/international/uk-student-loan-calculator.html',
  '/international/us-home-affordability-calculator.html'
];
const preservedInternational = internationalPaths.map(url => [...current, ...additions].find(item => item && item.url === url)).filter(Boolean);
const salaryBreakup = {
  name: 'Salary Breakup Calculator India',
  url: '/calculators/salary-breakup-calculator.html',
  category: 'Tax, Salary & Payroll',
  keywords: 'salary breakup calculator india in hand salary CTC basic HRA allowances PF gratuity deductions take home',
  description: 'Calculate monthly salary breakup in India: basic pay, HRA, allowances, PF, gratuity, deductions, take-home salary and annual CTC with this free calculator.'
};
const supplementary = [...preservedInternational, salaryBreakup];
const next = [...curated, ...supplementary].sort((a, b) => a.name.localeCompare(b.name, 'en'));
const same = JSON.stringify(current) === JSON.stringify(next);
console.log('calculator-search-index: ' + current.length + ' -> ' + next.length +
  ' entries (' + curated.length + ' curated calculators plus ' + preservedInternational.length + ' selected international tools and one supplementary salary-breakup tool; ' +
  (same ? 'already current' : 'rebuild required') + ')');
if (CHECK) {
  if (!same) process.exitCode = 1;
} else if (!same) {
  fs.writeFileSync(INDEX, JSON.stringify(next, null, 2) + '\n');
}
