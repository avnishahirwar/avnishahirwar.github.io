(function(){
'use strict';
const API='https://gtuycqunlihegsbvvsol.supabase.co/functions/v1/calculator-listings';
const API_KEY='sb_publishable_zFqzEsppitLusrbVtSakQQ_plPLsg-C';
const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
let allListings=[];
function text(tag,cls,value){const node=document.createElement(tag);if(cls)node.className=cls;node.textContent=value||'';return node;}
function updateMeta(selector,attr,value){let node=document.querySelector(selector);if(!node){node=document.createElement('meta');if(selector.startsWith('meta[property='))node.setAttribute('property',selector.match(/"([^"]+)"/)[1]);else node.setAttribute('name',selector.match(/"([^"]+)"/)[1]);document.head.appendChild(node);}node.setAttribute(attr,value);}
async function request(action,values){
 const url=new URL(API);url.searchParams.set('action',action);
 Object.entries(values||{}).forEach(([key,value])=>url.searchParams.set(key,value));
 const response=await fetch(url.href,{headers:{apikey:API_KEY,Accept:'application/json'}});
 let result={};try{result=await response.json();}catch(_){}
 if(!response.ok)throw new Error(result.error||'The community listing service is unavailable.');
 return result;
}
function encodeConfig(config){
 return btoa(unescape(encodeURIComponent(JSON.stringify(config))))
  .replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
function listingHref(slug){const url=new URL('/community-calculators/',location.origin);url.searchParams.set('slug',slug);return url.href;}
function renderCards(){
 const host=$('listing-grid');host.replaceChildren();
 const query=$('listing-search').value.trim().toLocaleLowerCase();
 const category=$('listing-category').value;
 const filtered=allListings.filter(item=>{
  const haystack=[item.title,item.description,item.category,item.creator_name].join(' ').toLocaleLowerCase();
  return (!query||haystack.includes(query))&&(!category||item.category===category);
 });
 $('directory-status').textContent=filtered.length+' approved calculator'+(filtered.length===1?'':'s')+' shown.';
 if(!filtered.length){host.appendChild(text('p','listing-empty',allListings.length?'No calculator matches your search. Try another word or category.':'No community calculators have been approved yet. Be the first to create one.'));return;}
 filtered.forEach(item=>{
  const card=text('article','listing-card','');
  const meta=text('div','listing-meta','');
  meta.appendChild(text('span','listing-tag',item.category));
  meta.appendChild(text('span','listing-tag','By '+item.creator_name));
  const title=text('h2','',item.title);
  const desc=text('p','',item.description);
  const link=text('a','', 'Open calculator listing →');
  link.href=listingHref(item.slug);
  card.append(meta,title,desc,link);
  host.appendChild(card);
 });
}
async function loadDirectory(){
 $('directory-status').textContent='Loading approved community calculators…';
 try{
  const data=await request('directory');
  allListings=Array.isArray(data.listings)?data.listings:[];
  renderCards();
 }catch(error){
  $('directory-status').textContent=error.message;
  $('listing-grid').replaceChildren(text('p','listing-error','The public listing service is not active yet. Approved calculators will appear here once the review system is enabled.'));
 }
}
function setDetailMeta(listing){
 const url=listingHref(listing.slug);
 document.title=listing.title+' | Community Calculator | Friendly Calculator';
 const desc=listing.description.slice(0,300);
 const canonical=document.querySelector('link[rel="canonical"]');
 if(canonical)canonical.href=url;
 updateMeta('meta[name="description"]','content',desc);
 updateMeta('meta[property="og:title"]','content',document.title);
 updateMeta('meta[property="og:description"]','content',desc);
 updateMeta('meta[property="og:url"]','content',url);
 const structured={
  '@context':'https://schema.org','@type':'SoftwareApplication',
  'name':listing.title,'description':desc,'url':url,
  'applicationCategory':listing.category,'operatingSystem':'Any',
  'creator':{'@type':'Person','name':listing.creator_name},
  'publisher':{'@type':'Organization','name':'Friendly Calculator','url':'https://friendlycalculator.in/'}
 };
 let json=document.getElementById('community-listing-schema');
 if(!json){json=document.createElement('script');json.type='application/ld+json';json.id='community-listing-schema';document.head.appendChild(json);}
 json.textContent=JSON.stringify(structured).replace(/</g,'\\u003c');
}
function showDetail(listing){
 $('directory-view').hidden=true;$('detail-view').hidden=false;
 $('page-heading').textContent=listing.title;
 $('page-intro').textContent='A community calculator by '+listing.creator_name+'. Review the method, example and assumptions, then use the live calculator below.';
 $('detail-title').textContent=listing.title;
 $('detail-description').textContent=listing.description;
 $('detail-category').textContent=listing.category;
 $('detail-creator').textContent='Created by '+listing.creator_name;
 $('detail-methodology').textContent=listing.methodology;
 $('detail-inputs').textContent=listing.sample_inputs;
 $('detail-output').textContent=listing.sample_output;
 const shareUrl=listingHref(listing.slug);
 const viewUrl=new URL('/custom-calculator/view.html',location.origin);
 viewUrl.searchParams.set('config',encodeConfig(listing.config));
 $('detail-calculator').src=viewUrl.href;
 $('detail-calculator').title=listing.title+' calculator';
 $('copy-listing-url').onclick=async()=>{
  try{
   if(navigator.clipboard&&navigator.clipboard.writeText)await navigator.clipboard.writeText(shareUrl);
   else{const field=document.createElement('textarea');field.value=shareUrl;document.body.appendChild(field);field.select();const ok=document.execCommand('copy');field.remove();if(!ok)throw new Error('Copy is unavailable.');}
   $('copy-listing-url').textContent='Listing URL copied';
  }catch(_){window.prompt('Copy this public listing URL:',shareUrl);}
 };
 setDetailMeta(listing);
}
async function loadDetail(slug){
 $('directory-view').hidden=true;$('detail-view').hidden=false;
 $('detail-title').textContent='Loading calculator…';
 try{
  const data=await request('detail',{slug});
  if(!data.listing)throw new Error('This calculator listing is not public.');
  showDetail(data.listing);
 }catch(error){
  $('detail-title').textContent='Listing unavailable';
  $('detail-description').textContent=error.message;
  $('detail-calculator').hidden=true;
  $('detail-methodology').textContent='';
  $('detail-inputs').textContent='';
  $('detail-output').textContent='';
 }
}
$('listing-search').addEventListener('input',renderCards);
$('listing-category').addEventListener('change',renderCards);
const slug=params.get('slug');
if(slug){loadDetail(slug);}else{loadDirectory();}
})();