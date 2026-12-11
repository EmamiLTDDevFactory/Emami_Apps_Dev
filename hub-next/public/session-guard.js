/*
 * Emami Apps session guard. build-embedded-apps.js adds this script to every embedded app page, so an
 * app that is already open signs the person out - the same way the hub does - when their Emami Apps
 * session ends:
 *   - the hub session token has expired (its own `exp`, 12h),
 *   - the session was cleared elsewhere (signed out in another tab, or the hub's own auto-logout),
 *   - the person has been idle longer than the hub's idle limit (the hub writes it to
 *     emami_apps_idle_limit_ms; 12h when absent).
 * It also records activity in emami_apps_last_activity_at, so time spent inside an app counts as active
 * for the hub's idle clock, and adds a small home button (top-left) back to the Emami Apps home screen.
 * Pages opened without a hub session (an app with its own login) are left alone.
 */
(function () {
  'use strict';
  var TOKEN = 'emami_apps_session_token';
  var EMAIL = 'emami_apps_user_email';
  var ACTIVITY = 'emami_apps_last_activity_at';
  var IDLE_LIMIT = 'emami_apps_idle_limit_ms';
  var CLEAR = ['emami_apps_is_logged_in', EMAIL, TOKEN, 'emami_apps_login_method', ACTIVITY];
  var DEFAULT_IDLE_MS = 12 * 60 * 60 * 1000;
  var CHECK_MS = 15 * 1000;
  var WRITE_THROTTLE_MS = 60 * 1000;

  function read(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function write(k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* blocked or full */ } }

  var startToken = read(TOKEN);
  if (!startToken) return;
  var startEmail = read(EMAIL);
  var ended = false;

  function expired(token) {
    try {
      var part = token.split('.')[1] || '';
      var json = atob(part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '='));
      var exp = JSON.parse(json).exp;
      return typeof exp === 'number' && Date.now() >= exp * 1000;
    } catch (e) { return false; }
  }

  function idleLimit() {
    var n = Number(read(IDLE_LIMIT));
    return n > 0 ? n : DEFAULT_IDLE_MS;
  }

  function end() {
    if (ended) return;
    ended = true;
    try { CLEAR.forEach(function (k) { window.localStorage.removeItem(k); }); } catch (e) { /* ignore */ }
    window.location.replace('/');
  }

  function check() {
    if (ended) return;
    var token = read(TOKEN);
    if (!token) return end();
    var email = read(EMAIL);
    if (startEmail && email && email !== startEmail) return end();
    if (expired(token)) return end();
    var last = Number(read(ACTIVITY));
    if (last > 0 && Date.now() - last > idleLimit()) return end();
  }

  var lastWrite = 0;
  function activity() {
    var now = Date.now();
    if (ended || now - lastWrite < WRITE_THROTTLE_MS) return;
    lastWrite = now;
    if (read(TOKEN)) write(ACTIVITY, String(now));
  }

  // Home button back to the Emami Apps home screen: a slim tab on the page's left edge.
  // It never sits on top of the app's own controls: before settling it looks at what is under it,
  // and if that is a button, link, field, text or icon (an app's own Back button, its title) it moves down
  // the left edge to the first clear spot. It re-checks when the window resizes or the page changes.
  // Not inside frames (an app shown in another page, a SCORM player) - only on the page itself.
  var HOME_W = 24, HOME_H = 32;
  var CLICKABLE = 'a,button,input,select,textarea,label,summary,[role="button"],[role="link"],[role="tab"],[role="menuitem"],[onclick]';
  var homeBtn = null, placeTimer = 0;

  // Text, icons and pictures count as taken too (an app's title must not be covered), not only controls.
  var MEDIA = { IMG: 1, SVG: 1, CANVAS: 1, VIDEO: 1, PICTURE: 1, IFRAME: 1 };
  function hasContentAt(el, x, y) {
    if (MEDIA[el.tagName.toUpperCase()] || (el.closest && el.closest('svg'))) return true;
    var range = document.createRange();
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType !== 3 || !/\S/.test(n.nodeValue)) continue;
      range.selectNodeContents(n);
      var rects = range.getClientRects();
      for (var r = 0; r < rects.length; r++) {
        var b = rects[r];
        if (x >= b.left - 2 && x <= b.right + 2 && y >= b.top - 2 && y <= b.bottom + 2) return true;
      }
    }
    return false;
  }

  function spotIsClear(top) {
    var xs = [1, HOME_W / 2, HOME_W + 4];
    var ys = [top + 1, top + HOME_H / 2, top + HOME_H - 1];
    for (var i = 0; i < xs.length; i++) {
      for (var j = 0; j < ys.length; j++) {
        var stack = document.elementsFromPoint(xs[i], ys[j]);
        for (var k = 0; k < stack.length; k++) {
          var el = stack[k];
          if (el === homeBtn || homeBtn.contains(el)) continue;
          if (el.closest && el.closest(CLICKABLE)) return false;
          if (hasContentAt(el, xs[i], ys[j])) return false;
          break; // only the topmost app element matters
        }
      }
    }
    return true;
  }

  function placeHome() {
    if (!homeBtn || !document.elementsFromPoint) return;
    var h = window.innerHeight, best = null;
    for (var top = 8; top + HOME_H < h - 8; top += 12) {
      if (spotIsClear(top)) { best = top; break; }
    }
    if (best === null) best = Math.max(8, Math.round(h / 2 - HOME_H / 2));
    homeBtn.style.top = best + 'px';
  }

  function schedulePlace() {
    window.clearTimeout(placeTimer);
    placeTimer = window.setTimeout(placeHome, 250);
  }

  function addHomeButton() {
    if (window.top !== window.self || document.getElementById('emami-home-btn')) return;
    var a = document.createElement('a');
    a.id = 'emami-home-btn';
    a.href = '/';
    a.title = 'Emami Apps home';
    a.setAttribute('aria-label', 'Back to Emami Apps home');
    a.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/></svg>';
    a.style.cssText = 'position:fixed;top:8px;left:0;z-index:2147483000;width:' + HOME_W + 'px;height:' + HOME_H + 'px;' +
      'border-radius:0 16px 16px 0;display:flex;align-items:center;justify-content:center;padding:0 2px 0 0;margin:0;' +
      'background:#4338CA;color:#fff;box-shadow:0 2px 8px rgba(21,17,41,0.25);opacity:0.8;box-sizing:border-box;' +
      'transition:opacity .15s,width .15s,top .2s;text-decoration:none;';
    a.addEventListener('mouseenter', function () { a.style.opacity = '1'; a.style.width = (HOME_W + 6) + 'px'; });
    a.addEventListener('mouseleave', function () { a.style.opacity = '0.8'; a.style.width = HOME_W + 'px'; });
    // Retry a stalled trip home, like pressing Enter in the address bar (see hub-next/src/lib/openUrl.ts).
    a.addEventListener('click', function (e) {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      var go = function () { window.location.assign('/'); };
      go();
      var timers = [window.setTimeout(go, 5000), window.setTimeout(go, 12000)];
      window.addEventListener('pagehide', function () { timers.forEach(window.clearTimeout); }, { once: true });
    });
    document.body.appendChild(a);
    homeBtn = a;

    placeHome();
    [300, 1000, 2500].forEach(function (ms) { window.setTimeout(placeHome, ms); });
    window.addEventListener('resize', schedulePlace);
    window.addEventListener('popstate', schedulePlace);
    // Single-page apps change screens without a page load: re-check when the page's content changes.
    if (window.MutationObserver) {
      new MutationObserver(function (list) {
        for (var i = 0; i < list.length; i++) { if (!homeBtn.contains(list[i].target)) { schedulePlace(); return; } }
      }).observe(document.body, { childList: true, subtree: true });
    }
  }

  check();
  if (ended) return;
  if (document.body) addHomeButton();
  else document.addEventListener('DOMContentLoaded', addHomeButton);
  ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll', 'wheel'].forEach(function (e) {
    window.addEventListener(e, activity, { passive: true });
  });
  window.setInterval(check, CHECK_MS);
  window.addEventListener('focus', check);
  window.addEventListener('pageshow', check);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
  // Another tab (or the hub) signed out or switched user.
  window.addEventListener('storage', function (e) { if (!e.key || e.key === TOKEN || e.key === EMAIL) check(); });
})();
