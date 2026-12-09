'use strict';
const crypto = require('crypto');
const { pool } = require('../db/pool');
const { clientIp } = require('./util');

/*
   Idempotent submits (2026-12-06, migration 7.18). A POST that carries an `Idempotency-Key` header (the Samadhan pages
   send one on new ticket, reply, portal / self-service ticket, child tickets, receive stock) is done ONCE: a repeat with
   the same key from the same caller - a double click, a phone that resends on a weak network, a proxy retry - gets the
   first answer back (header Idempotent-Replayed: true) instead of a second ticket, reply or email.
     - Scope = the caller (hash of their sign-in token, else their address) + the path, so keys never collide across
       people or routes and a key from someone else can never replay your answer.
     - While the first request is still running, a repeat gets 409 ("still being processed").
     - Only answers below 500 are kept; a server error frees the key so the person can try again.
     - Kept 24 h (cleaned up as requests arrive). Shared through Postgres, so it works across backend copies.
   No header (older pages, other clients) = the request runs as before. Before 7.18 (no table) = no-op.
*/

const KEY_RE = /^[A-Za-z0-9_-]{16,100}$/;
const MAX_BODY = 64 * 1024;
// Only the submits that create something people would not want twice; the header is ignored elsewhere (so nobody can
// fill the table through other routes).
const PATHS = [/^\/tickets$/, /^\/tickets\/\d{1,10}\/messages$/, /^\/tickets\/\d{1,10}\/children$/, /^\/self\/tickets$/, /^\/self\/tickets\/\d{1,10}\/reply$/, /^\/portal\/tickets$/, /^\/cmdb\/receive$/];

let tableOk = null;
async function ready() {
    if (tableOk !== null) return tableOk;
    try { tableOk = (await pool.query("SELECT to_regclass('samadhan.idempotency_keys') IS NOT NULL AS ok")).rows[0].ok === true; } catch { tableOk = false; }
    return tableOk;
}

function scopeOf(req) {
    const auth = String(req.get('authorization') || '');
    // A real sign-in token is long; "Bearer null" / "Bearer " from the public portal falls back to the client address.
    const who = auth.length > 40 ? `t:${crypto.createHash('sha256').update(auth).digest('hex').slice(0, 32)}` : `ip:${clientIp(req)}`;
    return `${who}|${req.path}`.slice(0, 300);
}

async function idempotent(req, res, next) {
    try {
        if (req.method !== 'POST') return next();
        const key = req.get('idempotency-key');
        if (!key || !PATHS.some((r) => r.test(req.path))) return next();
        if (!KEY_RE.test(key)) return res.status(400).json({ success: false, error: 'Invalid Idempotency-Key.' });
        if (!(await ready())) return next();
        const scope = scopeOf(req);
        const ins = await pool.query('INSERT INTO samadhan.idempotency_keys (scope, key) VALUES ($1, $2) ON CONFLICT (scope, key) DO NOTHING RETURNING key', [scope, key]);
        if (!ins.rowCount) {
            const row = (await pool.query(`SELECT status, body FROM samadhan.idempotency_keys WHERE scope = $1 AND key = $2 AND "createdAt" > now() - interval '24 hours'`, [scope, key])).rows[0];
            if (!row) {
                // An expired key: start again with it.
                await pool.query('DELETE FROM samadhan.idempotency_keys WHERE scope = $1 AND key = $2', [scope, key]);
                return idempotent(req, res, next);
            }
            if (!row.status) return res.status(409).json({ success: false, error: 'Your first request is still being processed - please wait a moment.' });
            res.set('Idempotent-Replayed', 'true');
            return res.status(row.status).json(row.body ?? { success: row.status < 400 });
        }
        if (Math.random() < 0.01) pool.query(`DELETE FROM samadhan.idempotency_keys WHERE "createdAt" < now() - interval '24 hours'`).catch(() => {});
        const json = res.json.bind(res);
        let stored = false;
        // The answer is stored BEFORE it is sent (2026-12-09): a retry that arrives the moment the first answer lands
        // gets that answer replayed, not "still being processed".
        res.json = (body) => {
            if (stored) return json(body);
            stored = true;
            const status = res.statusCode;
            const text = JSON.stringify(body ?? null);
            const keep = status < 500 && text.length <= MAX_BODY;
            (keep
                ? pool.query('UPDATE samadhan.idempotency_keys SET status = $3, body = $4 WHERE scope = $1 AND key = $2', [scope, key, status, text])
                : pool.query('DELETE FROM samadhan.idempotency_keys WHERE scope = $1 AND key = $2', [scope, key]))
                .catch(() => {})
                .finally(() => { res.status(status); json(body); });
            return res;
        };
        // A request that ends without a JSON answer (aborted, crashed) frees its key.
        res.on('close', () => { if (!stored) pool.query('DELETE FROM samadhan.idempotency_keys WHERE scope = $1 AND key = $2 AND status = 0', [scope, key]).catch(() => {}); });
        return next();
    } catch (e) {
        return next(e);
    }
}

module.exports = { idempotent };
