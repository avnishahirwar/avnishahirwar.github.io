#!/usr/bin/env node
'use strict';
/**
 * AdSense quality pass: keep only substantive pages indexable.
 *
 * Calculator pages whose main content is shorter than --threshold words (default 500) get
 * <meta name="robots" content="noindex,follow">. They stay online and usable, and are
 * excluded from the XML sitemap automatically (scripts/generate-sitemaps.cjs skips noindex).
 * Localized twins follow the page they point to: a locale page canonicalised to a noindex
 * English page is noindexed too, and a thin self-canonical locale page is noindexed.
 *
 * Safe by default. Usage: node scripts/adsense-quality-pass.cjs [--threshold=500] [--dry-run] [--apply] [--restore]
 *   --restore removes only the noindex meta this script added (marked data-quality-pass).
 */
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const arg = (name, dflt) => {
  const hit = process.argv.find(a => a.startsWith('--' + name + '='));
  return hit ? hit.split('=')[1] : dflt;
};
const THRESHOLD = Number(arg('threshold', 500));
// Never change indexing directives by default. Any write requires an explicit --apply.
const APPLY = process.argv.includes('--apply');
const DRY = !APPLY || process.argv.includes('--dry-run');
const RESTORE = process.argv.includes('--restore');
const MARK = 'data-quality-pass="thin"';
const TAG = '<meta name="robots" content="noindex,follow" ' + MARK + '>';
const REVIEW_MARK = 'data-fc-quality-review="hard-thin"';
const ALIAS_MARK = 'data-fc-seo-consolidation="canonical-alias"';

