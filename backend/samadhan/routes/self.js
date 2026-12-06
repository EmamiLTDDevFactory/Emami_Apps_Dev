'use strict';
const express = require('express');
const { pool } = require('../db/pool');
const { ready } = require('../db/ready');
const { verifiedHubEmail } = require('../middleware/auth');
const { rateLimit } = require('../middleware/rateLimit');
const { grantFor } = require('../lib/access');
const { createTicket, addRequesterReply } = require('../lib/tickets');
const { fail, setting, textToHtml, wrap } = require('../lib/util');
const { RECORD_CLASS_LABEL } = require('../lib/intakeSeed');
const { PHONE_RE, PRIORITIES, STATUS } = require('../constants');
const { limits, saveAttachment } = require('../lib/attachments');
const { storageInfo } = require('../lib/storage');

/*
   Self-service for end users (2026-12-01): an employee of any group company raises and follows their OWN tickets.

   - Who: an Emami Apps sign-in with the Samadhan role "Requester" (Manage Access), any Samadhan agent (for their own
     tickets), or - when an Admin opens it to everyone (setting selfService.openToAll) - any Emami Apps user.
   - A requester is never an agent: no agents row, no assignment lists, no round robin, no agent screens. Every query
     here is limited to tickets whose requester's email is the signed-in person's, and shows only the public part of a
     ticket (status, dates, team, replies - never private notes, forwards or other people's data).
   - New tickets go through the same intake as mail (classification, routing, round robin, SLA, acknowledgement).
*/

const router = express.Router();
const AGENT_ROLES = ['Agent', 'Supervisor', 'Admin'];

async function selfAccess(req, res, next) {
    const email = verifiedHubEmail(req);
    if (!email) return res.status(401).json({ success: false, error: 'Your Emami Apps session has expired or is missing. Please sign in again.' });
    try {
        await ready;
        const grant = await grantFor(email);
        const open = (await setting('selfService.openToAll')) === true;
        if (!grant && !open) return res.status(403).json({ success: false, error: 'You do not have access to Samadhan yet. Ask your IT team to add you as a Requester in Manage Access.' });
        const user = (await pool.query('SELECT name FROM emami_apps.users WHERE lower(email) = $1 LIMIT 1', [email])).rows[0];
        const name = user?.name || email.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
        req.self = { email, name, role: grant?.role && AGENT_ROLES.includes(grant.role) ? grant.role : 'Requester' };
        req.verifiedEmail = email; // the per-person rate limit
        next();
    } catch (err) {
        console.error('[samadhan] self-service access', err);
        res.status(500).json({ success: false, error: 'Could not verify your access.' });
    }
}

router.use('/self', selfAccess, rateLimit);

const MINE = `JOIN samadhan.contacts c ON c.id = t."requesterId" WHERE lower(c.email) = $1 AND t."deletedAt" IS NULL AND NOT t.spam`;
const SUMMARY = `t.id, t."statusId", t.subject, t.priority, t."recordClass", t.category, t."function", t.source, t."createdAt", t."updatedAt", t."firstResponseDueAt",
    t."resolutionDueAt", t."firstRespondedAt", t."resolvedAt", t."closedAt", t."applicationId", t."workspaceId",
    s.name AS "statusName", s."isResolved", s."isClosed", g.name AS "groupName", a.name AS "agentName"`;
const JOINS = `JOIN samadhan.ticket_statuses s ON s.id = t."statusId" LEFT JOIN samadhan.groups g ON g.id = t."groupId" LEFT JOIN samadhan.agents a ON a.id = t."agentId"`;

