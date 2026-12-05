#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const TITLE_MAX = 120;
const DESCRIPTION_MIN = 40;
const DESCRIPTION_MAX = 220;
const NON_ARTICLE_PAGES = new Set(['index.html', 'daily.html']);
const ARTICLE_GUIDE_PAGES = new Set([
  'electricity-bill-units-kwh-calculation.html',
  'emi-calculator-interest-rate-update.html',
  'exam-percentage-calculation-marksheet-guide.html',
  'gst-inclusive-vs-exclusive-price-calculation.html',\n  'official-updates.html',
]);
const OG_FIELDS = [
  ['og:type', 'non-empty'],
  ['og:site_name', 'non-empty'],
  ['og:title', 'non-empty'],
  ['og:description', 'non-empty'],
  ['og:url', 'url'],
  ['og:image', 'url'],
  ['og:image:alt', 'non-empty'],
];
const TWITTER_FIELDS = [
  ['twitter:card', 'summary_large_image'],
  ['twitter:title', 'non-empty'],
  ['twitter:description', 'non-empty'],
  ['twitter:image', 'url'],
  ['twitter:image:alt', 'non-empty'],
];
const ARTIFACT_PATTERNS = [
  /\bIndia\.\s*[—-]/i,
  /\bRBI\.\s*[—-]/i,
  /on Friendly Calculator\.?['’]?s/i,
  /\bFriendly Calculator\.?\s*[—-]\s*/i,
];
const DANGLING_TITLE_PATTERNS = [
  /\bfrom\s*\|\s*Friendly Calculator$/i,
  /\ba\s*\|\s*Friendly Calculator$/i,
  /\bto\s*\|\s*Friendly Calculator$/i,
  /\bthe\s*\|\s*Friendly Calculator$/i,
  /\bof\s*\|\s*Friendly Calculator$/i,
  /\bfor\s*\|\s*Friendly Calculator$/i,
  /:\s*How to\s*\|\s*Friendly Calculator$/i,
];

function clean(value) {
  return value.replace(/\s+/g, ' ').trim();
}

function decodeEntities(value) {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–');
}

function getText(html, pattern) {
  const match = html.match(pattern);
  return match ? decodeEntities(clean(match[1])) : '';
}

function getAttribute(tag, name) {
  const doubleQuoted = tag.match(new RegExp(`\\b${name}\\s*=\\s*"([^"]*)"`, 'i'));
  const singleQuoted = tag.match(new RegExp(`\\b${name}\\s*=\\s*'([^']*)'`, 'i'));
  return doubleQuoted ? doubleQuoted[1] : (singleQuoted ? singleQuoted[1] : '');
}

function getMetaValues(html, attribute, key) {
  const metaTags = html.match(/<meta\b[^>]*>/gi) || [];
  return metaTags
    .filter(tag => new RegExp(`\\b${attribute}\\s*=\\s*["']${key}["']`, 'i').test(tag))
    .map(tag => decodeEntities(clean(getAttribute(tag, 'content'))))
    .filter(Boolean);
}

function getMetaDescription(html) {
  return getMetaValues(html, 'name', 'description');
}

function countMatches(html, pattern) {
  return (html.match(pattern) || []).length;
}

function checkSocialFields(html, fields, attribute, label) {
  const errors = [];
  for (const [key, expected] of fields) {
    const values = getMetaValues(html, attribute, key);
    if (values.length !== 1) {
      errors.push(`expected exactly one ${label} ${key} tag (found ${values.length})`);
      continue;
    }
    const value = values[0];
    if (expected === 'non-empty' && !value) errors.push(`${label} ${key} content is empty`);
    if (expected === 'url' && !/^https?:\/\/\S+$/i.test(value)) errors.push(`${label} ${key} must be an absolute URL`);
    if (expected !== 'non-empty' && expected !== 'url' && value !== expected) {
      errors.push(`${label} ${key} must be ${expected}`);
    }
  }
  return errors;
}

function getJsonLdBlocks(html) {
  return [...html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)]
    .map(match => match[1].trim());
}

function getTypes(node) {
  return Array.isArray(node?.['@type']) ? node['@type'] : [node?.['@type']];
}

function collectNodes(value, nodes = []) {
  if (!value || typeof value !== 'object') return nodes;
  if (Array.isArray(value)) {
    for (const item of value) collectNodes(item, nodes);
    return nodes;
  }
  nodes.push(value);
  for (const child of Object.values(value)) collectNodes(child, nodes);
  return nodes;
}

function isAbsoluteUrl(value) {
  return typeof value === 'string' && /^https?:\/\/\S+$/i.test(value.trim());
}

