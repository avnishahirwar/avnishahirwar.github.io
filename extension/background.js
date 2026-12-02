'use strict';
const api = typeof browser !== 'undefined' ? browser : chrome;
const ORIGIN = 'https://friendlycalculator.in';
let index = null;
async function load() {
  if (index) return index;
  try {
    const r = await fetch(ORIGIN + '/assets/calculator-search-index.json', {cache: 'force-cache'});
    if (r.ok) index = (await r.json()).map(e => ({name: e.name, url: e.url, text: (e.name + ' ' + (e.keywords || '')).toLowerCase()}));
  } catch (e) { index = null; }
  return index || [];
}
function esc(s) { return s.replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;'}[c])); }
// Address bar: type "fc", press Space, then a calculator name, e.g. "fc emi".
api.omnibox.setDefaultSuggestion({description: 'Type a calculator name, e.g. emi, sip, gst'});
api.omnibox.onInputChanged.addListener(async (text, suggest) => {
  const words = text.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return;
  const list = (await load()).filter(e => words.every(w => e.text.includes(w))).sort((a, b) => a.name.length - b.name.length).slice(0, 6);
  suggest(list.map(e => ({content: ORIGIN + e.url, description: esc(e.name)})));
});
api.omnibox.onInputEntered.addListener((text, disposition) => {
  const url = text.startsWith(ORIGIN + '/') ? text : ORIGIN + '/calculator/site-directory.html';
  if (disposition === 'currentTab') api.tabs.update({url});
  else api.tabs.create({url, active: disposition === 'newForegroundTab'});
});
