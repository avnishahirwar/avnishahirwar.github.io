const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const globalPage = fs.readFileSync(path.join(root, 'international', 'index.html'), 'utf8');

test('homepage presents Friendly Calculator as a global free calculator platform', () => {
  assert.match(home, /<h1>Free Online Calculators for India and Worldwide<\/h1>/);
  assert.doesNotMatch(home, /<h1>Free Online Calculators for India<\/h1>/);
  assert.match(home, /Calculators for users worldwide/);
  assert.match(home, /selected international calculators/);
  assert.match(home, /\/international\//);
});

test('homepage featured calculator selection does not claim unsupported usage rankings', () => {
  assert.match(home, /<h2 id="top20-title">Featured 20 Calculators<\/h2>/);
  assert.match(home, /A curated selection of useful calculators/);
  assert.doesNotMatch(home, /The calculators Indians use most|Top 20 Calculators in India|Top 20 Calculators in the World/);
  assert.match(home, /Featured 20 Global Calculators/);
});

test('Hindi About catalogue count and visible list match the published catalogue', () => {
  const hindiAbout = fs.readFileSync(path.join(root, 'hi/calculator/about.html'), 'utf8');
  assert.match(hindiAbout, /2,460 public calculators in the core catalogue plus 3 international calculator entries \(2,463 catalogue pages total\)/);
  assert.doesNotMatch(hindiAbout, /2,450 public calculators|2,453 catalogue pages total|2,460 public calculators in the core catalogue plus 3 international calculator entries \(2,453/);
  const start = hindiAbout.indexOf('<h2>Available calculators (2,463 tools)</h2>');
  const listStart = hindiAbout.indexOf('<ol>', start);
  const listEnd = hindiAbout.indexOf('</ol>', listStart);
  assert.ok(start >= 0 && listStart > start && listEnd > listStart);
  const list = hindiAbout.slice(listStart, listEnd);
  assert.equal((list.match(/<li><a href=/g) || []).length, 2463);
  for (const slug of [
    'ai-inference-cost-calculator.html','api-rate-limit-calculator.html',
    'cidr-subnet-calculator.html','cpu-performance-calculator.html',
    'ip-address-calculator.html','latency-bandwidth-product-calculator.html',
    'neural-network-parameter-calculator.html','robot-battery-runtime-calculator.html',
    'robot-gear-ratio-calculator.html','uptime-sla-calculator.html'
  ]) assert.ok(list.includes(slug), 'Hindi About list is missing ' + slug);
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
  assert.ok(shell.includes("const primaryLinks=[[nav.home,localeHome[currentLocale]],[nav.all,r+'site-directory.html'],links[2],links[3],['News','/news/']]"));
  assert.ok(shell.includes("const productLinks=[[productLabels.portal,productBase+'portal.html'],[productLabels.dashboard,productBase+'dashboard.html'],[productLabels.admin,productBase+'admin.html'],[productLabels.saas,productBase+'saas.html']]"));
  assert.ok(shell.includes("const moreCategoryLinks=["));
  for(const category of ["Economics","Insurance","Agriculture","International","Mathematics","Physics","Chemistry","Biology","Science"]){
    assert.ok(shell.includes("['"+category+"'"),category+" must be included in More navigation");
  }
  assert.ok(shell.includes('...moreCategoryLinks,links[4],links[5]'), 'Existing More menu links must remain after the new subject categories.');
  assert.match(shell,/fc-more-navigation/);
  assert.match(shell,/fc-all-calculators-link/);
  assert.match(shell,/moreLinks\.map\(navLink\)/);
  assert.match(shell,/nav\.embed/);
  assert.match(shell,/r\+'tax\.html'/);
});

test('selected language persists on English fallback pages without overriding localized route URLs', () => {
  const shell = fs.readFileSync(path.join(root, 'assets/site-shell.js'), 'utf8');
  const supportedDeclaration = shell.match(/const supportedUiLocales=(\{[^;]+\});/);
  const resolverDeclaration = shell.match(/const resolveUiLocale = \(\{[\s\S]*?\n\};/);
  assert.ok(supportedDeclaration, 'The canonical supported-locale registry must exist.');
  assert.ok(resolverDeclaration, 'The production locale resolver must exist.');
  const context = vm.createContext({});
  vm.runInContext(supportedDeclaration[0], context);
  vm.runInContext(resolverDeclaration[0], context);
  const resolve = vm.runInContext('resolveUiLocale', context);
  const supportedLocales = vm.runInContext('supportedUiLocales', context);
  const choose = (values) => resolve({ currentDocumentLocale: 'en', supportedLocales, ...values });

  assert.equal(choose({ pathLocale: '', savedUiLocale: 'hi', requestedUiLocale: 'de' }), 'hi',
    'A saved selection must beat a stale or conflicting lang query on an English fallback page.');
  assert.equal(choose({ pathLocale: 'hi', savedUiLocale: 'fr', requestedUiLocale: 'de' }), 'hi',
    'A localized route must remain authoritative over a saved preference.');
  assert.equal(choose({ pathLocale: 'uk', savedUiLocale: 'hi' }), 'uk',
    'The Ukrainian locale route must remain authoritative.');
  assert.equal(choose({ pathLocale: '', savedUiLocale: '', requestedUiLocale: '', currentDocumentLocale: 'en' }), 'en',
    'The first visit must retain English as the default source edition.');
  assert.equal(choose({ pathLocale: '', savedUiLocale: '', requestedUiLocale: 'es' }), 'es',
    'An explicit supported language query must be honored when no saved choice exists.');
});

test('language switching strips every locale prefix, including Ukrainian, before building the next route', () => {
  const shell = fs.readFileSync(path.join(root, 'assets/site-shell.js'), 'utf8');
  const localeCodesDeclaration = shell.match(/const localeCodes=(\[[\s\S]*?\]);/);
  const prefixDeclaration = shell.match(/const localizedPathPrefix=new RegExp\([\s\S]*?\);/);
  assert.ok(localeCodesDeclaration && prefixDeclaration, 'The shared locale route-prefix matcher must exist.');
  const context = vm.createContext({});
  vm.runInContext(localeCodesDeclaration[0], context);
  vm.runInContext(prefixDeclaration[0], context);
  const prefix = vm.runInContext('localizedPathPrefix', context);
  assert.ok(vm.runInContext('localeCodes', context).includes('uk'));
  assert.equal('/uk/calculators/age-calculator.html'.replace(prefix, ''), '/calculators/age-calculator.html');
  assert.equal('/zh/calculators/basic-calculator.html'.replace(prefix, ''), '/calculators/basic-calculator.html');
  assert.equal('/calculators/age-calculator.html'.replace(prefix, ''), '/calculators/age-calculator.html');
});

test('shared footer retains Sitemap; regional preferences stay in Settings and Settings is the final Footer item', () => {
  const shell = fs.readFileSync(path.join(root, 'assets/site-shell.js'), 'utf8');
  assert.ok(shell.includes("en:['About','Methodology','Privacy','Terms','Disclaimer','Legal & Compliance','Embed','Sitemap','Contact','Advertising']"));
  assert.ok(shell.includes("'/sitemap.html'"), 'Shared footer must link to the complete sitemap.');
  assert.ok(shell.includes("footerLabelSet.push('News')") && shell.includes("footerPaths.push('/news/')"), 'Shared footer must expose the News section.');
  assert.ok(shell.includes("footerLabelSet.splice(2,0,'Editorial Policy')") && shell.includes("footerLabelSet.splice(8,0,'Developer Guide')") && shell.includes("footerPaths.splice(2,0,'/calculator/editorial-policy.html')") && shell.includes("footerPaths.splice(8,0,'/developers/')"), 'Shared footer must expose Editorial Policy and Developer Guide.');
  const headerStart = shell.indexOf('h.innerHTML=');
  const headerEnd = shell.indexOf('const reservedHeader', headerStart);
  const headerMarkup = shell.slice(headerStart, headerEnd);
  assert.ok(!headerMarkup.includes('fc-settings-row'), 'Legacy regional row must not be rendered in the header.');
  assert.ok(shell.includes('siteSettingsControls.appendChild(currencyControl)'), 'Currency remains functional in Settings.');
  assert.ok(shell.includes("headerCurrencySource.cloneNode(true)") && shell.includes("headerCurrencyControl.className='fc-header-currency-control'"), 'A separate currency selector must be mirrored into the Header without moving the Settings control.');
  assert.ok(shell.includes("headerCurrencySelect.id='fc-header-currency-select'") && shell.includes("headerLanguageControl.after(headerCurrencyControl)"), 'Display currency must appear immediately after Language in the Header with a unique ID.');
  assert.ok(shell.includes("window.FCLocale.setCurrency(headerCurrencySelect.value)") && shell.includes("window.addEventListener('fc:localechange',syncHeaderCurrency)") && shell.includes("window.addEventListener('fc:locale-ready',syncHeaderCurrency)"), 'Header currency changes must persist through FCLocale and stay synchronized with Settings.');

  assert.ok(shell.includes("regionalMarkup.innerHTML=currencyControl+countryControl+unitControl") && shell.includes("regionalControlsSource.append(...regionalMarkup.children)"), 'Country & format and Units must remain staged for Settings.');
  assert.ok(shell.includes("regionalSettingsControls.appendChild(countryFormatLabel)") && shell.includes("regionalSettingsControls.appendChild(unitControl)") && shell.includes("panel.append(regionalSettingsControls)"), 'Country & format and Units remain available as synchronized Settings mirrors.');
  assert.ok(shell.includes("if(p==='/'&&currentLocale!=='en')location.replace(localeHome[currentLocale]+location.search+location.hash)"), 'The root page must respect a saved or browser-supported language preference by default.');
  assert.ok(!headerMarkup.includes('Sitemap'), 'Sitemap must not appear in the All Calculators dropdown.');
  assert.ok(shell.includes('markCurrentNavigation(activeHeader.querySelector(\'#fc-primary-navigation\'))') && shell.includes('markCurrentNavigation(f.querySelector(\'.fc-global-footer-links\'))'), 'Only the current page item should be highlighted in each navigation region.');
  assert.ok(shell.includes('const activeHeader=h;'), 'Active state must target the mounted canonical header, not a replaced legacy node.');
  assert.ok(shell.includes('fc-regional-settings-source'), 'Original country and locale controls must remain available for locale compatibility.');
  assert.ok(shell.includes('regionalControlsSource.innerHTML=formatControl'), 'The hidden date-format selector must preserve the global locale compatibility contract without duplicate visible control IDs.');
  assert.ok(shell.includes("siteSettingsControls.appendChild(currencyControl)") && shell.includes("regionalSettingsControls.appendChild(countryFormatLabel)") && shell.includes("regionalSettingsControls.appendChild(unitControl)"), 'Display currency, Country & format and Units remain mirrored in Settings.');
  assert.ok(!shell.includes('fc-display-language-row'), 'Language must not be repeated inside Settings.');
  assert.ok(shell.includes('themeModes.append(normalModeButton,darkModeButton)'), 'Accessibility must expose only Normal Mode and Dark Mode.');
  assert.ok(shell.includes('footerNavigation.appendChild(trigger)'), 'Settings must be the final item in shared Footer navigation.');
  assert.ok(shell.includes('fc-settings-site-controls') && shell.includes('mirrorSiteControl'), 'Settings must provide mirrors for language, currency, country/format and units.');
  assert.ok(!shell.includes('dock.appendChild(trigger)'), 'Settings must not be mounted in a floating dock.');
  const embedIndex = shell.indexOf("['Embed','/embed/']");
  const developerGuideIndex = shell.indexOf("['Developer Guide','/developers/']");
  const sitemapIndex = shell.indexOf("['Sitemap','/sitemap.html']");
  const contactIndex = shell.indexOf("['Contact','/calculator/contact.html']");
  assert.ok(embedIndex >= 0 && developerGuideIndex > embedIndex && sitemapIndex > developerGuideIndex && contactIndex > sitemapIndex, 'Legacy footer fallback must keep Embed, Developer Guide, Sitemap and Contact in order.');
  assert.ok(shell.includes("footerLinks.map(([n,u])=>") && shell.includes("'/sitemap.html',currentLocale==='hi'?'/hi/contact.html':r+'contact.html'"), 'Footer order must place Sitemap before Contact.');
  assert.ok(shell.includes("'fc-footer-settings-link'"), 'Settings must use the Footer navigation link styling.');
  assert.ok(shell.includes("document.querySelectorAll('footer').forEach(oldFooter=>oldFooter.remove());"), 'Nested and duplicate footers must be consolidated into one shared footer.');
  assert.ok(shell.includes('.site-brand,.site-nav,.site-nav-wrap,.site-links,.nav'), 'Legacy navigation headers must be removed.');
  assert.ok(shell.includes('quickActions.appendChild(installButton)'), 'Install action must be placed inside Settings Quick Actions.');
  assert.ok(!shell.includes('footerInner.appendChild(button)'), 'Install action must not be placed in the Footer.');
  assert.ok(shell.includes('if(!label)button.remove();'), 'Blank legacy buttons must not remain in Settings.');
  assert.ok(shell.includes('quickActions.appendChild(installButton)'), 'Install action must stay inside Settings Quick Actions.');
  assert.ok(!shell.includes('quickActions.appendChild(assistantLauncher)'), 'Open Assistant must remain outside Settings Quick Actions.');
  assert.ok(shell.includes('document.body.appendChild(launcher)') && shell.includes("document.querySelector('#fc-ai-launch')?.click()"), 'Open Assistant must remain a live on-page launcher.');
  assert.ok(shell.includes('const isFooterSocialLink=link=>') && shell.includes('!isFooterSocialLink(link)'), 'Social/contact links must appear only in the dedicated icon row, not duplicated in footer text links.');
  assert.ok(shell.includes('aria-label="Instagram" title="Instagram"') && shell.includes('aria-label="LinkedIn" title="LinkedIn"') && shell.includes('aria-label="Email" title="Email"'), 'Footer social icons must retain accessible names for Instagram, LinkedIn and Email.');
  assert.ok(shell.includes('<svg viewBox="0 0 24 24" aria-hidden="true"') && shell.includes('class="fc-social-link"'), 'Footer social links must render actual inline SVG icons, not text-only labels.');
  assert.ok(fs.readFileSync(path.join(root, 'assets/site-shell.css'), 'utf8').includes('footer.fc-global-footer .fc-social-links .fc-social-link{') && fs.readFileSync(path.join(root, 'assets/site-shell.css'), 'utf8').includes('border-radius:50%!important'), 'Footer social icon controls must retain a circular shape.');
  assert.ok(shell.includes("trigger.textContent=(language==='hi'?") && !shell.includes("trigger.textContent='⚙ '+"), 'Settings label must not include the gear symbol.');
  assert.ok(shell.includes("status.setAttribute('aria-atomic','true')") && fs.readFileSync(path.join(root, 'assets/site-shell.css'), 'utf8').includes('clip-path:inset(50%)'), 'Theme status remains accessible but is not repeated visibly under the mode buttons.');
});


test('header order places Login immediately before Language and keeps Sitemap only in Footer', () => {
  const shell = fs.readFileSync(path.join(root, 'assets/site-shell.js'), 'utf8');
  const headerStart = shell.indexOf('h.innerHTML=');
  const headerEnd = shell.indexOf('const reservedHeader', headerStart);
  const headerMarkup = shell.slice(headerStart, headerEnd);
  assert.ok(headerMarkup.indexOf('navLink(links[6])') < headerMarkup.indexOf('languageControl'), 'Language must follow Login.');
  assert.ok(!headerMarkup.includes('/sitemap.html'), 'Header must not link to Sitemap.');
  assert.ok(shell.includes("markCurrentNavigation(activeHeader.querySelector('#fc-primary-navigation'))"));
  assert.ok(shell.includes("markCurrentNavigation(f.querySelector('.fc-global-footer-links'))"));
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
  assert.match(shell, /const initialTheme=theme==='dark'\?'dark':'light'/);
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
  assert.match(shell,/\[nav\.all,r\+'site-directory\.html'\]/);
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
  assert.match(css, /footer\.fc-global-footer\{[\s\S]*?padding:16px 0 0!important/);
  assert.match(css, /footer\.fc-global-footer \.fc-global-footer-inner\{[\s\S]*?width:min\(1440px,96%\)!important/);
  assert.match(css, /footer\.fc-global-footer \.fc-footer-top\{[\s\S]*?min-height:64px!important/);
  assert.match(css, /@media\(max-width:760px\)[\s\S]*?footer\.fc-global-footer \.fc-global-footer-inner\{width:92%!important/);
});


test('regional defaults follow the visitor browser region and preserve explicit saved choices', () => {
  const locale = fs.readFileSync(path.join(root, 'assets/global-locale.js'), 'utf8');
  assert.ok(locale.includes("navigator.languages?.[0]||navigator.language"), 'Browser locale must be used for first-visit regional defaults.');
  assert.ok(locale.includes("read(COUNTRY_KEY,detectedCountry"), 'A saved country must override the detected browser country.');
  assert.ok(locale.includes("const detectedCountry=isIndiaPath?'IN':") && locale.includes("let currencyDefault=country==='IN'?'INR':(COUNTRY_CURRENCY[country]||browserCurrency)") && locale.includes("read(CURRENCY_KEY,currencyDefault"), 'India/Hindi routes must default through the detected India country; saved country and currency choices must remain authoritative.');
  assert.ok(locale.includes("read(LOCALE_KEY,COUNTRY_LOCALE[country]||detectedFormat"), 'Number/date format must default from the selected or detected locale.');
  assert.ok(locale.includes("read(UNIT_KEY,browserRegion==='US'?'imperial':'metric'"), 'Measurement units must default by visitor region and retain saved preference.');
});


test('regional selectors retain original IDs and move into Settings instead of the Header', () => {
  const shell = fs.readFileSync(path.join(root, 'assets/site-shell.js'), 'utf8');
  assert.ok(shell.includes('regionalControlsSource.innerHTML=formatControl'), 'Original locale selector remains available to FCLocale.');
  assert.ok(shell.includes('regionalMarkup.innerHTML=currencyControl+countryControl+unitControl'), 'Original country and units controls are staged for compatibility.');
  assert.ok(shell.includes("countryFormatLabel.className='fc-country-format-control'"), 'Country & format uses one combined visible selector.');
  assert.ok(shell.includes('compatibilityControls.append(countryControl,formatControl)'), 'Original locale controls remain hidden for compatibility listeners.');
  assert.ok(!shell.includes('primaryNav.append(currencyControl,countryFormatLabel,unitControl)'));
  assert.ok(shell.includes('siteSettingsControls.appendChild(currencyControl)'));
  assert.ok(shell.includes("siteSettingsControls.appendChild(currencyControl)") && shell.includes("regionalSettingsControls.appendChild(countryFormatLabel)") && shell.includes("regionalSettingsControls.appendChild(unitControl)"), 'All regional preferences are mirrored in Settings.');
  const css = fs.readFileSync(path.join(root, 'assets/site-shell.css'), 'utf8');
  assert.ok(css.includes('.fc-global-links>.fc-country-format-control') && css.includes('height:44px!important'), 'Header regional selectors share equal sizing.');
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
  assert.ok(shell.indexOf('const isHeaderOnlyCategoryLink=') < shell.indexOf('try {'), 'The shared Footer filter must be declared outside the fallback try block so every Footer renderer can access it.');
  assert.ok(shell.indexOf('const isFooterDirectoryLink=') < shell.indexOf('try {'), 'The shared directory-link filter must be available to the canonical Footer renderer outside the fallback try block.');
  assert.equal((shell.match(/const isHeaderOnlyCategoryLink=/g) || []).length, 1, 'Header-only category filter must have one shared declaration.');
  assert.equal((shell.match(/const isFooterDirectoryLink=/g) || []).length, 1, 'Directory filter must have one shared declaration to avoid duplicate-const parse errors.');
  for (const [label, href] of categoryLinks) {
    assert.ok(shell.includes("['" + label + "','" + href + "']") || shell.includes("'" + href + "'"), 'Header/category destination must remain configured: ' + label);
  }
  assert.ok(!shell.includes('<nav class="fc-footer-category-links"'), 'The duplicate category Footer navigation must not be rendered.');
  assert.ok(!shell.includes("['Home','/']") && !shell.includes("['Blog','/blog/']"), 'Home and Blog must not be added to required Footer links.');
});


test('language selector refreshes the published locale catalogue instead of reusing stale Coming soon labels', () => {
  const shell = fs.readFileSync(path.join(root, 'assets/site-shell.js'), 'utf8');
  const catalogue = JSON.parse(fs.readFileSync(path.join(root, 'config/language-catalogue.json'), 'utf8'));
  assert.match(shell, /fetch\('\/config\/language-catalogue\.json\?v=20261125-1',\{cache:'no-store',credentials:'same-origin'\}\)/);
  assert.equal(catalogue.locales.length, catalogue.total, 'Every configured locale must be represented in the catalogue.');
  assert.ok(catalogue.locales.some(locale => locale.code === 'hi'), 'Hindi must remain in the language catalogue.');
  assert.ok(catalogue.locales.some(locale => locale.code === 'en'), 'English must remain in the language catalogue.');
});
