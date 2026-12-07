'use strict';
/*
   IT asset management (migration 7.17-assets, 2026-12-06) on top of the CMDB (lib/cmdb.js):

     - identification: generated, unique asset tags <prefix>-<class code>-<number> (EML-LAP-00001); the prefix is the
       setting assets.tagPrefix. Bulk "receive stock" adds up to 500 identical items (one purchase / invoice) with their
       serial numbers, each with its own tag.
     - custody: handover (assign), return and transfer, each with a date, condition and accessories; one open handover per
       asset (unique index); every handover is a row in asset_assignments, so "who had what, when" is always answerable.
       The employee confirms receipt in self-service (acknowledgedAt).
     - visibility: who has what (per employee, department, company), a person's assets with history (leaver clearance),
       a summary by class / status / department / company / site / age with value, data-quality checks, the handover register.

   Every change is written to ci_history (the CMDB audit trail) and the audit log by the routes. Tolerates a database
   before migration 7.17: hasAssets() is false and the routes answer 503 with a readable message.
*/
const { pool } = require('../db/pool');
const { EMAIL_RE } = require('../constants');
const { fail, setting } = require('./util');
const seed = require('./cmdbSeed');

const TODAY = `(now() AT TIME ZONE 'Asia/Kolkata')::date`;
const text = (v, max) => { const s = String(v ?? '').trim().slice(0, max); return s || null; };
const date = (v, label) => {
    if (v === undefined || v === null || v === '') return null;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(v)) || Number.isNaN(new Date(`${v}T00:00:00Z`).getTime())) throw fail(400, `${label}: a date (YYYY-MM-DD).`);
    return String(v);
};
const pick = (list, v, label, fallback) => {
    if (v === undefined || v === null || v === '') return fallback;
    const hit = list.find((x) => x.toLowerCase() === String(v).trim().toLowerCase());
    if (!hit) throw fail(400, `${label}: one of ${list.join(', ')}.`);
    return hit;
};
const todayIst = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
const addDays = (d, n) => new Date(new Date(`${d}T00:00:00Z`).getTime() + n * 86400000).toISOString().slice(0, 10);

// ---------- feature check (database before 7.17) ----------
let known = null;
let checkedAt = 0;
async function hasAssets() {
    if (known === true) return true;
    if (known !== null && Date.now() - checkedAt < 60000) return known;
    const r = await pool.query(`SELECT to_regclass('samadhan.asset_assignments') IS NOT NULL AND EXISTS (SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'samadhan' AND table_name = 'config_items' AND column_name = 'employeeCode') AS ok`);
    known = r.rows[0].ok === true;
    checkedAt = Date.now();
    return known;
}
async function needAssets() {
    if (!(await hasAssets())) throw fail(503, 'Asset management appears after the next backend update (migration 7.17).');
}

const history = (client, ciId, action, details, agentId) =>
    client.query('INSERT INTO samadhan.ci_history ("ciId", action, details, "byAgentId") VALUES ($1, $2, $3, $4)', [ciId, action, JSON.stringify(details), agentId ?? null]);

// ---------- asset tags ----------
async function tagPrefix() {
    const v = String((await setting('assets.tagPrefix').catch(() => null)) ?? 'EML').toUpperCase();
    return /^[A-Z0-9]{2,8}$/.test(v) ? v : 'EML';
}
async function setTagPrefix(v) {
    const p = String(v ?? '').trim().toUpperCase();
    if (!/^[A-Z0-9]{2,8}$/.test(p)) throw fail(400, 'Tag prefix: 2 to 8 letters or digits (e.g. EML).');
    await pool.query(`INSERT INTO samadhan.settings (key, value) VALUES ('assets.tagPrefix', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`, [JSON.stringify(p)]);
    return p;
}
const classCode = (ciClass) => seed.CLASS_CODE[ciClass] || 'OTH';

/** The next n tags for a class. Call inside a transaction that holds the tag lock (lockTags). */
async function nextTags(client, ciClass, n) {
    const base = `${await tagPrefix()}-${classCode(ciClass)}-`;
    // Prefix and class code are letters / digits only (checked above), so the pattern is safe; it is still a parameter.
    const r = await client.query(`SELECT COALESCE(MAX((substring(code from '([0-9]+)$'))::bigint), 0) AS n FROM samadhan.config_items WHERE code ~* $1`, [`^${base}[0-9]+$`]);
    const start = Number(r.rows[0].n) + 1;
    return Array.from({ length: n }, (_, i) => `${base}${String(start + i).padStart(5, '0')}`);
}
const lockTags = (client) => client.query(`SELECT pg_advisory_xact_lock(hashtext('samadhan.asset-tags'))`);

