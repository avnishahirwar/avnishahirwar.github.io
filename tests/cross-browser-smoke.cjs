'use strict';

// Sandbox/CI may provide playwright-core without the full playwright package.
const { chromium, firefox, webkit } = (() => {
  try { return require('playwright'); } catch (_) { return require('playwright-core'); }
})();
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const origin = process.env.FC_SITE_ORIGIN || 'https://friendlycalculator.in';
const availableEngines = {
  chromium: ['Chromium', chromium],
  chrome: ['Google Chrome', chromium, { channel: 'chrome' }],
  msedge: ['Microsoft Edge', chromium, { channel: 'msedge' }],
  opera: ['Opera', chromium, { operaCDP: true }],
  firefox: ['Firefox', firefox],
  webkit: ['WebKit', webkit]
};
const selectedBrowser = (process.env.FC_BROWSER || 'all').toLowerCase();
const engines = selectedBrowser === 'all'
  ? Object.values(availableEngines)
  : availableEngines[selectedBrowser] ? [availableEngines[selectedBrowser]] : [];
if (!engines.length) throw new Error('Unsupported FC_BROWSER: ' + selectedBrowser);


async function checkFinancialCalculatorInteractions(browser, name) {
  // Compound Interest: verify the visible result against the stated quarterly formula.
  const compound = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const compoundErrors = [];
  compound.on('pageerror', error => compoundErrors.push(error.message));
  const compoundResponse = await compound.goto(new URL('/calculators/compound-interest-calculator.html', origin).href, { waitUntil: 'domcontentloaded', timeout: 45000 });
  assert.ok(compoundResponse && compoundResponse.ok(), name + ': Compound Interest HTTP response');
  await compound.locator('#calculate').click();
  const expectedCompound = 100000 * Math.pow(1 + 0.08 / 4, 4 * 5);
  const expectedCompoundText = await compound.evaluate(value => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(value), expectedCompound);
  assert.equal((await compound.locator('#final').innerText()).trim(), expectedCompoundText, name + ': compound interest default calculation');
  await compound.locator('#rate').fill('0');
  await compound.locator('#calculate').click();
  assert.match(await compound.locator('#final').innerText(), /100,000|1,00,000/ , name + ': compound interest zero-rate boundary');
  await compound.locator('#principal').fill('0');
  await compound.locator('#calculate').click();
  assert.match(await compound.locator('#status').innerText(), /principal above zero/i, name + ': compound interest invalid principal validation');
  assert.deepEqual(compoundErrors, [], name + ': Compound Interest JavaScript errors');
  await compound.close();

  // Income Tax: verify the focused bundle renders the calculator and keeps the default zero-tax boundary.
  const incomeTax = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const incomeTaxErrors = [];
  incomeTax.on('pageerror', error => incomeTaxErrors.push(error.message));
  const incomeTaxResponse = await incomeTax.goto(new URL('/calculators/income-tax-calculator.html', origin).href, { waitUntil: 'domcontentloaded', timeout: 45000 });
  assert.ok(incomeTaxResponse && incomeTaxResponse.ok(), name + ': Income Tax HTTP response');
  await incomeTax.waitForSelector('#live-page-calculator form', { timeout: 20000 });
  const incomeTaxBundles = await incomeTax.evaluate(() => ({
    focused: [...document.scripts].some(script => (script.src || '').includes('/assets/income-tax-calculator.js')),
    shared: [...document.scripts].some(script => (script.src || '').includes('/assets/page-calculators.js'))
  }));
  assert.notEqual(incomeTaxBundles.focused, incomeTaxBundles.shared, name + ': exactly one Income Tax calculator bundle is loaded');
  const taxSubmit = incomeTax.locator('#live-page-calculator button[type="submit"]');
  try {
    await taxSubmit.click({ timeout: 30000 });
  } catch (error) {
    const diagnostic = await incomeTax.evaluate(() => {
      const button = document.querySelector('#live-page-calculator button[type="submit"]');
      const chain = [];
      for (let node = button; node && chain.length < 7; node = node.parentElement) {
        const css = getComputedStyle(node);
        const rect = node.getBoundingClientRect();
        chain.push({
          tag: node.tagName, id: node.id || '', className: typeof node.className === 'string' ? node.className : '',
          hidden: node.hidden, inlineStyle: node.getAttribute('style') || '',
          display: css.display, visibility: css.visibility, opacity: css.opacity,
          position: css.position, overflow: css.overflow,
          width: Math.round(rect.width), height: Math.round(rect.height)
        });
      }
      return {
        documentReady: document.readyState,
        calculatorBusy: document.querySelector('#live-page-calculator')?.getAttribute('aria-busy'),
        buttonOuterHTML: button?.outerHTML || '',
        chain,
        matchingRules: [...document.querySelectorAll('style')].map(style => style.textContent)
          .filter(text => /live-page-calculator|button|form/i.test(text)).map(text => text.slice(0, 3000)),
        stylesheets: [...document.querySelectorAll('link[rel="stylesheet"]')].map(link => link.href),
        rootHideRules: (() => {
          const matches = [];
          const walk = (rules, sheetUrl) => {
            for (const rule of Array.from(rules || [])) {
              if (rule.cssRules) {
                try { walk(rule.cssRules, sheetUrl); } catch (_) {}
                continue;
              }
              if (!rule.selectorText || !rule.style) continue;
              let targetsRoot = false;
              for (const selector of rule.selectorText.split(',')) {
                try { if (document.documentElement.matches(selector.trim())) { targetsRoot = true; break; } } catch (_) {}
              }
              if (targetsRoot && rule.style.getPropertyValue('display').trim() === 'none') {
                matches.push({ sheet: sheetUrl, selector: rule.selectorText, css: rule.cssText.slice(0, 1200) });
              }
            }
          };
          for (const sheet of Array.from(document.styleSheets)) {
            try { walk(sheet.cssRules, sheet.href || 'inline'); } catch (error) {
              matches.push({ sheet: sheet.href || 'inline', inaccessible: error.name });
            }
          }
          return matches.slice(0, 40);
        })()
      };
    });
    throw new Error(name + ': Income Tax submit button not visible; diagnostic=' + JSON.stringify(diagnostic) +
      '; pageErrors=' + JSON.stringify(incomeTaxErrors) + '; original=' + error.message);
  }
  const incomeTaxResult = await incomeTax.locator('#live-page-calculator tbody tr').filter({ hasText: 'Estimated tax including surcharge and cess' }).locator('td').innerText();
  assert.match(incomeTaxResult, /0(?:\\.00)?/, name + ': Income Tax zero-tax rebate boundary');
  assert.deepEqual(incomeTaxErrors, [], name + ': Income Tax JavaScript errors');
  await incomeTax.close();

  // General mortgage: test zero-rate amortisation plus entered monthly housing costs.
  const mortgage = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const mortgageErrors = [];
  mortgage.on('pageerror', error => mortgageErrors.push(error.message));
  const mortgageResponse = await mortgage.goto(new URL('/calculators/mortgage-calculator.html', origin).href, { waitUntil: 'domcontentloaded', timeout: 45000 });
  assert.ok(mortgageResponse && mortgageResponse.ok(), name + ': Mortgage HTTP response');
  await mortgage.locator('#home-price').fill('120000');
  await mortgage.locator('#down-payment').fill('20000');
  await mortgage.locator('#interest-rate').fill('0');
  await mortgage.locator('#loan-term').fill('10');
  await mortgage.locator('#property-tax').fill('1200');
  await mortgage.locator('#home-insurance').fill('600');
  await mortgage.locator('#maintenance').fill('50');
  await mortgage.locator('#mortgage-form button[type="submit"]').click();
  const mortgageOutput = await mortgage.locator('#mortgage-result').innerText();
  assert.match(mortgageOutput, /Estimated monthly housing cost:.*1,033/i, name + ': mortgage zero-rate monthly total');
  assert.match(mortgageOutput, /Loan amount:.*(?:100,000|1,00,000)/i, name + ': mortgage principal');
  assert.match(mortgageOutput, /Estimated total interest:.*0/i, name + ': mortgage zero-rate interest');
  assert.deepEqual(mortgageErrors, [], name + ': Mortgage JavaScript errors');
  await mortgage.close();

  // Worldwide mortgage: verify country options, monthly calculation, and amortisation schedule.
  const worldwide = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const worldwideErrors = [];
  worldwide.on('pageerror', error => worldwideErrors.push(error.message));
  const worldwideResponse = await worldwide.goto(new URL('/international/global-mortgage-calculator.html', origin).href, { waitUntil: 'domcontentloaded', timeout: 45000 });
  assert.ok(worldwideResponse && worldwideResponse.ok(), name + ': Worldwide Mortgage HTTP response');
  await worldwide.waitForFunction(() => document.querySelectorAll('#world-mortgage-country option').length >= 240, null, { timeout: 20000 });
  await worldwide.locator('#world-mortgage-country').selectOption('IN');
  await worldwide.locator('#world-home-price').fill('120000');
  await worldwide.locator('#world-down-payment').fill('20000');
  await worldwide.locator('#world-interest-rate').fill('0');
  await worldwide.locator('#world-term-years').fill('10');
  await worldwide.locator('#world-property-tax').fill('1200');
  await worldwide.locator('#world-home-insurance').fill('600');
  await worldwide.locator('#world-monthly-maintenance').fill('50');
  await worldwide.locator('#world-mortgage-form button[type="submit"]').click();
  const worldwideOutput = await worldwide.locator('#world-mortgage-result').innerText();
  assert.match(worldwideOutput, /Estimated monthly housing cost/i, name + ': worldwide mortgage result heading');
  assert.match(worldwideOutput, /1,033/i, name + ': worldwide mortgage zero-rate monthly total');
  assert.match(worldwideOutput, /100,000|1,00,000/i, name + ': worldwide mortgage principal');
  assert.equal(await worldwide.locator('#world-mortgage-schedule tbody tr').count(), 10, name + ': worldwide mortgage annual amortisation rows');
  assert.deepEqual(worldwideErrors, [], name + ': Worldwide Mortgage JavaScript errors');
  await worldwide.close();
}

