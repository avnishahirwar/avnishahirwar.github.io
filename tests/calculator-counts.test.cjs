// Regression coverage for the canonical 20-category directory and its sitemap-backed catalogue.
// Match card links regardless of attribute order; generated pages must be refreshed before CI checks.
// The catalogue and all 20 category sections must remain duplicate-free.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {catalogueCount, catalogueStats, transformedFiles, sync} = require('../scripts/sync-calculator-counts.cjs');
const root = path.join(__dirname, '..');

function sitemapCalculatorUrls() {
  const sitemap = ['sitemap.xml', 'sitemap-architecture.xml'].map(file => fs.readFileSync(path.join(root, file), 'utf8')).join('\n');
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

test('homepage and directory distinguish the full available catalogue from indexable pages', () => {
  const homepage = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const directory = fs.readFileSync(path.join(root, 'calculator/site-directory.html'), 'utf8');
  const {sections} = directoryCategoryLinks(directory);
  const available = catalogueCount().toLocaleString('en-US');
  const indexable = sitemapCalculatorUrls().length.toLocaleString('en-US');
  assert.ok(catalogueCount() >= sitemapCalculatorUrls().length, 'The full search catalogue cannot be smaller than its indexable directory');
  const expectedHomepage = `Search all ${available} available calculator pages. Browse ${indexable} indexable calculators in the categories below. Additional available pages remain usable but are excluded from the XML sitemap during content-quality review.`;
  const expectedDirectory = `This curated directory lists ${indexable} canonical, indexable calculator pages across ${sections.length} categories. The full site search includes ${available} available calculator pages; additional available pages remain usable but are excluded from the XML sitemap during content-quality review.`;
  assert.ok(homepage.includes(expectedHomepage), 'Homepage must explain the full search count and the smaller indexable directory count');
  assert.ok(homepage.includes('Choose a category to browse its canonical, indexable calculators. Additional available pages remain searchable while they undergo content-quality review and are excluded from the XML sitemap.'));
  assert.doesNotMatch(homepage, /Every calculator also has its own indexable page/i);
  assert.ok(directory.includes(expectedDirectory), 'Directory must explain why its indexable count differs from full site search');
});

test('About page explains available, indexable and international calculator counts accurately', () => {
  const about = fs.readFileSync(path.join(root, 'calculator/about.html'), 'utf8');
  const stats = catalogueStats();
  const directory = fs.readFileSync(path.join(root, 'calculator/site-directory.html'), 'utf8');
  const {sections} = directoryCategoryLinks(directory);
  const indexable = sitemapCalculatorUrls().length;
  const expectedSummary = `It includes ${stats.core.toLocaleString('en-US')} available core calculator pages and ${stats.international.toLocaleString('en-US')} international calculator entries (${stats.total.toLocaleString('en-US')} available pages in total). The curated directory lists ${indexable.toLocaleString('en-US')} canonical, indexable calculator pages.`;
  assert.ok(about.includes(expectedSummary), 'About summary must distinguish available core, international and indexable counts');
  assert.ok(about.includes(`${stats.total.toLocaleString('en-US')} available calculator pages in on-site search; ${indexable.toLocaleString('en-US')} canonical, indexable calculators in the curated directory`));
  assert.ok(about.includes(`"description":"Free multilingual online calculator platform offering ${stats.total.toLocaleString('en-US')} available calculator pages`));
  assert.doesNotMatch(about, /"description":"Free multilingual online calculator platform offering [\\d,]+ public calculators/i);
  const aboutCoreLinks = [...about.matchAll(/<li><a href="\/calculators\/[^\"]+">/g)];
  assert.equal(aboutCoreLinks.length, stats.core, 'About available calculator list must match core search catalogue entries');
  assert.equal(sections.length, 20);
});

test('English and Hindi About pages use matching available and indexable catalogue counts', () => {
  const english = fs.readFileSync(path.join(root, 'calculator/about.html'), 'utf8');
  const hindi = fs.readFileSync(path.join(root, 'hi/calculator/about.html'), 'utf8');
  const stats = catalogueStats();
  const indexable = sitemapCalculatorUrls().length;
  const summary = `It includes ${stats.core.toLocaleString('en-US')} available core calculator pages and ${stats.international.toLocaleString('en-US')} international calculator entries (${stats.total.toLocaleString('en-US')} available pages in total). The curated directory lists ${indexable.toLocaleString('en-US')} canonical, indexable calculator pages.`;
  assert.ok(english.includes(summary), 'English About page should explain available and indexable counts');
  assert.ok(hindi.includes(summary), 'Hindi About page should use the same current count distinction');
});

test('all catalog-driven counts are synchronized and repeatable after catalogue growth', () => {
  const {total} = transformedFiles();
  const staleCount = total - 1;
  const {
    updateAboutCatalogue,
    updateDirectoryCounters,
    updateGlobalText,
    updateHomepage
  } = require('../scripts/sync-calculator-counts.cjs');

  const stale = `<meta content="Search all ${staleCount.toLocaleString('en-US')} calculator entries"> <p>Total catalogue: ${staleCount.toLocaleString('en-US')} calculators</p>`;
  const updated = updateHomepage(stale, total);
  assert.ok(updated.includes(`Search all ${total.toLocaleString('en-US')} calculator entries`));
  assert.ok(updated.includes(`Total catalogue: ${total.toLocaleString('en-US')} calculators`));

  const firstHome = updateHomepage(
    '<p>Search all 2 available calculator pages. Browse 1 indexable calculators in the categories below. Additional available pages remain usable but are excluded from the XML sitemap during content-quality review.</p>',
    3, false, 2, new Map([['finance', 1]])
  );
  const secondHome = updateHomepage(firstHome, 5, false, 4, new Map([['finance', 1], ['math', 2]]));
  assert.ok(secondHome.includes('Search all 5 available calculator pages. Browse 3 indexable calculators in the categories below.'));

  const originalIntro = 'This curated directory lists 1 canonical, indexable calculator pages across 1 categories. The full site search includes 2 available calculator pages; additional available pages remain usable but are excluded from the XML sitemap during content-quality review.';
  let directory = '<main><p>' + originalIntro + '</p><section class="section calculator-category" id="finance"><a href="/calculators/emi-calculator.html">EMI</a></section><p>' + originalIntro + '</p></main>';
  directory = updateDirectoryCounters(directory, 3);
  directory = directory.replace('</main>', '<section class="section calculator-category" id="math"><a href="/calculators/mean-calculator.html">Mean</a></section></main>');
  const secondDirectory = updateDirectoryCounters(directory, 5);
  assert.equal((secondDirectory.match(/This curated directory lists 2 canonical, indexable calculator pages across 2 categories\. The full site search includes 5 available calculator pages/g) || []).length, 2);

  const entries = [{url:'/calculators/emi-calculator.html',name:'EMI Calculator'}];
  const aboutBase = '<p><strong>Friendly Calculator</strong> is an independent online calculator platform created by <strong>Avnish Ahirwar</strong>. It includes old counts.</p><p><strong>Creator and maintainer:</strong> Avnish Ahirwar · <strong>Platform:</strong> old counts · <strong>Approach:</strong> browser-based tools with published assumptions, formulas and limitations.</p><script type="application/ld+json">{"@type":"Organization","description":"Free multilingual online calculator platform offering 2 public calculators for finance, Indian tax, GST and everyday maths."}</script><h2>Available calculators (1 tools)</h2><ol><li><a href="/calculators/emi-calculator.html">EMI Calculator</a></li></ol>';
  const firstAbout = updateAboutCatalogue(aboutBase, entries, {total:3,core:2,international:1,indexable:1});
  assert.ok(firstAbout.includes('"description":"Free multilingual online calculator platform offering 3 available calculator pages for finance, Indian tax, GST and everyday maths."'));
  const secondAbout = updateAboutCatalogue(firstAbout, entries, {total:5,core:3,international:2,indexable:2});
  assert.ok(secondAbout.includes('"description":"Free multilingual online calculator platform offering 5 available calculator pages for finance, Indian tax, GST and everyday maths."'));
  assert.doesNotMatch(secondAbout, /Free multilingual online calculator platform offering [\\d,]+ public calculators/);
  assert.ok(secondAbout.includes('It includes 3 available core calculator pages and 2 international calculator entries (5 available pages in total). The curated directory lists 2 canonical, indexable calculator pages.'));
  assert.ok(secondAbout.includes('5 available calculator pages in on-site search; 2 canonical, indexable calculators in the curated directory'));

  const globalAbout = updateGlobalText('2 core catalogue entries are available in on-site search; (3 calculator pages total); 2 available calculator pages in on-site search', 5, 3, 2);
  assert.ok(globalAbout.includes('3 core catalogue entries are available in on-site search'));
  assert.ok(globalAbout.includes('(5 calculator pages total)'));
  assert.ok(globalAbout.includes('5 available calculator pages in on-site search'));
});
