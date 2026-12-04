#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = process.cwd();
const SITE_ORIGIN = 'https://friendlycalculator.in';
const MAX_URLS = 50000;
const LANGUAGE_PREFIXES = new Set(['zh','hi','es','ar','fr','bn','pt','id','ur','ru','de','ja','uk','uk-UA','pcm','arz','mr','vi','te','sw','ha','tr','pa','fil','ta','yue','wuu','fa','ko','am','th','jv','it','gu','kn','yo','bho','nl','pl','ml','or','ne','si','uz','ps','so','he','my','ro','sd']);
const MAX_BYTES = 50 * 1024 * 1024;
const EXCLUDED_DIRS = new Set([
  '.git', '.github', 'node_modules', 'tests', 'admin', 'avnish-ai', 'artifacts', 'extension'
]);
const EXCLUDED_FILES = new Set(['404.html', 'offline.html']);
const EXCLUDED_PATHS = new Set([
  'calculator/admin.html',
  'google09d3278d6d57b1a4.html',
  'map.html',
  'maps.html',
  'schema/_homepage.html',
  'seo-meta-tags.html'
]);
const BRAND_IMAGE_URL = SITE_ORIGIN + '/assets/friendly-calculator-brand-illustration.svg';
const BRAND_IMAGE_PAGES = new Set([
  SITE_ORIGIN + '/',
  SITE_ORIGIN + '/hi/index.html',
  SITE_ORIGIN + '/calculator/about.html',
  SITE_ORIGIN + '/calculator/site-directory.html'
]);

function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') && entry.name !== '.well-known') continue;
    if (entry.isDirectory()) {
      if (!EXCLUDED_DIRS.has(entry.name)) walk(path.join(dir, entry.name), files);
      continue;
    }
    if (entry.isFile() && entry.name.toLowerCase().endsWith('.html') &&
        !EXCLUDED_FILES.has(entry.name.toLowerCase())) {
      const relative = path.relative(ROOT, path.join(dir, entry.name)).split(path.sep).join('/');
      const pathWithoutLocale = relative.replace(/^[a-z]{2,3}\//, '');
      const excludedLocalized = /^(?:google09d3278d6d57b1a4\.html|schema\/_homepage\.html|calculator\/admin\.html)$/.test(pathWithoutLocale);
      if (!EXCLUDED_PATHS.has(relative) && !excludedLocalized) files.push(relative);
    }
  }
  return files;
}

