#!/usr/bin/env node
'use strict';
/**
 * Keep browser/API/schema/verification helpers available at their existing URLs
 * without presenting them as search-result content. This is deliberately
 * conservative: it never deletes or moves a published path.
 *
 * Usage: node scripts/hold-nonsearch-pages.cjs [--write]
 */
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const WRITE = process.argv.includes('--write');
const LOCALE = /^[a-z]{2,3}$/i;
const ROBOTS = /<meta\b[^>]*\bname\s*=\s*["'](?:robots|googlebot)["'][^>]*>/i;
const TARGET = /(?:^|\/)(?:extension|schema|api)(?:\/|$)|(?:^|\/)google[0-9a-f]+\.html$|(?:^|\/)seo-meta-tags\.html$|^embed\/promotional-widget-snippet\.html$/i;
const ATTR = /data-fc-enable-auto-ads\s*=\s*["']true["']/gi;
function walk(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['.git', 'node_modules', '_site', 'tests', 'docs', 'scripts'].includes(ent.name)) continue;
    const file = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(file, out);
    else if (ent.name.endsWith('.html')) out.push(file);
  }
  return out;
}
function robotsTag(html) {
  return '<meta name="robots" content="noindex,follow" data-fc-hold="non-search-utility">';
}
function hold(file) {
  const rel = path.relative(ROOT, file).replaceAll(path.sep, '/');
  if (!TARGET.test(rel)) return false;
  let html = fs.readFileSync(file, 'utf8');
  const headEnd = html.search(/<\/head\s*>/i);
  if (headEnd < 0 || /data-fc-hold=["']non-search-utility["']/i.test(html)) return false;
  const before = html.slice(0, headEnd);
  const after = html.slice(headEnd);
  const updatedHead = ROBOTS.test(before)
    ? before.replace(ROBOTS, robotsTag(html))
    : before.replace(/(<head\b[^>]*>)/i, `$1\n${robotsTag(html)}`);
  html = updatedHead + after;
  html = html.replace(ATTR, 'data-fc-enable-auto-ads="false"');
  if (WRITE) fs.writeFileSync(file, html);
  return true;
}
const files = walk(ROOT);
const changed = files.filter(hold);
console.log(JSON.stringify({ write: WRITE, candidates: changed.length, changed: WRITE ? changed : [] }, null, 2));
