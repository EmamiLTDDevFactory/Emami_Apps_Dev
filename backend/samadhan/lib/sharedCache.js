'use strict';
const { pool } = require('../db/pool');

/*
   Shared read cache for the heavy, read-only summaries (dashboard, overview, breakdown, view counts).

   With 1000+ people signed in, most of them see the same numbers: the same SQL (their data scope is part of the SQL
   text) over the same tickets. Each result is kept in memory under its SQL key and the ticket "generation": a
   sequence that a statement trigger (migration 7.14-perf) advances on every change to tickets, statuses, activities
   and CSAT answers. So:
     - a normal load (opening the dashboard, after an action) is always exact: any change since the result was made
       gives a new generation and the result is made again;
     - a background poll (the dashboard's 1-minute refresh, query ?poll=1) may take a result up to
       POLL_STALE_MS old even if tickets changed - this is what keeps 1000 polling screens from re-reading the table
       1000 times a minute;
     - nothing is ever older than MAX_AGE_MS (time-based numbers such as "overdue" move without any write).
   Identical requests that arrive together share one database run (single flight). Every copy of the backend keeps its
   own cache; the generation lives in the database, so all copies agree on what is current.
   Without the sequence (7.14-perf rolled back) nothing is cached and every request reads the database as before.
*/

const MAX_AGE_MS = 60_000;
const POLL_STALE_MS = Number(process.env.SAMADHAN_POLL_STALE_MS ?? 20_000);
const MAX_ENTRIES = 1000;

const store = new Map(); // key -> { gen, at, value }
const flying = new Map(); // key|gen -> Promise

let genFlight = null;
/**
 * Current generations (one tiny read; requests arriving together share it): { all, hist }. `all` moves on any change
 * the summaries read; `hist` (7.15-open-set) only when whole-history counts or data scopes can change - new / deleted
 * tickets, status, spam, trash, assignment, desk, app, confidentiality, watchers, group members. Without 7.15 `hist`
 * follows `all`. null = no counter at all (7.14 rolled back): do not cache.
 */
async function generations() {
    if (!genFlight) {
        const seq = (name) => `(SELECT last_value::text || CASE WHEN is_called THEN 'c' ELSE '' END FROM samadhan.${name})`;
        const sql = require('./openSet').enabled() ? `SELECT ${seq('tickets_gen')} AS a, ${seq('tickets_hist_gen')} AS h` : `SELECT ${seq('tickets_gen')} AS a`;
        genFlight = pool.query(sql)
            .then((r) => (r.rows[0]?.a ? { all: r.rows[0].a, hist: r.rows[0].h ?? r.rows[0].a } : null))
            .catch((err) => { if (err.code !== '42P01') console.error('[samadhan] cache generation:', err.message); return null; })
            .finally(() => { genFlight = null; });
    }
    return genFlight;
}
const ticketsGen = async () => (await generations())?.all ?? null;

// A query parameter, not a header: a new header would need the shared hub server's CORS allow-list changed.
const isPoll = (req) => req?.query?.poll === '1';

/**
 * The cached value for `key`, or fn() (made once even if many ask at the same moment). `req` decides whether a
 * slightly older result is fine (background poll) or the result must match the current generation.
 */
async function cached(key, req, fn, { history = false } = {}) {
    const g = await generations();
    if (g === null) return fn();
    const gen = history ? g.hist : g.all;
    const now = Date.now();
    const hit = store.get(key);
    if (hit && now - hit.at < MAX_AGE_MS && (hit.gen === gen || (isPoll(req) && now - hit.at < POLL_STALE_MS))) return hit.value;
    const fk = `${key}|${gen}`;
    if (flying.has(fk)) return flying.get(fk);
    const p = (async () => {
        const value = await fn();
        store.delete(key);
        store.set(key, { gen, at: Date.now(), value });
        if (store.size > MAX_ENTRIES) store.delete(store.keys().next().value);
        return value;
    })().finally(() => flying.delete(fk));
    flying.set(fk, p);
    return p;
}

const clearCache = () => { store.clear(); };

module.exports = { cached, clearCache, isPoll, ticketsGen };