function checkNewsArticleJsonLd(html) {
  const errors = [];
  const blocks = getJsonLdBlocks(html);
  const nodes = [];
  for (let index = 0; index < blocks.length; index += 1) {
    try {
      nodes.push(...collectNodes(JSON.parse(blocks[index])));
    } catch (error) {
      errors.push(`JSON-LD block ${index + 1} is invalid JSON (${error.message})`);
    }
  }
  const articles = nodes.filter(node => getTypes(node).includes('NewsArticle'));
  if (articles.length !== 1) {
    errors.push(`expected exactly one schema.org NewsArticle JSON-LD object (found ${articles.length})`);
    return errors;
  }

  const article = articles[0];
  const contexts = Array.isArray(article['@context']) ? article['@context'] : [article['@context']];
  if (!contexts.some(context => context === 'https://schema.org' || context === 'http://schema.org')) {
    errors.push('NewsArticle JSON-LD must declare a schema.org @context');
  }
  for (const field of ['headline', 'description', 'datePublished', 'dateModified']) {
    if (typeof article[field] !== 'string' || !article[field].trim()) {
      errors.push(`NewsArticle JSON-LD requires a non-empty ${field}`);
    }
  }
  const articleUrl = article.url || article.mainEntityOfPage?.['@id'];
  if (!isAbsoluteUrl(articleUrl)) errors.push('NewsArticle JSON-LD requires an absolute url or mainEntityOfPage @id');
  if (!Date.parse(article.datePublished || '')) errors.push('NewsArticle datePublished must be a valid date');
  if (!Date.parse(article.dateModified || '')) errors.push('NewsArticle dateModified must be a valid date');
  const images = Array.isArray(article.image) ? article.image : [article.image];
  if (!images.some(image => isAbsoluteUrl(typeof image === 'string' ? image : image?.url))) {
    errors.push('NewsArticle JSON-LD requires at least one absolute image URL');
  }
  if (!article.author || typeof article.author !== 'object') errors.push('NewsArticle JSON-LD requires an author object');
  if (!article.publisher || typeof article.publisher !== 'object') errors.push('NewsArticle JSON-LD requires a publisher object');
  return errors;
}

function lintFile(filePath) {
  const html = fs.readFileSync(filePath, 'utf8');
  const relative = path.relative(ROOT, filePath);
  const filename = path.basename(filePath);
  const isArticle = !NON_ARTICLE_PAGES.has(filename);
  const isNewsArticle = isArticle && !ARTICLE_GUIDE_PAGES.has(filename);
  const title = getText(html, /<title\b[^>]*>([\s\S]*?)<\/title>/i);
  const descriptions = getMetaDescription(html);
  const description = descriptions[0] || '';
  const h1 = getText(html, /<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
  const errors = [];
  const titleCount = countMatches(html, /<title\b[^>]*>[\s\S]*?<\/title>/gi);
  const h1Count = countMatches(html, /<h1\b[^>]*>[\s\S]*?<\/h1>/gi);
  const canonicalCount = countMatches(html, /<link\b(?=[^>]*\brel=["']canonical["'])[^>]*>/gi);

  if (titleCount !== 1 || !title) errors.push(`expected exactly one non-empty <title> (found ${titleCount})`);
  if (descriptions.length !== 1 || !description) errors.push(`expected exactly one non-empty meta description (found ${descriptions.length})`);
  if (canonicalCount !== 1) errors.push(`expected exactly one canonical link (found ${canonicalCount})`);
  if (h1Count !== 1 || !h1) errors.push(`expected exactly one non-empty <h1> (found ${h1Count})`);
  if (title && title.length > TITLE_MAX) errors.push(`title is ${title.length} characters (max ${TITLE_MAX})`);
  if (description && description.length < DESCRIPTION_MIN) errors.push(`description is ${description.length} characters (min ${DESCRIPTION_MIN})`);
  if (description && description.length > DESCRIPTION_MAX) errors.push(`description is ${description.length} characters (max ${DESCRIPTION_MAX})`);
  if (title && DANGLING_TITLE_PATTERNS.some(pattern => pattern.test(title))) errors.push('title ends with an incomplete phrase');
  if (description && ARTIFACT_PATTERNS.some(pattern => pattern.test(description))) errors.push('description contains a generator artifact');
  if (isArticle) {
    errors.push(...checkSocialFields(html, OG_FIELDS, 'property', 'Open Graph'));
    errors.push(...checkSocialFields(html, TWITTER_FIELDS, 'name', 'Twitter Card'));
  }
  if (isNewsArticle) errors.push(...checkNewsArticleJsonLd(html));

  return { file: relative, isArticle, isNewsArticle, title, description, h1, errors };
}

function lintNews(root = ROOT) {
  const newsDir = path.join(root, 'news');
  const files = fs.readdirSync(newsDir)
    .filter(name => name.endsWith('.html'))
    .sort()
    .map(name => path.join(newsDir, name));
  return files.map(lintFile);
}

function main() {
  const results = lintNews();
  const failures = results.filter(result => result.errors.length);
  if (failures.length) {
    for (const result of failures) {
      console.error(`${result.file}:`);
      for (const error of result.errors) console.error(`  - ${error}`);
    }
    process.exitCode = 1;
    return;
  }
  const socialCount = results.filter(result => result.isArticle).length;
  const newsArticleCount = results.filter(result => result.isNewsArticle).length;
  console.log(`News metadata lint passed for ${results.length} HTML files (${socialCount} article pages with OG/Twitter validation; ${newsArticleCount} NewsArticle JSON-LD pages).`);
}

if (require.main === module) main();

module.exports = { lintFile, lintNews };
