'use strict';

const api = typeof browser !== 'undefined' ? browser : chrome;
const ORIGIN = 'https://friendlycalculator.in';
const DIRECTORY = ORIGIN + '/calculator/site-directory.html';
let indexPromise;

function safeCalculatorUrl(value) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) return null;
  try {
    const url = new URL(value, ORIGIN);
    if (url.origin !== ORIGIN || !url.pathname.startsWith('/calculators/')) return null;
    return url.href;
  } catch (_) {
    return null;
  }
}

async function loadIndex() {
  if (!indexPromise) {
    indexPromise = fetch(ORIGIN + '/assets/calculator-search-index.json', { cache: 'force-cache' })
      .then(response => {
        if (!response.ok) throw new Error('Search index unavailable');
        return response.json();
      })
      .then(items => Array.isArray(items) ? items.map(item => ({
        name: String(item.name || ''),
        url: safeCalculatorUrl(item.url),
        text: (String(item.name || '') + ' ' + String(item.keywords || '')).toLowerCase()
      })).filter(item => item.name && item.url) : [])
      .catch(() => []);
  }
  return indexPromise;
}

function escapeSuggestion(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

function findMatches(query, items) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return items.map(item => {
    let score = 0;
    for (const word of words) {
      if (item.name.toLowerCase().startsWith(word)) score += 4;
      else if (item.name.toLowerCase().includes(word)) score += 3;
      else if (item.text.includes(word)) score += 1;
      else return null;
    }
    return { ...item, score };
  }).filter(Boolean).sort((a, b) => b.score - a.score || a.name.length - b.name.length).slice(0, 6);
}

if (api.omnibox && api.omnibox.onInputChanged && api.omnibox.onInputEntered) {
  api.omnibox.setDefaultSuggestion({ description: 'Search free calculators: EMI, SIP, GST, tax and more' });

  api.omnibox.onInputChanged.addListener(async (query, suggest) => {
    const matches = findMatches(query, await loadIndex());
    suggest(matches.map(item => ({
      content: item.url,
      description: escapeSuggestion(item.name)
    })));
  });

  api.omnibox.onInputEntered.addListener(async (text, disposition) => {
    const selected = safeCalculatorUrl(text);
    let destination = selected;
    if (!destination) {
      const matches = findMatches(text, await loadIndex());
      destination = matches[0] ? matches[0].url : DIRECTORY;
    }
    if (disposition === 'currentTab') {
      api.tabs.update({ url: destination });
    } else {
      api.tabs.create({ url: destination, active: disposition === 'newForegroundTab' });
    }
  });
}
