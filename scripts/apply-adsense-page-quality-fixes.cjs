#!/usr/bin/env node
'use strict';
/**
 * Apply only high-confidence fixes from the generated English calculator audit.
 * - hard-thin review candidates: remain live but become noindex,follow
 * - active non-self-canonical aliases: remain live but become noindex,follow
 * - duplicate descriptions: become title/topic-specific
 *
 * This intentionally does not rewrite body copy or mass-delete pages.
 */
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const AUDIT = path.join(ROOT, 'docs/artifacts/adsense-page-quality-audit.json');
const CALC = path.join(ROOT, 'calculators');
const REVIEW_MARK = 'data-fc-quality-review="hard-thin"';
const ALIAS_MARK = 'data-fc-seo-consolidation="canonical-alias"';
const NOINDEX_RE = /<meta\b[^>]*\bname\s*=\s*["']robots["'][^>]*>/i;
const DESC_RE = /<meta\b[^>]*\bname\s*=\s*["']description["'][^>]*>/i;

const read = file => fs.readFileSync(file, 'utf8');
const write = (file, html) => fs.writeFileSync(file, html);
const escAttr = value => String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const stripTags = value => value.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const entityDecode = value => value.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const hasNoindex = html => /<meta\b[^>]*\bname\s*=\s*["'](?:robots|googlebot)["'][^>]*\bcontent\s*=\s*["'][^"']*\bnoindex\b/i.test(html) ||
  /<meta\b[^>]*\bcontent\s*=\s*["'][^"']*\bnoindex\b[^"']*["'][^>]*\bname\s*=\s*["'](?:robots|googlebot)["']/i.test(html);
const canonical = html => {
  const tag = (html.match(/<link\b[^>]*\brel\s*=\s*["']canonical["'][^>]*>/i) || [])[0] || '';
  return (tag.match(/\bhref\s*=\s*["']([^"']+)["']/i) || [])[1] || '';
};
const selfCanonical = (file, value) => {
  const expected = 'https://friendlycalculator.in/calculators/' + file;
  return value === expected;
};
const titleOf = html => entityDecode(stripTags((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [,'Friendly Calculator'])[1]));
const descriptionValue = html => {
  const tag = (html.match(DESC_RE) || [])[0] || '';
  return entityDecode((tag.match(/\bcontent\s*=\s*["']([^"']*)["']/i) || [,''])[1]);
};
function topicFromTitle(title, file) {
  let topic = title.replace(/\s*\|\s*Friendly Calculator\s*$/i, '').trim();
  if (!topic || /^friendly calculator$/i.test(topic)) topic = file.replace(/\.html$/i, '').replace(/-/g, ' ');
  return topic;
}
function uniqueDescription(title, file) {
  const topic = topicFromTitle(title, file);
  const full = `Calculate ${topic} online with Friendly Calculator. Enter your values to get a clear result, formula, and practical guidance directly in your browser.`;
  return full.length <= 170 ? full : full.slice(0, 167).replace(/\s+\S*$/, '') + '...';
}
function setRobots(html, marker) {
  const tag = `<meta name="robots" content="noindex,follow" ${marker}>`;
  if (NOINDEX_RE.test(html)) return html.replace(NOINDEX_RE, tag);
  return html.replace(/<\/head>/i, tag + '\n</head>');
}
function replaceDescription(html, value) {
  const tagMatch = html.match(DESC_RE);
  if (!tagMatch) return html.replace(/<\/head>/i, `<meta name="description" content="${escAttr(value)}">\n</head>`);
  const oldTag = tagMatch[0];
  const newTag = oldTag.replace(/(\bcontent\s*=\s*["'])[^"']*(["'])/i, `$1${escAttr(value)}$2`);
  return html.replace(oldTag, newTag);
}

const audit = JSON.parse(read(AUDIT));
const reviewFiles = new Set((audit.noindexReviewCandidates || []).map(x => x.file));
const all = [...(audit.noindexReviewCandidates || []), ...(audit.manualReviewQueue || [])];
const aliasFiles = new Set();
for (const row of all) {
  const file = row.file;
  const full = path.join(CALC, file);
  if (!fs.existsSync(full)) continue;
  const html = read(full);
  if (row.signals && !row.signals.noindex && !row.signals.redirectOnly && !row.signals.selfCanonical) aliasFiles.add(file);
}
const duplicateFiles = new Set(all.filter(x => x.signals && x.signals.duplicateDescription).map(x => x.file));
const stats = {reviewNoindex: 0, aliasNoindex: 0, descriptions: 0};

for (const file of reviewFiles) {
  const full = path.join(CALC, file);
  if (!fs.existsSync(full)) continue;
  const html = read(full);
  if (!html.includes(REVIEW_MARK) || !hasNoindex(html)) { write(full, setRobots(html, REVIEW_MARK)); stats.reviewNoindex++; }
}
for (const file of aliasFiles) {
  const full = path.join(CALC, file);
  const html = read(full);
  if (!html.includes(ALIAS_MARK) || !hasNoindex(html)) { write(full, setRobots(html, ALIAS_MARK)); stats.aliasNoindex++; }
}
for (const file of duplicateFiles) {
  const full = path.join(CALC, file);
  if (!fs.existsSync(full)) continue;
  const html = read(full);
  const next = uniqueDescription(titleOf(html), file);
  if (descriptionValue(html) !== next) { write(full, replaceDescription(html, next)); stats.descriptions++; }
}

console.log(JSON.stringify({reviewCandidates: reviewFiles.size, activeCanonicalAliases: aliasFiles.size, duplicateDescriptionPages: duplicateFiles.size, ...stats}, null, 2));