/** One generated tag for a single new item (cmdb.save without a code). */
async function generateTag(ciClass) {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        await lockTags(client);
        const [tag] = await nextTags(client, ciClass, 1);
        await client.query('COMMIT');
        return tag;
    } catch (e) {
        await client.query('ROLLBACK').catch(() => {});
        throw e;
    } finally {
        client.release();
    }
}

// ---------- bulk receive ----------
const SERIAL_RE = /^[A-Za-z0-9][A-Za-z0-9._/#-]{0,119}$/;
/** Adds up to 500 identical items from one purchase, each with its own generated tag (and serial, when given). */
async function receive(b = {}, agent = null) {
    await needAssets();
    const ciClass = pick(seed.CI_CLASSES, b.ciClass, 'Class');
    if (!ciClass) throw fail(400, 'Pick the class (e.g. Laptop).');
    const serials = (Array.isArray(b.serials) ? b.serials : String(b.serials ?? '').split(/[\r\n,;]+/)).map((s) => String(s).trim()).filter(Boolean);
    const bad = serials.filter((s) => !SERIAL_RE.test(s));
    if (bad.length) throw fail(400, `Serial numbers: letters, digits and . _ / # - only. Check: ${bad.slice(0, 5).join(', ')}`);
    const seen = new Set();
    const dupInList = serials.filter((s) => { const k = s.toLowerCase(); if (seen.has(k)) return true; seen.add(k); return false; });
    if (dupInList.length) throw fail(400, `These serial numbers are in the list twice: ${[...new Set(dupInList)].slice(0, 10).join(', ')}`);
    const quantity = b.quantity === undefined || b.quantity === '' || b.quantity === null ? serials.length : Number(b.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 500) throw fail(400, 'Quantity: 1 to 500 per receipt.');
    if (serials.length > quantity) throw fail(400, `${serials.length} serial numbers for ${quantity} items - fix the quantity or the list.`);
    if (serials.length) {
        const clash = (await pool.query('SELECT "serialNo" FROM samadhan.config_items WHERE lower("serialNo") = ANY($1::text[])', [serials.map((s) => s.toLowerCase())])).rows;
        if (clash.length) throw fail(400, `Already in the asset register: ${clash.slice(0, 10).map((r) => r.serialNo).join(', ')}`);
    }
    const manufacturer = text(b.manufacturer, 80);
    const model = text(b.model, 120);
    const name = text(b.name, 300) || [manufacturer, model].filter(Boolean).join(' ') || ciClass;
    const cost = b.costAmount === undefined || b.costAmount === null || b.costAmount === '' ? null : Number(b.costAmount);
    if (cost !== null && !(Number.isFinite(cost) && cost >= 0 && cost < 1e12)) throw fail(400, 'Cost: a number (per item).');
    const ownerGroupId = b.ownerGroupId ? Number(b.ownerGroupId) : null;
    if (ownerGroupId && !(await pool.query('SELECT 1 FROM samadhan.groups WHERE id = $1', [ownerGroupId])).rows.length) throw fail(400, 'Owner group: pick one from the list.');
    const row = {
        name, ciClass, status: pick(['In stock', 'Planned'], b.status, 'Status', 'In stock'), criticality: pick(seed.CI_CRITICALITY, b.criticality, 'Criticality', 'Medium'),
        manufacturer, model, purchaseDate: date(b.purchaseDate, 'Purchase date'), warrantyEnd: date(b.warrantyEnd, 'Warranty end'), costAmount: cost,
        vendorName: text(b.vendorName, 160), invoiceNo: text(b.invoiceNo, 80), poNumber: text(b.poNumber, 80), company: text(b.company, 160),
        siteLocation: text(b.siteLocation, 120), costCentre: text(b.costCentre, 60), condition: pick(seed.CI_CONDITIONS, b.condition, 'Condition', 'New'),
        ownerGroupId, notes: text(b.notes, 2000),
    };
    if (row.purchaseDate && row.warrantyEnd && row.warrantyEnd < row.purchaseDate) throw fail(400, 'Warranty end is before the purchase date.');
    const keys = [...Object.keys(row), 'code', 'serialNo'];
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        await lockTags(client);
        const tags = await nextTags(client, ciClass, quantity);
        const out = [];
        for (let i = 0; i < quantity; i++) {
            const values = [...Object.values(row), tags[i], serials[i] ?? null];
            const r = await client.query(`INSERT INTO samadhan.config_items (${keys.map((k) => `"${k}"`).join(', ')}) VALUES (${keys.map((_, j) => `$${j + 1}`).join(', ')}) RETURNING id, code, "serialNo"`, values);
            await history(client, r.rows[0].id, 'received', { invoiceNo: row.invoiceNo, poNumber: row.poNumber, vendor: row.vendorName, serialNo: serials[i] ?? null }, agent?.id);
            out.push(r.rows[0]);
        }
        await client.query('COMMIT');
        return { count: out.length, items: out };
    } catch (e) {
        await client.query('ROLLBACK').catch(() => {});
        throw e;
    } finally {
        client.release();
    }
}

