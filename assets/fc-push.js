/* Opt-in web push (OneSignal). Never prompts automatically: a small banner appears after
   the visitor has shown interest (2nd page view or 25s on page) and the browser permission
   dialog opens only when the visitor clicks "Notify me". Dismissal is remembered for 30 days. */
(function () {
  'use strict';
  var APP_ID = '474af141-a477-431b-83f3-e98a18d8dc53';
  if (!/(^|\.)friendlycalculator\.in$/.test(location.hostname)) return;
  if (!('Notification' in window) || !('serviceWorker' in navigator)) return;
  if (Notification.permission !== 'default') return;
  var KEY = 'fc_push_state', now = Date.now(), st = {};
  try { st = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) {}
  if (st.until && st.until > now) return;
  try { st.views = (st.views || 0) + 1; localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {}
  var shown = false;
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(Object.assign(st, o))); } catch (e) {} }
  function show() {
    if (shown || document.getElementById('fc-push-bar')) return; shown = true;
    var hi = /^\/hi\//.test(location.pathname);
    var bar = document.createElement('div'); bar.id = 'fc-push-bar'; bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', hi ? 'सूचनाएँ' : 'Notifications');
    bar.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;max-width:440px;margin:0 auto;z-index:2147483000;background:#fff;color:#10243a;border:1px solid #d9e0e6;border-radius:14px;box-shadow:0 8px 28px rgba(16,36,58,.18);padding:14px 16px;font:14px/1.45 system-ui,sans-serif';
    bar.innerHTML = '<strong>' + (hi ? 'नए कैलकुलेटर और टैक्स अपडेट' : 'New calculators & tax updates') + '</strong><div style="margin:4px 0 10px;color:#596b7c">' + (hi ? 'कभी-कभार काम की सूचना पाएँ। जब चाहें बंद करें।' : 'Get an occasional heads-up. Turn off any time.') + '</div><button type="button" id="fc-push-yes" style="background:#174d72;color:#fff;border:0;border-radius:9px;padding:8px 14px;font-weight:600;cursor:pointer">' + (hi ? 'सूचित करें' : 'Notify me') + '</button> <button type="button" id="fc-push-no" style="background:none;border:0;color:#596b7c;padding:8px 10px;cursor:pointer">' + (hi ? 'अभी नहीं' : 'Not now') + '</button>';
    document.body.appendChild(bar);
    document.getElementById('fc-push-no').onclick = function () { save({ until: Date.now() + 30 * 864e5 }); bar.remove(); };
    document.getElementById('fc-push-yes').onclick = function () {
      bar.remove(); save({ until: Date.now() + 90 * 864e5 });
      var s = document.createElement('script'); s.src = 'https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js'; s.defer = true;
      document.head.appendChild(s);
      window.OneSignalDeferred = window.OneSignalDeferred || [];
      window.OneSignalDeferred.push(function (OneSignal) {
        OneSignal.init({ appId: APP_ID, serviceWorkerPath: '/OneSignalSDKWorker.js', notifyButton: { enable: false } })
          .then(function () { return OneSignal.Notifications.requestPermission(); });
      });
    };
  }
  if ((st.views || 0) >= 2) setTimeout(show, 3000); else setTimeout(show, 25000);
})();
