// Generates sitemap.xml, rss.xml and report.md by crawling friendlycalculator.in
import fs from 'node:fs';

const SITE = process.env.SITE || 'https://friendlycalculator.in';
const START = SITE + '/calculator/site-directory.html';

async function fetchText(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(url + ' -> ' + res.status);
  return res.text();
}

function extract(html, base) {
  const urls = [...html.matchAll(/href="([^"#]+)"/g)].map(m => m[1]);
  return urls.filter(u => u.startsWith('/') || u.startsWith(base))
    .map(u => u.startsWith('/') ? base + u : u)
    .filter(u => u.includes('friendlycalculator.in') && !u.includes('#'));
}

function pageMeta(html) {
  const t = (html.match(/<title[^>]*>([^<]*)<\/title>/i) || [])[1] || '';
  const d = (html.match(/<meta name="description" content="([^"]*)"/i) || [])[1] || '';
  return { title: t.trim(), desc: d.trim() };
}

const today = new Date().toISOString().slice(0, 10);
const seen = new Set();
const queue = [SITE + '/', START];
const pages = [];
const errors = [];

while (queue.length && seen.size <= 800) {
  const url = queue.shift();
  if (seen.has(url)) continue;
  seen.add(url);
  try {
    const html = await fetchText(url);
    const meta = pageMeta(html);
    pages.push({ url, ...meta });
    for (const u of extract(html, SITE)) if (!seen.has(u)) queue.push(u);
  } catch (e) {
    errors.push(String(e));
  }
}

const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  pages.map(p => '  <url><loc>' + p.url + '</loc><lastmod>' + today + '</lastmod></url>').join('\n') + '\n</urlset>';
fs.writeFileSync('sitemap.xml', sitemap);

const esc = s => s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
const items = pages.slice(0, 30).map(p =>
  '    <item><title>' + esc(p.title || p.url) + '</title><link>' + p.url + '</link><description>' + esc(p.desc) + '</description><pubDate>' + new Date().toUTCString() + '</pubDate></item>'
).join('\n');
const rss = '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>Friendly Calculator</title><link>' + SITE + '</link><description>Free online calculators</description>\n' + items + '\n</channel></rss>';
fs.writeFileSync('rss.xml', rss);

const missingDesc = pages.filter(p => !p.desc).length;
const missingTitle = pages.filter(p => !p.title).length;
const health = Math.round(((pages.length - missingDesc - missingTitle) / Math.max(pages.length,1)) * 100);
const report = ['# Daily Site Report ' + today, '',
  '- Pages crawled: ' + pages.length,
  '- Errors: ' + errors.length,
  '- Pages missing title: ' + missingTitle,
  '- Pages missing meta description: ' + missingDesc,
  '- Meta health score: ' + health + '/100', '',
  errors.length ? ('## Errors\n' + errors.map(e => '- ' + e).join('\n')) : 'No fetch errors.'].join('\n');
fs.writeFileSync('report.md', report);

console.log('pages:', pages.length, 'errors:', errors.length, 'health:', health);
