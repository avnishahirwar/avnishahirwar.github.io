#!/usr/bin/env node
'use strict';

// Conservative one-time repair for three calculator shells copied into locale
// folders without translated H1/intro copy. Only variants whose H1 AND intro
// exactly match the English source are canonicalized to English.
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const WRITE = process.argv.includes('--write');
const ORIGIN = 'https://friendlycalculator.in';
const SLUGS = ['ahi-calculator-apnea-hypopnea-index','bai-calculator-body-adiposity-index','ffmi-calculator-fat-free-mass-index'];
const SKIP_DIRS = new Set(['.git','.github','node_modules','tests','admin','avnish-ai','artifacts','vendor','_site']);

function walkHtml(dir, relative = '', out = []) {
  const absolute = path.join(dir, relative);
  if (!fs.existsSync(absolute)) return out;
  for (const entry of fs.readdirSync(absolute, { withFileTypes: true })) {
    const rel = relative ? relative + '/' + entry.name : entry.name;
    if (entry.isDirectory()) {
      if (!entry.name.startsWith('.') && !SKIP_DIRS.has(entry.name)) walkHtml(dir, rel, out);
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.html')) out.push(rel);
  }
  return out;
}
function clean(value) {
  return String(value || '').replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/gi,'&').replace(/&nbsp;|&#160;/gi,' ')
    .replace(/&#39;|&apos;/gi,"'").replace(/&quot;/gi,'"')
    .replace(/\s+/g,' ').trim();
}
function firstH1(html) {
  return (html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i) || [,''])[1];
}
function firstIntroAfterH1(html) {
  const match = html.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/i);
  if (!match) return '';
  return (html.slice(match.index + match[0].length).match(/<p\b[^>]*>([\s\S]*?)<\/p>/i) || [,''])[1];
}
function attrs(tag) {
  const result = {};
  const re = /([^\s=/>]+)\s*=\s*(["'])(.*?)\2/g;
  let match;
  while ((match = re.exec(tag))) result[match[1].toLowerCase()] = match[3];
  return result;
}
function canonicalUrl(html) {
  const tag = (html.match(/<link\b[^>]*>/gi) || []).find(value =>
    (attrs(value).rel || '').toLowerCase().split(/\s+/).includes('canonical'));
  if (!tag) return '';
  try {
    const url = new URL(attrs(tag).href || '', ORIGIN);
    return url.origin === ORIGIN && !url.search && !url.hash ? url.href : '';
  } catch { return ''; }
}
function setCanonical(html, href) {
  return html.replace(/<link\b[^>]*>/gi, tag => {
    if ((attrs(tag).rel || '').toLowerCase().split(/\s+/).includes('canonical')) {
      return tag.replace(/\bhref\s*=\s*(["'])(.*?)\1/i, 'href="' + href + '"');
    }
    return tag;
  });
}
function removeAlternateTags(html, targetUrls = null) {
  return html.replace(/<link\b[^>]*>/gi, tag => {
    const a = attrs(tag);
    if (!(a.rel || '').toLowerCase().split(/\s+/).includes('alternate') || !a.hreflang || !a.href) return tag;
    let href;
    try { href = new URL(a.href, ORIGIN).href; } catch { return tag; }
    return !targetUrls || targetUrls.has(href) ? '' : tag;
  });
}
function samePageUrl(value) {
  try {
    const url = new URL(value, ORIGIN);
    let p = url.pathname.replace(/\/index\.html$/i,'/');
    if (p !== '/' && !p.endsWith('/')) p += '/';
    return url.origin + p;
  } catch { return ''; }
}
function localFile(value, root = ROOT) {
  try {
    const url = new URL(value, ORIGIN);
    if (url.origin !== ORIGIN) return null;
    const p = decodeURIComponent(url.pathname);
    let file = path.resolve(root, '.' + (p === '/' ? '/index.html' : p));
    if (!file.startsWith(root + path.sep) && file !== path.join(root,'index.html')) return null;
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file,'index.html');
    if (!fs.existsSync(file) && p.endsWith('/')) file = path.join(file,'index.html');
    return file;
  } catch { return null; }
}
function noindex(html) {
  return [...html.matchAll(/<meta\b[^>]*>/gi)].some(match => {
    const a = attrs(match[0]);
    return ['robots','googlebot'].includes((a.name || '').toLowerCase()) && /\bnoindex\b/i.test(a.content || '');
  });
}

function documentLanguage(html, relative, locales) {
  const declared = (html.match(/<html\b[^>]*\blang=["']([^"']+)/i) || [,''])[1]
    .trim().toLowerCase().split('-')[0];
  if (declared) return declared;
  const first = relative.split('/')[0].toLowerCase();
  return locales.includes(first) ? first : 'en';
}
function conceptPath(value) {
  try {
    const url = new URL(value, ORIGIN);
    let pathname = url.pathname;
    pathname = pathname.replace(/^\/(?:zh|hi|es|ar|fr|bn|pt|id|ur|ru|de|ja|pcm|arz|mr|vi|te|sw|ha|tr|pa|fil|ta|yue|wuu|fa|ko|am|th|jv|it|gu|kn|yo|bho|nl|pl|ml|or|ne|si|uz|ps|so|he|my|ro|sd)\//i, '/');
    if (pathname === '/index.html') return '/';
    if (pathname.endsWith('/index.html')) pathname = pathname.slice(0, -'index.html'.length);
    return pathname.replace(/\/+$/,'') || '/';
  } catch { return ''; }
}
function alternateLinks(html) {
  return [...html.matchAll(/<link\b[^>]*>/gi)].map(match => {
    const a = attrs(match[0]);
    if (!(a.rel || '').toLowerCase().split(/\s+/).includes('alternate') || !a.hreflang || !a.href) return null;
    try { return { tag: match[0], lang: a.hreflang.toLowerCase(), href: new URL(a.href, ORIGIN).href }; }
    catch { return null; }
  }).filter(Boolean);
}
function sameVisibleCopy(a, b) {
  return Boolean(a.h1 && a.intro && a.h1 === b.h1 && a.intro === b.intro);
}
function filterReciprocalAlternates(root, htmlFiles, changedFiles, locales, stats) {
  const infos = new Map();
  const byCanonical = new Map();
  for (const relative of htmlFiles) {
    const html = changedFiles.get(relative) || fs.readFileSync(path.join(root, relative), 'utf8');
    const canonical = canonicalUrl(html);
    const targetFile = canonical ? localFile(canonical, root) : null;
    const selfCanonical = Boolean(targetFile && path.resolve(targetFile) === path.resolve(root, relative));
    const info = {
      relative,
      html,
      canonical,
      lang: documentLanguage(html, relative, locales),
      concept: canonical ? conceptPath(canonical) : '',
      noindex: noindex(html),
      selfCanonical,
      eligible: Boolean(canonical && selfCanonical && !noindex(html)),
      h1: clean(firstH1(html)).toLowerCase(),
      intro: clean(firstIntroAfterH1(html)).toLowerCase(),
      alternates: alternateLinks(html)
    };
    infos.set(relative, info);
    if (canonical && (!byCanonical.has(canonical) || (info.eligible && !byCanonical.get(canonical).eligible))) byCanonical.set(canonical, info);
  }

  for (const info of infos.values()) {
    const original = info.html;
    const allowed = new Set();
    const seenLanguages = new Set();
    if (info.eligible) {
      for (const alt of info.alternates) {
        const target = byCanonical.get(alt.href);
        if (!target || !target.eligible || target.canonical !== alt.href) {
          stats.hreflangRemovedNonindexableOrNoncanonical++;
          continue;
        }
        if (!info.concept || info.concept !== target.concept) {
          stats.hreflangRemovedWrongConcept++;
          continue;
        }
        if (alt.lang === 'x-default') {
          if (target.lang !== 'en' || (target.canonical !== info.canonical && sameVisibleCopy(info, target))) {
            stats.hreflangRemovedUntranslated++;
            continue;
          }
        } else {
          if (alt.lang !== target.lang) {
            stats.hreflangRemovedLanguageMismatch++;
            continue;
          }
          if (target.canonical !== info.canonical && sameVisibleCopy(info, target)) {
            stats.hreflangRemovedUntranslated++;
            continue;
          }
          if (target.canonical !== info.canonical &&
              !target.alternates.some(back => back.lang === info.lang && back.href === info.canonical)) {
            stats.hreflangRemovedNonreciprocal++;
            continue;
          }
        }
        if (seenLanguages.has(alt.lang)) {
          stats.hreflangRemovedDuplicate++;
          continue;
        }
        seenLanguages.add(alt.lang);
        allowed.add(alt.lang + '|' + alt.href);
      }
    } else {
      stats.hreflangRemovedFromNonindexableSource += info.alternates.length;
    }

    let changed = false;
    const updated = original.replace(/<link\b[^>]*>/gi, tag => {
      const a = attrs(tag);
      if (!(a.rel || '').toLowerCase().split(/\s+/).includes('alternate') || !a.hreflang || !a.href) return tag;
      let href;
      try { href = new URL(a.href, ORIGIN).href; } catch { changed = true; return ''; }
      const key = a.hreflang.toLowerCase() + '|' + href;
      if (allowed.has(key)) {
        allowed.delete(key);
        return tag;
      }
      changed = true;
      return '';
    });
    if (changed && updated !== original) {
      changedFiles.set(info.relative, updated);
      stats.hreflangPagesChanged++;
    }
  }
}
function repair(root = ROOT, write = WRITE) {
  const locales = JSON.parse(fs.readFileSync(path.join(root,'config/language-catalogue.json'),'utf8'))
    .locales.map(item => String(item.code).toLowerCase()).filter(code => code !== 'en');
  const changedFiles = new Map();
  const badTargets = new Set();
  const htmlFiles = walkHtml(root);
  const stats = {localesChecked:locales.length,variantsChecked:0,variantsCanonicalized:0,variantsSkippedDifferentCopy:0,reciprocalReferencesRemoved:0,localizedBusinessLinksFixed:0,sitemapEntriesRemoved:0,sitemapFilesChanged:0,hreflangPagesChanged:0,hreflangRemovedFromNonindexableSource:0,hreflangRemovedNonindexableOrNoncanonical:0,hreflangRemovedWrongConcept:0,hreflangRemovedLanguageMismatch:0,hreflangRemovedUntranslated:0,hreflangRemovedNonreciprocal:0,hreflangRemovedDuplicate:0};
  for (const slug of SLUGS) {
    const englishPath = path.join(root,'calculators',slug + '.html');
    if (!fs.existsSync(englishPath)) continue;
    const english = fs.readFileSync(englishPath,'utf8');
    const englishH1 = clean(firstH1(english));
    const englishIntro = clean(firstIntroAfterH1(english));
    const englishCanonical = canonicalUrl(english);
    if (!englishH1 || !englishIntro || !englishCanonical) continue;
    for (const locale of locales) {
      const relative = locale + '/calculators/' + slug + '.html';
      const file = path.join(root,relative);
      if (!fs.existsSync(file)) continue;
      stats.variantsChecked++;
      let html = changedFiles.get(relative) || fs.readFileSync(file,'utf8');
      if (clean(firstH1(html)) !== englishH1 || clean(firstIntroAfterH1(html)) !== englishIntro) {
        stats.variantsSkippedDifferentCopy++;
        continue;
      }
      const oldCanonical = canonicalUrl(html);
      if (oldCanonical) badTargets.add(oldCanonical);
      badTargets.add(ORIGIN + '/' + relative);
      html = removeAlternateTags(setCanonical(html,englishCanonical));
      changedFiles.set(relative,html);
      stats.variantsCanonicalized++;
    }
  }
  for (const relative of htmlFiles) {
    let html = changedFiles.get(relative) || fs.readFileSync(path.join(root,relative),'utf8');
    const updated = removeAlternateTags(html,badTargets);
    if (updated !== html) {
      const before = (html.match(/<link\b[^>]*\brel=["']alternate["'][^>]*\bhreflang=/gi) || []).length;
      const after = (updated.match(/<link\b[^>]*\brel=["']alternate["'][^>]*\bhreflang=/gi) || []).length;
      stats.reciprocalReferencesRemoved += Math.max(0,before-after);
      changedFiles.set(relative,updated);
    }
  }
  for (const locale of locales) {
    const relative = locale + '/calculator/business.html';
    const file = path.join(root,relative);
    if (!fs.existsSync(file)) continue;
    let html = changedFiles.get(relative) || fs.readFileSync(file,'utf8');
    const updated = html.replace(/href=(["'])payment-test\.html\1/gi,'href="/calculator/payment-test.html"');
    if (updated !== html) {
      stats.localizedBusinessLinksFixed++;
      changedFiles.set(relative,updated);
    }
  }
  filterReciprocalAlternates(root, htmlFiles, changedFiles, locales, stats);
  for (const name of fs.readdirSync(root).filter(item => /^sitemap.*\.xml$/i.test(item))) {
    const file = path.join(root,name);
    const xml = fs.readFileSync(file,'utf8');
    let removed = 0;
    const updated = xml.replace(/<url\b[\s\S]*?<\/url>/gi, block => {
      const loc = (block.match(/<loc>\s*([^<]+?)\s*<\/loc>/i) || [,''])[1].trim();
      if (!loc) return block;
      const target = localFile(loc,root);
      if (!target || !fs.existsSync(target)) { removed++; return ''; }
      const relative = path.relative(root,target).split(path.sep).join('/');
      const html = changedFiles.get(relative) || fs.readFileSync(target,'utf8');
      if (noindex(html)) { removed++; return ''; }
      const canon = canonicalUrl(html);
      if (canon && canon !== loc) { removed++; return ''; }
      return block;
    });
    if (updated !== xml) {
      stats.sitemapEntriesRemoved += removed;
      stats.sitemapFilesChanged++;
      if (write) fs.writeFileSync(file,updated);
    }
  }
  stats.htmlFilesChanged = changedFiles.size;
  if (write) for (const [relative,html] of changedFiles) fs.writeFileSync(path.join(root,relative),html);
  return stats;
}
if (require.main === module) {
  const result = repair();
  process.stdout.write('LOCALE_ALIAS_REPAIR: ' + JSON.stringify(result) + '\n');
  if (!WRITE) process.stdout.write('Dry run only. No files changed.\n');
}
module.exports = {repair,clean,canonicalUrl,samePageUrl};
