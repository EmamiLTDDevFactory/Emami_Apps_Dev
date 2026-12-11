'use strict';
const express = require('express');
const { pool } = require('../db/pool');
const { AGENT_EMAIL_TEMPLATES, AGENT_STATUSES, BELL_EVENTS, CALL_MODES, CALL_OUTCOMES, MAIL_ENABLED, MAIL_INGEST, MAIL_TEST_TO, PRIORITIES, SEVERITIES } = require('../constants');
const { bellConfig } = require('../lib/bell');
const { DEFAULTS, sources, uiOptions } = require('../lib/config');
const { VIEW_IDS, scopeSql } = require('../lib/ticketQuery');
const { deleteCanned, saveCanned } = require('../lib/canned');
const { fail, setting, wrap } = require('../lib/util');
const { whatsappReady } = require('../lib/whatsapp');

const router = express.Router();

// ---------- Routes: me & reference data ----------

router.get('/me', wrap(async (req, res) => {
    const [prefs, bell] = await Promise.all([pool.query('SELECT prefs FROM samadhan.agents WHERE id = $1', [req.agent.id]), bellConfig()]);
    res.json({
        success: true, me: req.agent, agentStatuses: AGENT_STATUSES, mailEnabled: MAIL_ENABLED, mailMode: !MAIL_ENABLED ? 'off' : MAIL_INGEST ? 'on' : 'send-only', mailTest: !!(MAIL_ENABLED && MAIL_TEST_TO), whatsappEnabled: whatsappReady(),
        prefs: prefs.rows[0]?.prefs ?? {}, bellEvents: bell.events, bellAudience: bell.audience,
        // v7: effective permission keys and data scope (middleware/permission.js); the frontend's can() reads these.
        permissions: [...req.permissions].sort(), scope: req.scope,
        // v7 attachments: on / off for this server, and the limits the upload boxes enforce before sending.
        attachments: { ...require('../lib/storage').storageInfo(), limits: await require('../lib/attachments').limits() },
    });
}));

// Dashboard widgets an agent can show, hide and reorder (the default set and order is in Admin > General).
const WIDGETS = DEFAULTS['dashboard.widgets'];

/**
 * The agent's own settings; only the keys sent are changed. bellMuted: bell events to hide; emailMuted: agent email /
 * hub-inbox notifications to skip; listView / pageSize: the ticket list's start view and size; dashboardWidgets: which
 * dashboard widgets to show, in order (null = the Admin default); defaultVariants: { report: <variant id> | null }.
 */
router.put('/me/preferences', wrap(async (req, res) => {
    const b = req.body ?? {};
    const patch = {};
    const pickList = (v, allowed) => (Array.isArray(v) ? [...new Set(v.filter((e) => allowed.includes(e)))] : []);
    if (b.bellMuted !== undefined) patch.bellMuted = pickList(b.bellMuted, BELL_EVENTS);
    if (b.emailMuted !== undefined) patch.emailMuted = pickList(b.emailMuted, AGENT_EMAIL_TEMPLATES);
    if (b.listView !== undefined) {
        if (b.listView !== null && b.listView !== '' && !VIEW_IDS.includes(b.listView)) throw fail(400, 'Unknown view.');
        patch.listView = b.listView ?? null;
    }
    if (b.pageSize !== undefined) {
        if (b.pageSize !== null && ![25, 50, 100].includes(Number(b.pageSize))) throw fail(400, 'Page size must be 25, 50 or 100.');
        patch.pageSize = b.pageSize === null ? null : Number(b.pageSize);
    }
    if (b.dashboardWidgets !== undefined) patch.dashboardWidgets = b.dashboardWidgets === null ? null : pickList(b.dashboardWidgets, WIDGETS);
    if (b.defaultVariants !== undefined) {
        const report = b.defaultVariants?.report == null ? null : Number(b.defaultVariants.report);
        if (report !== null) {
            const ok = await pool.query('SELECT 1 FROM samadhan.variants WHERE id = $1 AND kind = $2 AND ("ownerAgentId" = $3 OR shared)', [report, 'report', req.agent.id]);
            if (!ok.rows.length) throw fail(404, 'Variant not found.');
        }
        patch.defaultVariants = { report };
    }
    // v7 Phase 3: the workspace switcher ('' = All) and the recently used applications (New ticket).
    if (b.workspace !== undefined) {
        if (b.workspace !== null && b.workspace !== '' && !/^[A-Z][A-Z0-9_]{1,19}$/.test(String(b.workspace))) throw fail(400, 'Unknown workspace.');
        patch.workspace = b.workspace || null;
    }
    if (b.recentApps !== undefined) patch.recentApps = (Array.isArray(b.recentApps) ? b.recentApps : []).map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 8);
    // 2026-12-03 navigation: favourite screens (shown in the top row) and the last tickets opened ("Go to" menu).
    if (b.favScreens !== undefined) {
        patch.favScreens = [...new Set((Array.isArray(b.favScreens) ? b.favScreens : []).map(String).filter((s) => /^[a-z]{2,20}$/.test(s)))].slice(0, 12);
    }
    if (b.recentTickets !== undefined) {
        const seen = new Set();
        patch.recentTickets = (Array.isArray(b.recentTickets) ? b.recentTickets : [])
            .map((r) => ({ id: Number(r?.id), s: String(r?.s ?? '').slice(0, 100) }))
            .filter((r) => Number.isInteger(r.id) && r.id > 0 && r.id <= 2147483647 && !seen.has(r.id) && seen.add(r.id))
            .slice(0, 10);
    }
    const { rows } = await pool.query('UPDATE samadhan.agents SET prefs = prefs || $2::jsonb WHERE id = $1 RETURNING prefs', [req.agent.id, JSON.stringify(patch)]);
    res.json({ success: true, prefs: rows[0].prefs });
}));

