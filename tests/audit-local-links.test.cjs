'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { auditLocalLinks, resolveLocalTarget } = require('../scripts/audit-local-links.cjs');

function fixture() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'friendly-calculator-link-audit-'));
}
function write(root, relative, content = '') {
  const file = path.join(root, relative);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

test('resolves root, relative and directory-index references without flagging external links', () => {
  const root = fixture();
  try {
    write(root, 'index.html', '<a href="/calculators/">Calculators</a><a href="calculator/about.html">About</a><a href="https://partner.example/">Partner</a><a href="mailto:help@example.com">Email</a><a href="#faq">FAQ</a>');
    write(root, 'calculators/index.html', '<img src="/assets/logo.svg">');
    write(root, 'calculator/about.html');
    write(root, 'assets/logo.svg', '<svg></svg>');

    const result = auditLocalLinks(root);
    assert.equal(result.scannedPages, 3);
    assert.equal(result.broken.length, 0);
    assert.ok(result.inspectedLinks >= 3);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('reports missing same-origin and relative targets with their source page', () => {
  const root = fixture();
  try {
    write(root, 'index.html', '<a href="/missing.html">Missing</a><img src="assets/missing.svg">');
    const result = auditLocalLinks(root);
    assert.equal(result.broken.length, 2);
    assert.deepEqual(result.broken.map(item => item.reference).sort(), ['/missing.html', 'assets/missing.svg']);
    assert.ok(result.broken.every(item => item.page === 'index.html' && item.reason === 'target-not-found'));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('keeps same-origin paths inside the repository root and ignores external protocol-relative URLs', () => {
  const root = fixture();
  try {
    const unsafe = resolveLocalTarget('/%2e%2e/outside.html', 'index.html', root);
    assert.equal(unsafe.invalid, false);
    assert.ok(unsafe.target.startsWith(root + path.sep));
    assert.equal(resolveLocalTarget('//example.org/path', 'index.html', root), null);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
