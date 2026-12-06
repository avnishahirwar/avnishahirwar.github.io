const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const globalPage = fs.readFileSync(path.join(root, 'international', 'index.html'), 'utf8');

function includesEitherQuoteStyle(source, snippet) {
  return source.includes(snippet) || source.includes(snippet.replace(/'/g, '"'));
}

test('homepage presents Friendly Calculator as a global free calculator platform', () => {
  assert.match(home, /<h1>Free Online Calculators for India and Worldwide<\/h1>/);
  assert.doesNotMatch(home, /<h1>Free Online Calculators for India<\/h1>/);
  assert.match(home, /Calculators for users worldwide/);
  assert.match(home, /selected international calculators/);
  assert.match(home, /\/international\//);
});

test('international directory links only to existing country-oriented and general-purpose tools', () => {
  for (const route of [
    '/calculators/mortgage-calculator.html',
    '/calculators/401k-calculator.html',
    '/international/vat-calculator.html',
    '/calculators/sales-tax-calculator.html',
    '/calculators/currency-converter-calculator.html',
    '/calculators/tip-calculator.html',
    '/calculator/tax.html',
    '/calculator/finance-calculators.html'
  ]) {
    assert.ok(fs.existsSync(path.join(root, route.replace(/^\//, ''))), 'Missing linked route: ' + route);
    assert.ok(globalPage.includes('href="' + route + '"'), 'International directory does not link to: ' + route);
  }
});

test('international directory has self-canonical, English language metadata and a clear estimate disclaimer', () => {
  assert.match(globalPage, /<html lang="en">/);
  assert.match(globalPage, /rel="canonical" href="https:\/\/friendlycalculator\.in\/international\//);
  assert.match(globalPage, /hreflang="x-default"/);
  assert.match(globalPage, /not tax, legal, financial or investment advice/i);
  assert.match(globalPage, /does not automatically determine US state, county or city rates/i);
});

test('global landing page is discoverable from homepage and uses the shared site shell', () => {
  assert.match(home, /href="\/international\/"/);
  assert.match(globalPage, /\/assets\/site-shell\.js/);
  assert.match(globalPage, /\/assets\/site-shell\.css/);
});

test('primary navigation follows category order and exposes the international hub in the All menu', () => {
  const shell=fs.readFileSync(path.join(root,'assets/site-shell.js'),'utf8');
  assert.ok(includesEitherQuoteStyle(shell, "const primaryLinks=[[nav.home,localeHome[currentLocale]],[nav.all,r+'site-directory.html'],links[2],links[3],['News','/news/']]"));
  assert.ok(includesEitherQuoteStyle(shell, "const productLinks=[[productLabels.portal,productBase+'portal.html'],[productLabels.dashboard,productBase+'dashboard.html'],[productLabels.admin,productBase+'admin.html'],[productLabels.saas,productBase+'saas.html']]"));
  assert.ok(shell.includes("const moreCategoryLinks=["));
  for(const category of ["Economics","Insurance","Agriculture","International","Mathematics","Physics","Chemistry","Biology","Science"]){
    assert.ok(includesEitherQuoteStyle(shell, "['"+category+"'"),category+" must be included in More navigation");
  }
  assert.ok(shell.includes('...moreCategoryLinks,links[4],links[5]'), 'Existing More menu links must remain after the new subject categories.');
  assert.match(shell,/fc-more-navigation/);
  assert.match(shell,/fc-all-calculators-link/);
  assert.match(shell,/moreLinks\.map\(navLink\)/);
  assert.match(shell,/nav\.embed/);
  assert.match(shell,/r\+'tax\.html'/);
});

test('shared footer retains Sitemap; regional preferences stay in Settings and Settings is the final Footer item', () => {
  const shell = fs.readFileSync(path.join(root, 'assets/site-shell.js'), 'utf8');
  assert.ok(includesEitherQuoteStyle(shell, "en:['About','Methodology','Privacy','Terms','Disclaimer','Legal & Compliance','Embed','Sitemap','Contact','Advertising']"));
  assert.ok(includesEitherQuoteStyle(shell, "'/sitemap.html'"), 'Shared footer must link to the complete sitemap.');
  assert.ok(includesEitherQuoteStyle(shell, "footerLabelSet.push('News')") && includesEitherQuoteStyle(shell, "footerPaths.push('/news/')"), 'Shared footer must expose the News section.');
  assert.ok(includesEitherQuoteStyle(shell, "footerLabelSet.splice(2,0,'Editorial Policy')") && includesEitherQuoteStyle(shell, "footerLabelSet.splice(8,0,'Developer Guide')") && includesEitherQuoteStyle(shell, "footerPaths.splice(2,0,'/calculator/editorial-policy.html')") && includesEitherQuoteStyle(shell, "footerPaths.splice(8,0,'/developers/')"), 'Shared footer must expose Editorial Policy and Developer Guide.');
  const headerStart = shell.indexOf('h.innerHTML=');
  const headerEnd = shell.indexOf('const reservedHeader', headerStart);
  const headerMarkup = shell.slice(headerStart, headerEnd);
  assert.ok(!headerMarkup.includes('fc-settings-row'), 'Legacy regional row must not be rendered in the header.');
  assert.ok(shell.includes('currencyControl2&&siteSettingsControls.appendChild(currencyControl2)'), 'Currency remains functional in Settings.');
  assert.ok(shell.includes("headerCurrencySource.cloneNode(!0)") && includesEitherQuoteStyle(shell, "headerCurrencyControl.className='fc-header-currency-control'"), 'A separate currency selector must be mirrored into the Header without moving the Settings control.');
  assert.ok(includesEitherQuoteStyle(shell, "headerCurrencySelect.id='fc-header-currency-select'") && shell.includes("headerLanguageControl.after(headerCurrencyControl)"), 'Display currency must appear immediately after Language in the Header with a unique ID.');
  assert.ok(shell.includes("window.FCLocale.setCurrency(headerCurrencySelect.value)") && includesEitherQuoteStyle(shell, "window.addEventListener('fc:localechange',syncHeaderCurrency)") && includesEitherQuoteStyle(shell, "window.addEventListener('fc:locale-ready',syncHeaderCurrency)"), 'Header currency changes must persist through FCLocale and stay synchronized with Settings.');

  assert.ok(shell.includes("regionalMarkup.innerHTML=currencyControl+countryControl+unitControl") && shell.includes("regionalControlsSource.append(...regionalMarkup.children)"), 'Country & format and Units must remain staged for Settings.');
  assert.ok(shell.includes("regionalSettingsControls.appendChild(countryFormatLabel)") && shell.includes("regionalSettingsControls.appendChild(unitControl2)") && shell.includes("panel.append(regionalSettingsControls)"), 'Country & format and Units remain available as synchronized Settings mirrors.');
  assert.ok(includesEitherQuoteStyle(shell, "if(p==='/'&&currentLocale!=='en')location.replace(localeHome[currentLocale]+location.search+location.hash)"), 'The root page must respect a saved or browser-supported language preference by default.');
  assert.ok(!headerMarkup.includes('Sitemap'), 'Sitemap must not appear in the All Calculators dropdown.');
  assert.ok(includesEitherQuoteStyle(shell, "markCurrentNavigation(activeHeader.querySelector('#fc-primary-navigation'))") && includesEitherQuoteStyle(shell, "markCurrentNavigation(f.querySelector('.fc-global-footer-links'))"), 'Only the current page item should be highlighted in each navigation region.');
  assert.ok(shell.includes('const activeHeader=h;'), 'Active state must target the mounted canonical header, not a replaced legacy node.');
  assert.ok(shell.includes('fc-regional-settings-source'), 'Original country and locale controls must remain available for locale compatibility.');
  assert.ok(shell.includes('regionalControlsSource.innerHTML=formatControl'), 'The hidden date-format selector must preserve the global locale compatibility contract without duplicate visible control IDs.');
  assert.ok(shell.includes("currencyControl2&&siteSettingsControls.appendChild(currencyControl2)") && shell.includes("regionalSettingsControls.appendChild(countryFormatLabel)") && shell.includes("regionalSettingsControls.appendChild(unitControl2)"), 'Display currency, Country & format and Units remain mirrored in Settings.');
  assert.ok(!shell.includes('fc-display-language-row'), 'Language must not be repeated inside Settings.');
  assert.ok(shell.includes('themeModes.append(normalModeButton,darkModeButton)'), 'Accessibility must expose only Normal Mode and Dark Mode.');
  assert.ok(shell.includes('footerNavigation.appendChild(trigger)'), 'Settings must be the final item in shared Footer navigation.');
  assert.ok(shell.includes('fc-settings-site-controls') && shell.includes('mirrorSiteControl'), 'Settings must provide mirrors for language, currency, country/format and units.');
  assert.ok(!shell.includes('dock.appendChild(trigger)'), 'Settings must not be mounted in a floating dock.');
  const embedIndex = shell.indexOf('["Embed","/embed/"]') >= 0 ? shell.indexOf('["Embed","/embed/"]') : shell.indexOf("['Embed','/embed/']");
  const developerGuideIndex = shell.indexOf('["Developer Guide","/developers/"]') >= 0 ? shell.indexOf('["Developer Guide","/developers/"]') : shell.indexOf("['Developer Guide','/developers/']");
  const sitemapIndex = shell.indexOf('["Sitemap","/sitemap.html"]') >= 0 ? shell.indexOf('["Sitemap","/sitemap.html"]') : shell.indexOf("['Sitemap','/sitemap.html']");
  const contactIndex = shell.indexOf('["Contact","/calculator/contact.html"]') >= 0 ? shell.indexOf('["Contact","/calculator/contact.html"]') : shell.indexOf("['Contact','/calculator/contact.html']");
  assert.ok(embedIndex >= 0 && developerGuideIndex > embedIndex && sitemapIndex > developerGuideIndex && contactIndex > sitemapIndex, 'Legacy footer fallback must keep Embed, Developer Guide, Sitemap and Contact in order.');
  assert.ok(shell.includes("footerLinks.map(([n,u])=>") && includesEitherQuoteStyle(shell, "'/sitemap.html',currentLocale==='hi'?'/hi/contact.html':r+'contact.html'"), 'Footer order must place Sitemap before Contact.');
  assert.ok(shell.includes("fc-footer-settings-link"), 'Settings must use the Footer navigation link styling.');
  assert.ok(shell.includes('document.querySelectorAll("footer").forEach(oldFooter=>') && shell.includes('document.querySelectorAll("footer.fc-global-footer").forEach((duplicate,index)=>{index>0&&duplicate.remove()})'), 'Legacy footer links are preserved while duplicate shared footers are removed.');
  assert.ok(shell.includes('.site-brand,.site-nav,.site-nav-wrap,.site-links,.nav'), 'Legacy navigation headers must be removed.');
  assert.ok(shell.includes('quickActions.appendChild(installButton)'), 'Install action must be placed inside Settings Quick Actions.');
  assert.ok(!shell.includes('footerInner.appendChild(button)'), 'Install action must not be placed in the Footer.');
  assert.ok(shell.includes('if(!label)button.remove();'), 'Blank legacy buttons must not remain in Settings.');
  assert.ok(shell.includes('quickActions.appendChild(installButton)'), 'Install action must stay inside Settings Quick Actions.');
  assert.ok(!shell.includes('quickActions.appendChild(assistantLauncher)'), 'Open Assistant must remain outside Settings Quick Actions.');
  assert.ok(shell.includes('document.body.appendChild(launcher)') && includesEitherQuoteStyle(shell, "document.querySelector('#fc-ai-launch')?.click()"), 'Open Assistant must remain a live on-page launcher.');
  assert.ok(shell.includes('const isFooterSocialLink=link=>') && shell.includes('!isFooterSocialLink(link)'), 'Social/contact links must appear only in the dedicated icon row, not duplicated in footer text links.');
  assert.ok(shell.includes('aria-label="Instagram" title="Instagram"') && shell.includes('aria-label="LinkedIn" title="LinkedIn"') && shell.includes('aria-label="Email" title="Email"'), 'Footer social icons must retain accessible names for Instagram, LinkedIn and Email.');
  assert.ok(shell.includes('<svg viewBox="0 0 24 24" aria-hidden="true"') && shell.includes('class="fc-social-link"'), 'Footer social links must render actual inline SVG icons, not text-only labels.');
  assert.ok(fs.readFileSync(path.join(root, 'assets/site-shell.css'), 'utf8').includes('footer.fc-global-footer .fc-social-links .fc-social-link{') && fs.readFileSync(path.join(root, 'assets/site-shell.css'), 'utf8').includes('border-radius:50%!important'), 'Footer social icon controls must retain a circular shape.');
  assert.ok(shell.includes('trigger.textContent=language==="hi"?') && !shell.includes("trigger.textContent='⚙ '+"), 'Settings label must not include the gear symbol.');
  assert.ok(includesEitherQuoteStyle(shell, "status.setAttribute('aria-atomic','true')") && fs.readFileSync(path.join(root, 'assets/site-shell.css'), 'utf8').includes('clip-path:inset(50%)'), 'Theme status remains accessible but is not repeated visibly under the mode buttons.');
});


test('header order places Login immediately before Language and keeps Sitemap only in Footer', () => {
  const shell = fs.readFileSync(path.join(root, 'assets/site-shell.js'), 'utf8');
  const headerStart = shell.indexOf('h.innerHTML=');
  const headerEnd = shell.indexOf('const reservedHeader', headerStart);
  const headerMarkup = shell.slice(headerStart, headerEnd);
  assert.ok(headerMarkup.indexOf('navLink(links[6])') < headerMarkup.indexOf('languageControl'), 'Language must follow Login.');
  assert.ok(!headerMarkup.includes('/sitemap.html'), 'Header must not link to Sitemap.');
  assert.ok(includesEitherQuoteStyle(shell, "markCurrentNavigation(activeHeader.querySelector('#fc-primary-navigation'))"));
  assert.ok(includesEitherQuoteStyle(shell, "markCurrentNavigation(f.querySelector('.fc-global-footer-links'))"));
  const css = fs.readFileSync(path.join(root, 'assets/site-shell.css'), 'utf8');
  assert.ok(css.includes('.fc-global-footer-links a[aria-current="page"]'));
  assert.ok(css.includes('.fc-global-links>.fc-all-calculators-link'));
});

test('directory promotes the global hub and current tax category route', () => {
  const directory = fs.readFileSync(path.join(root, 'calculator/site-directory.html'), 'utf8');
  // Keep the global hub discoverable by both its canonical destination and descriptive link text.
  assert.match(directory, /href="\/international\/"/);
  assert.match(directory, /href="\/calculator\/tax\.html"/);
  assert.match(directory, /href="\/international\/">International Calculators<\/a>/);
});

test('static directory navigation is crawlable and uses the canonical tax category route', () => {
  const directory = fs.readFileSync(path.join(root, 'calculator/site-directory.html'), 'utf8');
  const header = directory.slice(directory.indexOf('<nav id="fc-primary-navigation"'), directory.indexOf('</nav>', directory.indexOf('<nav id="fc-primary-navigation"')));
  for (const route of [
    '/calculator/finance-calculators.html',
    '/calculator/tax.html',
    '/calculator/business-calculators.html',
    '/calculator/everyday-calculators.html',
    '/international/',
    '/calculator/site-directory.html'
  ]) assert.ok(header.includes('href="' + route + '"'), 'Missing crawlable header route: ' + route);
  assert.ok(!header.includes('/calculator/tax-calculators.html'), 'Retired tax category URL must not be in primary navigation');
});


test('Accessibility defaults to readable Normal Mode unless Dark Mode was explicitly saved', () => {
  const shell = fs.readFileSync(path.join(root, 'assets/site-shell.js'), 'utf8');
  const homepageShell = fs.readFileSync(path.join(root, 'assets/homepage-shell.js'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'assets/site-shell.css'), 'utf8');
  assert.match(shell, /initialTheme=read\(["']fc-display-theme["'],""\)===["']dark["']\?["']dark["']:["']light["']/);
  assert.match(homepageShell, /if\(currentTheme!=='dark'\)currentTheme='light'/);
  assert.match(shell, /normalModeButton\.addEventListener\('click',\(\)=>applyTheme\('light'\)\)/);
  assert.match(homepageShell, /normal\.addEventListener\('click',\(\)=>applyTheme\('light'\)\)/);
  assert.match(css, /html\[data-fc-theme="light"\]\{color-scheme:light\}/);
  assert.match(css, /\.fc-theme-mode-options \.fc-display-action\[aria-pressed="true"\][\s\S]*?color:#fff!important/);
  assert.match(css, /html\[data-fc-theme="dark"\] body>\.fc-display-panel \.fc-theme-mode-options \.fc-display-action\{[\s\S]*?color:#edf3f8!important/);
});

test('Tax and Salary calculators page does not repeat Home or All Calculators in the page body', () => {
  const page = fs.readFileSync(path.join(root, 'calculator/tax.html'), 'utf8');
  const body = page.slice(page.indexOf('<main'), page.indexOf('</main>'));
  assert.ok(!body.includes('<a href="/">Home</a>'), 'Remove the duplicate Home link from the page body.');
  assert.ok(!body.includes('<a href="/calculator/site-directory.html">All calculators</a>'), 'Remove the duplicate All Calculators link from the page body.');
  assert.ok(page.includes('<header>') && page.includes('<a href="/">Home</a>'), 'Keep the global Header Home link.');
});


test('All Calculators is a plain header link with no dropdown markup or behavior', () => {
  const shell = fs.readFileSync(path.join(root, 'assets/site-shell.js'), 'utf8');
  const headerStart = shell.indexOf('h.innerHTML=');
  const headerEnd = shell.indexOf('const reservedHeader', headerStart);
  const headerMarkup = shell.slice(headerStart, headerEnd);
  assert.ok(shell.includes('class="fc-all-calculators-link"'));
  assert.match(shell,/\[nav\.all,r\+["']site-directory\.html["']\]/);
  assert.ok(!headerMarkup.includes('fc-all-dropdown'));
  assert.ok(headerMarkup.includes('fc-more-navigation'), 'Secondary links use a separate More disclosure.');
  assert.ok(!headerMarkup.includes('fc-all-dropdown'));
  const fallbackStart = shell.indexOf('header.innerHTML =');
  const fallbackEnd = shell.indexOf('document.body.prepend(header)', fallbackStart);
  const fallbackMarkup = shell.slice(fallbackStart, fallbackEnd);
  assert.ok(fallbackMarkup.includes('href="/calculator/site-directory.html">All Calculators</a>'));
  assert.ok(!fallbackMarkup.includes('<details') && !fallbackMarkup.includes('<summary>'));
});

test('shared footer has identical responsive sizing rules across all public pages', () => {
  const css = fs.readFileSync(path.join(root, 'assets/site-shell.css'), 'utf8');
  assert.match(css, /\.fc-global-footer\{[^}]*padding:24px 0/);
  assert.match(css, /\.fc-global-footer-inner\{[^}]*width:min\(1160px,94%\)[^}]*flex-wrap:wrap/);
  assert.match(css, /\.fc-global-footer-links\{[^}]*display:flex[^}]*flex-wrap:wrap/);
  assert.ok(css.includes('width:min(1160px,94%)') && css.includes('flex-wrap:wrap'), 'Shared footer uses a fluid maximum width and wrapping layout across screen sizes.');
});


test('regional defaults follow the visitor browser region and preserve explicit saved choices', () => {
  const locale = fs.readFileSync(path.join(root, 'assets/global-locale.js'), 'utf8');
  assert.ok(locale.includes("navigator.languages?.[0]||navigator.language"), 'Browser locale must be used for first-visit regional defaults.');
  assert.ok(locale.includes("read(COUNTRY_KEY,detectedCountry"), 'A saved country must override the detected browser country.');
  assert.ok(locale.includes("const isHindiPath=/^\\/hi(?:\\/|$)/i.test(location.pathname||'')") && locale.includes("let currencyDefault=country==='IN'?'INR':(COUNTRY_CURRENCY[country]||browserCurrency)") && locale.includes("read(CURRENCY_KEY,currencyDefault"), 'Currency must default to INR for India/Hindi pages, otherwise from the selected or detected country, and a saved choice must win.');
  assert.ok(locale.includes("read(LOCALE_KEY,COUNTRY_LOCALE[country]||detectedFormat"), 'Number/date format must default from the selected or detected locale.');
  assert.ok(locale.includes("read(UNIT_KEY,browserRegion==='US'?'imperial':'metric'"), 'Measurement units must default by visitor region and retain saved preference.');
});


test('regional selectors retain original IDs and move into Settings instead of the Header', () => {
  const shell = fs.readFileSync(path.join(root, 'assets/site-shell.js'), 'utf8');
  assert.ok(shell.includes('regionalControlsSource.innerHTML=formatControl'), 'Original locale selector remains available to FCLocale.');
  assert.ok(shell.includes('regionalMarkup.innerHTML=currencyControl+countryControl+unitControl'), 'Original country and units controls are staged for compatibility.');
  assert.ok(includesEitherQuoteStyle(shell, "countryFormatLabel.className='fc-country-format-control'"), 'Country & format uses one combined visible selector.');
  assert.ok(shell.includes('compatibilityControls.append(countryControl2,formatControl2)'), 'Original locale controls remain hidden for compatibility listeners.');
  assert.ok(!shell.includes('primaryNav.append(currencyControl,countryFormatLabel,unitControl)'));
  assert.ok(shell.includes('currencyControl2&&siteSettingsControls.appendChild(currencyControl2)'));
  assert.ok(shell.includes("currencyControl2&&siteSettingsControls.appendChild(currencyControl2)") && shell.includes("regionalSettingsControls.appendChild(countryFormatLabel)") && shell.includes("regionalSettingsControls.appendChild(unitControl2)"), 'All regional preferences are mirrored in Settings.');
  const css = fs.readFileSync(path.join(root, 'assets/site-shell.css'), 'utf8');
  assert.ok(css.includes('.fc-country-format-control{display:flex') && css.includes('.fc-header-currency-control{display:inline-flex'), 'Country & format is styled in Settings and the mirrored currency control is styled in the Header.');
});

test('expanded More navigation renders every secondary link as a full-width menu card on mobile', () => {
  const shell = fs.readFileSync(path.join(root, 'assets/site-shell.js'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'assets/site-shell.css'), 'utf8');
  const serviceWorker = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.match(shell, /<details class="fc-more-navigation"><summary>[\s\S]*?<\/summary><div class="fc-more-menu">/);
  assert.match(shell, /moreLinks\.map\(navLink\)/);
  assert.match(css, /\.fc-top-row>\.fc-global-links\.fc-nav-open>\.fc-more-navigation\{[\s\S]*?width:100%!important/);
  assert.match(css, /\.fc-top-row>\.fc-global-links\.fc-nav-open>\.fc-more-navigation\[open\]>\.fc-more-menu\{[\s\S]*?display:grid!important/);
  assert.match(css, /\.fc-top-row>\.fc-global-links\.fc-nav-open>\.fc-more-navigation>\.fc-more-menu>a\{[^}]*width:100%!important[^}]*min-height:46px!important/);
  assert.match(serviceWorker, /friendly-calculator-public-v17/);
  assert.match(serviceWorker, /__fc_home_refresh/);
  assert.match(serviceWorker, /searchParams\.set\('__fc_home_refresh',\s*CACHE_NAME\)/);
});

test('shared Footer omits category links already available in the header', () => {
  const shell = fs.readFileSync(path.join(root, 'assets/site-shell.js'), 'utf8');
  const categoryLinks = [
    ['Home', '/'],
    ['Business', '/calculator/business-calculators.html'],
    ['Finance', '/calculator/finance-calculators.html'],
    ['Tax', '/calculator/tax.html'],
    ['Industry', '/calculator/industry-calculators.html'],
    ['Manufacturing', '/calculator/manufacturing-calculators.html'],
    ['Everyday', '/calculator/everyday-calculators.html'],
    ['Blog', '/blog/']
  ];
  assert.ok(shell.includes('fc-global-links'), 'Primary header navigation must remain available.');
  assert.ok(shell.includes("const footerCategoryHrefs=new Set("), 'Footer must explicitly filter header-only category destinations.');
  assert.ok(shell.includes('!isHeaderOnlyCategoryLink(link)&&!preservedFooterLinks.some'), 'Legacy Footer links must also filter header-only category destinations before cloning.');
  const footerModuleStart = shell.indexOf('const footerCategoryHrefs=');
  const footerTryStart = shell.indexOf('try{', footerModuleStart);
  assert.ok(footerModuleStart >= 0 && footerTryStart > footerModuleStart, 'Shared Footer filters must be declared before the fallback renderer try block.');
  assert.ok(shell.indexOf('isFooterDirectoryLink=', footerModuleStart) < footerTryStart, 'The shared directory-link filter must be available before the fallback Footer renderer.');
  assert.equal((shell.match(/isHeaderOnlyCategoryLink=/g) || []).length, 1, 'Header-only category filter must have one shared declaration.');
  assert.equal((shell.match(/isFooterDirectoryLink=/g) || []).length, 1, 'Directory filter must have one shared declaration to avoid duplicate-const parse errors.');
  for (const [label, href] of categoryLinks) {
    assert.ok(includesEitherQuoteStyle(shell, "['" + label + "','" + href + "']") || shell.includes("'" + href + "'") || shell.includes('"' + href + '"'), 'Header/category destination must remain configured: ' + label);
  }
  assert.ok(!shell.includes('<nav class="fc-footer-category-links"'), 'The duplicate category Footer navigation must not be rendered.');
  assert.ok(!shell.includes("['Home','/']") && !shell.includes("['Blog','/blog/']"), 'Home and Blog must not be added to required Footer links.');
});


test('language selector refreshes the published locale catalogue instead of reusing stale Coming soon labels', () => {
  const shell = fs.readFileSync(path.join(root, 'assets/site-shell.js'), 'utf8');
  const catalogue = JSON.parse(fs.readFileSync(path.join(root, 'config/language-catalogue.json'), 'utf8'));
  assert.match(shell, /fetch\(["']\/config\/language-catalogue\.json\?v=20261125-1["'],\{cache:["']no-store["'],credentials:["']same-origin["']\}\)/);
  assert.equal(catalogue.locales.length, catalogue.total, 'Every configured locale must be represented in the catalogue.');
  assert.ok(catalogue.locales.some(locale => locale.code === 'hi'), 'Hindi must remain in the language catalogue.');
  assert.ok(catalogue.locales.some(locale => locale.code === 'en'), 'English must remain in the language catalogue.');
});