// ---------- In-app bell ----------

/** The agent's bell. Filters: unread=1, events=a,b (comma separated), before=<id> for the next page (30 at a time). */
router.get('/notifications', wrap(async (req, res) => {
    const where = ['n."agentId" = $1'];
    const params = [req.agent.id];
    // v7 data scope: bell entries about tickets outside the person's scope are not shown (nothing changes for scope 'all').
    const scoped = scopeSql(req.scope, req.agent.id);
    const inScope = scoped ? ` AND EXISTS (SELECT 1 FROM samadhan.tickets t WHERE t.id = n."ticketId" AND ${scoped})` : '';
    if (scoped) where.push(inScope.slice(5));
    if (req.query.unread === '1') where.push('n."readAt" IS NULL');
    const events = String(req.query.events || '').split(',').filter((e) => BELL_EVENTS.includes(e));
    if (events.length) { params.push(events); where.push(`n.event = ANY($${params.length}::text[])`); }
    if (Number(req.query.before) > 0) { params.push(Number(req.query.before)); where.push(`n.id < $${params.length}`); }
    const [items, unread, byEvent] = await Promise.all([
        pool.query(
            `SELECT n.id, n."ticketId", n.event, n.title, n.body, n."createdAt", n."readAt" FROM samadhan.notifications n
             WHERE ${where.join(' AND ')} ORDER BY n.id DESC LIMIT 31`,
            params,
        ),
        pool.query(`SELECT count(*)::int AS n FROM samadhan.notifications n WHERE n."agentId" = $1 AND n."readAt" IS NULL${inScope}`, [req.agent.id]),
        pool.query(`SELECT n.event, count(*)::int AS n FROM samadhan.notifications n WHERE n."agentId" = $1 AND n."readAt" IS NULL${inScope} GROUP BY n.event`, [req.agent.id]),
    ]);
    res.json({
        success: true, items: items.rows.slice(0, 30), more: items.rows.length > 30, unread: unread.rows[0].n,
        unreadByEvent: Object.fromEntries(byEvent.rows.map((r) => [r.event, r.n])),
    });
}));

/** Removes the agent's notifications that are already read (the bell keeps 30 days anyway). */
router.post('/notifications/clear', wrap(async (req, res) => {
    const { rowCount } = await pool.query('DELETE FROM samadhan.notifications WHERE "agentId" = $1 AND "readAt" IS NOT NULL', [req.agent.id]);
    res.json({ success: true, cleared: rowCount });
}));

/** Body: { ids: number[] } or { all: true }. Only the caller's own notifications. */
router.post('/notifications/read', wrap(async (req, res) => {
    const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(Number).filter(Number.isInteger).slice(0, 200) : [];
    if (req.body?.all === true) await pool.query('UPDATE samadhan.notifications SET "readAt" = now() WHERE "agentId" = $1 AND "readAt" IS NULL', [req.agent.id]);
    else if (ids.length) await pool.query('UPDATE samadhan.notifications SET "readAt" = now() WHERE "agentId" = $1 AND id = ANY($2::int[]) AND "readAt" IS NULL', [req.agent.id, ids]);
    res.json({ success: true });
}));

// ---------- Personal canned responses (private to the agent) ----------

router.post('/me/canned', wrap(async (req, res) => {
    await saveCanned(req.body ?? {}, req.agent.id);
    res.json({ success: true });
}));

router.delete('/me/canned/:id', wrap(async (req, res) => {
    await deleteCanned(req.params.id, req.agent.id);
    res.json({ success: true });
}));

