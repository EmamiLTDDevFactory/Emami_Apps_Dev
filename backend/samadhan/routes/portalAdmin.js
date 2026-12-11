'use strict';
const express = require('express');
const { pool } = require('../db/pool');
const { audit, fail, setting, wrap } = require('../lib/util');
const pa = require('../lib/portalAccess');

/*
   Public portal screen for the service desk (2026-12-06): is the portal open, who outside Emami may use it (approved
   list of email addresses / partner domains, with an expiry), and what came in through it. Viewing needs
   screen.portal, every change portal.manage (both Supervisor and up by default; an Admin can give or take them per
   person in Access control). Every change is in the audit log.
*/
const router = express.Router();

const aid = (v) => (/^[1-9][0-9]{0,9}$/.test(String(v)) ? Number(v) : 0);

// List: server-side search / filter / pages (the list holds thousands of distributor MRs). ?q= &type= &status= &page=
// &all=1 (Excel export, up to 50,000 rows).
router.get('/portal-admin', wrap(async (req, res) => {
    const ready = await pa.ready();
    const details = ready && (await pa.hasDetails());
    const where = [];
    const args = [];
    const q = String(req.query.q || '').trim().toLowerCase().slice(0, 100);
    if (q) {
        const BS = String.fromCharCode(92); // backslash: LIKE's escape character
        args.push(`%${q.split('').map((c) => (c === '%' || c === '_' || c === BS ? BS + c : c)).join('')}%`); // wildcards typed by the user are literal
        where.push(`(value LIKE $${args.length} OR lower(COALESCE(company, '')) LIKE $${args.length}${details ? ` OR lower(COALESCE("personName", '')) LIKE $${args.length} OR lower(COALESCE("distributorCode", '')) LIKE $${args.length} OR COALESCE(mobile, '') LIKE $${args.length}` : ''})`);
    }
    if (details && pa.TYPES.includes(req.query.type)) { args.push(req.query.type); where.push(`"partnerType" = $${args.length}`); }
    const live = `active AND ("validTo" IS NULL OR "validTo" >= (now() AT TIME ZONE 'Asia/Kolkata')::date)`;
    if (req.query.status === 'active') where.push(live);
    if (req.query.status === 'inactive') where.push(`NOT (${live})`);
    const w = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const all = req.query.all === '1';
    const size = all ? pa.MAX_LIST : 100;
    const page = Math.max(1, Math.min(1000, Number.parseInt(req.query.page, 10) || 1));
    const cols = `id, kind, value, company, note, active, "validTo", "createdBy", "createdAt"${details ? ', "partnerType", "personName", mobile, "distributorCode"' : ''}`;
    const [enabled, emailCode, stats, list, counts, byType] = await Promise.all([
        setting('portal.enabled'),
        setting('portal.emailCode'),
        pool.query(`SELECT count(*)::int AS total, count(*) FILTER (WHERE NOT s."isResolved")::int AS open,
                           count(*) FILTER (WHERE t."createdAt" >= now() - interval '7 days')::int AS week
                    FROM samadhan.tickets t JOIN samadhan.ticket_statuses s ON s.id = t."statusId"
                    WHERE t.source = 'Portal' AND t."deletedAt" IS NULL AND t."createdAt" >= now() - interval '30 days'`),
        ready ? pool.query(`SELECT ${cols}, count(*) OVER ()::int AS "matchCount" FROM samadhan.portal_access ${w}
                            ORDER BY ${details ? '"partnerType", ' : ''}company NULLS LAST, value LIMIT ${size} OFFSET ${(page - 1) * size}`, args) : { rows: [] },
        ready ? pool.query(`SELECT count(*)::int AS total, count(*) FILTER (WHERE ${live})::int AS active FROM samadhan.portal_access`) : { rows: [{ total: 0, active: 0 }] },
        details ? pool.query('SELECT "partnerType" AS t, count(*)::int AS n FROM samadhan.portal_access GROUP BY 1') : { rows: [] },
    ]);
    res.json({
        success: true,
        enabled: enabled !== false,
        access: await pa.mode(),
        accessAvailable: ready,
        details,
        types: pa.TYPES,
        emailCode: require('../constants').MAIL_ENABLED && emailCode !== false,
        stats: stats.rows[0],
        partners: { ...counts.rows[0], byType: Object.fromEntries(byType.rows.filter((r) => r.t).map((r) => [r.t, r.n])) },
        matches: list.rows[0]?.matchCount ?? 0,
        page,
        pageSize: size,
        list: list.rows.map(({ matchCount, ...r }) => r),
    });
}));

