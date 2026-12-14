// AdSense quality fix: noindex bulk template pages, retire broken tools, rebuild sitemap.
// Idempotent. Run: node scripts/quality-fix.js
const fs = require('fs');
const path = require('path');

const ROOT = process.cwd();
const CALC_DIR = path.join(ROOT, 'calculators');
const NOINDEX_TAG = '<meta name="robots" content="noindex,follow">';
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
if (fs.existsSync(CALC_DIR)) {
  for (const file of walkHtml(CALC_DIR)) {
    results.scanned++;
    let html = fs.readFileSync(file, 'utf8');
    if (/<meta name="robots" content="[^"]*noindex/i.test(html)) { results.alreadyNoindexed++; continue; }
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
  const kept = xml.replace(/<url>\s*<loc>[^<]*\/calculators\/[^<]*<\/loc>[\s\S]*?<\/url>\s*/g, '');
  const newCount = (kept.match(/<loc>/g) || []).length;
  fs.writeFileSync(SITEMAP, kept);
  results.sitemapKept = newCount;
}

console.log(JSON.stringify(results));
