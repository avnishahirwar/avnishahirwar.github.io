'use strict';

const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { setTimeout: sleep } = require('node:timers/promises');

const ORIGIN = process.env.FC_STUDIO_PREVIEW_ORIGIN || 'http://127.0.0.1:4173';
const DEBUG_URL = 'http://127.0.0.1:9222';
const chrome = spawn(process.env.CHROME_BIN || 'google-chrome', [
  '--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu',
  '--remote-debugging-port=9222', '--remote-allow-origins=*',
  '--user-data-dir=/tmp/fc-studio-browser-' + process.pid, 'about:blank'
], { stdio: 'ignore' });

let socket;
let nextId = 0;
const pending = new Map();

const waitFor = async (fn, description, timeoutMs = 15000) => {
  const deadline = Date.now() + timeoutMs;
  let lastError;
  while (Date.now() < deadline) {
    try {
      const value = await fn();
      if (value) return value;
    } catch (error) {
      lastError = error;
    }
    await sleep(200);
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
  const response = await cdp('Runtime.evaluate', {
    expression, returnByValue: true, awaitPromise: true
  });
  if (response.exceptionDetails) throw new Error(response.exceptionDetails.text || 'Browser evaluation failed');
  return response.result && response.result.value;
};

const navigate = async url => {
  await cdp('Page.navigate', { url });
  return waitFor(
    () => evaluate('document.readyState === "complete" ? location.href : ""'),
    'page load for ' + url
  );
};

const fillAndSubmit = async (first, second) => {
  await evaluate(`(() => {
    const form = document.querySelector('.calculator-preview form');
    if (!form) throw new Error('Calculator form is missing.');
    const inputs = [...form.querySelectorAll('input[type="number"]')];
    if (inputs.length < 2) throw new Error('Expected two numeric calculator inputs.');
    inputs.forEach((input, index) => { input.value = index === 0 ? ${JSON.stringify(String(first))} : index === 1 ? ${JSON.stringify(String(second))} : '1'; });
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    return true;
  })()`);
  return waitFor(
    () => evaluate('document.querySelector(".preview-result strong")?.textContent || ""'),
    'calculator result'
  );
};

(async () => {
  try {
    await waitFor(async () => {
      const response = await fetch(DEBUG_URL + '/json/version').catch(() => null);
      return !!(response && response.ok);
    }, 'Chrome DevTools endpoint');
    const response = await fetch(DEBUG_URL + '/json/list');
    const targets = await response.json();
    const target = targets.find(item => item.type === 'page');
    if (!target || !target.webSocketDebuggerUrl) throw new Error('Chrome page target not found.');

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
    await cdp('Emulation.setDeviceMetricsOverride', {
      width: 390, height: 844, deviceScaleFactor: 1, mobile: true
    });
    await navigate(new URL('/custom-calculator/', ORIGIN).href);

    const builder = await evaluate(`(() => {
      const layout = document.querySelector('.studio-layout');
      return {
        title: document.title,
        heading: document.querySelector('h1')?.textContent.trim(),
        editor: !!document.getElementById('calc-formula'),
        preview: !!document.querySelector('#calculator-preview form'),
        columns: getComputedStyle(layout).gridTemplateColumns.split(' ').filter(Boolean).length,
        width: document.documentElement.clientWidth,
        scrollWidth: document.documentElement.scrollWidth
      };
    })()`);
    assert.match(builder.title, /Custom Calculator Builder/i);
    assert.match(builder.heading, /Build a calculator/i);
    assert.equal(builder.editor, true, 'Mobile builder exposes the formula editor');
    assert.equal(builder.preview, true, 'Mobile builder renders the live calculator');
    assert.equal(builder.columns, 1, 'Mobile builder uses a single-column layout');
    assert.ok(builder.scrollWidth <= builder.width + 2, 'Mobile builder has no horizontal page overflow');

    const initialResult = await fillAndSubmit(200, 10);
    assert.match(initialResult, /20/, 'Default percentage formula calculates correctly');

    await evaluate(`(() => {
      const formula = document.getElementById('calc-formula');
      formula.value = 'amount + rate';
      formula.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    })()`);
    const changedResult = await fillAndSubmit(200, 10);
    assert.match(changedResult, /210/, 'Live preview updates when the formula changes');

    await evaluate('document.getElementById("add-field").click()');
    const fieldCount = await evaluate('document.querySelectorAll("#field-list .studio-field").length');
    assert.equal(fieldCount, 3, 'Builder adds a third input field');

    await evaluate(`(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: async value => { window.__fcCopiedText = value; } }
      });
      return true;
    })()`);
    await evaluate('document.getElementById("share-calculator").click()');
    await waitFor(
      () => evaluate('document.getElementById("studio-message")?.textContent.includes("Share link copied")'),
      'share link generation'
    );
    const shareUrl = await evaluate('window.__fcCopiedText || ""');
    assert.match(shareUrl, /\/custom-calculator\/view\.html\?config=/, 'Share action creates a Friendly Calculator viewer URL');

    await navigate(shareUrl);
    const shared = await evaluate(`(() => ({
      calculatorName: document.querySelector('.calculator-preview h3')?.textContent,
      form: !!document.querySelector('.calculator-preview form'),
      attribution: document.querySelector('.shared-powered a')?.textContent,
      noindex: document.querySelector('meta[name="robots"]')?.content
    }))()`);
    assert.equal(shared.calculatorName, 'My Business Calculator');
    assert.equal(shared.form, true, 'Shared viewer renders a working calculator');
    assert.equal(shared.attribution, 'Friendly Calculator', 'Shared viewer retains brand attribution');
    assert.equal(shared.noindex, 'noindex,nofollow', 'Shared calculator URLs remain noindex');

    const sharedResult = await fillAndSubmit(200, 10);
    assert.match(sharedResult, /210/, 'Shared calculator applies the saved formula');

    await cdp('Emulation.setDeviceMetricsOverride', {
      width: 1280, height: 900, deviceScaleFactor: 1, mobile: false
    });
    await navigate(new URL('/custom-calculator/', ORIGIN).href);
    const desktop = await evaluate(`(() => {
      const layout = document.querySelector('.studio-layout');
      return {
        columns: getComputedStyle(layout).gridTemplateColumns.split(' ').filter(Boolean).length,
        width: document.documentElement.clientWidth,
        scrollWidth: document.documentElement.scrollWidth
      };
    })()`);
    assert.equal(desktop.columns, 2, 'Desktop builder uses a two-column editor and preview');
    assert.ok(desktop.scrollWidth <= desktop.width + 2, 'Desktop builder has no horizontal page overflow');

    process.stdout.write('PASS Custom Calculator Studio desktop/mobile browser smoke tests: builder, formula preview, add-field, share link, noindex viewer and attribution.\n');
  } catch (error) {
    process.stderr.write((error && error.stack) || String(error));
    process.exitCode = 1;
  } finally {
    if (socket && socket.readyState === 1) socket.close();
    chrome.kill('SIGTERM');
  }
})();
