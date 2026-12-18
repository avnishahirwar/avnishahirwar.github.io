#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const catalogueDefault = require('../config/language-catalogue.json');
const manifestDefault = require('../config/localization-review-manifest.json');

const ORIGIN = 'https://friendlycalculator.in';
const SKIP_DIRS = new Set(['.git', '.github', 'node_modules', 'vendor', 'dist', 'coverage', 'artifacts', 'admin', 'avnish-ai', 'tests']);
const SKIP_FILES = new Set(['404.html', 'offline.html', 'google09d3278d6d57b1a4.html']);
const REGIONAL_ENGLISH_ROOTS = new Set(['ae', 'au', 'ca', 'in', 'us']);

function walkHtml(root, relative) {
  const rel = relative || '';
  const absolute = path.join(root, rel);
  if (!fs.existsSync(absolute)) return [];
  return fs.readdirSync(absolute, { withFileTypes: true }).flatMap(entry => {
    const next = path.join(rel, entry.name);
    if (entry.isDirectory()) {
      if (entry.name.startsWith('.') || SKIP_DIRS.has(entry.name)) return [];
      return walkHtml(root, next);
    }
    if (!entry.isFile() || !entry.name.toLowerCase().endsWith('.html') || SKIP_FILES.has(entry.name.toLowerCase())) return [];
    return [next.split(path.sep).join('/')];
  });
}

function attribute(tag, name) {
  const pattern = /([a-z:-]+)\s*=\s*("([^"]*)"|'([^']*)')/gi;
  let match;
  while ((match = pattern.exec(tag))) {
    if (match[1].toLowerCase() === name.toLowerCase()) return match[3] !== undefined ? match[3] : match[4];
  }
  return '';
}

function metaContent(html, key, keyName) {
  const tags = html.match(/<meta\b[^>]*>/gi) || [];
  for (const tag of tags) {
    if ((attribute(tag, keyName || 'name') || '').toLowerCase() === key.toLowerCase()) {
      return attribute(tag, 'content');
    }
  }
  return '';
}

function canonicalHref(html) {
  const tags = html.match(/<link\b[^>]*>/gi) || [];
  for (const tag of tags) {
    if ((attribute(tag, 'rel') || '').toLowerCase().split(/\s+/).includes('canonical')) {
      return attribute(tag, 'href');
    }
  }
  return '';
}

function documentLang(html) {
  const tag = html.match(/<html\b[^>]*>/i);
  return tag ? attribute(tag[0], 'lang').toLowerCase() : '';
}

function documentDir(html) {
  const tag = html.match(/<html\b[^>]*>/i);
  return tag ? (attribute(tag[0], 'dir') || 'ltr').toLowerCase() : 'ltr';
}

function normalizePath(value) {
  let pathname = value || '/';
  if (pathname.endsWith('/index.html')) pathname = pathname.slice(0, -'index.html'.length);
  if (pathname === '/index.html') pathname = '/';
  return pathname;
}

function isIndexable(html) {
  const visibleHtml = String(html || '').replace(/<!--[\s\S]*?-->/g, '');
  const tags = visibleHtml.match(/<meta\b[^>]*>/gi) || [];
  for (const tag of tags) {
    const name = (attribute(tag, 'name') || '').toLowerCase();
    if (name !== 'robots' && name !== 'googlebot') continue;
    if (/\bnoindex\b/i.test(attribute(tag, 'content'))) return false;
  }
  return true;
}

