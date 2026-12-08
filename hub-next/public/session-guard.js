/*
 * Emami Apps session guard. build-embedded-apps.js adds this script to every embedded app page, so an
 * app that is already open signs the person out - the same way the hub does - when their Emami Apps
 * session ends:
 *   - the hub session token has expired (its own `exp`, 12h),
 *   - the session was cleared elsewhere (signed out in another tab, or the hub's own auto-logout),
 *   - the person has been idle longer than the hub's idle limit (the hub writes it to
 *     emami_apps_idle_limit_ms; 12h when absent).
 * It also records activity in emami_apps_last_activity_at, so time spent inside an app counts as active
 * for the hub's idle clock. Pages opened without a hub session (an app with its own login) are left alone.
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

  check();
  if (ended) return;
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
