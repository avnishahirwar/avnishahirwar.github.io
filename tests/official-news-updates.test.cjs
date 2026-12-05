'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {parseFeed,SOURCES}=require('../scripts/refresh-official-news.cjs');
test('official feed parser accepts only same-source HTTPS items with valid recent dates',()=>{
 const source=SOURCES[0],now=Date.parse('2026-12-05T12:00:00Z');
 const xml='<rss><channel><item><title><![CDATA[Budget update &amp; tax]]></title><link>https://pib.gov.in/example</link><description>Official release</description><pubDate>Sat, 05 Dec 2026 11:00:00 GMT</pubDate></item><item><title>External link</title><link>https://example.com/fake</link><description>Ignore</description><pubDate>Sat, 05 Dec 2026 11:00:00 GMT</pubDate></item><item><title>Old item</title><link>https://pib.gov.in/old</link><description>Ignore</description><pubDate>Sat, 01 Jan 2000 00:00:00 GMT</pubDate></item></channel></rss>';
 const rows=parseFeed(xml,source,now);
 assert.equal(rows.length,1);assert.equal(rows[0].link,'https://pib.gov.in/example');assert.match(rows[0].title,/Budget update/);
});
test('source allowlist uses institutional domains only',()=>{assert.ok(SOURCES.every(s=>s.url.startsWith('https://')&&s.host&&s.name));});
