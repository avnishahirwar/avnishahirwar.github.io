'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync('assets/homepage-lazy-widgets.js', 'utf8');
const html = fs.readFileSync('index.html', 'utf8');

function setup({ saveData = false, withObserver = true, withIdle = true } = {}) {
  const hosts = { '[data-top20]': {}, '[data-world20]': {} };
  const appended = [];
  let observerInstance;
  let idleCallback;
  let timeoutCallback;
  class FakeObserver {
    constructor(callback, options) {
      this.callback = callback;
      this.options = options;
      this.observed = [];
      this.unobserved = [];
      observerInstance = this;
    }
    observe(target) { this.observed.push(target); }
    unobserve(target) { this.unobserved.push(target); }
  }
  const document = {
    head: { appendChild: script => appended.push(script) },
    querySelector: selector => hosts[selector] || null,
    createElement: tag => ({ tagName: tag.toUpperCase() })
  };
  const window = {
    document,
    navigator: { connection: { saveData } },
    setTimeout: callback => { timeoutCallback = callback; },
    requestIdleCallback: withIdle ? callback => { idleCallback = callback; } : undefined,
    IntersectionObserver: withObserver ? FakeObserver : undefined
  };
  vm.runInNewContext(source, { window, globalThis: window, Map, Object });
  return { appended, hosts, observer: observerInstance, runIdle: () => idleCallback && idleCallback(), runTimeout: () => timeoutCallback && timeoutCallback() };
}

test('homepage loads Top 20 widgets only when their sections approach the viewport', () => {
  const state = setup();
  assert.equal(state.appended.length, 0, 'no widget code is fetched during initial page parsing');
  assert.equal(state.observer.observed.length, 2);
  assert.equal(state.observer.options.rootMargin, '600px 0px');
  state.observer.callback([{ target: state.hosts['[data-top20]'], isIntersecting: true }]);
  assert.deepEqual(state.appended.map(script => script.src), ['/assets/home-top20.js?v=20261125']);
  state.observer.callback([{ target: state.hosts['[data-top20]'], isIntersecting: true }]);
  assert.equal(state.appended.length, 1, 'a widget is loaded only once');
});

test('data saver users load homepage widgets only when actually near them', () => {
  const state = setup({ saveData: true });
  assert.equal(state.observer.options.rootMargin, '0px');
});

test('older browsers load widgets during idle time without blocking page parsing', () => {
  const state = setup({ withObserver: false });
  assert.equal(state.appended.length, 0);
  state.runIdle();
  assert.deepEqual(state.appended.map(script => script.src).sort(), [
    '/assets/home-top20.js?v=20261125',
    '/assets/world-top20.js?v=20261127'
  ]);
});

test('homepage references the lazy loader instead of eagerly downloading both widget bundles', () => {
  assert.match(html, /homepage-lazy-widgets\.js\?v=20261130/);
  assert.doesNotMatch(html, /<script[^>]+src=["']\/assets\/(?:home-top20|world-top20)\.js/);
});