function isHeldForTranslation(html) {
  return /data-fc-hold\s*=\s*["']untranslated-locale["']/i.test(String(html || ''));
}

function sourcePathFor(localePath, locale) {
  return localePath.slice(locale.length + 1);
}

function sha256(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function hasAllRequiredChecks(approval, requiredChecks) {
  return requiredChecks.every(check => approval.checks && approval.checks[check] === true);
}

function validateApproval(approval, sourceFile, requiredChecks, targetFile) {
  if (!approval || !sourceFile || !targetFile || !fs.existsSync(sourceFile) || !fs.existsSync(targetFile)) return { approved: false, reason: 'missing-approval-or-source-or-target' };
  if (!approval.reviewer || !approval.reviewedAt || Number.isNaN(Date.parse(approval.reviewedAt))) {
    return { approved: false, reason: 'reviewer-or-date-missing' };
  }
  if (approval.sourceSha256 !== sha256(sourceFile)) return { approved: false, reason: 'source-changed-since-review' };
  if (approval.targetSha256 !== sha256(targetFile)) return { approved: false, reason: 'target-changed-since-review' };
  if (!hasAllRequiredChecks(approval, requiredChecks)) return { approved: false, reason: 'review-checklist-incomplete' };
  return { approved: true, reason: 'approved' };
}

function suspiciousMetadata(nativeName, title, description, sourceTitle, sourceDescription) {
  const reasons = [];
  const native = (nativeName || '').trim().toLowerCase();
  if (native && (title.toLowerCase().includes('(' + native + ')') ||
      description.toLowerCase().startsWith('[' + native + ']'))) {
    reasons.push('language-label-appended-to-English-metadata');
  }
  if (title && description && sourceTitle && sourceDescription &&
      title.trim().toLowerCase() === sourceTitle.trim().toLowerCase() &&
      description.trim().toLowerCase() === sourceDescription.trim().toLowerCase()) {
    reasons.push('metadata-identical-to-English-source');
  }
  if (/machine-translated|review draft|translation pending|coming soon/i.test(title + ' ' + description)) {
    reasons.push('draft-or-machine-translation-marker');
  }
  return reasons;
}

function auditLocalizationReadiness(root, options) {
  const opts = options || {};
  const catalogue = opts.catalogue || catalogueDefault;
  const manifest = opts.manifest || manifestDefault;
  const requestedReleaseLocales = Array.isArray(manifest.releaseLocales) ? [...new Set(manifest.releaseLocales)] : [];
  const releaseLocaleSet = new Set(requestedReleaseLocales);
  const knownLocaleCodes = new Set(catalogue.locales.map(item => item.code));
  const unknownReleaseLocales = requestedReleaseLocales.filter(code => !knownLocaleCodes.has(code));
  const locales = catalogue.locales.filter(item => item.code !== catalogue.defaultLocale &&
    (!releaseLocaleSet.size || releaseLocaleSet.has(item.code)));
  const requiredChecks = manifest.requiredChecks || [];
  const approvals = new Map((manifest.approvals || []).map(item => [item.locale + '/' + item.path, item]));
  const englishFiles = walkHtml(root, '').filter(file => {
    const first = file.split('/')[0];
    return !locales.some(locale => first === locale.code) && !REGIONAL_ENGLISH_ROOTS.has(first);
  });
  const englishIndexable = englishFiles.filter(file => isIndexable(fs.readFileSync(path.join(root, file), 'utf8')));
  const englishPaths = new Set(englishIndexable);
  const localeResults = {};

  for (const locale of locales) {
    const localeFiles = walkHtml(root, locale.code);
    const publicFiles = [];
    const heldFiles = [];
    for (const file of localeFiles) {
      const html = fs.readFileSync(path.join(root, file), 'utf8');
      if (isIndexable(html)) publicFiles.push(file);
      else if (isHeldForTranslation(html)) heldFiles.push(file);
    }
    const reviewableFiles = [...new Set([...publicFiles, ...heldFiles])].sort();
    const fileSet = new Set(reviewableFiles);
    const missingSourcePaths = [];
    for (const sourcePath of englishPaths) {
      const localeTarget = locale.code + '/' + sourcePath;
      if (!fileSet.has(localeTarget)) missingSourcePaths.push(sourcePath);
    }

    const pageResults = [];
    let missingLang = 0;
    let directionErrors = 0;
    let missingCanonical = 0;
    let metadataFallbacks = 0;
    let unapprovedPages = 0;
    let unapprovedPublicPages = 0;
    let unapprovedHeldPages = 0;

    for (const file of reviewableFiles) {
      const absolute = path.join(root, file);
      const html = fs.readFileSync(absolute, 'utf8');
      const indexable = isIndexable(html);
      const heldForTranslation = !indexable && isHeldForTranslation(html);
      const sourcePath = sourcePathFor(file, locale.code);
      const sourceFile = path.join(root, sourcePath);
      const title = (html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '';
      const description = metaContent(html, 'description').trim();
      const sourceHtml = fs.existsSync(sourceFile) ? fs.readFileSync(sourceFile, 'utf8') : '';
      const sourceTitle = (sourceHtml.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '';
      const sourceDescription = metaContent(sourceHtml, 'description').trim();
      const reasons = suspiciousMetadata(
        locale.nativeName,
        title.replace(/<[^>]+>/g, '').trim(),
        description,
        sourceTitle.replace(/<[^>]+>/g, '').trim(),
        sourceDescription
      );
      const lang = documentLang(html).split('-')[0];
      if (lang !== locale.code) missingLang++;
      const expectedDir = locale.direction || 'ltr';
      if (documentDir(html) !== expectedDir) directionErrors++;
      const canonical = canonicalHref(html);
      if (!canonical) missingCanonical++;
      else {
        try {
          const actual = new URL(canonical, new URL('/' + file, ORIGIN));
          const expectedPath = normalizePath('/' + file);
          if (actual.origin !== ORIGIN || normalizePath(actual.pathname) !== expectedPath || actual.search || actual.hash) {
            reasons.push('canonical-does-not-match-localized-file');
          }
        } catch {
          reasons.push('canonical-url-invalid');
        }
      }
      if (reasons.length) metadataFallbacks++;
      const approval = validateApproval(approvals.get(locale.code + '/' + sourcePath), sourceFile, requiredChecks, absolute);
      if (!approval.approved) {
        unapprovedPages++;
        if (indexable) unapprovedPublicPages++;
        if (heldForTranslation) unapprovedHeldPages++;
      }
      pageResults.push({
        path: file,
        sourcePath,
        indexable,
        heldForTranslation,
        approved: approval.approved,
        approvalReason: approval.reason,
        issues: [...reasons, ...(lang !== locale.code ? ['html-lang-mismatch'] : []),
          ...(documentDir(html) !== expectedDir ? ['direction-mismatch'] : []),
          ...(!canonical ? ['canonical-missing'] : [])]
      });
    }

    const homepage = locale.code + '/index.html';
    const homepageReviewed = reviewableFiles.includes(homepage) &&
      pageResults.some(page => page.path === homepage && page.approved && page.issues.length === 0);
    const hasCompleteRoutes = missingSourcePaths.length === 0;
    const allReviewablePagesApproved = reviewableFiles.length > 0 && unapprovedPages === 0;
    const ready = homepageReviewed && hasCompleteRoutes && allReviewablePagesApproved &&
      missingLang === 0 && directionErrors === 0 && missingCanonical === 0 && metadataFallbacks === 0;

    localeResults[locale.code] = {
      name: locale.name,
      nativeName: locale.nativeName,
      publicPageCount: publicFiles.length,
      heldPageCount: heldFiles.length,
      reviewablePageCount: reviewableFiles.length,
      noindexDraftCount: localeFiles.length - publicFiles.length,
      englishPublicPageCount: englishIndexable.length,
      routeCoveragePercent: englishIndexable.length
        ? Number(((englishIndexable.length - missingSourcePaths.length) / englishIndexable.length * 100).toFixed(1))
        : 0,
      missingRouteCount: missingSourcePaths.length,
      missingLangCount: missingLang,
      directionErrorCount: directionErrors,
      missingCanonicalCount: missingCanonical,
      suspiciousMetadataPageCount: metadataFallbacks,
      unapprovedPublicPageCount: unapprovedPublicPages,
      unapprovedHeldPageCount: unapprovedHeldPages,
      unapprovedReviewablePageCount: unapprovedPages,
      homepageReviewed,
      status: ready ? 'ready-for-release-review' : 'blocked',
      missingSourcePaths,
      pages: pageResults
    };
  }

  return {
    generatedAt: new Date().toISOString(),
    policy: 'human-review-required',
    defaultLocale: catalogue.defaultLocale,
    targetLanguageCount: locales.length,
    releaseLocales: requestedReleaseLocales.length ? requestedReleaseLocales : locales.map(item => item.code),
    unknownReleaseLocales,
    readyLocaleCount: Object.values(localeResults).filter(item => item.status === 'ready-for-release-review').length,
    blockedLocaleCount: Object.values(localeResults).filter(item => item.status === 'blocked').length,
    englishPublicPageCount: englishIndexable.length,
    locales: localeResults
  };
}

function renderMarkdown(report) {
  const rows = Object.entries(report.locales).map(([code, item]) =>
    '| ' + code + ' | ' + item.nativeName + ' | ' + item.publicPageCount +
    ' | ' + item.heldPageCount + ' | ' + item.routeCoveragePercent + '% | ' + item.unapprovedReviewablePageCount +
    ' | ' + item.suspiciousMetadataPageCount + ' | ' + item.status + ' |'
  );
  return [
    '# Friendly Calculator — 50-language localization release readiness',
    '',
    'Generated: ' + report.generatedAt,
    '',
    '**Policy:** A route or language-selector option is not proof of a localized release. Every indexable page and held noindex draft in the selected release locales needs an explicit human-review record tied to the exact English source SHA-256.',
    '',
    '**Release locales:** ' + (report.releaseLocales || []).join(', '),
    '',
    '**Summary:** ' + report.readyLocaleCount + '/' + report.targetLanguageCount +
      ' locales ready for release review; ' + report.blockedLocaleCount +
      ' blocked. English public indexable pages: ' + report.englishPublicPageCount + '.',
    '',
    '| Code | Language | Public pages | Held drafts | Route coverage | Unapproved review pages | Suspected English fallback | Status |',
    '|---|---|---:|---:|---:|---:|---:|---|',
    ...rows,
    '',
    '## Release rule',
    '',
    'Do not mark a locale ready until its localized homepage and every indexable localized page pass the review checklist. Noindex drafts are not counted as published pages. Machine translation or language-name labels do not constitute review approval.',
    '',
    '## Required page-level evidence',
    '',
    '- A reviewer and review date.',
    '- A SHA-256 match to the current English source page.',
    '- Confirmed visible copy, navigation and controls, metadata and structured data, calculator behavior, jurisdictional assumptions, canonical/hreflang, accessibility/direction, and mobile layout.',
    '',
    'This report is a release-readiness gate, not a linguistic certification. Human reviewers remain responsible for translation accuracy and regional correctness.',
    ''
  ].join('\n');
}

function parseCliArgs(argv) {
  let rootArg = null;
  let strict = false;
  let json = false;
  for (let index = 0; index < argv.length; index++) {
    const argument = argv[index];
    if (argument === '--strict') strict = true;
    else if (argument === '--json') json = true;
    else if (argument === '--root') {
      if (!argv[index + 1] || argv[index + 1].startsWith('--')) throw new Error('--root requires a directory path.');
      rootArg = argv[++index];
    } else if (argument.startsWith('--')) throw new Error('Unknown option: ' + argument);
    else if (rootArg === null) rootArg = argument;
    else throw new Error('Only one optional root directory may be supplied.');
  }
  return {root: path.resolve(rootArg || process.cwd()), strict, json};
}

function runCli(argv) {
  const options = parseCliArgs(argv);
  const report = auditLocalizationReadiness(options.root);
  process.stdout.write(options.json ? JSON.stringify(report, null, 2) + '\n' : renderMarkdown(report));
  if (options.strict && (report.readyLocaleCount !== report.targetLanguageCount || (report.unknownReleaseLocales || []).length > 0)) {
    process.stderr.write('\nLocalization release gate failed: ' + report.readyLocaleCount +
      ' of ' + report.targetLanguageCount + ' locales are ready.' +
      ((report.unknownReleaseLocales || []).length ? ' Unknown release locales: ' + report.unknownReleaseLocales.join(', ') + '.' : '') + '\n');
    process.exitCode = 1;
  }
}

if (require.main === module) runCli(process.argv.slice(2));

module.exports = {
  auditLocalizationReadiness,
  canonicalHref,
  documentDir,
  documentLang,
  isIndexable,
  parseCliArgs,
  renderMarkdown,
  sha256,
  validateApproval
};
