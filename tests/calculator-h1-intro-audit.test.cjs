'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {normalize,extract,groups}=require('../scripts/calculator-h1-intro-audit.cjs');
test('extracts one H1 and the first following intro paragraph, ignoring scripts and templates',()=>{
 const html='<main><p>Updated date label</p><h1>Age Calculator</h1><p>Find calendar age between a birth date and a chosen date.</p><script><h1>Fake</h1></script><template><p>Hidden repeated copy.</p></template></main>';
 const page=extract(html,'calculators/age-calculator.html');
 assert.equal(page.h1,'Age Calculator');
 assert.equal(page.h1Count,1);
 assert.equal(page.intro,'Find calendar age between a birth date and a chosen date.');
 assert.equal(page.locale,'en');
});
test('uses locale-specific buckets and normalized exact duplicate grouping',()=>{
 const rows=[
  {file:'calculators/a.html',locale:'en',h1:'Land Area',intro:'Convert local land units accurately.'},
  {file:'calculators/b.html',locale:'en',h1:' land-area ',intro:'Convert local land units accurately!'},
  {file:'hi/calculators/a.html',locale:'hi',h1:'भूमि माप',intro:'स्थानीय भूमि इकाइयों का रूपांतरण करें।'}
 ];
 assert.equal(groups(rows,'h1').length,1);
 assert.equal(normalize(' Convert local land units accurately! '),normalize('Convert local land units accurately.'));
});
test('normalization preserves meaningful units and Hindi characters',()=>{
 assert.equal(normalize('₹2 प्रति ₹100 / माह'),normalize('₹2 प्रति ₹100 माह'));
 assert.match(normalize('सैकड़ा ब्याज कैलकुलेटर'),/सैकड़ा ब्याज कैलकुलेटर/);
});
test('missing H1 or intro is reported as an empty field',()=>{
 const page=extract('<main><h2>Heading</h2><p>Some content only.</p></main>','calculators/missing.html');
 assert.equal(page.h1,'');
 assert.equal(page.intro,'');
});
