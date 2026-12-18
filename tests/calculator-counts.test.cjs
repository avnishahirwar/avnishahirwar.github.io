// Regression coverage for the canonical 21-category directory and its sitemap-backed catalogue.
// Match card links regardless of attribute order; generated pages must be refreshed before CI checks.
// The catalogue and all 21 category sections must remain duplicate-free.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {catalogueCount, publishedCalculatorEntries, directoryRoutes, transformedFiles, sync} = require('../scripts/sync-calculator-counts.cjs');
const root = path.join(__dirname, '..');
const qualityReviewCategoryIds = new Set(['astrology-numerology', 'government-schemes', 'technology-computing-ai']);
const qualityReviewCandidates = new Set(require('../config/site-directory-category-assignments.json').categories
  .filter(category => qualityReviewCategoryIds.has(category.id)).flatMap(category => category.urls));
const qualityReviewRoutes = new Set([...qualityReviewCandidates].filter(url => {
  const absolute = path.join(root, url.slice(1));
  if (!fs.existsSync(absolute)) return false;
  const page = fs.readFileSync(absolute, 'utf8');
  return /<meta[^>]+name="robots"[^>]+content="noindex/i.test(page);
}));

function sitemapCalculatorUrls() {
  const sitemapFiles = ['sitemap.xml', 'sitemap-architecture.xml', ...fs.readdirSync(root).filter(file => /^sitemap-daily-\d{4}-\d{2}-\d{2}\.xml$/.test(file))];
  const sitemap = sitemapFiles.map(file => fs.readFileSync(path.join(root, file), 'utf8')).join('\n');
  return [...new Set([...sitemap.matchAll(/<loc>(https:\/\/friendlycalculator\.in[^<]*)<\/loc>/g)]
    .map(match => new URL(match[1]).pathname)
    .filter(url => url.startsWith('/calculators/') && url.endsWith('.html')))].sort();
}

