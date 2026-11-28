'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const dailyDir = path.join(root, 'blog', 'daily');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

function wordCount(html) {
  return html
    .replace(/<(script|style|svg|noscript)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z0-9#]+;/gi, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
}

function assertArticle(relativePath, canonical, calculatorPath) {
  const html = read(relativePath);
  assert.match(html, /<title>[^<]{20,80}<\/title>/i, relativePath + ': title');
  assert.match(html, /<meta name="description" content="[^"]{80,170}"/i, relativePath + ': description');
  assert.match(html, /<meta name="robots" content="index,follow,max-image-preview:large"/i, relativePath + ': indexable');
  assert.ok(html.includes('<link rel="canonical" href="' + canonical + '">'), relativePath + ': canonical');
  assert.equal((html.match(/<h1\b/gi) || []).length, 1, relativePath + ': exactly one H1');
  assert.match(html, /"@type":"Article"/, relativePath + ': Article schema');
  assert.match(html, /"@type":"BreadcrumbList"/, relativePath + ': BreadcrumbList schema');
  assert.match(html, /datePublished":"2026-11-29"/, relativePath + ': publication date');
  assert.match(html, /dateModified":"2026-11-29"/, relativePath + ': update date');
  assert.match(html, /AI-assisted article; not independently reviewed by a human editor/i, relativePath + ': editorial disclosure');
  assert.ok(html.includes('href="' + calculatorPath + '"'), relativePath + ': contextual calculator link');
  assert.ok(wordCount(html) >= 350, relativePath + ': substantive article body');
  assert.ok(html.includes('https://friendlycalculator.in/og-friendly-calculator.png'), relativePath + ': verified social image');
}

test('29 November editorial batch contains exactly two distinct posts', () => {
  const actual = fs.readdirSync(dailyDir)
    .filter(name => name.startsWith('2026-11-29-') && name.endsWith('.html'))
    .sort();
  assert.deepEqual(actual, [
    '2026-11-29-frequency-to-wavelength.html',
    '2026-11-29-graphing-calculator-guide.html'
  ]);
});

test('frequency-to-wavelength article has unique metadata, sources and worked example', () => {
  const file = 'blog/daily/2026-11-29-frequency-to-wavelength.html';
  assertArticle(file, 'https://friendlycalculator.in/blog/daily/2026-11-29-frequency-to-wavelength.html', '/calculators/frequency-to-wavelength-calculator.html');
  const html = read(file);
  assert.match(html, /299,792,458/);
  assert.match(html, /2\.99792458/);
  assert.match(html, /physics\.nist\.gov/);
  assert.match(html, /openstax\.org/);
});

test('graphing article has a correct worked table and source links', () => {
  const file = 'blog/daily/2026-11-29-graphing-calculator-guide.html';
  assertArticle(file, 'https://friendlycalculator.in/blog/daily/2026-11-29-graphing-calculator-guide.html', '/calculators/graphing-calculator.html');
  const html = read(file);
  assert.match(html, /\(−2\)² − 4/);
  assert.match(html, /\(−1\)² − 4/);
  assert.match(html, /\(2\)² − 4/);
  assert.match(html, /\[−4, ∞\)/);
  assert.match(html, /openstax\.org/);
});

test('frequency calculator is indexable only after substantive, source-backed content is present', () => {
  const html = read('calculators/frequency-to-wavelength-calculator.html');
  assert.doesNotMatch(html, /<meta name="robots" content="noindex/i);
  assert.match(html, /<meta name="robots" content="index,follow,max-image-preview:large"/i);
  assert.ok(wordCount(html) >= 350, 'calculator page needs substantive main content');
  assert.match(html, /Preset field is input-only/i);
  assert.match(html, /299,792,458/);
  assert.match(html, /2\.99792458/);
  assert.match(html, /https:\/\/physics\.nist\.gov\/cuu\/Constants\/Value\/c\.html/);
});

test('frequency calculator equations solve wavelength, frequency and wave speed correctly', () => {
  const html = read('calculators/frequency-to-wavelength-calculator.html');
  const match = html.match(/window\.FC_EQUATION_CONFIG\s*=\s*("(?:\\.|[^"\\])*")/);
  assert.ok(match, 'equation configuration is present');
  const config = JSON.parse(JSON.parse(match[1]));
  const engine = require('../assets/generated-equation-calculator.js');
  const equations = engine.prepare(config);

  const wavelength = engine.solve(equations, {
    wave_velocity: 299792458,
    wave_frequency: 100000000,
    preset: 0
  }).derived.wavelength;
  assert.ok(Math.abs(wavelength - 2.99792458) < 1e-9);

  const frequency = engine.solve(equations, {
    wave_velocity: 299792458,
    wavelength: 2.99792458,
    preset: 0
  }).derived.wave_frequency;
  assert.ok(Math.abs(frequency - 100000000) < 1e-5);

  const speed = engine.solve(equations, {
    wavelength: 2.99792458,
    wave_frequency: 100000000,
    preset: 0
  }).derived.wave_velocity;
  assert.ok(Math.abs(speed - 299792458) < 1e-6);
});

test('blog index links to both 29 November posts without removing existing entries', () => {
  const html = read('blog/index.html');
  assert.ok(html.includes('/blog/daily/2026-11-26-morning.html'), 'preserve the existing 26 November post');
  assert.ok(html.includes('/blog/daily/2026-11-29-frequency-to-wavelength.html'));
  assert.ok(html.includes('/blog/daily/2026-11-29-graphing-calculator-guide.html'));
  assert.match(html, /data-daily-post="2026-11-29-frequency-to-wavelength"/);
  assert.match(html, /data-daily-post="2026-11-29-graphing-calculator-guide"/);
});
