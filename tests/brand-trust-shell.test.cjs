'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const shell = fs.readFileSync(path.join(ROOT, 'assets/site-shell.js'), 'utf8');
const css = fs.readFileSync(path.join(ROOT, 'assets/site-shell.css'), 'utf8');
const TAGLINE = 'Free tools. Clear calculations.';
const TRUST = 'Current calculators are free to use without a subscription. Results depend on inputs and stated assumptions; verify important decisions.';

test('shared header and footer use the same concise, factual brand promise', () => {
  assert.ok(shell.includes('aria-label="FRIENDLY CALCULATOR Free tools. Clear calculations. Friendly Calculator home"'));
  assert.ok(shell.includes('<small>Free tools. Clear calculations.</small>'), 'Header must visibly show the brand promise');
  assert.ok(shell.includes('<small class="fc-footer-tagline">' + TAGLINE + '</small>'), 'Footer must repeat the exact header promise');
  assert.ok(shell.includes('<small class="fc-trust-note">' + TRUST + '</small>'), 'Footer must explain free access and result limitations');
  assert.ok(shell.includes('Methodology') && shell.includes('Disclaimer') && shell.includes('Privacy') && shell.includes('Contact'), 'Shared footer must retain clear trust and contact routes');
});

test('shared brand marks have one size and the trust note has readable footer styling', () => {
  assert.ok(css.includes('.fc-brand-mark,.fc-footer-mark{width:34px;height:34px;flex:0 0 34px;object-fit:contain}'));
  assert.ok(css.includes('.fc-global-footer .fc-trust-note{display:block;max-width:42rem;margin-top:6px;color:#bdc9d4;font-size:.78rem;line-height:1.45}'));
});

test('representative public page archetypes all load the common shell and canonical logo asset', () => {
  assert.ok(shell.includes('/assets/friendly-calculator-logo.svg'), 'Shared header/footer must inject the canonical brand mark');
  const pages = [
    'index.html',
    'calculators/loan-emi-calculator.html',
    'news/index.html',
    'news/official-updates.html',
    'calculator/ethics-policy.html',
    'calculator/about.html',
  ];
  for (const relative of pages) {
    const html = fs.readFileSync(path.join(ROOT, relative), 'utf8');
    assert.match(html, /site-shell\.css/, relative + ' must load the shared design tokens and chrome styles');
    assert.match(html, /site-shell\.js/, relative + ' must load the shared header/footer');
  }
});
