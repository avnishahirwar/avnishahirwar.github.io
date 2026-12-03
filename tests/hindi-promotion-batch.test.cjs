const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const origin = 'https://friendlycalculator.in';
const slugs = [
  'age-calculator', 'bike-loan-calculator', 'bmi-calculator',
  'break-even-calculator', 'business-loan-emi-calculator',
  'date-difference-calculator', 'discount-calculator', 'fuel-cost-calculator',
  'gold-loan-calculator', 'home-loan-emi-calculator', 'percentage-calculator',
  'profit-loss-calculator', 'simple-interest-calculator'
];
function attrs(tag) {
  const out = {};
  for (const match of tag.matchAll(/\s+([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)) {
    out[match[1].toLowerCase()] = match[2] ?? match[3] ?? match[4] ?? '';
  }
  return out;
}
function hasAlternate(html, language, href) {
  return [...html.matchAll(/<link\b[^>]*>/gi)].some(match => {
    const a = attrs(match[0]);
    return (a.rel || '').toLowerCase().split(/\s+/).includes('alternate') &&
      (a.hreflang || '').toLowerCase() === language && a.href === href;
  });
}
function hasCanonical(html, href) {
  return [...html.matchAll(/<link\b[^>]*>/gi)].some(match => {
    const a = attrs(match[0]);
    return (a.rel || '').toLowerCase().split(/\s+/).includes('canonical') && a.href === href;
  });
}
function visitSchema(value, fn) {
  if (Array.isArray(value)) return value.forEach(item => visitSchema(item, fn));
  if (value && typeof value === 'object') {
    fn(value);
    for (const child of Object.values(value)) visitSchema(child, fn);
  }
}

test('the first Hindi release batch is indexable, localized, linked, and represented in the sitemap', () => {
  const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
  for (const slug of slugs) {
    const relative = `hi/calculators/${slug}.html`;
    const html = fs.readFileSync(path.join(root, relative), 'utf8');
    const hindiUrl = `${origin}/${relative}`;
    const englishUrl = `${origin}/calculators/${slug}.html`;
    const title = (html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '';
    const descriptionTag = [...html.matchAll(/<meta\b[^>]*>/gi)].map(m => m[0])
      .find(tag => (attrs(tag).name || '').toLowerCase() === 'description');
    const description = attrs(descriptionTag || '').content || '';

    assert.match(html, /<html\b[^>]*\blang=["']hi["']/i, `${slug} must declare Hindi`);
    assert.match(title, /[\u0900-\u097f]/, `${slug} title must be Hindi`);
    assert.match(description, /[\u0900-\u097f]/, `${slug} description must be Hindi`);
    const robots = [...html.matchAll(/<meta\b[^>]*>/gi)].map(match => attrs(match[0]));
    assert.ok(robots.some(a => ['robots', 'googlebot'].includes((a.name || '').toLowerCase()) && /\bindex\b/i.test(a.content || '') && !/\bnoindex\b/i.test(a.content || '')), `${slug} must have an indexable robots directive`);
    assert.ok(hasCanonical(html, hindiUrl), `${slug} must have a Hindi canonical`);
    assert.match(html, /\/assets\/site-shell\.js(?:[?#"'])/i, `${slug} must load the shared site shell`);
    assert.ok(hasAlternate(html, 'en', englishUrl), `${slug} must link to its English page`);
    assert.ok(hasAlternate(html, 'hi', hindiUrl), `${slug} must self-reference in hreflang`);
    assert.ok(hasAlternate(html, 'x-default', englishUrl), `${slug} must have the English x-default`);
    assert.ok(sitemap.includes(`<loc>${hindiUrl}</loc>`), `${slug} must be listed in sitemap.xml`);
    assert.ok(html.includes('Friendly Calculator'), `${slug} must preserve the exact brand`);

    const jsonLd = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
      .filter(match => /application\/ld\+json/i.test(match[1]));
    for (const match of jsonLd) {
      const data = JSON.parse(match[2]);
      visitSchema(data, object => {
        const types = Array.isArray(object['@type']) ? object['@type'] : [object['@type']];
        if (types.some(type => ['WebApplication', 'SoftwareApplication', 'WebPage', 'FAQPage', 'Article', 'HowTo'].includes(type))) {
          assert.equal(object.inLanguage, 'hi', `${slug} page schema must declare Hindi`);
        }
        for (const key of ['name', 'description', 'text']) {
          const value = object[key];
          if (typeof value === 'string' && /[A-Za-z]{3}/.test(value) && !/[\u0900-\u097f]/.test(value) &&
              value !== 'Friendly Calculator' && !/^https?:\/\//.test(value)) {
            assert.fail(`${slug} contains English-only JSON-LD ${key}: ${value}`);
          }
        }
        for (const key of ['url', '@id']) {
          assert.notEqual(object[key], englishUrl, `${slug} JSON-LD must not point to its English page`);
        }
      });
    }
    for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
      if (/application\/ld\+json/i.test(match[1]) || !match[2].trim()) continue;
      new vm.Script(match[2], { filename: relative + '#inline' });
    }
  }
});
