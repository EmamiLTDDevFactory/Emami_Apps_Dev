'use strict';
const crypto = require('crypto');

/*
   Email check before a portal ticket (2026-11-08 security review): without it anyone could make the helpdesk mailbox
   email any address. The requester asks for a 6-digit code, it is emailed to them, and the ticket is only created with
   it. Codes: 10 minutes, single use, 5 wrong tries, stored as SHA-256. At most one code a minute and 5 an hour per
   address. 2026-12-06: kept in Postgres (samadhan.portal_codes, migration 7.18) so every backend copy behind the load
   balancer sees the same codes (issueShared / verifyShared); before 7.18 (or if the table is missing) the in-memory
   store below is used, as before.
*/
const TTL_MS = 10 * 60_000;
const MAX_TRIES = 5;
const PER_HOUR = 5;
const codes = new Map(); // email -> { hash, expires, tries, sent: number[] }
const sha = (s) => crypto.createHash('sha256').update(String(s)).digest();

function prune(now) {
    if (codes.size < 5000) return;
    for (const [k, v] of codes) if (v.expires < now && !v.sent.some((t) => now - t < 3_600_000)) codes.delete(k);
}

/** A new code for this address, or { wait } in seconds when asked too often. */
function issue(email, now = Date.now()) {
    const key = String(email).trim().toLowerCase();
    const cur = codes.get(key);
    const sent = (cur?.sent ?? []).filter((t) => now - t < 3_600_000);
    if (sent.length && now - sent[sent.length - 1] < 60_000) return { wait: Math.ceil((60_000 - (now - sent[sent.length - 1])) / 1000) };
    if (sent.length >= PER_HOUR) return { wait: Math.ceil((3_600_000 - (now - sent[0])) / 1000) };
    const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
    codes.set(key, { hash: sha(`${key}|${code}`), expires: now + TTL_MS, tries: 0, sent: [...sent, now] });
    prune(now);
    return { code };
}

/** True once for the right code (then it is used up); wrong tries count, and the 5th wrong one ends the code. */
function verify(email, code, now = Date.now()) {
    const key = String(email).trim().toLowerCase();
    const cur = codes.get(key);
    if (!cur || !cur.hash || cur.expires < now || !/^\d{6}$/.test(String(code ?? '').trim())) return false;
    const ok = crypto.timingSafeEqual(cur.hash, sha(`${key}|${String(code).trim()}`));
    if (ok) {
        cur.hash = null;
        return true;
    }
    cur.tries += 1;
    if (cur.tries >= MAX_TRIES) cur.hash = null;
    return false;
}

// ---------- Shared store (Postgres), for several backend copies ----------
let tableOk = null;
async function hasTable() {
    if (tableOk !== null) return tableOk;
    try {
        const { pool } = require('../db/pool');
        tableOk = (await pool.query("SELECT to_regclass('samadhan.portal_codes') IS NOT NULL AS ok")).rows[0].ok === true;
    } catch { tableOk = false; }
    return tableOk;
}

/** Same rules as issue(), stored in the database. The row is locked while it is read and changed (no double codes). */
async function issueShared(email, now = Date.now()) {
    if (!(await hasTable())) return issue(email, now);
    const key = String(email).trim().toLowerCase();
    const { pool } = require('../db/pool');
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        await client.query('INSERT INTO samadhan.portal_codes (email, expires) VALUES ($1, now()) ON CONFLICT (email) DO NOTHING', [key]);
        const row = (await client.query('SELECT sent FROM samadhan.portal_codes WHERE email = $1 FOR UPDATE', [key])).rows[0];
        const sent = (row?.sent ?? []).map((d) => new Date(d).getTime()).filter((t) => now - t < 3_600_000);
        let out;
        if (sent.length && now - sent[sent.length - 1] < 60_000) out = { wait: Math.ceil((60_000 - (now - sent[sent.length - 1])) / 1000) };
        else if (sent.length >= PER_HOUR) out = { wait: Math.ceil((3_600_000 - (now - sent[0])) / 1000) };
        else {
            const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
            await client.query('UPDATE samadhan.portal_codes SET hash = $2, expires = $3, tries = 0, sent = $4 WHERE email = $1',
                [key, sha(`${key}|${code}`), new Date(now + TTL_MS), [...sent, now].map((t) => new Date(t))]);
            out = { code };
        }
        await client.query('COMMIT');
        // Housekeeping: rows with nothing left to remember (cheap, indexed by primary key scan only when few rows).
        if (Math.random() < 0.02) pool.query("DELETE FROM samadhan.portal_codes WHERE expires < now() - interval '1 hour'").catch(() => {});
        return out;
    } catch (e) {
        await client.query('ROLLBACK').catch(() => {});
        throw e;
    } finally {
        client.release();
    }
}

/** Same rules as verify(), in the database: one atomic statement per try, so two copies can never both accept a code. */
async function verifyShared(email, code, now = Date.now()) {
    if (!(await hasTable())) return verify(email, code, now);
    const key = String(email).trim().toLowerCase();
    if (!/^\d{6}$/.test(String(code ?? '').trim())) return false;
    const { pool } = require('../db/pool');
    const ok = await pool.query('UPDATE samadhan.portal_codes SET hash = NULL WHERE email = $1 AND hash = $2 AND expires > $3 RETURNING email',
        [key, sha(`${key}|${String(code).trim()}`), new Date(now)]);
    if (ok.rowCount) return true;
    await pool.query(`UPDATE samadhan.portal_codes SET tries = tries + 1, hash = CASE WHEN tries + 1 >= $2 THEN NULL ELSE hash END
                      WHERE email = $1 AND hash IS NOT NULL`, [key, MAX_TRIES]);
    return false;
}

module.exports = { issue, issueShared, verify, verifyShared };
