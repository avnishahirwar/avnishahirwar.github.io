#!/usr/bin/env node
'use strict';

// Rebuild hreflang clusters from the actual indexable files. A locale is only
// emitted when the matching route exists and is indexable on both sides.
const fs = require('node:fs');
const path = require('node:path');
const catalogue = require('../config/language-catalogue.json');

const ROOT = process.cwd();
const ORIGIN = 'https://friendlycalculator.in';
const LOCALES = catalogue.locales.map(item => item.code).filter(code => code !== 'en');
const LOCALE_SET = new Set(LOCALES);
const SKIP = new Set(['.git', '.github', 'node_modules', 'tests', 'admin', 'avnish-ai', 'artifacts', 'extension']);
const SKIP_FILES = new Set(['404.html', 'offline.html']);

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || SKIP.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.isFile() && entry.name.endsWith('.html') && !SKIP_FILES.has(entry.name)) out.push(full);
  }
  return out;
}
function attr(tag, name) {
  const match = tag.match(new RegExp(`\\b${name}\\s*=\\s*(["'])(.*?)\\1`, 'i'));
  return match?.[2] || '';
}
function isNoindex(html) {
  return /<meta\b[^>]*(?:name\s*=\s*["'](?:robots|googlebot)["'][^>]*content\s*=\s*["'][^"']*\bnoindex\b|content\s*=\s*["'][^"']*\bnoindex\b[^"']*["'][^>]*name\s*=\s*["'](?:robots|googlebot)["'])/i.test(html);
}
function canonical(html, file) {
  const tag = html.match(/<link\b[^>]*\brel\s*=\s*["']canonical["'][^>]*>/i);
  const href = tag ? attr(tag[0], 'href') : '';
  if (href) {
    try {
      const url = new URL(href, ORIGIN);
      if (url.origin === ORIGIN && !url.search && !url.hash) return url.href;
    } catch {}
  }
  const rel = path.relative(ROOT, file).split(path.sep).join('/');
  return new URL(rel === 'index.html' ? '/' : rel.endsWith('/index.html') ? '/' + rel.slice(0, -10) : '/' + rel, ORIGIN).href;
}
function routePath(url) { return new URL(url).pathname.replace(/\/index\.html$/, '/').replace(/\/+/g, '/'); }
function localeOf(file) {
  const rel = path.relative(ROOT, file).split(path.sep).join('/');
  const first = rel.split('/')[0];
  return LOCALE_SET.has(first) ? first : 'en';
}
function relativeRoute(file, locale) {
  const rel = path.relative(ROOT, file).split(path.sep).join('/');
  return locale === 'en' ? rel : rel.slice(locale.length + 1);
}
function canonicalMatchesFile(file, url) {
  const rel = path.relative(ROOT, file).split(path.sep).join('/');
  const filePath = rel === 'index.html' ? '/' : rel.endsWith('/index.html') ? '/' + rel.slice(0, -10) : '/' + rel;
  return routePath(url) === routePath(new URL(filePath, ORIGIN).href);
}
function validPublic(file, html) {
  return !isNoindex(html) && canonicalMatchesFile(file, canonical(html, file));
}
function escapeXml(value) { return String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function escapeAttr(value) { return escapeXml(value).replace(/'/g, '&#39;'); }

const files = walk(ROOT);
const pages = new Map();
for (const file of files) {
  const html = fs.readFileSync(file, 'utf8');
  if (!validPublic(file, html)) continue;
  const locale = localeOf(file);
  const route = relativeRoute(file, locale);
  pages.set(locale + '|' + route, { file, html, locale, route, canonical: canonical(html, file) });
}

const clusters = new Map();
for (const page of pages.values()) {
  if (!clusters.has(page.route)) clusters.set(page.route, []);
  clusters.get(page.route).push(page);
}
let changed = 0;
let tagsAdded = 0;
let clustersRebuilt = 0;
for (const members of clusters.values()) {
  const byLocale = new Map(members.map(page => [page.locale, page]));
  if (!byLocale.has('en') || members.length < 2) continue;
  const langs = ['en', 'x-default', ...LOCALES.filter(locale => byLocale.has(locale))];
  const hrefs = new Map([['en', byLocale.get('en').canonical], ['x-default', byLocale.get('en').canonical]]);
  for (const locale of LOCALES) {
    if (byLocale.has(locale)) hrefs.set(locale, byLocale.get(locale).canonical);
  }
  const tags = langs.map(lang => '<link rel="alternate" hreflang="' + lang + '" href="' + escapeAttr(hrefs.get(lang)) + '">').join('\n');
  for (const page of members) {
    const headEnd = page.html.search(/<\/head>/i);
    if (headEnd < 0) continue;
    const before = page.html.slice(0, headEnd);
    const after = page.html.slice(headEnd);
    const without = before.replace(/<link\b[^>]*>/gi, tag =>
      /\brel\s*=\s*["']alternate["']/i.test(tag) && /\bhreflang\s*=/i.test(tag) ? '\n' : tag);
    const next = without.trimEnd() + '\n' + tags + '\n' + after;
    if (next !== page.html) {
      changed++;
      tagsAdded += langs.length;
      if (process.argv.includes('--write')) fs.writeFileSync(page.file, next);
    }
  }
  clustersRebuilt++;
}
console.log(JSON.stringify({clustersRebuilt, pagesChanged: changed, tagsWritten: tagsAdded, dryRun: !process.argv.includes('--write')}));
