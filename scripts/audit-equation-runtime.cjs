#!/usr/bin/env node
'use strict';
// Compilation inventory only: a compiled equation is not proof of correct domain logic.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const engine=require('../assets/generated-equation-calculator.js');
const rows=[];
for(const file of fs.readdirSync(path.join(root,'calculators')).sort()){
 if(!file.endsWith('.html'))continue;
 const html=fs.readFileSync(path.join(root,'calculators',file),'utf8');
 const match=html.match(/window\.FC_EQUATION_CONFIG\s*=\s*("(?:[^"\\]|\\.)*")/);
 if(!match)continue;
 let cfg;try{cfg=JSON.parse(JSON.parse(match[1]));}catch{continue;}
 if(!Array.isArray(cfg.variables)||!Array.isArray(cfg.equations))continue;
 const eqs=engine.prepare(cfg),bad=eqs.filter(eq=>!eq.fn);
 rows.push({path:'calculators/'+file,noindex:/<meta\b[^>]*name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(html),dedicatedRuntime:/<form\b[^>]*data-(?:mortgage|balloon)-tool/i.test(html),total:eqs.length,compiled:eqs.length-bad.length,unsupported:bad.map(({lhs,rhs,formula})=>({lhs,rhs,formula}))});
}
const active=rows.filter(row=>!row.dedicatedRuntime);
const report={generatedAt:new Date().toISOString(),scope:'English root equation configurations; compilation only, not a full-site correctness certificate',summary:{configurations:rows.length,dedicatedRuntime:rows.length-active.length,fullyUnsupported:active.filter(row=>row.compiled===0).length,partiallyUnsupported:active.filter(row=>row.compiled>0&&row.unsupported.length>0).length,fullyCompiled:active.filter(row=>row.compiled>0&&!row.unsupported.length).length},pages:rows};
const output=process.argv[2];
if(output){fs.mkdirSync(path.dirname(path.resolve(output)),{recursive:true});fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');}
console.log(JSON.stringify(report.summary));
