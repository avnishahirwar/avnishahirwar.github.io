#!/usr/bin/env node
'use strict';

// Read-only static audit of every canonical URL listed in root sitemap urlsets.
// It never edits HTML, redirects, routes, metadata, or sitemap files.
const fs = require('node:fs');
const path = require('node:path');
const ORIGIN = 'https://friendlycalculator.in';

function readText(file) {
  try { return fs.readFileSync(file, 'utf8'); } catch { return null; }
}
function sitemapFileFromUrl(root, value) {
  try {
    const parsed = new URL(value);
    if (parsed.origin !== ORIGIN || parsed.search || parsed.hash) return null;
    const decoded = decodeURIComponent(parsed.pathname);
    const pathname = decoded.startsWith('/') ? decoded.slice(1) : decoded;
    if (!pathname) return null;
    const absolute = path.resolve(root, pathname);
    const relative = path.relative(root, absolute);
    if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) return null;
    return relative.split(path.sep).join('/');
  } catch {
    return null;
  }
}

function collectSitemapUrls(root) {
  const indexPath = path.join(root, 'sitemap-index.xml');
  const initial = fs.existsSync(indexPath)
    ? ['sitemap-index.xml']
    : fs.readdirSync(root).filter(name => name.startsWith('sitemap') && name.toLowerCase().endsWith('.xml')).sort();
  const queue = [...initial];
  const visited = new Set();
  const urls = [];

  while (queue.length) {
    const sitemap = queue.shift();
    if (visited.has(sitemap)) continue;
    visited.add(sitemap);
    const xml = readText(path.join(root, sitemap));
    if (!xml) {
      urls.push({ url: ORIGIN + '/' + sitemap, sitemap, invalid: true });
      continue;
    }

    if (/<sitemapindex\b/i.test(xml)) {
      for (const match of xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)) {
        const value = match[1].trim();
        const child = sitemapFileFromUrl(root, value);
        if (!child) {
          urls.push({ url: value, sitemap, invalid: true });
          continue;
        }
        queue.push(child);
      }
      continue;
    }

    if (!/<urlset\b/i.test(xml)) continue;
    for (const match of xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)) {
      const value = match[1].trim();
      try {
        urls.push({ url: new URL(value).href, sitemap });
      } catch {
        urls.push({ url: value, sitemap, invalid: true });
      }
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
  const match = tag.match(new RegExp("\\b" + name + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)')", "i"));
  return match ? (match[1] ?? match[2]) : undefined;
}
function tagsOf(html, tagName) {
  return [...html.matchAll(new RegExp('<' + tagName + '\\b[^>]*>', 'gi'))].map(match => match[0]);
}
function headOf(html) {
  const end = html.toLowerCase().indexOf('</head>');
  return end < 0 ? '' : html.slice(0, end);
}
function textOfTag(html, tagName) {
  const matches = [...html.matchAll(new RegExp('<' + tagName + '\\b[^>]*>([\\s\\S]*?)<\\/' + tagName + '>', 'gi'))];
  return matches.map(match => match[1].replace(/<[^>]*>/g, ' ').replace(/&nbsp;|&#160;/gi, ' ').trim()).filter(Boolean);
}
function isNoindex(html) {
  return tagsOf(headOf(html), 'meta').some(tag => {
    const name = (getAttribute(tag, 'name') || '').toLowerCase();
    const content = (getAttribute(tag, 'content') || '').toLowerCase();
    return (name === 'robots' || name === 'googlebot') && /\bnoindex\b/.test(content);
  });
}
function resolveLocalPage(root, url) {
  let parsed;
  try { parsed = new URL(url); } catch { return { error: 'invalid-url' }; }
  if (parsed.origin !== ORIGIN) return { error: 'off-origin-url' };
  if (parsed.search || parsed.hash) return { error: 'url-has-query-or-fragment' };
  let pathname;
  try { pathname = decodeURIComponent(parsed.pathname); }
  catch { return { error: 'invalid-url-encoding' }; }
  if (pathname === '/' || pathname.endsWith('/')) pathname += 'index.html';
  const file = path.resolve(root, '.' + pathname);
  const relative = path.relative(root, file);
  if (relative.startsWith('..') || path.isAbsolute(relative)) return { error: 'path-outside-repository' };
  return { file, relative: relative.split(path.sep).join('/') };
}
function pageLocale(language) {
  const primary = String(language || 'en').toLowerCase().split('-')[0];
  return /^[a-z]{2,3}$/.test(primary) ? primary : 'en';
}

function auditSite(root) {
  const entries = collectSitemapUrls(root);
  const redirects = readRedirects(root);
  const issues = [];
  const warnings = [];
  const seenInSitemap = new Map();
  const seenPaths = new Map();
  const pageRecords = [];
  const duplicateTitleGroups = new Map();
  const duplicateDescriptionGroups = new Map();

  for (const entry of entries) {
    if (entry.invalid) {
      issues.push({ severity: 'error', type: 'invalid-url', url: entry.url, sitemap: entry.sitemap });
      continue;
    }
    const parsed = new URL(entry.url);
    const pathKey = parsed.pathname.toLowerCase();
    const sitemapKey = entry.sitemap + ':' + pathKey;
    if (seenInSitemap.has(sitemapKey)) {
      issues.push({ severity: 'error', type: 'duplicate-sitemap-url', url: entry.url, first: seenInSitemap.get(sitemapKey), sitemap: entry.sitemap });
      continue;
    }
    seenInSitemap.set(sitemapKey, entry.url);
    if (seenPaths.has(pathKey)) continue;
    seenPaths.set(pathKey, entry.url);

    const resolved = resolveLocalPage(root, entry.url);
    if (resolved.error) {
      issues.push({ severity: 'error', type: resolved.error, url: entry.url, sitemap: entry.sitemap });
      continue;
    }
    const html = readText(resolved.file);
    if (html === null) {
      issues.push({ severity: 'error', type: 'missing-local-file', url: entry.url, file: resolved.relative });
      continue;
    }

    const head = headOf(html);
    const titleValues = textOfTag(head, 'title');
    const canonicalTags = tagsOf(head, 'link').filter(tag =>
      (getAttribute(tag, 'rel') || '').toLowerCase().split(/\s+/).includes('canonical')
    );
    const descriptionTags = tagsOf(head, 'meta').filter(tag =>
      (getAttribute(tag, 'name') || '').toLowerCase() === 'description'
    );
    const robotsTags = tagsOf(head, 'meta').filter(tag =>
      ['robots', 'googlebot'].includes((getAttribute(tag, 'name') || '').toLowerCase())
    );
    const h1Values = textOfTag(html, 'h1');
    const language = (html.match(/<html\b[^>]*\blang=["']([^"']+)["']/i) || [])[1] || '';
    const canonical = canonicalTags.length === 1 ? getAttribute(canonicalTags[0], 'href') : null;
    const description = descriptionTags.length === 1 ? getAttribute(descriptionTags[0], 'content') : null;
    const title = titleValues.length === 1 ? titleValues[0] : null;
    const locale = pageLocale(language);
    const noindex = isNoindex(html);

    if (canonicalTags.length !== 1 || !canonical) {
      issues.push({ severity: 'error', type: canonicalTags.length > 1 ? 'multiple-canonicals' : 'missing-canonical', url: entry.url, file: resolved.relative });
    } else if (canonical !== entry.url) {
      issues.push({ severity: 'error', type: 'canonical-mismatch', url: entry.url, canonical, file: resolved.relative });
    }
    if (titleValues.length === 0 || !titleValues[0]) {
      issues.push({ severity: 'error', type: 'missing-title', url: entry.url, file: resolved.relative });
    } else if (titleValues.length > 1) {
      issues.push({ severity: 'error', type: 'multiple-titles', url: entry.url, count: titleValues.length });
    } else if (title.length < 25 || title.length > 70) {
      warnings.push({ type: 'title-length', url: entry.url, length: title.length, title });
    }
    if (descriptionTags.length === 0 || !description) {
      issues.push({ severity: 'error', type: 'missing-meta-description', url: entry.url, file: resolved.relative });
    } else if (descriptionTags.length > 1) {
      issues.push({ severity: 'error', type: 'multiple-meta-descriptions', url: entry.url, count: descriptionTags.length });
    } else if (description.trim().length < 70 || description.trim().length > 170) {
      warnings.push({ type: 'meta-description-length', url: entry.url, length: description.trim().length });
    }
    if (h1Values.length === 0) {
      issues.push({ severity: 'error', type: 'missing-h1', url: entry.url, file: resolved.relative });
    } else if (h1Values.length > 1) {
      warnings.push({ type: 'multiple-h1', url: entry.url, count: h1Values.length });
    }
    if (!language) warnings.push({ type: 'missing-html-lang', url: entry.url });
    if (noindex) issues.push({ severity: 'error', type: 'noindex-page-in-sitemap', url: entry.url, file: resolved.relative });
    if (robotsTags.length > 1) warnings.push({ type: 'multiple-robots-directives', url: entry.url, count: robotsTags.length });

    const metaTags = tagsOf(head, 'meta');
    const ogTitle = metaTags.some(tag => (getAttribute(tag, 'property') || '').toLowerCase() === 'og:title' && getAttribute(tag, 'content'));
    const ogDescription = metaTags.some(tag => (getAttribute(tag, 'property') || '').toLowerCase() === 'og:description' && getAttribute(tag, 'content'));
    const twitterCard = metaTags.some(tag => (getAttribute(tag, 'name') || '').toLowerCase() === 'twitter:card' && getAttribute(tag, 'content'));
    const schema = /<script\b[^>]*type=["']application\/ld\+json["']/i.test(head);
    if (!ogTitle) warnings.push({ type: 'missing-og-title', url: entry.url });
    if (!ogDescription) warnings.push({ type: 'missing-og-description', url: entry.url });
    if (!twitterCard) warnings.push({ type: 'missing-twitter-card', url: entry.url });
    if (!schema) warnings.push({ type: 'missing-structured-data', url: entry.url });

    const titleKey = title ? locale + ':' + title.trim().toLowerCase() : null;
    const descriptionKey = description ? locale + ':' + description.trim().toLowerCase() : null;
    if (titleKey) {
      if (!duplicateTitleGroups.has(titleKey)) duplicateTitleGroups.set(titleKey, []);
      duplicateTitleGroups.get(titleKey).push(entry.url);
    }
    if (descriptionKey) {
      if (!duplicateDescriptionGroups.has(descriptionKey)) duplicateDescriptionGroups.set(descriptionKey, []);
      duplicateDescriptionGroups.get(descriptionKey).push(entry.url);
    }
    pageRecords.push({ url: entry.url, sitemap: entry.sitemap, file: resolved.relative, locale, title, description, language, canonical, h1Count: h1Values.length, noindex });
  }

  for (const [value, urls] of duplicateTitleGroups) {
    if (urls.length > 1) warnings.push({ type: 'duplicate-title-within-locale', value: value.slice(value.indexOf(':') + 1), locale: value.split(':')[0], urls });
  }
  for (const [value, urls] of duplicateDescriptionGroups) {
    if (urls.length > 1) warnings.push({ type: 'duplicate-description-within-locale', locale: value.split(':')[0], urls });
  }

  const redirectBySource = new Map();
  for (const redirect of redirects) {
    if (redirect.invalid) {
      issues.push({ severity: 'error', type: 'invalid-redirect-rule', ...redirect });
      continue;
    }
    if (redirectBySource.has(redirect.from)) issues.push({ severity: 'error', type: 'duplicate-redirect-source', from: redirect.from, line: redirect.line });
    redirectBySource.set(redirect.from, redirect);
    if ((redirect.status === '301' || redirect.status === '308') && seenPaths.has(redirect.from.toLowerCase())) {
      issues.push({ severity: 'error', type: 'redirect-source-in-sitemap', from: redirect.from, to: redirect.to });
    }
  }
  for (const redirect of redirectBySource.values()) {
    if (redirect.status !== '301' && redirect.status !== '308') continue;
    const next = redirectBySource.get(redirect.to);
    if (next) warnings.push({ type: 'redirect-chain', from: redirect.from, to: redirect.to, next: next.to });
  }

  const byLocale = {};
  for (const record of pageRecords) byLocale[record.locale] = (byLocale[record.locale] || 0) + 1;
  return {
    generatedAt: new Date().toISOString(),
    scope: 'Read-only static audit of all URLs found in root sitemap urlsets. Checks repository file presence, canonical URL, title, description, H1, language, robots, Open Graph, Twitter card and structured-data presence. Does not test live HTTP status, rendered DOM, image fetching, mobile performance or Google indexing.',
    totals: {
      sitemapUrlEntries: entries.length,
      uniqueSitemapPaths: seenPaths.size,
      pagesAudited: pageRecords.length,
      pagesWithErrors: new Set(issues.filter(item => item.url).map(item => item.url)).size,
      redirectRules: redirects.length,
      issues: issues.length,
      warnings: warnings.length
    },
    byLocale,
    pages: pageRecords,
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
  if (output) {
    process.stdout.write(JSON.stringify({ generatedAt: result.generatedAt, scope: result.scope, totals: result.totals, byLocale: result.byLocale }, null, 2) + '\n');
  } else {
    process.stdout.write(json);
  }
  if (result.issues.length) process.exitCode = 1;
}
module.exports = { auditSite, collectSitemapUrls, readRedirects, resolveLocalPage };
