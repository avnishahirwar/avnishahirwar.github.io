#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const TITLE_MAX = 120;
const DESCRIPTION_MIN = 40;
const DESCRIPTION_MAX = 220;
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

function getMetaDescription(html) {
  const metaTags = html.match(/<meta\b[^>]*>/gi) || [];
  const descriptions = metaTags
    .filter(tag => /\bname\s*=\s*["']description["']/i.test(tag))
    .map(tag => {
      const doubleQuoted = tag.match(/\bcontent\s*=\s*"([^"]*)"/i);
      const singleQuoted = tag.match(/\bcontent\s*=\s*'([^']*)'/i);
      return doubleQuoted ? doubleQuoted[1] : (singleQuoted ? singleQuoted[1] : '');
    })
    .filter(Boolean)
    .map(value => decodeEntities(clean(value)));
  return descriptions;
}

function countMatches(html, pattern) {
  return (html.match(pattern) || []).length;
}

function lintFile(filePath) {
  const html = fs.readFileSync(filePath, 'utf8');
  const relative = path.relative(ROOT, filePath);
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

  return { file: relative, title, description, h1, errors };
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
  console.log(`News metadata lint passed for ${results.length} HTML files.`);
}

if (require.main === module) main();

module.exports = { lintFile, lintNews };