// ---------- handover / return / transfer ----------
function person(b) {
    const employeeEmail = text(b.employeeEmail, 200)?.toLowerCase() ?? null;
    if (employeeEmail && !EMAIL_RE.test(employeeEmail)) throw fail(400, 'Employee email is not valid.');
    const employeeName = text(b.employeeName, 120) || (employeeEmail ? employeeEmail.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : null);
    if (!employeeName || employeeName.length < 2) throw fail(400, "Enter the employee's name (or email).");
    return { employeeName, employeeEmail, employeeCode: text(b.employeeCode, 40), department: text(b.department, 120), company: text(b.company, 160), location: text(b.location, 120) };
}

async function openOf(client, ciId) {
    return (await client.query(`SELECT *, to_char("assignedAt", 'YYYY-MM-DD') AS "assignedOn" FROM samadhan.asset_assignments WHERE "ciId" = $1 AND "returnedAt" IS NULL FOR UPDATE`, [ciId])).rows[0] ?? null;
}

/** Hands an asset to an employee. transfer = the current holder gives it straight to the new one (same date). */
async function assign(ciId, b = {}, agent = null) {
    await needAssets();
    const id = Number(ciId);
    if (!Number.isInteger(id) || id <= 0) throw fail(404, 'Asset not found.');
    const p = person(b);
    const assignedAt = date(b.assignedAt, 'Handover date') ?? todayIst();
    if (assignedAt > addDays(todayIst(), 1)) throw fail(400, 'Handover date cannot be in the future.');
    const expectedReturn = date(b.expectedReturn, 'Expected return');
    if (expectedReturn && expectedReturn < assignedAt) throw fail(400, 'Expected return is before the handover date.');
    const condition = pick(seed.CI_CONDITIONS, b.condition, 'Condition', 'Good');
    const accessories = text(b.accessories, 300);
    const notes = text(b.notes, 1000);
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const ci = (await client.query('SELECT id, code, status FROM samadhan.config_items WHERE id = $1 FOR UPDATE', [id])).rows[0];
        if (!ci) throw fail(404, 'Asset not found.');
        if (['Retired', 'Disposed'].includes(ci.status)) throw fail(400, `${ci.code} is ${ci.status.toLowerCase()} - it cannot be handed over.`);
        const open = await openOf(client, id);
        let from = null;
        if (open) {
            if (!b.transfer) throw fail(409, `${ci.code} is with ${open.employeeName} since ${open.assignedOn}. Use Transfer, or Return it first.`);
            if (assignedAt < open.assignedOn) throw fail(400, `The transfer date is before ${open.employeeName} received it (${open.assignedOn}).`);
            await client.query(`UPDATE samadhan.asset_assignments SET "returnedAt" = $2, "conditionIn" = $3, "returnNotes" = $4, "receivedBy" = $5 WHERE id = $1`,
                [open.id, assignedAt, condition, `Transferred to ${p.employeeName}`, agent?.id ?? null]);
            from = open.employeeName;
        }
        const a = (await client.query(`INSERT INTO samadhan.asset_assignments ("ciId", "employeeName", "employeeEmail", "employeeCode", department, company, location, "assignedAt", "expectedReturn", "conditionOut", accessories, notes, "issuedBy")
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) RETURNING id`,
        [id, p.employeeName, p.employeeEmail, p.employeeCode, p.department, p.company, p.location, assignedAt, expectedReturn, condition, accessories, notes, agent?.id ?? null])).rows[0];
        await client.query(`UPDATE samadhan.config_items SET "assignedName" = $2, "assignedEmail" = $3, "employeeCode" = $4, department = COALESCE($5, department), company = COALESCE($6, company),
            "siteLocation" = COALESCE($7, "siteLocation"), "assignedAt" = $8, condition = $9, accessories = COALESCE($10, accessories), status = 'In use', "updatedAt" = now() WHERE id = $1`,
        [id, p.employeeName, p.employeeEmail, p.employeeCode, p.department, p.company, p.location, assignedAt, condition, accessories]);
        await history(client, id, from ? 'transferred' : 'assigned', { ...(from ? { from } : {}), to: p.employeeName, email: p.employeeEmail, date: assignedAt, condition }, agent?.id);
        await client.query('COMMIT');
        return { assignmentId: a.id, code: ci.code, from };
    } catch (e) {
        await client.query('ROLLBACK').catch(() => {});
        throw e;
    } finally {
        client.release();
    }
}

