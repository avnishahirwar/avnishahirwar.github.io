#!/usr/bin/env node
'use strict';

// Remove only invalid hreflang metadata: a noindex page must not advertise
// alternate URLs, and an indexable page must not point at a noindex target.
// All other HTML, canonicals, content, and non-hreflang alternate links remain untouched.
const fs = require('node:fs');
const path = require('node:path');
const ROOT = process.cwd();
const ORIGIN = 'https://friendlycalculator.in';
const IGNORE = new Set(['.git', '.github', 'node_modules', 'tests', 'vendor', '_site', 'admin', 'avnish-ai']);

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
  const head = headOf(html);
  return /<meta\b[^>]*\bname\s*=\s*["'](?:robots|googlebot)["'][^>]*\bcontent\s*=\s*["'][^"']*\bnoindex\b/i.test(head) ||
    /<meta\b[^>]*\bcontent\s*=\s*["'][^"']*\bnoindex\b[^"']*["'][^>]*\bname\s*=\s*["'](?:robots|googlebot)["']/i.test(head);
}
function targetFile(href) {
  try {
    const url = new URL(href, ORIGIN);
    if (url.origin !== ORIGIN || url.search || url.hash) return null;
    let pathname = decodeURIComponent(url.pathname);
    if (pathname === '/') pathname = '/index.html';
    else if (pathname.endsWith('/')) pathname += 'index.html';
    const file = path.resolve(ROOT, '.' + pathname);
    if (!file.startsWith(ROOT + path.sep) && file !== path.join(ROOT, 'index.html')) return null;
    return fs.existsSync(file) && fs.statSync(file).isFile() ? file : null;
  } catch { return null; }
}
function main() {
  const write = process.argv.includes('--write');
  const check = process.argv.includes('--check');
  if (write && check) throw new Error('Use either --write or --check, not both.');
  const files = walk(ROOT);
  const cache = new Map(files.map(file => [file, fs.readFileSync(file, 'utf8')]));
  const noindex = new Set(files.filter(file => isNoindex(cache.get(file))));
  const changed = [];
  let removedFromNoindexPages = 0;
  let removedNoindexTargets = 0;
  for (const [file, html] of cache) {
    const end = html.toLowerCase().indexOf('</head>');
    if (end < 0) continue;
    const head = html.slice(0, end);
    let localRemoved = 0;
    const nextHead = head.replace(/<link\b[^>]*>/gi, tag => {
      if (!/\brel=["']alternate["']/i.test(tag) || !/\bhreflang=["'][^"']+["']/i.test(tag)) return tag;
      if (noindex.has(file)) { localRemoved++; removedFromNoindexPages++; return ''; }
      const href = (tag.match(/\bhref=["']([^"']+)["']/i) || [])[1];
      const target = href ? targetFile(href) : null;
      if (target && noindex.has(target)) { localRemoved++; removedNoindexTargets++; return ''; }
      return tag;
    });
    if (nextHead !== head) {
      changed.push(file);
      if (write) fs.writeFileSync(file, nextHead + html.slice(end));
    }
  }
  console.log('Noindex hreflang cleanup: ' + JSON.stringify({
    htmlPages: files.length,
    noindexPages: noindex.size,
    changedPages: changed.length,
    removedFromNoindexPages,
    removedNoindexTargets
  }));
  if (check) {
    if (changed.length) {
      console.error('Noindex hreflang check failed: ' + changed.length + ' HTML pages still contain invalid alternate metadata.');
      process.exitCode = 1;
    } else {
      console.log('Noindex hreflang check passed; no invalid alternate metadata remains.');
    }
  } else if (!write) console.log('Dry run only. No files were changed.');
  else if (changed.length) console.log('Updated pages: ' + changed.map(file => path.relative(ROOT, file).split(path.sep).join('/')).join(', '));
}
main();
