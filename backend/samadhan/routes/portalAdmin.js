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

router.get('/portal-admin', wrap(async (req, res) => {
    const ready = await pa.ready();
    const [enabled, emailCode, stats, list] = await Promise.all([
        setting('portal.enabled'),
        setting('portal.emailCode'),
        pool.query(`SELECT count(*)::int AS total, count(*) FILTER (WHERE NOT s."isResolved")::int AS open,
                           count(*) FILTER (WHERE t."createdAt" >= now() - interval '7 days')::int AS week
                    FROM samadhan.tickets t JOIN samadhan.ticket_statuses s ON s.id = t."statusId"
                    WHERE t.source = 'Portal' AND t."deletedAt" IS NULL AND t."createdAt" >= now() - interval '30 days'`),
        ready ? pool.query(`SELECT id, kind, value, company, note, active, "validTo", "createdBy", "createdAt" FROM samadhan.portal_access ORDER BY company NULLS LAST, value LIMIT 2000`) : { rows: [] },
    ]);
    res.json({
        success: true,
        enabled: enabled !== false,
        access: await pa.mode(),
        accessAvailable: ready,
        emailCode: require('../constants').MAIL_ENABLED && emailCode !== false,
        stats: stats.rows[0],
        list: list.rows,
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
    const e = pa.cleanEntry(req.body ?? {}, true);
    const n = (await pool.query('SELECT count(*)::int AS n FROM samadhan.portal_access')).rows[0].n;
    if (n >= 2000) throw fail(400, 'The approved list is full (2,000 entries) - use company domains instead of single addresses.');
    const r = await pool.query(
        `INSERT INTO samadhan.portal_access (kind, value, company, note, "validTo", "createdBy") VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (kind, value) DO NOTHING RETURNING id`,
        [e.kind, e.value, e.company ?? null, e.note ?? null, e.validTo ?? null, req.verifiedEmail]);
    if (!r.rowCount) throw fail(409, `${e.value} is already on the list.`);
    await audit(req.verifiedEmail, 'portal_access_added', { kind: e.kind, value: e.value, validTo: e.validTo ?? null });
    res.status(201).json({ success: true, id: r.rows[0].id });
}));

router.patch('/portal-admin/access/:aid', wrap(async (req, res) => {
    const id = aid(req.params.aid);
    if (!id || !(await pa.ready())) throw fail(404, 'Not found.');
    const e = pa.cleanEntry(req.body ?? {}, false);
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