async function decorate(rows) {
    const c = await require('../lib/workspaces').catalog();
    return rows.map((t) => {
        const app = c.byId?.get(t.applicationId);
        return {
            ...t, ref: app ? `${app.code}-${t.id}` : `#${t.id}`, applicationName: app?.name ?? null, deskName: c.wsById?.get(t.workspaceId)?.name ?? null,
            typeLabel: RECORD_CLASS_LABEL[t.recordClass] ?? 'Request', priorityLabel: PRIORITIES[t.priority] ?? '',
            // Only the agent's first name is shown to requesters.
            agentName: t.agentName ? String(t.agentName).split(' ')[0] : null,
            // 2026-12-05: the team is waiting for the requester (an answer, or a confirmation that it works).
            waitingOnYou: !t.isClosed && /from (the )?(user|requester)/i.test(String(t.statusName ?? '')),
            canConfirm: !t.isClosed && (t.isResolved || /^resolved/i.test(String(t.statusName ?? ''))),
        };
    });
}

/** Desks a requester may raise to: open to the portal (and Secondary Sales, as on the portal). */
async function openDeskIds() {
    const c = await require('../lib/workspaces').catalog();
    return new Set((c.workspaces ?? []).filter((w) => w.portalEnabled || w.key === 'SEC_SALES').map((w) => w.id));
}

/** 2026-12-06: the service catalogue with pictures - portal-visible items of the desks requesters can raise to. */
router.get('/self/catalog', wrap(async (req, res) => {
    const desks = await openDeskIds();
    const c = await require('../lib/workspaces').catalog();
    const items = (await require('../lib/catalogImages').withImages((await require('../lib/change').listCatalog({ portal: true })).filter((i) => desks.has(i.workspaceId))))
        .map((i) => ({ id: i.id, name: i.name, description: i.description, icon: i.icon, image: i.image, category: i.category, recordClass: i.recordClass,
            workspaceId: i.workspaceId, deskName: c.wsById?.get(i.workspaceId)?.name ?? null, formSchema: i.formSchema, needsManager: i.needsManager === true }));
    res.json({ success: true, items });
}));

/** Who is signed in, the apps they can pick (desks open to the portal) and their ticket counts. */
router.get('/self/me', wrap(async (req, res) => {
    const c = await require('../lib/workspaces').catalog();
    const deskOn = new Set((c.workspaces ?? []).filter((w) => w.portalEnabled || w.key === 'SEC_SALES').map((w) => w.id));
    const apps = (c.applications ?? []).filter((a) => a.active && deskOn.has(a.workspaceId))
        .map((a) => ({ id: a.id, code: a.code, name: a.name, workspaceName: c.wsById.get(a.workspaceId)?.name ?? null }));
    const counts = (await pool.query(
        `SELECT count(*) FILTER (WHERE NOT s."isResolved")::int AS open, count(*)::int AS "all" FROM samadhan.tickets t JOIN samadhan.ticket_statuses s ON s.id = t."statusId" ${MINE}`,
        [req.self.email])).rows[0];
    const files = storageInfo().enabled ? (await limits()).portal : null;
    res.json({ success: true, me: { name: req.self.name, email: req.self.email, role: req.self.role, isAgent: AGENT_ROLES.includes(req.self.role) }, apps, counts, files,
        helpdesk: { name: await require('../lib/config').option('general.helpdeskName'), email: await require('../lib/config').option('general.supportEmail'), phone: await require('../lib/config').option('general.supportPhone') } });
}));

/** My tickets, newest activity first. */
router.get('/self/tickets', wrap(async (req, res) => {
    const open = req.query.status === 'open' ? 'AND NOT s."isResolved"' : req.query.status === 'closed' ? 'AND s."isResolved"' : '';
    const { rows } = await pool.query(`SELECT ${SUMMARY} FROM samadhan.tickets t ${JOINS} ${MINE} ${open} ORDER BY t."updatedAt" DESC LIMIT 200`, [req.self.email]);
    res.json({ success: true, items: await decorate(rows) });
}));

async function mine(req, id) {
    if (!/^[1-9][0-9]{0,9}$/.test(String(id))) throw fail(404, 'Ticket not found.');
    const { rows } = await pool.query(`SELECT ${SUMMARY}, t.description FROM samadhan.tickets t ${JOINS} ${MINE} AND t.id = $2`, [req.self.email, id]);
    if (!rows.length) throw fail(404, 'Ticket not found.');
    return (await decorate(rows))[0];
}

