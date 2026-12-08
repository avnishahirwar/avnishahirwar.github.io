'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { buildSummary, renderMarkdown, sitemapFilesFromIndex } = require('../scripts/daily-site-report.cjs');

test('daily report counts generated sitemap, RSS and News outputs', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fc-daily-report-'));
  try {
    fs.mkdirSync(path.join(root, 'reports', 'daily-site'), { recursive: true });
    fs.writeFileSync(path.join(root, 'sitemap.xml'), '<urlset><url></url><url></url></urlset>');
    fs.writeFileSync(path.join(root, 'sitemap-locales.xml'), '<sitemapindex><loc>https://friendlycalculator.in/sitemap-hi.xml</loc><loc>https://friendlycalculator.in/sitemap-es.xml</loc></sitemapindex>');
    fs.writeFileSync(path.join(root, 'sitemap-hi.xml'), '<urlset><url></url><url></url><url></url></urlset>');
    fs.writeFileSync(path.join(root, 'sitemap-es.xml'), '<urlset><url></url><url></url></urlset>');
    fs.writeFileSync(path.join(root, 'sitemap-news.xml'), '<urlset><url></url></urlset>');
    fs.writeFileSync(path.join(root, 'rss.xml'), '<rss><channel><item></item><item></item><item></item></channel></rss>');
    fs.writeFileSync(path.join(root, 'reports', 'daily-site', 'locale-coverage-2026-12-02.md'), '# locale');
    fs.writeFileSync(path.join(root, 'reports', 'daily-site', 'seo-url-audit-2026-12-02.json'), JSON.stringify({ totals: { issues: 4, warnings: 5 } }));
    const summary = buildSummary(root, '2026-12-02');
    assert.equal(summary.mainSitemapUrls, 2);
    assert.equal(summary.localeSitemapCount, 2);
    assert.equal(summary.localeSitemapUrls, 5);
    assert.equal(summary.newsSitemapArticles, 1);
    assert.equal(summary.rssItems, 3);
    assert.equal(summary.seoAudit.issues, 4);
    assert.match(renderMarkdown(summary), /Daily Automation Report/);
    assert.match(renderMarkdown(summary), /Google indexing/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('locale sitemap index ignores unrelated paths', () => {
  const names = sitemapFilesFromIndex('<loc>https://friendlycalculator.in/sitemap-hi.xml</loc><loc>https://friendlycalculator.in/sitemap-uk-us.xml</loc><loc>https://other.example/sitemap-fr.xml</loc>');
  assert.deepEqual(names, ['sitemap-hi.xml', 'sitemap-fr.xml']);
});

test('daily workflow schedules for 04:00 IST and stages all generated outputs', () => {
  const workflow = fs.readFileSync(path.join(__dirname, '..', '.github', 'workflows', 'daily.yml'), 'utf8');
  assert.ok(workflow.includes("cron: '30 22 * * *'"));
  assert.ok(workflow.includes('push:'), 'generator changes on main trigger an immediate end-to-end run');
  assert.ok(workflow.includes("'scripts/generate-sitemaps.cjs'"));
  assert.ok(workflow.includes('scripts/generate-sitemaps.cjs'));
  assert.ok(workflow.includes('scripts/generate-locale-sitemaps.cjs'));
  assert.ok(workflow.includes('scripts/generate-news-sitemap.cjs'));
  assert.ok(workflow.includes('scripts/generate-rss.py'));
  assert.ok(workflow.includes('scripts/daily-site-report.cjs'));
  assert.ok(workflow.includes('git add sitemap.xml sitemap-index.xml sitemap-locales.xml sitemap-*.xml rss.xml news/daily.html reports/daily-site/ calculators/'), 'daily commit stages calculator trust-block updates created by the existing generator');
  assert.ok(!workflow.includes('scripts/generate.mjs'));
  assert.ok(!workflow.includes('upload-artifact@v4'), 'daily reports are committed to the repository without duplicate artifact storage');
});
