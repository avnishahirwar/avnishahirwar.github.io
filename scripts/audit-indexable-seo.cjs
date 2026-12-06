#!/usr/bin/env node
'use strict';

// Read-only sitewide SEO, sitemap, hreflang, schema and calculator-quality inventory.
// It never edits, deletes, redirects or de-indexes pages.
const fs = require('node:fs');
const path = require('node:path');

const ORIGIN = 'https://friendlycalculator.in';
const SKIP_DIRS = new Set([
  '.git', '.github', 'node_modules', 'tests', 'vendor', '_site', 'dist',
  'coverage', 'admin', 'avnish-ai', 'artifacts', 'extension', 'translation-pilot'
]);
const EXCLUDED_PATHS = new Set([
  '404.html', 'offline.html', 'calculator/admin.html',
  'google09d3278d6d57b1a4.html', 'map.html', 'maps.html',
  'schema/_homepage.html', 'seo-meta-tags.html'
]);
const STOP_WORDS = new Set([
  'a','an','and','are','as','at','based','by','calculate','calculator','calculators',
  'for','from','free','friendly','in','india','is','it','of','on','online','or','the',
  'this','to','tool','tools','use','using','with','your'
]);

function readText(file) {
  try { return fs.readFileSync(file, 'utf8'); } catch { return null; }
}
function decodeEntities(value) {
  return String(value || '')
    .replace(/&amp;/gi, '&').replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<').replace(/&gt;/gi, '>')
    .replace(/&nbsp;|&#160;/gi, ' ');
}
function cleanText(value) {
  return decodeEntities(String(value || '').replace(/<(script|style|svg|noscript)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim());
}
function attribute(tag, name) {
  const pattern = /([^\s=/>]+)\s*=\s*(["'])(.*?)\2/g;
  let match;
  while ((match = pattern.exec(tag))) {
    if (match[1].toLowerCase() === name.toLowerCase()) return decodeEntities(match[3]).trim();
  }
  return '';
}
function tags(html, name) {
  return [...html.matchAll(new RegExp('<' + name + '\\b[^>]*>', 'gi'))].map(match => match[0]);
}
function contentTags(html, name) {
  return [...html.matchAll(new RegExp('<' + name + '\\b[^>]*>([\\s\\S]*?)<\\/' + name + '>', 'gi'))]
    .map(match => cleanText(match[1]));
}
function firstMeaningfulParagraph(html) {
  const main = (String(html || '').match(/<main\b[^>]*>([\s\S]*?)<\/main>/i) || [])[1] || html;
  return contentTags(main, 'p').find(value => value.length >= 40)?.toLowerCase().replace(/\s+/g, ' ').trim() || '';
}
function hasSameVisibleCopy(source, target) {
  const sourceH1 = (source.h1[0] || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const targetH1 = (target.h1[0] || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const sourceIntro = firstMeaningfulParagraph(source.html);
  const targetIntro = firstMeaningfulParagraph(target.html);
  return Boolean(sourceH1 && sourceIntro && sourceH1 === targetH1 && sourceIntro === targetIntro);
}
function getMeta(html, name) {
  return tags(html, 'meta').filter(tag => attribute(tag, 'name').toLowerCase() === name.toLowerCase())
    .map(tag => attribute(tag, 'content'));
}
function getLinks(html, rel) {
  return tags(html, 'link').filter(tag => attribute(tag, 'rel').toLowerCase().split(/\s+/).includes(rel.toLowerCase()));
}
function canonicalInfo(html, ownUrl) {
  const canonicalTags = getLinks(html, 'canonical');
  const href = canonicalTags.length === 1 ? attribute(canonicalTags[0], 'href') : '';
  if (!href) return { count: canonicalTags.length, href: '', url: '', valid: false, self: false };
  try {
    const url = new URL(href, ORIGIN);
    const valid = url.origin === ORIGIN && !url.search && !url.hash;
    return { count: canonicalTags.length, href, url: valid ? url.href : '', valid,
      self: valid && samePageUrl(url.href) === samePageUrl(ownUrl) };
  } catch {
    return { count: canonicalTags.length, href, url: '', valid: false, self: false };
  }
}
function samePageUrl(value) {
  try {
    const url = new URL(value, ORIGIN);
    let pathname = url.pathname.replace(/\/index\.html$/i, '/');
    if (pathname !== '/' && !pathname.endsWith('/')) pathname += '/';
    return url.origin + pathname;
  } catch { return ''; }
}
function fileUrl(relative) {
  const pathname = relative === 'index.html' ? '/' :
    relative.endsWith('/index.html') ? '/' + relative.slice(0, -'index.html'.length) : '/' + relative;
  return new URL(pathname, ORIGIN).href;
}
function walkHtml(root, relative = '', output = []) {
  const absolute = path.join(root, relative);
  if (!fs.existsSync(absolute)) return output;
  for (const entry of fs.readdirSync(absolute, { withFileTypes: true })) {
    const rel = relative ? relative + '/' + entry.name : entry.name;
    if (entry.isDirectory()) {
      if (!entry.name.startsWith('.') && !SKIP_DIRS.has(entry.name)) walkHtml(root, rel, output);
    } else if (entry.isFile() && /\.html?$/i.test(entry.name) && !EXCLUDED_PATHS.has(rel)) {
      output.push(rel);
    }
  }
  return output;
}
function readLocales(root) {
  try {
    const config = JSON.parse(fs.readFileSync(path.join(root, 'config/language-catalogue.json'), 'utf8'));
    return new Set((config.locales || []).map(locale => String(locale.code).toLowerCase()));
  } catch {
    return new Set(['hi','es','fr','pt','ar','id','bn','ta','de','zh','ur','ru','ja','it','uk']);
  }
}
function languageFor(html, relative, locales) {
  const htmlLang = (html.match(/<html\b[^>]*>/i) || [''])[0];
  const declared = attribute(htmlLang, 'lang').toLowerCase();
  if (declared) return declared;
  const first = relative.split('/')[0].toLowerCase();
  return locales.has(first) ? first : 'en';
}
function isNoindex(html) {
  return tags(html, 'meta').some(tag =>
    ['robots', 'googlebot'].includes(attribute(tag, 'name').toLowerCase()) &&
    /\bnoindex\b/i.test(attribute(tag, 'content'))
  );
}
function localFile(root, value, baseUrl = ORIGIN + '/') {
  try {
    const url = new URL(value, baseUrl);
    if (url.origin !== ORIGIN || url.username || url.password) return null;
    let pathname = decodeURIComponent(url.pathname || '/');
    if (!pathname.startsWith('/')) return null;
    let target = path.resolve(root, '.' + pathname);
    const resolvedRoot = path.resolve(root);
    if (target !== resolvedRoot && !target.startsWith(resolvedRoot + path.sep)) return null;
    if (fs.existsSync(target) && fs.statSync(target).isDirectory()) target = path.join(target, 'index.html');
    if (!fs.existsSync(target) && !path.extname(target)) {
      if (fs.existsSync(target + '.html')) target += '.html';
      else if (fs.existsSync(path.join(target, 'index.html'))) target = path.join(target, 'index.html');
    }
    return target;
  } catch { return null; }
}
function localPathFromUrl(value) {
  try { return new URL(value, ORIGIN).pathname; } catch { return ''; }
}
function conceptPath(value, locales) {
  const original = localPathFromUrl(value);
  const hadTrailingSlash = original.endsWith('/');
  const parts = original.replace(/\/index\.html$/i, '/').split('/').filter(Boolean);
  if (parts.length && locales.has(parts[0].toLowerCase())) parts.shift();
  return '/' + parts.join('/') + (hadTrailingSlash && parts.length ? '/' : '');
}
function pageRecord(root, relative, locales) {
  const html = readText(path.join(root, relative)) || '';
  const ownUrl = fileUrl(relative);
  const canonical = canonicalInfo(html, ownUrl);
  const title = contentTags(html, 'title');
  const description = getMeta(html, 'description');
  const h1 = contentTags(html, 'h1');
  const noindex = isNoindex(html);
  const redirectOnly = /<meta\b(?=[^>]*http-equiv=["']refresh["'])[^>]*>/i.test(html) && noindex;
  const lang = languageFor(html, relative, locales);
  const alternates = getLinks(html, 'alternate').map(tag => ({
    lang: attribute(tag, 'hreflang').toLowerCase(),
    href: attribute(tag, 'href')
  })).filter(link => link.lang && link.href);
  const scriptOpenTags = tags(html, 'script').filter(tag => attribute(tag, 'type').toLowerCase() === 'application/ld+json');
  const schemaResults = scriptOpenTags.map(tag => {
    const start = html.indexOf(tag) + tag.length;
    const close = html.indexOf('</script>', start);
    const jsonText = close >= 0 ? html.slice(start, close).trim() : '';
    try {
      const data = JSON.parse(jsonText);
      const nodes = Array.isArray(data) ? data : [data];
      const typed = nodes.some(node => node && (node['@type'] ||
        (Array.isArray(node['@graph']) && node['@graph'].some(item => item && item['@type']))));
      return { validJson: true, hasContext: nodes.some(node => node && node['@context']), hasType: typed };
    } catch {
      return { validJson: false, hasContext: false, hasType: false };
    }
  });
  return {
    path: relative, url: ownUrl, html, lang, title, description, h1,
    noindex, redirectOnly, canonical, selfCanonical: canonical.self,
    alternates, schemaResults
  };
}
function duplicateGroups(records, field) {
  const groups = new Map();
  for (const page of records) {
    const value = (page[field][0] || '').toLowerCase().replace(/\s+/g, ' ').trim();
    if (!value) continue;
    const key = page.lang + '|' + value;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(page.path);
  }
  return [...groups.entries()].filter(([, files]) => files.length > 1)
    .map(([key, files]) => ({ value: key.slice(key.indexOf('|') + 1), locale: key.split('|')[0], pages: files }))
    .sort((a, b) => b.pages.length - a.pages.length);
}
function tokenSet(page) {
  const raw = [page.title[0], page.h1[0], page.description[0]].join(' ')
    .toLowerCase().replace(/<[^>]*>/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ');
  const tokens = new Set(raw.split(/\s+/).filter(word => word.length > 2 && !STOP_WORDS.has(word)));
  // Preserve conversion direction so inverse converters are not treated as duplicates.
  const slug = path.basename(new URL(page.url).pathname, '.html').toLowerCase();
  const direction = slug.match(/^(.+?)-to-(.+?)-(?:converter|conversion|calculator)$/);
  if (direction) {
    tokens.add('route-from:' + direction[1]);
    tokens.add('route-to:' + direction[2]);
    tokens.add('route-direction:' + direction[1] + '>' + direction[2]);
  }
  return tokens;
}
function nearDuplicateCalculatorPairs(records, limit = 250) {
  const pages = records.filter(page =>
    page.lang.split('-')[0] === 'en' && /^\/calculators\/[^/]+\.html$/i.test(new URL(page.url).pathname) &&
    page.title[0] && page.h1[0]
  );
  const entries = pages.map(page => ({ page, tokens: tokenSet(page) })).filter(row => row.tokens.size >= 4);
  const results = [];
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const a = entries[i], b = entries[j];
      let common = 0;
      for (const token of a.tokens) if (b.tokens.has(token)) common++;
      const union = a.tokens.size + b.tokens.size - common;
      const similarity = union ? common / union : 0;
      if (similarity >= 0.82) results.push({
        similarity: Number(similarity.toFixed(3)),
        a: a.page.path, b: b.page.path,
        titleA: a.page.title[0], titleB: b.page.title[0]
      });
    }
  }
  return results.sort((a, b) => b.similarity - a.similarity).slice(0, limit);
}
function audit(root) {
  const locales = readLocales(root);
  const files = walkHtml(root).sort();
  const pages = files.map(file => pageRecord(root, file, locales));
  const noindexPages = pages.filter(page => page.noindex);
  const aliases = pages.filter(page => !page.noindex && !page.selfCanonical && page.canonical.valid);
  const missingCanonical = pages.filter(page => !page.noindex && page.canonical.count === 0);
  const invalidCanonical = pages.filter(page => !page.noindex && page.canonical.count > 0 && !page.canonical.valid);
  const multipleCanonical = pages.filter(page => !page.noindex && page.canonical.count > 1);
  const indexable = pages.filter(page => !page.noindex && !page.redirectOnly && page.selfCanonical);
  const isPlaceholder = value => !String(value || '').trim() ||
    /^(?:undefined|null|n\/?a|todo|tbd|placeholder)$/i.test(String(value).trim());
  const missingMetadata = [];
  for (const page of indexable) {
    if (page.title.length !== 1 || isPlaceholder(page.title[0])) missingMetadata.push({ path: page.path, field: 'title', count: page.title.length, value: page.title[0] || '' });
    if (page.description.length !== 1 || isPlaceholder(page.description[0])) missingMetadata.push({ path: page.path, field: 'description', count: page.description.length, value: page.description[0] || '' });
    if (page.h1.length !== 1 || isPlaceholder(page.h1[0])) missingMetadata.push({ path: page.path, field: 'h1', count: page.h1.length, value: page.h1[0] || '' });
  }
  const duplicateTitles = duplicateGroups(indexable, 'title');
  const duplicateDescriptions = duplicateGroups(indexable, 'description');
  const duplicateH1 = duplicateGroups(indexable, 'h1');

  const allUrlMap = new Map(pages.map(page => [samePageUrl(page.url), page]));
  const hreflang = { links: 0, verifiedReciprocal: 0, manualReview: 0, missingTarget: 0, nonIndexableTarget: 0, nonCanonicalTarget: 0, languageMismatch: 0, nonReciprocal: 0, wrongConceptPath: 0, untranslatedContentMatch: 0 };
  const hreflangExamples = [];
  const xDefault = { links: 0, verified: 0, missingTarget: 0, nonIndexableTarget: 0, nonCanonicalTarget: 0, wrongLanguage: 0, wrongConceptPath: 0, untranslatedContentMatch: 0 };
  const xDefaultExamples = [];
  for (const source of indexable) {
    for (const link of source.alternates) {
      if (link.lang === 'x-default') {
        xDefault.links++;
        let defaultHref;
        try { defaultHref = new URL(link.href, ORIGIN).href; } catch { xDefault.missingTarget++; if (xDefaultExamples.length < 200) xDefaultExamples.push({type:'missing-target',source:source.path,href:link.href}); continue; }
        const defaultTarget = allUrlMap.get(samePageUrl(defaultHref));
        if (!defaultTarget) { xDefault.missingTarget++; if (xDefaultExamples.length < 200) xDefaultExamples.push({type:'missing-target',source:source.path,href:defaultHref}); continue; }
        if (defaultTarget.noindex || !defaultTarget.selfCanonical || defaultTarget.redirectOnly) { xDefault.nonIndexableTarget++; if (xDefaultExamples.length < 200) xDefaultExamples.push({type:'non-indexable-target',source:source.path,target:defaultTarget.path,href:defaultHref}); continue; }
        if (defaultTarget.canonical.url && defaultHref !== defaultTarget.canonical.url) { xDefault.nonCanonicalTarget++; if (xDefaultExamples.length < 200) xDefaultExamples.push({type:'non-canonical-target',source:source.path,target:defaultTarget.path,href:defaultHref,canonical:defaultTarget.canonical.url}); continue; }
        if (!defaultTarget.lang.toLowerCase().startsWith('en')) { xDefault.wrongLanguage++; if (xDefaultExamples.length < 200) xDefaultExamples.push({type:'wrong-language',source:source.path,target:defaultTarget.path,lang:defaultTarget.lang,href:defaultHref}); continue; }
        if (conceptPath(source.url, locales) !== conceptPath(defaultTarget.url, locales)) { xDefault.wrongConceptPath++; if (xDefaultExamples.length < 200) xDefaultExamples.push({type:'wrong-concept-path',source:source.path,target:defaultTarget.path,href:defaultHref}); continue; }
        if (samePageUrl(source.url) !== samePageUrl(defaultTarget.url) && hasSameVisibleCopy(source, defaultTarget)) { xDefault.untranslatedContentMatch++; if (xDefaultExamples.length < 200) xDefaultExamples.push({type:'untranslated-visible-copy',source:source.path,target:defaultTarget.path,href:defaultHref}); continue; }
        xDefault.verified++;
        continue;
      }
      hreflang.links++;
      let href;
      try { href = new URL(link.href, ORIGIN).href; } catch { hreflang.missingTarget++; continue; }
      const target = allUrlMap.get(samePageUrl(href));
      if (!target) {
        hreflang.missingTarget++;
        if (hreflangExamples.length < 200) hreflangExamples.push({ type: 'missing-target', source: source.path, hreflang: link.lang, href });
        continue;
      }
      if (target.noindex || !target.selfCanonical || target.redirectOnly) {
        hreflang.nonIndexableTarget++;
        if (hreflangExamples.length < 200) hreflangExamples.push({ type: 'non-indexable-target', source: source.path, href });
        continue;
      }
      if (target.canonical.url && href !== target.canonical.url) {
        hreflang.nonCanonicalTarget++;
        hreflang.manualReview++;
        if (hreflangExamples.length < 200) hreflangExamples.push({ type: 'non-canonical-target', source: source.path, target: target.path, href, canonical: target.canonical.url });
        continue;
      }
      const targetLang = target.lang.toLowerCase();
      const declaredLang = link.lang.toLowerCase();
      if (targetLang !== declaredLang && !targetLang.startsWith(declaredLang + '-') && !declaredLang.startsWith(targetLang + '-')) {
        hreflang.languageMismatch++;
        if (hreflangExamples.length < 200) hreflangExamples.push({ type: 'language-mismatch', source: source.path, hreflang: declaredLang, targetLang, href });
        continue;
      }
      const sourceLang = source.lang.toLowerCase();
      const sourceBase = sourceLang.split('-')[0];
      const reciprocal = target.alternates.some(item => {
        if (item.lang.toLowerCase() !== sourceLang && item.lang.toLowerCase() !== sourceBase) return false;
        try { return new URL(item.href, ORIGIN).href === (source.canonical.url || source.url); } catch { return false; }
      });
      if (!reciprocal) {
        hreflang.nonReciprocal++;
        if (hreflangExamples.length < 200) hreflangExamples.push({ type: 'non-reciprocal', source: source.path, target: target.path, hreflang: declaredLang });
        continue;
      }
      if (conceptPath(source.url, locales) !== conceptPath(target.url, locales)) {
        hreflang.wrongConceptPath++;
        hreflang.manualReview++;
        if (hreflangExamples.length < 200) hreflangExamples.push({ type: 'manual-review-different-route', source: source.path, target: target.path, hreflang: declaredLang });
        continue;
      }
      if (hasSameVisibleCopy(source, target)) {
        hreflang.untranslatedContentMatch++;
        hreflang.manualReview++;
        if (hreflangExamples.length < 200) hreflangExamples.push({
          type: 'untranslated-visible-copy', source: source.path, target: target.path, hreflang: declaredLang
        });
        continue;
      }
      hreflang.verifiedReciprocal++;
    }
  }

  const sitemapFiles = fs.existsSync(root) ? fs.readdirSync(root).filter(name => /^sitemap.*\.xml$/i.test(name)) : [];
  const sitemapEntries = [];
  const sitemapMissingFiles = [];
  const sitemapDuplicateLocs = [];
  const sitemapOverlapsAcrossFiles = [];
  const seenSitemapLocs = new Map();
  for (const name of sitemapFiles) {
    const xml = readText(path.join(root, name)) || '';
    if (!/<urlset\b/i.test(xml)) continue;
    for (const match of xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)) {
      const loc = decodeEntities(match[1].trim());
      sitemapEntries.push({ loc, sitemap: name });
      const key = samePageUrl(loc);
      const seen = seenSitemapLocs.get(key);
      if (seen && seen.files.has(name)) {
        sitemapDuplicateLocs.push({ url: loc, sitemap: name });
      } else if (seen) {
        sitemapOverlapsAcrossFiles.push({ url: loc, firstSitemap: seen.firstSitemap, duplicateSitemap: name });
        seen.files.add(name);
      } else {
        seenSitemapLocs.set(key, { firstSitemap: name, files: new Set([name]) });
      }
      const local = localFile(root, loc);
      if (!local || !fs.existsSync(local)) sitemapMissingFiles.push({ url: loc, sitemap: name });
    }
  }
  const sitemapSet = new Set(sitemapEntries.map(entry => entry.loc));
  const indexableMissingFromSitemap = indexable.filter(page => {
    const pathname = new URL(page.url).pathname;
    return !sitemapSet.has(page.canonical.url || page.url) &&
      !EXCLUDED_PATHS.has(page.path) &&
      !/(?:^|\/)(?:admin|avnish-ai|tests|artifacts|extension)\//.test(pathname);
  }).map(page => page.path);
  const sitemapIndexableMismatch = [];
  for (const entry of sitemapEntries) {
    const page = allUrlMap.get(samePageUrl(entry.loc));
    if (page && (page.noindex || !page.selfCanonical || (page.canonical.url && entry.loc !== page.canonical.url))) sitemapIndexableMismatch.push({
      url: entry.loc, sitemap: entry.sitemap, reason: page.noindex ? 'noindex' : !page.selfCanonical ? 'canonical-alias' : 'non-canonical-url'
    });
  }

  const brokenLinks = [];
  let brokenInternalLinkCount = 0;
  const relatedLinksMissing = [];
  let internalLinksChecked = 0;
  const calculatorPages = indexable.filter(page => /^\/calculators\/[^/]+\.html$/i.test(new URL(page.url).pathname));
  const calculatorQuality = { pages: calculatorPages.length, withFormulaCue: 0, withAssumptionsCue: 0, withWorkedExampleCue: 0, withoutRelatedCalculatorLink: 0 };
  for (const page of indexable) {
    const staticHtml = page.html.replace(/<script\b[\s\S]*?<\/script>/gi, ' ').replace(/<style\b[\s\S]*?<\/style>/gi, ' ');
    for (const tag of [...tags(staticHtml, 'a'), ...tags(staticHtml, 'img'), ...tags(staticHtml, 'script'), ...tags(staticHtml, 'link')]) {
      const ref = attribute(tag, tag.startsWith('<a') ? 'href' :
        tag.startsWith('<img') || tag.startsWith('<script') ? 'src' : 'href');
      if (!ref || /^(?:#|mailto:|tel:|javascript:|data:|blob:|\/\/)/i.test(ref)) continue;
      let parsed;
      try { parsed = new URL(ref, page.url); } catch { continue; }
      if (parsed.origin !== ORIGIN) continue;
      internalLinksChecked++;
      const target = localFile(root, parsed.href);
      if (!target || !fs.existsSync(target)) {
        brokenInternalLinkCount++;
        brokenLinks.push({ source: page.path, href: ref });
      }
    }
  }
  for (const page of calculatorPages) {
    const visibleText = cleanText(page.html);
    const pagePath = new URL(page.url).pathname;
    const formula = /(?:formula|how\s+(?:the\s+)?(?:result|calculation)\s+is\s+calculated|calculation\s+method)/i.test(visibleText) ||
      /(?:=|×|÷|√|∑|Σ|π)/.test(visibleText);
    const assumptions = /assumption|assumes|assuming|based on|does not include|not included|excludes|limitations/i.test(visibleText);
    const worked = /worked example|worked calculation|example:/i.test(visibleText);
    if (formula) calculatorQuality.withFormulaCue++;
    if (assumptions) calculatorQuality.withAssumptionsCue++;
    if (worked) calculatorQuality.withWorkedExampleCue++;
    const hasRelated = tags(page.html, 'a').some(tag => {
      const href = attribute(tag, 'href');
      if (!href) return false;
      try {
        const pathName = new URL(href, page.url).pathname;
        return /^\/calculators\/[^/]+\.html$/i.test(pathName) && pathName !== pagePath;
      } catch { return false; }
    });
    if (!hasRelated) {
      calculatorQuality.withoutRelatedCalculatorLink++;
      if (relatedLinksMissing.length < 300) relatedLinksMissing.push(page.path);
    }
  }

  let searchIndexCount = 0;
  let searchIndexDuplicateRoutes = 0;
  let calculatorMissingFromSearchIndex = [];
  let searchIndexMissingFiles = [];
  let searchIndexNonPublishedEntries = [];
  let publishedCalculatorPagesMissingFromSearchIndex = [];
  try {
    const searchIndex = JSON.parse(readText(path.join(root, 'assets/calculator-search-index.json')) || '[]');
    const routeSet = new Set();
    const pageByPath = new Map(pages.map(page => [page.path.replace(/\\/g, '/'), page]));
    for (const item of searchIndex) {
      if (!item || !item.url) continue;
      searchIndexCount++;
      if (routeSet.has(item.url)) searchIndexDuplicateRoutes++;
      routeSet.add(item.url);
      const target = localFile(root, item.url);
      if (!target || !fs.existsSync(target)) searchIndexMissingFiles.push(item.url);
      const page = pageByPath.get(String(item.url).replace(/^\/+/, ''));
      if (!page) searchIndexNonPublishedEntries.push({url:item.url,reason:'missing-file'});
      else {
        const thin = /data-quality-pass=[\"']thin[\"']/i.test(page.html);
        if (!page.selfCanonical) searchIndexNonPublishedEntries.push({url:item.url,reason:'canonical-alias'});
        else if (page.noindex && !thin) searchIndexNonPublishedEntries.push({url:item.url,reason:'noindex-non-thin'});
      }
    }
    calculatorMissingFromSearchIndex = calculatorPages.filter(page => {
      const pathname = new URL(page.url).pathname;
      return pathname.startsWith('/calculators/') && !routeSet.has(pathname);
    }).map(page => page.path);
    publishedCalculatorPagesMissingFromSearchIndex = pages.filter(page => /^calculators\/[^/]+\.html$/i.test(page.path)).filter(page => {
      const thin = /data-quality-pass=[\"']thin[\"']/i.test(page.html);
      return page.selfCanonical && (!page.noindex || thin) && !routeSet.has('/' + page.path.replace(/\\/g, '/'));
    }).map(page => page.path);
  } catch (error) {
    searchIndexMissingFiles.push('Unable to parse calculator search index: ' + error.message);
  }

  const schemaStats = { scripts: 0, invalidJson: 0, missingContext: 0, missingType: 0, pagesWithoutJsonLd: 0 };
  for (const page of indexable) {
    if (!page.schemaResults.length) schemaStats.pagesWithoutJsonLd++;
    for (const result of page.schemaResults) {
      schemaStats.scripts++;
      if (!result.validJson) schemaStats.invalidJson++;
      else {
        if (!result.hasContext) schemaStats.missingContext++;
        if (!result.hasType) schemaStats.missingType++;
      }
    }
  }

  const duplicateCalculatorTitles = duplicateGroups(calculatorPages, 'title');
  const duplicateCalculatorH1 = duplicateGroups(calculatorPages, 'h1');
  const nearDuplicates = nearDuplicateCalculatorPairs(calculatorPages);
  return {
    generatedAt: new Date().toISOString(),
    scope: 'Read-only scan of public HTML, canonical/indexability signals, sitewide title/description/H1, JSON-LD, reciprocal hreflang, local links, sitemap coverage, calculator search-index coverage and calculator content cues.',
    safety: 'No source file, calculator, URL, redirect, robots directive, hreflang tag or sitemap was modified.',
    totals: {
      htmlFilesScanned: pages.length,
      noindexPagesExcluded: noindexPages.length,
      canonicalAliasesExcluded: aliases.length,
      pagesWithoutCanonical: missingCanonical.length,
      pagesWithInvalidCanonical: invalidCanonical.length,
      pagesWithMultipleCanonicals: multipleCanonical.length,
      selfCanonicalIndexablePages: indexable.length,
      indexablePagesWithMetadataIssues: new Set(missingMetadata.map(item => item.path)).size,
      metadataFieldIssues: missingMetadata.length,
      duplicateTitleGroups: duplicateTitles.length,
      duplicateDescriptionGroups: duplicateDescriptions.length,
      duplicateH1Groups: duplicateH1.length,
      sitemapFilesScanned: sitemapFiles.length,
      sitemapUrlEntries: sitemapEntries.length,
      uniqueSitemapUrls: sitemapSet.size,
      duplicateSitemapLocsWithinFile: sitemapDuplicateLocs.length,
      sitemapOverlapsAcrossFiles: sitemapOverlapsAcrossFiles.length,
      sitemapMissingFiles: sitemapMissingFiles.length,
      indexablePagesMissingFromSitemap: indexableMissingFromSitemap.length,
      sitemapNonIndexableTargets: sitemapIndexableMismatch.filter(item => item.reason === 'noindex' || item.reason === 'canonical-alias').length,
      sitemapNonCanonicalTargets: sitemapIndexableMismatch.filter(item => item.reason === 'non-canonical-url').length,
      hreflangLinksExamined: hreflang.links,
      hreflangVerifiedReciprocalLinks: hreflang.verifiedReciprocal,
      hreflangManualReviewLinks: hreflang.manualReview,
      hreflangMissingTargets: hreflang.missingTarget,
      hreflangNonIndexableTargets: hreflang.nonIndexableTarget,
      hreflangNonCanonicalTargets: hreflang.nonCanonicalTarget,
      hreflangLanguageMismatches: hreflang.languageMismatch,
      hreflangNonReciprocal: hreflang.nonReciprocal,
      hreflangWrongConceptPath: hreflang.wrongConceptPath,
      hreflangUntranslatedContentMatches: hreflang.untranslatedContentMatch,
      xDefaultLinksExamined: xDefault.links,
      xDefaultVerifiedLinks: xDefault.verified,
      xDefaultMissingTargets: xDefault.missingTarget,
      xDefaultNonIndexableTargets: xDefault.nonIndexableTarget,
      xDefaultNonCanonicalTargets: xDefault.nonCanonicalTarget,
      xDefaultWrongLanguageTargets: xDefault.wrongLanguage,
      xDefaultWrongConceptPathTargets: xDefault.wrongConceptPath,
      xDefaultUntranslatedContentMatches: xDefault.untranslatedContentMatch,
      schemaScripts: schemaStats.scripts,
      invalidJsonLd: schemaStats.invalidJson,
      jsonLdMissingContext: schemaStats.missingContext,
      jsonLdMissingType: schemaStats.missingType,
      pagesWithoutJsonLd: schemaStats.pagesWithoutJsonLd,
      internalLinksChecked,
      brokenInternalLinks: brokenInternalLinkCount,
      calculatorPages: calculatorQuality.pages,
      calculatorPagesWithFormulaCue: calculatorQuality.withFormulaCue,
      calculatorPagesWithAssumptionsCue: calculatorQuality.withAssumptionsCue,
      calculatorPagesWithWorkedExampleCue: calculatorQuality.withWorkedExampleCue,
      calculatorPagesWithoutRelatedCalculatorLink: calculatorQuality.withoutRelatedCalculatorLink,
      searchIndexEntries: searchIndexCount,
      searchIndexEntriesNotInPublishedCatalogue: searchIndexNonPublishedEntries.length,
      publishedCalculatorPagesMissingFromSearchIndex: publishedCalculatorPagesMissingFromSearchIndex.length,
      searchIndexDuplicateRoutes,
      searchIndexMissingFiles: searchIndexMissingFiles.length,
      calculatorPagesMissingFromSearchIndex: calculatorMissingFromSearchIndex.length,
      duplicateCalculatorTitleGroups: duplicateCalculatorTitles.length,
      duplicateCalculatorH1Groups: duplicateCalculatorH1.length,
      nearDuplicateCalculatorPairs: nearDuplicates.length
    },
    samples: {
      metadataIssues: missingMetadata.slice(0, 300),
      pagesWithoutCanonical: missingCanonical.slice(0, 300).map(page => page.path),
      duplicateTitles: duplicateTitles.slice(0, 100),
      duplicateDescriptions: duplicateDescriptions.slice(0, 100),
      duplicateH1,
      sitemapDuplicateLocs: sitemapDuplicateLocs.slice(0, 100),
      sitemapOverlapsAcrossFiles: sitemapOverlapsAcrossFiles.slice(0, 200),
      sitemapMissingFiles: sitemapMissingFiles.slice(0, 200),
      indexablePagesMissingFromSitemap: indexableMissingFromSitemap.slice(0, 300),
      sitemapNonIndexableTargets: sitemapIndexableMismatch.slice(0, 200),
      hreflangIssues: hreflangExamples,
      xDefaultIssues: xDefaultExamples,
      brokenInternalLinks: brokenLinks,
      calculatorsWithoutRelatedCalculatorLinks: relatedLinksMissing,
      searchIndexMissingFiles: searchIndexMissingFiles.slice(0, 200),
      searchIndexNonPublishedEntries: searchIndexNonPublishedEntries.slice(0, 300),
      publishedCalculatorPagesMissingFromSearchIndex: publishedCalculatorPagesMissingFromSearchIndex.slice(0, 300),
      calculatorPagesMissingFromSearchIndex: calculatorMissingFromSearchIndex.slice(0, 300),
      duplicateCalculatorTitles,
      duplicateCalculatorH1,
      nearDuplicateCalculatorPairs: nearDuplicates
    }
  };
}
function markdown(report) {
  const lines = [
    '# Friendly Calculator — indexable SEO quality audit',
    '',
    'Generated: ' + report.generatedAt,
    '',
    report.safety,
    '',
    '## Coverage',
    '',
    '| Measure | Count |',
    '|---|---:|',
    ...Object.entries(report.totals).map(([key, value]) => '| ' + key + ' | ' + value + ' |'),
    '',
    '## Important interpretation',
    '',
    '- Hreflang verification is a technical check only: it confirms indexability, canonical targets, language-code compatibility, reciprocal references and matching locale-neutral paths. It does not certify that the visible page copy is actually translated. Different route slugs are placed in manual review; no tags are added automatically.',
    '- Formula, assumptions, worked-example and related-calculator metrics are content-presence signals. They do not prove mathematical correctness or editorial quality; calculator regression tests and manual source review are still required.',
    '- Near-duplicate calculator pairs are conservative candidates based on Jaccard similarity of normalized title, H1, description and route-direction tokens. Inverse converters are kept distinct. Candidates require human review; no calculator is removed, merged, redirected or de-indexed.',
    '',
    '## Sample findings',
    '',
    '### Missing or multiple title, description or H1',
    '',
    ...report.samples.metadataIssues.slice(0, 80).map(x => '- ' + x.path + ' — ' + x.field + ' (count ' + x.count + ')'),
    '',
    '### Broken local links',
    '',
    ...report.samples.brokenInternalLinks.slice(0, 80).map(x => '- ' + x.source + ' → ' + x.href),
    '',
    '### Hreflang requires manual review',
    '',
    ...report.samples.hreflangIssues.slice(0, 80).map(x => '- ' + JSON.stringify(x)),
    '',
    '### Near-duplicate calculator candidates',
    '',
    ...report.samples.nearDuplicateCalculatorPairs.slice(0, 80).map(x => '- ' + x.similarity + ' — ' + x.a + ' ↔ ' + x.b),
    ''
  ];
  return lines.join('\n');
}
if (require.main === module) {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  const report = audit(root);
  const artifactDir = path.join(root, 'artifacts');
  fs.mkdirSync(artifactDir, { recursive: true });
  fs.writeFileSync(path.join(artifactDir, 'indexable-seo-audit.json'), JSON.stringify(report, null, 2) + '\n');
  fs.writeFileSync(path.join(artifactDir, 'indexable-seo-audit.md'), markdown(report));
  process.stdout.write(JSON.stringify(report.totals, null, 2) + '\n');
  process.stdout.write('Reports: artifacts/indexable-seo-audit.json and artifacts/indexable-seo-audit.md\n');
}
module.exports = { audit, markdown, canonicalInfo, duplicateGroups, nearDuplicateCalculatorPairs, conceptPath };
