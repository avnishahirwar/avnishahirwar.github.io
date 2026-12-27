// Regression coverage for the current shared-shell markup and global navigation behaviour.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const globalPage = fs.readFileSync(path.join(root, 'international', 'index.html'), 'utf8');

test('homepage presents Friendly Calculator as a global free calculator platform', () => {
  assert.match(home, /<h1>Free Online Calculators for India, UK, US &amp; Worldwide<\/h1>/);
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
  assert.match(globalPage, /<html lang="en"(?:\s|>)/);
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
  assert.ok(shell.includes('primaryLinks=[[nav.home,localeHome[currentLocale]],links[1],["Economics",r+"economic-calculators.html"],["Insurance",r+"insurance-calculators.html"],[nav.all,r+"site-directory.html"],[currentLocale==="hi"?"मेरे टूल्स":"My Tools","/calculator/my-tools.html"],links[2],links[3],[nav.global,globalCalculatorsUrl]]'), "Business Tools, Economics and Insurance must be top-level Header items before All Calculators.");
  assert.ok(shell.includes('productLinks=[[productLabels.portal,productBase+"portal.html"],[productLabels.dashboard,productBase+"dashboard.html"],[productLabels.admin,productBase+"admin.html"],[productLabels.saas,productBase+"saas.html"]]'));
  assert.ok(shell.includes("moreCategoryLinks=["));
  for(const category of ["Agriculture","Mathematics","Physics","Chemistry","Biology","Science"]){
    const doubleQuoted = shell.includes('["'+category+'"');
    const singleQuoted = shell.includes("['"+category+"'");
    assert.ok(doubleQuoted || singleQuoted, category+" must remain included in More navigation");
  }
  const moreCategoryStart=shell.indexOf("moreCategoryLinks=[");
  const moreCategoryEnd=shell.indexOf("],moreLinks=",moreCategoryStart);
  const moreCategoryMarkup=shell.slice(moreCategoryStart,moreCategoryEnd);
  assert.ok(moreCategoryMarkup.includes("['Economics'") && moreCategoryMarkup.includes("['Insurance'"), "Existing Economics and Insurance links remain available in More while also appearing in top-level navigation.");
  assert.ok(shell.includes('moreLinks=[...productLinks,...moreCategoryLinks,links[4],links[5]'), 'Existing More menu links must remain after the remaining subject categories.');
  assert.match(shell,/fc-more-navigation/);
  assert.match(shell,/fc-all-calculators-link/);
  assert.match(shell,/moreLinks\.map\(navLink\)/);
  assert.match(shell,/nav\.embed/);
  assert.match(shell,/r\+"tax\.html"/);
});