const RETURN_TO = ['In stock', 'In repair', 'Retired', 'Disposed'];
/** The employee gives the asset back: the open handover is closed and the asset goes to stock (or repair / retired). */
async function giveBack(ciId, b = {}, agent = null) {
    await needAssets();
    const id = Number(ciId);
    if (!Number.isInteger(id) || id <= 0) throw fail(404, 'Asset not found.');
    const returnedAt = date(b.returnedAt, 'Return date') ?? todayIst();
    if (returnedAt > addDays(todayIst(), 1)) throw fail(400, 'Return date cannot be in the future.');
    const condition = pick(seed.CI_CONDITIONS, b.condition, 'Condition', 'Good');
    const toStatus = pick(RETURN_TO, b.toStatus, 'Goes to', ['Damaged', 'Not working'].includes(condition) ? 'In repair' : 'In stock');
    const notes = text(b.notes, 1000);
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const ci = (await client.query('SELECT id, code FROM samadhan.config_items WHERE id = $1 FOR UPDATE', [id])).rows[0];
        if (!ci) throw fail(404, 'Asset not found.');
        const open = await openOf(client, id);
        if (!open) throw fail(400, `${ci.code} is not handed over to anyone.`);
        if (returnedAt < open.assignedOn) throw fail(400, `The return date is before the handover (${open.assignedOn}).`);
        await client.query(`UPDATE samadhan.asset_assignments SET "returnedAt" = $2, "conditionIn" = $3, "returnNotes" = $4, "receivedBy" = $5 WHERE id = $1`, [open.id, returnedAt, condition, notes, agent?.id ?? null]);
        await client.query(`UPDATE samadhan.config_items SET "assignedName" = NULL, "assignedEmail" = NULL, "employeeCode" = NULL, "assignedAt" = NULL, condition = $2, status = $3, "updatedAt" = now() WHERE id = $1`, [id, condition, toStatus]);
        await history(client, id, 'returned', { from: open.employeeName, date: returnedAt, condition, to: toStatus }, agent?.id);
        await client.query('COMMIT');
        return { code: ci.code, status: toStatus };
    } catch (e) {
        await client.query('ROLLBACK').catch(() => {});
        throw e;
    } finally {
        client.release();
    }
}

/**
 * Keeps the handover history in step when the user of an asset is changed through the CMDB form or the Excel import
 * (lib/cmdb.js save): the open handover is closed and, when there is a new user, a new one opened.
 */