function getCanonical(file, html) {
  const match = html.match(/<link\b[^>]*\brel\s*=\s*["']canonical["'][^>]*>/i);
  const href = match && match[0].match(/\bhref\s*=\s*["']([^"']+)["']/i);
  const fallbackPath = file.endsWith('/index.html')
    ? '/' + file.slice(0, -'index.html'.length)
    : file === 'index.html' ? '/' : '/' + file;
  const candidate = href ? href[1] : SITE_ORIGIN + fallbackPath;
  try {
    const url = new URL(candidate, SITE_ORIGIN);
    if (url.origin !== SITE_ORIGIN || url.search || url.hash) return null;
    return url.href;
  } catch {
    return null;
  }
}

function canonicalMatchesFile(file, loc) {
  const filePath = file === 'index.html' ? '/' :
    file.endsWith('/index.html') ? '/' + file.slice(0, -'index.html'.length) : '/' + file;
  const canonicalPath = new URL(loc).pathname;
  const normalize = value => value.endsWith('index.html')
    ? value.slice(0, -'index.html'.length) : value;
  return normalize(canonicalPath) === normalize(filePath);
}

function isNoindex(html) {
  return /<meta\b[^>]*\bname\s*=\s*["'](?:robots|googlebot)["'][^>]*\bcontent\s*=\s*["'][^"']*\bnoindex\b/i.test(html) ||
    /<meta\b[^>]*\bcontent\s*=\s*["'][^"']*\bnoindex\b[^"']*["'][^>]*\bname\s*=\s*["'](?:robots|googlebot)["']/i.test(html);
}

let lastmodByFile;

function loadLastmodMap() {
  if (lastmodByFile) return lastmodByFile;
  lastmodByFile = new Map();
  try {
    // Read file dates in one Git history walk instead of spawning a process
    // for every HTML page in the repository.
    const history = execFileSync('git', [
      'log', '--format=@@%cs', '--name-only', '--no-renames', '--', '*.html'
    ], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      maxBuffer: 50 * 1024 * 1024,
      timeout: 120000
    });
    let currentDate = '';
    for (const line of history.split(/\r?\n/)) {
      if (line.startsWith('@@')) {
        currentDate = line.slice(2).trim();
      } else if (currentDate && line && !lastmodByFile.has(line)) {
        // Git history is newest-first; the first date is the latest change.
        lastmodByFile.set(line, currentDate);
      }
    }
  } catch {
    // lastmod is optional; keep the sitemap valid if Git history is unavailable.
  }
  return lastmodByFile;
}

function getLastmod(file) {
  return loadLastmodMap().get(file) || '';
}

function xmlEscape(value) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

function localeForEntry(entry) {
  const first = entry.file.split('/')[0];
  if (first === 'uk-UA') return 'uk';
  if (first === 'uk' && String(entry.lang).toLowerCase().split('-')[0] !== 'uk') return 'en';
  return entry.file.includes('/') && LANGUAGE_PREFIXES.has(first) ? first : 'en';
}

function build() {
  const seen = new Set();
  const entries = [];
  const candidates = walk(ROOT);

  for (const file of candidates) {
    const html = fs.readFileSync(path.join(ROOT, file), 'utf8');
    if (isNoindex(html)) continue;
    const loc = getCanonical(file, html);
    if (!loc || !canonicalMatchesFile(file, loc) || seen.has(loc)) continue;
    seen.add(loc);
    entries.push({ loc, lastmod: getLastmod(file), file, lang: (html.match(/<html\b[^>]*\blang\s*=\s*["']([^"']+)["']/i) || [])[1] || '' });
  }

  if (!seen.has(SITE_ORIGIN + '/')) {
    throw new Error('The homepage was not found as an indexable canonical URL.');
  }
  if (entries.length > MAX_URLS) {
    throw new Error('Single sitemap limit exceeded: ' + entries.length + ' URLs (maximum ' + MAX_URLS + ').');
  }

  const languageGroups = new Map();
  for (const entry of entries) {
    const parts = entry.file.split('/');
    const locale = localeForEntry(entry);
    const key = locale === 'en' ? entry.file : parts.slice(1).join('/');
    if (!languageGroups.has(key)) languageGroups.set(key, new Map());
    languageGroups.get(key).set(locale, entry.loc);
  }
  for (const entry of entries) {
    const parts = entry.file.split('/');
    const locale = localeForEntry(entry);
    const key = locale === 'en' ? entry.file : parts.slice(1).join('/');
    const group = languageGroups.get(key);
    // Emit each route's language-cluster alternates once, on the English URL.
    // Every page also carries its full reciprocal hreflang set inline, so
    // repeating the cluster on all ~50 locale URLs would break the 50 MB
    // single-sitemap limit without adding information for crawlers.
    entry.alternates = group && group.size > 1 && locale === 'en' ? group : null;
  }
  const hreflangGroups = [...languageGroups.values()].filter(group => group.size > 1).length;
  entries.sort((a, b) => a.loc.localeCompare(b.loc));
  const body = entries.map(entry =>
    '  <url><loc>' + xmlEscape(entry.loc) + '</loc>' +
    (entry.lastmod ? '<lastmod>' + entry.lastmod + '</lastmod>' : '') +
    (entry.alternates ? [...entry.alternates.entries()].sort((a,b)=>a[0].localeCompare(b[0])).map(([lang,url]) =>
      '<xhtml:link rel="alternate" hreflang="' + xmlEscape(lang) + '" href="' + xmlEscape(url) + '"/>'
    ).join('') + (entry.alternates.has('en') ?
      '<xhtml:link rel="alternate" hreflang="x-default" href="' + xmlEscape(entry.alternates.get('en')) + '"/>' : '') : '') +
    (BRAND_IMAGE_PAGES.has(entry.loc)
      ? '<image:image><image:loc>' + xmlEscape(BRAND_IMAGE_URL) + '</image:loc></image:image>'
      : '') +
    '</url>'
  ).join('\n');
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" ' +
    'xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" ' +
    'xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' +
    body + '\n</urlset>\n';

  if (Buffer.byteLength(xml, 'utf8') > MAX_BYTES) {
    throw new Error('Single sitemap exceeds the 50 MB uncompressed limit.');
  }
  return { xml, urlCount: entries.length, pageCount: candidates.length, hreflangGroups };
}

function main() {
  const { xml, urlCount, pageCount, hreflangGroups } = build();
  if (process.argv.includes('--check')) {
    if (!xml.startsWith('<?xml') || !xml.includes('<urlset') || !xml.includes('xmlns:xhtml=') || !xml.includes('<xhtml:link') || hreflangGroups < 1) {
      throw new Error('Invalid sitemap XML envelope.');
    }
    const lastmodCount = (xml.match(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/g) || []).length;
    if (lastmodCount !== urlCount) {
      throw new Error('Sitemap freshness check failed: expected one valid Git-derived lastmod date for each canonical URL, found ' + lastmodCount + ' for ' + urlCount + ' URLs.');
    }
    console.log('Single sitemap check passed: ' + urlCount +
      ' unique canonical URLs from ' + pageCount + ' HTML files; ' + hreflangGroups + ' language clusters; ' + lastmodCount + ' lastmod dates.');
    return;
  }
  fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), xml);
  console.log('Generated one sitemap.xml with ' + urlCount +
    ' unique canonical URLs from ' + pageCount + ' HTML files; ' + hreflangGroups + ' language clusters.');
}

main();
