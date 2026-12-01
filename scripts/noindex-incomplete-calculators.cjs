#!/usr/bin/env node
'use strict';

/**
 * Hide incomplete calculator shells without deleting their files.
 * Detects explicit directory placeholders and empty calculator content, adds
 * noindex,follow, and propagates noindex to localized twins that canonicalize
 * to an incomplete English calculator.
 *
 * Usage: node scripts/noindex-incomplete-calculators.cjs [--dry-run]
 */
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const DRY = process.argv.includes('--dry-run');
const TAG = '<meta name="robots" content="noindex,follow" data-incomplete-audit="true">';
const PLACEHOLDER = /requested calculator in (?:the )?friendly calculator directory|requested calculator (?:page )?(?:is )?(?:in the )?directory|calculator content (?:is|will be) added soon|this calculator (?:is )?(?:under construction|coming soon)/i;

function hasNoindex(html) {
  return /<meta\b[^>]*\bname\s*=\s*["'](?:robots|googlebot)["'][^>]*\bcontent\s*=\s*["'][^"']*\bnoindex\b/i.test(html) ||
    /<meta\b[^>]*\bcontent\s*=\s*["'][^"']*\bnoindex\b[^"']*["'][^>]*\bname\s*=\s*["'](?:robots|googlebot)["']/i.test(html);
}

function hasIncompleteContent(html) {
  const source = String(html || '');
  if (PLACEHOLDER.test(source)) return true;
  const match = source.match(/<main\b[\s\S]*?<\/main>/i) || source.match(/<body\b[\s\S]*?<\/body>/i);
  if (!match) return false;
  const content = match[0];
  const visible = content
    .replace(/<(script|style|svg|noscript)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(?:nbsp|amp|lt|gt|quot|#39);/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const hasControls = /<(?:input|select|textarea|button)\b/i.test(content);
  return visible.length < 35 && !hasControls;
}

function canonicalOf(html, relative) {
  const tag = html.match(/<link\b[^>]*\brel\s*=\s*["']canonical["'][^>]*>/i);
  const href = tag && tag[0].match(/\bhref\s*=\s*["']([^"']+)["']/i);
  if (href) {
    try {
      const url = new URL(href[1], 'https://friendlycalculator.in');
      if (url.origin === 'https://friendlycalculator.in' && !url.search && !url.hash) return url.href;
    } catch {}
  }
  return 'https://friendlycalculator.in/' + relative.split(path.sep).join('/');
}

function applyNoindex(html) {
  const robots = /<meta\b[^>]*\bname\s*=\s*["']robots["'][^>]*>/i;
  if (robots.test(html)) return html.replace(robots, TAG);
  return html.replace(/<\/head>/i, TAG + '</head>');
}

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    if (['.git', 'node_modules', 'tests', 'scripts', 'admin', 'artifacts'].includes(entry.name)) continue;
    const absolute = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(absolute, out);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.html')) {
      const relative = path.relative(ROOT, absolute);
      const parts = relative.split(path.sep);
      if (parts.includes('calculators') || parts.includes('international')) out.push({absolute, relative});
    }
  }
  return out;
}

function main() {
  const pages = walk(ROOT);
  const noindexCanonicals = new Set();
  const stats = {scanned: pages.length, english: 0, localized: 0, alreadyNoindex: 0};
  const pending = [];

  for (const page of pages) {
    const html = fs.readFileSync(page.absolute, 'utf8');
    if (hasNoindex(html)) {
      stats.alreadyNoindex++;
      const canonical = canonicalOf(html, page.relative);
      if (canonical === 'https://friendlycalculator.in/' + page.relative.split(path.sep).join('/')) {
        noindexCanonicals.add(canonical);
      }
      continue;
    }
    if (!hasIncompleteContent(html)) continue;
    pending.push(page);
    const canonical = canonicalOf(html, page.relative);
    if (canonical === 'https://friendlycalculator.in/' + page.relative.split(path.sep).join('/')) {
      noindexCanonicals.add(canonical);
    }
    if (page.relative.split(path.sep).some(part => /^[a-z]{2,3}$/i.test(part))) stats.localized++;
    else stats.english++;
  }

  for (const page of pages) {
    if (pending.some(item => item.absolute === page.absolute)) continue;
    const html = fs.readFileSync(page.absolute, 'utf8');
    if (hasNoindex(html)) continue;
    const canonical = canonicalOf(html, page.relative);
    if (!noindexCanonicals.has(canonical)) continue;
    pending.push(page);
    if (page.relative.split(path.sep).some(part => /^[a-z]{2,3}$/i.test(part))) stats.localized++;
    else stats.english++;
  }

  for (const page of pending) {
    if (!DRY) fs.writeFileSync(page.absolute, applyNoindex(fs.readFileSync(page.absolute, 'utf8')));
  }

  console.log((DRY ? '[dry run] ' : '') + 'Scanned ' + stats.scanned +
    ' calculator pages; noindexed ' + pending.length + ' incomplete pages (' +
    stats.english + ' English, ' + stats.localized + ' localized); already noindex: ' +
    stats.alreadyNoindex + '. No calculator files were deleted.');
  if (DRY && pending.length) console.log(pending.map(page => page.relative).join('\n'));
  return stats;
}

if (require.main === module) main();
module.exports = {hasNoindex, hasIncompleteContent, canonicalOf, applyNoindex};