async function syncUser(ciId, before, after, agentId) {
    if (!(await hasAssets())) return;
    const key = (x) => `${String(x?.assignedName ?? '').trim().toLowerCase()}|${String(x?.assignedEmail ?? '').trim().toLowerCase()}`;
    if (before && key(before) === key(after)) return;
    const today = todayIst();
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const open = await openOf(client, ciId);
        if (open) {
            await client.query(`UPDATE samadhan.asset_assignments SET "returnedAt" = GREATEST($2::date, "assignedAt"), "returnNotes" = 'User changed in the CMDB', "receivedBy" = $3 WHERE id = $1`, [open.id, today, agentId ?? null]);
        }
        const name = after.assignedName || after.assignedEmail;
        if (name) {
            const at = after.assignedAt instanceof Date ? after.assignedAt.toISOString().slice(0, 10) : (after.assignedAt || today);
            await client.query(`INSERT INTO samadhan.asset_assignments ("ciId", "employeeName", "employeeEmail", "employeeCode", department, company, location, "assignedAt", "conditionOut", notes, "issuedBy")
                VALUES ($1, $2, $3, $4, $5, $6, $7, GREATEST($8::date, COALESCE((SELECT max("returnedAt") FROM samadhan.asset_assignments WHERE "ciId" = $1), $8::date)), $9, 'Recorded from the CMDB form / import', $10)`,
            [ciId, name, after.assignedEmail || null, after.employeeCode || null, after.department || null, after.company || null, after.siteLocation || null, at, after.condition || null, agentId ?? null]);
            await client.query(`UPDATE samadhan.config_items SET "assignedAt" = COALESCE("assignedAt", $2::date) WHERE id = $1`, [ciId, at]);
        } else {
            await client.query('UPDATE samadhan.config_items SET "assignedAt" = NULL WHERE id = $1', [ciId]);
        }
        await client.query('COMMIT');
    } catch (e) {
        await client.query('ROLLBACK').catch(() => {});
        throw e;
    } finally {
        client.release();
    }
}

// ---------- visibility ----------
const like = (v) => `%${String(v).trim().slice(0, 100).replace(/[%_\\]/g, '\\$&')}%`;
const ASSIGNMENT_COLS = `a.id, a."ciId", a."employeeName", a."employeeEmail", a."employeeCode", a.department, a.company, a.location,
    to_char(a."assignedAt", 'YYYY-MM-DD') AS "assignedAt", to_char(a."expectedReturn", 'YYYY-MM-DD') AS "expectedReturn", to_char(a."returnedAt", 'YYYY-MM-DD') AS "returnedAt",
    a."conditionOut", a."conditionIn", a.accessories, a.notes, a."returnNotes", a."acknowledgedAt", ib.name AS "issuedByName", rb.name AS "receivedByName"`;
const ASSET_COLS = `c.code, c.name, c."ciClass", c.status, c.manufacturer, c.model, c."serialNo", c."costAmount"`;

/** Handovers of one asset, newest first. */
async function assignmentsOf(ciId) {
    if (!(await hasAssets())) return null;
    return (await pool.query(`SELECT ${ASSIGNMENT_COLS} FROM samadhan.asset_assignments a LEFT JOIN samadhan.agents ib ON ib.id = a."issuedBy" LEFT JOIN samadhan.agents rb ON rb.id = a."receivedBy"
        WHERE a."ciId" = $1 ORDER BY a."assignedAt" DESC, a.id DESC LIMIT 200`, [ciId])).rows;
}

/** Who has what: one row per employee holding assets now. Filters: q (name, email, code), department, company. */
async function people(f = {}) {
    await needAssets();
    const where = ['a."returnedAt" IS NULL'];
    const params = [];
    const p = (v) => { params.push(v); return `$${params.length}`; };
    if (f.q) { const l = p(like(f.q)); where.push(`(a."employeeName" ILIKE ${l} OR a."employeeEmail" ILIKE ${l} OR a."employeeCode" ILIKE ${l})`); }
    if (f.department) where.push(`a.department = ${p(String(f.department).slice(0, 120))}`);
    if (f.company) where.push(`a.company = ${p(String(f.company).slice(0, 160))}`);
    const rows = (await pool.query(`SELECT lower(COALESCE(a."employeeEmail", a."employeeName")) AS key, max(a."employeeName") AS name, max(a."employeeEmail") AS email,
            max(a."employeeCode") AS "employeeCode", max(a.department) AS department, max(a.company) AS company, count(*)::int AS assets,
            to_char(min(a."assignedAt"), 'YYYY-MM-DD') AS since, count(*) FILTER (WHERE a."acknowledgedAt" IS NULL)::int AS unacknowledged,
            count(*) FILTER (WHERE a."expectedReturn" < ${TODAY})::int AS overdue, COALESCE(sum(c."costAmount"), 0)::float AS value,
            string_agg(c."ciClass" || ': ' || c.code, ', ' ORDER BY c."ciClass", c.code) AS items
        FROM samadhan.asset_assignments a JOIN samadhan.config_items c ON c.id = a."ciId"
        WHERE ${where.join(' AND ')} GROUP BY 1 ORDER BY count(*) DESC, max(a."employeeName") LIMIT 2000`, params)).rows;
    const lists = (await pool.query(`SELECT array_remove(array_agg(DISTINCT department), NULL) AS departments, array_remove(array_agg(DISTINCT company), NULL) AS companies
        FROM samadhan.asset_assignments WHERE "returnedAt" IS NULL`)).rows[0];
    return { items: rows, departments: (lists.departments ?? []).sort(), companies: (lists.companies ?? []).sort() };
}

