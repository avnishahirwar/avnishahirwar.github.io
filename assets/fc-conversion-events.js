(function(){
  'use strict';
  if(window.__fcConversionEventsInitialized)return;window.__fcConversionEventsInitialized=true;
  var BUSINESS_FORM_ID='024a879f-2950-48fb-ae49-be884a4d11ff';
  function track(name,params){
    var payload=Object.assign({page_path:location.pathname,page_location:location.href},params||{});
    if(typeof window.gtag==='function')window.gtag('event',name,payload);
    else{window.dataLayer=window.dataLayer||[];window.dataLayer.push(Object.assign({event:name},payload));}
  }
  document.addEventListener('click',function(event){
    var link=event.target&&event.target.closest?event.target.closest('a[href]'):null;
    if(!link)return;
    var href=link.getAttribute('href')||'';
    var label=(link.textContent||'').trim().slice(0,80);
    var url;try{url=new URL(href,location.href);}catch(_){url=null;}
    var path=url?url.pathname:href;
    var hash=url?url.hash:'';
    if(path==='/calculator/contact.html'&&hash==='#business-enquiry')
      track('business_enquiry_click',{cta_text:label});
    else if(path==='/custom-calculator/'||path.indexOf('/custom-calculator/')===0)
      track('custom_calculator_click',{cta_text:label});
    else if(path==='/developers/'||path.indexOf('/developers/')===0)
      track('api_documentation_click',{cta_text:label});
    else if(path==='/embed/'||path.indexOf('/embed/')===0)
      track('calculator_embed_click',{cta_text:label});
    else if(url&&url.hostname==='wa.me')
      track('share_whatsapp',{share_method:'whatsapp'});
    else if(/^mailto:/i.test(href))
      track('contact_click',{contact_method:'email'});
  });
  window.addEventListener('fc_calculation_saved',function(){track('save_calculation',{calculator_title:document.title.slice(0,120)});});
  window.addEventListener('fc_calculation_restored',function(){track('restore_calculation',{calculator_title:document.title.slice(0,120)});});
  window.addEventListener('fc_calculation_shared',function(){track('share_calculation',{calculator_title:document.title.slice(0,120)});});
  window.addEventListener('fc_calculation_printed',function(){track('print_calculation',{calculator_title:document.title.slice(0,120)});});
  window.addEventListener('fc_pwa_install_prompt_shown',function(){track('pwa_install_prompt_shown');});
  window.addEventListener('fc_pwa_install_accepted',function(){track('pwa_install_accepted');});
  window.addEventListener('fc_pwa_install_dismissed',function(){track('pwa_install_dismissed');});
  window.addEventListener('fc_pwa_installed',function(){track('pwa_installed');});
  window.addEventListener('hs-form-event:on-submission:success',function(event){
    var detail=event&&event.detail?event.detail:{};
    if(detail.formId&&detail.formId!==BUSINESS_FORM_ID)return;
    track('generate_lead',{
      form_id:detail.formId||BUSINESS_FORM_ID,
      form_name:'Friendly Calculator customer support and business enquiry'
    });
  });
})();