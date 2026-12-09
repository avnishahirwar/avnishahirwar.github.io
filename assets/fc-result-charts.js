/* Friendly Calculator – result charts (inline SVG, no external libraries).
   Draws a chart from the numbers currently in the calculator's inputs, using the
   same standard formulas the page documents. Updates live. */
(function () {
  'use strict';
  var slug = (location.pathname.match(/\/calculators\/([^\/]+)\.html/) || [])[1];
  if (!slug) return;
  var GOLD = '#b58b3d', NAVY = '#1d3350', GRID = '#e3e9ef', INK = '#44515e';
  function q(names) {
    for (var i = 0; i < names.length; i++) {
      var e = document.querySelector('#' + names[i] + ',[name="' + names[i] + '"]');
      if (e) return e;
    }
    return null;
  }
  function num(names) { var e = q(names); return e ? parseFloat(e.value) : NaN; }
  function money(x) {
    var a = Math.abs(x);
    if (a >= 1e7) return (x / 1e7).toFixed(2) + ' Cr';
    if (a >= 1e5) return (x / 1e5).toFixed(2) + ' L';
    return Math.round(x).toLocaleString('en-IN');
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var CFG = {
    'loan-emi-calculator': { kind: 'loan', p: ['principal', 'p'], r: ['rate'], years: ['years'], months: ['months'] },
    'home-loan-emi-calculator': { kind: 'loan', p: ['p', 'principal'], r: ['rate'], years: ['years'], months: ['months'] },
    'sip-calculator': { kind: 'sip' },
    'compound-interest-calculator': { kind: 'compound', p: ['principal'], r: ['rate'], years: ['years'], f: ['frequency'] },
    'fd-calculator': { kind: 'compound', p: ['principal'], r: ['rate'], years: ['years'], f: ['frequency'] }
  };
  var cfg = CFG[slug];
  if (!cfg) return;

  function series() {
    var out = null;
    if (cfg.kind === 'loan') {
      var P = num(cfg.p), R = num(cfg.r), n = num(cfg.months);
      if (!(n > 0)) n = num(cfg.years) * 12;
      if (!(P > 0) || !(R >= 0) || !(n > 0) || n > 1200) return null;
      var r = R / 1200, emi = r === 0 ? P / n : P * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1);
      var bal = P, paid = 0, pts = [{ x: 0, a: P, b: 0 }];
      for (var k = 1; k <= n; k++) {
        var i = bal * r; bal = bal - (emi - i); paid += i;
        if (k % 12 === 0 || k === n) pts.push({ x: k / 12, a: Math.max(bal, 0), b: paid });
      }
      out = { title: 'Loan balance and interest paid over time', xl: 'Years', la: 'Outstanding balance', lb: 'Total interest paid', pts: pts,
        donut: { a: P, b: emi * n - P, la: 'Principal', lb: 'Total interest' }, summary: 'Monthly EMI ' + money(emi) };
    } else if (cfg.kind === 'sip') {
      var m = num(['sipMonthly']), R2 = num(['sipRate']), Y = num(['sipYears']), t = q(['sipTiming']);
      if (!(m > 0) || !(R2 >= 0) || !(Y > 0) || Y > 60) return null;
      var rm = R2 / 1200, begin = t && /begin|start/i.test(t.value), pts2 = [{ x: 0, a: 0, b: 0 }];
      for (var y = 1; y <= Math.ceil(Y); y++) {
        var yy = Math.min(y, Y), nn = Math.round(yy * 12);
        var fv = rm === 0 ? m * nn : m * ((Math.pow(1 + rm, nn) - 1) / rm) * (begin ? 1 + rm : 1);
        pts2.push({ x: yy, a: m * nn, b: fv });
      }
      var last = pts2[pts2.length - 1];
      out = { title: 'SIP growth: money invested vs estimated value', xl: 'Years', la: 'Amount invested', lb: 'Estimated value', pts: pts2,
        donut: { a: last.a, b: Math.max(last.b - last.a, 0), la: 'Invested', lb: 'Estimated gain' }, summary: 'Illustrative only — returns are not guaranteed' };
    } else {
      var P3 = num(cfg.p), R3 = num(cfg.r), Y3 = num(cfg.years), f = num(cfg.f); if (!(f > 0)) f = 1;
      if (!(P3 > 0) || !(R3 >= 0) || !(Y3 > 0) || Y3 > 60) return null;
      var pts3 = [{ x: 0, a: P3, b: P3 }];
      for (var z = 1; z <= Math.ceil(Y3); z++) { var zz = Math.min(z, Y3); pts3.push({ x: zz, a: P3, b: P3 * Math.pow(1 + R3 / 100 / f, f * zz) }); }
      var l3 = pts3[pts3.length - 1];
      out = { title: 'Growth of your deposit over time', xl: 'Years', la: 'Principal', lb: 'Value with compounding', pts: pts3,
        donut: { a: P3, b: Math.max(l3.b - P3, 0), la: 'Principal', lb: 'Interest earned' }, summary: 'Maturity value ' + money(l3.b) };
    }
    return out;
  }

  function line(s) {
    var W = 640, H = 300, L = 62, Rr = 16, T = 18, B = 44, pw = W - L - Rr, ph = H - T - B;
    var xmax = s.pts[s.pts.length - 1].x || 1, ymax = 0;
    s.pts.forEach(function (p) { ymax = Math.max(ymax, p.a, p.b); });
    if (!(ymax > 0)) ymax = 1;
    var step = Math.pow(10, Math.floor(Math.log10(ymax))), nice = Math.ceil(ymax / step) * step;
    if (nice / step < 2) nice = ymax * 1.05;
    var X = function (x) { return L + (x / xmax) * pw; }, Y = function (y) { return T + ph - (y / nice) * ph; };
    var g = '';
    for (var i = 0; i <= 4; i++) {
      var yv = nice * i / 4, yy = Y(yv);
      g += '<line x1="' + L + '" x2="' + (W - Rr) + '" y1="' + yy + '" y2="' + yy + '" stroke="' + GRID + '"/><text x="' + (L - 8) + '" y="' + (yy + 4) + '" text-anchor="end" font-size="11" fill="' + INK + '">' + money(yv) + '</text>';
    }
    var ticks = Math.min(6, Math.ceil(xmax));
    for (var k = 0; k <= ticks; k++) { var xv = xmax * k / ticks; g += '<text x="' + X(xv) + '" y="' + (H - B + 18) + '" text-anchor="middle" font-size="11" fill="' + INK + '">' + (Math.round(xv * 10) / 10) + '</text>'; }
    g += '<text x="' + (L + pw / 2) + '" y="' + (H - 6) + '" text-anchor="middle" font-size="12" fill="' + INK + '">' + s.xl + '</text>';
    function path(key, col, dash) {
      return '<polyline fill="none" stroke="' + col + '" stroke-width="2.6" stroke-linejoin="round" ' + (dash ? 'stroke-dasharray="6 4" ' : '') + 'points="' + s.pts.map(function (p) { return X(p.x).toFixed(1) + ',' + Y(p[key]).toFixed(1); }).join(' ') + '"/>';
    }
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="' + esc(s.title) + '" style="max-width:640px;height:auto">' + g + path('a', NAVY, true) + path('b', GOLD, false) + '</svg>';
  }
  function donut(d) {
    var tot = d.a + d.b; if (!(tot > 0)) return '';
    var R = 52, C = 2 * Math.PI * R, fa = d.a / tot;
    return '<svg viewBox="0 0 140 140" width="150" height="150" role="img" aria-label="' + esc(d.la + ' ' + Math.round(fa * 100) + ' percent, ' + d.lb + ' ' + Math.round((1 - fa) * 100) + ' percent') + '">' +
      '<circle cx="70" cy="70" r="' + R + '" fill="none" stroke="' + GOLD + '" stroke-width="22"/>' +
      '<circle cx="70" cy="70" r="' + R + '" fill="none" stroke="' + NAVY + '" stroke-width="22" stroke-dasharray="' + (C * fa).toFixed(2) + ' ' + C.toFixed(2) + '" transform="rotate(-90 70 70)"/>' +
      '<text x="70" y="75" text-anchor="middle" font-size="15" font-weight="700" fill="' + NAVY + '">' + Math.round(fa * 100) + '%</text></svg>';
  }
  function legend(c, t) { return '<span style="display:inline-flex;align-items:center;gap:6px;margin-right:14px"><i style="width:14px;height:4px;background:' + c + ';display:inline-block;border-radius:2px"></i>' + esc(t) + '</span>'; }

  var box;
  function mount() {
    var anchor = document.getElementById('live-page-calculator') || (q(cfg.p || ['sipMonthly']) || {}).closest && q(cfg.p || ['sipMonthly']).closest('section');
    if (!anchor) return false;
    box = document.createElement('section');
    box.className = 'fc-visual-chart';
    box.setAttribute('aria-live', 'polite');
    box.style.cssText = 'margin:14px 0;padding:16px;border:1px solid #d9e2ea;border-radius:14px;background:#fff';
    anchor.parentNode.insertBefore(box, anchor.nextSibling);
    return true;
  }
  function render() {
    if (!box) return;
    var s = series();
    if (!s) { box.innerHTML = ''; box.style.display = 'none'; return; }
    box.style.display = '';
    var rows = s.pts.filter(function (_, i, a) { return i === a.length - 1 || i % Math.ceil(a.length / 8) === 0; }).map(function (p) { return '<tr><td>' + (Math.round(p.x * 10) / 10) + '</td><td>' + money(p.a) + '</td><td>' + money(p.b) + '</td></tr>'; }).join('');
    box.innerHTML = '<h2 style="font-size:1.15rem;margin:0 0 8px">' + esc(s.title) + '</h2>' +
      '<div style="display:flex;flex-wrap:wrap;gap:18px;align-items:center">' + line(s) + '<div style="text-align:center">' + donut(s.donut) + '<div style="font-size:.82rem;margin-top:6px">' + legend(NAVY, s.donut.la + ' ' + money(s.donut.a)) + '<br>' + legend(GOLD, s.donut.lb + ' ' + money(s.donut.b)) + '</div></div></div>' +
      '<p style="margin:8px 0 4px;font-size:.88rem">' + legend(NAVY, s.la) + legend(GOLD, s.lb) + '</p>' +
      '<p style="margin:4px 0;font-size:.85rem;color:#44515e">' + esc(s.summary) + '. Chart drawn from the current input values with the standard formula shown on this page; amounts in the display currency of the inputs.</p>' +
      '<details><summary>View chart data as a table</summary><table style="border-collapse:collapse;margin-top:6px"><thead><tr><th style="text-align:left;padding:4px 10px">' + esc(s.xl) + '</th><th style="text-align:left;padding:4px 10px">' + esc(s.la) + '</th><th style="text-align:left;padding:4px 10px">' + esc(s.lb) + '</th></tr></thead><tbody>' + rows + '</tbody></table></details>';
  }
  var timer;
  function later() { clearTimeout(timer); timer = setTimeout(render, 120); }
  function start() {
    if (!mount()) return;
    render();
    document.addEventListener('input', later, true);
    document.addEventListener('change', later, true);
    document.addEventListener('click', function (e) { if (e.target && e.target.closest && e.target.closest('button')) later(); }, true);
    setTimeout(render, 700);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(start, 250); });
  else setTimeout(start, 250);
})();
