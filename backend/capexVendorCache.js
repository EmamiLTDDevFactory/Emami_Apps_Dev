/*
   Server-side cache for CAPEX Portal's vendor master (ZCAPEX_PORTAL_SRV's VendSet).

   SAP's own gateway ignores $filter/$top on this entity set (confirmed live: always returns every
   vendor - tens of thousands of rows, ~15MB as JSON - regardless of what query options are sent).
   Previously the BROWSER fetched and cached that whole list once per page view, then searched it
   client-side; a ~15MB download is large enough to occasionally get interrupted mid-transfer on a
   real network, and if that happened the (then-empty) result could get stuck cached for the rest
   of that page's life (fixed client-side separately). Caching it here instead means the full fetch
   from SAP only ever happens once per refresh interval, server-side, for every user combined - every
   browser's own request becomes a small, fast, server-side-filtered search instead.

   Same defensive rule as the client-side fix: a refresh that comes back empty, or fails outright,
   never overwrites an existing good cache - it just keeps serving the last known-good list until a
   later refresh actually succeeds.
*/
const sap = require('./capexSap');

const REFRESH_MS = 6 * 60 * 60 * 1000; // 6 hours - vendor master data changes rarely
let cache = { rows: [], fetchedAt: 0 };

/** Fetches a fresh vendor list from SAP if the cache is missing or stale enough to need one -
 * never on every call, and never destructively on a bad/empty result. Throws only on a genuinely
 * cold start (no cache at all yet) whose own refresh attempt also failed. */
async function ensureFresh(email) {
  const stale = Date.now() - cache.fetchedAt > REFRESH_MS;
  if (cache.rows.length && !stale) return;
  try {
    const { rows } = await sap.read('VendSet', { $format: 'json' }, email);
    if (rows && rows.length) {
      cache = { rows, fetchedAt: Date.now() };
    } else if (!cache.rows.length) {
      throw new Error('Vendor list came back empty.');
    }
    // else: refresh returned empty but a good cache already exists - keep serving it, try again next time.
  } catch (e) {
    if (!cache.rows.length) throw e; // true cold start failure - nothing to fall back to
    // else: this refresh failed but a (possibly stale) good cache exists - keep serving it.
  }
}

/** Matches VendorTable.tsx's old client-side logic exactly (name or vendor code, substring,
 * case-insensitive), so search results are identical to before - just computed here instead. */
function search(term) {
  const low = String(term || '').trim().toLowerCase();
  if (!low) return [];
  return cache.rows
    .filter((v) => (v.Name1 || '').toLowerCase().includes(low) || (v.Lifnr || '').includes(low))
    .slice(0, 50)
    .map((v) => ({ lifnr: v.Lifnr || '', name: v.Name1 || '' }));
}

module.exports = { ensureFresh, search };