/** Existing requesters, for logging a ticket on someone's behalf. */
router.get('/contacts/search', wrap(async (req, res) => {
    const term = String(req.query.q || '').trim().slice(0, 100);
    if (term.length < 2) return res.json({ success: true, items: [] });
    const { rows } = await pool.query(
        `SELECT id, name, email, phone, mobile FROM samadhan.contacts
         WHERE "anonymizedAt" IS NULL AND (email ILIKE $1 OR name ILIKE $1 OR mobile ILIKE $1 OR phone ILIKE $1)
         ORDER BY (email ILIKE $2) DESC, name LIMIT 8`,
        [`%${term.replace(/[%_\\]/g, '\\$&')}%`, `${term.replace(/[%_\\]/g, '\\$&')}%`],
    );
    res.json({ success: true, items: rows });
}));

router.patch('/me/availability', wrap(async (req, res) => {
    const availability = String(req.body?.availability || '');
    if (!AGENT_STATUSES[availability]) throw fail(400, 'Unknown status.');
    await pool.query('UPDATE samadhan.agents SET availability = $2 WHERE id = $1', [req.agent.id, availability]);
    res.json({ success: true, availability });
}));

/**
 * Fields and the category tree for one workspace (v7 Phase 3). Secondary Sales sees the shared choices plus its own,
 * exactly as before. Another workspace sees its own choices for a field when it has any, else the shared ones, and
 * its field_workspaces settings (label, required, visible, position, section, help).
 */
function fieldsFor(defs, choices, overrides, ws) {
    const own = (c) => ws && c.workspaceId === ws.id;
    const isSales = !ws || ws.key === 'SEC_SALES';
    const pickFor = (fieldId) => {
        const all = choices.filter((c) => c.fieldId === fieldId);
        if (isSales) return all.filter((c) => c.workspaceId == null || own(c));
        const mine = all.filter(own);
        return mine.length ? mine : all.filter((c) => c.workspaceId == null);
    };
    const fields = defs.map((d) => {
        const o = ws ? overrides.find((x) => x.fieldId === d.id && x.workspaceId === ws.id) : null;
        const list = pickFor(d.id);
        return {
            ...d,
            ...(o ? { label: o.labelOverride || d.label, required: o.requiredOnCreate, requiredBeforeResolve: o.requiredBeforeResolve, visible: o.visible,
                position: o.position ?? d.position, section: o.section, helpText: o.helpText, visibleWhen: o.visibleWhen, portalVisible: o.portalVisible } : {}),
            choices: list.filter((c) => c.parentId === null).map((c) => c.value),
            ...(d.key === 'type' ? { recordClasses: Object.fromEntries(list.filter((c) => c.parentId === null).map((c) => [c.value, c.meta?.recordClass || 'INCIDENT'])) } : {}),
        };
    });
    const category = defs.find((d) => d.key === 'category');
    const cats = category ? pickFor(category.id) : [];
    // 7.16: a third level (Item) under a sub-category, as items: { "<sub-category>": ["<item>", ...] } (only when any).
    const tree = cats.filter((c) => c.parentId === null).map((p) => {
        const subs = choices.filter((c) => c.parentId === p.id);
        const items = Object.fromEntries(subs.map((c) => [c.value, choices.filter((x) => x.parentId === c.id).map((x) => x.value)]).filter(([, l]) => l.length));
        return { value: p.value, children: subs.map((c) => c.value), ...(Object.keys(items).length ? { items } : {}) };
    });
    return { fields, tree };
}

async function loadFields() {
    const defs = (await pool.query('SELECT * FROM samadhan.field_definitions ORDER BY position, id')).rows;
    const choices = (await pool.query('SELECT * FROM samadhan.field_choices WHERE active ORDER BY position, id')).rows;
    const { catalog } = require('../lib/workspaces');
    const c = await catalog();
    if (!c.ready) return { ...fieldsFor(defs, choices, [], null), byWorkspace: null, catalog: c };
    const overrides = (await pool.query('SELECT * FROM samadhan.field_workspaces')).rows;
    const byWorkspace = Object.fromEntries(c.workspaces.map((ws) => [ws.key, fieldsFor(defs, choices, overrides, ws)]));
    const sales = c.wsByKey.get('SEC_SALES');
    return { ...fieldsFor(defs, choices, overrides, sales), byWorkspace, catalog: c };
}

