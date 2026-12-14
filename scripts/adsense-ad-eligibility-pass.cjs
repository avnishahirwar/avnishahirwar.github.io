#!/usr/bin/env node
'use strict';
/**
 * Static ad eligibility guard. Ads remain opt-in, and this pass makes the
 * opt-in explicit: only substantive, indexable pages with >=400 visible main
 * words retain data-fc-enable-auto-ads="true". All other pages are set to
 * false so a future template change cannot accidentally load ads.
 *
 * Usage: node scripts/adsense-ad-eligibility-pass.cjs [site-root] [--dry-run]
 */
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(process.argv.slice(2).find(a => !a.startsWith('--')) || path.join(__dirname, '..'));
const DRY = process.argv.includes('--dry-run');
const SKIP = new Set(['.git','node_modules','tests','docs','docs','admin','config','_data','avnish-ai']);
const attrRe = /data-fc-enable-auto-ads\s*=\s*(["'])true\1/i;
const directAdScriptRe = /<script\b(?=[^>]*\bsrc\s*=\s*["'][^"']*pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js[^"']*["'])[^>]*>\s*<\/script\s*>/gi;
function visibleMainWords(html) {
  let s = html.replace(/<(script|style|svg|noscript|template)\b[\s\S]*?<\/\1\s*>/gi, ' ');
  const main = s.match(/<main\b[\s\S]*?<\/main\s*>/i);
  if (!main) return 0;
  return main[0].replace(/<[^>]+>/g, ' ').replace(/&[^;]+;/g, ' ').trim().split(/\s+/).filter(Boolean).length;
}
function isIneligible(html) {
  if (!/<main\b/i.test(html)) return true;
  if (/<meta\b[^>]*name=["'](?:robots|googlebot)["'][^>]*content=["'][^"']*noindex/i.test(html) || /<meta\b[^>]*content=["'][^"']*noindex[^"']*["'][^>]*name=["'](?:robots|googlebot)["']/i.test(html)) return true;
  if (/<meta\b[^>]*http-equiv=["']refresh["']/i.test(html)) return true;
  if (/<html\b[^>]*data-locale-publication=["']fallback["']/i.test(html)) return true;
  if (/<html\b[^>]*data-quality-pass=["']thin["']/i.test(html)) return true;
  return visibleMainWords(html) < 400;
}
function refreshScriptVersion(html, filename) {
  const pattern = new RegExp('((?:src|href)\\s*=\\s*["\\'][^"\\']*\\/?assets\\/' + filename + '\\.js)(?:\\?[^"\\']*)?(["\\'])', 'gi');
  return html.replace(pattern, '$1?v=20261214-cmp-ready-v1$2');
}
function applyAdEligibility(html) {
  // The shared site shell is the only allowed AdSense loader. It waits for the
  // Google CMP readiness callback and then checks canonical host, explicit
  // opt-in, indexability and substantive main content before loading ads.
  // Remove hard-coded loaders from every page so async HTML tags cannot race
  // the CMP bootstrap and bypass that central gate.
  const eligibleHtml = isIneligible(html)
    ? html.replace(attrRe, 'data-fc-enable-auto-ads="false"')
    : html;
  const freshCmp = refreshScriptVersion(eligibleHtml, 'fc-cmp');
  const freshShell = refreshScriptVersion(freshCmp, 'site-shell');
  const freshGate = refreshScriptVersion(freshShell, 'adsense-domain-gate');
  return freshGate.replace(directAdScriptRe, '');
}
function walk(dir, out=[]) {
  for (const ent of fs.readdirSync(dir, {withFileTypes:true})) {
    if (SKIP.has(ent.name)) continue;
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p, out);
    else if (ent.name.endsWith('.html')) out.push(p);
  }
  return out;
}
let eligible=0, suppressed=0, alreadyFalse=0, candidates=0, directLoadersRemoved=0;
const changed=[];
function run() {
for (const file of walk(ROOT)) {
  const html = fs.readFileSync(file, 'utf8');
  if (!/<html\b/i.test(html)) continue;
  const ineligible = isIneligible(html);
  if (ineligible) {
    const hadOptIn = attrRe.test(html);
    const hadDirectLoader = directAdScriptRe.test(html);
    directAdScriptRe.lastIndex = 0;
    const next = applyAdEligibility(html);
    if (next !== html) {
      if (hadOptIn) { candidates++; suppressed++; }
      if (hadDirectLoader) directLoadersRemoved++;
      if (!DRY) fs.writeFileSync(file, next);
      changed.push(file);
    } else if (/data-fc-enable-auto-ads\s*=\s*["']false["']/i.test(html)) alreadyFalse++;
  } else if (/data-fc-enable-auto-ads\s*=\s*["']true["']/i.test(html)) eligible++;
}
console.log(JSON.stringify({dryRun:DRY, eligible, suppressed, alreadyFalse, candidates, directLoadersRemoved, changed:changed.length}, null, 2));
}
if (require.main === module) run();
module.exports = {visibleMainWords, isIneligible, applyAdEligibility};
