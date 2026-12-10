'use strict';
const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');
const root=path.resolve(__dirname,'..');
const aliases={
 'calculators/coffee-cold-brew-ratio-calculator.html':'/calculators/cold-brew-ratio-calculator.html',
 'calculators/emi-calculator.html':'/calculators/loan-emi-calculator.html',
 'calculators/dana-giving-calculator.html':'/calculators/buddhist-dana-calculator.html',
 'calculators/dasvandh-calculator.html':'/calculators/sikh-dasvandh-calculator.html',
 'calculators/maaser-calculator.html':'/calculators/jewish-tzedakah-calculator.html',
 'calculators/tithe-calculator.html':'/calculators/faith-giving-tithe-calculator.html'
};
for(const [file,target] of Object.entries(aliases))test(`${file} is a noindex consolidation route`,()=>{const html=fs.readFileSync(path.join(root,file),'utf8');assert.match(html,/<meta name="robots" content="noindex,follow(?:"|\s)/);assert.ok(html.includes(`https://friendlycalculator.in${target}`));assert.ok(html.includes(`href="${target}"`));});
test('consolidated aliases are absent from both calculator search-index files',()=>{const files=['assets/calculator-search-index.json','assets/calculator-search-index-additions.json'];for(const filePath of files){const idx=JSON.parse(fs.readFileSync(path.join(root,filePath),'utf8'));for(const file of Object.keys(aliases))assert.equal(idx.some(x=>x.url==='/'+file),false,`${file} must not appear in ${filePath}`);}});
