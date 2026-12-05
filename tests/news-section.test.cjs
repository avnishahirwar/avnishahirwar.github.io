'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { buildNewsSitemap, MAX_AGE_MS } = require('../scripts/generate-news-sitemap.cjs');
const { lintNews } = require('../scripts/lint-news-metadata.cjs');
const { renderPage } = require('../scripts/refresh-official-news.cjs');

const ROOT = path.resolve(__dirname, '..');
const NEWS = path.join(ROOT, 'news');

function readArticle(name) {
  return fs.readFileSync(path.join(NEWS, name), 'utf8');
}

function getNewsArticle(html) {
  const scripts = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
  for (const item of scripts) {
    try {
      const value = JSON.parse(item[1]);
      if (value && value['@type'] === 'NewsArticle') return value;
    } catch {
      // Ignore unrelated or invalid JSON-LD blocks; the target article is checked below.
    }
  }
  return null;
}

const ARTICLES = [
  'rbi-daily-crr-maintenance-90-percent-december-2026.html',
  'upi-merchant-fee-framework-explained.html',
  'income-tax-act-2025-what-changed.html',
  'india-q2-gdp-growth-7-9-percent-fy27.html',
  'global-factory-activity-ai-demand-november-2026.html',
  'central-banks-payment-system-resilience-december-2026.html',
  'rbi-repo-rate-home-loan-emi-december-2026.html',
];
const GUIDES = [
  'emi-calculator-interest-rate-update.html',
  'gst-inclusive-vs-exclusive-price-calculation.html',
  'exam-percentage-calculation-marksheet-guide.html',
  'electricity-bill-units-kwh-calculation.html',
];

test('News metadata passes the artifact and completeness lint', () => {
  const failures = lintNews(ROOT).filter((result) => result.errors.length);
  assert.deepEqual(failures, []);
});