/** One of my tickets: status, dates, team, and the conversation the requester may see (no private notes). */
router.get('/self/tickets/:id', wrap(async (req, res) => {
    const t = await mine(req, req.params.id);
    const conv = (await pool.query(
        `SELECT cv.id, cv.kind, cv."bodyHtml", cv."createdAt", cv."fromEmail", a.name AS "agentName" FROM samadhan.conversations cv LEFT JOIN samadhan.agents a ON a.id = cv."agentId"
         WHERE cv."ticketId" = $1 AND (cv.kind = 'REPLY'
           -- only the requester's own messages: mail from a vendor or colleague on a forwarded thread stays internal (VAPT)
           OR (cv.kind = 'INCOMING' AND (cv."fromEmail" IS NULL OR cv."fromEmail" = '' OR lower(cv."fromEmail") = $2)))
         ORDER BY cv."createdAt", cv.id`, [t.id, req.self.email])).rows
        .map((x) => ({ id: x.id, mine: x.kind === 'INCOMING', author: x.kind === 'INCOMING' ? 'You' : (x.agentName ? String(x.agentName).split(' ')[0] : 'Service desk'), html: x.bodyHtml, at: x.createdAt }));
    // The requester's own files (portal / e-mail uploads): names only.
    const files = (await pool.query(`SELECT id, "fileName", size, "createdAt" FROM samadhan.ticket_attachments WHERE "ticketId" = $1 AND channel IN ('portal', 'email') AND "deletedAt" IS NULL ORDER BY "createdAt"`, [t.id])
        .catch(() => ({ rows: [] }))).rows.map((f) => ({ id: f.id, name: f.fileName, size: Number(f.size), at: f.createdAt }));
    res.json({ success: true, ticket: t, conversation: conv, files });
}));

/** 2026-12-05: a screenshot or file for one of my open tickets (raw body, name in X-File-Name), like the portal upload. */
router.post('/self/tickets/:id/attachments', express.raw({ type: () => true, limit: '11mb' }), wrap(async (req, res) => {
    const t = await mine(req, req.params.id);
    if (t.isClosed) throw fail(400, 'This ticket is closed. Please raise a new one and mention its number.');
    if (!storageInfo().enabled) throw fail(503, 'Files cannot be added right now. Please reply to the ticket e-mail with the file.');
    if (!Buffer.isBuffer(req.body) || !req.body.length) throw fail(400, 'Send the file as the request body.');
    const already = (await pool.query(`SELECT count(*)::int AS n FROM samadhan.ticket_attachments WHERE "ticketId" = $1 AND channel = 'portal' AND "deletedAt" IS NULL`, [t.id])).rows[0].n;
    if (already >= 20) throw fail(413, 'This ticket already has 20 of your files. Please reply to the ticket e-mail to send more.');
    let name = String(req.get('x-file-name') || '');
    try { name = decodeURIComponent(name); } catch { /* keep as sent */ }
    const row = await saveAttachment(t.id, { name, buffer: req.body, channel: 'portal', actor: req.self.email });
    res.status(201).json({ success: true, attachment: { id: row.id, name: row.fileName, size: Number(row.size) } });
}));

/** 2026-12-05: "Yes, it works now" on a resolved ticket: closes it (or marks it resolved when the team asked for a confirmation). */
router.post('/self/tickets/:id/confirm', wrap(async (req, res) => {
    const t = await mine(req, req.params.id);
    if (!t.canConfirm) throw fail(400, 'You can confirm once the team has marked the ticket resolved.');
    const { loadTicket } = require('../lib/notify');
    const { updateTicket } = require('../lib/tickets');
    const { assertResolvable } = require('../lib/ticketOps');
    const target = t.isResolved ? STATUS.CLOSED : STATUS.RESOLVED;
    let moved = true;
    try {
        await assertResolvable(target, await loadTicket(t.id));
        await updateTicket(t.id, { statusId: target }, null);
    } catch (e) {
        if (e.status !== 400) throw e;
        moved = false; // a rule of the desk is still open: the team sees the confirmation and closes it themselves
    }
    const html = textToHtml('Confirmed by the requester: it works now. Thank you.');
    await pool.query(`INSERT INTO samadhan.conversations ("ticketId", kind, "bodyHtml", "bodyText", "fromEmail", channel, "createdAt") VALUES ($1, 'INCOMING', $2, $3, $4, 'portal', now())`,
        [t.id, html, 'Confirmed by the requester: it works now. Thank you.', req.self.email]);
    await require('../lib/util').logActivity(t.id, 'requester_confirmed', { closed: moved }, null);
    res.json({ success: true, closed: moved });
}));

