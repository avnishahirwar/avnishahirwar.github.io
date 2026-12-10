#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const ROOT = path.resolve(__dirname, '..');
const OUTPUT = path.join(ROOT, 'news', 'official-updates.html');
const RSS_OUTPUT = path.join(ROOT, 'news', 'official-updates.xml');
const RSS_ALIAS_OUTPUT = path.join(ROOT, 'news', 'rss.xml');
const SITE = 'https://friendlycalculator.in';
const MAX_AGE_DAYS = 10;
const MAX_ITEMS = 60;
const SOURCES = [
  {name:'Press Information Bureau', host:'pib.gov.in', url:'https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=1', region:'India', category:'Government, Economy & Business'},
  {name:'Reserve Bank of India', host:'rbi.org.in', url:'https://rbi.org.in/pressreleases_rss.xml', region:'India', category:'Finance, Banking & Interest Rates'},
  {name:'SEBI', host:'sebi.gov.in', url:'https://www.sebi.gov.in/sebirss.xml', region:'India', category:'Markets & Regulation'},
  {name:'Income Tax Department', host:'incometaxindia.gov.in', url:'https://wm.incometaxindia.gov.in/press-release-rss-feed/-/asset_publisher/bxhj/rss', region:'India', category:'Tax & GST'},
  {name:'US Federal Reserve', host:'federalreserve.gov', url:'https://www.federalreserve.gov/feeds/press_all.xml', region:'International & Global', category:'Global Finance & Monetary Policy'},
  {name:'European Central Bank', host:'ecb.europa.eu', url:'https://www.ecb.europa.eu/rss/press.html', region:'International & Global', category:'Global Finance, Rates & Currency'},
  {name:'US Bureau of Labor Statistics', host:'bls.gov', url:'https://www.bls.gov/feed/bls_latest.rss', region:'International & Global', category:'Global Inflation, Jobs & Economic Data'}
];
function decode(s){
 let value=String(s||'').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1');
 const named={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',ndash:'–',mdash:'—',lsquo:'‘',rsquo:'’',ldquo:'“',rdquo:'”',hellip:'…',bull:'•',middot:'·',copy:'©',reg:'®',trade:'™',euro:'€',pound:'£',yen:'¥',times:'×',divide:'÷'};
 for(let i=0;i<3;i++){
  const next=value.replace(/&(#x[\da-f]+|#\d+|[a-z][a-z0-9]+);/gi,(entity,code)=>{
   if(code[0]==='#'){const n=code[1].toLowerCase()==='x'?parseInt(code.slice(2),16):parseInt(code.slice(1),10);return Number.isFinite(n)&&n>=0&&n<=0x10ffff?String.fromCodePoint(n):' ';}
   return Object.prototype.hasOwnProperty.call(named,code.toLowerCase())?named[code.toLowerCase()]:entity;
  });
  if(next===value)break;
  value=next;
 }
 return value;
}
function plain(s){return decode(s).replace(/<script\b[\s\S]*?<\/script>/gi,' ').replace(/<style\b[\s\S]*?<\/style>/gi,' ').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();}
function tag(block,name){const re=new RegExp('<'+name+'\\b[^>]*>([\\s\\S]*?)<\\/'+name+'>','i');const m=block.match(re);return m?decode(m[1]).trim():'';}
function isRelevant(title,summary){return /\b(econom(?:y|ic|ics)|inflation|consumer price|producer price|interest rate|policy rate|central bank|banking|credit|loan|mortgage|housing|tax|taxation|vat|gst|income tax|payroll|salary|wage|employment|unemployment|jobs report|labou?r market|currency|foreign exchange|exchange rate|forex|trade|tariff|budget|fiscal|revenue|gdp|growth|business|small business|startup|msme|securities|stock market|capital market|investment|pension|retirement|savings|deposit|bond yield|treasury|digital payment|payment system|fintech|financial stability|commodity|oil price|gold price|energy price|artificial intelligence|\bai\b|technology policy|digital economy)\b/i.test(String(title)+' '+String(summary));}
function parseFeed(xml,source,now){const blocks=[...xml.matchAll(/<(?:item|entry)\b[^>]*>[\s\S]*?<\/(?:item|entry)>/gi)];const rows=[];for(const m of blocks){const b=m[0];const title=plain(tag(b,'title'));let link=tag(b,'link');if(!link){const lm=b.match(/<link\b[^>]*href=["']([^"']+)["'][^>]*\/?\s*>/i);link=lm?lm[1]:'';}const summary=plain(tag(b,'description')||tag(b,'summary')||tag(b,'content:encoded'));const date=tag(b,'pubDate')||tag(b,'published')||tag(b,'updated')||tag(b,'dc:date');const ts=Date.parse(date);if(!title||!link||!isRelevant(title,summary)||!Number.isFinite(ts)||ts>now+5*60*1000||ts<now-MAX_AGE_DAYS*86400000)continue;try{const u=new URL(link);if(u.protocol!=='https:'||!(u.hostname===source.host||u.hostname.endsWith('.'+source.host)))continue;rows.push({title,link:u.href,summary:summary.slice(0,420),date:new Date(ts).toISOString(),source:source.name,region:source.region||'India',category:source.category});}catch{}}return rows;}
async function fetchSource(source){const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),18000);try{const res=await fetch(source.url,{headers:{'user-agent':'FriendlyCalculatorOfficialUpdates/1.0 (+https://friendlycalculator.in/news/)','accept':'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9'},signal:controller.signal});if(!res.ok)throw new Error('HTTP '+res.status);const xml=await res.text();if(!/<(?:rss|feed|rdf:RDF)\b/i.test(xml))throw new Error('Response is not an RSS/Atom feed');return parseFeed(xml,source,Date.now());}finally{clearTimeout(timer);}}
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');}
function topicArt(item){
 const text=(String(item.category||'')+' '+String(item.title||'')).toLowerCase();
 let symbol='▤',accent='#1d5f91',label='Business update';
 if(/tax|gst|vat|income tax/.test(text)){symbol='₹';accent='#8b5a20';label='Tax update';}
 else if(/bank|interest|rate|rbi|monetary|bond|treasury/.test(text)){symbol='⌂';accent='#245b86';label='Banking and rates';}
 else if(/inflation|price|cpi|econom/.test(text)){symbol='↗';accent='#28745b';label='Economy and prices';}
 else if(/job|employment|wage|salary|labou?r/.test(text)){symbol='♙';accent='#7253a2';label='Jobs and salaries';}
 else if(/currency|forex|exchange/.test(text)){symbol='⇄';accent='#367b78';label='Currency update';}
 else if(/payment|upi|fintech/.test(text)){symbol='▣';accent='#a15a35';label='Digital payments';}
 else if(/market|securities|investment|stock/.test(text)){symbol='▥';accent='#376a9d';label='Markets update';}
 else if(/technology|artificial intelligence|\\bai\\b/.test(text)){symbol='✳';accent='#6357a5';label='Technology update';}
 return '<div class="item-visual" role="img" aria-label="'+esc(label+' illustration for '+String(item.title||'news item'))+'" style="--visual-accent:'+accent+'"><span aria-hidden="true">'+symbol+'</span><small>'+esc(label)+'</small></div>';
}
function renderPage(items,generated,failedCount=0){const groups=['India','International & Global'];const cards=groups.map(region=>{const groupItems=items.filter(x=>x.region===region);if(!groupItems.length)return '';return '<section class="region"><h2>'+esc(region)+'</h2>'+groupItems.map(x=>'<article class="item">'+topicArt(x)+'<p class="meta">'+esc(x.source)+' · '+esc(x.category)+' · '+esc(new Date(x.date).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'}))+' IST</p><h3><a href="'+esc(x.link)+'" rel="noopener noreferrer">'+esc(x.title)+'</a></h3><p><a href="'+esc(x.link)+'" rel="noopener noreferrer">Read the original notice from '+esc(x.source)+'</a></p></article>').join('')+'</section>';}).join('');return '<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Official Updates Feed: Automated India &amp; Global Notices | Friendly Calculator</title><meta name="description" content="Automated roundup of official notices and public feeds on finance, tax, banking, rates and currency. Our own explainers and articles are in Friendly Calculator News."><meta name="robots" content="index,follow"><link rel="canonical" href="'+SITE+'/news/official-updates.html"><meta property="og:type" content="website"><meta property="og:site_name" content="Friendly Calculator"><meta property="og:title" content="Official Updates Feed: Automated India &amp; Global Notices | Friendly Calculator"><meta property="og:description" content="Automated roundup of official notices and public feeds on finance, tax, banking, rates and currency. Our own explainers and articles are in Friendly Calculator News."><meta property="og:url" content="https://friendlycalculator.in/news/official-updates.html"><meta property="og:image" content="https://friendlycalculator.in/og-friendly-calculator.png"><meta property="og:image:alt" content="Friendly Calculator — online calculators and practical tools"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="Official Updates Feed: Automated India &amp; Global Notices | Friendly Calculator"><meta name="twitter:description" content="Automated roundup of official notices and public feeds on finance, tax, banking, rates and currency. Our own explainers and articles are in Friendly Calculator News."><meta name="twitter:image" content="https://friendlycalculator.in/og-friendly-calculator.png"><meta name="twitter:image:alt" content="Friendly Calculator — online calculators and practical tools"><link rel="stylesheet" href="/assets/site-shell.css"><style>body{margin:0;background:#f4f6f8;color:#172638;font:16px/1.65 system-ui,sans-serif}.wrap{width:min(900px,92%);margin:auto;padding:24px 0 54px}.intro,.item{background:#fff;border:1px solid #dfe5eb;border-radius:14px;padding:20px;margin:14px 0}.intro{border-top:4px solid #d8bd82}.meta{font-size:.88rem;color:#5d6c7a}.item h3{font-size:1.08rem;line-height:1.35}.item-visual{height:142px;border-radius:10px;display:flex;align-items:center;justify-content:center;gap:12px;flex-direction:column;overflow:hidden;background:radial-gradient(circle at 75% 15%,#fff 0,#edf3f8 48%,#e4edf4 100%);color:var(--visual-accent);border:1px solid #e1e9ef}.item-visual span{display:grid;place-items:center;width:62px;height:62px;border-radius:18px;background:#fff;box-shadow:0 6px 22px #18334a18;font-size:38px;font-weight:700}.item-visual small{font-size:.78rem;font-weight:700;letter-spacing:.04em;text-transform:uppercase}.disclaimer{background:#eef3f7;padding:12px;border-radius:8px}.region>h2{margin-top:28px}@media(max-width:560px){.item{padding:14px}.item-visual{height:118px}}</style><script src="/assets/fc-cmp.js?v=20261208-cmp-v1" defer></script></head><body><main class="wrap"><p><a href="/news/">← Friendly Calculator News</a></p><section class="intro"><p>AUTOMATED OFFICIAL FEED</p><h1>Official Updates Feed: India &amp; Global</h1><p>India-first coverage plus international and global updates related to Friendly Calculator: finance, banking, tax, economy, inflation, interest rates, currency, jobs, business, payments and relevant technology. Automatically refreshed from approved public feeds. Looking for our own explainers and calculator-linked articles? Read <a href="/news/">Friendly Calculator News</a>.</p><p class="disclaimer"><strong>Important:</strong> This is an automated roundup, not independent reporting or financial, tax or legal advice. Check the issuing institution’s latest notice before acting. Illustrations are topic-based visuals, not photographs of the events.</p><p class="meta">Last checked: '+esc(new Date(generated).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'}))+' IST · '+items.length+' updates</p>'+(failedCount?'<p class="disclaimer">Some sources were unavailable during the latest check. Recent previously fetched notices may still be shown; check the original source for the latest information.</p>':'')+'</section>'+(cards||'<p class="item">No recent relevant updates were available during this run. Please revisit later.</p>')+'</main><script src="/assets/site-shell.js?v=20261201-dynamic-count-v1" defer></script></body></html>';}
function renderRss(items,generated){return '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>Friendly Calculator — Official Updates</title><link>'+SITE+'/news/official-updates.html</link><description>Automated headline roundup from official public RSS feeds.</description><lastBuildDate>'+new Date(generated).toUTCString()+'</lastBuildDate>'+items.map(x=>'<item><title>'+esc(x.title)+'</title><link>'+esc(x.link)+'</link><guid isPermaLink="true">'+esc(x.link)+'</guid><pubDate>'+new Date(x.date).toUTCString()+'</pubDate><description>'+esc(x.summary)+'</description><category>'+esc(x.region)+'</category><category>'+esc(x.category)+'</category><source url="'+esc(x.link)+'">'+esc(x.source)+'</source></item>').join('')+'</channel></rss>\n';}
function mergeFeedResults(results, previousRss, now){
 if(!results.some(result=>result.status==='fulfilled'))throw new Error('All official feeds failed; refusing to overwrite the last good output.');
 const unique=new Map();
 for(let i=0;i<SOURCES.length;i++){
  const result=results[i];
  const rows=result.status==='fulfilled'?result.value:parseFeed(previousRss,SOURCES[i],now);
  for(const item of rows){
   const key=crypto.createHash('sha256').update(item.link).digest('hex');
   if(!unique.has(key))unique.set(key,item);
  }
 }
 return [...unique.values()].sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)).slice(0,MAX_ITEMS);
}
async function main(){
 const all=await Promise.allSettled(SOURCES.map(fetchSource));
 const successful=all.filter(x=>x.status==='fulfilled');
 const failed=all.filter(x=>x.status==='rejected');
 const previousRss=fs.existsSync(RSS_OUTPUT)?fs.readFileSync(RSS_OUTPUT,'utf8'):'';
 const items=mergeFeedResults(all,previousRss,Date.now());
 const generated=new Date().toISOString();
 fs.mkdirSync(path.dirname(OUTPUT),{recursive:true});
 fs.writeFileSync(OUTPUT,renderPage(items,generated,failed.length));
 const rss=renderRss(items,generated);
 fs.writeFileSync(RSS_OUTPUT,rss);
 fs.writeFileSync(RSS_ALIAS_OUTPUT,rss);
 console.log(JSON.stringify({published:items.length,india:items.filter(x=>x.region==='India').length,international_global:items.filter(x=>x.region==='International & Global').length,feeds_ok:successful.length,feeds_failed:failed.length,errors:all.flatMap((result,i)=>result.status==='rejected'?[{source:SOURCES[i].name,message:result.reason.message}]:[])},null,2));
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={parseFeed,renderPage,renderRss,mergeFeedResults,SOURCES,isRelevant};
