'use strict';
const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..');
const explicit={
 'calculators/dana-giving-calculator.html':'/calculators/buddhist-dana-calculator.html',
 'calculators/dasvandh-calculator.html':'/calculators/sikh-dasvandh-calculator.html',
 'calculators/tithe-calculator.html':'/calculators/faith-giving-tithe-calculator.html',
 'calculators/maaser-calculator.html':'/calculators/jewish-tzedakah-calculator.html'
};
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const files=[];
function walk(dir){for(const name of fs.readdirSync(dir)){if(['.git','node_modules','docs','tests'].includes(name))continue;const p=path.join(dir,name),st=fs.statSync(p);if(st.isDirectory())walk(p);else if(name.endsWith('.html'))files.push(p)}}
walk(root);
const redirects=new Map();
for(const p of files){const rel=path.relative(root,p).replaceAll(path.sep,'/');if(!rel.startsWith('calculators/'))continue;const s=fs.readFileSync(p,'utf8');let target=explicit[rel];if(!target){const m=s.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']https:\/\/friendlycalculator\.in(\/[^"']+)["']/i);if(m&&m[1]!==`/${rel}`&&m[1].startsWith('/calculators/'))target=m[1]}
 if(!target)continue;redirects.set(rel,target);const title=(s.match(/<title[^>]*>([\s\S]*?)<\/title>/i)||[])[1]||'Friendly Calculator';const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title.replace(/\s+/g,' ').trim())}</title><meta name="robots" content="noindex,follow"><link rel="canonical" href="https://friendlycalculator.in${target}"><meta http-equiv="refresh" content="0;url=${target}"></head><body><main><p>This calculator has moved to <a href="${target}">${target}</a>.</p><script>location.replace(${JSON.stringify(target)});</script></main></body></html>\n`;fs.writeFileSync(p,html)}
const indexPath=path.join(root,'assets/calculator-search-index.json');const idx=JSON.parse(fs.readFileSync(indexPath,'utf8'));const aliasUrls=new Set([...redirects.keys()].map(x=>'/'+x));const filtered=idx.filter(x=>!aliasUrls.has(x.url));fs.writeFileSync(indexPath,JSON.stringify(filtered,null,2)+'\n');
console.log(`Consolidated ${redirects.size} duplicate calculator routes; removed ${idx.length-filtered.length} search entries.`);
for(const [from,to] of redirects)console.log(`${from} -> ${to}`);
