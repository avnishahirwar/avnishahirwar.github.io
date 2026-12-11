#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { setTimeout: sleep } = require('node:timers/promises');

const ORIGIN = process.env.FC_SITE_ORIGIN || 'https://friendlycalculator.in';
const DEBUG_URL = 'http://127.0.0.1:9222';
const PAGES = [
  ['homepage', '/'],
  ['tax-category', '/calculator/tax'],
  ['finance-category', '/calculator/finance-calculators.html'],
  ['mortgage', '/calculators/mortgage-calculator.html'],
  ['worldwide-mortgage', '/international/global-mortgage-calculator.html'],
  ['blog', '/blog/'],
  ['site-directory', '/calculator/site-directory.html'],
  ['learning-center', '/calculator/calculator-learning-center.html'],
  ['methodology', '/calculator/methodology.html']
];

const chrome = spawn('google-chrome', [
  '--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu',
  '--remote-debugging-port=9222', '--remote-allow-origins=*',
  '--user-data-dir=/tmp/fc-shell-runtime-' + process.pid, 'about:blank'
], { stdio: 'ignore' });

let socket;
let nextId = 0;
const pending = new Map();

const fetchJson = async url => {
  const response = await fetch(url);
  if (!response.ok) throw new Error('HTTP ' + response.status + ' from ' + url);
  return response.json();
};

const waitFor = async (fn, description, timeoutMs = 20000) => {
  const deadline = Date.now() + timeoutMs;
  let lastError;
  while (Date.now() < deadline) {
    try {
      const result = await fn();
      if (result) return result;
    } catch (error) {
      lastError = error;
    }
    await sleep(250);
  }
  throw new Error('Timed out waiting for ' + description + (lastError ? ': ' + lastError.message : ''));
};

const cdp = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++nextId;
  const timer = setTimeout(() => {
    pending.delete(id);
    reject(new Error('CDP command timed out: ' + method));
  }, 15000);
  pending.set(id, {
    resolve: value => { clearTimeout(timer); resolve(value); },
    reject: error => { clearTimeout(timer); reject(error); }
  });
  socket.send(JSON.stringify({ id, method, params }));
});

const evaluate = async expression => {
  const response = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (response.exceptionDetails) throw new Error(response.exceptionDetails.text || 'Browser evaluation failed');
  return response.result && response.result.value;
};

