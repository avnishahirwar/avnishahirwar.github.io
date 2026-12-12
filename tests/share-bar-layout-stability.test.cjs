'use strict';

const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('GPA and Salary Breakup pages reserve the share-bar slot in initial HTML', () => {
  for (const file of [
    'calculators/gpa-calculator-pakistan.html',
    'calculators/salary-breakup-calculator.html'
  ]) {
    const html = read(file);
    assert.match(html, /<h1>[\s\S]*?<\/h1><div id="fc-share-bar-slot" class="fc-share-bar-slot"><\/div>/,
      file + ' must reserve the share-bar space before deferred scripts run');
  }
});

test('shared shell mounts the share bar into a pre-rendered slot when one exists', () => {
  const shell = read('assets/site-shell.js');
  assert.match(shell, /const slot=document\.getElementById\("fc-share-bar-slot"\);if\(slot\)\{slot\.appendChild\(bar\)\}/);
  assert.match(shell, /else if\(h1&&h1\.parentNode\)\{h1\.parentNode\.insertBefore\(bar,h1\.nextSibling\)\}/,
    'legacy pages without a reserved slot retain their existing share-bar behavior');
});

test('reserved share-bar slot has stable responsive geometry', () => {
  const css = read('assets/site-shell.css');
  assert.match(css, /#fc-share-bar-slot\{display:flex;align-items:center;min-height:42px\}/);
  assert.match(css, /#fc-share-bar-slot \.fc-share-bar\{margin:0\}/);
  assert.match(css, /@media\(max-width:420px\)\{#fc-share-bar-slot \.fc-share-bar/);
});

test('homepage category directory link meets the WCAG minimum target size check', () => {
  const html = read('index.html');
  assert.match(html, /home-category-directory-link\{display:inline-flex;align-items:center;min-height:24px/);
});
