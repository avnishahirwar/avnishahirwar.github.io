#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const { LlmClient, messageText } = await import(pathToFileURL('/home/ubuntu/skills/builtin-llm-models/lib/llm.mjs').href);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'translation-pilot-hi');
const MODEL = process.env.TRANSLATION_MODEL || 'gpt-6-luna';
const ALT_BASE = process.env.TRANSLATION_API_BASE?.replace(/\/+$/, '');
const ALT_KEY = process.env.TRANSLATION_API_KEY;
const SKIP = new Set(['script','style','noscript','template','code','pre','kbd','samp','textarea','svg','math']);
const TAG = /<!--[^]*?-->|<![^>]*>|<\/?[A-Za-z][^>]*>/g;
const PROTECT = /https?:\/\/[^\s<>"']+|\/[^\s<>"']+\.html(?:#[^\s<>"']*)?|\b\d+(?:[.,]\d+)*(?:\s?(?:%|kg|g|mg|km|m|cm|mm|₹|INR|USD|EUR|years?|months?|days?|hours?|minutes?|seconds?))?\b|\b[A-Z][A-Z0-9_]{1,}\b/g;

function htmlUnescape(s) { return s.replace(/&(#(?:x[\da-f]+|\d+)|amp|lt|gt|quot|apos|nbsp);/gi, e => { const n=e.slice(1,-1).toLowerCase(); if(n==='amp')return '&'; if(n==='lt')return '<'; if(n==='gt')return '>'; if(n==='quot')return '"'; if(n==='apos')return "'"; if(n==='nbsp')return ' '; if(n.startsWith('#x'))return String.fromCodePoint(parseInt(n.slice(2),16)); if(n.startsWith('#'))return String.fromCodePoint(parseInt(n.slice(1),10)); return e; }); }
function htmlEscape(s) { return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'); }
function tokenize(html) {
  const pieces=[]; let cursor=0; let skip=[];
  for(const m of html.matchAll(TAG)) {
    if(m.index>cursor){ const raw=html.slice(cursor,m.index); pieces.push({type:skip.length?'raw':'text',value:raw}); }
    const raw=m[0]; pieces.push({type:'raw',value:raw});
    const parsed=raw.match(/^<\s*(\/?)\s*([\w:-]+)/);
    if(parsed){ const closing=parsed[1]==='/'; const tag=parsed[2].toLowerCase(); if(closing){const i=skip.lastIndexOf(tag); if(i>=0)skip=skip.slice(0,i);} else if(SKIP.has(tag)&&!/\/\s*>$/.test(raw)) skip.push(tag); }
    cursor=m.index+raw.length;
  }
  if(cursor<html.length){const raw=html.slice(cursor); pieces.push({type:skip.length?'raw':'text',value:raw});}
  return pieces;
}
function protect(s){const kept=[]; const input=s.replace(PROTECT,v=>{const k=`ZXQKEEP${kept.length}QXZ`; kept.push([k,v]); return k;}); return {input,kept};}
function restore(s, kept){let out=s; for(const [k,v] of kept){if(out.split(k).length-1!==1) throw new Error(`token ${k} was not preserved exactly once`); out=out.replace(k,v);} if(/ZXQKEEP\d+QXZ/.test(out))throw new Error('unknown protected token'); return out;}
async function translate(values){
  const protectedItems=values.map(protect);
  if (ALT_BASE || ALT_KEY) {
    if (!ALT_BASE || !ALT_KEY) throw new Error('Set both TRANSLATION_API_BASE and TRANSLATION_API_KEY for the alternative provider.');
    const response=await fetch(`${ALT_BASE}/chat/completions`,{method:'POST',headers:{'content-type':'application/json',authorization:`Bearer ${ALT_KEY}`},body:JSON.stringify({model:MODEL,max_completion_tokens:3500,messages:[
      {role:'system',content:'You are a careful professional Hindi translator for a calculator website. Translate every supplied English text string into natural, clear Hindi. Preserve every ZXQKEEP...QXZ token exactly once in its matching string. Do not translate or change brand names, formulas, units, URL paths, numbers, abbreviations, or factual meaning. Return only JSON with a translations array.'},
      {role:'user',content:JSON.stringify(protectedItems.map(x=>x.input))}
    ],response_format:{type:'json_object'}})});
    const body=await response.json().catch(()=>({}));
    if(!response.ok) throw new Error(`Alternative translation API HTTP ${response.status}`);
    const content=body.choices?.[0]?.message?.content;
    if(typeof content!=='string') throw new Error('Alternative translation API returned no message content.');
    const data=JSON.parse(content);
    if(!Array.isArray(data.translations)||data.translations.length!==values.length) throw new Error('translation count mismatch');
    return data.translations.map((x,i)=>restore(x,protectedItems[i].kept));
  }
  const llm=new LlmClient({timeoutMs:300000,maxRetries:3});
  const resp=await llm.chat({model:MODEL,reasoning:{effort:'low'},max_completion_tokens:3500,messages:[
    {role:'system',content:'You are a careful professional Hindi translator for a calculator website. Translate every supplied English text string into natural, clear Hindi. Preserve every ZXQKEEP...QXZ token exactly once in its matching string. Do not translate or change brand names, formulas, units, URL paths, numbers, abbreviations, or factual meaning. Return only JSON matching the requested schema.'},
    {role:'user',content:JSON.stringify(protectedItems.map(x=>x.input))}
  ],response_format:{type:'json_schema',json_schema:{name:'translations',strict:true,schema:{type:'object',properties:{translations:{type:'array',items:{type:'string'}}},required:['translations'],additionalProperties:false}}}});
  const data=JSON.parse(messageText(resp));
  if(!Array.isArray(data.translations)||data.translations.length!==values.length) throw new Error('translation count mismatch');
  return data.translations.map((x,i)=>restore(x,protectedItems[i].kept));
}
async function translateSafely(values){
  try { return await translate(values); }
  catch (error) {
    if (values.length <= 1) throw error;
    const mid=Math.ceil(values.length/2);
    return [...await translateSafely(values.slice(0,mid)), ...await translateSafely(values.slice(mid))];
  }
}
async function main(){
  const files=[];
  async function walk(dir){for(const e of await fs.readdir(dir,{withFileTypes:true})){const p=path.join(dir,e.name); if(e.isDirectory())await walk(p); else if(e.name.endsWith('.html')){const s=await fs.readFile(p,'utf8'); if(s.includes('data-locale-publication="fallback"'))files.push(p);}}}
  await walk(path.join(ROOT,'hi')); files.sort(); const apply=process.argv.includes('--apply'); const limitArg=process.argv.find(x=>x.startsWith('--limit=')); const limit=limitArg?Number(limitArg.split('=')[1]):(apply?files.length:3); const selected=files.slice(0,limit); if(!apply) await fs.rm(OUT,{recursive:true,force:true});
  for(const file of selected){const original=await fs.readFile(file,'utf8'); const pieces=tokenize(original); const slots=pieces.filter(x=>x.type==='text'&&htmlUnescape(x.value).trim()); const values=slots.map(x=>htmlUnescape(x.value)); const translated=await translateSafely(values); let j=0; for(const p of pieces) if(p.type==='text'&&htmlUnescape(p.value).trim()) p.value=htmlEscape(translated[j++]); let output=pieces.map(x=>x.value).join(''); if(apply){output=output.replace('<meta name="robots" content="noindex,follow" data-locale-publication="fallback">','<meta name="robots" content="index,follow,max-image-preview:large" data-locale-publication="translated">').replaceAll('"inLanguage": "en-IN"','"inLanguage": "hi-IN"').replaceAll('"inLanguage":"en-IN"','"inLanguage":"hi-IN"'); const tmp=file+'.translated-tmp'; await fs.writeFile(tmp,output); await fs.rename(tmp,file);} else {const rel=path.relative(ROOT,file); const dest=path.join(OUT,rel); await fs.mkdir(path.dirname(dest),{recursive:true}); await fs.writeFile(dest,output);} console.log(`${apply?'translated':'pilot'} ${path.relative(ROOT,file)}: ${values.length} text nodes`); }
  console.log(`${apply?'Applied':'Wrote review-only'} ${selected.length} Hindi pages`);
}
main().catch(e=>{console.error(e.stack||e);process.exitCode=1;});
