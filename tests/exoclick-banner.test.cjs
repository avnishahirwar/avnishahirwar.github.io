'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'assets', 'exoclick-banner.js'), 'utf8');

function run({
  zones = ['6149048'],
  safeZones = [],
  cmpLoaded = true,
  tcfAvailable = true,
  eventStatus = 'tcloaded',
  consent = false
} = {}) {
  const inserted = [];
  const eventHandlers = {};
  const slots = zones.map(zoneId => {
    const mount = {
      children: [],
      appendChild(node) { this.children.push(node); },
      querySelector(selector) {
        return selector === 'ins.eas6a97888e2'
          ? this.children.find(x => x.className === 'eas6a97888e2') || null
          : null;
      }
    };
    return {
      hidden: true,
      attrs: {
        'data-fc-exoclick-zone': zoneId,
        'data-fc-exoclick-refresh': safeZones.includes(zoneId) ? 'no-refresh-confirmed' : 'pending'
      },
      getAttribute(name) { return this.attrs[name] || null; },
      setAttribute(name, value) { this.attrs[name] = value; },
      querySelector(selector) { return selector === '.fc-exoclick-unit' ? mount : null; },
      mount
    };
  });

  const document = {
    readyState: 'complete',
    querySelectorAll(selector) {
      return selector === '[data-fc-exoclick-zone]' ? slots : [];
    },
    createElement(tag) {
      return {
        tagName: tag.toUpperCase(),
        attributes: {},
        setAttribute(name, value) { this.attributes[name] = value; }
      };
    },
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
  return {
    inserted,
    slots,
    window,
    dispatchCmpReady() {
      window.__fcCmpLoaded = true;
      if (eventHandlers['fc:cmp-ready']) eventHandlers['fc:cmp-ready']();
    }
  };
}

test('keeps both zones disabled until each dashboard zone is confirmed No Refresh', () => {
  const result = run({ zones: ['6149048', '6149068'] });
  assert.equal(result.inserted.length, 0);
  assert.equal(result.slots.every(slot => slot.mount.children.length === 0), true);
  assert.equal(result.slots.every(slot => slot.hidden), true);
});

test('loads zone 6149048 when its own No Refresh setting is confirmed', () => {
  const result = run({ zones: ['6149048'], safeZones: ['6149048'] });
  const providers = result.inserted.filter(x => x.src === 'https://a.magsrv.com/ad-provider.js');
  assert.equal(providers.length, 1);
  assert.equal(providers[0].attributes['data-fc-exoclick-zones'], '6149048');
  assert.equal(result.slots[0].mount.children.length, 1);
  assert.equal(result.slots[0].mount.children[0].attributes['data-zoneid'], '6149048');
  assert.equal(result.slots[0].attrs['data-fc-exoclick-tcf-vendor'], '997');
  assert.equal(result.window.AdProvider.length, 1);
});

test('loads zone 6149068 when its own No Refresh setting is confirmed', () => {
  const result = run({ zones: ['6149068'], safeZones: ['6149068'] });
  const providers = result.inserted.filter(x => x.src === 'https://a.magsrv.com/ad-provider.js');
  assert.equal(providers.length, 1);
  assert.equal(providers[0].attributes['data-fc-exoclick-zones'], '6149068');
  assert.equal(result.slots[0].mount.children[0].attributes['data-zoneid'], '6149068');
});

test('serves multiple confirmed zones in one provider request and queue call', () => {
  const result = run({
    zones: ['6149048', '6149068'],
    safeZones: ['6149048', '6149068']
  });
  const providers = result.inserted.filter(x => x.src === 'https://a.magsrv.com/ad-provider.js');
  assert.equal(providers.length, 1);
  assert.equal(providers[0].attributes['data-fc-exoclick-zones'], '6149048,6149068');
  assert.deepEqual(result.slots.map(slot => slot.mount.children[0].attributes['data-zoneid']), ['6149048', '6149068']);
  assert.equal(result.window.AdProvider.length, 1);
});

test('does not request a zone whose own refresh setting remains unsafe', () => {
  const result = run({
    zones: ['6149048', '6149068'],
    safeZones: ['6149048']
  });
  assert.equal(result.inserted.filter(x => x.src === 'https://a.magsrv.com/ad-provider.js').length, 1);
  assert.equal(result.slots[0].mount.children.length, 1);
  assert.equal(result.slots[1].mount.children.length, 0);
});

test('waits for Funding Choices CMP readiness', () => {
  const result = run({
    zones: ['6149048'],
    safeZones: ['6149048'],
    cmpLoaded: false
  });
  assert.equal(result.inserted.length, 0);
  result.dispatchCmpReady();
  assert.equal(result.inserted.filter(x => x.src === 'https://a.magsrv.com/ad-provider.js').length, 1);
});

test('does not request ads before usable TCF data is ready', () => {
  const result = run({
    zones: ['6149048'],
    safeZones: ['6149048'],
    eventStatus: 'cmpuishown'
  });
  assert.equal(result.inserted.filter(x => x.src === 'https://a.magsrv.com/ad-provider.js').length, 0);
});

test('supports ExoClick Limited Ads when the user has not consented', () => {
  const result = run({
    zones: ['6149048'],
    safeZones: ['6149048'],
    consent: false
  });
  assert.equal(result.inserted.filter(x => x.src === 'https://a.magsrv.com/ad-provider.js').length, 1);
});

test('does not include Popunder or other ExoClick formats', () => {
  assert.doesNotMatch(source, /popunder|social.?bar|smart.?link|interstitial|redirect/i);
  assert.match(source, /data-zoneid/);
  assert.match(source, /a\.magsrv\.com\/ad-provider\.js/);
});
