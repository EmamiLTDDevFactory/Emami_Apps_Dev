// Emami Apps: recover from a script file that failed to load ("ChunkLoadError" -> "Application error").
// When one of the page's code files times out or fails (a stuck browser connection, or a deploy that
// replaced the files mid-visit) the page reloads itself instead of showing the error screen.
// At most twice in two minutes, so a file that really is missing cannot cause a reload loop.
(function () {
  var KEY = 'emami_apps_chunk_reloads';
  var WINDOW_MS = 2 * 60 * 1000, MAX_RELOADS = 2;

  function isChunkError(err, message) {
    var name = err && err.name ? String(err.name) : '';
    var text = String(message || (err && err.message) || '');
    return name === 'ChunkLoadError' || /Loading (CSS )?chunk [\w-]+ failed|Failed to load chunk/i.test(text);
  }

  function recover() {
    var now = Date.now(), list = [];
    try { list = JSON.parse(window.sessionStorage.getItem(KEY) || '[]'); } catch (e) { list = []; }
    if (!Array.isArray(list)) list = [];
    list = list.filter(function (t) { return typeof t === 'number' && now - t < WINDOW_MS; });
    if (list.length >= MAX_RELOADS) return;
    list.push(now);
    try { window.sessionStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { return; } // no storage: no loop guard, do not reload
    window.location.reload();
  }

  window.addEventListener('error', function (e) { if (isChunkError(e.error, e.message)) recover(); });
  window.addEventListener('unhandledrejection', function (e) { if (isChunkError(e.reason)) recover(); });
})();
