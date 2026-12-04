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
  const timers = [];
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
    head: { appendChild: element => appended.push(element) },
    querySelector: selector => hosts[selector] || null,
    createElement: tag => ({ tagName: tag.toUpperCase() })
  };
  const window = {
    document,
    navigator: { connection: { saveData } },
    setTimeout: (callback, delay) => { timers.push({ callback, delay }); return timers.length; },
    requestIdleCallback: withIdle ? callback => { idleCallback = callback; } : undefined,
    IntersectionObserver: withObserver ? FakeObserver : undefined
  };
  vm.runInNewContext(source, { window, globalThis: window, Map, Object });
  const finishStyles = () => {
    const link = appended.find(element => element.tagName === 'LINK');
    if (link && link.onload) link.onload();
  };
  return {
    appended, hosts, observer: observerInstance, finishStyles,
    runIdle: () => idleCallback && idleCallback(),
    runTimeout: () => { const timer = timers.find(item => item.delay === 1200); if (timer) { timers.splice(timers.indexOf(timer), 1); timer.callback(); } },
    runTimers: delay => { const pending = timers.filter(item => item.delay === delay); pending.forEach(timer => { timers.splice(timers.indexOf(timer), 1); timer.callback(); }); }
  };
}

test('homepage loads widget styles and scripts only when their sections approach the viewport', () => {
  const state = setup();
  assert.equal(state.appended.length, 0, 'no widget styles or scripts are fetched during initial page parsing');
  assert.equal(state.observer.observed.length, 2);
  assert.equal(state.observer.options.rootMargin, '600px 0px');
  state.observer.callback([{ target: state.hosts['[data-top20]'], isIntersecting: true }]);
  assert.equal(state.appended[0].tagName, 'LINK');
  assert.equal(state.appended[0].href, '/assets/home-top20.css?v=20261130-lazy');
  assert.equal(state.appended.length, 1, 'widget JavaScript waits until the shared widget stylesheet is ready');
  state.finishStyles();
  assert.deepEqual(state.appended.filter(element => element.tagName === 'SCRIPT').map(script => script.src), ['/assets/home-top20.js?v=20261125']);
  state.observer.callback([{ target: state.hosts['[data-world20]'], isIntersecting: true }]);
  assert.deepEqual(state.appended.filter(element => element.tagName === 'SCRIPT').map(script => script.src), [
    '/assets/home-top20.js?v=20261125',
    '/assets/world-top20.js?v=20261127'
  ]);
  state.observer.callback([{ target: state.hosts['[data-top20]'], isIntersecting: true }]);
  assert.equal(state.appended.filter(element => element.tagName === 'SCRIPT').length, 2, 'a widget is loaded only once');
});

test('data saver users load homepage widget assets only when actually near them', () => {
  const state = setup({ saveData: true });
  assert.equal(state.observer.options.rootMargin, '0px');
  assert.equal(state.appended.length, 0);
});

test('older browsers load widget assets during idle time without blocking page parsing', () => {
  const state = setup({ withObserver: false });
  assert.equal(state.appended.length, 0);
  state.runIdle();
  assert.equal(state.appended.length, 1, 'fallback queues the stylesheet first');
  state.finishStyles();
  assert.deepEqual(state.appended.filter(element => element.tagName === 'SCRIPT').map(script => script.src).sort(), [
    '/assets/home-top20.js?v=20261125',
    '/assets/world-top20.js?v=20261127'
  ]);
});

test('older browsers without idle callbacks wait before loading widget assets', () => {
  const state = setup({ withObserver: false, withIdle: false });
  assert.equal(state.appended.length, 0);
  state.runTimeout();
  assert.equal(state.appended.length, 1);
  assert.equal(state.appended[0].tagName, 'LINK');
});

test('homepage does not request retired Top-20 widget assets or render their host sections', () => {
  assert.doesNotMatch(html, /homepage-lazy-widgets\.js/);
  assert.doesNotMatch(html, /data-top20|data-world20|top-20-calculators|world-top-20-calculators/);
  assert.doesNotMatch(html, /<link[^>]+href=["']\/assets\/home-top20\.css/);
  assert.doesNotMatch(html, /<script[^>]+src=["']\/assets\/(?:home-top20|world-top20)\.js/);
  assert.match(source, /home-top20\.css\?v=20261130-lazy/);
  assert.match(source, /world-top20\.js\?v=20261127/);
});

test('a missing stylesheet event cannot leave widget scripts queued indefinitely', () => {
  const state = setup();
  state.observer.callback([{ target: state.hosts['[data-top20]'], isIntersecting: true }]);
  assert.equal(state.appended.filter(element => element.tagName === 'SCRIPT').length, 0);
  state.runTimers(3000);
  assert.deepEqual(state.appended.filter(element => element.tagName === 'SCRIPT').map(script => script.src), [
    '/assets/home-top20.js?v=20261125'
  ]);
  const link = state.appended.find(element => element.tagName === 'LINK');
  link.onload();
  assert.equal(state.appended.filter(element => element.tagName === 'SCRIPT').length, 1, 'a late stylesheet event must not run callbacks twice');
});

test('a widget script gets one bounded retry after a transient load failure', () => {
  const state = setup();
  state.observer.callback([{ target: state.hosts['[data-top20]'], isIntersecting: true }]);
  state.finishStyles();
  const first = state.appended.find(element => element.tagName === 'SCRIPT');
  first.onerror();
  state.runTimers(1000);
  const scripts = state.appended.filter(element => element.tagName === 'SCRIPT');
  assert.equal(scripts.length, 2, 'one retry is queued');
  scripts[1].onerror();
  state.runTimers(1000);
  assert.equal(state.appended.filter(element => element.tagName === 'SCRIPT').length, 2, 'retries stop after the second failed attempt');
});
