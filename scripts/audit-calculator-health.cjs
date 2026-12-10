#!/usr/bin/env node
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const calcRoot=path.join(root,'calculators');
const runtime=fs.readFileSync(path.join(root,'assets','keyword-calculators.js'),'utf8');
const runtimeKeys=new Set();
for(const m of runtime.matchAll(/(?:^|[,{\n])\s*["']?([A-Za-z0-9_-]+)["']?\s*:\s*\{\s*fields\s*:/g))runtimeKeys.add(m[1]);
const equation=require('../assets/generated-equation-calculator.js');
const files=[];const walk=d=>{for(const n of fs.readdirSync(d)){const p=path.join(d,n),s=fs.statSync(p);if(s.isDirectory())walk(p);else if(n.endsWith('.html'))files.push(p);}};walk(calcRoot);
const strip=s=>String(s||'').replace(/<script[\s\S]*?<\/script>/gi,' ').replace(/<style[\s\S]*?<\/style>/gi,' ').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
const has=(h,re)=>re.test(h);
const rows=[];
for(const file of files){
 const html=fs.readFileSync(file,'utf8');
 const rel=path.relative(root,file).replaceAll(path.sep,'/');
 const body=html.match(/<body\b[^>]*>/i)?.[0]||'';
 const key=body.match(/data-calculator=["']([^"']+)["']/i)?.[1]||null;
 const equationMatch=html.match(/window\.FC_EQUATION_CONFIG\s*=\s*("(?:[^"\\]|\\.)*")/);
 let eq=null;
 if(equationMatch){try{const cfg=JSON.parse(JSON.parse(equationMatch[1]));const prepared=equation.prepare(cfg);eq={variables:cfg.variables?.length||0,equations:prepared.length,compiled:prepared.filter(x=>x.fn).length,unsupported:prepared.filter(x=>!x.fn).length};}catch{eq={parseError:true};}}
 const title=strip(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]);
 const h1=strip(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1]);
 const wordCount=(strip(html).match(/\b[\w'-]+\b/g)||[]).length;
 const robots=html.match(/<meta\b[^>]*name=["']robots["'][^>]*content=["']([^"']*)["']/i)?.[1]||'';
 const form=has(html,/<form\b[^>]*id=["']fcNewCalc["']/i);
 const fields=has(html,/(?:id|name)=["']fcNewFields["']/i);
 const output=has(html,/(?:id|name)=["']fcNewOutput["']/i);
 const shared=has(html,/assets\/keyword-calculators\.js/i);
 const fixed=has(html,/assets\/fc-fixed-tools\.js/i);
 const curated=has(html,/assets\/curated-category-calculators\.js/i);
 const mathBatch=has(html,/assets\/math-batch-calculators\.js/i);
 const equationRuntime=has(html,/assets\/generated-equation-calculator\.js/i);
 const runtimeType=shared?'shared':fixed?'fixed':curated?'curated':mathBatch?'math-batch':equationRuntime?'equation':'none';
 const formula=has(html,/(?:formula|calculation|how it works|method|फॉर्मूला|सूत्र)/i);
 const source=has(html,/(?:source|sources|official|reference|स्रोत)/i);
 const faq=has(html,/(?:FAQ|Frequently Asked Questions|faqPage|सामान्य प्रश्न)/i);
 const row={path:rel,key,title,h1,wordCount,noindex:/\bnoindex\b/i.test(robots),robots,form,fields,output,shared,fixed,curated,mathBatch,equationRuntime,runtimeType,formula,source,faq,equation:eq};
 row.category=eq&&eq.parseError?'calculation/formula failure':runtimeType==='equation'&&eq&&eq.unsupported===eq.equations?'fully unsupported runtime':runtimeType==='equation'&&eq&&eq.unsupported>0?'partially unsupported runtime':runtimeType==='shared'&&key&&!runtimeKeys.has(key)?'broken shared runtime binding':runtimeType==='none'?'missing calculator runtime':(runtimeType==='shared'&&(!form||!fields||!output))?'missing shared calculator UI':wordCount<300?'thin/incomplete page':!formula||!source||!faq?'incomplete trust/content': 'healthy by static checks';
 rows.push(row);
}
const counts={};for(const r of rows)counts[r.category]=(counts[r.category]||0)+1;
const report={generatedAt:new Date().toISOString(),scope:'HTML files under calculators/; static checks only, not a browser correctness certificate',runtimeKeys:runtimeKeys.size,pages:rows.length,counts,pages:rows};
const out=process.argv[2]||'reports/calculator-health-audit.json';fs.mkdirSync(path.dirname(path.resolve(root,out)),{recursive:true});fs.writeFileSync(path.resolve(root,out),JSON.stringify(report,null,2)+'\n');
const md=['# Calculator health audit','',`Generated ${report.generatedAt}. Pages checked: **${rows.length}**. Runtime keys detected: **${runtimeKeys.size}**.`,``, 'This is a bounded static audit. It does not certify domain correctness; formula tests and browser tests are separate.','', '## Summary'];
for(const [k,v] of Object.entries(counts).sort((a,b)=>b[1]-a[1]))md.push(`- ${k}: **${v}**`);
for(const category of Object.keys(counts).sort()){
 const list=rows.filter(r=>r.category===category);md.push('',`## ${category} (${list.length})`);
 for(const r of list.slice(0,500)){
  const keyText=r.key?' — key `'+r.key+'`':'';
  const eqText=r.equation?' — equations '+r.equation.compiled+'/'+r.equation.equations+' compiled':'';
  md.push('- '+r.path+keyText+eqText);
 }
}
fs.writeFileSync(path.join(root,'docs/reports/calculator-health-audit.md'),md.join('\n')+'\n');
console.log(JSON.stringify({pages:rows.length,runtimeKeys:runtimeKeys.size,counts,report:'docs/reports/calculator-health-audit.md'}));
