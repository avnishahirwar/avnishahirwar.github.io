(function(){
'use strict';
var search=document.getElementById('news-search'),region=document.getElementById('news-region'),topic=document.getElementById('news-topic'),reset=document.getElementById('news-reset'),status=document.getElementById('news-results');
if(!search||!region||!topic||!reset||!status)return;
var sections=[].slice.call(document.querySelectorAll('main.wrap > .region')),records=[];
sections.forEach(function(section){
var heading=(section.querySelector('h2')||{}).textContent||'',regionKey=/india/i.test(heading)?'india':'global';
section.querySelectorAll('.item').forEach(function(card){
var meta=card.querySelector('.meta'),label=meta?meta.textContent.trim():'',match=label.match(/^([^·]+)/),category=match?match[1].trim():'Other';
if(![].slice.call(topic.options).some(function(o){return o.value===category;})){var option=document.createElement('option');option.value=category;option.textContent=category;topic.appendChild(option);}
records.push({card:card,section:section,region:regionKey,category:category,text:card.textContent.toLocaleLowerCase()});
});
});
function apply(){var q=search.value.trim().toLocaleLowerCase(),r=region.value,t=topic.value,shown=0;records.forEach(function(x){var visible=(!q||x.text.indexOf(q)!==-1)&&(r==='all'||x.region===r)&&(t==='all'||x.category===t);x.card.hidden=!visible;if(visible)shown++;});sections.forEach(function(s){s.hidden=![].some.call(s.querySelectorAll('.item'),function(c){return !c.hidden;});});status.textContent='Showing '+shown+' of '+records.length+' updates';}
search.addEventListener('input',apply);region.addEventListener('change',apply);topic.addEventListener('change',apply);reset.addEventListener('click',function(){search.value='';region.value='all';topic.value='all';apply();search.focus();});apply();
})();