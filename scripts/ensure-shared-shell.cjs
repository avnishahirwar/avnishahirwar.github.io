#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const ORIGIN = 'https://friendlycalculator.in';
function localFile(pathname) {
  let decoded = pathname;
  try { decoded = decodeURIComponent(pathname); } catch {}
  const relative = decoded === '/' ? 'index.html' : decoded.replace(/^\\/+/, '').replace(/\\/$/, '/index.html');
  const file = path.resolve(ROOT, relative);
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) return null;
  return file;
}
function main() {
  const xml = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
  const urls = xml.split('<loc>').slice(1).map(part => part.split('</loc>')[0]);
  let checked = 0, updated = 0;
  const skipped = [];
  for (const value of urls) {
    let url;
    try { url = new URL(value); } catch { continue; }
    if (url.origin !== ORIGIN || url.search || url.hash) continue;
    const file = localFile(url.pathname);
    if (!file || !fs.existsSync(file) || !fs.statSync(file).isFile()) continue;
    let html = fs.readFileSync(file, 'utf8');
    if (!html.includes('</head>')) { skipped.push(url.pathname); continue; }
    const additions = [];
    if (!html.includes('/assets/site-shell.css')) additions.push('  <link rel="stylesheet" href="/assets/site-shell.css">');
    if (!html.includes('/assets/site-shell.js')) additions.push('  <script src="/assets/site-shell.js" defer></script>');
    checked++;
    if (!additions.length) continue;
    html = html.replace('</head>', additions.join('\\n') + '\\n</head>');
    fs.writeFileSync(file, html);
    updated++;
  }
  console.log('Shared shell audit: checked ' + checked + ' canonical sitemap pages; updated ' + updated + '; skipped ' + skipped.length + '.');
  if (skipped.length) console.log(skipped.join('\\n'));
}
if (require.main === module) main();
module.exports = { localFile };
