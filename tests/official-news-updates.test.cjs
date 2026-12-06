'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {parseFeed,SOURCES,isRelevant,renderPage}=require('../scripts/refresh-official-news.cjs');
test('official feed parser accepts only same-source HTTPS items with valid recent dates',()=>{
 const source=SOURCES[0],now=Date.parse('2026-12-05T12:00:00Z');
 const xml='<rss><channel><item><title><![CDATA[Budget update &amp; tax]]></title><link>https://pib.gov.in/example</link><description>Official release</description><pubDate>Sat, 05 Dec 2026 11:00:00 GMT</pubDate></item><item><title>External link</title><link>https://example.com/fake</link><description>Ignore</description><pubDate>Sat, 05 Dec 2026 11:00:00 GMT</pubDate></item><item><title>Old item</title><link>https://pib.gov.in/old</link><description>Ignore</description><pubDate>Sat, 01 Jan 2000 00:00:00 GMT</pubDate></item></channel></rss>';
 const rows=parseFeed(xml,source,now);
 assert.equal(rows.length,1);assert.equal(rows[0].link,'https://pib.gov.in/example');assert.match(rows[0].title,/Budget update/);
});
test('source allowlist uses institutional domains only',()=>{assert.ok(SOURCES.every(s=>s.url.startsWith('https://')&&s.host&&s.name));});

test('coverage includes India and international/global financial institutions',()=>{
 assert.ok(SOURCES.some(x=>x.region==='India'&&x.host==='rbi.org.in'));
 assert.ok(SOURCES.some(x=>x.region==='International & Global'&&x.host==='federalreserve.gov'));
 assert.ok(SOURCES.some(x=>x.region==='International & Global'&&x.host==='ecb.europa.eu'));
 assert.ok(SOURCES.some(x=>x.region==='International & Global'&&x.host==='bls.gov'));
});
test('news relevance filter prioritizes calculator-related economic topics',()=>{
 assert.equal(isRelevant('Central bank holds policy interest rate','Monetary policy decision'),true);
 assert.equal(isRelevant('Consumer price inflation rises','Latest CPI data'),true);
 assert.equal(isRelevant('Celebrity wedding announced','Entertainment news'),false);
});
test('official updates page keeps India and global coverage in distinct sections',()=>{
 const page=renderPage([{region:'India',category:'Finance',source:'RBI',title:'Policy rate',link:'https://rbi.org.in/x',summary:'',date:'2026-12-05T11:00:00Z'},{region:'International & Global',category:'Rates',source:'Federal Reserve',title:'Federal funds rate',link:'https://federalreserve.gov/x',summary:'',date:'2026-12-05T11:00:00Z'}],'2026-12-05T12:00:00Z');
 assert.match(page,/India & International \/ Global Updates/);
 assert.match(page,/<h2>India<\/h2>/);
 assert.match(page,/<h2>International &amp; Global<\/h2>/);
});

test('official updates HTML renders clean cards with topic illustrations and no publisher label',()=>{
 const source=SOURCES[0],now=Date.parse('2026-12-05T12:00:00Z');
 const xml='<rss><channel><item><title>Banking update</title><link>https://pib.gov.in/example</link><description>Notice&nbsp;&ndash; &ldquo;Bank&rdquo; &amp; finance</description><pubDate>Sat, 05 Dec 2026 11:00:00 GMT</pubDate></item><item><title>Tax banking update</title><link>https://pib.gov.in/example-2</link><description>Rates and tax</description><pubDate>Sat, 05 Dec 2026 10:00:00 GMT</pubDate></item></channel></rss>';
 const rows=parseFeed(xml,source,now);
 assert.equal(rows.length,2);
 const html=renderPage(rows,'2026-12-05T12:00:00Z');
 assert.equal((html.match(/<article class="item"/g)||[]).length,2);
 assert.doesNotMatch(html,/\\n<article/);
 assert.match(html,/Notice – “Bank” &amp; finance/);
 assert.doesNotMatch(html,/&nbsp;|&ndash;|&ldquo;|&rdquo;|&amp;amp;/);
 assert.ok(html.includes('<h3>Banking update</h3>'));
 assert.equal((html.match(/class="item-visual"/g)||[]).length,2);
 assert.match(html,/Tax update illustration/);
 assert.doesNotMatch(html,/Original publication|News Source|Press Information Bureau/);
 assert.doesNotMatch(html,/href="https:\/\/pib\.gov\.in/);
});

test('the friendly /news/rss.xml alias is discoverable and refreshed with the official updates feed',()=>{
 const root=path.resolve(__dirname,'..');
 const newsroom=fs.readFileSync(path.join(root,'news/index.html'),'utf8');
 const workflow=fs.readFileSync(path.join(root,'.github/workflows/official-news-updates.yml'),'utf8');
 const alias=fs.readFileSync(path.join(root,'news/rss.xml'),'utf8');
 const official=fs.readFileSync(path.join(root,'news/official-updates.xml'),'utf8');
 assert.equal(alias,official);
 assert.match(alias,/<rss version="2\.0">[\s\S]*?<title>Friendly Calculator — Official Updates<\/title>/);
 assert.match(newsroom,/<link rel="alternate" type="application\/rss\+xml" title="Friendly Calculator Official News Updates" href="https:\/\/friendlycalculator\.in\/news\/rss\.xml">/);
 assert.match(newsroom,/href="\/news\/rss\.xml">Free live-news RSS feed<\/a>/);
 assert.match(workflow,/git add news\/official-updates\.html news\/official-updates\.xml news\/rss\.xml/);
});