router.get('/meta', wrap(async (req, res) => {
    const [statuses, groups, agents, canned, { fields, tree, byWorkspace, catalog }, callMode, portalEnabled, scenarios, sourceList, options] = await Promise.all([
        pool.query('SELECT * FROM samadhan.ticket_statuses ORDER BY position, id'),
        pool.query('SELECT id, name, assignment FROM samadhan.groups ORDER BY name'),
        pool.query('SELECT id, name, email, role, active, availability FROM samadhan.agents ORDER BY name'),
        // Shared responses plus the caller's own personal ones - never another agent's.
        pool.query(
            `SELECT id, folder, title, "shortCode", body, "ownerAgentId", "workspaceId" FROM samadhan.canned_responses
             WHERE "ownerAgentId" IS NULL OR "ownerAgentId" = $1 ORDER BY ("ownerAgentId" IS NULL), folder, title`,
            [req.agent.id],
        ),
        loadFields(),
        setting('call.mode'),
        setting('portal.enabled'),
        pool.query('SELECT id, name, description, "workspaceId" FROM samadhan.scenarios ORDER BY position, name'),
        sources(),
        uiOptions(),
    ]);
    res.json({
        success: true,
        statuses: statuses.rows,
        groups: groups.rows,
        agents: agents.rows,
        cannedResponses: canned.rows,
        fields,
        categoryTree: tree,
        priorities: PRIORITIES,
        severities: SEVERITIES,
        sources: sourceList,
        options,
        bellEventList: BELL_EVENTS,
        agentEmailTemplates: AGENT_EMAIL_TEMPLATES,
        agentStatuses: AGENT_STATUSES,
        callMode: CALL_MODES.includes(callMode) ? callMode : 'tel',
        callOutcomes: CALL_OUTCOMES,
        portalEnabled: portalEnabled !== false,
        scenarios: scenarios.rows,
        // v7 Phase 3 (§M): workspaces, applications, Impact x Urgency, record classes; fields / tree per workspace.
        // The top-level fields / categoryTree above stay Secondary Sales, as before.
        ...(catalog.ready ? await workspaceMeta(catalog, byWorkspace) : { workspaces: [], applications: [], byWorkspace: null }),
    });
}));

async function workspaceMeta(c, byWorkspace) {
    const { availableWorkspaceIds } = require('../lib/workspaces');
    const { IMPACTS, RECORD_CLASSES, URGENCIES } = require('../lib/workspaceSeed');
    const [available, statusWs, groupWs] = await Promise.all([
        availableWorkspaceIds(),
        pool.query('SELECT "statusId", "workspaceId" FROM samadhan.status_workspaces'),
        pool.query('SELECT id, "workspaceId" FROM samadhan.groups'),
    ]);
    return {
        workspaces: c.workspaces.map((w) => ({ ...w, available: available.has(w.id) })),
        applications: c.applications.map(({ seedKey, ...a }) => ({ ...a, available: a.active && available.has(a.workspaceId) })),
        priorityMatrix: c.matrix,
        recordClasses: RECORD_CLASSES,
        // v7 Phase 4: lists for SAP details, external references and reference masters.
        sapLists: require('../lib/sapSeed').LISTS,
        refMasterKinds: require('../lib/sap').KINDS,
        // v7 Phase 5: lists for IT details.
        itLists: require('../lib/itSeed').IT_LISTS,
        // v7 Phase 6: change lists and the service catalogue (§M catalogItems).
        changeLists: (({ TR_TYPES, TR_STATUSES, CHANGE_TYPES, CHANGE_RISKS, DECISIONS, WINDOW_KINDS }) => ({ trTypes: TR_TYPES, trStatuses: TR_STATUSES, changeTypes: CHANGE_TYPES, changeRisks: CHANGE_RISKS, decisions: DECISIONS, windowKinds: WINDOW_KINDS }))(require('../lib/changeSeed')),
        catalogItems: await require('../lib/change').listCatalog(),
        // v7 Phase 7
        problemStatuses: require('../lib/problem').PROBLEM_STATUSES,
        // v7 Phase 8
        programLists: require('../lib/programSeed').LISTS,
        impacts: IMPACTS,
        urgencies: URGENCIES,
        statusWorkspaces: statusWs.rows,
        groupWorkspaces: Object.fromEntries(groupWs.rows.filter((g) => g.workspaceId).map((g) => [g.id, g.workspaceId])),
        byWorkspace,
        // ITSM support model (7.11): vendors, hyperscalers, current choices, escalation levels in use.
        itsm: await require('../lib/itsm').meta().catch(() => null),
    };
}

router.get('/distributors/lookup', wrap(async (req, res) => {
    const code = String(req.query.code || '').trim();
    if (!code) return res.json({ success: true, distributor: null });
    const { rows } = await pool.query('SELECT * FROM samadhan.distributors WHERE upper(code) = upper($1) LIMIT 1', [code]);
    res.json({ success: true, distributor: rows[0] ?? null });
}));

module.exports = router;
// Ticket migration builds its template lists from the same per-desk fields.
module.exports.loadFields = loadFields;