/** One employee (by email, else name / code): assets now and every handover before (leaver clearance). */
async function personAssets(key) {
    await needAssets();
    const k = String(key ?? '').trim().toLowerCase().slice(0, 200);
    if (k.length < 2) throw fail(400, 'Pick an employee.');
    const rows = (await pool.query(`SELECT ${ASSIGNMENT_COLS}, ${ASSET_COLS} FROM samadhan.asset_assignments a JOIN samadhan.config_items c ON c.id = a."ciId"
        LEFT JOIN samadhan.agents ib ON ib.id = a."issuedBy" LEFT JOIN samadhan.agents rb ON rb.id = a."receivedBy"
        WHERE lower(a."employeeEmail") = $1 OR (a."employeeEmail" IS NULL AND lower(a."employeeName") = $1) OR lower(a."employeeCode") = $1
        ORDER BY (a."returnedAt" IS NULL) DESC, a."assignedAt" DESC LIMIT 500`, [k])).rows;
    if (!rows.length) throw fail(404, 'No assets recorded for this employee.');
    const current = rows.filter((r) => !r.returnedAt);
    return { name: rows[0].employeeName, email: rows[0].employeeEmail, employeeCode: rows.find((r) => r.employeeCode)?.employeeCode ?? null,
        department: current[0]?.department ?? rows[0].department, company: current[0]?.company ?? rows[0].company,
        current, past: rows.filter((r) => r.returnedAt), clearance: current.length === 0 ? 'clear' : 'pending' };
}

