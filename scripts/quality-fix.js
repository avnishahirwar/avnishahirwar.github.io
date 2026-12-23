// AdSense quality fix: noindex bulk template pages, retire broken tools, rebuild sitemap.
// Idempotent. Run: node scripts/quality-fix.js
const fs = require('fs');
const path = require('path');

const ROOT = process.cwd();
const CALC_DIR = path.join(ROOT, 'calculators');
const NOINDEX_TAG = '<meta name="robots" content="noindex,follow">';
const DISCLAIMER_SENTENCE = 'Calculators on the site provide illustrations based on user inputs and are not financial, tax, or investment advice.';
const results = { scanned: 0, noindexed: 0, alreadyNoindexed: 0 };

function walkHtml(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walkHtml(p, out);
    else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

// 1) noindex every /calculators/*.html (bulk template pages, kept live but out of search)
const calcDirs = [];
(function findCalcDirs(dir) {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name === 'calculators') calcDirs.push(p); else if (!e.name.startsWith('.')) findCalcDirs(p); }
  }
})(ROOT);
for (const CALC_DIR of calcDirs) {
  for (const file of walkHtml(CALC_DIR)) {
    results.scanned++;
    let html = fs.readFileSync(file, 'utf8');
    if (html.includes(DISCLAIMER_SENTENCE)) { html = html.split(DISCLAIMER_SENTENCE).join(''); html = html.replace(/<p>\s*<\/p>/g,''); fs.writeFileSync(file, html); }
    if (/<meta name="robots" content="[^"]*noindex/i.test(html)) { results.alreadyNoindexed++; continue; }
    // Pages that deliberately declare index (curated, reviewed pages) are never overridden.
    if (/<meta name="robots" content="index/i.test(html)) { results.keptIndexable = (results.keptIndexable || 0) + 1; continue; }
    if (/<head[^>]*>/i.test(html)) {
      html = html.replace(/<head[^>]*>/i, (m) => m + '\n' + NOINDEX_TAG);
    } else {
      html = NOINDEX_TAG + '\n' + html;
    }
    fs.writeFileSync(file, html);
    results.noindexed++;
  }
}

// 2) rebuild sitemap.xml without /calculators/ URLs (noindexed pages must not be listed)
const SITEMAP = path.join(ROOT, 'sitemap.xml');
if (fs.existsSync(SITEMAP)) {
  const xml = fs.readFileSync(SITEMAP, 'utf8');
  // Drop only URLs whose page is noindex (or missing); keep curated indexable pages listed.
  const kept = xml.replace(/<url>\s*<loc>([^<]*\/calculators\/[^<]*)<\/loc>[\s\S]*?<\/url>\s*/g, (block, loc) => {
    const file = path.join(ROOT, decodeURIComponent(loc.replace(/^https?:\/\/[^/]+\//, '')));
    try {
      const h = fs.readFileSync(file, 'utf8');
      return /<meta name="robots" content="[^"]*noindex/i.test(h) ? '' : block;
    } catch (e) { return ''; }
  });
  const newCount = (kept.match(/<loc>/g) || []).length;
  fs.writeFileSync(SITEMAP, kept);
  results.sitemapKept = newCount;
}

console.log(JSON.stringify(results)); 

// v3
// v4