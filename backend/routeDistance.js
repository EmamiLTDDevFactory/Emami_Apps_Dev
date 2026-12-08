/*
   ROAD DISTANCE between two Indian places (Costing Cockpit > Freight analysis > PO view: MIGO From -> To) - server side.

   The MIGO "From" / "To" (MIGO_BADI_EXAMP2-ZZDESTI_FROM / ZZDESTI_TO) are typed place names (BHIWANDI, GUWAHATI ...). SAP keeps no
   distance for them, so: each place is located once with OpenStreetMap Nominatim (India only), each pair is routed once with the OSRM
   road router, and both answers are kept in Postgres (schema route_km) and reused. Only place names leave the network. The km is the
   road distance between the place centres: indicative, not the LR / e-way bill distance.

   Nominatim's usage policy allows one request a second with an identifying User-Agent; this module keeps to it (one queue) and asks
   each new place only once. A call resolves what it can within ~20 s and reports the rest as pending: the browser asks again.

   Mounted at /api/me/route-distance (rides the existing nginx /api/me rule):
     POST /   { pairs: [{ from, to }] } (max 200)  ->  { results: [{ from, to, km, status: 'ok' | 'same' | 'unknown' | 'pending' }] }
   Costing Cockpit grant with the Freight analysis screen or the Budget > Lane wise shipments screen (plant city to plant city).
*/
const express = require('express');
const jwt = require('jsonwebtoken');
const { pool } = require('./db');
const { JWT_SECRET } = require('./sessionAuth');
const { tileAllowed } = require('./appTiles');

const APP_ID = 'bom-cost-explorer';
const SCREEN = 'freight-analysis';
const UA = 'EmamiApps-CostingCockpit/1.0 (freight analysis; contact: IT, Emami Ltd)';
const NOMINATIM = 'https://nominatim.openstreetmap.org/search';
const OSRM = 'https://router.project-osrm.org/route/v1/driving';
const BUDGET_MS = 20_000;
const RETRY_UNKNOWN_DAYS = 30;
const router = express.Router();

async function initSchema() {
    await pool.query('CREATE SCHEMA IF NOT EXISTS route_km');
    await pool.query(`CREATE TABLE IF NOT EXISTS route_km.place (name text PRIMARY KEY, lat double precision, lon double precision, label text, found boolean NOT NULL, at timestamptz NOT NULL DEFAULT now())`);
    await pool.query(`CREATE TABLE IF NOT EXISTS route_km.pair (a text NOT NULL, b text NOT NULL, km numeric(9,1), found boolean NOT NULL, at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (a, b))`);
}
const ready = initSchema();
ready.catch((e) => console.error('[route-distance] schema init failed:', e.message));

function verifiedEmail(req) {
    const m = /^Bearer\s+(.+)$/i.exec(req.get('authorization') || '');
    if (!m || !JWT_SECRET) return '';
    try {
        const p = jwt.verify(m[1].trim(), JWT_SECRET, { algorithms: ['HS256'] });
        return p && !p.purpose ? String(p.email || '').trim().toLowerCase() : '';
    } catch { return ''; }
}
async function requireUser(req, res, next) {
    const email = verifiedEmail(req);
    if (!email) return res.status(401).json({ success: false, error: 'Your Emami Apps session has expired or is missing. Please sign in again.' });
    try {
        await ready;
        const [grant, user] = await Promise.all([
            pool.query('SELECT role, tiles FROM emami_apps.authorized_user_apps WHERE email = $1 AND app_id = $2', [email, APP_ID]),
            pool.query('SELECT is_active FROM emami_apps.authorized_users WHERE email = $1', [email]),
        ]);
        if (!grant.rows.length || user.rows[0]?.is_active === false || !(tileAllowed(grant.rows[0].tiles, SCREEN) || tileAllowed(grant.rows[0].tiles, 'lane-shipments'))) return res.status(403).json({ success: false, error: 'You do not have access to the Freight analysis or Lane wise shipments.' });
        next();
    } catch (e) {
        console.error('[route-distance]', e.message);
        res.status(500).json({ success: false, error: 'Could not verify your access.' });
    }
}

/** "  bhiwandi " -> "BHIWANDI"; only letters, digits, space, . - ( ) , / &; '' when not a usable place name */
function norm(v) {
    const s = String(v ?? '').toUpperCase().replace(/\s+/g, ' ').trim();
    if (!s || s.length > 60 || !/[A-Z]/.test(s) || /[^A-Z0-9 .,()\/&-]/.test(s)) return '';
    return s;
}
const pairKey = (x, y) => (x <= y ? [x, y] : [y, x]);

// one queue for every outside call: at least 1.1 s apart (Nominatim policy)
let chain = Promise.resolve();
let lastCall = 0;
function queued(fn) {
    const run = chain.then(async () => {
        const wait = lastCall + 1100 - Date.now();
        if (wait > 0) await new Promise((r) => setTimeout(r, wait));
        lastCall = Date.now();
        return fn();
    });
    chain = run.catch(() => {});
    return run;
}