test('News hub keeps Friendly Calculator calculator-first and exposes requested categories', () => {
  const hub = readArticle('index.html');
  assert.ok(hub.includes('<link rel="canonical" href="https://friendlycalculator.in/news/">'));
  assert.ok(hub.includes('<h1>Calculator News India: Finance, Tax &amp; Money Updates</h1>'));
  assert.ok(hub.includes('id="newsroom-scope-heading"'));
  assert.ok(hub.includes('AI-assisted tools may help with drafting or technical checks'));
  assert.ok(hub.includes('Material corrections are reviewed'));
  assert.ok(hub.includes('href="/calculator/ethics-policy.html">editorial ethics policy</a>'));
  assert.ok(hub.includes('"@type": "Organization"'));
  assert.ok(hub.includes('"@type": "WebSite"'));
  assert.ok(hub.includes('https://friendlycalculator.in/#organization'));
  assert.ok(hub.includes('https://friendlycalculator.in/#website'));
  assert.ok(hub.includes('<meta property="og:locale" content="en_IN">'));
  assert.ok(hub.includes('<meta property="og:image:type" content="image/png">'));
  assert.ok(hub.includes('<meta property="og:image:width" content="1200">'));
  assert.ok(hub.includes('<meta property="og:image:height" content="630">'));
  const collectionScripts = [...hub.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)];
  const collectionSchemas = collectionScripts.map((item) => JSON.parse(item[1]));
  const collectionPage = collectionSchemas.find((item) => item['@type'] === 'CollectionPage');
  const breadcrumbs = collectionSchemas.find((item) => item['@type'] === 'BreadcrumbList');
  assert.ok(collectionPage?.primaryImageOfPage?.url === 'https://friendlycalculator.in/og-friendly-calculator.png');
  assert.equal(collectionPage?.primaryImageOfPage?.width, 1200);
  assert.equal(collectionPage?.primaryImageOfPage?.height, 630);
  assert.equal(collectionPage?.mainEntity?.itemListElement?.length, 7);
  assert.ok(collectionPage.mainEntity.itemListElement.every((item) => item.name && item.url));
  assert.equal(breadcrumbs?.itemListElement?.[1]?.item, 'https://friendlycalculator.in/news/');
  for (const category of ['Finance &amp; Banking', 'Tax &amp; GST', 'Digital Payments', 'Global &amp; Technology', 'Calculator Guides', 'Education', 'Everyday Utilities']) {
    assert.ok(hub.includes(category), 'News hub should expose the active ' + category + ' category');
  }
  assert.ok(hub.includes('Dedicated category archive URLs will be added only after a desk has enough substantive stories'), 'Do not create thin category landing pages');
  assert.ok(hub.includes('Friendly Calculator remains a calculator-first website.'));
  assert.ok(hub.includes('id="national-india"'));
  assert.ok(hub.includes('id="international-global"'));
  assert.ok(hub.includes('id="calculator-tools"'));
  for (const slug of ARTICLES) {
    assert.ok(hub.includes('href="/news/' + slug + '"'), 'News hub should link to ' + slug);
  }
  for (const [timestamp, label] of [
    ['2026-12-02T06:27:20+05:30', 'Published 2 December 2026, 6:27 am IST'],
    ['2026-12-02T06:18:03+05:30', 'Published 2 December 2026, 6:18 am IST'],
    ['2026-12-02T06:06:00+05:30', 'Published 2 December 2026, 6:06 am IST'],
    ['2026-12-03T12:00:00+05:30', 'Published 3 December 2026, 12:00 pm IST'],
  ]) {
    assert.ok(hub.includes('<time datetime="' + timestamp + '">' + label + '</time>'), 'News hub cards must expose publication date, time and IST timezone');
  }
  assert.ok(hub.includes('id="news-search"'));
  assert.ok(hub.includes('id="newsSearch"'));
  assert.ok(hub.includes('id="newsCategory"'));
  assert.ok(hub.includes('applyFilters'));
  assert.ok(hub.includes('html[data-fc-theme="dark"] .filter-panel'));
  assert.ok(hub.includes('html[data-fc-theme="dark"] .no-results'));
  assert.ok(hub.includes('html[data-fc-theme="dark"] .filter-panel input'));
  assert.ok(hub.includes('data-filter="finance"'));
  assert.ok(hub.includes('data-filter="digital-payments"'));
  assert.ok(hub.includes('data-filter="international"'));
  assert.ok(hub.includes('data-filter="calculator"'));
  assert.ok(hub.includes('data-filter="education"'));
  assert.ok(hub.includes('data-filter="everyday"'));
  assert.ok(hub.includes('data-filter="tax"'));
  assert.ok(hub.includes('data-categories="national india finance finance-tax banking"'), 'Banking stories must be filterable');
  assert.ok(hub.includes('data-categories="national india finance finance-tax digital-payments"'), 'Digital-payment stories must be filterable');
  assert.ok(hub.includes('data-categories="national india finance-tax tax"'), 'Tax stories must be filterable');
  assert.ok(hub.includes('LATEST HEADLINES'));
  assert.ok(hub.includes('aria-label="Latest headlines"'));
  assert.ok(hub.includes('href="/calculator/about.html"'));
  assert.ok(hub.includes('href="/calculator/ethics-policy.html"'));
  assert.ok(hub.includes("link.addEventListener('click'"));
  assert.ok(hub.includes('/calculator/founder.html'));
  assert.ok(hub.includes('/calculator/editorial-policy.html'));
  assert.ok(hub.includes('/calculator/methodology.html'));
  assert.ok(hub.includes('/calculator/contact.html'));
  assert.ok(hub.includes('/assets/site-shell.js'));
  assert.equal((hub.match(/class="story-image"/g) || []).length, 7, 'All 7 News cards should have matching thumbnails');
  for (const file of ARTICLES) {
    const slug = file.slice(0, -5);
    assert.ok(hub.includes('src="/news/images/' + slug + '.svg"'), 'News hub thumbnail missing for ' + slug);
  }
});

