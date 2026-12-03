'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const repoRoot = path.resolve(__dirname, '..');
const sourceScript = path.join(repoRoot, 'scripts/repair-locale-public-links.cjs');
const slugs = [
  ['ahi-calculator-apnea-hypopnea-', 'ahi-calculator-apnea-hypopnea-index.html'],
  ['bai-calculator-body-adiposity-', 'bai-calculator-body-adiposity-index.html'],
  ['ffmi-calculator-fat-free-mass-', 'ffmi-calculator-fat-free-mass-index.html']
];

function write(root, relative, content) {
  const file = path.join(root, relative);
  fs.mkdirSync(path.dirname(file), {recursive:true});
  fs.writeFileSync(file, content);
  return file;
}

test('repairs relative payment links and truncated locale canonicals/hreflang without touching formulas or copy', t => {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'fc-public-route-repair-'));
  t.after(() => fs.rmSync(fixture, {recursive:true,force:true}));
  fs.mkdirSync(path.join(fixture, 'config'), {recursive:true});
  fs.writeFileSync(path.join(fixture, 'config/language-catalogue.json'), JSON.stringify({
    defaultLocale:'en',
    locales:[{code:'en'},{code:'hi'},{code:'zh'}]
  }));

  const business = '<html lang="en"><head></head><body><a href="payment-test.html">Payment test</a></body></html>';
  const businessHi = '<html lang="hi"><head></head><body><a href="payment-test.html">Payment test</a></body></html>';
  write(fixture, 'calculator/business.html', business);
  write(fixture, 'hi/calculator/business.html', businessHi);

  for (const [broken, full] of slugs) {
    const page = '<html lang="hi"><head>' +
      '<link rel="canonical" href="https://friendlycalculator.in/hi/calculators/' + broken + '">' +
      '<meta property="og:url" content="https://friendlycalculator.in/hi/calculators/' + broken + '">' +
      '<link rel="alternate" hreflang="en" href="https://friendlycalculator.in/calculators/' + broken + '">' +
      '<link rel="alternate" hreflang="zh" href="https://friendlycalculator.in/zh/calculators/' + broken + '">' +
      '</head><body>Preserve this formula: 100 / 4</body></html>';
    write(fixture, 'hi/calculators/' + full, page);
  }

  const run = spawnSync(process.execPath, [sourceScript, '--write'], {cwd:fixture,encoding:'utf8'});
  assert.equal(run.status, 0, run.stderr || run.stdout);
  assert.match(run.stdout, /"filesChanged":5/);
  assert.match(run.stdout, /"replacements":/);

  const rootBusiness = fs.readFileSync(path.join(fixture, 'calculator/business.html'), 'utf8');
  const hindiBusiness = fs.readFileSync(path.join(fixture, 'hi/calculator/business.html'), 'utf8');
  assert.match(rootBusiness, /href="\/calculator\/payment-test\.html"/);
  assert.match(hindiBusiness, /href="\/calculator\/payment-test\.html"/);

  for (const [, full] of slugs) {
    const html = fs.readFileSync(path.join(fixture, 'hi/calculators', full), 'utf8');
    assert.ok(html.includes('https://friendlycalculator.in/hi/calculators/' + full));
    assert.ok(html.includes('https://friendlycalculator.in/calculators/' + full));
    assert.ok(html.includes('https://friendlycalculator.in/zh/calculators/' + full));
    assert.ok(html.includes('Preserve this formula: 100 / 4'));
    assert.doesNotMatch(html, /href=[\"'][^\"']*\/ahi-calculator-apnea-hypopnea-[\"']|href=[\"'][^\"']*\/bai-calculator-body-adiposity-[\"']|href=[\"'][^\"']*\/ffmi-calculator-fat-free-mass-[\"']/);
  }

  const checkRun = spawnSync(process.execPath, [sourceScript, '--check'], {cwd:fixture,encoding:'utf8'});
  assert.equal(checkRun.status, 0, checkRun.stderr || checkRun.stdout);
  assert.match(checkRun.stdout, /"filesChanged":0/);
});
