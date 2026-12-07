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
    return rowCount > 0 || hubGranted(e);
}

/**
 * The hub's own "Request access" flow (login page -> Super Admin approves "Samadhan / Requester") also opens the
 * portal: an active Emami Apps user with any Samadhan grant counts as registered. One approval, both doors; pausing
 * the person in Manage Access closes both.
 */
async function hubGranted(email) {
    try {
        const { APP_IDS } = require('../constants');
        const { rowCount } = await pool.query(
            `SELECT 1 FROM emami_apps.authorized_users u JOIN emami_apps.authorized_user_apps g ON g.email = u.email
             WHERE u.email = $1 AND u.is_active IS NOT FALSE AND g.app_id = ANY($2::text[]) LIMIT 1`, [email, APP_IDS]);
        return rowCount > 0;
    } catch {
        return false; // hub tables missing (tests without the hub schema): the approved list alone decides
    }
}

/** For portal routes: 403 with a plain next step when the address is not approved. */
async function assertAllowed(email) {
    if (!(await allowed(email))) throw fail(403, 'This portal is for registered partners. Use "Request access" on the Emami Apps sign-in page (Samadhan, role Requester), or ask your Emami contact to register your email address, then try again.');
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
    // 7.19 partner details (dropped by the caller when the columns are not there yet).
    if (b.partnerType !== undefined) {
        const t = TYPES.find((x) => x.toLowerCase() === String(b.partnerType || '').trim().toLowerCase());
        if (!t) throw fail(400, `Type must be one of: ${TYPES.join(', ')}.`);
        out.partnerType = t;
    }
    if (b.personName !== undefined) out.personName = String(b.personName || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 200) || null;
    if (b.mobile !== undefined) {
        const m = String(b.mobile || '').replace(/[\s-]/g, '').trim();
        if (m && !/^(\+?91)?[6-9]\d{9}$/.test(m) && !/^\+?\d{8,15}$/.test(m)) throw fail(400, 'Mobile must be a valid phone number.');
        out.mobile = m || null;
    }
    if (b.distributorCode !== undefined) {
        const d = String(b.distributorCode || '').trim().toUpperCase();
        if (d && !/^[A-Z0-9][A-Z0-9_\-/.]{0,49}$/.test(d)) throw fail(400, 'Distributor code has letters, digits, - _ / . only (up to 50).');
        out.distributorCode = d || null;
    }
    return out;
}

// ---------- 7.19: partner details, bulk register (distributor MRs), registered details for a portal ticket ----------
const TYPES = ['Distributor MR', 'Distributor', 'Vendor', 'Partner'];
const DETAIL_COLS = ['partnerType', 'personName', 'mobile', 'distributorCode'];
let detailsOk = null;
async function hasDetails() {
    if (detailsOk !== null) return detailsOk;
    try {
        detailsOk = (await pool.query(`SELECT count(*)::int AS n FROM pg_attribute WHERE attrelid = to_regclass('samadhan.portal_access')
                                       AND attname IN ('partnerType', 'personName', 'mobile', 'distributorCode') AND NOT attisdropped`)).rows[0].n === 4;
    } catch { detailsOk = false; }
    return detailsOk;
}
/** Drops the 7.19 fields before 7.19. */
async function forDb(e) {
    if (await hasDetails()) return e;
    const out = { ...e };
    for (const k of DETAIL_COLS) delete out[k];
    return out;
}

/** The registered entry for one email (exact address first, else its company domain), or null. */
async function registeredFor(email) {
    if (!(await ready()) || !(await hasDetails())) return null;
    const e = String(email || '').trim().toLowerCase();
    const parts = (e.split('@')[1] || '').split('.');
    const domains = parts.map((_, i) => parts.slice(i).join('.')).filter((d) => d.includes('.'));
    const r = await pool.query(
        `SELECT kind, "partnerType", "personName", mobile, "distributorCode", company FROM samadhan.portal_access
         WHERE active AND ("validTo" IS NULL OR "validTo" >= (now() AT TIME ZONE 'Asia/Kolkata')::date)
           AND ((kind = 'email' AND value = $1) OR (kind = 'domain' AND value = ANY($2::text[])))
         ORDER BY (kind = 'email') DESC LIMIT 1`, [e, domains]);
    return r.rows[0] ?? null;
}

const MAX_IMPORT = 5000;
const MAX_LIST = 50000;
/** Excel headings as people type them -> import keys ("Email id", "Distributor Code", "Mobile No." ...). */
const HEADINGS = {
    email: 'email', emailid: 'email', emailaddress: 'email', mail: 'email', value: 'email', domain: 'email',
    name: 'name', mrname: 'name', personname: 'name', fullname: 'name',
    mobile: 'mobile', mobileno: 'mobile', mobilenumber: 'mobile', phone: 'mobile', phoneno: 'mobile',
    distributorcode: 'distributorCode', dbcode: 'distributorCode', distributor: 'distributorCode', distcode: 'distributorCode',
    type: 'type', partnertype: 'type', company: 'company', companyname: 'company', firm: 'company',
    validto: 'validTo', validtill: 'validTo', validupto: 'validTo', expiry: 'validTo', active: 'active', status: 'active',
};
function rowKeys(raw) {
    const out = {};
    for (const [k, v] of Object.entries(raw && typeof raw === 'object' ? raw : {})) {
        const key = HEADINGS[String(k).toLowerCase().replace(/[^a-z]/g, '')];
        if (key && out[key] === undefined) out[key] = v;
    }
    return out;
}
const yes = (v) => /^(y|yes|true|1|active)$/i.test(String(v ?? '').trim());
const no = (v) => /^(n|no|false|0|inactive|paused|left)$/i.test(String(v ?? '').trim());
/** Excel date (number), dd-mm-yyyy, dd/mm/yyyy or yyyy-mm-dd -> yyyy-mm-dd. */
function toIsoDate(v) {
    if (v === null || v === undefined || v === '') return null;
    if (typeof v === 'number' && v > 20000 && v < 80000) return new Date(Math.round((v - 25569) * 86400000)).toISOString().slice(0, 10);
    const s = String(v).trim();
    let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return `${m[1]}-${m[2]}-${m[3]}`;
    m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
    if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    return 'bad';
}