/** Summary for management: totals and value, by class / department / company / site / age, data-quality checks. */
async function summary() {
    await needAssets();
    const issued = seed.ISSUED_CLASSES;
    const q = (sql, params = []) => pool.query(sql, params).then((r) => r.rows);
    const [totals, byClass, byDepartment, byCompany, bySite, age, quality, recent] = await Promise.all([
        q(`SELECT count(*)::int AS total, count(*) FILTER (WHERE status = 'In stock')::int AS "inStock", count(*) FILTER (WHERE status = 'In use')::int AS "inUse",
                count(*) FILTER (WHERE status = 'In repair')::int AS "inRepair", count(*) FILTER (WHERE status IN ('Retired', 'Disposed'))::int AS retired,
                count(*) FILTER (WHERE "assignedName" IS NOT NULL OR "assignedEmail" IS NOT NULL)::int AS assigned,
                COALESCE(sum("costAmount") FILTER (WHERE status <> 'Disposed'), 0)::float AS value,
                (SELECT count(DISTINCT lower(COALESCE("employeeEmail", "employeeName")))::int FROM samadhan.asset_assignments WHERE "returnedAt" IS NULL) AS people
            FROM samadhan.config_items`),
        q(`SELECT "ciClass", count(*)::int AS total, count(*) FILTER (WHERE status = 'In stock')::int AS "inStock", count(*) FILTER (WHERE status = 'In use')::int AS "inUse",
                count(*) FILTER (WHERE status = 'In repair')::int AS "inRepair", count(*) FILTER (WHERE status IN ('Retired', 'Disposed'))::int AS retired,
                COALESCE(sum("costAmount") FILTER (WHERE status <> 'Disposed'), 0)::float AS value
            FROM samadhan.config_items GROUP BY 1 ORDER BY 2 DESC`),
        q(`SELECT COALESCE(a.department, '(not set)') AS department, COALESCE(a.company, '') AS company, count(*)::int AS assets,
                count(DISTINCT lower(COALESCE(a."employeeEmail", a."employeeName")))::int AS people, COALESCE(sum(c."costAmount"), 0)::float AS value
            FROM samadhan.asset_assignments a JOIN samadhan.config_items c ON c.id = a."ciId" WHERE a."returnedAt" IS NULL GROUP BY 1, 2 ORDER BY 3 DESC LIMIT 200`),
        q(`SELECT COALESCE(company, '(not set)') AS company, count(*)::int AS total, count(*) FILTER (WHERE status = 'In use')::int AS "inUse",
                count(*) FILTER (WHERE status = 'In stock')::int AS "inStock", COALESCE(sum("costAmount") FILTER (WHERE status <> 'Disposed'), 0)::float AS value
            FROM samadhan.config_items GROUP BY 1 ORDER BY 2 DESC LIMIT 200`),
        q(`SELECT COALESCE("siteLocation", '(not set)') AS site, count(*)::int AS total, count(*) FILTER (WHERE status = 'In use')::int AS "inUse",
                count(*) FILTER (WHERE status = 'In stock')::int AS "inStock" FROM samadhan.config_items GROUP BY 1 ORDER BY 2 DESC LIMIT 200`),
        q(`SELECT CASE WHEN "purchaseDate" IS NULL THEN 'Purchase date not set' WHEN "purchaseDate" > ${TODAY} - interval '1 year' THEN 'Under 1 year'
                    WHEN "purchaseDate" > ${TODAY} - interval '3 years' THEN '1 - 3 years' WHEN "purchaseDate" > ${TODAY} - interval '5 years' THEN '3 - 5 years' ELSE 'Over 5 years' END AS bucket,
                count(*)::int AS assets FROM samadhan.config_items WHERE "ciClass" = ANY($1::text[]) AND status NOT IN ('Retired', 'Disposed') GROUP BY 1`, [issued]),
        q(`SELECT
                (SELECT count(*)::int FROM samadhan.config_items WHERE status = 'In use' AND "assignedName" IS NULL AND "assignedEmail" IS NULL AND "ciClass" = ANY($1::text[])) AS "inUseNoUser",
                (SELECT count(*)::int FROM samadhan.config_items WHERE ("assignedName" IS NOT NULL OR "assignedEmail" IS NOT NULL) AND status <> 'In use') AS "userNotInUse",
                (SELECT count(*)::int FROM samadhan.config_items WHERE "serialNo" IS NULL AND "ciClass" = ANY($1::text[]) AND status <> 'Disposed') AS "noSerial",
                (SELECT count(*)::int FROM (SELECT lower("serialNo") FROM samadhan.config_items WHERE "serialNo" IS NOT NULL GROUP BY 1 HAVING count(*) > 1) d) AS "duplicateSerials",
                (SELECT count(*)::int FROM samadhan.config_items WHERE "warrantyEnd" BETWEEN ${TODAY} AND ${TODAY} + 90 AND status NOT IN ('Retired', 'Disposed')) AS "warranty90",
                (SELECT count(*)::int FROM samadhan.config_items WHERE "warrantyEnd" < ${TODAY} AND status IN ('In use', 'In stock')) AS "outOfWarranty",
                (SELECT count(*)::int FROM samadhan.asset_assignments WHERE "returnedAt" IS NULL AND "expectedReturn" < ${TODAY}) AS "overdueReturns",
                (SELECT count(*)::int FROM samadhan.asset_assignments WHERE "returnedAt" IS NULL AND "acknowledgedAt" IS NULL) AS unacknowledged`, [issued]),
        q(`SELECT ${ASSIGNMENT_COLS}, ${ASSET_COLS} FROM samadhan.asset_assignments a JOIN samadhan.config_items c ON c.id = a."ciId"
                LEFT JOIN samadhan.agents ib ON ib.id = a."issuedBy" LEFT JOIN samadhan.agents rb ON rb.id = a."receivedBy"
            ORDER BY GREATEST(a."assignedAt", COALESCE(a."returnedAt", a."assignedAt")) DESC, a.id DESC LIMIT 15`),
    ]);
    return { totals: totals[0], byClass, byDepartment, byCompany, bySite, age, quality: quality[0], recent };
}

