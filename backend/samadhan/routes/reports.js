'use strict';
const express = require('express');
const { pool } = require('../db/pool');
const { PRIORITIES, SEVERITIES } = require('../constants');
const { businessMinutesBetween, loadCalendar } = require('../lib/businessHours');
const { audit, fail, istDayStart, stripTags, wrap } = require('../lib/util');
const { LIST_COLUMNS, LIST_FROM } = require('../lib/queries');
const { liveFor } = require('../lib/ticketQuery');
const { cached } = require('../lib/sharedCache');
const { ACTIVE, OPEN: OPEN_SET, enabled: openSetOn } = require('../lib/openSet');

const router = express.Router();

// ---------- Routes: board, dashboard, reports ----------

router.get('/board', wrap(async (req, res) => {
    const where = [`NOT s."isClosed"${ACTIVE()}`, liveFor(req)];
    const params = [];
    if (req.query.mine === '1') { params.push(req.agent.id); where.push(`t."agentId" = $${params.length}`); }
    if (req.query.groupId) { params.push(Number(req.query.groupId)); where.push(`t."groupId" = $${params.length}`); }
    // v7 Phase 3: the service-desk switcher / an application.
    const af = appFilters(req.query, params);
    if (af) where.push(af.slice(5));
    const { rows } = await pool.query(
        `SELECT ${LIST_COLUMNS} ${LIST_FROM} WHERE ${where.join(' AND ')} ORDER BY t.priority DESC, t."createdAt" DESC LIMIT 600`,
        params,
    );
    res.json({ success: true, items: rows });
}));

/**
 * The queue-wide part of the dashboard for one data scope (the scope is in `live`): one pass over the tickets that are
 * not closed (counts, statuses, severities, groups and per-agent open counts all come from it) plus index range reads
 * for today's and yesterday's arrivals, responses and resolutions. Kept in the shared cache (lib/sharedCache.js), so
 * everyone with the same scope shares one database run until a ticket changes.
 */
async function dashboardShared(live, today, yesterday) {
    const [open, statuses, groups, received, resolved, frToday, recent, csat] = await Promise.all([
        pool.query(
            `SELECT t."statusId", t.severity, t."groupId", t."agentId", s."isResolved" AS res, s."pausesSla" AS paused, count(*)::int AS n,
                    count(*) FILTER (WHERE t."resolutionDueAt" < now() OR (t."firstRespondedAt" IS NULL AND t."firstResponseDueAt" < now()))::int AS overdue,
                    count(*) FILTER (WHERE t."resolutionDueAt" BETWEEN now() AND now() + interval '4 hours')::int AS "dueSoon",
                    count(*) FILTER (WHERE t."resolutionDueAt" >= date_trunc('day', now() AT TIME ZONE 'Asia/Kolkata') AT TIME ZONE 'Asia/Kolkata'
                                     AND t."resolutionDueAt" < date_trunc('day', now() AT TIME ZONE 'Asia/Kolkata') AT TIME ZONE 'Asia/Kolkata' + interval '1 day')::int AS "dueToday"
             FROM samadhan.tickets t JOIN samadhan.ticket_statuses s ON s.id = t."statusId"
             WHERE ${live} AND (NOT s."isResolved" OR NOT s."isClosed")${openSetOn() ? ' AND t."isActive"' : ''} GROUP BY 1, 2, 3, 4, 5, 6`,
        ),
        pool.query('SELECT id, name FROM samadhan.ticket_statuses WHERE NOT "isClosed" ORDER BY position'),
        pool.query('SELECT id, name FROM samadhan.groups'),
        pool.query(`SELECT "createdAt" FROM samadhan.tickets t WHERE "createdAt" >= $1 AND ${live}`, [yesterday]),
        pool.query(`SELECT "resolvedAt", "resolutionDueAt" FROM samadhan.tickets t WHERE "resolvedAt" >= $1 AND ${live}`, [today]),
        pool.query(`SELECT "createdAt", "firstRespondedAt" FROM samadhan.tickets t WHERE "firstRespondedAt" >= $1 AND ${live}`, [today]),
        // Recent activity on the tickets this person may see (the data scope applies here too).
        pool.query(
            `SELECT ac.id, ac."ticketId", ac.action, ac.details, ac."createdAt", a.name AS "actorName", t.subject
             FROM samadhan.activities ac JOIN samadhan.tickets t ON t.id = ac."ticketId" LEFT JOIN samadhan.agents a ON a.id = ac."actorAgentId"
             WHERE ac."createdAt" > now() - interval '3 days' AND ac.action <> 'automation' AND ${live} ORDER BY ac."createdAt" DESC, ac.id DESC LIMIT 25`,
        ),
        pool.query(`SELECT rating, count(*)::int AS n FROM samadhan.csat_responses WHERE "createdAt" > now() - interval '30 days' GROUP BY rating`),
    ]);
    const unres = open.rows.filter((r) => !r.res);
    const sum = (rows, k = 'n') => rows.reduce((a, r) => a + r[k], 0);
    const perAgent = new Map();
    for (const r of unres) if (r.agentId !== null) perAgent.set(r.agentId, (perAgent.get(r.agentId) ?? 0) + r.n);
    const groupName = new Map(groups.rows.map((g) => [g.id, g.name]));
    const byGroup = new Map();
    for (const r of unres) {
        const k = `${r.groupId}|${r.statusId}`;
        const g = byGroup.get(k) ?? { group: groupName.get(r.groupId) ?? 'No group', groupId: r.groupId, statusId: r.statusId, n: 0 };
        g.n += r.n;
        byGroup.set(k, g);
    }
    const cal = await loadCalendar();
    const frMins = frToday.rows.map((t) => businessMinutesBetween(t.createdAt, t.firstRespondedAt, cal));
    const withDue = resolved.rows.filter((t) => t.resolutionDueAt !== null);
    return {
        counts: {
            open: sum(unres),
            unassigned: sum(unres.filter((r) => r.agentId === null)),
            overdue: sum(unres, 'overdue'),
            dueSoon: sum(unres, 'dueSoon'),
            onHold: sum(unres.filter((r) => r.paused)),
            dueToday: sum(unres, 'dueToday'),
        },
        byStatus: statuses.rows.map((st) => ({ id: st.id, name: st.name, n: sum(open.rows.filter((r) => r.statusId === st.id)) })),
        bySeverity: Object.fromEntries(SEVERITIES.map((sv) => [sv, sum(unres.filter((r) => r.severity === sv))])),
        perAgent: [...perAgent.entries()],
        byGroup: [...byGroup.values()],
        recent: recent.rows,
        csat: Object.fromEntries([1, 2, 3].map((r) => [r, csat.rows.find((x) => x.rating === r)?.n ?? 0])),
        received: received.rows.map((r) => r.createdAt.getTime()),
        resolvedToday: resolved.rows.length,
        avgFirstResponseMins: frMins.length ? Math.round(frMins.reduce((a, b) => a + b, 0) / frMins.length) : null,
        resolutionWithinSlaPct: withDue.length ? Math.round((withDue.filter((t) => t.resolvedAt <= t.resolutionDueAt).length * 100) / withDue.length) : null,
    };
}

