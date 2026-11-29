'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');

test('Personal loan eligibility page documents its FOIR and present-value formulas',()=>{
 const html=read('calculators/personal-loan-eligibility-calculator.html');
 const engine=read('assets/extra-calculators.js');
 assert.match(html,/Maximum EMI capacity = max\(0, monthly take-home income × FOIR limit ÷ 100 − existing monthly obligations\)/);
 assert.match(html,/indicative loan amount = EMI capacity ×/);
 assert.match(html,/i = annual interest rate ÷ 1,200/);
 assert.match(html,/If the assumed rate is zero/);
 assert.match(engine,/case'eligibility':\{if\(v\.years<=0\)/);
 assert.match(engine,/Math\.max\(0,v\.income\*v\.foir\/100-v\.obligations\)/);
 assert.match(engine,/i===0\?emiMax\*n:emiMax\*\(1-Math\.pow\(1\+i,-n\)\)\/i/);
});

test('Personal loan eligibility FAQs have question-only summaries and specific answers',()=>{
 const html=read('calculators/personal-loan-eligibility-calculator.html');
 const faq=html.match(/<section class="fc-content fc-faq">([\s\S]*?)<\/section>/);
 assert.ok(faq,'Visible FAQ section should exist');
 const summaries=[...faq[1].matchAll(/<summary>([\s\S]*?)<\/summary>/g)].map(m=>m[1].trim());
 assert.equal(summaries.length,6);
 assert.ok(summaries.every(q=>q.endsWith('?')),'Each summary should contain only a question');
 assert.match(faq[1],/does not combine co-applicant income/i);
 assert.match(faq[1],/processing fees, insurance, taxes/);
 assert.doesNotMatch(faq[1],/Estimate a possible personal-loan EMI capacity and loan amount from monthly income/);
});

test('Personal loan eligibility FAQPage schema matches every visible question and answer',()=>{
 const html=read('calculators/personal-loan-eligibility-calculator.html');
 const block=html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi);
 assert.ok(block,'JSON-LD scripts should exist');
 const faqScript=block.find(x=>x.includes('"@type":"FAQPage"'));
 assert.ok(faqScript,'FAQPage JSON-LD should exist');
 const data=JSON.parse(faqScript.replace(/^<script type="application\/ld\+json">|<\/script>$/gi,''));
 const faq=html.match(/<section class="fc-content fc-faq">([\s\S]*?)<\/section>/)[1];
 const visible=[...faq.matchAll(/<details><summary>([\s\S]*?)<\/summary><p>([\s\S]*?)<\/p><\/details>/g)].map(m=>({name:m[1].trim(),answer:m[2].trim()}));
 assert.deepEqual(data.mainEntity.map(x=>({name:x.name,answer:x.acceptedAnswer.text})),visible);
});

test('Personal loan eligibility worked example matches the production reducing-balance formula',()=>{
 const income=60000, obligations=10000, foir=40, annualRate=12, years=5;
 const emi=Math.max(0,income*foir/100-obligations);
 const i=annualRate/1200, n=years*12;
 const amount=emi*(1-Math.pow(1+i,-n))/i;
 assert.equal(emi,14000);
 assert.ok(Math.abs(amount-629370.5376871364)<0.02);
 assert.match(read('calculators/personal-loan-eligibility-calculator.html'),/about ₹6,29,371/);
});