/**
 * Bulk register / update from Excel rows: { email (or domain), name, mobile, distributorCode, type, validTo, active }.
 * An existing address is updated (re-importing the sheet each month keeps the list current; Active = No pauses an MR
 * who left). dryRun checks everything and changes nothing. One transaction: all valid rows or none.
 */
async function importRows(rows, dryRun, actor) {
    if (!(await ready())) throw fail(400, 'The partner list is not set up on this database yet.');
    if (!Array.isArray(rows) || !rows.length) throw fail(400, 'The sheet has no rows.');
    if (rows.length > MAX_IMPORT) throw fail(400, `At most ${MAX_IMPORT.toLocaleString('en-IN')} rows per file - split the sheet.`);
    const details = await hasDetails();
    const errors = [];
    const good = [];
    const seen = new Set();
    rows.forEach((raw, i) => {
        const line = i + 2; // row 1 = headings
        try {
            const r = rowKeys(raw);
            const id = String(r.email ?? '').trim().toLowerCase().replace(/^@/, '');
            if (!id) throw fail(400, 'Email is empty.');
            const validTo = toIsoDate(r.validTo);
            if (validTo === 'bad') throw fail(400, 'Valid to must be a date (dd-mm-yyyy).');
            const e = cleanEntry({
                kind: id.includes('@') ? 'email' : 'domain', value: id,
                partnerType: r.type ? r.type : 'Distributor MR', personName: r.name ?? '', mobile: r.mobile ?? '', distributorCode: r.distributorCode ?? '',
                company: r.company ?? '', validTo, ...(yes(r.active) ? { active: true } : no(r.active) ? { active: false } : {}),
            }, true);
            if (seen.has(`${e.kind}|${e.value}`)) throw fail(400, `${e.value} is twice in the sheet.`);
            seen.add(`${e.kind}|${e.value}`);
            good.push(e);
        } catch (err) {
            errors.push({ line, value: String(rowKeys(raw).email ?? '').slice(0, 120), error: err.status && err.status < 500 ? err.message : 'Could not read this row.' });
        }
    });
    const values = good.map((e) => e.value);
    const existing = new Set((await pool.query('SELECT kind || \'|\' || value AS k FROM samadhan.portal_access WHERE value = ANY($1::text[])', [values])).rows.map((r) => r.k));
    const total = (await pool.query('SELECT count(*)::int AS n FROM samadhan.portal_access')).rows[0].n;
    const adding = good.filter((e) => !existing.has(`${e.kind}|${e.value}`)).length;
    if (total + adding > MAX_LIST) throw fail(400, `The list would pass ${MAX_LIST.toLocaleString('en-IN')} entries.`);
    // Distributor codes not in the distributor master: allowed (the master may lag), reported as a warning.
    const codes = [...new Set(good.map((e) => e.distributorCode).filter(Boolean))];
    const known = codes.length ? new Set((await pool.query('SELECT upper(code) AS c FROM samadhan.distributors WHERE upper(code) = ANY($1::text[])', [codes])).rows.map((r) => r.c)) : new Set();
    const unknownCodes = codes.filter((c) => !known.has(c));
    const summary = { dryRun: Boolean(dryRun), total: rows.length, added: adding, updated: good.length - adding, errors, unknownDistributorCodes: unknownCodes.slice(0, 50), unknownDistributorCount: unknownCodes.length };
    if (dryRun || !good.length) return summary;
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        for (const e0 of good) {
            const e = details ? e0 : Object.fromEntries(Object.entries(e0).filter(([k]) => !DETAIL_COLS.includes(k)));
            const cols = ['kind', 'value', 'company', 'validTo', ...(e.active !== undefined ? ['active'] : []), ...(details ? ['partnerType', 'personName', 'mobile', 'distributorCode'] : [])];
            const vals = cols.map((c) => (e[c] === undefined ? null : e[c]));
            // Fixed column list from this function; values are bound parameters.
            // A blank cell on re-import keeps what is there (a sheet with only Email + Active = No pauses an MR, nothing else).
            const KEEP = ['company', 'personName', 'mobile', 'distributorCode'];
            const upd = cols.filter((c) => !['kind', 'value'].includes(c))
                .map((c) => (KEEP.includes(c) ? `"${c}" = COALESCE(EXCLUDED."${c}", samadhan.portal_access."${c}")` : `"${c}" = EXCLUDED."${c}"`)).join(', ');
            await client.query(
                `INSERT INTO samadhan.portal_access (${cols.map((c) => `"${c}"`).join(', ')}, "createdBy"${details ? ', "updatedBy"' : ''})
                 VALUES (${cols.map((_, i) => `$${i + 1}`).join(', ')}, $${cols.length + 1}${details ? `, $${cols.length + 1}` : ''})
                 ON CONFLICT (kind, value) DO UPDATE SET ${upd}, "updatedAt" = now()${details ? ', "updatedBy" = EXCLUDED."updatedBy"' : ''}`,
                [...vals, actor]);
        }
        await client.query('COMMIT');
    } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        throw err;
    } finally {
        client.release();
    }
    return summary;
}

module.exports = { MAX_LIST, MODES, TYPES, allowed, assertAllowed, cleanEntry, forDb, hasDetails, hubGranted, importRows, mode, ready, registeredFor };
