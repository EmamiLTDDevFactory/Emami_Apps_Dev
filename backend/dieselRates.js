/*
   DIESEL RATES (Costing Cockpit > Freight analysis > MIS > Diesel rate trend) - server side. Pure logic in dieselCore.js.

   The browser cannot read ppac.gov.in (CORS), so this route does: find the latest "RSP of Petrol and Diesel in Metro Cities" PDF on the
   PPAC page, read it (pdfjs-dist), keep the daily diesel prices of Delhi / Mumbai / Chennai / Kolkata in Postgres (schema diesel_rsp) and
   answer the monthly average of each city. PPAC is read at most every 12 hours; when PPAC cannot be reached the stored prices are used.

   Mounted at /api/me/diesel-rates (rides the existing nginx /api/me rule):
     GET /monthly?month=YYYY-MM   -> { month, cities: [{ city, average, days, min, max, from, to, partial }], source: { url, posted, fetchedAt }, warning? }
   Costing Cockpit grant with the Freight analysis screen or the Budget > Lane wise shipments dashboard.
*/
const express = require('express');
const jwt = require('jsonwebtoken');
const { pool } = require('./db');
const { JWT_SECRET } = require('./sessionAuth');
const { tileAllowed } = require('./appTiles');
const D = require('./dieselCore');

const APP_ID = 'bom-cost-explorer';
const SCREEN = 'freight-analysis';
const REFRESH_MS = 12 * 3600_000;
const router = express.Router();

async function initSchema() {
    await pool.query('CREATE SCHEMA IF NOT EXISTS diesel_rsp');
    await pool.query('CREATE TABLE IF NOT EXISTS diesel_rsp.daily (day date NOT NULL, city text NOT NULL, rate numeric(8,2) NOT NULL, PRIMARY KEY (day, city))');
    await pool.query('CREATE TABLE IF NOT EXISTS diesel_rsp.meta (key text PRIMARY KEY, value text)');
}
const ready = initSchema();
ready.catch((e) => console.error('[diesel-rates] schema init failed:', e.message));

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
        if (!grant.rows.length || user.rows[0]?.is_active === false || !(tileAllowed(grant.rows[0].tiles, SCREEN) || tileAllowed(grant.rows[0].tiles, 'lane-shipments'))) return res.status(403).json({ success: false, error: 'You do not have access to the Freight analysis.' });
        next();
    } catch (e) {
        console.error('[diesel-rates]', e.message);
        res.status(500).json({ success: false, error: 'Could not verify your access.' });
    }
}

const meta = async (k) => (await pool.query('SELECT value FROM diesel_rsp.meta WHERE key = $1', [k])).rows[0]?.value || '';
const setMeta = (k, v) => pool.query('INSERT INTO diesel_rsp.meta (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value', [k, String(v)]);

async function pdfLines(buf) {
    const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const doc = await getDocument({ data: new Uint8Array(buf), useSystemFonts: true, isEvalSupported: false }).promise;
    const out = [];
    for (let n = 1; n <= doc.numPages; n++) {
        const c = await (await doc.getPage(n)).getTextContent();
        const lines = new Map();
        for (const it of c.items) { const y = Math.round(it.transform[5]); if (!lines.has(y)) lines.set(y, []); lines.get(y).push([it.transform[4], it.str]); }
        for (const [, v] of [...lines.entries()].sort((a, b) => b[0] - a[0])) out.push(v.sort((a, b) => a[0] - b[0]).map((x) => x[1]).join(' '));
    }
    await doc.destroy();
    return out;
}

const UA = { 'User-Agent': 'Mozilla/5.0 (EmamiApps diesel-rates)' };
let inflight = null;
async function refresh() {
    const page = await fetch(D.PAGE_URL, { headers: UA, signal: AbortSignal.timeout(60000) });
    if (!page.ok) throw new Error(`PPAC page ${page.status}`);
    const url = D.pdfLink(await page.text());
    if (!url || !/^https:\/\/(www\.)?ppac\.gov\.in\//i.test(url)) throw new Error('The PPAC page has no metro price PDF link.');
    const pdf = await fetch(url, { headers: UA, signal: AbortSignal.timeout(120000) });
    if (!pdf.ok) throw new Error(`PPAC PDF ${pdf.status}`);
    const buf = Buffer.from(await pdf.arrayBuffer());
    if (buf.length > 30 * 1024 * 1024) throw new Error('The PPAC PDF is unexpectedly large.');
    const { posted, rows } = D.parseLines(await pdfLines(buf));
    if (rows.length < 100) throw new Error(`The PPAC PDF gave only ${rows.length} prices; its layout may have changed.`);
    await pool.query(`INSERT INTO diesel_rsp.daily (day, city, rate) SELECT * FROM unnest($1::date[], $2::text[], $3::numeric[])
        ON CONFLICT (day, city) DO UPDATE SET rate = EXCLUDED.rate`, [rows.map((r) => r.day), rows.map((r) => r.city), rows.map((r) => r.rate)]);
    await setMeta('source_url', url); await setMeta('posted', posted); await setMeta('fetched_at', new Date().toISOString());
    console.log(`[diesel-rates] PPAC read: ${rows.length} prices, posted ${posted}`);
}
async function ensureFresh() {
    const at = Date.parse(await meta('fetched_at')) || 0;
    if (Date.now() - at < REFRESH_MS) return null;
    if (!inflight) inflight = refresh().finally(() => { inflight = null; });
    try { await inflight; return null; } catch (e) {
        await setMeta('fetched_at', new Date(Date.now() - REFRESH_MS + 30 * 60_000).toISOString()).catch(() => {}); // try again in 30 minutes
        console.error('[diesel-rates]', e.message);
        return `PPAC could not be read just now (${e.message}); the prices stored earlier are shown.`;
    }
}

router.get('/monthly', requireUser, async (req, res) => {
    const month = String(req.query.month || '');
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return res.status(400).json({ success: false, error: 'month must be YYYY-MM.' });
    try {
        const warning = await ensureFresh();
        const rows = (await pool.query(`SELECT to_char(day, 'YYYY-MM-DD') AS day, city, rate::text AS rate FROM diesel_rsp.daily WHERE to_char(day, 'YYYY-MM') = $1`, [month])).rows;
        res.json({ success: true, month, cities: D.monthly(rows, month), source: { url: await meta('source_url'), posted: await meta('posted'), fetchedAt: await meta('fetched_at'), name: 'PPAC - RSP of Diesel in metro cities (IOC)' }, warning: warning || undefined });
    } catch (e) {
        console.error('[diesel-rates]', e.message);
        res.status(500).json({ success: false, error: 'Could not read the diesel prices.' });
    }
});

module.exports = router;
module.exports._test = { pdfLines };
