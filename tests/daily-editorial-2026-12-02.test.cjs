const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const origin = 'https://friendlycalculator.in';
const morningPath = 'blog/daily/2026-12-02-morning.html';
const eveningPath = 'blog/daily/2026-12-02-evening.html';
const creditPath = 'calculators/credit-utilization-calculator.html';
const blogIndex = fs.readFileSync(path.join(root, 'blog/index.html'), 'utf8');
const robots = fs.readFileSync(path.join(root, 'robots.txt'), 'utf8');
const sitemap = fs.readFileSync(path.join(root, 'sitemap-daily-2026-12-02.xml'), 'utf8');
const mainSitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
const credit = fs.readFileSync(path.join(root, creditPath), 'utf8');
const extra = fs.readFileSync(path.join(root, 'assets/extra-calculators.js'), 'utf8');
const workflow = fs.readFileSync(path.join(root, '.github/workflows/generate-sitemaps.yml'), 'utf8');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}
function assertArticle(relativePath, expectedCanonical, expectedHeadline) {
  const html = read(relativePath);
  assert.match(html, /<meta name="robots" content="index,follow,max-image-preview:large">/);
  assert.ok(html.includes('<link rel="canonical" href="' + expectedCanonical + '">'));
  assert.match(html, /<title>[^<]+<\/title>/);
  assert.match(html, /<meta name="description" content="[^"]{80,200}">/);
  assert.equal((html.match(/<h1\b/g) || []).length, 1, 'article must have exactly one H1');
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"datePublished":"2026-12-02"/);
  assert.match(html, /"dateModified":"2026-12-02"/);
  assert.match(html, /Friendly Calculator Editorial Team/);
  assert.match(html, /AI-assisted article; not independently reviewed by a human editor/);
  assert.ok(html.includes(expectedHeadline));
  return html;
}
test('two distinct 2 December editorial posts are indexable and complete', () => {
  const morning = assertArticle(morningPath, origin + '/' + morningPath, 'Credit Utilization Ratio: Formula, Example &amp; Limits');
  const evening = assertArticle(eveningPath, origin + '/' + eveningPath, 'Indian Numbering System: Lakhs, Crores, Millions &amp; Billions');
  assert.notEqual((morning.match(/<link rel="canonical" href="([^"]+)"/) || [])[1], (evening.match(/<link rel="canonical" href="([^"]+)"/) || [])[1]);
  assert.match(morning, /credit-utilization-calculator\.html/);
  assert.match(morning, /cibil-score-products-brochure26\.pdf/);
  assert.match(morning, /does not recommend obtaining or using credit/);
  assert.match(evening, /number-to-words-indian-format\.html/);
  assert.match(evening, /1 million equals ten lakh/i);
  assert.match(evening, /1 billion is one hundred crore/i);
  assert.equal((blogIndex.match(/data-daily-post="2026-12-02-/g) || []).length, 2);
  assert.ok(blogIndex.includes('/' + morningPath));
  assert.ok(blogIndex.includes('/' + eveningPath));
});
test('credit utilization calculator is indexable, sourced, and validates non-negative inputs', () => {
  assert.match(credit, /<meta name="robots" content="index,follow,max-image-preview:large">/);
  assert.doesNotMatch(credit, /name="robots" content="noindex/i);
  assert.match(credit, /"@type":"WebApplication"/);
  assert.match(credit, /"@type":"FAQPage"/);
  assert.match(credit, /current outstanding balance/);
  assert.match(credit, /credit limit/);
  assert.match(credit, /cibil-score-products-brochure26\.pdf/);
  assert.match(credit, /2026-12-02-morning\.html/);
  assert.ok(extra.includes("if(!(v.limit>0)||!(v.balance>=0)||!Number.isFinite(v.limit)||!Number.isFinite(v.balance)"));
  assert.ok(extra.includes("const ratio=v.balance/v.limit*100"));
});
test('daily sitemap and robots expose exactly the two new guides and the updated calculator', () => {
  assert.match(sitemap, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
  assert.deepEqual(urls, [origin + '/' + morningPath, origin + '/' + eveningPath, origin + '/' + creditPath]);
  assert.ok(robots.includes('Sitemap: ' + origin + '/sitemap-daily-2026-12-02.xml'));
  assert.match(mainSitemap, /<urlset\s+xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  assert.ok(mainSitemap.includes('<loc>' + origin + '/' + morningPath + '</loc>'));
});
test('sitemap workflow regenerates after the daily bot update and requests Pages deployment', () => {
  assert.ok(workflow.includes('workflow_run:'));
  assert.ok(workflow.includes('Daily official bank-rate refresh'));
  assert.match(workflow, /pages:\s*write/);
  assert.ok(workflow.includes('pages/builds'));
});
