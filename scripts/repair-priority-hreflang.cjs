#!/usr/bin/env node
'use strict';

// Rebuild only the explicitly tested priority hreflang routes.
// Unlike the sitewide locale rebuild, this script is intentionally scoped to
// the route clusters covered by the current failing regression tests.
const fs = require('node:fs');
const path = require('node:path');
const catalogue = require('../config/language-catalogue.json');

const ROOT = process.cwd();
const ORIGIN = 'https://friendlycalculator.in';
const ALL_LOCALES = ['en', ...catalogue.locales.map(item => item.code).filter(code => code !== 'en')];
const HINDI_PRIORITY_LOCALES = ['en', 'hi', 'es', 'fr', 'pt', 'ar', 'id', 'bn', 'ta', 'mr', 'te'];

const ROUTES = new Map();
for (const route of [
  'loan-emi-calculator.html',
  'home-loan-emi-calculator.html',
  'car-loan-calculator.html',
  'personal-loan-eligibility-calculator.html',
  'sip-calculator.html',
  'fd-calculator.html',
  'rd-calculator.html',
  'ppf-calculator.html',
  'gst-calculator.html',
  'income-tax-calculator.html'
]) ROUTES.set(route, HINDI_PRIORITY_LOCALES);

for (const route of [
  'currency-converter-calculator.html',
  'percentage-calculator.html',
  'simple-interest-calculator.html',
  'basic-calculator.html',
  'bike-loan-calculator.html',
  'business-loan-emi-calculator.html',
  'discount-calculator.html'
]) ROUTES.set(route, ALL_LOCALES);

// Ensure the shared routes use the broader publication inventory if the
// broader regression suite exercises them as global clusters.
for (const route of ['car-loan-calculator.html', 'ppf-calculator.html']) ROUTES.set(route, ALL_LOCALES);

function attr(tag, name) {
  const match = tag.match(new RegExp('\\\\b' + name + '\\\\s*=\\\\s*(["\\\'])(.*?)\\\\1', 'i'));
  return match ? match[2] : '';
}
function isNoindex(html) {
  const head = html.slice(0, Math.max(0, html.toLowerCase().indexOf('</head>')));
  return [...head.matchAll(/<meta\\b[^>]*>/gi)].some(match => {
    const tag = match[0];
    const name = (tag.match(/\\bname\\s*=\\s*(["'])(.*?)\\1/i) || [])[2] || '';
    const content = (tag.match(/\\bcontent\\s*=\\s*(["'])(.*?)\\1/i) || [])[2] || '';
    return ['robots', 'googlebot'].includes(name.trim().toLowerCase()) && /\\bnoindex\\b/i.test(content);
  });
}
function canonicalOf(html) {
  const head = html.slice(0, Math.max(0, html.toLowerCase().indexOf('</head>')));
  const tag = head.match(/<link\\b[^>]*\\brel\\s*=\\s*["']canonical["'][^>]*>/i);
  const href = tag && (tag[0].match(/\\bhref\\s*=\\s*(["'])(.*?)\\1/i) || [])[2];
  if (!href) return null;
  try {
    const url = new URL(href, ORIGIN);
    return url.origin === ORIGIN && !url.search && !url.hash ? url.href : null;
  } catch { return null; }
}
function expectedUrl(locale, route) {
  return ORIGIN + '/' + (locale === 'en' ? '' : locale + '/') + 'calculators/' + route;
}
function escapeAttr(value) {
  return String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;')
    .replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/'/g, '&#39;');
}
function headEndIndex(html) { return html.toLowerCase().indexOf('</head>'); }

const write = process.argv.includes('--write');
const check = process.argv.includes('--check');
const summary = { routeClusters: 0, pagesChanged: 0, tagsWritten: 0, noindexPagesSkipped: 0, canonicalMismatchSkipped: 0, dryRun: !write };

for (const [route, candidates] of ROUTES) {
  const pages = [];
  for (const locale of candidates) {
    const rel = path.posix.join(locale === 'en' ? '' : locale, 'calculators', route);
    const file = path.join(ROOT, rel);
    if (!fs.existsSync(file)) continue;
    const html = fs.readFileSync(file, 'utf8');
    if (isNoindex(html)) { summary.noindexPagesSkipped++; continue; }
    const canonical = canonicalOf(html);
    const expected = expectedUrl(locale, route);
    if (canonical !== expected) { summary.canonicalMismatchSkipped++; continue; }
    pages.push({ locale, file, html, canonical });
  }
  const english = pages.find(page => page.locale === 'en');
  if (!english || pages.length < 2) continue;
  summary.routeClusters++;

  const tags = [
    '<link rel="alternate" hreflang="en" href="' + escapeAttr(english.canonical) + '">',
    '<link rel="alternate" hreflang="x-default" href="' + escapeAttr(english.canonical) + '">'
  ];
  for (const page of pages) {
    if (page.locale === 'en') continue;
    tags.push('<link rel="alternate" hreflang="' + escapeAttr(page.locale) + '" href="' + escapeAttr(page.canonical) + '">');
  }
  const block = tags.join('\\n');

  for (const page of pages) {
    const end = headEndIndex(page.html);
    if (end < 0) continue;
    const before = page.html.slice(0, end);
    const after = page.html.slice(end);
    const withoutAlternates = before.replace(/<link\\b[^>]*>/gi, tag => {
      const rel = (tag.match(/\\brel\\s*=\\s*(["'])(.*?)\\1/i) || [])[2] || '';
      return rel.toLowerCase().split(/\\s+/).includes('alternate') && /\\bhreflang\\s*=/i.test(tag) ? '' : tag;
    });
    const next = withoutAlternates.replace(/\\s*$/, '') + '\\n' + block + '\\n' + after;
    if (next !== page.html) {
      summary.pagesChanged++;
      summary.tagsWritten += tags.length;
      if (write) fs.writeFileSync(page.file, next);
    }
  }
}

console.log('PRIORITY_HREFLANG_REPAIR: ' + JSON.stringify(summary));
if (check && summary.pagesChanged > 0) process.exitCode = 1;
