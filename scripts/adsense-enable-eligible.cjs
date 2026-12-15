#!/usr/bin/env node
'use strict';
/**
 * Turn on the shared, CMP-aware AdSense gate for every page that already
 * satisfies the site's own eligibility rule.
 *
 * The publisher script itself is never written into page HTML: this pass only
 * sets data-fc-enable-auto-ads="true" and makes sure the domain gate is loaded.
 * Whether an ad is actually requested is still decided in the browser by
 * assets/adsense-domain-gate.js after the consent platform reports ready.
 *
 * Usage: node scripts/adsense-enable-eligible.cjs [directory] [--dry-run]
 */
const fs = require('node:fs');
const path = require('node:path');
const { isIneligible, visibleMainWords } = require('./adsense-ad-eligibility-pass.cjs');

const ROOT_ARG = process.argv.slice(2).filter(a => !a.startsWith('--'))[0];
const ROOT = ROOT_ARG ? path.resolve(ROOT_ARG) : path.resolve(__dirname, '..');
const DRY = process.argv.includes('--dry-run');
const SKIP = new Set(['.git', 'node_modules', 'tests', 'docs', 'admin', 'config', '_data', 'avnish-ai']);
const GATE = '/assets/adsense-domain-gate.js';
const TRUE_RE = /data-fc-enable-auto-ads\s*=\s*(["'])true\1/i;
const FALSE_RE = /data-fc-enable-auto-ads\s*=\s*(["'])false\1/i;

function walk(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(ent.name)) continue;
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p, out);
    else if (ent.name.endsWith('.html')) out.push(p);
  }
  return out;
}

function enable(html) {
  let next = html;
  if (FALSE_RE.test(next)) next = next.replace(FALSE_RE, 'data-fc-enable-auto-ads="true"');
  else if (!TRUE_RE.test(next)) {
    next = next.replace(/<html\b([^>]*)>/i, (m, attrs) => `<html${attrs} data-fc-enable-auto-ads="true">`);
  }
  if (!next.includes(GATE)) {
    const tag = `<script defer src="${GATE}"></script>`;
    if (/<\/head\s*>/i.test(next)) next = next.replace(/<\/head\s*>/i, `${tag}</head>`);
    else next = next.replace(/<\/body\s*>/i, `${tag}</body>`);
  }
  return next;
}

let eligible = 0, enabled = 0, gateAdded = 0, ineligibleTrue = 0;
const changed = [];
for (const file of walk(ROOT)) {
  const html = fs.readFileSync(file, 'utf8');
  if (!/<html\b/i.test(html)) continue;
  const words = visibleMainWords(html);
  if (isIneligible(html)) {
    if (TRUE_RE.test(html)) ineligibleTrue++;
    continue;
  }
  eligible++;
  const next = enable(html);
  if (next !== html) {
    enabled++;
    if (!html.includes(GATE)) gateAdded++;
    if (!DRY) fs.writeFileSync(file, next);
    changed.push(path.relative(ROOT, file));
  }
}
console.log(JSON.stringify({
  dryRun: DRY, eligiblePages: eligible, pagesEnabled: enabled, gateScriptAdded: gateAdded,
  ineligibleStillTrue: ineligibleTrue, sample: changed.slice(0, 5), sampleWords: 0
}, null, 2));
