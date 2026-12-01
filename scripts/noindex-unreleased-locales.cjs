#!/usr/bin/env node
'use strict';

/**
 * Keep legacy language folders available as files, but mark languages outside
 * the approved English + Hindi release as noindex,follow. This is reversible:
 * no page content or route is deleted.
 */
const fs = require('node:fs');
const path = require('node:path');
const LANGUAGE_CATALOGUE = require('../config/language-catalogue.json');
const ROOT = path.resolve(__dirname, '..');
const AVAILABLE = new Set(LANGUAGE_CATALOGUE.locales
  .filter(locale => locale.status === 'available')
  .map(locale => locale.code));
const TAG = '<meta name="robots" content="noindex,follow" data-locale-release="unpublished">';

function hasNoindex(html) {
  return /<meta\b[^>]*\bname\s*=\s*["'](?:robots|googlebot)["'][^>]*\bcontent\s*=\s*["'][^"']*\bnoindex\b/i.test(html) ||
    /<meta\b[^>]*\bcontent\s*=\s*["'][^"']*\bnoindex\b[^"']*["'][^>]*\bname\s*=\s*["'](?:robots|googlebot)["']/i.test(html);
}

function applyNoindex(html) {
  const robots = /<meta\b(?=[^>]*\bname\s*=\s*["']robots["'])[^>]*>/i;
  let output = robots.test(html) ? html.replace(robots, TAG) : html.replace(/<\/head>/i, TAG + '</head>');
  // Unreleased locale pages must not advertise reciprocal hreflang clusters.
  output = output.replace(/<link\b(?=[^>]*\brel\s*=\s*["']alternate["'])(?=[^>]*\bhreflang\s*=\s*["'][^"']+["'])[^>]*>/gi, '');
  return output;
}

function walkHtml(dir, out = [], rootWalk = false) {
  if (!fs.existsSync(dir)) return out;
  const skipped = new Set(['.git', '.github', 'node_modules', 'tests', 'admin', 'avnish-ai', 'artifacts']);
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    if (rootWalk && entry.isDirectory() && (entry.name.startsWith('.') || skipped.has(entry.name))) continue;
    const absolute = path.join(dir, entry.name);
    if (entry.isDirectory()) walkHtml(absolute, out, false);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.html')) out.push(absolute);
  }
  return out;
}

function stripUnsupportedHreflang(html, root, removeAll = false) {
  const allowed = new Set(['en', 'hi', 'x-default']);
  return html.replace(/<link\b[^>]*\brel\s*=\s*["']alternate["'][^>]*>/gi, tag => {
    const lang = (tag.match(/\bhreflang\s*=\s*["']([^"']+)["']/i) || [])[1]?.toLowerCase();
    const releasedEnglishVariant = lang === 'en' || /^en-[a-z0-9-]+$/i.test(lang || '');
    if (removeAll || (!releasedEnglishVariant && lang !== 'hi' && lang !== 'x-default')) return '';
    const href = (tag.match(/\bhref\s*=\s*["']([^"']+)["']/i) || [])[1];
    if (!href) return '';
    try {
      const url = new URL(href, 'https://friendlycalculator.in');
      if (url.origin !== 'https://friendlycalculator.in' || url.search || url.hash) return '';
      let target = path.join(root, url.pathname.replace(/^\/+/, ''));
      if (url.pathname.endsWith('/')) target = path.join(target, 'index.html');
      return fs.existsSync(target) ? tag : '';
    } catch {
      return '';
    }
  });
}

function processLocalePages(root = ROOT, locales = LANGUAGE_CATALOGUE.locales) {
  const stats = {scanned: 0, updated: 0, alreadyNoindex: 0, hreflangUpdated: 0, skippedAvailable: 0, missingFolders: 0};
  const unpublished = new Set();
  for (const locale of locales) {
    if (AVAILABLE.has(locale.code)) {
      stats.skippedAvailable++;
      continue;
    }
    unpublished.add(locale.code);
    const folder = path.join(root, locale.code);
    if (!fs.existsSync(folder) || !fs.statSync(folder).isDirectory()) {
      stats.missingFolders++;
      continue;
    }
    for (const file of walkHtml(folder)) {
      stats.scanned++;
      const original = fs.readFileSync(file, 'utf8');
      const noindexed = hasNoindex(original) ? original : applyNoindex(original);
      if (hasNoindex(original)) stats.alreadyNoindex++;
      else stats.updated++;
      const output = stripUnsupportedHreflang(noindexed, root, true);
      if (output !== noindexed) stats.hreflangUpdated++;
      if (output !== original) fs.writeFileSync(file, output);
    }
  }

  // On released English/Hindi pages, retain only real reciprocal English/Hindi
  // alternates and x-default. This avoids stale links to unreleased translations.
  for (const file of walkHtml(root, [], true)) {
    const relative = path.relative(root, file).split(path.sep).join('/');
    const prefix = relative.split('/')[0];
    if (unpublished.has(prefix)) continue;
    const original = fs.readFileSync(file, 'utf8');
    if (hasNoindex(original)) continue;
    const output = stripUnsupportedHreflang(original, root, false);
    if (output !== original) {
      fs.writeFileSync(file, output);
      stats.hreflangUpdated++;
    }
  }
  return stats;
}

if (require.main === module) {
  const stats = processLocalePages();
  console.log('Locale release policy: ' + stats.scanned + ' HTML pages scanned; ' +
    stats.updated + ' marked noindex in unpublished languages; ' +
    stats.alreadyNoindex + ' already noindex; ' + stats.skippedAvailable +
    ' available languages preserved. No pages were deleted.');
}
module.exports = {hasNoindex, applyNoindex, processLocalePages};
