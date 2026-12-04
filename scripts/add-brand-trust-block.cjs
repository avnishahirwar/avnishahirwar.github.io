#!/usr/bin/env node
'use strict';
// Adds a consistent, truthful trust block (maintainer, last-updated from git,
// methodology/editorial/founder/corrections links, embed + API links) and
// shared brand icons to every indexable English calculator page. Idempotent.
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
function months(d) { return new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }); }
let changed = 0, skipped = 0;
for (const name of fs.readdirSync(dir)) {
  if (!name.endsWith('.html')) continue;
  const rel = 'calculators/' + name, file = path.join(dir, name);
  let h = fs.readFileSync(file, 'utf8');
  if (/<meta\b[^>]*name=["']robots["'][^>]*noindex/i.test(h) || h.includes(MARK)) { skipped++; continue; }
  const date = dates.get(rel);
  let head = '';
  if (!/rel=["']icon["']/.test(h)) head += '<link rel="icon" type="image/png" sizes="96x96" href="/favicon-96.png">';
  if (!/apple-touch-icon/.test(h)) head += '<link rel="apple-touch-icon" href="/apple-touch-icon.png">';
  if (!/rel=["']manifest["']/.test(h)) head += '<link rel="manifest" href="/manifest.webmanifest">';
  if (!/name=["']theme-color["']/.test(h)) head += '<meta name="theme-color" content="#101c2c">';
  const block = CSS + '<aside class="fc-trust" ' + MARK + ' aria-label="About this calculator"><h2>About this calculator</h2>' +
    '<p>Maintained by the Friendly Calculator editorial team under founder Avnish Ahirwar.' + (date ? ' Page last changed: ' + months(date) + '.' : '') +
    ' Results are estimates for planning and learning, not professional advice.</p>' +
    '<nav aria-label="Trust and reference links"><a href="/calculator/methodology.html">How we calculate</a><a href="/calculator/editorial-policy.html">Editorial policy</a>' +
    '<a href="/calculator/founder.html">Founder</a><a href="/calculator/contact.html">Report an error</a><a href="/embed/">Embed calculators</a><a href="/calculator/api.html">Calculator API</a></nav></aside>';
  if (!h.includes('</main>') || !h.includes('</head>')) { skipped++; continue; }
  if (head) h = h.replace('</head>', head + '</head>');
  h = h.replace('</main>', '</main>' + block);
  fs.writeFileSync(file, h); changed++;
}
console.log('Trust block added to ' + changed + ' pages; skipped ' + skipped + '.');
