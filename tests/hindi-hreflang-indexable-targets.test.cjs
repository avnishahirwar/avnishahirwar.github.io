const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const origin = 'https://friendlycalculator.in';
const slugs = [
  'age-calculator', 'bike-loan-calculator', 'bmi-calculator',
  'break-even-calculator', 'business-loan-emi-calculator',
  'date-difference-calculator', 'discount-calculator', 'fuel-cost-calculator',
  'gold-loan-calculator', 'home-loan-emi-calculator', 'percentage-calculator',
  'profit-loss-calculator', 'simple-interest-calculator', 'scientific-calculator',
  'cagr-calculator', 'compound-interest-calculator', 'inflation-calculator',
  'lumpsum-investment-calculator', 'swp-calculator', 'dividend-yield-calculator',
  'loan-emi-calculator', 'car-loan-calculator', 'personal-loan-eligibility-calculator',
  'sip-calculator', 'fd-calculator', 'rd-calculator', 'ppf-calculator',
  'gst-calculator', 'income-tax-calculator'
];
function attrs(tag) {
  const out = {};
  for (const match of tag.matchAll(/\s+([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)) {
    out[match[1].toLowerCase()] = match[2] ?? match[3] ?? match[4] ?? '';
  }
  return out;
}
function normalizeRoute(route) {
  route = decodeURIComponent(route || '/');
  if (route.endsWith('index.html')) route = route.slice(0, -'index.html'.length);
  if (!route.startsWith('/')) route = '/' + route;
  return route || '/';
}
function resolveTarget(href) {
  const url = new URL(href, origin);
  assert.equal(url.origin, origin, `alternate ${href} must stay on the canonical site`);
  assert.equal(url.search, '', `alternate ${href} must not have a query`);
  assert.equal(url.hash, '', `alternate ${href} must not have a fragment`);
  let relative = decodeURIComponent(url.pathname).replace(/^\//, '');
  if (!relative) relative = 'index.html';
  else if (relative.endsWith('/')) relative += 'index.html';
  const file = path.join(root, relative);
  assert.ok(file.startsWith(root + path.sep), `alternate ${href} must resolve inside the repository`);
  assert.ok(fs.existsSync(file), `alternate ${href} must exist`);
  return { url, file, html: fs.readFileSync(file, 'utf8') };
}
function isNoindex(html) {
  return [...html.matchAll(/<meta\b[^>]*>/gi)].some(match => {
    const a = attrs(match[0]);
    return ['robots', 'googlebot'].includes((a.name || '').toLowerCase()) && /\bnoindex\b/i.test(a.content || '');
  });
}
function normalizedPath(url) { return normalizeRoute(new URL(url, origin).pathname); }

test('published Hindi calculator hreflang alternates point only to indexable self-canonical pages in the stated language', () => {
  for (const slug of slugs) {
    const relative = `hi/calculators/${slug}.html`;
    const html = fs.readFileSync(path.join(root, relative), 'utf8');
    const head = html.slice(0, html.toLowerCase().indexOf('</head>'));
    const links = [...head.matchAll(/<link\b[^>]*>/gi)].map(match => attrs(match[0]))
      .filter(a => (a.rel || '').toLowerCase().split(/\s+/).includes('alternate'));
    assert.ok(links.length > 0, `${slug} must have hreflang alternates`);
    for (const link of links) {
      assert.ok(link.hreflang && link.href, `${slug} alternate must have hreflang and href`);
      const target = resolveTarget(link.href);
      assert.equal(isNoindex(target.html), false, `${slug} ${link.hreflang} alternate must not point to a noindex page`);
      const canonicalTag = [...target.html.matchAll(/<link\b[^>]*>/gi)].map(match => attrs(match[0]))
        .find(a => (a.rel || '').toLowerCase().split(/\s+/).includes('canonical'));
      assert.ok(canonicalTag?.href, `${slug} ${link.hreflang} target must have a canonical`);
      assert.equal(normalizedPath(canonicalTag.href), normalizedPath(link.href), `${slug} ${link.hreflang} target must be self-canonical`);
      if (link.hreflang.toLowerCase() !== 'x-default') {
        const lang = (target.html.match(/<html\b[^>]*\blang=["']([^"']+)["']/i) || [])[1] || '';
        assert.equal(lang.toLowerCase().split('-')[0], link.hreflang.toLowerCase().split('-')[0], `${slug} hreflang must match target lang`);
      }
    }
  }
});