/** The handover register: every handover or return in a date range (max 400 days). */
async function handovers(f = {}) {
    await needAssets();
    const to = date(f.to, 'To') ?? todayIst();
    const from = date(f.from, 'From') ?? addDays(to, -30);
    if (from > to || (new Date(to) - new Date(from)) / 86400000 > 400) throw fail(400, 'Pick a range of up to 400 days.');
    const params = [from, to];
    let extra = '';
    if (f.q) { params.push(like(f.q)); extra = ` AND (a."employeeName" ILIKE $3 OR a."employeeEmail" ILIKE $3 OR a."employeeCode" ILIKE $3 OR c.code ILIKE $3 OR c."serialNo" ILIKE $3)`; }
    const rows = (await pool.query(`SELECT ${ASSIGNMENT_COLS}, ${ASSET_COLS} FROM samadhan.asset_assignments a JOIN samadhan.config_items c ON c.id = a."ciId"
        LEFT JOIN samadhan.agents ib ON ib.id = a."issuedBy" LEFT JOIN samadhan.agents rb ON rb.id = a."receivedBy"
        WHERE ((a."assignedAt" BETWEEN $1 AND $2) OR (a."returnedAt" BETWEEN $1 AND $2))${extra}
        ORDER BY a."assignedAt" DESC, a.id DESC LIMIT 5000`, params)).rows;
    return { from, to, items: rows };
}

// ---------- self-service: my assets ----------
async function mine(email) {
    if (!(await hasAssets())) return { items: [], past: [], ready: false };
    const rows = (await pool.query(`SELECT a.id, a."ciId", to_char(a."assignedAt", 'YYYY-MM-DD') AS "assignedAt", to_char(a."expectedReturn", 'YYYY-MM-DD') AS "expectedReturn",
            to_char(a."returnedAt", 'YYYY-MM-DD') AS "returnedAt", a."conditionOut", a.accessories, a."acknowledgedAt",
            c.code, c.name, c."ciClass", c.manufacturer, c.model, c."serialNo", to_char(c."warrantyEnd", 'YYYY-MM-DD') AS "warrantyEnd"
        FROM samadhan.asset_assignments a JOIN samadhan.config_items c ON c.id = a."ciId"
        WHERE lower(a."employeeEmail") = $1 ORDER BY (a."returnedAt" IS NULL) DESC, a."assignedAt" DESC LIMIT 100`, [String(email).toLowerCase()])).rows;
    return { items: rows.filter((r) => !r.returnedAt), past: rows.filter((r) => r.returnedAt).slice(0, 20), ready: true };
}

/** The employee confirms they received the asset (their own open handover only). */
async function acknowledge(email, assignmentId) {
    await needAssets();
    if (!/^[1-9][0-9]{0,9}$/.test(String(assignmentId))) throw fail(404, 'Not found.');
    const r = await pool.query(`UPDATE samadhan.asset_assignments SET "acknowledgedAt" = now() WHERE id = $1 AND lower("employeeEmail") = $2 AND "returnedAt" IS NULL AND "acknowledgedAt" IS NULL
        RETURNING "ciId"`, [Number(assignmentId), String(email).toLowerCase()]);
    if (!r.rows.length) {
        const mineAny = (await pool.query(`SELECT "acknowledgedAt" FROM samadhan.asset_assignments WHERE id = $1 AND lower("employeeEmail") = $2 AND "returnedAt" IS NULL`, [Number(assignmentId), String(email).toLowerCase()])).rows[0];
        if (mineAny?.acknowledgedAt) return { already: true };
        throw fail(404, 'Not found.');
    }
    await history(pool, r.rows[0].ciId, 'acknowledged', { by: email }, null);
    return { already: false };
}

/** The employee's open handover of this asset (for "report a problem" from self-service). */
async function myOpenAsset(email, ciId) {
    if (!(await hasAssets()) || !/^[1-9][0-9]{0,9}$/.test(String(ciId))) return null;
    return (await pool.query(`SELECT c.id, c.code, c.name, c."serialNo" FROM samadhan.asset_assignments a JOIN samadhan.config_items c ON c.id = a."ciId"
        WHERE a."ciId" = $1 AND lower(a."employeeEmail") = $2 AND a."returnedAt" IS NULL`, [Number(ciId), String(email).toLowerCase()])).rows[0] ?? null;
}

module.exports = {
    RETURN_TO, acknowledge, assign, assignmentsOf, generateTag, giveBack, handovers, hasAssets, mine, needAssets, myOpenAsset, people, personAssets, receive,
    setTagPrefix, summary, syncUser, tagPrefix,
};
