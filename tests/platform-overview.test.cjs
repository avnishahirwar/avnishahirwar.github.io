'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const {categoriesFromDirectory}=require('../scripts/generate-platform-overview.cjs');
const services=JSON.parse(fs.readFileSync(path.join(root,'data/platform-services.json'),'utf8'));

test('platform overview reads calculator categories from the generated directory',()=>{
 const fixture='<section class="section calculator-category" id="finance"><h2>Finance &amp; Savings</h2><strong>12 tools</strong></section>';
 assert.deepEqual(categoriesFromDirectory(fixture),[{id:'finance',name:'Finance & Savings',count:'12'}]);
});

test('service catalogue distinguishes live, limited, enquiry-only and planned services',()=>{
 const statuses=new Set(services.map(item=>item.status));
 for(const status of ['Live','Live · improving','Live for selected tools','Limited · manual review','Enquiry only','Planned · not for sale']) assert.ok(statuses.has(status),status);
 assert.ok(services.some(item=>item.id==='developer-api'&&item.status.startsWith('Limited')));
 assert.ok(services.some(item=>item.id==='future-workspaces'&&item.status.startsWith('Planned')));
});

test('generated platform overview stays tied to the canonical catalogue and current service list',()=>{
 const html=fs.readFileSync(path.join(root,'calculator/why-friendly-calculator.html'),'utf8');
 const total=require('../scripts/sync-calculator-counts.cjs').catalogueCount();
 assert.match(html,new RegExp('Current catalogue:[\\s\\S]{0,120}'+total.toLocaleString('en-US')));
 for(const service of services) assert.ok(html.includes(service.name),service.name);
 assert.match(html,/How Friendly Calculator aims to stand out/);
 assert.match(html,/FAQPage/);
 assert.doesNotMatch(html,/top 10 reasons people return|(?:we are|we're|friendly calculator is)\s+(?:the\s+)?(?:world.?s number.?one|largest calculator website)/i);
 assert.match(html,/calculator\/site-directory\.html/);
});

test('platform overview exposes an accurate customer path to the live business enquiry form',()=>{
 const html=fs.readFileSync(path.join(root,'calculator/why-friendly-calculator.html'),'utf8');
 assert.match(html,/Find a calculator/);
 assert.match(html,/Create a custom calculator/);
 assert.match(html,/Business enquiry/);
 assert.match(html,/not available for purchase/);
});
