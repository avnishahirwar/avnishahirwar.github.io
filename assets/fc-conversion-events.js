(function(){
  'use strict';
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
    if(href.indexOf('/calculator/contact.html#business-enquiry')!==-1)
      track('business_enquiry_click',{cta_text:label});
    else if(href.indexOf('/custom-calculator/')===0)
      track('custom_calculator_click',{cta_text:label});
    else if(href.indexOf('/developers/')===0)
      track('api_documentation_click',{cta_text:label});
    else if(href.indexOf('/embed/')===0)
      track('calculator_embed_click',{cta_text:label});
    else if(/^https:\/\/wa\.me\//i.test(href))
      track('share_whatsapp',{share_method:'whatsapp'});
    else if(/^mailto:/i.test(href))
      track('contact_click',{contact_method:'email'});
  });
  window.addEventListener('hs-form-event:on-submission:success',function(event){
    var detail=event&&event.detail?event.detail:{};
    if(detail.formId&&detail.formId!==BUSINESS_FORM_ID)return;
    track('generate_lead',{
      form_id:detail.formId||BUSINESS_FORM_ID,
      form_name:'Friendly Calculator customer support and business enquiry'
    });
  });
})();