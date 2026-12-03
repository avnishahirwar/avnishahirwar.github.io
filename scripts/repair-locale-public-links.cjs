#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = process.cwd();
const catalogue = JSON.parse(fs.readFileSync(path.join(ROOT, 'config/language-catalogue.json'), 'utf8'));
const locales = catalogue.locales.map(locale => locale.code).filter(code => code !== catalogue.defaultLocale);
const write = process.argv.includes('--write');
const check = process.argv.includes('--check');

const slugRepairs = [
  ['ahi-calculator-apnea-hypopnea-', 'ahi-calculator-apnea-hypopnea-index.html'],
  ['bai-calculator-body-adiposity-', 'bai-calculator-body-adiposity-index.html'],
  ['ffmi-calculator-fat-free-mass-', 'ffmi-calculator-fat-free-mass-index.html']
];

function repairFile(file) {
  const original = fs.readFileSync(file, 'utf8');
  let next = original;
  let replacements = 0;
  next = next.replace(/href=(["'])payment-test\.html\1/gi, () => {
    replacements++;
    return 'href="/calculator/payment-test.html"';
  });

  const prefixes = ['', ...locales.map(code => '/' + code)];
  for (const [brokenSlug, fullSlug] of slugRepairs) {
    for (const prefix of prefixes) {
      const brokenUrl = 'https://friendlycalculator.in' + prefix + '/calculators/' + brokenSlug;
      const fullUrl = 'https://friendlycalculator.in' + prefix + '/calculators/' + fullSlug;
      for (const quote of ['"', "'"]) {
        const oldUrl = quote + brokenUrl + quote;
        const newUrl = quote + fullUrl + quote;
        const count = next.split(oldUrl).length - 1;
        if (count) {
          replacements += count;
          next = next.split(oldUrl).join(newUrl);
        }
      }
      const brokenPath = prefix + '/calculators/' + brokenSlug;
      const fullPath = prefix + '/calculators/' + fullSlug;
      for (const quote of ['"', "'"]) {
        const oldValue = quote + brokenPath + quote;
        const newValue = quote + fullPath + quote;
        const count = next.split(oldValue).length - 1;
        if (count) {
          replacements += count;
          next = next.split(oldValue).join(newValue);
        }
      }
    }
  }
  return { original, next, replacements };
}

const files = new Set(['calculator/business.html']);
for (const locale of locales) {
  files.add(locale + '/calculator/business.html');
  for (const [, fullSlug] of slugRepairs) files.add(locale + '/calculators/' + fullSlug);
}
const stats = { filesChecked: 0, filesChanged: 0, replacements: 0, missingFiles: [] };
for (const relative of [...files].sort()) {
  const file = path.join(ROOT, relative);
  if (!fs.existsSync(file)) {
    if (relative.endsWith('/calculator/business.html') || relative === 'calculator/business.html') stats.missingFiles.push(relative);
    continue;
  }
  stats.filesChecked++;
  const result = repairFile(file);
  if (result.next !== result.original) {
    stats.filesChanged++;
    stats.replacements += result.replacements;
    if (write) fs.writeFileSync(file, result.next);
  }
}
console.log('Locale public-route repair: ' + JSON.stringify(stats));
if (check && stats.filesChanged > 0) {
  console.error('Locale public-route repairs are still required. Run with --write.');
  process.exitCode = 1;
}
