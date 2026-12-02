// Generates sitemap.xml, news-sitemap.xml, rss.xml and report.md by crawling friendlycalculator.in
import fs from 'node:fs';

const SITE = process.env.SITE || 'https://friendlycalculator.in';
const START = SITE + '/calculator/site-directory.html';
const NEWS_START = SITE + '/news/';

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
  const pub = (html.match(/datePublished"?:?"?\s*"?([\dTP:+.-]+)/i) || html.match(/Published (\d{1,2} \w+ \d{4})/i) || [])[1] || '';
  return { title: t.trim(), desc: d.trim(), pub };
}

async function crawl(start, limit) {
  const seen = new Set();
  const queue = [start];
  const pages = [];
  const errors = [];
  while (queue.length && seen.size <= limit) {
    const url = queue.shift();
    if (seen.has(url)) continue;
    seen.add(url);
    try {
      const html = await fetchText(url);
      pages.push({ url, ...pageMeta(html) });
      for (const u of extract(html, SITE)) if (!seen.has(u)) queue.push(u);
    } catch (e) { errors.push(String(e)); }
  }
  return { pages, errors };
}

const today = new Date().toISOString().slice(0, 10);

// Full site crawl for sitemap
const site = await crawl(SITE + '/', 800);
const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  site.pages.map(p => '  <url><loc>' + p.url + '</loc><lastmod>' + today + '</lastmod></url>').join('\n') + '\n</urlset>';
fs.writeFileSync('sitemap.xml', sitemap);

// News crawl for Google News sitemap (only /news/ URLs, last 48h window = all current news pages)
const news = await crawl(NEWS_START, 120);
const newsPages = news.pages.filter(p => p.url.includes('/news/'));
const now = new Date().toISOString();
const newsSitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n' +
  newsPages.map(p => '  <url><loc>' + p.url + '</loc><news:news><news:publication><news:name>Friendly Calculator News</news:name><news:language>en</news:language></news:publication><news:publication_date>' + (p.pub || now) + '</news:publication_date><news:title>' + (p.title || '').replace(/&/g,'&amp;').replace(/</g,'&lt;') + '</news:title></news:news></url>').join('\n') + '\n</urlset>';
fs.writeFileSync('news-sitemap.xml', newsSitemap);

// RSS
const esc = s => s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
const items = site.pages.slice(0, 30).map(p =>
  '    <item><title>' + esc(p.title || p.url) + '</title><link>' + p.url + '</link><description>' + esc(p.desc) + '</description><pubDate>' + new Date().toUTCString() + '</pubDate></item>'
).join('\n');
const rss = '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>Friendly Calculator</title><link>' + SITE + '</link><description>Free online calculators</description>\n' + items + '\n</channel></rss>';
fs.writeFileSync('rss.xml', rss);

// Report
const missingDesc = site.pages.filter(p => !p.desc).length;
const missingTitle = site.pages.filter(p => !p.title).length;
const health = Math.round(((site.pages.length - missingDesc - missingTitle) / Math.max(site.pages.length,1)) * 100);
const allErrors = site.errors.concat(news.errors);
const report = ['# Daily Site Report ' + today, '',
  '- Pages crawled: ' + site.pages.length,
  '- News pages found: ' + newsPages.length,
  '- Errors: ' + allErrors.length,
  '- Pages missing title: ' + missingTitle,
  '- Pages missing meta description: ' + missingDesc,
  '- Meta health score: ' + health + '/100', '',
  allErrors.length ? ('## Errors\n' + allErrors.map(e => '- ' + e).join('\n')) : 'No fetch errors.'].join('\n');
fs.writeFileSync('report.md', report);

console.log('pages:', site.pages.length, 'news:', newsPages.length, 'errors:', allErrors.length, 'health:', health);