router.put('/portal-admin/settings', wrap(async (req, res) => {
    const b = req.body ?? {};
    const updates = [];
    if (b.enabled !== undefined) updates.push(['portal.enabled', b.enabled === true]);
    if (b.access !== undefined) {
        if (!pa.MODES.includes(b.access)) throw fail(400, 'Access must be open or approved.');
        if (!(await pa.ready())) throw fail(400, 'The approved list is not set up on this database yet.');
        updates.push(['portal.access', b.access]);
    }
    if (!updates.length) throw fail(400, 'Nothing to change.');
    for (const [k, v] of updates) {
        await pool.query('INSERT INTO samadhan.settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value', [k, JSON.stringify(v)]);
    }
    require('../lib/config').clearConfigCache();
    await audit(req.verifiedEmail, 'portal_settings', Object.fromEntries(updates));
    res.json({ success: true });
}));

router.post('/portal-admin/access', wrap(async (req, res) => {
    if (!(await pa.ready())) throw fail(400, 'The approved list is not set up on this database yet.');
    const e = await pa.forDb(pa.cleanEntry({ partnerType: (req.body ?? {}).kind === 'email' ? 'Distributor MR' : 'Partner', ...(req.body ?? {}) }, true));
    const n = (await pool.query('SELECT count(*)::int AS n FROM samadhan.portal_access')).rows[0].n;
    if (n >= pa.MAX_LIST) throw fail(400, `The approved list is full (${pa.MAX_LIST.toLocaleString('en-IN')} entries).`);
    // Fixed column list from cleanEntry; values are bound parameters.
    const cols = Object.keys(e).filter((c) => e[c] !== undefined);
    const r = await pool.query(
        `INSERT INTO samadhan.portal_access (${cols.map((c) => `"${c}"`).join(', ')}, "createdBy") VALUES (${cols.map((_, i) => `$${i + 1}`).join(', ')}, $${cols.length + 1})
         ON CONFLICT (kind, value) DO NOTHING RETURNING id`,
        [...cols.map((c) => e[c]), req.verifiedEmail]);
    if (!r.rowCount) throw fail(409, `${e.value} is already on the list.`);
    await audit(req.verifiedEmail, 'portal_access_added', { kind: e.kind, value: e.value, type: e.partnerType ?? null, validTo: e.validTo ?? null });
    res.status(201).json({ success: true, id: r.rows[0].id });
}));

// Bulk register from Excel (distributor MRs): dryRun first, then the real run; one transaction.
router.post('/portal-admin/import', wrap(async (req, res) => {
    const b = req.body ?? {};
    const out = await pa.importRows(b.rows, b.dryRun !== false, req.verifiedEmail);
    if (!out.dryRun) await audit(req.verifiedEmail, 'portal_access_imported', { added: out.added, updated: out.updated, errors: out.errors.length });
    res.json({ success: true, ...out, errors: out.errors.slice(0, 500), errorCount: out.errors.length });
}));

router.patch('/portal-admin/access/:aid', wrap(async (req, res) => {
    const id = aid(req.params.aid);
    if (!id || !(await pa.ready())) throw fail(404, 'Not found.');
    const e = await pa.forDb(pa.cleanEntry(req.body ?? {}, false));
    const cols = Object.keys(e);
    if (!cols.length) throw fail(400, 'Nothing to change.');
    // Column names come from cleanEntry's fixed list only; every value is a bound parameter.
    const set = cols.map((c, i) => `"${c}" = $${i + 2}`).join(', ');
    const r = await pool.query(`UPDATE samadhan.portal_access SET ${set}, "updatedAt" = now() WHERE id = $1 RETURNING value`, [id, ...cols.map((c) => e[c])]);
    if (!r.rowCount) throw fail(404, 'Not found.');
    await audit(req.verifiedEmail, 'portal_access_changed', { value: r.rows[0].value, ...e });
    res.json({ success: true });
}));

router.delete('/portal-admin/access/:aid', wrap(async (req, res) => {
    const id = aid(req.params.aid);
    if (!id || !(await pa.ready())) throw fail(404, 'Not found.');
    const r = await pool.query('DELETE FROM samadhan.portal_access WHERE id = $1 RETURNING value', [id]);
    if (!r.rowCount) throw fail(404, 'Not found.');
    await audit(req.verifiedEmail, 'portal_access_removed', { value: r.rows[0].value });
    res.json({ success: true });
}));

module.exports = router;
