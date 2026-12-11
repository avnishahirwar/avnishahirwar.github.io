(function(){
'use strict';
var COUNTRY_KEY='fc-preferred-country',MANUAL_KEY='fc-country-user-selected',AUTO_KEY='fc-auto-country',AUTO_AT='fc-auto-country-at',CACHE_MS=86400000;
var HUBS={IN:'/in/',US:'/us/',GB:'/uk/',AU:'/au/',CA:'/ca/',AE:'/ae/',SA:'/sa/',DE:'/international/germany/',ES:'/international/spain/',BR:'/international/brazil/',MX:'/international/mexico/',ID:'/international/indonesia/',BD:'/international/bangladesh/',SG:'/international/singapore/',CN:'/cn/'};
var supported=new Set((window.FCCountryRegistry&&window.FCCountryRegistry.countryCodes)||[]);supported.add('WORLD');
function get(k){try{return localStorage.getItem(k)||'';}catch(_){return '';}}
function put(k,v){try{localStorage.setItem(k,String(v));}catch(_){}}
function regionName(code){if(code==='WORLD')return 'Global';try{return new Intl.DisplayNames([document.documentElement.lang||'en'],{type:'region'}).of(code)||code;}catch(_){return code;}}
function updateBanner(code){
 var panel=document.getElementById('fc-country-experience'),copy=document.getElementById('fc-country-experience-copy'),link=document.getElementById('fc-country-experience-link');
 if(!panel||!copy||!link)return;
 var name=regionName(code);
 if(code==='WORLD'){copy.textContent='We could not reliably detect your country. Global calculators are shown until you select a country.';link.textContent='Choose a country';link.href='/international/countries/';}
 else if(HUBS[code]){copy.textContent='Your country is set to '+name+'. Explore the calculators and regional information currently available for this country.';link.textContent='Explore the '+name+' edition';link.href=HUBS[code];}
 else{copy.textContent='Your country is set to '+name+'. Global calculators are shown by default; local tools appear only when verified country coverage is available.';link.textContent='Browse country coverage';link.href='/international/countries/';}
 panel.hidden=false;
}
function apply(code){
 if(!supported.has(code))code='WORLD';
 var india=code==='IN',root=document.documentElement;
 root.dataset.fcCountry=code;root.dataset.fcCountryReady='1';
 root.classList.toggle('fc-in',india);root.classList.toggle('fc-intl',!india);root.classList.toggle('fc-global',code==='WORLD');root.classList.remove('fc-country-pending');
 var style=document.getElementById('fc-geo-style');
 if(!style){style=document.createElement('style');style.id='fc-geo-style';document.head.appendChild(style);}
 style.textContent=india?'#world-top-20-calculators{display:none!important}':'[data-country-content="IN"],[data-region="in"],.fc-india-only,#top-20-calculators{display:none!important}#world-top-20-calculators{display:block!important}';
 if(!india){var world=document.getElementById('world-top-20-calculators'),indiaTop=document.getElementById('top-20-calculators');if(world&&indiaTop&&world.parentNode)indiaTop.parentNode.insertBefore(world,indiaTop);}
 updateBanner(code);
 if(window.FCLocale&&typeof window.FCLocale.setCountry==='function'&&window.FCLocale.getCountry()!==code)window.FCLocale.setCountry(code);
 window.dispatchEvent(new CustomEvent('fc:country-experience-change',{detail:{country:code}}));
}
function start(){
 if(get(MANUAL_KEY)==='1'){apply(get(COUNTRY_KEY)||'WORLD');return;}
 var cached=get(AUTO_KEY),stamp=Number(get(AUTO_AT)||0);
 if(cached&&supported.has(cached)&&Date.now()-stamp<CACHE_MS){apply(cached);return;}
 apply('WORLD');
 fetch('https://get.geojs.io/v1/ip/country.json',{method:'GET',mode:'cors',credentials:'omit',cache:'no-store'})
  .then(function(r){if(!r.ok)throw new Error('country lookup unavailable');return r.json();})
  .then(function(data){var code=data&&typeof data.country==='string'?data.country.toUpperCase():'';if(!/^[A-Z]{2}$/.test(code)||!supported.has(code))throw new Error('unsupported country code');if(get(MANUAL_KEY)==='1')return;put(AUTO_KEY,code);put(AUTO_AT,Date.now());apply(code);})
  .catch(function(){if(get(MANUAL_KEY)==='1'){apply(get(COUNTRY_KEY)||'WORLD');return;}put(AUTO_KEY,'WORLD');put(AUTO_AT,Date.now());apply('WORLD');});
}
window.addEventListener('fc:countrychange',function(e){var c=e&&e.detail&&e.detail.country;if(c&&supported.has(c))apply(c);});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