const expression = [
  '(() => {',
  ' document.documentElement.setAttribute("data-fc-theme", "dark");',
  ' const header = document.querySelector("header.fc-global-header");',
  ' const footer = document.querySelector("footer.fc-global-footer");',
  ' const settings = document.getElementById("fc-display-settings");',
  ' const panel = document.getElementById("fc-display-panel");',
  ' const quick = panel && panel.querySelector("#fc-settings-quick-actions");',
  ' const install = quick && quick.querySelector("#fc-pwa-install");',
  ' const assistant = document.getElementById("fc-ai-lazy-launch");',
  ' const footerNav = footer && footer.querySelector(".fc-global-footer-links");',
  ' const allCalculators = header && header.querySelector(".fc-all-calculators-link");',
  ' const headerTagline = header && header.querySelector(".fc-brand-copy small");',
  ' const footerTagline = footer && footer.querySelector(".fc-footer-tagline");',
  ' const footerTrustNote = footer && footer.querySelector(".fc-trust-note");',
  ' const headerMark = header && header.querySelector(".fc-brand-mark");',
  ' const footerMark = footer && footer.querySelector(".fc-footer-mark");',
  ' const assistantStyle = assistant ? getComputedStyle(assistant) : null;',
  ' const brandText = header && (header.querySelector(".fc-global-brand .fc-brand-copy>span") || header.querySelector(".fc-global-brand>span"));',
  ' const settingsStyle = settings ? getComputedStyle(settings) : null;',
  ' const mortgageResult = document.getElementById("mortgage-result");',
  ' const mortgageResultStyle = mortgageResult ? getComputedStyle(mortgageResult) : null;',
  ' const shellCssLink = Array.from(document.querySelectorAll("link[rel=stylesheet]")).find(link => new URL(link.href, location.href).pathname === "/assets/site-shell.css");',
  ' const shellCssLoaded = !!(shellCssLink && shellCssLink.sheet);',
  ' const primeCssLoaded = Array.from(document.styleSheets).some(sheet => { try { return !!sheet.href && new URL(sheet.href, location.href).pathname === "/assets/prime-theme.css"; } catch (_) { return false; } });',
  ' const brand = header && header.querySelector(".fc-global-brand");',
  ' const searchInput = document.querySelector("#fc-home-tool-search, .home-tool-search input, .search-row input");',
  ' const homeHeading = document.querySelector(".home-intro h1");',
  ' const stylesheetHrefs = Array.from(document.styleSheets).map(sheet => sheet.href).filter(Boolean);',
  ' return {',
  '  readyState: document.readyState, path: location.pathname,',
  '  headerCount: document.querySelectorAll("header.fc-global-header").length,',
  '  footerCount: document.querySelectorAll("footer.fc-global-footer").length,',
  '  sitemapInFooter: !!footer && Array.from(footer.querySelectorAll("a")).some(a => { try { return new URL(a.href, location.href).pathname === "/sitemap.html"; } catch (_) { return false; } }),',
  '  settingsInDock: !!document.getElementById("fc-floating-tools") && !!settings && settings.parentElement === document.getElementById("fc-floating-tools"),',
  '  settingsInFooter: !!settings && !!settings.closest("footer.fc-global-footer"),',
  '  settingsLastInFooter: !!settings && !!footerNav && settings.parentElement === footerNav && footerNav.lastElementChild === settings,',
  '  installInQuickActions: !!quick && !!install && quick.contains(install),',
  '  assistantInQuickActions: !!quick && !!assistant && quick.contains(assistant),',
  '  assistantOnPage: !!assistant && document.body.contains(assistant) && !(quick && quick.contains(assistant)),',
  '  assistantOutsideSettings: !!assistant && !assistant.closest("#fc-display-panel"),',
  '  assistantPosition: assistantStyle && assistantStyle.position,',
  '  brandTextColor: brandText ? getComputedStyle(brandText).color : null,',
  '  headerTagline: headerTagline && headerTagline.textContent.trim(),',
  '  footerTagline: footerTagline && footerTagline.textContent.trim(),',
  '  footerTrustNote: footerTrustNote && footerTrustNote.textContent.trim(),',
  '  headerMarkWidth: headerMark ? getComputedStyle(headerMark).width : null,',
  '  footerMarkWidth: footerMark ? getComputedStyle(footerMark).width : null,',
  '  footerTag: footer && footer.tagName,',
  '  footerMarkHtml: footerMark && footerMark.outerHTML,',
  '  footerMarkParent: footerMark && footerMark.parentElement && footerMark.parentElement.className,',
  '  footerMarkStyle: footerMark && footerMark.getAttribute("style"),',
  '  settingsBackground: settingsStyle && settingsStyle.backgroundColor,',
  '  settingsBorderRadius: settingsStyle && settingsStyle.borderRadius,',
  '  mortgageResultBackground: mortgageResultStyle && mortgageResultStyle.backgroundColor,',
  '  mortgageResultColor: mortgageResultStyle && mortgageResultStyle.color,',
  '  viewportWidth: document.documentElement.clientWidth,',
  '  documentWidth: document.documentElement.scrollWidth,',
  '  hasH1: !!document.querySelector("h1"),',
  '  allCalculatorsIsPlainLink: !!allCalculators && !allCalculators.hasAttribute("aria-haspopup") && !header.querySelector(".fc-all-dropdown-menu"),',
  '  shellCssLoaded, primeCssLoaded,',
  '  brandWidth: brand ? brand.clientWidth : null, brandScrollWidth: brand ? brand.scrollWidth : null,',
  '  searchWidth: searchInput ? searchInput.clientWidth : null, searchScrollWidth: searchInput ? searchInput.scrollWidth : null,',
  '  headingWidth: homeHeading ? homeHeading.clientWidth : null, headingScrollWidth: homeHeading ? homeHeading.scrollWidth : null,',
  '  stylesheetHrefs',
  ' };',
  '})()'
].join('\n');

