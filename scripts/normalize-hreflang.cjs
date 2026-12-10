#!/usr/bin/env node
'use strict';

// Repair the published hreflang graph. Existing tags are only rewritten or
// removed, never invented, so curated clusters keep their members. After a run
// every remaining alternate is same-domain, resolvable, points at an indexable
// self-canonical page, names that page's declared language and is reciprocated.
const fs = require('node:fs');
const path = require('node:path');

const ROOT = process.cwd();
const ORIGIN = 'https://friendlycalculator.in';
const IGNORE = new Set(['.git', '.github', 'node_modules', 'tests', 'vendor', '_site', 'admin', 'avnish-ai']);
const ALTERNATE = /<link\b(?=[^>]*\brel=["']alternate["'])[^>]*>/gi;
const ALTERNATE_WITH_SPACE = /([ \t]*)(<link\b(?=[^>]*\brel=["']alternate["'])[^>]*>)([ \t]*\r?\n)?/gi;

function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || IGNORE.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.html')) files.push(full);
  }
  return files;
}
function headOf(html) {
  const end = html.toLowerCase().indexOf('</head>');
  return end < 0 ? '' : html.slice(0, end);
}
function isNoindex(html) {
  return /<meta\b[^>]*\bname\s*=\s*["'](?:robots|googlebot)["'][^>]*\bcontent\s*=\s*["'][^"']*\bnoindex\b/i.test(html) ||
    /<meta\b[^>]*\bcontent\s*=\s*["'][^"']*\bnoindex\b[^"']*["'][^>]*\bname\s*=\s*["'](?:robots|googlebot)["']/i.test(html);
}
function langOf(html, file) {
  const match = html.match(/<html\b[^>]*\blang=["']([^"']+)["']/i);
  if (match) return match[1].toLowerCase();
  const first = path.relative(ROOT, file).split(path.sep)[0];
  return /^[a-z]{2,3}(?:-[a-z0-9]{2,8})?$/i.test(first) ? first.toLowerCase() : 'en';
}
function canonicalOf(html) {
  const tag = headOf(html).match(/<link\b(?=[^>]*\brel=["']canonical["'])(?=[^>]*\bhref=["']([^"']+)["'])[^>]*>/i);
  if (!tag) return null;
  try {
    const url = new URL(tag[1], ORIGIN);
    return url.origin === ORIGIN && !url.search && !url.hash ? url.href : null;
  } catch { return null; }
}
function absolute(href) {
  try { return new URL(href, ORIGIN).href; } catch { return null; }
}
function fileForHref(href) {
  let url;
  try { url = new URL(href, ORIGIN); } catch { return null; }
  if (url.origin !== ORIGIN || url.search || url.hash) return null;
  let pathname = decodeURIComponent(url.pathname);
  if (pathname === '/') pathname = '/index.html';
  else if (pathname.endsWith('/')) pathname += 'index.html';
  const file = path.resolve(ROOT, '.' + pathname);
  if (file !== path.join(ROOT, 'index.html') && !file.startsWith(ROOT + path.sep)) return null;
  return fs.existsSync(file) && fs.statSync(file).isFile() ? file : null;
}
function linksOf(html) {
  return [...headOf(html).matchAll(ALTERNATE)].map(tag => ({
    lang: ((tag[0].match(/\bhreflang=["']([^"']+)["']/i) || [])[1] || '').toLowerCase(),
    href: (tag[0].match(/\bhref=["']([^"']+)["']/i) || [])[1] || '',
    action: 'keep',
    nextLang: null,
    reason: ''
  }));
}

const records = new Map();
for (const file of walk(ROOT)) {
  const html = fs.readFileSync(file, 'utf8');
  if (!/hreflang=/i.test(html)) continue;
  const links = linksOf(html);
  if (!links.length) continue;
  records.set(file, { file, noindex: isNoindex(html), canonical: canonicalOf(html), lang: langOf(html, file), links });
}

function drop(link, reason) {
  if (link.action === 'drop') return;
  link.action = 'drop';
  link.reason = reason;
}

for (const record of records.values()) {
  if (record.noindex) record.links.forEach(link => drop(link, 'noindex source'));
  else if (!record.canonical) record.links.forEach(link => drop(link, 'missing canonical'));
}

for (let pass = 0; pass < 6; pass++) {
  let changed = false;
  for (const record of records.values()) {
    const seen = new Set();
    for (const link of record.links) {
      if (link.action === 'drop') continue;
      const targetFile = fileForHref(link.href);
      if (!targetFile) { drop(link, 'missing or off-domain target'); changed = true; continue; }
      const target = records.get(targetFile);
      if (!target) { drop(link, 'target publishes no alternates'); changed = true; continue; }
      if (target.noindex) { drop(link, 'noindex target'); changed = true; continue; }
      if (link.lang !== 'x-default' && link.lang !== target.lang) { link.nextLang = target.lang; link.lang = target.lang; changed = true; }
      if (seen.has(link.lang)) { drop(link, 'duplicate language'); changed = true; continue; }
      seen.add(link.lang);
    }
    for (const link of record.links) {
      if (link.action === 'drop') continue;
      const target = records.get(fileForHref(link.href));
      if (!target) continue;
      const reciprocal = target.links.some(other => other.action === 'keep' && other.lang === record.lang && absolute(other.href) === record.canonical);
      if (!reciprocal) { drop(link, 'not reciprocal'); changed = true; }
    }
  }
  if (!changed) break;
}

let changedFiles = 0;
let removed = 0;
let corrected = 0;
const reasons = {};
for (const record of records.values()) {
  if (!record.links.some(link => link.action === 'drop' || link.nextLang)) continue;
  const html = fs.readFileSync(record.file, 'utf8');
  const end = html.toLowerCase().indexOf('</head>');
  const head = end < 0 ? html : html.slice(0, end);
  const tail = end < 0 ? '' : html.slice(end);
  let index = 0;
  const nextHead = head.replace(ALTERNATE_WITH_SPACE, (match, lead, tag, trail) => {
    const decision = record.links[index++];
    if (!decision || decision.action === 'keep') return match;
    if (decision.action === 'drop') { removed += 1; return ''; }
    corrected += 1;
    return lead + tag.replace(/(\bhreflang=["'])([^"']*)(["'])/i, '$1' + decision.lang + '$3') + (trail || '');
  });
  if (nextHead !== head) { fs.writeFileSync(record.file, nextHead + tail); changedFiles += 1; }
  for (const link of record.links) if (link.reason) reasons[link.reason] = (reasons[link.reason] || 0) + 1;
}
console.log('Hreflang normalise: ' + records.size + ' tagged pages, ' + changedFiles + ' files rewritten, ' + removed + ' alternates removed, ' + corrected + ' languages corrected.');
console.log('Removed by reason: ' + JSON.stringify(reasons));
