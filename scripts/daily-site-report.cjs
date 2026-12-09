#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');

function read(file) {
  try { return fs.readFileSync(file, 'utf8'); } catch { return ''; }
}
function count(content, tag) {
  return (content.match(new RegExp('<' + tag + '\\b', 'gi')) || []).length;
}
function sitemapFilesFromIndex(xml) {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/gi)]
    .map(match => {
      try { return path.basename(new URL(match[1].trim()).pathname); } catch { return ''; }
    })
    .filter(name => /^sitemap-[a-z]{2,3}\.xml$/i.test(name));
}
function buildSummary(root = ROOT, date = '') {
  const dir = path.join(root, 'docs', 'reports', 'daily-site');
  const localePath = path.join(dir, 'locale-coverage-' + date + '.md');
  let audit = null;
  try { audit = JSON.parse(read(path.join(dir, 'seo-url-audit-' + date + '.json'))); } catch {}
  const localeFiles = sitemapFilesFromIndex(read(path.join(root, 'sitemap-locales.xml')));
  const localeCounts = {};
  for (const file of localeFiles) localeCounts[file] = count(read(path.join(root, file)), 'url');
  return {
    date,
    generatedAt: new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'long', timeZone: 'Asia/Kolkata' }).format(new Date()),
    site: 'https://friendlycalculator.in',
    mainSitemapUrls: count(read(path.join(root, 'sitemap-en.xml')), 'url'),
    localeSitemapCount: localeFiles.length,
    localeSitemapUrls: Object.values(localeCounts).reduce((a, b) => a + b, 0),
    localeCounts,
    newsSitemapArticles: count(read(path.join(root, 'sitemap-news.xml')), 'url'),
    rssItems: count(read(path.join(root, 'rss.xml')), 'item'),
    localeCoverageReport: fs.existsSync(localePath) ? path.relative(root, localePath).split(path.sep).join('/') : null,
    seoAudit: audit && audit.totals ? audit.totals : null,
    limitations: [
      'This report measures generated sitemap, RSS and repository technical-audit outputs.',
      'It does not prove Google indexing, Google News inclusion, AdSense approval or search ranking.'
    ]
  };
}
function renderMarkdown(s) {
  const rows = Object.entries(s.localeCounts).sort((a, b) => a[0].localeCompare(b[0]))
    .map(([file, n]) => '| ' + file.replace(/^sitemap-/, '').replace(/\.xml$/, '') + ' | ' + n + ' |');
  const a = s.seoAudit;
  const auditLines = a ? [
    '- Sitemap URL entries: ' + a.sitemapUrlEntries,
    '- Unique sitemap paths: ' + a.uniqueSitemapPaths,
    '- Root calculator URLs: ' + a.rootCalculatorUrls,
    '- Redirect rules: ' + a.redirectRules,
    '- Issues: ' + a.issues,
    '- Warnings: ' + a.warnings
  ] : ['SEO audit JSON was not available in this run. Check the workflow logs.'];
  return [
    '# Friendly Calculator — Daily Automation Report',
    '',
    '- Date (IST): ' + s.date,
    '- Generated: ' + s.generatedAt,
    '- Website: ' + s.site,
    '',
    '## Generated outputs',
    '',
    '| Check | Result |',
    '|---|---:|',
    '| Canonical sitemap.xml URLs | ' + s.mainSitemapUrls + ' |',
    '| Locale sitemap files | ' + s.localeSitemapCount + ' |',
    '| Locale sitemap URLs | ' + s.localeSitemapUrls + ' |',
    '| Google News sitemap articles | ' + s.newsSitemapArticles + ' |',
    '| RSS feed items | ' + s.rssItems + ' |',
    '',
    '## Locale sitemap coverage',
    '',
    '| Locale | URLs |',
    '|---|---:|',
    ...(rows.length ? rows : ['| No locale sitemap entries | 0 |']),
    '',
    '## Read-only SEO URL audit',
    '',
    ...auditLines,
    '',
    s.localeCoverageReport ? 'Locale route coverage: ' + s.localeCoverageReport : 'Locale route coverage report not available.',
    '',
    '## Scope and limitations',
    '',
    ...s.limitations.map(x => '- ' + x),
    '- This workflow does not alter calculator formulas or rewrite translations.',
    ''
  ].join('\n');
}
function writeDailyReport(root = ROOT, date = '') {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('REPORT_DATE must use YYYY-MM-DD (IST).');
  const dir = path.join(root, 'docs', 'reports', 'daily-site');
  fs.mkdirSync(dir, { recursive: true });
  const summary = buildSummary(root, date);
  const jsonPath = path.join(dir, date + '.json');
  const markdownPath = path.join(dir, date + '.md');
  fs.writeFileSync(jsonPath, JSON.stringify(summary, null, 2) + '\n');
  fs.writeFileSync(markdownPath, renderMarkdown(summary));
  console.log('Daily report created: ' + path.relative(root, markdownPath));
  return { summary, jsonPath, markdownPath };
}
if (require.main === module) {
  const date = process.env.REPORT_DATE || new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(new Date());
  writeDailyReport(ROOT, date);
}
module.exports = { buildSummary, count, renderMarkdown, sitemapFilesFromIndex, writeDailyReport };
