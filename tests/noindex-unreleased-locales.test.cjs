'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {processLocalePages, hasNoindex} = require('../scripts/noindex-unreleased-locales.cjs');

test('unreleased language folders are noindexed without deleting page content', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fc-unreleased-locales-'));
  try {
    const write = (relative, html) => {
      const file = path.join(root, relative);
      fs.mkdirSync(path.dirname(file), {recursive: true});
      fs.writeFileSync(file, html);
      return file;
    };
    const spanish = write('es/index.html', '<!doctype html><html lang="es"><head><title>Inicio</title><link rel="alternate" hreflang="en" href="https://friendlycalculator.in/"></head><body><main>Contenido de prueba</main></body></html>');
    const hindi = write('hi/index.html', '<!doctype html><html lang="hi"><head><title>होम</title></head><body><main>परीक्षण सामग्री</main></body></html>');
    const report = processLocalePages(root, [
      {code: 'en', status: 'available'},
      {code: 'hi', status: 'available'},
      {code: 'es', status: 'planned'}
    ]);
    const esHtml = fs.readFileSync(spanish, 'utf8');
    const hiHtml = fs.readFileSync(hindi, 'utf8');
    assert.equal(report.scanned, 1);
    assert.equal(report.updated, 1);
    assert.equal(hasNoindex(esHtml), true);
    assert.match(esHtml, /Contenido de prueba/);
    assert.doesNotMatch(esHtml, /hreflang=/i);
    assert.equal(hasNoindex(hiHtml), false);
    assert.match(hiHtml, /परीक्षण सामग्री/);
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});
