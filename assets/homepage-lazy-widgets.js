/* Load below-the-fold homepage calculator widgets and their styles only as visitors approach them. */
(function (root) {
  'use strict';
  var doc = root.document;
  if (!doc || !doc.head) return;

  var widgets = [
    { selector: '[data-top20]', src: '/assets/home-top20.js?v=20261206-keyboard-v1' },
    { selector: '[data-world20]', src: '/assets/world-top20.js?v=20261206-keyboard-v1' }
  ];
  var loaded = Object.create(null);
  var attempts = Object.create(null);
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
    link.href = '/assets/home-top20.css?v=20261206-options-v4';
    function finishStyles() {
      if (stylesReady) return;
      stylesReady = true;
      var callbacks = styleCallbacks.slice();
      styleCallbacks.length = 0;
      callbacks.forEach(function (run) { run(); });
    }
    link.onload = link.onerror = finishStyles;
    doc.head.appendChild(link);
    // Some embedded browsers fail to dispatch stylesheet load/error events.
    // Do not let a missing event keep both widget scripts queued forever.
    if (typeof root.setTimeout === 'function') root.setTimeout(finishStyles, 3000);
  }

  function load(widget) {
    if (!widget || loaded[widget.src]) return;
    loaded[widget.src] = true;
    var attempt = (attempts[widget.src] || 0) + 1;
    attempts[widget.src] = attempt;
    withStyles(function () {
      var script = doc.createElement('script');
      script.src = widget.src;
      script.async = true;
      script.onerror = function () {
        loaded[widget.src] = false;
        // Retry one transient script failure; stop after the second attempt.
        if (attempt < 2 && typeof root.setTimeout === 'function') {
          root.setTimeout(function () { load(widget); }, 1000);
        }
      };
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
