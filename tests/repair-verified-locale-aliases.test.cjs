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
 write(root,'fr/calculators/'+slug+'.html',page('fr',frUrl,'Calculateur AHI','Texte français réellement traduit.','<link rel="alternate" hreflang="en" href="'+enUrl+'"><link rel="alternate" hreflang="fr" href="'+frUrl+'">'));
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

test('keeps only reciprocal, indexable, concept-matched and translated hreflang pairs',t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'fc-reciprocal-hreflang-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 write(root,'config/language-catalogue.json',JSON.stringify({locales:[{code:'en'},{code:'hi'},{code:'fr'},{code:'bn'}]}));
 const enUrl='https://friendlycalculator.in/calculators/sample-tool.html';
 const hiUrl='https://friendlycalculator.in/hi/calculators/sample-tool.html';
 const frUrl='https://friendlycalculator.in/fr/calculators/sample-tool.html';
 const bnUrl='https://friendlycalculator.in/bn/calculators/sample-tool.html';
 const enAlt='<link rel="alternate" hreflang="en" href="'+enUrl+'"><link rel="alternate" hreflang="hi" href="'+hiUrl+'"><link rel="alternate" hreflang="fr" href="'+frUrl+'"><link rel="alternate" hreflang="bn" href="'+bnUrl+'"><link rel="alternate" hreflang="x-default" href="'+enUrl+'">';
 const frAlt='<link rel="alternate" hreflang="fr" href="'+frUrl+'"><link rel="alternate" hreflang="en" href="'+enUrl+'">';
 write(root,'calculators/sample-tool.html',page('en',enUrl,'Sample Tool','Estimate the sample result using the published formula.',enAlt));
 write(root,'hi/calculators/sample-tool.html',page('hi',hiUrl,'नमूना उपकरण','प्रकाशित सूत्र के आधार पर नमूना परिणाम की गणना करें.'));
 write(root,'fr/calculators/sample-tool.html',page('fr',frUrl,'Outil exemple','Estimez le résultat à partir de la formule publiée.',frAlt));
 write(root,'bn/calculators/sample-tool.html','<html lang="bn"><head><meta name="robots" content="noindex,follow"><link rel="canonical" href="'+bnUrl+'"><link rel="alternate" hreflang="en" href="'+enUrl+'"></head><body><main><h1>নমুনা টুল</h1><p>প্রকাশিত সূত্র দিয়ে ফলাফল নির্ণয় করুন।</p></main></body></html>');
 const stats=repair(root,true);
 const en=fs.readFileSync(path.join(root,'calculators/sample-tool.html'),'utf8');
 const hi=fs.readFileSync(path.join(root,'hi/calculators/sample-tool.html'),'utf8');
 const fr=fs.readFileSync(path.join(root,'fr/calculators/sample-tool.html'),'utf8');
 const bn=fs.readFileSync(path.join(root,'bn/calculators/sample-tool.html'),'utf8');
 assert.match(en,/hreflang="fr"/);
 assert.match(en,/hreflang="x-default"/);
 assert.doesNotMatch(en,/hreflang="hi"/);
 assert.doesNotMatch(en,/hreflang="bn"/);
 assert.match(fr,/hreflang="en"/);
 assert.doesNotMatch(hi,/hreflang=/);
 assert.doesNotMatch(bn,/hreflang=/);
 assert.ok(stats.hreflangRemovedNonreciprocal>=1);
 assert.ok(stats.hreflangRemovedNonindexableOrNoncanonical>=1);
 assert.ok(stats.hreflangRemovedFromNonindexableSource>=1);
});
