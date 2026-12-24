'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'assets', 'exoclick-banner.js'), 'utf8');

function run({ refresh = 'pending', cmpLoaded = true, tcfAvailable = true, eventStatus = 'tcloaded', consent = false } = {}) {
  const inserted = [];
  const eventHandlers = {};
  const mount = { children: [], appendChild(node) { this.children.push(node); }, querySelector(selector) { return selector === 'ins.eas6a97888e2' ? this.children.find(x => x.className === 'eas6a97888e2') || null : null; } };
  const slot = {
    hidden: true,
    attrs: { 'data-fc-exoclick-refresh': refresh },
    getAttribute(name) { return this.attrs[name] || null; },
    setAttribute(name, value) { this.attrs[name] = value; },
    querySelector(selector) { return selector === '.fc-exoclick-unit' ? mount : null; }
  };
  const document = {
    readyState: 'complete',
    querySelector(selector) { return selector.includes('data-fc-exoclick-zone') ? slot : null; },
    createElement(tag) { return { tagName: tag.toUpperCase(), attributes: {}, setAttribute(name, value) { this.attributes[name] = value; } }; },
    head: { appendChild(node) { inserted.push(node); } },
    addEventListener() {}
  };
  const window = {
    __fcCmpLoaded: cmpLoaded,
    AdProvider: [],
    addEventListener(name, callback) { eventHandlers[name] = callback; },
    __tcfapi: tcfAvailable ? function (command, version, callback) {
      assert.equal(command, 'addEventListener');
      assert.equal(version, 2);
      callback({
        tcString: 'test-tc-string',
        cmpStatus: 'loaded',
        eventStatus,
        vendor: { consents: { 997: consent } }
      }, true);
    } : undefined
  };
  vm.runInNewContext(source, { window, document });
  if (!cmpLoaded && eventHandlers['fc:cmp-ready']) {
    window.__fcCmpLoaded = true;
    eventHandlers['fc:cmp-ready']();
  }
  return { inserted, slot, mount, window };
}

test('does not load ExoClick until zone dashboard is confirmed No Refresh', () => {
  const result = run({ refresh: 'pending' });
  assert.equal(result.inserted.length, 0);
  assert.equal(result.mount.children.length, 0);
  assert.equal(result.slot.hidden, true);
});

test('waits for CMP and a usable TCF v2 record before requesting one banner zone', () => {
  const result = run({ refresh: 'no-refresh-confirmed', cmpLoaded: true, tcfAvailable: true });
  const providers = result.inserted.filter(x => x.src === 'https://a.magsrv.com/ad-provider.js');
  const zones = result.mount.children.filter(x => x.className === 'eas6a97888e2');
  assert.equal(providers.length, 1);
  assert.equal(zones.length, 1);
  assert.equal(zones[0].attributes['data-zoneid'], '6149048');
  assert.equal(result.slot.hidden, false);
  assert.equal(result.slot.attrs['data-fc-exoclick-tcf-vendor'], '997');
  assert.equal(result.window.AdProvider.length, 1);
});

test('waits for explicit CMP readiness when the script starts early', () => {
  const result = run({ refresh: 'no-refresh-confirmed', cmpLoaded: false });
  assert.equal(result.inserted.length, 0);
  assert.equal(result.mount.children.length, 0);
});

test('does not request ads before TCF data is ready', () => {
  const result = run({ refresh: 'no-refresh-confirmed', eventStatus: 'cmpuishown' });
  assert.equal(result.inserted.filter(x => x.src === 'https://a.magsrv.com/ad-provider.js').length, 0);
});

test('supports Limited Ads path when user has not consented', () => {
  const result = run({ refresh: 'no-refresh-confirmed', consent: false });
  assert.equal(result.inserted.filter(x => x.src === 'https://a.magsrv.com/ad-provider.js').length, 1);
});

test('loads no other ExoClick formats or extra providers', () => {
  assert.doesNotMatch(source, /popunder|social.?bar|smart.?link|interstitial|redirect/i);
  assert.match(source, /data-zoneid/);
  assert.match(source, /a\.magsrv\.com\/ad-provider\.js/);
});
