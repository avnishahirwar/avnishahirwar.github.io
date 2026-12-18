'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const crypto = require('node:crypto');
const { auditLocalizationReadiness, isIndexable, validateApproval, parseCliArgs } =
  require('../scripts/audit-localization-readiness.cjs');

const requiredChecks = [
  'visibleCopy',
  'navigationAndControls',
  'metadataAndStructuredData',
  'calculatorBehavior',
  'jurisdictionalAssumptions',
  'canonicalAndHreflang',
  'accessibilityAndDirection',
  'mobileLayout'
];

function write(root, relative, content) {
  const target = path.join(root, relative);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content);
  return target;
}

function page(locale, title, description, canonical, body, direction) {
  return '<!doctype html><html lang="' + locale + '"' +
    (direction ? ' dir="' + direction + '"' : '') +
    '><head><title>' + title + '</title><meta name="description" content="' +
    description + '"><meta name="robots" content="index,follow">' +
    '<link rel="canonical" href="' + canonical + '"></head><body>' +
    body + '</body></html>';
}

function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fc-localization-'));
  const enHome = page('en', 'Free calculators', 'Tools for everyday calculations.',
    'https://friendlycalculator.in/', '<h1>Free calculators</h1>');
  const frHome = page('fr', 'Calculatrices gratuites', 'Des outils pour vos calculs quotidiens.',
    'https://friendlycalculator.in/fr/', '<h1>Calculatrices gratuites</h1>');
  const enCalc = page('en', 'Percentage calculator', 'Calculate a percentage.',
    'https://friendlycalculator.in/calculators/percentage.html', '<h1>Percentage calculator</h1>');
  const frCalc = page('fr', 'Calculateur de pourcentage', 'Calculez un pourcentage.',
    'https://friendlycalculator.in/fr/calculators/percentage.html',
    '<h1>Calculateur de pourcentage</h1>');
  write(root, 'index.html', enHome);
  write(root, 'calculators/percentage.html', enCalc);
  const frHomePath = write(root, 'fr/index.html', frHome);
  const frCalcPath = write(root, 'fr/calculators/percentage.html', frCalc);
  return { root, enHome, enCalc, frHomePath, frCalcPath };
}

test('a language directory and route coverage do not count as human-reviewed launch readiness', () => {
  const f = fixture();
  try {
    const report = auditLocalizationReadiness(f.root, {
      catalogue: {
        defaultLocale: 'en',
        locales: [
          { code: 'en', name: 'English', nativeName: 'English', direction: 'ltr' },
          { code: 'fr', name: 'French', nativeName: 'Français', direction: 'ltr' }
        ]
      },
      manifest: { requiredChecks, approvals: [] }
    });
    assert.equal(report.targetLanguageCount, 1);
    assert.equal(report.readyLocaleCount, 0);
    assert.equal(report.locales.fr.routeCoveragePercent, 100);
    assert.equal(report.locales.fr.status, 'blocked');
    assert.equal(report.locales.fr.unapprovedPublicPageCount, 2);
    assert.equal(report.locales.fr.unapprovedReviewablePageCount, 2);
    assert.equal(report.locales.fr.homepageReviewed, false);
  } finally {
    fs.rmSync(f.root, { recursive: true, force: true });
  }
});