test('News articles expose matching visible headlines, bylines, timestamps and NewsArticle metadata', () => {
  for (const file of ARTICLES) {
    const html = readArticle(file);
    const article = getNewsArticle(html);
    assert.ok(article, file + ' must have NewsArticle JSON-LD');
    assert.ok(html.includes('<meta name="robots" content="index,follow,max-image-preview:large">'));
    assert.ok(article.mainEntityOfPage?.['@id']?.endsWith('/news/' + file));
    assert.ok(article.headline && article.headline.length <= 110, file + ' headline must be within the 110-character target');
    assert.ok(article.datePublished && Number.isFinite(Date.parse(article.datePublished)));
    assert.equal(article.datePublished, article.dateModified, 'Initial publication and modification timestamps should match');
    assert.equal(article.author?.name, 'Avnish Ahirwar');
    assert.ok(article.author?.url);
    assert.equal(article.publisher?.name, 'Friendly Calculator');
    assert.equal(article.publisher?.['@id'], 'https://friendlycalculator.in/#organization');
    assert.equal(article.publisher?.logo?.width, 512);
    assert.equal(article.publisher?.logo?.height, 512);
    assert.equal(article.isPartOf?.['@id'], 'https://friendlycalculator.in/#website');
    assert.equal(article.mainEntityOfPage?.isPartOf?.['@id'], 'https://friendlycalculator.in/#website');
    assert.ok(article['@id']?.endsWith('#article'));
    const slug = file.slice(0, -5);
    const imageUrl = 'https://friendlycalculator.in/news/images/' + slug + '.svg';
    assert.ok(Array.isArray(article.image) && article.image.includes(imageUrl), file + ' must declare its matching article image');
    assert.ok(html.includes('src="/news/images/' + slug + '.svg"'), file + ' must display its declared article image');
    assert.ok(html.includes('og:image" content="' + imageUrl + '"'));
    assert.ok(html.includes('twitter:image" content="' + imageUrl + '"'));
    assert.ok(article.articleSection, file + ' must identify its editorial category');
    assert.ok(html.includes('href="/calculator/founder.html">Avnish Ahirwar</a>'));
    assert.ok(html.includes('/calculators/') || html.includes('/calculator/business-calculators.html'), file + ' must include a relevant calculator CTA');
    assert.ok(html.includes('datetime="' + article.datePublished + '"'));
    const visiblePublication = html.match(/<time datetime="([^"]+)">Published ([^<]+)<\/time>/);
    assert.equal(visiblePublication?.[1], article.datePublished, file + ' visible publication time must match NewsArticle JSON-LD');
    assert.ok(visiblePublication?.[2].endsWith('IST'), file + ' visible publication time must identify the IST timezone');
    assert.ok(!html.includes('Updated 2 December 2026'), file + ' must not claim a separate update when dateModified equals datePublished');
    assert.ok(html.includes(article.headline), file + ' visible headline should match structured data');
    const hasPrimarySource = html.includes('https://rbi.org.in/')
      || html.includes('https://www.pib.gov.in/')
      || html.includes('https://www.incometaxindia.gov.in/')
      || html.includes('https://www.reuters.com/')
      || html.includes('https://www.omfif.org/');
    assert.ok(hasPrimarySource, file + ' must cite a primary or original reporting source');
  }
});

test('News sitemap includes only valid NewsArticle URLs published within the last 48 hours', () => {
  const now = new Date('2026-12-03T06:35:00Z');
  const { xml, entries } = buildNewsSitemap({ root: ROOT, now });
  assert.equal(entries.length, 7);
  assert.ok(xml.includes('xmlns:news="http://www.google.com/schemas/sitemap-news/0.9"'));
  assert.ok(xml.includes('<news:name>Friendly Calculator</news:name>'));
  assert.ok(xml.includes('<news:language>en</news:language>'));
  assert.ok(xml.includes('<news:publication_date>2026-12-02T06:06:00+05:30</news:publication_date>'));
  assert.ok(xml.includes('<news:publication_date>2026-12-02T06:18:03+05:30</news:publication_date>'));
  assert.ok(xml.includes('<news:publication_date>2026-12-02T06:27:20+05:30</news:publication_date>'));
  for (const slug of ARTICLES) {
    assert.ok(xml.includes('<loc>https://friendlycalculator.in/news/' + slug + '</loc>'), 'News sitemap should contain ' + slug);
  }
  assert.ok(xml.includes('<news:title>India Q2 GDP Grows 7.9%: Real vs Nominal Growth Explained</news:title>'));
  assert.ok(xml.includes('<news:title>AI Demand Supports Global Factory Activity in November</news:title>'));
  assert.ok(xml.includes('<news:title>Central Banks Highlight Global Payment Resilience Risks</news:title>'));
  assert.ok(!xml.includes('/news/index.html'));

  const expired = buildNewsSitemap({ root: ROOT, now: now.getTime() + MAX_AGE_MS + 1 });
  assert.equal(expired.entries.length, 0, 'Articles older than 48 hours must leave the News sitemap');
  assert.ok(expired.xml.includes('<urlset'));
  assert.ok(expired.xml.includes('</urlset>'));
});