async function locate(name) {
    const url = `${NOMINATIM}?format=jsonv2&limit=1&countrycodes=in&q=${encodeURIComponent(`${name}, India`)}`;
    const r = await queued(() => fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'en' }, signal: AbortSignal.timeout(15000) }));
    if (!r.ok) throw new Error(`Nominatim ${r.status}`);
    const j = await r.json();
    const hit = Array.isArray(j) && j[0];
    const row = hit ? { lat: Number(hit.lat), lon: Number(hit.lon), label: String(hit.display_name || '').slice(0, 200), found: true } : { lat: null, lon: null, label: null, found: false };
    await pool.query(`INSERT INTO route_km.place (name, lat, lon, label, found, at) VALUES ($1,$2,$3,$4,$5, now()) ON CONFLICT (name) DO UPDATE SET lat=EXCLUDED.lat, lon=EXCLUDED.lon, label=EXCLUDED.label, found=EXCLUDED.found, at=now()`,
        [name, row.lat, row.lon, row.label, row.found]);
    return row;
}
async function route(p, q) {
    const url = `${OSRM}/${p.lon},${p.lat};${q.lon},${q.lat}?overview=false&alternatives=false&steps=false`;
    const r = await queued(() => fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20000) }));
    if (!r.ok) throw new Error(`OSRM ${r.status}`);
    const j = await r.json();
    const m = j && j.code === 'Ok' && j.routes && j.routes[0] ? Number(j.routes[0].distance) : NaN;
    return Number.isFinite(m) ? Math.round(m / 100) / 10 : null;
}

router.post('/', requireUser, async (req, res) => {
    const raw = Array.isArray(req.body?.pairs) ? req.body.pairs.slice(0, 200) : [];
    const t0 = Date.now();
    try {
        const want = new Map();
        for (const p of raw) {
            const a = norm(p && p.from), b = norm(p && p.to);
            if (!a || !b) continue;
            want.set(pairKey(a, b).join('|'), pairKey(a, b));
        }
        const keys = [...want.values()];
        const out = new Map();
        // same place: 0 km
        for (const [a, b] of keys) if (a === b) out.set(`${a}|${b}`, { km: 0, status: 'same' });
        const open = keys.filter(([a, b]) => a !== b);
        if (open.length) {
            const known = (await pool.query(`SELECT a, b, km, found, at FROM route_km.pair WHERE (a, b) IN (SELECT * FROM unnest($1::text[], $2::text[]))`, [open.map((k) => k[0]), open.map((k) => k[1])])).rows;
            for (const r of known) {
                const stale = !r.found && Date.now() - new Date(r.at).getTime() > RETRY_UNKNOWN_DAYS * 86400_000;
                if (!stale) out.set(`${r.a}|${r.b}`, r.found ? { km: Number(r.km), status: 'ok' } : { km: null, status: 'unknown' });
            }
            const places = new Map((await pool.query('SELECT name, lat, lon, found, at FROM route_km.place WHERE name = ANY($1)', [[...new Set(open.flat())]])).rows.map((r) => [r.name, r]));
            for (const [a, b] of open) {
                const k = `${a}|${b}`;
                if (out.has(k)) continue;
                if (Date.now() - t0 > BUDGET_MS) { out.set(k, { km: null, status: 'pending' }); continue; }
                try {
                    const pa = places.get(a) && !(places.get(a).found === false && Date.now() - new Date(places.get(a).at).getTime() > RETRY_UNKNOWN_DAYS * 86400_000) ? places.get(a) : await locate(a);
                    places.set(a, pa);
                    if (Date.now() - t0 > BUDGET_MS) { out.set(k, { km: null, status: 'pending' }); continue; }
                    const pb = places.get(b) && !(places.get(b).found === false && Date.now() - new Date(places.get(b).at).getTime() > RETRY_UNKNOWN_DAYS * 86400_000) ? places.get(b) : await locate(b);
                    places.set(b, pb);
                    let km = null;
                    if (pa.found && pb.found) {
                        if (Date.now() - t0 > BUDGET_MS) { out.set(k, { km: null, status: 'pending' }); continue; }
                        km = await route(pa, pb);
                    }
                    await pool.query(`INSERT INTO route_km.pair (a, b, km, found, at) VALUES ($1,$2,$3,$4, now()) ON CONFLICT (a, b) DO UPDATE SET km=EXCLUDED.km, found=EXCLUDED.found, at=now()`, [a, b, km, km !== null]);
                    out.set(k, km !== null ? { km, status: 'ok' } : { km: null, status: 'unknown' });
                } catch (e) {
                    console.error('[route-distance]', a, '->', b, e.message);
                    out.set(k, { km: null, status: 'pending' });
                }
            }
        }
        const results = raw.map((p) => {
            const a = norm(p && p.from), b = norm(p && p.to);
            if (!a || !b) return { from: p?.from ?? '', to: p?.to ?? '', km: null, status: 'unknown' };
            const v = out.get(pairKey(a, b).join('|')) || { km: null, status: 'pending' };
            return { from: p.from, to: p.to, ...v };
        });
        res.json({ success: true, results, source: 'OpenStreetMap (Nominatim) + OSRM road route; place centres, indicative' });
    } catch (e) {
        console.error('[route-distance]', e.message);
        res.status(500).json({ success: false, error: 'Could not work out the distances.' });
    }
});

module.exports = router;
module.exports._test = { norm, pairKey };
