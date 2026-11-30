#!/usr/bin/env node
'use strict';

// Read-only SEO URL audit. It never renames pages or edits redirects.
const fs = require('node:fs');
const path = require('node:path');

function readText(file) {
  try { return fs.readFileSync(file, 'utf8'); } catch { return null; }
}

function collectSitemapUrls(root) {
  const files = fs.readdirSync(root).filter(name => /^sitemap.*\.xml$/i.test(name));
  const urls = [];
  for (const name of files) {
    const xml = readText(path.join(root, name));
    if (!xml || !/<urlset\b/i.test(xml)) continue;
    for (const match of xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)) {
      const value = match[1].trim();
      if (/^https:\/\/friendlycalculator\.in\//i.test(value)) urls.push({ url: value, sitemap: name });
    }
  }
  return urls;
}

function readRedirects(root) {
  const content = readText(path.join(root, '_redirects')) || '';
  return content.split(/\r?\n/).map((line, index) => {
    const trimmed = line.replace(/#.*/, '').trim();
    if (!trimmed) return null;
    const parts = trimmed.split(/\s+/);
    if (parts.length < 3) return { line: index + 1, raw: trimmed, invalid: true };
    return { from: parts[0], to: parts[1], status: parts[2], line: index + 1 };
  }).filter(Boolean);
}

function getAttribute(tag, name) {
  const match = tag.match(new RegExp("\\b" + name + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)')", 'i'));
  return match ? (match[1] ?? match[2]) : undefined;
}

function hasVisibleElementText(html, tagName) {
  const matches = [...html.matchAll(new RegExp('<' + tagName + '\\b[^>]*>([\\s\\S]*?)<\\/' + tagName + '>', 'gi'))];
  return matches.some(match => match[1].replace(/<[^>]*>/g, '').replace(/&nbsp;|&#160;/gi, ' ').trim().length > 0);
}

function auditSite(root) {
  const entries = collectSitemapUrls(root);
  const redirects = readRedirects(root);
  const issues = [];
  const warnings = [];
  const seenInSitemap = new Map();
  const seenPaths = new Map();
  const rootCalculatorEntries = entries.filter(({ url }) =>
    /^https:\/\/friendlycalculator\.in\/calculators\/[^/]+\.html$/i.test(url)
  );
  const calculatorEntriesByPath = new Map();
  for (const entry of rootCalculatorEntries) {
    const key = new URL(entry.url).pathname.toLowerCase();
    if (!calculatorEntriesByPath.has(key)) calculatorEntriesByPath.set(key, entry);
  }
  const calculatorEntries = [...calculatorEntriesByPath.values()];

  for (const entry of entries) {
    let parsed;
    try { parsed = new URL(entry.url); }
    catch { issues.push({ type: 'invalid-url', ...entry }); continue; }
    const key = parsed.pathname.toLowerCase();
    const sitemapKey = entry.sitemap + ':' + key;
    if (seenInSitemap.has(sitemapKey)) {
      issues.push({ type: 'duplicate-sitemap-url', url: entry.url, first: seenInSitemap.get(sitemapKey), sitemap: entry.sitemap });
    } else {
      seenInSitemap.set(sitemapKey, entry.url);
    }
    if (!seenPaths.has(key)) seenPaths.set(key, entry.url);
  }

  for (const entry of calculatorEntries) {
    const pathname = new URL(entry.url).pathname;
    const filename = pathname.slice(1);
    const slug = path.basename(filename, '.html');
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) issues.push({ type: 'non-seo-slug', url: entry.url, slug });
    const file = path.join(root, filename);
    const html = readText(file);
    if (html === null) {
      issues.push({ type: 'missing-local-file', url: entry.url, file: filename });
      continue;
    }

    const canonicalTags = [...html.matchAll(/<link\b[^>]*>/gi)].map(match => match[0]).filter(tag =>
      (getAttribute(tag, 'rel') || '').toLowerCase().split(/\s+/).includes('canonical')
    );
    const href = canonicalTags.length === 1 ? getAttribute(canonicalTags[0], 'href') : null;
    if (canonicalTags.length !== 1 || !href) {
      issues.push({ type: canonicalTags.length > 1 ? 'multiple-canonicals' : 'missing-canonical', url: entry.url, file: filename });
    } else if (href !== entry.url) {
      issues.push({ type: 'canonical-mismatch', url: entry.url, canonical: href, file: filename });
    }
    if (!hasVisibleElementText(html, 'title')) issues.push({ type: 'missing-title', url: entry.url, file: filename });
    if (!hasVisibleElementText(html, 'h1')) issues.push({ type: 'missing-h1', url: entry.url, file: filename });
  }

  const redirectBySource = new Map();
  for (const redirect of redirects) {
    if (redirect.invalid) {
      issues.push({ type: 'invalid-redirect-rule', ...redirect });
      continue;
    }
    if (redirectBySource.has(redirect.from)) issues.push({ type: 'duplicate-redirect-source', from: redirect.from, line: redirect.line });
    redirectBySource.set(redirect.from, redirect);
    if ((redirect.status === '301' || redirect.status === '308') && seenPaths.has(redirect.from.toLowerCase())) {
      issues.push({ type: 'redirect-source-in-sitemap', from: redirect.from, to: redirect.to });
    }
  }

  for (const redirect of redirectBySource.values()) {
    if (redirect.status !== '301' && redirect.status !== '308') continue;
    const next = redirectBySource.get(redirect.to);
    if (next) warnings.push({ type: 'redirect-chain', from: redirect.from, to: redirect.to, next: next.to });
  }

  return {
    generatedAt: new Date().toISOString(),
    scope: 'Read-only audit of sitemap URLs, unique root calculator files, canonical tags, titles, H1s and _redirects rules.',
    totals: {
      sitemapUrlEntries: entries.length,
      uniqueSitemapPaths: seenPaths.size,
      rootCalculatorUrlEntries: rootCalculatorEntries.length,
      rootCalculatorUrls: calculatorEntries.length,
      uniqueRootCalculatorPaths: calculatorEntries.length,
      redirectRules: redirects.length,
      issues: issues.length,
      warnings: warnings.length
    },
    issues,
    warnings
  };
}

if (require.main === module) {
  const root = process.argv[2] || process.cwd();
  const result = auditSite(path.resolve(root));
  const output = process.argv[3];
  const json = JSON.stringify(result, null, 2) + '\n';
  if (output) fs.writeFileSync(path.resolve(output), json);
  process.stdout.write(json);
  if (result.issues.length) process.exitCode = 1;
}

module.exports = { auditSite, collectSitemapUrls, readRedirects };