test('Committed News sitemap is current and discovery references match the eligible article set', () => {
  const result = spawnSync(process.execPath, [
    path.join(ROOT, 'scripts', 'generate-news-sitemap.cjs'), '--check',
  ], { cwd: ROOT, encoding: 'utf8', timeout: 15000 });
  assert.equal(result.error, undefined, result.error && result.error.message);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const robots = fs.readFileSync(path.join(ROOT, 'robots.txt'), 'utf8');
  const index = fs.readFileSync(path.join(ROOT, 'sitemap-index.xml'), 'utf8');
  const hasRecentArticles = buildNewsSitemap({ root: ROOT }).entries.length > 0;
  assert.equal(robots.includes('Sitemap: https://friendlycalculator.in/sitemap-news.xml'), hasRecentArticles);
  assert.ok(/User-agent:\s*Googlebot-News[\s\S]*?Allow:\s*\//i.test(robots));
  assert.equal(index.includes('<loc>https://friendlycalculator.in/sitemap-news.xml</loc>'), hasRecentArticles);
});

test('News is discoverable from the homepage and generated shared navigation/footer', () => {
  const home = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const shell = fs.readFileSync(path.join(ROOT, 'assets', 'site-shell.js'), 'utf8');
  assert.ok(home.includes('href="/news/">News</a>'));
  assert.ok(shell.includes("['News','/news/']"), 'News must appear in shared primary navigation');
  assert.ok(shell.includes("footerLabelSet.push('News')"), 'News must appear in shared footer');
  assert.ok(shell.includes("footerPaths.push('/news/')"), 'News footer destination must be the canonical News hub');
});

test('News pages load the shared dark-mode overrides without changing Light Mode defaults', () => {
  const theme = fs.readFileSync(path.join(NEWS, 'news-theme.css'), 'utf8');
  assert.ok(theme.includes('html[data-fc-theme="dark"] .story'));
  assert.ok(theme.includes('html[data-fc-theme="dark"] .note'));
  assert.ok(theme.includes('html[data-fc-theme="dark"] .panel'));
  assert.ok(theme.includes('html[data-fc-theme="dark"] .story a'));
  for (const file of ['index.html', ...ARTICLES, ...GUIDES]) {
    const html = readArticle(file);
    assert.ok(html.includes('/news-theme.css?v=20261202-news-theme'), file + ' must load the News theme overrides');
    assert.ok(html.includes('/assets/site-shell.js'), file + ' must load the shared site navigation and footer');
  }
});

test('News sitemap refresh workflow runs every six hours', () => {
  const workflow = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'news-sitemap.yml'), 'utf8');
  assert.ok(workflow.includes("cron: '15 */6 * * *'"), 'The rolling News sitemap needs a frequent enough scheduled refresh');
  assert.ok(workflow.includes("'sitemap-news.xml'"), 'Direct News sitemap edits must also trigger validation');
});

test('Evergreen calculator guides use Article markup, formulas, examples, sources and matching calculators', () => {
  const expected = [
    { file: GUIDES[0], tool: '/calculators/personal-loan-emi-calculator.html', marker: 'EMI = P × r' },
    { file: GUIDES[1], tool: '/calculators/gst-calculator.html', marker: 'GST amount = Taxable value' },
    { file: GUIDES[2], tool: '/calculators/percentage-calculator.html', marker: 'Percentage = (Marks obtained' },
    { file: GUIDES[3], tool: '/calculators/electricity-bill-calculator.html', marker: 'Energy (kWh or units)' },
  ];
  for (const item of expected) {
    const html = readArticle(item.file);
    const canonical = 'https://friendlycalculator.in/news/' + item.file;
    assert.ok(html.includes('<link rel="canonical" href="' + canonical + '">'), item.file + ' must have a self canonical');
    assert.ok(html.includes('"@type":"Article"'), item.file + ' must use evergreen Article structured data');
    assert.ok(!html.includes('"@type":"NewsArticle"'), item.file + ' must not enter the rolling Google News sitemap as a news report');
    assert.ok(html.includes('Published 2 December 2026'));
    assert.ok(html.includes('href="/calculator/founder.html">Avnish Ahirwar</a>'));
    assert.ok(html.includes(item.marker), item.file + ' must explain its calculation');
    if (item.file === GUIDES[0]) {
      assert.ok(html.includes('interest rate as a decimal'));
      assert.ok(html.includes('0.12'));
      assert.ok(html.includes('500000'));
      assert.ok(html.includes('36</strong> months'));
    }
    if (item.file === GUIDES[2]) {
      assert.ok(html.includes('X is what % of Y?'));
      assert.ok(html.includes('Part (X)'));
      assert.ok(html.includes('Whole (Y)'));
      assert.ok(html.includes('Part (X) = 432'));
      assert.ok(html.includes('Whole (Y) = 500'));
    }
    assert.ok(html.includes(item.tool), item.file + ' must link to the matching existing calculator');
    const slug = item.file.slice(0, -5);
    const imageUrl = 'https://friendlycalculator.in/news/images/' + slug + '.svg';
    assert.ok(html.includes('"image":["' + imageUrl + '"]'), item.file + ' must declare the matching evergreen image');
    assert.ok(html.includes('src="/news/images/' + slug + '.svg"'), item.file + ' must display its matching image');
    assert.ok(html.includes('html[data-fc-theme="dark"] .callout'), item.file + ' must keep callouts readable in dark mode');
    assert.ok(html.includes('/calculator/editorial-policy.html'));
    assert.ok(html.includes('/assets/site-shell.js'));
  }
});

