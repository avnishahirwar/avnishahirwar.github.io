'use strict';
/**
 * Generates two factual pages from the live catalogue so they never go stale:
 *   /calculator/what-we-do.html      - everything Friendly Calculator offers (counts per category,
 *                                      latest additions, platform features)
 *   /calculator/our-commitments.html - what we commit to, stated about ourselves only
 * Counts come from assets/calculator-search-index*.json; nothing is hand-typed.
 * Run: node scripts/build-what-we-do.cjs   (also wired into calculator-tests.yml)
 */
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');
const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
let add = [];
try { add = read('assets/calculator-search-index-additions.json'); if (!Array.isArray(add)) add = add.items || []; } catch (e) {}
// Match the public catalogue count used by the homepage and site directory.
// The raw search index also contains non-canonical, missing and quality-review
// routes; counting those here overstates the number of published calculators.
const { publishedCalculatorEntries } = require('./sync-calculator-counts.cjs');
const all = publishedCalculatorEntries();
const publicUrls = new Set(all.map(e => e.url));

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const nf = n => n.toLocaleString('en-IN');
const byCat = new Map();
for (const e of all) { const c = e.category || 'Other'; if (!byCat.has(c)) byCat.set(c, []); byCat.get(c).push(e); }
const cats = [...byCat.entries()].sort((a, b) => b[1].length - a[1].length);
const total = all.length;
const latest = (add.length ? add.filter(e => e && publicUrls.has(e.url)) : all).slice(-12).reverse();

// Take the shared head/CSS from the existing About page so styling stays identical.
const about = fs.readFileSync(path.join(ROOT, 'calculator/about.html'), 'utf8');
const headEnd = about.indexOf('<section class="doc-hero"');
// The shell must stop at </head>: slicing as far as the hero section also
// captured <body> and the header, and appending that chrome again produced two
// <body> blocks and a stray </head> (seen on what-we-do.html and
// our-commitments.html).
const headClose = about.indexOf('</head>') + '</head>'.length;
const shell = about.slice(0, headClose);
const tail = about.slice(about.indexOf('</article></main>') + '</article></main>'.length);
const today = new Date().toISOString().slice(0, 10);

function page({ slug, title, desc, eyebrow, h1, lead, body }) {
  const url = 'https://friendlycalculator.in/calculator/' + slug;
  let head = shell
    .replace(/<title>[\s\S]*?<\/title>/, '<title>' + esc(title) + '</title>')
    .replace(/<meta name="description"[^>]*>/, '<meta name="description" content="' + esc(desc) + '">')
    .replace(/<link rel="canonical"[^>]*>/, '<link rel="canonical" href="' + url + '">')
    .replace(/<meta property="og:title"[^>]*>/, '<meta property="og:title" content="' + esc(title) + '">')
    .replace(/<meta property="og:description"[^>]*>/, '<meta property="og:description" content="' + esc(desc) + '">')
    .replace(/<meta property="og:url"[^>]*>/, '<meta property="og:url" content="' + url + '">')
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '');
  const ld = { '@context': 'https://schema.org', '@type': 'WebPage', name: title, description: desc, url,
    dateModified: today, isPartOf: { '@type': 'WebSite', name: 'Friendly Calculator', url: 'https://friendlycalculator.in/' } };
  head = head.replace(/<\/head>\s*$/, '') + '<script type="application/ld+json">' + JSON.stringify(ld) + '</script>\n<style>.fc-wd-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px;margin:14px 0}.fc-wd-card{border:1px solid #d9e0e6;border-radius:12px;padding:14px 16px;background:#fff}.fc-wd-card b{display:block;color:#10243a}.fc-wd-card span{color:#596b7c;font-size:.92rem}.fc-wd-card a{text-decoration:none}.fc-wd-n{font-size:1.4rem;font-weight:700;color:#174d72}.fc-wd-list{columns:2;column-gap:28px}@media(max-width:600px){.fc-wd-list{columns:1}}</style>\n</head>\n';
  head = head.replace(/<\/head>\s*<\/head>/, '</head>');
  const chrome = about.slice(about.indexOf('<body'), headEnd); // <body> + header
  return head + chrome +
    '<section class="doc-hero"><div class="site-wrap"><div class="doc-eyebrow">' + esc(eyebrow) + '</div><h1>' + esc(h1) + '</h1><p>' + esc(lead) + '</p></div></section>' +
    '<main class="site-wrap doc-main"><div class="doc-breadcrumb"><a href="/">Home</a> / ' + esc(h1) + '</div><article class="doc-content">' + body + '</article></main>' + tail.replace(/^\s*<\/body>/, '</body>');
}