router.get('/dashboard', wrap(async (req, res) => {
    const today = istDayStart(0);
    const yesterday = istDayStart(-1);
    const live = liveFor(req);
    // Shared by everyone with the same scope; only "mine" and the agent list (names, availability) are read per request.
    const shared = await cached(`dashboard|${today.toISOString()}|${live}`, req, () => dashboardShared(live, today, yesterday));
    const [mine, byAgent] = await Promise.all([
        pool.query(
            `SELECT count(*)::int AS n FROM samadhan.tickets t JOIN samadhan.ticket_statuses s ON s.id = t."statusId"
             WHERE t."agentId" = $1 AND NOT s."isClosed"${ACTIVE()} AND ${live}`,
            [req.agent.id],
        ),
        pool.query(
            `SELECT a.id, a.name, a.availability, COALESCE(c.n, 0)::int AS open
             FROM samadhan.agents a LEFT JOIN unnest($1::int[], $2::int[]) AS c(id, n) ON c.id = a.id
             WHERE a.active ORDER BY open DESC, a.name LIMIT 20`,
            [shared.perAgent.map((x) => x[0]), shared.perAgent.map((x) => x[1])],
        ),
    ]);
    const hours = Array.from({ length: 24 }, (_, h) => ({ hour: h, today: 0, yesterday: 0 }));
    for (const at of shared.received) {
        const isToday = at >= today.getTime();
        const h = Math.floor((at - (isToday ? today : yesterday).getTime()) / 3_600_000);
        if (h >= 0 && h < 24) hours[h][isToday ? 'today' : 'yesterday']++;
    }
    const c = shared.counts;
    res.json({
        success: true,
        counts: { open: c.open, unassigned: c.unassigned, overdue: c.overdue, dueSoon: c.dueSoon, onHold: c.onHold, mine: mine.rows[0].n, dueToday: c.dueToday },
        byStatus: shared.byStatus,
        bySeverity: shared.bySeverity,
        byAgent: byAgent.rows,
        byGroup: shared.byGroup,
        recent: shared.recent,
        csat: shared.csat,
        trends: {
            hours,
            hourNow: Math.floor((Date.now() - today.getTime()) / 3_600_000),
            receivedToday: shared.received.filter((at) => at >= today.getTime()).length,
            receivedYesterday: shared.received.filter((at) => at < today.getTime()).length,
            resolvedToday: shared.resolvedToday,
            avgFirstResponseMins: shared.avgFirstResponseMins,
            resolutionWithinSlaPct: shared.resolutionWithinSlaPct,
        },
    });
}));

/**
 * Overview widgets for the dashboard: backlog trend (open at the end of each day, created, resolved), ageing of open
 * tickets by severity, SLA health, agent leaderboard (last 7 days), open tickets by region x status, open categories,
 * source mix, tickets at risk (due within 2 hours or overdue) and today's arrivals against the 7-day hourly average.
 */
