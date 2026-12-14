#!/usr/bin/env node
'use strict';
// Performance guardrails (see PERFORMANCE_RULES.md). Exit 0 = pass, 1 = violation.

const fs = require('node:fs');
const path = require('node:path');

const ROOT = process.cwd();
let failures = 0;
const fail = (message) => { console.error('FAIL:', message); failures += 1; };
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

// 1) Homepage <head>: every external script must be async or defer.
const home = read('index.html');
const headMatch = home.match(/<head[\s\S]*?<\/head>/i);
const head = headMatch ? headMatch[0] : '';
for (const match of head.matchAll(/<script\b[^>]*>/g)) {
  const tag = match[0];
  if (/src=/.test(tag) && !/(\basync\b|\bdefer\b|type\s*=\s*["']application\/ld\+json["'])/.test(tag)) {
    fail('render-blocking script in homepage head: ' + tag.slice(0, 140));
  }
}

// 2) AdSense loader must be async when present.
const adsTag = home.match(/<script[^>]*adsbygoogle[^>]*>/);
if (adsTag && !/\basync\b/.test(adsTag[0])) fail('adsbygoogle loader is not async on homepage');

// 3) Stale "Auto Ads intentionally not loaded" comments must not return.
if (/AdSense auto ads are intentionally not loaded/.test(home)) fail('stale auto-ads comment on homepage');

// 4) fc-geo must not blanket-hide both homepage sections at first paint.
const geo = read(path.join('assets', 'fc-geo.js'));
if (/#top-20-calculators,#world-top-20-calculators,\[data-fc-country\]\{display:none!important\}/.test(geo)) {
  fail('fc-geo.js blanket-hides homepage sections (first-paint blank regression)');
}
if (!/defer/.test(home.match(/<script[^>]*fc-geo\.js[^>]*>/) ? home.match(/<script[^>]*fc-geo\.js[^>]*>/)[0] : '')) {
  fail('fc-geo.js script tag on homepage is not defer');
}

// 5) Homepage regression markers: publisher meta + async AdSense loader present.
if (!/<meta[^>]*name=["']publisher["']/.test(home)) fail('publisher meta missing on homepage');
if (!/<script[^>]*adsbygoogle/.test(home)) fail('AdSense loader missing on homepage');

// 6) meta refresh only allowed on noindex redirect stubs.
const walk = (dir, cb) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '.git' || entry.name === 'node_modules') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, cb);
    else if (entry.name.endsWith('.html')) cb(full);
  }
};
walk(ROOT, (file) => {
  const rel = path.relative(ROOT, file).split(path.sep).join('/');
  if (/^(tests|admin|avnish-ai|docs|config|functions|supabase|scripts)\//.test(rel)) return;
  let html;
  try { html = fs.readFileSync(file, 'utf8'); } catch { return; }
  if (html.length > 400000) return;
  if (/http-equiv\s*=\s*["']refresh/i.test(html) && !/noindex/i.test(html)) {
    fail('meta refresh on indexable page (must be noindex stub): ' + rel);
  }
});

if (failures) {
  console.error('perf-guardrails: %d violation(s)', failures);
  process.exit(1);
}
console.log('perf-guardrails: all checks passed');
