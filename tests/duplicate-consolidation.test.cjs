'use strict';
const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');
const root=path.resolve(__dirname,'..');
const aliases={
 'calculators/coffee-cold-brew-ratio-calculator.html':'/calculators/cold-brew-ratio-calculator.html',
 'calculators/emi-calculator.html':'/calculators/loan-emi-calculator.html',
 'calculators/dana-giving-calculator.html':'/calculators/buddhist-dana-calculator.html',
 'calculators/dasvandh-calculator.html':'/calculators/sikh-dasvandh-calculator.html',
 'calculators/maaser-calculator.html':'/calculators/jewish-tzedakah-calculator.html',
 'calculators/tithe-calculator.html':'/calculators/faith-giving-tithe-calculator.html',
 'calculators/epf-calculator.html':'/calculators/epf-pf-calculator.html'
};
for(const [file,target] of Object.entries(aliases))test(`${file} is a noindex consolidation route`,()=>{const html=fs.readFileSync(path.join(root,file),'utf8');assert.match(html,/<meta name="robots" content="noindex,follow(?:"|\s)/);assert.ok(html.includes(`https://friendlycalculator.in${target}`));assert.ok(html.includes(`href="${target}"`));});
test('legacy EPF route is excluded by the search-index merge script',()=>{const script=fs.readFileSync(path.join(root,'scripts/merge-search-index.cjs'),'utf8');assert.ok(script.includes("'/calculators/epf-calculator.html'"));});
test('consolidated aliases are absent from the calculator search index',()=>{const idx=JSON.parse(fs.readFileSync(path.join(root,'assets/calculator-search-index.json'),'utf8'));for(const file of Object.keys(aliases))assert.equal(idx.some(x=>x.url==='/'+file),false);});

test('legacy EPF route redirects visitors to the canonical calculator',()=>{const html=fs.readFileSync(path.join(root,'calculators/epf-calculator.html'),'utf8');assert.match(html,/<meta http-equiv="refresh" content="0;url=\/calculators\/epf-pf-calculator\.html">/);assert.match(html,/window\.location\.replace\('\/calculators\/epf-pf-calculator\.html'\)/);});
