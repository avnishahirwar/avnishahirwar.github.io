#!/usr/bin/env node
'use strict';
// Runs each calculator page's own engine on its default inputs in a headless browser and records
// the inputs and the displayed result, so a worked example can be written from real output.
// Usage: node capture-worked-examples.cjs <base-url> <list.json> <out.json>
const fs = require('node:fs');
const { chromium } = require('playwright');
const [base, listFile, outFile] = process.argv.slice(2);
const files = JSON.parse(fs.readFileSync(listFile, 'utf8'));
const BAD = /nan|infinity|undefined|enter (a )?valid|invalid|error|please|required|must be/i;

async function capture(ctx, rel) {
  const p = await ctx.newPage();
  try {
    await p.goto(base + '/' + rel, { waitUntil: 'load', timeout: 20000 });
    await p.waitForTimeout(500);
    const inputs = await p.evaluate(() => {
      const main = document.querySelector('main'); if (!main) return null;
      const skip = e => e.closest('nav,header,footer,.fc-trust,[class*=search],#fc-language-select');
      const seen = new Set(), out = [];
      main.querySelectorAll('input,select,textarea').forEach(e => {
        if (skip(e) || e.type === 'hidden' || e.type === 'checkbox' || e.type === 'radio' || e.type === 'range' || e.type === 'button' || e.type === 'submit' || !e.offsetParent) return;
        let label = (e.labels && e.labels[0] && e.labels[0].innerText) || e.getAttribute('aria-label') || (e.closest('label') && e.closest('label').innerText) || e.placeholder || e.id || '';
        label = label.replace(/\s+/g, ' ').replace(/[:*]+\s*$/, '').trim().slice(0, 60);
        const value = e.tagName === 'SELECT' ? (e.selectedOptions[0] ? e.selectedOptions[0].text.trim() : '') : String(e.value).trim();
        if (!label || value === '' || seen.has(label)) return;
        seen.add(label); out.push({ label, value });
      });
      return out;
    });
    if (!inputs || !inputs.length || inputs.length > 8) return { rel, skip: 'inputs:' + (inputs ? inputs.length : 'no main') };
    const clicked = await p.evaluate(() => {
      const main = document.querySelector('main');
      const bs = [...main.querySelectorAll('button,input[type=submit]')].filter(b => !b.closest('nav,header,footer,.fc-trust,[class*=search]') && b.offsetParent && !/share|copy|reset|clear|menu|print|download/i.test(b.textContent + b.id));
      const b = bs.find(b => /calculate|compute|convert|solve|find|check|get|estimate|generate|run|show|analy|plan|result/i.test(b.textContent + b.value)) || bs[0];
      if (b) { b.click(); return true; } return false;
    });
    await p.waitForTimeout(clicked ? 600 : 300);
    const res = await p.evaluate(() => {
      const main = document.querySelector('main');
      const sels = ['#result', '.result', '[id$=result]', '[id*=Result]', '#output', '.output', '[id*=output]', '[aria-live]'];
      for (const s of sels) {
        for (const e of main.querySelectorAll(s)) {
          if (e.closest('.fc-trust,nav,header,footer')) continue;
          const t = (e.innerText || '').replace(/\r/g, '').split('\n').map(x => x.trim()).filter(Boolean);
          if (t.length) return t;
        }
      }
      return [];
    });
    const lines = res.filter(l => !/^your result$/i.test(l) && l.length < 200).slice(0, 8);
    const text = lines.join(' | ');
    if (!lines.length) return { rel, skip: 'no result' };
    if (BAD.test(text)) return { rel, skip: 'bad result: ' + text.slice(0, 80) };
    return { rel, inputs, lines };
  } catch (e) { return { rel, skip: 'error ' + String(e.message).slice(0, 60) }; }
  finally { await p.close(); }
}
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const out = []; let i = 0;
  async function worker() { while (i < files.length) { const f = files[i++]; out.push(await capture(ctx, f)); if (out.length % 25 === 0) console.log(out.length + '/' + files.length); } }
  await Promise.all(Array.from({ length: 5 }, worker));
  fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
  console.log('ok', out.filter(x => !x.skip).length, 'skipped', out.filter(x => x.skip).length);
  await b.close();
})();
