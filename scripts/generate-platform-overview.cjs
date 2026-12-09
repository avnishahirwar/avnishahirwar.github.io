#!/usr/bin/env node
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {catalogueCount}=require('./sync-calculator-counts.cjs');
const ROOT=path.resolve(__dirname,'..');
const SERVICES=path.join(ROOT,'data/platform-services.json');
const DIRECTORY=path.join(ROOT,'calculator/site-directory.html');
const OUTPUT=path.join(ROOT,'calculator/why-friendly-calculator.html');
function esc(v){return String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');}
function categoriesFromDirectory(html){
 const rows=[];
 const re=/<section\b[^>]*\bclass=["'][^"']*calculator-category[^"']*["'][^>]*\bid=["']([^"']+)["'][^>]*>[\s\S]*?<h2>([^<]+)<\/h2>/gi;
 for(const m of html.matchAll(re)){
  const section=html.slice(m.index,html.indexOf('</section>',m.index)+10);
  const count=(section.match(/<strong>([\d,]+)\s+tools?<\/strong>/i)||[])[1]||'';
  rows.push({id:m[1],name:m[2].replace(/&amp;/g,'&').trim(),count});
 }
 return rows;
}
function render({total,services,categories}){
 const serviceCards=services.map(s=>'<article class="service-card"><div class="service-top"><span class="audience">'+esc(s.audience)+'</span><span class="status">'+esc(s.status)+'</span></div><h3>'+esc(s.name)+'</h3><p>'+esc(s.description)+'</p><a class="text-link" href="'+esc(s.url)+'">'+esc(s.cta)+' →</a></article>').join('');
 const categoryCards=categories.map(c=>'<a class="category-card" href="/calculator/site-directory.html#'+esc(c.id)+'"><strong>'+esc(c.name)+'</strong>'+(c.count?'<span>'+esc(c.count)+' '+(c.count==='1'?'tool':'tools')+'</span>':'')+'</a>').join('');
 return `<!doctype html>
<html lang="en">
<head>
<meta name="google-adsense-account" content="ca-pub-7201974268016404">
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>What Friendly Calculator Does | Free Calculators, Business Tools &amp; Integrations</title>
<meta name="description" content="Explore Friendly Calculator's free online calculators, searchable directory, custom calculator builder, website embeds, developer API and business enquiry services.">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="https://friendlycalculator.in/calculator/why-friendly-calculator.html">
<meta name="theme-color" content="#101c2c">
<meta property="og:type" content="website"><meta property="og:site_name" content="Friendly Calculator">
<meta property="og:title" content="What Friendly Calculator Does | Free Calculators &amp; Business Tools">
<meta property="og:description" content="Find free calculators, explore business tools, build custom calculators and review integration options.">
<meta property="og:url" content="https://friendlycalculator.in/calculator/why-friendly-calculator.html">
<meta property="og:image" content="https://friendlycalculator.in/og-friendly-calculator.png">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="What Friendly Calculator Does">
<meta name="twitter:description" content="Free calculators, custom tools, embeds, API documentation and business enquiries.">
<meta name="twitter:image" content="https://friendlycalculator.in/og-friendly-calculator.png">
<link rel="stylesheet" href="/assets/site-shell.css"><link rel="stylesheet" href="/assets/site-chrome.css?v=1">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"WebPage","name":"What Friendly Calculator Does","url":"https://friendlycalculator.in/calculator/why-friendly-calculator.html","about":{"@type":"Organization","name":"Friendly Calculator","url":"https://friendlycalculator.in/"}}</script>
<style>
:root{--ink:#172638;--muted:#596b7c;--line:#dfe5eb;--navy:#101c2c;--gold:#d8bd82;--paper:#f5f7f9}
*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.7 system-ui,sans-serif}.wrap{width:min(1120px,92%);margin:auto}
.hero{background:linear-gradient(125deg,#101c2c,#294966);color:#fff;padding:48px 0 38px}.eyebrow{font-size:.76rem;font-weight:850;letter-spacing:.12em;text-transform:uppercase;color:#e7d3a4}.hero h1{font-size:clamp(2.1rem,5vw,3.4rem);line-height:1.1;margin:10px 0}.hero p{max-width:820px;color:#e1e9f0}.actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:22px}.btn{display:inline-block;background:#fff;color:#10243a;padding:11px 16px;border-radius:9px;text-decoration:none;font-weight:800}.btn.secondary{background:transparent;color:#fff;border:1px solid #ffffff70}
main{padding:28px 0 56px}.section{background:#fff;border:1px solid var(--line);border-radius:15px;padding:24px;margin:0 0 18px}.section h2{margin:0 0 8px;font-size:1.45rem}.lead{color:var(--muted);max-width:850px}.service-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px;margin-top:18px}.service-card{display:flex;flex-direction:column;align-items:flex-start;background:#fbfcfd;border:1px solid var(--line);border-radius:12px;padding:17px}.service-top{display:flex;justify-content:space-between;gap:10px;align-items:center;flex-wrap:wrap;width:100%}.audience{font-size:.76rem;color:#5d6d7c;font-weight:700}.status{font-size:.72rem;font-weight:800;padding:4px 8px;border-radius:999px;background:#edf2f6;color:#34485b}.service-card h3{font-size:1.05rem;margin:12px 0 4px}.service-card p{font-size:.92rem;color:var(--muted);margin:0 0 14px}.text-link{margin-top:auto;color:#174d72;font-weight:800;text-decoration:none}.category-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:9px;margin-top:16px}.category-card{display:flex;justify-content:space-between;align-items:center;gap:8px;background:#f8fafb;border:1px solid var(--line);border-radius:9px;padding:12px;text-decoration:none;color:var(--ink)}.category-card span{font-size:.78rem;color:var(--muted);white-space:nowrap}.steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.step{background:#f8fafb;border:1px solid var(--line);border-radius:11px;padding:15px}.step strong{display:block;margin-bottom:5px}.step p{margin:0;color:var(--muted);font-size:.92rem}.principles{padding-left:22px}.principles li{margin:7px 0}.note{background:#fffaf0;border-left:4px solid var(--gold);border-radius:5px;padding:13px 16px;color:#4b5663}
.faq details{border-top:1px solid var(--line);padding:13px 0}.faq summary{font-weight:800;cursor:pointer}.faq details p{color:var(--muted);margin:8px 0 0}
@media(max-width:680px){.hero{padding:34px 0 28px}.section{padding:18px}.service-grid,.steps{grid-template-columns:1fr}.service-top{align-items:flex-start}.category-card{min-height:52px}}
</style>
<script type="application/ld+json">{"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":"Are Friendly Calculator's public calculators free?","acceptedAnswer":{"@type":"Answer","text":"Public calculators are available without a subscription. Business, API and custom project services have separate availability and review requirements."}},{"@type":"Question","name":"Can a business build or embed a calculator?","acceptedAnswer":{"@type":"Answer","text":"Selected calculators can be embedded using the live embed builder. Custom calculator projects can be discussed through a business enquiry and require a written scope and feasibility review."}},{"@type":"Question","name":"Are all Friendly Calculator services available to buy?","acceptedAnswer":{"@type":"Answer","text":"No. Public calculators and selected embed tools are live. API access is limited and reviewed manually. Subscriptions, workspaces, automated reports and white-label services are planned and are not available for purchase."}}]}</script>
<script src="/assets/fc-cmp.js?v=20261208-cmp-v1" defer></script>
</head>
<body>
<header class="hero"><div class="wrap"><p class="eyebrow">Friendly Calculator · Platform overview</p><h1>What Friendly Calculator Does</h1><p>Find a calculator, understand how it works, create a custom tool or explore ways to use Friendly Calculator in a website or business workflow. Public calculators are free to use.</p><div class="actions"><a class="btn" href="/calculator/site-directory.html">Find a calculator</a><a class="btn secondary" href="/custom-calculator/">Create a custom calculator</a><a class="btn secondary" href="/calculator/contact.html#business-enquiry">Business enquiry</a></div></div></header>
<main class="wrap">
<section class="section"><h2>One platform for everyday calculations and practical tools</h2><p class="lead">Friendly Calculator is an independent online platform created by Avnish Ahirwar. It brings together calculators for finance, tax, salary, business, mathematics, measurement, science and everyday planning, alongside selected developer and publisher services.</p><p><strong>Current catalogue:</strong> <span class="catalogue-count">${total.toLocaleString('en-US')}</span> calculator entries, generated from the canonical site catalogue. The searchable directory is the source for the current list.</p><div class="actions"><a class="btn" href="/calculator/site-directory.html">Search the full directory</a><a class="text-link" href="/calculator/methodology.html">How calculations are reviewed →</a></div></section>
<section class="section"><h2>What you can do on Friendly Calculator</h2><p class="lead">The service list below is generated from the website's maintained service catalogue. Availability labels distinguish working features from limited, enquiry-only and planned services.</p><div class="service-grid">${serviceCards}</div></section>
<section class="section"><h2>Explore calculator categories</h2><p class="lead">Choose a subject to browse relevant tools. New calculator entries update the catalogue count and directory through the site's build workflow.</p><div class="category-grid">${categoryCards}</div><p class="actions"><a class="btn" href="/calculator/site-directory.html">Browse all ${total.toLocaleString('en-US')} calculators</a></p></section>
<section class="section"><h2>How to get value from the platform</h2><div class="steps"><div class="step"><strong>1. Find the right tool</strong><p>Search by the task you want to complete, or browse by subject and country.</p></div><div class="step"><strong>2. Enter your own values</strong><p>Use clearly labelled inputs and review the method, assumptions and worked example.</p></div><div class="step"><strong>3. Save time next time</strong><p>Use favourites and recent tools on the same browser, or explore available sharing and embed options.</p></div></div></section>
<section class="section"><h2>How Friendly Calculator aims to stand out</h2><p class="lead">A useful calculator platform should win trust through product quality, not slogans. Our improvement priorities are:</p><ul class="principles"><li><strong>Task-first usability:</strong> help people find a tool quickly, enter values easily and understand the result.</li><li><strong>Transparent methods:</strong> show formulas, worked examples, sources, dates and important assumptions where relevant.</li><li><strong>Local relevance:</strong> build India-focused calculators and selected country-specific tools with the correct jurisdiction clearly identified.</li><li><strong>Useful breadth:</strong> expand into more subjects only when a tool has a real use case, a tested method and meaningful instructions.</li><li><strong>Open integrations:</strong> provide selected embeds and documented API access for developers, publishers and organisations.</li><li><strong>Continuous improvement:</strong> use Search Console, analytics, user feedback and regression tests to decide what to improve next.</li></ul><p class="note">We do not claim to be the world's number-one calculator website or the largest platform. Competitor comparisons and rankings change over time; our goal is to earn trust through measurable usefulness, accuracy and a simpler experience.</p></section>
<section class="section"><h2>For individuals, businesses, educators and developers</h2><p>Individuals can use public calculators for free. Businesses and institutions can enquire about a custom calculator or workflow. Publishers and educators can review the available embeds. Developers can check the API documentation before planning an integration.</p><div class="actions"><a class="btn" href="/calculator/contact.html#business-enquiry">Discuss a business requirement</a><a class="text-link" href="/embed/">Build a calculator embed →</a><a class="text-link" href="/developers/">Developer guide →</a></div></section>
<section class="section"><h2>Accuracy, privacy and responsible use</h2><p>Many public calculators process entered values in the visitor's browser. API requests and enquiry forms have different data flows, which are explained in their documentation and privacy information. Do not submit passwords, payment details, government identifiers or other sensitive information into calculator or enquiry fields.</p><p>Results depend on inputs, formulas, rates and stated assumptions. A calculator does not replace official records or professional tax, legal, accounting, medical or financial advice. Review the specific tool's method and verify important decisions with the relevant authority or qualified professional.</p><div class="actions"><a class="text-link" href="/calculator/privacy.html">Privacy policy →</a><a class="text-link" href="/calculator/terms.html">Terms of use →</a><a class="text-link" href="/calculator/contact.html">Contact and corrections →</a></div></section>
<section class="section faq"><h2>Frequently asked questions</h2><details><summary>Are Friendly Calculator's public calculators free?</summary><p>Yes. Public calculators can be used without a subscription. Business, API and custom project services have separate availability and review requirements.</p></details><details><summary>Can a business build or embed a calculator?</summary><p>Selected calculators can be embedded using the live embed builder. Custom calculator projects can be discussed through a business enquiry and require a written scope and feasibility review.</p></details><details><summary>Are all Friendly Calculator services available to buy?</summary><p>No. Public calculators and selected embed tools are live. API access is limited and reviewed manually. Subscriptions, workspaces, automated reports and white-label services are planned and are not available for purchase.</p></details><details><summary>Does Friendly Calculator cover every country and every tax rule?</summary><p>No. General tools and selected country-specific calculators are available. Always check the jurisdiction, tax year, source and assumptions shown on the relevant calculator page.</p></details></section>
</main>
<script src="/assets/site-shell.js?v=20261210-platform-overview-v1" defer></script>
</body></html>`;
}
function build(){
 const services=JSON.parse(fs.readFileSync(SERVICES,'utf8'));
 const directory=fs.readFileSync(DIRECTORY,'utf8');
 const categories=categoriesFromDirectory(directory);
 if(!categories.length)throw new Error('No calculator categories found in generated directory');
 return render({total:catalogueCount(),services,categories});
}
if(require.main===module){
 const expected=build(),check=process.argv.includes('--check');
 if(check){const current=fs.existsSync(OUTPUT)?fs.readFileSync(OUTPUT,'utf8'):'';if(current!==expected)throw new Error('Platform overview is stale. Run node scripts/generate-platform-overview.cjs');console.log('Platform overview is synchronized.');}
 else{fs.writeFileSync(OUTPUT,expected);console.log('Generated platform overview from '+catalogueCount()+' calculator entries and '+JSON.parse(fs.readFileSync(SERVICES,'utf8')).length+' services.');}
}
module.exports={render,categoriesFromDirectory,build};
