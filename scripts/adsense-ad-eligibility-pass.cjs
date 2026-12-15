#!/usr/bin/env node
'use strict';
/**
 * Static ad eligibility guard. Hard-coded publisher scripts are never allowed
 * in page HTML; any future ads must use the CMP-aware shared gate. Automatic
 * ads remain opt-in, and only substantive, indexable pages with >=400 visible
 * main words may retain data-fc-enable-auto-ads="true".
 *
 * Usage: node scripts/adsense-ad-eligibility-pass.cjs [directory] [--dry-run]
 */
const fs = require('node:fs');
const path = require('node:path');
const ROOT_ARG = process.argv.slice(2).filter(a => !a.startsWith('--'))[0];
const ROOT = ROOT_ARG ? path.resolve(ROOT_ARG) : path.resolve(__dirname, '..');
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
function applyAdEligibility(html) {
  // A direct publisher script can run before consent and bypass the shared gate,
  // even on an otherwise substantive page. Remove it from every page.
  let next = html.replace(directAdScriptRe, '');
  if (isIneligible(html)) {
    next = next.replace(attrRe, 'data-fc-enable-auto-ads="false"');
  }
  return next;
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
	  const hadDirectLoader = directAdScriptRe.test(html);
	  directAdScriptRe.lastIndex = 0;
	  const next = applyAdEligibility(html);
	  if (next !== html) {
	    if (ineligible && attrRe.test(html)) { candidates++; suppressed++; }
	    if (hadDirectLoader) directLoadersRemoved++;
	    if (!DRY) fs.writeFileSync(file, next);
	    changed.push(file);
	    continue;
	  }
	  if (ineligible) {
	    const hadOptIn = attrRe.test(html);
	    if (hadOptIn) { candidates++; suppressed++; }
	    if (/data-fc-enable-auto-ads\s*=\s*["']false["']/i.test(html)) alreadyFalse++;
	  } else if (/data-fc-enable-auto-ads\s*=\s*["']true["']/i.test(html)) eligible++;
	}
console.log(JSON.stringify({dryRun:DRY, eligible, suppressed, alreadyFalse, candidates, directLoadersRemoved, changed:changed.length}, null, 2));
}
if (require.main === module) run();
module.exports = {visibleMainWords, isIneligible, applyAdEligibility};
