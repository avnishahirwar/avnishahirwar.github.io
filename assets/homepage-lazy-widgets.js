/* Load below-the-fold homepage calculator widgets and their styles only as visitors approach them. */
(function (root) {
  'use strict';
  var doc = root.document;
  if (!doc || !doc.head) return;

  var widgets = [
    { selector: '[data-top20]', src: '/assets/home-top20.js?v=20261125' },
    { selector: '[data-world20]', src: '/assets/world-top20.js?v=20261127' }
  ];
  var loaded = Object.create(null);
  var hosts = [];
  var stylesReady = false;
  var stylesLoading = false;
  var styleCallbacks = [];

  function withStyles(callback) {
    if (stylesReady) {
      callback();
      return;
    }
    styleCallbacks.push(callback);
    if (stylesLoading) return;
    stylesLoading = true;
    var link = doc.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/assets/home-top20.css?v=20261130-lazy';
    link.onload = link.onerror = function () {
      stylesReady = true;
      var callbacks = styleCallbacks.slice();
      styleCallbacks.length = 0;
      callbacks.forEach(function (run) { run(); });
    };
    doc.head.appendChild(link);
  }

  function load(widget) {
    if (!widget || loaded[widget.src]) return;
    loaded[widget.src] = true;
    withStyles(function () {
      var script = doc.createElement('script');
      script.src = widget.src;
      script.async = true;
      script.onerror = function () { loaded[widget.src] = false; };
      doc.head.appendChild(script);
    });
  }

  widgets.forEach(function (widget) {
    var host = doc.querySelector(widget.selector);
    if (host) hosts.push({ host: host, widget: widget });
  });
  if (!hosts.length) return;

  if (typeof root.IntersectionObserver === 'function') {
    var connection = root.navigator && root.navigator.connection;
    var margin = connection && connection.saveData ? '0px' : '600px 0px';
    var pending = new Map();
    var observer = new root.IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var widget = pending.get(entry.target);
        pending.delete(entry.target);
        observer.unobserve(entry.target);
        load(widget);
      });
    }, { rootMargin: margin });
    hosts.forEach(function (entry) {
      pending.set(entry.host, entry.widget);
      observer.observe(entry.host);
    });
    return;
  }

  var loadAll = function () { hosts.forEach(function (entry) { load(entry.widget); }); };
  if (typeof root.requestIdleCallback === 'function') {
    root.requestIdleCallback(loadAll, { timeout: 2500 });
  } else {
    root.setTimeout(loadAll, 1200);
  }
})(typeof window !== 'undefined' ? window : globalThis);