async function checkPage(browser, url, label, viewport) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
  const errors = [];
  const consoleErrors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); });
  const response = await page.goto(new URL(url, origin).href, { waitUntil: 'domcontentloaded', timeout: 45000 });
  assert.ok(response && response.ok(), label + ': HTTP response');
  try {
    await page.locator('header.fc-global-header').waitFor({ state: 'visible', timeout: 20000 });
  } catch (error) {
    const diagnostic = await page.evaluate(() => {
      const node = document.querySelector('header.fc-global-header');
      const chain = [];
      for (let current = node; current && chain.length < 5; current = current.parentElement) {
        const css = getComputedStyle(current);
        const rect = current.getBoundingClientRect();
        chain.push({
          tag: current.tagName,
          className: typeof current.className === 'string' ? current.className : '',
          hidden: current.hidden,
          inlineStyle: current.getAttribute('style') || '',
          display: css.display,
          visibility: css.visibility,
          opacity: css.opacity,
          width: Math.round(rect.width),
          height: Math.round(rect.height)
        });
      }
      return {
        readyState: document.readyState,
        bodyClass: document.body?.className || '',
        headerExists: !!node,
        headerOuterHTML: node?.outerHTML.slice(0, 1800) || '',
        ancestorChain: chain,
        stylesheets: [...document.querySelectorAll('link[rel="stylesheet"]')].map(link => link.href),
        scripts: [...document.scripts].map(script => script.src).filter(Boolean)
      };
    });
    throw new Error(label + ': shared Header not visible; diagnostic=' + JSON.stringify(diagnostic) +
      '; pageErrors=' + JSON.stringify(errors) + '; consoleErrors=' + JSON.stringify(consoleErrors) +
      '; original=' + error.message);
  }
  try {
    await page.locator('footer.fc-global-footer').waitFor({ state: 'visible', timeout: 20000 });
  } catch (error) {
    const diagnostic = await page.evaluate(() => ({
      footers: [...document.querySelectorAll('footer')].map(node => ({ className: node.className, hidden: node.hidden, text: (node.innerText || '').slice(0, 500) })),
      shellScripts: [...document.scripts].map(script => script.src).filter(Boolean),
      bodyTail: document.body?.innerHTML.slice(-3500) || ''
    }));
    throw new Error(label + ': shared Footer missing; pageErrors=' + JSON.stringify(errors) + '; consoleErrors=' + JSON.stringify(consoleErrors) + '; diagnostic=' + JSON.stringify(diagnostic) + '; original=' + error.message);
  }
  const footerPaths = await page.locator('footer.fc-global-footer .fc-global-footer-links a').evaluateAll(links => links.map(link => new URL(link.href).pathname));
  const headerOnlyCategoryPaths = [
    '/', '/calculator/business-calculators.html', '/calculator/finance-calculators.html',
    '/calculator/tax.html', '/calculator/industry-calculators.html',
    '/calculator/manufacturing-calculators.html', '/calculator/everyday-calculators.html', '/blog/'
  ];
  for (const path of headerOnlyCategoryPaths) {
    assert.ok(!footerPaths.includes(path), label + ': header-only category leaked into Footer: ' + path);
  }
  for (const path of ['/calculator/about.html', '/calculator/privacy.html', '/calculator/terms.html', '/calculator/disclaimer.html']) {
    assert.ok(footerPaths.includes(path), label + ': required information link missing from Footer: ' + path);
  }
  await page.locator('#fc-primary-navigation').waitFor({ state: 'attached', timeout: 20000 });
  const settings = page.locator('#fc-display-settings');
  await settings.waitFor({ state: 'visible', timeout: 20000 });
  assert.equal((await settings.innerText()).trim(), 'Settings', label + ': Settings label');
  await settings.scrollIntoViewIfNeeded();
  await settings.evaluate(element => {
    window.__fcSettingsClickTrace = [];
    for (const type of ['pointerdown', 'mousedown', 'mouseup', 'click', 'focus']) {
      element.addEventListener(type, () => window.__fcSettingsClickTrace.push(type), { capture: true });
    }
  });
  await settings.click();
  const panel = page.locator('#fc-display-panel');
  if (!(await panel.isVisible().catch(() => false))) {
    const diagnostic = await page.evaluate(() => {
      const element = document.getElementById('fc-display-settings');
      const dialog = document.getElementById('fc-display-panel');
      if (!element || !dialog) return { settingsExists: !!element, panelExists: !!dialog };
      const rect = element.getBoundingClientRect();
      const x = Math.max(0, Math.min(window.innerWidth - 1, rect.left + rect.width / 2));
      const y = Math.max(0, Math.min(window.innerHeight - 1, rect.top + rect.height / 2));
      const hit = document.elementFromPoint(x, y);
      const style = getComputedStyle(element);
      return {
        expanded: element.getAttribute('aria-expanded'),
        panelHidden: dialog.hidden,
        clickTrace: window.__fcSettingsClickTrace || [],
        settingsRect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
        hitTarget: hit ? { tag: hit.tagName, id: hit.id, className: String(hit.className || '') } : null,
        settingsStyle: { display: style.display, position: style.position, zIndex: style.zIndex, pointerEvents: style.pointerEvents },
        bodyOverflow: document.body.style.overflow
      };
    });
    // WebKit's Playwright click synthesis can stop after pointerdown/mousedown
    // on this dynamically reparented footer control. Only when hit-testing proves
    // the button itself received the real input, invoke its native click method.
    if (diagnostic.hitTarget?.id === 'fc-display-settings' &&
        diagnostic.clickTrace.includes('pointerdown') &&
        !diagnostic.clickTrace.includes('click')) {
      await settings.evaluate(element => element.click());
    }
  }
  await panel.waitFor({ state: 'visible', timeout: 10000 });
  const regionalControls = panel.locator('.fc-settings-site-controls select:visible');
  assert.ok(await regionalControls.count() >= 4, label + ': language, currency, country/format and units controls');
  const dims = await page.evaluate(() => ({ viewport: document.documentElement.clientWidth, document: document.documentElement.scrollWidth }));
  assert.ok(dims.document <= dims.viewport + 2, label + ': horizontal overflow ' + JSON.stringify(dims));
  assert.deepEqual(errors, [], label + ': uncaught JavaScript errors');
  await page.close();
  return dims;
}

