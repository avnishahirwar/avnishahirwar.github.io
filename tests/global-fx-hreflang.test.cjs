const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const root=path.join(__dirname,'..');
const catalogue=require('../config/language-catalogue.json');
const origin='https://friendlycalculator.in';
const locales=['hi','es','fr','pt','ar','id','bn','ta'];
const allLocales=['en',...catalogue.locales.map(item=>item.code).filter(code=>code!=='en')];
const headOf=html=>html.slice(0,html.toLowerCase().indexOf('</head>'));
const noindexOf=html=>[...headOf(html).matchAll(/<meta\b[^>]*>/gi)].some(match=>{
 const tag=match[0];
 const attrs=[...tag.matchAll(/([^\s=/>]+)\s*=\s*(["'])(.*?)\2/g)];
 const value=name=>attrs.find(attribute=>attribute[1].toLowerCase()===name)?.[3]||'';
 return ['robots','googlebot'].includes(value('name').trim().toLowerCase())&&/\bnoindex\b/i.test(value('content'));
});
const alternatesOf=html=>[...headOf(html).matchAll(/<link\b(?=[^>]*\brel=["']alternate["'])(?=[^>]*\bhreflang=["']([^"']+)["'])(?=[^>]*\bhref=["']([^"']+)["'])[^>]*>/gi)].map(m=>[m[1],m[2]]);
const pageFor=(locale,route)=>path.join(root,locale==='en'?'':locale,'calculators',route);
const expectedCanonical=(locale,route)=>origin+'/'+(locale==='en'?'':locale+'/')+'calculators/'+route;
const hasSelfCanonical=(html,locale,route)=>{
 const head=headOf(html);
 const tag=head.match(/<link\\b(?=[^>]*\\brel=["']canonical["'])(?=[^>]*\\bhref=["']([^"']+)["'])[^>]*>/i);
 return !!tag&&tag[1]===expectedCanonical(locale,route);
};
const indexableLocales=(candidates,route)=>candidates.filter(locale=>{
 const file=pageFor(locale,route);
 if(!fs.existsSync(file)) return false;
 const html=fs.readFileSync(file,'utf8');
 return !noindexOf(html)&&hasSelfCanonical(html,locale,route);
});
const expectedPairs=(locales,route)=>[
 ...locales.map(locale=>[locale,origin+'/'+(locale==='en'?'':locale+'/')+'calculators/'+route]),
 ['x-default',origin+'/calculators/'+route]
];
const sorted=items=>items.slice().sort(([a],[b])=>a.localeCompare(b));

test('all existing localized currency converters load the shared reference-rate client',()=>{
 for(const locale of locales){
  const html=fs.readFileSync(path.join(root,locale,'calculators/currency-converter-calculator.html'),'utf8');
  assert.match(html,/\/assets\/currency-converter-live\.js/,'missing shared FX client: '+locale);
  if(noindexOf(html)||!hasSelfCanonical(html,locale,'currency-converter-calculator.html')) assert.deepEqual(alternatesOf(html),[],locale+' non-canonical or noindex page must not carry hreflang');
  else assert.match(html,/hreflang="x-default"/,'missing x-default hreflang: '+locale);
 }
});

test('English currency converter and German page carry reciprocal hreflang cross-links',()=>{
 const route='currency-converter-calculator.html';
 const english=fs.readFileSync(pageFor('en',route),'utf8');
 const german=fs.readFileSync(pageFor('de',route),'utf8');
 assert.ok(!noindexOf(german),'German currency page is indexable');
 assert.match(german,/hreflang="en"/,'German page must target English');
 assert.match(english,/hreflang="de"/,'English page must target German');
 assert.match(english,/hreflang="x-default"/);
 for(const html of [english,german]) assert.match(html,/\/assets\/currency-converter-live\.js/);
});

test('shared FX client uses free reference rates and preserves a manual fallback',()=>{
 const js=fs.readFileSync(path.join(root,'assets/currency-converter-live.js'),'utf8');
 assert.match(js,/api\.frankfurter\.dev\/v2\/rate/);
 assert.match(js,/rateInput\.readOnly=false/);
 assert.match(js,/text\.manual/);
 assert.match(js,/new Intl\.NumberFormat/);
});

test('generated sitemap check includes hreflang clusters',()=>{
 const output=execFileSync(process.execPath,['scripts/generate-sitemaps.cjs','--check'],{cwd:root,encoding:'utf8'});
 assert.match(output,/language clusters/);
});

test('percentage calculator hreflang cluster contains only indexable published language pages',()=>{
 const route='percentage-calculator.html';
 const candidates=allLocales;
 const expected=expectedPairs(indexableLocales(candidates,route),route);
 for(const locale of candidates){
  const file=pageFor(locale,route);
  if(!fs.existsSync(file)) continue;
  const html=fs.readFileSync(file,'utf8');
  const actual=alternatesOf(html);
  if(noindexOf(html)) assert.deepEqual(actual,[],locale+' noindex page must not carry hreflang');
  else assert.deepEqual(sorted(actual),sorted(expected),locale+'/'+route);
 }
});

test('simple-interest English and Bengali hreflang alternates match indexable published translations',()=>{
 const route='simple-interest-calculator.html';
 const candidates=allLocales;
 const expected=expectedPairs(indexableLocales(candidates,route),route);
 for(const locale of ['en','bn']){
  const file=pageFor(locale,route);
  const html=fs.readFileSync(file,'utf8');
  if(noindexOf(html)||!hasSelfCanonical(html,locale,route)){
   assert.deepEqual(alternatesOf(html),[],locale+'/'+route+' non-canonical or noindex page must not carry hreflang');
   continue;
  }
  assert.deepEqual(sorted(alternatesOf(html)),sorted(expected),locale+'/'+route);
 }
});

test('priority calculator hreflang clusters are complete and reciprocal across indexable locales',()=>{
 const routes=[
  'basic-calculator.html',
  'bike-loan-calculator.html',
  'business-loan-emi-calculator.html',
  'car-loan-calculator.html',
  'discount-calculator.html',
  'ppf-calculator.html'
 ];
 const baseLocales=allLocales;
 const expandedLocales=allLocales;
 for(const route of routes){
  const candidates=route==='basic-calculator.html'?expandedLocales:baseLocales;
  const expected=expectedPairs(indexableLocales(candidates,route),route);
  for(const locale of candidates){
   const file=pageFor(locale,route);
   if(!fs.existsSync(file)) continue;
   const html=fs.readFileSync(file,'utf8');
   const actual=alternatesOf(html);
   if(noindexOf(html)||!hasSelfCanonical(html,locale,route)) assert.deepEqual(actual,[],locale+'/'+route+' non-canonical or noindex page must not carry hreflang');
   else assert.deepEqual(sorted(actual),sorted(expected),locale+'/'+route);
  }
 }
});
