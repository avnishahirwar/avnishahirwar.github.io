#!/usr/bin/env node
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const ROOT=path.resolve(__dirname,'..');
const OUT=path.join(ROOT,'artifacts');
const SKIP=new Set(['.git','node_modules','vendor','dist','coverage','artifacts','tests','admin','avnish-ai','translation-pilot']);
function walk(dir,rel=''){
 if(!fs.existsSync(dir))return [];
 return fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry=>{
  const full=path.join(dir,entry.name),next=path.posix.join(rel,entry.name);
  if(entry.isDirectory())return entry.name.startsWith('.')||SKIP.has(entry.name)?[]:walk(full,next);
  return entry.isFile()&&entry.name.toLowerCase().endsWith('.html')&&next.split('/').includes('calculators')?[next]:[];
 });
}
function decode(s){
 return String(s||'').replace(/&nbsp;|&#160;/gi,' ').replace(/&amp;/gi,'&').replace(/&quot;/gi,'"').replace(/&#39;|&apos;/gi,"'").replace(/&lt;/gi,'<').replace(/&gt;/gi,'>').replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi,(_,n)=>String.fromCodePoint(parseInt(n,16)));
}
function textOf(s){return decode(String(s||'').replace(/<[^>]*>/g,' ')).replace(/\s+/g,' ').trim();}
function normalize(s){return textOf(s).normalize('NFKC').toLocaleLowerCase().replace(/[^\p{L}\p{M}\p{N}₹%]+/gu,' ').replace(/\s+/g,' ').trim();}
function visible(s){
 return String(s||'').replace(/<!--[\s\S]*?-->/g,' ')
  .replace(/<(script|style|noscript|template|svg)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,' ');
}
function extract(html,file){
 const shown=visible(html);
 const primary=(shown.match(/<main\b[\s\S]*?<\/main>/i)||shown.match(/<article\b[\s\S]*?<\/article>/i)||[])[0]||shown;
 // Some older templates place the visible hero H1 immediately before <main>.
 // Fall back to the whole visible document when the selected main/article has no H1.
 const main=/<h1\b/i.test(primary)?primary:shown;
 const h=[...main.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map(m=>textOf(m[1])).filter(Boolean);
 let intro='';
 const h1Match=/<h1\b[^>]*>[\s\S]*?<\/h1>/i.exec(main);
 if(h1Match){
  const after=main.slice(h1Match.index+h1Match[0].length);
  const paragraphs=[...after.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map(m=>textOf(m[1])).filter(Boolean);
  const candidate=paragraphs.find(p=>!/^(?:updated|last updated|checked on|last reviewed|mis à jour|mis a jour|actualizado|actualisée|actualisé|última actualización|آخر تحديث|آخر مراجعة|अद्यतन|अपडेट|अपडेट किया गया)\b/i.test(p));
  intro=candidate||'';
 }
 const parts=file.split('/');
 const idx=parts.lastIndexOf('calculators');
 const locale=idx===0?'en':(parts[idx-1]||'unknown');
 const refresh=/<meta\b[^>]*http-equiv=["']refresh["']/i.test(html);
 const canonicalTag=/<link\b[^>]*rel=["']canonical["'][^>]*>/i.exec(html)?.[0]||'';
 const canonicalHref=/href=["']([^"']+)["']/i.exec(canonicalTag)?.[1]||'';
 const canonicalPath=canonicalHref.replace(/^https?:\/\/[^/]+/i,'').split(/[?#]/)[0];
 const expected='/'+file.replace(/\\/g,'/');
 const canonicalMismatch=Boolean(canonicalPath&&canonicalPath!==expected);
 return {file,locale,h1:h[0]||'',h1Count:h.length,intro,wordCount:intro?intro.split(/\s+/).length:0,redirectOnly:refresh||canonicalMismatch};
}
function groups(rows,key){
 const map=new Map();
 for(const row of rows){const k=normalize(row[key]);if(!k)continue;const group=map.get(k)||[];group.push(row);map.set(k,group);}
 return [...map.entries()].filter(([,items])=>items.length>1).map(([value,items])=>({value,count:items.length,pages:items.map(x=>x.file)})).sort((a,b)=>b.count-a.count||a.value.localeCompare(b.value));
}
function audit(root=ROOT){
 const files=walk(path.join(root,'calculators'),'calculators').concat(
  fs.readdirSync(root,{withFileTypes:true}).filter(e=>e.isDirectory()&&!e.name.startsWith('.')&&!SKIP.has(e.name)&&e.name!=='calculators').flatMap(e=>walk(path.join(root,e.name),e.name))
 ).filter((v,i,a)=>a.indexOf(v)===i).sort();
 const rows=files.map(file=>extract(fs.readFileSync(path.join(root,file),'utf8'),file)).filter(row=>!row.redirectOnly);
 const locales={};for(const r of rows)locales[r.locale]=(locales[r.locale]||0)+1;
 const duplicateH1=[],duplicateIntro=[],duplicatePair=[],repeatedOpenings=[];
 for(const locale of Object.keys(locales)){
  const subset=rows.filter(r=>r.locale===locale);
  for(const g of groups(subset,'h1'))duplicateH1.push({locale,...g});
  for(const g of groups(subset,'intro'))duplicateIntro.push({locale,...g});
  const pairMap=new Map();
  for(const r of subset){const k=normalize(r.h1)+' || '+normalize(r.intro);if(!normalize(r.h1)||!normalize(r.intro))continue;const v=pairMap.get(k)||[];v.push(r.file);pairMap.set(k,v);}
  for(const [value,pages] of pairMap)if(pages.length>1)duplicatePair.push({locale,value,count:pages.length,pages});
  const openingMap=new Map();
  for(const r of subset){const tokens=normalize(r.intro).split(' ').filter(Boolean);if(tokens.length<8)continue;const k=tokens.slice(0,8).join(' ');const v=openingMap.get(k)||[];v.push(r.file);openingMap.set(k,v);}
  for(const [value,pages] of openingMap)if(pages.length>=3)repeatedOpenings.push({locale,value,count:pages.length,pages});
 }
 const report={
  generatedAt:new Date().toISOString(),
  scope:'Canonical calculator routes beneath /calculators/ across repository locales. Redirect-only aliases and the translation-pilot staging tree are excluded. This is a source-code audit; it does not assert Google indexing or AdSense approval.',
  totalPages:rows.length,localeCounts:locales,
  missingH1:rows.filter(r=>!r.h1).map(r=>r.file),
  multipleH1:rows.filter(r=>r.h1Count>1).map(r=>({file:r.file,count:r.h1Count})),
  missingIntro:rows.filter(r=>!r.intro).map(r=>r.file),
  shortIntro:rows.filter(r=>r.intro&&r.wordCount<12).map(r=>({file:r.file,wordCount:r.wordCount,intro:r.intro})),
  duplicateH1,duplicateIntro,duplicateH1AndIntro:duplicatePair,
  repeatedIntroOpenings:repeatedOpenings,
  rows
 };
 fs.mkdirSync(OUT,{recursive:true});
 fs.writeFileSync(path.join(OUT,'calculator-h1-intro-uniqueness.json'),JSON.stringify(report,null,2)+'\n');
 const top=(arr)=>arr.slice(0,80).map(g=>'- **'+g.locale+' · '+g.count+' pages:** '+g.value+' — '+g.pages.slice(0,12).join(', ')+(g.pages.length>12?' …':''));
 const md=[
 '# Calculator H1 + intro uniqueness audit','',
 'Generated: '+report.generatedAt,'',
 '## Scope','',
 report.scope,'',
 '- H1 and intro matching is exact after Unicode normalization, punctuation removal and whitespace normalization.',
 '- Repeated first-eight-word openings are a review signal only; they are not automatically classified as duplicate content.',
 '- No pages are modified, noindex-tagged or removed by this audit.','',
 '## Inventory','',
 '- Calculator pages: '+report.totalPages,
 '- Locales: '+Object.keys(locales).length,
 '- Missing H1: '+report.missingH1.length,
 '- Multiple H1: '+report.multipleH1.length,
 '- Missing intro paragraph: '+report.missingIntro.length,
 '- Intro paragraphs under 12 words (triage only): '+report.shortIntro.length,
  '- Short-intro counts are editorial triage signals, not an AdSense policy assessment. Review page depth, examples, formulas, assumptions, FAQs and internal links before changing a page.',
 '- Duplicate H1 groups: '+duplicateH1.length,
 '- Duplicate intro groups: '+duplicateIntro.length,
 '- Duplicate H1 + intro pairs: '+duplicatePair.length,
 '- Repeated intro openings (3+ pages): '+repeatedOpenings.length,'',
 '## Duplicate H1 groups','',...top(duplicateH1),'',
 '## Duplicate intro paragraph groups','',...top(duplicateIntro),'',
 '## Exact duplicate H1 + intro pairs','',...top(duplicatePair),'',
 '## Repeated intro openings requiring editorial review','',...top(repeatedOpenings),'',
 '## Release notes','',
 'This report is an editorial triage artifact. Before rewriting, review the actual calculator behaviour, local terminology, units, formula, worked example and assumptions. Do not mechanically replace intros with spun synonyms. Preserve routes, canonical URLs, language alternates, header/footer, existing calculator functionality and the Friendly Calculator SEO Content Calendar.'
 ].join('\n')+'\n';
 fs.writeFileSync(path.join(OUT,'calculator-h1-intro-uniqueness.md'),md);
 return report;
}
if(require.main===module){const r=audit();console.log(JSON.stringify({pages:r.totalPages,locales:Object.keys(r.localeCounts).length,missingH1:r.missingH1.length,missingIntro:r.missingIntro.length,duplicateH1Groups:r.duplicateH1.length,duplicateIntroGroups:r.duplicateIntro.length,duplicatePairs:r.duplicateH1AndIntro.length,report:'artifacts/calculator-h1-intro-uniqueness.md'}));}
module.exports={walk,normalize,extract,groups,audit};
