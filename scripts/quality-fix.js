#!/usr/bin/env node
'use strict';

// Safe AdSense remediation: only noindex exact calculator URLs that a human
// has reviewed and explicitly listed in docs/adsense-reviewed-noindex.txt.
// Default mode is dry-run. This script never deletes calculator content.
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const MANIFEST = path.join(ROOT, 'docs', 'adsense-reviewed-noindex.txt');
const SITEMAP = path.join(ROOT, 'sitemap.xml');
const CALCULATOR_PREFIX = 'calculators/';

function readManifest(file = MANIFEST) {
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, 'utf8').split(/\r?\n/)
    .map(line => line.trim())
    .filter(line => line && !line.startsWith('#'));
}

function resolveReviewedPath(relativePath, root = ROOT) {
  if (!/^calculators\/[A-Za-z0-9][A-Za-z0-9._-]*\.html$/.test(relativePath)) {
    throw new Error('Only exact root English calculator paths are allowed: ' + relativePath);
  }
  const absolute = path.resolve(root, relativePath);
  const calculatorRoot = path.resolve(root, 'calculators') + path.sep;
  if (!absolute.startsWith(calculatorRoot) || !fs.existsSync(absolute) || !fs.lstatSync(absolute).isFile()) {
    throw new Error('Reviewed calculator file does not exist or is not a regular file: ' + relativePath);
  }
  return absolute;
}

function addNoindex(html) {
  if (/<meta\b[^>]*\bname\s*=\s*["'](?:robots|googlebot)["'][^>]*\bcontent\s*=\s*["'][^"']*\bnoindex\b/i.test(html) ||
      /<meta\b[^>]*\bcontent\s*=\s*["'][^"']*\bnoindex\b[^>]*\bname\s*=\s*["'](?:robots|googlebot)["']/i.test(html)) {
    return html;
  }
  const tag = '<meta name="robots" content="noindex,follow" data-fc-quality-review="hard-thin">';
  if (!/<head\b[^>]*>/i.test(html)) throw new Error('Cannot safely add noindex: missing <head> element');
  return html.replace(/<head\b[^>]*>/i, match => match + '\n' + tag);
}

function updateSitemap(sitemap, reviewedPaths) {
  const urls = new Set(reviewedPaths.map(p => 'https://friendlycalculator.in/' + p));
  return sitemap.replace(/<url>\s*<loc>([^<]+)<\/loc>[\s\S]*?<\/url>\s*/g, (block, loc) =>
    urls.has(loc.trim()) ? '' : block);
}

function applyReviewedNoindex(options = {}) {
  const root = path.resolve(options.root || ROOT);
  const manifest = options.manifest || path.join(root, 'docs', 'adsense-reviewed-noindex.txt');
  const apply = options.apply === true;
  const reviewed = readManifest(manifest);
  const changed = [];
  for (const relativePath of reviewed) {
    const absolute = resolveReviewedPath(relativePath, root);
    const before = fs.readFileSync(absolute, 'utf8');
    const after = addNoindex(before);
    if (after !== before) {
      changed.push(relativePath);
      if (apply) fs.writeFileSync(absolute, after);
    }
  }
  let sitemapRemoved = 0;
  if (apply && reviewed.length && fs.existsSync(path.join(root, 'sitemap.xml'))) {
    const sitemapPath = path.join(root, 'sitemap.xml');
    const before = fs.readFileSync(sitemapPath, 'utf8');
    const after = updateSitemap(before, reviewed);
    sitemapRemoved = (before.match(/<loc>/g) || []).length - (after.match(/<loc>/g) || []).length;
    if (after !== before) fs.writeFileSync(sitemapPath, after);
  }
  return { mode: apply ? 'apply-reviewed-only' : 'dry-run', reviewedCount: reviewed.length, changed, sitemapRemoved };
}

if (require.main === module) {
  const apply = process.argv.includes('--apply-reviewed-noindex');
  const result = applyReviewedNoindex({ apply });
  console.log(JSON.stringify(result, null, 2));
  if (!apply) console.log('Dry run only. No files changed. Add --apply-reviewed-noindex only after every manifest URL has been manually reviewed.');
}

module.exports = { readManifest, resolveReviewedPath, addNoindex, updateSitemap, applyReviewedNoindex };