// ---- What we do ----
const catCards = cats.map(([c, list]) => {
  const top = list.slice(0, 3).map(e => '<a href="' + esc(e.url) + '">' + esc(e.name) + '</a>').join(' · ');
  return '<div class="fc-wd-card"><div class="fc-wd-n">' + nf(list.length) + '</div><b>' + esc(c) + '</b><span>' + top + '</span></div>';
}).join('');
const latestList = latest.map(e => '<li><a href="' + esc(e.url) + '">' + esc(e.name) + '</a></li>').join('');
const whatBody =
  '<p>Friendly Calculator is a free, browser-based collection of <strong>' + nf(total) + ' calculators and converters</strong> in ' + cats.length + ' categories. ' +
  'This page is generated automatically from our catalogue, so new tools appear here as soon as they are added. Last generated: ' + today + '.</p>' +
  '<h2>Calculators by category</h2><div class="fc-wd-grid">' + catCards + '</div>' +
  '<h2>Recently added</h2><ul class="fc-wd-list">' + latestList + '</ul>' +
  '<h2>What you get on every tool</h2><ul>' +
  '<li>Instant results in your browser. Calculations run on your device and no sign-up is needed.</li>' +
  '<li>The formula and assumptions are shown next to the result, with worked examples where available.</li>' +
  '<li>Charts and a data table on selected finance tools (loan EMI, home-loan EMI, SIP, compound interest, FD).</li>' +
  '<li>India-first coverage (GST, income tax, EPF/PPF/NPS, SIP, EMI) alongside general maths, science, health and everyday tools.</li>' +
  '</ul>' +
  '<h2>For developers and AI assistants</h2><ul>' +
  '<li><a href="/calculator/api.html">Calculator API</a> and an MCP server listing on <a href="https://mcpfield.com/en/servers/avnishahirwar-friendly-calculator" rel="noopener">MCPField</a>.</li>' +
  '<li><a href="/llms.txt">llms.txt</a> describes the site for AI assistants.</li></ul>' +
  '<h2>For businesses and partners</h2><p>Website owners can start with the <a href="/embed/">embed builder</a>, review the <a href="/calculator/api.html">API documentation</a>, or discuss a calculator, data or integration requirement through the <a href="/calculator/business.html">Business page</a>. Partnership enquiries are reviewed individually; this page does not promise approval, traffic, leads or revenue.</p>' +
  '<p><a href="/calculator/business.html">Discuss a business use case</a> · <a href="/calculator/contact.html">Contact Friendly Calculator</a> · <a href="/calculator/pricing.html">Review planned services</a></p>' +
  '<h2>How we improve in a crowded market</h2><ul>' +
  '<li>Make formulas, examples, assumptions and sources easy to inspect instead of hiding the method behind a result.</li>' +
  '<li>Keep tools lightweight, keyboard-friendly and usable without sign-up where the tool does not need an account.</li>' +
  '<li>Use Search Console and quality tests to improve intent matching; never claim a guaranteed Google position or automatic sales.</li>' +
  '</ul>' +
  '<h2>Browse everything</h2><p><a href="/calculator/site-directory.html">All calculator pages</a> · <a href="/calculator/why-friendly-calculator.html">Why Friendly Calculator</a> · <a href="/calculator/our-commitments.html">Our commitments</a> · <a href="/calculator/methodology.html">Methodology</a> · <a href="/calculator/contact.html">Suggest a calculator</a></p>';

// ---- Why Friendly Calculator (statements about us only) ----
const whyBody =
  '<p>There are many calculator websites. This page states what Friendly Calculator commits to, so you can judge for yourself. We make no claims about other sites.</p>' +
  '<table><thead><tr><th>Our commitment</th><th>What it means for you</th></tr></thead><tbody>' +
  '<tr><td>Free, no sign-up</td><td>Open a tool and calculate. No account is required to get a result.</td></tr>' +
  '<tr><td>Visible formulas</td><td>Each calculator explains how the result is worked out, so you can verify it.</td></tr>' +
  '<tr><td>Private by design</td><td>Inputs are processed in your browser; we do not need your numbers sent to a server.</td></tr>' +
  '<tr><td>India-first, globally useful</td><td>Current Indian tax and savings rules plus ' + nf(total) + ' general tools.</td></tr>' +
  '<tr><td>Honest about estimates</td><td>Results are estimates for planning. We label assumptions and tell you when to check with a professional.</td></tr>' +
  '<tr><td>Always growing</td><td>New tools are added continuously and appear on <a href="/calculator/what-we-do.html">What we do</a> automatically.</td></tr>' +
  '<tr><td>Open to developers</td><td><a href="/calculator/api.html">API</a>, MCP server and llms.txt for programmatic use.</td></tr>' +
  '<tr><td>Corrections welcome</td><td>Found a mistake? <a href="/calculator/contact.html">Tell us</a> and we will review it.</td></tr>' +
  '</tbody></table>' +
  '<p>Read more in our <a href="/calculator/methodology.html">methodology</a> and <a href="/calculator/editorial-policy.html">editorial policy</a>.</p>';

const out = [
  { slug: 'what-we-do.html', title: 'What Friendly Calculator Does | ' + nf(total) + ' Free Calculators',
    desc: 'Everything Friendly Calculator offers: ' + nf(total) + ' free calculators and converters across ' + cats.length + ' categories, updated automatically.',
    eyebrow: 'WHAT WE DO', h1: 'What Friendly Calculator does', lead: nf(total) + ' free tools in ' + cats.length + ' categories, kept up to date automatically.', body: whatBody },
  { slug: 'our-commitments.html', title: 'Our Commitments | Friendly Calculator',
    desc: 'What Friendly Calculator commits to: free tools, visible formulas, private browser calculation, India-first coverage and honest estimates.',
    eyebrow: 'OUR COMMITMENTS', h1: 'Our commitments', lead: 'What we commit to, in plain words.', body: whyBody }
];
for (const p of out) {
  const html = page(p).replace(/[ \t]+$/gm, '');
  fs.writeFileSync(path.join(ROOT, 'calculator', p.slug), html);
}
console.log('what-we-do: ' + total + ' tools, ' + cats.length + ' categories');
