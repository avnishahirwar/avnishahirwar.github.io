/* Load the calculator-only indexability policy only where it is needed. */
(()=> {
  if(!document.head || document.querySelector('script[data-fc-adsense-curate]') || !/^\/(?:[a-z]{2,3}\/)?calculators\//i.test(location.pathname)) return;
  const script=document.createElement('script');
  script.src='/assets/adsense-curate.js?v=20261128-index-policy';
  script.async=false;
  script.setAttribute('data-fc-adsense-curate','1');
  document.head.appendChild(script);
})();
(()=>{'use strict';
/* Render site-wide chrome before optional enhancements run. If a later feature
   throws, public pages still retain the shared header and footer. */
const footerCategoryHrefs=new Set(['/','/calculator/business-calculators.html','/calculator/finance-calculators.html','/calculator/tax.html','/calculator/industry-calculators.html','/calculator/manufacturing-calculators.html','/calculator/everyday-calculators.html','/blog/']);
const isHeaderOnlyCategoryLink=link=>footerCategoryHrefs.has((link.getAttribute('href')||'').split(/[?#]/)[0].replace(/\/$/,'/')||'/');
const isFooterDirectoryLink=link=>{
  const href=(link.getAttribute('href')||'').toLowerCase();
  const label=(link.getAttribute('aria-label')||link.getAttribute('title')||link.textContent||'').trim().toLowerCase();
  return /(?:^|\/)(?:all-pages(?:-directory)?|site-directory|page-directory|directory)(?:\.html|\/|$)/.test(href)||/^(?:all pages(?: directory)?|all pages index|page directory|site directory|directory|verzeichnis|seitenverzeichnis|directorio|índice de páginas|répertoire|annuaire|diretório|دليل|فهرس الصفحات|direktori|daftar halaman|ডিরেক্টরি|পৃষ্ঠা তালিকা|பட்டியல்|பக்கங்கள்|一覧|ページ一覧|каталог|список страниц|सभी पेज|पृष्ठ सूची)$/.test(label);
};
try {
  const isPublicTopPage = new URLSearchParams(location.search).get('embed') !== '1' &&
    !/^\/(?:admin|avnish-ai\/admin)(?:\/|$)/i.test(location.pathname);
  if (isPublicTopPage && document.body) {
    // Replace legacy page-level navigation/footer visually with the one shared site chrome.
    // Keep the original nodes in the document for safe, non-destructive migration; hide them from layout and assistive technology.
    const legacyHeaderCandidates = document.querySelectorAll('body > header:not(.fc-global-header), body > .top, body > .site-header, body > .fc-site-header');
    legacyHeaderCandidates.forEach(node => {
      // Hide legacy navigation only; many page-level headers contain the real H1 and introduction.
      const navNodes = node.querySelectorAll('nav, .site-nav, .main-nav, .navigation, .top-nav');
      navNodes.forEach(nav => { nav.hidden = true; nav.setAttribute('aria-hidden', 'true'); nav.classList.add('fc-legacy-chrome'); });
      const hasPageContent = !!node.querySelector('h1, h2, p, .hero, .page-intro, .calculator-intro');
      const hasNavigationLinks = node.querySelectorAll('a[href]').length >= 3;
      if (!hasPageContent && (navNodes.length || hasNavigationLinks)) {
        node.hidden = true;
        node.setAttribute('aria-hidden', 'true');
        node.classList.add('fc-legacy-chrome');
      }
    });
    const legacyTopLevelFooters = document.querySelectorAll('body > footer:not(.fc-global-footer), body > .fc-footer, body > .site-footer');
    legacyTopLevelFooters.forEach(node => { node.hidden = true; node.setAttribute('aria-hidden', 'true'); node.classList.add('fc-legacy-chrome'); });
    if (!document.querySelector('header.fc-global-header')) {
      const header = document.createElement('header');
      header.className = 'fc-global-header fc-shell-failsafe';
      header.innerHTML = '<div class="fc-global-nav"><a class="fc-global-brand" href="/" aria-label="FRIENDLY CALCULATOR® Free Online Calculators for India and Worldwide."><img class="fc-brand-mark" src="/assets/friendly-calculator-logo.svg" width="34" height="34" alt="Friendly Calculator logo"><span>FRIENDLY <b>CALCULATOR</b></span></a><nav id="fc-primary-navigation" class="fc-global-links" aria-label="Main navigation"><a href="/">Home</a><a href="/calculator/business-calculators.html">Business Tools</a><a href="/calculator/finance-calculators.html">Finance</a><a href="/calculator/tax.html">Tax</a><a href="/calculator/industry-calculators.html">Industry</a><a href="/calculator/manufacturing-calculators.html">Manufacturing</a><a href="/international/">Global Calculators</a><a href="/calculator/everyday-calculators.html">Everyday</a><a href="/calculator/site-directory.html">All Calculators</a><a href="/blog/">Blog</a><a href="/news/">News</a><a href="/calculator/dashboard.html" class="fc-login-link">Login</a><label class="fc-language-control"><span class="fc-language-label">Language</span><select id="fc-language-select" aria-label="Language"><option value="en">English</option><option value="zh">中文（普通话）</option><option value="hi">हिन्दी</option><option value="es">Español</option><option value="ar">العربية</option><option value="fr">Français</option><option value="bn">বাংলা</option><option value="pt">Português</option><option value="id">Bahasa Indonesia</option><option value="ur">اردو</option><option value="ru">Русский</option><option value="de">Deutsch</option><option value="ja">日本語</option><option value="pcm">Naijá</option><option value="arz">مصري</option><option value="mr">मराठी</option><option value="vi">Tiếng Việt</option><option value="te">తెలుగు</option><option value="sw">Kiswahili</option><option value="ha">Harshen Hausa</option><option value="tr">Türkçe</option><option value="pa">ਪੰਜਾਬੀ</option><option value="fil">Filipino</option><option value="ta">தமிழ்</option><option value="yue">粵語</option><option value="wuu">吴语</option><option value="fa">فارسی</option><option value="ko">한국어</option><option value="am">አማርኛ</option><option value="th">ไทย</option><option value="jv">Basa Jawa</option><option value="it">Italiano</option><option value="gu">ગુજરાતી</option><option value="kn">ಕನ್ನಡ</option><option value="yo">Yorùbá</option><option value="bho">भोजपुरी</option><option value="nl">Nederlands</option><option value="pl">Polski</option><option value="ml">മലയാളം</option><option value="or">ଓଡ଼ିଆ</option><option value="ne">नेपाली</option><option value="si">සිංහල</option><option value="uk">Українська</option><option value="uz">Oʻzbekcha</option><option value="ps">پښتو</option><option value="so">Soomaali</option><option value="he">עברית</option><option value="my">မြန်မာ</option><option value="ro">Română</option><option value="sd">سنڌي</option></select></label></nav></div>';
      document.body.prepend(header);
    }
    // Normalize legacy page footers instead of appending a second footer.
    const globalFooter=document.querySelector('footer.fc-global-footer');
    const legacyFooters=Array.from(document.querySelectorAll('footer:not(.fc-global-footer)'));
    let footer=globalFooter||legacyFooters.shift()||null;
    if(!footer){
      footer=document.createElement('footer');
      document.body.appendChild(footer);
    }
    footer.classList.add('fc-global-footer');
    footer.setAttribute('aria-label','Website footer');
    const preservedLinks=[];


    const collectLinks=source=>{
      source.querySelectorAll('a[href]').forEach(link=>{
        const href=link.getAttribute('href');
        if(href&&!isFooterDirectoryLink(link)&&!isHeaderOnlyCategoryLink(link)&&!preservedLinks.some(item=>item.getAttribute('href')===href))preservedLinks.push(link);
      });
    };
    collectLinks(footer);
    legacyFooters.forEach(oldFooter=>{collectLinks(oldFooter);oldFooter.remove();});
    const inner=document.createElement('div');
    inner.className='fc-global-footer-inner';
    const intro=document.createElement('div');
    intro.className='fc-footer-intro';
    intro.innerHTML='<img class="fc-footer-mark" src="/assets/friendly-calculator-logo.svg" width="30" height="30" alt="Friendly Calculator logo"><strong>FRIENDLY CALCULATOR</strong><br><small>Practical tools for everyday calculations.</small>';
    const nav=document.createElement('nav');
    nav.className='fc-global-footer-links';
    nav.setAttribute('aria-label','Footer navigation');
    const requiredLinks=[
      ['All Calculators','/calculator/site-directory.html'],['Business','/business/partnerships.html'],['Developers','/developers/'],['Partners','/partners/'],['News','/news/'],['About','/calculator/about.html'],
      ['Methodology','/calculator/methodology.html'],['Editorial Policy','/calculator/editorial-policy.html'],['Learning Center','/calculator/calculator-learning-center.html'],['Privacy','/calculator/privacy.html'],['Cookie Policy','/calculator/cookies.html'],
      ['Terms','/calculator/terms.html'],['Disclaimer','/calculator/disclaimer.html'],['Affiliate Disclosure','/affiliate-disclosure.html'],['DMCA / Copyright','/dmca.html'],
      ['Legal & Compliance','/calculator/legal-compliance.html'],['Integrations Directory','/integrations/'],['Embed','/embed/'],['Developer Guide','/developers/'],['Sitemap','/sitemap.html'],['Contact','/calculator/contact.html']
    ];
    const allLinks=[...preservedLinks];
    requiredLinks.forEach(([label,href])=>{
      if(!allLinks.some(link=>link.getAttribute('href')===href)){
        const link=document.createElement('a');link.href=href;link.textContent=label;allLinks.push(link);
      }
    });
    allLinks.forEach(link=>nav.appendChild(link));
    const copyright=document.createElement('small');
    copyright.textContent='© 2026 Friendly Calculator';
    inner.append(intro,nav,copyright);
    footer.replaceChildren(inner);
    if(!footer.isConnected)document.body.appendChild(footer);
    // Keep exactly one shared footer even when a page shipped duplicate legacy markup.
    document.querySelectorAll('footer.fc-global-footer').forEach((duplicate,index)=>{
      if(index>0)duplicate.remove();
    });
  }
} catch (error) {
  console.error('Friendly Calculator site chrome fallback failed:', error);
}
/* Keep the site favicon consistent, including legacy and localized pages. */
const ensureFavicon=()=>{
  if(!document.head)return;
  const ensure=(rel,type,href,sizes)=>{
    const selector=`link[rel~="${rel}"][type="${type}"]`;
    let link=document.querySelector(selector);
    if(!link){
      link=document.createElement('link');
      link.rel=rel;
      link.type=type;
      if(sizes)link.sizes=sizes;
      link.href=href;
      document.head.appendChild(link);
    }
  };
  // Keep the same vector brand icon and square PNG sizes available across pages.
  ensure('icon','image/svg+xml','/favicon.svg','any');
  ensure('icon','image/png','/favicon-48.png','48x48');
  ensure('icon','image/png','/favicon-96.png','96x96');
};
ensureFavicon();
/* Installable app metadata and a conservative offline cache for public pages only. */
const ensurePwa=()=>{
  if(!document.head)return;
  // iOS Safari needs viewport-fit=cover before safe-area CSS can be applied.
  const viewport=document.querySelector('meta[name="viewport"]');
  if(viewport&&!/viewport-fit=cover/i.test(viewport.content||'')){
    viewport.content=(viewport.content||'width=device-width,initial-scale=1')+',viewport-fit=cover';
  }
  const addAppleMeta=(name,content)=>{
    if(!document.querySelector('meta[name="'+name+'"]')){
      const meta=document.createElement('meta');meta.name=name;meta.content=content;document.head.appendChild(meta);
    }
  };
  addAppleMeta('apple-mobile-web-app-capable','yes');
  addAppleMeta('apple-mobile-web-app-title','Friendly Calculator');
  addAppleMeta('apple-mobile-web-app-status-bar-style','default');
  if(!document.querySelector('link[rel="manifest"]')){
    const manifestLink=document.createElement('link');
    manifestLink.rel='manifest';
    manifestLink.href='/manifest.webmanifest';
    document.head.appendChild(manifestLink);
  }
  if(typeof navigator==='undefined'||!('serviceWorker' in navigator)||location.protocol!=='https:')return;
  const registerWorker=()=>{navigator.serviceWorker.register('/sw.js',{scope:'/'}).catch(()=>{});};
  if(document.readyState==='complete')registerWorker();
  else window.addEventListener('load',registerWorker,{once:true});
};
ensurePwa();

/* Offer a clear install path and explain the offline boundary. */
const getFloatingToolsDock=()=>{
  if(!document.body)return null;
  let dock=document.getElementById('fc-floating-tools');
  if(!dock){
    dock=document.createElement('div');
    dock.id='fc-floating-tools';
    dock.setAttribute('aria-label','Friendly Calculator quick settings');
    document.body.appendChild(dock);
  }
  return dock;
};
const ensurePwaInstallUi=()=>{
  if(!document.body||window.self!==window.top)return;
  if(/(?:^|\/)(?:admin|login|dashboard)(?:\/|\.|$)/i.test(location.pathname))return;
  if(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)return;
  if(navigator.standalone===true)return;
  // Replace any page-specific install control with one shared footer action.
  document.getElementById('fc-pwa-install')?.remove();
  document.getElementById('fc-pwa-help')?.remove();
  document.querySelectorAll('.fc-pwa-network').forEach(node=>node.remove());

  const style=document.createElement('style');
  style.textContent='.fc-pwa-install{position:static!important;display:inline-flex;align-items:center;justify-content:center;margin:10px 0 0;padding:10px 15px;border:1px solid #d8bd82;border-radius:999px;background:#101c2c;color:#fff;font:700 14px/1.2 system-ui,sans-serif;box-shadow:0 4px 18px #07132135;cursor:pointer}.fc-pwa-help{position:fixed;left:14px;bottom:66px;z-index:1500;width:min(340px,calc(100vw - 28px));padding:16px;border:1px solid #d9e0e6;border-radius:12px;background:#fff;color:#172638;box-shadow:0 8px 28px #07132130;font:14px/1.55 system-ui,sans-serif}.fc-pwa-help p{margin:0 0 10px}.fc-pwa-help button{border:0;border-radius:7px;background:#101c2c;color:#fff;padding:7px 12px;font:inherit;font-weight:700;cursor:pointer}.fc-pwa-network{position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:1600;max-width:calc(100vw - 24px);padding:9px 14px;border-radius:9px;background:#25364b;color:#fff;font:600 13px/1.4 system-ui,sans-serif;box-shadow:0 4px 16px #07132135}';
  const button=document.createElement('button');
  button.id='fc-pwa-install';
  button.type='button';
  button.className='fc-pwa-install';
  button.textContent='Install Friendly Calculator';
  button.setAttribute('aria-expanded','false');
  button.setAttribute('aria-controls','fc-pwa-help');

  const panel=document.createElement('section');
  panel.id='fc-pwa-help';
  panel.className='fc-pwa-help';
  panel.hidden=true;
  panel.setAttribute('aria-label','Install and offline help');
  const message=document.createElement('p');
  message.textContent='Install Friendly Calculator for an app-like shortcut. Previously visited public pages may be available offline; pages you have not opened before may still need an internet connection.';
  const close=document.createElement('button');
  close.type='button';
  close.textContent='Close';
  close.addEventListener('click',()=>{panel.hidden=true;button.setAttribute('aria-expanded','false');});
  panel.append(message,close);

  const network=document.createElement('div');
  network.className='fc-pwa-network';
  network.setAttribute('role','status');
  network.setAttribute('aria-live','polite');
  network.hidden=true;

  let deferredPrompt=null;
  window.addEventListener('beforeinstallprompt',event=>{
    event.preventDefault();
    deferredPrompt=event;
    button.textContent='Install Friendly Calculator';
  });
  window.addEventListener('appinstalled',()=>{
    deferredPrompt=null;
    button.hidden=true;
    panel.hidden=true;
  });
  button.addEventListener('click',async()=>{
    if(deferredPrompt){
      const promptEvent=deferredPrompt;
      deferredPrompt=null;
      try{
        await promptEvent.prompt();
        const choice=await promptEvent.userChoice;
        if(choice&&choice.outcome==='accepted'){button.hidden=true;panel.hidden=true;return;}
        message.textContent='Installation was not completed. You can try again from this button or use your browser menu if it offers an install option.';
      }catch(_){
        message.textContent='Your browser could not open the install prompt. Use the browser menu and choose Install app or Add to Home Screen if that option is available.';
      }
    }else{
      const ua=navigator.userAgent||'';
      if(/iPad|iPhone|iPod/i.test(ua)){
        message.textContent='On iPhone or iPad, open this page in Safari, tap Share, then choose Add to Home Screen if available.';
      }else if(/Android/i.test(ua)){
        message.textContent='On Android, open the browser menu and choose Install app or Add to Home Screen if your browser offers it.';
      }else{
        message.textContent='In a supported desktop browser, use the install icon in the address bar or the browser menu option to install this site as an app, if available.';
      }
    }
    panel.hidden=!panel.hidden;
    button.setAttribute('aria-expanded',String(!panel.hidden));
  });

  window.addEventListener('offline',()=>{
    network.textContent='You are offline. Previously visited public pages may still be available on this device.';
    network.hidden=false;
  });
  window.addEventListener('online',()=>{
    network.textContent='Connection restored.';
    network.hidden=false;
    window.setTimeout(()=>{network.hidden=true;},3500);
  });

  document.head.appendChild(style);
  // The install control is mounted temporarily on body, then moved into Settings Quick Actions.
  document.body.append(button,panel,network);
};

// Keep production analytics data clean: never send preview or other-host traffic to the production GA4/GTM containers.
const isProductionAnalyticsHost=['friendlycalculator.in','www.friendlycalculator.in'].includes(location.hostname.toLowerCase());
// Do not load analytics tags on preview hosts or privacy/cookie policy URLs (?:privacy|cookies) used for consent review.
if(isProductionAnalyticsHost&&!/(^|\/)(?:privacy|privacy-policy|cookies)\.html$/.test(location.pathname)){
// Google Tag Manager container: loaded once on every page using this shared shell.
// Keep the existing direct GA4 configuration below; do not add a second GA4 tag
// inside GTM unless the direct GA4 installation is deliberately migrated.
window.dataLayer=window.dataLayer||[];
window.gtag=window.gtag||function(){window.dataLayer.push(arguments);};
if(!window.__fcGtmContainerLoaded){
  window.__fcGtmContainerLoaded=true;
  // Bootstrap GTM's All Pages trigger before requesting the container.
  window.dataLayer.push({'gtm.start':new Date().getTime(),event:'gtm.js'});
  const injectGtm=()=>{
    if(window.__fcGtmScriptStarted)return;
    window.__fcGtmScriptStarted=true;
    const gtmScript=document.createElement('script');
    gtmScript.async=true;
    gtmScript.fetchPriority='low';
    gtmScript.src='https://www.googletagmanager.com/gtm.js?id=GTM-MGJQH4DB';
    document.head.appendChild(gtmScript);
  };
  // Static head snippets are used on the homepage and Age Calculator.
  // Load dynamically on other pages only, and never inject a duplicate container.
  if(!document.querySelector('script[src*="gtm.js?id=GTM-MGJQH4DB"]')){
    // Defer the non-essential tag request until the page is usable. Calculator
    // controls and article content should win the first network/CPU window.
    const schedule=()=>{
      if('requestIdleCallback' in window) window.requestIdleCallback(injectGtm,{timeout:2500});
      else window.setTimeout(injectGtm,1200);
    };
    if(document.readyState==='complete') schedule();
    else window.addEventListener('load',schedule,{once:true});
  }
}
// Privacy-first analytics: GA4 is the only configured analytics provider.
// Ensure localized pages also report to the same Friendly Calculator GA4 stream.
// GA4 is configured by the GTM container's G-XWJTG37S0D destination; do not load legacy direct GA tags.


}
const p=location.pathname;
// The locale prefix is authoritative for document language and writing direction.
// This also repairs older localized templates that omitted or misstated lang/dir metadata.
const routeLocaleMatch=/^\/(zh|hi|es|ar|fr|bn|pt|id|ur|ru|de|ja|pcm|arz|mr|vi|te|sw|ha|tr|pa|fil|ta|yue|wuu|fa|ko|am|th|jv|it|gu|kn|yo|bho|nl|pl|ml|or|ne|si|uz|ps|so|he|my|ro|sd)\//.exec(p);
const declaredDocumentLang=(document.documentElement.getAttribute('lang')||'').trim();
const declaredLocale=declaredDocumentLang.toLowerCase().split('-')[0];
const routeLocale=routeLocaleMatch?routeLocaleMatch[1]:'en';
const effectiveLocale=declaredLocale||routeLocale;
document.documentElement.lang=declaredDocumentLang||routeLocale;
document.documentElement.dir=/^(ar|ur|fa|ps|he|sd|arz)$/.test(effectiveLocale)?'rtl':'ltr';
const isCalculatorRoute=/^\/(?:(?:zh|hi|es|ar|fr|bn|pt|id|ur|ru|de|ja|pcm|arz|mr|vi|te|sw|ha|tr|pa|fil|ta|yue|wuu|fa|ko|am|th|jv|it|gu|kn|yo|bho|nl|pl|ml|or|ne|si|uz|ps|so|he|my|ro|sd)\/)?calculators\//.test(p);
const hi=p.startsWith('/hi/');
// Keep category navigation inside the selected locale. A localized category card
// links to its own anchor; on other localized pages it returns to that locale's hub.
const locale=(document.documentElement.lang||'en').toLowerCase().split('-')[0];
const localeCodes=["zh", "hi", "es", "ar", "fr", "bn", "pt", "id", "ur", "ru", "de", "ja", "pcm", "arz", "mr", "vi", "te", "sw", "ha", "tr", "pa", "fil", "ta", "yue", "wuu", "fa", "ko", "am", "th", "jv", "it", "gu", "kn", "yo", "bho", "nl", "pl", "ml", "or", "ne", "si", "uk", "uz", "ps", "so", "he", "my", "ro", "sd"];
if(localeCodes.includes(locale)){
  const categoryMap={
    '/calculator/finance-calculators.html':'finance',
    '/calculator/tax-calculators.html':'tax',
    '/calculator/business-calculators.html':'business',
    '/calculator/everyday-calculators.html':'everyday'
  };
  for(const [href,id] of Object.entries(categoryMap)){
    document.querySelectorAll('a[href="'+href+'"]').forEach(link=>{
      const card=link.closest('section,article,.card,.fc-locale-card');
      if(card&&p.startsWith('/'+locale+'/index.html'))card.id=id;
      link.href='/'+locale+'/index.html#'+id;
    });
  }
}

// Locale-sticky chrome: keep shell-injected header/footer links inside the
// active language so visitors never fall back to English while browsing.
const codeSetLocal=new Set(localeCodes);
const fcLocaleFirstSegment=href=>{const m=/^\/([^/?#]+)/.exec(href||'');return m?m[1]:'';};
const fcLocaleDenied=href=>['calculator/admin.html','calculator/dashboard.html'].includes((href||'').replace(/^\//,''))||/^\/(assets|embed|api|config|data|schema|admin|cdn-cgi|\.well-known)\//.test(href||'');
const fcLocalePrefixHref=href=>{
  if(href==='/'||href==='/index.html')return '/'+effectiveLocale+'/index.html';
  if(!/^\/[^/]/.test(href))return href;
  if(codeSetLocal.has(fcLocaleFirstSegment(href)))return href;
  if(fcLocaleDenied(href))return href;
  return '/'+effectiveLocale+href;
};
if(effectiveLocale!=='en'){
  document.querySelectorAll('.fc-global-header a[href], .fc-global-footer a[href]').forEach(link=>{
    link.setAttribute('href',fcLocalePrefixHref(link.getAttribute('href')||''));
  });
  // Delegated safety net: any dynamically injected internal link (search
  // results, related tools, launchers) is tried in the active language first;
  // if no translation exists the original English href is used unchanged.
  document.addEventListener('click',event=>{
    if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    const link=event.target&&event.target.closest?event.target.closest('a[href]'):null;
    if(!link||!link.isConnected)return;
    const raw=link.getAttribute('href')||'';
    if(!raw.startsWith('/')||raw.startsWith('//'))return;
    if(fcLocaleDenied(raw))return;
    if(codeSetLocal.has(fcLocaleFirstSegment(raw)))return;
    const qm=raw.match(/^([^?#]*)([?#].*)?$/);
    const base=qm[1];
    let target;
    if(base==='/')target='/'+effectiveLocale+'/index.html';
    else if(/\/$/.test(base))target='/'+effectiveLocale+base+'index.html';
    else if(/\.html?$/.test(base))target='/'+effectiveLocale+base;
    else return;
    if(target===raw)return;
    event.preventDefault();
    fetch(target,{method:'GET',cache:'no-store',credentials:'same-origin'}).then(response=>{
      if(response.ok){response.body&&response.body.cancel();location.href=target+(qm[2]||'');return;}
      response.body&&response.body.cancel();location.href=raw;
    }).catch(()=>{location.href=raw;});
  },true);
}

const r='/calculator/';
// The admin route is owner-only. Never expose it through the public shared shell.
const isAdminRouteLink=link=>{
  const href=(link.getAttribute('href')||'').trim().toLowerCase();
  return /(?:^|\/)calculator\/admin\.html(?:[?#].*)?$/.test(href) || /(?:^|\/)admin(?:\/|$)/.test(href);
};
if(p==='/calculator/contact.html'){const robots=[...document.head.querySelectorAll('meta[name="robots" i]')];if(robots.length){robots[0].content='index,follow,max-image-preview:large';robots.slice(1).forEach(m=>m.remove())}document.head.querySelectorAll('meta[name="googlebot" i]').forEach(m=>m.remove())}
// Keep vector, 48px/96px PNG and Apple touch icons together on every page.
document.querySelectorAll('link[rel~="icon"],link[rel="shortcut icon"]').forEach(node=>node.remove());
const addIcon=(rel,type,sizes,href)=>{const link=document.createElement('link');link.rel=rel;link.type=type;if(sizes)link.sizes=sizes;link.href=href;document.head.appendChild(link);};
addIcon('icon','image/svg+xml','any','/favicon.svg');
addIcon('icon','image/png','48x48','/favicon-48.png');
addIcon('icon','image/png','96x96','/favicon-96.png');
addIcon('shortcut icon','image/png','48x48','/favicon-48.png');
document.querySelectorAll('link[rel="apple-touch-icon"]').forEach(node=>node.remove());
addIcon('apple-touch-icon','image/png','180x180','/apple-touch-icon.png');
const themeMeta=document.querySelector('meta[name="theme-color" i]')||document.head.appendChild(document.createElement('meta'));
themeMeta.name='theme-color';themeMeta.content='#101c2c';
const setMeta=(selector,attr,value)=>{let node=document.head.querySelector(selector);if(!node){node=document.createElement('meta');const key=selector.match(/\[(property|name)=["']([^"']+)["']\]/);if(key)node.setAttribute(key[1],key[2]);document.head.appendChild(node);}node.setAttribute(attr,value);};
setMeta('meta[property="og:image"]','content','https://friendlycalculator.in/og-friendly-calculator.png');
setMeta('meta[property="og:image:type"]','content','image/png');
setMeta('meta[property="og:image:width"]','content','1200');
setMeta('meta[property="og:image:height"]','content','630');
setMeta('meta[name="twitter:card"]','content','summary_large_image');
setMeta('meta[name="twitter:image"]','content','https://friendlycalculator.in/og-friendly-calculator.png');

// Improve formula readability without rewriting calculator code or URL/query text.
// Only text nodes inside formula-labelled containers are transformed, so expressions
// used by scripts and input values remain unchanged.
const renderFormulaSuperscripts=()=>{
  document.querySelectorAll('.formula,[class*="formula"]').forEach(container=>{
    if(container.dataset.fcFormulaRendered==='1')return;
    const walker=document.createTreeWalker(container,NodeFilter.SHOW_TEXT);
    const nodes=[];
    while(walker.nextNode()){
      const node=walker.currentNode;
      if(node.parentElement?.closest('script,style,textarea,input,select,sup'))continue;
      if(/\^\s*\{?[A-Za-z0-9]+\}?/.test(node.nodeValue||''))nodes.push(node);
    }
    nodes.forEach(node=>{
      const fragment=document.createDocumentFragment();
      const parts=(node.nodeValue||'').split(/(\^\s*\{?[A-Za-z0-9]+\}?)/g);
      parts.forEach(part=>{
        const match=part.match(/^\^\s*\{?([A-Za-z0-9]+)\}?$/);
        if(!match){fragment.appendChild(document.createTextNode(part));return;}
        const sup=document.createElement('sup');
        sup.textContent=match[1];
        sup.setAttribute('aria-label','to the power of '+match[1]);
        fragment.appendChild(sup);
      });
      node.replaceWith(fragment);
    });
    container.dataset.fcFormulaRendered='1';
  });
};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',renderFormulaSuperscripts,{once:true});
else renderFormulaSuperscripts();


// Ad placements stay absent until approved ad units are configured and serving.
if(p.includes('/calculators/compound-interest-calculator.html')&&p.split('/').length>3){document.getElementById('v3')?.closest('label')?.remove();}
// Native calculator pages already ship their own accessible calculator UI; do not inject a second shared calculator.
if(p.startsWith('/calculators/')&&!document.querySelector('[data-fc-native-calculator]')){
  if(![...document.scripts].some(s=>['/assets/page-calculators.js','/assets/income-tax-calculator.js'].some(bundle=>(s.src||'').includes(bundle)))){
    const calcScript=document.createElement('script');calcScript.src='/assets/page-calculators.js';calcScript.defer=true;document.head.appendChild(calcScript);
  }
}
// Add consistent visual reporting to every calculator output without changing
// the underlying formula runtime. The observer enhances native, generated and
// custom calculators as soon as a result is rendered.
if(isCalculatorRoute&&!document.querySelector('script[data-fc-visual-report]')){
  const reportScript=document.createElement('script');
  reportScript.src='/assets/calculator-visual-report.js?v=20261205-visual-report-v1';
  reportScript.defer=true;
  reportScript.setAttribute('data-fc-visual-report','1');
  document.head.appendChild(reportScript);
}
const main=document.querySelector('main,[role="main"]');
const embedMode=new URLSearchParams(location.search).get('embed')==='1';
if(embedMode){
  document.body.classList.add('fc-embed-mode');
  const embedStyle=document.createElement('style');
  embedStyle.textContent=[
    'html,body{margin:0!important;min-height:0!important;background:#fff!important}',
    'body.fc-embed-mode .fc-global-header,body.fc-embed-mode .fc-header,body.fc-embed-mode .fc-footer,body.fc-embed-mode footer,body.fc-embed-mode .fc-global-footer,body.fc-embed-mode .fc-skip-link,body.fc-embed-mode .fc-language-notice,body.fc-embed-mode .fc-share-panel,body.fc-embed-mode .fc-export-panel,body.fc-embed-mode .fc-related-tools,body.fc-embed-mode .fc-pwa-install,body.fc-embed-mode .fc-pwa-help,body.fc-embed-mode .fc-pwa-network,body.fc-embed-mode #fc-ai-lazy-launch,body.fc-embed-mode .fc-ai-launcher{display:none!important}',
    'body.fc-embed-mode main{display:block!important;width:100%!important;max-width:none!important;min-height:0!important;margin:0!important;padding:8px!important}',
    'body.fc-embed-mode:not(.fc-embed-unmatched) main>*:not(.fc-embed-calculator){display:none!important}',
    'body.fc-embed-mode main>.fc-embed-calculator{display:block!important;width:100%!important;max-width:none!important;margin:0!important}',
    'body.fc-embed-mode .fc-embed-attribution{display:block!important;margin:8px 2px 2px!important;text-align:right!important;font:12px/1.4 system-ui,sans-serif!important;color:#647487!important}',
    'body.fc-embed-mode .fc-embed-attribution a{color:#20344c!important;font-weight:700!important;text-decoration:none!important}'
  ].join('');
  document.head.append(embedStyle);

  // Keep only the calculator's own input/result container. Page chrome, SEO copy,
  // related tools and editorial sections stay outside the third-party widget.
  if(main){
    const form=main.querySelector('form');
    const native=main.querySelector('[data-fc-native-calculator]');
    const standalone=main.querySelector('section.tool,section.calculator,.calculator,section#sip-tool');
    const candidate=native||standalone||(form&&form.closest('[data-fc-native-calculator],section.panel,section,article,.calculator,form'));
    const root=candidate&&[...main.children].find(child=>child===candidate||child.contains(candidate));
    if(root){
      root.classList.add('fc-embed-calculator');
      const referrerPath=(()=>{try{return new URL(document.referrer).pathname;}catch(_){return '';}})();
      if(referrerPath!=='/embed/'&&!root.querySelector('.fc-embed-attribution')){
        const credit=document.createElement('div');
        credit.className='fc-embed-attribution';
        const label=document.createTextNode('Powered by Friendly Calculator · ');
        const link=document.createElement('a');
        link.href='https://friendlycalculator.in'+p;
        link.target='_blank';
        link.rel='noopener noreferrer';
        link.textContent='View calculator page';
        credit.append(label,link);
        root.append(credit);
      }
    }else{
      // Fail open rather than hiding a calculator whose markup is not recognised.
      document.body.classList.add('fc-embed-unmatched');
    }
  }
}

if(main&&!main.id)main.id='fc-main-content';
const shellLocaleForSkip=p.startsWith('/hi/')?'hi':(/^\/(de|es|fr|pt|ar|id|bn|ta|ja|ru|mr|vi|te|gu|kn)\//.exec(p)||[])[1]||'en';
const shellSkipLabels={gu:'મુખ્ય સામગ્રી પર જાઓ',kn:'ಮುಖ್ಯ ವಿಷಯಕ್ಕೆ ತೆರಳಿ',de:'Zum Hauptinhalt springen',hi:'मुख्य सामग्री पर जाएँ',es:'Saltar al contenido principal',fr:'Aller au contenu principal',pt:'Ir para o conteúdo principal',ar:'انتقل إلى المحتوى الرئيسي',id:'Lewati ke konten utama',bn:'মূল বিষয়বস্তুতে যান',ta:'முதன்மை உள்ளடக்கத்திற்குச் செல்லவும்',ja:'メインコンテンツへ',ru:'Перейти к основному содержимому',mr:'मुख्य मजकुराकडे जा',vi:'Bỏ qua đến nội dung chính',te:'ప్రధాన విషయానికి వెళ్లండి'};
if(main&&!document.querySelector('.fc-skip-link')){
  const skip=document.createElement('a');skip.className='fc-skip-link';skip.href='#fc-main-content';skip.textContent=shellSkipLabels[shellLocaleForSkip]||'Skip to main content';document.body.prepend(skip);
}
const h=document.createElement('header');h.className='fc-global-header';
const localeNames={en:'English',zh:'中文（普通话）',hi:'हिन्दी',es:'Español',ar:'العربية',fr:'Français',bn:'বাংলা',pt:'Português',id:'Bahasa Indonesia',ur:'اردو',ru:'Русский',de:'Deutsch',ja:'日本語',pcm:'Naijá',arz:'مصري',mr:'मराठी',vi:'Tiếng Việt',te:'తెలుగు',sw:'Kiswahili',ha:'Harshen Hausa',tr:'Türkçe',pa:'ਪੰਜਾਬੀ',fil:'Filipino',ta:'தமிழ்',yue:'粵語',wuu:'吴语',fa:'فارسی',ko:'한국어',am:'አማርኛ',th:'ไทย',jv:'Basa Jawa',it:'Italiano',gu:'ગુજરાતી',kn:'ಕನ್ನಡ',yo:'Yorùbá',bho:'भोजपुरी',nl:'Nederlands',pl:'Polski',ml:'മലയാളം',or:'ଓଡ଼ିଆ',ne:'नेपाली',si:'සිංහල',uk:'Українська',uz:'Oʻzbekcha',ps:'پښتو',so:'Soomaali',he:'עברית',my:'မြန်မာ',ro:'Română',sd:'سنڌي'};
const requestedUiLocale=new URLSearchParams(location.search).get('lang');
const supportedUiLocales={en:1,zh:1,hi:1,es:1,ar:1,fr:1,bn:1,pt:1,id:1,ur:1,ru:1,de:1,ja:1,pcm:1,arz:1,mr:1,vi:1,te:1,sw:1,ha:1,tr:1,pa:1,fil:1,ta:1,yue:1,wuu:1,fa:1,ko:1,am:1,th:1,jv:1,it:1,gu:1,kn:1,yo:1,bho:1,nl:1,pl:1,ml:1,or:1,ne:1,si:1,uk:1,uz:1,ps:1,so:1,he:1,my:1,ro:1,sd:1};
const savedUiLocale=(()=>{try{return localStorage.getItem('fc-language-preference')||'';}catch(_){return '';}})();
const browserUiLocale=(()=>{try{return (navigator.languages||[navigator.language||'']).map(value=>String(value).split('-')[0].toLowerCase()).find(value=>Object.hasOwn(supportedUiLocales,value))||'en';}catch(_){return 'en';}})();
const preferredUiLocale=Object.hasOwn(supportedUiLocales,savedUiLocale)?savedUiLocale:browserUiLocale;
const pathLocale=(/^\/(zh|hi|es|ar|fr|bn|pt|id|ur|ru|de|ja|pcm|arz|mr|vi|te|sw|ha|tr|pa|fil|ta|yue|wuu|fa|ko|am|th|jv|it|gu|kn|yo|bho|nl|pl|ml|or|ne|si|uz|ps|so|he|my|ro|sd)\//.exec(p)||[])[1];
const currentDocumentLocale=(document.documentElement.lang||'').toLowerCase().split('-')[0];
const currentLocale=p==='/'?(requestedUiLocale&&Object.hasOwn(supportedUiLocales,requestedUiLocale)?requestedUiLocale:preferredUiLocale):(Object.hasOwn(supportedUiLocales,currentDocumentLocale)?currentDocumentLocale:(pathLocale||(requestedUiLocale&&Object.hasOwn(supportedUiLocales,requestedUiLocale)?requestedUiLocale:'en')));
const localeHome={en:'/',zh:'/zh/index.html',hi:'/hi/index.html',es:'/es/index.html',ar:'/ar/index.html',fr:'/fr/index.html',bn:'/bn/index.html',pt:'/pt/index.html',id:'/id/index.html',ur:'/ur/index.html',ru:'/ru/index.html',de:'/de/index.html',ja:'/ja/index.html',pcm:'/pcm/index.html',arz:'/arz/index.html',mr:'/mr/index.html',vi:'/vi/index.html',te:'/te/index.html',sw:'/sw/index.html',ha:'/ha/index.html',tr:'/tr/index.html',pa:'/pa/index.html',fil:'/fil/index.html',ta:'/ta/index.html',yue:'/yue/index.html',wuu:'/wuu/index.html',fa:'/fa/index.html',ko:'/ko/index.html',am:'/am/index.html',th:'/th/index.html',jv:'/jv/index.html',it:'/it/index.html',gu:'/gu/index.html',kn:'/kn/index.html',yo:'/yo/index.html',bho:'/bho/index.html',nl:'/nl/index.html',pl:'/pl/index.html',ml:'/ml/index.html',or:'/or/index.html',ne:'/ne/index.html',si:'/si/index.html',uk:'/uk/index.html',uz:'/uz/index.html',ps:'/ps/index.html',so:'/so/index.html',he:'/he/index.html',my:'/my/index.html',ro:'/ro/index.html',sd:'/sd/index.html'};
// A saved visitor choice wins; otherwise use the browser's supported language.
// Only the root entry point auto-selects a language; explicit page routes remain authoritative.
if(p==='/'&&currentLocale!=='en')location.replace(localeHome[currentLocale]+location.search+location.hash);
// Sticky language on inner English pages: a manually saved choice redirects to
// the same page's published translation when it exists (fetch-verified; the
// explicit "English" option and locale routes are never overridden).
try{
  if(p!=='/'&&currentLocale==='en'&&savedUiLocale&&savedUiLocale!=='en'&&localeHome[savedUiLocale]&&!sessionStorage.getItem('fc-language-redirected')){
    const stickyBase=p==='/index.html'?'/':p;
    const stickyTarget='/'+savedUiLocale+stickyBase+(stickyBase.endsWith('/')?'index.html':'');
    fetch(stickyTarget,{method:'GET',cache:'no-store',credentials:'same-origin'}).then(response=>{
      if(response.ok){response.body&&response.body.cancel();sessionStorage.setItem('fc-language-redirected','1');location.replace(stickyTarget+location.search+location.hash);return;}
      response.body&&response.body.cancel();
    }).catch(()=>{});
  }
}catch(_){}

const chrome={
de:{home:'Startseite',login:'Anmelden',all:'Verzeichnis (Englisch)',search:'Rechner suchen',finance:'Finanzen',tax:'Steuern (Englisch)',business:'Business-Tools (Englisch)',global:'Globale Rechner (Englisch)',everyday:'Alltag (Englisch)',blog:'Blog (Englisch)',embed:'Einbetten',forBusiness:'Für Unternehmen',api:'API',plans:'Tarife',about:'Über uns',contact:'Kontakt',admin:'Admin',language:'Sprache',choose:'Website-Sprache auswählen',change:'Sprache ändern',footer:['Startseite','Finanzen','Steuern','Business','Alltag','Für Unternehmen','API','Tarife','Premium-Warteliste','Über uns','Methodik','Datenschutz','Nutzungsbedingungen','Haftungsausschluss','Kontakt']},
en:{home:'Home',login:'Login',all:'All Calculators',search:'Search Calculator',finance:'Finance',tax:'Tax',business:'Business Tools',global:'Global Calculators',everyday:'Everyday',blog:'Blogs',embed:'Embed',forBusiness:'For Business',api:'API',plans:'Plans',about:'About',contact:'Contact',admin:'Admin',language:'Language',choose:'Choose website language',change:'Change language',footer:['Home','Finance','Tax','Business Tools','Everyday','For Business','API','Plans','Premium Waitlist','About','Methodology','Privacy','Terms','Disclaimer','Contact']},
hi:{home:'होम',login:'लॉग इन',all:'सभी कैलकुलेटर',search:'कैलकुलेटर खोजें',finance:'वित्त',tax:'टैक्स',business:'बिज़नेस टूल्स',global:'वैश्विक कैलकुलेटर',everyday:'रोज़मर्रा',blog:'ब्लॉग',embed:'एम्बेड',forBusiness:'बिज़नेस सेवाएँ',api:'API',plans:'प्लान',about:'हमारे बारे में',contact:'संपर्क',admin:'एडमिन',language:'भाषा',choose:'वेबसाइट की भाषा चुनें',change:'भाषा बदलें',footer:['होम','वित्त','टैक्स','बिज़नेस टूल्स','रोज़मर्रा','बिज़नेस सेवाएँ','API','प्लान','प्रीमियम वेटलिस्ट','हमारे बारे में','कार्यप्रणाली','गोपनीयता','नियम','अस्वीकरण','संपर्क']},
es:{home:'Inicio',login:'Iniciar sesión',all:'Calculadoras',search:'Buscar calculadoras',finance:'Finanzas',tax:'Impuestos',business:'Herramientas de negocio',global:'Calculadoras globales',everyday:'Diario',blog:'Blog',embed:'Insertar',forBusiness:'Para empresas',api:'API',plans:'Planes',about:'Acerca de',contact:'Contacto',admin:'Admin',language:'Idioma',choose:'Elegir idioma del sitio',change:'Cambiar idioma',footer:['Inicio','Finanzas','Impuestos','Negocios','Diario','Para empresas','API','Planes','Lista premium','Acerca de','Metodología','Privacidad','Términos','Aviso legal','Contacto']},
fr:{home:'Accueil',login:'Connexion',all:'Calculatrices',search:'Rechercher un calculateur',finance:'Finance',tax:'Impôts',business:'Outils professionnels',global:'Calculatrices internationales',everyday:'Quotidien',blog:'Blog',embed:'Intégrer',forBusiness:'Pour les entreprises',api:'API',plans:'Offres',about:'À propos',contact:'Contact',admin:'Admin',language:'Langue',choose:'Choisir la langue du site',change:'Changer de langue',footer:['Accueil','Finance','Impôts','Entreprise','Quotidien','Entreprises','API','Offres','Liste premium','À propos','Méthodologie','Confidentialité','Conditions','Avertissement','Contact']},
pt:{home:'Início',login:'Entrar',all:'Calculadoras',search:'Pesquisar calculadoras',finance:'Finanças',tax:'Impostos',business:'Ferramentas empresariais',global:'Calculadoras globais',everyday:'Dia a dia',blog:'Blog',embed:'Incorporar',forBusiness:'Para empresas',api:'API',plans:'Planos',about:'Sobre',contact:'Contato',admin:'Admin',language:'Idioma',choose:'Escolher idioma do site',change:'Mudar idioma',footer:['Início','Finanças','Impostos','Negócios','Dia a dia','Para empresas','API','Planos','Lista premium','Sobre','Metodologia','Privacidade','Termos','Aviso legal','Contato']},
ar:{home:'الرئيسية',login:'تسجيل الدخول',all:'جميع الحاسبات',search:'البحث عن حاسبة',finance:'التمويل',tax:'الضرائب',business:'أدوات الأعمال',global:'حاسبات عالمية',everyday:'اليومي',blog:'المدونة',embed:'تضمين',forBusiness:'للأعمال',api:'API',plans:'الخطط',about:'من نحن',contact:'اتصل بنا',admin:'المسؤول',language:'اللغة',choose:'اختر لغة الموقع',change:'تغيير اللغة',footer:['الرئيسية','التمويل','الضرائب','الأعمال','اليومي','للأعمال','API','الخطط','قائمة بريميوم','من نحن','المنهجية','الخصوصية','الشروط','إخلاء المسؤولية','اتصل بنا']},
id:{home:'Beranda',login:'Masuk',all:'Semua kalkulator',search:'Cari kalkulator',finance:'Keuangan',tax:'Pajak',business:'Alat bisnis',global:'Kalkulator global',everyday:'Sehari-hari',blog:'Blog',embed:'Sematkan',forBusiness:'Untuk bisnis',api:'API',plans:'Paket',about:'Tentang',contact:'Kontak',admin:'Admin',language:'Bahasa',choose:'Pilih bahasa situs',change:'Ubah bahasa',footer:['Beranda','Keuangan','Pajak','Bisnis','Sehari-hari','Untuk bisnis','API','Paket','Daftar premium','Tentang','Metodologi','Privasi','Ketentuan','Penafian','Kontak']},
bn:{home:'হোম',login:'লগ ইন',all:'সব ক্যালকুলেটর',search:'ক্যালকুলেটর খুঁজুন',finance:'অর্থ',tax:'কর',business:'ব্যবসার টুল',global:'বিশ্বব্যাপী ক্যালকুলেটর',everyday:'দৈনন্দিন',blog:'ব্লগ',embed:'এম্বেড',forBusiness:'ব্যবসার জন্য',api:'API',plans:'প্ল্যান',about:'পরিচিতি',contact:'যোগাযোগ',admin:'অ্যাডমিন',language:'ভাষা',choose:'ওয়েবসাইটের ভাষা বাছুন',change:'ভাষা পরিবর্তন',footer:['হোম','অর্থ','কর','ব্যবসা','দৈনন্দিন','ব্যবসার জন্য','API','প্ল্যান','প্রিমিয়াম তালিকা','পরিচিতি','পদ্ধতি','গোপনীয়তা','শর্তাবলি','দায় অস্বীকার','যোগাযোগ']},
ta:{home:'முகப்பு',login:'உள்நுழை',all:'அனைத்து கணிப்பான்கள்',search:'கணிப்பானைத் தேடு',finance:'நிதி',tax:'வரி',business:'வணிகக் கருவிகள்',global:'உலகளாவிய கணிப்பான்கள்',everyday:'அன்றாடம்',blog:'வலைப்பதிவு',embed:'உட்பொதி',forBusiness:'வணிகங்களுக்கு',api:'API',plans:'திட்டங்கள்',about:'எங்களைப் பற்றி',contact:'தொடர்பு',admin:'நிர்வாகம்',language:'மொழி',choose:'இணையதள மொழியைத் தேர்ந்தெடுக்கவும்',change:'மொழியை மாற்று',footer:['முகப்பு','நிதி','வரி','வணிகம்','அன்றாடம்','வணிகங்களுக்கு','API','திட்டங்கள்','பிரீமியம் பட்டியல்','எங்களைப் பற்றி','முறை','தனியுரிமை','விதிமுறைகள்','மறுப்பு','தொடர்பு']},
ja:{home:'ホーム',login:'ログイン',all:'計算ツール一覧（英語）',search:'計算ツールを検索',finance:'金融',tax:'税金',business:'ビジネスツール（英語）',global:'世界向け計算ツール（英語）',everyday:'日常（英語）',blog:'ブログ（英語）',embed:'埋め込み',forBusiness:'法人向け',api:'API',plans:'プラン',about:'サイトについて',contact:'お問い合わせ',admin:'管理',language:'言語',choose:'サイトの言語を選択',change:'言語を変更',footer:['ホーム','金融','税金','ビジネス','日常','法人向け','API','プラン','プレミアム','サイトについて','計算方法','プライバシー','利用規約','免責事項','お問い合わせ']},
ru:{home:'Главная',login:'Войти',all:'Каталог (английский)',search:'Поиск калькулятора',finance:'Финансы',tax:'Налоги',business:'Бизнес-инструменты (англ.)',global:'Международные калькуляторы',everyday:'На каждый день (англ.)',blog:'Блог (английский)',embed:'Встроить',forBusiness:'Для бизнеса',api:'API',plans:'Тарифы',about:'О проекте',contact:'Контакты',admin:'Администратор',language:'Язык',choose:'Выберите язык сайта',change:'Изменить язык',footer:['Главная','Финансы','Налоги','Бизнес','На каждый день','Для бизнеса','API','Тарифы','Премиум','О проекте','Методология','Конфиденциальность','Условия','Отказ от ответственности','Контакты']},
mr:{home:'मुख्यपृष्ठ',login:'लॉग इन',all:'सर्व कॅल्क्युलेटर (इंग्रजी)',search:'कॅल्क्युलेटर शोधा',finance:'वित्त',tax:'कर (इंग्रजी)',business:'व्यवसाय साधने (इंग्रजी)',global:'जागतिक कॅल्क्युलेटर (इंग्रजी)',everyday:'दैनंदिन (इंग्रजी)',blog:'ब्लॉग (इंग्रजी)',embed:'एम्बेड',forBusiness:'व्यवसायासाठी',api:'API',plans:'योजना',about:'आमच्याबद्दल (इंग्रजी)',contact:'संपर्क (इंग्रजी)',admin:'प्रशासक',language:'भाषा',choose:'वेबसाइटची भाषा निवडा',change:'भाषा बदला',footer:['मुख्यपृष्ठ','वित्त (इंग्रजी)','कर (इंग्रजी)','व्यवसाय (इंग्रजी)','दैनंदिन (इंग्रजी)','व्यवसायासाठी (इंग्रजी)','API','योजना (इंग्रजी)','प्रीमियम प्रतीक्षा यादी (इंग्रजी)','आमच्याबद्दल (इंग्रजी)','पद्धत (इंग्रजी)','गोपनीयता (इंग्रजी)','अटी (इंग्रजी)','अस्वीकरण (इंग्रजी)','संपर्क (इंग्रजी)']},
vi:{home:'Trang chủ',login:'Đăng nhập',all:'Tất cả máy tính (tiếng Anh)',search:'Tìm máy tính',finance:'Tài chính',tax:'Thuế (tiếng Anh)',business:'Công cụ kinh doanh (tiếng Anh)',global:'Máy tính toàn cầu (tiếng Anh)',everyday:'Hằng ngày (tiếng Anh)',blog:'Blog (tiếng Anh)',embed:'Nhúng',forBusiness:'Dành cho doanh nghiệp',api:'API',plans:'Gói dịch vụ',about:'Giới thiệu (tiếng Anh)',contact:'Liên hệ (tiếng Anh)',admin:'Quản trị',language:'Ngôn ngữ',choose:'Chọn ngôn ngữ trang web',change:'Thay đổi ngôn ngữ',footer:['Trang chủ','Tài chính (tiếng Anh)','Thuế (tiếng Anh)','Kinh doanh (tiếng Anh)','Hằng ngày (tiếng Anh)','Dành cho doanh nghiệp','API','Gói dịch vụ (tiếng Anh)','Danh sách chờ cao cấp (tiếng Anh)','Giới thiệu (tiếng Anh)','Phương pháp (tiếng Anh)','Quyền riêng tư (tiếng Anh)','Điều khoản (tiếng Anh)','Tuyên bố miễn trừ (tiếng Anh)','Liên hệ (tiếng Anh)']},
te:{home:'ప్రధాన పేజీ',login:'లాగిన్',all:'అన్ని కాలిక్యులేటర్లు (ఆంగ్లం)',search:'కాలిక్యులేటర్‌ను వెతకండి',finance:'ఆర్థికం',tax:'పన్నులు (ఆంగ్లం)',business:'వ్యాపార సాధనాలు (ఆంగ్లం)',global:'గ్లోబల్ కాలిక్యులేటర్లు (ఆంగ్లం)',everyday:'దైనందిన (ఆంగ్లం)',blog:'బ్లాగులు (ఆంగ్లం)',embed:'పొందుపరచు',forBusiness:'వ్యాపారాల కోసం',api:'API',plans:'ప్లాన్‌లు',about:'మా గురించి (ఆంగ్లం)',contact:'సంప్రదించండి (ఆంగ్లం)',admin:'నిర్వాహకుడు',language:'భాష',choose:'వెబ్‌సైట్ భాషను ఎంచుకోండి',change:'భాషను మార్చండి',footer:['ప్రధాన పేజీ','ఆర్థికం (ఆంగ్లం)','పన్నులు (ఆంగ్లం)','వ్యాపార సాధనాలు (ఆంగ్లం)','దైనందిన (ఆంగ్లం)','వ్యాపారాల కోసం','API','ప్లాన్‌లు (ఆంగ్లం)','ప్రీమియం వెయిట్‌లిస్ట్ (ఆంగ్లం)','మా గురించి (ఆంగ్లం)','పద్ధతి (ఆంగ్లం)','గోప్యత (ఆంగ్లం)','నిబంధనలు (ఆంగ్లం)','నిరాకరణ (ఆంగ్లం)','సంప్రదించండి (ఆంగ్లం)']},
gu:{home:'હોમ',login:'લૉગ ઇન',all:'બધા કેલ્ક્યુલેટર (અંગ્રેજી)',search:'કેલ્ક્યુલેટર શોધો',finance:'નાણાં',tax:'કર (અંગ્રેજી)',business:'વ્યવસાય સાધનો (અંગ્રેજી)',global:'વૈશ્વિક કેલ્ક્યુલેટર (અંગ્રેજી)',everyday:'રોજિંદા ઉપયોગ (અંગ્રેજી)',blog:'બ્લોગ (અંગ્રેજી)',embed:'એમ્બેડ',forBusiness:'વ્યવસાય માટે',api:'API',plans:'યોજનાઓ',about:'અમારા વિશે (અંગ્રેજી)',contact:'સંપર્ક (અંગ્રેજી)',admin:'એડમિન',language:'ભાષા',choose:'વેબસાઇટની ભાષા પસંદ કરો',change:'ભાષા બદલો',footer:['હોમ','નાણાં (અંગ્રેજી)','કર (અંગ્રેજી)','વ્યવસાય (અંગ્રેજી)','રોજિંદા ઉપયોગ (અંગ્રેજી)','વ્યવસાય માટે','API','યોજનાઓ (અંગ્રેજી)','પ્રીમિયમ વેઇટલિસ્ટ (અંગ્રેજી)','અમારા વિશે (અંગ્રેજી)','પદ્ધતિ (અંગ્રેજી)','ગોપનીયતા (અંગ્રેજી)','શરતો (અંગ્રેજી)','અસ્વીકરણ (અંગ્રેજી)','સંપર્ક (અંગ્રેજી)']},
kn:{home:'ಮುಖಪುಟ',login:'ಲಾಗಿನ್',all:'ಎಲ್ಲಾ ಕ್ಯಾಲ್ಕುಲೇಟರ್‌ಗಳು (ಇಂಗ್ಲಿಷ್)',search:'ಕ್ಯಾಲ್ಕುಲೇಟರ್ ಹುಡುಕಿ',finance:'ಹಣಕಾಸು',tax:'ತೆರಿಗೆ (ಇಂಗ್ಲಿಷ್)',business:'ವ್ಯವಹಾರ ಸಾಧನಗಳು (ಇಂಗ್ಲಿಷ್)',global:'ಜಾಗತಿಕ ಕ್ಯಾಲ್ಕುಲೇಟರ್‌ಗಳು (ಇಂಗ್ಲಿಷ್)',everyday:'ದೈನಂದಿನ ಬಳಕೆ (ಇಂಗ್ಲಿಷ್)',blog:'ಬ್ಲಾಗ್ (ಇಂಗ್ಲಿಷ್)',embed:'ಎಂಬೆಡ್',forBusiness:'ವ್ಯವಹಾರಗಳಿಗಾಗಿ',api:'API',plans:'ಯೋಜನೆಗಳು',about:'ನಮ್ಮ ಬಗ್ಗೆ (ಇಂಗ್ಲಿಷ್)',contact:'ಸಂಪರ್ಕ (ಇಂಗ್ಲಿಷ್)',admin:'ನಿರ್ವಾಹಕ',language:'ಭಾಷೆ',choose:'ವೆಬ್‌ಸೈಟ್ ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ',change:'ಭಾಷೆ ಬದಲಿಸಿ',footer:['ಮುಖಪುಟ','ಹಣಕಾಸು (ಇಂಗ್ಲಿಷ್)','ತೆರಿಗೆ (ಇಂಗ್ಲಿಷ್)','ವ್ಯವಹಾರ (ಇಂಗ್ಲಿಷ್)','ದೈನಂದಿನ ಬಳಕೆ (ಇಂಗ್ಲಿಷ್)','ವ್ಯವಹಾರಗಳಿಗಾಗಿ','API','ಯೋಜನೆಗಳು (ಇಂಗ್ಲಿಷ್)','ಪ್ರೀಮಿಯಂ ಕಾಯುವ ಪಟ್ಟಿ (ಇಂಗ್ಲಿಷ್)','ನಮ್ಮ ಬಗ್ಗೆ (ಇಂಗ್ಲಿಷ್)','ವಿಧಾನ (ಇಂಗ್ಲಿಷ್)','ಗೌಪ್ಯತೆ (ಇಂಗ್ಲಿಷ್)','ನಿಯಮಗಳು (ಇಂಗ್ಲಿಷ್)','ಹಕ್ಕುತ್ಯಾಗ (ಇಂಗ್ಲಿಷ್)','ಸಂಪರ್ಕ (ಇಂಗ್ಲಿಷ್)']},

zh:{home:'首页',login:'登录',all:'所有计算器',search:'搜索计算器',finance:'金融',tax:'税务',business:'商业工具',global:'全球计算器',everyday:'日常工具',blog:'博客',embed:'嵌入',forBusiness:'企业服务',api:'API',plans:'套餐',about:'关于我们',contact:'联系我们',admin:'管理',language:'语言',choose:'选择网站语言',change:'更改语言',footer:['首页','金融','税务','商业工具','日常工具','企业服务','API','套餐','高级版候补名单','关于我们','计算方法','隐私政策','使用条款','免责声明','联系我们']},
ur:{home:'صفحۂ اول',login:'لاگ اِن',all:'تمام کیلکولیٹرز',search:'کیلکولیٹر تلاش کریں',finance:'مالیات',tax:'ٹیکس',business:'کاروباری ٹولز',global:'عالمی کیلکولیٹرز',everyday:'روزمرہ',blog:'بلاگ',embed:'ایمبیڈ',forBusiness:'کاروبار کے لیے',api:'API',plans:'منصوبے',about:'ہمارے بارے میں',contact:'رابطہ',admin:'منتظم',language:'زبان',choose:'ویب سائٹ کی زبان منتخب کریں',change:'زبان تبدیل کریں',footer:['صفحۂ اول','مالیات','ٹیکس','کاروباری ٹولز','روزمرہ','کاروبار کے لیے','API','منصوبے','پریمیم انتظار فہرست','ہمارے بارے میں','طریقۂ کار','رازداری','شرائط','دستبرداری','رابطہ']},
tr:{home:'Ana Sayfa',login:'Giriş Yap',all:'Tüm Hesaplayıcılar',search:'Hesaplayıcı Ara',finance:'Finans',tax:'Vergi',business:'İş Araçları',global:'Küresel Hesaplayıcılar',everyday:'Günlük',blog:'Blog',embed:'Yerleştir',forBusiness:'İşletmeler İçin',api:'API',plans:'Planlar',about:'Hakkımızda',contact:'İletişim',admin:'Yönetici',language:'Dil',choose:'Web sitesi dilini seçin',change:'Dili değiştir',footer:['Ana Sayfa','Finans','Vergi','İş Araçları','Günlük','İşletmeler İçin','API','Planlar','Premium Bekleme Listesi','Hakkımızda','Yöntem','Gizlilik','Koşullar','Sorumluluk Reddi','İletişim']},
it:{home:'Home',login:'Accedi',all:'Tutti i calcolatori',search:'Cerca un calcolatore',finance:'Finanza',tax:'Tasse',business:'Strumenti aziendali',global:'Calcolatori globali',everyday:'Quotidiano',blog:'Blog',embed:'Incorpora',forBusiness:'Per le aziende',api:'API',plans:'Piani',about:'Chi siamo',contact:'Contatti',admin:'Amministrazione',language:'Lingua',choose:'Scegli la lingua del sito',change:'Cambia lingua',footer:['Home','Finanza','Tasse','Strumenti aziendali','Quotidiano','Per le aziende','API','Piani','Lista d’attesa Premium','Chi siamo','Metodo','Privacy','Termini','Esclusione di responsabilità','Contatti']},
ko:{home:'홈',login:'로그인',all:'전체 계산기',search:'계산기 검색',finance:'금융',tax:'세금',business:'비즈니스 도구',global:'글로벌 계산기',everyday:'일상',blog:'블로그',embed:'퍼가기',forBusiness:'기업용',api:'API',plans:'요금제',about:'소개',contact:'문의',admin:'관리자',language:'언어',choose:'웹사이트 언어 선택',change:'언어 변경',footer:['홈','금융','세금','비즈니스 도구','일상','기업용','API','요금제','프리미엄 대기 목록','소개','산정 방법','개인정보 처리방침','이용약관','면책 조항','문의']}

};
const navigationNames={en:'Main navigation',hi:'मुख्य नेविगेशन',es:'Navegación principal',fr:'Navigation principale',pt:'Navegação principal',ar:'التنقل الرئيسي',id:'Navigasi utama',bn:'প্রধান নেভিগেশন',ta:'முதன்மை வழிசெலுத்தல்',de:'Hauptnavigation',ja:'メインナビゲーション',ru:'Основная навигация',mr:'मुख्य नेव्हिगेशन',vi:'Điều hướng chính',te:'ప్రధాన నావిగేషన్',gu:'મુખ્ય નેવિગેશન',kn:'ಮುಖ್ಯ ಸಂಚರಣೆ',zh:'主导航',ur:'مرکزی نیویگیشن',tr:'Ana gezinme',it:'Navigazione principale',ko:'기본 탐색'};
const nav=chrome[currentLocale]||chrome.en;
const links=[
  [nav.home,localeHome[currentLocale]],
  [nav.business,currentLocale==='en'||['de','ja','ru'].includes(currentLocale)?r+'business-calculators.html':localeHome[currentLocale]+'#business'],
  [nav.finance,currentLocale==='en'?r+'finance-calculators.html':['de','ja','ru'].includes(currentLocale)?(currentLocale==='de'?'/de/calculators/currency-converter-calculator.html':'/'+currentLocale+'/calculators/mortgage-calculator.html'):localeHome[currentLocale]+'#finance'],
  [nav.tax,currentLocale==='en'?r+'tax.html':['de','ja','ru'].includes(currentLocale)?(currentLocale==='de'?r+'tax.html':'/'+currentLocale+'/international/vat-calculator.html'):localeHome[currentLocale]+'#tax'],
  [nav.everyday,currentLocale==='en'||['de','ja','ru'].includes(currentLocale)?r+'everyday-calculators.html':localeHome[currentLocale]+'#everyday'],
  [nav.blog,currentLocale==='hi'?'/hi/blog/':'/blog/'],
  [nav.login,r+'dashboard.html']
];
const globalCalculatorsUrl=currentLocale==='ja'||currentLocale==='ru'?'/'+currentLocale+'/international/':'/international/';
const languageControl='<label class="fc-language-control"><span class="fc-language-label">'+nav.language+'</span><select id="fc-language-select" aria-label="'+nav.choose+'">'+Object.entries(localeNames).map(([code,name])=>'<option value="'+code+'"'+(Object.hasOwn(supportedUiLocales,code)?'':' disabled')+'>'+name+(Object.hasOwn(supportedUiLocales,code)?'':' — Coming soon')+'</option>').join('')+'</select></label>';
const currencyNames={INR:'INR · Indian Rupee',USD:'USD · US Dollar',EUR:'EUR · Euro',GBP:'GBP · British Pound',AED:'AED · UAE Dirham',CAD:'CAD · Canadian Dollar',AUD:'AUD · Australian Dollar',JPY:'JPY · Japanese Yen',SGD:'SGD · Singapore Dollar',CHF:'CHF · Swiss Franc',CNY:'CNY · Chinese Yuan',NZD:'NZD · New Zealand Dollar',SAR:'SAR · Saudi Riyal',BRL:'BRL · Brazilian Real',MXN:'MXN · Mexican Peso',ZAR:'ZAR · South African Rand',BDT:'BDT · Bangladeshi Taka',PKR:'PKR · Pakistani Rupee',IDR:'IDR · Indonesian Rupiah',THB:'THB · Thai Baht',RUB:'RUB · Russian Ruble',TRY:'TRY · Turkish Lira',KRW:'KRW · South Korean Won',VND:'VND · Vietnamese Dong',PHP:'PHP · Philippine Peso',MYR:'MYR · Malaysian Ringgit',PLN:'PLN · Polish Zloty',SEK:'SEK · Swedish Krona',NOK:'NOK · Norwegian Krone',DKK:'DKK · Danish Krone',CZK:'CZK · Czech Koruna',HUF:'HUF · Hungarian Forint',ILS:'ILS · Israeli New Shekel',NGN:'NGN · Nigerian Naira',KES:'KES · Kenyan Shilling',EGP:'EGP · Egyptian Pound',QAR:'QAR · Qatari Riyal',KWD:'KWD · Kuwaiti Dinar',OMR:'OMR · Omani Rial',LKR:'LKR · Sri Lankan Rupee',NPR:'NPR · Nepalese Rupee',BHD:'BHD · Bahraini Dinar',CLP:'CLP · Chilean Peso',COP:'COP · Colombian Peso',ARS:'ARS · Argentine Peso',UAH:'UAH · Ukrainian Hryvnia',MAD:'MAD · Moroccan Dirham',RON:'RON · Romanian Leu',BGN:'BGN · Bulgarian Lev'};
const currencyControl='<label class="fc-currency-control"><span class="fc-language-label">'+(currentLocale==='vi'?'Tiền tệ hiển thị':currentLocale==='te'?'ప్రదర్శన కరెన్సీ':currentLocale==='gu'?'પ્રદર્શિત ચલણ':currentLocale==='kn'?'ಪ್ರದರ್ಶನದ ಕರೆನ್ಸಿ':'Display currency')+'</span><select id="fc-currency-select" aria-label="'+(currentLocale==='vi'?'Tiền tệ hiển thị':currentLocale==='te'?'ప్రదర్శన కరెన్సీ':currentLocale==='gu'?'પ્રદર્શિત ચલણ':currentLocale==='kn'?'ಪ್ರದರ್ಶನದ ಕರೆನ್ಸಿ':'Display currency')+'">'+Object.entries(currencyNames).map(([code,name])=>'<option value="'+code+'">'+name+'</option>').join('')+'</select></label>';
const formatLocales={'en-IN':'India · English (IN)','hi-IN':'India · हिन्दी','en-US':'United States · English','en-GB':'United Kingdom · English','en-CA':'Canada · English','en-AU':'Australia · English','de-DE':'Germany · Deutsch','fr-FR':'France · Français','es-ES':'Spain · Español','pt-BR':'Brazil · Português','ar-AE':'UAE · العربية','ar-SA':'Saudi Arabia · العربية','ja-JP':'Japan · 日本語','ru-RU':'Russia · Русский','id-ID':'Indonesia · Bahasa','bn-BD':'Bangladesh · বাংলা','ta-IN':'India · தமிழ்','zh-CN':'China · 中文','en-ZA':'South Africa · English','tr-TR':'Türkiye · Türkçe','ko-KR':'South Korea · 한국어','vi-VN':'Vietnam · Tiếng Việt','fil-PH':'Philippines · Filipino','ms-MY':'Malaysia · Bahasa Melayu','pl-PL':'Poland · Polski','sv-SE':'Sweden · Svenska','nb-NO':'Norway · Norsk','da-DK':'Denmark · Dansk','cs-CZ':'Czechia · Čeština','hu-HU':'Hungary · Magyar','he-IL':'Israel · עברית','en-NG':'Nigeria · English','en-KE':'Kenya · English','ar-EG':'Egypt · العربية','ar-QA':'Qatar · العربية','ar-KW':'Kuwait · العربية','ar-OM':'Oman · العربية','si-LK':'Sri Lanka · සිංහල','ne-NP':'Nepal · नेपाली','es-CL':'Chile · Español','es-CO':'Colombia · Español','es-AR':'Argentina · Español','uk-UA':'Ukraine · Українська','ro-RO':'Romania · Română','ar-BH':'Bahrain · العربية','ar-MA':'Morocco · العربية','es-MX':'Mexico · Español','en-PK':'Pakistan · English','en-SG':'Singapore · English','de-CH':'Switzerland · Deutsch','it-IT':'Italy · Italiano','nl-NL':'Netherlands · Nederlands','pt-PT':'Portugal · Português','en-IE':'Ireland · English','ur-PK':'Pakistan · اردو','pa-IN':'India · ਪੰਜਾਬੀ','gu-IN':'India · ગુજરાતી','mr-IN':'India · मराठी','te-IN':'India · తెలుగు','kn-IN':'India · ಕನ್ನಡ','ml-IN':'India · മലയാളം','or-IN':'India · ଓଡ଼ିଆ','as-IN':'India · অসমীয়া','sw-KE':'Kenya · Kiswahili','sw-TZ':'Tanzania · Kiswahili','ha-NG':'Nigeria · Hausa','yo-NG':'Nigeria · Yorùbá','ig-NG':'Nigeria · Igbo','am-ET':'Ethiopia · አማርኛ','om-ET':'Ethiopia · Afaan Oromoo','zu-ZA':'South Africa · isiZulu','af-ZA':'South Africa · Afrikaans','xh-ZA':'South Africa · isiXhosa','st-ZA':'South Africa · Sesotho','rw-RW':'Rwanda · Ikinyarwanda','so-SO':'Somalia · Soomaali','ku-TR':'Türkiye · Kurdî','fa-IR':'Iran · فارسی','ps-AF':'Afghanistan · پښتو','uz-UZ':'Uzbekistan · Oʻzbekcha','kk-KZ':'Kazakhstan · Қазақша','az-AZ':'Azerbaijan · Azərbaycanca','ka-GE':'Georgia · ქართული','hy-AM':'Armenia · Հայերեն','el-GR':'Greece · Ελληνικά','hr-HR':'Croatia · Hrvatski','sr-RS':'Serbia · Српски','sk-SK':'Slovakia · Slovenčina','sl-SI':'Slovenia · Slovenščina','fi-FI':'Finland · Suomi','is-IS':'Iceland · Íslenska','th-TH':'Thailand · ไทย','lo-LA':'Laos · ລາວ','km-KH':'Cambodia · ខ្មែរ','my-MM':'Myanmar · မြန်မာ','mn-MN':'Mongolia · Монгол','zh-TW':'Taiwan · 中文','zh-HK':'Hong Kong · 中文','fr-CA':'Canada · Français'};
const countryNames={IN:'🇮🇳 India',US:'🇺🇸 United States',GB:'🇬🇧 United Kingdom',CA:'🇨🇦 Canada',AU:'🇦🇺 Australia',AE:'🇦🇪 United Arab Emirates',SA:'🇸🇦 Saudi Arabia',DE:'🇩🇪 Germany',FR:'🇫🇷 France',BR:'🇧🇷 Brazil',MX:'🇲🇽 Mexico',ID:'🇮🇩 Indonesia',PH:'🇵🇭 Philippines',NG:'🇳🇬 Nigeria',ZA:'🇿🇦 South Africa',PK:'🇵🇰 Pakistan',BD:'🇧🇩 Bangladesh',ES:'🇪🇸 Spain',JP:'🇯🇵 Japan',CN:'🇨🇳 China',RU:'🇷🇺 Russia',TR:'🇹🇷 Türkiye',KR:'🇰🇷 South Korea',VN:'🇻🇳 Vietnam',AR:'🇦🇷 Argentina',CL:'🇨🇱 Chile',CO:'🇨🇴 Colombia',SG:'🇸🇬 Singapore',NZ:'🇳🇿 New Zealand',CH:'🇨🇭 Switzerland',MY:'🇲🇾 Malaysia',IE:'🇮🇪 Ireland',IT:'🇮🇹 Italy',NL:'🇳🇱 Netherlands',PT:'🇵🇹 Portugal',PL:'🇵🇱 Poland',SE:'🇸🇪 Sweden',NO:'🇳🇴 Norway',DK:'🇩🇰 Denmark',KE:'🇰🇪 Kenya',NP:'🇳🇵 Nepal',IL:'🇮🇱 Israel',EG:'🇪🇬 Egypt',QA:'🇶🇦 Qatar',KW:'🇰🇼 Kuwait',OM:'🇴🇲 Oman'};
const countryControl='<label class="fc-country-control"><span class="fc-language-label">'+(currentLocale==='vi'?'Quốc gia & định dạng':currentLocale==='te'?'దేశం & ఫార్మాట్':currentLocale==='gu'?'દેશ અને ફોર્મેટ':currentLocale==='kn'?'ದೇಶ ಮತ್ತು ಸ್ವರೂಪ':'Country &amp; format')+'</span><select id="fc-country-select" aria-label="'+(currentLocale==='vi'?'Chọn quốc gia và định dạng':currentLocale==='te'?'దేశం మరియు ఫార్మాట్‌ను ఎంచుకోండి':currentLocale==='gu'?'દેશ અને ફોર્મેટ પસંદ કરો':currentLocale==='kn'?'ದೇಶ ಮತ್ತು ಸ್ವರೂಪವನ್ನು ಆಯ್ಕೆಮಾಡಿ':'Choose country and format')+'">'+Object.entries(countryNames).map(([code,name])=>'<option value="'+code+'">'+name+'</option>').join('')+'</select></label>';
const formatControl='<label class="fc-format-control"><span class="fc-language-label">'+(currentLocale==='vi'?'Quốc gia & định dạng':currentLocale==='te'?'దేశం & ఫార్మాట్':currentLocale==='gu'?'દેશ અને તારીખનું સ્વરૂપ':currentLocale==='kn'?'ದೇಶ ಮತ್ತು ದಿನಾಂಕದ ಸ್ವರೂಪ':'Date format')+'</span><select id="fc-locale-select" aria-label="'+(currentLocale==='vi'?'Quốc gia và định dạng':currentLocale==='te'?'దేశం మరియు ఫార్మాట్':currentLocale==='gu'?'દેશ અને તારીખનું સ્વરૂપ':currentLocale==='kn'?'ದೇಶ ಮತ್ತು ದಿನಾಂಕದ ಸ್ವರೂપ':'Date format')+'">'+Object.entries(formatLocales).map(([code,name])=>'<option value="'+code+'">'+name+'</option>').join('')+'</select></label>';
const unitControl='<label class="fc-unit-control"><span class="fc-language-label">'+(currentLocale==='vi'?'Đơn vị':currentLocale==='te'?'కొలత యూనిట్లు':currentLocale==='gu'?'એકમો':currentLocale==='kn'?'ಅಳತೆಯ ಘಟಕಗಳು':'Units')+'</span><select id="fc-unit-system-select" aria-label="'+(currentLocale==='vi'?'Hệ đơn vị đo':currentLocale==='te'?'కొలత యూనిట్ విధానం':currentLocale==='gu'?'માપન પદ્ધતિ':currentLocale==='kn'?'ಅಳತೆಯ ಪದ್ಧತಿ':'Measurement unit system')+'"><option value="metric">'+(currentLocale==='gu'?'મેટ્રિક':currentLocale==='kn'?'ಮೆಟ್ರಿಕ್':'Metric')+'</option><option value="imperial">'+(currentLocale==='gu'?'ઇમ્પિરિયલ':currentLocale==='kn'?'ಇಂಪೀರಿಯಲ್':'Imperial')+'</option></select></label>';
const moreLabel=currentLocale==='hi'?'और विकल्प':'More';
const primaryLinks=[[nav.home,localeHome[currentLocale]],[nav.all,r+'site-directory.html'],links[2],links[3],['News','/news/']];
const productLabels=currentLocale==='hi'?{portal:'ग्राहक पोर्टल',dashboard:'API डैशबोर्ड',admin:'एडमिन डैशबोर्ड',saas:'SaaS'}:{portal:'Customer Portal',dashboard:'API Dashboard',admin:'Admin Dashboard',saas:'SaaS'};
const productBase=currentLocale==='hi'?'/hi/calculator/':'/calculator/';
const productLinks=[[productLabels.portal,productBase+'portal.html'],[productLabels.dashboard,productBase+'dashboard.html'],[productLabels.admin,productBase+'admin.html'],[productLabels.saas,productBase+'saas.html']];
const moreCategoryLinks=[
  ['Economics',r+'economic-calculators.html'],
  ['Insurance',r+'insurance-calculators.html'],
  ['Agriculture',r+'agriculture-calculators.html'],
  ['International','/international/'],
  ['Mathematics',r+'math-calculators.html'],
  ['Physics',r+'physics-calculators.html'],
  ['Chemistry',r+'chemistry-calculators.html'],
  ['Biology',r+'biology-calculators.html'],
  ['Science',r+'science-calculators.html'],
  ['Design & Architecture',r+'design-architecture-calculators.html'],
  ['Calculator Learning Center',r+'calculator-learning-center.html'],
  ['Government Calculators','/government-calculators/']
];
const moreLinks=[links[1],...productLinks,[nav.global,globalCalculatorsUrl],...moreCategoryLinks,links[4],links[5],['Industry',r+'industry-calculators.html'],['Manufacturing',r+'manufacturing-calculators.html'],[nav.embed,'/embed/'],['Developers','/developers/']];
const navLink=([name,url])=>'<a'+(url===r+'site-directory.html'?' class="fc-all-calculators-link"':url===r+'dashboard.html'?' class="fc-login-link"':'')+' href="'+url+'"'+(p===url?' aria-current="page"':'')+'>'+name+'</a>';
h.innerHTML='<div class="fc-global-nav"><div class="fc-top-row"><a class="fc-global-brand" href="'+localeHome[currentLocale]+'" aria-label="FRIENDLY CALCULATOR Free tools. Clear calculations. Friendly Calculator home"><img class="fc-brand-mark" src="/assets/friendly-calculator-logo.svg" width="46" height="46" alt="Friendly Calculator logo" decoding="async"><span class="fc-brand-copy"><span>FRIENDLY <b>CALCULATOR</b></span><small>Free tools. Clear calculations.</small></span></a><nav id="fc-primary-navigation" class="fc-global-links" aria-label="'+(navigationNames[currentLocale]||navigationNames.en)+'">'+primaryLinks.map(navLink).join('')+'<details class="fc-more-navigation"><summary>'+moreLabel+'</summary><div class="fc-more-menu">'+moreLinks.map(navLink).join('')+'</div></details>'+navLink(links[6])+'<span class="fc-header-language-slot">'+languageControl+'</span></nav></div></div>';
const reservedHeader=document.getElementById('fc-header-reservation');
const existingHeader=[...document.body.children].find(e=>e.tagName==='HEADER');
const existingHeaderIsNavigation=!!(existingHeader&&(existingHeader.querySelector('.fc-brand,.fc-global-brand')||existingHeader.querySelector('nav[aria-label="Main navigation"]')));
const headerIsReady=!!(existingHeader&&existingHeader.classList.contains('fc-global-header')&&existingHeader.querySelector('.fc-global-nav #fc-primary-navigation'));
if(headerIsReady){existingHeader.replaceWith(h);if(reservedHeader)reservedHeader.remove();}
else if(reservedHeader){reservedHeader.replaceWith(h);if(existingHeaderIsNavigation)existingHeader.remove();}
else if(existingHeaderIsNavigation){existingHeader.replaceWith(h);}
else document.body.prepend(h);
const activeHeader=h;

const removeDuplicateLegacyHeaders=()=>{
  // Remove legacy navigation bars on every page, while retaining content hero headers.
  document.querySelectorAll('body header:not(.fc-global-header)').forEach(legacy=>{
    if(legacy.querySelector('h1')||legacy.matches('.hero,.page-hero,.fc-page-hero'))return;
    const isLegacyNavigation=legacy.matches('.top,.site-header')||
      !!legacy.querySelector('.wrap.nav,.brand,.site-brand,.site-nav,.site-nav-wrap,.site-links,.nav,nav[aria-label="Main navigation"]');
    if(isLegacyNavigation)legacy.remove();
  });
};
removeDuplicateLegacyHeaders();

// Stage original regional selectors for global-locale.js. Settings promotes
// the visible controls from this compatibility node, preserving IDs and listeners.
activeHeader.querySelector('.fc-settings-row')?.remove();
const regionalControlsSource=document.createElement('div');
regionalControlsSource.id='fc-regional-settings-source';
regionalControlsSource.hidden=true;
regionalControlsSource.innerHTML=formatControl;
document.body.appendChild(regionalControlsSource);
const primaryNav=activeHeader.querySelector('#fc-primary-navigation');
// Preserve the original currency, country and unit controls for FCLocale.
if(regionalControlsSource&&!regionalControlsSource.querySelector('.fc-currency-control')){
  const regionalMarkup=document.createElement('div');
  regionalMarkup.innerHTML=currencyControl+countryControl+unitControl;
  // Keep regional preferences out of the Header; Settings owns these controls.
  regionalControlsSource.append(...regionalMarkup.children);
  // Mirror the existing currency preference in the Header, immediately after Language.
  // Keep the original selector in Settings so FCLocale retains its established ID and handler.
  const headerCurrencySource=regionalControlsSource.querySelector('.fc-currency-control');
  const headerLanguageControl=primaryNav?.querySelector('.fc-language-control');
  if(headerCurrencySource&&headerLanguageControl&&!primaryNav.querySelector('.fc-header-currency-control')){
    const headerCurrencyControl=headerCurrencySource.cloneNode(true);
    headerCurrencyControl.className='fc-header-currency-control';
    const headerCurrencySelect=headerCurrencyControl.querySelector('select');
    const settingsCurrencySelect=headerCurrencySource.querySelector('select');
    headerCurrencySelect.id='fc-header-currency-select';
    headerCurrencySelect.setAttribute('aria-label',headerCurrencySelect.getAttribute('aria-label')||'Display currency');
    const syncHeaderCurrency=()=>{
      const value=window.FCLocale?.getCurrency?.()||settingsCurrencySelect.value;
      headerCurrencySelect.value=value;
    };
    headerCurrencySelect.addEventListener('change',()=>{
      if(window.FCLocale?.setCurrency){
        window.FCLocale.setCurrency(headerCurrencySelect.value);
      }else{
        settingsCurrencySelect.value=headerCurrencySelect.value;
        settingsCurrencySelect.dispatchEvent(new Event('change',{bubbles:true}));
      }
    });
    window.addEventListener('fc:locale-ready',syncHeaderCurrency);
    window.addEventListener('fc:localechange',syncHeaderCurrency);
    headerLanguageControl.after(headerCurrencyControl);
    syncHeaderCurrency();
  }
}
// The header retains language and an accessible compact navigation toggle.
if(primaryNav&&!activeHeader.querySelector('.fc-nav-toggle')){
  const menuText={gu:'મેનુ',kn:'ಮೆನು',en:'Menu',hi:'मेन्यू',es:'Menú',fr:'Menu',pt:'Menu',de:'Menü',ar:'القائمة',id:'Menu',bn:'মেনু',ta:'பட்டியல்',ja:'メニュー',ru:'Меню',mr:'मेनू',zh:'菜单',ur:'مینو',tr:'Menü',it:'Menu',ko:'메뉴'};
  const closeText={gu:'મેનુ બંધ કરો',kn:'ಮೆನು ಮುಚ್ಚಿ',en:'Close menu',hi:'मेन्यू बंद करें',es:'Cerrar menú',fr:'Fermer le menu',pt:'Fechar menu',de:'Menü schließen',ar:'إغلاق القائمة',id:'Tutup menu',bn:'মেনু বন্ধ করুন',ta:'பட்டியலை மூடு',ja:'メニューを閉じる',ru:'Меню закрыть',zh:'关闭菜单',ur:'مینو بند کریں',tr:'Menüyü kapat',it:'Chiudi menu',ko:'메뉴 닫기'};
  const toggle=document.createElement('button');
  toggle.type='button';
  toggle.className='fc-nav-toggle';
  toggle.setAttribute('aria-controls','fc-primary-navigation');
  toggle.setAttribute('aria-expanded','false');
  toggle.textContent=menuText[currentLocale]||menuText.en;
  toggle.addEventListener('click',()=>{
    const open=toggle.getAttribute('aria-expanded')!=='true';
    toggle.setAttribute('aria-expanded',String(open));
    primaryNav.classList.toggle('fc-nav-open',open);
    toggle.textContent=open?(closeText[currentLocale]||closeText.en):(menuText[currentLocale]||menuText.en);
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&toggle.getAttribute('aria-expanded')==='true'){
      toggle.setAttribute('aria-expanded','false');
      primaryNav.classList.remove('fc-nav-open');
      toggle.textContent=menuText[currentLocale]||menuText.en;
      toggle.focus();
    }
  });
  primaryNav.addEventListener('click',event=>{
    if(event.target.closest('a')&&window.matchMedia('(max-width: 760px)').matches){
      toggle.setAttribute('aria-expanded','false');
      primaryNav.classList.remove('fc-nav-open');
      toggle.textContent=menuText[currentLocale]||menuText.en;
    }
  });
  const syncNav=()=>{
    if(!window.matchMedia('(max-width: 760px)').matches){
      primaryNav.classList.remove('fc-nav-open');
      toggle.setAttribute('aria-expanded','false');
      toggle.textContent=menuText[currentLocale]||menuText.en;
    }
  };
  window.addEventListener('resize',syncNav,{passive:true});
  (activeHeader.querySelector('.fc-top-row')||activeHeader.querySelector('.fc-global-nav'))?.insertBefore(toggle,primaryNav);
}
const routeLanguageSelect=document.getElementById('fc-language-select');
const localeScript=document.createElement('script');localeScript.src='/assets/global-locale.js';localeScript.defer=true;document.head.appendChild(localeScript);
if(routeLanguageSelect){routeLanguageSelect.value=currentLocale;routeLanguageSelect.setAttribute('autocomplete','off');}
const footerLabels={
  gu:['અમારા વિશે (અંગ્રેજી)','પદ્ધતિ (અંગ્રેજી)','ગોપનીયતા (અંગ્રેજી)','શરતો (અંગ્રેજી)','અસ્વીકરણ (અંગ્રેજી)','કાનૂની અને અનુપાલન (અંગ્રેજી)','એમ્બેડ','સાઇટમેપ (અંગ્રેજી)','સંપર્ક (અંગ્રેજી)','જાહેરાત'],
  kn:['ನಮ್ಮ ಬಗ್ಗೆ (ಇಂಗ್ಲಿಷ್)','ವಿಧಾನ (ಇಂಗ್ಲಿಷ್)','ಗೌಪ್ಯತೆ (ಇಂಗ್ಲಿಷ್)','ನಿಯಮಗಳು (ಇಂಗ್ಲಿಷ್)','ಹಕ್ಕುತ್ಯಾಗ (ಇಂಗ್ಲಿಷ್)','ಕಾನೂನು ಮತ್ತು ಅನುಸರಣೆ (ಇಂಗ್ಲಿಷ್)','ಎಂಬೆಡ್','ಸೈಟ್‌ಮ್ಯಾಪ್ (ಇಂಗ್ಲಿಷ್)','ಸಂಪರ್ಕ (ಇಂಗ್ಲಿಷ್)','ಜಾಹೀರಾತು'],
  de:['Über uns (Englisch)','Methodik (Englisch)','Datenschutz (Englisch)','Nutzungsbedingungen (Englisch)','Haftungsausschluss (Englisch)','Recht & Compliance (Englisch)','Einbetten','Sitemap (Englisch)','Kontakt (Englisch)','Werbung'],
  en:['About','Methodology','Privacy','Terms','Disclaimer','Legal & Compliance','Embed','Sitemap','Contact','Advertising'],
  hi:['हमारे बारे में','कार्यप्रणाली','गोपनीयता','नियम','अस्वीकरण','कानूनी एवं अनुपालन','एम्बेड','साइटमैप (अंग्रेज़ी)','संपर्क','विज्ञापन'],
  es:['Acerca de','Metodología','Privacidad','Términos','Aviso legal','Legal y cumplimiento (inglés)','Insertar','Mapa del sitio (inglés)','Contacto','Publicidad'],
  fr:['À propos','Méthodologie','Confidentialité','Conditions','Avertissement','Droit et conformité (anglais)','Intégrer','Plan du site (anglais)','Contact','Publicité'],
  pt:['Sobre','Metodologia','Privacidade','Termos','Aviso legal','Jurídico e conformidade (inglês)','Incorporar','Mapa do site (inglês)','Contato','Publicidade'],
  ar:['من نحن','المنهجية','الخصوصية','الشروط','إخلاء المسؤولية','الشؤون القانونية والامتثال (بالإنجليزية)','تضمين','خريطة الموقع (بالإنجليزية)','اتصل بنا','الإعلانات'],
  id:['Tentang','Metodologi','Privasi','Ketentuan','Penafian','Hukum & Kepatuhan (Inggris)','Sematkan','Peta situs (Inggris)','Kontak','Iklan'],
  bn:['পরিচিতি','পদ্ধতি','গোপনীয়তা','শর্তাবলি','দায় অস্বীকার','আইন ও সম্মতি (ইংরেজি)','এম্বেড','সাইটম্যাপ (ইংরেজি)','যোগাযোগ','বিজ্ঞাপন'],
  ta:['எங்களைப் பற்றி','முறை','தனியுரிமை','விதிமுறைகள்','மறுப்பு','சட்டம் மற்றும் இணக்கம் (ஆங்கிலம்)','உட்பொதி','தள வரைபடம் (ஆங்கிலம்)','தொடர்பு','விளம்பரம்'],
  mr:['आमच्याबद्दल (इंग्रजी)','कार्यपद्धती (इंग्रजी)','गोपनीयता (इंग्रजी)','अटी (इंग्रजी)','अस्वीकरण (इंग्रजी)','कायदा व अनुपालन (इंग्रजी)','एम्बेड (इंग्रजी)','साइटमॅप (इंग्रजी)','संपर्क (इंग्रजी)','जाहिरात (इंग्रजी)'],
  ja:['サイトについて（英語）','計算方法（英語）','プライバシー（英語）','利用規約（英語）','免責事項（英語）','法務・コンプライアンス（英語）','埋め込み','サイトマップ（英語）','お問い合わせ（英語）','広告'],
  ru:['О проекте (англ.)','Методология (англ.)','Конфиденциальность (англ.)','Условия (англ.)','Отказ от ответственности (англ.)','Право и соответствие (англ.)','Встроить','Контакты (англ.)','Карта сайта (англ.)','Реклама'],
  vi:['Giới thiệu (tiếng Anh)','Phương pháp (tiếng Anh)','Quyền riêng tư (tiếng Anh)','Điều khoản (tiếng Anh)','Tuyên bố miễn trừ (tiếng Anh)','Pháp lý & tuân thủ (tiếng Anh)','Nhúng','Sơ đồ trang (tiếng Anh)','Liên hệ (tiếng Anh)','Quảng cáo'],
  te:['మా గురించి (ఆంగ్లం)','పద్ధతి (ఆంగ్లం)','గోప్యత (ఆంగ్లం)','నిబంధనలు (ఆంగ్లం)','నిరాకరణ (ఆంగ్లం)','చట్టపరమైన సమాచారం (ఆంగ్లం)','పొందుపరచు','సైట్‌మ్యాప్ (ఆంగ్లం)','సంప్రదించండి (ఆంగ్లం)','ప్రకటనలు'],
  zh:['关于我们','计算方法','隐私政策','使用条款','免责声明','法律与合规','嵌入','网站地图','联系我们','广告'],
  ur:['ہمارے بارے میں','طریقۂ کار','رازداری','شرائط','دستبرداری','قانونی اور تعمیل','ایمبیڈ','سائٹ میپ','رابطہ','اشتہارات'],
  tr:['Hakkımızda','Yöntem','Gizlilik','Koşullar','Sorumluluk Reddi','Hukuk ve Uyumluluk','Yerleştir','Site Haritası','İletişim','Reklam'],
  it:['Chi siamo','Metodo','Privacy','Termini','Esclusione di responsabilità','Note legali e conformità','Incorpora','Mappa del sito','Contatti','Pubblicità'],
  ko:['소개','산정 방법','개인정보 처리방침','이용약관','면책 조항','법률 및 규정 준수','퍼가기','사이트맵','문의','광고'],
};
// Some locale homepages exist even when their policy pages remain English. Never let a
// missing translation map abort the shared footer; use the complete English label set
// and keep every legal/trust destination visible instead of falling back to legacy markup.
const footerLabelSet=(footerLabels[currentLocale]||footerLabels.en).slice();
const footerExtras={
  hi:['कुकी नीति','एफिलिएट प्रकटीकरण','DMCA / कॉपीराइट'],
  bn:['কুকি নীতি','অ্যাফিলিয়েট প্রকাশ','DMCA / কপিরাইট'],
  ta:['குக்கீ கொள்கை','இணைப்பு வெளிப்படுத்தல்','DMCA / பதிப்புரிமை'],
  te:['కుకీ విధానం','అఫిలియేట్ ప్రకటన','DMCA / కాపీరైట్'],
  mr:['कुकी धोरण','अॅफिलिएट प्रकटीकरण','DMCA / कॉपीराइट'],
  gu:['કૂકી નીતિ','એફિલિએટ જાહેરખબર','DMCA / કૉપિરાઇટ'],
  kn:['ಕುಕಿ ನೀತಿ','ಅಫಿಲಿಯೇಟ್ ಬಹಿರಂಗಪಡಿಸುವಿಕೆ','DMCA / ಕೃತಿಸ್ವಾಮ್ಯ'],
  ar:['سياسة ملفات الارتباط','إفصاح الشراكة','DMCA / حقوق الطبع'],
  es:['Política de cookies','Divulgación de afiliados','DMCA / derechos de autor'],
  fr:['Politique des cookies','Divulgation des affiliations','DMCA / droit d’auteur'],
  de:['Cookie-Richtlinie','Affiliate-Hinweis','DMCA / Urheberrecht'],
  pt:['Política de cookies','Divulgação de afiliados','DMCA / direitos autorais'],
  id:['Kebijakan Cookie','Pengungkapan Afiliasi','DMCA / Hak Cipta'],
  ru:['Политика файлов cookie','Раскрытие партнёрских ссылок','DMCA / авторские права'],
  ja:['Cookieポリシー','アフィリエイト開示','DMCA / 著作権'],
  zh:['Cookie 政策','联盟披露','DMCA / 版权'],
  ur:['کوکی پالیسی','افیلی ایٹ انکشاف','DMCA / کاپی رائٹ']
};
footerLabelSet.push(...(footerExtras[currentLocale]||['Cookie Policy','Affiliate Disclosure','DMCA / Copyright']));
footerLabelSet.splice(2,0,'Editorial Policy');
footerLabelSet.splice(8,0,'Developer Guide');
const footerPaths=[currentLocale==='hi'?'/hi/about.html':r+'about.html',currentLocale==='hi'?'/hi/methodology.html':r+'methodology.html',r+'privacy.html',r+'terms.html',r+'disclaimer.html','/calculator/legal-compliance.html','/embed/','/sitemap.html',currentLocale==='hi'?'/hi/contact.html':r+'contact.html','/calculator/advertise.html','/calculator/cookies.html','/affiliate-disclosure.html','/dmca.html'];
footerPaths.splice(2,0,'/calculator/editorial-policy.html');
footerPaths.splice(8,0,'/developers/');
footerLabelSet.push('News');
footerPaths.push('/news/');
const googleFavoritesHref='https://www.google.com/preferences/favorites?q=https://friendlycalculator.in';
const googleFavoritesLabel=({
  en:'Add Friendly Calculator to Google Favorites',
  hi:'Friendly Calculator को Google Favorites में जोड़ें',
  es:'Añadir Friendly Calculator a Favoritos de Google',
  fr:'Ajouter Friendly Calculator aux favoris Google',
  pt:'Adicionar Friendly Calculator aos Favoritos do Google',
  ar:'أضف Friendly Calculator إلى مفضلات Google',
  id:'Tambahkan Friendly Calculator ke Favorit Google',
  bn:'Friendly Calculator-কে Google Favorites-এ যোগ করুন',
  ta:'Friendly Calculator-ஐ Google Favorites-ல் சேர்க்கவும்',
  mr:'Friendly Calculator ला Google Favorites मध्ये जोडा',
  vi:'Thêm Friendly Calculator vào mục Yêu thích của Google',
  te:'Friendly Calculatorని Google Favoritesలో చేర్చండి',
  zh:'将 Friendly Calculator 添加到 Google 收藏夹',
  ur:'Friendly Calculator کو Google Favorites میں شامل کریں',
  tr:'Friendly Calculator’ı Google Favoriler’e ekle',
  it:'Aggiungi Friendly Calculator ai Preferiti di Google',
  ko:'Friendly Calculator를 Google 즐겨찾기에 추가'
}[currentLocale]||'Add Friendly Calculator to Google Favorites');
footerLabelSet.push(googleFavoritesLabel);
footerPaths.push(googleFavoritesHref);
const footerLinks=footerLabelSet.map((label,index)=>[label,footerPaths[index]]);
if(footerLinks.length!==footerPaths.length)throw new Error('Footer labels and destinations must stay aligned.');
const f=document.createElement('footer');f.className='fc-global-footer';
f.innerHTML=`<div class="fc-global-footer-inner"><div class="fc-footer-top"><div class="fc-footer-intro"><img class="fc-footer-mark" src="/assets/friendly-calculator-logo.svg" width="42" height="42" alt="Friendly Calculator logo" loading="lazy" decoding="async"><div><strong>FRIENDLY <b>CALCULATOR</b><sup>®</sup></strong><small>${({en:'Practical tools for everyday calculations.',hi:'रोज़मर्रा की गणनाओं के लिए उपयोगी टूल।',es:'Herramientas prácticas para cálculos cotidianos.',fr:'Des outils pratiques pour les calculs quotidiens.',pt:'Ferramentas práticas para cálculos do dia a dia.',ar:'أدوات عملية للحسابات اليومية.',id:'Alat praktis untuk perhitungan sehari-hari.',bn:'দৈনন্দিন হিসাবের জন্য ব্যবহারিক টুল।',ta:'அன்றாடக் கணக்குகளுக்கான பயனுள்ள கருவிகள்.',mr:'दैनंदिन गणनांसाठी उपयुक्त साधने.',vi:'Công cụ hữu ích cho các phép tính hằng ngày.',te:'రోజువారీ లెక్కల కోసం ఉపయోగకరమైన సాధనాలు.',zh:'日常计算的实用工具。',ur:'روزمرہ حساب کے لیے مفید ٹولز۔',tr:'Günlük hesaplamalar için pratik araçlar.',it:'Strumenti pratici per i calcoli quotidiani.',ko:'일상 계산을 위한 실용적인 도구.'}[currentLocale]||'Practical tools for everyday calculations.')}</small></div></div><nav class="fc-global-footer-links" aria-label="Footer navigation">${footerLinks.map(([n,u])=>'<a href="'+u+'"'+(p===u?' aria-current="page"':'')+'>'+n+'</a>').join('')}</nav><nav class="fc-social-links" aria-label="Social media and contact"><a class="fc-social-link" href="https://www.instagram.com/avnish_ahirwar" target="_blank" rel="noopener noreferrer" aria-label="Instagram" title="Instagram"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg></a><a class="fc-social-link" href="https://www.linkedin.com/in/avnishahirwar415" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" title="LinkedIn"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="currentColor"><path d="M5.2 3.5a2.1 2.1 0 1 0 0 4.2 2.1 2.1 0 0 0 0-4.2ZM3.4 9h3.6v11.5H3.4zM9.1 9h3.4v1.6h.1a3.7 3.7 0 0 1 3.3-1.8c3.5 0 4.2 2.3 4.2 5.2v6.5h-3.6v-5.8c0-1.4 0-3.2-2-3.2s-2.2 1.5-2.2 3.1v5.9H9.1z"/></svg></a><a class="fc-social-link" href="mailto:avnishahirwar415@gmail.com" aria-label="Email" title="Email"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg></a></nav></div><div class="fc-footer-bottom"><small>© 2026 Friendly Calculator. All rights reserved.</small><div><span>Built by Avnish Ahirwar</span><span>Free Online Calculators for Everyone</span></div></div></div>`
// Consolidate every legacy or nested footer into one direct child of body.
const preservedFooterLinks=[];
const isFooterSocialLink=link=>{
  const href=(link.getAttribute('href')||'').trim().toLowerCase();
  const label=(link.getAttribute('aria-label')||link.getAttribute('title')||link.textContent||'').trim().toLowerCase();
  return /instagram\.com|linkedin\.com|mailto:/.test(href) ||
    /^(instagram|linkedin|email)$/.test(label);
};
document.querySelectorAll('footer').forEach(oldFooter=>{
  oldFooter.querySelectorAll('a[href]').forEach(link=>{
    const href=link.getAttribute('href');
    // Social/contact destinations already have one dedicated icon row in the shared Footer.
    if(href&&!isAdminRouteLink(link)&&!isFooterSocialLink(link)&&!isFooterDirectoryLink(link)&&!isHeaderOnlyCategoryLink(link)&&!preservedFooterLinks.some(item=>item.getAttribute('href')===href))preservedFooterLinks.push(link.cloneNode(true));
  });
});
const canonicalFooterNav=f.querySelector('.fc-global-footer-links');
preservedFooterLinks.forEach(link=>{
  const href=link.getAttribute('href');
  if(href&&!Array.from(canonicalFooterNav.querySelectorAll('a[href]')).some(existing=>existing.getAttribute('href')===href))canonicalFooterNav.appendChild(link);
});
document.querySelectorAll('footer').forEach(oldFooter=>oldFooter.remove());
document.body.appendChild(f);
  // Highlight only the current destination in each navigation region. The URL,
// not hover/focus state, determines the persistent active item.
const normalizePath=path=>path==='/'?'/':path.replace(/\/+$/,'')+'/';
const currentPath=normalizePath(location.pathname);
const markCurrentNavigation=navElement=>{
  if(!navElement)return;
  const items=[...navElement.querySelectorAll('a[href]')];
  items.forEach(link=>link.removeAttribute('aria-current'));
  const current=items.find(link=>{
    try{return normalizePath(new URL(link.getAttribute('href'),location.origin).pathname)===currentPath;}
    catch(_){return false;}
  });
  if(current)current.setAttribute('aria-current','page');
};
markCurrentNavigation(activeHeader.querySelector('#fc-primary-navigation'));
markCurrentNavigation(f.querySelector('.fc-global-footer-links'));markCurrentNavigation(f.querySelector('.fc-footer-category-links'));
const mountSharedInstallUi=()=>ensurePwaInstallUi();
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mountSharedInstallUi,{once:true});
else ensurePwaInstallUi();

// Financial/YMYL transparency: make authorship, update date, limitations and primary sources visible.
// Do not imply independent professional review or regulated credentials that have not been verified.
(function addFinancialEditorialDisclosure(){
  if(!main||!p.includes('/calculators/')||!p.endsWith('.html'))return;
  const slug=p.split('/').pop().replace(/\.html$/,'').toLowerCase();
  const financial=/(tax|gst|salary|loan|emi|sip|fd-|rd-|ppf|nps|epf|pf-|hra|gratuity|interest|investment|saving|pension|scheme|kisan|pmay|mudra|credit|mortgage|capital-gain|dividend|cagr|roi|inflation|portfolio|fire|annuity|scss|nsc|kvp|ssy|apy|insurance|budget|debt|cash-flow|profit|invoice|business|crop-cost|livestock-cost|sales-tax|reverse-charge)/i.test(slug);
  if(!financial||main.querySelector('.fc-financial-editorial'))return;
  const official=[
    ['Income Tax Department','https://www.incometax.gov.in/'],
    ['GST Portal','https://www.gst.gov.in/'],
    ['RBI','https://www.rbi.org.in/'],
    ['SEBI Investor','https://investor.sebi.gov.in/'],
    ['AMFI','https://www.amfiindia.com/'],
    ['PFRDA','https://www.pfrda.org.in/'],
    ['EPFO','https://www.epfindia.gov.in/'],
    ['Department of Economic Affairs — Small Savings','https://dea.gov.in/'],
    ['National Portal of India — Government Schemes','https://www.myscheme.gov.in/'],
    ['Ministry of Labour & Employment','https://labour.gov.in/'],
    ['NABARD','https://www.nabard.org/'],
    ['CBIC','https://www.cbic.gov.in/']
  ];
  let relevant=official.filter(([name])=>{
    if(/gst|invoice|reverse-charge|sales-tax/.test(slug))return ['GST Portal','CBIC'].includes(name);
    if(/income-tax|advance-tax|tds|hra|capital-gain|freelancer-tax|professional-tax/.test(slug))return ['Income Tax Department'].includes(name);
    if(/salary|ctc|gratuity|epf|pf-|pension|first-job|job-change/.test(slug))return ['Income Tax Department','EPFO','Ministry of Labour & Employment'].includes(name);
    if(/loan|emi|mortgage|credit|interest-rate|balance-transfer|mudra|kcc/.test(slug))return ['RBI','NABARD','National Portal of India — Government Schemes'].includes(name);
    if(/ppf|fd-|rd-|nps|sip|investment|mutual-fund|portfolio|dividend|cagr|return|scss|nsc|kvp|ssy|apy|savings|inflation|fire|annuity/.test(slug))return ['SEBI Investor','AMFI','PFRDA','Department of Economic Affairs — Small Savings','RBI'].includes(name);
    if(/kisan|pmay|scheme/.test(slug))return ['National Portal of India — Government Schemes','NABARD'].includes(name);
    return ['RBI','Income Tax Department','SEBI Investor'].includes(name);
  });
  const box=document.createElement('section');box.className='fc-financial-editorial';
  box.setAttribute('aria-label','Financial calculator editorial and source information');
  box.innerHTML='<h2>Editorial, calculation and source information</h2><p><strong>Author and publisher:</strong> Avnish Ahirwar — Founder and Editor, Friendly Calculator. The byline identifies editorial responsibility; it does not represent a chartered accountant, tax practitioner, lawyer, lender, or SEBI-registered investment adviser qualification. No independent professional review is claimed unless a page explicitly names a verified reviewer.</p><p><strong>Editorial disclosure updated:</strong> 14 November 2026. This is the date of this shared transparency notice, not a claim that every calculator’s formula, rate or rule was individually revalidated on this date. Check any page-specific review date and its linked primary source.</p><p><strong>Formula and assumptions:</strong> Review the page-specific “Formula”, “How this calculator works”, “Assumptions” and “Worked example” sections before using a result. Inputs, timing, rounding and exclusions differ by calculator. If the page does not state a material assumption or reproducible example, treat the result as incomplete and verify with the official provider.</p><p><strong>Important:</strong> Results are estimates for general education only. This is not financial, investment, tax, legal, accounting or lending advice, and it is not an offer, eligibility decision or guarantee. Confirm current rules, rates and terms for your circumstances with official sources and, where appropriate, a qualified professional.</p>';
  const sourceTitle=document.createElement('p');sourceTitle.innerHTML='<strong>Official references (check the source relevant to this calculator):</strong> ';
  relevant.forEach(([label,url],index)=>{if(index)sourceTitle.append(' · ');const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=label;sourceTitle.append(a);});
  box.append(sourceTitle);
  const policy=document.createElement('p');policy.innerHTML='<a href="/calculator/editorial-policy.html">Editorial Policy, Sources and Corrections</a> · <a href="/calculator/methodology.html">Calculation Methodology</a> · <a href="/calculator/about.html">Author information</a>';
  box.append(policy);
  const style=document.createElement('style');style.dataset.fcFinancialEditorial='true';style.textContent='.fc-financial-editorial{background:#fff;border:1px solid #dfe5eb;border-left:4px solid #d8bd82;border-radius:12px;padding:18px;margin:20px 0;color:#26384a;font-size:.94rem}.fc-financial-editorial h2{margin:0 0 10px;font-size:1.15rem}.fc-financial-editorial p{margin:9px 0}.fc-financial-editorial a{color:#174d79;text-underline-offset:2px}';
  document.head.append(style);
  const anchor=[...main.querySelectorAll('h2')].find(h=>/related calculators|related tools|frequently asked questions/i.test(h.textContent||''));
  if(anchor&&anchor.closest('section'))anchor.closest('section').before(box);else main.append(box);
})();
const buildLocaleTarget=next=>{
  // Preserve the current page path when an equivalent translation exists.
  // Special English/Hindi pages use their established route aliases.
  // Locale-specific route aliases are not assumed; test the equivalent URL below.
  const normalizedPath=currentLocale==='en'?p:p.replace(new RegExp('^\\/(?:'+localeCodes.join('|')+')(?=\\/)'),'');
  if(next==='en')return normalizedPath==='/index.html'?'/':normalizedPath;
  if(normalizedPath==='/'||normalizedPath==='/index.html')return localeHome[next];
  return '/'+next+(normalizedPath.startsWith('/')?normalizedPath:'/'+normalizedPath);
};
const languageSelect=document.getElementById('fc-language-select');
if(languageSelect){
  languageSelect.addEventListener('change',()=>{
    const next=languageSelect.value;
    if(!localeHome[next])return;
    try{localStorage.setItem('fc-language-preference',next);localStorage.setItem('fc-language-source','manual');document.cookie='fc-language-preference='+encodeURIComponent(next)+'; Max-Age=31536000; Path=/; SameSite=Lax'}catch(_){}
    if(next===currentLocale)return;
    const target=buildLocaleTarget(next);
    const englishPath=currentLocale==='en'?p:p.replace(new RegExp('^\\/(?:'+localeCodes.join('|')+')(?=\\/)'),'');
    // Use GET for static hosts/CDNs that do not implement HEAD consistently.
    // Cancel the body as soon as headers arrive to avoid downloading the full page twice.
    const fallbackToEnglishPage=()=>{
      const fallback=new URL(englishPath,location.origin);
      const query=new URLSearchParams(location.search);
      query.delete('lang');query.set('lang',next);
      fallback.search=query.toString();
      try{sessionStorage.setItem('fc-language-notice',(localeNames[next]||next)+' translation is not available for this page yet. The page is shown in English with the selected-language navigation.')}catch(_){}
      location.href=fallback.pathname+(fallback.search||'')+(fallback.hash||'');
    };
    fetch(target,{method:'GET',cache:'no-store',credentials:'same-origin'}).then(response=>{
      if(response.ok){response.body?.cancel();location.href=target;return;}
      response.body?.cancel();fallbackToEnglishPage();
    }).catch(fallbackToEnglishPage);
  });
}
// Keep the visible selector synchronized with the canonical 50-language catalogue.
fetch('/config/language-catalogue.json?v=20261125-1',{cache:'no-store',credentials:'same-origin'})
  .then(response=>response.ok?response.json():null)
  .then(catalogue=>{
    if(!catalogue||!Array.isArray(catalogue.locales))return;
    const select=document.getElementById('fc-language-select');
    if(!select)return;
    const fragment=document.createDocumentFragment();
    catalogue.locales.forEach(locale=>{
      if(!locale||typeof locale.code!=='string'||typeof locale.nativeName!=='string')return;
      const option=document.createElement('option');
      option.value=locale.code;
      option.textContent=locale.nativeName+(locale.status==='available'?'':' — Coming soon');
      option.disabled=locale.status!=='available';
      fragment.appendChild(option);
    });
    if(fragment.childNodes.length!==catalogue.total)return;
    select.replaceChildren(fragment);
    select.value=currentLocale;
  }).catch(()=>{});
try{
  const notice=sessionStorage.getItem('fc-language-notice');
  if(notice){sessionStorage.removeItem('fc-language-notice');const n=document.createElement('p');n.className='fc-language-notice';n.setAttribute('role','status');n.textContent=notice;const target=document.querySelector('main')||document.body;target.prepend(n);}
}catch(_){}
document.querySelectorAll('a[href="/#tools"],a[href="/#calculators"],a[href="/#contact"],a[href="#tools"],a[href="#calculators"]').forEach(a=>a.href=/contact/.test(a.getAttribute('href'))?r+'contact.html':r+'site-directory.html');
if(isCalculatorRoute){
  const getLocalCalculatorTarget=()=>document.getElementById('sip-tool')||document.getElementById('live-page-calculator')||document.querySelector('main form,main input,main select,main button')?.closest('section');
  const localTarget=getLocalCalculatorTarget();
  document.querySelectorAll('a[href^="/#calc-"],a[href^="https://friendlycalculator.in/#calc-"]').forEach(a=>{
    if(localTarget){if(!localTarget.id)localTarget.id='fc-calculator';a.href='#'+localTarget.id;}
  });
  document.addEventListener('click',event=>{
    const anchor=event.target.closest('a[href]');
    if(!anchor)return;
    let destination;try{destination=new URL(anchor.href,location.href)}catch(_){return}
    if(destination.origin!==location.origin||destination.pathname!=='/'||!destination.hash.startsWith('#calc-'))return;
    const target=getLocalCalculatorTarget();
    if(!target)return;
    event.preventDefault();
    if(!target.id)target.id='fc-calculator';
    target.scrollIntoView({behavior:'smooth',block:'start'});
    history.replaceState(null,'','#'+target.id);
  });
  if(!document.getElementById('fc-calculator-disclaimer')){
    const disclaimer=document.createElement('aside');
    disclaimer.id='fc-calculator-disclaimer';
    disclaimer.className='fc-calculator-disclaimer';
    disclaimer.setAttribute('role','note');
    disclaimer.textContent='Calculators on the site provide illustrations based on user inputs and are not financial, tax, or investment advice.';
    const disclaimerTarget=localTarget||main;
    if(disclaimerTarget)disclaimerTarget.insertAdjacentElement('afterend',disclaimer);
  }
}
document.querySelectorAll('.ad-slot,.ad-break,.ad,.ad-placeholder,.adsense-placeholder,.advertisement,.ad-container,[data-ad-slot],[aria-label="Advertisement space"]').forEach(e=>e.remove());
if(p.startsWith('/calculators/')){
const genericFaqs=new Set(['how accurate is this calculator?','does this replace professional advice?']);
document.querySelectorAll('.faq').forEach(section=>{
  section.querySelectorAll('details').forEach(item=>{
    const question=(item.querySelector('summary')?.textContent||'').trim().toLowerCase();
    if(genericFaqs.has(question))item.remove();
  });
  if(!section.querySelector('details'))section.remove();
});
document.querySelectorAll('script[type="application/ld+json"]').forEach(script=>{
  try{
    const data=JSON.parse(script.textContent);
    if(data['@type']==='FAQPage'&&Array.isArray(data.mainEntity)){
      data.mainEntity=data.mainEntity.filter(item=>!genericFaqs.has(String(item.name||'').trim().toLowerCase()));
      if(data.mainEntity.length)script.textContent=JSON.stringify(data);else script.remove();
    }
  }catch(_){}
});
document.querySelectorAll('h2').forEach(heading=>{
  if(!/how to use/i.test(heading.textContent||''))return;
  const list=heading.nextElementSibling;
  if(!list||list.tagName!=='OL')return;
  const existing=[...list.children];
  if(existing.length===1){
    const raw=(existing[0].textContent||'').trim();
    const markers=[...raw.matchAll(/(?:^| )([0-9]{1,2})[.] +/g)];
    if(markers.length>=2&&markers[0][1]==='1'&&markers.every((m,i)=>Number(m[1])===i+1)){
      const parts=raw.split(/(?:^| )[0-9]{1,2}[.] +/g).filter(Boolean);
      list.replaceChildren(...parts.map(part=>{const li=document.createElement('li');li.textContent=part.trim();return li;}));
    }
  }
  [...list.children].forEach(item=>{
    let value=(item.textContent||'').trim().replace(/^[0-9]{1,2}[.] +/,'');
    if(!value)return;
    if(!/^(enter|choose|select|set|review|compare|press|click|calculate|read|check|use|provide|add|subtract|type|pick|open|adjust|confirm|start|measure)/i.test(value)){
      value=/^(assumed|annual|expected|interest|return|rate|investment|loan|principal|period|tenure|duration|amount|height|weight|unit|date|time|quantity|price|fuel|distance|working|number|monthly|yearly|total)/i.test(value)?'Enter the '+value:'Enter '+value;
    }
    value=value.charAt(0).toUpperCase()+value.slice(1).replace(/[. ]+$/,'')+'.';
    item.textContent=value;
  });
});
document.querySelectorAll('p').forEach(e=>{const t=(e.textContent||'').trim();if(t.startsWith('Results are estimates based on entered values and assumptions. They are not professional advice.'))e.remove()});
document.querySelectorAll('p').forEach(e=>{if((e.textContent||'').trim().toLowerCase().startsWith('open the interactive calculator'))e.remove()});
}
document.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(!button||!isCalculatorRoute)return;
  const label=(button.textContent||'').trim();
  const isCalculate=/calculate/i.test(label)||(p.endsWith('/basic-calculator.html')&&label==='=');
  if(!isCalculate||typeof window.gtag!=='function')return;
  const calculatorEvent={
    calculator_name:(document.querySelector('h1')?.textContent||'Calculator').trim(),
    calculator_path:p,
    control_label:label
  };
  if(window.__fcAnalyticsCategory){
    calculatorEvent.calculator_category=window.__fcAnalyticsCategory;
    calculatorEvent.calculator_group=window.__fcAnalyticsGroup||'uncategorized';
  }
  window.gtag('event','calculator_calculate',calculatorEvent);
});
document.addEventListener('change',event=>{
  const field=event.target;
  if(!field||field.id!=='calculatorSearch'||!field.value.trim()||typeof window.gtag!=='function')return;
  const count=Number((document.getElementById('searchCount')?.textContent||'').match(/\d+/)?.[0]||0);
  window.gtag('event','calculator_search',{
    search_term_length:field.value.trim().length,
    results_count:count
  });
});

// Give visitors simple, non-intrusive ways to share useful calculator pages.
if(isCalculatorRoute&&main&&!document.querySelector('.fc-share-panel')){
  const shareUrl=location.href.split('#')[0];
  const shareTitle=(document.querySelector('h1')?.textContent||document.title||'Friendly Calculator').trim();
  const encodedUrl=encodeURIComponent(shareUrl);
  const encodedText=encodeURIComponent(shareTitle+' — Friendly Calculator');
  const shareItems=[
    ['WhatsApp','https://wa.me/?text='+encodedText+'%20'+encodedUrl],
    ['Facebook','https://www.facebook.com/sharer/sharer.php?u='+encodedUrl],
    ['X','https://twitter.com/intent/tweet?text='+encodedText+'&url='+encodedUrl],
    ['Telegram','https://t.me/share/url?url='+encodedUrl+'&text='+encodedText],
    ['LinkedIn','https://www.linkedin.com/sharing/share-offsite/?url='+encodedUrl],
    ['Pinterest','https://pinterest.com/pin/create/button/?url='+encodedUrl+'&description='+encodedText],
    ['Reddit','https://www.reddit.com/submit?url='+encodedUrl+'&title='+encodedText],
    ['Email','mailto:?subject='+encodedText+'&body='+encodedUrl]
  ];
  const panel=document.createElement('section');
  panel.className='fc-share-panel';
  panel.setAttribute('aria-label','Share this calculator');
  const heading=document.createElement('h2');heading.textContent='Share this calculator';
  const intro=document.createElement('p');intro.textContent='Found this tool useful? Share the calculator page with someone who may need it.';
  const actions=document.createElement('div');actions.className='fc-share-actions';
  shareItems.forEach(([label,href])=>{
    const a=document.createElement('a');a.className='fc-share-link';a.href=href;a.textContent=label;a.setAttribute('aria-label',label+' — share this calculator');
    if(!href.startsWith('mailto:')){a.target='_blank';a.rel='noopener noreferrer'}
    a.addEventListener('click',()=>{if(typeof window.gtag==='function')window.gtag('event','share_click',{method:label,content_type:'calculator',item_id:p})});
    actions.append(a);
  });
  const copy=document.createElement('button');copy.className='fc-share-copy';copy.type='button';copy.textContent='Copy link';copy.setAttribute('aria-label','Copy calculator link');
  copy.addEventListener('click',async()=>{
    try{await navigator.clipboard.writeText(shareUrl);copy.textContent='Link copied';if(typeof window.gtag==='function')window.gtag('event','share_click',{method:'copy_link',content_type:'calculator',item_id:p});}
    catch(_){copy.textContent='Copy unavailable';}
  });
  actions.append(copy);panel.append(heading,intro,actions);main.append(panel);
}


// Shared calculator enhancements: export, embed attribution, what-if controls and related links.
if(isCalculatorRoute&&main){
  if(!document.querySelector('style[data-fc-tools]')){
    const style=document.createElement('style');style.dataset.fcTools='1';
    style.textContent='.fc-export-panel,.fc-related-tools,.fc-whatif-panel,.fc-scenario-panel{background:#fff;border:1px solid #dfe5eb;border-radius:12px;padding:18px;margin:18px 0}.fc-tool-actions{display:flex;gap:9px;flex-wrap:wrap;margin:12px 0}.fc-tool-actions button{border:0;border-radius:8px;background:#101c2c;color:#fff;padding:10px 14px;font:inherit;font-weight:700;cursor:pointer}.fc-export-panel textarea{width:100%;min-height:88px;padding:10px;border:1px solid #bdc8d2;border-radius:8px;font:12px/1.5 ui-monospace,monospace}.fc-whatif-panel input[type=range]{width:100%}.fc-live-chart{margin:14px 0}.fc-live-row{margin:10px 0}.fc-live-row small{display:block;margin-bottom:4px;color:#526273}.fc-live-track{height:12px;background:#e8edf2;border-radius:20px;overflow:hidden}.fc-live-bar{height:100%;background:#385a7b;border-radius:20px}.fc-scenario-list{display:grid;gap:10px}.fc-scenario-card{border:1px solid #dfe5eb;border-radius:8px;padding:12px;margin:10px 0}.fc-scenario-card p{overflow-wrap:anywhere}.fc-scenario-comparison{max-width:100%;overflow-x:auto}.fc-scenario-table{width:100%;border-collapse:collapse;min-width:520px}.fc-scenario-table th,.fc-scenario-table td{padding:9px;border-bottom:1px solid #dfe5eb;text-align:left;vertical-align:top}.fc-scenario-table th{background:#f3f6f8}';
    document.head.appendChild(style);
  }
  if(!main.querySelector('#printResult')&&!main.querySelector('.fc-export-panel')){
    const panel=document.createElement('section');panel.className='fc-export-panel';
    const h=document.createElement('h2');h.textContent='Export and embed this calculator';
    const intro=document.createElement('p');intro.textContent='Copy, share, print or download your calculated result. Screenshots are allowed. Please retain the Friendly Calculator attribution when sharing results.';
    const actions=document.createElement('div');actions.className='fc-tool-actions';
    const resultNode=()=>main.querySelector('#live-page-calculator [aria-live="polite"],#extraResult,.results,.result,[aria-live="polite"],#result,#resultBox,.calculator-result,.result-box,.output');
    const resultText=()=>{const node=resultNode();const value=(node?.innerText||'').trim();return value||'No calculated result is available yet. Enter values and calculate first.';};
    const copyText=async value=>{
      try{await navigator.clipboard.writeText(value);return true;}catch(_){
        const field=document.createElement('textarea');field.value=value;field.setAttribute('readonly','');field.style.position='fixed';field.style.opacity='0';document.body.appendChild(field);field.select();
        let copied=false;try{copied=document.execCommand('copy')}catch(__){}field.remove();return copied;
      }
    };
    const copyResult=document.createElement('button');copyResult.type='button';copyResult.textContent='Copy Result';
    copyResult.addEventListener('click',async()=>{const text=resultText();if(text.startsWith('No calculated result')){copyResult.textContent='Calculate first';return;}const ok=await copyText((main.querySelector('h1')?.textContent||document.title).trim()+'\n'+text+'\nSource: '+location.href.split('#')[0]);copyResult.textContent=ok?'Result copied':'Copy unavailable';});
    const shareResult=document.createElement('button');shareResult.type='button';shareResult.textContent='Share Result';
    shareResult.addEventListener('click',async()=>{const text=resultText();if(text.startsWith('No calculated result')){shareResult.textContent='Calculate first';return;}const title=(main.querySelector('h1')?.textContent||document.title).trim();const shareData={title:title+' — Friendly Calculator',text:text+'\nSource: '+location.href.split('#')[0],url:location.href.split('#')[0]};try{if(navigator.share){await navigator.share(shareData);shareResult.textContent='Shared';}else{const ok=await copyText(shareData.title+'\n'+shareData.text);shareResult.textContent=ok?'Share text copied':'Share unavailable';}}catch(error){if(error?.name!=='AbortError')shareResult.textContent='Share unavailable';}});
    const print=document.createElement('button');print.type='button';print.textContent='Print / Save as PDF';print.addEventListener('click',()=>window.print());
    const png=document.createElement('button');png.type='button';png.textContent='Download result image';png.addEventListener('click',()=>{
      const title=(main.querySelector('h1')?.textContent||document.title).trim();
      const result=resultNode();
      const lines=(result?.innerText||'Enter values and calculate to create a result image.').split('\n').map(x=>x.trim()).filter(Boolean).slice(0,12);
      const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=720;const ctx=canvas.getContext('2d');
      ctx.fillStyle='#f4f6f8';ctx.fillRect(0,0,1200,720);ctx.fillStyle='#101c2c';ctx.font='bold 38px Arial';ctx.fillText('Friendly Calculator',64,76);
      ctx.font='bold 28px Arial';ctx.fillText(title.slice(0,58),64,132);ctx.fillStyle='#526273';ctx.font='18px Arial';ctx.fillText('Illustrative result · '+new Date().toLocaleDateString('en-IN'),64,170);
      let y=225;ctx.font='20px Arial';for(const line of lines){if(y>630)break;ctx.fillStyle='#fff';ctx.fillRect(64,y-30,1072,54);ctx.fillStyle='#26384a';ctx.fillText(line.slice(0,90),84,y+5);y+=66;}
      ctx.fillStyle='#526273';ctx.font='15px Arial';ctx.fillText('Check inputs, assumptions and official terms before relying on this estimate.',64,684);
      canvas.toBlob(blob=>{if(!blob)return;const a=document.createElement('a');const url=URL.createObjectURL(blob);a.href=url;a.download='friendly-calculator-result.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);},'image/png');
    });
    actions.append(copyResult,shareResult,print,png);
    const code=document.createElement('textarea');code.readOnly=true;code.setAttribute('aria-label','Calculator embed code');
    const embedUrl=location.origin+'/embed/?src='+encodeURIComponent(p);
    const title=(main.querySelector('h1')?.textContent||'Friendly Calculator').trim();
    code.value='<iframe src="'+embedUrl+'" title="'+title+' — Friendly Calculator" loading="lazy" width="100%" height="760" style="border:0" referrerpolicy="strict-origin-when-cross-origin"></iframe>\n<p>Powered by <a href="https://friendlycalculator.in'+p+'" rel="noopener">Friendly Calculator</a></p>';
    const copy=document.createElement('button');copy.type='button';copy.textContent='Copy embed code';copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(code.value);copy.textContent='Embed code copied';}catch(_){code.focus();code.select();copy.textContent='Select and copy the code';}});
    actions.append(copy);const rights=document.createElement('p');rights.className='fc-content-rights';rights.textContent='© Friendly Calculator. You may save and share your own calculation results with attribution. Republishing website text, design or bulk-copying content without permission is not allowed.';panel.append(h,intro,actions,code,rights);main.append(panel);
  }

  // User-controlled, device-local scenario snapshots and Excel-compatible CSV export.
  // Nothing is stored or transmitted until the visitor explicitly selects Save scenario.
  if(!main.querySelector('.fc-scenario-panel')){
    const scenarioCopy=currentLocale==='hi'?{
      title:'सेव किए गए गणना परिदृश्य',
      description:'अधिकतम 3 परिदृश्य केवल इसी ब्राउज़र और डिवाइस पर सेव होंगे। कोई डेटा Friendly Calculator सर्वर पर अपलोड नहीं होगा।',
      save:'वर्तमान परिदृश्य सेव करें',compare:'सेव किए गए परिदृश्यों की तुलना करें',clear:'सभी परिदृश्य हटाएँ',
      restore:'इनपुट वापस लाएँ',delete:'हटाएँ',csv:'CSV डाउनलोड करें (Excel)',
      saved:'परिदृश्य इसी डिवाइस के ब्राउज़र में सेव हुआ।',deleted:'परिदृश्य इस डिवाइस से हटा दिया गया।',
      cleared:'इस डिवाइस से सभी सेव किए गए परिदृश्य हटा दिए गए।',
      compared:'परिदृश्यों की तुलना हो गई। निष्कर्ष निकालने से पहले मान्यताओं और इकाइयों की जाँच करें।',
      restored:'इनपुट वापस आ गए। यदि कैलकुलेटर अपने आप अपडेट न हो तो Calculate चुनें।',
      enter:'पहले मान दर्ज करें और गणना करें।',maximum:'अधिकतम 3 परिदृश्य सेव हो सकते हैं। नया सेव करने से पहले एक हटाएँ।',
      needTwo:'तुलना के लिए कम-से-कम दो परिदृश्य सेव करें।'
    }:{
      title:'Save and compare scenarios',
      description:'Save up to 3 calculation snapshots on this device. Nothing is uploaded to Friendly Calculator.',
      save:'Save current scenario',compare:'Compare saved scenarios',clear:'Clear saved scenarios',
      restore:'Restore inputs',delete:'Delete',csv:'Download CSV (Excel)',
      saved:'Scenario saved only in this browser on this device.',deleted:'Scenario deleted from this device.',
      cleared:'All saved scenarios cleared from this device.',
      compared:'Saved scenarios compared. Review the assumptions and units before drawing conclusions.',
      restored:'Inputs restored. Select Calculate if this calculator does not update automatically.',
      enter:'Enter values and calculate first.',maximum:'You can save up to 3 scenarios. Delete one before saving another.',
      needTwo:'Save at least two scenarios to compare.'
    };
    const excludedField=/dob|birth|email|phone|mobile|address|password|token|secret|api.?key/i;
    const calculatorControls=()=>{
      const root=main.querySelector('#live-page-calculator,form,[data-fc-native-calculator]')||main;
      return [...root.querySelectorAll('input,select,textarea')].filter(el=>{
        if(el.closest('.fc-export-panel,.fc-scenario-panel'))return false;
        if(['hidden','submit','button','reset','image','file','password','email','tel'].includes((el.type||'').toLowerCase()))return false;
        if(excludedField.test((el.name||'')+' '+(el.id||'')))return false;
        if(['checkbox','radio'].includes((el.type||'').toLowerCase())&&!el.checked)return false;
        return true;
      });
    };
    const fieldLabel=el=>{
      const labels=el.labels?[...el.labels].map(x=>x.textContent.trim()).filter(Boolean):[];
      return labels[0]||el.getAttribute('aria-label')||el.name||el.id||'Input';
    };
    const readInputs=()=>calculatorControls().map(el=>({
      key:el.name||el.id||fieldLabel(el),
      label:fieldLabel(el),
      value:el.type==='checkbox'||el.type==='radio'?(el.checked?'Yes':'No'):String(el.value??'')
    }));
    const csvEscape=value=>'"'+String(value??'').replace(/"/g,'""')+'"';
    const exportCsv=document.createElement('button');
    exportCsv.type='button';exportCsv.textContent=scenarioCopy.csv;
    exportCsv.addEventListener('click',()=>{
      const rows=[['Friendly Calculator — '+(main.querySelector('h1')?.textContent||document.title)],['Page',location.href.split('#')[0]],['Exported',new Date().toISOString()],[],['Type','Name','Value']];
      readInputs().forEach(item=>rows.push(['Input',item.label,item.value]));
      const result=main.querySelector('#live-page-calculator [aria-live="polite"],#extraResult,.results,.result,[aria-live="polite"],#result,#resultBox,.calculator-result,.result-box,.output');
      const resultText=(result?.innerText||'').trim();
      if(resultText)rows.push(['Result','Calculated result',resultText]);
      const outputTables=main.querySelectorAll('#visualReport table,#sipResult table,#extraResult table,#result table,#resultBox table,.calculator-result table,.result-box table,.fc-result-table');
      outputTables.forEach((table,tableIndex)=>{
        [...table.rows].forEach((row,rowIndex)=>{
          const values=[...row.cells].map(cell=>(cell.innerText||cell.textContent||'').trim());
          if(values.length)rows.push(['Output table '+(tableIndex+1),'Row '+(rowIndex+1),...values]);
        });
      });
      const csv='\uFEFF'+rows.map(row=>row.map(csvEscape).join(',')).join('\r\n');
      const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'});
      const url=URL.createObjectURL(blob),a=document.createElement('a');
      a.href=url;a.download='friendly-calculator-result.csv';document.body.appendChild(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
    });
    const exportActions=main.querySelector('.fc-export-panel .fc-tool-actions');
    if(exportActions)exportActions.appendChild(exportCsv);

    const panel=document.createElement('section');panel.className='fc-scenario-panel';
    panel.setAttribute('aria-label','Saved calculation scenarios');
    const heading=document.createElement('h2');heading.textContent=scenarioCopy.title;
    const description=document.createElement('p');
    description.textContent=scenarioCopy.description;
    const actions=document.createElement('div');actions.className='fc-tool-actions';
    const save=document.createElement('button');save.type='button';save.textContent=scenarioCopy.save;
    const compare=document.createElement('button');compare.type='button';compare.textContent=scenarioCopy.compare;
    const clear=document.createElement('button');clear.type='button';clear.textContent=scenarioCopy.clear;
    const status=document.createElement('p');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
    const list=document.createElement('div');list.className='fc-scenario-list';
    const comparison=document.createElement('div');comparison.className='fc-scenario-comparison';
    actions.append(save,compare,clear);panel.append(heading,description,actions,status,list,comparison);main.append(panel);
    const storageKey='fc-scenarios-v1:'+location.pathname;
    const readSaved=()=>{
      try{const value=JSON.parse(localStorage.getItem(storageKey)||'[]');return Array.isArray(value)?value.filter(item=>item&&typeof item==='object'&&Array.isArray(item.inputs)&&item.inputs.every(input=>input&&typeof input.key==='string'&&typeof input.label==='string'&&typeof input.value==='string')).slice(0,3):[];}catch(_){return [];}
    };
    const writeSaved=items=>{
      try{localStorage.setItem(storageKey,JSON.stringify(items.slice(0,3)));return true;}catch(_){status.textContent='Browser storage is unavailable or full. No scenario was saved.';return false;}
    };
    const resultSnapshot=()=>{
      const node=main.querySelector('#live-page-calculator [aria-live="polite"],#extraResult,.results,.result,[aria-live="polite"],#result,#resultBox,.calculator-result,.result-box,.output');
      return (node?.innerText||'').trim();
    };
    const render=()=>{
      const saved=readSaved();list.replaceChildren();comparison.replaceChildren();
      saved.forEach((item,index)=>{
        const card=document.createElement('article');card.className='fc-scenario-card';
        const title=document.createElement('strong');title.textContent=item.name+' · '+new Date(item.savedAt).toLocaleString();
        const result=document.createElement('p');result.textContent=item.result||'No result text was detected when saved.';
        const restore=document.createElement('button');restore.type='button';restore.textContent=scenarioCopy.restore;
        restore.addEventListener('click',()=>{
          const controls=calculatorControls();
          item.inputs.forEach(input=>{
            const control=controls.find(el=>(el.name||el.id||fieldLabel(el))===input.key);
            if(!control)return;
            if(control.type==='checkbox'||control.type==='radio')control.checked=input.value==='Yes';
            else control.value=input.value;
            control.dispatchEvent(new Event('input',{bubbles:true}));
            control.dispatchEvent(new Event('change',{bubbles:true}));
          });
          status.textContent=scenarioCopy.restored;
        });
        const remove=document.createElement('button');remove.type='button';remove.textContent=scenarioCopy.delete;
        remove.addEventListener('click',()=>{const next=readSaved();next.splice(index,1);writeSaved(next);status.textContent=scenarioCopy.deleted;render();});
        const buttons=document.createElement('div');buttons.className='fc-tool-actions';buttons.append(restore,remove);
        card.append(title,result,buttons);list.appendChild(card);
      });
      compare.disabled=saved.length<2;
      clear.disabled=saved.length===0;
    };
    save.addEventListener('click',()=>{
      const inputs=readInputs(),result=resultSnapshot();
      if(!inputs.length&&!result){status.textContent=scenarioCopy.enter;return;}
      const saved=readSaved();
      if(saved.length>=3){status.textContent=scenarioCopy.maximum;return;}
      saved.push({name:'Scenario '+(saved.length+1),savedAt:new Date().toISOString(),inputs,result});
      if(writeSaved(saved)){status.textContent=scenarioCopy.saved;render();}
    });
    compare.addEventListener('click',()=>{
      const saved=readSaved();comparison.replaceChildren();
      if(saved.length<2){status.textContent=scenarioCopy.needTwo;return;}
      const table=document.createElement('table');table.className='fc-scenario-table';
      const head=document.createElement('thead'),headRow=document.createElement('tr');
      ['Input / result',...saved.map(item=>item.name)].forEach(label=>{const th=document.createElement('th');th.scope='col';th.textContent=label;headRow.appendChild(th);});
      head.appendChild(headRow);table.appendChild(head);
      const body=document.createElement('tbody'),keys=[...new Set(saved.flatMap(item=>item.inputs.map(input=>input.key)))];
      keys.forEach(key=>{
        const row=document.createElement('tr'),label=document.createElement('th');label.scope='row';
        const sample=saved.flatMap(item=>item.inputs).find(input=>input.key===key);label.textContent=sample?.label||key;row.appendChild(label);
        saved.forEach(item=>{const cell=document.createElement('td');cell.textContent=item.inputs.find(input=>input.key===key)?.value??'—';row.appendChild(cell);});body.appendChild(row);
      });
      const resultRow=document.createElement('tr'),resultLabel=document.createElement('th');resultLabel.scope='row';resultLabel.textContent='Calculated result';resultRow.appendChild(resultLabel);
      saved.forEach(item=>{const cell=document.createElement('td');cell.textContent=item.result||'—';resultRow.appendChild(cell);});body.appendChild(resultRow);
      table.appendChild(body);comparison.appendChild(table);status.textContent=scenarioCopy.compared;
    });
    clear.addEventListener('click',()=>{
      try{localStorage.removeItem(storageKey);status.textContent=scenarioCopy.cleared;render();}catch(_){status.textContent='Unable to clear browser storage.';}
    });
    render();
  }

  const extraForm=main.querySelector('#extraForm'),extraResult=main.querySelector('#extraResult');
  if(extraForm&&extraResult&&!main.querySelector('.fc-whatif-panel')){
    const numeric=extraForm.querySelector('input[type="number"]');
    if(numeric){
      const current=Number(numeric.value)||100,min=numeric.min!==''?Number(numeric.min):Math.max(0,current*.5),max=numeric.max!==''?Number(numeric.max):Math.max(current*2,current+100);
      if(max>min){
        const panel=document.createElement('section');panel.className='fc-whatif-panel';
        const whatIfText={
          en:{title:'What-if scenario slider',before:'Adjust ',after:' to see how the result changes.'},
          hi:{title:'क्या हो अगर — परिदृश्य स्लाइडर',before:'परिणाम में बदलाव देखने के लिए ',after:' समायोजित करें।'},
          es:{title:'Control deslizante de escenarios',before:'Ajusta ',after:' para ver cómo cambia el resultado.'},
          fr:{title:'Curseur de simulation',before:'Ajustez ',after:' pour voir comment le résultat évolue.'},
          pt:{title:'Controle deslizante de cenários',before:'Ajuste ',after:' para ver como o resultado muda.'},
          ar:{title:'شريط تمرير السيناريو الافتراضي',before:'عدّل ',after:' لمعرفة كيفية تغيّر النتيجة.'},
          id:{title:'Penggeser skenario',before:'Sesuaikan ',after:' untuk melihat perubahan hasil.'},
          bn:{title:'সম্ভাব্য পরিস্থিতির স্লাইডার',before:'ফলাফল কীভাবে বদলায় তা দেখতে ',after:' সমন্বয় করুন।'},
          ta:{title:'மாற்று நிலை ஸ்லைடர்',before:'முடிவு எவ்வாறு மாறுகிறது என்பதைப் பார்க்க ',after:' மாற்றவும்।'}
        }[currentLocale]||{title:'What-if scenario slider',before:'Adjust ',after:' to see how the result changes.'};
        const h=document.createElement('h2');h.textContent=whatIfText.title;
        const label=document.createElement('label');label.textContent=whatIfText.before+(numeric.closest('label')?.querySelector('span')?.textContent||numeric.id||'the first input')+whatIfText.after;
        const range=document.createElement('input');range.type='range';range.min=min;range.max=max;range.step=numeric.step&&numeric.step!=='any'?numeric.step:Math.max((max-min)/100,.01);range.value=Math.max(min,Math.min(max,current));
        const value=document.createElement('output');value.textContent=range.value;
        const chartTitle=document.createElement('h3');chartTitle.textContent=currentLocale==='hi'?'परिणाम का लाइव चार्ट':'Live result chart';
        const chart=document.createElement('div');chart.className='fc-live-chart';chart.setAttribute('aria-live','polite');
        const note=document.createElement('p');note.className='small';note.textContent=currentLocale==='hi'?'बार गणना के संख्यात्मक परिणाम दिखाते हैं; अलग पंक्तियों की इकाइयाँ अलग हो सकती हैं।':'Bars display numeric outputs as shown; units may differ between rows.';
        let syncing=false;
        const draw=()=>{chart.replaceChildren();const rows=[...extraResult.querySelectorAll('.result-row')].map(row=>({label:row.querySelector('span')?.textContent||'',value:row.querySelector('strong')?.textContent||''})).map(x=>({...x,n:Number(x.value.replace(/[^\d.-]/g,''))})).filter(x=>x.label&&Number.isFinite(x.n)&&x.n>=0).slice(0,6);const maxValue=Math.max(1,...rows.map(x=>x.n));rows.forEach(x=>{const row=document.createElement('div');row.className='fc-live-row';const caption=document.createElement('small');caption.textContent=x.label+' · '+x.value;const track=document.createElement('div');track.className='fc-live-track';const bar=document.createElement('div');bar.className='fc-live-bar';bar.style.width=Math.max(1,x.n/maxValue*100)+'%';track.append(bar);row.append(caption,track);chart.append(row);});};
        range.addEventListener('input',()=>{syncing=true;numeric.value=range.value;value.textContent=range.value;syncing=false;extraForm.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));});
        extraForm.addEventListener('input',()=>{if(!syncing){const n=Number(numeric.value);if(Number.isFinite(n)){range.value=Math.max(min,Math.min(max,n));value.textContent=n;}extraForm.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));}});
        extraForm.addEventListener('submit',()=>Promise.resolve().then(draw));
        panel.append(h,label,range,value,chartTitle,chart,note);extraResult.parentElement.insertAdjacentElement('afterend',panel);
        draw();
      }
    }
  }
  const relatedMap={
    '/calculators/land-unit-converter-calculator.html':[['Crop Cost & Profit','/calculators/crop-cost-profit-calculator.html'],['Crop Yield & Sale Value','/calculators/crop-yield-sale-value-calculator.html'],['Property Price per Sq Ft','/calculators/property-price-per-sq-ft-calculator.html']],
    '/calculators/crop-cost-profit-calculator.html':[['Land Unit Converter','/calculators/land-unit-converter-calculator.html'],['KCC Interest','/calculators/kcc-interest-calculator.html'],['Crop Yield & Sale Value','/calculators/crop-yield-sale-value-calculator.html']],
    '/calculators/kcc-interest-calculator.html':[['Crop Cost & Profit','/calculators/crop-cost-profit-calculator.html'],['MUDRA Loan EMI','/calculators/mudra-loan-category-emi-calculator.html']],
    '/calculators/livestock-cost-profit-calculator.html':[['Crop Cost & Profit','/calculators/crop-cost-profit-calculator.html'],['Crop Yield & Sale Value','/calculators/crop-yield-sale-value-calculator.html']],
    '/calculators/crop-yield-sale-value-calculator.html':[['Crop Cost & Profit','/calculators/crop-cost-profit-calculator.html'],['Land Unit Converter','/calculators/land-unit-converter-calculator.html']],
    '/calculators/pm-kisan-eligibility-checker.html':[['KCC Interest','/calculators/kcc-interest-calculator.html'],['Crop Cost & Profit','/calculators/crop-cost-profit-calculator.html']],
    '/calculators/ayushman-bharat-eligibility-checker.html':[['MP Ladli Behna Eligibility','/calculators/mp-ladli-behna-eligibility-checker.html'],['PMAY Eligibility','/calculators/pmay-eligibility-checker.html']],
    '/calculators/apy-eligibility-pension-planner.html':[['First Job Salary','/calculators/first-job-salary-calculator.html'],['Salary Calculator','/calculators/salary-calculator.html']],
    '/calculators/pmay-eligibility-checker.html':[['Rent vs Buy Home','/calculators/rent-vs-buy-home-calculator.html'],['Home Loan Eligibility','/calculators/home-loan-eligibility-calculator.html']],
    '/calculators/mudra-loan-category-emi-calculator.html':[['Business Loan EMI','/calculators/business-loan-emi-calculator.html'],['KCC Interest','/calculators/kcc-interest-calculator.html']],
    '/calculators/mp-ladli-behna-eligibility-checker.html':[['APY Pension Planner','/calculators/apy-eligibility-pension-planner.html'],['PMAY Eligibility','/calculators/pmay-eligibility-checker.html']],
    '/calculators/job-change-take-home-salary-calculator.html':[['Salary Calculator','/calculators/salary-calculator.html'],['First Job Salary','/calculators/first-job-salary-calculator.html']],
    '/calculators/first-job-salary-calculator.html':[['Salary Calculator','/calculators/salary-calculator.html'],['Job Change Take-home','/calculators/job-change-take-home-salary-calculator.html']],
    '/calculators/fd-rd-sip-comparison-calculator.html':[['FD Calculator','/calculators/fd-calculator.html'],['RD Calculator','/calculators/rd-calculator.html'],['SIP Calculator','/calculators/sip-calculator.html']],
    '/calculators/rent-vs-buy-home-calculator.html':[['Home Loan EMI','/calculators/loan-emi-calculator.html'],['Home Loan Eligibility','/calculators/home-loan-eligibility-calculator.html']],
    '/calculators/loan-prepayment-vs-investment-calculator.html':[['Loan Prepayment','/calculators/loan-prepayment-calculator.html'],['FD vs RD vs SIP','/calculators/fd-rd-sip-comparison-calculator.html']],
    '/calculators/accuracy-calculator.html':[['Confusion Matrix Calculator','/calculators/confusion-matrix-calculator.html'],['Confidence Interval Calculator','/calculators/confidence-interval-calculator.html'],['ANOVA Calculator','/calculators/anova-calculator.html']],
    '/calculators/anova-calculator.html':[['Confidence Interval Calculator','/calculators/confidence-interval-calculator.html'],['Expected Value Calculator','/calculators/expected-value-calculator.html'],['Class Width Calculator','/calculators/class-width-calculator.html']],
    '/calculators/bayes-theorem-calculator.html':[['Conditional Probability Calculator','/calculators/conditional-probability-calculator.html'],['Joint Probability Calculator','/calculators/joint-probability-calculator.html'],['Confusion Matrix Calculator','/calculators/confusion-matrix-calculator.html']],
    '/calculators/chebyshevs-theorem-calculator.html':[['Confidence Interval Calculator','/calculators/confidence-interval-calculator.html'],['Class Width Calculator','/calculators/class-width-calculator.html'],['ANOVA Calculator','/calculators/anova-calculator.html']],
    '/calculators/confusion-matrix-calculator.html':[['Accuracy Calculator','/calculators/accuracy-calculator.html'],['Bayes’ Theorem Calculator','/calculators/bayes-theorem-calculator.html'],['Conditional Probability Calculator','/calculators/conditional-probability-calculator.html']],
    '/calculators/conditional-probability-calculator.html':[['Bayes’ Theorem Calculator','/calculators/bayes-theorem-calculator.html'],['Joint Probability Calculator','/calculators/joint-probability-calculator.html'],['Expected Value Calculator','/calculators/expected-value-calculator.html']],
    '/calculators/expected-value-calculator.html':[['Joint Probability Calculator','/calculators/joint-probability-calculator.html'],['Conditional Probability Calculator','/calculators/conditional-probability-calculator.html'],['ANOVA Calculator','/calculators/anova-calculator.html']],
    '/calculators/joint-probability-calculator.html':[['Conditional Probability Calculator','/calculators/conditional-probability-calculator.html'],['Bayes’ Theorem Calculator','/calculators/bayes-theorem-calculator.html'],['Expected Value Calculator','/calculators/expected-value-calculator.html']],
    '/calculators/class-width-calculator.html':[['Chebyshev’s Theorem Calculator','/calculators/chebyshevs-theorem-calculator.html'],['Confidence Interval Calculator','/calculators/confidence-interval-calculator.html'],['ANOVA Calculator','/calculators/anova-calculator.html']],
    '/calculators/confidence-interval-calculator.html':[['ANOVA Calculator','/calculators/anova-calculator.html'],['Chebyshev’s Theorem Calculator','/calculators/chebyshevs-theorem-calculator.html'],['Accuracy Calculator','/calculators/accuracy-calculator.html']],
    '/calculators/401k-calculator.html':[['Retirement Corpus Calculator','/calculators/retirement-corpus-calculator.html'],['Retirement Withdrawal Calculator','/calculators/retirement-withdrawal-calculator.html'],['EPF / PF Calculator','/calculators/epf-pf-calculator.html']],
  }; 
  const fallbackRelated=p.includes('tax')||p.includes('gst')?[['Income Tax Calculator','/calculators/income-tax-calculator.html'],['GST Calculator','/calculators/gst-calculator.html'],['TDS Calculator','/calculators/tds-calculator.html']]:p.includes('salary')?[['Salary Calculator','/calculators/salary-calculator.html'],['CTC to In-hand Salary','/calculators/ctc-salary-calculator.html'],['Job Change Take-home','/calculators/job-change-take-home-salary-calculator.html']]:p.includes('loan')||p.includes('emi')?[['Loan EMI Calculator','/calculators/loan-emi-calculator.html'],['Home Loan Eligibility','/calculators/home-loan-eligibility-calculator.html'],['Loan Comparison','/calculators/loan-comparison-calculator.html']]:p.includes('fd')||p.includes('rd')||p.includes('sip')?[['FD Calculator','/calculators/fd-calculator.html'],['RD Calculator','/calculators/rd-calculator.html'],['SIP Calculator','/calculators/sip-calculator.html']]:p.includes('date')||p.includes('age')||p.includes('time')?[['Age Calculator','/calculators/age-calculator.html'],['Date Difference','/calculators/date-difference-calculator.html'],['Working Days','/calculators/working-days-calculator.html']]:p.includes('land')||p.includes('area')||p.includes('concrete')?[['Land Area Converter','/calculators/land-unit-converter-calculator.html'],['Concrete Calculator','/calculators/concrete-calculator.html'],['Property Price per Sq Ft','/calculators/property-price-per-sq-ft-calculator.html']]:p.includes('bmi')||p.includes('water')||p.includes('heart-rate')?[['BMI Calculator','/calculators/bmi-calculator.html'],['Water Intake Estimator','/calculators/water-intake-calculator.html'],['Heart Rate Zones','/calculators/heart-rate-zones-calculator.html']]:[['Basic Calculator','/calculators/basic-calculator.html'],['Percentage Calculator','/calculators/percentage-calculator.html'],['Unit Converter','/calculators/unit-converter.html']];
  const related=relatedMap[p]||fallbackRelated;
  const hasRelatedHeading=[...main.querySelectorAll('h2,h3')].some(h=>/related|more calculators/i.test(h.textContent));
  if(related&&!main.querySelector('.fc-related-tools')&&!hasRelatedHeading){
    const panel=document.createElement('section');panel.className='fc-related-tools';
    const h=document.createElement('h2');h.textContent='Related calculators';
    const list=document.createElement('p');related.forEach(([label,url],i)=>{if(i)list.append(' · ');const a=document.createElement('a');a.href=url;a.textContent=label;list.append(a);});
    panel.append(h,list);main.append(panel);
  }
}

// Add a truthful WebApplication entity to calculator pages that do not already define one.
// WebApplication is a schema.org subtype of SoftwareApplication. Do not invent ratings or reviews.
function getCalculatorSchemaPageContext(){
  const pathname=window.location.pathname;
  const normalizedPath=pathname.toLowerCase();
  const isCoreCalculatorRoute=normalizedPath.includes('/calculators/')&&normalizedPath.endsWith('.html');
  // International tools live in /international/ rather than /calculators/ but are still calculator pages.
  const isInternationalCalculatorRoute=normalizedPath.startsWith('/international/')&&
    normalizedPath.endsWith('.html')&&normalizedPath.includes('calculator');
  if(!isCoreCalculatorRoute&&!isInternationalCalculatorRoute)return null;
  const directives=[...document.querySelectorAll('meta[name="robots"],meta[name="googlebot"]')]
    .map(node=>String(node.content||''));
  if(directives.some(value=>/\bnoindex\b/i.test(value)))return null;
  const currentUrl=new URL(window.location.href);
  const canonicalNode=document.querySelector('link[rel="canonical"]');
  const canonicalValue=canonicalNode?.href||currentUrl.href.split('#')[0];
  let canonicalUrl;
  try{canonicalUrl=new URL(canonicalValue,currentUrl.href);}catch{return null;}
  // Do not emit calculator entities on aliases that declare a different canonical route.
  if(canonicalUrl.pathname!==currentUrl.pathname)return null;
  const heading=document.querySelector('main h1,h1')?.textContent?.trim()||document.title.split(' | Friendly Calculator')[0].trim();
  const description=document.querySelector('meta[name="description"]')?.content?.trim();
  return {
    pathname,
    canonical:canonicalUrl.href.split('#')[0],
    heading,
    description,
    language:document.documentElement.lang||'en'
  };
}

function getCalculatorApplicationCategory(pathname){
  const key=pathname.toLowerCase();
  if(['loan','emi','mortgage','gst','tax','salary','fd-','rd-','sip-','ppf','nps','interest','investment','gratuity','tds','hra','finance','credit','savings'].some(token=>key.includes(token)))return 'FinanceApplication';
  if(['gpa','cgpa','grade','education','math','algebra','fraction','percentage'].some(token=>key.includes(token)))return 'EducationalApplication';
  if(['bmi','health','calorie','heart-rate','water-intake','pregnancy'].some(token=>key.includes(token)))return 'HealthApplication';
  return 'UtilitiesApplication';
}

function normalizeExistingCalculatorApplication(value,context){
  let changed=false;
  const visit=node=>{
    if(!node||typeof node!=='object')return false;
    if(Array.isArray(node))return node.some(visit);
    const rawTypes=Array.isArray(node['@type'])?node['@type']:[node['@type']];
    const isApplication=rawTypes.some(type=>type==='WebApplication'||type==='SoftwareApplication');
    if(isApplication){
      if(!String(node.name||'').trim()){node.name=context.heading;changed=true;}
      if(!String(node.url||'').trim()){node.url=context.canonical;changed=true;}
      if(!String(node['@id']||'').trim()){node['@id']=context.canonical+'#softwareapplication';changed=true;}
      if(!String(node.applicationCategory||'').trim()){
        node.applicationCategory=getCalculatorApplicationCategory(context.pathname);changed=true;
      }
      if(!String(node.operatingSystem||'').trim()){node.operatingSystem='Any';changed=true;}
      if(!String(node.inLanguage||'').trim()){node.inLanguage=context.language;changed=true;}
      if(!String(node.description||'').trim()&&context.description){node.description=context.description;changed=true;}
      if(!node.provider&&!node.publisher){
        node.provider={'@type':'Organization',name:'Friendly Calculator',url:'https://friendlycalculator.in/'};
        changed=true;
      }
      let offer;
      if(Array.isArray(node.offers)){
        offer=node.offers.find(item=>item&&typeof item==='object');
        if(!offer){offer={'@type':'Offer'};node.offers.push(offer);changed=true;}
      }else if(node.offers&&typeof node.offers==='object'){
        offer=node.offers;
      }else{
        offer={'@type':'Offer'};
        node.offers=offer;
        changed=true;
      }
      if(offer.price==null||String(offer.price).trim()===''){
        const specificationPrice=offer.priceSpecification&&offer.priceSpecification.price;
        if(specificationPrice!=null&&String(specificationPrice).trim()!==''){
          offer.price=specificationPrice;
          if(!offer.priceCurrency&&offer.priceSpecification.priceCurrency)offer.priceCurrency=offer.priceSpecification.priceCurrency;
        }else{
          // Public calculator pages are free to use; do not invent a currency for a zero price.
          offer.price='0';
        }
        changed=true;
      }
      if(node.isAccessibleForFree==null){
        node.isAccessibleForFree=Number(offer.price)===0;
        changed=true;
      }
      return true;
    }
    let found=false;
    for(const child of Object.values(node)){
      if(Array.isArray(child)){if(child.some(visit))found=true;}
      else if(child&&typeof child==='object'&&visit(child))found=true;
    }
    return found;
  };
  const found=visit(value);
  return {found,changed};
}

// Normalize incomplete static application data in place; inject only when no app entity exists.
function injectCalculatorApplicationSchema(){
  const context=getCalculatorSchemaPageContext();
  if(!context)return;
  const scripts=[...document.querySelectorAll('script[type="application/ld+json"]')];
  let existingApplicationFound=false;
  for(const script of scripts){
    try{
      const data=JSON.parse(script.textContent||'null');
      const result=normalizeExistingCalculatorApplication(data,context);
      if(result.found){
        existingApplicationFound=true;
        if(result.changed)script.textContent=JSON.stringify(data);
      }
    }catch(_){}
  }
  if(existingApplicationFound)return;
  const application={
    '@context':'https://schema.org',
    '@type':'WebApplication',
    '@id':context.canonical+'#softwareapplication',
    name:context.heading,
    url:context.canonical,
    applicationCategory:getCalculatorApplicationCategory(context.pathname),
    operatingSystem:'Any',
    isAccessibleForFree:true,
    offers:{'@type':'Offer',price:'0'},
    inLanguage:context.language,
    ...(context.description?{description:context.description}:{}),
    provider:{'@type':'Organization',name:'Friendly Calculator',url:'https://friendlycalculator.in/'}
  };
  const script=document.createElement('script');
  script.type='application/ld+json';
  script.dataset.fcCalculatorSchema='true';
  script.textContent=JSON.stringify(application);
  document.head.appendChild(script);
}
injectCalculatorApplicationSchema();

/* Add FAQPage JSON-LD only when matching questions and answers are visibly present. */
function injectVisibleCalculatorFaqSchema(){
  const context=getCalculatorSchemaPageContext();
  if(!context)return;
  const hasFaqSchema=[...document.querySelectorAll('script[type="application/ld+json"]')].some(node=>{
    try{
      const visit=value=>{
        if(!value||typeof value!=='object')return false;
        if(Array.isArray(value))return value.some(visit);
        const types=Array.isArray(value['@type'])?value['@type']:[value['@type']];
        if(types.includes('FAQPage'))return true;
        return Object.values(value).some(child=>Array.isArray(child)?child.some(visit):visit(child));
      };
      return visit(JSON.parse(node.textContent||'null'));
    }catch{return false;}
  });
  if(hasFaqSchema)return;
  const roots=[...document.querySelectorAll('.faq,.faq-section,[data-faq],section[id*="faq" i]')];
  if(!roots.length){
    for(const heading of document.querySelectorAll('h2,h3')){
      if(/frequently asked questions|\bfaqs\b/i.test(heading.textContent||'')){
        const section=heading.closest('section')||heading.parentElement;
        if(section)roots.push(section);
      }
    }
  }
  const mainEntity=[];
  const seen=new Set();
  roots.forEach(root=>root.querySelectorAll('details').forEach(detail=>{
    const summary=detail.querySelector(':scope > summary')||detail.querySelector('summary');
    const question=(summary?.textContent||'').replace(/\s+/g,' ').trim();
    const answer=[...detail.children].filter(child=>child!==summary).map(child=>child.textContent||'').join(' ').replace(/\s+/g,' ').trim();
    if(question&&answer&&question.length<=500&&answer.length<=5000&&!seen.has(question)){
      seen.add(question);
      mainEntity.push({'@type':'Question',name:question,acceptedAnswer:{'@type':'Answer',text:answer}});
    }
  }));
  if(!mainEntity.length)return;
  const script=document.createElement('script');
  script.type='application/ld+json';
  script.dataset.fcFaqSchema='true';
  script.textContent=JSON.stringify({'@context':'https://schema.org','@type':'FAQPage',mainEntity});
  document.head.appendChild(script);
}
injectVisibleCalculatorFaqSchema();

/* Localized, dated small-savings rate notes for English and translated calculator routes. */
function injectLocalizedSchemeRateNotice(){
  const path=window.location.pathname.toLowerCase();
  const slug=path.split('/').pop();
  const rates={
    'ppf-calculator.html':{rate:'7.1%',en:'PPF annual rate for Q3 FY 2026–27 (1 October–31 December 2026).',hi:'Q3 FY 2026–27 (1 अक्टूबर–31 दिसंबर 2026) के लिए PPF की वार्षिक ब्याज दर।',es:'Tasa anual del PPF para el tercer trimestre del año fiscal 2026–27 (1 de octubre–31 de diciembre de 2026).',fr:'Taux annuel du PPF pour le T3 de l’exercice 2026–27 (du 1er octobre au 31 décembre 2026).',pt:'Taxa anual do PPF para o 3º trimestre do ano fiscal 2026–27 (1 de outubro a 31 de dezembro de 2026).',ar:'معدل PPF السنوي للربع الثالث من السنة المالية 2026–27 (1 أكتوبر إلى 31 ديسمبر 2026).',id:'Suku bunga tahunan PPF untuk Q3 FY 2026–27 (1 Oktober–31 Desember 2026).',bn:'Q3 FY 2026–27 (১ অক্টোবর–৩১ ডিসেম্বর ২০২৬) সময়ের PPF বার্ষিক সুদের হার।',ta:'Q3 FY 2026–27 (1 அக்டோபர்–31 டிசம்பர் 2026) காலத்திற்கான PPF ஆண்டு வட்டி விகிதம்।'},
    'ssy-calculator.html':{rate:'8.2%',en:'SSY annual rate for Q3 FY 2026–27 (1 October–31 December 2026).',hi:'Q3 FY 2026–27 (1 अक्टूबर–31 दिसंबर 2026) के लिए SSY की वार्षिक ब्याज दर।',es:'Tasa anual de SSY para el tercer trimestre del año fiscal 2026–27.',fr:'Taux annuel du SSY pour le T3 de l’exercice 2026–27.',pt:'Taxa anual do SSY para o 3º trimestre do ano fiscal 2026–27.',ar:'معدل SSY السنوي للربع الثالث من السنة المالية 2026–27.',id:'Suku bunga tahunan SSY untuk Q3 FY 2026–27.',bn:'Q3 FY 2026–27 সময়ের SSY বার্ষিক সুদের হার।',ta:'Q3 FY 2026–27 காலத்திற்கான SSY ஆண்டு வட்டி விகிதம்।'},
    'nsc-calculator.html':{rate:'7.7%',en:'NSC annual rate for Q3 FY 2026–27; interest is compounded annually and paid at maturity.',hi:'Q3 FY 2026–27 के लिए NSC की वार्षिक दर; ब्याज सालाना चक्रवृद्धि होता है और मैच्योरिटी पर मिलता है।',es:'Tasa anual de NSC para el tercer trimestre de 2026–27; capitalización anual y pago al vencimiento.',fr:'Taux annuel du NSC pour le T3 2026–27 ; capitalisation annuelle et versement à l’échéance.',pt:'Taxa anual do NSC para o 3º trimestre de 2026–27; capitalização anual e pagamento no vencimento.',ar:'معدل NSC السنوي للربع الثالث 2026–27؛ يُحتسب مركبًا سنويًا ويُدفع عند الاستحقاق.',id:'Suku bunga tahunan NSC untuk Q3 FY 2026–27; bunga majemuk tahunan dan dibayar saat jatuh tempo.',bn:'Q3 FY 2026–27 সময়ের NSC বার্ষিক হার; সুদ বছরে চক্রবৃদ্ধি হয় এবং মেয়াদপূর্তিতে দেওয়া হয়।',ta:'Q3 FY 2026–27 காலத்திற்கான NSC ஆண்டு விகிதம்; வட்டி ஆண்டுதோறும் கூட்டு கணக்கிடப்பட்டு முதிர்வில் வழங்கப்படும்।'},
    'kvp-calculator.html':{rate:'7.5%',en:'KVP annual rate for Q3 FY 2026–27; the currently published doubling period is 115 months.',hi:'Q3 FY 2026–27 के लिए KVP की वार्षिक दर; वर्तमान प्रकाशित दोगुना होने की अवधि 115 महीने है।',es:'Tasa anual de KVP para el tercer trimestre de 2026–27; el plazo publicado para duplicar es de 115 meses.',fr:'Taux annuel du KVP pour le T3 2026–27 ; la durée publiée pour doubler le dépôt est de 115 mois.',pt:'Taxa anual do KVP para o 3º trimestre de 2026–27; o prazo publicado para dobrar é de 115 meses.',ar:'معدل KVP السنوي للربع الثالث 2026–27؛ مدة المضاعفة المنشورة حاليًا 115 شهرًا.',id:'Suku bunga tahunan KVP untuk Q3 FY 2026–27; jangka waktu penggandaan yang dipublikasikan adalah 115 bulan.',bn:'Q3 FY 2026–27 সময়ের KVP বার্ষিক হার; বর্তমানে প্রকাশিত দ্বিগুণ হওয়ার সময় ১১৫ মাস।',ta:'Q3 FY 2026–27 காலத்திற்கான KVP ஆண்டு விகிதம்; தற்போது வெளியிடப்பட்ட இரட்டிப்பு காலம் 115 மாதங்கள்।'},
    'scss-calculator.html':{rate:'8.2%',en:'SCSS annual rate for Q3 FY 2026–27; interest is paid quarterly.',hi:'Q3 FY 2026–27 के लिए SCSS की वार्षिक दर; ब्याज तिमाही आधार पर मिलता है।',es:'Tasa anual de SCSS para el tercer trimestre de 2026–27; los intereses se pagan trimestralmente.',fr:'Taux annuel du SCSS pour le T3 2026–27 ; les intérêts sont versés chaque trimestre.',pt:'Taxa anual do SCSS para o 3º trimestre de 2026–27; os juros são pagos trimestralmente.',ar:'معدل SCSS السنوي للربع الثالث 2026–27؛ تُدفع الفائدة كل ثلاثة أشهر.',id:'Suku bunga tahunan SCSS untuk Q3 FY 2026–27; bunga dibayarkan setiap kuartal.',bn:'Q3 FY 2026–27 সময়ের SCSS বার্ষিক হার; সুদ প্রতি ত্রৈমাসিকে দেওয়া হয়।',ta:'Q3 FY 2026–27 காலத்திற்கான SCSS ஆண்டு விகிதம்; வட்டி காலாண்டுதோறும் வழங்கப்படும்।'},
    'rd-calculator.html':{rate:'6.7%',en:'Post Office 5-year RD reference rate for Q3 FY 2026–27. Bank rates and other tenures may differ.',hi:'Q3 FY 2026–27 के लिए पोस्ट ऑफिस 5-वर्षीय RD की संदर्भ दर। बैंक और अन्य अवधियों की दरें अलग हो सकती हैं।',es:'Tasa de referencia para RD postal a 5 años en el T3 de 2026–27. Los bancos y otros plazos pueden variar.',fr:'Taux de référence du RD postal sur 5 ans au T3 2026–27. Les banques et autres durées peuvent différer.',pt:'Taxa de referência do RD postal de 5 anos no 3º trimestre de 2026–27. Bancos e outros prazos podem diferir.',ar:'السعر المرجعي لوديعة RD البريدية لمدة 5 سنوات للربع الثالث 2026–27. قد تختلف أسعار البنوك والآجال الأخرى.',id:'Suku bunga acuan RD Kantor Pos 5 tahun untuk Q3 FY 2026–27. Suku bunga bank dan tenor lain dapat berbeda.',bn:'Q3 FY 2026–27 সময়ের পোস্ট অফিস ৫-বছরের RD রেফারেন্স হার। ব্যাংক ও অন্যান্য মেয়াদের হার ভিন্ন হতে পারে।',ta:'Q3 FY 2026–27 காலத்திற்கான அஞ்சலக 5 ஆண்டு RD குறிப்பு விகிதம். வங்கி மற்றும் பிற காலங்களுக்கு விகிதங்கள் மாறலாம்।'},
    'post-office-mis-calculator.html':{rate:'7.4%',en:'Post Office Monthly Income Scheme annual rate for Q3 FY 2026–27.',hi:'Q3 FY 2026–27 के लिए पोस्ट ऑफिस मासिक आय योजना की वार्षिक दर।',es:'Tasa anual del Plan de Ingresos Mensuales de Correos para el T3 de 2026–27.',fr:'Taux annuel du compte postal de revenu mensuel pour le T3 2026–27.',pt:'Taxa anual do Esquema Postal de Renda Mensal para o 3º trimestre de 2026–27.',ar:'المعدل السنوي لنظام الدخل الشهري البريدي للربع الثالث 2026–27.',id:'Suku bunga tahunan Skema Pendapatan Bulanan Kantor Pos untuk Q3 FY 2026–27.',bn:'Q3 FY 2026–27 সময়ের পোস্ট অফিস মাসিক আয় প্রকল্পের বার্ষিক হার।',ta:'Q3 FY 2026–27 காலத்திற்கான அஞ்சலக மாதாந்திர வருமானத் திட்ட ஆண்டு விகிதம்।'}
  };
  const item=rates[slug];if(!item)return;
  const existing=document.querySelector('.fc-rate-update');
  const bodyText=document.body?.innerText||'';
  if(existing||/(?:Updated:|अपडेट:|Actualizado:|Mis à jour|Atualizado:|تم التحديث:|Diperbarui:|হালনাগাদ:|புதுப்பிப்பு:)/i.test(bodyText))return;
  const lang=(document.documentElement.lang||'en').toLowerCase().split('-')[0];
  const labels={en:'Updated: 13 November 2026.',hi:'अपडेट: 13 नवम्बर 2026।',es:'Actualizado: 13 de noviembre de 2026.',fr:'Mis à jour : 13 novembre 2026.',pt:'Atualizado: 13 de novembro de 2026.',ar:'تم التحديث: 13 نوفمبر 2026.',id:'Diperbarui: 13 November 2026.',bn:'হালনাগাদ: ১৩ নভেম্বর ২০২৬।',ta:'புதுப்பிப்பு: 13 நவம்பர் 2026.'};
  const sourceLabels={en:'Official rate notification',hi:'आधिकारिक दर अधिसूचना',es:'Notificación oficial de tasas',fr:'Notification officielle des taux',pt:'Notificação oficial das taxas',ar:'الإشعار الرسمي بالأسعار',id:'Pemberitahuan suku bunga resmi',bn:'সরকারি সুদের হার বিজ্ঞপ্তি',ta:'அதிகாரப்பூர்வ வட்டி அறிவிப்பு'};
  const note=document.createElement('p');note.className='fc-rate-update';note.style.cssText='margin:10px 0 16px;padding:12px 14px;border-left:4px solid #d8bd82;background:#f2f5f7;border-radius:8px;color:#25384a';
  const strong=document.createElement('strong');strong.textContent=(labels[lang]||labels.en)+' '+item.rate+' p.a. ';note.appendChild(strong);
  note.appendChild(document.createTextNode(item[lang]||item.en+' '));
  note.appendChild(document.createTextNode(' '));
  const link=document.createElement('a');link.href='https://dea.gov.in/budget-division/475';link.target='_blank';link.rel='noopener noreferrer';link.textContent=sourceLabels[lang]||sourceLabels.en;note.appendChild(link);
  const main=document.querySelector('main')||document.body;
  const hero=main.querySelector('.hero,header.hero')||main.querySelector('h1')?.closest('header')||main.querySelector('h1')?.parentElement;
  if(hero&&hero.parentNode)hero.parentNode.insertBefore(note,hero.nextSibling);else main.insertBefore(note,main.firstChild);
}
injectLocalizedSchemeRateNotice();



// Load the local calculator assistant only when a visitor opens it.
// This keeps its UI and search code off the initial page-load critical path.
if(!document.querySelector('#fc-ai-lazy-launch')&&!document.querySelector('script[data-fc-free-assistant]')&&!window.__fcFreeAssistantLoaded&&!location.pathname.startsWith('/avnish-ai/')&&!location.pathname.includes('/admin')){
  const language=(document.documentElement.lang||'en').toLowerCase().split('-')[0];
  const labels={
    en:{open:'Get free guidance',loading:'Loading assistant…',retry:'Retry assistant'},
    hi:{open:'मुफ़्त मार्गदर्शन लें',loading:'सहायक लोड हो रहा है…',retry:'फिर से कोशिश करें'},
    es:{open:'Orientación gratuita',loading:'Cargando asistente…',retry:'Reintentar asistente'},
    fr:{open:'Conseils généraux gratuits',loading:'Chargement…',retry:'Réessayer'},
    pt:{open:'Orientação gratuita',loading:'Carregando…',retry:'Tentar novamente'},
    ar:{open:'إرشادات عامة مجانية',loading:'جارٍ التحميل…',retry:'إعادة المحاولة'},
    id:{open:'Panduan gratis',loading:'Memuat…',retry:'Coba lagi'},
    bn:{open:'বিনামূল্যে সাধারণ নির্দেশনা',loading:'লোড হচ্ছে…',retry:'আবার চেষ্টা করুন'},
    ta:{open:'இலவசப் பொதுவழிகாட்டல்',loading:'ஏற்றுகிறது…',retry:'மீண்டும் முயற்சிக்கவும்'},
    de:{open:'Kostenlose allgemeine Hilfe',loading:'Assistent wird geladen…',retry:'Erneut versuchen'},
    ja:{open:'無料の一般ガイダンス',loading:'読み込み中…',retry:'再試行'},
    ru:{open:'Бесплатные общие рекомендации',loading:'Загрузка помощника…',retry:'Повторить попытку'}
  };
  const copy=labels[language]||labels.en;
  const activateAssistant=()=>{
    // The assistant is a persistent on-page floating action, independent of Settings.
    document.querySelector('#fc-ai-launch')?.click();
  };
  const launcher=document.createElement('button');
  launcher.id='fc-ai-lazy-launch';
  launcher.type='button';
  launcher.textContent=copy.open;
  launcher.setAttribute('aria-label',copy.open);
  launcher.addEventListener('click',()=>{
    if(window.__fcFreeAssistantLoaded){launcher.remove();activateAssistant();return;}
    launcher.disabled=true;
    launcher.textContent=copy.loading;
    const assistantScript=document.createElement('script');
    assistantScript.src='/assets/friendly-ai-assistant.js';
    assistantScript.dataset.fcFreeAssistant='true';
    assistantScript.onload=()=>{launcher.remove();activateAssistant();};
    assistantScript.onerror=()=>{assistantScript.remove();launcher.disabled=false;launcher.textContent=copy.retry;};
    document.head.appendChild(assistantScript);
  });
  document.body.appendChild(launcher);
}

/* Accessible display preferences: persistent theme and text scaling. */
(()=>{
  if(!document.body||embedMode||document.getElementById('fc-display-settings'))return;
  const lang=(document.documentElement.lang||'en').toLowerCase().split('-')[0];
  const labels={
    en:{open:'Settings',title:'Settings & Accessibility',region:'Regional settings',accessibility:'Accessibility',quick:'Quick actions',currency:'Display currency',countryFormat:'Country & format',units:'Units',normalMode:'Normal Mode',theme:'Dark Mode',smaller:'A−',larger:'A+',close:'Close',themeOn:'Dark mode on',themeOff:'Dark mode off',text:'Text size'},
    hi:{open:'सेटिंग्स',title:'सेटिंग्स और सुलभता',region:'क्षेत्रीय सेटिंग्स',accessibility:'सुलभता',quick:'त्वरित सुविधाएँ',currency:'प्रदर्शन मुद्रा',countryFormat:'देश और प्रारूप',units:'इकाइयाँ',normalMode:'सामान्य मोड',theme:'डार्क मोड',smaller:'अ−',larger:'अ+',close:'बंद करें',themeOn:'डार्क मोड चालू',themeOff:'डार्क मोड बंद',text:'अक्षर का आकार'},
    es:{open:'Ajustes',title:'Ajustes y accesibilidad',region:'Configuración regional',accessibility:'Accesibilidad',quick:'Acciones rápidas',currency:'Moneda de visualización',countryFormat:'País y formato',units:'Unidades',normalMode:'Modo normal',theme:'Modo oscuro',smaller:'A−',larger:'A+',close:'Cerrar',themeOn:'Modo oscuro activado',themeOff:'Modo oscuro desactivado',text:'Tamaño del texto'},
    fr:{open:'Paramètres',title:'Paramètres et accessibilité',region:'Paramètres régionaux',accessibility:'Accessibilité',quick:'Actions rapides',currency:'Devise affichée',countryFormat:'Pays et format',units:'Unités',normalMode:'Mode normal',theme:'Mode sombre',smaller:'A−',larger:'A+',close:'Fermer',themeOn:'Mode sombre activé',themeOff:'Mode sombre désactivé',text:'Taille du texte'},
    pt:{open:'Configurações',title:'Configurações e acessibilidade',region:'Configurações regionais',accessibility:'Acessibilidade',quick:'Ações rápidas',currency:'Moeda de exibição',countryFormat:'País e formato',units:'Unidades',normalMode:'Modo normal',theme:'Modo escuro',smaller:'A−',larger:'A+',close:'Fechar',themeOn:'Modo escuro ativado',themeOff:'Modo escuro desativado',text:'Tamanho do texto'},
    ar:{open:'الإعدادات',title:'الإعدادات وإمكانية الوصول',region:'الإعدادات الإقليمية',accessibility:'إمكانية الوصول',quick:'إجراءات سريعة',currency:'عملة العرض',countryFormat:'البلد والتنسيق',units:'الوحدات',normalMode:'الوضع العادي',theme:'الوضع الداكن',smaller:'A−',larger:'A+',close:'إغلاق',themeOn:'الوضع الداكن مفعّل',themeOff:'الوضع الداكن متوقف',text:'حجم النص'},
    id:{open:'Pengaturan',title:'Pengaturan & aksesibilitas',region:'Pengaturan wilayah',accessibility:'Aksesibilitas',quick:'Aksi cepat',currency:'Mata uang tampilan',countryFormat:'Negara & format',units:'Satuan',normalMode:'Mode normal',theme:'Mode gelap',smaller:'A−',larger:'A+',close:'Tutup',themeOn:'Mode gelap aktif',themeOff:'Mode gelap nonaktif',text:'Ukuran teks'},
    bn:{open:'সেটিংস',title:'সেটিংস ও অ্যাক্সেসিবিলিটি',region:'আঞ্চলিক সেটিংস',accessibility:'অ্যাক্সেসিবিলিটি',quick:'দ্রুত কাজ',currency:'প্রদর্শনের মুদ্রা',countryFormat:'দেশ ও ফরম্যাট',units:'একক',normalMode:'স্বাভাবিক মোড',theme:'ডার্ক মোড',smaller:'অ−',larger:'অ+',close:'বন্ধ',themeOn:'ডার্ক মোড চালু',themeOff:'ডার্ক মোড বন্ধ',text:'লেখার আকার'},
    ta:{open:'அமைப்புகள்',title:'அமைப்புகள் மற்றும் அணுகல்தன்மை',region:'பிராந்திய அமைப்புகள்',accessibility:'அணுகல்தன்மை',quick:'விரைவு செயல்கள்',currency:'காட்சி நாணயம்',countryFormat:'நாடு மற்றும் வடிவம்',units:'அலகுகள்',normalMode:'இயல்பான பயன்முறை',theme:'இருண்ட பயன்முறை',smaller:'அ−',larger:'அ+',close:'மூடு',themeOn:'இருண்ட பயன்முறை இயக்கம்',themeOff:'இருண்ட பயன்முறை முடக்கம்',text:'எழுத்து அளவு'},
    de:{open:'Einstellungen',title:'Einstellungen & Barrierefreiheit',region:'Regionale Einstellungen',accessibility:'Barrierefreiheit',quick:'Schnellaktionen',currency:'Anzeigewährung',countryFormat:'Land & Format',units:'Einheiten',normalMode:'Normalmodus',theme:'Dunkelmodus',smaller:'A−',larger:'A+',close:'Schließen',themeOn:'Dunkelmodus an',themeOff:'Dunkelmodus aus',text:'Textgröße'},
    ja:{open:'設定',title:'設定とアクセシビリティ',region:'地域設定',accessibility:'アクセシビリティ',quick:'クイック操作',currency:'表示通貨',countryFormat:'国と言語形式',units:'単位',normalMode:'通常モード',theme:'ダークモード',smaller:'A−',larger:'A+',close:'閉じる',themeOn:'ダークモード オン',themeOff:'ダークモード オフ',text:'文字サイズ'},
    ru:{open:'Настройки',title:'Настройки и доступность',region:'Региональные настройки',accessibility:'Доступность',quick:'Быстрые действия',currency:'Валюта отображения',countryFormat:'Страна и формат',units:'Единицы',normalMode:'Обычный режим',theme:'Тёмная тема',smaller:'A−',larger:'A+',close:'Закрыть',themeOn:'Тёмная тема включена',themeOff:'Тёмная тема выключена',text:'Размер текста'},
    vi:{open:'Cài đặt',title:'Cài đặt & trợ năng',region:'Cài đặt khu vực',accessibility:'Trợ năng',quick:'Thao tác nhanh',currency:'Tiền tệ hiển thị',countryFormat:'Quốc gia & định dạng',units:'Đơn vị',normalMode:'Chế độ bình thường',theme:'Chế độ tối',smaller:'A−',larger:'A+',close:'Đóng',themeOn:'Đã bật chế độ tối',themeOff:'Đã tắt chế độ tối',text:'Cỡ chữ'},
    te:{open:'సెట్టింగ్‌లు',title:'సెట్టింగ్‌లు & అందుబాటు',region:'ప్రాంతీయ సెట్టింగ్‌లు',accessibility:'అందుబాటు',quick:'త్వరిత చర్యలు',currency:'ప్రదర్శన కరెన్సీ',countryFormat:'దేశం & ఫార్మాట్',units:'యూనిట్లు',normalMode:'సాధారణ మోడ్',theme:'డార్క్ మోడ్',smaller:'అ−',larger:'అ+',close:'మూసివేయి',themeOn:'డార్క్ మోడ్ ఆన్‌లో ఉంది',themeOff:'డార్క్ మోడ్ ఆఫ్‌లో ఉంది',text:'అక్షర పరిమాణం'}
  };
  const t=labels[lang]||labels.en;
  t.siteSettings=({hi:'साइट सेटिंग्स',es:'Ajustes del sitio',fr:'Paramètres du site',de:'Website-Einstellungen',pt:'Configurações do site',ar:'إعدادات الموقع',id:'Pengaturan situs',bn:'সাইট সেটিংস',ta:'தள அமைப்புகள்',ja:'サイト設定',ru:'Настройки сайта',vi:'Cài đặt trang web',te:'సైట్ సెట్టింగ్‌లు'}[lang]||'Site Settings');
  const read=(key,fallback)=>{try{return localStorage.getItem(key)||fallback;}catch(_){return fallback;}};
  const write=(key,value)=>{try{localStorage.setItem(key,value);}catch(_){}};
  const theme=read('fc-display-theme','');
  // Normal Mode is the safe default on every device. Dark Mode is enabled
  // only after the visitor explicitly selects it and that choice is saved.
  const initialTheme=theme==='dark'?'dark':'light';
  // Accessibility offers only Normal Mode and Dark Mode.
  const defaultLocaleSettings={
    country:window.FCLocale?.getCountry()||'IN',
    currency:window.FCLocale?.getCurrency()||'INR',
    locale:window.FCLocale?.getLocale()||'en-IN',
    units:window.FCLocale?.getUnitSystem()||'metric'
  };
  const applyTheme=value=>{
    const safe=value==='dark'?'dark':'light';
    document.documentElement.setAttribute('data-fc-theme',safe);
    write('fc-display-theme',safe);
    normalModeButton.setAttribute('aria-pressed',String(safe==='light'));
    darkModeButton.setAttribute('aria-pressed',String(safe==='dark'));
    status.textContent=safe==='dark'?t.themeOn:t.themeOff;
  };
  const open=document.createElement('button');
  open.id='fc-display-settings';
  open.type='button';
  open.textContent=t.open;
  open.setAttribute('aria-label',t.title);
  open.setAttribute('aria-expanded','false');
  open.setAttribute('aria-controls','fc-display-panel');
  const backdrop=document.createElement('button');
  backdrop.type='button';
  backdrop.className='fc-display-backdrop';
  backdrop.setAttribute('aria-label',t.close);
  backdrop.hidden=true;
  const panel=document.createElement('section');
  panel.id='fc-display-panel';
  panel.className='fc-display-panel';
  panel.hidden=true;
  panel.setAttribute('role','dialog');
  panel.setAttribute('aria-modal','true');
  panel.setAttribute('aria-labelledby','fc-display-panel-title');
  panel.setAttribute('aria-label',t.title);
  const heading=document.createElement('strong');heading.id='fc-display-panel-title';heading.textContent=t.title;
  const panelHead=document.createElement('div');panelHead.className='fc-display-head';
  const closeTop=document.createElement('button');closeTop.type='button';closeTop.className='fc-display-close-top';closeTop.textContent='×';closeTop.setAttribute('aria-label',t.close);
  panelHead.append(heading,closeTop);
  const normalModeButton=document.createElement('button');
  normalModeButton.type='button';
  normalModeButton.className='fc-display-action';
  normalModeButton.textContent=t.normalMode;
  normalModeButton.addEventListener('click',()=>applyTheme('light'));
  const darkModeButton=document.createElement('button');
  darkModeButton.type='button';
  darkModeButton.className='fc-display-action';
  darkModeButton.textContent=t.theme;
  darkModeButton.addEventListener('click',()=>applyTheme('dark'));
  const themeModes=document.createElement('div');
  themeModes.className='fc-theme-mode-options';
  themeModes.setAttribute('role','group');
  themeModes.setAttribute('aria-label',t.accessibility);
  themeModes.append(normalModeButton,darkModeButton);
  const status=document.createElement('p');status.className='fc-display-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.setAttribute('aria-atomic','true');
  const close=document.createElement('button');close.type='button';close.className='fc-display-close';close.textContent=t.close;
  let previousBodyOverflow='';
  const closePanel=()=>{panel.hidden=true;backdrop.hidden=true;open.setAttribute('aria-expanded','false');document.body.style.overflow=previousBodyOverflow;};
  close.addEventListener('click',()=>{closePanel();open.focus();});
  closeTop.addEventListener('click',()=>{closePanel();open.focus();});
  backdrop.addEventListener('click',()=>{closePanel();open.focus();});
  const openPanel=()=>{
    previousBodyOverflow=document.body.style.overflow;
    panel.hidden=false;backdrop.hidden=false;document.body.style.overflow='hidden';
    open.setAttribute('aria-expanded','true');
    panel.scrollTop=0;
    closeTop.focus({preventScroll:true});
    panel.scrollTop=0;
  };
  open.addEventListener('click',()=>{if(panel.hidden)openPanel();else{closePanel();open.focus();}});

  document.addEventListener('keydown',event=>{
    if(panel.hidden)return;
    if(event.key==='Escape'){closePanel();open.focus();return;}
    if(event.key==='Tab'){
      const focusable=Array.from(panel.querySelectorAll('button:not([disabled]),select:not([disabled]),input:not([disabled]),[tabindex]:not([tabindex="-1"])')).filter(el=>!el.hidden&&el.getClientRects().length>0);
      if(!focusable.length){event.preventDefault();return;}
      const first=focusable[0],last=focusable[focusable.length-1];
      if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
      else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
    }
  });
  // Regional controls are staged in a hidden compatibility node for FCLocale.
  // The visible currency, country/format and units controls are mounted in Settings.
  panel.append(panelHead);
  const currencyControl=document.querySelector('.fc-currency-control');
  const countryControl=document.querySelector('.fc-country-control');
  const formatControl=document.querySelector('.fc-format-control');
  const unitControl=document.querySelector('.fc-unit-control');
  const countrySelect=countryControl?.querySelector('select');
  const localeSelect=formatControl?.querySelector('select');
  const countryFormatLabel=document.createElement('label');
  countryFormatLabel.className='fc-country-format-control';
  const countryFormatText=document.createElement('span');
  countryFormatText.textContent=t.countryFormat;
  const countryFormatSelect=document.createElement('select');
  countryFormatSelect.id='fc-country-format-display';
  countryFormatSelect.setAttribute('aria-label',t.countryFormat);
  if(countrySelect&&localeSelect){
    const countryCodes=new Set(Array.from(countrySelect.options,option=>option.value));
    Array.from(localeSelect.options).forEach(localeOption=>{
      const locale=localeOption.value;
      const country=locale.split('-').pop().toUpperCase();
      if(!countryCodes.has(country))return;
      const option=document.createElement('option');
      option.value=country+'|'+locale;
      option.textContent=localeOption.textContent;
      countryFormatSelect.appendChild(option);
    });
    const currentValue=countrySelect.value+'|'+localeSelect.value;
    if(!Array.from(countryFormatSelect.options).some(option=>option.value===currentValue)){
      const option=document.createElement('option');
      option.value=currentValue;
      option.textContent=(countrySelect.selectedOptions[0]?.textContent||countrySelect.value)+' · '+(localeSelect.selectedOptions[0]?.textContent||localeSelect.value);
      countryFormatSelect.appendChild(option);
    }
    countryFormatSelect.value=currentValue;
    const syncCountryFormat=()=>{
      const value=countrySelect.value+'|'+localeSelect.value;
      if(!Array.from(countryFormatSelect.options).some(option=>option.value===value)){
        const localeOption=Array.from(localeSelect.options).find(option=>option.value===localeSelect.value);
        const countryOption=Array.from(countrySelect.options).find(option=>option.value===countrySelect.value);
        const option=document.createElement('option');
        option.value=value;
        option.textContent=(countryOption?.textContent||countrySelect.value)+' · '+(localeOption?.textContent||localeSelect.value);
        countryFormatSelect.appendChild(option);
      }
      countryFormatSelect.value=value;
    };
    window.addEventListener('fc:locale-ready',syncCountryFormat,{once:true});
    window.addEventListener('fc:localechange',syncCountryFormat);
    countryFormatSelect.addEventListener('change',()=>{
      const [country,locale]=countryFormatSelect.value.split('|');
      const preferredCurrency=window.FCLocale?.getCurrency();
      countrySelect.value=country;
      localeSelect.value=locale;
      countrySelect.dispatchEvent(new Event('change',{bubbles:true}));
      localeSelect.dispatchEvent(new Event('change',{bubbles:true}));
      if(preferredCurrency)window.FCLocale?.setCurrency(preferredCurrency);
      syncCountryFormat();
    });
    countryFormatLabel.append(countryFormatText,countryFormatSelect);
    countrySelect.tabIndex=-1;
    localeSelect.tabIndex=-1;
    const compatibilityControls=document.createElement('div');
    compatibilityControls.className='fc-locale-compat-controls';
    compatibilityControls.setAttribute('aria-hidden','true');
    compatibilityControls.append(countryControl,formatControl);
    regionalControlsSource.appendChild(compatibilityControls);
  }
  if(currencyControl?.querySelector('.fc-language-label'))currencyControl.querySelector('.fc-language-label').textContent=t.currency;
  if(unitControl?.querySelector('.fc-language-label'))unitControl.querySelector('.fc-language-label').textContent=t.units;
  // Language stays discoverable in the header; regional preferences belong in Settings.
  const addSectionHeading=text=>{
    const section=document.createElement('h3');
    section.className='fc-settings-section-heading';
    section.textContent=text;
    panel.append(section);
  };
  // Mirror the visible Header preferences inside Settings so visitors can
  // manage the same site-wide choices from either location.
  addSectionHeading(t.siteSettings);
  const siteSettingsControls=document.createElement('div');
  siteSettingsControls.className='fc-settings-site-controls';
  const mirrorSiteControl=(source,target=siteSettingsControls)=>{
    if(!source)return;
    const mirror=source.cloneNode(true);
    const sourceSelect=source.querySelector('select');
    const mirrorSelect=mirror.querySelector('select');
    if(!sourceSelect||!mirrorSelect)return;
    mirrorSelect.removeAttribute('id');
    mirrorSelect.value=sourceSelect.value;
    const sync=()=>{mirrorSelect.value=sourceSelect.value;};
    sourceSelect.addEventListener('change',sync);
    window.addEventListener('fc:localechange',sync);
    mirrorSelect.addEventListener('change',()=>{
      sourceSelect.value=mirrorSelect.value;
      sourceSelect.dispatchEvent(new Event('change',{bubbles:true}));
      sync();
    });
    target.appendChild(mirror);
  };
  const headerLanguageControl=activeHeader.querySelector('.fc-language-control');
  mirrorSiteControl(headerLanguageControl);
  if(currencyControl)siteSettingsControls.appendChild(currencyControl);
  panel.append(siteSettingsControls);
  addSectionHeading(t.region);
  const regionalSettingsControls=document.createElement('div');
  regionalSettingsControls.className='fc-settings-site-controls';
  if(countryFormatSelect.options.length)regionalSettingsControls.appendChild(countryFormatLabel);
  if(unitControl)regionalSettingsControls.appendChild(unitControl);
  panel.append(regionalSettingsControls);
  addSectionHeading(t.accessibility);
  panel.append(themeModes);
  const quickDivider=document.createElement('div');
  quickDivider.className='fc-display-settings-divider';
  quickDivider.setAttribute('aria-hidden','true');
  panel.append(quickDivider);
  addSectionHeading(t.quick);
  panel.append(status,close);

  // The trigger is mounted in the shared Footer after the Footer is ready.
  document.body.appendChild(open);
  document.body.append(backdrop,panel);
  applyTheme(initialTheme);
  document.documentElement.removeAttribute('data-fc-text-size');
  document.documentElement.removeAttribute('data-fc-contrast');
  document.documentElement.classList.remove('fc-reduce-motion');
  try{localStorage.removeItem('fc-display-size');localStorage.removeItem('fc-display-contrast');localStorage.removeItem('fc-display-motion');}catch(_){}
})();


/* Keep every preference and quick action in one floating Settings panel.
   The global header and footer remain reserved for site navigation and brand content. */
const mountSettingsQuickActions=()=>{
  const trigger=document.getElementById('fc-display-settings');
  const panel=document.getElementById('fc-display-panel');
  if(!trigger||!panel||document.getElementById('fc-settings-quick-actions'))return;
  const language=(document.documentElement.lang||'en').toLowerCase().split('-')[0];
  const copy={
    en:{install:'Install Friendly Calculator',assistant:'Get free guidance',help:'Install Friendly Calculator for an app-like shortcut. Previously visited public pages may be available offline; pages you have not opened before may still need an internet connection.',close:'Close',quick:'Quick actions'},
    hi:{install:'Friendly Calculator इंस्टॉल करें',assistant:'मुफ़्त मार्गदर्शन लें',help:'ऐप जैसे अनुभव के लिए Friendly Calculator इंस्टॉल करें। पहले खोले गए सार्वजनिक पेज ऑफलाइन उपलब्ध हो सकते हैं; नए पेजों के लिए इंटरनेट की आवश्यकता हो सकती है।',close:'बंद करें',quick:'त्वरित सुविधाएँ'},
    es:{install:'Instalar Friendly Calculator',assistant:'Orientación gratuita',help:'Instala Friendly Calculator como acceso directo. Las páginas públicas visitadas anteriormente pueden estar disponibles sin conexión.',close:'Cerrar',quick:'Acciones rápidas'},
    fr:{install:'Installer Friendly Calculator',assistant:'Conseils généraux gratuits',help:'Installez Friendly Calculator comme raccourci. Les pages publiques déjà consultées peuvent être disponibles hors connexion.',close:'Fermer',quick:'Actions rapides'},
    pt:{install:'Instalar Friendly Calculator',assistant:'Orientação gratuita',help:'Instale o Friendly Calculator como atalho. Páginas públicas já visitadas podem ficar disponíveis offline.',close:'Fechar',quick:'Ações rápidas'},
    ar:{install:'تثبيت Friendly Calculator',assistant:'إرشادات عامة مجانية',help:'ثبّت Friendly Calculator كاختصار للتطبيق. قد تتوفر الصفحات العامة التي زرتها سابقًا دون اتصال.',close:'إغلاق',quick:'إجراءات سريعة'},
    id:{install:'Instal Friendly Calculator',assistant:'Panduan gratis',help:'Instal Friendly Calculator sebagai pintasan aplikasi. Halaman publik yang pernah dibuka mungkin tersedia secara offline.',close:'Tutup',quick:'Aksi cepat'},
    bn:{install:'Friendly Calculator ইনস্টল করুন',assistant:'বিনামূল্যে সাধারণ নির্দেশনা',help:'অ্যাপের মতো ব্যবহারের জন্য Friendly Calculator ইনস্টল করুন। আগে দেখা পাবলিক পেজ অফলাইনে পাওয়া যেতে পারে।',close:'বন্ধ',quick:'দ্রুত কাজ'},
    ta:{install:'Friendly Calculator நிறுவு',assistant:'இலவசப் பொதுவழிகாட்டல்',help:'செயலி போன்ற அனுபவத்திற்கு Friendly Calculator-ஐ நிறுவவும். முன்பு பார்த்த பொது பக்கங்கள் இணையமின்றி கிடைக்கலாம்.',close:'மூடு',quick:'விரைவு செயல்கள்'},
    de:{install:'Friendly Calculator installieren',assistant:'Kostenlose allgemeine Hilfe',help:'Installieren Sie Friendly Calculator als App-Verknüpfung. Bereits besuchte öffentliche Seiten sind möglicherweise offline verfügbar.',close:'Schließen',quick:'Schnellaktionen'},
    ja:{install:'Friendly Calculator をインストール',assistant:'無料の一般ガイダンス',help:'アプリのように使うために Friendly Calculator をインストールします。以前に開いた公開ページはオフラインで利用できる場合があります。',close:'閉じる',quick:'クイック操作'},
    ru:{install:'Установить Friendly Calculator',assistant:'Бесплатные общие рекомендации',help:'Установите Friendly Calculator как приложение. Ранее открытые общедоступные страницы могут быть доступны офлайн.',close:'Закрыть',quick:'Быстрые действия'}
  }[language]||{install:'Install Friendly Calculator',assistant:'Get free guidance',help:'Install Friendly Calculator for an app-like shortcut. Previously visited public pages may be available offline.',close:'Close',quick:'Quick actions'};
  const quickActions=document.createElement('div');
  quickActions.id='fc-settings-quick-actions';
  quickActions.className='fc-settings-quick-actions';
  // Keep the install action and its help content together inside Settings.
  const installButton=document.getElementById('fc-pwa-install');
  if(installButton){
    installButton.textContent=copy.install;
    installButton.classList.add('fc-settings-quick-action');
    quickActions.appendChild(installButton);
  }
  const installHelp=document.getElementById('fc-pwa-help');
  if(installHelp){
    const helpText=installHelp.querySelector('p');
    if(helpText)helpText.textContent=copy.help;
    const helpClose=installHelp.querySelector('button');
    if(helpClose)helpClose.textContent=copy.close;
    installHelp.classList.add('fc-settings-inline-help');
    quickActions.appendChild(installHelp);
  }
  // Open Assistant remains a persistent on-page action, outside Settings.
  const assistantLauncher=document.getElementById('fc-ai-lazy-launch');
  if(assistantLauncher){
    assistantLauncher.textContent=copy.assistant;
    assistantLauncher.setAttribute('aria-label',copy.assistant);
    assistantLauncher.classList.remove('fc-settings-quick-action');
  }
  // Remove stale unlabeled controls left by older Settings panel versions.
  panel.querySelectorAll('button').forEach(button=>{
    const label=(button.textContent||'').trim()||button.getAttribute('aria-label')||button.getAttribute('title');
    if(!label)button.remove();
  });
  const status=panel.querySelector('.fc-display-status');
  const close=panel.querySelector('.fc-display-close');
  const insertBefore=status||close;
  if(insertBefore)panel.insertBefore(quickActions,insertBefore);
  else panel.appendChild(quickActions);
  // Place Settings as the final Footer navigation item, matching every other link.
  const footerNavigation=document.querySelector('footer.fc-global-footer .fc-global-footer-links');
  if(footerNavigation&&trigger.parentElement!==footerNavigation)footerNavigation.appendChild(trigger);
  else if(!footerNavigation&&trigger.parentElement!==document.body)document.body.appendChild(trigger);
  document.getElementById('fc-floating-tools')?.remove();
  trigger.textContent=(language==='hi'?'सेटिंग्स':language==='es'?'Ajustes':language==='fr'?'Paramètres':language==='de'?'Einstellungen':language==='ja'?'設定':language==='ru'?'Настройки':'Settings');
  trigger.setAttribute('aria-label',panel.getAttribute('aria-label')||'Settings & Accessibility');
  trigger.classList.add('fc-settings-hub-trigger','fc-footer-settings-link');
  document.getElementById('fc-settings-hub')?.remove();
};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mountSettingsQuickActions,{once:true});
else mountSettingsQuickActions();


// Store only calculator paths and page titles in this browser. Query strings are
// deliberately excluded so entered amounts or other input values are never saved.
if(isCalculatorRoute&&main){
  const recentKey='fc-recent-v1';
  const favouriteKey='fc-favourites-v1';
  const pageItem={url:location.pathname,title:(main.querySelector('h1')?.textContent||document.title||'Calculator').trim().slice(0,120)};
  const readItems=key=>{try{const value=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(value)?value.filter(item=>item&&typeof item.url==='string'&&item.url.startsWith('/')&&typeof item.title==='string'):[];}catch(_){return [];}};
  const writeItems=(key,items)=>{try{localStorage.setItem(key,JSON.stringify(items));return true;}catch(_){return false;}};
  const recent=readItems(recentKey).filter(item=>item.url!==pageItem.url);
  recent.unshift(pageItem);
  writeItems(recentKey,recent.slice(0,5));
  const heading=main.querySelector('h1');
  const existingFavourite=heading?.nextElementSibling?.classList.contains('fc-favourite-toggle')?heading.nextElementSibling:null;
  const favouriteButton=existingFavourite||document.createElement('button');
  if(!existingFavourite){
    favouriteButton.type='button';
    favouriteButton.className='fc-favourite-toggle';
  }
  const refreshFavourite=()=>{
    const saved=readItems(favouriteKey);
    const active=saved.some(item=>item.url===pageItem.url);
    favouriteButton.setAttribute('aria-pressed',String(active));
    favouriteButton.textContent=active?'★ Saved to favourites':'☆ Add to favourites';
  };
  favouriteButton.addEventListener('click',()=>{
    const saved=readItems(favouriteKey);
    const exists=saved.some(item=>item.url===pageItem.url);
    const next=exists?saved.filter(item=>item.url!==pageItem.url):[pageItem,...saved.filter(item=>item.url!==pageItem.url)].slice(0,20);
    if(writeItems(favouriteKey,next))refreshFavourite();
    else favouriteButton.textContent='Browser storage unavailable';
  });
  if(!existingFavourite&&heading)heading.insertAdjacentElement('afterend',favouriteButton);
  refreshFavourite();
}


/* Outbound UTM attribution for external links.
   Keep internal navigation clean and preserve existing campaign attribution. */
if (isProductionAnalyticsHost) {
  const isFriendlyCalculatorDomain = hostname => {
    const host = String(hostname || '').toLowerCase();
    return host === 'friendlycalculator.in' || host.endsWith('.friendlycalculator.in');
  };
  const getExternalHttpUrl = link => {
    if (!link || !link.getAttribute) return null;
    const rawHref = link.getAttribute('href');
    if (!rawHref || link.hasAttribute('download')) return null;
    try {
      const url = new URL(rawHref, location.href);
      if (!/^https?:$/.test(url.protocol) || isFriendlyCalculatorDomain(url.hostname)) return null;
      return url;
    } catch (_) {
      return null;
    }
  };
  const tagExternalLink = link => {
    const url = getExternalHttpUrl(link);
    if (!url) return null;
    if (link.dataset.fcUtmTagged === '1') return url;
    // Fill only missing UTM fields; never overwrite existing publisher/partner values.
    if (!url.searchParams.has('utm_source')) url.searchParams.set('utm_source', 'friendlycalculator.in');
    if (!url.searchParams.has('utm_medium')) url.searchParams.set('utm_medium', 'referral');
    link.setAttribute('href', url.toString());
    link.dataset.fcUtmTagged = '1';
    return url;
  };
  const tagExistingExternalLinks = () => {
    document.querySelectorAll('a[href]').forEach(tagExternalLink);
  };
  const observeExternalLinks = () => {
    if (typeof MutationObserver === 'undefined' || !document.documentElement) return;
    const observer = new MutationObserver(records => {
      records.forEach(record => {
        if (record.type === 'attributes') tagExternalLink(record.target);
        record.addedNodes.forEach(node => {
          if (!node || node.nodeType !== 1) return;
          if (typeof node.matches === 'function' && node.matches('a[href]')) tagExternalLink(node);
          if (typeof node.querySelectorAll === 'function') node.querySelectorAll('a[href]').forEach(tagExternalLink);
        });
      });
    });
    observer.observe(document.documentElement, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['href']
    });
  };
  const initialiseOutboundTracking = () => {
    tagExistingExternalLinks();
    observeExternalLinks();
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialiseOutboundTracking, { once: true });
  } else {
    initialiseOutboundTracking();
  }
  // Delegated handling also covers dynamically inserted links before navigation.
  document.addEventListener('click', event => {
    const link = event.target && typeof event.target.closest === 'function'
      ? event.target.closest('a[href]')
      : null;
    const url = tagExternalLink(link);
    if (!url || typeof window.gtag !== 'function') return;
    // Record only the destination domain; do not send link text, query values or user data.
    window.gtag('event', 'outbound_click', {
      link_domain: url.hostname.toLowerCase(),
      outbound: true
    });
  }, true);
}
})();

/* ===== Friendly Calculator — quality, AdSense & header search (single block) ===== */
(() => {
  'use strict';
  if (window.__fcFix) return;
  window.__fcFix = true;

  /* ---------- A. AdSense is explicit opt-in, never an automatic overlay ---------- */
  // Automatic ads can push the primary answer or calculator controls below the
  // fold. Pages must opt in with data-fc-enable-auto-ads="true" after a manual
  // placement review; the current navigation and calculator pages remain ad-free.
  const isProductionAdHost = String(window.location.hostname || '').toLowerCase() === 'friendlycalculator.in';
  const adsOptedIn = document.documentElement.dataset.fcEnableAutoAds === 'true';
  // Never show ads on noindex pages or on pages with too little original text.
  const adContentEligible = () => {
    const robots = document.querySelector('meta[name="robots"]');
    if (robots && /noindex/i.test(robots.getAttribute('content') || '')) return false;
    const main = document.querySelector('main');
    // Fail closed: missing primary content is not evidence of ad eligibility.
    if (!main) return false;
    const words = String(main.innerText || main.textContent || '').trim().split(/\s+/).filter(Boolean).length;
    return words >= 400;
  };
  if (isProductionAdHost && adsOptedIn && adContentEligible() && !document.querySelector('script[src*="adsbygoogle.js"]')) {
    const a = document.createElement('script');
    a.async = true;
    a.crossOrigin = 'anonymous';
    a.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7201974268016404';
    document.head.appendChild(a);
    // No bottom overlay/anchor ads; ad-safety.js keeps ads away from controls.
    if (!document.querySelector('script[src*="ad-safety.js"]')) {
      const safety = document.createElement('script');
      safety.src = '/assets/ad-safety.js';
      safety.defer = true;
      document.head.appendChild(safety);
    }
  }

  /* ---------- A2. Accessibility enhancements (skip link, live result regions) ---------- */
  if (!document.querySelector('script[src*="a11y-enhance.js"]')) {
    const a11y = document.createElement('script');
    a11y.src = '/assets/a11y-enhance.js';
    a11y.defer = true;
    document.head.appendChild(a11y);
  }

  /* ---------- B. Indexability is handled by adsense-curate.js. ---------- */
  /* ---------- C. De-duplicate repeated template blocks ---------- */
  const tidy = () => {
    const main = document.querySelector('main') || document.body;
    const seen = new Set();
    main.querySelectorAll('h2').forEach(h => {
      const t = h.textContent.trim().toLowerCase();
      if (!['related calculators','related tools','more free calculators'].includes(t)) return;
      if (!seen.has(t)) { seen.add(t); return; }
      let n = h.nextElementSibling;
      h.remove();
      while (n && n.tagName !== 'H2') { const nx = n.nextElementSibling; n.remove(); n = nx; }
    });
    const acts = document.querySelector('.fc-share-panel .fc-share-actions');
    if (acts && !acts.closest('details')) {
      const d = document.createElement('details');
      d.className = 'fc-fold';
      const s = document.createElement('summary');
      s.textContent = 'Share options';
      acts.parentNode.insertBefore(d, acts);
      d.appendChild(s);
      d.appendChild(acts);
    }
    if (!document.getElementById('fc-fold-css')) {
      const st = document.createElement('style');
      st.id = 'fc-fold-css';
      st.textContent = '.fc-fold>summary{min-height:40px;display:flex;align-items:center;cursor:pointer;font-weight:700;color:#8b6500}.fc-fold .fc-share-actions{margin-top:8px}';
      document.head.appendChild(st);
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tidy, { once: true });
  else tidy();

  /* ---------- D. Header search ---------- */
  const row = document.querySelector('.fc-top-row');
  if (!row) return;
  const nav = document.getElementById('fc-primary-navigation');
  const LANG = (document.documentElement.lang || 'en').slice(0, 2).toLowerCase();
  const PH = { en:'Search {count} calculators…', hi:'{count} कैलकुलेटर खोजें…', ar:'ابحث في {count} حاسبة…',
    ur:'{count} کیلکولیٹر تلاش کریں…', fa:'جست‌وجوی {count} ماشین‌حساب…', es:'Buscar {count} calculadoras…',
    fr:'Rechercher {count} calculatrices…', pt:'Pesquisar {count} calculadoras…', de:'{count} Rechner durchsuchen…',
    ja:'{count}件の計算機を検索…', ru:'Поиск среди {count} калькулятора…', bn:'{count} ক্যালকুলেটর খুঁজুন…' };

  if (!document.getElementById('fc-hs-style')) {
    const st = document.createElement('style');
    st.id = 'fc-hs-style';
    st.textContent = `
.fc-visually-hidden{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.fc-header-search{position:relative;flex:0 1 270px;min-width:190px;max-width:300px;margin:0}
.fc-header-search-field{display:flex;align-items:center;gap:6px;height:42px;padding:0 5px 0 12px;border:1px solid #52657a;border-radius:9px;background:#0e1b2b}
.fc-header-search-field:focus-within{border-color:#d8bd82;box-shadow:0 0 0 3px #d8bd8230}
.fc-header-search input{flex:1;min-width:0;height:38px;border:0;background:transparent;color:#fff;font:600 .88rem/1.2 system-ui,sans-serif}
.fc-header-search input::placeholder{color:#a9b7c5;font-weight:500}
.fc-header-search input:focus{outline:none}
.fc-header-search input:focus-visible{outline:3px solid #d8bd82;outline-offset:2px;border-radius:4px}
.fc-header-search-submit{display:inline-flex;align-items:center;justify-content:center;flex:0 0 32px;width:32px;height:32px;padding:0;border:0;border-radius:7px;background:#d8bd82;color:#101c2c;cursor:pointer}
.fc-header-search-submit svg{width:16px;height:16px;display:block}
.fc-header-search-submit:hover{background:#f0dfb5}
.fc-header-search-list{position:absolute;top:calc(100% + 6px);left:0;right:0;z-index:1500;max-height:min(60vh,420px);overflow-y:auto;padding:6px;border:1px solid #cbd5df;border-radius:10px;background:#fff;box-shadow:0 14px 34px #07132145}
.fc-header-search-list[hidden]{display:none}
.fc-header-search-option{display:flex;flex-direction:column;gap:2px;padding:8px 10px;border-radius:7px;color:#172638!important;text-decoration:none}
.fc-header-search-option strong{font-size:.88rem;font-weight:700}
.fc-header-search-option span{font-size:.72rem;color:#64717d}
.fc-header-search-option:hover,.fc-header-search-option[aria-selected="true"]{background:#edf2f6;text-decoration:none}
.fc-header-search-all{display:block;margin:4px 2px 2px;padding:9px 10px;border-top:1px solid #e2e8ee;color:#8b6500!important;font-size:.8rem;font-weight:750;text-decoration:none}
.fc-header-search-empty{margin:0;padding:11px 10px;color:#64717d;font-size:.82rem}
html[data-fc-theme="dark"] .fc-header-search-list{background:#142235;border-color:#40536a}
html[data-fc-theme="dark"] .fc-header-search-option{color:#edf3f8!important}
html[data-fc-theme="dark"] .fc-header-search-option span{color:#bdc9d5}
html[data-fc-theme="dark"] .fc-header-search-option:hover,html[data-fc-theme="dark"] .fc-header-search-option[aria-selected="true"]{background:#20334a}
@media(max-width:1120px){.fc-header-search{order:2;flex:1 1 100%;width:100%;max-width:none;margin:2px 0}}
@media(max-width:760px){
 .fc-top-row>.fc-header-search{grid-column:1/-1!important;grid-row:2!important;width:100%!important;max-width:none!important;margin:0!important}
 .fc-top-row>.fc-language-control{grid-row:3!important}
 .fc-top-row>.fc-global-links{grid-row:4!important}
 .fc-header-search-field{height:46px}
 .fc-header-search input{font-size:16px}
 .fc-header-search-list{max-height:min(52vh,340px)}


/* Precision mobile header/search layout: one clean search control, no clipped nav. */
@media(max-width:760px){
 html body header.fc-global-header .fc-top-row{
  display:grid!important;
  grid-template-columns:minmax(0,1fr) auto!important;
  grid-template-rows:auto auto auto!important;
  align-items:center!important;
  column-gap:12px!important;
  row-gap:12px!important;
  width:min(100% - 32px,680px)!important;
  min-width:0!important;
  margin-inline:auto!important;
  padding:12px 0!important;
 }
 html body header.fc-global-header .fc-top-row>.fc-global-brand{
  grid-column:1!important;grid-row:1!important;
  width:auto!important;min-width:0!important;max-width:100%!important;
  white-space:normal!important;overflow-wrap:anywhere;
 }
 html body header.fc-global-header .fc-top-row>.fc-nav-toggle{
  grid-column:2!important;grid-row:1!important;
  justify-self:end!important;min-width:76px!important;
 }
 html body header.fc-global-header .fc-top-row>form.fc-header-search{
  grid-column:1/-1!important;grid-row:2!important;
  display:block!important;position:relative!important;
  width:100%!important;min-width:0!important;max-width:none!important;
  margin:0!important;padding:0!important;
 }
 html body header.fc-global-header .fc-top-row>nav.fc-global-links{
  grid-column:1/-1!important;grid-row:3!important;
  display:none!important;flex-direction:column!important;
  align-items:stretch!important;justify-content:flex-start!important;
  width:100%!important;min-width:0!important;max-width:100%!important;
  margin:0!important;padding:8px 0 2px!important;
  border-top:1px solid #40536a!important;
  white-space:normal!important;overflow:visible!important;
 }
 html body header.fc-global-header .fc-top-row>nav.fc-global-links.fc-nav-open{
  display:flex!important;
 }
 html body header.fc-global-header .fc-top-row>nav.fc-global-links>a{
  display:flex!important;align-items:center!important;
  min-height:44px!important;width:100%!important;
  padding:10px 4px!important;border-bottom:1px solid #34475d!important;
  white-space:normal!important;overflow-wrap:anywhere;
 }
 html body header.fc-global-header .fc-top-row>nav.fc-global-links .fc-language-control,
 html body header.fc-global-header .fc-top-row>nav.fc-global-links .fc-header-currency-control{
  display:grid!important;grid-template-columns:minmax(0,1fr)!important;
  gap:5px!important;width:100%!important;min-width:0!important;
  margin:0!important;padding:10px 4px!important;border:0!important;
 }
 html body header.fc-global-header .fc-top-row>nav.fc-global-links .fc-language-control select,
 html body header.fc-global-header .fc-top-row>nav.fc-global-links .fc-header-currency-control select{
  width:100%!important;min-width:0!important;max-width:100%!important;
  min-height:46px!important;
 }
 html body header.fc-global-header .fc-top-row>form.fc-header-search .fc-header-search-field{
  display:flex!important;align-items:center!important;
  width:100%!important;min-width:0!important;max-width:100%!important;
  height:54px!important;margin:0!important;padding:5px 6px 5px 16px!important;
  gap:8px!important;box-sizing:border-box!important;
  border:1px solid #60758c!important;border-radius:16px!important;
  background:#14283d!important;box-shadow:none!important;overflow:hidden!important;
 }
 html body header.fc-global-header .fc-top-row>form.fc-header-search .fc-header-search-field:focus-within{
  border-color:#e3c77f!important;box-shadow:0 0 0 3px #e3c77f30!important;
 }
 html body header.fc-global-header .fc-top-row>form.fc-header-search input{
  display:block!important;flex:1 1 0%!important;
  width:100%!important;min-width:0!important;max-width:100%!important;
  height:42px!important;min-height:42px!important;margin:0!important;padding:0!important;
  border:0!important;border-radius:0!important;outline:0!important;
  background:transparent!important;box-shadow:none!important;
  color:#f3f7fb!important;font:500 16px/1.3 system-ui,sans-serif!important;
  appearance:none!important;-webkit-appearance:none!important;
 }
 html body header.fc-global-header .fc-top-row>form.fc-header-search input::placeholder{
  color:#bdc9d5!important;opacity:1!important;
 }
 html body header.fc-global-header .fc-top-row>form.fc-header-search input:focus{
  border:0!important;outline:0!important;box-shadow:none!important;
 }
 html body header.fc-global-header .fc-top-row>form.fc-header-search .fc-header-search-submit{
  flex:0 0 42px!important;width:42px!important;height:42px!important;
  min-width:42px!important;min-height:42px!important;
  border-radius:12px!important;background:#e2c47c!important;color:#102238!important;
 }
 html body header.fc-global-header .fc-top-row>form.fc-header-search .fc-header-search-list{
  left:0!important;right:0!important;width:100%!important;max-width:100%!important;
  box-sizing:border-box!important;
 }
}
@media(min-width:761px){
 html body header.fc-global-header .fc-top-row>form.fc-header-search{
  flex:0 1 clamp(240px,25vw,340px)!important;
  width:clamp(240px,25vw,340px)!important;
  min-width:220px!important;max-width:340px!important;
 }
 html body header.fc-global-header .fc-top-row>form.fc-header-search .fc-header-search-field{
  width:100%!important;min-width:0!important;box-sizing:border-box!important;
 }
}
}`;
    document.head.appendChild(st);
  }

  const form = document.createElement('form');
  form.className = 'fc-header-search';
  form.setAttribute('role', 'search');
  form.setAttribute('action', '/');
  form.setAttribute('method', 'get');
  form.innerHTML =
    '<label class="fc-header-search-field">' +
      '<span class="fc-visually-hidden">Search all calculators</span>' +
      '<input type="search" name="q" placeholder="' + (PH[LANG] || PH.en).replace('{count}', 'calculators') + '" aria-label="Search calculators" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="fc-header-search-list">' +
      '<button type="submit" class="fc-header-search-submit" aria-label="Search calculators">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-4.2-4.2"></path></svg>' +
      '</button></label>' +
    '<div id="fc-header-search-list" class="fc-header-search-list" role="listbox" hidden></div>' +
    '<p class="fc-visually-hidden" role="status" aria-live="polite"></p>';
  if (nav && nav.parentNode === row) row.insertBefore(form, nav); else row.appendChild(form);

  const input = form.querySelector('input');
  // Use the generated canonical catalogue total, not raw search-index rows.
  const catalogueCountMeta = document.querySelector('meta[name="fc-catalogue-count"]');
  const catalogueCount = Number(String(catalogueCountMeta?.content || '').replace(/,/g, ''));
  if (Number.isSafeInteger(catalogueCount) && catalogueCount > 0) {
    input.placeholder = (PH[LANG] || PH.en).replace('{count}', catalogueCount.toLocaleString(LANG === 'hi' ? 'en-IN' : LANG));
  }
  const list = form.querySelector('#fc-header-search-list');
  const status = form.querySelector('[role="status"]');
  const STOP = new Set(['calculator','calculators','calculate','online','free','the','for','a','an','of','and','tool','tools']);
  const norm = v => String(v || '').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const esc = v => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let mp, ip, timer = 0, items = [], active = -1;

  const matcher = () => window.FriendlyCalculatorSearchMatcher
    ? Promise.resolve(window.FriendlyCalculatorSearchMatcher)
    : (mp = mp || new Promise((res, rej) => {
        const s = document.createElement('script');
        s.src = '/assets/calculator-search-matcher.js'; s.async = true;
        s.onload = () => window.FriendlyCalculatorSearchMatcher ? res(window.FriendlyCalculatorSearchMatcher) : rej(0);
        s.onerror = () => { mp = null; rej(0); };
        document.head.appendChild(s);
      }));

  const index = () => ip || (ip = fetch('/assets/calculator-search-index.json', { credentials: 'same-origin' })
    .then(r => { if (!r.ok) throw 0; return r.json(); })
    .then(d => Array.isArray(d) ? d.filter(x => x && typeof x.name === 'string' && typeof x.url === 'string') : [])
    .catch(() => { ip = null; throw 0; }));

  const close = () => {
    list.hidden = true; list.innerHTML = '';
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    active = -1; items = [];
  };

  const move = step => {
    if (!items.length) return;
    active = (active + step + items.length) % items.length;
    list.querySelectorAll('[role="option"]').forEach((n, i) => n.setAttribute('aria-selected', String(i === active)));
    input.setAttribute('aria-activedescendant', 'fc-hs-' + active);
    const n = list.querySelectorAll('[role="option"]')[active];
    if (n) n.scrollIntoView({ block: 'nearest' });
  };

  const draw = (hits, raw) => {
    const MAX_SUGGESTIONS = 6;
    items = hits.slice(0, MAX_SUGGESTIONS);
    list.innerHTML = items.length
      ? items.map((it, i) => '<a class="fc-header-search-option" role="option" id="fc-hs-' + i + '" aria-selected="false" href="' + esc(it.url) + '"><strong>' + esc(it.name) + '</strong><span>' + esc(it.category || 'Calculator') + '</span></a>').join('') +
        (hits.length > items.length ? '<a class="fc-header-search-all" href="/?q=' + encodeURIComponent(raw) + '">See all ' + hits.length + ' matching calculators →</a>' : '')
      : '<p class="fc-header-search-empty">No calculator found. Try a shorter name.</p>';
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    status.textContent = hits.length ? hits.length + ' calculators found.' : 'No matching calculators.';
  };

  async function run() {
    const raw = input.value.trim();
    const q = norm(raw);
    const terms = q.split(' ').filter(t => t && !STOP.has(t));
    if (q.length < 2 || !terms.length) { close(); return; }
    try {
      const [m, all] = await Promise.all([matcher(), index()]);
      if (input.value.trim() !== raw) return;
      const hits = [];
      for (const it of all) {
        const s = m.getCalculatorMatch(it, terms, raw, it.category || '');
        if (s !== null) hits.push({ it, s });
      }
      hits.sort((a, b) => b.s - a.s || a.it.name.localeCompare(b.it.name));
      const seenNames = new Set();
      const uniqueHits = hits.filter(({ it }) => {
        const key = norm(it.name);
        if (!key || seenNames.has(key)) return false;
        seenNames.add(key);
        return true;
      });
      draw(uniqueHits.map(h => h.it), raw);
    } catch (e) { close(); status.textContent = 'Search unavailable.'; }
  }

  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 120); });
  input.addEventListener('focus', () => { if (input.value.trim().length > 1 && !items.length) run(); });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
    else if (e.key === 'Escape') close();
    else if (e.key === 'Enter' && active >= 0 && items[active]) { e.preventDefault(); location.href = items[active].url; }
  });
  input.addEventListener('blur', () => setTimeout(close, 160));
  document.addEventListener('click', e => { if (!form.contains(e.target)) close(); });
  form.addEventListener('submit', close);

  const initial = new URLSearchParams(location.search).get('q');
  const homeInput = document.getElementById('fc-home-tool-search');
  if (initial && homeInput && !input.value) {
    homeInput.value = initial;
    homeInput.dispatchEvent(new Event('input', { bubbles: true }));
  }
})();

/* Load official bank-rate cards only on relevant financial calculator pages. */
(()=> {
  const p = location.pathname.toLowerCase();
  // Keep this enhancement on calculator detail routes only. Category hubs
  // can mention finance in their navigation, but must never receive a
  // finance-rate card inside an unrelated science or maths directory.
  const isCalculatorDetail = /\/calculators\/[^/]+\.html$/.test(p);
  const isFinanceHub = /\/calculator\/(?:finance-calculators|money-calculators|loan-calculators|tax|financial-planning|sub-tools)\.html$/.test(p);
  const isEligiblePath = /(?:sip|mutual-fund|lumpsum|fd-|fixed-deposit|rd-|recurring-deposit|simple-interest|compound-interest|savings|deposit|loan|emi|mortgage)/.test(p);
  if ((!isCalculatorDetail && !isFinanceHub) || !isEligiblePath) return;
  if (document.querySelector('script[data-fc-bank-rates-widget]')) return;
  const script = document.createElement('script');
  script.src = '/assets/bank-rates-widget.js?v=20261206-category-gate-v1';
  script.defer = true;
  script.setAttribute('data-fc-bank-rates-widget', '1');
  document.head.appendChild(script);
})();

/* Add accessible principal-versus-interest visuals and annual summaries on finance tools. */
(()=> {
  const p = location.pathname.toLowerCase();
  const title = (document.title || '').toLowerCase();
  if (!/(?:loan|emi|mortgage|sip|mutual|lump|fd-|fixed-deposit|rd-|recurring-deposit|ppf|epf|interest|investment|deposit|savings|cagr|tax|gst|salary|paycheck|finance|bond|retirement|inflation|credit-card|debt|dividend|stock|profit|commission|cash-flow|property)/.test(p + ' ' + title)) return;
  if (document.querySelector('script[data-fc-finance-visuals]')) return;
  const script = document.createElement('script');
  script.src = '/assets/finance-result-visuals.js?v=20261206';
  script.defer = true;
  script.setAttribute('data-fc-finance-visuals', '1');
  document.head.appendChild(script);
})();
