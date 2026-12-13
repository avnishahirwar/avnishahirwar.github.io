(()=>{
  'use strict';
  if(window.__fcRelatedToolsLoaded)return;
  window.__fcRelatedToolsLoaded=true;
  const path=location.pathname;
  if(!/^\/(?:[a-z]{2,3}\/)?calculators\/[^/]+\.html$/i.test(path))return;
  const robots=document.querySelector('meta[name="robots"]');
  if(robots&&/noindex/i.test(robots.getAttribute('content')||''))return;
  if(document.querySelector('.fc-related-tools,[data-fc-related-tools]'))return;
  const main=document.querySelector('main');
  if(!main)return;
  const currentPath=path.replace(/^\/[a-z]{2,3}(?=\/calculators\/)/i,'');
  const stop=new Set(['calculator','calculators','online','free','best','using','with','for','and','the','from','your','tool','tools']);
  const normalise=value=>String(value||'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
  const terms=normalise((document.querySelector('h1')?.textContent||document.title||'')+' '+currentPath.replace(/[-_]/g,' ')).split(' ').filter(word=>word.length>2&&!stop.has(word));
  if(!terms.length)return;
  const escape=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const load=fetch('/assets/calculator-search-index.json',{credentials:'same-origin',cache:'force-cache'}).then(response=>{if(!response.ok)throw Error('catalogue unavailable');return response.json();});
  load.then(items=>{
    if(!Array.isArray(items))return;
    const current=items.find(item=>typeof item?.url==='string'&&item.url.replace(/^\/[a-z]{2,3}(?=\/calculators\/)/i,'')===currentPath);
    const category=current?.category||'';
    const candidates=items.filter(item=>{
      if(!item||typeof item.name!=='string'||typeof item.url!=='string')return false;
      const itemPath=item.url.replace(/^\/[a-z]{2,3}(?=\/calculators\/)/i,'');
      if(itemPath===currentPath||!/^\/calculators\/[^/]+\.html$/i.test(itemPath))return false;
      if(category&&item.category===category)return true;
      const haystack=normalise(item.name+' '+(item.category||''));
      return terms.some(term=>haystack.split(' ').includes(term));
    });
    const ranked=candidates.map(item=>{
      const words=new Set(normalise(item.name+' '+(item.category||'')).split(' '));
      const score=terms.reduce((total,term)=>total+(words.has(term)?2:0),0)+(category&&item.category===category?1:0);
      return {item,score};
    }).sort((a,b)=>b.score-a.score||a.item.name.localeCompare(b.item.name)).map(row=>row.item);
    const seen=new Set(),selected=ranked.filter(item=>{const key=normalise(item.name);if(!key||seen.has(key))return false;seen.add(key);return true;}).slice(0,5);
    if(!selected.length)return;
    const section=document.createElement('section');
    section.className='fc-related-tools';
    section.dataset.fcRelatedTools='v1';
    section.setAttribute('aria-labelledby','fc-related-tools-title');
    section.innerHTML='<h2 id="fc-related-tools-title">Try a related calculator</h2><p>Continue with a closely related tool from the same Friendly Calculator catalogue. Each page shows its own formula, assumptions and limitations.</p><ul>'+selected.map(item=>'<li><a href="'+escape(item.url)+'">'+escape(item.name)+'</a>'+(item.category?'<span class="fc-related-tools-category"> — '+escape(item.category)+'</span>':'')+'</li>').join('')+'</ul>';
    const style=document.createElement('style');
    style.textContent='.fc-related-tools{margin:24px 0;padding:16px 18px;border:1px solid #dfe6ec;border-radius:12px;background:#f8fafb}.fc-related-tools h2{margin:0 0 6px;font-size:1.15rem}.fc-related-tools p{margin:0 0 10px;color:#526273;line-height:1.55}.fc-related-tools ul{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px 22px;margin:0;padding-left:20px}.fc-related-tools li{line-height:1.45}.fc-related-tools a{font-weight:650}.fc-related-tools-category{color:#687787;font-size:.9em}@media print{.fc-related-tools{display:none}}';
    document.head.appendChild(style);
    const anchor=main.querySelector('.fc-formula-source')||main.lastElementChild;
    if(anchor&&anchor.parentNode===main)main.insertBefore(section,anchor);else main.append(section);
  }).catch(()=>{});
})();
