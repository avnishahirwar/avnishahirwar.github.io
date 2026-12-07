/* Friendly Calculator — Share & Print buttons (injected on calculator pages). */
(function () {
  'use strict';
  if (document.querySelector('.fc-share-print') || /^\/(?:[a-z]{2,3}\/)?calculators\//i.test(window.location.pathname)) return;
  var main = document.querySelector('main');
  if (!main) return;

  var style = document.createElement('style');
  style.textContent = [
    '.fc-share-print{display:flex;gap:8px;margin:10px 0 18px;flex-wrap:wrap;align-items:center}',
    '.fc-share-print button{font:600 14px/1 Arial,Helvetica,sans-serif;padding:9px 16px;border-radius:8px;',
    'border:1px solid #d9e0e6;background:#fff;color:#101c2c;cursor:pointer}',
    '.fc-share-print button:hover{background:#f2f6fa;border-color:#b9c6d2}',
    '.fc-share-print button:focus-visible{outline:2px solid #20364e;outline-offset:2px}',
    '@media print{.fc-share-print,nav,header,footer,.fc-language-control{display:none!important}}'
  ].join('');
  document.head.appendChild(style);

  var bar = document.createElement('div');
  bar.className = 'fc-share-print';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'Share or print this calculator');

  var pageTitle = document.title.replace(/\s*\|\s*Friendly Calculator\s*$/, '').trim();
  var shareBtn = document.createElement('button');
  shareBtn.type = 'button';
  shareBtn.textContent = 'Share';
  shareBtn.addEventListener('click', function () {
    var url = window.location.href;
    if (navigator.share) {
      navigator.share({ title: pageTitle, url: url }).catch(function () {});
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () {
        shareBtn.textContent = 'Link copied!';
        setTimeout(function () { shareBtn.textContent = 'Share'; }, 2000);
      }).catch(function () {});
    }
  });

  var printBtn = document.createElement('button');
  printBtn.type = 'button';
  printBtn.textContent = 'Print';
  printBtn.addEventListener('click', function () { window.print(); });

  bar.appendChild(shareBtn);
  bar.appendChild(printBtn);

  var first = main.querySelector('.panel, section');
  if (first && first.parentNode === main) { main.insertBefore(bar, first.nextSibling); }
  else { main.insertBefore(bar, main.firstChild); }
})();
