'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { addNoindex, resolveReviewedPath, updateSitemap, applyReviewedNoindex } = require('../scripts/quality-fix.js');

function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fc-adsense-'));
  fs.mkdirSync(path.join(root, 'calculators'), { recursive: true });
  fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
  return root;
}

test('noindex insertion is additive and idempotent', () => {
  const html = '<html><head><title>Example</title></head><body><main>Keep this content.</main></body></html>';
  const once = addNoindex(html);
  assert.match(once, /name="robots" content="noindex,follow"/);
  assert.match(once, /Keep this content\./);
  assert.equal(addNoindex(once), once);
});

test('refuses paths outside the exact root English calculator directory', () => {
  const root = fixture();
  fs.writeFileSync(path.join(root, 'calculators', 'safe.html'), '<html><head></head></html>');
  assert.throws(() => resolveReviewedPath('../index.html', root), /Only exact root English calculator paths/);
  assert.throws(() => resolveReviewedPath('hi/calculators/safe.html', root), /Only exact root English calculator paths/);
  assert.throws(() => resolveReviewedPath('calculators/missing.html', root), /does not exist/);
});

test('dry-run does not modify any calculator or sitemap', () => {
  const root = fixture();
  const page = path.join(root, 'calculators', 'review-me.html');
  const html = '<html><head></head><body><main>Keep all original text.</main></body></html>';
  fs.writeFileSync(page, html);
  fs.writeFileSync(path.join(root, 'sitemap.xml'), '<urlset><url><loc>https://friendlycalculator.in/calculators/review-me.html</loc></url></urlset>');
  fs.writeFileSync(path.join(root, 'docs', 'adsense-reviewed-noindex.txt'), 'calculators/review-me.html\n');
  const result = applyReviewedNoindex({ root, apply: false });
  assert.deepEqual(result.changed, ['calculators/review-me.html']);
  assert.equal(fs.readFileSync(page, 'utf8'), html);
  assert.match(fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8'), /review-me\.html/);
});

test('apply changes only explicitly reviewed files and removes only those URLs from sitemap', () => {
  const root = fixture();
  const reviewed = path.join(root, 'calculators', 'review-me.html');
  const untouched = path.join(root, 'calculators', 'keep-indexed.html');
  fs.writeFileSync(reviewed, '<html><head></head><body><main>Reviewed original content stays.</main></body></html>');
  fs.writeFileSync(untouched, '<html><head><meta name="robots" content="index,follow"></head><body>Keep me.</body></html>');
  fs.writeFileSync(path.join(root, 'sitemap.xml'), '<urlset><url><loc>https://friendlycalculator.in/calculators/review-me.html</loc></url><url><loc>https://friendlycalculator.in/calculators/keep-indexed.html</loc></url></urlset>');
  fs.writeFileSync(path.join(root, 'docs', 'adsense-reviewed-noindex.txt'), 'calculators/review-me.html\n');
  const result = applyReviewedNoindex({ root, apply: true });
  const reviewedHtml = fs.readFileSync(reviewed, 'utf8');
  assert.match(reviewedHtml, /noindex,follow/);
  assert.match(reviewedHtml, /Reviewed original content stays\./);
  assert.match(fs.readFileSync(untouched, 'utf8'), /index,follow/);
  const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
  assert.equal(sitemap.includes(path.basename(reviewed)), false);
  assert.match(sitemap, /keep-indexed\.html/);
  assert.equal(result.sitemapRemoved, 1);
});

test('refuses to change a reviewed page without a head element', () => {
  assert.throws(() => addNoindex('<main>Missing head</main>'), /missing <head>/);
});

test('removes an explicitly reviewed URL from sitemap even when it was already noindex', () => {
  const root = fixture();
  const page = path.join(root, 'calculators', 'already-reviewed.html');
  fs.writeFileSync(page, '<html><head><meta name="robots" content="noindex,follow"></head><body>Keep this page.</body></html>');
  fs.writeFileSync(path.join(root, 'sitemap.xml'), '<urlset><url><loc>https://friendlycalculator.in/calculators/already-reviewed.html</loc></url></urlset>');
  fs.writeFileSync(path.join(root, 'docs', 'adsense-reviewed-noindex.txt'), 'calculators/already-reviewed.html\n');
  const result = applyReviewedNoindex({ root, apply: true });
  assert.equal(result.changed.length, 0);
  assert.equal(result.sitemapRemoved, 1);
  assert.doesNotMatch(fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8'), /already-reviewed\.html/);
});

test('only five manually reviewed calculator routes are noindexed and excluded from sitemap', () => {
  const root = path.join(__dirname, '..');
  const manifest = fs.readFileSync(path.join(root, 'docs', 'adsense-reviewed-noindex.txt'), 'utf8');
  const reviewed = manifest.split(/\r?\n/).map(x => x.trim()).filter(x => x && !x.startsWith('#'));
  assert.deepEqual(reviewed.sort(), [
    'calculators/bacon-curing-calculator.html',
    'calculators/effectiveness-ntu-calculator.html',
    'calculators/encounter-calculator-5e.html',
    'calculators/long-subtraction-calculator.html',
    'calculators/power-analysis-calculator.html'
  ]);
  const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
  for (const relative of reviewed) {
    const html = fs.readFileSync(path.join(root, relative), 'utf8');
    assert.match(html, /<meta name="robots" content="noindex,follow" data-fc-quality-review="hard-thin">/);
    assert.equal(sitemap.includes(relative.split('/').pop()), false);
  }
});

test('legacy AdSense threshold pass is dry-run by default and preserves reviewed noindex markers', () => {
  const root = path.join(__dirname, '..');
  const pass = fs.readFileSync(path.join(root, 'scripts', 'adsense-quality-pass.cjs'), 'utf8');
  const workflow = fs.readFileSync(path.join(root, '.github', 'workflows', 'generate-site-directory.yml'), 'utf8');
  assert.match(pass, /const APPLY = process\.argv\.includes\('--apply'\)/);
  assert.match(pass, /const DRY = !APPLY \|\| process\.argv\.includes\('--dry-run'\)/);
  assert.match(pass, /const hasManagedNoindex = html => html\.includes\(REVIEW_MARK\)/);
  assert.match(pass, /!hasManagedNoindex\(html\) && !html\.includes\(MARK\)/);
  assert.match(workflow, /adsense-quality-pass\.cjs --threshold=500 --dry-run/);
});


test('long subtraction borrowing engine handles chained zero-column borrowing', () => {
  const { calculateLongSubtraction } = require('../assets/long-subtraction-steps.js');
  const result = calculateLongSubtraction(1000, 1);
  assert.equal(result.result, 999);
  assert.equal(result.negative, false);
  assert.deepEqual(result.columns.map(column => column.resultDigit), [0, 9, 9, 9]);
  assert.deepEqual(result.columns.map(column => column.borrowOut), [0, 1, 1, 1]);
});

test('long subtraction borrowing engine preserves negative result sign', () => {
  const { calculateLongSubtraction } = require('../assets/long-subtraction-steps.js');
  const result = calculateLongSubtraction(12, 30);
  assert.equal(result.result, 18);
  assert.equal(result.negative, true);
  assert.equal(result.originalA - result.originalB, -18);
});

test('long subtraction borrowing engine rejects decimals, negatives and unsafe integers', () => {
  const { calculateLongSubtraction } = require('../assets/long-subtraction-steps.js');
  assert.throws(() => calculateLongSubtraction(2.5, 1), /whole numbers/);
  assert.throws(() => calculateLongSubtraction(-2, 1), /whole numbers/);
  assert.throws(() => calculateLongSubtraction(Number.MAX_SAFE_INTEGER + 1, 1), /whole numbers/);
});


test('5/3/1 page contains a numeric worked example and defines the calculator scope', () => {
  const page = fs.readFileSync(path.join(__dirname, '..', 'calculators', '5-3-1-calculator.html'), 'utf8');
  assert.match(page, /Worked example: 100 kg training max/);
  assert.match(page, /working weight = training max × percentage ÷ 100/);
  assert.match(page, /does not prescribe set\/rep schemes/);
});

test('long subtraction page loads the borrowing engine and offers a real worked example', () => {
  const page = fs.readFileSync(path.join(__dirname, '..', 'calculators', 'long-subtraction-calculator.html'), 'utf8');
  assert.match(page, /long-subtraction-steps\.js/);
  assert.match(page, /Show example: 1,000 − 1/);
  assert.match(page, /data-fc-quality-review="hard-thin"/);
});

test('salary calculator title and description match its actual gross-pay conversion', () => {
  const page = fs.readFileSync(path.join(__dirname, '..', 'calculators', 'salary-calculator.html'), 'utf8');
  assert.match(page, /<title>Salary Calculator – Monthly, Daily &amp; Hourly Pay<\/title>/);
  assert.match(page, /Convert monthly gross salary into estimated annual, daily and hourly pay/);
  assert.doesNotMatch(page, /annual CTC splits into basic, HRA, PF and monthly pay/);
});


test('long subtraction metadata uses the distinct long-subtraction page name', () => {
  const page = fs.readFileSync(path.join(__dirname, '..', 'calculators', 'long-subtraction-calculator.html'), 'utf8');
  assert.match(page, /<title>Long Subtraction Calculator \| Friendly Calculator<\/title>/);
  assert.match(page, /<meta property="og:title" content="Long Subtraction Calculator \| Friendly Calculator">/);
  assert.match(page, /<h1>Long Subtraction Calculator<\/h1>/);
});


test('5e encounter guide explains the implemented monster XP multiplier and worked example', () => {
  const page = fs.readFileSync(path.join(__dirname, '..', 'calculators', 'encounter-calculator-5e.html'), 'utf8');
  assert.match(page, /How the D&amp;D 5e encounter calculator works/);
  assert.match(page, /3 × 100 = 300 XP/);
  assert.match(page, /Adjusted XP = 300 × 2 = 600 XP/);
});

test('effectiveness NTU guide defines capacity rate, heat duty and exchanger limitations', () => {
  const page = fs.readFileSync(path.join(__dirname, '..', 'calculators', 'effectiveness-ntu-calculator.html'), 'utf8');
  assert.match(page, /C = ṁ × cp/);
  assert.match(page, /Qh = Ch × \(Thi − Tho\)/);
  assert.match(page, /flow arrangement/);
  assert.match(page, /not a substitute for a checked thermal design/);
});

test('power analysis page discloses that it does not implement sample-size power analysis', () => {
  const page = fs.readFileSync(path.join(__dirname, '..', 'calculators', 'power-analysis-calculator.html'), 'utf8');
  assert.match(page, /does not implement a complete statistical power or sample-size method/);
  assert.match(page, /Do not use its output to justify a study's sample size/);
  assert.match(page, /0.25 as a proportion corresponds to 25 percent/);
});


test('bacon curing calculator clearly warns that curing-salt dosage is not validated', () => {
  const page = fs.readFileSync(path.join(__dirname, '..', 'calculators', 'bacon-curing-calculator.html'), 'utf8');
  assert.match(page, /Food-safety warning: do not rely on this calculator for curing-salt dosage/);
  assert.match(page, /Do not use this calculator's output to prepare food/);
  assert.match(page, /manufacturer's directions and applicable official food-safety guidance/);
  assert.match(page, /data-fc-quality-review="hard-thin"/);
});
