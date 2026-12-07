'use strict';
const { pool } = require('../db/pool');
const { fail, setting } = require('./util');

/*
   Who may use the public portal (2026-12-06, migration 7.18). Setting portal.access:
     'open'     - anyone who proves their email with the 6-digit code (as before; the default);
     'approved' - only addresses on the approved list: an exact email (one person) or a whole email domain (a partner
                  company, e.g. distributor.co.in), active and not past its "valid to" date.
   Checked on the server for every portal action (code, new ticket, status), never only in the browser.
   Before 7.18 (no table) the portal stays 'open'.
*/

const MODES = ['open', 'approved'];
const DOMAIN_RE = /^(?=.{3,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

let tableOk = null;
async function ready() {
    if (tableOk !== null) return tableOk;
    try { tableOk = (await pool.query("SELECT to_regclass('samadhan.portal_access') IS NOT NULL AS ok")).rows[0].ok === true; } catch { tableOk = false; }
    return tableOk;
}

async function mode() {
    if (!(await ready())) return 'open';
    const v = await setting('portal.access');
    return MODES.includes(v) ? v : 'open';
}

/** True when this (already valid) email may use the portal now. */
async function allowed(email) {
    if ((await mode()) !== 'approved') return true;
    const e = String(email || '').trim().toLowerCase();
    const domain = e.split('@')[1] || '';
    // The domain and each parent domain (a.b.co.in -> b.co.in -> co.in), so a company entry covers its sub-domains.
    const parts = domain.split('.');
    const domains = parts.map((_, i) => parts.slice(i).join('.')).filter((d) => d.includes('.'));
    const { rowCount } = await pool.query(
        `SELECT 1 FROM samadhan.portal_access WHERE active AND ("validTo" IS NULL OR "validTo" >= (now() AT TIME ZONE 'Asia/Kolkata')::date)
           AND ((kind = 'email' AND value = $1) OR (kind = 'domain' AND value = ANY($2::text[]))) LIMIT 1`, [e, domains]);
    return rowCount > 0;
}

/** For portal routes: 403 with a plain next step when the address is not approved. */
async function assertAllowed(email) {
    if (!(await allowed(email))) throw fail(403, 'This portal is for registered partners. Ask your Emami contact to give your email address access, then try again.');
}

/** Validates an approved-list entry from the screen. */
function cleanEntry(b, isNew) {
    const out = {};
    if (isNew) {
        const kind = b.kind === 'domain' ? 'domain' : b.kind === 'email' ? 'email' : null;
        if (!kind) throw fail(400, 'Choose email address or company domain.');
        let value = String(b.value || '').trim().toLowerCase().replace(/^@/, '');
        const { EMAIL_RE } = require('../constants');
        if (kind === 'email' && (!EMAIL_RE.test(value) || value.length > 320)) throw fail(400, 'Enter a valid email address.');
        if (kind === 'domain' && !DOMAIN_RE.test(value)) throw fail(400, 'Enter a company email domain such as partner.co.in.');
        // Public mail domains would open the portal to everyone: refuse them as whole domains.
        if (kind === 'domain' && ['gmail.com', 'yahoo.com', 'yahoo.co.in', 'outlook.com', 'hotmail.com', 'rediffmail.com', 'icloud.com', 'live.com', 'protonmail.com'].includes(value)) {
            throw fail(400, `${value} is a public mail service - add the person's exact email address instead.`);
        }
        if (kind === 'domain' && /(^|\.)emami(group)?\.(com|in|co\.in)$/.test(value)) throw fail(400, 'Emami employees use self-service with their Emami login, not the public portal.');
        out.kind = kind;
        out.value = value;
    }
    if (b.company !== undefined) out.company = String(b.company || '').trim().slice(0, 200) || null;
    if (b.note !== undefined) out.note = String(b.note || '').trim().slice(0, 500) || null;
    if (b.active !== undefined) out.active = b.active === true;
    if (b.validTo !== undefined) {
        const v = b.validTo ? String(b.validTo) : null;
        if (v && (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v)))) throw fail(400, 'Valid to must be a date.');
        out.validTo = v;
    }
    return out;
}

module.exports = { MODES, allowed, assertAllowed, cleanEntry, mode, ready };
