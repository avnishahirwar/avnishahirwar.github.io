#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { catalogueStats } = require('./sync-calculator-counts.cjs');

const ROOT = path.resolve(__dirname, '..');
const INDEX_FILES = [
  path.join(ROOT, 'assets/calculator-search-index.json'),
  path.join(ROOT, 'assets/calculator-search-index-additions.json')
];

function readIndexFiles() {
  return INDEX_FILES.flatMap(file => fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : []);
}

function normalizeRoute(value) {
  try {
    const url = new URL(String(value || ''), 'https://friendlycalculator.in');
    if (url.origin !== 'https://friendlycalculator.in' || url.search || url.hash) return null;
    return url.pathname.replace(/\\/+/g, '/').replace(/\\/$/, '') || '/';
  } catch {
    return null;
  }
}

function readCount(html) {
  const tag = html.match(/<meta\\b(?=[^>]*\\bname=["']fc-catalogue-count["'])[^>]*>/i)?.[0];
  if (!tag) return null;
  const value = tag.match(/\\bcontent=["']([\\d,]+)["']/i)?.[1];
  return value ? Number(value.replace(/,/g, '')) : null;
}

function localeHomepages() {
  return fs.readdirSync(ROOT, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && /^[a-z]{2,3}$/i.test(entry.name))
    .map(entry => ({ locale: entry.name, file: path.join(ROOT, entry.name, 'index.html') }))
    .filter(item => fs.existsSync(item.file));
}

function audit() {
  const { total, core, international } = catalogueStats();
  const raw = readIndexFiles();
  const routeGroups = new Map();
  for (const item of raw) {
    const route = normalizeRoute(item.url);
    if (!route) continue;
    const values = routeGroups.get(route) || [];
    values.push(item);
    routeGroups.set(route, values);
  }

  const duplicateRoutes = [...routeGroups.entries()]
    .filter(([, items]) => items.length > 1)
    .map(([route, items]) => ({ route, entries: items.map(item => item.name || '(unnamed)') }));

  const staleCounts = [];
  const missingCounts = [];
  const heldNoindexLocales = [];
  for (const { locale, file } of localeHomepages()) {
    const html = fs.readFileSync(file, 'utf8');
    const count = readCount(html);
    if (count === null) missingCounts.push({ locale, file: path.relative(ROOT, file) });
    else if (count !== total) staleCounts.push({ locale, expected: total, actual: count, file: path.relative(ROOT, file) });
    if (/<meta\\b[^>]*\\bname=["']robots["'][^>]*\\bcontent=["'][^"']*\\bnoindex\\b/i.test(html) ||
        /<meta\\b[^>]*\\bcontent=["'][^"']*\\bnoindex\\b[^>]*\\bname=["']robots["']/i.test(html)) {
      heldNoindexLocales.push(locale);
    }
  }

  const result = {
    catalogue: { total, core, international, rawIndexRows: raw.length },
    duplicateRoutes,
    staleCounts,
    missingCounts,
    heldNoindexLocales
  };
  const problems = duplicateRoutes.length + staleCounts.length + missingCounts.length;
  return { result, problems };
}

function main() {
  const { result, problems } = audit();
  if (process.argv.includes('--json')) {
    process.stdout.write(JSON.stringify(result, null, 2) + '\\n');
  } else {
    console.log('Friendly Calculator catalogue consistency audit');
    console.log('Published catalogue:', result.catalogue.total);
    console.log('Core / international:', result.catalogue.core, '/', result.catalogue.international);
    console.log('Raw search-index rows:', result.catalogue.rawIndexRows);
    console.log('Duplicate routes:', result.duplicateRoutes.length);
    console.log('Locale count mismatches:', result.staleCounts.length);
    console.log('Locale count metadata missing:', result.missingCounts.length);
    console.log('Locales intentionally held noindex:', result.heldNoindexLocales.join(', ') || 'none');
    for (const item of result.staleCounts) console.log('STALE', item.locale, 'expected', item.expected, 'found', item.actual);
    for (const item of result.missingCounts) console.log('MISSING', item.locale, item.file);
    for (const item of result.duplicateRoutes) console.log('DUPLICATE', item.route, item.entries.join(' | '));
  }
  if (process.argv.includes('--check') && problems > 0) process.exitCode = 1;
}

if (require.main === module) main();
module.exports = { audit, normalizeRoute, readCount };