const inspectPage = async (name, path, width) => {
  await cdp('Emulation.setDeviceMetricsOverride', { width, height: 844, deviceScaleFactor: 1, mobile: true });
  await cdp('Page.navigate', { url: new URL(path, ORIGIN).href });
  let result;
  try {
    result = await waitFor(async () => {
      const value = await evaluate(expression);
      if (value && value.readyState === 'complete' && value.headerCount === 1 && value.footerCount === 1 &&
          value.settingsInFooter && value.settingsLastInFooter && value.installInQuickActions &&
          value.assistantOnPage && value.assistantOutsideSettings && value.shellCssLoaded) return value;
      return null;
    }, 'shared shell on ' + path, 20000);
  } catch (error) {
    const diagnostic = await evaluate(expression).catch(() => null);
    process.stderr.write('DIAGNOSTIC ' + name + ' ' + JSON.stringify(diagnostic) + '\n');
    throw error;
  }

  process.stdout.write('CHECK ' + name + ' ' + JSON.stringify(result) + '\n');
  assert.ok(typeof result.path === 'string' && result.path.startsWith('/'), name + ': canonical page path after any expected redirect');
  assert.equal(result.headerCount, 1, name + ': exactly one shared Header');
  assert.equal(result.footerCount, 1, name + ': exactly one shared Footer');
  assert.equal(result.sitemapInFooter, true, name + ': Footer contains Sitemap');
  assert.equal(result.settingsInDock, false, name + ': no obsolete floating Settings dock');
  assert.equal(result.settingsInFooter, true, name + ': Settings trigger is in Footer');
  assert.equal(result.settingsLastInFooter, true, name + ': Settings is the final Footer navigation item');
  assert.ok(['rgb(245, 247, 250)', 'rgb(145, 200, 255)'].includes(result.brandTextColor), name + ': Friendly brand word remains readable on the navy Header');
  assert.equal(result.headerTagline, 'Free tools. Clear calculations.', name + ': Header uses the shared brand promise');
  assert.equal(result.footerTagline, result.headerTagline, name + ': Footer repeats the exact Header brand promise');
  assert.equal(result.footerTrustNote, 'Current calculators are free to use without a subscription. Results depend on inputs and stated assumptions; verify important decisions.', name + ': Footer explains free access and limitations');
  assert.equal(result.headerMarkWidth, result.footerMarkWidth, name + ': Header and Footer logos use a consistent size');
  assert.equal(result.primeCssLoaded, false, name + ': original page design is not overridden by the Prime theme');
  assert.ok(result.documentWidth <= result.viewportWidth + 2, name + ': no horizontal page overflow at ' + width + 'px');
  if (result.brandWidth !== null) assert.ok(result.brandScrollWidth <= result.brandWidth + 2, name + ': brand content fits its mobile container');
  if (result.searchWidth !== null) assert.ok(result.searchScrollWidth <= result.searchWidth + 2, name + ': homepage search input fits its container');
  if (result.headingWidth !== null) assert.ok(result.headingScrollWidth <= result.headingWidth + 2, name + ': homepage heading wraps within its container');
  assert.ok(['rgba(0, 0, 0, 0)', 'rgb(20, 34, 53)'].includes(result.settingsBackground), name + ': Settings retains its accessible theme-aware surface');
  assert.equal(result.settingsBorderRadius, '8px', name + ': Settings matches the ordinary navigation corner radius');
  if (path === '/calculators/mortgage-calculator.html') {
    assert.ok(['rgb(20, 34, 53)', 'rgb(27, 48, 72)'].includes(result.mortgageResultBackground), name + ': Mortgage result background remains readable in dark mode');
    assert.equal(result.mortgageResultColor, 'rgb(230, 237, 244)', name + ': Mortgage result text is readable in dark mode');
  }
  assert.equal(result.installInQuickActions, true, name + ': Install action is inside Settings');
  assert.equal(result.assistantInQuickActions, false, name + ': Assistant remains outside Settings');
  assert.equal(result.assistantOnPage, true, name + ': Open Assistant remains on the page');
  // The Prime theme deliberately places the assistant launcher in normal flow so it no longer floats over calculator inputs.
  assert.equal(result.assistantOutsideSettings, true, name + ': Open Assistant stays outside the Settings panel');
  assert.equal(result.hasH1, true, name + ': page H1 remains visible');
  assert.equal(result.allCalculatorsIsPlainLink, true, name + ': All Calculators is a plain link');
  process.stdout.write('PASS ' + name + ' ' + JSON.stringify(result) + '\n');
};

(async () => {
  try {
    await waitFor(async () => {
      try { await fetchJson(DEBUG_URL + '/json/version'); return true; }
      catch (_) { return false; }
    }, 'Chrome DevTools endpoint');

    const targets = await fetchJson(DEBUG_URL + '/json/list');
    const target = targets.find(item => item.type === 'page');
    if (!target || !target.webSocketDebuggerUrl) throw new Error('Chrome page target not found');

    socket = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      socket.addEventListener('open', resolve, { once: true });
      socket.addEventListener('error', reject, { once: true });
    });
    socket.addEventListener('message', event => {
      let message;
      try { message = JSON.parse(String(event.data)); } catch (_) { return; }
      if (!message.id || !pending.has(message.id)) return;
      const handlers = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) handlers.reject(new Error(message.error.message || 'CDP error'));
      else handlers.resolve(message.result || {});
    });

    await cdp('Page.enable');
    await cdp('Runtime.enable');
    for (const [name, path] of PAGES) {
      for (const width of [390, 320]) await inspectPage(name + '-' + width, path, width);
    }
    process.stdout.write('PASS all representative pages share the same Header, Footer and Settings dock.\n');
  } catch (error) {
    process.stderr.write((error && error.stack) || String(error));
    process.exitCode = 1;
  } finally {
    if (socket && socket.readyState === 1) socket.close();
    chrome.kill('SIGTERM');
  }
})();