test('language-name labels and English metadata copied into a locale are flagged', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fc-localization-fallback-'));
  try {
    const en = page('en', 'GST Calculator', 'Calculate GST using a verified rate.',
      'https://friendlycalculator.in/calculators/gst.html', '<h1>GST Calculator</h1>');
    const fr = page('fr', 'GST Calculator (Français)', '[Français] Calculate GST using a verified rate.',
      'https://friendlycalculator.in/fr/calculators/gst.html', '<h1>GST Calculator</h1>');
    write(root, 'calculators/gst.html', en);
    write(root, 'fr/calculators/gst.html', fr);
    const report = auditLocalizationReadiness(root, {
      catalogue: {
        defaultLocale: 'en',
        locales: [
          { code: 'en', name: 'English', nativeName: 'English', direction: 'ltr' },
          { code: 'fr', name: 'French', nativeName: 'Français', direction: 'ltr' }
        ]
      },
      manifest: { requiredChecks, approvals: [] }
    });
    const issues = report.locales.fr.pages[0].issues;
    assert.ok(issues.includes('language-label-appended-to-English-metadata'));
    assert.equal(report.locales.fr.suspiciousMetadataPageCount, 1);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('a noindex draft is not counted as a public translated page', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fc-localization-draft-'));
  try {
    write(root, 'index.html', page('en', 'Calculators', 'Everyday tools.',
      'https://friendlycalculator.in/', '<h1>Calculators</h1>'));
    write(root, 'fr/index.html', '<!doctype html><html lang="fr"><head><title>Brouillon</title>' +
      '<meta name="robots" content="noindex,nofollow"></head><body>Draft</body></html>');
    const report = auditLocalizationReadiness(root, {
      catalogue: {
        defaultLocale: 'en',
        locales: [
          { code: 'en', name: 'English', nativeName: 'English', direction: 'ltr' },
          { code: 'fr', name: 'French', nativeName: 'Français', direction: 'ltr' }
        ]
      },
      manifest: { requiredChecks, approvals: [] }
    });
    assert.equal(report.locales.fr.publicPageCount, 0);
    assert.equal(report.locales.fr.noindexDraftCount, 1);
    assert.equal(report.locales.fr.heldPageCount, 0);
    assert.equal(report.locales.fr.status, 'blocked');
    assert.equal(isIndexable('<meta name="robots" content="noindex,follow">'), false);
    assert.equal(isIndexable('<!-- <meta name="robots" content="noindex"> --><meta name="description" content="Public page">'), true);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('approval requires a reviewer, all checks, and a matching English-source SHA-256', () => {
  const f = fixture();
  try {
    const valid = {
      reviewer: 'reviewer',
      reviewedAt: '2026-12-07T18:00:00.000Z',
      sourceSha256: crypto.createHash('sha256').update(fs.readFileSync(path.join(f.root, 'index.html'))).digest('hex'),
      targetSha256: crypto.createHash('sha256').update(fs.readFileSync(f.frHomePath)).digest('hex'),
      checks: Object.fromEntries(requiredChecks.map(check => [check, true]))
    };
    assert.equal(validateApproval(valid, path.join(f.root, 'index.html'), requiredChecks, f.frHomePath).approved, true);
    fs.appendFileSync(f.frHomePath, '\n<!-- localized content changed -->');
    assert.equal(validateApproval(valid, path.join(f.root, 'index.html'), requiredChecks, f.frHomePath).reason,
      'target-changed-since-review');
    fs.appendFileSync(path.join(f.root, 'index.html'), '\n<!-- source update -->');
    assert.equal(validateApproval(valid, path.join(f.root, 'index.html'), requiredChecks, f.frHomePath).reason,
      'source-changed-since-review');
    assert.equal(validateApproval({ ...valid, sourceSha256: 'bad' }, path.join(f.root, 'index.html'), requiredChecks).approved,
      false);
  } finally {
    fs.rmSync(f.root, { recursive: true, force: true });
  }
});

test('locale direction and canonical URL are part of page readiness', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fc-localization-rtl-'));
  try {
    write(root, 'index.html', page('en', 'Calculators', 'Tools.',
      'https://friendlycalculator.in/', '<h1>Calculators</h1>'));
    write(root, 'ar/index.html', page('ar', 'حاسبات', 'أدوات يومية.',
      'https://friendlycalculator.in/not-ar/', '<h1>حاسبات</h1>', 'ltr'));
    const report = auditLocalizationReadiness(root, {
      catalogue: {
        defaultLocale: 'en',
        locales: [
          { code: 'en', name: 'English', nativeName: 'English', direction: 'ltr' },
          { code: 'ar', name: 'Arabic', nativeName: 'العربية', direction: 'rtl' }
        ]
      },
      manifest: { requiredChecks, approvals: [] }
    });
    assert.ok(report.locales.ar.pages[0].issues.includes('canonical-does-not-match-localized-file'));
    assert.ok(report.locales.ar.pages[0].issues.includes('direction-mismatch'));
    assert.equal(report.locales.ar.status, 'blocked');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('relative canonicals are resolved against the localized document URL', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fc-localization-relative-canonical-'));
  try {
    write(root, 'index.html', page('en', 'Calculators', 'Tools.',
      'https://friendlycalculator.in/', '<h1>Calculators</h1>'));
    write(root, 'fr/index.html', page('fr', 'Calculatrice', 'Outils.',
      'fr/', '<h1>Calculatrice</h1>'));
    const report = auditLocalizationReadiness(root, {
      catalogue: {
        defaultLocale: 'en',
        locales: [
          { code: 'en', name: 'English', nativeName: 'English', direction: 'ltr' },
          { code: 'fr', name: 'French', nativeName: 'Français', direction: 'ltr' }
        ]
      },
      manifest: { requiredChecks, approvals: [] }
    });
    assert.ok(report.locales.fr.pages[0].issues.includes('canonical-does-not-match-localized-file'));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('CLI options are parsed independently from the optional root directory', () => {
  assert.deepEqual(parseCliArgs(['--strict']), {
    root: process.cwd(),
    strict: true,
    json: false
  });
  assert.deepEqual(parseCliArgs(['--strict', '--json', '--root', '/tmp/fc-audit']), {
    root: '/tmp/fc-audit',
    strict: true,
    json: true
  });
  assert.throws(() => parseCliArgs(['--root', '--strict']), /--root requires a directory path/);
});

test('a held noindex locale page can be approved without publishing it before release', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fc-localization-held-'));
  try {
    const enHome = page('en', 'Free calculators', 'Tools for everyday calculations.',
      'https://friendlycalculator.in/', '<h1>Free calculators</h1>');
    const frHome = page('fr', 'Calculatrices gratuites', 'Des outils pour vos calculs quotidiens.',
      'https://friendlycalculator.in/fr/', '<h1>Calculatrices gratuites</h1>')
      .replace('<meta name="robots" content="index,follow">', '<meta name="robots" content="noindex,follow" data-fc-hold="untranslated-locale">');
    const enCalc = page('en', 'Percentage calculator', 'Calculate a percentage.',
      'https://friendlycalculator.in/calculators/percentage.html', '<h1>Percentage calculator</h1>');
    const frCalc = page('fr', 'Calculateur de pourcentage', 'Calculez un pourcentage.',
      'https://friendlycalculator.in/fr/calculators/percentage.html', '<h1>Calculateur de pourcentage</h1>')
      .replace('<meta name="robots" content="index,follow">', '<meta name="robots" content="noindex,follow" data-fc-hold="untranslated-locale">');
    write(root, 'index.html', enHome);
    write(root, 'calculators/percentage.html', enCalc);
    const frHomePath = write(root, 'fr/index.html', frHome);
    const frCalcPath = write(root, 'fr/calculators/percentage.html', frCalc);
    const approvalFor = (sourcePath, targetPath) => ({
      locale: 'fr',
      path: sourcePath,
      reviewer: 'human-reviewer',
      reviewedAt: '2026-12-18T12:00:00.000Z',
      sourceSha256: crypto.createHash('sha256').update(fs.readFileSync(path.join(root, sourcePath))).digest('hex'),
      targetSha256: crypto.createHash('sha256').update(fs.readFileSync(targetPath)).digest('hex'),
      checks: Object.fromEntries(requiredChecks.map(check => [check, true]))
    });
    const report = auditLocalizationReadiness(root, {
      catalogue: {
        defaultLocale: 'en',
        locales: [
          { code: 'en', name: 'English', nativeName: 'English', direction: 'ltr' },
          { code: 'fr', name: 'French', nativeName: 'Français', direction: 'ltr' }
        ]
      },
      manifest: {
        requiredChecks,
        approvals: [
          approvalFor('index.html', frHomePath),
          approvalFor('calculators/percentage.html', frCalcPath)
        ]
      }
    });
    assert.equal(report.locales.fr.publicPageCount, 0);
    assert.equal(report.locales.fr.heldPageCount, 2);
    assert.equal(report.locales.fr.reviewablePageCount, 2);
    assert.equal(report.locales.fr.noindexDraftCount, 2);
    assert.equal(report.locales.fr.routeCoveragePercent, 100);
    assert.equal(report.locales.fr.unapprovedReviewablePageCount, 0);
    assert.equal(report.locales.fr.homepageReviewed, true);
    assert.equal(report.locales.fr.status, 'ready-for-release-review');
    assert.ok(report.locales.fr.pages.every(item => item.heldForTranslation && !item.indexable && item.approved));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('release manifest scopes the readiness audit to its explicit locale allowlist', () => {
  const f = fixture();
  try {
    const report = auditLocalizationReadiness(f.root, {
      catalogue: {
        defaultLocale: 'en',
        locales: [
          { code: 'en', name: 'English', nativeName: 'English', direction: 'ltr' },
          { code: 'fr', name: 'French', nativeName: 'Français', direction: 'ltr' },
          { code: 'ar', name: 'Arabic', nativeName: 'العربية', direction: 'rtl' }
        ]
      },
      manifest: { releaseLocales: ['fr'], requiredChecks, approvals: [] }
    });
    assert.equal(report.targetLanguageCount, 1);
    assert.deepEqual(Object.keys(report.locales), ['fr']);
    assert.deepEqual(report.releaseLocales, ['fr']);
    assert.deepEqual(report.unknownReleaseLocales, []);
  } finally {
    fs.rmSync(f.root, { recursive: true, force: true });
  }
});

test('locale release workflow is manual and runs the strict audit before changing pages', () => {
  const workflow = fs.readFileSync(path.join(root, '.github/workflows/launch-locales.yml'), 'utf8');
  assert.match(workflow, /workflow_dispatch:/);
  assert.match(workflow, /confirm_release/);
  assert.doesNotMatch(workflow, /^\\s*push:/m);
  assert.ok(
    workflow.indexOf('audit-localization-readiness.cjs --strict') <
      workflow.indexOf('.github/scripts/launch_locales.py'),
    'strict review gate must run before any noindex hold is removed'
  );
});
