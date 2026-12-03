const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

const posts = [
  {
    file: 'blog/daily/2026-11-30-morning.html',
    canonical: 'https://friendlycalculator.in/blog/daily/2026-11-30-morning.html',
    date: '2026-11-30',
    required: ['MoneyHelper', 'FCA Handbook', '£180,000', '£12,337.95', 'AI-assisted article; not independently reviewed by a human editor']
  },
  {
    file: 'blog/daily/2026-11-30-evening.html',
    canonical: 'https://friendlycalculator.in/blog/daily/2026-11-30-evening.html',
    date: '2026-11-30',
    required: ['1.609344', '0.621371192237334', '3.106856', 'NIST Handbook 44 (2026)', 'AI-assisted article; not independently reviewed by a human editor']
  },
  {
    file: 'blog/daily/2026-12-01-morning.html',
    canonical: 'https://friendlycalculator.in/blog/daily/2026-12-01-morning.html',
    date: '2026-12-01',
    required: ['₹30,000', '₹1,200', '₹150', 'working days', 'AI-assisted article; not independently reviewed by a human editor']
  },
  {
    file: 'blog/daily/2026-12-01-evening.html',
    canonical: 'https://friendlycalculator.in/blog/daily/2026-12-01-evening.html',
    date: '2026-12-01',
    required: ['2.7182818285', '0.3678794412', 'NIST Digital Library of Mathematical Functions', 'AI-assisted article; not independently reviewed by a human editor']
  }
];

test('daily editorial posts have unique metadata, one H1 and transparent disclosures', () => {
  const titles = [];
  for (const post of posts) {
    const html = read(post.file);
    const title = html.match(/<title>([^<]+)<\/title>/i)?.[1]?.trim();
    assert.ok(title, post.file + ' has a title');
    titles.push(title);
    assert.match(html, /<meta name="description" content="[^"]{80,160}">/i, post.file + ' has a concise description');
    assert.ok(html.includes('<link rel="canonical" href="' + post.canonical + '">'), post.file + ' has a self-canonical');
    assert.equal((html.match(/<h1\b/gi) || []).length, 1, post.file + ' has exactly one H1');
    assert.match(html, /"@type":"Article"/, post.file + ' has Article structured data');
    assert.match(html, /<meta name="twitter:image:alt" content="[^"]+">/i, post.file + ' has descriptive Twitter image alt text');
    assert.ok(html.includes('"datePublished":"' + post.date + '"'), post.file + ' has a publication date');
    assert.ok(html.includes('"dateModified":"' + post.date + '"'), post.file + ' has an update date');
    assert.match(html, /AI-assisted article; not independently reviewed by a human editor/);
    for (const phrase of post.required) {
      assert.ok(html.includes(phrase), post.file + ' contains required source/example/disclosure text: ' + phrase);
    }
  }
  assert.equal(new Set(titles).size, titles.length, 'the two daily posts have distinct titles');
});

test('daily guides and e^x calculator use the shared production-host analytics gate', () => {
  const pages = [
    'blog/daily/2026-12-01-morning.html',
    'blog/daily/2026-12-01-evening.html',
    'calculators/e-calculator-ex-e-raised-to-power-of-x.html'
  ];
  for (const file of pages) {
    const html = read(file);
    assert.ok(html.includes('/assets/site-shell.js'), file + ' loads the shared site shell');
    assert.ok(!html.includes('googletagmanager.com/gtag/js?id=G-QVWQSEDRGL'), file + ' does not load GA4 outside the shared host gate');
    assert.ok(!html.includes("gtag('config','G-QVWQSEDRGL')"), file + ' does not configure GA4 locally');
  }
  const shell = read('assets/site-shell.js');
  assert.ok(shell.includes("isProductionAnalyticsHost=['friendlycalculator.in','www.friendlycalculator.in'].includes"));
  assert.ok(shell.includes('if(isProductionAnalyticsHost'));
});

test('homepage and directory explain their different catalogue scopes', () => {
  const home = read('index.html');
  const directory = read('calculator/site-directory.html');
  const total = require('../scripts/sync-calculator-counts.cjs').catalogueCount();
  assert.ok(home.includes('Total catalogue: ') && home.includes(' entries.'));
  assert.ok(directory.includes(`This searchable directory includes all ${total.toLocaleString('en-US')} verified calculator pages in the catalog:`));
  assert.ok(directory.includes(`Showing all ${total.toLocaleString('en-US')} catalog calculators`));
  assert.ok(directory.includes('category-listed pages plus'));
  assert.ok(!directory.includes('Browse the complete Friendly Calculator catalogue by topic.'));
});

