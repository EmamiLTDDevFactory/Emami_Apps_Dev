/**
 * Full-page navigation (opening an app) that retries when it stalls.
 *
 * Some networks silently drop an idle browser connection; the browser then sends the next request
 * down the dead connection and waits a long time. Pressing Enter in the address bar fixes it at once
 * (the browser drops that connection and opens a fresh one). This does the same automatically: if the
 * page is still here after a few seconds, the navigation is started again. Once the new page starts
 * loading this page is gone, and so are the timers.
 */
const RETRY_AFTER_MS = [5000, 12000];

export function openUrl(url: string, options: { replace?: boolean } = {}): void {
  const go = () => (options.replace ? window.location.replace(url) : window.location.assign(url));
  go();
  const timers = RETRY_AFTER_MS.map((ms) => window.setTimeout(go, ms));
  // Page left (or put in the back/forward cache): never re-fire these later.
  window.addEventListener('pagehide', () => timers.forEach((t) => window.clearTimeout(t)), { once: true });
}
