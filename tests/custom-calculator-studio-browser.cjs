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
    try { const value = await fn(); if (value) return value; }
    catch (error) { lastError = error; }
    await sleep(200);
  }
  throw new Error('Timed out waiting for ' + description + (lastError ? ': ' + lastError.message : ''));
};

const cdp = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++nextId;
  const timer = setTimeout(() => { pending.delete(id); reject(new Error('CDP command timed out: ' + method)); }, 15000);
  pending.set(id, { resolve: value => { clearTimeout(timer); resolve(value); }, reject: error => { clearTimeout(timer); reject(error); } });
  socket.send(JSON.stringify({ id, method, params }));
});

const evaluate = async expression => {
  const response = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (response.exceptionDetails) throw new Error(response.exceptionDetails.text || 'Browser evaluation failed');
  return response.result && response.result.value;
};

const navigate = async url => {
  await cdp('Page.navigate', { url });
  return waitFor(() => evaluate('document.readyState === "complete" ? location.href : ""'), 'page load for ' + url);
};

(async () => {
  try {
    await waitFor(async () => { const response = await fetch(DEBUG_URL + '/json/version').catch(() => null); return !!(response && response.ok); }, 'Chrome DevTools endpoint');
    const targets = await (await fetch(DEBUG_URL + '/json/list')).json();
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
      const handlers = pending.get(message.id); pending.delete(message.id);
      if (message.error) handlers.reject(new Error(message.error.message || 'CDP error'));
      else handlers.resolve(message.result || {});
    });
    await cdp('Page.enable'); await cdp('Runtime.enable');
    await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await navigate(new URL('/custom-calculator/', ORIGIN).href);

    const mobile = await evaluate(`(() => ({
      title:document.title,
      heading:document.querySelector('h1')?.textContent.trim(),
      formula:!!document.getElementById('calc-formula'),
      fields:!!document.getElementById('field-list'),
      addField:!!document.getElementById('add-field'),
      editableCopy:document.body.innerText.includes('Use as editable starter') || document.body.innerText.includes('Make an editable copy'),
      preview:!!document.querySelector('#calculator-preview iframe'),
      liveViewButton:!!document.getElementById('studio-live-view-jump'),
      layoutDisplay:getComputedStyle(document.querySelector('.studio-layout')).display,
      previewPosition:getComputedStyle(document.querySelector('.studio-preview-panel')).position,
      previewOrder:getComputedStyle(document.querySelector('.studio-preview-panel')).order,
      previewColumnDisplay:getComputedStyle(document.querySelector('.studio-preview-column')).display,
      previewMaxHeight:parseFloat(getComputedStyle(document.querySelector('.studio-preview-panel')).maxHeight),
      viewportHeight:window.innerHeight,
      columns:getComputedStyle(document.querySelector('.studio-layout')).gridTemplateColumns.split(' ').filter(Boolean).length,
      width:document.documentElement.clientWidth,
      scrollWidth:document.documentElement.scrollWidth
    }))()`);
    assert.match(mobile.title, /Custom Calculator Builder/i);
    assert.match(mobile.heading, /Build a calculator/i);
    assert.equal(mobile.formula, false, 'Formula editor is not shown to end users');
    assert.equal(mobile.fields, false, 'Manual calculator fields are not shown');
    assert.equal(mobile.addField, false, 'Manual add-field control is not shown');
    assert.equal(mobile.editableCopy, false, 'Editable-copy workflow is removed');
    assert.equal(mobile.preview, true, 'Default published calculator preview loads');
    assert.equal(mobile.layoutDisplay, 'flex', 'Mobile builder uses a full-height flex flow for sticky positioning');
    assert.equal(mobile.previewPosition, 'sticky', 'Mobile live preview stays visible while editing');
    assert.equal(mobile.previewOrder, '-1', 'Mobile live preview appears before the editor');
    assert.equal(mobile.previewColumnDisplay, 'contents', 'Mobile preview and editor participate in the same layout');
    assert.ok(mobile.previewMaxHeight > 0 && mobile.previewMaxHeight <= mobile.viewportHeight * 0.42 + 2, 'Mobile live preview stays within 42vh');
    assert.equal(mobile.columns, 1, 'Mobile builder uses a single-column layout');
    assert.ok(mobile.scrollWidth <= mobile.width + 2, 'Mobile builder has no horizontal page overflow');

    const palette = await evaluate(`(() => ({
      swatches:document.querySelectorAll('#studio-color-swatches .studio-color-swatch').length,
      themes:document.querySelectorAll('#studio-theme-presets .studio-theme-chip').length,
      logoUrl:!!document.getElementById('logo-url'),
      camera:!!document.getElementById('logo-file-camera'),
      gallery:!!document.getElementById('logo-file-gallery'),
      crop:!!document.getElementById('logo-shape'),
      size:!!document.getElementById('logo-size'),
      position:!!document.getElementById('logo-position'),
      radius:!!document.getElementById('logo-border-radius')
    }))()`);
    assert.equal(palette.swatches,64,'All 64 named colour swatches render');
    assert.equal(palette.themes,10,'All 10 coordinated themes render');
    assert.equal(palette.logoUrl,true,'The simple optional logo URL remains available');
    assert.equal(palette.camera,true,'Camera logo upload is available');
    assert.equal(palette.gallery,true,'Gallery logo upload is available');
    assert.equal(palette.crop,true,'Logo crop and shape controls are available');
    assert.equal(palette.size,true,'Logo size controls are available');
    assert.equal(palette.position,true,'Logo position controls are available');
    assert.equal(palette.radius,false,'Logo corner radius is not a separate control; border width and shape remain configurable');

    await evaluate('document.getElementById("mode-new").click()');
    const guidedStart=await evaluate(`(() => ({
      heading:document.getElementById('new-calculator-heading')?.textContent.trim(),
      cards:document.querySelectorAll('#guided-template-grid [data-template]').length,
      advancedOpen:document.querySelector('.studio-advanced-builder')?.open
    }))()`);
    assert.match(guidedStart.heading,/What do you want to calculate/);
    assert.equal(guidedStart.cards,8,'Eight clear calculator starting points are available');
    assert.equal(guidedStart.advancedOpen,false,'Technical builder starts collapsed');
    await evaluate('document.querySelector("#guided-template-grid [data-template=\\"gst\\"]").click()');
    const guidedEdit=await evaluate(`(() => ({
      selected:document.documentElement.dataset.guidedTemplateSelected||'',
      panelHidden:document.getElementById('guided-edit-panel')?.hidden,
      gridHidden:document.getElementById('guided-template-grid')?.hidden,
      status:document.getElementById('new-calculator-status')?.textContent,
      title:document.getElementById('guided-selected-title')?.textContent,
      questions:document.querySelectorAll('#guided-fields input').length,
      canPreview:!document.getElementById('create-from-template').disabled,
      advancedOpen:document.querySelector('.studio-advanced-builder')?.open
    }))()`);
    assert.equal(guidedEdit.selected,'gst','The GST choice click handler runs');
    assert.equal(guidedEdit.panelHidden,false,'The guided question editor opens');
    assert.equal(guidedEdit.gridHidden,true,'The template grid collapses after selection');
    assert.equal(guidedEdit.status,'Ready. Rename the questions if needed, then open the live preview.',guidedEdit.status);
    assert.equal(guidedEdit.title,'GST amount');
    assert.equal(guidedEdit.questions,2,'GST starter exposes two plain-language questions');
    assert.equal(guidedEdit.canPreview,true,'Guided starter can be previewed without manual formula steps');
    assert.equal(guidedEdit.advancedOpen,false,'Advanced logic remains hidden for a guided starter');
    await evaluate('document.getElementById("create-from-template").click()');
    const guidedPreview=await evaluate(`(() => ({
	      mode:document.getElementById('calculator-mode').value,
	      fields:document.querySelectorAll('#calculator-preview .preview-input').length,
	      heading:document.querySelector('#calculator-preview .calculator-preview h3')?.textContent,
	      method:document.querySelector('#calculator-preview .preview-method')?.textContent||''
	    }))()`);
    assert.equal(guidedPreview.mode,'custom','Guided starter creates a custom calculator');
	    assert.equal(guidedPreview.fields,2,'Live preview shows the two configured questions');
	    assert.equal(guidedPreview.heading,'GST Calculator','Live preview reflects the selected starter');
	    assert.match(guidedPreview.method,/How this calculator works/,'Live preview explains how the calculator works');
	    assert.match(guidedPreview.method,/Taxable amount/,'Method explanation names the configured inputs');
	    assert.match(guidedPreview.method,/Calculation steps/,'Method explanation lists the calculation steps');
    const gstResult=await evaluate(`(() => {
      const inputs=[...document.querySelectorAll('#calculator-preview .preview-input input')];
      inputs[0].value='1000';inputs[1].value='18';
      document.querySelector('#calculator-preview form').requestSubmit();
      return document.querySelector('#calculator-preview .preview-result strong')?.textContent||'';
    })()`);
    assert.equal(Number(gstResult.replace(/[^0-9.-]/g,'')),180,'GST 18% of 1000 calculates as 180');
    await evaluate('document.getElementById("guided-back").click()');
    await evaluate('document.querySelector("#guided-template-grid [data-template=\\\"discount\\\"]").click()');
    await evaluate('document.getElementById("create-from-template").click()');
    const discountResult=await evaluate(`(() => {
      const inputs=[...document.querySelectorAll('#calculator-preview .preview-input input')];
      inputs[0].value='2000';inputs[1].value='10';
      document.querySelector('#calculator-preview form').requestSubmit();
      return document.querySelector('#calculator-preview .preview-result strong')?.textContent||'';
    })()`);
    assert.equal(Number(discountResult.replace(/[^0-9.-]/g,'')),1800,'10% discount on 2000 calculates as 1800');
    await evaluate('document.getElementById("guided-back").click()');
    await evaluate('document.querySelector("#guided-template-grid [data-template=\\\"blank\\\"]").click()');
    const blankStart=await evaluate(`(() => ({
      fields:document.querySelectorAll('#builder-fields .studio-builder-card').length,
      steps:document.querySelectorAll('#builder-steps .studio-builder-card').length,
      advancedOpen:document.querySelector('.studio-advanced-builder')?.open,
      name:document.getElementById('new-calculator-name')?.value
    }))()`);
    assert.equal(blankStart.fields,0,'Start from blank clears previously selected starter fields');
    assert.equal(blankStart.steps,0,'Start from blank clears previously selected calculation steps');
    assert.equal(blankStart.advancedOpen,true,'The visual builder opens for a blank calculator');
    assert.equal(blankStart.name,'My Calculator','Blank calculator starts with a neutral name');
    await evaluate('document.getElementById("add-builder-field").click()');
    await evaluate('document.getElementById("add-builder-step").click()');
    await evaluate('document.getElementById("create-from-template").click()');
    const blankPreview=await evaluate(`(() => ({
      fields:document.querySelectorAll('#calculator-preview .preview-input').length,
      heading:document.querySelector('#calculator-preview .calculator-preview h3')?.textContent
    }))()`);
    assert.equal(blankPreview.fields,1,'Blank builder creates a calculator from a new input');
    assert.equal(blankPreview.heading,'My Calculator','Blank builder preview uses the new calculator name');
    await navigate(new URL('/custom-calculator/', ORIGIN).href);

    await evaluate('document.getElementById("catalog-load").click()');
    await waitFor(() => evaluate('document.getElementById("catalog-status")?.textContent.includes("Loaded")'), 'published calculator catalogue', 20000);
    await evaluate(`(() => { const search=document.getElementById('catalog-search'); search.value='percentage-calculator.html'; search.dispatchEvent(new Event('input',{bubbles:true})); return true; })()`);
    await waitFor(() => evaluate('document.querySelector(".studio-catalog-result strong")?.textContent === "Percentage Calculator"'), 'catalogue search', 20000);
    await evaluate('document.querySelector(".studio-catalog-result button").click()');
    const selected = await evaluate(`(() => ({
      mode:document.getElementById('calculator-mode').value,
      source:document.getElementById('source-calculator-url').value,
      iframe:document.querySelector('#calculator-preview iframe')?.getAttribute('src')
    }))()`);
    assert.equal(selected.mode,'source','Library selection preserves original mode');
    assert.equal(selected.source,'/calculators/percentage-calculator.html','Selected calculator source is preserved');
    assert.equal(selected.iframe,selected.source,'Preview uses the original published calculator');

    await evaluate(`(() => {
      document.getElementById('calculator-width').value='72';
      document.getElementById('calculator-height').value='650';
      document.getElementById('calculator-rotation').value='18';
      document.getElementById('transparent-background').checked=true;
      ['calculator-width','calculator-height','calculator-rotation','transparent-background'].forEach(id=>document.getElementById(id).dispatchEvent(new Event('input',{bubbles:true})));
      return true;
    })()`);
    const appearance = await evaluate(`(() => {
      const wrap=document.querySelector('#calculator-preview .calculator-preview');
      return {width:wrap.style.width,height:wrap.querySelector('iframe').style.height,rotation:wrap.style.transform,background:wrap.style.background};
    })()`);
    assert.equal(appearance.width,'72%','Width slider updates preview width');
    assert.equal(appearance.height,'650px','Height slider updates preview height');
    assert.equal(appearance.rotation,'rotate(18deg)','Rotation slider updates preview');
    assert.equal(appearance.background,'transparent','Transparent background works');

    await evaluate('document.getElementById("reset-appearance").click()');
    const normal=await evaluate(`(() => ({
      width:document.getElementById('calculator-width').value,
      height:document.getElementById('calculator-height').value,
      rotation:document.getElementById('calculator-rotation').value,
      transparent:document.getElementById('transparent-background').checked
    }))()`);
    assert.deepEqual(normal,{width:'100',height:'420',rotation:'0',transparent:false},'Normal reset restores defaults');

    await evaluate(`(() => {
      Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value=>{window.__fcCopiedText=value;}}});
      return true;
    })()`);
    await evaluate('document.getElementById("share-calculator").click()');
    await waitFor(() => evaluate('document.getElementById("studio-message")?.textContent.includes("Share link copied")'),'share link generation');
    const shareUrl=await evaluate('window.__fcCopiedText || ""');
    assert.match(shareUrl,/\/custom-calculator\/view\.html\?config=/,'Share link points to the Friendly Calculator viewer');
    await navigate(shareUrl);
    const shared=await evaluate(`(() => ({
      title:document.title,
      iframe:!!document.querySelector('#shared-calculator-root iframe'),
      attribution:document.querySelector('.shared-powered a')?.textContent,
      noindex:document.querySelector('meta[name="robots"]')?.content
    }))()`);
    assert.match(shared.title,/Percentage Calculator/);
    assert.equal(shared.iframe,true,'Shared viewer renders the selected original calculator');
    assert.equal(shared.attribution,'Friendly Calculator','Shared viewer retains attribution');
    assert.equal(shared.noindex,'noindex,nofollow','Shared URLs remain noindex');

    await cdp('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});
    await navigate(new URL('/custom-calculator/',ORIGIN).href);
    const desktop=await evaluate(`(() => ({
      columns:getComputedStyle(document.querySelector('.studio-layout')).gridTemplateColumns.split(' ').filter(Boolean).length,
      width:document.documentElement.clientWidth,
      scrollWidth:document.documentElement.scrollWidth
    }))()`);
    assert.equal(desktop.columns,2,'Desktop builder uses editor and preview columns');
    assert.ok(desktop.scrollWidth<=desktop.width+2,'Desktop builder has no horizontal overflow');
    process.stdout.write('PASS Custom Calculator Studio desktop/mobile smoke tests: published calculator selection, no manual formula/field controls, branding, 64 colours, themes, camera/gallery inputs, size, rotation, transparent background, reset, share link and attribution.\\n');
  } catch(error) {
    process.stderr.write((error && error.stack)||String(error)); process.exitCode=1;
  } finally {
    if(socket&&socket.readyState===1)socket.close();
    chrome.kill('SIGTERM');
  }
})();
