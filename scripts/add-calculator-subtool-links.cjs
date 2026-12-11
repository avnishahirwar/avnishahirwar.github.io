#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const CALC_DIR = path.join(ROOT, 'calculators');
const INDEX_FILE = path.join(ROOT, 'assets', 'calculator-search-index.json');
const MARKER = 'data-fc-subtools="v1"';
const STOP = new Set([
  'calculator', 'calculators', 'converter', 'conversion', 'online', 'free', 'india',
  'the', 'and', 'for', 'with', 'from', 'to', 'of', 'in', 'on', 'a', 'an', 'vs', 'by',
  'tool', 'tools', 'estimate', 'estimated', 'calculate', 'calculation', 'page', 'guide',
]);

function esc(value) {
  return String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}
function tokens(value) {
  return new Set(String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(/\s+/).filter(x => x.length > 2 && !STOP.has(x)));
}
function clean(value) {
  return String(value || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}
function pageTitle(html, fallback) {
  const h = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
  if (h && clean(h[1])) return clean(h[1]);
  const t = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  return clean(t ? t[1].replace(/\s*\|\s*Friendly Calculator.*$/i, '') : fallback);
}
function isNoindex(html) { return /<meta\b[^>]*name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(html); }
function isRedirect(html) { return /(?:http-equiv=["']refresh|location\.replace\(|redirecting|has moved to)/i.test(html); }

const index = JSON.parse(fs.readFileSync(INDEX_FILE, 'utf8'));
const entries = index.filter(x => x && typeof x.url === 'string' && x.url.startsWith('/calculators/') && !x.url.includes('/calculators/sub-tools/'));
const byUrl = new Map(entries.map(x => [x.url, x]));
const files = fs.readdirSync(CALC_DIR).filter(x => x.endsWith('.html'));
const all = new Map();
for (const file of files) {
  const html = fs.readFileSync(path.join(CALC_DIR, file), 'utf8');
  const url = `/calculators/${file}`;
  const entry = byUrl.get(url);
  all.set(url, {
    url,
    file,
    html,
    title: pageTitle(html, file.replace(/\.html$/, '').replace(/-/g, ' ')),
    category: entry?.category || '',
    description: entry?.description || '',
    tokens: tokens(`${entry?.name || ''} ${entry?.keywords || ''} ${file.replace(/\.html$/, '')}`),
    eligible: !isNoindex(html) && !isRedirect(html),
  });
}

function relatedFor(item) {
  const candidates = [];
  for (const candidate of all.values()) {
    if (!candidate.eligible || candidate.url === item.url) continue;
    let score = 0;
    if (item.category && candidate.category === item.category) score += 8;
    for (const token of item.tokens) if (candidate.tokens.has(token)) score += 2;
    if (/sub-tools/.test(candidate.url)) score -= 2;
    if (score > 0) candidates.push({ candidate, score });
  }
  candidates.sort((a, b) => b.score - a.score || a.candidate.title.localeCompare(b.candidate.title));
  const picked = [];
  const seen = new Set();
  for (const { candidate } of candidates) {
    if (seen.has(candidate.url)) continue;
    seen.add(candidate.url); picked.push(candidate);
    if (picked.length === 6) break;
  }
  if (picked.length < 3) {
    const fallbackUrls = [
      '/calculators/liturgical-calendar-calculator.html',
      '/calculators/advent-date-calculator.html',
      '/calculators/pentecost-date-calculator.html',
      '/calculators/ash-wednesday-date-calculator.html',
      '/calculators/easter-calculator.html'
    ];
    for (const url of fallbackUrls) {
      const candidate = all.get(url);
      if (!candidate || !candidate.eligible || candidate.url === item.url || seen.has(candidate.url)) continue;
      seen.add(candidate.url); picked.push(candidate);
      if (picked.length === 6) break;
    }
  }
  return picked;
}

let changed = 0;
let skipped = 0;
for (const item of all.values()) {
  if (!item.eligible || item.html.includes(MARKER) || /id=["']related-calculators["']/i.test(item.html)) { skipped++; continue; }
  const related = relatedFor(item);
  if (related.length < 3) { skipped++; continue; }
  const links = related.map(x => `<li><a href="${esc(x.url)}">${esc(x.title)}</a></li>`).join('');
  const section = `<section class="content fc-subtools" ${MARKER} aria-labelledby="fc-subtools-title"><h2 id="fc-subtools-title">Related sub-calculators</h2><p>Continue with a focused calculator for a closely related scenario. These links use existing canonical pages; compare the formula, units and assumptions before relying on a result.</p><ul>${links}</ul><p><a href="/calculator/sub-tools.html">Browse the full calculator sub-tools directory</a></p></section>`;
  const next = item.html.includes('</main>') ? item.html.replace('</main>', `${section}</main>`) : item.html.replace('</body>', `${section}</body>`);
  if (next === item.html) { skipped++; continue; }
  fs.writeFileSync(path.join(CALC_DIR, item.file), next);
  changed++;
}
console.log(JSON.stringify({ calculatorFiles: files.length, eligible: [...all.values()].filter(x => x.eligible).length, changed, skipped }, null, 2));
