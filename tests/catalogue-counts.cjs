'use strict';
const fs = require('node:fs');
const path = require('node:path');
module.exports = function getCatalogueCounts(root) {
  // sitemap-architecture.xml is a separate reference catalogue for pages that
  // intentionally carry noindex; only the compact sitemap belongs in the
  // indexable calculator count.
  const sitemap = ['sitemap.xml'].filter(file => fs.existsSync(path.join(root, file))).map(file => fs.readFileSync(path.join(root, file), 'utf8')).join('\n');
  const sitemapUrls = [...sitemap.matchAll(/<loc>(https:\/\/friendlycalculator\.in[^<]*)<\/loc>/g)].map(m => m[1]);
  const sitemapCalculatorUrls = [...new Set(sitemapUrls.map(url => new URL(url).pathname).filter(url => url.startsWith('/calculators/')))].sort();
  // Thin pages marked by scripts/adsense-quality-pass.cjs are published (searchable, listed) but kept out of the sitemap.
  const qualityPassUrls = fs.readdirSync(path.join(root, 'calculators')).filter(name => name.endsWith('.html') &&
    fs.readFileSync(path.join(root, 'calculators', name), 'utf8').includes('data-quality-pass="thin"')).map(name => '/calculators/' + name);
  const canonicalCalculatorUrls = [...new Set([...sitemapCalculatorUrls, ...qualityPassUrls])].sort();
  const qualityReviewCategoryIds = new Set(['astrology-numerology', 'government-schemes', 'technology-computing-ai']);
  const qualityReviewRoutes = new Set(require('../config/site-directory-category-assignments.json').categories
    .filter(category => qualityReviewCategoryIds.has(category.id)).flatMap(category => category.urls));
  const architectureSitemap = fs.existsSync(path.join(root, 'sitemap-architecture.xml'))
    ? fs.readFileSync(path.join(root, 'sitemap-architecture.xml'), 'utf8') : '';
  const architectureCalculatorUrls = [...new Set(
    [...architectureSitemap.matchAll(/<loc>(https:\/\/friendlycalculator\.in[^<]*)<\/loc>/g)]
      .map(match => new URL(match[1]).pathname)
      .filter(url => url.startsWith('/calculators/'))
  )].sort();
  const searchableInternationalPaths = [
    '/international/vat-calculator.html',
    '/international/uk-student-loan-calculator.html',
    '/international/us-home-affordability-calculator.html'
  ];
  const assignedDirectoryRoutes = require('../config/site-directory-category-assignments.json').categories
    .flatMap(category => category.urls)
    .filter(url => url.startsWith('/calculators/'));
  const publishedDirectoryRoutes = require('../scripts/sync-calculator-counts.cjs').publishedCalculatorEntries()
    .map(entry => entry.url);
  const expectedSearchIndexUrls = [...new Set([
    ...assignedDirectoryRoutes,
    ...publishedDirectoryRoutes,
    ...architectureCalculatorUrls,
    ...searchableInternationalPaths.filter(pathname =>
      sitemapUrls.some(url => new URL(url).pathname === pathname))
  ])].sort();
  const directory = fs.readFileSync(path.join(root, 'calculator/site-directory.html'), 'utf8');
  const sections = [...directory.matchAll(/<section class="section calculator-category" id="([^"]+)"[^>]*>([\s\S]*?)(?=<section class="section calculator-category"|<section class="section"|<footer|<\/main>)/g)];
  const coreCalculatorUrls = [...new Set(sections.flatMap(s => [...s[2].matchAll(/<a class="card"[^>]*href="(\/calculators\/[^\"]+)"[^>]*>/g)]
    .filter(match => !match[0].includes('data-indexing-status="quality-review"')).map(match => match[1])))].sort();
  const biologySection = sections.find(section => section[1] === 'biology-chemistry');
  const biologyChemistryCount = biologySection ? [...biologySection[2].matchAll(/<a class="card" href="\/calculators\//g)].length : 0;
  const homepage = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const start = homepage.indexOf('<nav class="home-category-index"');
  const nav = homepage.slice(start, homepage.indexOf('</nav>', start));
  const homepageCoreCalculatorCount = [...nav.matchAll(/<span>(\d+) calculator(?:s)?<\/span>/g)].reduce((sum, m) => sum + Number(m[1]), 0) - qualityReviewRoutes.size;
  const assignedCoreCalculatorUrls = [...new Set(require('../config/site-directory-category-assignments.json').categories
    .filter(category => !qualityReviewCategoryIds.has(category.id))
    .flatMap(category => category.urls)
    .filter(url => url.startsWith('/calculators/')))];
  const expectedCoreCalculatorCount = assignedCoreCalculatorUrls.length;
  return { sitemapCalculatorUrls, qualityPassUrls, canonicalCalculatorUrls, architectureCalculatorUrls, expectedSearchIndexUrls, expectedSearchIndexLength: expectedSearchIndexUrls.length, coreCalculatorUrls, expectedCoreCalculatorCount, biologyChemistryCount, homepageCoreCalculatorCount };
};
