'use strict';

const assert = require('node:assert/strict');
const { webkit } = require('playwright');
const axePath = require.resolve('axe-core/axe.min.js');

const origin = (process.env.FC_SITE_ORIGIN || 'https://friendlycalculator.in').replace(/\/$/, '');
const mobileViewport = { width: 390, height: 844 };

async function runAxe(page, label) {
  await page.addScriptTag({ path: axePath });
  const result = await page.evaluate(async () => window.axe.run(document, {
    runOnly: {
      type: 'tag',
      values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']
    }
  }));
  const blockers = result.violations.filter(item => item.impact === 'critical' || item.impact === 'serious');
  const summary = result.violations.map(item => ({
    id: item.id,
    impact: item.impact,
    help: item.help,
    nodes: item.nodes.length,
    examples: item.nodes.slice(0, 3).map(node => node.target)
  }));
  process.stdout.write(JSON.stringify({ label, axeViolations: result.violations.length, blockers: blockers.length, summary }, null, 2) + '\n');
  assert.deepEqual(blockers, [], label + ': axe detected serious or critical WCAG violations');
}

async function testScreenReaderSemantics(page, label) {
  const missingNames = await page.evaluate(() => {
    const controls = [...document.querySelectorAll('button,input:not([type="hidden"]),select,textarea')];
    return controls.filter(element => {
      const ariaLabel = (element.getAttribute('aria-label') || '').trim();
      const labelledBy = (element.getAttribute('aria-labelledby') || '').split(/\s+/)
        .map(id => document.getElementById(id)?.textContent?.trim() || '').filter(Boolean).join(' ');
      const nativeLabel = element.labels && [...element.labels].some(item => item.textContent.trim());
      const visibleText = (element.innerText || element.textContent || '').trim();
      const imageText = [...element.querySelectorAll('img[alt],svg title')]
        .map(item => (item.getAttribute('alt') || item.textContent || '').trim()).filter(Boolean).join(' ');
      const valueText = /^(?:submit|button|reset)$/i.test(element.type || '') ? (element.value || '').trim() : '';
      const title = (element.getAttribute('title') || '').trim();
      return !(ariaLabel || labelledBy || nativeLabel || visibleText || imageText || valueText || title);
    }).map(element => ({
      tag: element.tagName,
      type: element.getAttribute('type') || '',
      id: element.id || '',
      name: element.getAttribute('name') || ''
    })).slice(0, 30);
  });
  assert.deepEqual(missingNames, [], label + ': controls must expose accessible names to screen readers');
}

async function testKeyboardFlow(page) {
  const skip = page.locator('a.fc-skip-link');
  await skip.waitFor({ state: 'attached' });
  await page.evaluate(() => {
    document.body.setAttribute('tabindex', '-1');
    document.body.focus();
    window.scrollTo(0, 0);
  });
  await page.keyboard.press('Tab');
  const firstTabTarget = await page.evaluate(() => ({
    tag: document.activeElement?.tagName || '',
    id: document.activeElement?.id || '',
    classList: Array.from(document.activeElement?.classList || [])
  }));
  assert.equal(firstTabTarget.classList.includes('fc-skip-link'), true,
    'First Tab from the page body must focus the skip-to-content link; actual=' + JSON.stringify(firstTabTarget));
  const skipFocusVisible = await page.evaluate(() => {
    const style = getComputedStyle(document.activeElement);
    return (style.outlineStyle !== 'none' && style.outlineWidth !== '0px') || style.boxShadow !== 'none';
  });
  assert.equal(skipFocusVisible, true, 'Keyboard focus must have a visible indicator');
  await page.keyboard.press('Enter');
  const mainFocus = await page.evaluate(() => ({
    id: document.activeElement?.id || '',
    tabindex: document.activeElement?.getAttribute('tabindex')
  }));
  assert.equal(mainFocus.id, 'fc-main-content', 'Skip link must move keyboard focus to main content');
  assert.equal(mainFocus.tabindex, '-1', 'Main content must be programmatically focusable');

  const menu = page.locator('button.fc-nav-toggle');
  await menu.waitFor({ state: 'visible' });
  await menu.focus();
  await page.keyboard.press('Enter');
  assert.equal(await menu.getAttribute('aria-expanded'), 'true', 'Keyboard activation opens the mobile menu');
  await page.keyboard.press('Escape');
  assert.equal(await menu.getAttribute('aria-expanded'), 'false', 'Escape closes the mobile menu');
  assert.equal(await menu.evaluate(element => document.activeElement === element), true,
    'Closing the mobile menu restores focus to its trigger');
  await page.keyboard.press('Space');
  assert.equal(await menu.getAttribute('aria-expanded'), 'true', 'Space also activates the mobile menu');
  await page.keyboard.press('Escape');
  assert.equal(await menu.getAttribute('aria-expanded'), 'false', 'Escape closes the menu after Space activation');

  const settings = page.locator('#fc-display-settings');
  await settings.waitFor({ state: 'attached' });
  await settings.scrollIntoViewIfNeeded();
  await settings.focus();
  await page.keyboard.press('Enter');
  const dialog = page.locator('#fc-display-panel[role="dialog"][aria-modal="true"]');
  await dialog.waitFor({ state: 'visible' });
  assert.equal(await settings.getAttribute('aria-expanded'), 'true', 'Settings trigger exposes its expanded state');
  assert.equal(await dialog.evaluate(element => element.contains(document.activeElement)), true,
    'Opening Settings moves focus inside the dialog');

  const focusableCount = await dialog.locator(
    'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[contenteditable="true"],[tabindex]:not([tabindex="-1"])'
  ).count();
  assert.ok(focusableCount >= 2, 'Settings dialog has reachable keyboard controls');

  await dialog.evaluate(element => {
    const controls = [...element.querySelectorAll(
      'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[contenteditable="true"],[tabindex]:not([tabindex="-1"])'
    )].filter(node => !node.hidden && node.getClientRects().length && getComputedStyle(node).visibility !== 'hidden');
    controls[controls.length - 1]?.focus();
  });
  await page.keyboard.press('Tab');
  const wrappedToFirst = await dialog.evaluate(element => {
    const controls = [...element.querySelectorAll(
      'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[contenteditable="true"],[tabindex]:not([tabindex="-1"])'
    )].filter(node => !node.hidden && node.getClientRects().length && getComputedStyle(node).visibility !== 'hidden');
    return document.activeElement === controls[0];
  });
  assert.equal(wrappedToFirst, true, 'Tab from the last Settings control wraps to the first');

  await dialog.evaluate(element => {
    const controls = [...element.querySelectorAll(
      'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[contenteditable="true"],[tabindex]:not([tabindex="-1"])'
    )].filter(node => !node.hidden && node.getClientRects().length && getComputedStyle(node).visibility !== 'hidden');
    controls[0]?.focus();
  });
  await page.keyboard.press('Shift+Tab');
  const wrappedToLast = await dialog.evaluate(element => {
    const controls = [...element.querySelectorAll(
      'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[contenteditable="true"],[tabindex]:not([tabindex="-1"])'
    )].filter(node => !node.hidden && node.getClientRects().length && getComputedStyle(node).visibility !== 'hidden');
    return document.activeElement === controls[controls.length - 1];
  });
  assert.equal(wrappedToLast, true, 'Shift+Tab from the first Settings control wraps to the last');

  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await settings.getAttribute('aria-expanded'), 'false', 'Escape closes Settings and updates aria-expanded');
  assert.equal(await settings.evaluate(element => document.activeElement === element), true,
    'Closing Settings restores focus to its trigger');
}