/** 2026-12-05: known issues the service desk has announced (open major incidents), with "this affects me too". */
router.get('/self/notices', wrap(async (req, res) => {
    const notices = await require('../lib/problem').requesterNotices();
    if (!notices.length) return res.json({ success: true, items: [] });
    const linked = new Set((await pool.query(
        `SELECT l."linkedId" AS id FROM samadhan.ticket_links l JOIN samadhan.tickets t ON t.id = l."ticketId" ${MINE.replace('WHERE', 'AND l."linkedId" = ANY($2::int[]) WHERE')}`,
        [req.self.email, notices.map((n) => n.id)])).rows.map((r) => r.id));
    res.json({ success: true, items: notices.map((n) => ({ id: n.id, text: n.text, at: n.at, affected: linked.has(n.id) })) });
}));

router.post('/self/notices/:id/affected', wrap(async (req, res) => {
    const id = Number(req.params.id);
    const notice = (await require('../lib/problem').requesterNotices()).find((n) => n.id === id);
    if (!notice) throw fail(404, 'This issue is no longer open.');
    const existing = (await pool.query(
        `SELECT t.id FROM samadhan.ticket_links l JOIN samadhan.tickets t ON t.id = l."ticketId" ${MINE.replace('WHERE', 'AND l."linkedId" = $2 WHERE')} LIMIT 1`,
        [req.self.email, id])).rows[0];
    if (existing) return res.json({ success: true, ticket: { id: existing.id }, already: true });
    const recent = (await pool.query(`SELECT count(*)::int AS n FROM samadhan.tickets t ${MINE} AND t."createdAt" > now() - interval '1 hour'`, [req.self.email])).rows[0].n;
    if (recent >= 20) throw fail(429, 'You have raised many tickets in the last hour. Please wait a little.');
    const note = String(req.body?.details ?? '').trim().slice(0, 2000);
    const t = await createTicket({
        subject: `Also affected: ${notice.text}`.slice(0, 300), description: textToHtml(note || 'I am affected by this known issue as well.'), source: 'Portal',
        fields: { recordClass: 'INCIDENT' }, applicationId: notice.applicationId ?? undefined, classificationSource: notice.applicationId ? 'manual' : undefined,
        requester: { email: req.self.email, name: req.self.name }, notifyRequester: true, actorName: req.self.name,
    });
    await pool.query('INSERT INTO samadhan.ticket_links ("ticketId", "linkedId") VALUES ($1, $2), ($2, $1) ON CONFLICT DO NOTHING', [t.id, id]);
    await require('../lib/util').logActivity(t.id, 'linked', { tickets: [id], via: 'self-service known issue' }, null);
    // 2026-12-06: also a child of the known issue, so resolving it resolves this one and its notice reaches the requester.
    await require('../lib/family').adopt(id, [t.id], null).catch((e) => console.error('[samadhan] known issue child', id, e.message));
    res.status(201).json({ success: true, ticket: { id: t.id } });
}));

/** 2026-12-06 (7.17): the assets handed over to me, "I received it" and the past ones. */
router.get('/self/assets', wrap(async (req, res) => res.json({ success: true, ...(await require('../lib/assets').mine(req.self.email)) })));
router.post('/self/assets/:id/acknowledge', wrap(async (req, res) => res.json({ success: true, ...(await require('../lib/assets').acknowledge(req.self.email, req.params.id)) })));