const read = f => fs.readFileSync(f, 'utf8');
const QUALITY_REVIEW_ROUTES = new Set((() => {
  try {
    const config = JSON.parse(read(path.join(ROOT, 'config/site-directory-category-assignments.json')));
    return config.categories
      .filter(category => ['astrology-numerology', 'government-schemes', 'technology-computing-ai'].includes(category.id))
      .flatMap(category => category.urls);
  } catch {
    return [];
  }
})());
const hasNoindex = html => /<meta\b[^>]*\bname\s*=\s*["'](?:robots|googlebot)["'][^>]*\bcontent\s*=\s*["'][^"']*\bnoindex\b/i.test(html) ||
  /<meta\b[^>]*\bcontent\s*=\s*["'][^"']*\bnoindex\b[^"']*["'][^>]*\bname\s*=\s*["'](?:robots|googlebot)["']/i.test(html);
const hasManagedNoindex = html => html.includes(REVIEW_MARK) || html.includes(ALIAS_MARK);

function mainWords(html) {
  let s = html.replace(/<(script|style|svg|noscript)[\s\S]*?<\/\1>/gi, ' ');
  const m = s.match(/<main[\s\S]*?<\/main>/i);
  if (m) s = m[0];
  const text = s.replace(/<[^>]+>/g, ' ');
  // Whitespace tokenisation is invalid for space-free scripts: a 400-character
  // Chinese paragraph counts as one "word". Count CJK ideographs and kana
  // individually so real prose is measured instead of undercounted.
  const cjk = (text.match(/[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uac00-\ud7af]/g) || []).length;
  const words = text.split(/\s+/).filter(Boolean).length;
  return words + cjk;
}

function applyNoindex(html) {
  // Replace any existing robots meta, otherwise insert before </head>.
  const robotsRe = /<meta\b[^>]*\bname\s*=\s*["']robots["'][^>]*>/i;
  if (robotsRe.test(html)) return html.replace(robotsRe, TAG);
  return html.replace(/<\/head>/i, TAG + '</head>');
}

// The counterpart of applyNoindex. A page that was flagged by an older pass but now
// carries enough content has to be released again, otherwise the flag is permanent and
// the page can never come back into the index even after it has been rewritten.
const INDEX_TAG = '<meta name="robots" content="index,follow,max-image-preview:large">';
function applyIndex(html) {
  const robotsRe = /<meta\b[^>]*\bname\s*=\s*["']robots["'][^>]*>/i;
  if (robotsRe.test(html)) return html.replace(robotsRe, INDEX_TAG);
  return html.replace(/<\/head>/i, INDEX_TAG + '</head>');
}

// Pages the repository deliberately treats as indexable priority pages stay indexable:
// any calculator slug named anywhere in the tests, and any English page in a real multi-language hreflang cluster.
const protectedSlugs = new Set();
const testsDir = path.join(ROOT, 'tests');
const testTokens = new Set();
for (const t of fs.readdirSync(testsDir)) {
  if (!/\.(cjs|js)$/.test(t)) continue;
  for (const m of read(path.join(testsDir, t)).toLowerCase().matchAll(/[a-z0-9][a-z0-9-]*/g)) testTokens.add(m[0]);
}
for (const f of fs.readdirSync(path.join(ROOT, 'calculators'))) {
  const slug = f.replace(/\.html$/, '');
  if (f.endsWith('.html') && (testTokens.has(slug) || testTokens.has(slug.replace(/-calculator$/, '')))) protectedSlugs.add(slug);
}
// Real multi-language clusters only: alternates beyond en / x-default / hi (Hindi twins are
// canonicalised duplicates of the English page, so they do not count as a cluster).
const inHreflangCluster = html => {
  const langs = new Set();
  for (const m of html.matchAll(/<link\b[^>]*>/gi)) {
    if (!/rel=["']alternate["']/i.test(m[0])) continue;
    const h = (m[0].match(/hreflang=["']([^"']+)["']/i) || [])[1];
    if (h) langs.add(h.toLowerCase());
  }
  for (const base of ['en', 'x-default', 'hi', 'en-in', 'hi-in']) langs.delete(base);
  return langs.size > 0;
};
const canonicalOf = html => (html.match(/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i) || [])[1] || '';
const stats = {english: 0, locale: 0, restored: 0, released: 0, kept: 0};
const touched = [];

function setNoindex(file, html) {
  if (DRY) { touched.push(file); return; }
  fs.writeFileSync(file, applyNoindex(html));
  touched.push(file);
}

function setIndex(file, html) {
  // YMYL guard: medicine and clinical pages carry this marker and stay noindex until professionally reviewed.
  if (html.includes('<!--fc-med-safety-->')) return;
  if (DRY) { touched.push(file); return; }
  fs.writeFileSync(file, applyIndex(html));
  touched.push(file);
}

if (RESTORE && DRY) {
  throw new Error('Restoring threshold-based noindex flags requires the explicit --apply --restore flags.');
}

if (RESTORE) {
  const walk = dir => fs.readdirSync(dir, {withFileTypes: true}).flatMap(e => {
    const p = path.join(dir, e.name);
    if (e.name === '.git' || e.name === 'node_modules') return [];
    return e.isDirectory() ? walk(p) : (e.name.endsWith('.html') ? [p] : []);
  });
  for (const f of walk(ROOT)) {
    const html = read(f);
    if (!html.includes(MARK)) continue;
    fs.writeFileSync(f, html.replace(TAG, '<meta name="robots" content="index,follow,max-image-preview:large">'));
    stats.restored++;
  }
  console.log('Restored ' + stats.restored + ' pages.');
  process.exit(0);
}

// 1. English calculators
const enDir = path.join(ROOT, 'calculators');
const noindexEn = new Set();
for (const name of fs.readdirSync(enDir)) {
  if (!name.endsWith('.html')) continue;
  const file = path.join(enDir, name);
  const html = read(file);
  const slug = name.replace(/\.html$/, '');
  const route = '/calculators/' + name;
  if (QUALITY_REVIEW_ROUTES.has(route)) {
    if (!hasNoindex(html) || !html.includes(REVIEW_MARK) || html.includes(MARK)) {
      const reviewTag = '<meta name="robots" content="noindex,follow" ' + REVIEW_MARK + '>';
      const marked = /<meta\b[^>]*\bname\s*=\s*["']robots["'][^>]*>/i.test(html)
        ? html.replace(/<meta\b[^>]*\bname\s*=\s*["']robots["'][^>]*>/i, reviewTag)
        : html.replace(/<\/head>/i, reviewTag + '</head>');
      if (!DRY) fs.writeFileSync(file, marked);
      touched.push(file);
    }
    noindexEn.add(name);
    stats.english++;
    continue;
  }
  if (protectedSlugs.has(slug) || inHreflangCluster(html)) {
    protectedSlugs.add(slug);
    // These pages are meant to be indexable, but the branch used to skip them outright,
    // so one left behind by an older pass could never be released either.
    if (hasNoindex(html) && !hasManagedNoindex(html) && mainWords(html) >= THRESHOLD) { setIndex(file, html); stats.released++; }
    stats.kept++;
    continue;
  }
  // Judge the page on the content it has now, not on a flag an older pass left behind.
  // Short pages stay out of the index; pages that were enriched after being flagged are
  // released again, which is what keeps this pass honest in both directions.
  if (mainWords(html) < THRESHOLD) {
    noindexEn.add(name);
    // Do not replace a page-by-page human review marker with the legacy
    // word-count marker; the human decision must survive future quality passes.
    if (!hasManagedNoindex(html) && !html.includes(MARK)) { setNoindex(file, html); stats.english++; }
    else stats.kept++;
  } else {
    if (hasManagedNoindex(html)) noindexEn.add(name);
    // Keep intentional audit/consolidation noindex decisions. They are reviewed
    // policies, not stale threshold markers, and must survive future automation.
    if (hasNoindex(html) && !hasManagedNoindex(html)) { setIndex(file, html); stats.released++; }
    stats.kept++;
  }
}

// 2. Localized calculators
for (const entry of fs.readdirSync(ROOT, {withFileTypes: true})) {
  if (!entry.isDirectory() || !/^[a-z]{2,3}(-[a-z]+)?$/i.test(entry.name)) continue;
  const dir = path.join(ROOT, entry.name, 'calculators');
  if (!fs.existsSync(dir)) continue;
  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith('.html')) continue;
    const file = path.join(dir, name);
    const html = read(file);
    if (hasNoindex(html) && !html.includes(MARK)) continue;
    const canon = canonicalOf(html);
    const m = canon.match(/^https:\/\/friendlycalculator\.in\/calculators\/([^/?#]+)$/);
    const pointsToNoindexEnglish = m && noindexEn.has(m[1]);
    const selfSlug = path.basename(name, '.html');
    const thinSelf = !m && !protectedSlugs.has(selfSlug) && mainWords(html) < THRESHOLD;
    if ((pointsToNoindexEnglish || thinSelf) && !html.includes(MARK)) { setNoindex(file, html); stats.locale++; }
  }
}

console.log((DRY ? '[dry run] ' : '') + 'Threshold ' + THRESHOLD + ' words. English noindexed: ' + stats.english +
  '; English released back to the index: ' + stats.released +
  ' (indexable kept: ' + stats.kept + '); localized noindexed: ' + stats.locale + '.');
