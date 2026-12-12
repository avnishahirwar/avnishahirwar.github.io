'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '../calculators/gpa-calculator-pakistan.html'), 'utf8');

test('Pakistan GPA calculator renders the shared header in initial HTML', () => {
  const bodyStart = html.indexOf('<body>');
  const mainStart = html.indexOf('<main>');
  const headerStart = html.indexOf('<header class="fc-global-header">');
  const headerEnd = html.indexOf('</header>', headerStart);
  assert.ok(headerStart > bodyStart && headerEnd > headerStart && headerEnd < mainStart,
    'shared header must exist before main content in initial HTML');
  assert.match(html, /href="\/assets\/site-search\.css\?v=1"/);
  assert.match(html, /src="\/assets\/site-shell\.js\?v=[^"]+"/);
});

test('Pakistan GPA calculator keeps its existing route and indexable metadata', () => {
  assert.match(html, /<title>GPA Calculator Pakistan \| Friendly Calculator<\/title>/);
  assert.match(html, /rel="canonical" href="https:\/\/friendlycalculator\.in\/calculators\/gpa-calculator-pakistan\.html"/);
  assert.match(html, /<meta name="robots" content="index,follow"/);
  assert.match(html, /id="calc-form"/);
  assert.match(html, /id="result"/);
});
