'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
test('calculator learning center includes reproducible formulas, examples, instructions and source references',()=>{
 const html=fs.readFileSync(path.join(root,'calculator/calculator-learning-center.html'),'utf8');
 for(const text of ['How to use any Friendly Calculator','Formula reference with worked examples','Subject guides','Trusted references and source hierarchy','What every individual calculator page should contain','Frequently asked questions'])assert.ok(html.includes(text),text);
 for(const source of ['rbi.org.in','cbic-gst.gov.in','incometax.gov.in','nist.gov','openstax.org'])assert.ok(html.includes(source),source);
 for(const formula of ['Part = Whole','EMI = P','Molarity =','Weighted mean =','V = I × R'])assert.ok(html.includes(formula),formula);
 assert.ok(html.includes('children or teenagers'));
 assert.ok(html.includes('calculator-specific page should explain its own formula'));
 assert.ok(html.includes('rel="canonical"'));
});
test('shared header and footer expose the calculator learning center',()=>{
 const shell=fs.readFileSync(path.join(root,'assets/site-shell.js'),'utf8');
 assert.match(shell, /\[["']Calculator Learning Center["'],\s*r\s*\+\s*["']calculator-learning-center\.html["']\]/);
 assert.match(shell, /\[["']Learning Center["'],\s*["']\/calculator\/calculator-learning-center\.html["']\]/);
});