router.get('/dashboard/overview', wrap(async (req, res) => {
    const days = [7, 14, 30, 60].includes(Number(req.query.days)) ? Number(req.query.days) : 30;
    const IST_DAY = `date_trunc('day', now() AT TIME ZONE 'Asia/Kolkata')`;
    const OPEN = `JOIN samadhan.ticket_statuses s ON s.id = t."statusId" WHERE ${liveFor(req)} AND NOT s."isResolved"${OPEN_SET()}`;
    const [backlog, ageing, sla, csat, leaders, regionStatus, categories, sources, risk, hourly] = await cached(`overview|${days}|${istDayStart(0).toISOString()}|${liveFor(req)}`, req, () => Promise.all([
        // One pass over the tickets that touch the window (created before its end and not resolved before its start),
        // counted per day in memory - was three correlated sub-queries per day (90 table scans for 30 days).
        pool.query(
            `WITH days AS (
                 SELECT d, d AT TIME ZONE 'Asia/Kolkata' AS lo, (d + interval '1 day') AT TIME ZONE 'Asia/Kolkata' AS hi
                 FROM generate_series(${IST_DAY} - make_interval(days => $1 - 1), ${IST_DAY}, interval '1 day') AS d),
             x AS MATERIALIZED (
                 SELECT t."createdAt" AS c, t."resolvedAt" AS r FROM samadhan.tickets t
                 WHERE ${liveFor(req)} AND t."createdAt" < (SELECT max(hi) FROM days)
                   AND (t."resolvedAt" IS NULL OR t."resolvedAt" >= (SELECT min(lo) FROM days)))
             SELECT to_char(days.d, 'YYYY-MM-DD') AS day,
                    count(x.c) FILTER (WHERE x.c < days.hi AND (x.r IS NULL OR x.r >= days.hi))::int AS open,
                    count(x.c) FILTER (WHERE x.c >= days.lo AND x.c < days.hi)::int AS created,
                    count(x.c) FILTER (WHERE x.r >= days.lo AND x.r < days.hi)::int AS resolved
             FROM days LEFT JOIN x ON true GROUP BY days.d ORDER BY days.d`,
            [days],
        ),
        pool.query(
            `SELECT CASE WHEN now() - t."createdAt" < interval '4 hours' THEN '0-4h' WHEN now() - t."createdAt" < interval '1 day' THEN '4-24h'
                         WHEN now() - t."createdAt" < interval '3 days' THEN '1-3d' WHEN now() - t."createdAt" < interval '7 days' THEN '3-7d' ELSE '7d+' END AS bucket,
                    t.severity, count(*)::int AS n
             FROM samadhan.tickets t ${OPEN} GROUP BY 1, 2`,
        ),
        pool.query(
            // Three index-friendly parts (first responses in the period, resolutions in the period, open tickets)
            // instead of one pass over every ticket ever logged; same numbers.
            `SELECT r.responded, r."respondedInSla", v.resolved, v."resolvedInSla", o.overdue, o.open FROM
               (SELECT count(*)::int AS responded,
                       count(*) FILTER (WHERE NOT t."frViolated" AND (t."firstResponseDueAt" IS NULL OR t."firstRespondedAt" <= t."firstResponseDueAt"))::int AS "respondedInSla"
                FROM samadhan.tickets t WHERE ${liveFor(req)} AND t."firstRespondedAt" >= now() - make_interval(days => $1)) r,
               (SELECT count(*)::int AS resolved,
                       count(*) FILTER (WHERE NOT t."resViolated" AND (t."resolutionDueAt" IS NULL OR t."resolvedAt" <= t."resolutionDueAt"))::int AS "resolvedInSla"
                FROM samadhan.tickets t WHERE ${liveFor(req)} AND t."resolvedAt" >= now() - make_interval(days => $1)) v,
               (SELECT count(*) FILTER (WHERE t."resolutionDueAt" < now() OR (t."firstRespondedAt" IS NULL AND t."firstResponseDueAt" < now()))::int AS overdue, count(*)::int AS open
                FROM samadhan.tickets t JOIN samadhan.ticket_statuses s ON s.id = t."statusId" WHERE ${liveFor(req)} AND NOT s."isResolved"${OPEN_SET()}) o`,
            [days],
        ),
        pool.query(`SELECT rating, count(*)::int AS n FROM samadhan.csat_responses WHERE "createdAt" >= now() - make_interval(days => $1) GROUP BY rating`, [days]),
        pool.query(
            // Three small index reads per agent set (open, resolved in 7 days, first responses in 7 days) instead of one
            // join over every ticket; same numbers, same agents (those with any of the three).
            `SELECT a.id, a.name, a.availability, COALESCE(r.n, 0)::int AS resolved, COALESCE(o.n, 0)::int AS open, f.mins AS "avgFirstResponseMins",
                    (SELECT round(100.0 * count(*) FILTER (WHERE cr.rating = 3) / NULLIF(count(*), 0)) FROM samadhan.csat_responses cr WHERE cr."agentId" = a.id AND cr."createdAt" >= now() - interval '30 days')::int AS "csatPct"
             FROM samadhan.agents a
             LEFT JOIN (SELECT t."agentId", count(*) AS n FROM samadhan.tickets t WHERE ${liveFor(req)} AND t."resolvedAt" >= now() - interval '7 days' GROUP BY 1) r ON r."agentId" = a.id
             LEFT JOIN (SELECT t."agentId", count(*) AS n FROM samadhan.tickets t WHERE ${liveFor(req)} AND t."resolvedAt" IS NULL GROUP BY 1) o ON o."agentId" = a.id
             LEFT JOIN (SELECT t."agentId", round(avg(extract(epoch FROM t."firstRespondedAt" - t."createdAt") / 60))::int AS mins FROM samadhan.tickets t
                        WHERE ${liveFor(req)} AND t."firstRespondedAt" >= now() - interval '7 days' GROUP BY 1) f ON f."agentId" = a.id
             WHERE a.active AND (r.n > 0 OR o.n > 0 OR f."agentId" IS NOT NULL) ORDER BY resolved DESC, open DESC LIMIT 10`,
        ),
        pool.query(`SELECT coalesce(nullif(t.region, ''), 'None') AS region, s.id AS "statusId", s.name AS status, count(*)::int AS n FROM samadhan.tickets t ${OPEN} GROUP BY 1, 2, 3`),
        pool.query(`SELECT coalesce(nullif(t.category, ''), 'Uncategorised') AS name, count(*)::int AS value FROM samadhan.tickets t ${OPEN} GROUP BY 1 ORDER BY 2 DESC LIMIT 12`),
        pool.query(`SELECT t.source AS name, count(*)::int AS value FROM samadhan.tickets t WHERE ${liveFor(req)} AND t."createdAt" >= now() - make_interval(days => $1) GROUP BY 1 ORDER BY 2 DESC`, [days]),
        pool.query(
            `SELECT t.id, t.subject, t.severity, t.priority, t."resolutionDueAt", t."firstResponseDueAt", t."firstRespondedAt", a.name AS "agentName", s.name AS "statusName", t."applicationId"
             FROM samadhan.tickets t JOIN samadhan.ticket_statuses s ON s.id = t."statusId" LEFT JOIN samadhan.agents a ON a.id = t."agentId"
             WHERE ${liveFor(req)} AND NOT s."isResolved"${OPEN_SET()} AND NOT s."pausesSla"
               AND (t."resolutionDueAt" < now() + interval '2 hours' OR (t."firstRespondedAt" IS NULL AND t."firstResponseDueAt" < now() + interval '2 hours'))
             ORDER BY LEAST(t."resolutionDueAt", CASE WHEN t."firstRespondedAt" IS NULL THEN t."firstResponseDueAt" END) LIMIT 12`,
        ),
        pool.query(
            `SELECT extract(hour FROM t."createdAt" AT TIME ZONE 'Asia/Kolkata')::int AS hour,
                    count(*) FILTER (WHERE t."createdAt" >= ${IST_DAY} AT TIME ZONE 'Asia/Kolkata')::int AS today,
                    round(count(*) FILTER (WHERE t."createdAt" < ${IST_DAY} AT TIME ZONE 'Asia/Kolkata') / 7.0, 1)::float AS avg
             FROM samadhan.tickets t WHERE ${liveFor(req)} AND t."createdAt" >= (${IST_DAY} - interval '7 days') AT TIME ZONE 'Asia/Kolkata' GROUP BY 1 ORDER BY 1`,
        ),
    ]).then((rs) => rs.map((r) => ({ rows: r.rows }))));
    const s = sla.rows[0];
    const pct = (n, d) => (d ? Math.round((n * 1000) / d) / 10 : null);
    const c = Object.fromEntries([1, 2, 3].map((r) => [r, csat.rows.find((x) => x.rating === r)?.n ?? 0]));
    const csatTotal = c[1] + c[2] + c[3];
    res.json({
        success: true, days,
        backlog: backlog.rows,
        ageing: ageing.rows,
        sla: {
            firstResponsePct: pct(s.respondedInSla, s.responded), resolutionPct: pct(s.resolvedInSla, s.resolved),
            csatPct: pct(c[3], csatTotal), csatResponses: csatTotal, open: s.open, overdue: s.overdue, onTrackPct: pct(s.open - s.overdue, s.open),
        },
        leaderboard: leaders.rows,
        regionStatus: regionStatus.rows,
        categories: categories.rows,
        sources: sources.rows,
        risk: risk.rows,
        hourly: Array.from({ length: 24 }, (_, h) => hourly.rows.find((r) => r.hour === h) ?? { hour: h, today: 0, avg: 0 }),
        hourNow: Number(new Date().toLocaleString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', hour12: false })),
    });
}));

/**
 * "Emami Service Desk Dashboard": ticket counts by region, status, type and source, plus unresolved by category,
 * depot and state, and the open Fatal / Serious tickets. Every bar links to the matching ticket list in the app.
 */
router.get('/dashboard/breakdown', wrap(async (req, res) => {
    const days = [7, 30, 90, 365].includes(Number(req.query.days)) ? Number(req.query.days) : 30;
    const params = [days];
    let extra = '';
    if (req.query.groupId) { params.push(Number(req.query.groupId) || 0); extra = ` AND t."groupId" = $${params.length}`; }
    extra += appFilters(req.query, params);
    const base = `FROM samadhan.tickets t JOIN samadhan.ticket_statuses s ON s.id = t."statusId" WHERE ${liveFor(req)} AND t."createdAt" >= now() - make_interval(days => $1)${extra}`;
    // One pass over the period's tickets (narrow columns, held in memory) and every breakdown counted from that copy -
    // was ten separate passes over the same rows.
    const DIMS = [['region', 't.region', false, 15], ['status', 's.name', false, 15], ['type', 't.type', false, 15], ['source', 't.source', false, 15],
        ['category', 't.category', true, 12], ['depot', 't.depot', true, 12], ['state', 't.state', false, 15], ['app', 't."applicationId"', false, 15]];
    const [counts, critical, apps] = await cached(`breakdown|${extra}|${JSON.stringify(params)}|${liveFor(req)}`, req, () => Promise.all([
        pool.query(
            `WITH w AS MATERIALIZED (SELECT ${DIMS.map(([k, e]) => `${e} AS "${k}"`).join(', ')}, s."isResolved" AS res ${base})
             SELECT '' AS dim, '' AS name, count(*)::int AS value, count(*) FILTER (WHERE NOT res)::int AS unresolved FROM w
             ${DIMS.map(([k, , open]) => `UNION ALL SELECT '${k}', coalesce(nullif("${k}"::text, ''), 'None'), count(*)::int, 0 FROM w${open ? ' WHERE NOT res' : ''} GROUP BY 2`).join('\n             ')}`,
            params,
        ),
        pool.query(
            `SELECT t.id, t.subject, t.severity, s.name AS "statusName", t."createdAt", t."applicationId" ${base} AND NOT s."isResolved" AND t.severity IN ('FATAL', 'SERIOUS')
             ORDER BY t.severity, t."createdAt" LIMIT 25`,
            params,
        ),
        require('../lib/workspaces').catalog(),
    ]).then(([c, k, cat]) => [{ rows: c.rows }, { rows: k.rows }, [...(cat.byId?.values() ?? [])].map((a) => [a.id, a.name])]));
    const appNames = new Map(apps);
    const dim = (k) => {
        const [, , , limit] = DIMS.find((d) => d[0] === k);
        let rows = counts.rows.filter((r) => r.dim === k).map((r) => ({ name: r.name, value: r.value }));
        // Applications by name (several ids can never share one, so the counts need no merging).
        if (k === 'app') rows = rows.map((r) => ({ name: r.name === 'None' ? 'None' : appNames.get(Number(r.name)) ?? 'None', value: r.value }));
        return rows.sort((a, b) => b.value - a.value).slice(0, limit);
    };
    const all = counts.rows.find((r) => r.dim === '') ?? { value: 0, unresolved: 0 };
    const totals = { rows: [{ total: all.value, unresolved: all.unresolved }] };
    const [region, status, type, source, category, depot, state, application] = ['region', 'status', 'type', 'source', 'category', 'depot', 'state', 'app'].map((k) => ({ rows: dim(k) }));
    const statusIds = (await pool.query('SELECT id, name FROM samadhan.ticket_statuses')).rows;
    res.json({
        success: true, days, totals: totals.rows[0],
        region: region.rows, status: status.rows.map((r) => ({ ...r, id: statusIds.find((s) => s.name === r.name)?.id ?? null })),
        type: type.rows, source: source.rows, category: category.rows, depot: depot.rows, state: state.rows, critical: critical.rows,
        application: application.rows,
    });
}));


// v7 Phase 3: optional application / workspace filters (comma-separated ids) for the dashboard and analytics.
function appFilters(q, params) {
    let sql = '';
    for (const [k, col] of [['applicationId', 't."applicationId"'], ['workspaceId', 't."workspaceId"']]) {
        const ids = String(q[k] || '').split(',').filter(Boolean).map(Number).filter((n) => Number.isInteger(n) && n > 0);
        if (ids.length) { params.push(ids); sql += ` AND ${col} = ANY($${params.length}::int[])`; }
    }
    return sql;
}

/**
 * Analytics (supervisors and admins): volume, response and resolution times in business minutes, SLA compliance,
 * agent performance, territory / category mix, arrival heat-map, CSAT and calls for the last 7, 30 or 90 days.
 */
router.get('/analytics', wrap(async (req, res) => {
    if (!req.can('screen.analytics')) throw fail(403, 'Supervisors and admins only.');
    const days = [7, 30, 90].includes(Number(req.query.days)) ? Number(req.query.days) : 30;
    const params = [days];
    let extra = '';
    if (req.query.groupId) { params.push(Number(req.query.groupId) || 0); extra = ` AND t."groupId" = $${params.length}`; }
    extra += appFilters(req.query, params);
    const { rows: T } = await pool.query(
        `SELECT t.id, t."createdAt", t."firstRespondedAt", t."resolvedAt", t."firstResponseDueAt", t."resolutionDueAt", t."frViolated", t."resViolated",
                t."agentId", t.priority, t.severity, t.source, t.type, t.category, t.region, t.state, t.depot, s.name AS "statusName", s."isResolved",
                t."applicationId", t."workspaceId"
         FROM samadhan.tickets t JOIN samadhan.ticket_statuses s ON s.id = t."statusId"
         WHERE ${liveFor(req)} AND t."createdAt" >= now() - make_interval(days => $1)${extra}`,
        params,
    );
    const ids = T.map((t) => t.id);
    const [agents, csat, calls, time, reopened] = await Promise.all([
        pool.query('SELECT id, name, active FROM samadhan.agents'),
        pool.query(
            `SELECT r.rating, r.comment, r."createdAt", r."ticketId", r."agentId", a.name AS "agentName" FROM samadhan.csat_responses r
             LEFT JOIN samadhan.agents a ON a.id = r."agentId" WHERE r."ticketId" = ANY($1::int[]) ORDER BY r."createdAt" DESC`,
            [ids],
        ),
        pool.query(
            `SELECT direction, outcome, "durationSecs", "agentId" FROM samadhan.call_logs WHERE "createdAt" >= now() - make_interval(days => $1)`,
            [days],
        ),
        pool.query('SELECT "agentId", sum(minutes)::int AS minutes FROM samadhan.time_logs WHERE "ticketId" = ANY($1::int[]) GROUP BY 1', [ids]),
        // Reopened: a requester reply on a ticket that had been resolved (addRequesterReply sets it back to Open).
        pool.query(
            `SELECT count(DISTINCT ac."ticketId")::int AS n FROM samadhan.activities ac JOIN samadhan.tickets t ON t.id = ac."ticketId"
             WHERE ac."ticketId" = ANY($1::int[]) AND ac.action = 'requester_replied' AND t."resolvedAt" IS NOT NULL AND ac."createdAt" > t."resolvedAt"`,
            [ids],
        ),
    ]);
    const cal = await loadCalendar();
    const bm = (a, b) => (a && b ? businessMinutesBetween(a, b, cal) : null);
    const avg = (xs) => { const v = xs.filter((x) => x !== null && x !== undefined); return v.length ? Math.round(v.reduce((s, x) => s + x, 0) / v.length) : null; };
    const pct = (n, d) => (d ? Math.round((n * 1000) / d) / 10 : null);
    const frMet = (t) => t.firstRespondedAt && !t.frViolated && (!t.firstResponseDueAt || t.firstRespondedAt <= t.firstResponseDueAt);
    const resMet = (t) => t.resolvedAt && !t.resViolated && (!t.resolutionDueAt || t.resolvedAt <= t.resolutionDueAt);
    const responded = T.filter((t) => t.firstRespondedAt);
    const resolved = T.filter((t) => t.resolvedAt);

    const dayKey = (d) => new Date(d).toLocaleDateString('sv-SE', { timeZone: 'Asia/Kolkata' });
    const trend = {};
    for (let i = days - 1; i >= 0; i--) trend[dayKey(Date.now() - i * 86_400_000)] = { day: '', created: 0, resolved: 0 };
    for (const k of Object.keys(trend)) trend[k].day = k;
    for (const t of T) {
        if (trend[dayKey(t.createdAt)]) trend[dayKey(t.createdAt)].created++;
        if (t.resolvedAt && trend[dayKey(t.resolvedAt)]) trend[dayKey(t.resolvedAt)].resolved++;
    }
    const heat = Array.from({ length: 7 }, (_, d) => ({ dow: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d], hours: Array(24).fill(0) }));
    for (const t of T) {
        const ist = new Date(new Date(t.createdAt).getTime() + 330 * 60_000);
        heat[ist.getUTCDay()].hours[ist.getUTCHours()]++;
    }
    const count = (key, rows = T, limit = 15) => Object.entries(rows.reduce((m, t) => { const k = t[key] || 'None'; m[k] = (m[k] || 0) + 1; return m; }, {}))
        .map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, limit);
    const timeBy = Object.fromEntries(time.rows.map((r) => [r.agentId, r.minutes]));
    const agentRows = agents.rows.map((a) => {
        const mine = T.filter((t) => t.agentId === a.id);
        const mineResolved = mine.filter((t) => t.resolvedAt);
        const cs = csat.rows.filter((r) => r.agentId === a.id);
        return {
            id: a.id, name: a.name, active: a.active, assigned: mine.length, resolved: mineResolved.length,
            open: mine.filter((t) => !t.isResolved).length,
            avgFirstResponseMins: avg(mine.map((t) => bm(t.createdAt, t.firstRespondedAt))),
            avgResolutionMins: avg(mineResolved.map((t) => bm(t.createdAt, t.resolvedAt))),
            firstResponseSlaPct: pct(mine.filter(frMet).length, mine.filter((t) => t.firstRespondedAt).length),
            resolutionSlaPct: pct(mineResolved.filter(resMet).length, mineResolved.length),
            csatPositivePct: pct(cs.filter((r) => r.rating === 3).length, cs.length), csatResponses: cs.length,
            minutesLogged: timeBy[a.id] ?? 0,
        };
    }).filter((a) => a.assigned > 0 || a.minutesLogged > 0).sort((a, b) => b.assigned - a.assigned);

    // v7 Phase 3 (§N 9): by-application KPIs - volume, resolution SLA %, mean time to resolve, reopen %, CSAT.
    const cat = await require('../lib/workspaces').catalog();
    const reopenedIds = new Set((await pool.query(
        `SELECT DISTINCT ac."ticketId" FROM samadhan.activities ac JOIN samadhan.tickets t ON t.id = ac."ticketId"
         WHERE ac."ticketId" = ANY($1::int[]) AND ac.action = 'requester_replied' AND t."resolvedAt" IS NOT NULL AND ac."createdAt" > t."resolvedAt"`, [ids])).rows.map((r) => r.ticketId));
    const byApp = new Map();
    for (const t of T) { if (!byApp.has(t.applicationId)) byApp.set(t.applicationId, []); byApp.get(t.applicationId).push(t); }
    const byApplication = [...byApp.entries()].map(([appId, list]) => {
        const a = cat.byId.get(appId);
        const done = list.filter((t) => t.resolvedAt);
        const listIds = new Set(list.map((t) => t.id));
        const cs = csat.rows.filter((r) => listIds.has(r.ticketId));
        return {
            id: appId ?? null, code: a?.code ?? '', name: a?.name ?? 'None', workspace: a?.workspaceKey ?? '', value: list.length, resolved: done.length,
            open: list.filter((t) => !t.isResolved).length, resolutionSlaPct: pct(done.filter(resMet).length, done.length),
            avgResolutionMins: avg(done.map((t) => bm(t.createdAt, t.resolvedAt))), reopenedPct: pct(list.filter((t) => reopenedIds.has(t.id)).length, done.length),
            csatPositivePct: pct(cs.filter((r) => r.rating === 3).length, cs.length),
        };
    }).sort((x, y) => y.value - x.value);
    const byWorkspace = cat.workspaces.map((w) => ({ key: w.key, name: w.name, value: T.filter((t) => t.workspaceId === w.id).length })).filter((w) => w.value);

    res.json({
        success: true, days,
        totals: {
            created: T.length, resolved: resolved.length, unresolved: T.filter((t) => !t.isResolved).length,
            avgFirstResponseMins: avg(responded.map((t) => bm(t.createdAt, t.firstRespondedAt))),
            avgResolutionMins: avg(resolved.map((t) => bm(t.createdAt, t.resolvedAt))),
            firstResponseSlaPct: pct(responded.filter(frMet).length, responded.length),
            resolutionSlaPct: pct(resolved.filter(resMet).length, resolved.length),
            reopenedPct: pct(reopened.rows[0].n, resolved.length),
            wrongTicketPct: pct(T.filter((t) => String(t.type).toLowerCase() === 'wrong ticket').length, T.length),
            perAgentPerDay: agentRows.length ? Math.round((T.length / agentRows.length / days) * 10) / 10 : null,
        },
        trend: Object.values(trend), heat, agents: agentRows, byApplication, byWorkspace,
        byCategory: count('category', T, 12), byRegion: count('region'), byState: count('state'), byDepot: count('depot'),
        byType: count('type'), bySource: count('source'), byStatus: count('statusName'), bySeverity: count('severity'),
        byPriority: Object.entries(PRIORITIES).map(([p, name]) => ({ name, value: T.filter((t) => t.priority === Number(p)).length })).reverse(),
        csat: {
            responses: csat.rows.length,
            positive: csat.rows.filter((r) => r.rating === 3).length, neutral: csat.rows.filter((r) => r.rating === 2).length, negative: csat.rows.filter((r) => r.rating === 1).length,
            comments: csat.rows.filter((r) => r.comment).slice(0, 10),
        },
        calls: {
            total: calls.rows.length, outbound: calls.rows.filter((c) => c.direction === 'OUTBOUND').length, inbound: calls.rows.filter((c) => c.direction === 'INBOUND').length,
            connected: calls.rows.filter((c) => c.outcome === 'Connected').length,
            avgMins: avg(calls.rows.filter((c) => c.durationSecs).map((c) => c.durationSecs / 60)),
            byOutcome: count('outcome', calls.rows),
        },
    });
}));