(async () => {
  const results = [];
  for (const [name, engine] of engines) {
    const launchOptions = engines.find(entry => entry[0] === name)?.[2] || {};
    let browser;
    let operaProcess;
    try {
      if (launchOptions.operaCDP) {
        operaProcess = spawn(process.env.FC_OPERA_PATH || '/usr/bin/opera', [
          '--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
          '--no-first-run', '--no-default-browser-check', '--disable-background-networking',
          '--remote-debugging-port=9222', '--user-data-dir=/tmp/fc-opera-profile', 'about:blank'
        ], { stdio: 'ignore' });
        let cdpReady = false;
        for (let attempt = 0; attempt < 40; attempt++) {
          try {
            const response = await fetch('http://127.0.0.1:9222/json/version');
            if (response.ok) { cdpReady = true; break; }
          } catch (_) {}
          await new Promise(resolve => setTimeout(resolve, 500));
        }
        if (!cdpReady) throw new Error('Opera did not expose its Chrome DevTools Protocol endpoint');
        browser = await chromium.connectOverCDP('http://127.0.0.1:9222');
      } else {
        const executablePath = process.env.FC_EXECUTABLE_PATH;
        browser = await engine.launch({
          headless: true,
          ...launchOptions,
          ...(executablePath ? { executablePath } : {})
        });
      }
      for (const viewport of [{ width: 1440, height: 900 }, { width: 1365, height: 900 }, { width: 1024, height: 768 }, { width: 768, height: 1024 }, { width: 390, height: 844 }, { width: 375, height: 812 }, { width: 320, height: 720 }]) {
        const dims = await checkPage(browser, '/', name + ' homepage ' + viewport.width, viewport);
        results.push({ browser: name, page: '/', width: viewport.width, ...dims });
      }
      for (const viewport of [{ width: 1024, height: 768 }, { width: 768, height: 1024 }, { width: 390, height: 844 }, { width: 375, height: 812 }, { width: 320, height: 720 }]) {
        const page = await browser.newPage({ viewport });
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        const response = await page.goto(new URL('/calculators/simple-interest-calculator.html', origin).href, { waitUntil: 'domcontentloaded', timeout: 45000 });
        assert.ok(response && response.ok(), name + ': Simple Interest HTTP response');
        await page.waitForSelector('header.fc-global-header');
        await page.waitForSelector('footer.fc-global-footer');
        await page.waitForSelector('#fcNewCalc');
        await page.waitForSelector('#fcNewFields input');
        const dims = await page.evaluate(() => ({ viewport: document.documentElement.clientWidth, document: document.documentElement.scrollWidth }));
        assert.ok(dims.document <= dims.viewport + 2, name + ': calculator horizontal overflow ' + JSON.stringify(dims));
        assert.deepEqual(errors, [], name + ': calculator JavaScript errors');
        results.push({ browser: name, page: '/calculators/simple-interest-calculator.html', width: viewport.width, ...dims });
        await page.close();
      }
      for (const path of ['/blog/', '/calculator/finance-calculators.html', '/calculator/site-directory.html', '/calculator/calculator-learning-center.html', '/calculator/methodology.html']) {
        for (const viewport of [{ width: 390, height: 844 }, { width: 320, height: 720 }]) {
          const dims = await checkPage(browser, path, name + ' responsive page ' + path + ' ' + viewport.width, viewport);
          results.push({ browser: name, page: path, width: viewport.width, ...dims });
        }
      }
      await checkFinancialCalculatorInteractions(browser, name);
    } finally {
      if (browser) await browser.close();
      if (operaProcess && !operaProcess.killed) operaProcess.kill('SIGTERM');
    }
  }
  process.stdout.write(JSON.stringify({ ok: true, results }, null, 2) + '\n');
})().catch(error => { console.error(error); process.exitCode = 1; });