/** Raise a ticket: same intake as mail (classified, routed, assigned, SLA and an acknowledgement e-mail). */
router.post('/self/tickets', wrap(async (req, res) => {
    const b = req.body ?? {};
    const subject = String(b.subject ?? '').trim().slice(0, 300);
    const description = String(b.description ?? '').trim().slice(0, 20000);
    if (subject.length < 4) throw fail(400, 'Please describe the issue in a few words.');
    const recent = (await pool.query(`SELECT count(*)::int AS n FROM samadhan.tickets t ${MINE} AND t."createdAt" > now() - interval '1 hour'`, [req.self.email])).rows[0].n;
    if (recent >= 20) throw fail(429, 'You have raised many tickets in the last hour. Please wait a little, or reply on an existing one.');
    const phone = String(b.phone ?? '').trim().slice(0, 25);
    if (phone && !PHONE_RE.test(phone)) throw fail(400, 'Please enter a valid phone number, or leave it empty.');
    const types = ['INCIDENT', 'SERVICE_REQUEST', 'ACCESS_REQUEST', 'QUERY'];
    const fields = types.includes(b.recordClass) ? { recordClass: b.recordClass } : {};
    let applicationId;
    if (b.applicationId) {
        const c = await require('../lib/workspaces').catalog();
        const app = c.byId?.get(Number(b.applicationId));
        const desk = app && c.wsById.get(app.workspaceId);
        if (app?.active && desk && (desk.portalEnabled || desk.key === 'SEC_SALES')) applicationId = app.id;
    }
    // 2026-12-06: a request picked from the catalogue (portal-visible items of desks open to requesters), as on the portal.
    let catalogReq = null;
    if (b.catalogItemId) {
        const ch = require('../lib/change');
        catalogReq = await ch.prepareCatalogRequest({ catalogItemId: b.catalogItemId, catalogAnswers: b.catalogAnswers, managerEmail: b.managerEmail,
            applicationId: applicationId ?? null, requesterEmail: req.self.email, portal: true });
        if (!(await openDeskIds()).has(catalogReq.item.workspaceId)) throw fail(400, 'Pick a request from the list.');
        applicationId = catalogReq.applicationId ?? applicationId;
    }
    // 2026-12-06: "Report a problem" on one of my assets links the asset to the ticket (my own open handover only).
    const asset = b.assetId ? await require('../lib/assets').myOpenAsset(req.self.email, b.assetId) : null;
    if (b.assetId && !asset) throw fail(400, 'This asset is not handed over to you.');
    const assetLine = asset ? `Asset: ${asset.code} - ${asset.name}${asset.serialNo ? ` (serial ${asset.serialNo})` : ''}` : '';
    const text = [catalogReq ? [description, catalogReq.item.name, ...catalogReq.lines].filter(Boolean).join('\n') : description, assetLine].filter(Boolean).join('\n');
    const t = await createTicket({
        subject, description: text ? textToHtml(text) : '', source: 'Portal', fields: catalogReq ? { ...catalogReq.fields } : fields, applicationId,
        classificationSource: applicationId ? 'manual' : undefined,
        requester: { email: req.self.email, name: req.self.name, phone: phone || null },
        notifyRequester: true, actorName: req.self.name,
    });
    if (catalogReq) await require('../lib/change').finishCatalogRequest(t.id, catalogReq, b.managerEmail);
    if (asset) await require('../lib/cmdb').link(t.id, asset.id, null);
    const [s] = await decorate([{ ...t, statusName: t.statusName, isResolved: false, isClosed: false }]);
    res.status(201).json({ success: true, ticket: { id: t.id, ref: s.ref, subject: t.subject, typeLabel: s.typeLabel, priorityLabel: s.priorityLabel, deskName: s.deskName, groupName: t.groupName ?? null, resolutionDueAt: t.resolutionDueAt, firstResponseDueAt: t.firstResponseDueAt } });
}));

