#!/usr/bin/env node
// Bakes the rendered output of every <div id="fc-tool" data-tool=...> (assets/fc-fixed-tools.js) into the static HTML
// so the calculator paints with the first byte of the page. The runtime keeps the markup and only attaches listeners.
// Re-run after changing a tool definition. Needs Playwright (chromium). Usage: node scripts/prerender-fixed-tools.cjs
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const VERSION = '20261213-prerender';
function walk(dir, out) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') || e.name === 'node_modules' || e.name === 'assets' || e.name === 'scripts' || e.name === 'tests') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}
(async () => {
  const files = walk(root, []).filter(f => /<div id="fc-tool"/.test(fs.readFileSync(f, 'utf8')));
  const browser = await chromium.launch();
  let done = 0;
  for (const file of files) {
    const rel = '/' + path.relative(root, file).split(path.sep).join('/');
    const pg = await browser.newPage();
    await pg.route('**/*', r => {
      const u = new URL(r.request().url());
      if (u.host !== 'fc.test') return r.abort();
      const f = path.join(root, u.pathname);
      if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
      const ct = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' }[path.extname(f)] || 'application/octet-stream';
      r.fulfill({ body: fs.readFileSync(f), contentType: ct });
    });
    await pg.goto('http://fc.test' + rel);
    await pg.waitForSelector('#fc-tool form', { state: 'attached', timeout: 8000 }).catch(() => {});
    const inner = await pg.evaluate(() => {
      const el = document.getElementById('fc-tool');
      if (!el || !el.querySelector('form')) return null;
      // reflect current values (selects/inputs) as attributes so the static markup shows them
      el.querySelectorAll('input').forEach(i => i.setAttribute('value', i.value));
      el.querySelectorAll('textarea').forEach(t => { t.textContent = t.value; });
      el.querySelectorAll('select').forEach(s => [].forEach.call(s.options, o => { if (o.selected) o.setAttribute('selected', ''); else o.removeAttribute('selected'); }));
      return el.innerHTML;
    });
    await pg.close();
    if (!inner) { console.log('skip', rel); continue; }
    let h = fs.readFileSync(file, 'utf8');
    h = h.replace(/(<div id="fc-tool"[^>]*?)( data-prerendered="1")?(>)(?:<form[\s\S]*?<div class="out" aria-live="polite">[\s\S]*?<\/div>)?<\/div>/, (m, a, _p, c) => a + ' data-prerendered="1"' + c + inner + '</div>');
    h = h.replace(/(<script src="\/assets\/fc-fixed-tools\.js)(?:\?v=[^"]*)?(")/, '$1?v=' + VERSION + '$2');
    fs.writeFileSync(file, h);
    done++;
  }
  await browser.close();
  console.log('prerendered', done, 'of', files.length);
})();
