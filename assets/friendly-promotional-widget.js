(() => {
  'use strict';

  const ORIGIN = 'https://friendlycalculator.in';
  const EMBED_PATH = '/embed/';
  const DEFAULT_PATH = '/calculators/loan-emi-calculator.html';
  const WIDGET_SELECTOR = '[data-friendly-calculator-widget]';
  const loadedStyles = new Set();

  function safePath(value) {
    const raw = String(value || '').trim();
    if (!/^\/(?:calculators|hi\/calculators)\/[a-z0-9-]+\.html$/i.test(raw)) return DEFAULT_PATH;
    return raw;
  }

  function escapeText(value) {
    return String(value || '').replace(/[&<>"']/g, character => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[character]));
  }

  function addStyles() {
    if (loadedStyles.has('fc-promotional-widget')) return;
    loadedStyles.add('fc-promotional-widget');
    const style = document.createElement('style');
    style.textContent = `
      .fc-promotional-widget{max-width:760px;margin:20px auto;border:1px solid #dfe5eb;border-radius:14px;overflow:hidden;background:#fff;color:#172638;font:16px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif;box-shadow:0 8px 24px rgba(16,36,58,.08)}
      .fc-promotional-widget__header{padding:14px 16px;background:#101c2c;color:#fff}
      .fc-promotional-widget__brand{font-weight:800;letter-spacing:.02em}
      .fc-promotional-widget__title{font-size:.9rem;color:#d8e2eb;margin-top:2px}
      .fc-promotional-widget__frame{display:block;width:100%;height:650px;border:0;background:#fff}
      .fc-promotional-widget__credit{padding:10px 14px;text-align:center;font-size:.82rem;color:#596b7c}
      .fc-promotional-widget__credit a{color:#172638;font-weight:700;text-decoration:underline}
      @media (max-width:650px){.fc-promotional-widget{margin:14px 0;border-radius:10px}.fc-promotional-widget__frame{height:620px}}
    `;
    document.head.appendChild(style);
  }

  function render(widget) {
    if (!(widget instanceof HTMLElement) || widget.dataset.fcWidgetReady === 'true') return;
    widget.dataset.fcWidgetReady = 'true';
    addStyles();

    const path = safePath(widget.dataset.calculator || widget.dataset.src);
    const title = widget.dataset.title || 'Online Calculator';
    const height = Math.max(420, Math.min(900, Number(widget.dataset.height) || 650));
    const calculatorUrl = ORIGIN + path;
    const embedUrl = ORIGIN + EMBED_PATH + '?src=' + encodeURIComponent(path);

    widget.className = (widget.className + ' fc-promotional-widget').trim();
    widget.innerHTML = `
      <div class="fc-promotional-widget__header">
        <div class="fc-promotional-widget__brand">Friendly Calculator</div>
        <div class="fc-promotional-widget__title">${escapeText(title)}</div>
      </div>
      <iframe class="fc-promotional-widget__frame" src="${embedUrl}" title="${escapeText(title)} — Friendly Calculator" loading="lazy" height="${height}" referrerpolicy="strict-origin-when-cross-origin"></iframe>
      <div class="fc-promotional-widget__credit">Powered by <a href="${calculatorUrl}" target="_blank" rel="noopener noreferrer">Friendly Calculator — ${escapeText(title)}</a> · <a href="${ORIGIN}/" target="_blank" rel="noopener noreferrer">Visit the main website</a></div>
    `;
  }

  function start() {
    document.querySelectorAll(WIDGET_SELECTOR).forEach(render);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once: true});
  else start();
})();
