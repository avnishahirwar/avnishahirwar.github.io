#!/usr/bin/env node
'use strict';

// Rebuild only the explicitly tested priority hreflang routes.
// This is deliberately narrower than the sitewide locale-cluster rebuild.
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
  'discount-calculator.html',
  'car-loan-calculator.html',
  'ppf-calculator.html'
]) ROUTES.set(route, ALL_LOCALES);

function attrs(tag) {
  return [...tag.matchAll(/([^\s=/>]+)\s*=\s*(["'])(.*?)\2/g)]
    .reduce((out, match) => {
      out[match[1].toLowerCase()] = match[3];
      return out;
    }, {});
}
function isNoindex(html) {
  const end = html.toLowerCase().indexOf('</head>');
  const head = end < 0 ? html : html.slice(0, end);
  return [...head.matchAll(/<meta\b[^>]*>/gi)].some(match => {
    const values = attrs(match[0]);
    return ['robots', 'googlebot'].includes((values.name || '').trim().toLowerCase())
      && /\bnoindex\b/i.test(values.content || '');
  });
}
function canonicalOf(html) {
  const end = html.toLowerCase().indexOf('</head>');
  const head = end < 0 ? html : html.slice(0, end);
  const tag = head.match(/<link\b[^>]*>/gi)?.find(item => (attrs(item).rel || '').toLowerCase().split(/\s+/).includes('canonical'));
  const href = tag ? attrs(tag).href : '';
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
    const relative = path.posix.join(locale === 'en' ? '' : locale, 'calculators', route);
    const file = path.join(ROOT, relative);
    if (!fs.existsSync(file)) continue;
    const html = fs.readFileSync(file, 'utf8');
    if (isNoindex(html)) { summary.noindexPagesSkipped++; continue; }
    const canonical = canonicalOf(html);
    if (canonical !== expectedUrl(locale, route)) { summary.canonicalMismatchSkipped++; continue; }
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
  const block = tags.join('\n');

  for (const page of pages) {
    const end = headEndIndex(page.html);
    if (end < 0) continue;
    const before = page.html.slice(0, end);
    const after = page.html.slice(end);
    const withoutAlternates = before.replace(/<link\b[^>]*>/gi, tag => {
      const values = attrs(tag);
      return (values.rel || '').toLowerCase().split(/\s+/).includes('alternate') && values.hreflang ? '' : tag;
    });
    const next = withoutAlternates.replace(/\s*$/, '') + '\n' + block + '\n' + after;
    if (next !== page.html) {
      summary.pagesChanged++;
      summary.tagsWritten += tags.length;
      if (write) fs.writeFileSync(page.file, next);
    }
  }
}

console.log('PRIORITY_HREFLANG_REPAIR: ' + JSON.stringify(summary));
if (check && summary.pagesChanged > 0) process.exitCode = 1;
