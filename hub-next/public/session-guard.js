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

  // Small home button, top-left of every app page, back to the Emami Apps home screen.
  // Not inside frames (an app shown in another page, a SCORM player) - only on the page itself.
  function addHomeButton() {
    if (window.top !== window.self || document.getElementById('emami-home-btn')) return;
    var a = document.createElement('a');
    a.id = 'emami-home-btn';
    a.href = '/';
    a.title = 'Emami Apps home';
    a.setAttribute('aria-label', 'Back to Emami Apps home');
    a.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/></svg>';
    a.style.cssText = 'position:fixed;top:8px;left:8px;z-index:2147483000;width:30px;height:30px;border-radius:50%;' +
      'display:flex;align-items:center;justify-content:center;background:#fff;color:#4338CA;' +
      'border:1px solid rgba(67,56,202,0.25);box-shadow:0 2px 8px rgba(21,17,41,0.18);opacity:0.85;' +
      'transition:opacity .15s,transform .15s;text-decoration:none;box-sizing:border-box;padding:0;margin:0;';
    a.addEventListener('mouseenter', function () { a.style.opacity = '1'; a.style.transform = 'scale(1.08)'; });
    a.addEventListener('mouseleave', function () { a.style.opacity = '0.85'; a.style.transform = 'none'; });
    document.body.appendChild(a);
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
