#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');

function countUrls(xml) {
  return (xml.match(/<url\b/g) || []).length;
}

function updateLanguageEditionCounts(root, localeCodes, write = false) {
  const pagePath = path.join(root, 'calculator', 'languages.html');
  let page = fs.readFileSync(pagePath, 'utf8');
  const original = page;
  const updated = [];

  for (const code of localeCodes) {
    // /uk/ is an English-GB market hub, not a Ukrainian translation.
    if (code === 'en' || code === 'uk') continue;
    const marker = `href="/${code}/index.html"`;
    const markerAt = page.indexOf(marker);
    if (markerAt < 0) continue;

    const cardStart = page.lastIndexOf('<article', markerAt);
    const cardEndAt = page.indexOf('</article>', markerAt);
    if (cardStart < 0 || cardEndAt < 0) throw new Error(`Cannot find complete language card for ${code}.`);
    const cardEnd = cardEndAt + '</article>'.length;
    let card = page.slice(cardStart, cardEnd);
    const sitemapPath = path.join(root, `sitemap-${code}.xml`);
    const count = fs.existsSync(sitemapPath) ? countUrls(fs.readFileSync(sitemapPath, 'utf8')) : 0;
    const plural = count === 1 ? 'URL' : 'URLs';
    const paragraph = card.match(/<p>[\s\S]*?<\/p>/i);
    if (!paragraph) throw new Error(`Cannot find coverage paragraph for ${code}.`);
    const status = paragraph[0].match(/<span\b[^>]*>[\s\S]*?<\/span>/i)?.[0] || '';
    const link = paragraph[0].match(/<a\b[^>]*>[\s\S]*?<\/a>/i)?.[0] || '';
    const wording = `${status} The locale sitemap currently lists ${count} indexable ${plural}. This count reflects sitemap coverage only; it does not confirm that page content is fully translated or reviewed. ${link}`;
    const nextCard = card.replace(paragraph[0], `<p>${wording.trim()}</p>`);
    if (nextCard !== card) {
      page = page.slice(0, cardStart) + nextCard + page.slice(cardEnd);
      updated.push(code);
    }
  }

  if (write && page !== original) fs.writeFileSync(pagePath, page);
  return { updatedLocales: updated, changed: page !== original, writeMode: write };
}

function loadLocales(root) {
  const catalogue = JSON.parse(fs.readFileSync(path.join(root, 'config', 'language-catalogue.json'), 'utf8'));
  return catalogue.locales.map(locale => locale.code);
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const rootArg = args.find(value => value.startsWith('--root='));
  const root = path.resolve(rootArg ? rootArg.slice('--root='.length) : process.cwd());
  const write = args.includes('--write');
  const check = args.includes('--check');
  const result = updateLanguageEditionCounts(root, loadLocales(root), write);
  console.log(JSON.stringify(result, null, 2));
  if (check && result.changed) {
    console.error('Language-edition coverage counts do not match the current locale sitemaps. Run with --write to update them.');
    process.exitCode = 1;
  }
}

module.exports = { countUrls, updateLanguageEditionCounts };
