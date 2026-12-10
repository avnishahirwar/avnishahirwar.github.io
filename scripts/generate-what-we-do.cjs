'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { catalogueStats } = require('./sync-calculator-counts.cjs');

const ROOT = path.resolve(__dirname, '..');
const TARGET = path.join(ROOT, 'calculator', 'what-we-do.html');
const ORIGIN = 'https://friendlycalculator.in';

function esc(value) {
  return String(value || '').replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function slug(value) {
  return String(value || '').toLowerCase().normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'other';
}
function categoryLabel(value) {
  const raw = String(value || 'Other calculators').trim();
  const known = {
    'everyday life': 'Everyday Life',
    'finance': 'Finance',
    'tax & compliance': 'Tax & Compliance',
    'tax, salary & payroll': 'Tax, Salary & Payroll',
    'business, sales & operations': 'Business, Sales & Operations',
    'mathematics, numbers & statistics': 'Mathematics, Numbers & Statistics',
    'converters, data & technology': 'Converters, Data & Technology',
    'biology & chemistry': 'Biology & Chemistry',
    'career & salary planning': 'Career & Salary Planning',
    'health': 'Health & Fitness',
    'physics': 'Physics & Engineering',
    'other': 'Other Calculators'
  };
  return known[raw.toLowerCase()] || raw.toLowerCase().replace(/\b[a-z]/g, letter => letter.toUpperCase());
}
function buildPage(entries, total) {
  const groups = new Map();
  for (const item of entries) {
    const label = categoryLabel(item.category);
    const key = label.toLowerCase();
    if (!groups.has(key)) groups.set(key, {label, items: []});
    groups.get(key).items.push(item);
  }
  const categories = [...groups.values()].sort((a, b) => a.label.localeCompare(b.label, 'en'));
  const categoryLinks = categories.map(group =>
    '<a class="category-chip" href="#category-' + esc(slug(group.label)) + '">' +
    esc(group.label) + '<span>' + group.items.length.toLocaleString('en-US') + '</span></a>'
  ).join('\n');
  const sections = categories.map(group => {
    const cards = group.items.map(item => {
      const name = esc(item.name || item.url.split('/').pop().replace(/\.html$/i, '').replace(/-/g, ' '));
      const description = esc(item.description || 'Open this calculator to enter values and view the calculation method.');
      const keywords = esc([item.name, item.category, item.keywords, item.description].filter(Boolean).join(' '));
      return '<a class="tool-card" href="' + esc(item.url) + '" data-search="' + keywords + '">' +
        '<strong>' + name + '</strong><span>' + description + '</span><small>Open calculator →</small></a>';
    }).join('\n');
    return '<section class="category-section" id="category-' + esc(slug(group.label)) + '">' +
      '<div class="section-heading"><div><p class="eyebrow">CALCULATOR COLLECTION</p><h2>' + esc(group.label) +
      '</h2><p>' + group.items.length.toLocaleString('en-US') + ' calculators and tools</p></div></div>' +
      '<div class="tool-grid">' + cards + '</div></section>';
  }).join('\n');
  const structuredItems = entries.slice(0, 100).map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: item.name,
    url: ORIGIN + item.url
  }));
  const title = 'Friendly Calculator: ' + total.toLocaleString('en-US') + ' Free Online Calculators';
  const description = 'Explore ' + total.toLocaleString('en-US') +
    ' free online calculators for finance, GST, salary, business, maths, science, health and everyday tasks. Search by keyword or category.';
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {'@type':'CollectionPage','name':'What Can You Do with Friendly Calculator?','description':description,
       'url':ORIGIN + '/calculator/what-we-do.html','isPartOf':{'@type':'WebSite','name':'Friendly Calculator','url':ORIGIN + '/'}},
      {'@type':'BreadcrumbList','itemListElement':[
        {'@type':'ListItem','position':1,'name':'Home','item':ORIGIN + '/'},
        {'@type':'ListItem','position':2,'name':'What We Do','item':ORIGIN + '/calculator/what-we-do.html'}]},
      {'@type':'ItemList','name':'Friendly Calculator online calculator catalogue','numberOfItems':total,
       'itemListElement':structuredItems}
    ]
  }).replace(/</g, '\\u003c');
  return '<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>' + esc(title) + '</title><meta name="description" content="' + esc(description) + '">' +
    '<link rel="canonical" href="' + ORIGIN + '/calculator/what-we-do.html"><meta name="robots" content="index,follow,max-image-preview:large">' +
    '<meta name="theme-color" content="#101c2c"><meta property="og:type" content="website"><meta property="og:site_name" content="Friendly Calculator">' +
    '<meta property="og:title" content="' + esc(title) + '"><meta property="og:description" content="' + esc(description) + '">' +
    '<meta property="og:url" content="' + ORIGIN + '/calculator/what-we-do.html"><meta property="og:image" content="' + ORIGIN + '/og-friendly-calculator.png">' +
    '<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="' + esc(title) + '">' +
    '<meta name="twitter:description" content="' + esc(description) + '"><meta name="twitter:image" content="' + ORIGIN + '/og-friendly-calculator.png">' +
    '<link rel="icon" type="image/png" href="/favicon-96.png"><link rel="stylesheet" href="/assets/site-shell.css">' +
    '<script type="application/ld+json">' + jsonLd + '</script>' +
    '<style>*{box-sizing:border-box}body{margin:0;background:#f4f6f8;color:#172638;font:16px/1.65 system-ui,-apple-system,"Segoe UI",sans-serif}.wrap{width:min(1160px,94%);margin:24px auto}.hero,.panel,.category-section{background:#fff;border:1px solid #dfe5eb;border-radius:18px;padding:clamp(18px,3vw,30px);margin:16px 0}.hero{background:linear-gradient(130deg,#101c2c,#244765);color:#fff;padding:clamp(26px,5vw,54px)}.eyebrow{font-size:.72rem;letter-spacing:.13em;font-weight:850;color:#9a7a45}.hero .eyebrow{color:#e5cc9c}.hero h1{font-size:clamp(2rem,5vw,3.35rem);line-height:1.08;margin:8px 0 14px;max-width:850px}.hero p{max-width:850px;color:#e4edf4}.hero-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:20px}.btn{display:inline-flex;align-items:center;justify-content:center;padding:11px 16px;border-radius:10px;background:#fff;color:#10243a;text-decoration:none;font-weight:800}.btn.alt{background:#dce8f2;color:#10243a}.trust-line{font-size:.9rem;color:#dce8f2}.category-chips{display:flex;flex-wrap:wrap;gap:8px}.category-chip{display:inline-flex;gap:8px;align-items:center;padding:8px 12px;border:1px solid #d9e3eb;border-radius:999px;text-decoration:none;color:#18354d;background:#f8fafc;font-size:.88rem;font-weight:700}.category-chip span{color:#60758a;font-size:.78rem}.search-panel{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;align-items:end;background:#fff;border:1px solid #dfe5eb;border-radius:14px;padding:18px;margin:16px 0}.search-panel label{display:grid;gap:6px;font-weight:750}.search-panel input{width:100%;padding:13px;border:1px solid #cbd5df;border-radius:9px;font:inherit}.search-panel p{grid-column:1/-1;margin:0;color:#617286;font-size:.9rem}.section-heading{display:flex;align-items:end;justify-content:space-between;gap:12px;margin-bottom:14px}.section-heading h2{margin:0;font-size:1.45rem}.section-heading p{margin:4px 0;color:#617286}.tool-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px}.tool-card{display:grid;align-content:start;gap:6px;min-height:125px;padding:13px;border:1px solid #e0e7ed;border-radius:11px;text-decoration:none;color:#172638;background:#fff}.tool-card:hover,.tool-card:focus-visible{border-color:#3b6e96;box-shadow:0 6px 18px #173c5a12;outline:none}.tool-card span{font-size:.86rem;color:#5b6b7b}.tool-card small{color:#245a7e;font-weight:800}.category-section{content-visibility:auto;contain-intrinsic-size:auto 1400px}.panel-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}.panel-card{padding:17px;border:1px solid #e0e7ed;border-radius:13px;background:#fff}.panel-card h3{margin:0 0 6px}.panel-card p{margin:0 0 12px;color:#5b6b7b}.panel-card a{font-weight:800;color:#174d72}.footer-note{color:#647487;font-size:.9rem;margin:22px 0}@media(max-width:650px){.search-panel{grid-template-columns:1fr}.tool-grid{grid-template-columns:1fr}.hero-actions .btn{width:100%}}</style>' +
    '</head><body><main class="wrap"><header class="hero"><p class="eyebrow">FRIENDLY CALCULATOR · TOOLS FOR EVERYDAY AND PROFESSIONAL WORK</p>' +
    '<h1>What can you do with Friendly Calculator?</h1><p>Find a practical calculator for money, tax, salary, business, education, mathematics, health, science, conversions and everyday decisions. Browse the catalogue, search by the task you need to complete, and open the calculator right here.</p>' +
    '<p class="trust-line">' + total.toLocaleString('en-US') + ' published calculator pages in one searchable catalogue · Free tools · Mobile-friendly experience</p>' +
    '<div class="hero-actions"><a class="btn" href="/calculator/site-directory.html">Browse all calculators</a><a class="btn alt" href="/custom-calculator/">Build your own calculator</a><a class="btn alt" href="/calculator/business.html">Business solutions</a></div></header>' +
    '<section class="panel"><p class="eyebrow">EXPLORE BY WORK</p><h2>Find a calculator by category</h2><div class="category-chips">' + categoryLinks + '</div></section>' +
    '<section class="panel-grid"><article class="panel-card"><h3>For individuals and families</h3><p>Plan budgets, savings, loans, percentages, dates, health and everyday calculations with task-focused tools.</p><a href="/calculator/everyday-calculators.html">Explore everyday tools</a></article>' +
    '<article class="panel-card"><h3>Save and revisit your calculations</h3><p>Save calculator inputs in this browser and restore them later on the same device.</p><a href="/calculator/saved-calculations.html">View saved calculations</a></article>' +
