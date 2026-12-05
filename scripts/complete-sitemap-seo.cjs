#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const ROOT = process.cwd();
const ORIGIN = 'https://friendlycalculator.in';
const skip = new Set(['404.html','offline.html','google09d3278d6d57b1a4.html']);
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function strip(s){return s.replace(/<script[\s\S]*?<\/script>/gi,' ').replace(/<style[\s\S]*?<\/style>/gi,' ').replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/&ndash;/g,'–').replace(/&mdash;/g,'—').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();}
function trim(s,max=158){s=s.replace(/\s+/g,' ').trim();if(s.length<=max)return s;let x=s.slice(0,max-1).replace(/\s+\S*$/,'').replace(/[ ,;:|–—-]+$/,'').trim();return x+'.';}
function sitemapUrls(){const out=new Set();for(const f of fs.readdirSync(ROOT).filter(f=>/^sitemap.*\.xml$/i.test(f))){const x=fs.readFileSync(path.join(ROOT,f),'utf8');for(const m of x.matchAll(/<loc>\s*(https:\/\/friendlycalculator\.in\/[^<]+?)\s*<\/loc>/gi))out.add(m[1]);}return out;}
function localPath(url){const u=new URL(url);let p=u.pathname.replace(/^\//,'');if(!p||p.endsWith('/'))p+=(p?'index.html':'index.html');return path.join(ROOT,p);}
function canonicalFor(file){const rel=path.relative(ROOT,file).split(path.sep).join('/');return ORIGIN+'/'+(rel==='index.html'?'':rel.endsWith('/index.html')?rel.slice(0,-'index.html'.length):rel);}
function processPage(file,url){if(!fs.existsSync(file)||skip.has(path.basename(file)))return 0;let h=fs.readFileSync(file,'utf8');if(/<meta\b[^>]*\b(?:name=["'](?:robots|googlebot)["'][^>]*\bcontent=["'][^"']*noindex|content=["'][^"']*noindex[^"']*["'][^>]*\bname=["'](?:robots|googlebot)["'])/i.test(h))return 0;if(!/<head\b/i.test(h)||!/<\/head>/i.test(h))return 0;let changed=false;
 if(!/<link\b[^>]*\brel=["']canonical["'][^>]*>/i.test(h)&&!/<link\b[^>]*\bhref=["'][^"']+["'][^>]*\brel=["']canonical["'][^>]*>/i.test(h)){h=h.replace(/<\/head>/i,`<link rel="canonical" href="${url}">\n</head>`);changed=true;}
 let tm=h.match(/<title[^>]*>([\s\S]*?)<\/title>/i);let title=tm?strip(tm[1]):'';
 if(!title){const hm=h.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);title=hm?strip(hm[1]):path.basename(file,'.html').replace(/[-_]+/g,' ').replace(/\b\w/g,c=>c.toUpperCase());title=trim(title,58)+' | Friendly Calculator';h=h.replace(/<head[^>]*>/i,m=>m+`\n<title>${esc(title)}</title>`);changed=true;}
 let dm=h.match(/<meta\b[^>]*\bname=["']description["'][^>]*\bcontent=["']([^"']*)["'][^>]*>/i)||h.match(/<meta\b[^>]*\bcontent=["']([^"']*)["'][^>]*\bname=["']description["'][^>]*>/i);
 if(!dm){let p='';for(const m of h.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)){const x=strip(m[1]);if(x.length>=55){p=x;break;}}if(!p)p=title.replace(/\s*\|\s*Friendly Calculator\s*$/,'')+' — free online calculator and practical guide from Friendly Calculator.';p=trim(p);h=h.replace(/<\/head>/i,`<meta name="description" content="${esc(p)}">\n</head>`);changed=true;}
 if(changed){fs.writeFileSync(file,h);return 1;}return 0;}
const urls=sitemapUrls();let changed=0,eligible=0;for(const url of urls){const file=localPath(url);if(fs.existsSync(file)){eligible++;changed+=processPage(file,url);}}
console.log(`Checked ${urls.size} sitemap URLs; ${eligible} local indexable candidates; updated ${changed} pages.`);
