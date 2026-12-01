// Regression coverage for the canonical 20-category directory and its sitemap-backed catalogue.
// Match card links regardless of attribute order; generated pages must be refreshed before CI checks.
// The catalogue and all 20 category sections must remain duplicate-free.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {catalogueCount, publishedCalculatorEntries, directoryRoutes, transformedFiles, sync} = require('../scripts/sync-calculator-counts.cjs');
const root = path.join(__dirname, '..');

function sitemapCalculatorUrls() {
  const sitemapFiles = ['sitemap.xml', 'sitemap-architecture.xml', ...fs.readdirSync(root).filter(file => /^sitemap-daily-\d{4}-\d{2}-\d{2}\.xml$/.test(file))];
  const sitemap = sitemapFiles.map(file => fs.readFileSync(path.join(root, file), 'utf8')).join('\n');
  return [...new Set([...sitemap.matchAll(/<loc>(https:\/\/friendlycalculator\.in[^<]*)<\/loc>/g)]
    .map(match => new URL(match[1]).pathname)
    .filter(url => url.startsWith('/calculators/') && url.endsWith('.html')))].sort();
}

function directoryCategoryLinks(html) {
  const sections = [...html.matchAll(/<section class="section calculator-category" id="([^"]+)"[^>]*>([\s\S]*?)(?=<section class="section calculator-category"|<section class="section"|<footer|<\/main>)/g)];
  const links = sections.flatMap(section => [...section[2].matchAll(/<a class="card"[^>]*href="(\/calculators\/[^"]+)"[^>]*>/g)].map(match => match[1]));
  return {sections, links};
}

test('curated directory covers every canonical sitemap calculator across 20 unique categories', () => {
  const directory = fs.readFileSync(path.join(root, 'calculator/site-directory.html'), 'utf8');
  const expected = sitemapCalculatorUrls();
  const {sections, links} = directoryCategoryLinks(directory);
  const unique = [...new Set(links)].sort();
  const duplicates = links.filter((url, index) => links.indexOf(url) !== index);
  assert.equal(sections.length, 20, 'The directory should retain all 20 curated category sections');
  assert.equal(unique.length, expected.length, 'Every canonical sitemap calculator should appear in the directory');
  assert.deepEqual(unique, expected, 'Directory routes must exactly match canonical sitemap calculator routes');
  assert.deepEqual(duplicates, [], 'Every calculator route must appear exactly once across the 20 categories');
  assert.ok(directory.includes('/calculator/image-tools.html'), 'The directory should expose the browser image utility');
  assert.ok(directory.includes('/calculator/bhopal-calculators.html'), 'The directory should expose the Bhopal resource hub');
  assert.ok(directory.includes('/calculator/insurance-calculators.html'), 'The directory should link the insurance category hub');
});

test('all catalog-driven counts are synchronized and repeatable', () => {
  const {total, files} = transformedFiles();
  assert.equal(total, catalogueCount());
  for (const [relative, expected] of files) {
    assert.equal(fs.readFileSync(path.join(root, relative), 'utf8'), expected, `${relative} has a stale catalog count`);
  }
  assert.equal(sync({check:true}).changed.length, 0);
});

test('About displays the requested curated catalogue label and links all current published catalogue routes', () => {
  const {entries} = require('../scripts/sync-calculator-counts.cjs').catalogueStats();
  const about = fs.readFileSync(path.join(root, 'calculator/about.html'), 'utf8');
  assert.ok(about.includes('3,129 Curated Calculators · 34 Categories'), 'About must use the owner-requested curated catalogue label');
  const listed = [...about.matchAll(/<li><a href="([^"]+)">/g)].map(match => match[1]);
  const expected = new Set(entries.map(entry => entry.url));
  assert.deepEqual(new Set(listed.filter(url => expected.has(url))), expected);
});

test('homepage category totals match the directory sections and canonical sitemap catalogue', () => {
  const homepage = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const directory = fs.readFileSync(path.join(root, 'calculator/site-directory.html'), 'utf8');
  const {sections, links} = directoryCategoryLinks(directory);
  const navStart = homepage.indexOf('<nav class="home-category-index"');
  const nav = homepage.slice(navStart, homepage.indexOf('</nav>', navStart));
  const navCounts = [...nav.matchAll(/<span>([\d,]+) calculator(?:s)?<\/span>/g)].map(match => Number(match[1].replace(/,/g, '')));
  const sectionCounts = sections.map(section => [...section[2].matchAll(/<a class="card"[^>]*href="\/calculators\//g)].length);
  assert.equal(navCounts.length, 20);
  assert.deepEqual(navCounts, sectionCounts, 'Homepage category counters must match the linked directory sections');
  assert.equal(navCounts.reduce((sum, count) => sum + count, 0), sitemapCalculatorUrls().length, 'Every canonical calculator route is counted exactly once');
  assert.equal(links.length, sitemapCalculatorUrls().length);
});

test('all catalog-driven counts are synchronized and repeatable after catalogue growth', () => {
  const {total} = transformedFiles();
  const staleCount = total - 1;
  const {updateHomepage} = require('../scripts/sync-calculator-counts.cjs');
  const stale = `<meta content="Search all ${staleCount.toLocaleString('en-US')} calculator entries"> <p>Total catalogue: ${staleCount.toLocaleString('en-US')} calculators</p>`;
  const updated = updateHomepage(stale, total);
  assert.ok(updated.includes(`Search all ${total.toLocaleString('en-US')} calculator entries`));
  assert.ok(updated.includes(`Total catalogue: ${total.toLocaleString('en-US')} calculators`));
});

test('directory catalogue totals update repeatedly while preserving real category counts', () => {
  const {updateDirectoryCounters} = require('../scripts/sync-calculator-counts.cjs');
  const directory = [
    '<section class="calculator-category" id="math-statistics"><div class="section-head"><div><h2>Mathematics</h2><p><strong>2 tools</strong></p></div></div>',
    '<a href="/calculators/mean-calculator.html">Mean</a>',
    '<a href="/calculators/median-calculator.html">Median</a>',
    '</section>',
    '<p>The search catalogue contains 4,028 entries; this directory lists 2 canonical English calculator links. Search by tool name or topic.</p>'
  ].join('');
  const once = updateDirectoryCounters(directory, 4029);
  const twice = updateDirectoryCounters(once, 4030);
  assert.ok(twice.includes('The search catalogue contains 4,030 entries; this directory lists 2 canonical English calculator links. Search by tool name or topic.'));
  assert.match(twice, /<strong>2 tools<\/strong>/);
});

test('English and Hindi directory SEO metadata reports the full searchable catalog total', () => {
  const {updateDirectoryCounters} = require('../scripts/sync-calculator-counts.cjs');
  const english = updateDirectoryCounters('<html lang="en"><head><title>Old count</title><meta name="description" content="Old description"></head><main></main></html>', 4030, []);
  const hindi = updateDirectoryCounters('<html lang="hi"><head><title>पुराना अंक</title><meta name="description" content="पुराना विवरण"></head><main></main></html>', 4030, []);
  assert.match(english, /<title>4,030 Calculator Pages \| Friendly Calculator<\/title>/);
  assert.match(english, /content="Search all 4,030 verified calculators:/);
  assert.match(hindi, /<title>सभी 4,030 कैटलॉग कैलकुलेटर \| Friendly Calculator<\/title>/);
  assert.match(hindi, /content="Friendly Calculator के पूरे 4,030 सत्यापित कैटलॉग कैलकुलेटर खोजें/);
});

test('English and Hindi directories expose every unique catalog route as a searchable calculator card', () => {
  const expected = new Set(publishedCalculatorEntries().map(entry => entry.url));
  assert.equal(expected.size, catalogueCount());
  for (const relative of ['calculator/site-directory.html', 'hi/calculator/site-directory.html']) {
    const html = fs.readFileSync(path.join(root, relative), 'utf8');
    const linked = directoryRoutes(html);
    const missing = [...expected].filter(url => !linked.has(url));
    assert.deepEqual(missing, [], `${relative} is missing catalog routes`);
    const searchableHtml = [...html.matchAll(/<a\b[^>]*>/g)].map(match => match[0])
      .filter(anchor => /\bdata-search="[^"]+"/.test(anchor) && /\bdata-type="calculator"/.test(anchor)).join('\n');
    const searchable = directoryRoutes(searchableHtml);
    assert.deepEqual([...expected].filter(url => !searchable.has(url)), [], `${relative} catalog routes must be searchable`);
  }
});

test('noindex and incomplete calculator pages are excluded from the public catalogue and search index', () => {
  const entries = publishedCalculatorEntries();
  const urls = new Set(entries.map(item => item.url));
  for (const item of entries) {
    const html = fs.readFileSync(path.join(root, item.url.slice(1)), 'utf8');
    assert.doesNotMatch(html, /<meta\b[^>]*\bname=["'](?:robots|googlebot)["'][^>]*\bcontent=["'][^"']*\bnoindex\b/i, item.url + ' must not be noindex');
    assert.doesNotMatch([item.name, item.description, item.keywords, html].join(' '), /requested calculator in (?:the )?friendly calculator directory/i, item.url + ' must not be a placeholder');
  }
  const searchIndex = JSON.parse(fs.readFileSync(path.join(root, 'assets/calculator-search-index.json'), 'utf8'));
  for (const item of searchIndex) {
    if (/requested calculator in (?:the )?friendly calculator directory/i.test([item.name, item.description, item.keywords].join(' '))) {
      assert.equal(urls.has(item.url), false, item.url + ' placeholder must not be in the public catalogue');
    }
  }
});

test('directory search reports unique catalog routes and mobile UI avoids label and launcher overlap', () => {
  const shell = fs.readFileSync(path.join(root, 'assets/site-shell.css'), 'utf8');
  assert.match(shell, /\.sr-only\s*\{[^}]*clip:rect\(0,0,0,0\)/);
  assert.match(shell, /\.searchbar input\s*\{[^}]*flex:1 1 0%;[^}]*min-width:0/);
  assert.match(shell, /@media\s*\(max-width:\s*600px\)\s*\{\s*#fc-ai-lazy-launch\s*\{[^}]*position:static!important/s);
  for (const relative of ['calculator/site-directory.html', 'hi/calculator/site-directory.html']) {
    const html = fs.readFileSync(path.join(root, relative), 'utf8');
    assert.match(html, /unique catalog calculators|अलग कैटलॉग कैलकुलेटर/);
    assert.match(html, /calculator-catalog-additions:start/);
    if (relative.startsWith('hi/')) {
      assert.match(html, /<html lang="hi">/);
      assert.ok(html.includes('https://friendlycalculator.in/hi/calculator/site-directory.html'));
      assert.match(html, /सभी श्रेणियाँ/);
      assert.match(html, /\\p\{L\}/);
    }
  }
  const directoryGenerator = fs.readFileSync(path.join(root, 'scripts/build-site-directory.cjs'), 'utf8');
  assert.ok(directoryGenerator.includes('<option value="en">English</option><option value="hi">हिन्दी</option>'));
  assert.doesNotMatch(directoryGenerator, /<option value="zh">/);
});

test('directory workflow validates the complete post-sync generator pipeline', () => {
  const workflow = fs.readFileSync(path.join(root, '.github/workflows/generate-site-directory.yml'), 'utf8');
  const validateStart = workflow.indexOf('  validate:');
  const generateStart = workflow.indexOf('  generate:', validateStart);
  assert.ok(validateStart >= 0 && generateStart > validateStart, 'workflow should define validate before generate');
  const validate = workflow.slice(validateStart, generateStart);
  assert.match(validate, /needs: generate/);
  assert.ok(validate.includes('node scripts/merge-search-index.cjs && node scripts/generate-sitemaps.cjs && node scripts/generate-human-sitemap.cjs && node scripts/build-site-directory.cjs && node scripts/generate-physics-calculator-directory.cjs && node scripts/sync-calculator-counts.cjs'));
  assert.ok(validate.includes('git diff --exit-code'));
  assert.ok(workflow.includes("'.github/workflows/generate-site-directory.yml'"));
});