'<article class="panel-card"><h3>For students and educators</h3><p>Work through maths, statistics, science, physics, chemistry and learning-related calculations.</p><a href="/calculator/math-calculators.html">Explore mathematics tools</a></article>' +
    '<article class="panel-card"><h3>For businesses and professionals</h3><p>Use finance, GST, salary, pricing, margin, quotation, measurement and operations calculators.</p><a href="/calculator/business-calculators.html">Explore business tools</a></article>' +
    '<article class="panel-card"><h3>For publishers and developers</h3><p>Build a custom calculator, embed supported tools, or review API and integration options.</p><a href="/calculator/portal.html">Open partner portal</a></article></section>' +
    '<section class="panel-grid"><article class="panel-card"><h3>Custom Calculator Builder</h3><p>Create a branded calculator with your own questions, calculation logic, colours and layout.</p><a href="/custom-calculator/">Create a calculator</a></article>' +
    '<article class="panel-card"><h3>Calculator embeds</h3><p>Add supported Friendly Calculator tools to a website or blog with a responsive embed.</p><a href="/embed/">Open Embed Builder</a></article>' +
    '<article class="panel-card"><h3>Calculator API</h3><p>Review API access, documentation and supported calculator endpoints for product integrations.</p><a href="/developers/">Read developer documentation</a></article>' +
    '<article class="panel-card"><h3>Business partnerships</h3><p>Discuss custom calculators, integrations, sponsorships and other business use cases.</p><a href="/calculator/contact.html#business-enquiry">Make a business enquiry</a></article></section>' +
    '<section class="search-panel"><label for="toolSearch">Search ' + total.toLocaleString('en-US') + ' calculators by name, keyword or task<input id="toolSearch" type="search" placeholder="Try GST, salary, EMI, percentage, area, date…" autocomplete="off"></label><p id="toolSearchStatus" role="status" aria-live="polite">Showing all ' + total.toLocaleString('en-US') + ' calculators.</p></section>' +
    sections + '<p class="footer-note">Each calculator page provides its own inputs, method and relevant assumptions. Choose the tool that matches your task and review its calculation details.</p></main>' +
    '<script>(function(){var input=document.getElementById("toolSearch"),status=document.getElementById("toolSearchStatus"),cards=[].slice.call(document.querySelectorAll(".tool-card")),groups=[].slice.call(document.querySelectorAll(".category-section"));if(!input||!status)return;function update(){var q=input.value.trim().toLowerCase(),shown=0;cards.forEach(function(card){var match=!q||(card.getAttribute("data-search")||card.textContent).toLowerCase().indexOf(q)!==-1;card.hidden=!match;if(match)shown++;});groups.forEach(function(group){group.hidden=!!q&&!group.querySelector(".tool-card:not([hidden])");});status.textContent=q?"Found "+shown+" matching calculators.":"Showing all "+cards.length+" calculators.";}input.addEventListener("input",update);})();</script>' +
    '<script src="/assets/site-shell.js" defer></script></body></html>';
}
function main() {
  const {total, entries} = catalogueStats();
  const html = buildPage(entries, total);
  if (process.argv.includes('--check')) {
    const current = fs.existsSync(TARGET) ? fs.readFileSync(TARGET, 'utf8') : '';
    if (current !== html) throw new Error('what-we-do.html is stale. Run node scripts/generate-what-we-do.cjs');
    console.log('what-we-do.html is current with ' + total.toLocaleString('en-US') + ' published calculator pages.');
    return;
  }
  fs.writeFileSync(TARGET, html);
  console.log('Generated what-we-do.html with ' + total.toLocaleString('en-US') + ' published calculator pages.');
}
if (require.main === module) main();
module.exports = {buildPage, categoryLabel, slug};
