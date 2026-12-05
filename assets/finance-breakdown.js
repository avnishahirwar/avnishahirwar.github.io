(function(root){
  'use strict';
  if(!root||!root.document)return;
  const doc=root.document;
  const number=value=>Number.isFinite(Number(value))?Number(value):0;
  function money(value){
    const amount=number(value);
    try{
      const currency=root.FCLocale&&root.FCLocale.getCurrency?root.FCLocale.getCurrency():'INR';
      const locale=root.FCLocale&&root.FCLocale.getLocale?root.FCLocale.getLocale():'en-IN';
      return new Intl.NumberFormat(locale,{style:'currency',currency,maximumFractionDigits:2}).format(amount);
    }catch(_){
      return new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(amount);
    }
  }
  function element(tag,className,text){
    const node=doc.createElement(tag);
    if(className)node.className=className;
    if(text!==undefined)node.textContent=String(text);
    return node;
  }
  function svgElement(tag,attrs){
    const node=doc.createElementNS('http://www.w3.org/2000/svg',tag);
    Object.keys(attrs||{}).forEach(key=>node.setAttribute(key,String(attrs[key])));
    return node;
  }
  function sectorPath(cx,cy,r,startAngle,endAngle){
    const start=startAngle*Math.PI/180,end=endAngle*Math.PI/180;
    const x1=cx+r*Math.cos(start),y1=cy+r*Math.sin(start);
    const x2=cx+r*Math.cos(end),y2=cy+r*Math.sin(end);
    const large=endAngle-startAngle>180?1:0;
    return 'M '+cx+' '+cy+' L '+x1.toFixed(3)+' '+y1.toFixed(3)+' A '+r+' '+r+' 0 '+large+' 1 '+x2.toFixed(3)+' '+y2.toFixed(3)+' Z';
  }
  function ensureStyles(){
    if(doc.getElementById('fc-finance-breakdown-style'))return;
    const style=element('style');
    style.id='fc-finance-breakdown-style';
    style.textContent='.fc-finance-breakdown{margin:16px 0 4px;padding:14px;border:1px solid #e1e7ed;border-radius:10px;background:#fff;color:#172638}.fc-finance-breakdown h3{margin:0 0 10px;font-size:1.05rem}.fc-finance-viz{display:flex;align-items:center;gap:16px;flex-wrap:wrap}.fc-finance-pie{width:118px;height:118px;flex:0 0 118px}.fc-finance-legend{display:grid;gap:8px;min-width:190px;font-size:.9rem}.fc-finance-legend-row{display:flex;align-items:center;gap:8px;justify-content:space-between}.fc-finance-swatch{width:11px;height:11px;border-radius:2px;display:inline-block;flex:0 0 11px}.fc-finance-name{display:flex;align-items:center;gap:7px}.fc-finance-annual{margin-top:14px}.fc-finance-annual h4{font-size:.96rem;margin:0 0 8px}.fc-finance-table-wrap{overflow:auto;max-width:100%;border:1px solid #e7edf2;border-radius:8px}.fc-finance-table{width:100%;min-width:620px;border-collapse:collapse;font-size:.88rem}.fc-finance-table th,.fc-finance-table td{padding:8px 10px;border-bottom:1px solid #e7edf2;text-align:right;white-space:nowrap}.fc-finance-table th:first-child,.fc-finance-table td:first-child{text-align:left}.fc-finance-table thead{background:#f3f6f8}.fc-finance-note{color:#647487;font-size:.84rem;margin:10px 0 0;line-height:1.5}@media(prefers-reduced-motion:no-preference){.fc-finance-pie path{transition:opacity .15s ease}}';
    (doc.head||doc.documentElement).appendChild(style);
  }
  function render(container,config){
    if(!container||!config)return null;
    const principal=Math.max(0,number(config.principal));
    const interest=Math.max(0,number(config.interest));
    const total=principal+interest;
    if(!(total>0))return null;
    ensureStyles();
    Array.from(container.children||[]).filter(node=>node.hasAttribute&&node.hasAttribute('data-fc-finance-breakdown')).forEach(node=>node.remove());
    const section=element('section','fc-finance-breakdown');
    section.setAttribute('data-fc-finance-breakdown','1');
    const heading=element('h3','',config.title||'Principal and interest breakdown');
    section.appendChild(heading);
    const visual=element('div','fc-finance-viz');
    const svg=svgElement('svg',{class:'fc-finance-pie',viewBox:'0 0 120 120',role:'img','aria-label':(config.principalLabel||'Principal')+' '+money(principal)+'; '+(config.interestLabel||'Interest')+' '+money(interest)});
    const principalRatio=principal/total;
    const interestRatio=interest/total;
    if(principalRatio>=0.999999){
      svg.appendChild(svgElement('circle',{cx:60,cy:60,r:50,fill:'#315d7b'}));
    }else if(interestRatio>=0.999999){
      svg.appendChild(svgElement('circle',{cx:60,cy:60,r:50,fill:'#d8bd82'}));
    }else{
      const split=-90+360*principalRatio;
      svg.appendChild(svgElement('path',{d:sectorPath(60,60,50,-90,split),fill:'#315d7b'}));
      svg.appendChild(svgElement('path',{d:sectorPath(60,60,50,split,270),fill:'#d8bd82'}));
    }
    svg.appendChild(svgElement('circle',{cx:60,cy:60,r:25,fill:'#fff'}));
    svg.appendChild(svgElement('text',{x:60,y:57,'text-anchor':'middle','font-size':'9','font-weight':'700',fill:'#172638'}));
    const centerLabel=svg.lastChild;
    centerLabel.textContent='Total';
    svg.appendChild(svgElement('text',{x:60,y:69,'text-anchor':'middle','font-size':'7.5',fill:'#596b7c'}));
    svg.lastChild.textContent=money(total).replace(/\s/g,' ').slice(0,13);
    visual.appendChild(svg);
    const legend=element('div','fc-finance-legend');
    [[config.principalLabel||'Principal',principal,'#315d7b'],[config.interestLabel||'Interest',interest,'#d8bd82']].forEach(([label,value,color])=>{
      const row=element('div','fc-finance-legend-row');
      const name=element('span','fc-finance-name');
      const swatch=element('span','fc-finance-swatch');
      swatch.style.background=color;
      swatch.setAttribute('aria-hidden','true');
      name.append(swatch,doc.createTextNode(label));
      row.append(name,element('strong','',money(value)));
      legend.appendChild(row);
    });
    visual.appendChild(legend);
    section.appendChild(visual);
    const rows=Array.isArray(config.annualRows)?config.annualRows:[];
    if(config.showAnnualTable!==false&&rows.length){
      const annual=element('div','fc-finance-annual');
      annual.appendChild(element('h4','',config.tableTitle||'Year-by-year breakdown'));
      const wrap=element('div','fc-finance-table-wrap');
      const table=element('table','fc-finance-table');
      const caption=element('caption','');
      caption.textContent=config.tableCaption||'Annual principal and interest summary';
      caption.style.cssText='position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0';
      table.appendChild(caption);
      const head=element('thead'),headRow=element('tr');
      ['Year','Opening balance',config.principalColumnLabel||'Principal / contribution','Interest / growth','Closing balance'].forEach(label=>headRow.appendChild(element('th','',label)));
      headRow.querySelectorAll('th').forEach(cell=>cell.scope='col');
      head.appendChild(headRow);table.appendChild(head);
      const body=element('tbody');
      rows.forEach(row=>{
        const tr=element('tr');
        const cells=[row.year,money(row.opening),money(row.principal),money(row.interest),money(row.closing)];
        cells.forEach((value,index)=>{
          const cell=element(index===0?'th':'td','',value);
          if(index===0)cell.scope='row';
          tr.appendChild(cell);
        });
        body.appendChild(tr);
      });
      table.appendChild(body);wrap.appendChild(table);annual.appendChild(wrap);section.appendChild(annual);
    }
    if(config.note)section.appendChild(element('p','fc-finance-note',config.note));
    container.appendChild(section);
    return section;
  }
  root.FriendlyFinanceBreakdown={render,money};
})(typeof window!=='undefined'?window:null);