function directoryCategoryLinks(html) {
  const sections = [...html.matchAll(/<section class="section calculator-category" id="([^"]+)"[^>]*>([\s\S]*?)(?=<section class="section calculator-category"|<section class="section"|<footer|<\/main>)/g)];
  const cards = sections.flatMap(section => [...section[2].matchAll(/<a class="card"[^>]*href="(\/calculators\/[^"]+)"[^>]*>/g)]);
  const links = cards.filter(match => !match[0].includes('data-indexing-status="quality-review"')).map(match => match[1]);
  const reviewLinks = cards.filter(match => match[0].includes('data-indexing-status="quality-review"')).map(match => match[1]);
  const allCards = [...html.matchAll(/<a class="card"[^>]*href="(\\/calculators\\/[^"]+)"[^>]*>/g)];
  const allLinks = allCards.filter(match => !match[0].includes('data-indexing-status="quality-review"')).map(match => match[1]);
  const allReviewLinks = allCards.filter(match => match[0].includes('data-indexing-status="quality-review"')).map(match => match[1]);
  return {sections, links, reviewLinks, allLinks, allReviewLinks};
}

test('curated directory covers every canonical sitemap calculator across 21 unique categories', () => {
  const directory = fs.readFileSync(path.join(root, 'calculator/site-directory.html'), 'utf8');
  const expected = sitemapCalculatorUrls();
  const {sections, links, reviewLinks, allLinks, allReviewLinks} = directoryCategoryLinks(directory);
  const unique = [...new Set(allLinks)].sort();
  const allDirectoryLinks = [...allLinks, ...allReviewLinks];
  const duplicates = allDirectoryLinks.filter((url, index) => allDirectoryLinks.indexOf(url) !== index);
  assert.equal(sections.length, 21, 'The directory should retain all 21 curated category sections');
  assert.equal(unique.length, expected.length, 'Every canonical sitemap calculator should appear in the directory');
  assert.deepEqual(unique, expected, 'Directory routes must exactly match canonical sitemap calculator routes');
  assert.deepEqual([...new Set(allReviewLinks)].sort(), [...qualityReviewRoutes].sort(), 'Only explicitly assigned noindex quality-review tools may supplement the sitemap routes.');
  for (const url of qualityReviewRoutes) {
    const page = fs.readFileSync(path.join(root, url.slice(1)), 'utf8');
    assert.match(page, /<meta[^>]+name="robots"[^>]+content="noindex/i, url + ' must remain noindex');
  }
  assert.deepEqual(duplicates, [], 'Every calculator route must appear exactly once across category and additional catalogue sections');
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

test('About lists the same unified catalogue total, including international routes', () => {
  const {total, entries} = require('../scripts/sync-calculator-counts.cjs').catalogueStats();
  const about = fs.readFileSync(path.join(root, 'calculator/about.html'), 'utf8');
  assert.match(about, new RegExp(`Available calculators \\(${total.toLocaleString('en-US')} tools\\)`));
  const listed = [...about.matchAll(/<li><a href="([^"]+)">/g)].map(match => match[1]);
  const expected = new Set(entries.map(entry => entry.url));
  assert.deepEqual(new Set(listed.filter(url => expected.has(url))), expected);
});

test('homepage hero and social snippets all use the canonical catalogue total', () => {
  const homepage = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const total = catalogueCount().toLocaleString('en-US');
  const displayedCounts = [...homepage.matchAll(/Browse\s+([\d,]+)\s+free(?:\s+online)?\s+calculators/gi)]
    .map(match => match[1]);
  assert.equal(displayedCounts.length, 4, 'homepage meta, social and hero copy should share four count references');
  assert.deepEqual(displayedCounts, [total, total, total, total]);
});

test('homepage header search count uses the canonical published catalogue total', () => {
  const homepage = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const shell = fs.readFileSync(path.join(root, 'assets/site-shell.js'), 'utf8');
  const total = catalogueCount().toLocaleString('en-US');
  const countMeta = homepage.match(/<meta name="fc-catalogue-count" content="([\d,]+)">/);
  assert.ok(countMeta, 'homepage should expose the generated canonical catalogue total');
  assert.equal(countMeta[1], total);
  assert.ok(shell.includes('meta[name="fc-catalogue-count"]'), 'shared header search should read canonical catalogue metadata');
  assert.equal(shell.includes('const count = new Set(items.filter'), false, 'raw search-index rows must not determine the public calculator total');
});

test('homepage category totals match the directory sections and canonical sitemap catalogue', () => {
  const homepage = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const directory = fs.readFileSync(path.join(root, 'calculator/site-directory.html'), 'utf8');
  const {sections, links, reviewLinks, allLinks, allReviewLinks} = directoryCategoryLinks(directory);
  const navStart = homepage.indexOf('<nav class="home-category-index"');
  const nav = homepage.slice(navStart, homepage.indexOf('</nav>', navStart));
  const navCounts = [...nav.matchAll(/<span>([\d,]+) calculator(?:s)?<\/span>/g)].map(match => Number(match[1].replace(/,/g, '')));
  const sectionCounts = sections.map(section => [...section[2].matchAll(/<a class="card"[^>]*href="\/calculators\//g)].length);
  assert.equal(navCounts.length, 21);
  assert.deepEqual(navCounts, sectionCounts, 'Homepage category counters must match the linked directory sections');
  assert.equal(navCounts.reduce((sum, count) => sum + count, 0), links.length + reviewLinks.length, 'Category totals must match the category cards.');
  assert.deepEqual([...new Set(allLinks)].sort(), sitemapCalculatorUrls(), 'Category and additional sections together must cover the canonical sitemap catalogue.');
  assert.deepEqual([...new Set(allReviewLinks)].sort(), [...qualityReviewRoutes].sort());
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

test('directory search loads the shared Unicode matcher before its inline search code', () => {
  const {updateDirectoryCounters} = require('../scripts/sync-calculator-counts.cjs');
  const source = '<html lang="en"><head></head><body><section class="search-panel"><label for="siteSearch">Search<input id="siteSearch"></label><select id="categoryFilter"><option value="">All</option></select><p id="searchStatus"></p></section><script>(function(){const input=document.getElementById("siteSearch");})();</script></body></html>';
  const html = updateDirectoryCounters(source, 0, []);
  const matcherTag = '<script src="/assets/calculator-search-matcher.js"></script>';
  const inlineSearchTag = '<script>(function(){';
  const matcherIndex = html.indexOf(matcherTag);
  const inlineIndex = html.indexOf(inlineSearchTag);
  assert.ok(matcherIndex >= 0, 'directory generator must include the shared Unicode search matcher');
  assert.ok(inlineIndex > matcherIndex, 'shared matcher must load before the inline directory search code');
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

test('directory search reports unique catalog routes and mobile UI avoids label and launcher overlap', () => {
  const shell = fs.readFileSync(path.join(root, 'assets/site-shell.css'), 'utf8');
  assert.match(shell, /\.sr-only\s*\{[^}]*clip:rect\(0,0,0,0\)/);
  assert.match(shell, /\.searchbar input\s*\{[^}]*flex:1 1 0%;[^}]*min-width:0/);
  assert.match(shell, /@media\s*\(max-width:\s*600px\)\s*\{\s*#fc-ai-lazy-launch\s*\{[^}]*position:static!important/s);
  for (const relative of ['calculator/site-directory.html', 'hi/calculator/site-directory.html']) {
    const html = fs.readFileSync(path.join(root, relative), 'utf8');
    assert.match(html, /unique catalog calculators|अलग कैटलॉग कैलकुलेटर/);
    assert.match(html, /calculator-catalog-additions:start/);
  }
});

test('catalogue workflows run the AdSense quality gate before sitemap generation', () => {
  for (const relative of [
    '.github/workflows/calculator-tests.yml',
    '.github/workflows/generate-site-directory.yml',
    '.github/workflows/merge-search-index.yml',
    '.github/workflows/site-health.yml',
  ]) {
    const workflow = fs.readFileSync(path.join(root, relative), 'utf8');
    assert.match(workflow, /adsense-quality-pass\.cjs --threshold=300/);
  }
});

test('directory workflow validates the complete post-sync generator pipeline', () => {
  const workflow = fs.readFileSync(path.join(root, '.github/workflows/generate-site-directory.yml'), 'utf8');
  const validateStart = workflow.indexOf('  validate:');
  const generateStart = workflow.indexOf('  generate:', validateStart);
  assert.ok(validateStart >= 0 && generateStart > validateStart, 'workflow should define validate before generate');
  const validate = workflow.slice(validateStart, generateStart);
  assert.match(validate, /needs: generate/);
  assert.ok(validate.includes('node scripts/merge-search-index.cjs && node scripts/adsense-quality-pass.cjs --threshold=300 && node scripts/generate-sitemaps.cjs && node scripts/generate-human-sitemap.cjs && node scripts/build-site-directory.cjs && node scripts/generate-physics-calculator-directory.cjs && node scripts/sync-calculator-counts.cjs'));
  assert.ok(validate.includes('git diff --exit-code'));
  assert.ok(workflow.includes("'!.github/workflows/generate-site-directory.yml'"), "workflow edits must be explicitly excluded from PR generator triggers");
  const pushPaths = workflow.split('  pull_request:')[0];
  const pullRequestPaths = workflow.split('  pull_request:')[1].split('  workflow_dispatch:')[0];
  assert.ok(pushPaths.includes("      - 'calculators/**'"), 'pushes should regenerate the directory when calculator routes change');
  assert.ok(!pushPaths.includes("!calculators/epf-"), 'push path filters must include EPF changes so generated indexes refresh after merge');
  assert.ok(!pushPaths.includes("      - '.github/workflows/generate-site-directory.yml'"), 'workflow-only edits must not run the write-enabled generator on push');
  for (const generatedOrTestOnlyPath of [
    "      - 'index.html'",
    "      - 'sitemap.xml'",
    "      - 'assets/calculator-search-index.json'",
    "      - 'calculator/site-directory.html'",
    "      - 'calculator/physics-calculators.html'",
    "      - 'hi/calculator/site-directory.html'",
    "      - 'tests/site-integrity.test.cjs'"
  ]) {
    assert.ok(!pushPaths.includes(generatedOrTestOnlyPath), generatedOrTestOnlyPath + ' must not trigger the write-enabled generator');
  }
  for (const generatedOrTestOnlyPath of [
    "      - 'assets/calculator-search-index.json'",
    "      - 'tests/site-integrity.test.cjs'"
  ]) {
    assert.ok(!pullRequestPaths.includes(generatedOrTestOnlyPath), generatedOrTestOnlyPath + ' must not trigger PR regeneration');
  }
  assert.ok(pushPaths.includes("      - 'assets/calculator-search-index-additions.json'"), 'new search additions must trigger regeneration on main');
  assert.ok(pullRequestPaths.includes("      - 'assets/calculator-search-index-additions.json'"), 'new search additions must trigger PR validation');
  assert.ok(pullRequestPaths.includes("      - '!calculators/epf-calculator.html'"));
  assert.ok(pullRequestPaths.includes("      - '!calculators/epf-pf-calculator.html'"));
  assert.ok(pullRequestPaths.includes("      - '!.github/workflows/generate-site-directory.yml'"), 'the PR workflow should not self-trigger on its own workflow edit');
});


test('About-page repeated catalogue summaries use the same current core and international totals', () => {
  const {entries, total} = require('../scripts/sync-calculator-counts.cjs').catalogueStats();
  const core = entries.filter(entry => String(entry.url).startsWith('/calculators/')).length;
  const international = entries.length - core;
  const expected = core.toLocaleString('en-US') + ' public calculators in the core catalogue plus ' + international.toLocaleString('en-US') + ' international calculator entries (' + total.toLocaleString('en-US') + ' catalogue pages total)';
  const about = fs.readFileSync(path.join(root, 'calculator/about.html'), 'utf8');
  const summaries = [...about.matchAll(/[\d,]+ public calculators in the core catalogue plus [\d,]+ international calculator entries \([\d,]+ catalogue pages total\)/gi)].map(match => match[0]);
  assert.ok(summaries.length >= 1, 'About page should include its core/international catalogue summary');
  assert.deepEqual(summaries, summaries.map(() => expected), 'Every repeated About summary must use the same generated totals');
});