test('shared footer retains Sitemap; regional preferences stay in Settings and Settings is the final Footer item', () => {
  const shell = fs.readFileSync(path.join(root, 'assets/site-shell.js'), 'utf8');
  assert.ok(shell.includes('en:["About","Methodology","Privacy","Terms","Disclaimer","Legal & Compliance","Embed","Sitemap","Contact","Advertising"]'));
  assert.ok(shell.includes('"/sitemap.html"'), 'Shared footer must link to the complete sitemap.');
  assert.ok(shell.includes('footerLabelSet.push("News")') && shell.includes('footerPaths.push("/news/")'), 'Shared footer must expose the News section.');
  assert.ok(shell.includes('footerLabelSet.splice(2,0,"Editorial Policy")') && shell.includes('footerLabelSet.splice(8,0,"Developer Guide")') && shell.includes('footerPaths.splice(2,0,"/calculator/editorial-policy.html")') && shell.includes('footerPaths.splice(8,0,"/developers/")'), 'Shared footer must expose Editorial Policy and Developer Guide.');
  const headerStart = shell.indexOf('h.innerHTML=');
  const headerEnd = shell.indexOf('const reservedHeader', headerStart);
  const headerMarkup = shell.slice(headerStart, headerEnd);
  assert.ok(!headerMarkup.includes('fc-settings-row'), 'Legacy regional row must not be rendered in the header.');
  assert.ok(shell.includes('siteSettingsControls.appendChild(currencyControl2)') || shell.includes('siteSettingsControls.append(currencyControl2)'));
  assert.ok(shell.includes('headerCurrencySource.cloneNode(!0)') && shell.includes('headerCurrencyControl.className="fc-header-currency-control"'), 'A separate currency selector must be mirrored into the Header without moving the Settings control.');
  assert.ok(shell.includes('headerCurrencySelect.id="fc-header-currency-select"') && shell.includes('headerLanguageControl.after(headerCurrencyControl)'), 'Display currency must appear immediately after Language in the Header with a unique ID.');
  assert.ok(shell.includes('window.FCLocale.setCurrency(headerCurrencySelect.value)') && shell.includes('window.addEventListener("fc:localechange",syncHeaderCurrency)') && shell.includes('window.addEventListener("fc:locale-ready",syncHeaderCurrency)'), 'Header currency changes must persist through FCLocale and stay synchronized with Settings.');

  assert.ok(shell.includes("regionalMarkup.innerHTML=currencyControl+countryControl+unitControl") && shell.includes("regionalControlsSource.append(...regionalMarkup.children)"), 'Country & format and Units must remain staged for Settings.');
  assert.ok(shell.includes("regionalSettingsControls.appendChild(countryFormatLabel)") && shell.includes("regionalSettingsControls.appendChild(unitControl2)") && shell.includes("panel.append(regionalSettingsControls)"), 'Country & format and Units remain available as synchronized Settings mirrors.');
  assert.ok(shell.includes('Country and language preferences are non-blocking'), 'Country and language preferences must not redirect the current public URL.');
  assert.doesNotMatch(shell, /location\.replace\(localeHome\[currentLocale\]/, 'The root page must remain on the requested public URL.');
  assert.ok(!headerMarkup.includes('Sitemap'), 'Sitemap must not appear in the All Calculators dropdown.');
  assert.ok(shell.includes('markCurrentNavigation(activeHeader.querySelector("#fc-primary-navigation"))') && shell.includes('markCurrentNavigation(f.querySelector(".fc-global-footer-links"))'), 'Only the current page item should be highlighted in each navigation region.');
  assert.ok(shell.includes('const activeHeader=h;'), 'Active state must target the mounted canonical header, not a replaced legacy node.');
  assert.ok(shell.includes('fc-regional-settings-source'), 'Original country and locale controls must remain available for locale compatibility.');
  assert.ok(shell.includes('regionalControlsSource.innerHTML=formatControl'), 'The hidden date-format selector must preserve the global locale compatibility contract without duplicate visible control IDs.');
  assert.ok((shell.includes("siteSettingsControls.appendChild(currencyControl2)") || shell.includes("siteSettingsControls.append(currencyControl2)")) && shell.includes("regionalSettingsControls.appendChild(countryFormatLabel)") && shell.includes("regionalSettingsControls.appendChild(unitControl2)"), 'Display currency, Country & format and Units remain mirrored in Settings.');
  assert.ok(!shell.includes('fc-display-language-row'), 'Language must not be repeated inside Settings.');
  assert.ok(shell.includes('themeModes.append(normalModeButton,darkModeButton)'), 'Accessibility must expose only Normal Mode and Dark Mode.');
  assert.ok(shell.includes('footerNavigation.appendChild(trigger)'), 'Settings must be the final item in shared Footer navigation.');
  assert.ok(shell.includes('fc-settings-site-controls') && shell.includes('mirrorSiteControl'), 'Settings must provide mirrors for language, currency, country/format and units.');
  assert.ok(!shell.includes('dock.appendChild(trigger)'), 'Settings must not be mounted in a floating dock.');
  const embedIndex = shell.indexOf('["Embed","/embed/"]');
  const developerGuideIndex = shell.indexOf('["Developer Guide","/developers/"]');
  const sitemapIndex = shell.indexOf('["Sitemap","/sitemap.html"]');
  const contactIndex = shell.indexOf('["Contact","/calculator/contact.html"]');
  assert.ok(embedIndex >= 0 && developerGuideIndex > embedIndex && sitemapIndex > developerGuideIndex && contactIndex > sitemapIndex, 'Legacy footer fallback must keep Embed, Developer Guide, Sitemap and Contact in order.');
  assert.ok(shell.includes("footerLinks.map(([n,u])=>") && shell.includes('"/sitemap.html",currentLocale==="hi"?"/hi/contact.html":r+"contact.html"'), 'Footer order must place Sitemap before Contact.');
  assert.ok(shell.includes('classList.add("fc-settings-hub-trigger","fc-footer-settings-link")'), 'Settings must receive the shared Footer navigation link styling class.');
  assert.ok(shell.includes('legacyFooters.forEach(oldFooter=>{collectLinks(oldFooter),oldFooter.remove()})') && shell.includes('document.querySelectorAll("footer.fc-global-footer").forEach((duplicate,index)=>{index>0&&duplicate.remove()})'), 'Legacy and duplicate global footers must be consolidated after preserving their eligible links.');
  assert.ok(shell.includes('.site-brand,.site-nav,.site-nav-wrap,.site-links,.nav'), 'Legacy navigation headers must be removed.');
  assert.ok(shell.includes('quickActions.appendChild(installButton)'), 'Install action must be placed inside Settings Quick Actions.');
  assert.ok(!shell.includes('footerInner.appendChild(button)'), 'Install action must not be placed in the Footer.');
  assert.ok(shell.includes('button.getAttribute("aria-label")||button.getAttribute("title")||button.remove()'), 'Blank legacy buttons without accessible labels must not remain in Settings.');
  assert.ok(shell.includes('quickActions.appendChild(installButton)'), 'Install action must stay inside Settings Quick Actions.');
  assert.ok(!shell.includes('quickActions.appendChild(assistantLauncher)'), 'Open Assistant must remain outside Settings Quick Actions.');
  assert.ok(shell.includes('launcher.id="fc-ai-lazy-launch"') && shell.includes('document.body.appendChild(launcher)') && shell.includes('document.querySelector("#fc-ai-launch")?.click()'), 'Open Assistant must remain a live on-page launcher that activates the assistant after loading.');
  assert.ok(shell.includes('isFooterSocialLink=link=>') && shell.includes('!isFooterSocialLink(link)'), 'Social/contact links must appear only in the dedicated icon row, not duplicated in footer text links.');
  assert.ok(shell.includes('aria-label="Instagram" title="Instagram"') && shell.includes('aria-label="LinkedIn" title="LinkedIn"') && shell.includes('aria-label="Email" title="Email"'), 'Footer social icons must retain accessible names for Instagram, LinkedIn and Email.');
  assert.ok(shell.includes('<svg viewBox="0 0 24 24" aria-hidden="true"') && shell.includes('class="fc-social-link"'), 'Footer social links must render actual inline SVG icons, not text-only labels.');
  assert.ok(fs.readFileSync(path.join(root, 'assets/site-shell.css'), 'utf8').includes('footer.fc-global-footer .fc-social-links .fc-social-link{') && fs.readFileSync(path.join(root, 'assets/site-shell.css'), 'utf8').includes('border-radius:50%!important'), 'Footer social icon controls must retain a circular shape.');
  assert.ok(shell.includes('trigger.textContent=language==="hi"?') && !shell.includes("trigger.textContent='⚙ '+"), 'Settings label must not include the gear symbol.');
  assert.ok(shell.includes('status.setAttribute("aria-atomic","true")') && fs.readFileSync(path.join(root, 'assets/site-shell.css'), 'utf8').includes('clip-path:inset(50%)!important'), 'Theme status remains accessible but is not repeated visibly under the mode buttons.');
});


test('header order places Login immediately before Language and keeps Sitemap only in Footer', () => {
  const shell = fs.readFileSync(path.join(root, 'assets/site-shell.js'), 'utf8');
  const headerStart = shell.indexOf('h.innerHTML=');
  const headerEnd = shell.indexOf('const reservedHeader', headerStart);
  const headerMarkup = shell.slice(headerStart, headerEnd);
  assert.ok(headerMarkup.indexOf('navLink(links[6])') < headerMarkup.indexOf('languageControl'), 'Language must follow Login.');
  assert.ok(!headerMarkup.includes('/sitemap.html'), 'Header must not link to Sitemap.');
  assert.ok(shell.includes('markCurrentNavigation(activeHeader.querySelector("#fc-primary-navigation"))'));
  assert.ok(shell.includes('markCurrentNavigation(f.querySelector(".fc-global-footer-links"))'));
  const css = fs.readFileSync(path.join(root, 'assets/site-shell.css'), 'utf8');
  assert.ok(css.includes('.fc-global-footer-links a[aria-current=page]'));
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
  assert.match(shell, /initialTheme=savedTheme==="dark"\|\|savedTheme==="light"\?savedTheme:systemPrefersDark\?"dark":"light"/);
  assert.match(homepageShell, /if\(currentTheme!=='dark'\)currentTheme='light'/);
  assert.match(shell, /normalModeButton\.addEventListener\(\"click\",\(\)=>applyTheme\(\"light\"\)\)/);
  assert.match(homepageShell, /normal\.addEventListener\('click',\(\)=>applyTheme\('light'\)\)/);
  assert.match(css, /html\[data-fc-theme=light\]\{color-scheme:light\}/);
  assert.match(css, /body>\.fc-display-panel \.fc-theme-mode-options \.fc-display-action\[aria-pressed=true\]\{background:#14283d;color:#fff/);
  assert.match(css, /html\[data-fc-theme=dark\] body>\.fc-display-panel \.fc-theme-mode-options \.fc-display-action\{background:#1c3046;color:#edf3f8/);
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
  assert.match(shell,/\[nav\.all,r\+"site-directory\.html"\]/);
  assert.ok(!headerMarkup.includes('fc-all-dropdown'));
  assert.ok(headerMarkup.includes('fc-more-navigation'), 'Secondary links use a separate More disclosure.');
  assert.ok(!headerMarkup.includes('fc-all-dropdown'));
  const fallbackStart = shell.indexOf('header.innerHTML=');
  const fallbackEnd = shell.indexOf('document.body.prepend(header)', fallbackStart);
  const fallbackMarkup = shell.slice(fallbackStart, fallbackEnd);
  assert.ok(fallbackMarkup.includes('href="/calculator/site-directory.html"') && fallbackMarkup.includes('All Calculators'));
  for (const route of ["/calculator/business-calculators.html","/calculator/economic-calculators.html","/calculator/insurance-calculators.html"]) assert.ok(fallbackMarkup.includes('href="'+route+'"'), "Fallback Header must include "+route);
  assert.ok(fallbackMarkup.includes('<details class="fc-more-navigation"><summary>More</summary>'), "Fallback Header keeps the More dropdown.");
  assert.ok(fallbackMarkup.includes('<a href="/news/">News</a>'), "News is available inside fallback More.");
  assert.ok(!fallbackMarkup.includes('<a href="/international/">International</a>'), "International is consolidated into Global.");
});

test('shared footer has identical responsive sizing rules across all public pages', () => {
  const css = fs.readFileSync(path.join(root, 'assets/site-shell.css'), 'utf8');
  assert.match(css, /footer\.fc-global-footer\{[\s\S]*?padding:16px 0 0!important/);
  assert.match(css, /footer\.fc-global-footer \.fc-global-footer-inner\{[\s\S]*?width:min\(1440px,96%\)!important/);
  assert.match(css, /footer\.fc-global-footer \.fc-footer-top\{[\s\S]*?min-height:64px!important/);
  assert.match(css, /@media\s*\(max-width:760px\)[\s\S]*?footer\.fc-global-footer \.fc-global-footer-inner\{width:92%!important/);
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
  assert.ok(shell.includes('countryFormatLabel.className="fc-country-format-control"'), 'Country & format uses one combined visible selector.');
  assert.ok(shell.includes('compatibilityControls.append(countryControl2,formatControl2)'), 'Original locale controls remain hidden for compatibility listeners.');
  assert.ok(!shell.includes('primaryNav.append(currencyControl,countryFormatLabel,unitControl)'));
  assert.ok(shell.includes('siteSettingsControls.appendChild(currencyControl2)') || shell.includes('siteSettingsControls.append(currencyControl2)'));
  assert.ok((shell.includes("siteSettingsControls.appendChild(currencyControl2)") || shell.includes("siteSettingsControls.append(currencyControl2)")) && shell.includes("regionalSettingsControls.appendChild(countryFormatLabel)") && shell.includes("regionalSettingsControls.appendChild(unitControl2)"), 'All regional preferences are mirrored in Settings.');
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
  assert.match(serviceWorker, /friendly-calculator-public-v31/);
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
  assert.ok(shell.includes('!isFooterDirectoryLink(link)&&!isHeaderOnlyCategoryLink(link)&&!preservedLinks.some'), 'Legacy Footer links must also filter directory and header-only category destinations before cloning.');
  const headerFilterIndex = shell.indexOf('const footerCategoryHrefs=');
  assert.ok(headerFilterIndex >= 0 && shell.includes('isHeaderOnlyCategoryLink=') && shell.indexOf('try{', headerFilterIndex) > headerFilterIndex, 'The shared Footer filter must be declared before fallback rendering begins.');
  const directoryFilterIndex = shell.indexOf('const footerCategoryHrefs=');
  assert.ok(directoryFilterIndex >= 0 && shell.includes('isFooterDirectoryLink=') && shell.indexOf('try{', directoryFilterIndex) > directoryFilterIndex, 'The shared directory filter must be declared before fallback rendering begins.');
  assert.equal((shell.match(/isHeaderOnlyCategoryLink=/g) || []).length, 1, 'Header-only category filter must have one shared declaration.');
  assert.equal((shell.match(/isFooterDirectoryLink=/g) || []).length, 1, 'Directory filter must have one shared declaration to avoid duplicate-const parse errors.');
  for (const [label, href] of categoryLinks) {
    assert.ok(shell.includes('"' + href + '"') || shell.includes("'" + href + "'"), 'Header/category destination must remain configured: ' + label);
  }
  assert.ok(!shell.includes('<nav class="fc-footer-category-links"'), 'The duplicate category Footer navigation must not be rendered.');
  assert.ok(!shell.includes('["Home","/"]') && !shell.includes('["Blog","/blog/"]'), 'Home and Blog must not be added to required Footer links.');
});


test('language selector refreshes the published locale catalogue instead of reusing stale Coming soon labels', () => {
  const shell = fs.readFileSync(path.join(root, 'assets/site-shell.js'), 'utf8');
  const catalogue = JSON.parse(fs.readFileSync(path.join(root, 'config/language-catalogue.json'), 'utf8'));
  assert.match(shell, /fetch\("\/config\/language-catalogue\.json\?v=20261125-1",\{cache:"no-store",credentials:"same-origin"\}\)/);
  assert.equal(catalogue.locales.length, catalogue.total, 'Every configured locale must be represented in the catalogue.');
  assert.ok(catalogue.locales.some(locale => locale.code === 'hi'), 'Hindi must remain in the language catalogue.');
  assert.ok(catalogue.locales.some(locale => locale.code === 'en'), 'English must remain in the language catalogue.');
});


test('AI-Powered maker badge appears in both shared and fail-safe footers', () => {
  const shell = fs.readFileSync(path.join(root, 'assets/site-shell.js'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'assets/site-shell.css'), 'utf8');
  const serviceWorker = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.ok(shell.includes('badge.className="fc-ai-powered-badge-wrap"'), 'Fail-safe Footer must include the AI-Powered badge wrapper.');
  assert.ok(shell.includes('class="fc-ai-powered-badge-wrap"'), 'Canonical shared Footer must include the AI-Powered badge wrapper.');
  assert.equal((shell.match(/https:\/\/ai-powered\.com\/mcp\/friendly-calculator\?utm_source=badge/g) || []).length, 2, 'Both Footer render paths must link to the official Friendly Calculator listing.');
  assert.equal((shell.match(/https:\/\/ai-powered\.com\/badge\/featured\/friendly-calculator\.svg\?votes=1/g) || []).length, 2, 'Both Footer render paths must load the official featured badge asset.');
  assert.ok(shell.includes('alt="Friendly Calculator on AI-Powered"') && shell.includes('rel="noopener noreferrer"'), 'Badge image must have useful alternative text and safe external-link attributes.');
  assert.ok(css.includes('footer.fc-global-footer .fc-ai-powered-badge img{') && css.includes('height:54px!important'), 'Badge must retain its declared display dimensions in the shared Footer.');
  assert.match(serviceWorker, /friendly-calculator-public-v31/);
});
