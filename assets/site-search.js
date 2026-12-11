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
  function load(cb){
    if(DATA){cb();return;}
    fetch('/assets/site-search-index.json',{credentials:'same-origin'})
      .then(function(r){ if(!r.ok) throw 0; return r.json(); })
      .then(function(j){ DATA=j; IDX=j.map(function(r){return norm(r.t+' '+r.d+' '+r.h+' '+r.u);}); cb(); })
      .catch(function(){ list.innerHTML='<li class="fc-ss-empty">Search is unavailable right now. <a href="/calculator/site-directory.html">Browse all calculators</a>.</li>'; list.hidden=false; });
  }
  
  function countryForUrl(url){
    var p=String(url||'').split(/[?#]/)[0],rules={
      IN:['/in/','/calculator/tax.html','/calculator/india-calculators.html','/calculator/indian-ca-tax-calculators.html','/calculators/gst-','/calculators/income-tax-','/calculators/hra-','/calculators/ppf-','/calculators/epf-','/calculators/nps-','/calculators/ctc-','/calculators/gratuity-','/calculators/professional-tax-','/calculators/tds-','/calculators/salary-breakup-'],
      US:['/us/','/international/us-'],GB:['/uk/','/international/uk-'],AE:['/ae/','/international/uae-','/international/emirates-'],SA:['/sa/','/international/saudi-'],
      AU:['/au/','/international/australia/'],CA:['/ca/','/international/canada/'],DE:['/international/germany/'],ES:['/international/spain/'],
      BR:['/international/brazil/'],MX:['/international/mexico/'],ID:['/international/indonesia/'],BD:['/international/bangladesh/'],SG:['/international/singapore/'],CN:['/cn/']
    };
    for(var code in rules)if(rules[code].some(function(prefix){return p.indexOf(prefix)===0;}))return code;
    return '';
  }
  function countryAllows(row){
    var country='WORLD';try{country=localStorage.getItem('fc-preferred-country')||'WORLD';}catch(_){}
    var local=countryForUrl(row.u);if(local)return local===country;
    var words=['gst','ppf','hra','tds','epf','aadhaar','aadhar','pan card','indian tax','india tax','indian income tax','professional tax','nps contribution'];
    var text=[row.t,row.d,row.h].join(' ').toLowerCase();
    return country==='IN'||!words.some(function(term){return text.indexOf(term)>=0;});
  }

  function render(q){
    var terms=expand(q); if(!terms.length){ list.hidden=true; list.innerHTML=''; live.textContent=''; return; }
    var scored=[];
    for(var i=0;i<IDX.length;i++){
      if(!countryAllows(DATA[i]))continue;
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
  input.addEventListener('keydown',function(e){
    if(e.key==='ArrowDown'){e.preventDefault();move(1);}
    else if(e.key==='ArrowUp'){e.preventDefault();move(-1);}
    else if(e.key==='Enter'){ var a=list.querySelectorAll('a[data-i]')[active]; if(a){e.preventDefault();window.location.href=a.getAttribute('href');} }
    else if(e.key==='Escape'){ list.hidden=true; input.blur(); }
  });
  document.addEventListener('click',function(e){ if(!box.contains(e.target)) list.hidden=true; });
})();
