'use strict';
const fs=require('node:fs');
const root='/home/ubuntu/avnishahirwar.github.io';
const directory=root+'/calculator/site-directory.html';
let html=fs.readFileSync(directory,'utf8');
if(!html.includes('/calculator/my-tools.html')){
  const block='<section class="fc-content" data-fc-my-tools-link="1"><h2>Personal tools</h2><p>Reopen recently visited calculators or manage browser-only favourites without an account.</p><p><a class="btn" href="/calculator/my-tools.html">Open My calculators</a></p></section>';
  html=html.replace('</main>',block+'</main>');
  fs.writeFileSync(directory,html);
}
const sitemap=root+'/sitemap.xml';
let xml=fs.readFileSync(sitemap,'utf8');
const url='<url><loc>https://friendlycalculator.in/calculator/my-tools.html</loc><changefreq>monthly</changefreq><priority>0.5</priority></url>';
if(!xml.includes('https://friendlycalculator.in/calculator/my-tools.html')) xml=xml.replace('</urlset>',url+'</urlset>');
fs.writeFileSync(sitemap,xml);
console.log('Updated site directory and sitemap.');
