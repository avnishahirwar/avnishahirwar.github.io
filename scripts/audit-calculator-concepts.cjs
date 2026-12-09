#!/usr/bin/env node
'use strict';

// Read-only inventory: translations, canonical aliases and possible title collisions
// are reported separately. This tool never deletes, redirects, rewrites or deindexes pages.
const fs = require('node:fs');
const path = require('node:path');

const LANGUAGES = ['hi','es','fr','pt','ar','id','bn','ta','de'];
const ORIGIN = 'https://friendlycalculator.in';

function walkHtml(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkHtml(full, out);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.html')) out.push(full);
  }
  return out;
}

function attribute(tag, name) {
  const pattern = /([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let match;
  while ((match = pattern.exec(tag))) {
    if (match[1].toLowerCase() === name.toLowerCase()) return (match[2] ?? match[3] ?? '').trim();
  }
  return '';
}
function pageUrl(relativePath) {
  return new URL('/' + relativePath.split(path.sep).join('/').replace(/^\//, ''), ORIGIN).href;
}

function normalizeUrl(value, base) {
  try {
    const url = new URL(value, base);
    url.hash = '';
    return url.href;
  } catch {
    return '';
  }
}

function languageFor(relativePath) {
  const match = relativePath.match(/^([a-z]{2})\/calculators\//);
  return match && LANGUAGES.includes(match[1]) ? match[1] : 'en';
}

function normalizeTitle(value) {
  return String(value || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/gi, '&').replace(/&nbsp;/gi, ' ')
    .replace(/friendly calculator/gi, ' ')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim().replace(/\s+/g, ' ');
}

function parsePage(root, file) {
  const relativePath = path.relative(root, file).split(path.sep).join('/');
  const html = fs.readFileSync(file, 'utf8');
  const ownUrl = pageUrl(relativePath);
  const canonicalTag = (html.match(/<link\b[^>]*\brel=["']canonical["'][^>]*>/i) || [])[0] || '';
  const canonicalHref = attribute(canonicalTag, 'href');
  const canonicalUrl = canonicalHref ? normalizeUrl(canonicalHref, ownUrl) : '';
  const robotsTag = (html.match(/<meta\b[^>]*\bname=["']robots["'][^>]*>/i) || [])[0] || '';
  const robots = attribute(robotsTag, 'content').toLowerCase();
  const title = ((html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '').replace(/\s+/g, ' ').trim();
  const redirectOnly = /<meta\b(?=[^>]*http-equiv=["']refresh["'])[^>]*>/i.test(html) && /noindex/i.test(robots);
  const alternates = [];
  for (const tag of html.match(/<link\b[^>]*>/gi) || []) {
    if (!/\brel=["']alternate["']/i.test(tag)) continue;
    const hreflang = attribute(tag, 'hreflang').toLowerCase();
    const href = attribute(tag, 'href');
    if (hreflang && href) alternates.push({ hreflang, href: normalizeUrl(href, ownUrl) });
  }
  return {
    path: relativePath, language: languageFor(relativePath), ownUrl,
    canonicalUrl, selfCanonical: !!canonicalUrl && canonicalUrl === ownUrl,
    noindex: /(?:^|[,\s])noindex(?:$|[,\s])/i.test(robots),
    redirectOnly, title, titleKey: normalizeTitle(title), alternates
  };
}

function buildInventory(root) {
  const files = walkHtml(path.join(root, 'calculators'));
  for (const lang of LANGUAGES) files.push(...walkHtml(path.join(root, lang, 'calculators')));
  const pages = files.sort().map(file => parsePage(root, file));
  const redirects = pages.filter(page => page.redirectOnly);
  const active = pages.filter(page => !page.redirectOnly);
  const aliases = active.filter(page => page.canonicalUrl && !page.selfCanonical);
  const missingCanonical = active.filter(page => !page.canonicalUrl);
  const noindex = active.filter(page => page.noindex);
  const english = active.filter(page => page.language === 'en' && page.selfCanonical && !page.noindex);
  const localized = active.filter(page => page.language !== 'en' && page.selfCanonical && !page.noindex);

  // Only an English page's declared alternate links establish a locale-to-English
  // relationship. An unlinked localized page is not counted as a new concept.
  const localizedToEnglish = new Map();
  for (const page of english) {
    for (const alternate of page.alternates) {
      if (!alternate.href || alternate.hreflang === 'en' || alternate.hreflang.startsWith('en-')) continue;
      if (!localizedToEnglish.has(alternate.href)) localizedToEnglish.set(alternate.href, new Set());
      localizedToEnglish.get(alternate.href).add(page.canonicalUrl);
    }
  }
  const matchedLocalized = localized.filter(page => localizedToEnglish.has(page.canonicalUrl));
  const unmatchedLocalized = localized.filter(page => !localizedToEnglish.has(page.canonicalUrl));
  const titleGroups = new Map();
  for (const page of english) {
    if (!page.titleKey) continue;
    if (!titleGroups.has(page.titleKey)) titleGroups.set(page.titleKey, []);
    titleGroups.get(page.titleKey).push(page.path);
  }
  const duplicateTitleGroups = [...titleGroups.entries()]
    .filter(([, paths]) => paths.length > 1)
    .map(([title, paths]) => ({ title, paths: paths.sort() }))
    .sort((a, b) => b.paths.length - a.paths.length || a.title.localeCompare(b.title));

  return {
    generatedAt: new Date().toISOString(),
    scope: 'HTML calculator routes under calculators/ and the nine supported locale calculator directories',
    safety: 'Read-only report. No page, route, canonical, redirect, sitemap or robots directive is changed.',
    counts: {
      routesScanned: pages.length,
      redirectOnlyExcluded: redirects.length,
      activeRoutes: active.length,
      englishSelfCanonicalIndexablePages: english.length,
      localizedSelfCanonicalIndexablePages: localized.length,
      localizedPagesMatchedToEnglishAlternates: matchedLocalized.length,
      localizedPagesWithoutEnglishAlternateMatch: unmatchedLocalized.length,
      canonicalAliases: aliases.length,
      missingCanonical: missingCanonical.length,
      noindexRoutes: noindex.length,
      possibleDuplicateEnglishTitleGroups: duplicateTitleGroups.length
    },
    englishSelfCanonicalPaths: english.map(page => page.path),
    localizedUnmatchedPaths: unmatchedLocalized.map(page => page.path),
    canonicalAliasPaths: aliases.map(page => ({ path: page.path, canonical: page.canonicalUrl })),
    missingCanonicalPaths: missingCanonical.map(page => page.path),
    noindexPaths: noindex.map(page => page.path),
    possibleDuplicateEnglishTitleGroups: duplicateTitleGroups
  };
}

function renderMarkdown(report) {
  const c = report.counts;
  const rows = [
    '# Friendly Calculator — Canonical Concept Inventory',
    '',
    'Generated: ' + report.generatedAt,
    '',
    report.safety,
    '',
    '## Route and concept-candidate counts',
    '',
    '| Measure | Count |',
    '|---|---:|',
    '| HTML routes scanned | ' + c.routesScanned + ' |',
    '| Redirect-only routes excluded | ' + c.redirectOnlyExcluded + ' |',
    '| Active routes | ' + c.activeRoutes + ' |',
    '| English self-canonical, indexable pages (candidate concepts) | ' + c.englishSelfCanonicalIndexablePages + ' |',
    '| Localized self-canonical, indexable routes | ' + c.localizedSelfCanonicalIndexablePages + ' |',
    '| Localized routes matched to English hreflang alternates | ' + c.localizedPagesMatchedToEnglishAlternates + ' |',
    '| Localized routes without an English alternate match | ' + c.localizedPagesWithoutEnglishAlternateMatch + ' |',
    '| Canonical aliases | ' + c.canonicalAliases + ' |',
    '| Missing canonical | ' + c.missingCanonical + ' |',
    '| Noindex routes | ' + c.noindexRoutes + ' |',
    '| Possible duplicate English title groups (manual review) | ' + c.possibleDuplicateEnglishTitleGroups + ' |',
    '',
    'The English self-canonical count is a candidate inventory, not a verified count of unique calculator concepts. Exact-title collisions require human review; similar tools may legitimately serve different use cases. Localized routes are never counted as new concepts by this report.',
    '',
    '## Possible duplicate English titles — manual review only',
    '',
    '| Normalized title | Candidate routes |',
    '|---|---|',
    ...report.possibleDuplicateEnglishTitleGroups.map(group => '| ' + group.title.replace(/\|/g, '\\|') + ' | ' + group.paths.join('<br>') + ' |'),
    '',
    '## Localized routes without an English alternate match',
    '',
    ...(report.localizedUnmatchedPaths.length ? report.localizedUnmatchedPaths.map(p => '- ' + p) : ['- None detected']),
    '',
    '## Canonical aliases',
    '',
    ...(report.canonicalAliasPaths.length ? report.canonicalAliasPaths.map(item => '- ' + item.path + ' → ' + item.canonical) : ['- None detected']),
    '',
    'No automatic deletion, merging, redirect or deindexing is permitted from these findings.'
  ];
  return rows.join('\n') + '\n';
}

if (require.main === module) {
  const root = path.resolve(__dirname, '..');
  const report = buildInventory(root);
  const out = path.join(root, 'docs', 'artifacts');
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'calculator-concept-inventory.json'), JSON.stringify(report, null, 2) + '\n');
  fs.writeFileSync(path.join(out, 'calculator-concept-inventory.md'), renderMarkdown(report));
  console.log(JSON.stringify({ ...report.counts, json: 'docs/artifacts/calculator-concept-inventory.json', markdown: 'docs/artifacts/calculator-concept-inventory.md' }));
}

module.exports = { buildInventory, normalizeTitle, renderMarkdown };