/** Add information to one of my tickets (reopens a resolved one, like a reply by e-mail). */
router.post('/self/tickets/:id/reply', wrap(async (req, res) => {
    const t = await mine(req, req.params.id);
    if (t.isClosed) throw fail(400, 'This ticket is closed. Please raise a new one and mention its number.');
    const text = String(req.body?.text ?? '').trim();
    if (!text) throw fail(400, 'Type your message first.');
    // Each reply e-mails the assignee: at most 10 replies on one ticket in 10 minutes (no mail flooding).
    const burst = (await pool.query(`SELECT count(*)::int AS n FROM samadhan.conversations WHERE "ticketId" = $1 AND kind = 'INCOMING'
        AND lower("fromEmail") = $2 AND "createdAt" > now() - interval '10 minutes'`, [t.id, req.self.email])).rows[0].n;
    if (burst >= 10) throw fail(429, 'You have sent many messages on this ticket just now. Please wait a few minutes.');
    await addRequesterReply(t.id, { html: textToHtml(text.slice(0, 20000)), fromEmail: req.self.email, channel: 'portal', messageId: `<self-${t.id}-${Date.now()}@samadhan.local>`, receivedAt: new Date() });
    res.json({ success: true });
}));

/** What Samadhan thinks the issue is about (shown while typing). Desk and category only - no routing details. */
router.get('/self/suggest', wrap(async (req, res) => {
    const subject = String(req.query.subject ?? '').slice(0, 300);
    if (subject.trim().length < 6) return res.json({ success: true, suggestion: null });
    const s = await require('../lib/classifier').suggest({ subject, description: String(req.query.description ?? '').slice(0, 600) });
    if (!s?.best || s.best.categoryConfidence < 0.4) return res.json({ success: true, suggestion: null });
    const c = await require('../lib/workspaces').catalog();
    res.json({ success: true, suggestion: { deskName: c.wsById?.get(s.best.workspaceId)?.name ?? null, category: s.best.category, function: s.best.function, typeLabel: RECORD_CLASS_LABEL[s.best.recordClass] ?? null } });
}));

/** Knowledge articles (published only), to try before raising a ticket. */
router.get('/self/articles', wrap(async (req, res) => {
    const q = String(req.query.q ?? '').trim().slice(0, 100);
    if (q.length < 3) return res.json({ success: true, items: [] });
    const { rows } = await pool.query(
        `SELECT id, title, left(regexp_replace(body, '<[^>]+>', ' ', 'g'), 300) AS excerpt FROM samadhan.articles WHERE status = 'published'
         AND (title ILIKE $1 OR body ILIKE $1 OR $2 = ANY(tags)) ORDER BY title LIMIT 8`, [`%${q.replace(/[%_]/g, '')}%`, q.toLowerCase()]);
    res.json({ success: true, items: rows });
}));

/** 2026-12-05: one published article to read in full (the browser sanitises the HTML). */
router.get('/self/articles/:id', wrap(async (req, res) => {
    if (!/^[1-9][0-9]{0,9}$/.test(String(req.params.id))) throw fail(404, 'Article not found.');
    const a = (await pool.query(`SELECT id, title, body, "updatedAt" FROM samadhan.articles WHERE id = $1 AND status = 'published'`, [Number(req.params.id)])).rows[0];
    if (!a) throw fail(404, 'Article not found.');
    await pool.query('UPDATE samadhan.articles SET views = views + 1 WHERE id = $1', [a.id]).catch(() => {});
    res.json({ success: true, article: a });
}));

/** "Was this helpful?" - once per person and article for this server's lifetime (counts are a guide, not a vote). */
const voted = new Set();
router.post('/self/articles/:id/feedback', wrap(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1 || id > 2147483647) throw fail(404, 'Article not found.');
    const key = `${req.self.email}|${id}`;
    if (!voted.has(key)) {
        const col = req.body?.helpful === true ? 'helpful' : '"notHelpful"';
        const r = await pool.query(`UPDATE samadhan.articles SET ${col} = ${col} + 1 WHERE id = $1 AND status = 'published' RETURNING id`, [id]);
        if (!r.rows.length) throw fail(404, 'Article not found.');
        voted.add(key);
        if (voted.size > 50_000) voted.delete(voted.values().next().value);
    }
    res.json({ success: true });
}));

module.exports = router;
