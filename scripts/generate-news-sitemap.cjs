#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const SITE_ORIGIN = 'https://friendlycalculator.in';
const NEWS_DIR = path.join(ROOT, 'news');
const NEWS_PUBLICATION_NAME = 'Friendly Calculator';
const MAX_AGE_MS = 48 * 60 * 60 * 1000;
const FUTURE_TOLERANCE_MS = 5 * 60 * 1000;

function xmlEscape(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

function hasNoindex(html) {
  return /<meta\b[^>]*\bname\s*=\s*["'](?:robots|googlebot)["'][^>]*\bcontent\s*=\s*["'][^"']*\bnoindex\b/i.test(html) ||
    /<meta\b[^>]*\bcontent\s*=\s*["'][^"']*\bnoindex\b[^"']*["'][^>]*\bname\s*=\s*["'](?:robots|googlebot)["']/i.test(html);
}

function getCanonical(html) {
  const match = html.match(/<link\b[^>]*\brel\s*=\s*["']canonical["'][^>]*>/i);
  const href = match && match[0].match(/\bhref\s*=\s*["']([^"']+)["']/i);
  if (!href) return null;
  try {
    const url = new URL(href[1], SITE_ORIGIN);
    if (url.origin !== SITE_ORIGIN || url.search || url.hash) return null;
    return url.href;
  } catch {
    return null;
  }
}

function collectNewsArticles(html, file, nowMs) {
  if (hasNoindex(html)) return [];
  const canonical = getCanonical(html);
  if (!canonical) return [];
  const results = [];
  const scripts = html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi);
  for (const script of scripts) {
    let data;
    try {
      data = JSON.parse(script[1].trim());
    } catch {
      continue;
    }
    const stack = Array.isArray(data) ? [...data] : [data];
    while (stack.length) {
      const node = stack.pop();
      if (!node || typeof node !== 'object') continue;
      if (Array.isArray(node)) {
        stack.push(...node);
        continue;
      }
      const types = Array.isArray(node['@type']) ? node['@type'] : [node['@type']];
      if (types.includes('NewsArticle')) {
        const headline = typeof node.headline === 'string' ? node.headline.trim() : '';
        const datePublished = typeof node.datePublished === 'string' ? node.datePublished.trim() : '';
        const publishedMs = Date.parse(datePublished);
        const language = typeof node.inLanguage === 'string'
          ? node.inLanguage.split('-')[0].toLowerCase()
          : 'en';
        if (!headline || !datePublished || !Number.isFinite(publishedMs)) continue;
        if (!/^[a-z]{2,3}$/.test(language)) continue;
        if (publishedMs < nowMs - MAX_AGE_MS || publishedMs > nowMs + FUTURE_TOLERANCE_MS) continue;
        results.push({ loc: canonical, headline, datePublished, publishedMs, language, file });
      }
      for (const value of Object.values(node)) {
        if (value && typeof value === 'object') stack.push(value);
      }
    }
  }
  return results;
}

function walkNews(dir, base = NEWS_DIR, files = []) {
  if (!fs.existsSync(dir)) return files;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const absolute = path.join(dir, entry.name);
    if (entry.isDirectory()) walkNews(absolute, base, files);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.html') && entry.name.toLowerCase() !== 'index.html') {
      files.push(absolute);
    }
  }
  return files;
}

function buildNewsSitemap({ root = ROOT, now = new Date() } = {}) {
  const nowMs = now instanceof Date ? now.getTime() : Number(now);
  if (!Number.isFinite(nowMs)) throw new TypeError('A valid sitemap build time is required.');
  const newsRoot = path.join(root, 'news');
  const articleFiles = walkNews(newsRoot, newsRoot);
  const entries = [];
  for (const file of articleFiles) {
    const html = fs.readFileSync(file, 'utf8');
    entries.push(...collectNewsArticles(html, path.relative(root, file).split(path.sep).join('/'), nowMs));
  }
  const unique = new Map();
  for (const entry of entries) {
    if (!unique.has(entry.loc)) unique.set(entry.loc, entry);
  }
  const recent = [...unique.values()].sort((a, b) =>
    b.publishedMs - a.publishedMs || a.loc.localeCompare(b.loc)
  );
  const body = recent.map(entry =>
    '  <url>\n' +
    '    <loc>' + xmlEscape(entry.loc) + '</loc>\n' +
    '    <news:news><news:publication><news:name>' + xmlEscape(NEWS_PUBLICATION_NAME) +
    '</news:name><news:language>' + xmlEscape(entry.language) +
    '</news:language></news:publication><news:publication_date>' +
    xmlEscape(entry.datePublished) + '</news:publication_date><news:title>' +
    xmlEscape(entry.headline) + '</news:title></news:news>\n' +
    '  </url>'
  ).join('\n');
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n' +
    '        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n' +
    (body ? body + '\n' : '') +
    '</urlset>\n';
  return { xml, entries: recent };
}

function syncSitemapReferences(root, includeNewsSitemap) {
  const indexPaths = [path.join(root, 'sitemap.xml'), path.join(root, 'sitemap-index.xml')];
  const robotsPath = path.join(root, 'robots.txt');
  const indexLine = '  <sitemap><loc>' + SITE_ORIGIN + '/sitemap-news.xml</loc></sitemap>';
  const robotsLine = 'Sitemap: ' + SITE_ORIGIN + '/sitemap.xml';
  let indexes = indexPaths.map(file => fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '');
  let robots = fs.readFileSync(robotsPath, 'utf8');
  if (includeNewsSitemap) {
    indexes = indexes.map(index => index.includes(indexLine) ? index : index.replace('</sitemapindex>', indexLine + '\n</sitemapindex>'));
  } else {
    indexes = indexes.map(index => index.split('\n').filter(line => !line.includes('/sitemap-news.xml')).join('\n'));
  }
  indexPaths.forEach((file, i) => { if (indexes[i].includes('<sitemapindex')) fs.writeFileSync(file, indexes[i]); });
  robots = robots.split(/\r?\n/).filter(line => !/^Sitemap:/i.test(line)).concat(robotsLine).join('\n') + '\n';
  fs.writeFileSync(robotsPath, robots);
}

function main() {
  const outputPath = path.join(ROOT, 'sitemap-news.xml');
  const { xml, entries } = buildNewsSitemap();
  if (process.argv.includes('--check')) {
    if (!fs.existsSync(outputPath)) throw new Error('sitemap-news.xml is missing.');
    const current = fs.readFileSync(outputPath, 'utf8');
    if (current !== xml) {
      throw new Error('sitemap-news.xml is stale or differs from the current 48-hour NewsArticle set. Run node scripts/generate-news-sitemap.cjs to refresh it.');
    }
    const indexes = ['sitemap.xml', 'sitemap-index.xml'].map(file => fs.readFileSync(path.join(ROOT, file), 'utf8'));
    const robots = fs.readFileSync(path.join(ROOT, 'robots.txt'), 'utf8');
    const expected = entries.length > 0;
    if (indexes.some(index => index.includes('/sitemap-news.xml') !== expected) || !robots.includes('Sitemap: ' + SITE_ORIGIN + '/sitemap.xml') || robots.includes('/sitemap-news.xml')) {
      throw new Error('News sitemap discovery references must exist only when at least one eligible NewsArticle is present. Run node scripts/generate-news-sitemap.cjs to synchronize them.');
    }
    console.log('News sitemap check passed: ' + entries.length + ' eligible article URLs; discovery references ' + (expected ? 'enabled.' : 'omitted.'));
    return;
  }
  fs.writeFileSync(outputPath, xml);
  syncSitemapReferences(ROOT, entries.length > 0);
  console.log('Generated sitemap-news.xml with ' + entries.length + ' recent article URLs; discovery references ' + (entries.length > 0 ? 'enabled.' : 'omitted.'));
}

if (require.main === module) main();

module.exports = { buildNewsSitemap, collectNewsArticles, MAX_AGE_MS };
