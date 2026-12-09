'use strict';
const { Client } = require('pg');
const { sharedPool } = require('../db/pool');

/*
   A small in-process cache for master data that is read on almost every request and changes rarely (settings; the
   desk / application catalogue keeps its own copy and subscribes here). 2026-12-09, see
   docs/v7/Samadhan-DB-Size-and-Performance-Plan.pdf (plan B1).

   Correct across backend copies: migration 7.20 puts a statement trigger on the cached tables that sends
   NOTIFY samadhan_cache '<table>'; one dedicated connection per copy LISTENs and drops that table's entries at once.
   Safety rules:
     - no listener connected (starting, lost, migration not applied) -> nothing is cached, every read goes to the DB;
     - every entry also expires after TTL_MS, as a last guard against a missed notification;
     - callers get a deep copy, so changing a returned object never changes the cache.
   No Redis or other service: zero extra running cost.
*/
const TTL_MS = 30_000;
const CHANNEL = 'samadhan_cache';
const store = new Map(); // `${table}|${key}` -> { at, value }
const subscribers = new Map(); // table -> Set(fn)
let listening = false;
let client = null;
let starting = null;
let retryAt = 0;

const copy = (v) => (v === null || typeof v !== 'object' ? v : structuredClone(v));

function dropTable(table) {
    for (const k of store.keys()) if (k.startsWith(`${table}|`)) store.delete(k);
    for (const fn of subscribers.get(table) ?? []) { try { fn(); } catch { /* a subscriber never breaks the others */ } }
}

function dropAll() {
    store.clear();
    for (const set of subscribers.values()) for (const fn of set) { try { fn(); } catch { /* ignore */ } }
}

async function start() {
    if (listening || starting || Date.now() < retryAt || process.env.SAMADHAN_CACHE === 'off') return;
    starting = (async () => {
        const c = new Client({ ...sharedPool.options, max: undefined, idleTimeoutMillis: undefined });
        try {
            await c.connect();
            // Only when the trigger exists (migration 7.20): otherwise changes would not be announced.
            const ok = (await c.query(`SELECT count(*)::int AS n FROM pg_trigger WHERE tgname = 'settings_cache_notify' AND NOT tgisinternal`)).rows[0].n > 0;
            if (!ok) { await c.end().catch(() => {}); retryAt = Date.now() + 60_000; return; }
            c.on('notification', (m) => { if (m.channel === CHANNEL) dropTable(String(m.payload)); });
            const lost = () => { if (client !== c) return; listening = false; client = null; dropAll(); retryAt = Date.now() + 5_000; c.end().catch(() => {}); };
            c.on('error', lost);
            c.on('end', lost);
            await c.query(`LISTEN ${CHANNEL}`);
            // The listener alone never keeps the process alive (scripts and tests end normally).
            c.connection?.stream?.unref?.();
            client = c;
            dropAll(); // anything changed while not listening
            listening = true;
        } catch (err) {
            retryAt = Date.now() + 30_000;
            await c.end().catch(() => {});
            if (process.env.NODE_ENV !== 'test') console.warn('[samadhan] cache listener not started:', err.message);
        }
    })().finally(() => { starting = null; });
}

/** Cached read: `load()` runs on a miss; nothing is cached while the change listener is not connected. */
async function cached(table, key, load) {
    if (!listening) { start(); return load(); }
    const k = `${table}|${key}`;
    const hit = store.get(k);
    if (hit && Date.now() - hit.at < TTL_MS) return copy(hit.value);
    const value = await load();
    if (listening) store.set(k, { at: Date.now(), value: copy(value) });
    return copy(value);
}

/** Run fn whenever `table` changes (any backend copy). */
function onChange(table, fn) {
    if (!subscribers.has(table)) subscribers.set(table, new Set());
    subscribers.get(table).add(fn);
}

/** Drop one table's entries now (this copy; other copies get the trigger's notification). */
const invalidate = (table) => dropTable(table);

async function stop() {
    const c = client;
    listening = false; client = null; dropAll();
    if (c) await c.end().catch(() => {});
}

const status = () => ({ listening, entries: store.size });

module.exports = { cached, invalidate, onChange, status, stop, TTL_MS };
