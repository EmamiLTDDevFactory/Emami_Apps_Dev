import { useEffect } from 'react';
import { router, useGlobalSearchParams, usePathname } from 'expo-router';

// In-app screen history for the layout's "Back" control. The side pane switches sections with
// router.replace (no window.history entries), so window.history.back() alone would skip those
// switches — this keeps its own list of visited in-app locations (pathname + search, as Expo
// Router's hooks return them) in sessionStorage. It never touches window.history itself, so the
// browser's own back button behaves exactly as before.
const STORAGE_KEY = 'emami_back_stack_market-rate';
const MAX_ENTRIES = 50;

// The app's home screen, as usePathname() reports it.
const HOME_LOCATION = '/apps/market-rate';

let skipLocation: string | null = null;
let entryChecked = false;
let homeRecordedThisLoad = false;
// Where Home sends Admins (see recordLocation).
const ADMIN_HOME_REDIRECT = '/apps/market-rate/submission-history';
let homeBounceArmed = false;
// The screen the last in-app Back left from (set by goScreenBack, used once by recordLocation).
let backFrom: string | null = null;
let browserNavigated = false;
let popListening = false;
function listenForBrowserNavigation() {
  if (popListening || typeof window === 'undefined') return;
  popListening = true;
  window.addEventListener('popstate', () => {
    browserNavigated = true;
  });
}

function storage(): Storage | null {
  try {
    return typeof window !== 'undefined' && window.sessionStorage ? window.sessionStorage : null;
  } catch {
    return null;
  }
}

function readStack(): string[] {
  try {
    const parsed = JSON.parse(storage()?.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.filter((s): s is string => typeof s === 'string') : [];
  } catch {
    return [];
  }
}

function writeStack(stack: string[]) {
  try {
    storage()?.setItem(STORAGE_KEY, JSON.stringify(stack.slice(-MAX_ENTRIES)));
  } catch {
    /* storage unavailable — Back just falls back to window.history */
  }
}

/** A fresh entry into the app (typed URL / link from the hub, not a reload or browser back/forward)
 * starts a new list, so Back never jumps to a screen from an earlier visit in the same tab. */
function resetOnFreshEntry() {
  if (entryChecked) return;
  entryChecked = true;
  try {
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    if (nav && nav.type === 'navigate') writeStack([]);
  } catch {
    /* ignore */
  }
}

function toSearch(params: Record<string, string | string[] | undefined>): string {
  const qs = new URLSearchParams();
  Object.keys(params)
    .filter((k) => !k.startsWith('__EXPO_ROUTER'))
    .sort()
    .forEach((k) => {
      const v = params[k];
      (Array.isArray(v) ? v : v === undefined ? [] : [v]).forEach((x) => qs.append(k, x));
    });
  return qs.toString();
}

/** Call once from the app's _layout (present on every screen). */
export function useScreenHistoryTracker() {
  const pathname = usePathname();
  const search = toSearch(useGlobalSearchParams() as Record<string, string | string[] | undefined>);

  useEffect(() => {
    if (!pathname || !storage()) return;
    resetOnFreshEntry();
    listenForBrowserNavigation();
    // Expo SDK 52's router reported the Home path for a moment on every full page load (fresh
    // entry, reload, or a browser back/forward that reloads) before the real screen, so this
    // tracker always recorded Home first. Expo SDK 57 no longer does, so the first run in each page
    // load records Home the same way — Back keeps behaving exactly as it did before the upgrade.
    // (Loading Home itself is unaffected: a duplicate of the top entry is skipped.)
    if (!homeRecordedThisLoad) {
      homeRecordedThisLoad = true;
      recordLocation(HOME_LOCATION);
    }
    recordLocation(search ? `${pathname}?${search}` : pathname);
  }, [pathname, search]);
}

function recordLocation(loc: string) {
  // Home's Admin redirect (index.tsx: Admins are sent straight on to Submission History). On Expo
  // SDK 52 a Back to Home that bounced there never showed up as a path change at all, so nothing was
  // recorded and the pending skip stayed armed — the next Back went further back. Expo SDK 57 reports
  // the bounce (Submission History -> Home -> Submission History), which re-recorded Submission History
  // and left Admins unable to Back out of the app. Ignoring exactly that bounce restores the old
  // sequence. Only a Back that STARTED on Submission History is a no-op bounce (Expo 52's path never
  // changed); from any other screen the path did change and Submission History was recorded as
  // usual. Users never reach Submission History, so they are unaffected.
  if (homeBounceArmed) {
    homeBounceArmed = false;
    if (loc === ADMIN_HOME_REDIRECT) {
      skipLocation = HOME_LOCATION;
      return;
    }
  }
  if (skipLocation !== null) {
    const skip = skipLocation;
    skipLocation = null;
    if (skip === loc) {
      if (loc === HOME_LOCATION && backFrom === ADMIN_HOME_REDIRECT) homeBounceArmed = true;
      backFrom = null;
      return;
    }
  }
  const stack = readStack();
  if (stack[stack.length - 1] === loc) return;
  // The browser's own back button landing on the screen just before the current one is a step
  // back, not a new visit (a deliberate A -> B -> A click is still recorded as a visit).
  const fromBrowser = browserNavigated;
  browserNavigated = false;
  if (fromBrowser && stack[stack.length - 2] === loc) {
    stack.pop();
    writeStack(stack);
    return;
  }
  stack.push(loc);
  writeStack(stack);
}

/** Back: previous in-app screen, else browser back, else the hub. */
export function goScreenBack() {
  const stack = readStack();
  backFrom = stack.pop() ?? null; // the current screen
  writeStack(stack);
  const prev = stack[stack.length - 1];
  if (prev) {
    skipLocation = prev;
    router.replace(prev as any);
    return;
  }
  if (typeof window === 'undefined') return;
  if (window.history.length > 1) window.history.back();
  else window.location.href = '/';
}
