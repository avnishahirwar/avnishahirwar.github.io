/* Friendly Calculator — Save, restore, share and print calculator setups. */
(function () {
  'use strict';
  if (window.__fcSharePrintInitialized) return;
  window.__fcSharePrintInitialized = true;
  var path = window.location.pathname || '';
  if (document.querySelector('.fc-share-print') ||
      !/^\/(?:[a-z]{2,3}\/)?(?:calculators|gst-calculator|donation)\//i.test(path)) return;

  var main = document.querySelector('main');
  if (!main) return;

  var style = document.createElement('style');
  style.textContent = [
    '.fc-share-print{display:flex;gap:8px;margin:10px 0 18px;flex-wrap:wrap;align-items:center;padding:10px 12px;border:1px solid #dfe5eb;border-radius:12px;background:#f8fafc}',
    '.fc-share-print button,.fc-share-print summary{font:650 13px/1.2 system-ui,sans-serif;padding:9px 12px;border-radius:8px;border:1px solid #d2dce5;background:#fff;color:#172638;cursor:pointer}',
    '.fc-share-print button:hover,.fc-share-print summary:hover{background:#eef4f8;border-color:#aebfce}',
    '.fc-share-print button:focus-visible,.fc-share-print summary:focus-visible{outline:2px solid #235a7e;outline-offset:2px}',
    '.fc-share-menu{position:relative}.fc-share-menu summary{list-style:none}.fc-share-menu summary::-webkit-details-marker{display:none}',
    '.fc-share-menu[open] .fc-share-options{display:grid}.fc-share-options{display:none;position:absolute;z-index:30;top:calc(100% + 6px);left:0;min-width:180px;padding:7px;background:#fff;border:1px solid #dfe5eb;border-radius:10px;box-shadow:0 8px 24px #10243a1a;gap:4px}',
    '.fc-share-options a,.fc-share-options button{display:block;width:100%;text-align:left;text-decoration:none;font:600 13px/1.3 system-ui,sans-serif;padding:9px 10px;border:0;border-radius:7px;background:#fff;color:#172638;cursor:pointer}',
    '.fc-share-options a:hover,.fc-share-options button:hover{background:#f1f5f8}',
    '.fc-share-status{font:12px/1.4 system-ui,sans-serif;color:#536679;flex-basis:100%;min-height:16px}',
    '@media(max-width:520px){.fc-share-print{gap:6px}.fc-share-print button,.fc-share-print summary{flex:1 1 auto;text-align:center}.fc-share-menu{flex:1 1 auto}.fc-share-menu summary{text-align:center}}',
    '@media print{.fc-share-print,.fc-global-header,.fc-legacy-chrome,nav,footer,.fc-language-control,.fc-cookie-banner,.fc-cmp-banner,.ad-slot,ins.adsbygoogle,.ad-container{display:none!important}body{background:#fff!important;color:#000!important}.panel,section{break-inside:avoid}}'
  ].join('');
  document.head.appendChild(style);

  var pageTitle = document.title.replace(/\s*\|\s*Friendly Calculator\s*$/, '').trim();
  var storageKey = 'fc_saved_calculations_v1';
  var bar = document.createElement('div');
  bar.className = 'fc-share-print';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'Save, share or print this calculation');

  function controls() {
    return Array.prototype.slice.call(main.querySelectorAll('input,select,textarea')).filter(function (field) {
      var type = (field.type || '').toLowerCase();
      var label = fieldLabel(field, 0).toLowerCase();
      return !field.disabled && ['button','submit','reset','file','password','hidden','email','tel'].indexOf(type) === -1 && !/(e-mail|email|phone|mobile|contact|account number|customer name|full name|address)/.test(label);
    });
  }
  function fieldLabel(field, index) {
    var label = field.id ? Array.prototype.find.call(document.querySelectorAll('label[for]'), function (node) { return node.htmlFor === field.id; }) : null;
    return ((label && label.textContent) || field.getAttribute('aria-label') || field.name || field.placeholder || ('Input ' + (index + 1))).trim().slice(0, 90);
  }
  function collectInputs() {
    return controls().map(function (field, index) {
      return {
        index: index,
        id: field.id || '',
        name: field.name || '',
        label: fieldLabel(field, index),
        type: (field.type || field.tagName.toLowerCase()).toLowerCase(),
        value: field.value,
        checked: !!field.checked
      };
    });
  }
  function currentResult() {
    var selectors = ['#result', '#result-value', '#output', '.result-value', '.calculator-result', '.result-box', '[data-result]'];
    for (var i = 0; i < selectors.length; i++) {
      var node = main.querySelector(selectors[i]);
      if (node && !node.hidden) {
        var text = (node.innerText || node.textContent || '').trim();
        if (text && text.length < 700) return text;
      }
    }
    return '';
  }
  function summaryText() {
    var lines = [pageTitle];
    var fields = controls();
    var values = collectInputs();
    values.forEach(function (value, index) {
      var field = fields[index];
      if (!field) return;
      var val = value.type === 'checkbox' || value.type === 'radio' ? (value.checked ? 'Yes' : 'No') : String(value.value || '').trim();
      if (val) lines.push(fieldLabel(field, index) + ': ' + val);
    });
    var result = currentResult();
    if (result) lines.push('Result: ' + result);
    lines.push('Open calculator: ' + (window.location.origin + window.location.pathname));
    return lines.join('\n');
  }
  function readSaved() {
    try {
      var list = JSON.parse(window.localStorage.getItem(storageKey) || '[]');
      return Array.isArray(list) ? list : [];
    } catch (_) { return []; }
  }
  function savedForPage() {
    var url = window.location.pathname;
    return readSaved().find(function (record) { return record.url === url; }) || null;
  }
  function status(message) {
    statusNode.textContent = message;
  }
  var statusNode = document.createElement('span');
  statusNode.className = 'fc-share-status';
  statusNode.setAttribute('role', 'status');
  statusNode.setAttribute('aria-live', 'polite');

  var saveBtn = document.createElement('button');
  saveBtn.type = 'button';
  saveBtn.textContent = 'Save calculation';
  saveBtn.title = 'Save the current inputs in this browser only';
  saveBtn.addEventListener('click', function () {
    try {
      var record = {
        title: pageTitle,
        url: window.location.pathname,
        fullUrl: window.location.origin + window.location.pathname,
        savedAt: new Date().toISOString(),
        inputs: collectInputs(),
        result: currentResult()
      };
      var list = readSaved().filter(function (item) { return item.url !== record.url; });
      list.unshift(record);
      window.localStorage.setItem(storageKey, JSON.stringify(list.slice(0, 50)));
      restoreBtn.hidden = false;
      status('Saved on this device only. Contact fields are skipped.');
      window.dispatchEvent(new CustomEvent('fc_calculation_saved'));
    } catch (_) {
      status('This browser could not save the calculation. Check its storage settings.');
    }
  });

  var restoreBtn = document.createElement('button');
  restoreBtn.type = 'button';
  restoreBtn.textContent = 'Restore saved';
  restoreBtn.hidden = !savedForPage();
  restoreBtn.addEventListener('click', function () {
    var record = savedForPage();
    if (!record) { status('No saved calculation for this page yet.'); return; }
    var fields = controls();
    var restored = 0;
    record.inputs.forEach(function (saved) {
      var field = saved.id ? document.getElementById(saved.id) : fields[saved.index];
      if (!field || !main.contains(field)) return;
      if (saved.type === 'checkbox' || saved.type === 'radio') field.checked = !!saved.checked;
      else field.value = saved.value;
      field.dispatchEvent(new Event('input', {bubbles:true}));
      field.dispatchEvent(new Event('change', {bubbles:true}));
      restored++;
    });
    status(restored ? 'Saved inputs restored. The calculator has refreshed its result.' : 'The saved inputs no longer match this calculator version.');
    if (restored) window.dispatchEvent(new CustomEvent('fc_calculation_restored'));
  });

  var shareBtn = document.createElement('button');
  shareBtn.type = 'button';
  shareBtn.textContent = 'Share';
  shareBtn.addEventListener('click', function () {
    var text = summaryText();
    if (navigator.share) {
      window.dispatchEvent(new CustomEvent('fc_calculation_shared'));
      navigator.share({title:pageTitle, text:text, url:window.location.origin + window.location.pathname}).catch(function () {});
    } else {
      shareMenu.open = !shareMenu.open;
    }
  });

  var printBtn = document.createElement('button');
  printBtn.type = 'button';
  printBtn.textContent = 'Print / Save PDF';
  printBtn.addEventListener('click', function () { window.dispatchEvent(new CustomEvent('fc_calculation_printed')); window.print(); });

  var shareMenu = document.createElement('details');
  shareMenu.className = 'fc-share-menu';
  var summary = document.createElement('summary');
  summary.textContent = 'More share options';
  var options = document.createElement('div');
  options.className = 'fc-share-options';
  var whatsapp = document.createElement('a');
  whatsapp.textContent = 'Share on WhatsApp';
  whatsapp.target = '_blank';
  whatsapp.rel = 'noopener noreferrer';
  whatsapp.href = 'https://wa.me/?text=' + encodeURIComponent(summaryText());
  whatsapp.addEventListener('click', function () { whatsapp.href = 'https://wa.me/?text=' + encodeURIComponent(summaryText()); });
  var email = document.createElement('a');
  email.textContent = 'Email calculation';
  email.href = 'mailto:?subject=' + encodeURIComponent(pageTitle) + '&body=' + encodeURIComponent(summaryText());
  email.addEventListener('click', function () { email.href = 'mailto:?subject=' + encodeURIComponent(pageTitle) + '&body=' + encodeURIComponent(summaryText()); });
  var copy = document.createElement('button');
  copy.type = 'button';
  copy.textContent = 'Copy calculation summary';
  copy.addEventListener('click', function () {
    var text = summaryText();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { status('Calculation summary copied.'); }).catch(function () { status('Copy is unavailable in this browser.'); });
    } else {
      status('Copy is unavailable in this browser.');
    }
  });
  options.appendChild(whatsapp);
  options.appendChild(email);
  options.appendChild(copy);
  shareMenu.appendChild(summary);
  shareMenu.appendChild(options);

  bar.appendChild(saveBtn);
  bar.appendChild(restoreBtn);
  bar.appendChild(shareBtn);
  bar.appendChild(printBtn);
  bar.appendChild(shareMenu);
  bar.appendChild(statusNode);

  var first = main.querySelector('.panel, section');
  if (first && first.parentNode === main) main.insertBefore(bar, first.nextSibling);
  else main.insertBefore(bar, main.firstChild);
})();