// Column order follows Daily_Report_template.xlsx exactly.
const REPORT_COLUMNS = [
    'Ticket ID', 'Subject', 'Status', 'Priority', 'Source', 'Type', 'Agent', 'Created time', 'Due by Time', 'Closed time',
    'Last update time', 'Initial response time', 'Resolution status', 'First response status', 'Call Subject', 'Region',
    'Distributor Code', 'Distributor Name', 'Sales Org', 'STATE', 'DEPOT', 'ASM NAME', 'DEPOT CO-ORDINATOR', 'MR UID',
    'Mobile No', 'Alternate Mobile No', 'Caller Name', 'Caller Contact Number', 'Category', 'Function', 'L2 Agent',
    'HelpDesk Analysis', 'RCA/Solution provides', 'Full name', 'Mobile phone', 'Contact ID',
];
// Text that starts with = + - @ (or a tab / CR) would run as a formula when the report is opened in Excel;
// requester emails and subjects are outside input, so such cells are prefixed with an apostrophe.
const safeCell = (v) => (typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : v);
const istCell = (d) => (d ? new Date(d).toLocaleString('sv-SE', { timeZone: 'Asia/Kolkata' }) : '');

router.get('/reports/daily', wrap(async (req, res) => {
    // The report includes requesters' phone numbers and emails: supervisors and admins only.
    if (!req.can('screen.reports')) throw fail(403, 'Supervisors and admins only.');
    const { from, to } = req.query;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from || '') || !/^\d{4}-\d{2}-\d{2}$/.test(to || '')) throw fail(400, 'Give from and to as YYYY-MM-DD.');
    // Bounded (VAPT, memory of the shared backend): a valid range of at most a year, and a row ceiling.
    const days = (Date.parse(to) - Date.parse(from)) / 86_400_000;
    if (!Number.isFinite(days) || days < 0) throw fail(400, 'The from date must be on or before the to date.');
    if (days > 366) throw fail(400, 'Choose a range of one year or less.');
    const maxRows = Math.max(20000, Number(await require('../lib/config').option('export.maxRows')) || 0);
    const { rows } = await pool.query(
        `SELECT t.*, s.name AS "statusName", a.name AS "agentName", a.active AS "agentActive", c.name AS "requesterName",
                c.mobile AS "requesterMobile", c.phone AS "requesterPhone", c.email AS "requesterEmail"
         FROM samadhan.tickets t JOIN samadhan.ticket_statuses s ON s.id = t."statusId" JOIN samadhan.contacts c ON c.id = t."requesterId"
         LEFT JOIN samadhan.agents a ON a.id = t."agentId"
         WHERE t."createdAt" BETWEEN $1::timestamptz AND $2::timestamptz AND ${liveFor(req)} ORDER BY t.id LIMIT ${maxRows + 1}`,
        [`${from}T00:00:00+05:30`, `${to}T23:59:59.999+05:30`],
    );
    if (rows.length > maxRows) throw fail(400, `More than ${maxRows.toLocaleString('en-IN')} tickets in this range. Choose a shorter range and download again.`);
    // v7 Phase 3: optional columns appended last (?extra=Reference,Application,Workspace); the default 36 are unchanged.
    const EXTRA = { Reference: (t, a) => (a ? `${a.code}-${t.id}` : String(t.id)), Application: (t, a) => a?.name ?? '', Workspace: (t, a) => a?.workspaceKey ?? '' };
    const extra = String(req.query.extra || '').split(',').map((c) => c.trim()).filter((c) => EXTRA[c]);
    const cat = extra.length ? await require('../lib/workspaces').catalog() : null;
    const now = new Date();
    const out = rows.map((t) => {
        const resolution = t.resolutionDueAt ? (t.resViolated || (t.resolvedAt ?? now) > t.resolutionDueAt ? 'SLA Violated' : 'Within SLA') : '';
        const firstResp = t.firstResponseDueAt ? (t.frViolated || (t.firstRespondedAt ?? now) > t.firstResponseDueAt ? 'SLA Violated' : 'Within SLA') : '';
        return [
            t.id, t.subject, t.statusName, PRIORITIES[t.priority], t.source, t.type ?? '',
            t.agentName ? `${t.agentName}${t.agentActive ? '' : '(Deactivated)'}` : '',
            istCell(t.createdAt), istCell(t.resolutionDueAt), istCell(t.closedAt), istCell(t.updatedAt), istCell(t.firstRespondedAt),
            resolution, firstResp, t.callSubject ?? '', t.region ?? '', t.distributorCode ?? '', t.distributorName ?? '',
            t.salesOrg ?? '', t.state ?? '', t.depot ?? '', t.asmName ?? '', t.depotCoordinator ?? '', t.mrUid ?? '',
            t.mobileNo ?? '', t.alternateMobileNo ?? '', t.callerName ?? '', t.callerContactNumber ?? '',
            t.category ?? '', t.function ?? '', t.l2Agent ?? '', stripTags(t.helpdeskAnalysis), stripTags(t.rcaSolution),
            t.requesterName, t.requesterMobile ?? t.requesterPhone ?? '', t.requesterEmail ?? '',
        ].map(safeCell);
    });
    await audit(req.verifiedEmail, 'report_downloaded', { from, to, rows: out.length });
    if (extra.length) out.forEach((cells, i) => { const a = cat.byId.get(rows[i].applicationId); cells.push(...extra.map((c) => EXTRA[c](rows[i], a))); });
    res.json({ success: true, columns: [...REPORT_COLUMNS, ...extra], rows: out });
}));

module.exports = router;
