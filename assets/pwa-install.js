(function(){
  'use strict';
  if(window.__fcPwaInstallInitialized)return;
  window.__fcPwaInstallInitialized=true;
  if(location.protocol!=='https:'||window.top!==window.self)return;

  if(!document.querySelector('link[rel="manifest"]')){
    var manifest=document.createElement('link');manifest.rel='manifest';manifest.href='/manifest.webmanifest';document.head.appendChild(manifest);
  }
  if(!document.querySelector('meta[name="theme-color"]')){
    var theme=document.createElement('meta');theme.name='theme-color';theme.content='#101c2c';document.head.appendChild(theme);
  }

  if('serviceWorker' in navigator){
    var register=function(){
      navigator.serviceWorker.getRegistration('/').then(function(existing){
        if(!existing)return navigator.serviceWorker.register('/sw.js',{scope:'/'});
        return existing;
      }).catch(function(){});
    };
    if(document.readyState==='complete')register();
    else window.addEventListener('load',register,{once:true});
  }

  var deferredPrompt=null,banner=null;
  function dismissedRecently(){
    try{
      var stamp=Number(localStorage.getItem('fc_pwa_install_dismissed_at')||0);
      return stamp>0&&(Date.now()-stamp)<7*24*60*60*1000;
    }catch(_){return false;}
  }
  function removeBanner(){if(banner&&banner.parentNode)banner.parentNode.removeChild(banner);banner=null;}
  function buildBanner(){
    if(banner||dismissedRecently()||window.matchMedia('(display-mode: standalone)').matches||navigator.standalone)return;
    var style=document.createElement('style');
    style.textContent='.fc-pwa-install{position:fixed;z-index:10020;left:50%;bottom:14px;transform:translateX(-50%);width:min(94vw,560px);display:flex;align-items:center;gap:10px;padding:12px 14px;border:1px solid #d9e2eb;border-radius:13px;background:#101c2c;color:#fff;box-shadow:0 12px 34px #08182755;font:14px/1.4 system-ui,sans-serif}.fc-pwa-install span{flex:1}.fc-pwa-install button{border:1px solid #dce6ef;border-radius:8px;padding:9px 12px;background:#fff;color:#10243a;font:700 13px system-ui;cursor:pointer}.fc-pwa-install button.dismiss{background:transparent;color:#fff;border-color:#667a8d}@media(max-width:520px){.fc-pwa-install{flex-wrap:wrap}.fc-pwa-install span{flex-basis:100%}.fc-pwa-install button{flex:1}}';
    document.head.appendChild(style);
    banner=document.createElement('div');banner.className='fc-pwa-install';banner.setAttribute('role','region');banner.setAttribute('aria-label','Install Friendly Calculator');
    var text=document.createElement('span');text.textContent='Add Friendly Calculator to your home screen for quick access.';
    var install=document.createElement('button');install.type='button';install.textContent='Install';
    var dismiss=document.createElement('button');dismiss.type='button';dismiss.className='dismiss';dismiss.textContent='Not now';
    install.addEventListener('click',function(){
      if(!deferredPrompt)return;
      var promptEvent=deferredPrompt;deferredPrompt=null;
      Promise.resolve(promptEvent.prompt()).then(function(){return promptEvent.userChoice;}).then(function(choice){
        var accepted=choice&&choice.outcome==='accepted';
        window.dispatchEvent(new CustomEvent(accepted?'fc_pwa_install_accepted':'fc_pwa_install_dismissed'));
        if(!accepted){try{localStorage.setItem('fc_pwa_install_dismissed_at',String(Date.now()));}catch(_){}}
        removeBanner();
      }).catch(function(){removeBanner();});
    });
    dismiss.addEventListener('click',function(){
      try{localStorage.setItem('fc_pwa_install_dismissed_at',String(Date.now()));}catch(_){}
      window.dispatchEvent(new CustomEvent('fc_pwa_install_dismissed'));removeBanner();
    });
    banner.appendChild(text);banner.appendChild(install);banner.appendChild(dismiss);document.body.appendChild(banner);
  }
  window.addEventListener('beforeinstallprompt',function(event){
    if(dismissedRecently())return;
    event.preventDefault();deferredPrompt=event;buildBanner();
    window.dispatchEvent(new CustomEvent('fc_pwa_install_prompt_shown'));
  });
  window.addEventListener('appinstalled',function(){
    try{localStorage.removeItem('fc_pwa_install_dismissed_at');}catch(_){}
    window.dispatchEvent(new CustomEvent('fc_pwa_installed'));removeBanner();
  });
})();