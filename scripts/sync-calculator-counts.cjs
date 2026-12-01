#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const INDEX_FILE = path.join(ROOT, 'assets/calculator-search-index.json');
const ADDITIONS_FILE = path.join(ROOT, 'assets/calculator-search-index-additions.json');
const DIRECTORY_FILES = ['calculator/site-directory.html', 'hi/calculator/site-directory.html'];

function publishedCalculatorEntries() {
  const assignments = require('../config/site-directory-category-assignments.json');
  const index = JSON.parse(fs.readFileSync(INDEX_FILE, 'utf8'));
  const additions = fs.existsSync(ADDITIONS_FILE) ? JSON.parse(fs.readFileSync(ADDITIONS_FILE, 'utf8')) : [];
  const metadata = new Map([...index, ...additions].map(item => [item.url, item]));
  const entries = [];
  const seen = new Set();
  for (const category of assignments.categories) {
    for (const url of category.urls || []) {
      if (seen.has(url)) throw new Error('Duplicate curated calculator route: ' + url);
      seen.add(url);
      if (!url.startsWith('/calculators/') || !url.endsWith('.html') ||
          url.includes('?') || url.includes('#') || url.split('/').includes('..')) {
        throw new Error('Invalid curated calculator route: ' + url);
      }
      const absolute = path.resolve(ROOT, url.slice(1));
      if (!absolute.startsWith(ROOT + path.sep) || !fs.existsSync(absolute) || !fs.statSync(absolute).isFile()) {
        throw new Error('Curated calculator page is missing: ' + url);
      }
      const html = fs.readFileSync(absolute, 'utf8');
      const source = metadata.get(url) || {};
      const titleTag = (html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || '';
      const name = String(source.name || titleTag.split('|')[0].replace(/\s+/g, ' ').trim() ||
        path.basename(url, '.html').replace(/-/g, ' ')).replace(/&amp;/g, '&').trim();
      const descriptionTag = (html.match(/<meta\b[^>]*\bname=["']description["'][^>]*>/i) || [])[0] || '';
      const descriptionValue = descriptionTag.match(/\bcontent=["']([^"']*)["']/i);
      const description = String(source.description || (descriptionValue && descriptionValue[1]) || name + ' calculator').replace(/\s+/g, ' ').trim();
      const keywordsTag = (html.match(/<meta\b[^>]*\bname=["']keywords["'][^>]*>/i) || [])[0] || '';
      const keywordsValue = keywordsTag.match(/\bcontent=["']([^"']*)["']/i);
      entries.push({
        name,
        url,
        category: String(category.title).replace(/&amp;/g, '&'),
        keywords: String(source.keywords || (keywordsValue && keywordsValue[1]) || name.toLowerCase()),
        description
      });
    }
  }
  return entries.sort((a, b) => a.name.localeCompare(b.name, 'en'));
}
function catalogueStats() {
  const entries = publishedCalculatorEntries();
  const urls = new Set(entries.map(item => item.url));
  const core = [...urls].filter(url => url.startsWith('/calculators/')).length;
  return {total: urls.size, core, international: urls.size - core, entries};
}
function catalogueCount() { return catalogueStats().total; }

function directoryRoutes(html) {
  return new Set([...html.matchAll(/href="((?:\/[a-z]{2,3})?\/(?:calculators|international)\/[^"#?]+\.html)"/g)]
    .map(match => match[1].replace(/^\/[a-z]{2,3}(?=\/(?:calculators|international)\/)/, '')));
}

function escapeHtml(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function addUnlistedCatalogPages(html, entries) {
  const startMarker = '<!-- calculator-catalog-additions:start -->';
  const endMarker = '<!-- calculator-catalog-additions:end -->';
  const base = html.replace(new RegExp(`\\s*${startMarker}[\\s\\S]*?${endMarker}\\s*`, 'g'), '');
  const existing = directoryRoutes(base);
  const missing = entries.filter(item => !existing.has(item.url));
  if (!missing.length) return base;
  const hindi = /<html\b[^>]*\blang="hi"/i.test(base);
  const heading = hindi ? 'अन्य कैटलॉग कैलकुलेटर' : 'Additional catalog calculators';
  const intro = hindi
    ? 'कैटलॉग के ये सत्यापित कैलकुलेटर ऊपर की विषय-श्रेणियों में शामिल नहीं हैं। प्रत्येक मार्ग एक अलग कैटलॉग कैलकुलेटर है और केवल एक बार सूचीबद्ध है।'
    : 'These verified catalog calculators are not listed in the category sections above. Each canonical route is listed once as a unique catalog calculator.';
  const cards = missing.map(item => {
    const name = escapeHtml(item.name || item.url.split('/').pop().replace(/\.html$/i, '').replace(/-/g, ' '));
    const description = escapeHtml(item.description || item.keywords || 'Open this verified calculator page.');
    const search = escapeHtml([item.name, item.keywords, item.description].filter(Boolean).join(' '));
    return `<a class="card" href="${escapeHtml(item.url)}" data-search="${search}" data-type="calculator"><strong>${name}</strong><span>${description}</span></a>`;
  }).join('\n');
  const count = missing.length.toLocaleString('en-US');
  const countLabel = hindi ? `${count} अतिरिक्त पेज` : `${count} additional ${missing.length === 1 ? 'page' : 'pages'}`;
  const section = `${startMarker}\n<section class="section" id="additional-catalog-calculators"><div class="section-head"><div><h2>${heading}</h2><p>${intro} <strong>${countLabel}</strong></p></div></div><div class="grid">${cards}</div></section>\n${endMarker}`;
  if (!base.includes('</main>')) return base;
  return base.replace('</main>', `\n${section}\n</main>`);
}

function updateAboutCatalogue(html, entries) {
  // About is the human-facing catalogue summary, so include every canonical
  // calculator route, including the international directory routes.
  const list = entries
    .map(item => '<li><a href="' + escapeHtml(item.url) + '">' + escapeHtml(item.name) + '</a></li>')
    .join('\n');
  const pattern = /(<h2>(?:Available calculators \([\d,]+ tools\)|3,129 Curated Calculators · 34 Categories)<\/h2>\s*)<ol>[\s\S]*?<\/ol>/i;
  if (!pattern.test(html)) throw new Error('Could not locate the complete Available calculators list in calculator/about.html');
  const heading = '<h2>3,129 Curated Calculators · 34 Categories</h2>\n';
  html = html.replace(pattern, () => heading + '<ol>\n' + list + '\n</ol>');
  const total = entries.length.toLocaleString('en-US');
  const core = entries.filter(item => String(item.url).startsWith('/calculators/')).length.toLocaleString('en-US');
  const international = (entries.length - entries.filter(item => String(item.url).startsWith('/calculators/')).length).toLocaleString('en-US');
  const summary = '3,129 curated calculators across 34 categories';
  html = html.replace(/[\d,]+ public calculators in the core catalogue, including [\d,]+ distinct calculator routes in the curated directory, plus [\d,]+ international calculator entries/i, summary);
  html = html.replace(/[\d,]+ public calculators across the unified core and international catalogue/gi, summary);
  html = html.replace(/[\d,]+ public calculators across the unified catalogue/gi, summary);
  html = html.replace(/[\d,]+ public calculators in the curated directory; [\d,]+ core catalogue entries are indexed for search/i, summary);
  return html;
}

function sectionCardCounts(html) {
  const counts = new Map();
  const markers = [...html.matchAll(/<section\b[^>]*\bclass="[^"]*calculator-category[^"]*"[^>]*\bid="([^"]+)"[^>]*>/g)];
  for (let i = 0; i < markers.length; i++) {
    const start = markers[i].index;
    const sectionEnd = html.indexOf('</section>', start);
    const end = sectionEnd >= 0 ? sectionEnd + '</section>'.length : html.length;
    const section = html.slice(start, end);
    const routes = new Set([...section.matchAll(/href="((?:\/[a-z]{2,3})?\/calculators\/[^\"]+)"/g)].map(match => match[1]));
    counts.set(markers[i][1], routes.size);
  }
  return counts;
}

function ensureDirectoryControls(html, total, hindi) {
  if (!/<section\b[^>]*class=["'][^"']*search-panel[^"']*["'][^>]*>[\s\S]*?<\/section>/i.test(html)) return html;
  const searchLabel = hindi ? `सभी ${total.toLocaleString('en-US')} कैटलॉग कैलकुलेटर नाम या विषय से खोजें` : `Search all ${total.toLocaleString('en-US')} catalog calculators by name or topic`;
  const placeholder = hindi ? `सभी ${total.toLocaleString('en-US')} कैटलॉग कैलकुलेटर खोजें…` : `Search all ${total.toLocaleString('en-US')} catalog calculators…`;
  const filterLabel = hindi ? 'श्रेणी से फ़िल्टर करें' : 'Filter by category';
  const categories = [];
  for (const match of html.matchAll(/<section\b[^>]*class=[\"'][^\"']*calculator-category[^\"']*[\"'][^>]*\bid=[\"']([^\"']+)[\"'][^>]*>[\s\S]*?<h2>([^<]+)<\/h2>/gi)) {
    categories.push({id: match[1], label: match[2].replace(/\s+/g, ' ').trim()});
  }
  const additional = html.match(/<section\b[^>]*\bid=[\"']additional-catalog-calculators[\"'][^>]*>[\s\S]*?<h2>([^<]+)<\/h2>/i);
  if (additional) categories.push({id: 'additional-catalog-calculators', label: additional[1].replace(/\s+/g, ' ').trim()});
  const categoryOptions = categories.map(category => `<option value=\"${escapeHtml(category.id)}\">${escapeHtml(category.label)}</option>`).join('');
  const status = hindi
    ? `कैटलॉग के सभी ${total.toLocaleString('en-US')} कैलकुलेटर और वेबसाइट संसाधन दिखाए जा रहे हैं।`
    : 'Showing the complete calculator catalogue, plus website resources.';
  const panel = `<section class="search-panel"><div class="directory-controls"><label for="siteSearch">${searchLabel}<input id="siteSearch" type="search" placeholder="${placeholder}" autocomplete="off"></label><label for="categoryFilter">${filterLabel}<select id="categoryFilter"><option value="">${hindi ? 'सभी श्रेणियाँ' : 'All categories'}</option>${categoryOptions}</select></label></div><p id="searchStatus" role="status" aria-live="polite">${status}</p></section>`;
  return html.replace(/<section\b[^>]*class=["'][^"']*search-panel[^"']*["'][^>]*>[\s\S]*?<\/section>/i, panel);
}

function updateDirectorySearch(html, statusText, hindi) {
  const start = html.lastIndexOf('<script>');
  const end = start < 0 ? -1 : html.indexOf('</script>', start);
  if (end < 0 || !html.slice(start, end).includes('siteSearch')) return html;
  const script = `(function(){
'use strict';
const input=document.getElementById('siteSearch');
const categoryFilter=document.getElementById('categoryFilter');
const status=document.getElementById('searchStatus');
const cards=[...document.querySelectorAll('a[data-search][href]')];
const groups=[...document.querySelectorAll('.calculator-category,#additional-catalog-calculators')];
const index=document.getElementById('calculator-category-index');
const no=document.getElementById('noResults');
if(!input||!categoryFilter||!status)return;
const normalize=value=>String(value||'').normalize('NFKD').toLowerCase().replace(/[^\\p{L}\\p{N}]+/gu,' ').trim();
const routeFor=card=>{try{return new URL(card.getAttribute('href'),location.origin).pathname.replace(/^\\/[a-z]{2,3}(?=\\/(?:calculators|international)\\/)/,'')}catch{return card.getAttribute('href')||''}};
const groupLabels=new Map();
groups.forEach(group=>{const heading=group.querySelector('.section-head h2,h2'),label=(heading&&heading.textContent||group.id||'Other calculators').replace(/\\s+/g,' ').trim();groupLabels.set(group.id,label);});
cards.forEach(card=>{const group=card.closest('.calculator-category,#additional-catalog-calculators');card.dataset.directoryCategory=group?.id||'resources';});
function filter(){
 const query=normalize(input.value),category=categoryFilter.value,calculatorRoutes=new Set(),resourceRoutes=new Set();
 for(const card of cards){
  const matchesText=!query||normalize((card.textContent||'')+' '+(card.dataset.search||'')).includes(query);
  const matchesCategory=!category||card.dataset.directoryCategory===category;
  const matches=matchesText&&matchesCategory; card.hidden=!matches;
  if(matches&&(query||category)){const path=routeFor(card);if(card.dataset.type==='calculator'||/^\\/(?:calculators|international)\\//.test(path))calculatorRoutes.add(path);else resourceRoutes.add(path);}
 }
 for(const group of groups){const visible=[...group.querySelectorAll('a.card[data-search]')].some(card=>!card.hidden);group.hidden=!!(query||category)&&!visible;}
 if(index)index.hidden=!!(query||category);
 const total=calculatorRoutes.size+resourceRoutes.size;
 if(no)no.style.display=(query||category)&&total===0?'block':'none';
 if(!query&&!category){status.textContent=${JSON.stringify(statusText)};return;}
 const categoryText=category?(groupLabels.get(category)||'selected category'):'all categories';
 status.textContent='${hindi ? "मिले" : "Found"} '+calculatorRoutes.size+' ${hindi ? "अलग कैटलॉग कैलकुलेटर" : "calculators"} in '+categoryText+(resourceRoutes.size?' · '+resourceRoutes.size+' ${hindi ? "वेबसाइट लिंक" : "website links"}':'')+'.';
}
input.addEventListener('input',filter);input.addEventListener('search',filter);input.addEventListener('change',filter);categoryFilter.addEventListener('change',filter);filter();
})();`;
  return html.slice(0, start) + '<script>' + script + '</script>' + html.slice(end + '</script>'.length);
}
function updateDirectoryCounters(html, total, entries = publishedCalculatorEntries()) {
  html = addUnlistedCatalogPages(html, entries);
  const counts = sectionCardCounts(html);
  const groupedTotal = [...counts.values()].reduce((sum, n) => sum + n, 0);
  const extraSection = html.match(/<section\b[^>]*\bid="additional-catalog-calculators"[^>]*>[\s\S]*?<\/section>/i);
  const additionalCount = extraSection ? directoryRoutes(extraSection[0]).size : 0;
  const hindi = /<html\b[^>]*\blang="hi"/i.test(html);
  const categoryLinkedCount = Math.max(0, total - additionalCount);
  const status = hindi
    ? `कैटलॉग के सभी ${total.toLocaleString('en-US')} कैलकुलेटर दिखाए जा रहे हैं (${categoryLinkedCount.toLocaleString('en-US')} श्रेणी में सूचीबद्ध और ${additionalCount.toLocaleString('en-US')} अतिरिक्त पेज), साथ में वेबसाइट संसाधन। प्रत्येक कैलकुलेटर मार्ग एक अलग कैटलॉग कैलकुलेटर के रूप में केवल एक बार सूचीबद्ध है।`
    : `Showing all ${total.toLocaleString('en-US')} catalog calculators (${categoryLinkedCount.toLocaleString('en-US')} category-listed pages plus ${additionalCount.toLocaleString('en-US')} additional pages), plus website resources. Each canonical route is listed once as a unique catalog calculator.`;
  const starts = [...html.matchAll(/<section\b[^>]*\bclass="[^"]*calculator-category[^"]*"[^>]*\bid="([^"]+)"[^>]*>/g)];
  for (let i = starts.length - 1; i >= 0; i--) {
    const start = starts[i].index;
    const sectionEnd = html.indexOf('</section>', start);
    const end = sectionEnd >= 0 ? sectionEnd + '</section>'.length : html.length;
    let section = html.slice(start, end);
    const count = counts.get(starts[i][1]) || 0;
    section = section.replace(/<strong>[\d,]+\s+tools?<\/strong>/i,
      `<strong>${count.toLocaleString('en-US')} ${count === 1 ? 'tool' : 'tools'}</strong>`);
    html = html.slice(0, start) + section + html.slice(end);
  }
  for (const [id, count] of counts) {
    const re = new RegExp(`(<a\\b[^>]*href="#${id}"[^>]*>[\\s\\S]*?<span>)[\\d,]+(\\s+calculators?<\\/span>)`, 'i');
    html = html.replace(re, (_, a, b) => `${a}${count.toLocaleString('en-US')} ${count === 1 ? 'calculator' : 'calculators'}</span>`);
  }
  html = html.replace(/(Browse\s+)[\d,]+(\s+calculators?\s+across\s+\d+\s+categories)/i, (_, a, b) => `${a}${groupedTotal.toLocaleString('en-US')}${b}`);
  html = html.replace(/(Browse\s+all\s+)[\d,]+(\s+calculator\s+tools)/i, (_, a, b) => `${a}${total.toLocaleString('en-US')}${b}`);
  html = html.replace(/<input\b[^>]*\bid="siteSearch"[^>]*>/i, tag => tag.replace(/placeholder="[^"]*"/i,
    `placeholder="${hindi ? `सभी ${total.toLocaleString('en-US')} कैटलॉग कैलकुलेटर खोजें…` : `Search all ${total.toLocaleString('en-US')} catalog calculators…`}"`));
  html = html.replace(/<strong>Search\s+[\d,]+\s+calculators?\s+by\s+name[^<]*<\/strong>/i,
    `<strong>Search all ${total.toLocaleString('en-US')} catalog calculators by name or topic</strong>`);
  html = html.replace(/(<p\b[^>]*\bid="searchStatus"[^>]*>)[\s\S]*?(<\/p>)/i, `$1${status}$2`);
  html = ensureDirectoryControls(html, total, hindi);
  html = updateDirectorySearch(html, status, hindi);
  html = html.replace(/(?:The\s+catalogue\s+(?:currently\s+)?contains\s+[\d,]+\s+(?:core calculator pages and selected international tools|verified calculator pages);\s*this directory lists\s+[\d,]+\s+calculator links\. Search by tool name or topic\.|The\s+search\s+catalogue\s+contains\s+[\d,]+\s+entries;\s*this directory lists\s+[\d,]+\s+canonical English calculator links\. Search by tool name or topic\.)/i,
    `The search catalogue contains ${total.toLocaleString('en-US')} entries; this directory lists ${groupedTotal.toLocaleString('en-US')} canonical English calculator links. Search by tool name or topic.`);
  html = html.replace(/(?:Browse all\s+[\d,]+\s+calculator tools, business services and website information from one organized directory\. Search by tool name or topic\.|The\s+search\s+catalogue\s+contains\s+[\d,]+\s+entries;\s*this directory lists\s+[\d,]+\s+canonical English calculator links,\s+alongside business services and website information\.)/i,
    `The search catalogue contains ${total.toLocaleString('en-US')} entries; this directory lists ${groupedTotal.toLocaleString('en-US')} canonical English calculator links, alongside business services and website information.`);
  html = html.replace(/(<h1>)[^<]*(<\/h1>)/i, hindi
    ? `$1${total.toLocaleString('en-US')} कैटलॉग कैलकुलेटर खोजें$2`
    : `$1${total.toLocaleString('en-US')} catalog calculators$2`);
  const heroCopy = hindi
    ? `यह खोज योग्य निर्देशिका कैटलॉग के सभी ${total.toLocaleString('en-US')} सत्यापित कैलकुलेटर पेज शामिल करती है। इनमें ${categoryLinkedCount.toLocaleString('en-US')} श्रेणियों में सूचीबद्ध और ${additionalCount.toLocaleString('en-US')} अतिरिक्त पेज हैं। नाम या विषय से खोजें।`
    : `This searchable directory includes all ${total.toLocaleString('en-US')} verified calculator pages in the catalog: ${categoryLinkedCount.toLocaleString('en-US')} category-listed pages plus ${additionalCount.toLocaleString('en-US')} additional pages. Search by tool name or topic.`;
  html = html.replace(/(<(?:header|section)\b[^>]*class="hero"[^>]*>[\s\S]*?<h1>[^<]*<\/h1>\s*<p>)[\s\S]*?(<\/p>)/i, `$1${heroCopy}$2`);
  const pageTitle = hindi
    ? `सभी ${total.toLocaleString('en-US')} कैटलॉग कैलकुलेटर | Friendly Calculator`
    : `${total.toLocaleString('en-US')} Calculator Pages | Friendly Calculator`;
  const pageDescription = hindi
    ? `Friendly Calculator के पूरे ${total.toLocaleString('en-US')} सत्यापित कैटलॉग कैलकुलेटर खोजें—${categoryLinkedCount.toLocaleString('en-US')} श्रेणियों में सूचीबद्ध, ${additionalCount.toLocaleString('en-US')} अतिरिक्त। नाम या विषय से खोजें।`
    : `Search all ${total.toLocaleString('en-US')} verified calculators: ${categoryLinkedCount.toLocaleString('en-US')} category-listed pages and ${additionalCount.toLocaleString('en-US')} additional catalog pages. Find tools by name or topic.`;
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${pageTitle}</title>`);
  html = html.replace(/<meta\b(?=[^>]*\bname=["']description["'])[^>]*>/i, tag =>
    tag.replace(/\bcontent=(["'])[\s\S]*?\1/i, `content="${pageDescription}"`));
  return html;
}

function updateHomepage(html, total, localized = false, core = total, categoryCounts = null) {
  if (localized) {
    const validation = html.match(/items\.length\s*!==\s*(\d+)/);
    if (!validation) return html;
    const oldCount = validation[1];
    return html.replace(new RegExp(`\\b${oldCount}\\b`, 'g'), String(total));
  }
  const formatted = total.toLocaleString('en-US');
  html = html.replace(/(offering\s+)[\d,]+(\s+public\s+calculators)/i, (_, a, b) => `${a}${formatted}${b}`);
  html = html.replace(/(Browse\s+)[\d,]+(\s+free(?:\s+online)?\s+calculators)/i, (_, a, b) => `${a}${formatted}${b}`);
  html = html.replace(/(Search\s+all\s+)[\d,]+(\s+calculator\s+entries)/i, (_, a, b) => `${a}${formatted}${b}`);
  html = html.replace(/(All\s+\d+\s+categories\s+·\s+)[\d,]+(\s+calculators)/i, (_, a, b) => `${a}${core.toLocaleString('en-US')}${b}`);
  html = html.replace(/(Total\s+catalogue:\s*)[\d,]+(\s+(?:calculators|entries))/i, (_, a, b) => `${a}${formatted}${b}`);
  if (categoryCounts) {
    for (const [id, count] of categoryCounts) {
      const re = new RegExp(`(<a\\b[^>]*href="/calculator/site-directory\\.html#${id}"[^>]*>[\\s\\S]*?<span>)[\\d,]+(\\s+calculators?<\\/span>)`, 'i');
      html = html.replace(re, (_, a, b) => `${a}${count.toLocaleString('en-US')}${b}`);
    }
  }
  return html;
}

function updateGlobalText(html, total, core = total, international = Math.max(0, total - core)) {
  const formatted = total.toLocaleString('en-US');
  const coreFormatted = core.toLocaleString('en-US');
  const internationalFormatted = international.toLocaleString('en-US');
  html = html.replace(/(brings together\s*(?:<strong>)?)[\d,]+(\s+public calculators in the core (?:sitemap )?catalogue)/i,
    (_, a, b) => a + coreFormatted + b.replace(/ sitemap/, ''));
  html = html.replace(/([\d,]+)(\s+core catalogue entries are indexed for search)/i,
    (_, count, suffix) => coreFormatted + suffix);
  html = html.replace(/[\d,]+ public calculator pages, including international tools/gi,
    `${coreFormatted} public calculators in the core catalogue plus ${internationalFormatted} international calculators (${formatted} calculator pages total)`);
  // The About-page directory count is intentionally distinct from XML-sitemap core routes.
  html = html.replace(/(\b(?:Available\s+)?calculators\s*\()[\d,]+(\s+tools?\))/gi, (_, a, b) => `${a}${coreFormatted}${b}`);
  html = html.replace(/(offering\s+)[\d,]+(\s+public\s+calculators)/gi, (_, a, b) => `${a}${formatted}${b}`);
  html = html.replace(/(contains\s+)[\d,]+(\s+core\s+calculator\s+pages)/gi, (_, a, b) => `${a}${coreFormatted}${b}`);
  html = html.replace(/full website directory contains\s+[\d,]+(?: core calculator pages plus the international VAT calculator| calculator pages, including international tools| core calculator pages plus\s+[\d,]+ international calculator pages)/gi,
    `full website directory contains ${coreFormatted} core calculator pages plus ${internationalFormatted} international calculator pages`);
  html = html.replace(/(Explore\s+all\s+)[\d,]+(\s+calculators?\s+(?:on\s+Friendly\s+Calculator)?)/gi, (_, a, b) => `${a}${formatted}${b}`);
  return html;
}


function buildHindiDirectory(englishHtml) {
  let html = String(englishHtml || '');
  if (!html.includes('<main') || !html.includes('calculator-category')) {
    throw new Error('Cannot generate Hindi directory: English source directory is missing.');
  }
  html = html.replace('<html lang="en">', '<html lang="hi">');
  html = html.replace(/<title>[\s\S]*?<\/title>/i, '<title>कैलकुलेटर डायरेक्टरी | Friendly Calculator</title>');
  html = html.replace(/<meta name="description" content="[^"]*">/i, '<meta name="description" content="Friendly Calculator की हिंदी कैलकुलेटर डायरेक्टरी। वित्त, टैक्स, गणित, शिक्षा और रोज़मर्रा के कामों के कैलकुलेटर खोजें।">');
  html = html.replace('<link rel="canonical" href="https://friendlycalculator.in/calculator/site-directory.html">', '<link rel="canonical" href="https://friendlycalculator.in/hi/calculator/site-directory.html">');
  html = html.replace('<meta property="og:title" content="Calculator Directory | Friendly Calculator">', '<meta property="og:title" content="कैलकुलेटर डायरेक्टरी | Friendly Calculator">');
  html = html.replace('<meta property="og:description" content="Browse the canonical English calculator pages listed in this directory.">', '<meta property="og:description" content="Friendly Calculator की हिंदी डायरेक्टरी में विषय के अनुसार कैलकुलेटर खोजें।">');
  html = html.replace('<meta property="og:url" content="https://friendlycalculator.in/calculator/site-directory.html">', '<meta property="og:url" content="https://friendlycalculator.in/hi/calculator/site-directory.html">');
  html = html.replace('<meta name="twitter:title" content="Calculator Directory | Friendly Calculator">', '<meta name="twitter:title" content="कैलकुलेटर डायरेक्टरी | Friendly Calculator">');
  html = html.replace('<meta name="twitter:description" content="Browse the canonical English calculator pages listed in this directory.">', '<meta name="twitter:description" content="विषय के अनुसार कैलकुलेटर खोजें और सही टूल चुनें।">');
  html = html.replaceAll('href="/calculator/site-directory.html"', 'href="/hi/calculator/site-directory.html"');
  const labels = [
    ['Savings, Investment &amp; Retirement','बचत, निवेश और रिटायरमेंट'],
    ['Loans, EMI &amp; Credit','लोन, EMI और क्रेडिट'],
    ['Insurance &amp; Protection','बीमा और सुरक्षा'],
    ['Tax, Salary &amp; Payroll','टैक्स, सैलरी और पेरोल'],
    ['Business, Sales &amp; Operations','व्यवसाय, बिक्री और संचालन'],
    ['Mathematics, Numbers &amp; Statistics','गणित, संख्याएँ और सांख्यिकी'],
    ['Astronomy &amp; Space','खगोल विज्ञान और अंतरिक्ष'],
    ['Astrology &amp; Numerology','ज्योतिष और अंक ज्योतिष'],
    ['Geometry, Measurement &amp; Construction','ज्यामिति, मापन और निर्माण'],
    ['Date, Time &amp; Work','तारीख, समय और काम'],
    ['Converters, Data &amp; Technology','कन्वर्टर, डेटा और टेक्नोलॉजी'],
    ['Home, Travel &amp; Everyday Costs','घर, यात्रा और रोज़मर्रा के खर्च'],
    ['Energy &amp; Sustainability','ऊर्जा और स्थिरता'],
    ['Food &amp; Cooking','भोजन और कुकिंग'],
    ['Education &amp; Academic Tools','शिक्षा और अकादमिक टूल'],
    ['Health, Fitness &amp; Family','स्वास्थ्य, फिटनेस और परिवार'],
    ['Agriculture &amp; Rural Finance','कृषि और ग्रामीण वित्त'],
    ['Government Schemes &amp; Eligibility','सरकारी योजनाएँ और पात्रता'],
    ['Career &amp; Salary Planning','करियर और सैलरी प्लानिंग'],
    ['Biology &amp; Chemistry Calculators','जीवविज्ञान और रसायन विज्ञान के कैलकुलेटर']
  ];
  for (const [from, to] of labels) html = html.replaceAll(from, to);
  const phrases = [
    ['Friendly Calculator · Calculator directory','Friendly Calculator · कैलकुलेटर डायरेक्टरी'],
    ['Browse by category','श्रेणी के अनुसार खोजें'],
    ['Choose a category to jump directly to its calculators.','अपनी ज़रूरत के कैलकुलेटर देखने के लिए नीचे दी गई श्रेणी चुनें।'],
    ['Explore the directory by topic. Each calculator page explains its inputs, formula, assumptions and limitations where applicable.','विषय के अनुसार कैलकुलेटर चुनें। हर टूल के पेज पर उसके इनपुट, फ़ॉर्मूला और ज़रूरी सीमाएँ पढ़ें।'],
    ['Business &amp; developer services','व्यवसाय और डेवलपर सेवाएँ'],
    ['About, trust &amp; policies','परिचय, भरोसा और नीतियाँ'],
    ['Use the search box above to filter calculator links by name or topic.','ऊपर दिए गए सर्च बॉक्स में नाम या विषय लिखकर कैलकुलेटर खोजें।'],
    ['Home</a>','होम</a>'],
    ['About</a>','परिचय</a>'],
    ['All Calculators</a>','सभी कैलकुलेटर</a>'],
    ['Language</span>','भाषा</span>'],
    ['Choose website language','वेबसाइट की भाषा चुनें']
  ];
  for (const [from, to] of phrases) html = html.replaceAll(from, to);
  html = html.replace(/<h1>[\s\S]*?<\/h1>/i, '<h1>कैलकुलेटर डायरेक्टरी</h1>');
  const schemaMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/i);
  if (schemaMatch) {
    const schema = JSON.parse(schemaMatch[1]);
    const graph = schema['@graph'] || [];
    const page = graph.find(item => item['@type'] === 'CollectionPage');
    if (page) {
      page.name = 'कैलकुलेटर डायरेक्टरी';
      page.url = 'https://friendlycalculator.in/hi/calculator/site-directory.html';
      page.inLanguage = 'hi';
    }
    const breadcrumbs = graph.find(item => item['@type'] === 'BreadcrumbList');
    if (breadcrumbs && Array.isArray(breadcrumbs.itemListElement)) {
      const last = breadcrumbs.itemListElement[breadcrumbs.itemListElement.length - 1];
      if (last) {
        last.name = 'कैलकुलेटर डायरेक्टरी';
        last.item = 'https://friendlycalculator.in/hi/calculator/site-directory.html';
      }
    }
    html = html.replace(schemaMatch[0], '<script type="application/ld+json">' + JSON.stringify(schema) + '</script>');
  }
  return html;
}

function transformedFiles() {
  const {total, core, international, entries} = catalogueStats();
  const result = new Map();
  const englishFiles = [
    'index.html', 'calculator/about.html', 'calculator/api.html',
    'calculator/site-directory.html', 'calculators/gst-calculator.html', 'calculators/salary-calculator.html',
    'hi/calculator/about.html', 'hi/calculator/site-directory.html'
  ];
  for (const relative of englishFiles) {
    const absolute = path.join(ROOT, relative);
    if (!fs.existsSync(absolute)) continue;
    let html = fs.readFileSync(absolute, 'utf8');
    if (relative === 'hi/calculator/site-directory.html' && !html.trim()) {
      const englishDirectory = result.get('calculator/site-directory.html');
      if (!englishDirectory) throw new Error('English directory must be generated before the Hindi directory.');
      html = buildHindiDirectory(englishDirectory);
    }
    if (relative === 'index.html') html = updateHomepage(html, total, false, core, sectionCardCounts(fs.readFileSync(path.join(ROOT, 'calculator/site-directory.html'), 'utf8')));
    else if (DIRECTORY_FILES.includes(relative)) html = updateDirectoryCounters(html, total);
    else if (relative === 'calculator/about.html') html = updateAboutCatalogue(updateGlobalText(html, total, core, international), entries);
    else html = updateGlobalText(html, total, core, international);
    result.set(relative, html);
  }
  const localizedHomes = fs.readdirSync(ROOT, {withFileTypes:true})
    .filter(entry => entry.isDirectory() && /^[a-z]{2,3}$/i.test(entry.name))
    .map(entry => `${entry.name}/index.html`);
  for (const relative of localizedHomes) {
    const absolute = path.join(ROOT, relative);
    if (!fs.existsSync(absolute)) continue;
    const html = fs.readFileSync(absolute, 'utf8');
    if (/items\.length\s*!==\s*\d+/.test(html)) result.set(relative, updateHomepage(html, total, true));
  }
  for (const relative of ['calculators/gst-calculator.html','calculators/salary-calculator.html']) {
    const absolute = path.join(ROOT, relative);
    if (fs.existsSync(absolute)) result.set(relative, updateGlobalText(fs.readFileSync(absolute, 'utf8'), total, core, international));
  }
  return {total, files: result};
}

function sync({check = false} = {}) {
  const {total, files} = transformedFiles();
  const changed = [];
  for (const [relative, expected] of files) {
    const absolute = path.join(ROOT, relative);
    const current = fs.readFileSync(absolute, 'utf8');
    if (current === expected) continue;
    if (check) throw new Error(`Calculator counts are stale in ${relative}. Run node scripts/sync-calculator-counts.cjs`);
    fs.writeFileSync(absolute, expected);
    changed.push(relative);
  }
  return {total, changed, checked: files.size};
}

if (require.main === module) {
  const check = process.argv.includes('--check');
  const {total, changed, checked} = sync({check});
  console.log(check
    ? `Calculator counts are synchronized: ${total.toLocaleString('en-US')} catalog calculators across ${checked} public count surfaces.`
    : `Synchronized ${total.toLocaleString('en-US')} catalog calculators across ${changed.length} updated pages (${checked} checked).`);
}
module.exports = {catalogueCount, catalogueStats, publishedCalculatorEntries, directoryRoutes, sectionCardCounts, transformedFiles, sync, updateDirectoryCounters, updateHomepage};
