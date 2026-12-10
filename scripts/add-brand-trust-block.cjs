#!/usr/bin/env node
'use strict';
// Adds or refreshes a truthful, consistent trust block and shared brand icons
// on every indexable English calculator page. Idempotent.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const ROOT = process.cwd();
const dir = path.join(ROOT, 'calculators');
const dates = new Map();
let cur = '';
for (const line of execFileSync('git', ['log', '--format=@@%cs', '--name-only', '--no-renames', '--', 'calculators/*.html'],
  { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 }).split('\n')) {
  if (line.startsWith('@@')) cur = line.slice(2); else if (line && cur && !dates.has(line)) dates.set(line, cur);
}
const MARK = 'data-fc-trust="1"';
const CSS = '<style>.fc-trust{max-width:960px;margin:28px auto;padding:16px 18px;border:1px solid #dfe5eb;border-radius:12px;background:#f7f9fb;color:#172638;font:14px/1.6 system-ui,sans-serif}.fc-trust h2{font-size:1rem;margin:0 0 6px}.fc-trust p{margin:4px 0}.fc-trust nav{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:8px}.fc-trust a{color:#0b5cab}</style>';
function months(d) {
  return new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'
  });
}
function buildBlock(date) {
  return CSS + '<aside class="fc-trust" ' + MARK + ' aria-label="About this calculator"><h2>About this calculator</h2>' +
    '<p>Maintained by Friendly Calculator. Founded by Avnish Ahirwar.' +
    (date ? ' Last updated: ' + months(date) + '.' : '') +
    ' Each result follows the inputs and method shown on this page. Review the assumptions and source references that apply to your calculation.</p>' +
    '<nav aria-label="Trust and reference links"><a href="/calculator/methodology.html">How we calculate</a><a href="/calculator/editorial-policy.html">Editorial policy</a>' +
    '<a href="/calculator/founder.html">Founder</a><a href="/calculator/contact.html">Report an error</a><a href="/embed/">Embed calculators</a><a href="/calculator/api.html">Calculator API</a></nav></aside>';
}
function ensureTrustBlock(html, date) {
  let next = html;
  let head = '';
  if (!/rel=["']icon["']/.test(next)) head += '<link rel="icon" type="image/png" sizes="96x96" href="/favicon-96.png">';
  if (!/apple-touch-icon/.test(next)) head += '<link rel="apple-touch-icon" href="/apple-touch-icon.png">';
  if (!/rel=["']manifest["']/.test(next)) head += '<link rel="manifest" href="/manifest.webmanifest">';
  if (!/name=["']theme-color["']/.test(next)) head += '<meta name="theme-color" content="#101c2c">';
  if (head && next.includes('</head>')) next = next.replace('</head>', head + '</head>');
  const block = buildBlock(date);
  if (next.includes(MARK)) {
    const pattern = /<aside class="fc-trust"[^>]*data-fc-trust="1"[\s\S]*?<\/aside>/;
    return pattern.test(next) ? next.replace(pattern, block) : next;
  }
  return next.includes('</main>') ? next.replace('</main>', '</main>' + block) : next;
}
function main() {
  let changed = 0, skipped = 0;
  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith('.html')) continue;
    const rel = 'calculators/' + name, file = path.join(dir, name);
    const original = fs.readFileSync(file, 'utf8');
    if (/<meta\b[^>]*name=["']robots["'][^>]*noindex/i.test(original)) { skipped++; continue; }
    const updated = ensureTrustBlock(original, dates.get(rel));
    if (updated === original) { skipped++; continue; }
    fs.writeFileSync(file, updated);
    changed++;
  }
  console.log('Trust block added or refreshed on ' + changed + ' pages; skipped ' + skipped + '.');
}
if (require.main === module) main();
module.exports = {MARK, buildBlock, ensureTrustBlock};