test('News hub ethics page is transparent and linked from the newsroom', () => {
  const hub = readArticle('index.html');
  const ethics = fs.readFileSync(path.join(ROOT, 'calculator', 'ethics-policy.html'), 'utf8');
  assert.ok(hub.includes('href="/calculator/ethics-policy.html"'));
  assert.ok(ethics.includes('<link rel="canonical" href="https://friendlycalculator.in/calculator/ethics-policy.html">'));
  for (const phrase of ['Editorial independence', 'Source verification', 'Corrections and updates', 'Conflicts of interest', 'AI-assisted tools']) {
    assert.ok(ethics.includes(phrase), 'Ethics policy should explain ' + phrase);
  }
  assert.ok(ethics.includes('/calculator/contact.html'));
});

test('Global factory activity article links to the regional Reuters reports behind its summary', () => {
  const article = readArticle('global-factory-activity-ai-demand-november-2026.html');
  assert.ok(article.includes('https://www.reuters.com/world/china/global-economy-asias-factory-activity-expands-outlook-clouded-by-ai-uncertainty-2026-12-01/'));
  assert.ok(article.includes('https://www.reuters.com/world/europe/euro-zone-manufacturing-growth-4-12-year-high-november-supply-strains-push-up-2026-12-01/'));
  assert.ok(article.includes('https://www.reuters.com/business/strong-demand-keeps-us-manufacturing-pmi-near-four-year-high-november-2026-12-01/'));
  assert.ok(article.includes('Read the Asia report'));
  assert.ok(article.includes('Read the euro-area report'));
  assert.ok(article.includes('Read the US report'));
});

test('Official updates page provides accessible client-side search and region/topic filters', () => {
  const html = readArticle('official-updates.html');
  const script = readArticle('official-updates.js');
  for (const id of ['news-search', 'news-region', 'news-topic', 'news-reset', 'news-results']) {
    assert.ok(html.includes('id="' + id + '"'), 'Official updates must expose ' + id);
  }
  assert.ok(html.includes('aria-live="polite"'));
  assert.ok(html.includes('/news/official-updates.js?v=1'));
  assert.ok(script.includes("addEventListener('input',apply)"));
  assert.ok(script.includes("addEventListener('change',apply)"));
  assert.ok(script.includes("addEventListener('click'"));
  assert.ok(script.includes('Showing '));
  assert.ok(script.includes("x.region===r"));
  assert.ok(script.includes("x.category===t"));
});

test('Official updates generator preserves filters and verified source attribution', () => {
  const html = renderPage([{
    title: 'Verified test update',
    link: 'https://rbi.org.in/Scripts/BS_PressReleaseDisplay.aspx?prid=64132',
    summary: 'A source-backed update about banking policy.',
    date: '2026-12-04T00:00:00.000Z',
    source: 'Reserve Bank of India',
    region: 'India',
    category: 'Finance, Banking & Interest Rates',
  }], '2026-12-05T00:00:00.000Z');
  for (const id of ['news-search', 'news-region', 'news-topic', 'news-reset', 'news-results']) assert.ok(html.includes('id="' + id + '"'));
  assert.ok(html.includes('official-updates.js?v=1'));
  assert.ok(html.includes('https://rbi.org.in/Scripts/BS_PressReleaseDisplay.aspx?prid=64132'));
  assert.ok(html.includes('Read original at Reserve Bank of India'));
  assert.ok(html.includes('rel="noopener noreferrer"'));
  assert.ok(html.includes('@media(max-width:740px)'));
  const unsafe = renderPage([{title:'Unsafe',link:'http://evil.example/test',summary:'x',date:'2026-12-04',source:'Unknown',region:'India',category:'Other'}], '2026-12-05');
  assert.ok(!unsafe.includes('href="http://evil.example/test"'));
});

test('Current official update cards expose safe original-source attribution', () => {
  const html = readArticle('official-updates.html');
  const sources = html.split('<p class="source">').slice(1).map((part) => part.split('</p>')[0]);
  assert.ok(sources.length > 0, 'Current official updates should include source attribution');
  for (const source of sources) {
    assert.ok(source.includes('href="https://'), 'Every source attribution must link over HTTPS');
    assert.ok(source.includes('rel="noopener noreferrer"'), 'External source links must be isolated from the opener');
    assert.ok(source.includes('Read original at '), 'Every source attribution must identify the original publisher');
  }
});
