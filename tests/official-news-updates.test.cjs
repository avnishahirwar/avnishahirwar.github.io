'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {parseFeed,SOURCES,isRelevant,renderPage,feedImage}=require('../scripts/refresh-official-news.cjs');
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

test('feed parser extracts only a relevant HTTPS image hosted by the official feed domain',()=>{
 const source=SOURCES[0];
 const block='<item><media:content url="https://pib.gov.in/images/tax-update.jpg" medium="image" type="image/jpeg"/></item>';
 assert.equal(feedImage(block,source),'https://pib.gov.in/images/tax-update.jpg');
 assert.equal(feedImage('<item><media:content url="https://unrelated.example/photo.jpg" medium="image"/></item>',source),'');
 assert.equal(feedImage('<item><media:content url="http://pib.gov.in/photo.jpg" medium="image"/></item>',source),'');
});
test('official updates HTML displays the supplied related image and leaves missing images blank',()=>{
 const rows=[
  {region:'India',category:'Tax',title:'Income tax update',link:'https://pib.gov.in/story',summary:'Tax announcement',image:'https://pib.gov.in/images/tax-update.jpg',date:'2026-12-05T11:00:00Z'},
  {region:'India',category:'Finance',title:'Banking update',link:'https://pib.gov.in/story-2',summary:'Bank announcement',image:'',date:'2026-12-05T10:00:00Z'}
 ];
 const html=renderPage(rows,'2026-12-05T12:00:00Z');
 assert.equal((html.match(/<article class="item"/g)||[]).length,2);
 assert.equal((html.match(/<img class="item-image"/g)||[]).length,1);
 assert.match(html,/src="https:\/\/pib\.gov\.in\/images\/tax-update\.jpg"/);
 assert.match(html,/alt="Income tax update"/);
 assert.match(html,/loading="lazy"/);
 assert.doesNotMatch(html,/item-visual|topicArt|News Source|Original publication|Press Information Bureau/);
});