test('distance converter is indexable, validates non-negative input and explains its factor', () => {
  const html = read('calculators/distance-converter.html');
  const additions = JSON.parse(read('assets/calculator-search-index-additions.json'));
  const entry = additions.find(item => item.url === '/calculators/distance-converter.html');
  assert.ok(entry && entry.keywords.includes('distance converter'), 'search index includes the directory page-name phrase');
  const directory = read('calculator/site-directory.html');
  const card = directory.match(/<a class="card" href="\/calculators\/distance-converter\.html" data-search="([^"]+)"/);
  assert.ok(card && card[1].includes('distance converter'), 'directory search data contains the phrase users type');
  assert.match(html, /<meta name="robots" content="index,follow/i);
  assert.doesNotMatch(html, /<meta\b[^>]*name=["']robots["'][^>]*noindex/i);
  assert.match(html, /0\.621371192237334/);
  assert.match(html, /NIST Handbook 44 \(2026\)/);
  assert.match(html, /NIST\.HB\.44-2026\.pdf/);
  assert.match(html, /<meta name="twitter:image:alt" content="[^"]+">/i);
  assert.match(html, /min="0"/);
  assert.match(html, /x < 0|x<0/);
  assert.equal((html.match(/<h1\b/gi) || []).length, 1);
});

test('calculator pages and blog index discover both daily guides', () => {
  const index = read('blog/index.html');
  assert.match(index, /daily\/2026-11-30-morning\.html/);
  assert.match(index, /daily\/2026-11-30-evening\.html/);
  assert.match(index, /daily\/2026-12-01-morning\.html/);
  assert.match(index, /daily\/2026-12-01-evening\.html/);
  const salary = read('calculators/salary-calculator.html');
  assert.match(salary, /daily\/2026-12-01-morning\.html/);
  const exponential = read('calculators/e-calculator-ex-e-raised-to-power-of-x.html');
  assert.match(exponential, /daily\/2026-12-01-evening\.html/);
  const mortgage = read('international/uk-mortgage-overpayment-calculator.html');
  assert.match(mortgage, /daily\/2026-11-30-morning\.html/);
  const distance = read('calculators/distance-converter.html');
  assert.match(distance, /daily\/2026-11-30-evening\.html/);
});

test('every published mortgage table value matches the calculator model', () => {
  const calculator = require('../assets/uk-mortgage-overpayment-calculator.js');
  const html = read('blog/daily/2026-11-30-morning.html');
  const base = { principal: 180000, annualRate: 4.25, termYears: 18 };
  const monthlyText = html.match(/scheduled payment is about £([\d,]+\.\d{2}) per month/i);
  assert.ok(monthlyText, 'article states the scheduled monthly payment');
  const noOverpayment = calculator.compare({ ...base, extraMonthly: 0, oneTime: 0 });
  const parseMoney = value => Number(value.replace(/[£,]/g, ''));
  const parseMonths = value => {
    const years = Number((value.match(/(\d+)\s+years?/) || [])[1] || 0);
    const months = Number((value.match(/(\d+)\s+months?/) || [])[1] || 0);
    return years * 12 + months;
  };
  assert.ok(Math.abs(parseMoney(monthlyText[1]) - noOverpayment.scheduledMonthlyPayment) < 0.01);

  const cases = [
    { label: 'No overpayment', extraMonthly: 0, oneTime: 0 },
    { label: '£100 extra each month', extraMonthly: 100, oneTime: 0 },
    { label: '£3,000 one-off payment', extraMonthly: 0, oneTime: 3000 },
    { label: '£100 monthly extra plus £3,000 one-off', extraMonthly: 100, oneTime: 3000 }
  ];
  const tableHeader = html.match(/<thead><tr>([\s\S]*?)<\/tr><\/thead>/i);
  assert.ok(tableHeader, 'article includes a labelled scenario table');
  const headerLabels = [...tableHeader[1].matchAll(/<th[^>]*>([^<]+)<\/th>/gi)].map(match => match[1].trim());
  assert.deepEqual(headerLabels, ['Scenario', 'Estimated payoff time', 'Total interest', 'Interest saved vs no overpayment'], 'published columns match the model fields');
  const rows = [...html.matchAll(/<tr><th scope="row">([^<]+)<\/th><td>([^<]+)<\/td><td>£([\d,]+\.\d{2})<\/td><td>£([\d,]+\.\d{2})<\/td><\/tr>/g)];
  assert.equal(rows.length, cases.length, 'article publishes all four modelled scenarios');

  for (let i = 0; i < cases.length; i++) {
    const row = rows[i];
    const scenario = cases[i];
    assert.equal(row[1], scenario.label, 'article scenario label matches its model input');
    const result = calculator.compare({ ...base, extraMonthly: scenario.extraMonthly, oneTime: scenario.oneTime });
    assert.equal(parseMonths(row[2]), result.monthsWithOverpayment, scenario.label + ' payoff duration matches');
    assert.ok(Math.abs(parseMoney(row[3]) - result.interestWithOverpayment) < 0.01, scenario.label + ' total interest matches');
    assert.ok(Math.abs(parseMoney(row[4]) - result.interestSaved) < 0.01, scenario.label + ' interest saved matches');
  }
});
test('e^x calculator is indexable and uses one fixed base with a real exponent input', () => {
  const html = read('calculators/e-calculator-ex-e-raised-to-power-of-x.html');
  assert.match(html, /<meta name="robots" content="index,follow/);
  assert.doesNotMatch(html, /name="robots" content="[^"]*noindex/i);
  assert.match(html, /<link rel="canonical" href="https:\/\/friendlycalculator\.in\/calculators\/e-calculator-ex-e-raised-to-power-of-x\.html">/);
  assert.match(html, /data-fc-native-calculator/);
  assert.match(html, /id="x-value"/);
  assert.match(html, /Math\.exp\(x\)/);
  assert.doesNotMatch(html, /base\^exponent|Base<input|Exponent<input/);
  assert.equal((html.match(/<h1\b/gi) || []).length, 1);
  assert.match(html, /NIST Digital Library of Mathematical Functions/);
});

test('generated sitemap contains the new indexable editorial and calculator URLs', () => {
  const sitemap = read('sitemap.xml');
  for (const url of [
    'https://friendlycalculator.in/blog/daily/2026-11-30-morning.html',
    'https://friendlycalculator.in/blog/daily/2026-11-30-evening.html',
    'https://friendlycalculator.in/blog/daily/2026-12-01-morning.html',
    'https://friendlycalculator.in/blog/daily/2026-12-01-evening.html',
    'https://friendlycalculator.in/calculators/e-calculator-ex-e-raised-to-power-of-x.html',
    'https://friendlycalculator.in/calculators/distance-converter.html'
  ]) {
    assert.ok(sitemap.includes('<loc>' + url + '</loc>'), 'sitemap includes ' + url);
  }
});

test('4 December editorial drafts are quality-checked but remain noindex and undiscoverable', () => {
  const drafts = [
    {
      file: 'blog/daily/2026-12-04-morning.html',
      url: 'https://friendlycalculator.in/blog/daily/2026-12-04-morning.html',
      required: ['26', '24', '$52,000', '$48,000', 'Paycheck Calculator', 'Publication 15-T (2026)']
    },
    {
      file: 'blog/daily/2026-12-04-evening.html',
      url: 'https://friendlycalculator.in/blog/daily/2026-12-04-evening.html',
      required: ['₹1,00,000', '₹40,000', 'IAS 7', 'operating, investing and financing', 'cash-conversion-cycle-explained.html']
    }
  ];
  const sitemap = read('sitemap.xml');
  const blogIndex = read('blog/index.html');
  const titles = [];
  for (const draft of drafts) {
    const html = read(draft.file);
    const title = html.match(/<title>([^<]+)<\/title>/i)?.[1]?.trim();
    assert.ok(title, draft.file + ' has a title');
    titles.push(title);
    assert.match(html, /<meta name="description" content="[^"]{80,160}">/i);
    assert.ok(html.includes('<meta name="robots" content="noindex,follow">'));
    assert.ok(html.includes('<link rel="canonical" href="' + draft.url + '">'));
    assert.equal((html.match(/<h1\b/gi) || []).length, 1);
    assert.match(html, /AI-assisted article; not independently reviewed by a human editor/);
    assert.match(html, /"@type":"Article"/);
    assert.match(html, /"@type":"BreadcrumbList"/);
    assert.match(html, /"@type":"FAQPage"/);
    assert.match(html, /twitter:image:alt/);
    assert.ok(html.includes('"datePublished":"2026-12-04"'));
    const jsonLd = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    assert.ok(jsonLd.length >= 3, draft.file + ' has Article, Breadcrumb and FAQ structured data');
    for (const block of jsonLd) assert.doesNotThrow(() => JSON.parse(block[1]), draft.file + ' has valid JSON-LD');
    for (const phrase of draft.required) assert.ok(html.includes(phrase), draft.file + ' includes ' + phrase);
    assert.ok(!sitemap.includes('<loc>' + draft.url + '</loc>'), draft.file + ' is excluded from sitemap while draft');
    assert.ok(!blogIndex.includes(draft.url), draft.file + ' is not linked from the public blog index while draft');
    assert.ok(!html.includes('googletagmanager.com/gtag/js'), draft.file + ' does not load a local GA4 tag');
  }
  assert.equal(new Set(titles).size, titles.length, 'the two daily drafts have unique titles');
  assert.equal(2000 * 26, 52000);
  assert.equal(2000 * 24, 48000);
  assert.equal(Math.round((52000 / 12) * 100) / 100, 4333.33);
  assert.equal(120000 - 80000, 40000);
  assert.equal(100000 + 10000 - 80000 + 10000, 40000);
});