async function assertNoHorizontalOverflow(page, label) {
  const overflow = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth
  }));
  assert.ok(overflow.document <= overflow.viewport + 2,
    label + ': mobile layout must not overflow horizontally: ' + JSON.stringify(overflow));
}

async function typeValueWithKeyboard(page, selector, value) {
  const field = page.locator(selector);
  await field.focus();
  await page.keyboard.press('Meta+A');
  await page.keyboard.type(String(value));
}

async function testCalculatorKeyboardFlow(page, label) {
  if (label === 'salary breakup calculator') {
    await typeValueWithKeyboard(page, '#basic', '40000');
    await page.locator('#otherDeductions').focus();
    await page.keyboard.press('Tab');
    const submitFocused = await page.evaluate(() => document.activeElement?.textContent?.trim());
    assert.equal(submitFocused, 'Calculate salary breakup', 'Tab from the last salary field reaches the Calculate button');
    await page.keyboard.press('Enter');
    const results = page.locator('#salaryResults');
    await results.waitFor({ state: 'visible' });
    assert.equal(await results.getAttribute('aria-live'), 'polite', 'Salary results are announced politely');
    assert.ok((await page.locator('#summaryCards').innerText()).trim().length > 0,
      'Keyboard submission produces a readable salary summary');
  }

  if (label === 'compound interest calculator') {
    await typeValueWithKeyboard(page, '#principal', '200000');
    const frequency = page.locator('#frequency');
    await frequency.focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'calculate',
      'Tab from compounding frequency reaches Calculate');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => {
      const value = document.querySelector('#final')?.textContent?.trim();
      return Boolean(value && value !== '—');
    });
    assert.equal(await page.locator('.results[aria-live="polite"]').count(), 1,
      'Compound-interest result region is exposed as a polite live region');
    assert.ok((await page.locator('#status[role="status"]').innerText()).trim().length > 0,
      'Compound-interest status is exposed to assistive technology');
  }
}

(async () => {
  const browser = await webkit.launch({ headless: true });
  try {
    const context = await browser.newContext({
      viewport: mobileViewport,
      deviceScaleFactor: 3,
      isMobile: true,
      hasTouch: true
    });
    const page = await context.newPage();
    page.on('pageerror', error => { throw error; });

    const response = await page.goto(origin + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
    assert.ok(response && response.ok(), 'Homepage must load in WebKit mobile viewport');
    await page.locator('header.fc-global-header').waitFor({ state: 'visible', timeout: 30000 });
    await runAxe(page, 'homepage / WebKit 390x844');
    await testScreenReaderSemantics(page, 'homepage');
    await testKeyboardFlow(page);
    await assertNoHorizontalOverflow(page, 'homepage');

    for (const [route, label] of [
      ['/calculator/site-directory.html', 'calculator directory'],
      ['/calculators/salary-breakup-calculator.html', 'salary breakup calculator'],
      ['/calculators/compound-interest-calculator.html', 'compound interest calculator']
    ]) {
      const res = await page.goto(origin + route, { waitUntil: 'domcontentloaded', timeout: 60000 });
      assert.ok(res && res.ok(), label + ': HTTP response');
      await page.locator('main').waitFor({ state: 'attached', timeout: 30000 });
      await runAxe(page, label + ' / WebKit 390x844');
      await testScreenReaderSemantics(page, label);
      await assertNoHorizontalOverflow(page, label);
      await testCalculatorKeyboardFlow(page, label);
    }

    process.stdout.write('PASS: WebKit mobile keyboard, dialog focus, semantic accessibility and axe WCAG scan.\n');
    await context.close();
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
