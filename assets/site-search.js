/* Friendly Calculator — site-wide content search (separate from calculator search) */
(function(){
  var box=document.getElementById('fc-site-search');
  if(!box) return;
  var input=document.getElementById('fc-site-search-input'),
      list=document.getElementById('fc-site-search-results'),
      live=document.getElementById('fc-site-search-status'),
      DATA=null, IDX=[], active=-1, CURRENT=[];
  var DICT={'emi':'emi loan kist','sip':'sip mutual fund nivesh','gst':'gst tax kar','fd':'fd fixed deposit',
    'rd':'rd recurring deposit','ppf':'ppf provident fund','tax':'tax kar','salary':'salary vetan',
    'blog':'blog lekh article','news':'news samachar','calculator':'calculator ganak','loan':'loan rin',
    'insurance':'insurance bima','health':'health swasthya','date':'date tareekh','age':'age umar',
    'percent':'percent pratishat','interest':'interest byaj','saving':'saving bachat'};
  function norm(s){ return (s||'').toLowerCase().replace(/[\u0900-\u097F]/g,function(c){return c;}).replace(/\s+/g,' ').trim(); }
  function expand(q){ var w=norm(q).split(' ').filter(Boolean), out=w.slice();
    w.forEach(function(x){ if(DICT[x]) out=out.concat(DICT[x].split(' ')); }); return out; }
  function countryForUrl(url){
    var path='';
    try{path=new URL(url,location.origin||'https://friendlycalculator.in').pathname.toLowerCase();}
    catch(_){path=String(url||'').toLowerCase().split(/[?#]/)[0];}
    var rules=[
      ['CA', [/^\/ca\//, /^\/international\/canada(?:\/|[-/])/, /^\/calculators\/(?:canada-gst-hst|gst-qst-calculator-canada)/]],
      ['IN', [/^\/(?:in|india-tools)\//, /^\/international\/india(?:\/|[-/])/, /^\/calculator\/(?:india|indian|bhopal)-/, /^\/research\/india-/, /^\/news\/(?:india-|rbi-|upi-)/,
        /^\/calculators\/(?:deduction-optimizer-inr|crore-to-lakh|crypto-tax-india|ctc-salary|daan-deduction|epf-pf|fd-calculator|floating-loan-reset|gratuity|gst-|hra-|income-tax-calculator\.html|income-tax-advance-installment|insurance-surrender-value|land-record-circle|mutual-fund-overlap|nps-|number-to-words-indian|ppf-|india-property-tax|rd-|stamp-duty-registration|tax-harvesting|salary-breakup|tds-)/,
        /^\/blog\/(?:gst-|hra-|tds-|ppf-|epf-|new-vs-old-tax-regime|old-vs-new-tax-regime|income-tax-|india-)/]],
      ['US', [/^\/us\//, /^\/international\/us(?:\/|[-/])/, /^\/calculators\/(?:401k|rmd-calculator|california-(?:stimulus|overtime|sales-tax|tax)-)/, /^\/blog\/us-/]],
      ['GB', [/^\/uk\//, /^\/international\/uk(?:\/|[-/])/, /^\/calculators\/(?:capital-gains-tax-uk|national-insurance-calculator|uk-(?:coin-weight|stamp-duty))/, /^\/blog\/uk-/]],
      ['CN', [/^\/international\/china(?:\/|[-/])/, /^\/zh\/international\/china(?:\/|[-/])/]],
      ['AU', [/^\/au\//, /^\/international\/australia(?:\/|[-/])/, /^\/calculators\/(?:superannuation|income-tax-cuts-calculator-australia)/]],
      ['PK', [/^\/international\/pakistan(?:\/|[-/])/, /^\/calculators\/(?:gpa-calculator-pakistan|income-tax-calculator-pakistan)/]],
      ['PH', [/^\/international\/philippines(?:\/|[-/])/, /^\/calculators\/income-tax-philippines/]],
      ['AE', [/^\/ae\//, /^\/international\/(?:uae|united-arab-emirates)(?:\/|[-/])/]],
      ['SA', [/^\/sa\//, /^\/international\/saudi(?:-arabia)?(?:\/|[-/])/]],
      ['SG', [/^\/international\/singapore(?:\/|[-/])/]],
      ['BD', [/^\/international\/bangladesh(?:\/|[-/])/]],
      ['BR', [/^\/international\/brazil(?:\/|[-/])/]],
      ['DE', [/^\/international\/germany(?:\/|[-/])/]],
      ['ID', [/^\/international\/indonesia(?:\/|[-/])/]],
      ['MX', [/^\/international\/mexico(?:\/|[-/])/]],
      ['ES', [/^\/international\/spain(?:\/|[-/])/]]
    ];
    for(var i=0;i<rules.length;i++){
      for(var j=0;j<rules[i][1].length;j++){
        if(rules[i][1][j].test(path)) return rules[i][0];
      }
    }
    return '';
  }
  function countryAllows(url){
    var policy=window.FCCountryExperience;
    if(policy&&typeof policy.allowsUrl==='function') return policy.allowsUrl(url);
    var current=(document.documentElement&&document.documentElement.dataset&&document.documentElement.dataset.fcCountry||'').toUpperCase();
    var pageCountry=countryForUrl(url);
    return !current||!pageCountry||current===pageCountry;
  }
  function load(cb){
    if(DATA){cb();return;}
    fetch('/assets/site-search-index.json',{credentials:'same-origin'})
      .then(function(r){ if(!r.ok) throw 0; return r.json(); })
      .then(function(j){ DATA=j; IDX=j.map(function(r){return norm(r.t+' '+r.d+' '+r.h+' '+r.u);}); cb(); })
      .catch(function(){ list.innerHTML='<li class="fc-ss-empty">Search is unavailable right now. <a href="/calculator/site-directory.html">Browse all calculators</a>.</li>'; list.hidden=false; });
  }
  function render(q){
    var terms=expand(q); if(!terms.length){ list.hidden=true; list.innerHTML=''; live.textContent=''; return; }
    var scored=[];
    for(var i=0;i<IDX.length;i++){
      if(!countryAllows(DATA[i].u)) continue;
      var s=IDX[i], sc=0, ok=true;
      for(var t=0;t<terms.length;t++){
        var w=terms[t]; if(w.length<2) continue;
        var p=s.indexOf(w);
        if(p<0){ ok=false; break; }
        sc += (p<40? 12:4) + (w.length>4?3:1);
        if(norm(DATA[i].t).indexOf(w)>=0) sc+=10;
      }
      if(ok && sc>0) scored.push([sc,i]);
    }
    scored.sort(function(a,b){return b[0]-a[0];});
    CURRENT=scored.slice(0,10).map(function(x){return DATA[x[1]];});
    if(!CURRENT.length){ list.innerHTML='<li class="fc-ss-empty">No page found for “'+q.replace(/[<>&]/g,'')+'”. Try: EMI, GST, salary, insurance, blog.</li>'; list.hidden=false; live.textContent='No results'; active=-1; return; }
    list.innerHTML=CURRENT.map(function(r,i){
      return '<li><a href="'+r.u+'" data-i="'+i+'"><span class="fc-ss-t">'+r.t.replace(/[<>&]/g,'')+'</span>'+
             (r.d?'<span class="fc-ss-d">'+r.d.replace(/[<>&]/g,'')+'</span>':'')+'</a></li>';}).join('');
    list.hidden=false; active=-1; live.textContent=CURRENT.length+' results';
  }
  function move(d){
    var items=list.querySelectorAll('a[data-i]'); if(!items.length) return;
    active=(active+d+items.length)%items.length;
    items.forEach(function(a,i){a.classList.toggle('is-active', i===active);});
    items[active].scrollIntoView({block:'nearest'});
  }
  var tmr;
  input.addEventListener('input',function(){ clearTimeout(tmr); var v=input.value; tmr=setTimeout(function(){ load(function(){render(v);}); },180); });
  input.addEventListener('focus',function(){ load(function(){ if(input.value.trim()) render(input.value); }); });
  window.addEventListener('fc:country-detected',function(){if(input.value.trim())load(function(){render(input.value);});});
  input.addEventListener('keydown',function(e){
    if(e.key==='ArrowDown'){e.preventDefault();move(1);}
    else if(e.key==='ArrowUp'){e.preventDefault();move(-1);}
    else if(e.key==='Enter'){ var a=list.querySelectorAll('a[data-i]')[active]; if(a){e.preventDefault();window.location.href=a.getAttribute('href');} }
    else if(e.key==='Escape'){ list.hidden=true; input.blur(); }
  });
  document.addEventListener('click',function(e){ if(!box.contains(e.target)) list.hidden=true; });
})();
