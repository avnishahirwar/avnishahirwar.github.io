#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const NEWS = path.join(ROOT, 'news');
const OUT = path.join(NEWS, 'daily.html');
const SITE = 'https://friendlycalculator.in';
function esc(v) { return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
function readArticles() {
  const rows = [];
  for (const name of fs.readdirSync(NEWS)) {
    if (!name.endsWith('.html') || name === 'index.html' || name === 'daily.html') continue;
    const text = fs.readFileSync(path.join(NEWS, name), 'utf8');
    const blocks = [...text.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
    for (const block of blocks) { try { const data = JSON.parse(block[1].trim()); if (data && data['@type'] === 'NewsArticle' && data.headline && data.datePublished) rows.push({headline:data.headline, description:data.description || '', datePublished:data.datePublished, url:`${SITE}/news/${name}`}); } catch {} }
  }
  return [...new Map(rows.map(row => [row.url, row])).values()].sort((a,b) => Date.parse(b.datePublished) - Date.parse(a.datePublished));
}
function render() {
  const date = process.env.REPORT_DATE || new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Kolkata', year:'numeric', month:'2-digit', day:'2-digit'}).format(new Date());
  const articles = readArticles();
  const cards = articles.slice(0, 12).map(a => `<article class="card"><p class="date">${esc(new Date(a.datePublished).toLocaleString('en-IN', {timeZone:'Asia/Kolkata', dateStyle:'medium', timeStyle:'short'}))} IST</p><h2><a href="${esc(a.url)}">${esc(a.headline)}</a></h2><p>${esc(a.description)}</p></article>`).join('\n');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Daily News Brief | Friendly Calculator</title><meta name="description" content="A daily refreshed list of Friendly Calculator's latest source-linked NewsArticle pages."><meta name="robots" content="index,follow"><link rel="canonical" href="${SITE}/news/daily.html"><link rel="stylesheet" href="/assets/site-shell.css"><style>body{margin:0;background:#f5f7fa;color:#172638;font:16px/1.65 system-ui,sans-serif}.wrap{width:min(940px,92%);margin:auto}main{padding:28px 0 56px}.hero,.card{background:#fff;border:1px solid #dfe5eb;border-radius:14px;padding:20px;margin:16px 0}.hero{border-top:4px solid #d8bd82}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px}.grid .card{margin:0}.date{color:#647589;font-size:.9rem}.card h2{font-size:1.15rem;line-height:1.3}.card a{color:#174d72}.note{background:#eef3f7;padding:14px;border-radius:8px}</style></head><body><main class="wrap"><p><a href="/news/">← Newsroom</a></p><section class="hero"><p>FRIENDLY CALCULATOR · DAILY NEWS READINESS</p><h1>Daily News Brief</h1><p>Refreshed on ${esc(date)} (IST). This page lists the latest source-linked NewsArticle pages already published by Friendly Calculator. It does not invent a headline when no verified editorial article has been prepared.</p><p class="note"><strong>Editorial status:</strong> ${articles.length ? `The current repository contains ${articles.length} source-linked NewsArticle pages; the newest entries are shown below.` : 'No source-linked NewsArticle is available yet. The page remains ready for the next verified editorial update.'}</p></section><section class="grid">${cards || '<article class="card"><h2>No verified daily article yet</h2><p>Editors should add a source-linked article before it is presented as news.</p></article>'}</section></main><script src="/assets/site-shell.js?v=20261201-dynamic-count-v1" defer></script></body></html>`;
}
function main() { const html = render(); if (process.argv.includes('--check')) { if (!fs.existsSync(OUT) || fs.readFileSync(OUT, 'utf8') !== html) throw new Error('news/daily.html is stale. Run node scripts/generate-daily-news.cjs.'); console.log('Daily News readiness check passed.'); return; } fs.writeFileSync(OUT, html); console.log('Generated news/daily.html.'); }
if (require.main === module) main();
module.exports = {readArticles, render};
