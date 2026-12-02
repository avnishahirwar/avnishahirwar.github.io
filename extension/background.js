'use strict';

const api = typeof browser !== 'undefined' ? browser : chrome;
const ORIGIN = 'https://friendlycalculator.in';
let indexPromise = null;
let latestOmniboxQuery = '';

async function loadIndex() {
  if (!indexPromise) {
    indexPromise = fetch(ORIGIN + '/assets/calculator-search-index.json', {
      cache: 'force-cache'
    }).then(async response => {
      if (!response.ok) throw new Error('Calculator index unavailable');
      const rows = await response.json();
      if (!Array.isArray(rows)) throw new Error('Invalid calculator index');
      return rows
        .filter(row => row && typeof row.name === 'string' &&
          typeof row.url === 'string' && row.url.startsWith('/') &&
          !row.url.startsWith('//'))
        .map(row => ({
          name: row.name,
          url: row.url,
          text: (row.name + ' ' + (row.keywords || '')).toLowerCase()
        }));
    }).catch(() => {
      indexPromise = null;
      return [];
    });
  }
  return indexPromise;
}

function safeCalculatorUrl(value) {
  try {
    const url = new URL(value, ORIGIN);
    if (url.origin !== ORIGIN || !url.pathname.startsWith('/')) return null;
    return url.href;
  } catch (_) {
    return null;
  }
}

// The omnibox API is a desktop-browser convenience. Some mobile browsers do
// not expose it; the toolbar popup remains the primary cross-device interface.
if (api && api.omnibox && api.omnibox.onInputChanged && api.omnibox.onInputEntered) {
  api.omnibox.setDefaultSuggestion({
    description: 'Search Friendly Calculator — try EMI, SIP, GST or BMI'
  });

  api.omnibox.onInputChanged.addListener(async (text, suggest) => {
    latestOmniboxQuery = text;
    const words = text.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) {
      suggest([]);
      return;
    }

    const rows = await loadIndex();
    if (text !== latestOmniboxQuery) return;

    const matches = rows
      .filter(row => words.every(word => row.text.includes(word)))
      .sort((a, b) => a.name.length - b.name.length)
      .slice(0, 6);

    suggest(matches.map(row => ({
      content: safeCalculatorUrl(row.url) || ORIGIN + '/calculator/site-directory.html',
      description: row.name.replace(/[<>]/g, '')
    })));
  });

  api.omnibox.onInputEntered.addListener((text, disposition) => {
    const url = safeCalculatorUrl(text) || ORIGIN + '/calculator/site-directory.html';
    if (disposition === 'currentTab') {
      api.tabs.update({ url });
    } else {
      api.tabs.create({
        url,
        active: disposition === 'newForegroundTab'
      });
    }
  });
}
