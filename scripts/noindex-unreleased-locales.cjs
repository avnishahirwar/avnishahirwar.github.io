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
  const robots = /<meta\b[^>]*\bname\s*=\s*["']robots["'][^>]*>/i;
  let output = robots.test(html) ? html.replace(robots, TAG) : html.replace(/<\/head>/i, TAG + '</head>');
  // Unreleased locale pages must not advertise reciprocal hreflang clusters.
  output = output.replace(/<link\b(?=[^>]*\brel\s*=\s*["']alternate["'])(?=[^>]*\bhreflang\s*=\s*["'][^"']+["'])[^>]*>/gi, '');
  return output;
}

function walkHtml(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const absolute = path.join(dir, entry.name);
    if (entry.isDirectory()) walkHtml(absolute, out);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.html')) out.push(absolute);
  }
  return out;
}

function processLocalePages(root = ROOT, locales = LANGUAGE_CATALOGUE.locales) {
  const stats = {scanned: 0, updated: 0, alreadyNoindex: 0, skippedAvailable: 0, missingFolders: 0};
  for (const locale of locales) {
    if (AVAILABLE.has(locale.code)) {
      stats.skippedAvailable++;
      continue;
    }
    const folder = path.join(root, locale.code);
    if (!fs.existsSync(folder) || !fs.statSync(folder).isDirectory()) {
      stats.missingFolders++;
      continue;
    }
    for (const file of walkHtml(folder)) {
      stats.scanned++;
      const html = fs.readFileSync(file, 'utf8');
      if (hasNoindex(html)) {
        stats.alreadyNoindex++;
        continue;
      }
      fs.writeFileSync(file, applyNoindex(html));
      stats.updated++;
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
