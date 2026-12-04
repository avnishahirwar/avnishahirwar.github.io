'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {repair}=require('../scripts/repair-verified-locale-aliases.cjs');

function write(root,relative,content){
 const file=path.join(root,relative);
 fs.mkdirSync(path.dirname(file),{recursive:true});
 fs.writeFileSync(file,content);
}
function page(lang,canonical,h1,intro,alternates=''){
 return '<!doctype html><html lang="'+lang+'"><head><title>'+h1+'</title><meta name="description" content="'+intro+'"><link rel="canonical" href="'+canonical+'">'+alternates+'</head><body><main><h1>'+h1+'</h1><p>'+intro+'</p></main></body></html>';
}
test('canonicalizes only untranslated locale copies, removes false hreflang references and filters invalid sitemap locations',t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'fc-locale-alias-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 write(root,'config/language-catalogue.json',JSON.stringify({locales:[{code:'en'},{code:'hi'},{code:'fr'}]}));
 const slug='ahi-calculator-apnea-hypopnea-index';
 const enUrl='https://friendlycalculator.in/calculators/'+slug+'.html';
 const hiUrl='https://friendlycalculator.in/hi/calculators/'+slug+'-';
 const frUrl='https://friendlycalculator.in/fr/calculators/'+slug+'.html';
 const h1='AHI Calculator | Apnea-Hypopnea Index';
 const intro='Use the AHI calculator to estimate the displayed result.';
 const alternates='<link rel="alternate" hreflang="hi" href="'+hiUrl+'"><link rel="alternate" hreflang="fr" href="'+frUrl+'">';
 write(root,'calculators/'+slug+'.html',page('en',enUrl,h1,intro,alternates));
 write(root,'hi/calculators/'+slug+'.html',page('hi',hiUrl,h1,intro,alternates));
 write(root,'fr/calculators/'+slug+'.html',page('fr',frUrl,'Calculateur AHI','Texte français réellement traduit.'));
 write(root,'hi/calculator/business.html',page('hi','https://friendlycalculator.in/hi/calculator/business.html','Business','Intro').replace('</main>','<a href="payment-test.html">Test</a></main>'));
 write(root,'calculator/payment-test.html','<html><head><meta name="robots" content="noindex,nofollow"></head></html>');
 write(root,'sitemap-hi.xml','<urlset><url><loc>'+hiUrl+'</loc></url><url><loc>'+frUrl+'</loc></url><url><loc>https://friendlycalculator.in/missing.html</loc></url></urlset>');
 const stats=repair(root,true);
 const hi=fs.readFileSync(path.join(root,'hi/calculators/'+slug+'.html'),'utf8');
 const fr=fs.readFileSync(path.join(root,'fr/calculators/'+slug+'.html'),'utf8');
 const en=fs.readFileSync(path.join(root,'calculators/'+slug+'.html'),'utf8');
 const sm=fs.readFileSync(path.join(root,'sitemap-hi.xml'),'utf8');
 const business=fs.readFileSync(path.join(root,'hi/calculator/business.html'),'utf8');
 assert.equal(stats.variantsCanonicalized,1);
 assert.ok(hi.includes('rel="canonical" href="'+enUrl+'"'));
 assert.doesNotMatch(hi,/hreflang=/);
 assert.match(en,/hreflang="fr"/);
 assert.doesNotMatch(en,/hreflang="hi"/);
 assert.ok(fr.normalize('NFC').includes('Texto francês realmente traduzido'.normalize('NFC')));
 assert.doesNotMatch(sm,new RegExp(hiUrl.replace(/[.*+?^${}()|[\\]\\]/g,'\\assert.doesNotMatch(sm,/ahi-calculator-apnea-hypopnea-/);')));
 assert.doesNotMatch(sm,/missing\.html/);
 assert.ok(sm.includes(frUrl));
 assert.match(business,/href="\/calculator\/payment-test\.html"/);
});
test('does not canonicalize a locale page when its intro differs from English',t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'fc-locale-copy-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 write(root,'config/language-catalogue.json',JSON.stringify({locales:[{code:'en'},{code:'hi'}]}));
 const slug='bai-calculator-body-adiposity-index';
 const enUrl='https://friendlycalculator.in/calculators/'+slug+'.html';
 const hiUrl='https://friendlycalculator.in/hi/calculators/'+slug+'-';
 write(root,'calculators/'+slug+'.html',page('en',enUrl,'BAI Calculator','Calculate body adiposity index.'));
 write(root,'hi/calculators/'+slug+'.html',page('hi',hiUrl,'BAI Calculator','हिंदी में वास्तविक अनुवाद।'));
 const stats=repair(root,true);
 const hi=fs.readFileSync(path.join(root,'hi/calculators/'+slug+'.html'),'utf8');
 assert.equal(stats.variantsCanonicalized,0);
 assert.ok(hi.includes('href="'+hiUrl+'"'));
});
