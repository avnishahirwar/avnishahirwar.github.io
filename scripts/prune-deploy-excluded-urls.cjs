#!/usr/bin/env node
'use strict';

// The Pages deploy drops every locale's calculators/ subtree to stay under the
// 1 GB artifact limit (EXCLUDE_LOCALES in .github/workflows/deploy-pages.yml),
// but the sitemap generators walk the repository tree and still emit those
// URLs, which would list live 404s for crawlers. This prune runs after
// generation and removes them from every root sitemap file so committed
// sitemaps only reference URLs that are actually published.

const fs = require('node:fs');
const path = require('node:path');

const EXCLUDED_LOCALES = 'am ar arz bho bn fa fil gu he id ja jv kn ko ml mr my ne nl or pa pcm pl ps pt ro ru sd si so sw ta te th tr uk ur uz vi wuu yo yue zh'.split(' ');
const EXCLUDED_PATH = new RegExp('^/(?:' + EXCLUDED_LOCALES.join('|') + ')/calculators(?:/|$)');
const URL_BLOCK = /[ \t]*<url>(?:(?!<\/url>)[\s\S])*?<\/url>[ \t]*\r?\n?/g;

const root = process.cwd();
let removed = 0;
let filesChanged = 0;

for (const entry of fs.readdirSync(root)) {
  if (!/^sitemap.*\.xml$/.test(entry)) continue;
  const file = path.join(root, entry);
  const xml = fs.readFileSync(file, 'utf8');
  if (!xml.includes('<urlset')) continue;
  let fileRemoved = 0;
  const next = xml.replace(URL_BLOCK, block => {
    const loc = block.match(/<loc>\s*([^<]+?)\s*<\/loc>/);
    if (!loc) return block;
    let pathname;
    try { pathname = new URL(loc[1]).pathname; } catch { return block; }
    if (!EXCLUDED_PATH.test(pathname)) return block;
    fileRemoved += 1;
    return '';
  });
  if (fileRemoved > 0) {
    fs.writeFileSync(file, next);
    filesChanged += 1;
    removed += fileRemoved;
    console.log('Pruned ' + fileRemoved + ' unpublished URLs from ' + entry);
  }
}
console.log('Prune complete: removed ' + removed + ' URLs from ' + filesChanged + ' sitemap file(s).');
