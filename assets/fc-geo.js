(function () {
  'use strict';
  var COUNTRY_KEY='fc-preferred-country', MANUAL_KEY='fc-country-user-selected';
  var CACHE_AT_KEY='fc-country-detected-at', CACHE_TTL=7*24*60*60*1000;
  var endpoint='https://geo.friendlycalculator.in/country';
  var hubs={
    IN:{name:'India',path:'/in/',flag:'🇮🇳'},US:{name:'United States',path:'/us/',flag:'🇺🇸'},
    GB:{name:'United Kingdom',path:'/uk/',flag:'🇬🇧'},AU:{name:'Australia',path:'/au/',flag:'🇦🇺'},
    CA:{name:'Canada',path:'/ca/',flag:'🇨🇦'},BD:{name:'Bangladesh',path:'/international/bangladesh/',flag:'🇧🇩'},
    BR:{name:'Brazil',path:'/international/brazil/',flag:'🇧🇷'},DE:{name:'Germany',path:'/international/germany/',flag:'🇩🇪'},
    ID:{name:'Indonesia',path:'/international/indonesia/',flag:'🇮🇩'},MX:{name:'Mexico',path:'/international/mexico/',flag:'🇲🇽'},
    SA:{name:'Saudi Arabia',path:'/international/saudi-arabia/',flag:'🇸🇦'},SG:{name:'Singapore',path:'/international/singapore/',flag:'🇸🇬'},
    ES:{name:'Spain',path:'/international/spain/',flag:'🇪🇸'},AE:{name:'United Arab Emirates',path:'/international/uae/',flag:'🇦🇪'},
    CN:{name:'China',path:'/international/countries/',flag:'🇨🇳'}
  };
  function get(key){try{return localStorage.getItem(key)||'';}catch(_){return '';}}
  function supported(code){return /^[A-Z]{2}$/.test(code||'')&&code!=='XX'&&code!=='T1';}
  function countryName(code){
    try{return new Intl.DisplayNames(['en'],{type:'region'}).of(code)||code;}catch(_){return code;}
  }
  function fromPath(path){
    var routes=[[/^\/(?:in)(?:\/|$)/i,'IN'],[/^\/(?:us)(?:\/|$)/i,'US'],[/^\/(?:uk)(?:\/|$)/i,'GB'],[/^\/(?:au)(?:\/|$)/i,'AU'],[/^\/(?:ca)(?:\/|$)/i,'CA'],
      [/^\/international\/bangladesh(?:\/|$)/i,'BD'],[/^\/international\/brazil(?:\/|$)/i,'BR'],[/^\/international\/germany(?:\/|$)/i,'DE'],[/^\/international\/indonesia(?:\/|$)/i,'ID'],
      [/^\/international\/mexico(?:\/|$)/i,'MX'],[/^\/international\/saudi-arabia(?:\/|$)/i,'SA'],[/^\/international\/singapore(?:\/|$)/i,'SG'],[/^\/international\/spain(?:\/|$)/i,'ES'],[/^\/international\/uae(?:\/|$)/i,'AE']];
    for(var i=0;i<routes.length;i++)if(routes[i][0].test(path||'/'))return routes[i][1];
    return '';
  }
  function applyRegion(country){
    var home=location.pathname==='/'||location.pathname==='/index.html',india=country==='IN';
    document.documentElement.classList.toggle('fc-in',india);
    document.documentElement.classList.toggle('fc-intl',!india);
    if(country){document.documentElement.dataset.fcCountry=country;document.documentElement.classList.add('fc-country-'+country.toLowerCase());}
    else delete document.documentElement.dataset.fcCountry;
    var style=document.getElementById('fc-geo-style');
    if(!style){style=document.createElement('style');style.id='fc-geo-style';document.head.appendChild(style);}
    var countryVisibility=country
      ? '[data-country]:not([data-country="'+country+'"]){display:none!important}'
      : '[data-country]{display:none!important}';
    style.textContent=(home?(india?'#world-top-20-calculators{display:none!important}':'#top-20-calculators{display:none!important}'):'')+
      countryVisibility+
      '.fc-country-experience{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin:0 0 18px;padding:18px 20px;background:#fff;border:1px solid #d9e0e6;border-left:4px solid #d8bd82;border-radius:8px}.fc-country-experience h2{margin:2px 0 6px;font-size:1.16rem;color:#172638}.fc-country-experience p{margin:4px 0;color:#5f6b76}.fc-country-experience-eyebrow{font-size:.72rem;font-weight:800;letter-spacing:.09em}.fc-country-experience-actions{display:flex;flex-wrap:wrap;gap:14px}.fc-country-experience-actions a{font-weight:750}';
    if(!home)return;
    var inSection=document.getElementById('top-20-calculators'),worldSection=document.getElementById('world-top-20-calculators');
    if(inSection)inSection.hidden=!india;if(worldSection)worldSection.hidden=india;
    var main=document.querySelector('.home-main');
    if(!main)return;
    var existing=document.getElementById('fc-country-experience');
    var hub=country&&hubs[country],name=hub?hub.name:(country?countryName(country):''),flag=hub?hub.flag:'🌍';
    var path=hub?hub.path:'/international/countries/';
    var heading=country?flag+' Calculators for '+name:'🌍 Choose your country';
    var body=country?'Your country preference is active. Country-specific tools are linked where a dedicated edition is available. General-purpose global calculators remain available separately.':'We could not confirm your country automatically. Choose a country from Country & format or browse the directory. Global calculators remain available.';
    var label=hub&&country!=='CN'?'Explore '+name+' calculators':'Browse countries and available tools';
    var card=existing||document.createElement('section');card.id='fc-country-experience';card.className='fc-country-experience';
    card.setAttribute('aria-label','Country-specific calculator experience');
    card.innerHTML='<div><p class="fc-country-experience-eyebrow">YOUR REGIONAL EXPERIENCE</p><h2>'+heading+'</h2><p>'+body+'</p></div><p class="fc-country-experience-actions"><a href="'+path+'">'+label+' →</a><a href="/international/">Global calculators</a></p>';
    if(!existing)main.insertBefore(card,inSection||main.firstChild);
  }
  function applyCountry(country){
    if(!supported(country))return false;
    try{
      var known=window.FCLocale&&window.FCLocale.countries&&window.FCLocale.countries.indexOf(country)!==-1;
      if(known&&typeof window.FCLocale.setCountry==='function')window.FCLocale.setCountry(country,{source:'auto'});
      localStorage.setItem(COUNTRY_KEY,country);localStorage.setItem(CACHE_AT_KEY,String(Date.now()));
    }catch(_){}
    applyRegion(country);return true;
  }
  function fallback(){
    // A language setting is not proof of residence; unknown or failed geo stays global.
    applyRegion('');
  }
  function detect(){
    var pathCountry=fromPath(location.pathname);
    if(pathCountry){applyCountry(pathCountry);return;}
    var saved=get(COUNTRY_KEY),manual=get(MANUAL_KEY)==='1';
    // Migrate older user-selected country settings created before the explicit marker existed.
    var legacyManual=supported(saved)&&!get(CACHE_AT_KEY);
    if(manual||legacyManual){if(supported(saved))applyRegion(saved);else fallback();return;}
    var savedAt=Number(get(CACHE_AT_KEY)||0);
    if(supported(saved)&&savedAt&&Date.now()-savedAt<CACHE_TTL){applyRegion(saved);return;}
    fetch(endpoint,{method:'GET',mode:'cors',credentials:'omit',cache:'no-store'})
      .then(function(response){if(!response.ok)throw new Error('Country lookup unavailable');return response.json();})
      .then(function(data){
        // A visitor may change Country & format while the network request is pending.
        if(get(MANUAL_KEY)==='1'){
          var chosen=get(COUNTRY_KEY);
          if(supported(chosen))applyRegion(chosen);else fallback();
          return;
        }
        if(!data||!supported(data.countryCode)){fallback();return;}
        applyCountry(data.countryCode);
      })
      .catch(fallback);
  }
  try{detect();}catch(_){fallback();}
  try{window.addEventListener('fc:localechange',function(){
    if(window.FCLocale&&typeof window.FCLocale.getCountry==='function')applyRegion(window.FCLocale.getCountry());
  });}catch(_){}
})();